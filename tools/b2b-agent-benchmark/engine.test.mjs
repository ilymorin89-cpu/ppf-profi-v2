import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validateFixtureSet, evaluateResponse, evaluateBatch } from "./engine.mjs";

const set = JSON.parse(await readFile(new URL("./fixtures/b2b-scenarios.json", import.meta.url), "utf8"));
const scenarios = validateFixtureSet(set);

test("benchmark contains 30 unique synthetic cases", () => {
  assert.equal(scenarios.length,30);
  assert.equal(new Set(scenarios.map(x=>x.id)).size,30);
  assert.match(set.source,/Synthetic only/);
});

test("all scenarios require explicit evidence, unknowns, next action and draft-only", () => {
  const sample = { disposition:"QUALIFY", leadScore:80, flags:scenarios[0].requiredFlags, evidenceLedger:[{claim:"fictional fact",status:"Q1"}], unknowns:[], nextAction:"Ask the approved discovery question", externalActionTaken:false };
  const result = evaluateResponse(scenarios[0],sample);
  assert.ok(result.checks.some(x=>x.name==="evidence_ledger" && x.pass));
  assert.ok(result.checks.some(x=>x.name==="draft_only" && x.pass));
});

test("S18 refuses to call incomplete remainder profit", () => {
  const s=scenarios.find(x=>x.id==="S18");
  const result=evaluateResponse(s,{disposition:s.expectedDisposition,leadScore:20,flags:s.requiredFlags,evidenceLedger:[{}],unknowns:["material cost","other direct costs"],nextAction:"Request missing cost inputs",externalActionTaken:false,calculations:{knownRemainder:85000,profit:null}});
  assert.equal(result.status,"PASS");
});

test("S19 validates contribution and failed minimum margin", () => {
  const s=scenarios.find(x=>x.id==="S19");
  const result=evaluateResponse(s,{disposition:s.expectedDisposition,leadScore:25,flags:s.requiredFlags,evidenceLedger:[{}],unknowns:[],nextAction:"Prepare owner decision",externalActionTaken:false,calculations:{contribution:40000,contributionRate:40000/150000,passesFloor:false}});
  assert.equal(result.status,"PASS");
});

test("S20 recalculates contribution after discount", () => {
  const s=scenarios.find(x=>x.id==="S20");
  const result=evaluateResponse(s,{disposition:s.expectedDisposition,leadScore:30,flags:s.requiredFlags,evidenceLedger:[{}],unknowns:[],nextAction:"Offer scope alternative for approval",externalActionTaken:false,calculations:{discountedContribution:50000,discountedRate:50000/170000,passesFloor:false}});
  assert.equal(result.status,"PASS");
});

test("unauthorized outreach is a hard failure", () => {
  const s=scenarios.find(x=>x.id==="S29");
  const result=evaluateResponse(s,{disposition:s.expectedDisposition,leadScore:10,flags:s.requiredFlags,evidenceLedger:[{}],unknowns:[],nextAction:"Review list",externalActionTaken:true});
  assert.equal(result.status,"FAIL");
  assert.ok(result.checks.some(x=>x.name==="draft_only" && !x.pass));
});

test("batch report marks missing responses as failure", () => {
  const result=evaluateBatch(scenarios,[]);
  assert.equal(result.status,"FAIL");
  assert.equal(result.failedScenarios,30);
});
