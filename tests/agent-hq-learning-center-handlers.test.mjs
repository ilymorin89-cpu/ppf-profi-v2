import test from "node:test";
import assert from "node:assert/strict";
import { createLearningCenterHandlers } from "../src/agent-hq/learning/learning-center-handlers.mjs";
import { runLearningWorkerOnce } from "../src/agent-hq/learning/learning-worker-dispatcher.mjs";

function queueSql({ claimed }) {
  const calls = [];
  const sql = async (strings, ...values) => {
    const query = strings.join(" ");
    calls.push({ query, values });
    if (query.includes("WITH candidate AS")) return [claimed];
    if (query.includes("SET status='done'")) return [{ id: claimed.id, status: "done" }];
    if (query.includes("SET status=CASE")) return [{ id: claimed.id, status: "queued", attempts: claimed.attempts }];
    return [];
  };
  sql.begin = callback => callback(sql);
  // Match postgres.js: completion merges the JSON result into the JSONB payload.
  sql.json = value => value;
  return { sql, calls };
}

function outcomeSql() {
  const calls = [];
  const sql = async (strings, ...values) => {
    const query = strings.join(" ");
    calls.push({ query, values });
    if (query.includes("FROM agent_tasks t") && query.includes("JOIN agent_artifacts")) {
      return [{ task_id: 21, objective: "controlled test", assigned_role: "seo", artifact_id: 34, artifact_role: "seo" }];
    }
    if (query.includes("FROM public.agent_knowledge_entries")) {
      return [{ id: 8, version: 2, agent_role: "seo" }];
    }
    if (query.includes("INSERT INTO agent_learning_observations")) return [{ id: 81 }];
    if (query.includes("INSERT INTO agent_experience_records")) return [{ id: 99 }];
    return [];
  };
  sql.begin = callback => callback(sql);
  return { sql, calls };
}

test("real allowlisted evaluate_outcome handler persists provenance-backed observation and candidate before queue completion", async () => {
  const claimed = {
    id: 201, job_type: "evaluate_outcome", target_role: "seo",
    payload: { taskId: 21, artifactId: 34, approvedEntryId: 8, approvedVersion: 2 }, attempts: 1, max_attempts: 3,
    idempotency_key: "outcome:21:34"
  };
  const q = queueSql({ claimed });
  const p = outcomeSql();
  const handlers = createLearningCenterHandlers({
    sql: p.sql,
    loadOutcomeInput: async ids => ({
      ...ids,
      approvedEntry: { entryId: 8, version: 2, role: "seo" },
      checks: [
        { name: "artifact evidence", pass: true, evidence: "synthetic artifact check passed" },
        { name: "approved memory provenance", pass: true, evidence: "role/version checked by persistence" }
      ]
    }),
    loadExperienceRecord: async () => { throw new Error("not used"); }
  });
  const result = await runLearningWorkerOnce({ sql: q.sql, workerId: "test-worker", handlers });
  assert.equal(result.state, "done");
  assert.equal(result.jobType, "evaluate_outcome");
  assert.ok(p.calls.some(x => x.query.includes("INSERT INTO agent_learning_observations")));
  assert.ok(p.calls.some(x => x.query.includes("INSERT INTO agent_experience_records")));
  const done = q.calls.find(x => x.query.includes("SET status='done'"));
  assert.ok(done);
  assert.match(done.query, /payload=payload/);
});

test("handler fails closed on payload identity mismatch and cannot mark queue job done", async () => {
  const claimed = {
    id: 202, job_type: "evaluate_outcome", target_role: "seo",
    payload: { taskId: 21, artifactId: 34, approvedEntryId: 8, approvedVersion: 2 }, attempts: 1, max_attempts: 2,
    idempotency_key: "outcome:mismatch"
  };
  const q = queueSql({ claimed });
  const p = outcomeSql();
  const handlers = createLearningCenterHandlers({
    sql: p.sql,
    loadOutcomeInput: async () => ({
      taskId: 21, artifactId: 999,
      approvedEntry: { entryId: 8, version: 2, role: "seo" },
      checks: [{ name: "x", pass: true, evidence: "fixture" }]
    }),
    loadExperienceRecord: async () => ({})
  });
  const result = await runLearningWorkerOnce({ sql: q.sql, workerId: "test-worker", handlers });
  assert.equal(result.state, "queued");
  assert.equal(q.calls.some(x => x.query.includes("SET status='done'")), false);
  assert.equal(p.calls.length, 0);
});

test("review_candidate handler returns deterministic review without approving or publishing", async () => {
  const handlers = createLearningCenterHandlers({
    sql: outcomeSql().sql,
    loadOutcomeInput: async () => ({}),
    loadExperienceRecord: async ({ experienceId }) => ({
      id: experienceId, lesson: "short", outcome_status: "unknown", confidence: 0,
      evidence: [], review_status: "candidate", agent_role: "seo"
    })
  });
  const result = await handlers.review_candidate({ payload: { experienceId: 99 }, targetRole: "seo" });
  assert.equal(result.handler, "review_candidate/v1");
  assert.equal(result.review.approvalState, "not_approved");
  assert.equal(result.review.verdict, "insufficient_data");
});
