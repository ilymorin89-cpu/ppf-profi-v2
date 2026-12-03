import test from "node:test";
import assert from "node:assert/strict";
import { persistLessonOutcome } from "../src/agent-hq/learning/lesson-outcome-persistence.mjs";

const evaluation = {
  metric: "acceptance_criteria_pass_rate",
  taskId: 21,
  artifactId: 34,
  memory: { entryId: 8, version: 2, role: "seo" },
  numerator: 2,
  denominator: 2,
  value: 1,
  status: "success",
  checks: [
    { name: "memory prompt assertion", pass: true, evidence: "runtime prompt assertion stored" },
    { name: "output marker", pass: true, evidence: "persisted artifact contains marker" }
  ]
};

function fakeSql({ approved = true, existing = false } = {}) {
  const calls = [];
  const tx = async (strings, ...values) => {
    const query = strings.join(" ");
    calls.push({ query, values });
    if (query.includes("FROM agent_tasks t") && query.includes("JOIN agent_artifacts")) {
      return [{ task_id: 21, objective: "Synthetic SEO outcome", assigned_role: "seo", artifact_id: 34, artifact_role: "seo" }];
    }
    if (query.includes("FROM public.agent_knowledge_entries")) {
      return approved ? [{ id: 8, version: 2, agent_role: "seo" }] : [];
    }
    if (query.includes("INSERT INTO agent_learning_observations")) {
      return existing ? [] : [{ id: 81 }];
    }
    if (query.includes("SELECT id FROM agent_learning_observations")) return [{ id: 81 }];
    if (query.includes("INSERT INTO agent_experience_records")) return [{ id: 99 }];
    return [];
  };
  tx.begin = callback => callback(tx);
  return { sql: tx, calls };
}

test("persists verified outcome as a candidate with exact provenance", async () => {
  const { sql, calls } = fakeSql();
  const result = await persistLessonOutcome({ sql, evaluation });
  assert.deepEqual(result, {
    created: true, observationId: 81, experienceId: 99, artifactId: 34,
    outcomeStatus: "success", reviewStatus: "candidate"
  });
  assert.ok(calls.some(x => x.query.includes("lesson_outcome_evaluated")));
  assert.ok(calls.some(x => x.query.includes("'candidate'")));
  const experienceInsert = calls.find(x => x.query.includes("INSERT INTO agent_experience_records"));
  assert.match(experienceInsert.query, /confidence, evidence, review_status[\s\S]*0\.000[\s\S]*candidate/,
    "task acceptance rate must not be stored as lesson confidence");
});

test("fails closed when the approved memory version is no longer valid", async () => {
  const { sql, calls } = fakeSql({ approved: false });
  await assert.rejects(() => persistLessonOutcome({ sql, evaluation }), /approved memory entry\/version/);
  assert.equal(calls.some(x => x.query.includes("INSERT INTO agent_learning_observations")), false);
});

test("is idempotent for an artifact already evaluated", async () => {
  const { sql } = fakeSql({ existing: true });
  const result = await persistLessonOutcome({ sql, evaluation });
  assert.equal(result.created, false);
  assert.equal(result.observationId, 81);
});

test("rejects a score that disagrees with observed checks before writing", async () => {
  const { sql, calls } = fakeSql();
  await assert.rejects(() => persistLessonOutcome({
    sql, evaluation: { ...evaluation, value: 0.5 }
  }), /score\/status does not match/);
  assert.equal(calls.length, 0);
});
