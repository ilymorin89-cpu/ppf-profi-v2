import postgres from "postgres";
import { validateStagingDatabaseUrl, validateBatchSize } from "../src/agent-hq/learning/learning-core.mjs";
import { reviewExperienceBatch } from "../src/agent-hq/learning/learning-reviewer.mjs";

const args = new Set(process.argv.slice(2));
if (args.has("--help")) {
  console.log("Read-only Learning Center evidence gate. Requires STAGING_DATABASE_URL for agent_hq_staging. Reads candidate experience records only; never writes, approves or publishes knowledge.");
  process.exit(0);
}
const rawUrl = process.env.STAGING_DATABASE_URL;
let parsed;
try {
  parsed = validateStagingDatabaseUrl(rawUrl);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
const limit = validateBatchSize(process.env.LEARNING_REVIEW_BATCH_SIZE || 50, 50, 250);
const sql = postgres(rawUrl, {
  max: 1,
  idle_timeout: 10,
  connect_timeout: 5,
  connection: { options: "-c default_transaction_read_only=on" }
});

try {
  const records = await sql`
    SELECT e.id, e.observation_id, e.agent_role, e.objective, e.outcome_status,
           e.lesson, e.confidence, e.evidence, e.review_status
    FROM public.agent_experience_records e
    WHERE e.review_status='candidate'
    ORDER BY e.created_at ASC, e.id ASC
    LIMIT ${limit}
  `;
  const reviewed = reviewExperienceBatch(records, limit);
  const eligible = reviewed.filter(item => item.verdict === "eligible_for_owner_review");
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    database: parsed.pathname.slice(1),
    mode: "read_only",
    reviewerVersion: "deterministic-evidence-gate/1.0",
    scanned: reviewed.length,
    eligibleForOwnerReview: eligible.length,
    insufficientData: reviewed.length - eligible.length,
    proposals: eligible,
    note: "Eligibility is not approval. No records were written, approved, versioned or published."
  }, null, 2));
} catch (error) {
  console.error("Learning review failed:", error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
