# Remote Learning Center staging preflight (no paid calls)

This is the first remote-access step for the approved-memory benchmark. It verifies that a dedicated, role-scoped connection can reach **agent_hq_staging** and read the approved-memory capability. It does not build or export a prompt pack, contact a model, write to the database, run migrations, or touch production.

## Why this uses a self-hosted runner

The staging database should not be opened to the public internet just to make a GitHub-hosted runner reach it. Run the workflow only on a trusted Linux self-hosted runner attached to the private Timeweb/staging network and labelled:

- `self-hosted`
- `linux`
- `agent-hq-staging`

The runner must be dedicated to this repository/environment, kept patched, and must not accept untrusted pull-request jobs. Do not register a runner on the production application container or expose its runner token in logs. If a safe private-network runner is not available, stop here; do not whitelist broad public IP ranges or publish PostgreSQL.

## One-time owner setup (not performed by this PR)

1. Provision/configure the trusted self-hosted runner on a private host that can reach staging; register the three labels above.
2. In GitHub **Settings → Environments**, create `learning-center-staging-read`, restrict deployment branches to the reviewed default branch, and require an owner approval before jobs enter the environment.
3. Add environment secret `LC_BENCHMARK_ROLE_DATABASE_URL`: a least-privilege SEO worker LOGIN URL for database `agent_hq_staging`. Do not use the supervisor, owner, production, or general `DATABASE_URL` credential.
4. Review the workflow file and merge the PR only when ready. Workflow dispatch is available after this manual workflow is present on the default branch.
5. From Actions, run **Learning Center remote staging preflight** and enter `YES`. Approve the environment gate yourself.

The job prints only database/role confirmation, approved-entry count, and a digest of IDs/scopes/versions/content hashes. It does not print titles or memory text. The digest is an integrity aid, not proof of memory quality.

## Gate after success

A successful preflight establishes remote connectivity and role-scoped retrieval only. It does **not** authorize or run the paid paired benchmark. Before any model requests, separately review the actual prompt pack in a controlled environment, pin model and current pricing, decide how blind outputs and the sealed key will be stored/access-controlled, and explicitly approve the paid run. The existing runner's USD 0.10 value is a preflight/stop estimate, not a provider-guaranteed billing ceiling.

Never paste database URLs, passwords, API keys, prompt-pack contents, or sealed keys into chat, GitHub issues, workflow inputs, or logs.
