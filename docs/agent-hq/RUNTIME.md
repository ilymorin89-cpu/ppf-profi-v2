# Agent HQ runtime skeleton

This branch adds a PostgreSQL-backed task/message transport, lifecycle CLI and a first model-backed role worker. It is not deployed or running as a service.

## Files
- `drizzle/0003_agent_hq.sql`: durable tables for tasks, messages, runs, artifacts and approvals.
- `drizzle/0004_agent_budget.sql`: fail-closed global daily, monthly and per-run spend limits plus model token pricing.
- `scripts/agent-hq-bus.mjs`: enqueue tasks, exchange role-to-role messages, inspect inboxes, claim tasks, renew leases, complete/fail tasks and recover expired leases.
- `scripts/agent-hq-worker.mjs`: independent role process that claims tasks, calls the OpenAI Responses API, renews its lease, stores results and sends result/status messages. Workers can message other roles directly; only coordinator can create child tasks. Any role can submit a pending approval request for restricted actions; requesting permission never executes the action.
- `scripts/agent-hq-supervisor.mjs`: watches coordinator parent tasks, waits for specialist children, creates an independent QA task and consolidates completed artifacts.
- `package.json`: `npm run agent-hq -- <command>` convenience script.

## Safe setup
1. Back up PostgreSQL.
2. Apply `drizzle/0003_agent_hq.sql`, `drizzle/0004_agent_budget.sql`, and `drizzle/0005_agent_learning.sql` in an isolated staging database only after review.
3. Existing approved budget ceilings are $0.50 per day, $10 per month, and $0.02 per run. This package does not write or enable the budget row. Keep `agent_budget_config.enabled = FALSE`; any budget change requires separate owner approval.
4. Set `DATABASE_URL` only in an approved staging runtime. Never commit it or paste it into chat.
5. Install project dependencies and run database-only tests. Do not start model workers without separate approval for a live API test.

## Commands
```bash
npm run agent-hq -- enqueue seo 'Audit crawlability' 'Check robots, sitemap and key URLs; return evidence.'
npm run agent-hq -- send seo web_engineer 1 request 'Please inspect the crawl response for this URL.'
npm run agent-hq -- inbox web_engineer
npm run agent-hq -- claim seo seo-worker-01
npm run agent-hq -- heartbeat seo-worker-01 1
npm run agent-hq -- complete seo-worker-01 1 'Findings with evidence and recommended next action'
npm run agent-hq -- fail seo-worker-01 1 'Provider timeout'
npm run agent-hq -- recover
npm run agent-hq -- status
npm run agent-hq -- approvals
```

- `claim` uses `FOR UPDATE SKIP LOCKED` and grants a three-minute lease.
- `heartbeat` renews the lease and moves the task to running.
- `complete` verifies lease ownership, marks the task done and saves a result artifact atomically.
- `fail` verifies lease ownership, records a status message and requeues the task until its attempt limit; exhausted tasks go to `dead_letter`.
- `recover` requeues expired leases or dead-letters tasks whose attempts are exhausted.
- `status` reports task counts, recorded spend, configured caps and pending approvals.
- `approvals` lists pending approval requests without approving them.
- `learning-list` displays candidates and their append-only decision history.
- `learning-config off` immediately disables automatic promotion; the migration default is off.
- `learning-promote <candidateId>` re-evaluates a pending candidate only against its stored completed QA artifact and current config.
- `learning-rollback <candidateId> <reason>` removes a promoted candidate from future worker prompts and appends a rollback event.

