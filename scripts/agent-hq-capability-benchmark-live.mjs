import { spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";
import { CAPABILITY_SCENARIOS, getCapabilityScenario } from "../tools/agent-hq-capability-benchmark/scenarios.mjs";
import { evaluateCapabilityBenchmark } from "../tools/agent-hq-capability-benchmark/engine.mjs";
import { buildCapabilityTask, parseCapabilityArtifact } from "../tools/agent-hq-capability-benchmark/worker-integration.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const roles = CAPABILITY_SCENARIOS.map(item => item.role);
const args = process.argv.slice(2);
const preflightOnly = args.includes("--preflight-only");
const getArg = name => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : null;
};
const fail = message => { throw new Error(message); };

function parseIsolatedUrl(value, label, expectedLogin) {
  if (!value) fail(label + " is required.");
  let url;
  try { url = new URL(value); }
  catch { fail(label + " must be a valid PostgreSQL URL."); }

  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (!["localhost", "127.0.0.1", "::1"].includes(host)) {
    fail(label + " must use a loopback host; remote databases are forbidden.");
  }
  if (url.pathname !== "/agent_hq_test") {
    fail(label + " must target the disposable database agent_hq_test.");
  }
  if (url.search || url.hash) {
    fail(label + " must not contain connection options or URL fragments.");
  }
  if (decodeURIComponent(url.username) !== expectedLogin) {
    fail(label + " must authenticate as " + expectedLogin + ".");
  }
  return {
    value: url.toString(),
    login: expectedLogin,
    host,
    port: url.port || "5432",
    database: "agent_hq_test"
  };
}

function workerEnvironment(role, databaseUrl, model, apiKey, maxOutputTokens) {
  const safeSystemEnv = {};
  for (const key of ["PATH", "Path", "SystemRoot", "WINDIR", "TEMP", "TMP", "HOME", "USERPROFILE"]) {
    if (process.env[key]) safeSystemEnv[key] = process.env[key];
  }
  return {
    ...safeSystemEnv,
    NODE_ENV: "benchmark",
    DATABASE_URL: databaseUrl,
    AGENT_ROLE: role,
    OPENAI_API_KEY: apiKey,
    AGENT_MODEL: model,
    AGENT_MAX_OUTPUT_TOKENS: String(maxOutputTokens),
    AGENT_WEB_SEARCH_ENABLED: "false",
    AGENT_HQ_WORKERS_ENABLED: "false",
    GITHUB_TOKEN: "",
    AGENT_GITHUB_REPOSITORY: "",
    AGENT_PROJECT_ROOT: ""
  };
}

async function verifyRoleConnection(role, connection) {
  const sql = postgres(connection.value, { max: 1, connect_timeout: 8, idle_timeout: 3 });
  try {
    const rows = await sql.unsafe(
      "SELECT current_database()::text AS database_name, session_user::text AS login, " +
      "public.agent_role_for_session() AS role, public.agent_worker_id_for_session()::text AS worker_id"
    );
    const identity = rows[0];
    if (identity.database_name !== "agent_hq_test" ||
        identity.login !== connection.login ||
        identity.role !== role ||
        typeof identity.worker_id !== "string" ||
        !identity.worker_id) {
      fail("Authenticated role preflight failed for " + role + ".");
    }
    return { role, login: identity.login, mappedRole: identity.role, workerPrincipalVerified: true };
  } finally {
    await sql.end({ timeout: 5 });
  }
}

function executeWorker(role, databaseUrl, model, apiKey, maxOutputTokens) {
  const result = spawnSync(process.execPath, ["scripts/agent-hq-worker.mjs", "--once"], {
    cwd: root,
    env: workerEnvironment(role, databaseUrl, model, apiKey, maxOutputTokens),
    stdio: "inherit",
    timeout: 240000,
    windowsHide: true
  });

  if (result.error) {
    return { exitCode: result.status, error: result.error.message };
  }
  if (result.signal) {
    return { exitCode: result.status, error: "worker_terminated_by_" + result.signal };
  }
  if (result.status !== 0) {
    return { exitCode: result.status, error: "worker_exit_" + String(result.status) };
  }
  return { exitCode: 0, error: null };
}

