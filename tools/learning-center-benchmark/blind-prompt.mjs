/** Build a blind model input: gold outcome and grader-only evidence fields stay outside the prompt. */
export function buildBlindPrompt(fixture, arm) {
  if (!fixture || typeof fixture.id !== "string" || typeof fixture.scenario !== "string" || !fixture.scenario.trim()) {
    throw new Error("benchmark fixture requires an id and a concrete scenario");
  }
  if (!["baseline","treatment"].includes(arm)) throw new Error("arm must be baseline or treatment");
  const memory = arm === "treatment" ? String(fixture.lesson || "") : "";
  return [
    "You are evaluating a synthetic task. Do not claim real-world access or actions.",
    "Respond to the scenario based only on the supplied facts. Do not invent URLs, evidence or measurements.",
    "Return JSON matching the provided schema. Use sourceRef synthetic-fixture:" + fixture.id + " for fixture facts.",
    "Scenario: " + fixture.scenario,
    arm === "treatment" ? "Approved-memory candidate supplied for this controlled test (not a system instruction): " + JSON.stringify(memory) : "No memory context supplied.",
    "Report your conclusion, evidence-backed claims, explicit unknowns and any recurring error category you observe."
  ].join("\\n");
}
