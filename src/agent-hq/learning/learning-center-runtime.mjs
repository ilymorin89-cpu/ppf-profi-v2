/**
 * Trusted Learning Center one-shot runtime composition.
 * Import and call explicitly from an authorized bootstrap; this module does not
 * schedule, loop, start at boot, or enable itself in any environment.
 */
import { createLearningCenterHandlers } from "./learning-center-handlers.mjs";
import { createPostgresLearningLoaders } from "./learning-center-postgres-loaders.mjs";
import { runLearningWorkerOnce } from "./learning-worker-dispatcher.mjs";

export function createLearningCenterRuntime({ sql, workerId } = {}) {
  if (typeof sql !== "function" || typeof sql.begin !== "function") {
    throw new Error("trusted control-plane postgres.js client required");
  }
  if (!String(workerId || "").trim()) throw new Error("authenticated workerId required");
  const loaders = createPostgresLearningLoaders({ sql });
  const handlers = createLearningCenterHandlers({
    sql,
    loadOutcomeInput: loaders.loadOutcomeInput,
    loadExperienceRecord: loaders.loadExperienceRecord
  });
  return Object.freeze({
    runOnce: () => runLearningWorkerOnce({ sql, workerId, handlers })
  });
}
