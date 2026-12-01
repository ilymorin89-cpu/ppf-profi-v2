import assert from "node:assert/strict";
import { AGENT_ROLE_NAMES } from "./agent-hq-roles.mjs";
import {
  buildAgentTrainingContext,
  getTrainingCurriculumManifest
} from "../src/agent-hq/learning/agent-hq-training-curriculum.mjs";

const [command] = process.argv.slice(2);
if (command !== "check") {
  console.error("Usage: node scripts/agent-hq-training-local.mjs check");
  process.exitCode = 2;
} else {
  const manifest = getTrainingCurriculumManifest();
  assert.equal(manifest.roles.length, 19);
  assert.deepEqual(manifest.roles.map(item => item.role).sort(), [...AGENT_ROLE_NAMES].sort());
  for (const role of AGENT_ROLE_NAMES) {
    const context = buildAgentTrainingContext(role);
    assert.ok(context.length > 1000, "Training context unexpectedly short for " + role);
    assert.ok(context.includes("OUTPUT CONTRACT"));
  }
  console.log(JSON.stringify({
    ok: true,
    mode: "offline_instruction_curriculum_validation",
    providerCalls: 0,
    curriculumVersion: "2030.1.0",
    rolesValidated: manifest.roles.length,
    commonCompetencies: manifest.commonCompetencies,
    roleLessons: manifest.roles.reduce((sum, item) => sum + item.lessons, 0),
    note: "Validates role curriculum injection assets; does not fine-tune model weights."
  }, null, 2));
}
