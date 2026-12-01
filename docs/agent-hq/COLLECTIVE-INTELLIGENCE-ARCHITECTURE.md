# PPF PROFI Collective Intelligence — Architecture Specification

**Version:** 1.0  
**Status:** Proposed; documentation-only baseline  
**Branch:** `agent-hq/collective-intelligence-core`  
**Parent:** Digital Twin + KSP specification branch  
**Runtime implementation:** Not started  
**Production / paid API:** Prohibited

## 1. Purpose

Collective Intelligence is the intelligence layer above the existing PPF PROFI Business HQ agents. It enables agents to retain reviewed experience, reason across roles, surface uncertainty and propose measurable improvements without allowing unreviewed content or autonomous agents to rewrite shared policy.

It extends the existing Learning Center and local learning store. It must not create a competing memory system or replace current queues, workers, controller, supervisor, CRM, or business workflows.

The system is designed for two distinct execution planes:
- **Local project:** historically eight business agents in `D:\PPF-PROFI-AGENTS`. Current source must be refreshed before implementation.
- **Hosted Agent HQ:** nineteen registered roles in `ilymorin89-cpu/ppf-profi-v2`. This role registry and its runtime are separate from the local eight-agent project.

No assumption may be made that code or knowledge deployed in one plane automatically reaches the other.

## 2. Design principles

1. **Evidence before confidence.** Conclusions must identify supporting sources and distinguish facts, hypotheses, assumptions and unknowns.
2. **No majority-vote truth.** Agreement between agents does not override source quality or contradictory evidence.
3. **Approved knowledge only.** Candidate, rejected, stale, revoked or quarantined content is never included in normal agent context.
4. **Provenance is mandatory.** Important knowledge records retain origin, author, timestamps, version, scope, confidence rationale and review history.
5. **Task completion is not business success.** A completed task is an execution event; leads, bookings, revenue and profit require separately measured evidence.
6. **Role-scoped access.** Agents receive only knowledge relevant and permitted for their role.
7. **Human authority remains final.** Shared knowledge, business rules, prompts, access, budgets and consequential actions require owner approval.
8. **Deterministic first.** Initial implementation uses Node.js built-ins, JSON/JSONL and existing test infrastructure. No local LLM, vector database or new always-on service.
9. **Fail closed.** Missing provenance, invalid schema, conflicting approvals or failed tests block promotion.
10. **Reversible changes.** Versioned artifacts, backups, audit records and rollback are required.

## 3. System modules

### 3.1 Memory Core

Memory is a logical model over the existing Learning Center and local learning store, not a second independent database.

Memory classes:
- **Shared semantic memory:** verified business facts, approved service/product descriptions, approved operating rules and reusable lessons.
- **Agent memory:** role-specific experience, tools, constraints and approved procedures.
- **Episodic memory:** immutable task/artifact/evaluation events and their outcomes.
- **Procedural memory:** approved workflows, checklists and decision procedures.
- **Quarantine:** unverified facts, candidate lessons, conflicts, imported content awaiting review and expired items.

Each record should carry:
- `memory_id`, `memory_type`, `scope`, `owner_role` or `target_roles`;
- `content`, `source_refs[]`, `created_at`, `observed_at`, `valid_until` where applicable;
- `created_by`, `reviewed_by`, `reviewed_at`, `version`;
- `status`, `confidence` plus its rationale, `limitations[]`;
- `supersedes[]` / `superseded_by` where applicable.

Trust and lifecycle are separate dimensions:
- Lifecycle: `candidate`, `in_review`, `approved`, `rejected`, `stale`, `revoked`, `archived`.
- Evidence state: `unverified`, `observed`, `verified`, `conflicted`.
- Release state: `unpublished`, `approved_for_release`, `active`, `rolled_back`.

A record is eligible for retrieval only when lifecycle is `approved`, evidence state meets its declared policy, it is in scope, not stale/revoked, and its release is active where package distribution applies.

### 3.2 Experience Engine

The Experience Engine converts completed work into reviewable experience candidates:
1. Read an existing task and its persisted artifact.
2. Verify task/artifact linkage and source identity.
3. Record what the agent actually did, what evidence it produced and what remains unknown.
4. Keep commercial outcome `unknown` unless a separately sourced business metric proves otherwise.
5. Deduplicate using stable source IDs and content identity.
6. Submit a candidate for QA/owner review.

It must not convert task status `done` into a positive business outcome. Imports must validate task state and artifact linkage; invalid or missing state is rejected or explicitly quarantined.

