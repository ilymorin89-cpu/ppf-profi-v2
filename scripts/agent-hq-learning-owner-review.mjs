import postgres from "postgres";
import { ownerReviewExperience } from "../src/agent-hq/learning/learning-owner-approval.mjs";
import { validateStagingDatabaseUrl } from "../src/agent-hq/learning/learning-core.mjs";

const args = process.argv.slice(2);
const value = key => {
  const index = args.indexOf(key);
  return index < 0 ? undefined : args[index + 1];
};
if (args.includes("--help")) {
  console.log("Owner-controlled Learning Center review. Usage: node scripts/agent-hq-learning-owner-review.mjs --id <experience-id> --decision approve|reject|revise. Requires STAGING_DATABASE_URL, LEARNING_OWNER_ID and an explicit typed confirmation for approve/reject. Never targets production.");
  process.exit(0);
}
const id = value("--id");
const decision = value("--decision");
const ownerId = value("--owner");
const confirmation = value("--confirm");
const databaseUrl = process.env.STAGING_DATABASE_URL;
try {
  validateStagingDatabaseUrl(databaseUrl);
  if (!process.env.LEARNING_OWNER_ID) throw new Error("LEARNING_OWNER_ID must be configured by the staging operator");
  const sql = postgres(databaseUrl, {
    max: 1,
    idle_timeout: 5,
    connect_timeout: 5,
    connection: { options: "-c default_transaction_read_only=off" }
  });
  try {
    const result = await ownerReviewExperience(sql, {
      databaseUrl, experienceId: id, decision, ownerId,
      configuredOwnerId: process.env.LEARNING_OWNER_ID,
      confirmation
    });
    console.log(JSON.stringify(result, null, 2));
  } finally {
    await sql.end({ timeout: 5 });
  }
} catch (error) {
  console.error("Owner review blocked:", error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
