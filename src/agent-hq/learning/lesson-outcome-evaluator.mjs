/**
 * Evaluates observable, machine-checkable task criteria and binds the result
 * to exact learning provenance. It never trusts a model's self-reported score.
 */
export function evaluateLessonOutcome({ taskId, artifactId, approvedEntry, checks } = {}) {
  for (const [name, value] of [["taskId",taskId],["artifactId",artifactId]]) {
    if (!Number.isSafeInteger(Number(value)) || Number(value) < 1) throw new Error(name+" must be a positive integer");
  }
  if (!approvedEntry || !Number.isSafeInteger(Number(approvedEntry.entryId)) ||
      Number(approvedEntry.entryId) < 1 || !Number.isSafeInteger(Number(approvedEntry.version)) ||
      Number(approvedEntry.version) < 1 || !approvedEntry.role) {
    throw new Error("approvedEntry requires positive entryId/version and role");
  }
  if (!Array.isArray(checks) || checks.length < 1) throw new Error("at least one observable check is required");
  const normalized = checks.map((check,index) => {
    if (!check || typeof check.name !== "string" || !check.name.trim() ||
        typeof check.pass !== "boolean" || typeof check.evidence !== "string" || !check.evidence.trim()) {
      throw new Error("each check requires name, boolean pass and non-empty evidence (index "+index+")");
    }
    return { name:check.name.trim(), pass:check.pass, evidence:check.evidence.trim() };
  });
  const passed = normalized.filter(x=>x.pass).length;
  return {
    metric:"acceptance_criteria_pass_rate",
    taskId:Number(taskId), artifactId:Number(artifactId),
    memory:{entryId:Number(approvedEntry.entryId),version:Number(approvedEntry.version),role:String(approvedEntry.role)},
    numerator:passed, denominator:normalized.length, value:passed/normalized.length,
    status:passed===normalized.length?"success":"failure",
    checks:normalized,
    evidence:["worker_output_evaluated","approved_memory_version:"+Number(approvedEntry.entryId)+":"+Number(approvedEntry.version)]
  };
}