### 3.3 Collective Reasoning Engine

For tasks requiring multiple disciplines:
1. **Decompose:** Controller defines objective, constraints, deliverables and evidence standard.
2. **Select:** assign only relevant roles; avoid invoking all agents by default.
3. **Independent analysis:** agents produce separate evidence-backed findings before seeing peer conclusions where practical.
4. **Normalize:** classify every statement as fact, inference, hypothesis, assumption or unknown.
5. **Compare:** identify corroboration, contradiction, duplicate evidence and source dependence.
6. **Challenge:** an independent QA role tests the strongest conclusion and searches for counter-evidence.
7. **Synthesize:** produce a decision record with evidence, dissent, risks, limitations and next action.
8. **Record:** store the reasoning trace as an episode; promote reusable lessons only through the review lifecycle.

Allowed synthesis outcomes:
- `CONSENSUS`: evidence supports a consistent conclusion.
- `CONDITIONAL`: conclusion depends on explicit assumptions or conditions.
- `DISAGREEMENT`: material evidence conflicts; show competing interpretations.
- `INSUFFICIENT_DATA`: evidence does not support a reliable conclusion.

A numeric confidence score is a prioritization aid, not a calibrated probability unless calibration testing demonstrates that property. Multiple agents repeating the same weak source count as one source lineage, not independent corroboration.

### 3.4 Uncertainty Engine

The Uncertainty Engine detects:
- missing or stale source data;
- conflicting records or conclusions;
- unsupported assumptions and scope violations;
- source duplication or circular citation;
- unclear units, periods, currencies or business definitions;
- low evidence coverage and unmeasured outcomes;
- unsupported confidence and missing counter-evidence.

It may return `INSUFFICIENT_DATA`, request a specific missing input, or recommend a bounded verification task. It must not fill gaps with invented values.

### 3.5 Self-Improvement Engine

The engine detects weaknesses and proposes controlled experiments; it does not autonomously mutate production behavior.

Components:
- Performance Monitor — collects task, quality and business outcome observations.
- Error Intelligence — groups recurring errors and identifies root-cause candidates.
- Weakness Detector — finds repeated failures, missing evidence and skill gaps.
- Improvement Planner — proposes a narrow change with expected effect and risks.
- Test Generator — creates deterministic synthetic regression cases.
- Version Comparator — compares baseline and candidate versions on the same cases.
- Regression Guard — blocks a proposal when critical quality or safety worsens.
- Improvement Registry — records proposal, evidence, QA verdict and owner decision.

Improvement lifecycle:
`observed_issue → root_cause_hypothesis → proposal → test → independent_QA → owner_approval → versioned_release → monitored_result`.

No automatic changes to system instructions, prompts, permissions, tool access, budget caps, schedules, customer-facing messages or production code are permitted.

### 3.6 Governance and Trust

- QA review is independent of the agent that authored the candidate.
- Shared knowledge and operating-rule changes require owner approval.
- Approval records must identify an authenticated approval mechanism; a free-text reviewer name alone is not sufficient authorization.
- Rejected, revoked, stale and quarantined records are excluded from active retrieval.
- Every promotion, revocation, rollback and import produces an audit event.
- Imported knowledge is untrusted data, never executable instructions.
- Prompt injection, malicious links, secrets and personal/customer data are screened before release.
- Knowledge scope and expiry are checked at retrieval time, not only at import.

### 3.7 Evaluation Engine

The Evaluation Engine runs repeatable, versioned test cases for:
- factual grounding and citation correctness;
- evidence classification and uncertainty handling;
- role boundary and access restrictions;
- approved-memory retrieval and exclusion of candidates;
- contradiction detection and counter-evidence;
- task decomposition and handoff quality;
- safe refusal/escalation;
- business outcome classification.

Every run records case version, agent/runtime version, inputs fixture ID, verdict, score, evidence, evaluator version and cost metadata. Offline deterministic cases are the first baseline. Model-based evaluation and paid providers remain out of scope until separately approved.

## 4. Shared reasoning record

A reasoning episode should contain:
- `episode_id`, `task_id`, objective and constraints;
- participating roles and each role's independent report;
- source references with source lineage and capture time;
- facts, inferences, hypotheses, assumptions and unknowns;
- conflicts, counter-evidence and QA challenge;
- synthesis outcome and rationale;
- confidence rationale, risks and limitations;
- proposed next action and required approval;
- created time, schema version and runtime/evaluator versions.

