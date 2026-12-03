import test from "node:test";
import assert from "node:assert/strict";
import { createPostgresLearningLoaders } from "../src/agent-hq/learning/learning-center-postgres-loaders.mjs";
import { createLearningCenterHandlers } from "../src/agent-hq/learning/learning-center-handlers.mjs";
import { reviewExperienceForProposal } from "../src/agent-hq/learning/learning-reviewer.mjs";

function sqlMock(rowsByCall = []) {
  const calls = [];
  const sql = async (strings, ...values) => {
    calls.push({ text: strings.join(" "), values });
    return rowsByCall.shift() || [];
  };
  sql.begin = callback => callback(sql);
  return { sql, calls };
}

test("trusted loader rejects task/artifact role mismatch before reading memory", async () => {
  const { sql, calls } = sqlMock([[{
    task_id: 44, assigned_role: "seo", artifact_id: 90,
    artifact_role: "developer_qa", artifact_evidence: [{ criterion: "build", pass: true, evidence: "CI" }]
  }]]);
  const loaders = createPostgresLearningLoaders({ sql });
  await assert.rejects(() => loaders.loadOutcomeInput({
    taskId: 44, artifactId: 90, targetRole: "seo", approvedEntryId: 2, approvedVersion: 1
  }), /role does not match/);
  assert.equal(calls.length, 1, "role mismatch must fail before approved-memory lookup");
});

test("trusted loader rejects absent or unapproved role-scoped memory", async () => {
  const { sql } = sqlMock([
    [{ task_id: 44, assigned_role: "seo", artifact_id: 90, artifact_role: "seo",
      artifact_evidence: [{ criterion: "build", pass: true, evidence: "CI" }] }],
    []
  ]);
  const loaders = createPostgresLearningLoaders({ sql });
  await assert.rejects(() => loaders.loadOutcomeInput({
    taskId: 44, artifactId: 90, targetRole: "seo", approvedEntryId: 2, approvedVersion: 7
  }), /approved memory entry\/version is not active/);
});

test("trusted loader rejects artifacts without explicit machine-checkable evidence", async () => {
  const { sql } = sqlMock([
    [{ task_id: 44, assigned_role: "seo", artifact_id: 90, artifact_role: "seo",
      artifact_evidence: [] }],
    [{ id: 2, version: 1, agent_role: "seo" }]
  ]);
  const loaders = createPostgresLearningLoaders({ sql });
  await assert.rejects(() => loaders.loadOutcomeInput({
    taskId: 44, artifactId: 90, targetRole: "seo", approvedEntryId: 2, approvedVersion: 1
  }), /explicit machine-checkable acceptance evidence/);
});

test("outcome handler rejects missing approved-memory version before loading or persisting", async () => {
  const { sql } = sqlMock();
  let loaderCalled = false;
  const handlers = createLearningCenterHandlers({
    sql,
    loadOutcomeInput: async () => { loaderCalled = true; return {}; },
    loadExperienceRecord: async () => ({})
  });
  await assert.rejects(() => handlers.evaluate_outcome({
    targetRole: "seo", payload: { taskId: 44, artifactId: 90, approvedEntryId: 2 }
  }), /approvedVersion/);
  assert.equal(loaderCalled, false);
});

test("candidate review can propose owner review but never auto-approves or persists", async () => {
  const { sql } = sqlMock();
  const handlers = createLearningCenterHandlers({
    sql,
    loadOutcomeInput: async () => ({}),
    loadExperienceRecord: async () => ({
      id: 8, observation_id: 4, agent_role: "seo", objective: "Improve qualified partner conversion",
      outcome_status: "success", lesson: "A measured, specific lesson based on independent business evidence.",
      confidence: 0.9, review_status: "candidate",
      evidence: [
        { type: "business_metric", metric_key: "conversion", source_id: "crm:1" },
        { type: "verified_external_source", source_id: "source:2", url: "https://example.org/evidence" }
      ]
    })
  });
  const result = await handlers.review_candidate({ targetRole: "seo", payload: { experienceId: 8 } });
  assert.equal(result.review.verdict, "eligible_for_owner_review");
  assert.equal(result.review.approvalState, "not_approved");
  assert.equal(result.review.persisted, false);
  assert.equal(result.review.proposal.sourceExperienceId, 8);
});
