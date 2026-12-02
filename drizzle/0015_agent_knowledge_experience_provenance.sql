-- Link an approved knowledge entry to the exact reviewed experience record.
-- Nullable for legacy/manual knowledge; new owner-approved learning must set it.
ALTER TABLE public.agent_knowledge_entries
  ADD COLUMN IF NOT EXISTS source_experience_id BIGINT
  REFERENCES public.agent_experience_records(id) ON DELETE RESTRICT;

CREATE UNIQUE INDEX IF NOT EXISTS agent_knowledge_source_experience_uq
  ON public.agent_knowledge_entries(source_experience_id)
  WHERE source_experience_id IS NOT NULL;

COMMENT ON COLUMN public.agent_knowledge_entries.source_experience_id IS
  'Auditable origin experience record for owner-approved learning; unique to prevent duplicate promotion.';