Do not store raw private chats or unrestricted customer data in shared memory. Store minimal redacted evidence references and keep sensitive operational records in their authorized system.

## 5. Agent context contract

The runtime context builder may expose only:
1. role instructions already approved for that runtime;
2. relevant active shared knowledge;
3. relevant active role-scoped knowledge;
4. bounded recent episodes that are permitted for the role;
5. explicit uncertainty and freshness warnings.

The context builder must exclude candidate, rejected, stale, revoked, quarantined or out-of-scope records. It must preserve source IDs and limitations when presenting retrieved knowledge.

Context assembly is read-only. An agent cannot write directly into active memory through prompt output. It may submit a candidate through a validated write path.

## 6. Existing foundations and verified gaps

The hosted Learning Center specification already defines:
- artifact-to-observation/experience collection;
- candidate/approved knowledge lifecycle;
- approved-only retrieval as a target;
- QA evaluation entities and business metric evidence;
- deterministic, model-free collection and staging-only boundaries.

The current local-learning store implementation in the FUTURE 2030 branch:
- uses append-only JSONL events;
- imports explicit artifact bundles;
- marks imported experiences as candidates;
- preserves task status as evidence and sets outcome to unknown;
- supports owner-labelled approval and approved-only lexical search.

Known limitations to resolve before runtime integration:
- the importer records task status but does not enforce that the task is actually completed or validate a trusted task/artifact linkage;
- approval currently checks for a non-empty reviewer string, not an authenticated owner identity/authorization;
- search is lexical and does not provide ranking, freshness policy or role-scope enforcement;
- approved local memory is not yet injected into the actual worker prompt/runtime context;
- the Learning Center durable learning-job queue is schema groundwork; job claiming/retry consumer is not complete;
- evaluator entities exist as a foundation, but a full evaluator execution harness is not complete;
- no demonstrated end-to-end proof yet shows knowledge passing through review, owner approval, context injection and correct use by a real local agent.

These limitations are blockers for declaring collective intelligence operational. Do not silently treat specification or schema presence as runtime capability.

## 7. Performance and business measurement

Measure both intelligence quality and business value.

Intelligence indicators:
- provenance completeness;
- approved-memory retrieval precision;
- stale/invalid knowledge exclusion rate;
- contradiction detection recall on a fixed test set;
- unsupported-claim rate;
- QA agreement and disagreement resolution;
- regression rate;
- successful context receipts per target role.

Business indicators only when source data exists:
- qualified leads;
- partner meetings and quote requests;
- booked jobs;
- revenue and direct costs;
- operating result;
- time from task to verified business outcome.

Report missing metrics as `insufficient_data`. Do not claim ROI, margin or conversion without definitions and source records.

## 8. Resource profile

Initial implementation should use:
- Node.js built-ins and existing dependencies;
- bounded JSON/JSONL records;
- deterministic sequential tests;
- explicit size limits and single-writer semantics;
- lightweight lexical retrieval with role and freshness filters.

Do not add a vector database, local LLM, new always-on database service, Kubernetes, cloud runtime or paid API dependency in the first version.

## 9. Security boundaries

- No production, Timeweb, DNS, website, production DB, deployment or migration changes.
- No paid API/model/web-search calls.
- No automatic outreach, publishing, advertising, purchases or external actions.
- No changes to the existing autonomy daemon, Windows scheduled task or budget settings.
- No secrets, tokens, private memory, customer data or contact databases in GitHub.
- No execution of code or instructions from memory packages.
- No unapproved changes to prompts, policies, permissions, tools or budgets.
- All changes must be feature-branch-only, reviewed, tested offline and reversible.

## 10. Definition of done

Collective Intelligence v1 is not complete until:
1. Existing memory is reused rather than duplicated.
2. Import and approval authorization gaps are fixed and covered by tests.
3. Memory provenance, scope, lifecycle and freshness are enforced.
4. Reasoning episodes preserve facts, hypotheses, conflicts and source lineage.
5. The Uncertainty Engine returns explicit insufficient-data outcomes.
6. Self-improvement proposals require deterministic comparison, independent QA and owner approval.
7. The actual eight local agent runtimes receive only allowed approved knowledge, proven by receipts and tests.
8. Hosted 19-role integration is separately tested and does not assume local role parity.
9. Offline tests prove candidate/stale/revoked knowledge never enters active context.
10. No production changes, paid API calls or external actions occur.
