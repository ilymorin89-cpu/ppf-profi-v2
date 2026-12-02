-- Trusted insert path: keep recipient-only SELECT RLS while allowing a worker
-- to send a message without INSERT ... RETURNING exposing the row to its sender.
GRANT INSERT (task_id,conversation_id,from_role,to_role,kind,body,evidence,in_reply_to,idempotency_key)
  ON public.agent_messages TO agent_hq_runtime_fn_owner;
GRANT USAGE,SELECT ON SEQUENCE public.agent_messages_id_seq TO agent_hq_runtime_fn_owner;

DROP POLICY IF EXISTS message_insert_runtime_owner ON public.agent_messages;
CREATE POLICY message_insert_runtime_owner ON public.agent_messages FOR INSERT
  TO agent_hq_runtime_fn_owner WITH CHECK (
    public.agent_can_insert_own_message(task_id,from_role)
  );

CREATE OR REPLACE FUNCTION public.agent_send_message(
  p_task_id BIGINT,
  p_conversation_id UUID,
  p_from_role TEXT,
  p_to_role TEXT,
  p_kind TEXT,
  p_body TEXT,
  p_idempotency_key TEXT
)
RETURNS TABLE(message_id BIGINT, duplicate BOOLEAN)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public
AS $send_message$
DECLARE inserted_count INTEGER;
BEGIN
  IF p_from_role <> COALESCE(public.agent_role_for_session(),'__denied__')
     OR NOT public.agent_can_insert_own_message(p_task_id,p_from_role) THEN
    RAISE EXCEPTION 'authenticated worker cannot send this message';
  END IF;
  IF p_to_role NOT IN (
    'coordinator','web_engineer','seo','geo','growth','analytics','qa_security',
    'vk_strategist','copywriter','designer','image_generator','storyteller',
    'community_manager','content_seo','ads_manager','trend_scout',
    'auto_news_editor','auto_law_monitor','fact_checker','supervisor'
  ) OR p_kind NOT IN ('request','result','question','objection','handoff','approval_request','status')
    OR p_body IS NULL OR length(p_body)>8000
    OR p_idempotency_key IS NULL OR length(p_idempotency_key)>256 THEN
    RAISE EXCEPTION 'invalid inter-agent message payload';
  END IF;

  INSERT INTO public.agent_messages
    (task_id,conversation_id,from_role,to_role,kind,body,idempotency_key)
  VALUES
    (p_task_id,p_conversation_id,p_from_role,p_to_role,p_kind,p_body,p_idempotency_key)
  ON CONFLICT (idempotency_key) DO NOTHING;
  GET DIAGNOSTICS inserted_count = ROW_COUNT;

  IF inserted_count=1 THEN
    message_id := currval('public.agent_messages_id_seq');
    duplicate := FALSE;
  ELSE
    message_id := NULL;
    duplicate := TRUE;
  END IF;
  RETURN NEXT;
END
$send_message$;

GRANT CREATE ON SCHEMA public TO agent_hq_runtime_fn_owner;
ALTER FUNCTION public.agent_send_message(BIGINT,UUID,TEXT,TEXT,TEXT,TEXT,TEXT)
  OWNER TO agent_hq_runtime_fn_owner;
REVOKE CREATE ON SCHEMA public FROM agent_hq_runtime_fn_owner;
REVOKE ALL ON FUNCTION public.agent_send_message(BIGINT,UUID,TEXT,TEXT,TEXT,TEXT,TEXT) FROM PUBLIC;
DO $grant_send$
DECLARE role_name TEXT;
BEGIN
  FOREACH role_name IN ARRAY ARRAY[
    'agent_web_engineer','agent_geo','agent_growth','agent_analytics','agent_vk_strategist',
    'agent_copywriter','agent_designer','agent_image_generator','agent_storyteller',
    'agent_community_manager','agent_content_seo','agent_ads_manager','agent_trend_scout',
    'agent_auto_news_editor','agent_auto_law_monitor','agent_fact_checker',
    'agent_seo','agent_qa_security','agent_coordinator','agent_supervisor'
  ] LOOP
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.agent_send_message(BIGINT,UUID,TEXT,TEXT,TEXT,TEXT,TEXT) TO %I',role_name);
  END LOOP;
END
$grant_send$;
