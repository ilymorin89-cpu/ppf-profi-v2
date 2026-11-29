import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  approveLocalExperience,
  importLocalArtifacts,
  listLocalLearningRecords,
  searchLocalLearning
} from "../src/agent-hq/learning/local-learning-store.mjs";

test("local Learning Center stores candidates, deduplicates, and exposes approved knowledge only", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "ppf-learning-"));
  try {
    const items = [{
      artifact: { id: 41, created_by: "seo", title: "SEO audit", content: "Found indexing issues", evidence: [] },
      task: { id: 12, assigned_role: "seo", title: "Improve organic traffic", objective: "Increase qualified leads", status: "done" }
    }];
    const preview = await importLocalArtifacts({ items, directory, dryRun: true });
    assert.equal(preview.newRecords, 1);
    assert.equal((await listLocalLearningRecords({ directory })).length, 0);

    const imported = await importLocalArtifacts({ items, directory });
    assert.equal(imported.newRecords, 1);
    assert.equal(imported.records[0].outcomeStatus, "unknown");
    assert.equal((await importLocalArtifacts({ items, directory })).newRecords, 0);
    assert.equal((await searchLocalLearning({ query: "indexing", directory })).length, 0);

    const approved = await approveLocalExperience({
      id: imported.records[0].id, reviewer: "owner", directory
    });
    assert.equal(approved.status, "approved");
    assert.equal((await searchLocalLearning({ query: "indexing", directory })).length, 1);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
