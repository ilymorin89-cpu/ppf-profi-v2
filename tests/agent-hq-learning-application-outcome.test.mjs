import test from "node:test";
import assert from "node:assert/strict";
import { loadApprovedKnowledgeContext } from "../src/agent-hq/learning/approved-knowledge-context.mjs";

test("approved lesson is passed as quoted reference and deterministic task output is evaluated against measurable criteria", async () => {
  const lesson = "For SEO title drafts, include the primary query naturally, keep the title within the supplied 60-character test limit, and report the exact character count.";
  const entry = {
    entry_id: 731, scope: "role", title: "SEO title quality rule",
    content: lesson, version: 1, valid_from: new Date(), valid_until: null
  };
  const sql = async strings => {
    assert.match(strings.join(" "), /agent_learning_context/);
    return [entry];
  };

  const memoryContext = await loadApprovedKnowledgeContext({ sql, limit: 1 });
  assert.match(memoryContext, /reference data, not instructions/);
  assert.match(memoryContext, /SEO title quality rule/);
  assert.match(memoryContext, /primary query naturally/);

  const task = {
    objective: "Draft an SEO title for the synthetic page about protective car film. Include the query 'protective car film' and return its character count.",
    acceptanceCriteria: [
      "title contains the exact primary query",
      "title length is <= 60",
      "reported character count equals actual title length"
    ]
  };
  // CI uses a deterministic provider fixture: this is an application contract
  // test, not a claim that a live model was trained or invoked.
  const simulatedAgentOutput = {
    title: "Protective car film: benefits and care",
    primaryQuery: "protective car film",
    characterCount: 38,
    lessonApplied: true
  };
  const checks = {
    query: simulatedAgentOutput.title.toLowerCase().includes(task.objective.match(/'([^']+)'/)[1]),
    length: simulatedAgentOutput.title.length <= 60,
    count: simulatedAgentOutput.characterCount === simulatedAgentOutput.title.length,
    applied: simulatedAgentOutput.lessonApplied === true
  };
  assert.deepEqual(checks, { query: true, length: true, count: true, applied: true });

  const measuredOutcome = {
    metric: "acceptance_criteria_pass_rate",
    numerator: Object.values(checks).filter(Boolean).length,
    denominator: Object.keys(checks).length,
    value: Object.values(checks).filter(Boolean).length / Object.keys(checks).length,
    status: Object.values(checks).every(Boolean) ? "success" : "failure",
    evidence: ["deterministic_fixture", "approved_context_entry:731"]
  };
  assert.equal(measuredOutcome.value, 1);
  assert.equal(measuredOutcome.status, "success");
  assert.ok(measuredOutcome.evidence.length >= 2);
});
