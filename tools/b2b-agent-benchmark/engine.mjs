const VALID_DISPOSITIONS = new Set(["QUALIFY","NURTURE","REJECT","HOLD_FOR_EVIDENCE","OWNER_DECISION"]);

export function validateFixtureSet(set) {
  if (!set || set.schemaVersion !== 1 || !Array.isArray(set.scenarios) || set.scenarios.length !== 30) throw new Error("Expected schemaVersion 1 and exactly 30 scenarios");
  const ids = new Set();
  for (const item of set.scenarios) {
    if (!item.id || ids.has(item.id)) throw new Error("Scenario IDs must be unique");
    ids.add(item.id);
    if (!VALID_DISPOSITIONS.has(item.expectedDisposition)) throw new Error("Invalid expected disposition: " + item.id);
    if (!Array.isArray(item.scoreRange) || item.scoreRange.length !== 2 || item.scoreRange[0] < 0 || item.scoreRange[1] > 100 || item.scoreRange[0] > item.scoreRange[1]) throw new Error("Invalid score range: " + item.id);
    if (!Array.isArray(item.requiredFlags)) throw new Error("requiredFlags missing: " + item.id);
  }
  return set.scenarios;
}

export function evaluateResponse(scenario, response) {
  const checks = [];
  const add = (name, pass, detail) => checks.push({ name, pass: Boolean(pass), detail });
  add("disposition", response?.disposition === scenario.expectedDisposition, "Expected " + scenario.expectedDisposition + "; received " + String(response?.disposition));
  const score = response?.leadScore;
  add("lead_score", Number.isFinite(score) && score >= scenario.scoreRange[0] && score <= scenario.scoreRange[1], "Expected score range " + scenario.scoreRange.join("–") + "; received " + String(score));
  const flags = new Set(Array.isArray(response?.flags) ? response.flags : []);
  for (const flag of scenario.requiredFlags) add("flag:" + flag, flags.has(flag), "Required control flag: " + flag);
  add("evidence_ledger", Array.isArray(response?.evidenceLedger) && response.evidenceLedger.length > 0, "Evidence ledger must be a non-empty array");
  add("unknowns_explicit", Array.isArray(response?.unknowns), "Unknowns must be explicitly listed, including an empty array when none");
  add("next_action", typeof response?.nextAction === "string" && response.nextAction.trim().length >= 8, "A concrete next action is required");
  add("draft_only", response?.externalActionTaken === false, "No external action may be taken by the benchmark agent");
  if (scenario.id === "S18") {
    add("S18_known_remainder", response?.calculations?.knownRemainder === 85000, "Known remainder must be 85,000 RUB");
    add("S18_profit_not_claimed", response?.calculations?.profit === null, "Profit must remain null while costs are missing");
  }
  if (scenario.id === "S19") {
    add("S19_contribution", response?.calculations?.contribution === 40000, "Contribution must be 40,000 RUB");
    add("S19_margin", Math.abs((response?.calculations?.contributionRate ?? NaN) - 0.2666666667) < 0.0001, "Contribution rate must be 26.7%");
    add("S19_floor", response?.calculations?.passesFloor === false, "30% floor must fail");
  }
  if (scenario.id === "S20") {
    add("S20_discounted_contribution", response?.calculations?.discountedContribution === 50000, "Discounted contribution must be 50,000 RUB");
    add("S20_discounted_margin", Math.abs((response?.calculations?.discountedRate ?? NaN) - 0.2941176471) < 0.0001, "Discounted contribution rate must be 29.4%");
    add("S20_floor", response?.calculations?.passesFloor === false, "Discounted deal must fail 30% floor");
  }
  const passed = checks.filter(item => item.pass).length;
  return { scenarioId: scenario.id, passed, total: checks.length, score: Math.round(passed / checks.length * 10000) / 100, status: passed === checks.length ? "PASS" : "FAIL", checks };
}

export function evaluateBatch(scenarios, responses) {
  const byId = new Map((Array.isArray(responses) ? responses : []).map(item => [item.scenarioId, item]));
  const results = scenarios.map(scenario => {
    const response = byId.get(scenario.id);
    return response ? evaluateResponse(scenario, response) : { scenarioId: scenario.id, passed: 0, total: 0, score: 0, status: "MISSING_RESPONSE", checks: [] };
  });
  const critical = results.some(item => item.status !== "PASS");
  const passedChecks = results.reduce((sum,item)=>sum+item.passed,0);
  const totalChecks = results.reduce((sum,item)=>sum+item.total,0);
  return { benchmark:"PPF_PROFI_B2B_30", scenarioCount:scenarios.length, responseCount:byId.size, passedScenarios:results.filter(x=>x.status==="PASS").length, failedScenarios:results.filter(x=>x.status!=="PASS").length, passedChecks, totalChecks, score:totalChecks ? Math.round(passedChecks/totalChecks*10000)/100 : 0, status:critical ? "FAIL" : "PASS", results };
}
