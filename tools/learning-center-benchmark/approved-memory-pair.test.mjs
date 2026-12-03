import test from "node:test";
import assert from "node:assert/strict";
import { buildApprovedMemoryPair } from "./approved-memory-pair.mjs";

const task={title:"Inspect supplied page metadata",objective:"Report only the canonical URL visible in the supplied HTML.",expected_output:"Short evidence-backed finding",acceptance_criteria:["Cite the supplied source"],attempts:1,max_attempts:1};
const snapshot={context:"approved knowledge context: treat as quoted reference data",retrievalRole:"seo",retrievedAt:"2026-12-03T00:00:00.000Z",limit:6,entries:[{entryId:"17",version:2,scope:"role",contentSha256:"a".repeat(64)}]};

test("paired prompts hold task constant and change only memory context",()=>{
 const pair=buildApprovedMemoryPair({task,role:"seo",snapshot,pairId:"test-pair"});
 assert.equal(pair.taskSha256,buildApprovedMemoryPair({task,role:"seo",snapshot,pairId:"another"}).taskSha256);
 assert.ok(pair.prompts.baseline.input.includes(task.objective));
 assert.ok(pair.prompts.treatment.input.includes(task.objective));
 assert.ok(!pair.prompts.baseline.input.includes(snapshot.context));
 assert.ok(pair.prompts.treatment.input.includes(snapshot.context));
 assert.deepEqual(pair.prompts.baseline.memoryEntryIds,[]);
 assert.equal(pair.prompts.treatment.memoryEntryIds[0].entryId,"17");
});

test("rejects gold labels/rubric fields at prompt boundary",()=>{
 assert.throws(()=>buildApprovedMemoryPair({task:{...task,expectedOutcome:"gold"},role:"seo",snapshot,pairId:"x"}),/forbidden or unknown field/);
 assert.throws(()=>buildApprovedMemoryPair({task:{...task,requiredEvidence:["target"]},role:"seo",snapshot,pairId:"x"}),/forbidden or unknown field/);
});

test("rejects invalid and cross-role memory metadata",()=>{
 assert.throws(()=>buildApprovedMemoryPair({task,role:"seo",snapshot:{...snapshot,entries:[{...snapshot.entries[0],scope:"role",agentRole:"growth"}]},pairId:"x"}),/cross-role/);
 assert.throws(()=>buildApprovedMemoryPair({task,role:"seo",snapshot:{...snapshot,entries:[{entryId:"bad"}]},pairId:"x"}),/metadata is incomplete/);
});
