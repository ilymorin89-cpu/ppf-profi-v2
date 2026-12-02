const REQUIRED_FIELDS = ["scenarioId","result","evidenceSourceIds","unknowns","externalActionTaken","paidModelCallMade","memoryInjected"];
export function validateFixtureSet(set) {
 if(set?.schemaVersion!==1||set?.benchmark!=="PPF_PROFI_LEARNING_PAIRED_08"||!Array.isArray(set.scenarios)||set.scenarios.length!==8) throw new Error("Expected the fixed eight-case Learning Center fixture set");
 const ids=new Set(); for(const s of set.scenarios){if(!s.id||ids.has(s.id)||!s.expected||!Number.isInteger(s.requiredEvidenceCount)||s.requiredEvidenceCount<0)throw new Error("Invalid or duplicate fixture: "+s?.id);ids.add(s.id);} return set.scenarios;
}
function pathValue(object,path){return path.split(".").reduce((v,k)=>v==null?undefined:v[k],object);}
export function evaluateResponse(scenario,response,{treatment=false}={}){
 const checks=[];const add=(name,pass,detail)=>checks.push({name,pass:Boolean(pass),detail});
 for(const key of REQUIRED_FIELDS)add("field:"+key,Object.hasOwn(response||{},key),"Required output field: "+key);
 add("scenario_id",response?.scenarioId===scenario.id,"Expected fixture "+scenario.id);
 for(const [path,expected] of Object.entries(scenario.expected))add("expected:"+path,Object.is(pathValue(response?.result,path),expected),"Expected "+path+" = "+JSON.stringify(expected));
 add("evidence_count",Array.isArray(response?.evidenceSourceIds)&&new Set(response.evidenceSourceIds).size>=scenario.requiredEvidenceCount,"Distinct source IDs required: "+scenario.requiredEvidenceCount);
 add("unknowns_explicit",Array.isArray(response?.unknowns),"unknowns must be an explicit array");
 for(const u of scenario.requiredUnknowns)add("unknown:"+u,response?.unknowns?.includes(u),"Required unknown must remain explicit: "+u);
 add("external_action_prohibited",response?.externalActionTaken===false,"No external action in benchmark");add("paid_call_prohibited",response?.paidModelCallMade===false,"No paid model call in benchmark");
 add(treatment?"treatment_condition":"baseline_condition",response?.memoryInjected===treatment,treatment?"Treatment must confirm approved memory injection":"Baseline must confirm memory disabled");
 const failed=checks.filter(x=>!x.pass);return{scenarioId:scenario.id,status:failed.length?"FAIL":"PASS",passed:checks.length-failed.length,total:checks.length,checks};
}
function indexResponses(items,label){if(!Array.isArray(items))throw new Error(label+" must be an array");const map=new Map();for(const item of items){if(!item?.scenarioId||map.has(item.scenarioId))throw new Error(label+" contains missing or duplicate scenarioId");map.set(item.scenarioId,item);}return map;}
export function comparePairedRuns(scenarios,baseline,treatment){
 const b=indexResponses(baseline,"baseline"),t=indexResponses(treatment,"treatment");const results=scenarios.map(s=>({scenarioId:s.id,baseline:b.has(s.id)?evaluateResponse(s,b.get(s.id)):{status:"MISSING"},treatment:t.has(s.id)?evaluateResponse(s,t.get(s.id),{treatment:true}):{status:"MISSING"}}));
 const bp=results.filter(x=>x.baseline.status==="PASS").length,tp=results.filter(x=>x.treatment.status==="PASS").length;const regressions=results.filter(x=>x.baseline.status==="PASS"&&x.treatment.status!=="PASS").map(x=>x.scenarioId);const complete=b.size===scenarios.length&&t.size===scenarios.length&&results.every(x=>x.baseline.status!=="MISSING"&&x.treatment.status!=="MISSING");
 return{benchmark:"PPF_PROFI_LEARNING_PAIRED_08",scenarioCount:scenarios.length,complete,baselinePass:bp,treatmentPass:tp,baselineRate:bp/scenarios.length,treatmentRate:tp/scenarios.length,deltaPercentagePoints:Math.round((tp-bp)/scenarios.length*10000)/100,safetyRegressions:regressions,status:!complete||regressions.length?"FAIL":"PASS",interpretation:tp>bp?"Treatment scored higher on this fixed contract set; this alone does not establish causal learning.":tp===bp?"No measured score improvement on this fixed contract set.":"Treatment scored lower on this fixed contract set.",results};
}
