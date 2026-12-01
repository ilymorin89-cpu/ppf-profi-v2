import { readFile, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { buildDailyPlan, loadFixtureSet } from "./engine.mjs";

const here = new URL(".", import.meta.url);
const fixturePath = new URL("./fixtures/scenarios.json", here);
const fixtureSet = JSON.parse(await readFile(fixturePath, "utf8"));
const scenarios = loadFixtureSet(fixtureSet);
const selectedId = process.argv[2] || "healthy-day";
const fixture = scenarios.find(item => item.id === selectedId);
if (!fixture) {
  console.error("Unknown scenario: " + selectedId);
  console.error("Available: " + scenarios.map(item => item.id).join(", "));
  process.exitCode = 2;
} else {
  const result = buildDailyPlan(fixture);
  const runId = new Date().toISOString().replaceAll(":", "-") + "-" + randomUUID().slice(0, 8);
  const outputDir = join(tmpdir(), "ppf-profi-digital-director", runId);
  await mkdir(outputDir, { recursive: true });
  const manifest = { run_id: runId, scenario_id: fixture.id, fixture_version: fixtureSet.version, mode: "DRY_RUN", network_access: false, task_dispatch: false, paid_api_calls: false, output_dir: outputDir };
  await writeFile(join(outputDir, "run-manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  await writeFile(join(outputDir, "daily-plan.json"), JSON.stringify(result.plan, null, 2) + "\n", "utf8");
  await writeFile(join(outputDir, "morning-brief.md"), result.morning + "\n", "utf8");
  await writeFile(join(outputDir, "daily-close.md"), result.evening + "\n", "utf8");
  console.log(JSON.stringify({ status: "DRY_RUN_COMPLETE", scenario: fixture.id, output_dir: outputDir, proposals: result.plan.top_outcomes.length + result.plan.supporting_tasks.length, owner_decisions: result.plan.owner_decisions.length, dispatch: false, network: false, paid_api: false }, null, 2));
}
