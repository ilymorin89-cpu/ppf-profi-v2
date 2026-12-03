import assert from "node:assert/strict";
import postgres from "postgres";
import { evaluateLessonOutcome } from "../src/agent-hq/learning/lesson-outcome-evaluator.mjs";
import { persistLessonOutcome } from "../src/agent-hq/learning/lesson-outcome-persistence.mjs";

const url = process.env.AGENT_HQ_TEST_DATABASE_URL;
const marker = process.env.AGENT_HQ_TEST_MARKER || "agent_hq_19role_e2e";
const timeoutMs = Number(process.env.AGENT_HQ_TEST_TIMEOUT_MS || 120000);
assert.ok(url, "AGENT_HQ_TEST_DATABASE_URL is required");
const parsed = new URL(url);
assert.equal(parsed.hostname, "postgres", "E2E assertion must use the isolated Compose database service");
assert.equal(decodeURIComponent(parsed.pathname.slice(1)), "agent_hq_test", "E2E assertion must target agent_hq_test");
assert.equal(decodeURIComponent(parsed.username), "agent_test", "E2E assertion must use disposable owner login");

const expectedRoles = [
  "coordinator","web_engineer","seo","geo","growth","analytics","qa_security",
  "vk_strategist","copywriter","designer","image_generator","storyteller",
  "community_manager","content_seo","ads_manager","trend_scout",
  "auto_news_editor","auto_law_monitor","fact_checker"
];
const sql = postgres(url, { max: 1, connect_timeout: 5 });
const deadline = Date.now() + timeoutMs;
let rows = [];
try {
  while (Date.now() < deadline) {
    rows = await sql`
      SELECT t.assigned_role,t.status,
        r.provider,r.status AS run_status,r.cost_microusd,
        count(DISTINCT a.id)::int AS artifact_count,
        max(br.state) AS reservation_state,
        max(bs.actual_cost_microusd) AS actual_cost_microusd
      FROM agent_tasks t
      LEFT JOIN agent_runs r ON r.task_id=t.id
      LEFT JOIN agent_artifacts a ON a.task_id=t.id
      LEFT JOIN agent_budget_reservations br ON br.task_id=t.id
      LEFT JOIN agent_budget_settlements bs ON bs.reservation_id=br.id
      WHERE t.created_by=${marker}
      GROUP BY t.id,r.id
      ORDER BY t.assigned_role`;
    const complete = rows.length === expectedRoles.length && rows.every(row =>
      ["done","review"].includes(row.status) &&
      row.provider === "test_stub" &&
      row.run_status === "succeeded" &&
      Number(row.cost_microusd) === 0 &&
      Number(row.artifact_count) >= 1 &&
      row.reservation_state === "settled" &&
      Number(row.actual_cost_microusd) === 0
    );
    if (complete) break;
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  assert.equal(rows.length, expectedRoles.length,
    "All 19 role-specific test tasks must exist and be observed");
  const actualRoles = rows.map(row => row.assigned_role).sort();
  assert.deepEqual(actualRoles, [...expectedRoles].sort(),
    "Every expected worker role must have exactly one task");
  for (const row of rows) {
    assert.ok(["done","review"].includes(row.status), row.assigned_role + " task did not complete");
    assert.equal(row.provider, "test_stub", row.assigned_role + " must use only deterministic fixture mode");
    assert.equal(row.run_status, "succeeded", row.assigned_role + " run must succeed");
    assert.equal(Number(row.cost_microusd), 0, row.assigned_role + " cost must be zero");
    assert.ok(Number(row.artifact_count) >= 1, row.assigned_role + " must persist an artifact");
    assert.equal(row.reservation_state, "settled", row.assigned_role + " reservation must settle");
    assert.equal(Number(row.actual_cost_microusd), 0, row.assigned_role + " settlement must be zero");
  }

  const [open] = await sql`
    SELECT count(*)::int AS count
    FROM agent_budget_reservations r
    JOIN agent_tasks t ON t.id=r.task_id
    WHERE t.created_by=${marker} AND r.state IN ('active','unknown')`;
  assert.equal(open.count, 0, "No active/unknown reservation may remain after the test");

  // Runtime Learning Center proof: the actual SEO worker's test provider was
  // gated on the approved memory token being present in its request input.
  // Evaluate the worker-persisted artifact, not a synthetic string in a unit test.
  const [runtimeProbe] = await sql`
    SELECT t.id AS task_id, a.id AS artifact_id, a.content, a.evidence
    FROM agent_tasks t
    JOIN agent_artifacts a ON a.task_id=t.id AND a.created_by='seo' AND a.artifact_type='result'
    WHERE t.created_by=${marker} AND t.assigned_role='seo'
    ORDER BY a.created_at DESC LIMIT 1
  `;
  assert.ok(runtimeProbe, "SEO worker must persist its real test-runtime artifact");
  const [approvedMemory] = await sql`
    SELECT id,version,agent_role,title
    FROM public.agent_knowledge_entries
    WHERE title='CI runtime memory injection probe' AND status='approved'
      AND scope='role' AND agent_role='seo'
    ORDER BY id DESC LIMIT 1
  `;
  assert.ok(approvedMemory, "approved role-scoped SEO memory fixture must exist");
  // postgres.js may expose a JSONB column as a parsed value or as serialized
  // JSON depending on connection/type configuration. Normalize both forms
  // before validating the persisted worker-side prompt assertion.
  let persistedEvidence = runtimeProbe.evidence;
  if (typeof persistedEvidence === "string") {
    try { persistedEvidence = JSON.parse(persistedEvidence); }
    catch { persistedEvidence = null; }
  }
  const runtimePromptAssertion = Array.isArray(persistedEvidence) &&
    persistedEvidence.some(item => item?.type === "test_runtime_prompt_assertion" &&
      item.assertion === "required_prompt_context_present_before_fixture_response");
  const artifactText = String(runtimeProbe.content || "");
  const outcome = evaluateLessonOutcome({
    taskId: Number(runtimeProbe.task_id),
    artifactId: Number(runtimeProbe.artifact_id),
    approvedEntry: { entryId: Number(approvedMemory.id), version: Number(approvedMemory.version), role: approvedMemory.agent_role },
    checks: [
      {
        name: "approved memory token reached worker request input",
        pass: runtimePromptAssertion,
        evidence: "Persisted test-runtime assertion: " + JSON.stringify(persistedEvidence)
      },
      {
        name: "worker artifact contains the observable outcome marker",
        pass: artifactText.includes("LEARNING_RUNTIME_OUTCOME_PROBE_185"),
        evidence: "Actual persisted worker artifact excerpt: " + artifactText.slice(0, 1000)
      }
    ]
  });
  console.log("Learning Center runtime evidence diagnostics:", JSON.stringify(outcome, null, 2));
  assert.equal(outcome.status, "success", "runtime Learning Center evidence evaluation must PASS");
  assert.equal(outcome.value, 1, "both observed runtime checks must pass");
  const persistedOutcome = await persistLessonOutcome({ sql, evaluation: outcome });
  assert.equal(persistedOutcome.created, true, "measured outcome must be persisted once");
  assert.equal(persistedOutcome.reviewStatus, "candidate", "learning remains owner-review gated");
  const [storedOutcome] = await sql`
    SELECT o.metric_key,o.metric_value,e.outcome_status,e.review_status,e.evidence
    FROM agent_learning_observations o
    JOIN agent_experience_records e ON e.observation_id=o.id
    WHERE o.id=${persistedOutcome.observationId}
  `;
  assert.equal(storedOutcome.metric_key, "acceptance_criteria_pass_rate");
  assert.equal(Number(storedOutcome.metric_value), 1);
  assert.equal(storedOutcome.outcome_status, "success");
  assert.equal(storedOutcome.review_status, "candidate");
  assert.ok(storedOutcome.evidence);
  console.log(JSON.stringify({ result: "PASS", test: "learning-center-runtime-memory-outcome-persisted", outcome, persistedOutcome }, null, 2));

  console.log(JSON.stringify({
    result: "PASS",
    test: "all-19-worker-container-no-spend",
    roles: rows.length,
    successfulRuns: rows.filter(row => row.run_status === "succeeded").length,
    persistedArtifacts: rows.reduce((sum,row) => sum + Number(row.artifact_count),0),
    totalActualCostMicrousd: rows.reduce((sum,row) => sum + Number(row.actual_cost_microusd),0),
    openReservations: open.count,
    evidence: rows.map(row => ({ role: row.assigned_role, taskStatus: row.status, provider: row.provider, costMicrousd: Number(row.cost_microusd) }))
  }, null, 2));
} finally {
  await sql.end({ timeout: 5 });
}
