# Architecture v2 — Evidence and Capability Status

Updated 2026-12-03. This matrix intentionally distinguishes code, CI, staging and production. A passing CI job does not prove deployment or live business operation.

| Capability | Evidence currently known | Status | Next proof |
|---|---|---|---|
| PostgreSQL task/message runtime | Existing `docs/agent-hq/RUNTIME.md` describes task bus, worker, supervisor, migrations and manual CLI | Code/documented; runtime is explicitly not deployed | Verify exact branch/commit, CI and isolated staging |
| Staging procedure | Existing `docs/agent-hq/STAGING-RUNBOOK.md` | Runbook exists; no live staging success implied | Execute with owner-approved staging credentials and retain evidence |
| Learning Center paired benchmark | Draft PR #182, consolidated 32 synthetic cases and safety contracts | CI verified on latest known head; not merged | Owner review, inspect current workflow run, reproducible benchmark report |
| Learning Center full lifecycle | Draft PR #183, stacked on #182; observation → review → approval → retrieval → outcome tests | CI verified on latest known head; not merged | Owner review and end-to-end benchmark evidence |
| Latest CI at checkpoint | PR #182 run 46982131388 success; PR #183 run 46982297872 success | Workflow success on stated heads only | Recheck after any new commit |
| Paid benchmark smoke | Guarded script requires explicit environment confirmation and has $0.10 estimated ceiling | Script prepared; no paid run performed by this session | Local owner-run invocation with usage/billing report; do not treat estimate as provider hard limit |
| Owner dashboard / mobile control | Architecture target | Planned unless separately proven in code | Read-only control surface, RBAC and audit tests |
| Full 19-agent live deployment | Historical design target; current runtime docs list seven role identifiers in staging config | Not established as running | Role inventory, staging health and independent task-cycle evidence |
| Local 8-agent system | Separate `D:\PPF-PROFI-AGENTS` project | Separate local runtime; do not conflate with cloud HQ | Current local status requires local-machine evidence |
| Local/cloud synchronization | Architecture target | Planned | Minimized artifact contract and security tests |
| Commercial outreach / publishing | Must be approval-gated | Not authorized as autonomous live action | Draft-only workflow, explicit per-batch approval and provider integration review |
| Production deployment | Existing site is production; this branch is documentation-only | No deployment or production change from this work | Separate production decision and approved rollout plan |

## Interpretation rules
- **Code exists** means files/implementation are present, not that they are safe or operational.
- **CI passed** means a specific commit's automated workflow succeeded.
- **Staging verified** requires an actual isolated staging run and retained logs/results.
- **Production deployed** requires deployment evidence and explicit approval.
- **Planned** must not be presented as an available feature.
