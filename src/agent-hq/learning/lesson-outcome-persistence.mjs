/**
 * Persist a deterministic, evidence-backed lesson outcome into Learning Center.
 * Call only with the Learning Center control-plane SQL client. The function
 * rechecks task/artifact and approved-memory provenance in the same transaction.
 * Records remain candidates: this never publishes or approves a lesson.
 */
export async function persistLessonOutcome({ sql, evaluation } = {}) {
  if (!sql || typeof sql.begin !== "function") {
    throw new Error("a postgres.js control-plane sql client is required");
  }
  if (!evaluation || evaluation.metric !== "acceptance_criteria_pass_rate") {
    throw new Error("a supported evaluated outcome is required");
  }
  const positiveId = (value, label) => {
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < 1) throw new Error(label + " must be a positive integer");
    return n;
  };
  const taskId = positiveId(evaluation.taskId, "taskId");
  const artifactId = positiveId(evaluation.artifactId, "artifactId");
  const memory = evaluation.memory || {};
  const entryId = positiveId(memory.entryId, "approved memory entryId");
  const version = positiveId(memory.version, "approved memory version");
  const role = String(memory.role || "").trim();
  if (!role) throw new Error("approved memory role is required");
  if (!Array.isArray(evaluation.checks) || evaluation.checks.length < 1) {
    throw new Error("observable outcome checks are required");
  }
  const passed = evaluation.checks.filter(check => check && check.pass === true).length;
  const denominator = evaluation.checks.length;
  const value = Number(evaluation.value);
  if (Number(evaluation.numerator) !== passed || Number(evaluation.denominator) !== denominator ||
      !Number.isFinite(value) || Math.abs(value - passed / denominator) > 1e-12 ||
      evaluation.status !== (passed === denominator ? "success" : "failure")) {
    throw new Error("outcome score/status does not match the observed checks");
  }
  for (const check of evaluation.checks) {
    if (!check || typeof check.name !== "string" || !check.name.trim() ||
        typeof check.pass !== "boolean" || typeof check.evidence !== "string" || !check.evidence.trim()) {
      throw new Error("each outcome check requires name, boolean pass and evidence");
    }
  }

  return sql.begin(async tx => {
    const [provenance] = await tx`
      SELECT t.id AS task_id, t.objective, t.assigned_role,
             a.id AS artifact_id, a.created_by AS artifact_role
      FROM agent_tasks t
      JOIN agent_artifacts a ON a.task_id=t.id
      WHERE t.id=${taskId} AND a.id=${artifactId}
      LIMIT 1
    `;
    if (!provenance) throw new Error("task/artifact provenance does not exist");
    if (provenance.assigned_role !== role ||
        (provenance.artifact_role && provenance.artifact_role !== role)) {
      throw new Error("outcome role does not match task and artifact");
    }

    const [approved] = await tx`
      SELECT id, version, agent_role
      FROM public.agent_knowledge_entries
      WHERE id=${entryId} AND version=${version}
        AND status='approved' AND scope='role' AND agent_role=${role}
        AND valid_from <= now() AND (valid_until IS NULL OR valid_until > now())
      LIMIT 1
    `;
    if (!approved) throw new Error("approved memory entry/version is not valid for this role");

    const evidence = {
      evaluator: "deterministic_acceptance_check_evaluator",
      memory: { entryId, version, role },
      checks: evaluation.checks,
      numerator: passed,
      denominator,
      score: value,
      status: evaluation.status
    };
    const [observation] = await tx`
      INSERT INTO agent_learning_observations
        (task_id, artifact_id, agent_role, observation_type, summary, evidence,
         metric_key, metric_value, metric_unit, observed_at)
      VALUES
        (${taskId}, ${artifactId}, ${role}, 'lesson_outcome_evaluated',
         ${"Measured acceptance criteria: " + passed + "/" + denominator + " passed."},
         ${JSON.stringify(evidence)}::jsonb,
         'acceptance_criteria_pass_rate', ${value}, 'ratio', now())
      ON CONFLICT (artifact_id, observation_type) WHERE artifact_id IS NOT NULL
      DO NOTHING
      RETURNING id
    `;
    if (!observation) {
      const [existing] = await tx`
        SELECT id FROM agent_learning_observations
        WHERE artifact_id=${artifactId} AND observation_type='lesson_outcome_evaluated'
        LIMIT 1
      `;
      return { created: false, observationId: existing ? Number(existing.id) : null, artifactId };
    }

    // A passing acceptance check is not confidence that this lesson generalizes or drives business impact.
    // Keep confidence at zero until independent evidence and owner review establish that claim.
    const outcomeStatus = evaluation.status === "success" ? "success" : "failure";
    const lesson = "Measured outcome: " + passed + " of " + denominator +
      " acceptance checks passed (" + Math.round(value * 10000) / 100 + "%). " +
      "This is evidence for review, not automatic approval or a claim of business impact.";
    const [experience] = await tx`
      INSERT INTO agent_experience_records
        (observation_id, agent_role, objective, outcome_status, lesson,
         confidence, evidence, review_status)
      VALUES
        (${observation.id}, ${role}, ${String(provenance.objective || "Objective not recorded")},
         ${outcomeStatus}, ${lesson}, 0.000, ${JSON.stringify(evidence)}::jsonb, 'candidate')
      ON CONFLICT (observation_id) DO NOTHING
      RETURNING id
    `;
    return {
      created: true,
      observationId: Number(observation.id),
      experienceId: experience ? Number(experience.id) : null,
      artifactId,
      outcomeStatus,
      reviewStatus: "candidate"
    };
  });
}
