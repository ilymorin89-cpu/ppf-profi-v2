# Agent HQ staging runbook

This runbook prepares an isolated staging deployment. It does not authorize production deployment, external messages, advertising, or spend.

## Preconditions

- A dedicated Linux host or VM for long-running Node.js processes (not a serverless web-function runtime).
- A dedicated staging PostgreSQL database. Never point this service at the production database.
- Node.js 22 and npm installed.
- Repository checked out at the reviewed Agent HQ branch/commit.
- A disposable PostgreSQL test database for database-only tests.
- No OpenAI API key or live model access is required or authorized by this package.

## 1. Prepare the host

Use a dedicated service account and a read-only application checkout where possible.

```sh
sudo useradd --system --create-home --shell /usr/sbin/nologin ppf-agent
sudo install -d -o root -g ppf-agent -m 0750 /opt/ppf-agent-hq
sudo install -d -o root -g ppf-agent -m 0750 /etc/ppf-agent-hq
```

Check out the reviewed branch into `/opt/ppf-agent-hq`, then install dependencies:

```sh
cd /opt/ppf-agent-hq
npm ci --omit=dev
```

Do not put `.env` files or credentials in the repository.

## 2. Create and migrate the staging database

Create a new database and a dedicated login for Agent HQ. Keep the migration owner separate from the runtime login where practical. Apply only the Agent HQ migrations to the new database:

```sh
psql "$STAGING_MIGRATION_URL" -v ON_ERROR_STOP=1 -f drizzle/0003_agent_hq.sql
psql "$STAGING_MIGRATION_URL" -v ON_ERROR_STOP=1 -f drizzle/0004_agent_budget.sql
psql "$STAGING_MIGRATION_URL" -v ON_ERROR_STOP=1 -f drizzle/0005_agent_learning.sql
```

Use a separate staging database URL for runtime. Verify that the budget row exists and remains disabled:

```sql
SELECT enabled, daily_cap_microusd, monthly_cap_microusd,
       per_run_cap_microusd, input_price_per_million_microusd,
       output_price_per_million_microusd
FROM agent_budget_config WHERE id = 1;
```

For a freshly migrated database, the initial state is `enabled = false` and zero caps/prices. On an existing staging database, inspect only; do not change its current budget values as part of this package.

The learning migration adds a separate `agent_learning_config` row with `autopromotion_enabled = false`. Keep it false during tests and until the owner approves bounded staging behavior. This migration does not alter `agent_approvals` or any existing `rejected` records.

## 3. Keep secrets and runtime configuration untouched

This package does not create, read, or update environment files, secrets, model configuration, or spend configuration. Database-only tests use `AGENT_HQ_TEST_DATABASE_URL`; keep it separate from production and from any live runtime URL.

The currently approved spend ceilings are $0.50 per day, $10 per month, and $0.02 per run. Do not update `agent_budget_config` from this runbook. Keep its `enabled` field false. Any budget or live API test requires separate owner approval.

The live runtime variables below are documented for architecture context only; do not populate or change them as part of this package:

- `DATABASE_URL`: staging-only PostgreSQL URL.
- `OPENAI_API_KEY`: secret for this workload.
- `AGENT_MODEL`: exact model identifier approved for staging.
- `AGENT_ROLE`: one of `coordinator`, `web_engineer`, `seo`, `geo`, `growth`, `analytics`, `qa_security`.
- Optional: `AGENT_MAX_OUTPUT_TOKENS`, `AGENT_POLL_MS`, `AGENT_WORKER_ID`.

Do not paste secrets into chat, commit them, or reuse production credentials. No secret configuration is part of this package.

## 4. Keep the budget disabled

This package does not enable the budget or supply an UPDATE statement. Read the staging row only:

```sql
SELECT enabled, daily_cap_microusd, monthly_cap_microusd, per_run_cap_microusd
FROM agent_budget_config WHERE id = 1;
```

Expected for this package: `enabled = false`. Do not start workers or change limits as part of these verification steps.

## 5. Run database-only tests; no live smoke test

Do not enqueue a live model task or start a worker. Worker startup can make an OpenAI API request, which is outside this package's authorization. The test suite uses PostgreSQL fixtures and does not invoke a model.

```sh
export AGENT_HQ_TEST_DATABASE_URL="$DISPOSABLE_TEST_DATABASE_URL"
npm run agent-hq:test
unset AGENT_HQ_TEST_DATABASE_URL
```

The `AGENT_HQ_TEST_DATABASE_URL` must point to a disposable database with migrations 0003, 0004, and 0005 applied. The test refuses to use the same URL as `DATABASE_URL`.

## 6. Validate before expanding

- Confirm tasks move through queued, claimed/running, review, and terminal states as expected.
- Confirm messages and artifacts are persisted and visible to the intended roles.
- Confirm QA blocks a parent without an explicit `VERDICT: PASS`.
- Runtime worker checks for disabled/exhausted budgets are out of scope here; do not launch workers to perform them.
- Confirm expired leases recover and retries stop at `max_attempts`.
- Confirm pending approvals are only recorded; no worker can execute them.
- Confirm learning candidates with empty evidence, external URLs, nonexistent artifact IDs, or non-matching excerpts end as `evidence_rejected` and cannot promote.
- Confirm a candidate remains pending until a different completed `qa_security` child task returns both `VERDICT: PASS` and `LEARNING_REVIEW: PASS`; QA cannot review its own task or artifact.
- Redeliver the same task result before and after candidate rollback; confirm the same source-task fingerprint is suppressed and no second candidate or confirmation is created.
- Confirm duplicate active/promoted statements from other tasks are suppressed and each decision appears in `agent_learning_events`.
- Confirm `learning-config off` blocks promotion and `learning-rollback` removes a promoted note from future worker prompts.
- Inspect `node scripts/agent-hq-bus.mjs status` and host logs after every test.

## 7. Runtime services are out of scope

Installing systemd units, starting workers, enabling a supervisor, or performing a live model smoke test requires separate approval. This package contains no authorization to perform those actions.

## Not included yet

- No production deployment, production migration, or production secrets.
- No web-site, GitHub-write, shell, advertising, payment, or customer-outreach tools.
- No approval execution UI or automatic approval execution.
- Learning promotion remains disabled in a freshly migrated database; enabling it is a separate staging-only operator action.
- No claim that a full end-to-end live model/QA test has passed until it is run in staging and independently reviewed.
