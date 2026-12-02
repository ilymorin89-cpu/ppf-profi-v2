import { buildArtifactObservation, validateBatchSize } from "./learning-core.mjs";

export async function collectCompletedArtifacts({ sql, limit = 50, dryRun = true, taskId = null }) {
  if (!sql || typeof sql.begin !== "function") throw new Error("a postgres.js sql client is required");
  const batchSize = validateBatchSize(limit);
  if (taskId !== null && (!Number.isSafeInteger(Number(taskId)) || Number(taskId) < 1)) {
    throw new Error("taskId must be a positive integer when supplied");
  }
  const scopedTaskId = taskId === null ? null : Number(taskId);
  const candidates = await sql`
    SELECT a.id AS artifact_id, a.task_id, a.created_by, a.title, a.content, a.evidence,
           t.assigned_role, t.title AS task_title, t.objective, t.status AS task_status
    FROM agent_artifacts a
    JOIN agent_tasks t ON t.id = a.task_id
    LEFT JOIN agent_learning_observations o
      ON o.artifact_id = a.id AND o.observation_type = 'artifact_completed'
    WHERE o.id IS NULL AND t.status = 'done'
      AND (${scopedTaskId}::bigint IS NULL OR t.id = ${scopedTaskId})
    ORDER BY a.created_at ASC, a.id ASC
    LIMIT ${batchSize}
  `;

  const prepared = candidates.map(row => buildArtifactObservation(
    {
      id: Number(row.artifact_id),
      created_by: row.created_by || row.assigned_role,
      title: row.title,
      content: row.content,
      evidence: row.evidence
    },
    {
      id: Number(row.task_id),
      assigned_role: row.assigned_role,
      title: row.task_title,
      objective: row.objective,
      status: row.task_status
    }
  ));

  if (dryRun) {
    return {
      dryRun: true,
      scanned: candidates.length,
      wouldCreateObservations: prepared.length,
      artifactIds: prepared.map(item => item.artifactId)
    };
  }

  const inserted = await sql.begin(async tx => {
    const created = [];
    for (const item of prepared) {
      const [observation] = await tx`
        INSERT INTO agent_learning_observations
          (task_id, artifact_id, agent_role, observation_type, summary, evidence, observed_at)
        VALUES
          (${item.taskId}, ${item.artifactId}, ${item.agentRole}, ${item.observationType},
           ${item.summary}, ${JSON.stringify(item.evidence)}::jsonb, now())
        ON CONFLICT (artifact_id, observation_type) WHERE artifact_id IS NOT NULL
        DO NOTHING
        RETURNING id
      `;
      if (!observation) continue;

      const [experience] = await tx`
        INSERT INTO agent_experience_records
          (observation_id, agent_role, objective, outcome_status, lesson, confidence, evidence)
        VALUES
          (${observation.id}, ${item.agentRole}, ${item.objective}, ${item.outcomeStatus},
           ${item.lesson}, 0, ${JSON.stringify(item.evidence)}::jsonb)
        ON CONFLICT (observation_id) DO NOTHING
        RETURNING id
      `;
      created.push({
        observationId: Number(observation.id),
        experienceId: experience ? Number(experience.id) : null,
        artifactId: item.artifactId
      });
    }
    return created;
  });

  return { dryRun: false, scanned: candidates.length, created: inserted.length, records: inserted };
}
