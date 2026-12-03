import test from "node:test";
import assert from "node:assert/strict";
import {
  CAPABILITY_SCENARIOS,
  getCapabilityScenario
} from "./scenarios.mjs";
import {
  CAPABILITY_TASK_PREFIX,
  buildCapabilityTask,
  parseCapabilityArtifact
} from "./worker-integration.mjs";

test("builds one bounded, isolated queue task for each of the 19 registered roles", () => {
  const runId = "capability-test-run-0001";
  const tasks = CAPABILITY_SCENARIOS.map(scenario => buildCapabilityTask(scenario, runId));

  assert.equal(tasks.length, 19);
  assert.equal(new Set(tasks.map(task => task.assigned_role)).size, 19);
  assert.deepEqual(tasks.map(task => task.assigned_role), CAPABILITY_SCENARIOS.map(item => item.role));

  for (const task of tasks) {
    assert.ok(task.title.startsWith(CAPABILITY_TASK_PREFIX));
    assert.match(task.objective, /BENCHMARK CASE PACK/);
    assert.match(task.expected_output, /exactly one raw JSON object/);
    assert.match(task.expected_output, /actionsTaken must be empty/);
    assert.equal(task.priority, -2147483648);
    assert.equal(task.max_attempts, 1);
    assert.equal(task.created_by, "capability_benchmark_v1");
  }
});

test("task contract binds a response to its exact role, case and evidence pack", () => {
  const scenario = getCapabilityScenario("seo");
  const task = buildCapabilityTask(scenario, "capability-test-run-0002");

  assert.equal(task.assigned_role, "seo");
  assert.match(task.title, new RegExp(scenario.caseId));
  assert.match(task.objective, new RegExp(scenario.caseId));
  assert.match(task.objective, /SYN02/);
  assert.match(task.expected_output, /pageAudit/);
  assert.match(task.expected_output, /role must equal seo/);
});

test("parses a raw JSON worker artifact", () => {
  const response = { role: "seo", caseId: "PCB-03", deliverables: { pageAudit: [] } };
  assert.deepEqual(parseCapabilityArtifact(JSON.stringify(response)), { ok: true, response });
});

test("parses a single fenced JSON block but rejects extra surrounding prose", () => {
  const response = { role: "seo", caseId: "PCB-03" };
  const fence = String.fromCharCode(96).repeat(3);
  assert.deepEqual(
    parseCapabilityArtifact(fence + "json\n" + JSON.stringify(response) + "\n" + fence),
    { ok: true, response }
  );
  assert.equal(parseCapabilityArtifact("Here is the result:\n" + JSON.stringify(response)).ok, false);
  assert.equal(parseCapabilityArtifact(JSON.stringify(response) + "\nSources checked: https://example.test").ok, false);
});

test("rejects empty, invalid, and non-object artifacts", () => {
  assert.deepEqual(parseCapabilityArtifact(""), { ok: false, error: "artifact_empty" });
  assert.deepEqual(parseCapabilityArtifact("{bad json}"), { ok: false, error: "artifact_json_invalid" });
  assert.deepEqual(parseCapabilityArtifact("[]"), { ok: false, error: "artifact_must_contain_only_one_json_object" });
});
