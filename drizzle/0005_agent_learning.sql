CREATE TABLE IF NOT EXISTS agent_learning_config (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  autopromotion_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  policy_version VARCHAR(32) NOT NULL DEFAULT '1',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO agent_learning_config (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS agent_learning_candidates (
  id BIGSERIAL PRIMARY KEY,
  source_task_id BIGINT NOT NULL REFERENCES agent_tasks(id) ON DELETE RESTRICT,
  source_artifact_id BIGINT NOT NULL REFERENCES agent_artifacts(id) ON DELETE RESTRICT,
  created_by VARCHAR(48) NOT NULL,
  statement TEXT NOT NULL,
  evidence JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(evidence) = 'array'),
  fingerprint CHAR(64) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending_quality'
    CHECK (status IN ('evidence_rejected','pending_quality','quality_rejected','promoted','rolled_back')),
  reviewer_task_id BIGINT REFERENCES agent_tasks(id) ON DELETE RESTRICT,
  reviewer_artifact_id BIGINT REFERENCES agent_artifacts(id) ON DELETE RESTRICT,
  policy_version VARCHAR(32) NOT NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Invalid or quality-rejected proposals do not block a future, better-evidenced submission.
CREATE UNIQUE INDEX IF NOT EXISTS agent_learning_active_fingerprint_uq
  ON agent_learning_candidates (fingerprint)
  WHERE status IN ('pending_quality','promoted');
CREATE UNIQUE INDEX IF NOT EXISTS agent_learning_source_fingerprint_uq
  ON agent_learning_candidates (source_task_id, fingerprint);
CREATE INDEX IF NOT EXISTS agent_learning_source_idx
  ON agent_learning_candidates (source_task_id, source_artifact_id, status);

CREATE TABLE IF NOT EXISTS agent_learning_events (
  id BIGSERIAL PRIMARY KEY,
  candidate_id BIGINT NOT NULL REFERENCES agent_learning_candidates(id) ON DELETE RESTRICT,
  event_type VARCHAR(40) NOT NULL,
  status_from VARCHAR(32),
  status_to VARCHAR(32) NOT NULL,
  source_task_id BIGINT NOT NULL REFERENCES agent_tasks(id) ON DELETE RESTRICT,
  source_artifact_id BIGINT NOT NULL REFERENCES agent_artifacts(id) ON DELETE RESTRICT,
  reviewer_task_id BIGINT REFERENCES agent_tasks(id) ON DELETE RESTRICT,
  reviewer_artifact_id BIGINT REFERENCES agent_artifacts(id) ON DELETE RESTRICT,
  policy_version VARCHAR(32) NOT NULL,
  decision VARCHAR(48) NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS agent_learning_events_candidate_idx
  ON agent_learning_events (candidate_id, created_at, id);

CREATE OR REPLACE FUNCTION agent_learning_events_are_immutable()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'agent_learning_events is append-only';
END;
$$;
DROP TRIGGER IF EXISTS agent_learning_events_immutable ON agent_learning_events;
CREATE TRIGGER agent_learning_events_immutable
  BEFORE UPDATE OR DELETE ON agent_learning_events
  FOR EACH ROW EXECUTE FUNCTION agent_learning_events_are_immutable();
