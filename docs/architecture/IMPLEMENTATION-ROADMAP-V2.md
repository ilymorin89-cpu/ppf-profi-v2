# Digital Corporation v2 — Gated Implementation Roadmap

This is a sequence of evidence gates, not a promise of calendar delivery. Each phase ends with review; a failed gate stops progression.

## Phase 0 — Baseline and architecture map
- Inventory current main, open PRs, migrations, runtime scripts, local 8-agent system and cloud role workers separately.
- Map every architecture component to: implemented / tested / staging-verified / production-deployed / planned.
- Record ownership, dependencies, security boundary and rollback for each.
**Exit:** no ambiguous “implemented” claims; architecture and code map reviewed.

## Phase 1 — Reliable core (current priority)
- Complete review of Learning Center consolidated benchmark and full lifecycle stack in Draft PRs #182 and #183.
- Preserve paired benchmark and held-out cases; inspect safety regressions, determinism and evidence lineage.
- Establish one canonical benchmark command and retained result format.
- Add a durable report with commit SHA, dataset/version, test command, results and limitations.
**Exit:** current heads pass CI; benchmark can be reproduced; no duplicate competing engine; PRs reviewed before merge.

## Phase 2 — Control and audit
- Role/action permission matrix, task-state transitions, approval request lifecycle and audit event contract.
- Verify approval is bound to exact action, target, limits and expiry; stale approval cannot authorize changed payload.
- Add owner-facing read-only view for tasks, artifacts, approvals and budget before enabling action controls.
**Exit:** unauthorized actions fail closed in tests; dashboard is read-only and traceable.

## Phase 3 — Staging orchestration
- Prepare isolated staging database, least-privilege logins and secrets outside repository.
- Run a bounded coordinator-only smoke test, then specialist delegation, independent QA and supervisor consolidation.
- Verify retries, lease recovery, budget-block behavior, stop procedure and rollback.
**Exit:** staging evidence attached to reviewed PR/runbook; no production connection used.

## Phase 4 — PPF PROFI business pilot
- Select one low-risk workflow: research and draft a partner growth plan, with evidence and measurable acceptance criteria.
- Record baseline, recommendations, owner decisions and observed KPI after implementation.
- No automatic email, publishing, ad purchase or customer-facing action.
**Exit:** at least one attributable, reviewed business outcome; quality and cost are measured.

## Phase 5 — Local/cloud hybrid and scale
- Define a narrow, approved artifact exchange contract between local agents and cloud HQ.
- Add privacy filtering, source lineage, conflict resolution and manual promotion.
- Expand role count only when a role has a tested capability, permission profile, monitoring and owner.
- Multi-company tenancy follows PPF PROFI pilot; avoid premature generic platform complexity.
**Exit:** isolated company/workspace boundaries and tested data-access rules.

## Phase 6 — Production decision
A separate decision package must include staging evidence, threat model, secrets rotation, backups/restore, cost forecast, operational owner, monitoring, rollback and explicit change window.
No production deployment is authorized by this roadmap.

## Non-negotiable gates
- No merge without owner review.
- No production migration/deployment without separate explicit approval.
- No paid model test without specific approval and a hard preflight cap.
- No external actions without explicit approval for that action/batch.
- No promotion of agent-generated memory without evidence review and owner approval.
- No claimed success without a reproducible test or operational artifact.
