# Collective Intelligence — Phased Implementation and Acceptance Plan

**Version:** 1.0  
**Status:** Proposed; no runtime implementation started  
**Feature branch:** `agent-hq/collective-intelligence-core`  
**Parent:** `agent-hq/digital-twin-ksp-spec`  
**Execution mode:** offline, deterministic, no paid API

## Phase 0 — Baseline and dependency integrity

- Reconfirm current PR/branch dependency chain and CI state.
- Obtain and inspect the fresh safe source export for `D:\PPF-PROFI-AGENTS`.
- Verify local role registry, task executor, runtime context construction, persistence, CLI, tests and Git state.
- Inspect hosted 19-role worker context, Learning Center collector, supervisor permissions and evaluation foundations.
- Record exact source SHAs and test commands.
- Do not modify runtime code in this phase.

**Exit gate:** current source baselines are known; no unresolved ambiguity about which codebase is being changed.

## Phase 1 — Memory contracts and safety tests

- Define JSON schemas for memory records, provenance, scope, lifecycle, evidence state, reasoning episodes and improvement proposals.
- Define source-lineage identity and freshness rules.
- Add synthetic fixtures only.
- Add tests for invalid provenance, unknown status, expired knowledge, conflicting versions and role-scope violations.
- Specify authenticated owner approval using an existing trusted local operator boundary; do not treat a reviewer string as authorization.

**Exit gate:** schemas and policy tests pass offline; no runtime integration yet.

## Phase 2 — Harden and reuse existing memory

- Reuse the current append-only JSONL local learning store.
- Enforce completed task state and artifact/task linkage during import.
- Add explicit quarantine for missing or untrusted task state.
- Add approval authorization and immutable audit events.
- Add lifecycle transitions: candidate, in_review, approved, rejected, stale, revoked, archived.
- Add freshness, scope and source-lineage filtering to approved-only search.
- Preserve backward compatibility with existing memory events; use a migration/reader compatibility layer, never destructive rewrite.

**Exit gate:** old records remain readable; import is idempotent; invalid/unapproved records cannot be retrieved.

## Phase 3 — Role-scoped context integration

- Audit the actual local runtime first; do not infer executor or prompt path from role registry alone.
- Add a read-only context builder that returns approved, relevant, non-stale knowledge for one role.
- Enforce strict token/byte limits and stable ordering.
- Preserve provenance and limitations in context.
- Add receipt for each agent context build.
- Prove all eight local roles receive the correct scope using deterministic tests.

**Exit gate:** tests prove actual runtime receives permitted knowledge and excludes candidate/rejected/stale/revoked records. A receipt proves loading, not competence.

## Phase 4 — Collective Reasoning and Uncertainty

- Add task decomposition and role selection as pure deterministic functions first.
- Define a structured report contract for facts, hypotheses, assumptions, unknowns, evidence and limitations.
- Add source-lineage deduplication and conflict detection.
- Add outcomes CONSENSUS, CONDITIONAL, DISAGREEMENT and INSUFFICIENT_DATA.
- Add independent QA challenge and counter-evidence fields.
- Store reasoning episodes without placing raw private data in shared memory.

**Exit gate:** synthetic multi-agent scenarios cover corroboration, duplicate sources, contradictory evidence, missing data and adversarial majority.

## Phase 5 — Self-Improvement and Evaluation

- Build an offline benchmark from synthetic, redacted cases.
- Generate improvement proposals from repeated measured failures.
- Compare baseline and candidate behavior on identical cases.
- Block promotion on safety regression or missing QA.
- Require explicit owner approval before any knowledge/instruction release.
- Track quality metrics; business metrics only when verified data is available.

**Exit gate:** proposals are reproducible, QA reviewed, owner gated and reversible; no autonomous prompt/code mutation.

## Phase 6 — Knowledge release and cross-plane rollout

- Reuse the Knowledge Synchronization Protocol.
- Publish only owner-approved knowledge packages and manifests.
- Transfer packages manually in v1.
- Run KSP DRY_RUN, validation, explicit import, context-use tests and rollback.
- Treat hosted 19-role integration as a separate compatibility target.
- Keep the 8-role local and 19-role hosted systems distinct.

**Exit gate:** complete offline end-to-end proof with receipts for each selected runtime plane. No unattended sync.

## Priority order

1. Source baseline and branch/CI integrity.
2. Memory integrity and approval security.
3. Approved-only context injection.
4. Deterministic reasoning and uncertainty.
5. Evaluation and controlled self-improvement.
6. Knowledge package release and cross-plane expansion.

Do not start by building dashboards or a large multi-agent orchestration layer. The highest-risk gap is whether approved knowledge can safely reach the actual runtime and be proven there.

## Global constraints

- No production, Timeweb, DNS, website, production DB, migration, deployment or scheduled-task changes.
- No paid API, provider model, paid web search or new service.
- No changes to current autonomy task, daemon or budget.
- No external outreach, publishing, spend or customer-facing actions.
- No secrets, private memory, customer data or contact databases in source control.
- Preserve queues, task results, logs, memory and existing settings.
- All implementation changes require a separate reviewed feature branch, offline tests, backup and rollback.
