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
    const query = strings.join(" ");
    if (query.includes("agent_role_for_session")) return [{ role: "seo" }];
    assert.match(query, /agent_learning_context/);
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
    characterCount: 38
  };
  const primaryQuery = task.objective.match(/'([^']+)'/)?.[1];
  assert.ok(primaryQuery, "the task must specify an exact primary query");

  // Evaluate observable output only. The fixture cannot self-certify that a
  // lesson was applied; its conformance is measured from the actual fields.
  const checks = {
    query: simulatedAgentOutput.title.toLowerCase().includes(primaryQuery),
    length: simulatedAgentOutput.title.length <= 60,
    count: Number.isInteger(simulatedAgentOutput.characterCount)
      && simulatedAgentOutput.characterCount === simulatedAgentOutput.title.length
  };
  assert.deepEqual(checks, { query: true, length: true, count: true });

  const measuredOutcome = {
    metric: "acceptance_criteria_pass_rate",
    numerator: Object.values(checks).filter(Boolean).length,
    denominator: task.acceptanceCriteria.length,
    value: Object.values(checks).filter(Boolean).length / task.acceptanceCriteria.length,
    status: Object.values(checks).every(Boolean)
      && Object.keys(checks).length === task.acceptanceCriteria.length ? "success" : "failure",
    evidence: ["deterministic_fixture", "approved_context_entry:731"]
  };
  assert.equal(measuredOutcome.denominator, 3);
  assert.equal(measuredOutcome.value, 1);
  assert.equal(measuredOutcome.status, "success");
  assert.ok(measuredOutcome.evidence.length >= 2);
});
