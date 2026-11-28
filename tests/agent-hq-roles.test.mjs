import test from "node:test";
import assert from "node:assert/strict";
import { AGENT_ROLES, AGENT_ROLE_NAMES } from "../scripts/agent-hq-roles.mjs";

test("Agent HQ registry contains exactly the 19 supported worker roles", () => {
  assert.equal(AGENT_ROLE_NAMES.length, 19);
  assert.equal(new Set(AGENT_ROLE_NAMES).size, 19);
  for (const [role, instruction] of Object.entries(AGENT_ROLES)) {
    assert.match(role, /^[a-z_]+$/);
    assert.equal(typeof instruction, "string");
    assert.ok(instruction.trim().length >= 20, `Missing instruction for ${role}`);
  }
});
