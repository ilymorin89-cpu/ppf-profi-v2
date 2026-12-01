const MIN_CONFIDENCE = 0.7;
const MIN_INDEPENDENT_EVIDENCE = 2;
const MEASURED_OUTCOMES = new Set(["success", "partial", "failure"]);
const GENERIC_LESSONS = new Set([
  "outcome not yet measured. do not treat task completion as business success.",
  "lesson pending review",
  "no lesson recorded"
]);

function asObject(value) {
  if (typeof value === "string") {
    try { return JSON.parse(value); } catch { return null; }
  }
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}

function safeText(value, max = 1200) {
  return String(value || "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "[redacted-email]")
    .replace(/(?:\+?\d[\d ()-]{7,}\d)/g, "[redacted-phone]")
    .slice(0, max)
    .trim();
}

function evidenceKey(item) {
  if (!item || typeof item !== "object") return "";
  return String(item.source_id || item.url || item.canonical_url ||
    (item.type === "business_metric" && item.metric_key ? "metric:" + item.metric_key : "") ||
    (item.type === "agent_artifact" && item.artifact_id ? "artifact:" + item.artifact_id : ""));
}

export function reviewExperienceForProposal(record) {
  if (!record || !Number.isSafeInteger(Number(record.id))) {
    throw new Error("experience record id is required");
  }
  const findings = [];
  const lesson = safeText(record.lesson, 1600);
  const outcome = String(record.outcome_status || record.outcomeStatus || "unknown");
  const confidence = Number(record.confidence ?? 0);
  const evidence = asObject(record.evidence) || record.evidence;
  const items = Array.isArray(evidence) ? evidence : [];

  if (String(record.review_status || "candidate") !== "candidate") {
    findings.push("record_not_in_candidate_state");
  }
  if (!MEASURED_OUTCOMES.has(outcome)) {
    findings.push("outcome_not_measured");
  }
  if (!Number.isFinite(confidence) || confidence < MIN_CONFIDENCE) {
    findings.push("confidence_below_threshold");
  }
  if (lesson.length < 40 || GENERIC_LESSONS.has(lesson.toLowerCase())) {
    findings.push("lesson_not_specific");
  }
  const independentEvidence = new Set(items.map(evidenceKey).filter(Boolean));
  if (independentEvidence.size < MIN_INDEPENDENT_EVIDENCE) {
    findings.push("insufficient_independent_evidence");
  }
  const hasMeasuredEvidence = items.some(item =>
    item && typeof item === "object" &&
    ["business_metric", "measured_result", "verified_external_source"].includes(String(item.type))
  );
  if (!hasMeasuredEvidence) findings.push("missing_measured_or_verified_evidence");

  const eligible = findings.length === 0;
  return {
    experienceId: Number(record.id),
    reviewerVersion: "deterministic-evidence-gate/1.0",
    verdict: eligible ? "eligible_for_owner_review" : "insufficient_data",
    findings,
    proposal: eligible ? {
      scope: record.agent_role ? "role" : "global",
      agentRole: record.agent_role || null,
      title: safeText(record.proposal_title || record.objective || "Learning proposal", 180),
      content: lesson,
      sourceExperienceId: Number(record.id),
      sourceObservationId: Number(record.observation_id),
      confidence,
      outcomeStatus: outcome,
      evidenceRefs: [...independentEvidence]
    } : null,
    approvalState: "not_approved",
    persisted: false
  };
}

export function reviewExperienceBatch(records, limit = 50) {
  if (!Array.isArray(records)) throw new Error("records must be an array");
  if (!Number.isInteger(limit) || limit < 1 || limit > 250) {
    throw new Error("review limit must be an integer between 1 and 250");
  }
  return records.slice(0, limit).map(reviewExperienceForProposal);
}
