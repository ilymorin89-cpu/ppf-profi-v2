-- Narrow read-only capability for workers to retrieve approved, current knowledge.
-- Worker LOGINs never receive direct SELECT on Learning Center tables.
DO $owner$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='agent_hq_runtime_fn_owner'
    AND NOT rolcanlogin AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole
    AND NOT rolinherit AND NOT rolbypassrls) THEN
    RAISE EXCEPTION 'agent_hq_runtime_fn_owner is missing or unsafe';
  END IF;
END
$owner$;

GRANT SELECT (id,scope,agent_role,title,content,status,version,valid_from,valid_until)
  ON public.agent_knowledge_entries TO agent_hq_runtime_fn_owner;

DROP POLICY IF EXISTS learning_runtime_context_read ON public.agent_knowledge_entries;
CREATE POLICY learning_runtime_context_read ON public.agent_knowledge_entries
  FOR SELECT TO agent_hq_runtime_fn_owner
  USING (
    status='approved'
    AND valid_from <= now()
    AND (valid_until IS NULL OR valid_until > now())
  );

CREATE OR REPLACE FUNCTION public.agent_learning_context(p_limit INTEGER DEFAULT 6)
RETURNS TABLE(
  entry_id BIGINT,
  scope TEXT,
  title TEXT,
  content TEXT,
  version INTEGER,
  valid_from TIMESTAMPTZ,
  valid_until TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path=pg_catalog,public
AS $learning_context$
DECLARE
  v_role TEXT;
BEGIN
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 10 THEN
    RAISE EXCEPTION 'knowledge context limit must be between 1 and 10'
      USING ERRCODE='22023';
  END IF;

  v_role := public.agent_role_for_session();
  IF v_role IS NULL THEN
    RAISE EXCEPTION 'authenticated worker identity is required for knowledge retrieval'
      USING ERRCODE='42501';
  END IF;

  RETURN QUERY
  SELECT k.id,k.scope::TEXT,k.title::TEXT,left(k.content,3000),
         k.version,k.valid_from,k.valid_until
  FROM public.agent_knowledge_entries k
  WHERE k.status='approved'
    AND k.valid_from <= now()
    AND (k.valid_until IS NULL OR k.valid_until > now())
    AND (k.scope='global' OR (k.scope='role' AND k.agent_role=v_role))
  ORDER BY CASE WHEN k.scope='role' THEN 0 ELSE 1 END,
           k.valid_from DESC,k.id DESC
  LIMIT p_limit;
END
$learning_context$;

ALTER FUNCTION public.agent_learning_context(INTEGER) OWNER TO agent_hq_runtime_fn_owner;
REVOKE ALL ON FUNCTION public.agent_learning_context(INTEGER) FROM PUBLIC;

DO $worker_exec$
DECLARE
  role_name TEXT;
BEGIN
  FOREACH role_name IN ARRAY ARRAY[
    'agent_web_engineer','agent_geo','agent_growth','agent_analytics','agent_vk_strategist',
    'agent_copywriter','agent_designer','agent_image_generator','agent_storyteller',
    'agent_community_manager','agent_content_seo','agent_ads_manager','agent_trend_scout',
    'agent_auto_news_editor','agent_auto_law_monitor','agent_fact_checker',
    'agent_seo','agent_qa_security','agent_coordinator'
  ] LOOP
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.agent_learning_context(INTEGER) TO %I',role_name);
  END LOOP;
END
$worker_exec$;
