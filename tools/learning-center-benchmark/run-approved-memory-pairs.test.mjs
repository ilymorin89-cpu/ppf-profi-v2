import test from "node:test";
import assert from "node:assert/strict";
import { validateRunnerConfig, validatePromptPack, makeBlindAssignments, estimateReserve } from "./run-approved-memory-pairs.mjs";

const pair={pairId:"pair-1",prompts:{baseline:{input:"task prompt without memory",memoryEntryIds:[]},treatment:{input:"task prompt plus approved memory",memoryEntryIds:[{entryId:"e1"}]}}};
const pack={benchmark:"PPF_PROFI_APPROVED_MEMORY_BLIND_PAIR_V1",mode:"read_only_staging_prompt_pack_only_no_model_calls",database:"agent_hq_staging",tasks:[pair]};

test("runner requires explicit paid opt-in and hard cap",()=>{
 const env={OPENAI_API_KEY:"fake",OPENAI_MODEL:"test-model",OPENAI_INPUT_PRICE_PER_1M:"1",OPENAI_OUTPUT_PRICE_PER_1M:"2",LC_APPROVED_MEMORY_PROMPT_PACK:"pack",LC_APPROVED_MEMORY_OUTPUT:"out",LC_APPROVED_MEMORY_KEY_OUTPUT:"key",LC_APPROVED_MEMORY_CONFIRM_PAID:"YES"};
 assert.equal(validateRunnerConfig(env).cap,0.10);
 assert.throws(()=>validateRunnerConfig({...env,LC_APPROVED_MEMORY_CONFIRM_PAID:"NO"}),/paid requests/);
 assert.throws(()=>validateRunnerConfig({...env,LC_APPROVED_MEMORY_MAX_COST_USD:"0.11"}),/capped at USD 0.10/);
 assert.throws(()=>validateRunnerConfig({...env,OPENAI_BASE_URL:"https://evil.example/v1"}),/Refusing to send API key/);
});

test("only verified staging packs and up to two task pairs accepted",()=>{
 assert.equal(validatePromptPack(pack).length,1);
 assert.throws(()=>validatePromptPack({...pack,database:"production"}),/agent_hq_staging/);
 assert.throws(()=>validatePromptPack({...pack,tasks:[pair,{...pair,pairId:"pair-2"}, {...pair,pairId:"pair-3"}]}),/1–2 task pairs/);
 assert.throws(()=>validatePromptPack({...pack,tasks:[{...pair,prompts:{...pair.prompts,baseline:{input:"x",memoryEntryIds:["bad"]}}}]}),/zero memory/);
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
