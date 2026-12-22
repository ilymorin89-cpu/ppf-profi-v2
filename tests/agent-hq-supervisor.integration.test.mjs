import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import postgres from "postgres";
import { randomUUID } from "node:crypto";

const databaseUrl = process.env.AGENT_HQ_TEST_DATABASE_URL;
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const supervisorScript = path.join(repoRoot, "scripts", "agent-hq-supervisor.mjs");

test("Agent HQ supervisor requires child work and an explicit QA PASS", async t => {
  assert.ok(databaseUrl, "Set AGENT_HQ_TEST_DATABASE_URL to a disposable PostgreSQL database; production DATABASE_URL is not used.");
  assert.notEqual(databaseUrl, process.env.DATABASE_URL, "Test database must not equal DATABASE_URL.");
  const sql = postgres(databaseUrl, { max: 5, idle_timeout: 5 });
  const token = randomUUID().replaceAll("-", "").slice(0, 12);
  const parentIds = [];

  async function createParent(label) {
    const [parent] = await sql`INSERT INTO agent_tasks
      (assigned_role,title,objective,expected_output,created_by,status)
      VALUES ('coordinator',${`supervisor ${label} ${token}`},'integration lifecycle','verified completion','integration','review')
      RETURNING id`;
    parentIds.push(parent.id);
    return parent;
  }

  async function createSpecialist(parent, label) {
    return sql`INSERT INTO agent_tasks
      (parent_task_id,assigned_role,title,objective,expected_output,created_by,status,completed_at)
      VALUES (${parent.id},'seo',${`specialist ${label} ${token}`},'test supervisor','artifact','integration','done',now())
      RETURNING id`;
  }

  async function createQa(parent, label, content) {
    const [qa] = await sql`INSERT INTO agent_tasks
      (parent_task_id,assigned_role,title,objective,expected_output,created_by,status,completed_at)
      VALUES (${parent.id},'qa_security',${`QA ${label} ${token}`},'independent review','verdict','integration','done',now())
      RETURNING id`;
    await sql`INSERT INTO agent_artifacts (task_id,created_by,artifact_type,title,content)
      VALUES (${qa.id},'qa_security','result',${`QA ${label} ${token}`},${content})`;
    return qa;
  }

  function runSupervisorOnce() {
    const result = spawnSync(process.execPath, [supervisorScript, "--once"], {
      cwd: repoRoot,
      env: { ...process.env, DATABASE_URL: databaseUrl },
      encoding: "utf8",
      timeout: 30000
    });
    assert.equal(result.error, undefined, result.error?.message);
    assert.equal(result.status, 0, `supervisor failed: ${result.stderr || result.stdout}`);
  }

  try {
    await t.test("empty parent is blocked and never marked done", async () => {
      const parent = await createParent("empty");
      runSupervisorOnce();
      const [actual] = await sql`SELECT status FROM agent_tasks WHERE id=${parent.id}`;
      assert.equal(actual.status, "blocked");
      const [notice] = await sql`SELECT body FROM agent_messages WHERE task_id=${parent.id} AND from_role='supervisor'`;
      assert.match(notice.body, /no child work or verified result/i);
    });

    await t.test("specialist work waits for QA, then passes only with explicit PASS", async () => {
      const parent = await createParent("pass");
      await createSpecialist(parent, "pass");
      runSupervisorOnce();
      const [pendingParent] = await sql`SELECT status FROM agent_tasks WHERE id=${parent.id}`;
      assert.equal(pendingParent.status, "review");
      const [qa] = await sql`SELECT id,status FROM agent_tasks WHERE parent_task_id=${parent.id} AND assigned_role='qa_security'`;
      assert.ok(qa);
      assert.equal(qa.status, "queued");
      await sql`UPDATE agent_tasks SET status='done',completed_at=now() WHERE id=${qa.id}`;
      await sql`INSERT INTO agent_artifacts (task_id,created_by,artifact_type,title,content)
        VALUES (${qa.id},'qa_security','result','QA explicit pass','VERDICT: PASS\nLEARNING_REVIEW: PASS')`;
      runSupervisorOnce();
      const [doneParent] = await sql`SELECT status FROM agent_tasks WHERE id=${parent.id}`;
      assert.equal(doneParent.status, "done");
      const [summary] = await sql`SELECT id FROM agent_artifacts WHERE task_id=${parent.id} AND artifact_type='consolidated'`;
      assert.ok(summary);
    });

    await t.test("REVISE verdict blocks parent and notifies coordinator", async () => {
      const parent = await createParent("revise");
      await createSpecialist(parent, "revise");
      await createQa(parent, "revise", "VERDICT: REVISE\nMissing evidence.");
      runSupervisorOnce();
      const [actual] = await sql`SELECT status FROM agent_tasks WHERE id=${parent.id}`;
      assert.equal(actual.status, "blocked");
      const [notice] = await sql`SELECT body FROM agent_messages WHERE task_id=${parent.id} AND kind='objection'`;
      assert.match(notice.body, /VERDICT: REVISE/);
    });

    await t.test("missing verdict blocks parent and notifies coordinator", async () => {
      const parent = await createParent("no-verdict");
      await createSpecialist(parent, "no-verdict");
      await createQa(parent, "no-verdict", "The QA artifact has no explicit verdict.");
      runSupervisorOnce();
      const [actual] = await sql`SELECT status FROM agent_tasks WHERE id=${parent.id}`;
      assert.equal(actual.status, "blocked");
      const [notice] = await sql`SELECT body FROM agent_messages WHERE task_id=${parent.id} AND kind='objection'`;
      assert.match(notice.body, /no explicit verdict/);
    });
  } finally {
    for (const parentId of parentIds) {
      await sql.begin(async tx => {
        await tx`DELETE FROM agent_messages WHERE task_id=${parentId} OR task_id IN
          (SELECT id FROM agent_tasks WHERE parent_task_id=${parentId})`;
        await tx`DELETE FROM agent_tasks WHERE parent_task_id=${parentId}`;
        await tx`DELETE FROM agent_artifacts WHERE task_id=${parentId}`;
        await tx`DELETE FROM agent_tasks WHERE id=${parentId}`;
      });
    }
    await sql.end({ timeout: 5 });
  }
});
