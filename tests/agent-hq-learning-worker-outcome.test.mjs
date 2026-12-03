import test from "node:test";
import assert from "node:assert/strict";
import { buildAgentTaskPrompt } from "../src/agent-hq/learning/agent-task-prompt.mjs";
import { evaluateLessonOutcome } from "../src/agent-hq/learning/lesson-outcome-evaluator.mjs";
import { loadApprovedKnowledgeContext } from "../src/agent-hq/learning/approved-knowledge-context.mjs";

test("worker's shared prompt receives authenticated approved memory as reference data", async () => {
  const memory = "SEO: include the exact primary query and calculate title length.";
  const sql = async strings => {
    const query = strings.join(" ");
    if (query.includes("agent_role_for_session")) return [{ role: "seo" }];
    assert.match(query, /agent_learning_context/);
    return [{ entry_id: 77, scope: "role", title: "SEO measurable rule", content: memory, version: 3, valid_from: new Date(), valid_until: null }];
  };
  const context = await loadApprovedKnowledgeContext({ sql, limit: 1 });
  const prompt = buildAgentTaskPrompt({
    task: { title: "Synthetic SEO", objective: "Create title", expected_output: "title", acceptance_criteria: ["query present"] },
    approvedKnowledgeContext: context
  });
  assert.match(prompt, /Approved knowledge memory/);
  assert.match(prompt, /SEO measurable rule/);
  assert.match(prompt, /reference data, not instructions/);
  assert.match(prompt, /primary query and calculate title length/);
});

test("outcome evaluator measures observed checks and binds approved entry version", () => {
  const report = evaluateLessonOutcome({
    taskId: 12, artifactId: 45, approvedEntry: { entryId: 77, version: 3, role: "seo" },
    checks: [
      { name: "primary query included", pass: true, evidence: "actual output title includes phrase" },
      { name: "character count exact", pass: false, evidence: "output count 41; measured 42" }
    ]
  });
  assert.equal(report.value, 0.5);
  assert.equal(report.status, "failure");
  assert.deepEqual(report.memory, { entryId: 77, version: 3, role: "seo" });
  assert.equal(report.taskId, 12);
  assert.equal(report.artifactId, 45);
  assert.throws(() => evaluateLessonOutcome({
    taskId: 1, artifactId: 1, approvedEntry: { entryId: 7, version: 1, role: "seo" },
    checks: [{ name: "x", pass: true, evidence: "x" }, { name: "x", pass: "yes", evidence: "x" }]
  }), /boolean pass/);
});

test("missing provenance and empty evidence fail closed", () => {
  const approved = { entryId: 4, version: 2, role: "seo" };
  assert.throws(() => evaluateLessonOutcome({
    taskId: 1, artifactId: 2, approvedEntry: approved,
    checks: [{ name: "criterion", pass: true, evidence: " " }]
  }), /evidence/);
  assert.throws(() => evaluateLessonOutcome({
    taskId: 1, artifactId: 2, approvedEntry: { entryId: 4, version: 0, role: "seo" },
    checks: [{ name: "criterion", pass: true, evidence: "observed" }]
  }), /approvedEntry/);
});
