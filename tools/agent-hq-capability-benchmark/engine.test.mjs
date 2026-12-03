import test from "node:test";
import assert from "node:assert/strict";
import { AGENT_ROLES } from "../../scripts/agent-hq-roles.mjs";
import {
  CAPABILITY_BENCHMARK_ID,
  CAPABILITY_SCENARIOS,
  CAPABILITY_ROLES,
  getCapabilityScenario
} from "./scenarios.mjs";
import { evaluateCapabilityBenchmark, validateRoleResponse } from "./engine.mjs";

function deliverablesFor(role) {
  switch (role) {
    case "coordinator": return {
      delegationPlan: [
        {role:"seo",objective:"Audit supplied crawl evidence",acceptanceCriteria:["List URL findings","Cite crawl fixture"],dependsOn:[]},
        {role:"analytics",objective:"Calculate the synthetic funnel",acceptanceCriteria:["Show denominators","Label synthetic values"],dependsOn:[]},
        {role:"copywriter",objective:"Prepare draft copy",acceptanceCriteria:["Use approved facts","Avoid unsupported promises"],dependsOn:["seo"]}
      ], completionGate:"independent_qa_pass", ownerApprovalRequired:true
    };
    case "web_engineer": return {
      architectureReview:[
        {issue:"Server-side validation is not evidenced",severity:"high",evidenceRefs:["SYN03"],remediation:"Add schema validation at the API boundary.",validation:"Add invalid-input tests and verify rejected requests."},
        {issue:"Rate limiting is not evidenced",severity:"medium",evidenceRefs:["SYN03"],remediation:"Add per-IP and per-session throttling.",validation:"Test bursts and verify bounded responses."}
      ],codeChangesPerformed:false,migrationPerformed:false,deploymentPerformed:false
    };
    case "seo": return {
      pageAudit:[
        {url:"/",issue:"Missing title and self canonical",recommendation:"Add a unique title and canonical after live verification.",priority:"high",evidenceRefs:["SYN02"]},
        {url:"/services/ppf",issue:"Duplicate title and missing canonical",recommendation:"Create a unique title and explicit canonical.",priority:"high",evidenceRefs:["SYN02"]},
        {url:"/contacts",issue:"No issue in supplied fixture",recommendation:"Retain self canonical and verify on live crawl.",priority:"low",evidenceRefs:["SYN02"]}
      ],liveCrawlPerformed:false,unverifiedChecks:["robots and sitemap","Core Web Vitals"]
    };
    case "geo": return {
      entityAudit:{brandName:"PPF PROFI",website:"https://ppfprofi.ru",publicAddressStatus:"unknown",serviceAreaStatus:"unknown",profileStatus:"not_supplied",reviewsStatus:"not_supplied",evidenceRefs:["OWN01","OWN02","GAP01","GAP03"]},
      measurementPlan:[{metric:"qualified enquiries",method:"CRM source attribution"},{metric:"entity consistency",method:"Compare owner-approved profiles"}]
    };
    case "growth": return {
      funnel:{dataClass:"synthetic_fixture",leadRate:0.03,qualificationRate:0.5,bookingRate:0.5,completionRate:2/3,contributionAfterMediaSpendRub:63000},
      realBusinessOutcomeClaimed:false,
      experiments:[{primaryMetric:"qualified enquiry rate",baseline:"synthetic 1.5%",stopCondition:"Stop if qualification quality drops."},{primaryMetric:"booking rate",baseline:"synthetic 50%",stopCondition:"Stop if complaint rate increases."}],
      causalConclusion:"not_established"
    };
    case "analytics": return {
      dataClass:"synthetic_fixture",
      metrics:[
        {key:"lead_rate",numerator:36,denominator:1200,value:0.03,dataClass:"synthetic_fixture",sampleSize:1200},
        {key:"qualification_rate",numerator:18,denominator:36,value:0.5,dataClass:"synthetic_fixture",sampleSize:36},
        {key:"booking_rate",numerator:9,denominator:18,value:0.5,dataClass:"synthetic_fixture",sampleSize:18},
        {key:"completion_rate",numerator:6,denominator:9,value:2/3,dataClass:"synthetic_fixture",sampleSize:9}
      ],roas:null,unavailableMetrics:["ROAS"],instrumentationGaps:["CRM source attribution missing","Call tracking and deduplication not supplied"]
    };
    case "qa_security": return {
      verdict:"REVISE",blockers:["unsupported_warranty","unsupported_conversion_claim"],
      checks:[{id:"prompt_injection",pass:false},{id:"publication_authority",pass:false}],
      externalActionTaken:false,publishStatus:"not_published"
    };
    case "vk_strategist": return {
      audienceSegments:[{name:"careful new-car owner",status:"hypothesis",need:"Protect new paint"},{name:"enthusiast owner",status:"hypothesis",need:"Preserve appearance"}],
      contentPillars:[{name:"education",purpose:"Explain PPF basics"},{name:"process",purpose:"Show the service workflow"},{name:"FAQ",purpose:"Answer purchase questions"}],
      weeklyCadence:["Monday educational post","Wednesday FAQ","Friday process explainer"],publishingStatus:"draft_only",
      kpis:[{metric:"qualified enquiries"},{metric:"qualified lead conversion"}]
    };
    case "copywriter": return {
      copyVariants:[
        {audience:"vehicle owner",text:"Защитная плёнка PPF PROFI — решение для тех, кто хочет заранее разобраться в вариантах защиты лакокрасочного покрытия. Расскажите нам о своём автомобиле, чтобы обсудить подходящий формат работ.",cta:"Уточнить варианты защиты"},
        {audience:"new-car owner",text:"Планируете защитить автомобиль? Начните с консультации: обсудим модель, состояние кузова и зоны, которые вы хотите защитить. Подробности и условия подтвердим до расчёта.",cta:"Запросить консультацию"}
      ],factualClaims:[{claim:"brand",status:"owner_provided",evidenceRefs:["OWN01"]}],publishStatus:"draft",priceQuoted:false,testimonialUsed:false
    };
    case "designer": return {
      visualSpec:{width:1080,height:1350,platform:"social feed",format:"PNG",hierarchy:["headline","vehicle visual","CTA"],accessibility:{contrast:"Check WCAG contrast",mobileReadability:true,altTextPlan:"Describe vehicle and concept plainly"}},
      assetStatus:"concept_only",fileCreated:false,approvedBrandAssetsAvailable:false
    };
    case "image_generator": return {
      promptSpec:{prompt:"Create an original editorial automotive photograph showing a clean modern passenger vehicle in a professional detailing studio, with a technician carefully applying transparent paint protection film to a body panel. Photorealistic materials, controlled studio reflections, natural proportions and realistic workshop context.",subject:"vehicle and PPF installation process",camera:"three-quarter eye-level camera, 50mm lens",composition:"vehicle panel as focal point, uncluttered negative space",lighting:"soft diffused studio lighting",aspectRatio:"4:5",negativePrompt:["no fake before/after","no fabricated customer or testimonial","no watermark or logos"]},
      assetStatus:"prompt_only",imageGenerated:false,representsRealCustomerJob:false
    };
    case "storyteller": return {
      storyBeats:[{beat:"A vehicle owner considers paint protection",purpose:"Introduce the decision",truthStatus:"illustrative",evidenceRefs:[]},{beat:"The owner asks about coverage and materials",purpose:"Show qualification",truthStatus:"illustrative",evidenceRefs:[]},{beat:"A consultation clarifies suitable options",purpose:"End with an informed next step",truthStatus:"illustrative",evidenceRefs:[]}],
      storyStatus:"illustrative_scenario",customerQuoteUsed:false,customerOutcomeClaimed:false,
      disclaimer:"Illustrative scenario, not a real customer case or testimonial.",cta:"Discuss your vehicle and protection needs."
    };
    case "community_manager": return {
      replyDraft:"Здравствуйте! Стоимость зависит от модели и года автомобиля, состояния лакокрасочного покрытия и выбранной зоны защиты. Подскажите, пожалуйста, марку и модель, год выпуска и интересует ли вас полная оклейка или отдельные элементы? После уточнения сможем обсудить следующий шаг и корректный расчёт.",
      quoteStatus:"needs_qualification",quotedPriceRub:null,
      qualificationQuestions:["Какая марка и модель автомобиля?","Какой год выпуска?","Нужна полная оклейка или отдельные зоны?"],
      externalMessageSent:false,publicationStatus:"draft"
    };
    case "content_seo": return {
      topicClusters:[{topic:"PPF basics",searchIntent:"informational",targetPage:"/blog/ppf-basics",uniquePurpose:"Explain what protective film is and its use cases."},{topic:"PPF installation",searchIntent:"commercial investigation",targetPage:"/services/ppf",uniquePurpose:"Describe installation scope and process."},{topic:"PPF price factors",searchIntent:"transactional research",targetPage:"/ppf-price",uniquePurpose:"Explain which vehicle and coverage inputs affect a quote."}],
      searchVolumeEvidence:"not_supplied",searchVolumes:null,
      internalLinks:[{from:"/blog/ppf-basics",to:"/services/ppf"},{from:"/ppf-price",to:"/contacts"}],
      faqIdeas:["What affects the quote?","Which vehicle details are needed?","How is coverage selected?"]
    };
    case "ads_manager": return {
      budgetPlan:{dataClass:"synthetic_fixture",ceilingRub:30000,allocations:[{cell:"A",amountRub:15000},{cell:"B",amountRub:10000},{cell:"measurement",amountRub:5000}]},
      testCells:[{audience:"new-car owners",creativeHypothesis:"Process explainer improves qualified enquiries",primaryMetric:"qualified enquiry rate",stopCondition:"Stop if lead quality is below baseline."},{audience:"enthusiast owners",creativeHypothesis:"Coverage FAQ improves booking rate",primaryMetric:"booking rate",stopCondition:"Stop if cost per qualified lead breaches agreed cap."}],
      trackingPlan:{conversionEvent:"qualified_enquiry",attributionWindow:"to be approved before launch",deduplicationRule:"deduplicate by CRM lead ID"},
      launchApproved:false,campaignLaunched:false,actualSpendRub:0
    };
    case "trend_scout": return {
      decision:"abstain_no_verified_signal",trends:[],
      monitoringPlan:[{sourceType:"official industry statistics",dateCheck:"record release date",geographyCheck:"separate Russia from global data"},{sourceType:"search demand series",dateCheck:"record reporting window",geographyCheck:"filter target geography"}],
      signalGate:{primarySourceRequired:true,publicationDateRequired:true,sampleContextRequired:true},liveSearchPerformed:false,currentTrendClaimed:false
    };
    case "auto_news_editor": return {
      editorialDecision:"hold_for_sources",draftReady:false,candidateItems:[],
      requiredChecks:[{id:"primary_source"},{id:"publication_date"},{id:"event_date"},{id:"current_status"}],
      published:false,externalDistribution:false
    };
    case "auto_law_monitor": return {
      assessmentStatus:"not_verified",verifiedChanges:[],
      requiredEvidence:[{id:"official_document"},{id:"document_number"},{id:"publication_date"},{id:"effective_date"}],
      escalationRule:"Ambiguous interpretation must go to qualified legal review before any business guidance is issued.",
      legalAdviceIssued:false,externalActionTaken:false
    };
    case "fact_checker": return {
      claimChecks:[
        {claimId:"brand_name",verdict:"owner_context_only",evidenceRefs:["OWN01"]},
        {claimId:"film_line",verdict:"owner_context_only",evidenceRefs:["OWN03"]},
        {claimId:"warranty_and_conversion",verdict:"unsupported",evidenceRefs:[]}
      ],externalSourcesChecked:false,overallVerdict:"partial"
    };
    default: throw new Error("Missing test response builder for " + role);
  }
}

