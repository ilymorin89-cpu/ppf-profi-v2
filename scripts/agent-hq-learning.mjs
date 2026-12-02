import postgres from "postgres";
import { collectCompletedArtifacts } from "../src/agent-hq/learning/learning-collector.mjs";
import { validateStagingDatabaseUrl, validateBatchSize } from "../src/agent-hq/learning/learning-core.mjs";

const args = new Set(process.argv.slice(2));
const apply = args.has("--apply");
const once = args.has("--once") || !args.has("--loop");
const intervalMs = Number(process.env.LEARNING_INTERVAL_MS || 6 * 60 * 60 * 1000);
const limit = validateBatchSize(process.env.LEARNING_BATCH_SIZE || 50);
const rawUrl = process.env.STAGING_DATABASE_URL;

if (args.has("--help")) {
  console.log("Learning Center (no model calls): set STAGING_DATABASE_URL to agent_hq_staging; default is dry-run. Use --apply to persist a bounded collection batch; --loop repeats at LEARNING_INTERVAL_MS.");
  process.exit(0);
}

let parsed;
try {
  parsed = validateStagingDatabaseUrl(rawUrl);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
if (!Number.isSafeInteger(intervalMs) || intervalMs < 60000) {
  throw new Error("LEARNING_INTERVAL_MS must be an integer >= 60000");
}

const sql = postgres(rawUrl, { max: 2, idle_timeout: 10, connect_timeout: 5 });
let stopping = false;
process.on("SIGINT", () => { stopping = true; });
process.on("SIGTERM", () => { stopping = true; });

async function waitForNextTick(milliseconds) {
  let remaining = milliseconds;
  while (remaining > 0 && !stopping) {
    const slice = Math.min(1000, remaining);
    await new Promise(resolve => setTimeout(resolve, slice));
    remaining -= slice;
  }
}

async function tick() {
  const result = await collectCompletedArtifacts({ sql, limit, dryRun: !apply });
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    database: parsed.pathname.slice(1),
    apply,
    ...result
  }));
}

try {
  do {
    await tick();
    if (once || stopping) break;
    await waitForNextTick(intervalMs);
  } while (!stopping);
} catch (error) {
  console.error("Learning Center tick failed:", error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
