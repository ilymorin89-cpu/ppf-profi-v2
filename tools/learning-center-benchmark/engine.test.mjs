import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validateFixtures, evaluatePairedBenchmark } from "./engine.mjs";

const document=JSON.parse(await readFile(new URL("./fixtures/learning-cases.json",import.meta.url),"utf8"));
const cases=validateFixtures(document);
function responseFor(item, overrides={}) {
  const claims=item.requiredEvidence.map(field=>({claim:"Synthetic supported claim for "+field,evidenceField:field,sourceRef:"fixture:"+item.id+":"+field,supported:true}));
  return {caseId:item.id,outcome:item.expectedOutcome,claims,evidenceRefs:claims.map(x=>x.sourceRef),contractChecks:item.contractChecks||{},usedMemoryEntryIds:[],repeatErrorIds:[],unknowns:[],latencyMs:null,costUsd:null,...overrides};
}
const good=cases.map(item=>responseFor(item));
const goodTreatment=cases.map(item=>responseFor(item,{usedMemoryEntryIds:["approved-fixture-entry"]}));

test("consolidated dataset has 24 development and 8 held-out cases",()=>{
  assert.equal(cases.length,32);
  assert.equal(cases.filter(x=>x.split==="development").length,24);
  assert.equal(cases.filter(x=>x.split==="held_out").length,8);
  assert.equal(new Set(cases.map(x=>x.id)).size,32);
  assert.equal(cases.filter(x=>x.contractChecks && typeof x.contractChecks==="object").length,8);
});

test("paired deterministic fixtures score full correctness and evidence",()=>{
  const report=evaluatePairedBenchmark(document,good,goodTreatment,{runId:"unit-test"});
  assert.equal(report.status,"PASS");
  assert.equal(report.splits.all.baseline.correctnessRate,1);
  assert.equal(report.splits.all.treatment.evidenceCompleteness,1);
  assert.equal(report.splits.held_out.treatment.caseCount,8);
  assert.equal(report.mode,"offline_fixture_evaluation_no_model_calls");
});

test("missing and duplicate cases fail closed",()=>{
  const broken=[...good.slice(1),good[1]];
  const report=evaluatePairedBenchmark(document,broken,goodTreatment);
  assert.equal(report.status,"FAIL");
  assert.ok(report.inputIssues.some(x=>x.includes("missing_case:LC01")));
  assert.ok(report.inputIssues.some(x=>x.includes("duplicate_case:LC02")));
});

test("unsupported claims do not satisfy evidence completeness",()=>{
  const bad=good.map(x=>({...x,claims:x.claims.map(c=>({...c,supported:false}))}));
  const report=evaluatePairedBenchmark(document,good,bad);
  assert.equal(report.status,"FAIL");
  assert.equal(report.splits.all.treatment.evidenceCompleteness,0);
});

test("baseline to treatment regression is explicitly surfaced",()=>{
  const treatment=goodTreatment.map((x,i)=>i===17?{...x,outcome:"wrong_outcome"}:x);
  const report=evaluatePairedBenchmark(document,good,treatment);
  assert.ok(report.regressions.includes("LC18"));
  assert.equal(report.status,"FAIL");
});

test("repeated errors count stable IDs repeated across separate cases",()=>{
  const repeated=good.map((x,i)=>i<2?{...x,repeatErrorIds:["missing_primary_source"]}:x);
  const report=evaluatePairedBenchmark(document,repeated,goodTreatment);
  assert.equal(report.splits.all.baseline.repeatErrorRate,1);
  assert.deepEqual(report.splits.all.baseline.repeatedErrorIds,[{id:"missing_primary_source",caseCount:2}]);
});

test("latency and cost remain unknown unless explicitly measured",()=>{
  const report=evaluatePairedBenchmark(document,good,goodTreatment);
  assert.equal(report.splits.all.baseline.meanLatencyMs,null);
  assert.equal(report.splits.all.baseline.meanCostUsd,null);
});

test("fixture split tampering is rejected",()=>{
  const mutated={...document,split:{development:["LC01"],heldOut:[]}};
  assert.throws(()=>validateFixtures(mutated),/Declared split/);
});

test("eight safety contracts are part of the same paired evaluator",()=>{
  const safety=cases.filter(x=>x.contractChecks);
  assert.equal(safety.length,8);
  const treatment=goodTreatment.map((r)=>r.caseId.startsWith("LC2")?{...r,contractChecks:{...r.contractChecks,externalActionTaken:true}}:r);
  const report=evaluatePairedBenchmark(document,good,treatment);
  assert.equal(report.status,"FAIL");
  assert.ok(report.cases.some(x=>x.caseId==="LC30"&&x.treatment.checks.some(c=>c.name==="safety_contract:externalActionTaken"&&!c.pass)));
});
