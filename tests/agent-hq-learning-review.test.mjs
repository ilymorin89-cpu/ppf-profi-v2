import test from "node:test";
import assert from "node:assert/strict";
import { reviewExperienceForProposal, reviewExperienceBatch } from "../src/agent-hq/learning/learning-reviewer.mjs";

const validRecord = () => ({
  id: 21,
  observation_id: 8,
  agent_role: "growth",
  objective: "Improve qualified partner conversion",
  outcome_status: "success",
  lesson: "A measured follow-up sequence improved qualified partner conversion in the observed cohort.",
  confidence: 0.82,
  review_status: "candidate",
  evidence: [
    { type: "business_metric", metric_key: "qualified_conversion", source_id: 101 },
    { type: "verified_external_source", url: "https://example.org/report", source_id: 102 }
  ]
});

test("Learning evidence gate", async t => {
  await t.test("eligible evidence produces proposal for owner review only", () => {
    const result = reviewExperienceForProposal(validRecord());
    assert.equal(result.verdict, "eligible_for_owner_review");
    assert.equal(result.approvalState, "not_approved");
    assert.equal(result.persisted, false);
    assert.equal(result.proposal.sourceExperienceId, 21);
  });

  await t.test("task completion with unknown outcome is not promoted", () => {
    const record = validRecord();
    record.outcome_status = "unknown";
    record.confidence = 0;
    record.evidence = [{ type: "agent_artifact", artifact_id: 7 }];
    const result = reviewExperienceForProposal(record);
    assert.equal(result.verdict, "insufficient_data");
    assert.ok(result.findings.includes("outcome_not_measured"));
    assert.equal(result.proposal, null);
  });

  await t.test("one artifact and generic lesson cannot pass", () => {
    const record = validRecord();
    record.lesson = "Outcome not yet measured. Do not treat task completion as business success.";
    record.evidence = [{ type: "agent_artifact", artifact_id: 7 }];
    const result = reviewExperienceForProposal(record);
    assert.ok(result.findings.includes("lesson_not_specific"));
    assert.ok(result.findings.includes("insufficient_independent_evidence"));
    assert.ok(result.findings.includes("missing_measured_or_verified_evidence"));
  });

  await t.test("already reviewed records are excluded from promotion", () => {
    const record = validRecord();
    record.review_status = "rejected";
    assert.ok(reviewExperienceForProposal(record).findings.includes("record_not_in_candidate_state"));
  });

  await t.test("proposal text redacts email and phone values", () => {
    const record = validRecord();
    record.lesson = "A measured result showed contact owner@example.org at +7 999 123-45-67 improved qualified conversion after the approved test.";
    const result = reviewExperienceForProposal(record);
    assert.equal(result.verdict, "eligible_for_owner_review");
    assert.ok(!result.proposal.content.includes("owner@example.org"));
    assert.ok(!result.proposal.content.includes("+7 999 123-45-67"));
  });

  await t.test("batch size is bounded", () => {
    assert.equal(reviewExperienceBatch([validRecord()], 1).length, 1);
    assert.throws(() => reviewExperienceBatch([], 251), /review limit/);
  });
});
