import { createHash } from "node:crypto";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";

const DEFAULT_DIR = ".agent-hq/learning";

export function localLearningDir(value = process.env.AGENT_HQ_LEARNING_DIR) {
  return path.resolve(value || DEFAULT_DIR);
}

export function recordId(value) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

async function readEvents(directory) {
  const file = path.join(directory, "memory.jsonl");
  let raw;
  try { raw = await readFile(file, "utf8"); }
  catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
  return raw.split(/\r?\n/).filter(Boolean).map((line, index) => {
    try { return JSON.parse(line); }
    catch { throw new Error("Invalid JSONL memory at line " + (index + 1)); }
  });
}

export async function listLocalLearningRecords({ directory = localLearningDir() } = {}) {
  const events = await readEvents(directory);
  const latest = new Map();
  for (const event of events) {
    if (!event.id || !event.record) continue;
    latest.set(event.id, event.record);
  }
  return [...latest.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function importLocalArtifacts({ items, directory = localLearningDir(), dryRun = false }) {
  if (!Array.isArray(items)) throw new Error("input must contain an items array");
  if (items.length > 250) throw new Error("a local import is limited to 250 items");
  const existing = new Set((await listLocalLearningRecords({ directory })).map(item => item.id));
  const prepared = [];
  for (const item of items) {
    if (!item || !item.artifact || !item.task) throw new Error("each item must contain artifact and task objects");
    const artifact = item.artifact;
    const task = item.task;
    if (!Number.isSafeInteger(Number(artifact.id)) || !Number.isSafeInteger(Number(task.id))) {
      throw new Error("artifact.id and task.id must be numeric");
    }
    const content = String(artifact.content || "").trim();
    if (!content) throw new Error("artifact.content is required");
    const role = String(artifact.created_by || task.assigned_role || "").trim();
    if (!role) throw new Error("agent role is required");
    const evidence = Array.isArray(artifact.evidence) ? artifact.evidence.slice(0, 50) : [];
    evidence.push({ type: "local_import", artifact_id: Number(artifact.id), task_id: Number(task.id), task_status: String(task.status || "unknown") });
    const identity = { source: "agent_artifact", artifactId: Number(artifact.id), taskId: Number(task.id) };
    const id = recordId(identity);
    if (existing.has(id)) continue;
    existing.add(id);
    prepared.push({
      id,
      type: "experience",
      status: "candidate",
      agentRole: role,
      title: String(artifact.title || task.title || "Untitled artifact").slice(0, 300),
      objective: String(task.objective || task.title || "Objective not recorded").slice(0, 4000),
      summary: content.slice(0, 12000),
      outcomeStatus: "unknown",
      lesson: "Outcome not yet measured. Task completion is not proof of business success.",
      evidence,
      source: identity,
      createdAt: new Date().toISOString()
    });
  }
  if (!dryRun && prepared.length) {
    await mkdir(directory, { recursive: true });
    const file = path.join(directory, "memory.jsonl");
    await appendFile(file, prepared.map(record => JSON.stringify({ id: record.id, record })).join("\n") + "\n", { encoding: "utf8", flag: "a" });
  }
  return { dryRun, received: items.length, newRecords: prepared.length, records: prepared };
}

export async function approveLocalExperience({ id, reviewer, directory = localLearningDir() }) {
  if (!id) throw new Error("record id is required");
  if (!reviewer || !String(reviewer).trim()) throw new Error("reviewer is required");
  const records = await listLocalLearningRecords({ directory });
  const current = records.find(item => item.id === id);
  if (!current) throw new Error("experience record not found");
  const updated = { ...current, status: "approved", reviewedBy: String(reviewer).trim(), reviewedAt: new Date().toISOString() };
  await mkdir(directory, { recursive: true });
  await appendFile(path.join(directory, "memory.jsonl"), JSON.stringify({ id, record: updated }) + "\n", "utf8");
  return updated;
}

export async function searchLocalLearning({ query, directory = localLearningDir() }) {
  const terms = String(query || "").toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) throw new Error("search query is required");
  const records = await listLocalLearningRecords({ directory });
  return records.filter(record => {
    if (record.status !== "approved") return false;
    const haystack = [record.title, record.agentRole, record.objective, record.summary, record.lesson].join(" ").toLocaleLowerCase();
    return terms.every(term => haystack.includes(term));
  });
}
