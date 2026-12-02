-- PPF PROFI Agent HQ Learning Center v1.
-- Staging-only migration. New tables are control-plane-only; worker LOGINs
-- receive no direct privileges. No model/provider integration is introduced.

CREATE TABLE IF NOT EXISTS agent_learning_sources (
  id BIGSERIAL PRIMARY KEY,
  source_type VARCHAR(32) NOT NULL,
  canonical_url TEXT,
  title VARCHAR(500) NOT NULL,
  publisher VARCHAR(240),
  published_at TIMESTAMPTZ,
  retrieved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  content_hash CHAR(64),
  trust_status VARCHAR(20) NOT NULL DEFAULT 'pending',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by VARCHAR(80) NOT NULL DEFAULT 'learning_collector',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT agent_learning_sources_type_check CHECK (source_type IN ('task_artifact','business_metric','web','document','manual')),
  CONSTRAINT agent_learning_sources_trust_check CHECK (trust_status IN ('pending','verified','rejected','stale')),
  CONSTRAINT agent_learning_sources_url_check CHECK (canonical_url IS NULL OR length(canonical_url) <= 2048),
  CONSTRAINT agent_learning_sources_hash_check CHECK (content_hash IS NULL OR content_hash ~ '^[0-9a-f]{64}$')
);
CREATE UNIQUE INDEX IF NOT EXISTS agent_learning_sources_hash_uq ON agent_learning_sources(content_hash) WHERE content_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS agent_learning_sources_trust_idx ON agent_learning_sources(trust_status, retrieved_at DESC);

CREATE TABLE IF NOT EXISTS agent_learning_observations (
  id BIGSERIAL PRIMARY KEY,
  task_id BIGINT REFERENCES agent_tasks(id) ON DELETE SET NULL,
  artifact_id BIGINT REFERENCES agent_artifacts(id) ON DELETE SET NULL,
  agent_role VARCHAR(48) NOT NULL,
  observation_type VARCHAR(48) NOT NULL,
  summary TEXT NOT NULL,
  evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
  metric_key VARCHAR(120),
  metric_value NUMERIC(20,6),
  metric_unit VARCHAR(40),
  metric_window_start TIMESTAMPTZ,
  metric_window_end TIMESTAMPTZ,
  source_id BIGINT REFERENCES agent_learning_sources(id) ON DELETE SET NULL,
  observed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT agent_learning_observation_metric_window_check CHECK (metric_window_end IS NULL OR metric_window_start IS NULL OR metric_window_end >= metric_window_start)
);
CREATE UNIQUE INDEX IF NOT EXISTS agent_learning_observation_artifact_event_uq ON agent_learning_observations(artifact_id, observation_type) WHERE artifact_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS agent_learning_observations_role_idx ON agent_learning_observations(agent_role, observed_at DESC);
CREATE INDEX IF NOT EXISTS agent_learning_observations_metric_idx ON agent_learning_observations(metric_key, observed_at DESC) WHERE metric_key IS NOT NULL;

