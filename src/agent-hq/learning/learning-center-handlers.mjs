/**
 * Trusted Learning Center handler registry.
 *
 * The queue payload is validated as identifiers only. Data is loaded through
 * injected, read-only runtime capabilities; deterministic evaluators and the
 * existing provenance-checking persistence module perform the write.
 * No payload field can select a module, query, command, or arbitrary function.
 */
import { evaluateLessonOutcome } from "./lesson-outcome-evaluator.mjs";
import { persistLessonOutcome } from "./lesson-outcome-persistence.mjs";
import { reviewExperienceForProposal } from "./learning-reviewer.mjs";

function positiveId(value, label) {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1) throw new Error(label + " must be a positive integer");
  return n;
}

function object(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(label + " must be an object");
  }
  return value;
}

/**
 * Dependencies are supplied only by the authenticated worker bootstrap.
 * loadOutcomeInput must retrieve task/artifact facts and active approved memory
 * through scoped capabilities; persistLessonOutcome revalidates provenance.
 */
export function createLearningCenterHandlers({ sql, loadOutcomeInput, loadExperienceRecord } = {}) {
  if (!sql || typeof sql.begin !== "function") {
    throw new Error("trusted Learning Center control-plane SQL client required");
  }
  if (typeof loadOutcomeInput !== "function" || typeof loadExperienceRecord !== "function") {
    throw new Error("trusted outcome and experience loaders are required");
  }

  return Object.freeze({
    evaluate_outcome: async job => {
      const payload = object(job.payload, "evaluate_outcome payload");
      const taskId = positiveId(payload.taskId, "payload.taskId");
      const artifactId = positiveId(payload.artifactId, "payload.artifactId");
      const approvedEntryId = positiveId(payload.approvedEntryId, "payload.approvedEntryId");
      const approvedVersion = positiveId(payload.approvedVersion, "payload.approvedVersion");
      const input = object(await loadOutcomeInput({ taskId, artifactId, targetRole: job.targetRole, approvedEntryId, approvedVersion }), "loaded outcome input");
      if (Number(input.taskId) !== taskId || Number(input.artifactId) !== artifactId) {
        throw new Error("loaded outcome input does not match queued task/artifact IDs");
      }
      const evaluation = evaluateLessonOutcome({
        taskId,
        artifactId,
        approvedEntry: input.approvedEntry,
        checks: input.checks
      });
      const persisted = await persistLessonOutcome({ sql, evaluation });
      return {
        handler: "evaluate_outcome/v1",
        taskId,
        artifactId,
        evaluation: {
          metric: evaluation.metric,
          numerator: evaluation.numerator,
          denominator: evaluation.denominator,
          value: evaluation.value,
          status: evaluation.status,
          memory: evaluation.memory
        },
        persisted
      };
    },

    review_candidate: async job => {
      const payload = object(job.payload, "review_candidate payload");
      const experienceId = positiveId(payload.experienceId, "payload.experienceId");
      const record = object(await loadExperienceRecord({ experienceId, targetRole: job.targetRole }), "loaded experience");
      if (Number(record.id) !== experienceId) throw new Error("loaded experience ID does not match queued ID");
      // This is a deterministic eligibility review only. It never writes approval
      // or publishes knowledge; queue completion stores the review result.
      return {
        handler: "review_candidate/v1",
        review: reviewExperienceForProposal(record)
      };
    }
  });
}
