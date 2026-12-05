# Agent HQ Outcome + Handoff Contract

**Status:** implementation specification / review gate  
**Date:** 2026-12-05  
**Scope:** hosted Agent HQ and local PPF-PROFI-AGENTS, with explicit runtime separation  
**Safety:** documentation-only in this PR. No code runtime changes, migrations, staging/production access, deployment, outbound contact, or paid model calls.

## Why this work is needed

Agent startup, a successful worker run, an artifact row, or a completed parent task are not individually proof that a business objective was achieved. Existing E2E and capability benchmarks cover important technical and synthetic behavior, but must not be presented as evidence of real-world business quality.

The local eight-role workflow and hosted 19-role Agent HQ are separate runtimes. A result in one does not certify the other. This contract creates shared vocabulary and acceptance criteria without merging their registries, credentials, databases, or deployment paths. It is an audit-and-integration specification, not a proposal to create parallel subsystems. The first deliverable is a factual inventory of what exists and which runtime actually invokes it.

## Initial hosted-code findings (base branch audit)

Reviewed against base commit `b75bde1bc56d5e347fb2c11003bf3b1ea7c03fac` (the PR #203 stack base). These are source-code observations, not a claim that the live staging/production deployment matches this commit.

### Existing components — do not duplicate

- `drizzle/0003_agent_hq.sql` already defines `agent_tasks` (parent_task_id, acceptance_criteria, status, attempts, max_attempts, lease fields), `agent_messages` (kind, evidence JSONB, in_reply_to, unique idempotency_key), `agent_runs`, `agent_artifacts` (task, creator, type, content, evidence), and `agent_approvals`.
- `scripts/agent-hq-bus.mjs` claims tasks with `FOR UPDATE SKIP LOCKED`, enforces role/login and lease ownership, and completes a task plus inserts its result artifact in one transaction. Its failure path retries up to max_attempts then sets dead_letter. Some administrative bus commands (`enqueue/status/recover`) are explicitly disabled behind missing dedicated authorization; do not infer that all recovery paths are exposed through this CLI.
- `scripts/agent-hq-supervisor.mjs` already calls the trusted expired-task/budget recovery function, blocks automatic retry when budget reservation is active/unknown, creates scoped Coordinator/QA access, schedules independent QA, returns a parent to Coordinator after `REVISE`, and consolidates specialist artifacts after QA `PASS`.
- `tests/agent-hq.supervisor-cli.test.mjs` and `scripts/agent-hq-four-agent-e2e.mjs` already exercise a deterministic Coordinator → SEO → QA → Supervisor route. The test checks that QA's dedicated DB login can read the exact SEO artifact marker, persists a machine-readable PASS, sends the verdict, and that Supervisor consolidates only after PASS. A separate test covers QA REVISE → Coordinator revision → fresh QA.
- The repository also contains a dedicated task access/RLS model and authenticated worker/message capability migrations. Preserve these security boundaries; do not replace them with broad cross-role reads or direct inserts.

### Initial gaps / questions confirmed by source

1. `agent_tasks` is the persisted task-state record, but transition SQL is currently distributed across bus, worker, and Supervisor scripts. Audit allowed transitions, race conditions, and who may finalize parent/child state; do not create a new state service until this is understood.
2. `agent_artifacts` is the existing canonical result store candidate. Completion creates a result artifact, and Supervisor creates a consolidated artifact. Confirm exact version/lineage and ensure downstream role prompts consume the expected artifact; do not add a second artifact registry.
3. `agent_messages` already carries idempotency and evidence fields. The handoff audit must distinguish message delivery from artifact consumption. Existing E2E proves scoped artifact visibility for its fixture, but does not by itself prove every local business workflow or all failure/restart cases.
4. Existing Supervisor recovery is partly implemented; audit the SQL recovery function and local scheduler wiring before proposing another recovery/dead-letter mechanism.
5. The B2B curriculum/benchmark in PR #203 is synthetic and documents that it is not automatically injected into the local worker. This remains a separate integration check.
6. The Windows local runtime `D:\\PPF-PROFI-AGENTS` is not directly available through this GitHub source audit. Its observed single-agent behavior must be diagnosed against local files/logs separately; hosted E2E success is not local-runtime proof.

This initial audit narrows the next code change to the smallest proven defect in the existing integration. It does not yet certify production/staging state or complete the local-runtime trace.

## 1. First gate: architecture and integration inventory

Before implementing any contract or adding tables, document the existing flow separately for local and hosted runtimes. Trace the actual code path from task creation through dispatch, worker execution, artifact persistence, handoff, QA, Supervisor finalization, and dashboard rendering. Include exact modules/functions, database entities and constraints, state transitions, tests, and runtime entry points. Distinguish implemented-and-used, implemented-but-unwired, test-only, and proposed.

### Single authoritative task state

Identify the existing canonical owner of task state and its allowed transition function. Dashboard, Coordinator, Supervisor, worker, and local scheduler must not independently invent or overwrite status. If multiple writers exist, fix their use of the existing state-transition API before adding new states or services. Dashboard should be a projection, not a second state authority. Any state-owner decision must be supported by code references and tests, not inferred from naming.

### Canonical result and lineage

Identify the current canonical artifact/result store. Reuse its IDs and relationships where possible. A handoff trace must resolve task ID, run ID, producer role, artifact ID/version, parent artifact, recipient, consumer acknowledgment/consumption, QA result, and next action. Do not introduce a second result store if existing artifacts can carry this lineage.

## 2. Required task outcome envelope

Every business task should produce a validated outcome envelope, persisted as a versioned artifact (reuse the existing artifact mechanism where suitable; do not create a parallel storage table without a schema audit).

```json
{
  "contract": "agent-hq-outcome/v1",
  "task_id": "stable task identifier",
  "run_id": "stable execution identifier",
  "objective": "plain-language measurable objective",
  "execution_status": "completed | partial | blocked | failed",
  "business_outcome": "achieved | no_verified_opportunities | needs_owner_decision | incomplete | not_applicable",
  "completion_reason": "short evidence-based explanation",
  "metrics": {},
  "artifact_refs": [],
  "evidence_refs": [],
  "limitations": [],
  "next_action": {
    "owner": "role or human",
    "action": "explicit next step or null",
    "due_at": null
  },
  "qa": {
    "status": "pending | passed | failed | waived_by_owner",
    "reviewer": "role",
    "findings": []
  },
  "created_at": "ISO-8601 UTC",
  "schema_version": 1
}
```

The example is illustrative, not an approved database schema. IDs and timestamps must be generated by the runtime, not fabricated by the model.

### Status semantics

- `execution_status=completed` means the defined procedure ran to its declared stopping condition; it does **not** imply commercial success.
- `business_outcome=achieved` is allowed only when objective-specific success criteria and evidence are satisfied.
- `no_verified_opportunities` is a valid research result only when source coverage, time window, geography, search actions, and QA are recorded. It must not hide a skipped or unavailable search.
- `partial` / `incomplete` must identify missing steps and remaining work.
- `blocked` must name the dependency or permission that prevented execution.
- `failed` must contain a machine-readable failure category and safe diagnostic reference.
- Never convert missing evidence, an empty output, or an unexecuted step into success.

## 3. Objective-specific success criteria

Before execution, Controller must persist a task definition or immutable task snapshot containing:
- objective and business pipeline (`client_orders`, `partner_opportunities`, `vacancies`, or other named pipeline);
- expected deliverable and required fields;
- acceptance checks and minimum evidence;
- time window, geography, and source scope where relevant;
- allowed tools/actions and forbidden actions;
- budget reservation/limit and approval gate;
- retry policy and timeout;
- human decision required, if any.

If no acceptance criteria exist, task creation should request clarification or use a safe, explicit default contract—not silently infer a high-impact business goal.

## 4. Durable handoff protocol

A handoff is a state transition, not a prompt string or dashboard notification.

Required lifecycle:
1. Sender creates a versioned artifact/result and links it to the task/run.
2. Sender emits a handoff message containing recipient, artifact reference, expected action, contract version, and idempotency key.
3. Runtime persists message and artifact association atomically where the existing storage model permits; otherwise use a recoverable outbox/inbox pattern.
4. Recipient acknowledges receipt with `accepted` or a structured `rejected` reason.
5. Recipient records `started`, then `completed` / `partial` / `blocked` / `failed`.
6. Coordinator validates that the recipient consumed the referenced artifact/version, not merely that it started.
7. QA evaluates the assembled result and outcome contract.
8. Supervisor closes the parent task only after all required children and QA gates satisfy the declared policy.

Message kinds should remain compatible with the existing enum and migration contract. Add kinds only after inspecting the current database constraints, worker code, and migration history.

### Idempotency and recovery — audit before extending

First inspect the current PostgreSQL task queue, worker lease/heartbeat, Supervisor, local scheduler, retry rules, and failure states. Determine whether recovery/dead-letter/idempotency already exist and whether the local runtime is simply not wired to them. Reuse the current mechanism if it meets these requirements; repair integration and tests instead of adding a parallel queue or recovery service.

- Retried handoffs must use or be assigned a stable idempotency key derived from task/run/sender/recipient/logical step.
- Duplicate delivery must not create duplicate child tasks, artifacts, approvals, or leads.
- Retry categories must distinguish transient, permanent, permission, validation, and timeout failures.
- Exhausted retries must be visible with reason, attempt count, and replay eligibility in the existing state model (or a reviewed extension if genuinely absent).
- Replay must not repeat non-idempotent external actions without owner approval.
- Lease/heartbeat expiry is not proof of failure or success; inspect durable state before re-queueing.

## 5. Evidence and provenance contract — reuse current source model

Inventory the existing B2B source/evidence fields, Q0–Q4 policy, candidate/lead records, artifacts, and deduplication logic. Identify which entity is canonical and whether the existing model can satisfy these requirements. Do not create a new Evidence Registry or parallel source of truth unless the audit proves a specific missing capability and the change is reviewed.

Reuse the existing B2B Q0–Q4 evidence policy and extend it only through reviewed, versioned changes. For each source-backed claim, ensure the canonical existing record or artifact can resolve:
- canonical source URL or safe source identifier;
- source class and original publisher;
- publication/update date, checked-at timestamp, and status/deadline when relevant;
- excerpt or claim-to-source mapping, respecting source/copyright constraints;
- geography and classification;
- evidence state and reviewer finding;
- duplicate/canonical record relation.

A lead's numeric score cannot override evidence state. Q0/Q1, unknown status, stale/closed notices, duplicate records, and vacancy/provider-ad classifications must not count as verified active customer demand.

Do not store scraped full pages or sensitive personal data by default. Store the minimum excerpt/metadata required to audit the claim and follow applicable retention policy.

## 6. Independent QA gates

QA must evaluate the artifact, not just the worker's self-report. Minimum checks:
- schema and required fields valid;
- task/run/role identifiers match persisted context;
- every evidence reference resolves and supports the associated claim;
- source freshness/status and geographic scope pass;
- classifications are correct and pipeline separation maintained;
- duplicate detection and unsupported claims are checked;
- completion metrics reconcile with the delivered artifact;
- prohibited actions and unapproved contact/CRM writes did not occur;
- outcome label is consistent with acceptance criteria.

QA failures return a structured correction request to the responsible role, with bounded rework attempts. A QA pass is not a substitute for owner approval on commercial or external actions.

## 7. Observability: one trace across the whole business cycle

Each task/run should expose a correlated trace:
- task and parent/child IDs;
- role, attempt, lease, and timestamps;
- message/handoff IDs and acknowledgment state;
- artifact IDs and versions;
- evidence count and QA findings;
- budget reserved/spent (trusted settlement only);
- state transitions and retry reason;
- final execution and business outcomes.

First inspect the dashboard's existing data contracts and metrics before adding widgets or tables. A single trace should be reconstructed from the current canonical task, message, artifact, evidence and QA records.

After the workflow is reliable, business metrics may include verified-lead QA rate, duplicates, owner contact/reply, quote conversion, paid conversion, response latency, and attributable operating/model cost. Do not publish cost-per-lead or conversion rates until denominators, attribution, source coverage, and owner feedback are available and reconciled. Do not report generated leads, messages, or task count as revenue or sales.

## 8. Business feedback loop (approved, not automatic)

After owner action, capture a minimal outcome event: reviewed, contacted (only if owner-authorized), replied, qualified, quote requested, won/lost, or unknown, plus reason and date where available.

Learning pipeline:
1. collect completed real task and owner feedback;
2. redact secrets and unnecessary personal/customer data;
3. independent QA labels the lesson and supporting evidence;
4. create a versioned training candidate;
5. run offline regression and adversarial tests;
6. owner/Supervisor approves promotion;
7. compare later outcomes against a frozen baseline.

Never auto-promote a model-generated explanation to approved memory. Synthetic benchmark results and real business outcomes must be reported separately.

## 9. Runtime boundaries and rollout order

- Keep local `b2b_partnerships` and hosted 19-role registry separate.
- Do not assume the PR #203 curriculum is active until local runtime wiring and supervised replay are verified.
- Do not bypass PostgreSQL RLS, authenticated worker identity, least-privilege grants, trusted budget settlement, or approval gates to make handoff easier.
- Do not introduce a new migration until existing task/message/artifact schema and migrations are audited for reusable fields and constraints.
- Keep the current PR stack ordered; do not merge a stacked child independently of its base.
- First implementation must be deterministic and offline, with no paid calls and no live prospecting.

Revised rollout — no subsystem-first implementation:
A. Produce a code-referenced integration map for hosted and local runtimes separately; inspect task-state writers, artifact/result stores, message contracts, QA, queue recovery, dashboard and tests.
B. Mark each capability implemented-and-used / implemented-but-unwired / test-only / absent. Select the existing canonical state owner and result store based on code evidence.
C. Identify the smallest integration defect that explains the failed local handoff or false completion; add a regression test before changing behavior.
D. Add/adjust the outcome contract using the existing task/artifact model. Introduce schema or migration only if a documented gap cannot be represented safely in current entities.
E. Run one deterministic, no-egress, no-paid-call, end-to-end business fixture: Discovery → Qualification → Independent QA → Commercial Analysis → CRM/card artifact (write only to test fixture) → Owner Decision → feedback event. Verify each role consumes the prior artifact and exact version, QA rejection returns to the correct owner, and Supervisor closes only after required gates.
F. Inspect current recovery/retry and evidence-source capabilities; repair wiring first, extend only proven gaps.
G. Validate local runtime independently from hosted 19-role runtime; do not infer parity.
H. After deterministic proof and explicit approval, supervised read-only real-source replay; external actions remain separately gated.

## 10. Required test matrix

The first acceptance test is one complete trace—not a broad collection of disconnected unit tests. Its fixture should contain a seeded candidate/source, a discovery artifact, qualification result, QA findings, commercial analysis, a CRM/lead artifact in an isolated test store, owner decision and feedback. Assert exact artifact lineage and that each downstream role demonstrably reads/uses the referenced version.

Then add targeted regression cases:
1. completed execution with achieved outcome and evidence;
2. verified zero leads after recorded source coverage vs. skipped/unavailable search (distinct outcomes);
3. stale/closed tender excluded from active count;
4. vacancy/job seeker/provider separated from client-order pipeline;
5. invalid evidence reference fails QA;
6. duplicate handoff and retry do not duplicate child/artifact/lead;
7. crash/restart resumes using existing recovery without duplicate work;
8. child rejection/timeout is visible to parent;
9. parent cannot close before required child and QA gates;
10. QA rejection returns for bounded correction and revalidation;
11. owner approval gates outbound contact or CRM mutation;
12. no-egress test proves no network or paid provider call;
13. local runtime does not register its role in hosted registry;
14. final metrics reconcile to canonical persisted records;
15. logs contain no secrets or unnecessary sensitive customer data.

## 11. Definition of done

- Integration map cites exact code paths and current tests; runtime capability status is evidence-based.
- One authoritative task-state owner and canonical result/artifact store are identified and enforced.
- Contract version and compatibility rules documented; implementation reuses existing storage and security boundaries or includes reviewed migration rationale.
- Unit, integration, failure/recovery, and deterministic E2E tests pass in CI.
- Test report explicitly states synthetic/offline vs. real-source validation.
- One cross-role trace proves producer → artifact → consumer acknowledgment → QA → Supervisor final outcome.
- Dashboard displays both execution status and business outcome.
- Local runtime wiring is tested independently.
- No production/staging migration or deployment occurs as part of this work without separate approval.

**Current status:** revised specification only. PR #204 is documentation-only; no claim that the contract is implemented or active in either runtime. This revision explicitly prioritizes audit and integration over adding components.
