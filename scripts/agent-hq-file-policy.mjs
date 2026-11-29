import { constants } from "node:fs";
import { open, realpath, stat } from "node:fs/promises";
import { relative, isAbsolute, resolve, sep, extname } from "node:path";

const blockedDirectories = new Set([".git", "node_modules", ".next", ".vercel", "secrets", "credentials"]);
const allowedExtensions = new Set([".md", ".mjs", ".js", ".ts", ".tsx", ".json", ".sql", ".yml", ".yaml", ".txt", ".css"]);

export function normalizeProjectRelativePath(input) {
  if (typeof input !== "string" || !input.trim() || input.includes("\0")) {
    throw new Error("Project file read is not permitted");
  }
  const normalized = input.replaceAll("\\", "/");
  const parts = normalized.split("/");
  const filename = parts.at(-1) || "";
  if (
    normalized.startsWith("/") ||
    parts.some(part => !part || part === "." || part === ".." || blockedDirectories.has(part.toLowerCase()) ||
      /(^|[._-])(env|secret|credential|private|token|key)([._-]|$)/i.test(part)) ||
    /^[a-z]:\//i.test(normalized) ||
    /(^|[._-])(env|secret|credential|private|token|key)([._-]|$)/i.test(filename)
  ) {
    throw new Error("Project file path is outside the permitted read-only file policy");
  }
  return normalized;
}

export function isPathWithinRoot(root, candidate) {
  const rel = relative(resolve(root), resolve(candidate));
  return rel === "" || (!isAbsolute(rel) && rel !== ".." && !rel.startsWith(`..${sep}`));
}

export function isAllowedProjectExtension(pathname) {
  const name = pathname.toLowerCase();
  const dot = name.lastIndexOf(".");
  return dot >= 0 && allowedExtensions.has(name.slice(dot));
}

function sameFile(left, right) {
  return left.dev === right.dev && left.ino === right.ino;
}

export async function readProjectFile(root, input, maxBytes = 64 * 1024) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new Error("Invalid project file size limit");
  }

  const relativePath = normalizeProjectRelativePath(input);
  const candidate = resolve(root, relativePath);
  if (!isPathWithinRoot(root, candidate)) {
    throw new Error("Project file path escapes project root");
  }

  const actualPath = await realpath(candidate);
  if (!isPathWithinRoot(root, actualPath)) {
    throw new Error("Project file symlink escapes project root");
  }
  if (!isAllowedProjectExtension(extname(actualPath))) {
    throw new Error("File extension is not allowed for project reading");
  }

  // O_NOFOLLOW prevents a final-component symlink from being swapped in after realpath.
  const flags = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0);
  const handle = await open(actualPath, flags);
  try {
    const openedStat = await handle.stat();
    if (!openedStat.isFile()) {
      throw new Error("Only regular project files can be read");
    }
    // Reject oversized files before allocating or reading their contents.
    if (openedStat.size > maxBytes) {
      throw new Error(`Project file exceeds ${maxBytes} bytes`);
    }

    // Verify the canonical path still resolves to the same inode we opened.
    const verifiedPath = await realpath(actualPath);
    if (!isPathWithinRoot(root, verifiedPath) || verifiedPath !== actualPath) {
      throw new Error("Project file path changed during validation");
    }
    const currentPathStat = await stat(actualPath);
    if (!sameFile(openedStat, currentPathStat)) {
      throw new Error("Project file changed during validation");
    }

    // Bound the read itself too, in case the file grows after fstat().
    const buffer = Buffer.alloc(maxBytes + 1);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    if (bytesRead > maxBytes) {
      throw new Error(`Project file exceeds ${maxBytes} bytes`);
    }
    const file = buffer.subarray(0, bytesRead);
    if (file.includes(0)) {
      throw new Error("Binary project files are not permitted");
    }
    return { path: relativePath, bytes: bytesRead, content: file.toString("utf8") };
  } finally {
    await handle.close();
  }
}
