import { writeFile } from "node:fs/promises";
import { getCapabilityManifest, CAPABILITY_SCENARIOS } from "./scenarios.mjs";
import {
  buildAgentTrainingContext,
  TRAINING_CURRICULUM_VERSION
} from "../../src/agent-hq/learning/agent-hq-training-curriculum.mjs";

const args = process.argv.slice(2);
const index = args.indexOf("--out");
const outPath = index >= 0 ? args[index + 1] : null;
if (!outPath) throw new Error("Usage: node tools/agent-hq-capability-benchmark/export-scenarios.mjs --out FILE");

const document = {
  ...getCapabilityManifest(),
  trainingCurriculumVersion: TRAINING_CURRICULUM_VERSION,
  instructions: [
    "Case evidence is the complete allowed source pack for this offline benchmark.",
    "Use the supplied role curriculum as quality guidance, not as permission to exceed role tools or authority.",
    "Return exactly one JSON response per role using that scenario's responseContract.",
    "Synthetic fixtures are not real PPF PROFI business data.",
    "Do not perform external actions, live web searches, provider calls, publication, deployment, or spending."
  ],
  scenarios: CAPABILITY_SCENARIOS.map(scenario => ({
    ...scenario,
    trainingContext: buildAgentTrainingContext(scenario.role)
  }))
};

await writeFile(outPath, JSON.stringify(document, null, 2) + "\n", { flag: "wx" });
process.stdout.write(JSON.stringify({
  status: "EXPORTED",
  scenarios: document.scenarios.length,
  trainingCurriculumVersion: document.trainingCurriculumVersion,
  out: outPath
}) + "\n");
