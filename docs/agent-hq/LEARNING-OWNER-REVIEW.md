# Learning Center owner review and publication (staging only)

This is a manual control-plane command. It does not run autonomously, call a model, or write to production.

## Preconditions
- The approved PR/migration chain is installed in the intended staging environment.
- `STAGING_DATABASE_URL` points only to database `agent_hq_staging` and authenticates as PostgreSQL role `agent_supervisor`.
- `LEARNING_OWNER_ID` is set by the staging operator to the owner's canonical review identifier. Keep staging credentials private.

## Review
Read-only evidence report:
```powershell
$env:STAGING_DATABASE_URL = "..."
$env:LEARNING_OWNER_ID = "..."
node scripts/agent-hq-learning-review.mjs
```

For a specific experience, inspect whether it is eligible, insufficient, or needs revision:
```powershell
node scripts/agent-hq-learning-owner-review.mjs --id 123 --decision revise --owner "<owner-id>"
```
Revision is read-only and leaves the record in candidate state.

## Owner decision
Reject:
```powershell
node scripts/agent-hq-learning-owner-review.mjs --id 123 --decision reject --owner "<owner-id>" --confirm "REJECT 123"
```

Approve and publish to the staging knowledge table:
```powershell
node scripts/agent-hq-learning-owner-review.mjs --id 123 --decision approve --owner "<owner-id>" --confirm "APPROVE 123"
```

Approval re-runs the evidence gate under a row lock and in one transaction. It creates an approved knowledge entry linked by `source_experience_id`, preserves valid source IDs, and marks the experience reviewed. A unique index prevents promoting the same experience twice. Failed checks roll back the transaction.

The typed phrase is an explicit human action, not an independent identity provider. The security boundary is the restricted staging database credential plus operator-controlled `LEARNING_OWNER_ID`; do not share that credential or treat this CLI as production-grade SSO. A staging approval does not deploy or alter production. Runtime exposure still requires a separately approved migration/deployment.

No auto-approval, auto-publishing, paid model call, external outreach, or production mutation is enabled.
