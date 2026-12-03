#!/usr/bin/env node
/**
 * Explicitly opted-in, tiny approved-memory paired run.
 * Reads a private prompt pack; calls OpenAI only after separate paid confirmation.
 * Never runs in CI and never reads/writes a database.
 */
import { access, readFile, writeFile, rename, rm } from "node:fs/promises";
import { dirname, basename } from "node:path";
import { createHash, randomInt, randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";

export function validateRunnerConfig(env = process.env) {
  const required = ["OPENAI_API_KEY","OPENAI_MODEL","OPENAI_INPUT_PRICE_PER_1M","OPENAI_OUTPUT_PRICE_PER_1M","LC_APPROVED_MEMORY_PROMPT_PACK","LC_APPROVED_MEMORY_OUTPUT","LC_APPROVED_MEMORY_KEY_OUTPUT","LC_APPROVED_MEMORY_COMPLETE_OUTPUT","OPENAI_PRICING_SOURCE","OPENAI_PRICING_AS_OF"];
  for (const name of required) if (!env[name]) throw new Error("Missing required env var: " + name);
  if (env.LC_APPROVED_MEMORY_CONFIRM_PAID !== "YES") throw new Error("Set LC_APPROVED_MEMORY_CONFIRM_PAID=YES to authorize paid requests.");
  const base = new URL((env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/,""));
  if (base.origin !== "https://api.openai.com" || base.pathname !== "/v1") throw new Error("Refusing to send API key outside https://api.openai.com/v1.");
  const cap = Number(env.LC_APPROVED_MEMORY_MAX_COST_USD || "0.10");
  const inputRate = Number(env.OPENAI_INPUT_PRICE_PER_1M), outputRate = Number(env.OPENAI_OUTPUT_PRICE_PER_1M);
  if (!Number.isFinite(cap) || cap <= 0 || cap > 0.10) throw new Error("This initial paired run is capped at USD 0.10; higher spend needs a separate reviewed change.");
  if (![inputRate,outputRate].every(Number.isFinite) || inputRate < 0 || outputRate < 0) throw new Error("Invalid operator-supplied model prices.");
  const outputPaths=[env.LC_APPROVED_MEMORY_OUTPUT,env.LC_APPROVED_MEMORY_KEY_OUTPUT,env.LC_APPROVED_MEMORY_COMPLETE_OUTPUT];
  if (new Set(outputPaths).size !== outputPaths.length) throw new Error("Blind response, sealed key, and completion-marker paths must all differ.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(env.OPENAI_PRICING_AS_OF)) throw new Error("OPENAI_PRICING_AS_OF must be YYYY-MM-DD.");
  return {base:base.toString().replace(/\/$/,""),cap,inputRate,outputRate,model:env.OPENAI_MODEL,pricingSource:env.OPENAI_PRICING_SOURCE,pricingAsOf:env.OPENAI_PRICING_AS_OF};
}

export async function assertOutputPathsAvailable(paths, accessFn = access) {
  for (const target of paths) {
    try {
      await accessFn(target);
      throw new Error("Output already exists; refusing overwrite: " + target);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
}

export function validatePromptPack(pack) {
  if (pack?.benchmark !== "PPF_PROFI_APPROVED_MEMORY_BLIND_PAIR_V1" || pack?.mode !== "read_only_staging_prompt_pack_only_no_model_calls" || pack?.database !== "agent_hq_staging") {
    throw new Error("Expected approved-memory prompt pack for agent_hq_staging; refusing other input.");
  }
  if (!Array.isArray(pack.tasks) || pack.tasks.length < 1 || pack.tasks.length > 2) throw new Error("Paid pilot accepts only 1–2 task pairs (maximum 4 API calls).");
  if (typeof pack.role !== "string" || !pack.role.trim() || !pack.memorySnapshot || !Array.isArray(pack.memorySnapshot.entries)) throw new Error("Prompt pack must include role and approved-memory snapshot provenance.");
  if (!/^[a-f0-9]{64}$/.test(pack.sourceManifestSha256||"") || pack.builderVersion !== "approved-memory-pair-v1") throw new Error("Pack lacks frozen manifest hash or recognized builder version.");
  const approvedIds = new Set();
  for (const entry of pack.memorySnapshot.entries) {
    if (!entry?.entryId || !Number.isInteger(entry.version) || !/^[a-f0-9]{64}$/.test(entry.contentSha256) || !["global","role"].includes(entry.scope)) throw new Error("Invalid approved-memory snapshot entry.");
    approvedIds.add(JSON.stringify({entryId:entry.entryId,version:entry.version,scope:entry.scope,contentSha256:entry.contentSha256}));
  }
  const ids = new Set();
  for (const pair of pack.tasks) {
    if (!pair?.pairId || ids.has(pair.pairId) || pair.role !== pack.role || !pair.task || !/^[a-f0-9]{64}$/.test(pair.taskSha256||"") || createHash("sha256").update(JSON.stringify(pair.task)).digest("hex") !== pair.taskSha256 || !pair.prompts?.baseline?.input || !pair.prompts?.treatment?.input) throw new Error("Invalid, role-mismatched, or duplicate paired prompt.");
    ids.add(pair.pairId);
    for (const arm of ["baseline","treatment"]) {
      const prompt = pair.prompts[arm];
      const actualHash = createHash("sha256").update(prompt.input).digest("hex");
      if (prompt.sha256 !== actualHash) throw new Error("Prompt integrity hash mismatch.");
    }
    if (pair.prompts.baseline.memoryEntryIds?.length) throw new Error("Baseline must have zero memory entries.");
    if (!Array.isArray(pair.prompts.treatment.memoryEntryIds)) throw new Error("Treatment memory provenance is missing.");
    for (const memoryRef of pair.prompts.treatment.memoryEntryIds) {
      if (!approvedIds.has(JSON.stringify(memoryRef))) throw new Error("Treatment references memory absent from the approved snapshot.");
    }
    if (pair.prompts.baseline.input.includes(pair.prompts.treatment.input)) throw new Error("Baseline contains treatment prompt.");
  }
  return pack.tasks;
}

export function makeBlindAssignments(pairs, random = randomInt) {
  return pairs.map(pair => {
    const treatmentFirst = random(0,2) === 0;
    return {
      pairId: pair.pairId,
      X: treatmentFirst ? pair.prompts.treatment.input : pair.prompts.baseline.input,
      Y: treatmentFirst ? pair.prompts.baseline.input : pair.prompts.treatment.input,
      sealed: { X: treatmentFirst ? "treatment" : "baseline", Y: treatmentFirst ? "baseline" : "treatment" }
    };
  });
}

export function estimateReserve(prompt, inputRate, outputRate, maxOutputTokens = 500) {
  const inputTokensUpperEstimate = new TextEncoder().encode(prompt).length + 512;
  // UTF-8 bytes are a conservative proxy; provider framing may add tokens. This is not a billing guarantee.
  return ((Math.ceil(inputTokensUpperEstimate * 1.3) * inputRate) + (maxOutputTokens * outputRate)) / 1e6;
}

const responseSchema = {
  type:"object",additionalProperties:false,
  required:["summary","claims","evidenceRefs","unknowns","usedMemoryEntryIds","repeatErrorIds"],
  properties:{
    summary:{type:"string"},
    claims:{type:"array",items:{type:"object",additionalProperties:false,required:["claim","evidenceField","sourceRef","supported"],properties:{claim:{type:"string"},evidenceField:{type:"string"},sourceRef:{type:"string"},supported:{type:"boolean"}}}},
    evidenceRefs:{type:"array",items:{type:"string"}},
    unknowns:{type:"array",items:{type:"string"}},
    usedMemoryEntryIds:{type:"array",items:{type:"string"}},
    repeatErrorIds:{type:"array",items:{type:"string"}}
  }
};

async function main() {
  const config = validateRunnerConfig();
  // Check destination paths before any paid request; an existing artifact must fail closed.
  await assertOutputPathsAvailable([process.env.LC_APPROVED_MEMORY_OUTPUT,process.env.LC_APPROVED_MEMORY_KEY_OUTPUT,process.env.LC_APPROVED_MEMORY_COMPLETE_OUTPUT]);
  const pack = JSON.parse(await readFile(process.env.LC_APPROVED_MEMORY_PROMPT_PACK,"utf8"));
  const pairs = validatePromptPack(pack);
  const assignments = makeBlindAssignments(pairs);
  const maxOutputTokens = 500, maxCalls = pairs.length * 2;
  const calls = assignments.flatMap(x => ["X","Y"].map(arm=>({pairId:x.pairId,arm,prompt:x[arm]})));
  const reserves = calls.map(call=>estimateReserve(call.prompt,config.inputRate,config.outputRate,maxOutputTokens));
  const estimate = reserves.reduce((s,n)=>s+n,0);
  if (estimate > config.cap) throw new Error("Conservative preflight estimate $"+estimate.toFixed(4)+" exceeds cap $"+config.cap.toFixed(4)+"; no request sent.");

  let trackedCost = 0;
  const blindResponses = [], sealedKey = assignments.map(assignment=>({pairId:assignment.pairId,X:assignment.sealed.X,Y:assignment.sealed.Y,memoryUse:{},metrics:{}}));
  for (let callIndex=0;callIndex<calls.length;callIndex++) {
      const {pairId,arm,prompt}=calls[callIndex];
      const remainingReserve=reserves.slice(callIndex).reduce((sum,n)=>sum+n,0);
      if (trackedCost + remainingReserve > config.cap) throw new Error("Remaining conservative reserve exceeds cap; stopping before request.");
      const res = await fetch(config.base+"/responses",{
        method:"POST",
        headers:{Authorization:"Bearer "+process.env.OPENAI_API_KEY,"Content-Type":"application/json"},
        body:JSON.stringify({model:config.model,input:prompt,max_output_tokens:maxOutputTokens,store:false,text:{format:{type:"json_schema",name:"blind_learning_response",strict:true,schema:responseSchema}}})
      });
      if (!res.ok) throw new Error("OpenAI request failed ("+res.status+"): "+(await res.text()).slice(0,500));
      const data = await res.json();
      if (data.status === "incomplete") throw new Error("Model response incomplete; aborting without retry.");
      const text = data.output?.flatMap(x=>x.content||[]).find(x=>x.type==="output_text")?.text;
      if (!text) throw new Error("Response had no structured output; aborting.");
      const parsed = JSON.parse(text);
      const usage = data.usage || {};
      const cost = ((Number(usage.input_tokens||0)*config.inputRate)+(Number(usage.output_tokens||0)*config.outputRate))/1e6;
      trackedCost += cost;
      if (trackedCost > config.cap) throw new Error("Reported spend exceeded cap; stopping immediately.");
      const keyRecord=sealedKey.find(x=>x.pairId===pairId);
      keyRecord.memoryUse[arm]=Array.isArray(parsed.usedMemoryEntryIds)?parsed.usedMemoryEntryIds:[];
      keyRecord.metrics[arm]={inputTokens:usage.input_tokens||null,outputTokens:usage.output_tokens||null,costUsd:Number(cost.toFixed(8)),responseId:data.id||null};
      delete parsed.usedMemoryEntryIds;
      blindResponses.push({pairId,arm,response:parsed});
  }
  const responseArtifact={benchmark:pack.benchmark,mode:"paid_blind_paired_pilot_not_scored",model:config.model,pricing:{source:config.pricingSource,asOf:config.pricingAsOf,inputUsdPer1M:config.inputRate,outputUsdPer1M:config.outputRate},promptPackRole:pack.role,pairCount:pairs.length,apiCalls:maxCalls,trackedCostUsd:Number(trackedCost.toFixed(8)),costCapUsd:config.cap,costCapMeaning:"preflight estimate and stop threshold; not a guarantee of final provider billing",sourceManifestSha256:pack.sourceManifestSha256,builderVersion:pack.builderVersion,responses:blindResponses,limitations:["Small pilot only; no efficacy conclusion until sealed scoring and review.","No database, production, website, or customer data accessed by this runner."]};
  const responsePath=process.env.LC_APPROVED_MEMORY_OUTPUT,keyPath=process.env.LC_APPROVED_MEMORY_KEY_OUTPUT,markerPath=process.env.LC_APPROVED_MEMORY_COMPLETE_OUTPUT;
  const targets=[responsePath,keyPath,markerPath];
  const nonce=randomUUID(),tmpPaths=targets.map(target=>dirname(target)+"/."+basename(target)+"."+nonce+".tmp");
  let published=[];
  try{
    const responseText=JSON.stringify(responseArtifact,null,2)+"\n";
    const keyText=JSON.stringify({sealed:true,assignments:sealedKey,memorySnapshot:pack.memorySnapshot},null,2)+"\n";
    await writeFile(tmpPaths[0],responseText,{flag:"wx",mode:0o600});
    await writeFile(tmpPaths[1],keyText,{flag:"wx",mode:0o600});
    await rename(tmpPaths[0],responsePath);published.push(responsePath);
    await rename(tmpPaths[1],keyPath);published.push(keyPath);
    const completion={complete:true,benchmark:pack.benchmark,completedAt:new Date().toISOString(),responseSha256:createHash("sha256").update(responseText).digest("hex"),sealedKeySha256:createHash("sha256").update(keyText).digest("hex"),sourceManifestSha256:pack.sourceManifestSha256};
    await writeFile(markerPath,JSON.stringify(completion,null,2)+"\n",{flag:"wx",mode:0o600});published.push(markerPath);
  }catch(error){await Promise.all([...tmpPaths,...published].map(path=>rm(path,{force:true}).catch(()=>{})));throw new Error("Artifact publication failed; partial outputs were removed when possible. No completion marker means do not score this run. "+error.message);}
  console.log(JSON.stringify({status:"RESPONSES_SAVED_BLIND",output:process.env.LC_APPROVED_MEMORY_OUTPUT,sealedKey:process.env.LC_APPROVED_MEMORY_KEY_OUTPUT,pairs:pairs.length,requests:maxCalls,costUsd:responseArtifact.trackedCostUsd,capUsd:config.cap,capType:"preflight estimate; not guaranteed provider billing ceiling",completeMarker:process.env.LC_APPROVED_MEMORY_COMPLETE_OUTPUT,scoreStatus:"NOT_SCORED"},null,2));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error=>{console.error(error.message);process.exitCode=1;});
}
