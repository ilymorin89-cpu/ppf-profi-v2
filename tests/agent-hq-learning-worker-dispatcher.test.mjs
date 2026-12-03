import test from "node:test";
import assert from "node:assert/strict";
import { runLearningWorkerOnce } from "../src/agent-hq/learning/learning-worker-dispatcher.mjs";

function fakeSql({ responses = [] } = {}) {
  const calls = [];
  const sql = async (strings, ...values) => {
    calls.push({ query: strings.join(" "), values });
    return responses.shift() || [];
  };
  sql.begin = callback => callback(sql);
  // Match postgres.js JSONB serialization API used by queue completion.
  sql.json = value => value;
  return { sql, calls };
}

const claimed = {
  id: 21, job_type: "evaluate_outcome", target_role: "seo",
  payload: { artifactId: 7 }, attempts: 1, max_attempts: 3,
  idempotency_key: "evaluate:7", lease_until: "future"
};

test("worker claims and dispatches one allowlisted job then completes it", async () => {
  const { sql, calls } = fakeSql({ responses: [[], [claimed], [{ id: 21, status: "done" }]] });
  let received;
  const result = await runLearningWorkerOnce({
    sql, workerId: "worker-test",
    handlers: { evaluate_outcome: async job => {
      received = job;
      return { artifactId: job.payload.artifactId, checked: true };
    } }
  });
  assert.equal(result.state, "done");
  assert.equal(result.jobType, "evaluate_outcome");
  assert.equal(received.id, 21);
  assert.equal(received.payload.artifactId, 7);
  assert.equal(calls.length, 3);
  assert.match(calls[2].query, /status='done'/);
});

test("worker normalizes a JSON-text payload returned by PostgreSQL", async () => {
  const claimedText = { ...claimed, payload: JSON.stringify({ taskId: 21, artifactId: 7 }) };
  const { sql } = fakeSql({ responses: [[], [claimedText], [{ id: 21, status: "done" }]] });
  let received;
  await runLearningWorkerOnce({
    sql, workerId: "worker-json-text",
    handlers: { evaluate_outcome: async job => {
      received = job.payload;
      return { accepted: true };
    } }
  });
  assert.deepEqual(received, { taskId: 21, artifactId: 7 });
});

test("worker returns idle without invoking handlers when queue is empty", async () => {
  const { sql } = fakeSql({ responses: [[] , []] });
  let invoked = false;
  const result = await runLearningWorkerOnce({
    sql, workerId: "worker-idle",
    handlers: { evaluate_outcome: async () => { invoked = true; return {}; } }
  });
  assert.equal(result.state, "idle");
  assert.equal(invoked, false);
});

test("unknown handler registration is rejected before claiming work", async () => {
  const { sql, calls } = fakeSql();
  await assert.rejects(() => runLearningWorkerOnce({
    sql, workerId: "worker-invalid",
    handlers: { execute_shell_from_payload: async () => ({}) }
  }), /not allowlisted/);
  assert.equal(calls.length, 0);
});

test("missing approved handler fails the claimed job instead of executing payload", async () => {
  const { sql, calls } = fakeSql({ responses: [[], [claimed], [{ id: 21, status: "queued" }]] });
  const result = await runLearningWorkerOnce({ sql, workerId: "worker-no-handler", handlers: {} });
  assert.equal(result.reason, "handler_missing");
  assert.equal(result.state, "queued");
  assert.match(calls[2].query, /last_error=/);
});

test("handler errors become bounded queue retries; SQL is not exposed to handler", async () => {
  const { sql, calls } = fakeSql({ responses: [[], [claimed], [{ id: 21, status: "queued" }]] });
  let context;
  const result = await runLearningWorkerOnce({
    sql, workerId: "worker-retry",
    handlers: { evaluate_outcome: async (_job, ctx) => {
      context = ctx;
      throw new Error("temporary provider fault");
    } }
  });
  assert.equal(result.state, "queued");
  assert.equal(result.error, "temporary provider fault");
  assert.equal(typeof context.heartbeat, "function");
  assert.equal(context.sql, undefined);
  assert.match(calls[2].query, /power\(2/);
});
