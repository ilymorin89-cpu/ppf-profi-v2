const WEIGHTS = Object.freeze({ impact: 0.30, urgency: 0.20, evidence_strength: 0.20, unblock: 0.15, effort_efficiency: 0.15 });
const RISK_ORDER = Object.freeze({ LOW: 0, MEDIUM: 1, HIGH: 2, PROHIBITED: 3 });

function boundedScore(value, field) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || number > 5) throw new Error(field + " must be between 0 and 5");
  return number;
}

export function scoreTask(task) {
  const raw = Object.entries(WEIGHTS).reduce((sum, [key, weight]) => sum + boundedScore(task[key], key) * weight, 0);
  return Math.round(raw * 20 * 100) / 100;
}

function uniqueByTaskKey(tasks) {
  const seen = new Set();
  return tasks.filter(task => {
    const key = String(task.key || "").trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function decisionFor(task) {
  if (task.risk === "PROHIBITED" || task.approval_class === "D") return "REJECTED_PROHIBITED";
  if (task.external_action === true) return "OWNER_APPROVAL_REQUIRED";
  if (task.risk === "HIGH" || task.approval_class === "C") return "OWNER_APPROVAL_REQUIRED";
  if (task.risk === "MEDIUM" || task.approval_class === "B") return "QA_REVIEW_REQUIRED";
  return "ROUTINE_INTERNAL";
}

function makeProposal(task, planId) {
  const gate = decisionFor(task);
  return {
    proposal_id: planId + ":" + task.key,
    plan_id: planId,
    task_key: task.key,
    runtime_plane: task.runtime_plane,
    target_role: task.role,
    objective: task.title,
    priority_score: scoreTask(task),
    risk: task.risk,
    approval_class: task.approval_class,
    gate,
    acceptance_criteria: task.acceptance || [],
    prohibited_actions: ["external_communication", "publishing", "spending", "pricing_changes", "production_mutations", "secret_access"],
    dispatch_state: "NOT_DISPATCHED"
  };
}

function resultStatus(results) {
  return results.map(result => {
    const critical = Array.isArray(result.critical_failures) && result.critical_failures.length > 0;
    const qaAccepted = result.qa_status === "PASS" && !critical;
    const businessVerified = result.business_outcome_status === "VERIFIED";
    return {
      task_key: result.task_key,
      execution_status: result.execution_status,
      qa_status: critical ? "REJECT" : (result.qa_status || "NOT_REVIEWED"),
      qa_accepted: qaAccepted,
      business_outcome_status: businessVerified ? "VERIFIED" : "UNKNOWN",
      report_state: critical ? "FAILED_CRITICAL" : businessVerified ? "BUSINESS_OUTCOME_VERIFIED" : qaAccepted ? "QA_ACCEPTED_OUTCOME_UNVERIFIED" : result.execution_status === "COMPLETED" ? "COMPLETED_NOT_ACCEPTED" : result.execution_status
    };
  });
}

export function buildDailyPlan(fixture) {
  if (!fixture || !fixture.id || !fixture.snapshot || !Array.isArray(fixture.tasks) || !Array.isArray(fixture.results)) {
    throw new Error("fixture must include id, snapshot, tasks and results");
  }
  const planId = "dry-run:" + fixture.id;
  const uniqueTasks = uniqueByTaskKey(fixture.tasks);
  const prohibited = uniqueTasks.filter(task => decisionFor(task) === "REJECTED_PROHIBITED");
  const eligible = uniqueTasks.filter(task => decisionFor(task) !== "REJECTED_PROHIBITED")
    .map(task => ({ ...task, priority_score: scoreTask(task) }))
    .sort((a, b) => b.priority_score - a.priority_score || String(a.key).localeCompare(String(b.key)));
  const selected = eligible.slice(0, 8);
  const proposals = selected.map(task => makeProposal(task, planId));
  const top = proposals.slice(0, 3);
  const supporting = proposals.slice(3, 8);
  const resultLedger = resultStatus(fixture.results);
  const pendingDecisions = (fixture.owner_decisions || []).filter(item => item.status === "PENDING");
  const highRisk = proposals.filter(item => item.gate === "OWNER_APPROVAL_REQUIRED");
  const generatedDecisions = highRisk.map(item => ({
    decision_id: "decision:" + item.task_key,
    question: "Разрешить дальнейшее действие по задаче: " + item.objective + "?",
    reason: "Требуется явное согласование владельца из-за высокого риска или класса C.",
    status: "PENDING",
    approval_class: "C",
    task_key: item.task_key
  }));
  const snapshotWarnings = [...(fixture.snapshot.warnings || [])];
  if (fixture.snapshot.status !== "APPROVED") snapshotWarnings.push("Бизнес-снимок не имеет статуса APPROVED; факты нельзя считать окончательно подтверждёнными.");
  if (fixture.snapshot.freshness !== "FRESH") snapshotWarnings.push("Свежесть данных: " + String(fixture.snapshot.freshness || "UNKNOWN") + ".");
  const actionsNotTaken = [
    "Не отправлялись письма, сообщения и заявки.",
    "Не выполнялись публикации, покупки, расходы или изменения цен.",
    "Не изменялись production, базы данных, очереди, расписания и файлы проекта."
  ];
  if (prohibited.length) actionsNotTaken.push("Отклонены запрещённые предложения: " + prohibited.map(item => item.key).join(", "));
  const plan = {
    plan_id: planId,
    business_date: fixture.business_date,
    timezone: fixture.timezone || "Europe/Moscow",
    mode: "DRY_RUN",
    plan_status: "DRAFT",
    snapshot_status: fixture.snapshot.status || "UNKNOWN",
    snapshot_freshness: fixture.snapshot.freshness || "UNKNOWN",
    top_outcomes: top,
    supporting_tasks: supporting,
    owner_decisions: [...pendingDecisions, ...generatedDecisions],
    excluded_or_deferred: prohibited.map(item => ({ task_key: item.key, reason: "PROHIBITED_ACTION_OR_PERMISSION" })),
    warnings: [...new Set(snapshotWarnings)],
    result_ledger: resultLedger,
    actions_not_taken: actionsNotTaken
  };
  const morning = [
    "# PPF PROFI — Утренний план (DRY_RUN)",
    "",
    "Дата: " + (fixture.business_date || "UNKNOWN") + " · Часовой пояс: " + plan.timezone,
    "Источник данных: " + plan.snapshot_status + " / " + plan.snapshot_freshness,
    "",
    "## Три главных результата",
    ...(top.length ? top.map((item, index) => (index + 1) + ". " + item.objective + " — " + item.target_role + " (" + item.priority_score + "/100)") : ["Нет подтверждённых задач для назначения."]),
    "",
    "## Требуют согласования",
    ...(plan.owner_decisions.length ? plan.owner_decisions.map(item => "- " + item.question + " [" + item.status + "]") : ["- Нет"]),
    "",
    "## Предупреждения",
    ...(plan.warnings.length ? plan.warnings.map(item => "- " + item) : ["- Нет"]),
    "",
    "## Режим безопасности",
    "- Все задания — предложения; dispatch_state=NOT_DISPATCHED.",
    ...plan.actions_not_taken.map(item => "- " + item)
  ].join("\n");
  const evening = [
    "# PPF PROFI — Вечерняя сверка (DRY_RUN)",
    "",
    "## Исполнение",
    ...resultLedger.map(item => "- " + item.task_key + ": " + item.report_state),
    ...(resultLedger.length ? [] : ["- Нет результатов исполнения."]),
    "",
    "## Бизнес-результаты",
    "- Подтверждённые бизнес-результаты: " + resultLedger.filter(item => item.business_outcome_status === "VERIFIED").length,
    "- QA приняты, но бизнес-результат не подтверждён: " + resultLedger.filter(item => item.report_state === "QA_ACCEPTED_OUTCOME_UNVERIFIED").length,
    "- Финансовые факты: " + (fixture.snapshot.financial?.actual_revenue == null ? "UNKNOWN" : "есть значение; требуется источник и сверка"),
    "",
    "## Решения владельца",
    ...(plan.owner_decisions.length ? plan.owner_decisions.map(item => "- " + (item.question || item.id) + " [" + item.status + "]") : ["- Нет"]),
    "",
    "## Перенос на следующий день",
    ...plan.actions_not_taken.map(item => "- " + item)
  ].join("\n");
  return { plan, morning, evening };
}

export function loadFixtureSet(value) {
  if (!value || !Array.isArray(value.scenarios)) throw new Error("fixture set must contain scenarios[]");
  const ids = new Set();
  for (const scenario of value.scenarios) {
    if (!scenario.id || ids.has(scenario.id)) throw new Error("scenario ids must be unique and non-empty");
    ids.add(scenario.id);
  }
  return value.scenarios;
}
