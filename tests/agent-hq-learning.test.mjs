import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateLearningGate,
  learningFingerprint,
  parseLearningCandidates,
  validateEvidenceEntry
} from "../scripts/agent-learning.mjs";

const statement = "Для повторяемых задач сохранять проверенное правило вместе с первичным источником.";
const evidence = ["artifact:42 | В первичном отчёте указано проверяемое наблюдение."];
const passedReview = "VERDICT: PASS\nLEARNING_REVIEW: PASS\nReviewed candidate evidence and confirmed the rule is reusable.";

test("extracts explicit learning candidates and multiple evidence lines only", () => {
  const result = parseLearningCandidates([
    "Result text without candidate",
    `LEARNING_CANDIDATE: ${statement}`,
    `LEARNING_EVIDENCE: ${evidence[0]}`,
    "LEARNING_EVIDENCE: artifact:42 | Supporting excerpt from a prior result."
  ].join("\n"));
  assert.deepEqual(result, [{ statement, evidence: [evidence[0], "artifact:42 | Supporting excerpt from a prior result."] }]);
  assert.deepEqual(parseLearningCandidates("No candidate here"), []);
});

test("requires non-empty evidence before a candidate can pass", () => {
  assert.equal(evaluateLearningGate({ statement, evidence: [], qaContent: passedReview, autopromotionEnabled: true }).decision, "evidence_rejected");
  assert.equal(evaluateLearningGate({ statement, evidence: [""], qaContent: passedReview, autopromotionEnabled: true }).decision, "evidence_rejected");
});

test("evidence must cite an Agent HQ artifact with a useful excerpt", () => {
  assert.equal(validateEvidenceEntry(evidence[0]).valid, true);
  assert.equal(validateEvidenceEntry("https://example.org/report | A sufficiently long supporting excerpt.").valid, false);
  assert.equal(validateEvidenceEntry("artifact:42 | Supporting excerpt from a prior result.").kind, "artifact");
  assert.equal(validateEvidenceEntry("artifact:42 | short").valid, false);
});

test("promotion requires separate task PASS, learning review PASS, evidence and enabled config", () => {
  assert.equal(evaluateLearningGate({ statement, evidence, qaContent: "VERDICT: PASS", autopromotionEnabled: true }).decision, "pending_quality");
  assert.equal(evaluateLearningGate({ statement, evidence, qaContent: "LEARNING_REVIEW: PASS", autopromotionEnabled: true }).decision, "pending_quality");
  assert.equal(evaluateLearningGate({ statement, evidence, qaContent: passedReview, autopromotionEnabled: false }).decision, "pending_quality");
  assert.equal(evaluateLearningGate({ statement, evidence, qaContent: "VERDICT: PASS\nLEARNING_REVIEW: FAIL", autopromotionEnabled: true }).decision, "quality_rejected");
  assert.equal(evaluateLearningGate({ statement, evidence, qaContent: passedReview, autopromotionEnabled: true }).decision, "promoted");
});

test("candidate fingerprints suppress punctuation and whitespace-only variants", () => {
  assert.equal(learningFingerprint("Проверенное правило: источник, результат."), learningFingerprint("проверенное правило источник результат"));
});
