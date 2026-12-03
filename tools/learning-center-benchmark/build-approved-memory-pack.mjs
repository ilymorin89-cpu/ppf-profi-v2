#!/usr/bin/env node
// Read-only local prompt-pack builder. Does not call a model or write to the database.
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import postgres from "postgres";
import { loadApprovedKnowledgeSnapshot } from "../../src/agent-hq/learning/approved-knowledge-context.mjs";
import { buildApprovedMemoryPair } from "./approved-memory-pair.mjs";

const role = process.env.LC_BENCHMARK_ROLE;
const databaseUrl = process.env.LC_BENCHMARK_ROLE_DATABASE_URL;
const inputPath = process.env.LC_BENCHMARK_TASKS;
const outputPath = process.env.LC_BENCHMARK_PROMPT_PACK;
if (!role || !databaseUrl || !inputPath || !outputPath) {
  throw new Error("Set LC_BENCHMARK_ROLE, LC_BENCHMARK_ROLE_DATABASE_URL, LC_BENCHMARK_TASKS and LC_BENCHMARK_PROMPT_PACK.");
}
if (process.env.LC_BENCHMARK_CONFIRM_STAGING_READ !== "YES") {
  throw new Error("Set LC_BENCHMARK_CONFIRM_STAGING_READ=YES to authorize a read-only staging retrieval.");
}
const url = new URL(databaseUrl);
if (!["postgres:","postgresql:"].includes(url.protocol) || url.pathname !== "/agent_hq_staging") {
  throw new Error("Refusing non-staging database URL; expected PostgreSQL database agent_hq_staging.");
}
if (databaseUrl === process.env.DATABASE_URL) throw new Error("Benchmark role URL must not equal DATABASE_URL.");

const manifestRaw = await readFile(inputPath,"utf8");
const manifest = JSON.parse(manifestRaw);
const sourceManifestSha256 = createHash("sha256").update(manifestRaw).digest("hex");
if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.tasks) || manifest.tasks.length < 1 || manifest.tasks.length > 12) {
  throw new Error("Task manifest must be schemaVersion 1 with 1..12 frozen tasks.");
}
for (const item of manifest.tasks) {
  if (item.role !== role || typeof item.pairId !== "string" || !item.task || item.gold !== undefined || item.rubric !== undefined || item.requiredEvidence !== undefined || item.expectedOutcome !== undefined) {
    throw new Error("Each task must match the selected role and contain only blind task fields; grader fields are forbidden.");
  }
}

const sql = postgres(databaseUrl,{max:1,idle_timeout:5,connect_timeout:8});
let pack;
try {
  pack = await sql.begin(async tx => {
    await tx.unsafe("SET TRANSACTION READ ONLY");
    const [identity] = await tx.unsafe("SELECT current_database() AS database_name, public.agent_role_for_session() AS role");
    if (identity.database_name !== "agent_hq_staging" || identity.role !== role) {
      throw new Error("Database/worker identity mismatch; expected agent_hq_staging and role "+role);
    }
    const snapshot = await loadApprovedKnowledgeSnapshot({sql:tx,limit:6});
    if (snapshot.retrievalRole !== role) throw new Error("Approved-memory function returned unexpected role.");
    const pairs = manifest.tasks.map(item=>buildApprovedMemoryPair({task:item.task,role,pairId:item.pairId,snapshot}));
    return {
      benchmark:"PPF_PROFI_APPROVED_MEMORY_BLIND_PAIR_V1",
      mode:"read_only_staging_prompt_pack_only_no_model_calls",
      createdAt:new Date().toISOString(),
      database:"agent_hq_staging",
      role,
      sourceManifestSha256,
      builderVersion: "approved-memory-pair-v1",
      memorySnapshot:{retrievedAt:snapshot.retrievedAt,entryCount:snapshot.entryCount,limit:snapshot.limit,entries:snapshot.entries},
      tasks:pairs,
      warning:"Contains approved internal memory in treatment prompts. Store securely. No model/API request has been made."
    };
  });
} finally {
  await sql.end({timeout:5});
}
await writeFile(outputPath,JSON.stringify(pack,null,2)+"\n",{flag:"wx"});
console.log(JSON.stringify({status:"PROMPT_PACK_CREATED",output:outputPath,role,tasks:pack.tasks.length,memoryEntries:pack.memorySnapshot.entryCount,modelCalls:0,databaseWrites:0},null,2));
