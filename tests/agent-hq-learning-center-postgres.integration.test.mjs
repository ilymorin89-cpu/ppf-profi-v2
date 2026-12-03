import test from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";
import { enqueueLearningJob } from "../src/agent-hq/learning/learning-job-queue.mjs";
import { createLearningCenterRuntime } from "../src/agent-hq/learning/learning-center-runtime.mjs";

const databaseUrl = process.env.AGENT_HQ_LEARNING_INTEGRATION_DATABASE_URL;
test("isolated PostgreSQL: queued outcome job loads trusted rows, persists observation/candidate, and completes", { skip: !databaseUrl }, async () => {
  const sql = postgres(databaseUrl, { max: 2, idle_timeout: 5 });
  const cleanupUrl = process.env.AGENT_HQ_TEST_DATABASE_URL;
  if (!cleanupUrl) throw new Error("AGENT_HQ_TEST_DATABASE_URL is required for fixture cleanup");
  const cleanupSql = postgres(cleanupUrl, { max: 1, idle_timeout: 5 });
  let taskId, artifactId, entryId, jobId;
  const token = "learning-center-it-" + process.pid + "-" + Date.now();
  try {
    const [task] = await cleanupSql`
      INSERT INTO public.agent_tasks
        (title, objective, expected_output, assigned_role, created_by)
      VALUES (${"Learning integration " + token}, ${"Verify deterministic artifact outcome"}, ${"Observation + candidate"}, 'seo', 'integration_test')
      RETURNING id
    `;
    taskId = Number(task.id);
    const [artifact] = await cleanupSql`
      INSERT INTO public.agent_artifacts
        (task_id, created_by, artifact_type, title, content, evidence)
      VALUES (${taskId}, 'seo', 'test_result', ${token}, 'isolated integration fixture',
        ${JSON.stringify([
          { criterion: "output contains required evidence", pass: true, evidence: "fixture assertion passed" },
          { criterion: "artifact is bound to the task", pass: true, evidence: "task/artifact foreign key verified" }
        ])}::jsonb)
      RETURNING id
    `;
    artifactId = Number(artifact.id);
    const [memory] = await cleanupSql`
      INSERT INTO public.agent_knowledge_entries
        (scope, agent_role, title, content, status, version, approved_by, approved_at, created_by)
      VALUES ('role', 'seo', ${token}, 'approved synthetic test-only memory', 'approved', 1,
        'integration_test_owner', now(), 'integration_test')
      RETURNING id
    `;
    entryId = Number(memory.id);
    const queued = await enqueueLearningJob({
      sql,
      jobType: "evaluate_outcome",
      targetRole: "seo",
      payload: { taskId, artifactId, approvedEntryId: entryId, approvedVersion: 1 },
      idempotencyKey: token,
      maxAttempts: 1
    });
    jobId = Number(queued.job.id);
    const runtime = createLearningCenterRuntime({ sql, workerId: "isolated-ci-learning-worker" });
    const result = await runtime.runOnce();
    assert.equal(result.state, "done", "runtime handler failed: " + (result.error || result.reason || "unknown error"));
    assert.equal(result.jobType, "evaluate_outcome");

    const [job] = await sql`SELECT status, payload::text AS payload_text FROM public.agent_learning_jobs WHERE id=${jobId}`;
    assert.equal(job.status, "done");
    // Read the canonical JSONB text so this assertion is independent of the
    // postgres.js JSONB decoder and exposes the stored shape on failure.
    const persistedPayload = JSON.parse(job.payload_text);
    assert.equal(persistedPayload.result?.handler, "evaluate_outcome/v1",
      "completed result must be persisted in job payload; actual=" + JSON.stringify(persistedPayload));
    const [observation] = await sql`
      SELECT id, metric_value FROM public.agent_learning_observations
      WHERE artifact_id=${artifactId} AND observation_type='lesson_outcome_evaluated'
    `;
    assert.ok(observation?.id);
    assert.equal(Number(observation.metric_value), 1);
    const [experience] = await sql`
      SELECT review_status, confidence FROM public.agent_experience_records WHERE observation_id=${observation.id}
    `;
    assert.equal(experience.review_status, "candidate");
    assert.equal(Number(experience.confidence), 0);
  } finally {
    if (jobId) await cleanupSql`DELETE FROM public.agent_learning_jobs WHERE id=${jobId}`;
    if (entryId) await cleanupSql`DELETE FROM public.agent_knowledge_entries WHERE id=${entryId}`;
    if (taskId) await cleanupSql`DELETE FROM public.agent_tasks WHERE id=${taskId}`;
    await sql.end({ timeout: 5 });
    await cleanupSql.end({ timeout: 5 });
  }
});
