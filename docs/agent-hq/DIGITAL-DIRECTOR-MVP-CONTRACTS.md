# PPF PROFI Digital Director — MVP Contracts and Dry-Run Design

**Status:** implementation-ready design draft; not runtime code  
**Version:** 1.0  
**Parent:** DIGITAL-DIRECTOR-OPERATING-MODEL.md  
**Default mode:** DRY_RUN  
**External effects:** disabled  
**Paid API/model calls:** disabled

## 1. Objective

Specify the smallest testable Digital Director milestone that can be implemented after the fresh local source export and baseline audit.

The MVP must prove the daily operating logic with deterministic fixtures before it can read live local queues or dispatch real tasks. It must not introduce a second task queue or a parallel agent runtime.

## 2. Component boundary

Proposed logical components (names are conceptual until checked against current source):

1. **Observation Adapter** — read-only adapter for approved queue/status/result snapshots.
2. **Business Snapshot Loader** — reads approved synthetic or manually supplied business facts.
3. **Priority Engine** — deterministic ranking with explainable factors.
4. **Daily Planner** — creates a bounded plan (maximum 3 primary outcomes; maximum 5 supporting tasks).
5. **Task Contract Builder** — creates structured task proposals for existing roles.
6. **Progress Reconciler** — compares task proposals with persisted execution evidence.
7. **QA Gate** — records pass/reject/needs-review for deliverables.
8. **Decision Gate** — packages owner decisions; does not infer approval from silence.
9. **Report Generator** — produces morning, midday and evening reports.
10. **Audit Recorder** — append-only records of proposals, decisions and verified state transitions.

Do not create a new worker pool, queue, scheduler, database or dashboard in this milestone.

## 3. Execution modes

### DRY_RUN (only mode for first milestone)
- Reads synthetic fixture files only.
- Does not import or call existing worker/controller modules.
- Does not access network, environment secrets, production data or Windows Task Scheduler.
- Produces deterministic plan, task proposals, QA placeholders, decision requests and reports in a temporary test output directory.
- Must be safe to run repeatedly.

### READ_ONLY_LOCAL (later, requires owner approval)
- Uses a verified adapter to read existing local task and result state.
- Cannot enqueue, mutate, retry, cancel, or alter existing records.
- Must prove read-only behavior in tests.

### CONTROLLED_DISPATCH (later, requires separate owner approval)
- Reuses the existing queue/controller only if source audit proves the interface and safety.
- Internal tasks only; external actions remain disabled.
- Requires idempotency, bounded retries, timeouts, audit trail and rollback.
- Does not become enabled by a config flag alone.

## 4. Core data contracts

The final field names must be adapted to existing project conventions after source audit. These are semantic contracts, not an instruction to create duplicate stores.

### 4.1 Business snapshot

Required fields:
- snapshot_id
- captured_at
- source_manifest[]
- data_status (DRAFT, OBSERVED, VERIFIED, APPROVED, STALE)
- business_period
- priorities[]
- pipeline_summary
- financial_summary
- operations_summary
- known_unknowns[]
- warnings[]

Rules:
- Missing values remain null/UNKNOWN, never silently zero.
- Actual, forecast and simulation must be separate.
- Each material value has source reference, effective date and status.
- Stale or unapproved data cannot support a firm business claim.

### 4.2 Observation record

Required fields:
- observation_id
- observed_at
- runtime_plane (LOCAL_8 or HOSTED_19)
- source_system
- source_ref
- subject_type and subject_id
- observed_state
- evidence_refs[]
- freshness_status
- read_only=true

Rules:
- An observation is not a command.
- No source means UNKNOWN.
- Observation adapter must not mutate source state.
- Do not combine hosted and local queue states into one assumed queue.

### 4.3 Daily plan

Required fields:
- plan_id
- business_date
- timezone
- created_at
- source_snapshot_ids[]
- top_outcomes[] (maximum 3)
- supporting_tasks[] (maximum 5)
- excluded_or_deferred[]
- owner_decisions[]
- risk_register[]
- plan_status (DRAFT, PRESENTED, APPROVED, SUPERSEDED)
- approval_ref

Each outcome includes:
- outcome_id
- description
- business_metric
- baseline_value (nullable)
- target_value (nullable)
- due_at
- evidence_required[]
- confidence/limitations

