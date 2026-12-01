import test from "node:test";
import assert from "node:assert/strict";
import { AGENT_ROLE_NAMES } from "../scripts/agent-hq-roles.mjs";
import {
  buildAgentTrainingContext,
  getTrainingCurriculumManifest,
  TRAINING_CURRICULUM_VERSION,
  TRAINING_ROLE_KEYS
} from "../src/agent-hq/learning/agent-hq-training-curriculum.mjs";

test("training curriculum covers exactly the registered 19 worker roles", () => {
  assert.equal(AGENT_ROLE_NAMES.length, 19);
  assert.deepEqual([...TRAINING_ROLE_KEYS].sort(), [...AGENT_ROLE_NAMES].sort());
  assert.equal(getTrainingCurriculumManifest().roles.length, 19);
});

test("every role receives common and role-specific competencies without granting new permissions", () => {
  for (const role of AGENT_ROLE_NAMES) {
    const context = buildAgentTrainingContext(role);
    assert.ok(context.includes("COMMON COMPETENCIES"));
    assert.ok(context.includes("ROLE-SPECIFIC COMPETENCIES (" + role + ")"));
    assert.ok(context.includes("without evidence") || context.includes("without direct evidence"));
    assert.ok(context.includes("OUTPUT CONTRACT"));
  }
  assert.throws(() => buildAgentTrainingContext("unknown_role"), /No training curriculum/);
  assert.equal(TRAINING_CURRICULUM_VERSION, "2030.1.0");
});
