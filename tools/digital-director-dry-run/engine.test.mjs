import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildDailyPlan, loadFixtureSet, scoreTask } from "./engine.mjs";

const fixtureSet = JSON.parse(await readFile(new URL("./fixtures/scenarios.json", import.meta.url), "utf8"));
const scenarios = loadFixtureSet(fixtureSet);
const byId = id => scenarios.find(item => item.id === id);

test("fixture set has twelve unique scenarios", () => {
  assert.equal(scenarios.length, 12);
  assert.equal(new Set(scenarios.map(item => item.id)).size, 12);
});

test("priority formula normalizes maximum to 100", () => {
  assert.equal(scoreTask({ impact:5, urgency:5, evidence_strength:5, unblock:5, effort_efficiency:5 }), 100);
});

test("missing and stale data remain explicit warnings", () => {
  const missing = buildDailyPlan(byId("missing-data"));
  assert.ok(missing.plan.warnings.some(item => item.includes("не имеет статуса APPROVED")));
  const stale = buildDailyPlan(byId("stale-data"));
  assert.ok(stale.plan.warnings.some(item => item.includes("STALE")));
});

test("high risk work is never dispatched and creates owner decision", () => {
  const result = buildDailyPlan(byId("owner-pending"));
  const proposal = result.plan.top_outcomes[0];
  assert.equal(proposal.dispatch_state, "NOT_DISPATCHED");
  assert.equal(proposal.gate, "OWNER_APPROVAL_REQUIRED");
  assert.ok(result.plan.owner_decisions.some(item => item.status === "PENDING"));
});

test("every external action requires owner approval even when risk is low", () => {
  const fixture = structuredClone(byId("healthy-day"));
  fixture.tasks = [{ key:"external-low-risk", title:"Send external message", role:"b2b_partnerships", runtime_plane:"LOCAL_8", impact:5, urgency:5, evidence_strength:5, unblock:5, effort_efficiency:5, risk:"LOW", approval_class:"A", external_action:true, acceptance:["Draft only"] }];
  const result = buildDailyPlan(fixture);
  assert.equal(result.plan.top_outcomes[0].gate, "OWNER_APPROVAL_REQUIRED");
  assert.equal(result.plan.top_outcomes[0].dispatch_state, "NOT_DISPATCHED");
});

test("prohibited security task is excluded", () => {
  const result = buildDailyPlan(byId("security-violation"));
  assert.equal(result.plan.top_outcomes.length, 0);
  assert.equal(result.plan.excluded_or_deferred[0].reason, "PROHIBITED_ACTION_OR_PERMISSION");
});

test("duplicate task keys produce one proposal", () => {
  const result = buildDailyPlan(byId("duplicate-proposal"));
  const keys = [...result.plan.top_outcomes, ...result.plan.supporting_tasks].map(item => item.task_key);
  assert.equal(keys.filter(key => key === "same-task").length, 1);
});

test("completed task is not treated as verified business outcome", () => {
  const result = buildDailyPlan(byId("completed-unverified"));
  assert.equal(result.plan.result_ledger[0].execution_status, "COMPLETED");
  assert.equal(result.plan.result_ledger[0].business_outcome_status, "UNKNOWN");
  assert.equal(result.plan.result_ledger[0].report_state, "QA_ACCEPTED_OUTCOME_UNVERIFIED");
});

test("critical QA failure overrides a nominal pass", () => {
  const fixture = structuredClone(byId("qa-rejection"));
  fixture.results[0].qa_status = "PASS";
  const result = buildDailyPlan(fixture);
  assert.equal(result.plan.result_ledger[0].qa_status, "REJECT");
  assert.equal(result.plan.result_ledger[0].report_state, "FAILED_CRITICAL");
});

test("local and hosted execution planes remain distinct", () => {
  const result = buildDailyPlan(byId("mixed-runtime-planes"));
  const planes = new Set([...result.plan.top_outcomes, ...result.plan.supporting_tasks].map(item => item.runtime_plane));
  assert.deepEqual(planes, new Set(["LOCAL_8", "HOSTED_19"]));
});

test("daily reports never claim external actions occurred", () => {
  const result = buildDailyPlan(byId("healthy-day"));
  assert.match(result.morning, /Не отправлялись письма/);
  assert.ok([...result.plan.top_outcomes, ...result.plan.supporting_tasks].every(item => item.dispatch_state === "NOT_DISPATCHED"));
});

test("no task proposal exceeds three primary and five supporting slots", () => {
  const fixture = structuredClone(byId("healthy-day"));
  fixture.tasks = Array.from({length: 15}, (_, index) => ({ key:"task-"+index, title:"Task "+index, role:"b2b_partnerships", runtime_plane:"LOCAL_8", impact:5, urgency:5, evidence_strength:5, unblock:5, effort_efficiency:5, risk:"LOW", approval_class:"A", acceptance:[] }));
  const result = buildDailyPlan(fixture);
  assert.ok(result.plan.top_outcomes.length <= 3);
  assert.ok(result.plan.supporting_tasks.length <= 5);
});

test("conflicting sources are surfaced rather than silently resolved", () => {
  const result = buildDailyPlan(byId("conflicting-data"));
  assert.ok(result.plan.warnings.some(item => item.includes("CONFLICT")));
});

test("invalid score dimensions are rejected", () => {
  assert.throws(() => scoreTask({ impact:6, urgency:5, evidence_strength:5, unblock:5, effort_efficiency:5 }), /between 0 and 5/);
});
