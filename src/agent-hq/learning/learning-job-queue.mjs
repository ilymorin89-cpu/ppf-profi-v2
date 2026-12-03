/**
 * Durable Learning Center queue operations.
 * Requires the restricted control-plane SQL client (agent_supervisor).
 * All claims and transitions are conditional/transactional; workers cannot
 * mutate these records directly.
 */
const JOB_TYPES = new Set([
  "collect_artifact", "evaluate_outcome", "review_candidate", "benchmark_case"
]);

function requiredText(value, label, max = 180) {
  const text = String(value ?? "").trim();
  if (!text || text.length > max) throw new Error(label + " is required and must be <= " + max + " chars");
  return text;
}

function positiveInt(value, label, max) {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1 || n > max) throw new Error(label + " must be an integer from 1 to " + max);
  return n;
}

function objectPayload(value) {
  if (value === undefined) return {};
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("job payload must be a plain object");
  }
  return value;
}

function requireSql(sql) {
  if (!sql || typeof sql.begin !== "function") throw new Error("control-plane postgres.js SQL client required");
}

export async function enqueueLearningJob({ sql, jobType, targetRole = null, payload = {}, idempotencyKey, maxAttempts = 3, runAfter = null } = {}) {
  requireSql(sql);
  const type = requiredText(jobType, "jobType", 48);
  if (!JOB_TYPES.has(type)) throw new Error("unsupported Learning Center job type");
  const role = targetRole === null ? null : requiredText(targetRole, "targetRole", 48);
  const key = requiredText(idempotencyKey, "idempotencyKey", 180);
  const attempts = positiveInt(maxAttempts, "maxAttempts", 10);
  const body = objectPayload(payload);
  return sql.begin(async tx => {
    const [row] = await tx`
      INSERT INTO agent_learning_jobs
        (job_type, target_role, payload, idempotency_key, max_attempts, run_after)
      VALUES (${type}, ${role}, ${JSON.stringify(body)}::jsonb, ${key}, ${attempts},
              COALESCE(${runAfter}::timestamptz, now()))
      ON CONFLICT (idempotency_key) DO NOTHING
      RETURNING id, status, attempts, max_attempts, run_after
    `;
    if (row) return { created: true, job: row };
    const [existing] = await tx`
      SELECT id, status, attempts, max_attempts, run_after
      FROM agent_learning_jobs WHERE idempotency_key=${key} FOR UPDATE
    `;
    if (!existing) throw new Error("idempotency conflict row could not be resolved");
    return { created: false, job: existing };
  });
}

/** Atomically recover expired leases and claim one due job using SKIP LOCKED. */
export async function claimLearningJob({ sql, workerId, leaseSeconds = 120 } = {}) {
  requireSql(sql);
  const worker = requiredText(workerId, "workerId", 120);
  const lease = positiveInt(leaseSeconds, "leaseSeconds", 3600);
  return sql.begin(async tx => {
    await tx`
      UPDATE agent_learning_jobs
      SET status = CASE WHEN attempts >= max_attempts THEN 'failed' ELSE 'queued' END,
          lease_owner = NULL, lease_until = NULL,
          last_error = COALESCE(last_error, 'lease expired; recovered after worker interruption'),
          updated_at = now()
      WHERE status='running' AND lease_until <= now()
    `;
    const [job] = await tx`
      WITH candidate AS (
        SELECT id FROM agent_learning_jobs
        WHERE status='queued' AND run_after <= now() AND attempts < max_attempts
        ORDER BY run_after ASC, id ASC
        FOR UPDATE SKIP LOCKED LIMIT 1
      )
      UPDATE agent_learning_jobs j
      SET status='running', attempts=j.attempts+1,
          lease_owner=${worker}, lease_until=now() + (${lease} * interval '1 second'),
          updated_at=now(), last_error=NULL
      FROM candidate c WHERE j.id=c.id
      RETURNING j.id, j.job_type, j.target_role, j.payload, j.idempotency_key,
                j.attempts, j.max_attempts, j.lease_until
    `;
    return job || null;
  });
}

export async function heartbeatLearningJob({ sql, jobId, workerId, leaseSeconds = 120 } = {}) {
  requireSql(sql);
  const id = positiveInt(jobId, "jobId", Number.MAX_SAFE_INTEGER);
  const worker = requiredText(workerId, "workerId", 120);
  const lease = positiveInt(leaseSeconds, "leaseSeconds", 3600);
  const [row] = await sql`
    UPDATE agent_learning_jobs
    SET lease_until=now() + (${lease} * interval '1 second'), updated_at=now()
    WHERE id=${id} AND status='running' AND lease_owner=${worker}
      AND lease_until > now()
    RETURNING id, lease_until
  `;
  if (!row) throw new Error("job lease lost or worker does not own job");
  return row;
}

export async function completeLearningJob({ sql, jobId, workerId, result = {} } = {}) {
  requireSql(sql);
  const id = positiveInt(jobId, "jobId", Number.MAX_SAFE_INTEGER);
  const worker = requiredText(workerId, "workerId", 120);
  const body = objectPayload(result);
  const [row] = await sql`
    UPDATE agent_learning_jobs
    SET status='done', payload=payload || ${JSON.stringify({ result: body })}::jsonb,
        lease_owner=NULL, lease_until=NULL, completed_at=now(), updated_at=now()
    WHERE id=${id} AND status='running' AND lease_owner=${worker} AND lease_until > now()
    RETURNING id, status, completed_at
  `;
  if (!row) throw new Error("job lease lost or worker does not own job");
  return row;
}

export async function failLearningJob({ sql, jobId, workerId, error, retryBaseSeconds = 30, retryMaxSeconds = 3600 } = {}) {
  requireSql(sql);
  const id = positiveInt(jobId, "jobId", Number.MAX_SAFE_INTEGER);
  const worker = requiredText(workerId, "workerId", 120);
  const message = String(error instanceof Error ? error.message : error ?? "unknown error").slice(0, 4000);
  const base = positiveInt(retryBaseSeconds, "retryBaseSeconds", 86400);
  const cap = positiveInt(retryMaxSeconds, "retryMaxSeconds", 86400);
  if (cap < base) throw new Error("retryMaxSeconds must be >= retryBaseSeconds");
  const [row] = await sql`
    UPDATE agent_learning_jobs
    SET status=CASE WHEN attempts >= max_attempts THEN 'failed' ELSE 'queued' END,
        run_after=CASE WHEN attempts >= max_attempts THEN run_after ELSE
          now() + (LEAST(${cap}, ${base} * power(2, GREATEST(attempts-1,0))) * interval '1 second') END,
        last_error=${message}, lease_owner=NULL, lease_until=NULL, updated_at=now()
    WHERE id=${id} AND status='running' AND lease_owner=${worker} AND lease_until > now()
    RETURNING id, status, attempts, run_after
  `;
  if (!row) throw new Error("job lease lost or worker does not own job");
  return row;
}

export async function cancelQueuedLearningJob({ sql, jobId } = {}) {
  requireSql(sql);
  const id = positiveInt(jobId, "jobId", Number.MAX_SAFE_INTEGER);
  const [row] = await sql`
    UPDATE agent_learning_jobs
    SET status='cancelled', updated_at=now()
    WHERE id=${id} AND status='queued'
    RETURNING id, status
  `;
  return row || null;
}
