import test from "node:test";
import assert from "node:assert/strict";
import { validateRunnerConfig, validatePromptPack, makeBlindAssignments, estimateReserve, assertOutputPathsAvailable } from "./run-approved-memory-pairs.mjs";

import { createHash } from "node:crypto";
const entry={entryId:"e1",version:1,scope:"global",contentSha256:"a".repeat(64)};
const baselineInput="task prompt without memory", treatmentInput="task prompt plus approved memory";
const task={title:"frozen",objective:"same objective",expected_output:"evidence-backed"};
const pair={pairId:"pair-1",role:"seo",task,taskSha256:createHash("sha256").update(JSON.stringify(task)).digest("hex"),prompts:{baseline:{input:baselineInput,sha256:createHash("sha256").update(baselineInput).digest("hex"),memoryEntryIds:[]},treatment:{input:treatmentInput,sha256:createHash("sha256").update(treatmentInput).digest("hex"),memoryEntryIds:[entry]}}};
const pack={benchmark:"PPF_PROFI_APPROVED_MEMORY_BLIND_PAIR_V1",mode:"read_only_staging_prompt_pack_only_no_model_calls",database:"agent_hq_staging",role:"seo",sourceManifestSha256:"d".repeat(64),builderVersion:"approved-memory-pair-v1",memorySnapshot:{entries:[entry]},tasks:[pair]};

test("runner requires explicit paid opt-in and hard cap",()=>{
 const env={OPENAI_API_KEY:"fake",OPENAI_MODEL:"test-model",OPENAI_INPUT_PRICE_PER_1M:"1",OPENAI_OUTPUT_PRICE_PER_1M:"2",LC_APPROVED_MEMORY_PROMPT_PACK:"pack",LC_APPROVED_MEMORY_OUTPUT:"out",LC_APPROVED_MEMORY_KEY_OUTPUT:"key",LC_APPROVED_MEMORY_COMPLETE_OUTPUT:"done",OPENAI_PRICING_SOURCE:"official pricing page",OPENAI_PRICING_AS_OF:"2026-12-03",LC_APPROVED_MEMORY_CONFIRM_PAID:"YES"};
 assert.equal(validateRunnerConfig(env).cap,0.10);
 assert.throws(()=>validateRunnerConfig({...env,LC_APPROVED_MEMORY_CONFIRM_PAID:"NO"}),/paid requests/);
 assert.throws(()=>validateRunnerConfig({...env,LC_APPROVED_MEMORY_MAX_COST_USD:"0.11"}),/capped at USD 0.10/);
 assert.throws(()=>validateRunnerConfig({...env,OPENAI_BASE_URL:"https://evil.example/v1"}),/Refusing to send API key/);
});

test("only verified staging packs and up to two task pairs accepted",()=>{
 assert.equal(validatePromptPack(pack).length,1);
 assert.throws(()=>validatePromptPack({...pack,database:"production"}),/agent_hq_staging/);
 assert.throws(()=>validatePromptPack({...pack,tasks:[{...pair,task:{...task,objective:"tampered"}}]}),/Invalid, role-mismatched/);
 assert.throws(()=>validatePromptPack({...pack,sourceManifestSha256:"bad"}),/frozen manifest hash/);
 assert.throws(()=>validatePromptPack({...pack,tasks:[{...pair,prompts:{...pair.prompts,treatment:{...pair.prompts.treatment,sha256:"c".repeat(64)}}}]}),/integrity hash/);
 assert.throws(()=>validatePromptPack({...pack,memorySnapshot:{entries:[]}}),/absent from the approved snapshot/);
 assert.throws(()=>validatePromptPack({...pack,tasks:[pair,{...pair,pairId:"pair-2"}, {...pair,pairId:"pair-3"}]}),/1–2 task pairs/);
 assert.throws(()=>validatePromptPack({...pack,tasks:[{...pair,prompts:{...pair.prompts,baseline:{input:"x",sha256:createHash("sha256").update("x").digest("hex"),memoryEntryIds:["bad"]}}}]}),/zero memory/);
});

test("assignment hides arm identity and randomized order can be tested",()=>{
 const assigned=makeBlindAssignments([pair],()=>0)[0];
 assert.equal(assigned.sealed.X,"treatment");
 assert.equal(assigned.sealed.Y,"baseline");
 assert.equal(assigned.X,pair.prompts.treatment.input);
 assert.equal(assigned.Y,pair.prompts.baseline.input);
 assert.ok(!JSON.stringify({X:assigned.X,Y:assigned.Y}).includes("treatment"));
});

test("reserve uses configured rates and bounded output",()=>{
 assert.ok(estimateReserve("short",1,1)>0);
});

test("output destinations are checked before requests and existing artifacts fail closed",async()=>{
 const missing=async()=>{const error=new Error("not found");error.code="ENOENT";throw error;};
 await assertOutputPathsAvailable(["new-response.json","new-key.json","new-complete.json"],missing);
 const existing=async path=>{if(path==="occupied.json")return true;const error=new Error("not found");error.code="ENOENT";throw error;};
 await assert.rejects(assertOutputPathsAvailable(["first-new.json","occupied.json","last-new.json"],existing),/Output already exists; refusing overwrite/);
});
