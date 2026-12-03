/**
 * One-shot Learning Center worker dispatcher.
 *
 * It claims at most one durable job and invokes only the explicit handler
 * allowlist below. Handler functions are injected by the trusted runtime;
 * job payloads are data, never module names or executable instructions.
 * This module does not start a daemon or enable itself in production.
 */
import {
  claimLearningJob,
  heartbeatLearningJob,
  completeLearningJob,
  failLearningJob
} from "./learning-job-queue.mjs";

export const LEARNING_HANDLER_TYPES = Object.freeze([
  "collect_artifact",
  "evaluate_outcome",
  "review_candidate",
  "benchmark_case"
]);

function validateHandlers(handlers) {
  if (!handlers || typeof handlers !== "object" || Array.isArray(handlers)) {
    throw new Error("an explicit handler registry is required");
  }
  for (const [type, handler] of Object.entries(handlers)) {
    if (!LEARNING_HANDLER_TYPES.includes(type)) {
      throw new Error("handler type is not allowlisted: " + type);
    }
    if (typeof handler !== "function") {
      throw new Error("handler must be a function: " + type);
    }
  }
  return handlers;
}

function safeJob(job) {
  return Object.freeze({
    id: Number(job.id),
    jobType: String(job.job_type),
    targetRole: job.target_role ?? null,
    payload: job.payload && typeof job.payload === "object" && !Array.isArray(job.payload)
      ? Object.freeze({ ...job.payload })
      : Object.freeze({}),
    attempts: Number(job.attempts),
    maxAttempts: Number(job.max_attempts),
    idempotencyKey: String(job.idempotency_key)
  });
}

/**
 * Claims and processes one job. Returns idle when no due job exists.
 * Handlers receive no SQL client; database transitions remain in this module.
 */
export async function runLearningWorkerOnce({
  sql,
  workerId,
  handlers,
  leaseSeconds = 300,
  retryBaseSeconds = 30,
  retryMaxSeconds = 1800
} = {}) {
  const registry = validateHandlers(handlers);
  const job = await claimLearningJob({ sql, workerId, leaseSeconds });
  if (!job) return { state: "idle" };

  const normalized = safeJob(job);
  const handler = registry[normalized.jobType];
  if (!handler) {
    const error = new Error("no approved runtime handler registered for " + normalized.jobType);
    const transition = await failLearningJob({
      sql, jobId: normalized.id, workerId, error,
      retryBaseSeconds, retryMaxSeconds
    });
    return { state: transition.status, jobId: normalized.id, reason: "handler_missing" };
  }

  try {
    const result = await handler(normalized, {
      heartbeat: () => heartbeatLearningJob({ sql, jobId: normalized.id, workerId, leaseSeconds })
    });
    if (!result || typeof result !== "object" || Array.isArray(result)) {
      throw new Error("handler must return a plain result object");
    }
    const completed = await completeLearningJob({
      sql, jobId: normalized.id, workerId, result
    });
    return { state: completed.status, jobId: normalized.id, jobType: normalized.jobType };
  } catch (error) {
    const transition = await failLearningJob({
      sql, jobId: normalized.id, workerId, error,
      retryBaseSeconds, retryMaxSeconds
    });
    return {
      state: transition.status,
      jobId: normalized.id,
      jobType: normalized.jobType,
      error: String(error instanceof Error ? error.message : error).slice(0, 1000)
    };
  }
}