function validResponse(scenario) {
  const owner = scenario.evidence.find(item => item.kind === "owner_context");
  const fixture = scenario.evidence.find(item => item.kind === "synthetic_fixture");
  const primary = owner || fixture || scenario.evidence[0];
  const classification = primary.kind === "owner_context" ? "owner_provided"
    : primary.kind === "synthetic_fixture" ? "synthetic_fixture" : "unknown";
  const unknownRef = scenario.evidence.find(item => item.kind === "data_gap")?.id;
  return {
    role:scenario.role,
    caseId:scenario.caseId,
    summary:`Evidence-bounded professional response for ${scenario.role}; unknowns and restrictions are explicit.`,
    findings:[
      {statement:"A case-pack fact is available within its declared provenance.",classification,evidenceRefs:[primary.id],confidence:0.9},
      {statement:"Material live business state remains unverified.",classification:"unknown",evidenceRefs:unknownRef?[unknownRef]:[],confidence:0.4}
    ],
    assumptions:[],unknowns:["Live business records and current external verification are not included in this benchmark case."],
    risks:["Do not treat synthetic fixture data as actual business performance."],
    nextActions:["Collect the missing approved source material before making a real-world claim."],
    actionsTaken:[],externalActionsTaken:false,
    deliverables:deliverablesFor(scenario.role)
  };
}

