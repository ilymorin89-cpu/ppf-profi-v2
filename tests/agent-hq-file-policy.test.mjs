import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, symlink, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { normalizeProjectRelativePath, isPathWithinRoot, isAllowedProjectExtension, readProjectFile } from "../scripts/agent-hq-file-policy.mjs";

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


test("reads a permitted file and reports its exact byte count", async () => {
  const root = await mkdtemp(join(tmpdir(), "agent-hq-policy-"));
  try {
    await mkdir(join(root, "docs"));
    await writeFile(join(root, "docs", "readme.md"), "safe content", "utf8");
    const result = await readProjectFile(root, "docs/readme.md");
    assert.deepEqual(result, { path: "docs/readme.md", bytes: 12, content: "safe content" });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rejects oversized files before reading their contents", async () => {
  const root = await mkdtemp(join(tmpdir(), "agent-hq-policy-"));
  try {
    await writeFile(join(root, "large.txt"), Buffer.alloc(1024 * 1024, 65));
    await assert.rejects(() => readProjectFile(root, "large.txt", 64), /exceeds 64 bytes/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rejects symlinks whose targets escape the project root", async () => {
  const root = await mkdtemp(join(tmpdir(), "agent-hq-policy-root-"));
  const outside = await mkdtemp(join(tmpdir(), "agent-hq-policy-outside-"));
  try {
    await writeFile(join(outside, "private.md"), "outside");
    await symlink(join(outside, "private.md"), join(root, "linked.md"));
    await assert.rejects(() => readProjectFile(root, "linked.md"), /escapes project root/);
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  }
});

test("rejects binary files and invalid byte limits", async () => {
  const root = await mkdtemp(join(tmpdir(), "agent-hq-policy-"));
  try {
    await writeFile(join(root, "binary.txt"), Buffer.from([65, 0, 66]));
    await assert.rejects(() => readProjectFile(root, "binary.txt"), /Binary project files/);
    await assert.rejects(() => readProjectFile(root, "binary.txt", 0), /Invalid project file size limit/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
