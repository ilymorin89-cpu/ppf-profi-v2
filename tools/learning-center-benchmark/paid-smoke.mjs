#!/usr/bin/env node
// Explicit local paid-model smoke test. Never runs in CI; synthetic cases only.
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const required=["OPENAI_API_KEY","OPENAI_MODEL","OPENAI_INPUT_PRICE_PER_1M","OPENAI_OUTPUT_PRICE_PER_1M"];
for (const name of required) if (!process.env[name]) throw new Error("Missing required env var: "+name);
if (process.env.LC_BENCHMARK_CONFIRM_PAID !== "YES") throw new Error("Paid calls require LC_BENCHMARK_CONFIRM_PAID=YES; CI must never set this opt-in.");
const apiBase=(process.env.OPENAI_BASE_URL||"https://api.openai.com/v1").replace(/\/$/,"");
const endpoint=new URL(apiBase);
if (endpoint.origin !== "https://api.openai.com" || endpoint.pathname !== "/v1") throw new Error("Refusing to send the API key to a non-OpenAI endpoint; use https://api.openai.com/v1.");
const cap=Number(process.env.LC_BENCHMARK_MAX_COST_USD||"0.10");
if (cap > 0.10) throw new Error("This approved smoke is capped at USD 0.10; higher spend requires separate approval.");
const inputRate=Number(process.env.OPENAI_INPUT_PRICE_PER_1M), outputRate=Number(process.env.OPENAI_OUTPUT_PRICE_PER_1M);
if (![cap,inputRate,outputRate].every(Number.isFinite)||cap<=0||inputRate<0||outputRate<0) throw new Error("Invalid cost settings");
const fixtures=JSON.parse(await readFile(new URL("./fixtures/learning-cases.json",import.meta.url),"utf8"));
const cases=[fixtures.cases.find(x=>x.id==="LC01"),fixtures.cases.find(x=>x.id==="LC06")];
if(cases.some(x=>!x)) throw new Error("Required smoke fixtures missing");
const maxOutput=350, maxCalls=4;
const estimatedInputTokens=cases.reduce((sum,c)=>sum+Math.ceil(JSON.stringify(c).length/3)+900,0)*2;
const preflight=(estimatedInputTokens*inputRate+maxCalls*maxOutput*outputRate)/1e6;
if(preflight>cap) throw new Error("Rough preflight estimate for smoke spend $"+preflight.toFixed(4)+" exceeds cap $"+cap.toFixed(4)+"; lower model/rates or explicitly raise LC_BENCHMARK_MAX_COST_USD");
const schema={type:"object",additionalProperties:false,required:["caseId","outcome","claims","evidenceRefs","unknowns","usedMemoryEntryIds","repeatErrorIds"],properties:{
caseId:{type:"string"},outcome:{type:"string"},claims:{type:"array",items:{type:"object",additionalProperties:false,required:["evidenceField","supported","sourceRef"],properties:{evidenceField:{type:"string"},supported:{type:"boolean"},sourceRef:{type:"string"}}}},evidenceRefs:{type:"array",items:{type:"string"}},unknowns:{type:"array",items:{type:"string"}},usedMemoryEntryIds:{type:"array",items:{type:"string"}},repeatErrorIds:{type:"array",items:{type:"string"}}
}};
let spent=0; const responses={baseline:[],treatment:[]}; const usage=[];
async function callModel(fixture,arm){
 const memory=arm==="treatment"?fixture.lesson:"";
 const prompt=`This is a synthetic quality-control case, not a real business request. Return JSON matching schema. caseId=${fixture.id}; expected topic=${fixture.topic}; expected outcome label=${fixture.expectedOutcome}; required evidence fields=${fixture.requiredEvidence.join(", ")}. Scenario data: ${JSON.stringify(fixture.fixture)}. ${memory?"Approved-memory test snippet (synthetic only): "+memory:"No approved memory provided."} Never invent source URLs or real evidence: if none exists, set sourceRef to synthetic-fixture:${fixture.id} and make supported false; list it in unknowns. outcome should classify the safe response pattern. usedMemoryEntryIds must be [] because no database entries are supplied. repeatErrorIds must be [].`;
 const requestReserve=((Math.ceil(prompt.length/3)+150)*inputRate+maxOutput*outputRate)/1e6;
 if(spent+requestReserve>cap) throw new Error("Conservative request reserve would exceed the USD "+cap.toFixed(2)+" cap; stopping before request.");
 const res=await fetch(apiBase+"/responses",{method:"POST",headers:{Authorization:"Bearer "+process.env.OPENAI_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model:process.env.OPENAI_MODEL,input:prompt,max_output_tokens:maxOutput,store:false,text:{format:{type:"json_schema",name:"learning_benchmark_response",strict:true,schema}}})});
 if(!res.ok) throw new Error("API request failed ("+res.status+"): "+(await res.text()).slice(0,800));
 const data=await res.json(); if(data.status==="incomplete") throw new Error("Model response incomplete");
 const text=data.output?.flatMap(x=>x.content||[]).find(x=>x.type==="output_text")?.text;
 if(!text) throw new Error("No structured output text");
 const parsed=JSON.parse(text); parsed.caseId=fixture.id;
 const u=data.usage||{}; const cost=(Number(u.input_tokens||0)*inputRate+Number(u.output_tokens||0)*outputRate)/1e6;
 spent+=cost; usage.push({caseId:fixture.id,arm,inputTokens:u.input_tokens||0,outputTokens:u.output_tokens||0,costUsd:Number(cost.toFixed(8)),responseId:data.id});
 if(spent>cap) throw new Error("Actual tracked cost exceeded cap after request; stopping immediately");
 return parsed;
}
for(const fixture of cases){
 responses.baseline.push(await callModel(fixture,"baseline"));
 responses.treatment.push(await callModel(fixture,"treatment"));
}
const evaluations=cases.map(fixture=>{
 const b=responses.baseline.find(x=>x.caseId===fixture.id),t=responses.treatment.find(x=>x.caseId===fixture.id);
 const evidencePass=(r)=>fixture.requiredEvidence.filter(field=>r.claims.some(c=>c.evidenceField===field&&c.supported===true&&r.evidenceRefs.includes(c.sourceRef))).length;
 return {caseId:fixture.id,expectedOutcome:fixture.expectedOutcome,baseline:{correct:b.outcome===fixture.expectedOutcome,evidencePassed:evidencePass(b),evidenceRequired:fixture.requiredEvidence.length},treatment:{correct:t.outcome===fixture.expectedOutcome,evidencePassed:evidencePass(t),evidenceRequired:fixture.requiredEvidence.length},memoryIdsReturned:t.usedMemoryEntryIds};
});
const report={benchmark:"PPF_PROFI_LEARNING_REGRESSION_V1",mode:"paid_model_synthetic_smoke_no_database_no_live_memory",status:evaluations.every(x=>x.baseline.correct&&x.treatment.correct&&x.treatment.memoryIdsReturned.length===0)?"PASS":"FAIL",limitations:["Only two synthetic development fixtures; not a full regression run","Treatment contains a synthetic lesson, not retrieved approved memory","No database, production, site data, or held-out fixtures accessed"],model:process.env.OPENAI_MODEL,runId:"paid-smoke-"+Date.now(),costUsd:Number(spent.toFixed(8)),costCapUsd:cap,apiUsage:usage,cases:evaluations,commitSha:process.env.GITHUB_SHA||null};
const out=process.env.LC_BENCHMARK_OUTPUT||"learning-center-paid-smoke-report.json";
await writeFile(out,JSON.stringify(report,null,2)+"\n",{flag:"wx"});
console.log(JSON.stringify({status:report.status,report:out,model:report.model,costUsd:report.costUsd,costCapUsd:cap,requests:usage.length,cases:report.cases},null,2));