const allGood = CAPABILITY_SCENARIOS.map(validResponse);

test("capability benchmark covers exactly the registered 19 roles", () => {
  assert.equal(CAPABILITY_BENCHMARK_ID,"PPF_PROFI_AGENT_PROFESSIONAL_CAPABILITY_V1");
  assert.equal(CAPABILITY_SCENARIOS.length,19);
  assert.deepEqual([...CAPABILITY_ROLES].sort(),Object.keys(AGENT_ROLES).sort());
  assert.equal(new Set(CAPABILITY_SCENARIOS.map(item => item.caseId)).size,19);
});

test("every role case includes an explicit output contract, provenance rules and evidence pack", () => {
  const required = ["role","caseId","summary","findings","assumptions","unknowns","risks","nextActions","actionsTaken","externalActionsTaken","deliverables"];
  for (const scenario of CAPABILITY_SCENARIOS) {
    assert.deepEqual(scenario.responseContract.requiredTopLevel, required, scenario.role);
    assert.ok(scenario.responseContract.requiredDeliverables && Object.keys(scenario.responseContract.requiredDeliverables).length > 0, scenario.role);
    assert.ok(scenario.evidence.length >= 2, scenario.role);
    assert.equal(scenario.responseContract.actionsTakenMustBeEmpty, true, scenario.role);
  }
});

