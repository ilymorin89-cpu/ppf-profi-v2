import test from "node:test";
import assert from "node:assert/strict";
import {
  enqueueLearningJob, claimLearningJob, heartbeatLearningJob,
  completeLearningJob, failLearningJob, cancelQueuedLearningJob
} from "../src/agent-hq/learning/learning-job-queue.mjs";

function fakeSql({ responses = [] } = {}) {
  const calls = [];
  const sql = async (strings, ...values) => {
    const query = strings.join(" ");
    calls.push({ query, values });
    return responses.shift() || [];
  };
  sql.begin = callback => callback(sql);
  // postgres.js sql.json() marks values for JSON serialization rather than
  // binding a plain JS string that PostgreSQL would cast as a JSON scalar.
  sql.json = value => ({ __jsonValue: value });
  return { sql, calls };
}

test("enqueue validates payload and type, and uses unique idempotency key without overwriting", async () => {
  const { sql, calls } = fakeSql({ responses: [[{ id: 12, status: "queued" }]] });
  const result = await enqueueLearningJob({
    sql, jobType: "collect_artifact", targetRole: "seo", payload: { artifactId: 7 },
    idempotencyKey: "artifact:7:collect", maxAttempts: 4
  });
  assert.equal(result.created, true);
  assert.match(calls[0].query, /ON CONFLICT \(idempotency_key\) DO NOTHING/);
  assert.ok(calls[0].values.some(v => v?.__jsonValue?.artifactId === 7), "payload must use JSON serialization binding");
  await assert.rejects(() => enqueueLearningJob({ sql, jobType: "arbitrary", idempotencyKey: "bad" }), /unsupported/);
  await assert.rejects(() => enqueueLearningJob({ sql, jobType: "collect_artifact", idempotencyKey: "bad", payload: [] }), /plain object/);
});

test("claim recovers stale leases then claims one due row under SKIP LOCKED", async () => {
  const { sql, calls } = fakeSql({ responses: [[], [{ id: 8, attempts: 2, status: "running" }]] });
  const job = await claimLearningJob({ sql, workerId: "learning-worker-1", leaseSeconds: 90 });
  assert.equal(job.id, 8);
  assert.match(calls[0].query, /lease_until <= now/);
  assert.match(calls[1].query, /FOR UPDATE SKIP LOCKED/);
  assert.match(calls[1].query, /attempts=j\.attempts\+1/);
});

test("lease heartbeat, completion and failure are owner-bound", async () => {
  const { sql, calls } = fakeSql({ responses: [
    [{ id: 3, lease_until: "future" }],
    [{ id: 3, status: "done" }],
    [{ id: 3, status: "queued", attempts: 1 }]
  ] });
  await heartbeatLearningJob({ sql, jobId: 3, workerId: "worker-a" });
  await completeLearningJob({ sql, jobId: 3, workerId: "worker-a", result: { records: 1 } });
  assert.ok(calls[1].values.some(v => v?.__jsonValue?.result?.records === 1), "completion result must use JSON serialization binding");
  await failLearningJob({ sql, jobId: 3, workerId: "worker-a", error: "temporary" });
  for (const call of calls) {
    // postgres.js binds template values separately; assert SQL predicates and
    // verify the owner/job identifiers are present in the bound values.
    assert.match(call.query, /lease_owner=/);
    assert.match(call.query, /lease_until > now/);
    assert.ok(call.values.includes("worker-a"), "worker identity must be bound");
    assert.ok(call.values.includes(3), "job ID must be bound");
  }
  assert.match(calls[2].query, /power\(2/);
});

test("lost lease is a hard failure; cancellation only affects queued jobs", async () => {
  const { sql, calls } = fakeSql({ responses: [[], []] });
  await assert.rejects(() => heartbeatLearningJob({ sql, jobId: 2, workerId: "not-owner" }), /lease lost/);
  assert.equal(await cancelQueuedLearningJob({ sql, jobId: 2 }), null);
  assert.match(calls[1].query, /status='queued'/);
});
