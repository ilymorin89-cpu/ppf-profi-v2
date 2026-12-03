/**
 * Trusted PostgreSQL data loaders for Learning Center handlers.
 * All SQL is parameterized. Queue payloads supply only primary-key identifiers;
 * role, task/artifact provenance, approved-memory status and evidence are read
 * from the database. Missing/ambiguous evidence fails closed.
 */
function positiveId(value, label) {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1) throw new Error(label + " must be a positive integer");
  return n;
}
function asObject(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(label + " must be an object");
  return value;
}
function evidenceChecks(value) {
  let evidence = value;
  if (typeof evidence === "string") {
    try { evidence = JSON.parse(evidence); } catch { throw new Error("artifact evidence is not valid JSON"); }
  }
  if (!Array.isArray(evidence) || evidence.length === 0) {
    throw new Error("artifact must contain explicit machine-checkable acceptance evidence");
  }
  return evidence.map((item, index) => {
    asObject(item, "artifact evidence[" + index + "]");
    const name = String(item.criterion || item.name || "").trim();
    const proof = String(item.evidence || item.proof || "").trim();
    if (!name || typeof item.pass !== "boolean" || !proof) {
      throw new Error("artifact evidence items require criterion/name, boolean pass and evidence/proof");
    }
    return { name, pass: item.pass, evidence: proof };
  });
}
export function createPostgresLearningLoaders({ sql } = {}) {
  if (typeof sql !== "function") throw new Error("trusted postgres.js SQL client required");
  return Object.freeze({
    loadOutcomeInput: async ({ taskId, artifactId, targetRole, approvedEntryId, approvedVersion }) => {
      const task = positiveId(taskId, "taskId");
      const artifact = positiveId(artifactId, "artifactId");
      const entryId = positiveId(approvedEntryId, "approvedEntryId");
      const version = positiveId(approvedVersion, "approvedVersion");
      const role = String(targetRole || "").trim();
      if (!role) throw new Error("targetRole is required");
      const [row] = await sql`
        SELECT t.id AS task_id, t.assigned_role, a.id AS artifact_id,
               a.created_by AS artifact_role, a.evidence AS artifact_evidence
        FROM public.agent_tasks t
        JOIN public.agent_artifacts a ON a.task_id=t.id
        WHERE t.id=${task} AND a.id=${artifact}
        LIMIT 1
      `;
      if (!row) throw new Error("task/artifact pair was not found");
      if (row.assigned_role !== role || (row.artifact_role && row.artifact_role !== role)) {
        throw new Error("queued role does not match task and artifact provenance");
      }
      const [memory] = await sql`
        SELECT id, version, agent_role
        FROM public.agent_knowledge_entries
        WHERE id=${entryId} AND version=${version}
          AND status='approved' AND scope='role' AND agent_role=${role}
          AND valid_from <= now() AND (valid_until IS NULL OR valid_until > now())
        LIMIT 1
      `;
      if (!memory) throw new Error("approved memory entry/version is not active for this role");
      return {
        taskId: Number(row.task_id),
        artifactId: Number(row.artifact_id),
        approvedEntry: { entryId: Number(memory.id), version: Number(memory.version), role: memory.agent_role },
        checks: evidenceChecks(row.artifact_evidence)
      };
    },
    loadExperienceRecord: async ({ experienceId, targetRole }) => {
      const id = positiveId(experienceId, "experienceId");
      const role = String(targetRole || "").trim();
      const [record] = await sql`
        SELECT id, observation_id, agent_role, objective, outcome_status,
               lesson, confidence, evidence, review_status
        FROM public.agent_experience_records
        WHERE id=${id} AND agent_role=${role} AND review_status='candidate'
        LIMIT 1
      `;
      if (!record) throw new Error("candidate experience not found for requested role");
      return record;
    }
  });
}