CREATE TABLE IF NOT EXISTS agent_experience_records (
  id BIGSERIAL PRIMARY KEY,
  observation_id BIGINT NOT NULL UNIQUE REFERENCES agent_learning_observations(id) ON DELETE CASCADE,
  agent_role VARCHAR(48) NOT NULL,
  objective TEXT NOT NULL,
  outcome_status VARCHAR(20) NOT NULL DEFAULT 'unknown',
  lesson TEXT NOT NULL,
  confidence NUMERIC(4,3) NOT NULL DEFAULT 0.000,
  evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
  review_status VARCHAR(20) NOT NULL DEFAULT 'candidate',
  reviewed_by VARCHAR(80),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT agent_experience_outcome_check CHECK (outcome_status IN ('success','partial','failure','unknown')),
  CONSTRAINT agent_experience_confidence_check CHECK (confidence >= 0 AND confidence <= 1),
  CONSTRAINT agent_experience_review_check CHECK (review_status IN ('candidate','approved','rejected')),
  CONSTRAINT agent_experience_approval_audit_check CHECK (review_status <> 'approved' OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS agent_experience_role_review_idx ON agent_experience_records(agent_role, review_status, created_at DESC);

CREATE TABLE IF NOT EXISTS agent_knowledge_entries (
  id BIGSERIAL PRIMARY KEY,
  scope VARCHAR(16) NOT NULL DEFAULT 'global',
  agent_role VARCHAR(48),
  title VARCHAR(300) NOT NULL,
  content TEXT NOT NULL,
  source_ids BIGINT[] NOT NULL DEFAULT '{}',
  status VARCHAR(20) NOT NULL DEFAULT 'candidate',
  version INTEGER NOT NULL DEFAULT 1,
  valid_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  valid_until TIMESTAMPTZ,
  approved_by VARCHAR(80),
  approved_at TIMESTAMPTZ,
  created_by VARCHAR(80) NOT NULL DEFAULT 'learning_processor',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT agent_knowledge_scope_check CHECK ((scope='global' AND agent_role IS NULL) OR (scope='role' AND agent_role IS NOT NULL)),
  CONSTRAINT agent_knowledge_status_check CHECK (status IN ('candidate','approved','rejected','archived')),
  CONSTRAINT agent_knowledge_version_check CHECK (version > 0),
  CONSTRAINT agent_knowledge_validity_check CHECK (valid_until IS NULL OR valid_until > valid_from),
  CONSTRAINT agent_knowledge_approval_audit_check CHECK (status <> 'approved' OR (approved_by IS NOT NULL AND approved_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS agent_knowledge_approved_idx ON agent_knowledge_entries(scope, agent_role, valid_from DESC) WHERE status='approved';
CREATE INDEX IF NOT EXISTS agent_knowledge_search_idx ON agent_knowledge_entries USING GIN (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(content,'')));

CREATE TABLE IF NOT EXISTS agent_learning_jobs (
  id BIGSERIAL PRIMARY KEY,
  job_type VARCHAR(48) NOT NULL,
  target_role VARCHAR(48),
  status VARCHAR(20) NOT NULL DEFAULT 'queued',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  idempotency_key VARCHAR(180) NOT NULL UNIQUE,
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  run_after TIMESTAMPTZ NOT NULL DEFAULT now(),
  lease_owner VARCHAR(120),
  lease_until TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  CONSTRAINT agent_learning_job_status_check CHECK (status IN ('queued','running','done','failed','cancelled')),
  CONSTRAINT agent_learning_job_attempts_check CHECK (attempts >= 0 AND max_attempts BETWEEN 1 AND 10)
);
CREATE INDEX IF NOT EXISTS agent_learning_jobs_queue_idx ON agent_learning_jobs(run_after, id) WHERE status='queued';
CREATE INDEX IF NOT EXISTS agent_learning_jobs_lease_idx ON agent_learning_jobs(lease_until) WHERE status='running';

CREATE TABLE IF NOT EXISTS agent_eval_cases (
  id BIGSERIAL PRIMARY KEY,
  case_key VARCHAR(120) NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  agent_role VARCHAR(48) NOT NULL,
  title VARCHAR(300) NOT NULL,
  input JSONB NOT NULL,
  acceptance_criteria JSONB NOT NULL DEFAULT '[]'::jsonb,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by VARCHAR(80) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(case_key, version),
  CHECK (version > 0)
);
CREATE INDEX IF NOT EXISTS agent_eval_cases_active_idx ON agent_eval_cases(agent_role, case_key, version DESC) WHERE active=TRUE;

CREATE TABLE IF NOT EXISTS agent_eval_runs (
  id BIGSERIAL PRIMARY KEY,
  case_id BIGINT NOT NULL REFERENCES agent_eval_cases(id) ON DELETE RESTRICT,
  agent_role VARCHAR(48) NOT NULL,
  evaluator_version VARCHAR(80) NOT NULL,
  verdict VARCHAR(20) NOT NULL,
  score NUMERIC(6,3),
  result JSONB NOT NULL DEFAULT '{}'::jsonb,
  evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
  model VARCHAR(120),
  cost_microusd BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (verdict IN ('pass','revise','fail','insufficient_data')),
  CHECK (score IS NULL OR (score >= 0 AND score <= 100)),
  CHECK (cost_microusd >= 0)
);
CREATE INDEX IF NOT EXISTS agent_eval_runs_case_idx ON agent_eval_runs(case_id, created_at DESC);
CREATE INDEX IF NOT EXISTS agent_eval_runs_role_idx ON agent_eval_runs(agent_role, created_at DESC);

CREATE TABLE IF NOT EXISTS agent_business_experiments (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(300) NOT NULL,
  hypothesis TEXT NOT NULL,
  owner_role VARCHAR(48) NOT NULL,
  primary_metric VARCHAR(120) NOT NULL,
  baseline_value NUMERIC(20,6),
  target_value NUMERIC(20,6),
  actual_value NUMERIC(20,6),
  metric_unit VARCHAR(40),
  observation_start TIMESTAMPTZ,
  observation_end TIMESTAMPTZ,
  source_id BIGINT REFERENCES agent_learning_sources(id) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'proposed',
  conclusion TEXT,
  created_by VARCHAR(80) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (status IN ('proposed','approved','running','completed','cancelled','inconclusive')),
  CHECK (observation_end IS NULL OR observation_start IS NULL OR observation_end >= observation_start)
);
CREATE INDEX IF NOT EXISTS agent_business_experiments_status_idx ON agent_business_experiments(status, created_at DESC);

-- Control-plane-only access. agent_supervisor must be provisioned before this
-- migration. Worker LOGINs receive no direct access to Learning Center tables.
DO $learning_grants$
DECLARE
  table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'agent_learning_sources','agent_learning_observations','agent_experience_records',
    'agent_knowledge_entries','agent_learning_jobs','agent_eval_cases',
    'agent_eval_runs','agent_business_experiments'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', table_name);
    EXECUTE format('DROP POLICY IF EXISTS learning_supervisor_all ON public.%I', table_name);
    EXECUTE format('CREATE POLICY learning_supervisor_all ON public.%I FOR ALL TO agent_supervisor USING (true) WITH CHECK (true)', table_name);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE ON public.%I TO agent_supervisor', table_name);
  END LOOP;
END
$learning_grants$;

GRANT USAGE, SELECT ON SEQUENCE
  public.agent_learning_sources_id_seq,
  public.agent_learning_observations_id_seq,
  public.agent_experience_records_id_seq,
  public.agent_knowledge_entries_id_seq,
  public.agent_learning_jobs_id_seq,
  public.agent_eval_cases_id_seq,
  public.agent_eval_runs_id_seq,
  public.agent_business_experiments_id_seq
TO agent_supervisor;
