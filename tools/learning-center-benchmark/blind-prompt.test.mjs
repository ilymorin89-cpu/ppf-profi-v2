import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildBlindPrompt } from "./blind-prompt.mjs";
const document=JSON.parse(await readFile(new URL("./fixtures/learning-cases.json",import.meta.url),"utf8"));
test("blind paired prompt withholds gold outcome and grader evidence fields",()=>{
 for(const id of ["LC01","LC06"]){
  const fixture=document.cases.find(x=>x.id===id);
  const baseline=buildBlindPrompt(fixture,"baseline"), treatment=buildBlindPrompt(fixture,"treatment");
  assert.ok(fixture.scenario && fixture.scenario.length>40, id+" needs concrete scenario");
  assert.ok(baseline.includes(fixture.scenario)); assert.ok(treatment.includes(fixture.scenario));
  assert.ok(!baseline.includes(fixture.expectedOutcome)); assert.ok(!treatment.includes(fixture.expectedOutcome));
  for(const field of fixture.requiredEvidence){assert.ok(!baseline.includes(field));assert.ok(!treatment.includes(field));}
  assert.ok(!baseline.includes(fixture.lesson)); assert.ok(treatment.includes(fixture.lesson));
 }
});
test("blind prompt rejects missing scenario and invalid arm",()=>{
 assert.throws(()=>buildBlindPrompt({id:"LCx"},"baseline"),/concrete scenario/);
 assert.throws(()=>buildBlindPrompt(document.cases[0],"unknown"),/arm must be/);
});