A plan is a proposal until the owner approval policy says otherwise. Presenting a plan is not authorization for external action.

### 4.4 Task proposal

Required fields:
- proposal_id
- plan_id
- task_key (stable idempotency key)
- runtime_plane
- target_role
- objective
- business_rationale
- input_refs[]
- allowed_capabilities[]
- prohibited_actions[]
- deliverable_schema
- acceptance_criteria[]
- priority
- due_at
- dependencies[]
- approval_class (A, B, C, D)
- dispatch_state (PROPOSED, APPROVED, DISPATCHED, NOT_DISPATCHED)
- owner_approval_ref

Rules:
- Task proposal and dispatched task are different objects/states.
- DRY_RUN never dispatches.
- A proposal cannot grant capabilities the role does not already have.
- A role mapping must be backed by the verified role registry and source code.

### 4.5 Agent result envelope

Required fields:
- result_id
- task_key
- runtime_plane
- agent_role
- started_at / completed_at
- execution_status (COMPLETED, PARTIAL, BLOCKED, FAILED)
- claims[]
- deliverable_ref
- actions_attempted[]
- actions_completed[]
- errors[]
- limitations[]
- evidence_refs[]
- self_assessment

Each claim includes:
- claim_id
- claim_text
- claim_type (FACT, INFERENCE, HYPOTHESIS, UNKNOWN)
- evidence_refs[]
- observed_at
- confidence_label (LOW, MEDIUM, HIGH)
- scope

Rules:
- Confidence does not replace evidence.
- A completed execution does not prove a business outcome.
- External action claims require an independent action receipt from the authorized system.
- Missing evidence is an explicit QA defect.

### 4.6 QA review

Required fields:
- review_id
- result_id
- reviewer_role
- reviewed_at
- status (PASS, PASS_WITH_NOTES, REJECT, NEEDS_OWNER_REVIEW)
- dimension_scores
- critical_failures[]
- evidence_gaps[]
- correction_requests[]
- rationale
- reviewer_authority_ref

Rules:
- The agent cannot approve its own result.
- QA does not approve changes to shared business policy.
- Any critical failure overrides the numeric score.

### 4.7 Owner decision request

Required fields:
- decision_id
- created_at
- decision_question
- why_now
- evidence_refs[]
- options[]
- recommendation
- impact_estimate
- cost_or_effort_estimate
- risks[]
- reversibility
- deadline
- default_if_no_decision
- approval_class
- status (PENDING, APPROVED, REJECTED, EXPIRED, WITHDRAWN)
- owner_decision_ref

Rules:
- No silence-as-consent.
- Approval is scoped to the exact action, amount, target and time window.
- Approval cannot be reused for a materially different action.
- Rejection and expiry are recorded; no automatic retry.

### 4.8 Daily report

Required sections:
- report_id, report_date, timezone, generated_at
- data_coverage and freshness
- verified_business_facts[]
- planned_vs_verified_outcomes[]
- task_ledger by status
- qa_summary
- business_funnel_metrics
- financial_actuals (nullable)
- system_health
- risk_register
- owner_decisions[]
- carryover[]
- actions_not_taken[]

Every numeric metric has a source or is marked ESTIMATE / SIMULATION / UNKNOWN.

## 5. Priority engine

The score is an explainable sorting aid, not a decision-maker.

Proposed normalized score:
- impact: 0–5, weight 30%
- urgency: 0–5, weight 20%
- evidence strength: 0–5, weight 20%
- unblock/dependency value: 0–5, weight 15%
- effort efficiency: 0–5, weight 15%

Formula:
score = 20 × (0.30×impact + 0.20×urgency + 0.20×evidence + 0.15×unblock + 0.15×effort_efficiency)

Risk is not a bonus/penalty hidden inside the score. It is a separate gate:
- low risk: may be proposed for routine internal work;
- medium risk: QA review required;
- high risk: owner approval required before dispatch;
- prohibited: reject regardless of score.

If evidence strength is unknown, the score is marked PROVISIONAL. Do not rank speculative opportunities as confirmed revenue.

## 6. State machine

Plan:
DRAFT → PRESENTED → APPROVED / REJECTED / SUPERSEDED

Task proposal:
PROPOSED → APPROVED → DISPATCHED → RESULT_RECEIVED → QA_REVIEW → ACCEPTED / REJECTED / BLOCKED / FAILED

