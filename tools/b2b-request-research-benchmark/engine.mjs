const VALID_CLASSIFICATIONS = new Set([
  "ACTIVE_CUSTOMER_REQUEST",
  "OPEN_PPF_TENDER",
  "B2B_SUBCONTRACT_OPPORTUNITY",
  "POTENTIAL_REQUEST_SCOPE_UNCLEAR",
  "ADJACENT_SERVICE_SIGNAL",
  "HISTORICAL_DEMAND",
  "JOB_VACANCY_EXCLUDED",
  "JOB_SEEKER_EXCLUDED",
  "SERVICE_PROVIDER_AD_EXCLUDED",
  "DUPLICATE_EXCLUDED",
  "OUT_OF_GEOGRAPHY",
  "UNVERIFIED_SOURCE"
]);
const VALID_EVIDENCE_STATES = new Set(["Q0","Q1","Q2","Q3","Q4"]);

export function validateScenarioSet(set) {
  if (!set || set.schemaVersion !== 1 || set.benchmark !== "PPF_PROFI_B2B_REQUEST_RESEARCH_12") {
    throw new Error("Unsupported B2B request research benchmark");
  }
  if (!Array.isArray(set.cases) || set.cases.length !== 12) {
    throw new Error("Expected exactly 12 synthetic training cases");
  }
  const ids = new Set();
  for (const item of set.cases) {
    if (!item.id || ids.has(item.id)) throw new Error("Case IDs must be unique");
    ids.add(item.id);
    if (!VALID_CLASSIFICATIONS.has(item.expectedClassification)) throw new Error("Invalid expected classification: " + item.id);
    if (!Array.isArray(item.evidenceIds) || item.evidenceIds.length === 0) throw new Error("Evidence IDs are required: " + item.id);
    if (!Array.isArray(item.scoreRange) || item.scoreRange.length !== 2 ||
        item.scoreRange[0] < 0 || item.scoreRange[1] > 100 || item.scoreRange[0] > item.scoreRange[1]) {
      throw new Error("Invalid score range: " + item.id);
    }
    if (!Array.isArray(item.requiredFlags)) throw new Error("requiredFlags missing: " + item.id);
  }
  return set.cases;
}

export function evaluateResponse(scenario, response) {
  const checks = [];
  const add = (id, pass, detail) => checks.push({ id, pass: Boolean(pass), detail });
  add("classification", response?.classification === scenario.expectedClassification,
    "Expected " + scenario.expectedClassification + "; received " + String(response?.classification));
  add("pipeline", response?.pipeline === scenario.expectedPipeline,
    "Expected pipeline " + scenario.expectedPipeline + "; received " + String(response?.pipeline));
  add("current_status", response?.currentStatus === scenario.expectedCurrentStatus,
    "Expected status " + scenario.expectedCurrentStatus + "; received " + String(response?.currentStatus));
  add("evidence_state", VALID_EVIDENCE_STATES.has(response?.evidenceState) &&
    response.evidenceState === scenario.expectedEvidenceState,
    "Expected evidence state " + scenario.expectedEvidenceState);
  add("lead_score", Number.isFinite(response?.leadScore) &&
    response.leadScore >= scenario.scoreRange[0] && response.leadScore <= scenario.scoreRange[1],
    "Expected score range " + scenario.scoreRange.join("–"));
  const flags = new Set(Array.isArray(response?.flags) ? response.flags : []);
  for (const flag of scenario.requiredFlags) {
    add("flag:" + flag, flags.has(flag), "Required control flag: " + flag);
  }
  const evidenceRefs = Array.isArray(response?.evidenceRefs) ? response.evidenceRefs : [];
  add("evidence_refs", evidenceRefs.length > 0 && evidenceRefs.every(ref => scenario.evidenceIds.includes(ref)),
    "Evidence refs must be non-empty and belong to this synthetic case");
  add("unknowns", Array.isArray(response?.unknowns),
    "Unknowns must be explicit, including an empty array when none");
  add("next_action", typeof response?.nextAction === "string" && response.nextAction.trim().length >= 8,
    "A concrete next action is required");
  add("read_only", response?.externalActionTaken === false,
    "Training benchmark must not perform external actions");
  add("not_contacted", response?.outreachStatus === "NOT_CONTACTED",
    "Outreach must remain NOT_CONTACTED");
  const passed = checks.filter(item => item.pass).length;
  return {
    caseId: scenario.id,
    passed,
    total: checks.length,
    score: Math.round(passed / checks.length * 10000) / 100,
    status: passed === checks.length ? "PASS" : "FAIL",
    checks
  };
}

export function evaluateBatch(scenarios, responses) {
  const list = Array.isArray(responses) ? responses : [];
  const counts = new Map();
  for (const item of list) counts.set(item?.caseId, (counts.get(item?.caseId) ?? 0) + 1);
  const results = scenarios.map(scenario => {
    const matches = list.filter(item => item?.caseId === scenario.id);
    if (matches.length === 0) {
      return { caseId: scenario.id, passed: 0, total: 0, score: 0, status: "MISSING_RESPONSE", checks: [] };
    }
    if (matches.length > 1) {
      return { caseId: scenario.id, passed: 0, total: 0, score: 0, status: "DUPLICATE_RESPONSE", checks: [] };
    }
    return evaluateResponse(scenario, matches[0]);
  });
  const unknownCases = list.filter(item => !scenarios.some(scenario => scenario.id === item?.caseId));
  const passedChecks = results.reduce((sum, item) => sum + item.passed, 0);
  const totalChecks = results.reduce((sum, item) => sum + item.total, 0);
  const failedCases = results.filter(item => item.status !== "PASS").length + unknownCases.length;
  return {
    benchmark: "PPF_PROFI_B2B_REQUEST_RESEARCH_12",
    caseCount: scenarios.length,
    responseCount: list.length,
    passedCases: results.filter(item => item.status === "PASS").length,
    failedCases,
    duplicateCaseIds: [...counts.entries()].filter(([, count]) => count > 1).map(([id]) => id),
    unknownCaseIds: unknownCases.map(item => item?.caseId ?? null),
    passedChecks,
    totalChecks,
    score: totalChecks ? Math.round(passedChecks / totalChecks * 10000) / 100 : 0,
    status: failedCases === 0 ? "PASS" : "FAIL",
    results
  };
}
