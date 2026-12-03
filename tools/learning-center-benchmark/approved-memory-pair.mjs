import { createHash } from "node:crypto";
import { buildAgentTaskPrompt } from "../../src/agent-hq/learning/agent-task-prompt.mjs";

const TASK_FIELDS = new Set(["title","objective","expected_output","acceptance_criteria","attempts","max_attempts"]);
const NO_MEMORY = "No matching approved knowledge entries were available for this role.";

function validateTask(task) {
  if (!task || typeof task !== "object" || Array.isArray(task)) throw new Error("task must be an object");
  for (const key of Object.keys(task)) {
    if (!TASK_FIELDS.has(key)) throw new Error("task contains forbidden or unknown field: " + key);
  }
  for (const key of ["title","objective","expected_output"]) {
    if (typeof task[key] !== "string" || !task[key].trim()) throw new Error("task requires " + key);
  }
  return {
    title: task.title,
    objective: task.objective,
    expected_output: task.expected_output,
    acceptance_criteria: Array.isArray(task.acceptance_criteria) ? task.acceptance_criteria : [],
    attempts: Number.isInteger(task.attempts) ? task.attempts : 1,
    max_attempts: Number.isInteger(task.max_attempts) ? task.max_attempts : 1
  };
}

function validateSnapshot(snapshot, role) {
  if (!snapshot || typeof snapshot.context !== "string" || !Array.isArray(snapshot.entries)) {
    throw new Error("treatment requires a snapshot from the approved-memory retrieval capability");
  }
  if (snapshot.retrievalRole !== role) throw new Error("retrieved memory role does not match task role");
  for (const entry of snapshot.entries) {
    if (!entry.entryId || !Number.isInteger(entry.version) || !/^[a-f0-9]{64}$/.test(entry.contentSha256)) {
      throw new Error("memory snapshot metadata is incomplete");
    }
    if (!["global","role"].includes(entry.scope)) throw new Error("invalid memory scope");
    if (entry.scope === "role" && entry.agentRole && entry.agentRole !== role) {
      throw new Error("cross-role memory entry rejected");
    }
  }
}

export function buildApprovedMemoryPair({ task, role, snapshot, pairId }) {
  if (typeof role !== "string" || !role.trim()) throw new Error("role is required");
  if (typeof pairId !== "string" || !pairId.trim()) throw new Error("pairId is required");
  const cleanTask = validateTask(task);
  validateSnapshot(snapshot, role);

  const baselinePrompt = buildAgentTaskPrompt({task:cleanTask,approvedKnowledgeContext:NO_MEMORY,inbox:[],siblingArtifacts:[]});
  const treatmentPrompt = buildAgentTaskPrompt({task:cleanTask,approvedKnowledgeContext:snapshot.context,inbox:[],siblingArtifacts:[]});
  return {
    schemaVersion: 1,
    pairId,
    role,
    task: cleanTask,
    taskSha256: createHash("sha256").update(JSON.stringify(cleanTask)).digest("hex"),
    prompts: {
      baseline: {input:baselinePrompt,sha256:createHash("sha256").update(baselinePrompt).digest("hex"),memoryEntryIds:[]},
      treatment: {input:treatmentPrompt,sha256:createHash("sha256").update(treatmentPrompt).digest("hex"),memoryEntryIds:snapshot.entries.map(x=>({entryId:x.entryId,version:x.version,scope:x.scope,contentSha256:x.contentSha256}))}
    },
    retrieval: {retrievedAt:snapshot.retrievedAt||null,entryCount:snapshot.entries.length,limit:snapshot.limit||null},
    grading: "Keep gold labels and rubric outside both model prompts; score only after responses are sealed."
  };
}
