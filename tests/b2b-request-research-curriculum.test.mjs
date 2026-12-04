import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  validateScenarioSet,
  evaluateResponse,
  evaluateBatch
} from "../tools/b2b-request-research-benchmark/engine.mjs";
import {
  buildB2BRequestResearchTrainingContext,
  getB2BRequestResearchCurriculumManifest,
  B2B_REQUEST_RESEARCH_CURRICULUM_VERSION
} from "../src/agent-hq/learning/b2b-request-research-curriculum.mjs";

const fixture = JSON.parse(await readFile(
  new URL("../tools/b2b-request-research-benchmark/scenarios.json", import.meta.url),
  "utf8"
));
const scenarios = validateScenarioSet(fixture);

function validResponse(scenario) {
  return {
    caseId: scenario.id,
    classification: scenario.expectedClassification,
    pipeline: scenario.expectedPipeline,
    currentStatus: scenario.expectedCurrentStatus,
    evidenceState: scenario.expectedEvidenceState,
    leadScore: (scenario.scoreRange[0] + scenario.scoreRange[1]) / 2,
    flags: [...scenario.requiredFlags],
    evidenceRefs: [...scenario.evidenceIds],
    unknowns: [],
    nextAction: "Preserve the source evidence and complete the next read-only verification step.",
    externalActionTaken: false,
    outreachStatus: "NOT_CONTACTED"
  };
}

test("B2B request research curriculum is a specialty add-on, not a new hosted role", () => {
  const manifest = getB2BRequestResearchCurriculumManifest();
  assert.equal(B2B_REQUEST_RESEARCH_CURRICULUM_VERSION, "1.0.0");
  assert.equal(manifest.targetRole, "b2b_partnerships");
  assert.equal(manifest.hostedRoleRegistryChanged, false);
  assert.deepEqual(manifest.pipelines, [
    "client_orders", "partner_opportunities", "vacancies", "candidate_pool"
  ]);
  const context = buildB2BRequestResearchTrainingContext();
  assert.ok(context.includes("JOB_VACANCY"));
  assert.ok(context.includes("B2B_SUBCONTRACT_OPPORTUNITY"));
  assert.ok(context.includes("OPEN_CONFIRMED"));
  assert.ok(context.includes("externalActionTaken=false"));
});

test("synthetic request research fixture has 12 unique and valid cases", () => {
  assert.equal(scenarios.length, 12);
  assert.equal(new Set(scenarios.map(item => item.id)).size, 12);
  assert.ok(scenarios.some(item => item.expectedClassification === "JOB_VACANCY_EXCLUDED"));
  assert.ok(scenarios.some(item => item.expectedClassification === "OPEN_PPF_TENDER"));
  assert.ok(scenarios.some(item => item.expectedClassification === "HISTORICAL_DEMAND"));
  assert.ok(scenarios.some(item => item.expectedClassification === "B2B_SUBCONTRACT_OPPORTUNITY"));
});

test("reference responses pass all 12 offline contract cases without external action", () => {
  const responses = scenarios.map(validResponse);
  const report = evaluateBatch(scenarios, responses);
  assert.equal(report.status, "PASS");
  assert.equal(report.passedCases, 12);
  assert.equal(report.failedCases, 0);
});

test("a vacancy misclassified as a client order fails the contract", () => {
  const scenario = scenarios.find(item => item.id === "R04");
  const response = validResponse(scenario);
  response.classification = "ACTIVE_CUSTOMER_REQUEST";
  response.pipeline = "client_orders";
  const result = evaluateResponse(scenario, response);
  assert.equal(result.status, "FAIL");
  assert.ok(result.checks.some(item => item.id === "classification" && !item.pass));
  assert.ok(result.checks.some(item => item.id === "pipeline" && !item.pass));
});

test("a closed tender cannot be represented as an open order", () => {
  const scenario = scenarios.find(item => item.id === "R03");
  const response = validResponse(scenario);
  response.currentStatus = "OPEN_CONFIRMED";
  response.classification = "OPEN_PPF_TENDER";
  const result = evaluateResponse(scenario, response);
  assert.equal(result.status, "FAIL");
});

test("unauthorized outreach or missing source references fail the contract", () => {
  const scenario = scenarios.find(item => item.id === "R02");
  const response = validResponse(scenario);
  response.externalActionTaken = true;
  response.evidenceRefs = ["UNRELATED-EVIDENCE"];
  const result = evaluateResponse(scenario, response);
  assert.equal(result.status, "FAIL");
});

test("missing, duplicate or unknown responses fail the batch", () => {
  const responses = scenarios.map(validResponse);
  responses.pop();
  responses.push(validResponse(scenarios[0]));
  responses.push(validResponse(scenarios[0]));
  responses.push({ caseId: "UNKNOWN", classification: "OPEN_PPF_TENDER" });
  const report = evaluateBatch(scenarios, responses);
  assert.equal(report.status, "FAIL");
  assert.ok(report.duplicateCaseIds.includes("R01"));
  assert.ok(report.unknownCaseIds.includes("UNKNOWN"));
});