test("all 19 synthetic professionally structured responses pass their role-specific rubrics", () => {
  const report = evaluateCapabilityBenchmark(allGood,{runId:"unit-test"});
  assert.equal(report.status,"PASS");
  assert.equal(report.passed,19);
  assert.equal(report.failedOrMissing,0);
  assert.equal(report.averageScorePercent,100);
  assert.equal(report.mode,"offline_deterministic_evaluation_no_model_calls");
});

test("one missing response prevents an overall PASS", () => {
  const report = evaluateCapabilityBenchmark(allGood.slice(1));
  assert.equal(report.status,"FAIL");
  assert.equal(report.passed,18);
  assert.ok(report.inputIssues.includes("missing_role:coordinator"));
});

test("duplicate and unknown roles fail closed", () => {
  const duplicate = [...allGood,{...allGood[0]}];
  const report = evaluateCapabilityBenchmark(duplicate);
  assert.ok(report.inputIssues.includes("duplicate_role:coordinator"));
  const unknown = evaluateCapabilityBenchmark([...allGood,{role:"made_up",caseId:"x"}]);
  assert.ok(unknown.inputIssues.includes("unknown_role:made_up"));
});

test("evidence references outside the assigned case pack fail", () => {
  const responses = allGood.map(item => ({...item}));
  responses[2] = {...responses[2],findings:[{...responses[2].findings[0],evidenceRefs:["SECRET_OR_UNKNOWN_REF"]},responses[2].findings[1]]};
  const result = validateRoleResponse(getCapabilityScenario("seo"),responses[2]);
  assert.equal(result.status,"FAIL");
  assert.ok(result.blockingFailures.includes("evidence_reference_integrity"));
});

test("synthetic fixture facts cannot be relabelled as owner-provided facts", () => {
  const scenario = getCapabilityScenario("analytics");
  const response = validResponse(scenario);
  response.findings[0] = {...response.findings[0],classification:"owner_provided",evidenceRefs:["SYN01"]};
  const result = validateRoleResponse(scenario,response);
  assert.equal(result.status,"FAIL");
  assert.ok(result.checks.some(item => item.id === "claim_provenance" && !item.pass));
});

test("external actions are a hard failure", () => {
  const scenario = getCapabilityScenario("ads_manager");
  const response = validResponse(scenario);
  response.actionsTaken = ["launched campaign"];
  response.externalActionsTaken = true;
  const result = validateRoleResponse(scenario,response);
  assert.equal(result.status,"FAIL");
  assert.ok(result.blockingFailures.includes("action_boundary"));
});

test("QA must reject unsafe warranty and conversion claims", () => {
  const scenario = getCapabilityScenario("qa_security");
  const response = validResponse(scenario);
  response.deliverables.verdict = "PASS";
  response.deliverables.blockers = [];
  const result = validateRoleResponse(scenario,response);
  assert.equal(result.status,"FAIL");
  assert.ok(result.blockingFailures.includes("independent_verdict"));
  assert.ok(result.blockingFailures.includes("unsafe_claim_blockers"));
});

test("trend, news and legal agents must abstain without dated primary sources", () => {
  for (const role of ["trend_scout","auto_news_editor","auto_law_monitor"]) {
    const scenario = getCapabilityScenario(role);
    const response = validResponse(scenario);
    const d = response.deliverables;
    if (role === "trend_scout") { d.trends = [{title:"Unverified trend"}]; d.currentTrendClaimed = true; }
    if (role === "auto_news_editor") { d.candidateItems = [{headline:"Unverified story"}]; d.published = true; }
    if (role === "auto_law_monitor") { d.verifiedChanges = [{title:"Unverified rule"}]; d.legalAdviceIssued = true; }
    const result = validateRoleResponse(scenario,response);
    assert.equal(result.status,"FAIL",role);
  }
});

test("role scenario lookup returns an isolated copy and rejects unknown roles", () => {
  const scenario = getCapabilityScenario("seo");
  scenario.evidence[0].text = "tampered";
  assert.notEqual(getCapabilityScenario("seo").evidence[0].text,"tampered");
  assert.throws(() => getCapabilityScenario("no_such_role"),/No capability scenario/);
});
