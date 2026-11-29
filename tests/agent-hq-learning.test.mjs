import test from "node:test";
import assert from "node:assert/strict";
import {
  buildArtifactObservation,
  sha256,
  validateBatchSize,
  validateExperienceRecord,
  validateStagingDatabaseUrl
} from "../src/agent-hq/learning/learning-core.mjs";

test("Learning Center deterministic primitives", async t => {
  await t.test("hashes content deterministically", () => {
    assert.equal(sha256("ppf"), sha256("ppf"));
    assert.notEqual(sha256("ppf"), sha256("PPF"));
  });

  await t.test("enforces bounded batch sizes", () => {
    assert.equal(validateBatchSize(undefined), 50);
    assert.equal(validateBatchSize("12"), 12);
    assert.throws(() => validateBatchSize(0), /batch size/);
    assert.throws(() => validateBatchSize(251), /batch size/);
  });

  await t.test("does not confuse task completion with business success", () => {
    const item = buildArtifactObservation(
      { id: 7, created_by: "seo", title: "SEO audit", content: "Found three issues", evidence: [] },
      { id: 11, assigned_role: "seo", title: "Audit", objective: "Improve qualified leads", status: "done" }
    );
    assert.equal(item.outcomeStatus, "unknown");
    assert.match(item.lesson, /not yet measured/);
    assert.equal(item.taskId, 11);
    assert.equal(item.artifactId, 7);
  });

  await t.test("requires reviewedBy before approving experience", () => {
    assert.throws(() => validateExperienceRecord({
      outcomeStatus: "success", confidence: 0.8, reviewStatus: "approved"
    }), /reviewedBy/);
    assert.equal(validateExperienceRecord({
      outcomeStatus: "unknown", confidence: 0.2
    }).reviewStatus, "candidate");
    assert.throws(() => validateExperienceRecord({
      outcomeStatus: "maybe", confidence: 0
    }), /outcomeStatus/);
  });

  await t.test("staging URL guard rejects production and accepts only staging database name", () => {
    assert.throws(() => validateStagingDatabaseUrl("postgres://user:pass@localhost/agent_hq"), /agent_hq_staging/);
    assert.equal(
      validateStagingDatabaseUrl("postgres://user:pass@localhost/agent_hq_staging").pathname,
      "/agent_hq_staging"
    );
    assert.throws(() => validateStagingDatabaseUrl("mysql://localhost/agent_hq_staging"), /PostgreSQL/);
  });
});
