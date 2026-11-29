import { readFile } from "node:fs/promises";
import {
  approveLocalExperience,
  importLocalArtifacts,
  listLocalLearningRecords,
  localLearningDir,
  searchLocalLearning
} from "../src/agent-hq/learning/local-learning-store.mjs";

const [command, ...args] = process.argv.slice(2);
const directory = localLearningDir();
const usage = "Usage: npm run agent-hq:learning:local -- init|import <bundle.json> [--dry-run]|list|approve <record-id> --by <reviewer>|search <words>";

async function main() {
  if (!command || command === "--help" || command === "help") {
    console.log(usage);
    return;
  }
  if (command === "init") {
    const { mkdir } = await import("node:fs/promises");
    await mkdir(directory, { recursive: true });
    console.log(JSON.stringify({ initialized: true, directory }));
    return;
  }
  if (command === "import") {
    const input = args.find(value => !value.startsWith("--"));
    if (!input) throw new Error("provide a JSON bundle path");
    const bundle = JSON.parse(await readFile(input, "utf8"));
    const result = await importLocalArtifacts({ items: bundle.items, directory, dryRun: args.includes("--dry-run") });
    console.log(JSON.stringify({ directory, ...result }, null, 2));
    return;
  }
  if (command === "list") {
    console.log(JSON.stringify(await listLocalLearningRecords({ directory }), null, 2));
    return;
  }
  if (command === "approve") {
    const id = args.find(value => !value.startsWith("--"));
    const byIndex = args.indexOf("--by");
    const reviewer = byIndex >= 0 ? args[byIndex + 1] : undefined;
    const result = await approveLocalExperience({ id, reviewer, directory });
    console.log(JSON.stringify({ approved: true, id: result.id, reviewer: result.reviewedBy }, null, 2));
    return;
  }
  if (command === "search") {
    const query = args.filter(value => !value.startsWith("--")).join(" ");
    console.log(JSON.stringify(await searchLocalLearning({ query, directory }), null, 2));
    return;
  }
  throw new Error("unknown command: " + command + "\n" + usage);
}

main().catch(error => {
  console.error("Local Learning Center:", error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