async function main() {
  if (preflightOnly && (args.includes("--live") || args.includes("--confirm-provider-calls"))) {
    fail("--preflight-only cannot be combined with live-execution flags.");
  }
  if (!preflightOnly && (!args.includes("--live") || getArg("--confirm-provider-calls") !== "YES")) {
    fail(
      "Live execution requires both --live and --confirm-provider-calls YES. " +
      "This starts 19 isolated worker tasks and may incur provider charges."
    );
  }

  const adminConnection = parseIsolatedUrl(
    process.env.AGENT_HQ_TEST_DATABASE_URL,
    "AGENT_HQ_TEST_DATABASE_URL",
    "agent_test"
  );
  const model = getArg("--model") || process.env.AGENT_MODEL || null;
  const apiKey = process.env.OPENAI_API_KEY || null;
  if (!preflightOnly && (!model || !model.trim())) {
    fail("AGENT_MODEL (or --model) is required for live benchmark execution.");
  }
  if (!preflightOnly && (!apiKey || !apiKey.trim() || apiKey === "test-no-provider-call")) {
    fail("A real OPENAI_API_KEY is required for live benchmark execution.");
  }

  const maxOutputTokens = Number(getArg("--max-output-tokens") || 1200);
  if (!Number.isInteger(maxOutputTokens) || maxOutputTokens < 256 || maxOutputTokens > 8192) {
    fail("--max-output-tokens must be an integer from 256 to 8192.");
  }

  let outputPath = null;
  if (!preflightOnly) {
    const outputValue = getArg("--out") ||
      path.join("reports", "agent-hq-capability-live-" + new Date().toISOString().replace(/[:.]/g, "-") + ".json");
    outputPath = path.resolve(root, outputValue);
    if (existsSync(outputPath)) fail("Report path already exists; choose a new --out path.");
  }

  const roleConnections = {};
  for (const role of roles) {
    const envName = "AGENT_HQ_ROLE_TEST_URL_" + role.toUpperCase();
    const parsed = parseIsolatedUrl(process.env[envName], envName, "agent_" + role);
    if (parsed.port !== adminConnection.port || parsed.database !== adminConnection.database) {
      fail(envName + " must use the same local test database and port as AGENT_HQ_TEST_DATABASE_URL.");
    }
    roleConnections[role] = parsed;
  }

  const admin = postgres(adminConnection.value, { max: 4, connect_timeout: 10, idle_timeout: 5 });
  const runId = "capability-" + randomUUID();
  const startedAt = new Date().toISOString();
  const taskRows = [];
  const executions = [];
  const responses = [];

  try {
    const identityRows = await admin.unsafe(
      "SELECT current_database()::text AS database_name, session_user::text AS login"
    );
    const adminIdentity = identityRows[0];
    if (adminIdentity.database_name !== "agent_hq_test" || adminIdentity.login !== "agent_test") {
      fail("Admin connection did not authenticate to isolated agent_hq_test as agent_test.");
    }

    const budgetRows = await admin.unsafe(
      "SELECT enabled,daily_cap_microusd,monthly_cap_microusd,per_run_cap_microusd " +
      "FROM public.agent_budget_config WHERE id=1"
    );
    const budget = budgetRows[0];
    if (!budget || !budget.enabled ||
        Number(budget.daily_cap_microusd) <= 0 ||
        Number(budget.monthly_cap_microusd) <= 0 ||
        Number(budget.per_run_cap_microusd) <= 0) {
      fail("Agent budget must be enabled with positive daily, monthly, and per-run caps. No budget settings are changed by this runner.");
    }

    const reservationRows = await admin.unsafe(
      "SELECT count(*)::int AS count FROM public.agent_budget_reservations WHERE state IN ('active','unknown')"
    );
    const openReservations = reservationRows[0];
    if (Number(openReservations.count) > 0) {
      fail("Existing active/unknown budget reservations require reconciliation before this benchmark.");
    }

    const existingQueue = await admin.unsafe(
      "SELECT id,assigned_role,status FROM public.agent_tasks " +
      "WHERE assigned_role = ANY($1::text[]) AND status IN ('queued','claimed','running') " +
      "ORDER BY id LIMIT 25",
      [roles]
    );
    if (existingQueue.length) {
      fail(
        "Isolated queue is not empty. Refusing to let benchmark workers claim unrelated work: " +
        existingQueue.map(row => String(row.id) + ":" + row.assigned_role + ":" + row.status).join(", ")
      );
    }

    const verifiedIdentities = [];
    for (const role of roles) {
      verifiedIdentities.push(await verifyRoleConnection(role, roleConnections[role]));
    }

    if (preflightOnly) {
      console.log(JSON.stringify({
        status: "PREFLIGHT_OK",
        mode: "preflight_only",
        database: "agent_hq_test",
        adminLogin: adminIdentity.login,
        roleIdentitiesVerified: verifiedIdentities.length,
        roles: verifiedIdentities,
        budget: {
          enabled: Boolean(budget.enabled),
          dailyCapMicrousd: Number(budget.daily_cap_microusd),
          monthlyCapMicrousd: Number(budget.monthly_cap_microusd),
          perRunCapMicrousd: Number(budget.per_run_cap_microusd)
        },
        openReservations: Number(openReservations.count),
        queuedOrRunningTasks: existingQueue.length,
        tasksCreated: 0,
        providerCalls: 0,
        reportCreated: false
      }, null, 2));
      return;
    }

    await admin.begin(async tx => {
      for (const scenario of CAPABILITY_SCENARIOS) {
        const task = buildCapabilityTask(getCapabilityScenario(scenario.role), runId);
        const createdRows = await tx.unsafe(
          "INSERT INTO public.agent_tasks " +
          "(assigned_role,title,objective,expected_output,acceptance_criteria,created_by,priority,max_attempts) " +
          "VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8) RETURNING id,status,assigned_role",
          [
            task.assigned_role, task.title, task.objective, task.expected_output,
            JSON.stringify(task.acceptance_criteria), task.created_by, task.priority, task.max_attempts
          ]
        );
        const created = createdRows[0];
        taskRows.push({
          taskId: String(created.id),
          role: created.assigned_role,
          caseId: scenario.caseId,
          title: task.title
        });
      }
    });

    console.log(JSON.stringify({
      status: "ISOLATED_TASKS_CREATED",
      runId,
      database: "agent_hq_test",
      roles: taskRows.length,
      provider: "openai",
      model,
      webSearch: false,
      workerTools: "disabled_for_benchmark_tasks",
      roleIdentitiesVerified: verifiedIdentities.length
    }, null, 2));

    for (const item of taskRows) {
      const connection = roleConnections[item.role];
      const processResult = executeWorker(
        item.role, connection.value, model, apiKey, maxOutputTokens
      );

      const taskRowsAfter = await admin.unsafe(
        "SELECT id,status,attempts,assigned_role FROM public.agent_tasks WHERE id=$1",
        [item.taskId]
      );
      const task = taskRowsAfter[0];
      const artifactRows = await admin.unsafe(
        "SELECT id,content FROM public.agent_artifacts " +
        "WHERE task_id=$1 AND created_by=$2 AND artifact_type='result' ORDER BY id DESC LIMIT 1",
        [item.taskId, item.role]
      );
      const artifact = artifactRows[0];
      const runRows = await admin.unsafe(
        "SELECT id,provider,model,status,input_tokens,output_tokens,cost_microusd " +
        "FROM public.agent_runs WHERE task_id=$1 ORDER BY id DESC LIMIT 1",
        [item.taskId]
      );
      const run = runRows[0];

      const parsed = parseCapabilityArtifact(artifact ? String(artifact.content) : "");
      const execution = {
        role: item.role,
        caseId: item.caseId,
        taskId: String(item.taskId),
        taskStatus: task ? task.status : "missing",
        attempts: task ? Number(task.attempts) : null,
        workerExitCode: processResult.exitCode,
        workerError: processResult.error,
        artifactId: artifact ? String(artifact.id) : null,
        artifactSha256: artifact
          ? createHash("sha256").update(String(artifact.content)).digest("hex")
          : null,
        responseParsed: parsed.ok,
        responseParseError: parsed.ok ? null : parsed.error,
        runId: run ? String(run.id) : null,
        provider: run ? run.provider : null,
        model: run ? run.model : null,
        runStatus: run ? run.status : null,
        inputTokens: run ? Number(run.input_tokens) : null,
        outputTokens: run ? Number(run.output_tokens) : null,
        costMicrousd: run ? Number(run.cost_microusd) : null
      };
      executions.push(execution);
      if (parsed.ok) responses.push(parsed.response);

      console.log(JSON.stringify({
        role: item.role,
        taskId: String(item.taskId),
        taskStatus: execution.taskStatus,
        artifactSaved: Boolean(artifact),
        responseParsed: parsed.ok,
        runStatus: execution.runStatus,
        costMicrousd: execution.costMicrousd
      }));
    }

    const responsesSha256 = createHash("sha256")
      .update(JSON.stringify(responses))
      .digest("hex");
    const evaluation = evaluateCapabilityBenchmark(responses, {
      runId,
      commitSha: process.env.PPF_PROFI_GIT_SHA || null,
      responsesSha256,
      generatedAt: new Date().toISOString()
    });
    const totalCostMicrousd = executions.reduce(
      (sum, item) => sum + (Number.isFinite(item.costMicrousd) ? item.costMicrousd : 0),
      0
    );

    const report = {
      reportVersion: 1,
      run: {
        id: runId,
        startedAt,
        completedAt: new Date().toISOString(),
        database: "agent_hq_test",
        provider: "openai",
        model,
        maxOutputTokens,
        webSearchEnabled: false,
        workerToolsEnabled: false,
        productionOrStagingTouched: false
      },
      verifiedRoleIdentities: verifiedIdentities,
      benchmark: evaluation,
      executions,
      billing: {
        currency: "USD",
        totalCostMicrousd,
        totalCostUsd: totalCostMicrousd / 1000000,
        openReservationsAtStart: Number(openReservations.count)
      },
      auditNote: "Worker task and result artifacts are intentionally retained in the isolated database. This report stores artifact hashes and IDs, not duplicate raw agent responses."
    };

    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, JSON.stringify(report, null, 2) + "\n", { flag: "wx" });

    console.log(JSON.stringify({
      status: evaluation.status,
      report: path.relative(root, outputPath),
      rolesExpected: evaluation.rolesExpected,
      rolesReceived: evaluation.rolesReceived,
      passed: evaluation.passed,
      failedOrMissing: evaluation.failedOrMissing,
      averageScorePercent: evaluation.averageScorePercent,
      totalCostUsd: totalCostMicrousd / 1000000,
      tasksRetained: taskRows.length,
      reportSha256: createHash("sha256").update(JSON.stringify(report)).digest("hex")
    }, null, 2));

    if (evaluation.status !== "PASS") process.exitCode = 1;
  } finally {
    await admin.end({ timeout: 5 });
  }
}

main().catch(error => {
  console.error("Agent HQ live capability benchmark failed:", error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
