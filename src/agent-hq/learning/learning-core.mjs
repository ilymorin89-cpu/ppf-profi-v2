import { createHash } from "node:crypto";

const ALLOWED_OUTCOMES = new Set(["success", "partial", "failure", "unknown"]);
const ALLOWED_REVIEW_STATES = new Set(["candidate", "approved", "rejected"]);

export function sha256(value) {
  return createHash("sha256").update(String(value), "utf8").digest("hex");
}

export function validateBatchSize(value, fallback = 50, maximum = 250) {
  const parsed = value === undefined ? fallback : Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > maximum) {
    throw new Error("batch size must be an integer between 1 and " + maximum);
  }
  return parsed;
}

export function normalizeEvidence(evidence) {
  if (evidence === undefined || evidence === null) return [];
  if (!Array.isArray(evidence)) throw new Error("evidence must be an array");
  return evidence.slice(0, 50).map(item => {
    if (typeof item === "string") return { description: item.slice(0, 2000) };
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new Error("each evidence item must be a string or object");
    }
    return item;
  });
}

export function buildArtifactObservation(artifact, task) {
  if (!artifact || !Number.isSafeInteger(Number(artifact.id))) throw new Error("artifact.id is required");
  if (!task || !Number.isSafeInteger(Number(task.id))) throw new Error("task.id is required");
  const role = String(artifact.created_by || task.assigned_role || "").trim();
  if (!role) throw new Error("agent role is required");
  const title = String(artifact.title || task.title || "Untitled artifact").trim();
  const content = String(artifact.content || "").trim();
  if (!content) throw new Error("artifact content is required");
  const status = String(task.status || "unknown");
  const evidence = normalizeEvidence(artifact.evidence);
  evidence.push({
    type: "agent_artifact",
    artifact_id: Number(artifact.id),
    task_id: Number(task.id),
    task_status: status,
    artifact_title: title
  });
  return {
    taskId: Number(task.id),
    artifactId: Number(artifact.id),
    agentRole: role,
    observationType: "artifact_completed",
    summary: "Task artifact: " + title + "\nTask status: " + status + "\n\n" + content.slice(0, 12000),
    evidence,
    outcomeStatus: "unknown",
    objective: String(task.objective || task.title || "Objective not recorded").slice(0, 12000),
    lesson: "Outcome not yet measured. Do not treat task completion as business success."
  };
}

export function validateExperienceRecord(record) {
  if (!record || !ALLOWED_OUTCOMES.has(record.outcomeStatus)) {
    throw new Error("invalid experience outcomeStatus");
  }
  if (!ALLOWED_REVIEW_STATES.has(record.reviewStatus || "candidate")) {
    throw new Error("invalid experience reviewStatus");
  }
  const confidence = Number(record.confidence ?? 0);
  if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) {
    throw new Error("confidence must be between 0 and 1");
  }
  if ((record.reviewStatus || "candidate") === "approved" && !record.reviewedBy) {
    throw new Error("approved experience requires reviewedBy");
  }
  return { ...record, confidence, reviewStatus: record.reviewStatus || "candidate" };
}

export function validateStagingDatabaseUrl(rawUrl) {
  if (!rawUrl) throw new Error("STAGING_DATABASE_URL is required");
  const parsed = new URL(rawUrl);
  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
  if (!["postgres:", "postgresql:"].includes(parsed.protocol)) {
    throw new Error("STAGING_DATABASE_URL must use PostgreSQL");
  }
  if (databaseName !== "agent_hq_staging") {
    throw new Error("refusing Learning Center writes: database must be agent_hq_staging");
  }
  return parsed;
}
