-- Correct previously installed message RLS without granting senders access
-- to message bodies. PostgreSQL applies SELECT policies to INSERT ... RETURNING,
-- so application inserts now use the sequence's connection-local currval instead.
DROP POLICY IF EXISTS message_read_sender_own ON public.agent_messages;