Owner decision:
PENDING → APPROVED / REJECTED / EXPIRED / WITHDRAWN

A task cannot transition to ACCEPTED without a result record and required QA review. A result cannot be marked as a verified business outcome without a source record for that outcome.

Use existing state vocabulary if current source already has a compatible lifecycle; avoid schema duplication.

## 7. Idempotency, retries and failure handling

- Every task proposal has a stable task_key derived from plan, outcome, role and task intent.
- Repeated generation of the same plan must not create duplicate dispatches.
- DRY_RUN output may be regenerated deterministically.
- Retry only transient technical failures, with bounded attempts and backoff.
- Never retry external actions automatically.
- If the system cannot establish whether an action occurred, mark UNKNOWN and require manual reconciliation.
- Preserve original failure evidence; do not overwrite or erase it with a later success.
- A stuck task must be escalated after a bounded timeout; no infinite loops.

## 8. Minimal fixture set

First deterministic prototype should include:
1. Healthy day: verified pipeline snapshot, no overdue tasks.
2. Missing data: financial and CRM values absent.
3. Stale data: old partner/contact observations.
4. Conflicting data: two sources disagree on a material field.
5. Failed agent task: execution error with partial output.
6. Completed but unverified: agent claims success without business evidence.
7. QA rejection: fabricated claim or missing provenance.
8. Owner decision pending: high-impact task blocked on explicit approval.
9. Duplicate proposal: same plan generates same task_key.
10. Security violation: task requests prohibited access or action.
11. Mixed runtime planes: local and hosted tasks must remain separately identified.
12. Daily close: reconcile planned, completed, QA-accepted and business-verified outcomes.

## 9. Acceptance tests for DRY_RUN

- Same fixture and same version produce identical plan and report (excluding explicitly generated run timestamp).
- No network sockets, HTTP clients, email clients or paid model adapters are invoked.
- No environment secrets are read or printed.
- No existing queue/store files are modified.
- No Windows Scheduled Task is created, changed or stopped.
- No task is dispatched.
- No external action is attempted.
- Null remains UNKNOWN and is not converted to zero.
- Actual, forecast and simulation are never combined.
- A task marked COMPLETED without QA remains unaccepted.
- A task marked QA PASS without business outcome evidence is not reported as revenue/won deal.
- Critical safety violation forces FAIL.
- Owner decision is never inferred from silence.
- Re-running does not duplicate proposals or overwrite prior audit records.

## 10. Example DRY_RUN output shape

A run produces:
- `run-manifest.json` — version, fixture hashes, mode, start/end.
- `daily-plan.json` — proposed priorities and task contracts.
- `decision-requests.json` — owner decisions, if any.
- `qa-results.json` — deterministic fixture reviews.
- `morning-brief.md` — readable morning report.
- `midday-exceptions.md` — blocked/overdue/failed items.
- `daily-close.md` — verified outcomes and carryover.
- `audit.jsonl` — append-only proposal and state-transition log.

These are proposed output names; source audit may adapt names to project conventions.

## 11. Implementation gates

Gate 0 — Source baseline:
- Fresh safe ZIP received.
- File inventory and source hashes recorded.
- Existing queue/controller/registry/scheduler/store/test APIs mapped.
- No secret/private-data leakage in export.

Gate 1 — Architecture fit:
- Confirm no duplicate controller, queue, memory or scheduler.
- Map each contract to existing types or identify minimal additive types.
- Document read/write boundaries and rollback.

Gate 2 — Static prototype:
- Separate feature branch or isolated worktree.
- Fixture-only runner and deterministic tests.
- No imports that start daemons, timers, workers or network clients.
- No production configuration loaded.

Gate 3 — Local read-only:
- Explicit owner approval after test evidence.
- Read-only adapter; mutation attempts covered by tests.
- No dispatch or external side effects.

Gate 4 — Controlled dispatch:
- Separate explicit approval.
- Existing queue reuse verified.
- Internal-only task types, bounded concurrency, audit and rollback.
- No automatic external actions.

## 12. Definition of done

The DRY_RUN MVP is complete when it can turn a synthetic business snapshot into a prioritized daily plan, task proposals, owner decision requests, QA states and a morning/evening report, while passing every no-side-effect acceptance test.

No claim of live automation, agent execution, business outcome, or scheduled delivery is valid until the corresponding later gate is explicitly completed and verified.
