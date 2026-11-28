import test from "node:test";
import assert from "node:assert/strict";
import { normalizeProjectRelativePath, isPathWithinRoot, isAllowedProjectExtension } from "../scripts/agent-hq-file-policy.mjs";

test("normalizes safe relative project paths", () => {
  assert.equal(normalizeProjectRelativePath("src/app/page.tsx"), "src/app/page.tsx");
  assert.equal(normalizeProjectRelativePath("docs\\agent-hq\\README.md"), "docs/agent-hq/README.md");
});

test("rejects traversal, absolute paths and sensitive files", () => {
  for (const value of ["../.env", "src/../../secret.txt", "/etc/passwd", "C:\\private\\key.txt", ".env.local", "secrets/token.txt", "src/private-key.ts"]) {
    assert.throws(() => normalizeProjectRelativePath(value));
  }
  assert.throws(() => normalizeProjectRelativePath(""));
  assert.throws(() => normalizeProjectRelativePath(null));
});

test("checks resolved paths remain within root", () => {
  assert.equal(isPathWithinRoot("/workspace/project", "/workspace/project/src/page.tsx"), true);
  assert.equal(isPathWithinRoot("/workspace/project", "/workspace/other/page.tsx"), false);
});

test("allows only approved text extensions", () => {
  assert.equal(isAllowedProjectExtension("src/page.tsx"), true);
  assert.equal(isAllowedProjectExtension("docs/README.md"), true);
  assert.equal(isAllowedProjectExtension("assets/photo.png"), false);
  assert.equal(isAllowedProjectExtension("data/database.sqlite"), false);
});