The model-backed worker renews its lease every 45 seconds and sends results to the coordinator inbox. Run one separate process per role/worker identity, plus one supervisor process. Coordinator tasks with delegated children remain in review; the supervisor waits for specialist work, creates a QA task, provides sibling artifacts to QA, then consolidates results. A blocked or failed specialist blocks the parent for manual coordinator intervention. QA must return an explicit `VERDICT: PASS`; `REVISE`, missing verdicts or unclear output block parent completion and notify coordinator. It currently has no website, shell, GitHub, ad-platform or messaging-provider tools; its only external action is a model API request. `AGENT_MAX_OUTPUT_TOKENS` defaults to 1200 and is capped at 8192. Before launch, configure the exact selected model's input/output prices and approved caps in `agent_budget_config`; the migration defaults to disabled and workers refuse to start or claim tasks until valid caps are enabled. Worker reservations are conservative: they reserve estimated input plus the full output-token allowance before each call, serialize budget checks, and reconcile successful runs to reported usage. Provider-side billing limits are still recommended as a second barrier. The CLI remains a manual transport/operations utility.

## Integration tests

After applying the migration to a disposable PostgreSQL test database, set `AGENT_HQ_TEST_DATABASE_URL` to that database and run `npm run agent-hq:test`. The test refuses to use the same URL as `DATABASE_URL`; it creates uniquely named test tasks and deletes them afterward. Never point it at production.

## Security and autonomy boundaries
- Each worker identity may renew, complete or fail only a task whose lease it owns.
- No worker receives database credentials in prompts or messages.
- External publishing, advertising spend, customer outreach, destructive database changes and production deployment must remain behind explicit approval records. The worker exposes `request_approval` to create a pending record and notify coordinator; it has no tool to approve or execute that request.
- Apply least-privilege tool permissions per role; QA must be independent from the worker being reviewed.

## Autonomous learning

Learning is additive and disabled by default. The worker creates a candidate only when a specialist result explicitly contains `LEARNING_CANDIDATE:` and one or more `LEARNING_EVIDENCE:` lines. Each evidence line must use `artifact:<id> | <exact excerpt>`, reference a different existing Agent HQ artifact, and match text in that artifact. External URLs are not accepted because this worker has no web-fetch capability to verify them. Missing or malformed evidence is stored as `evidence_rejected` and cannot enter promotion. A repeated normalized statement from the same source task is suppressed in every status, including after rollback; an active or promoted statement from another task is also suppressed. A retry is therefore not counted as a second confirmation.

Candidates from specialist child tasks remain `pending_quality` until a distinct `qa_security` child completes. The reviewer task must be completed, its result artifact must belong to that task, and QA cannot review a candidate from its own task or role. Promotion requires both `VERDICT: PASS` and `LEARNING_REVIEW: PASS`, valid evidence, a specific statement within policy length, and `autopromotion_enabled = true`. QA must explicitly verify every learning citation and the usefulness and safety of each rule. A normal QA pass without the separate learning line does not promote anything. Only promoted notes for the same role are added to future worker prompts as untrusted, defeasible context; they never override current instructions or safety requirements.

Every candidate decision and status transition records source task/artifact, evidence, reviewer task/artifact, decision details and policy version in `agent_learning_events`. The event log rejects UPDATE and DELETE. Old approval rows with status `rejected` are in a separate existing table and are never scanned, replayed or modified by this feature.

Learning promotion remains off. This runtime guide does not authorize turning it on; that requires separate explicit approval. To roll back a promoted note in an approved test database, use `npm run agent-hq -- learning-rollback <candidateId> <reason>`. To turn promotion off, use `npm run agent-hq -- learning-config off`.

## Verification status
The local test suite uses a disposable PostgreSQL 16 database and does not call OpenAI. It covers learning gates, evidence, replay suppression, QA independence, audit/rollback, queue leases and supervisor PASS/REVISE/missing-verdict/empty-parent cases. No production database connection or migration, live task, or worker process was used for these checks.

## Remaining implementation
1. Validate the CI run and expand tests for budget reservation races, approval integrity and supervisor QA lifecycle.
2. Add a protected owner/admin view for task state, messages, artifacts, approvals and spend.
3. Add least-privilege website, analytics and GitHub adapters; keep publish, deploy, ads, external messages, spend and destructive database actions approval-gated.
4. Deploy persistent worker and supervisor processes separately from the public Next.js website only after staging validation and explicit production approval.
