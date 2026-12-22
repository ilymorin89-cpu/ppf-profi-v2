import { createHash } from "node:crypto";

export const LEARNING_POLICY_VERSION = "1";

const MAX_CANDIDATE_LENGTH = 1000;
const MIN_CANDIDATE_LENGTH = 20;
const MAX_EVIDENCE_LENGTH = 2000;

export function parseLearningCandidates(content) {
  if (typeof content !== "string" || !content.trim()) return [];
  const candidates = [];
  let current = null;
  for (const rawLine of content.split(/\r?\n/)) {
    const candidateMatch = rawLine.match(/^\s*LEARNING_CANDIDATE\s*:\s*(.*)$/i);
    if (candidateMatch) {
      if (current) candidates.push(current);
      current = { statement: candidateMatch[1].trim().slice(0, MAX_CANDIDATE_LENGTH), evidence: [] };
      continue;
    }
    const evidenceMatch = rawLine.match(/^\s*LEARNING_EVIDENCE\s*:\s*(.*)$/i);
    if (evidenceMatch && current && current.evidence.length < 10) {
      current.evidence.push(evidenceMatch[1].trim().slice(0, MAX_EVIDENCE_LENGTH));
    }
  }
  if (current) candidates.push(current);
  return candidates;
}

export function learningFingerprint(statement) {
  const normalized = String(statement || "")
    .normalize("NFKC")
    .toLocaleLowerCase("ru-RU")
    .replace(/[\p{P}\p{S}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return createHash("sha256").update(normalized).digest("hex");
}

export function validateEvidenceEntry(entry) {
  if (typeof entry !== "string" || entry.length > MAX_EVIDENCE_LENGTH) {
    return { valid: false, reason: "Evidence must be a bounded non-empty text entry." };
  }
  const separator = entry.indexOf("|");
  if (separator < 0) return { valid: false, reason: "Evidence must include a verifiable source and a supporting excerpt separated by |." };
  const source = entry.slice(0, separator).trim();
  const excerpt = entry.slice(separator + 1).trim();
  if (excerpt.length < 12) return { valid: false, reason: "Evidence excerpt is too short to verify." };
  if (/^artifact:[1-9]\d*$/i.test(source)) {
    return { valid: true, kind: "artifact", artifactId: source.slice("artifact:".length), source, excerpt };
  }
  return { valid: false, reason: "Evidence must cite an existing Agent HQ artifact as artifact:<id>; URLs cannot be verified by this worker." };
}

async function verifyEvidenceArtifacts(tx, evidence, sourceArtifactId) {
  if (!Array.isArray(evidence) || evidence.length === 0) return { valid: false, reason: "At least one verifiable evidence entry is required." };
  for (const entry of evidence) {
    const parsed = validateEvidenceEntry(entry);
    if (!parsed.valid) return parsed;
    const [reference] = await tx`SELECT id FROM agent_artifacts
      WHERE id=${parsed.artifactId} AND id<>${sourceArtifactId} AND position(${parsed.excerpt} in content)>0`;
    if (!reference) return { valid: false, reason: "Evidence must quote a matching excerpt from a different existing Agent HQ artifact." };
  }
  return { valid: true };
}

export function evaluateLearningGate({ statement, evidence, qaContent, autopromotionEnabled }) {
  if (typeof statement !== "string" || statement.trim().length < MIN_CANDIDATE_LENGTH || statement.trim().length > MAX_CANDIDATE_LENGTH) {
    return { decision: "evidence_rejected", reason: "Candidate statement must be between 20 and 1000 characters." };
  }
  if (!Array.isArray(evidence) || evidence.length === 0) {
    return { decision: "evidence_rejected", reason: "At least one verifiable evidence entry is required." };
  }
  const invalidEvidenceIndex = evidence.findIndex(entry => !validateEvidenceEntry(entry).valid);
  if (invalidEvidenceIndex >= 0) {
    return { decision: "evidence_rejected", reason: validateEvidenceEntry(evidence[invalidEvidenceIndex]).reason };
  }
  const verdict = String(qaContent || "").match(/\bVERDICT\s*:\s*(PASS|REVISE)\b/i)?.[1]?.toUpperCase();
  const review = String(qaContent || "").match(/\bLEARNING_REVIEW\s*:\s*(PASS|FAIL)\b/i)?.[1]?.toUpperCase();
  if (verdict === "PASS" && review === "FAIL") {
    return { decision: "quality_rejected", reason: "Independent QA explicitly failed the learning review." };
  }
  if (verdict !== "PASS" || review !== "PASS") {
    return { decision: "pending_quality", reason: "Independent QA must explicitly pass both the task and learning review." };
  }
  if (autopromotionEnabled !== true) {
    return { decision: "pending_quality", reason: "Automatic promotion is disabled." };
  }
  return { decision: "promoted", reason: "Evidence, independent QA, policy, and configuration gates passed." };
}

async function appendEvent(tx, { candidateId, eventType, statusFrom, statusTo, sourceTaskId, sourceArtifactId, reviewerTaskId = null, reviewerArtifactId = null, decision, details = {} }) {
  await tx`INSERT INTO agent_learning_events
    (candidate_id,event_type,status_from,status_to,source_task_id,source_artifact_id,reviewer_task_id,reviewer_artifact_id,policy_version,decision,details)
    VALUES (${candidateId},${eventType},${statusFrom},${statusTo},${sourceTaskId},${sourceArtifactId},${reviewerTaskId},${reviewerArtifactId},${LEARNING_POLICY_VERSION},${decision},${tx.json(details)})`;
}

export async function recordLearningCandidates(tx, { sourceTaskId, sourceArtifactId, createdBy, content }) {
  const proposals = parseLearningCandidates(content);
  const outcomes = [];
  for (const proposal of proposals) {
    const statement = proposal.statement.trim();
    const fingerprint = learningFingerprint(statement);
    const initialGate = evaluateLearningGate({ statement, evidence: proposal.evidence, qaContent: "", autopromotionEnabled: false });
    const evidenceCheck = await verifyEvidenceArtifacts(tx, proposal.evidence, sourceArtifactId);
    const status = initialGate.decision === "evidence_rejected" || !evidenceCheck.valid ? "evidence_rejected" : "pending_quality";
    const evidenceReason = !evidenceCheck.valid ? evidenceCheck.reason : initialGate.reason;
    const [sameTaskCandidate] = await tx`SELECT id,status FROM agent_learning_candidates
      WHERE source_task_id=${sourceTaskId} AND fingerprint=${fingerprint} ORDER BY id LIMIT 1`;
    if (sameTaskCandidate) {
      await appendEvent(tx, {
        candidateId: sameTaskCandidate.id, eventType: "duplicate_suppressed", statusFrom: sameTaskCandidate.status, statusTo: sameTaskCandidate.status,
        sourceTaskId, sourceArtifactId, decision: "suppressed_task_redelivery",
        details: { duplicate_source_task_id: String(sourceTaskId), duplicate_source_artifact_id: String(sourceArtifactId), policy_version: LEARNING_POLICY_VERSION }
      });
      outcomes.push({ id: String(sameTaskCandidate.id), status: "duplicate_suppressed" });
      continue;
    }
    const [inserted] = await tx`INSERT INTO agent_learning_candidates
      (source_task_id,source_artifact_id,created_by,statement,evidence,fingerprint,status,policy_version)
      VALUES (${sourceTaskId},${sourceArtifactId},${createdBy},${statement},${tx.json(proposal.evidence)},${fingerprint},${status},${LEARNING_POLICY_VERSION})
      ON CONFLICT DO NOTHING
      RETURNING id,status`;
    if (!inserted) {
      const [existing] = await tx`SELECT id,status FROM agent_learning_candidates
        WHERE (source_task_id=${sourceTaskId} AND fingerprint=${fingerprint})
          OR (fingerprint=${fingerprint} AND status IN ('pending_quality','promoted'))
        ORDER BY CASE WHEN source_task_id=${sourceTaskId} THEN 0 ELSE 1 END,id LIMIT 1`;
      if (existing) {
        await appendEvent(tx, {
          candidateId: existing.id, eventType: "duplicate_suppressed", statusFrom: existing.status, statusTo: existing.status,
          sourceTaskId, sourceArtifactId, decision: "suppressed_duplicate",
          details: { duplicate_source_task_id: String(sourceTaskId), duplicate_source_artifact_id: String(sourceArtifactId), policy_version: LEARNING_POLICY_VERSION }
        });
        outcomes.push({ id: String(existing.id), status: "duplicate_suppressed" });
        continue;
      }
      throw new Error("Candidate insert conflicted without an active duplicate row");
    }
    await appendEvent(tx, {
      candidateId: inserted.id, eventType: status === "pending_quality" ? "candidate_created" : "evidence_rejected",
      statusFrom: null, statusTo: status, sourceTaskId, sourceArtifactId,
      decision: status === "pending_quality" ? "awaiting_independent_quality_review" : "evidence_gate_failed",
      details: { evidence: proposal.evidence, reason: evidenceReason, created_by: createdBy }
    });
    outcomes.push({ id: String(inserted.id), status });
  }
  return outcomes;
}

export async function reviewLearningCandidatesForParent(tx, { parentTaskId, reviewerTaskId, reviewerArtifactId, qaContent }) {
  const [reviewer] = await tx`SELECT t.assigned_role,t.status,t.parent_task_id,
      a.task_id AS artifact_task_id,a.created_by AS artifact_created_by,a.content AS artifact_content
    FROM agent_tasks t JOIN agent_artifacts a ON a.id=${reviewerArtifactId}
    WHERE t.id=${reviewerTaskId}`;
  if (!reviewer || reviewer.assigned_role !== "qa_security" || reviewer.status !== "done" ||
      String(reviewer.parent_task_id) !== String(parentTaskId) || String(reviewer.artifact_task_id) !== String(reviewerTaskId) ||
      reviewer.artifact_created_by !== "qa_security" || reviewer.artifact_content !== qaContent) {
    throw new Error("Learning review requires the completed, independent QA task and its own result artifact");
  }
  const [config] = await tx`SELECT autopromotion_enabled FROM agent_learning_config WHERE id=1`;
  const candidates = await tx`SELECT lc.id,lc.source_task_id,lc.source_artifact_id,lc.statement,lc.evidence,lc.status,t.assigned_role AS source_role
    FROM agent_learning_candidates lc JOIN agent_tasks t ON t.id=lc.source_task_id
    WHERE t.parent_task_id=${parentTaskId} AND lc.status='pending_quality' ORDER BY lc.id FOR UPDATE OF lc`;
  const outcomes = [];
  for (const candidate of candidates) {
    if (String(candidate.source_task_id) === String(reviewerTaskId) || candidate.source_role === "qa_security") {
      throw new Error("QA cannot review a candidate created by its own task or role");
    }
    const evidenceCheck = await verifyEvidenceArtifacts(tx, candidate.evidence, candidate.source_artifact_id);
    const gate = !evidenceCheck.valid ? { decision: "evidence_rejected", reason: evidenceCheck.reason } : evaluateLearningGate({ statement: candidate.statement, evidence: candidate.evidence, qaContent, autopromotionEnabled: config?.autopromotion_enabled === true });
    if (gate.decision === "pending_quality") {
      await tx`UPDATE agent_learning_candidates SET reviewer_task_id=${reviewerTaskId},reviewer_artifact_id=${reviewerArtifactId},reviewed_at=now(),updated_at=now()
        WHERE id=${candidate.id} AND status='pending_quality'`;
      await appendEvent(tx, {
        candidateId: candidate.id, eventType: config?.autopromotion_enabled === true ? "quality_review_incomplete" : "promotion_disabled",
        statusFrom: candidate.status, statusTo: candidate.status, sourceTaskId: candidate.source_task_id, sourceArtifactId: candidate.source_artifact_id,
        reviewerTaskId, reviewerArtifactId, decision: gate.decision, details: { reason: gate.reason }
      });
      outcomes.push({ id: String(candidate.id), status: gate.decision });
      continue;
    }
    const newStatus = gate.decision;
    await tx`UPDATE agent_learning_candidates SET status=${newStatus},reviewer_task_id=${reviewerTaskId},reviewer_artifact_id=${reviewerArtifactId},reviewed_at=now(),updated_at=now()
      WHERE id=${candidate.id} AND status='pending_quality'`;
    await appendEvent(tx, {
      candidateId: candidate.id, eventType: newStatus === "promoted" ? "promoted" : newStatus === "evidence_rejected" ? "evidence_rejected" : "quality_rejected",
      statusFrom: candidate.status, statusTo: newStatus, sourceTaskId: candidate.source_task_id, sourceArtifactId: candidate.source_artifact_id,
      reviewerTaskId, reviewerArtifactId, decision: newStatus, details: { reason: gate.reason, evidence: candidate.evidence, statement: candidate.statement }
    });
    outcomes.push({ id: String(candidate.id), status: newStatus });
  }
  return outcomes;
}

export async function reevaluateLearningCandidate(tx, { candidateId }) {
  const [candidate] = await tx`SELECT lc.id,lc.source_task_id,lc.source_artifact_id,lc.statement,lc.evidence,lc.status,
      lc.reviewer_task_id,lc.reviewer_artifact_id,qa.assigned_role AS reviewer_role,qa.status AS reviewer_status,
      qa.parent_task_id AS reviewer_parent_task_id,source.parent_task_id AS source_parent_task_id,source.assigned_role AS source_role,
      art.content AS qa_content,art.task_id AS reviewer_artifact_task_id,art.created_by AS reviewer_artifact_created_by,
      cfg.autopromotion_enabled
    FROM agent_learning_candidates lc
    LEFT JOIN agent_tasks qa ON qa.id=lc.reviewer_task_id
    LEFT JOIN agent_artifacts art ON art.id=lc.reviewer_artifact_id
    JOIN agent_tasks source ON source.id=lc.source_task_id
    CROSS JOIN agent_learning_config cfg
    WHERE lc.id=${candidateId} AND cfg.id=1 FOR UPDATE OF lc`;
  if (!candidate || candidate.status !== "pending_quality") throw new Error("Only a pending learning candidate can be re-evaluated");
  if (!candidate.reviewer_artifact_id || candidate.reviewer_role !== "qa_security" || candidate.reviewer_status !== "done" ||
      candidate.source_role === "qa_security" || String(candidate.source_task_id) === String(candidate.reviewer_task_id) ||
      String(candidate.reviewer_artifact_task_id) !== String(candidate.reviewer_task_id) || candidate.reviewer_artifact_created_by !== "qa_security" ||
      candidate.reviewer_parent_task_id !== candidate.source_parent_task_id) {
    throw new Error("Candidate lacks a completed independent QA artifact for the same parent task");
  }
  const evidenceCheck = await verifyEvidenceArtifacts(tx, candidate.evidence, candidate.source_artifact_id);
  const gate = !evidenceCheck.valid ? { decision: "evidence_rejected", reason: evidenceCheck.reason } : evaluateLearningGate({ statement: candidate.statement, evidence: candidate.evidence, qaContent: candidate.qa_content, autopromotionEnabled: candidate.autopromotion_enabled === true });
  if (gate.decision === "pending_quality") {
    await appendEvent(tx, {
      candidateId: candidate.id, eventType: candidate.autopromotion_enabled ? "quality_review_incomplete" : "promotion_disabled",
      statusFrom: candidate.status, statusTo: candidate.status, sourceTaskId: candidate.source_task_id, sourceArtifactId: candidate.source_artifact_id,
      reviewerTaskId: candidate.reviewer_task_id, reviewerArtifactId: candidate.reviewer_artifact_id,
      decision: gate.decision, details: { reason: gate.reason, reevaluated: true }
    });
    return { id: String(candidate.id), status: gate.decision };
  }
  await tx`UPDATE agent_learning_candidates SET status=${gate.decision},reviewed_at=now(),updated_at=now()
    WHERE id=${candidate.id} AND status='pending_quality'`;
  await appendEvent(tx, {
    candidateId: candidate.id, eventType: gate.decision === "promoted" ? "promoted" : gate.decision === "evidence_rejected" ? "evidence_rejected" : "quality_rejected",
    statusFrom: candidate.status, statusTo: gate.decision, sourceTaskId: candidate.source_task_id, sourceArtifactId: candidate.source_artifact_id,
    reviewerTaskId: candidate.reviewer_task_id, reviewerArtifactId: candidate.reviewer_artifact_id,
    decision: gate.decision, details: { reason: gate.reason, evidence: candidate.evidence, statement: candidate.statement, reevaluated: true }
  });
  return { id: String(candidate.id), status: gate.decision };
}

export async function rollbackLearningCandidate(tx, { candidateId, reason, actor = "operator" }) {
  if (typeof reason !== "string" || reason.trim().length < 8) throw new Error("A rollback reason of at least 8 characters is required");
  const [candidate] = await tx`SELECT id,status,source_task_id,source_artifact_id FROM agent_learning_candidates WHERE id=${candidateId} FOR UPDATE`;
  if (!candidate || candidate.status !== "promoted") throw new Error("Only an existing promoted learning candidate can be rolled back");
  await tx`UPDATE agent_learning_candidates SET status='rolled_back',updated_at=now() WHERE id=${candidateId} AND status='promoted'`;
  await appendEvent(tx, {
    candidateId, eventType: "rolled_back", statusFrom: "promoted", statusTo: "rolled_back",
    sourceTaskId: candidate.source_task_id, sourceArtifactId: candidate.source_artifact_id,
    decision: "operator_rollback", details: { actor, reason: reason.trim() }
  });
  return { id: String(candidateId), status: "rolled_back" };
}
