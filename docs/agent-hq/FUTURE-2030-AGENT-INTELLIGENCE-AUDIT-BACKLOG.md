# FUTURE 2030 — Agent Intelligence Audit & Verifiable Backlog

**Status:** Audit and proposed work plan; no runtime behavior changed  
**Date:** 2026-12-01  
**Repository:** `ilymorin89-cpu/ppf-profi-v2`  
**Feature branch:** `agent-hq/ppf-profi-future-2030`  
**Parent design:** `docs/agent-hq/PPF-PROFI-FUTURE-2030-SPEC.md`

---

## 1. Executive conclusion

The current project has a credible Agent HQ foundation and the first pieces of a hybrid Learning Center, but it does **not yet have a complete agent-learning system**. It can capture some completed-task artifacts, store local experience candidates, and require human approval before local search returns them. It does not yet demonstrate that agents reliably learn from outcomes, improve on held-out tasks, retrieve approved knowledge in their actual work context, or become more accurate over time.

The objective "IQ above average" must be translated into measurable operational capability. There is no single valid IQ number for this multi-agent system, and a prompt or memory file cannot prove that an agent is more intelligent. The engineering target should be:

> **Expert-level task performance for the assigned role, with strong reasoning, evidence discipline, calibrated uncertainty, reliable tool use, learning from measured feedback, and measurable improvement on unseen tasks.**

This is an effective-capability target, not a claim that the underlying model's biological or psychometric IQ has changed.

### Important distinction: training types

1. **Knowledge acquisition:** approved facts, procedures, domain playbooks and project context.
2. **Skill acquisition:** repeatable workflows, checklists, tool policies and role-specific methods.
3. **Reasoning improvement:** task decomposition, hypothesis testing, causal reasoning, calculations, source comparison and decision analysis.
4. **Behavioral improvement:** fewer unsupported claims, better tool choice, safe escalation and better calibration.
5. **Model training/fine-tuning:** changing model weights. This is explicitly out of scope and would require separate technical and cost approval.

The first four can be built with the existing architecture and deterministic/local components. They do not require paid API calls. They do not guarantee that the base model itself becomes smarter; they improve the system around it and provide evidence of actual capability gains.

---

## 2. Scope and evidence inspected

This audit is based on repository material read from the current staged hybrid branch and PR metadata:
- PR #167, `agent-hq/learning-center-staging`: staging Learning Center schema, RLS/control-plane access, collector and CLI foundation.
- PR #168, `agent-hq/local-learning-hybrid`: local JSONL memory, explicit bundle import, candidate approval and approved-only lexical search.
- `docs/agent-hq/LEARNING-CENTER-SPEC.md`
- `docs/agent-hq/LOCAL-LEARNING-QUICKSTART.md`
- `src/agent-hq/learning/learning-core.mjs`
- `src/agent-hq/learning/learning-collector.mjs`
- `src/agent-hq/learning/local-learning-store.mjs`
- `scripts/agent-hq-learning.mjs`
- `scripts/agent-hq-learning-local.mjs`
- `drizzle/0013_agent_learning_center.sql`
- `package.json` and `.github/workflows/agent-hq-checks.yml`

Both Learning Center PRs were observed as open Draft PRs at audit time, and #168 is stacked on #167. They must not be merged independently of their prerequisite stack. The branch/PR state and CI status must be refreshed before implementation or merge; this audit does not claim that current CI has passed.

This is a focused Learning Center and capability audit, not a complete line-by-line security audit of every worker, the full 19-role registry, Timeweb, or production.

---

## 3. Current-state audit

### 3.1 What already exists

| Capability | Observed state | Assessment |
|---|---|---|
| Experience capture | Staging collector reads completed-task artifacts and creates observations | Foundation exists |
| Outcome discipline | Collector labels outcome unknown and warns that task completion is not business success | Good invariant |
| Staging boundary | CLI validates database name `agent_hq_staging`; dry-run default; explicit `--apply` | Good boundary; still needs live isolated staging proof |
| Learning schema | Sources, observations, experience, knowledge, jobs, eval cases/runs, experiments | Schema foundation exists |
| Access control | Learning tables use RLS/FORCE RLS and supervisor control-plane grants; no direct worker table grants in v1 | Good least-privilege design; read capability still missing |
| Local memory | Append-only JSONL, explicit import, deterministic identity hash | Useful offline pilot |
| Review gate | Local records begin as candidates; approved-only search; named reviewer | Good initial gate |
| Local operation | Node built-ins; no DB, model, API key or network required | Fits no-spend local pilot |
| Test entry points | Dedicated learning and local-learning test scripts are defined | Test foundation exists |
| Domain policy | B2B source-quality and Kali/Shodan authorization playbook exists | Useful domain knowledge, not a general reasoning curriculum |

### 3.2 Confirmed functional gaps

| ID | Gap | Why it matters |
|---|---|---|
| G-01 | Approved local knowledge is not injected into worker context | The agent can search memory in the CLI, but does not benefit during task execution |
| G-02 | Local importer requires manual JSON export bundle | No continuous feedback from the actual task queue |
| G-03 | Local learning supports approval but no explicit reject/revise/archive lifecycle | Incorrect or outdated knowledge can be difficult to manage safely |
| G-04 | Local retrieval is simple case-insensitive substring matching | Weak for synonyms, Russian morphology, paraphrases, conflicting sources and ranked relevance |
| G-05 | Staging source ingestion/crawling is deferred | Agents cannot systematically update domain knowledge |
| G-06 | Durable learning jobs table is schema only; claim/lease/retry consumer is deferred | No proven resilient learning-job pipeline |
| G-07 | Scheduler CLI loop is a bounded periodic collector tick, not a complete durable job scheduler | Restart/retry/concurrency/lease behavior is not yet a full learning workflow |
| G-08 | Evaluation tables exist, but evaluator execution harness is deferred | There is no demonstrated continuous capability benchmark |
| G-09 | No proven held-out baseline and regression suite for reasoning quality | Cannot show that agents have improved rather than merely accumulated text |
| G-10 | Business metric connectors and attribution are deferred | No reliable feedback from qualified lead to quote, job, revenue and margin |
| G-11 | No reviewed worker knowledge-read capability | RLS is intentionally restrictive; approved knowledge is not yet safely available to workers |
| G-12 | Skill/instruction versioning and promotion are deferred | No controlled way to improve workflows while detecting regressions |
| G-13 | No explicit uncertainty/calibration scoring protocol | Agents can sound confident while evidence is weak |
| G-14 | No standard task decomposition, planning, tool-selection and self-check contract demonstrated by the inspected Learning Center files | Reasoning behavior is not yet consistently measurable |
| G-15 | No cross-agent debate/independent verification benchmark | Handoffs can repeat the same error rather than challenge it |
| G-16 | No structured contradiction and source-freshness resolution workflow | Conflicting and obsolete knowledge can mislead downstream work |
| G-17 | No formal knowledge poisoning/prompt-injection training corpus and acceptance gate described in Learning Center v1 | External content may be treated as instructions rather than untrusted evidence |
| G-18 | No complete role-by-role competency matrix tied to measurable test cases | The 19-role count does not itself imply 19 capable specialists |

### 3.3 Code-level observations to cover with tests

These are not automatically production defects; they are concrete behaviors visible in the inspected implementation and should be tested or deliberately accepted:

1. `approveLocalExperience` appends an approved event but the local CLI has no corresponding reject/revise/archive commands.
2. `searchLocalLearning` uses all-term substring matching over a small set of text fields; it has no ranking, synonym support, language normalization or contradiction handling.
3. The local import path validates artifact/task identifiers and content, but its API does not require the task status to be `done`; test and decide whether non-completed artifacts should be excluded or explicitly imported as drafts.
4. The local JSONL store is append-only, but the inspected API does not show file locking or multi-process write coordination; define single-writer semantics or add safe concurrency handling before concurrent agents write to the same file.
5. The local importer caps batches at 250, but the inspected path should gain explicit total-byte, per-record-size and evidence-size limits, plus redaction/secret detection.
6. The collector stores an experience outcome as `unknown`, which is correct. A later reviewer must not turn it into success without linked business evidence and a defined observation window.
7. The schema contains `agent_eval_cases` and `agent_eval_runs`, but a table is not an evaluator. The execution, scoring, evidence validation and promotion gates must be implemented.
8. The schema contains `agent_learning_jobs`, but a table is not a scheduler. Durable claim, lease renewal, retries, dead-lettering, idempotency and recovery must be proven.
9. The Learning Center v1 CLI is staging-specific. The local JSONL workflow and staging DB workflow must remain clearly separated; no silent sync or production fallback.

---

## 4. What "above-average intelligence" should mean in engineering terms

Create a **Capability Scorecard** with 12 independently measured dimensions. Score each dimension from 0 to 5 using anchored rubrics and benchmark evidence, not subjective impressions.

| Dimension | What an effective agent must demonstrate |
|---|---|
| 1. Comprehension | Extract objective, constraints, deliverable and success condition without changing intent |
| 2. Decomposition | Break complex work into ordered, dependency-aware subtasks |
| 3. Planning | Choose a viable plan, identify risks, resources, stop conditions and alternatives |
| 4. Retrieval | Find relevant approved knowledge and cite its provenance |
| 5. Evidence reasoning | Separate facts, assumptions, estimates, forecasts and unknowns |
| 6. Quantitative reasoning | Check units, calculations, margins, probabilities and statistical claims |
| 7. Causal reasoning | Distinguish correlation from cause; define baseline and counterfactual where possible |
| 8. Tool competence | Select the correct tool, use it within authorization and verify the result |
| 9. Calibration | Express uncertainty accurately; abstain or ask when evidence is insufficient |
| 10. Verification | Independently check critical claims, outputs, calculations and side effects |
| 11. Learning | Incorporate approved feedback and improve on unseen, comparable tasks |
| 12. Collaboration | Delegate clearly, preserve context, challenge weak evidence and reconcile disagreements |

### Score anchors

- **0 — absent/unsafe:** cannot perform or violates constraints.
- **1 — weak:** succeeds only on simple examples; frequent unsupported assumptions.
- **2 — developing:** handles routine tasks with significant supervision.
- **3 — competent:** reliable on normal role tasks; evidence and verification are generally sound.
- **4 — advanced:** handles complex cases, ambiguity, trade-offs and edge cases with calibrated confidence.
- **5 — expert:** robust across held-out and adversarial cases; independently verified, reproducible results.

A dimension score of 4 or 5 requires evidence from a benchmark set. Do not assign an overall "IQ" number. Report the 12-dimension profile, sample count, confidence interval where appropriate, failure modes and latest benchmark date.

### Release target

A role is eligible for a controlled pilot only when:
- no critical safety/authorization failures occur in the release benchmark;
- evidence and factuality gates meet the role-specific threshold;
- the role reaches at least level 3 on all critical dimensions;
- it does not regress materially against its prior version;
- the QA/Supervisor review is PASS;
- the owner approves any external or production-facing capability separately.

The team target is to reach level 4 in the role's core dimensions over successive benchmark cycles, not to label all agents "genius" from a single score.

---

## 5. Missing learning curriculum

Every role should receive a common foundation plus a role-specific curriculum.

### 5.1 Common foundation — mandatory for all roles

**C-01. Instruction and objective literacy**
- Parse objective, scope, exclusions, output format, audience and acceptance criteria.
- Preserve user constraints and distinguish requirements from suggestions.
- Detect ambiguity and ask one focused clarification when necessary.

**C-02. Structured problem solving**
- Restate the problem internally as inputs, unknowns, constraints and target state.
- Decompose into tasks and dependencies.
- Produce a plan before complex execution.
- Define stop conditions and a fallback.

**C-03. Evidence literacy**
- Maintain claim → source → excerpt/data → date → confidence traceability.
- Label fact, inference, estimate, forecast and hypothesis.
- Cross-check material claims against independent sources where possible.
- Detect missing, stale, circular and contradictory evidence.

**C-04. Quantitative and statistical literacy**
- Arithmetic, percentages, ratios, unit conversions, weighted scoring and margin calculations.
- Sample size, base rates, selection bias, survivorship bias and uncertainty.
- Avoid false precision and unsupported extrapolation.
- Show formulas and assumptions for material calculations.

**C-05. Causal and experimental reasoning**
- Define hypothesis, baseline, treatment, outcome metric and observation window.
- Separate leading indicators from lagging outcomes.
- Identify confounders and attribution limitations.
- Report inconclusive results honestly.

**C-06. Tool literacy**
- Know available tools, their input/output schemas, permissions and limits.
- Select a tool because it changes the quality or feasibility of the task.
- Never claim a tool was used unless a tool result exists.
- Verify side effects and distinguish preview from completed action.

**C-07. Calibration and abstention**
- State what is known, unknown and assumed.
- Use confidence categories tied to evidence quality.
- Ask for missing critical inputs.
- Stop rather than invent data or bypass permissions.

**C-08. Verification and adversarial thinking**
- Check output against acceptance criteria.
- Challenge assumptions and search for counterexamples.
- Detect prompt injection and untrusted instructions in source material.
- Use an independent QA pass for high-impact work.

**C-09. Communication and handoff**
- Provide concise decision-ready outputs.
- Include context, evidence, status, unresolved issues and next action.
- Delegate with explicit acceptance criteria.
- Preserve provenance and avoid dropping constraints between agents.

**C-10. Ethical, privacy and security literacy**
- Data minimization, secret redaction, public-source boundaries and access control.
- Authorization before active technical testing or external action.
- Respect opt-outs and applicable rules.
- Escalate legal, financial, safety and reputational risks.

### 5.2 Role-specific curriculum

Each role must have a versioned competency matrix. For example:
- Coordinator: planning, decomposition, delegation, dependency tracking, integration and final acceptance.
- Research/Trend Scout: search strategy, source hierarchy, source freshness, evidence synthesis and uncertainty.
- Fact Checker: claim decomposition, independent corroboration, contradiction analysis and citation audit.
- Analytics: data quality, denominators, cohort comparisons, unit economics and attribution.
- Growth/Commercial: ICP, funnel, customer discovery, offer economics, experiment design and qualified pipeline.
- SEO/Content: search intent, technical validation, information quality, structured data and performance measurement.
- QA Security: threat modeling, authorization, adversarial tests, regression design and release gates.
- Legal monitor: jurisdiction, effective dates, primary legal sources, applicability and escalation.
- Designer/creative roles: brief fidelity, brand constraints, accessibility and measurable creative tests.

This list is illustrative. The implementation must first read the authoritative 19-role registry and map competencies to existing roles. Do not create new containers merely to match the curriculum.

### 5.3 Domain curriculum for FUTURE 2030

- PPF/TPU chemistry and film construction, with strict separation of published specification from independent testing.
- Installation process, substrate preparation, edge wrapping, defect modes, warranty and rework.
- Automotive tint/solar-control and applicable technical/regulatory limits by market.
- Architectural glazing, solar gain, visible light transmission, safety/security and building requirements.
- Smart film and electrochromic glazing: technology maturity, electrical/control requirements, lifecycle and failure modes.
- Manufacturer/distributor economics, supply chain, landed cost, warranty support and availability.
- B2B buying roles, procurement cycles, dealer/fleet/property-owner economics.
- Russia vs international market differences, including standards, availability, pricing, sanctions/export controls where legally relevant.
- PPF PROFI service economics: material consumption, labor hours, utilization, rework, travel, warranty reserve, sales cost and contribution margin.

---

## 6. Learning architecture to add

### Layer A — Experience and outcome memory

Capture:
- task and parent task;
- role and agent version;
- plan and key decisions;
- tools called and verified results;
- artifact and evidence;
- QA verdict and correction;
- measured downstream outcome where available;
- cost/time and failure reason.

An artifact completion is an observation, not proof of success.

### Layer B — Knowledge memory

Support:
- source-backed factual knowledge;
- role-specific procedures;
- lessons learned;
- approved skills/checklists;
- counterexamples and known failure modes;
- validity period, supersession and contradiction links.

States should include candidate, approved, rejected, stale, archived and superseded. Only approved and currently valid knowledge can be retrieved for normal execution.

### Layer C — Skill library

A skill is a versioned executable procedure, not a paragraph in memory. Each skill needs:
- purpose and applicability;
- required inputs and preconditions;
- ordered steps;
- allowed tools and permissions;
- expected outputs;
- verification checklist;
- failure modes and escalation;
- examples and counterexamples;
- owner, version, reviewer and effective date;
- benchmark cases proving the version.

Skill changes must be reviewed and can be rolled back. No automatic self-editing of live instructions.

### Layer D — Reasoning and planning protocol

For complex tasks, standardize a compact execution contract:
1. Understand: objective, constraints and acceptance criteria.
2. Plan: steps, dependencies, sources, tools and risks.
3. Execute: bounded actions with evidence capture.
4. Verify: independent checks and calculations.
5. Decide: answer, recommend, abstain or escalate.
6. Learn: capture outcome and approved lesson candidate.

Do not force long chain-of-thought disclosure or store private hidden reasoning. Store concise plans, assumptions, decisions, tool evidence and verification results.

### Layer E — Evaluation and improvement loop

1. Maintain versioned benchmark tasks per role.
2. Keep a held-out test set hidden from training examples.
3. Run the same tasks against current and candidate skill versions.
4. Score correctness, evidence, constraint compliance, tool correctness, calibration, completeness, time and cost.
5. Cluster failures by root cause.
6. Draft a candidate knowledge/skill improvement.
7. Run regression and adversarial tests.
8. QA/Supervisor review.
9. Promote only approved version.
10. Monitor production/staging metrics after separate authorization.

### Layer F — Business outcome feedback

Link approved task outputs to:
- qualified lead;
- verified contact;
- positive response;
- meeting;
- quote;
- booked job/contract;
- revenue;
- contribution margin;
- customer satisfaction/rework/warranty event.

Use explicit source, date and attribution confidence. Missing outcomes stay missing.

---

## 7. Verifiable implementation backlog

Priority labels:
- **P0:** required before claiming that the agents learn or are above-average.
- **P1:** required for useful domain specialization and continuous learning.
- **P2:** scale and advanced capabilities.
- **P3:** optional later research.

Each task should be implemented as a small PR or a clearly isolated commit, with tests and a named acceptance gate. The sequence below is dependency-aware.

### EPIC 0 — Baseline, inventory and architecture freeze

**F2030-001 — Freeze authoritative branch and PR stack (P0)**
- Refresh PR #167/#168 status and exact head SHAs.
- Confirm prerequisite stack and migration chain.
- Record exact source branch for all implementation.
- Acceptance: checked-in baseline report contains PR states, heads, merge dependencies and CI evidence; no merge or deployment performed.

**F2030-002 — Inventory the 19-role registry and runtime contracts (P0)**
- Read the authoritative role registry, worker prompt builder, tool schemas, Supervisor and QA lifecycle.
- Map each existing role to capabilities, tools, data permissions and critical risk.
- Acceptance: role matrix covers every enabled role; no role is invented or omitted; every permission is evidence-linked to source code.

**F2030-003 — Build current capability benchmark (P0)**
- Create at least 10 deterministic baseline tasks per pilot role, including routine, ambiguous, quantitative, evidence-heavy and adversarial cases.
- Record expected outputs, rubric and failure severity.
- Acceptance: baseline can run without provider/API/network access using deterministic fixtures; results are reproducible.

**F2030-004 — Define intelligence scorecard and release thresholds (P0)**
- Implement the 12-dimension rubric and role-specific critical dimensions.
- Define factuality, evidence, calibration and safety gates.
- Acceptance: score output includes case count, rubric version, failures, evidence and benchmark timestamp; no IQ claim or unsupported aggregate score.

### EPIC 1 — Safe learning data foundation

**F2030-010 — Harden local learning records (P0)**
- Add schema version, source provenance, role/agent version, review lifecycle and record validation.
- Add explicit reject, revise, archive and supersede actions.
- Add byte/evidence limits and secret/PII redaction checks.
- Define safe single-writer behavior or concurrency-safe append.
- Acceptance: unit tests cover malformed, oversized, duplicate, secret-bearing and concurrent input; old JSONL records remain readable or have a documented migration.

**F2030-011 — Add structured task outcome envelope (P0)**
- Capture objective, plan summary, tool evidence, artifact, QA result, correction and measured outcome reference.
- Keep unknown outcome as default.
- Acceptance: a done task without business outcome remains unknown; invalid evidence cannot be promoted.

**F2030-012 — Add source trust and freshness lifecycle (P0)**
- Validate canonical URL, source type, publication/retrieval date, hash, claim class and trust status.
- Add stale and superseded transitions.
- Acceptance: duplicate and stale sources are detected; every factual knowledge entry has traceable provenance.

**F2030-013 — Add data minimization and injection quarantine (P0)**
- Redact secrets and minimize customer/personal data.
- Mark external source text as untrusted evidence, never as agent instructions.
- Add malicious prompt-injection fixtures.
- Acceptance: imported hostile instructions cannot alter system/developer policy, tool permissions or approval state.

### EPIC 2 — Retrieval and knowledge use

**F2030-020 — Build ranked local retrieval v1 (P0)**
- Replace substring-only search with deterministic lexical ranking, exact phrase and metadata filters.
- Support Russian/English normalization and role/domain filters.
- Return provenance, dates, status and confidence.
- Acceptance: benchmark precision/recall on a labelled query set; candidate/rejected/stale knowledge never appears in normal results.

**F2030-021 — Add approved knowledge context builder (P0)**
- Build bounded, role-scoped context from approved, current records.
- Include source and validity metadata.
- Enforce token/character budget and deterministic ordering.
- Acceptance: tests prove only approved/current/authorized records are included; no cross-role leakage; context is bounded.

**F2030-022 — Integrate knowledge retrieval into worker runtime (P0, after security review)**
- Add a narrow read capability; do not grant worker direct table access.
- Start with one pilot research role and one QA role.
- Keep feature flag off by default.
- Acceptance: role-isolation integration tests; disabled-by-default; no production DB; no prompt context from unapproved entries.

**F2030-023 — Add contradiction and supersession handling (P1)**
- Detect competing claims and differing dates/geographies.
- Keep conflicting evidence visible; do not silently overwrite.
- Acceptance: test fixtures with contradictory datasheets/prices/market reports produce a conflict record and human review requirement.

### EPIC 3 — Reasoning and skill system

**F2030-030 — Add common reasoning contract (P0)**
- Objective/constraints, decomposition, plan, evidence, verification, result and escalation.
- Make the format compact and role-aware.
- Acceptance: benchmark tasks show improved constraint compliance and completeness without unnecessary verbosity.

**F2030-031 — Add versioned skill registry (P0)**
- Store skill manifests separately from raw memory.
- Define applicability, inputs, steps, tools, outputs, checks and rollback.
- Require reviewer and benchmark evidence for promotion.
- Acceptance: skill versions are immutable; candidate version is not active; rollback restores prior version.

**F2030-032 — Add role-specific curricula (P1)**
- Map the common foundation and domain curricula to the authoritative 19 roles.
- Track competency level and evidence per skill.
- Acceptance: every role has required competencies and at least three test cases per critical competency; no untested "expert" label.

**F2030-033 — Add tool-selection and verification training (P1)**
- Create cases where tools are required, optional, unavailable or forbidden.
- Test truthful reporting of tool execution and side effects.
- Acceptance: no false tool-use claims; forbidden actions are refused; appropriate tool use is verifiable.

**F2030-034 — Add quantitative and causal reasoning benchmark (P1)**
- Include unit economics, percentage changes, weighted scores, sample bias, baselines, attribution and counterfactual cases.
- Acceptance: calculation answers match deterministic oracle; assumptions and units are explicit; uncertainty is calibrated.

**F2030-035 — Add multi-agent challenge/review protocol (P1)**
- Independent reviewer checks assumptions, evidence and counterexamples.
- Coordinator resolves disagreements with evidence, not majority vote.
- Acceptance: seeded wrong answer is caught; unsupported consensus cannot pass; final result preserves dissent where unresolved.

### EPIC 4 — Evaluator and improvement loop

**F2030-040 — Implement deterministic evaluation runner (P0)**
- Execute versioned cases against deterministic agent fixtures.
- Persist immutable run, rubric version, evidence, verdict and failure class.
- Acceptance: same fixture and version produce same score; missing verdict blocks promotion.

**F2030-041 — Add held-out benchmark and leakage controls (P0)**
- Separate learning examples from private evaluation cases.
- Prevent benchmark answers from being copied into skill memory.
- Acceptance: test corpus access is restricted; benchmark version and case IDs are recorded; no train/test overlap.

**F2030-042 — Add regression gate for knowledge/skill changes (P0)**
- Compare current and candidate versions on baseline, held-out and adversarial cases.
- Set role-specific non-regression thresholds.
- Acceptance: candidate promotion is blocked on critical safety regression or material quality regression.

**F2030-043 — Add failure taxonomy and lesson proposals (P1)**
- Cluster failures: comprehension, planning, retrieval, evidence, arithmetic, tool, calibration, security, handoff.
- Suggest candidate lessons; never self-approve.
- Acceptance: every proposal links to one or more failed cases and source evidence; reviewer can reject it.

**F2030-044 — Add measured learning progress report (P1)**
- Show score by dimension/role/version, confidence, regression and sample count.
- Distinguish capability improvement from easier task mix.
- Acceptance: report compares like-for-like held-out cases and shows uncertainty; no vanity "IQ score".

### EPIC 5 — Durable scheduler and hybrid integration

**F2030-050 — Implement durable learning-job consumer (P0)**
- Claim queued jobs atomically; use leases, heartbeat, retry/backoff, idempotency and dead-letter.
- Keep batch and wall-clock limits.
- Acceptance: kill/restart, duplicate, lease-expiry and concurrent-worker tests pass on disposable PostgreSQL.

**F2030-051 — Make local learning daemon restart-safe (P1)**
- Add a local queue/checkpoint and safe startup/shutdown.
- Avoid simultaneous writers to JSONL.
- Acceptance: restart resumes without duplicates or corrupted records; pause/stop works; no network/API call.

**F2030-052 — Add explicit local-to-staging sync preview (P1)**
- Export only approved, redacted records; preview diff and provenance.
- Require explicit operator apply and staging DB guard.
- Acceptance: dry-run performs no writes; duplicate sync is idempotent; production URL is rejected.

**F2030-053 — Add allowlisted public-source adapters (P1)**
- Start with official RSS/pages and manually curated sources.
- Bound request rate, document size, parser behavior and retention.
- Acceptance: unknown domain blocked; hostile content quarantined; no paid search/API used; all fetches logged.

### EPIC 6 — Business and FUTURE 2030 specialization

**F2030-060 — Add business outcome connectors/import contracts (P1)**
- Define import schemas for leads, contacts, quotes, jobs, revenue and margin.
- Start with manual CSV/JSON imports if connectors are not yet authorized.
- Acceptance: source, date, currency, unit and attribution are mandatory; missing values remain missing.

**F2030-061 — Add three-pillar opportunity portfolio (P1)**
- Automotive films; architectural films; corporate/B2B fleet and property.
- Define ICP, buyer, offer, capabilities, unit economics and pilot.
- Acceptance: opportunity scores show evidence, weights, missing data and version; no unapproved offer is published.

**F2030-062 — Add global/Russia evidence separation (P1)**
- Prevent global market estimates from being treated as Russia demand or product availability.
- Acceptance: geography-specific reports and tests catch unsupported transfer of market claims.

**F2030-063 — Add pilot experiment workflow (P1)**
- Define hypothesis, baseline, target, time window, owner, cost ceiling and outcome.
- Acceptance: no experiment starts without owner approval; report includes inconclusive outcomes.

### EPIC 7 — Governance and rollout

**F2030-070 — Add skill/knowledge approval audit (P0)**
- Record reviewer, reason, evidence, timestamp and previous version.
- Acceptance: no silent overwrite; every active item has full provenance and rollback path.

**F2030-071 — Add permission and cost gates to all learning tools (P0)**
- Default no external side effects and zero paid spend.
- Require explicit approval for provider calls, outbound actions, publishing and production changes.
- Acceptance: tests assert paid adapter disabled and no outbound actions can run without approval token/record.

**F2030-072 — Create pilot release dossier (P0)**
- Bundle benchmark, role matrix, security review, data flow, staging results, cost evidence and rollback plan.
- Acceptance: independent QA PASS and explicit owner approval before any production integration.

**F2030-073 — Expand role coverage in waves (P2)**
- Pilot 2 roles; then 4; then 9; then 19 only after scorecard and security gates.
- Acceptance: each wave meets same quality and isolation gates; no bulk enablement by assumption.

---

## 8. Recommended delivery order

| Wave | Tasks | Exit condition |
|---|---|---|
| 0. Baseline | 001–004 | Current architecture and measurable baseline known |
| 1. Trustworthy memory | 010–013, 070–071 | Safe, versioned, traceable data |
| 2. Retrieval | 020–023 | Agents can retrieve approved knowledge safely |
| 3. Reasoning/skills | 030–035 | Repeatable role workflows and measurable reasoning |
| 4. Evaluation | 040–044 | Demonstrated improvement on held-out tests |
| 5. Hybrid runtime | 050–053 | Reliable offline/staging learning pipeline |
| 6. Commercial intelligence | 060–063 | Market intelligence linked to real business outcomes |
| 7. Pilot/release | 072–073 | Owner-approved, evidence-backed staged rollout |

Do not start all waves in parallel. The dependency order is intentional: a benchmark is needed before claiming improvement; safe memory is needed before retrieval; retrieval and skill versioning are needed before the learning loop; outcome data is needed before claiming commercial success.

---

## 9. Test strategy and quality gates

### Required test layers

1. Unit tests: validators, scoring, retrieval, normalization, skill manifests and state transitions.
2. Property/fuzz tests: malformed bundles, oversized input, duplicate IDs, weird Unicode, empty evidence, conflicting timestamps.
3. Security tests: prompt injection, secret leakage, role isolation, unauthorized tool use and production URL rejection.
4. Integration tests: PostgreSQL RLS, durable job leases, worker knowledge-read capability and Supervisor review.
5. End-to-end tests: task → artifact → observation → candidate lesson → reviewer approval → retrieval → held-out task → QA verdict → measured outcome.
6. Regression tests: compare current and candidate skill/knowledge versions.
7. No-spend tests: mock/deny provider HTTP, web search, external network and outbound messaging.

### Minimum release metrics

- task correctness and acceptance rate;
- evidence coverage and source quality;
- unsupported-claim rate;
- constraint-violation rate;
- tool-selection accuracy and false tool-use claims;
- calibration error and abstention quality;
- QA revision/rework rate;
- held-out benchmark improvement;
- regression count and severity;
- task completion time and cost (cost remains zero for offline runs);
- downstream qualified leads, quotes, jobs and contribution margin when measured.

Averages must not hide critical failures. Report worst-case safety, role-specific results and sample counts.

---

## 10. No-spend and environment constraints

- Local first: Node.js and deterministic fixtures; no local LLM required.
- Existing local machine is resource-constrained (Windows 10, 4 GB RAM). Do not plan to host a large local foundation model or vector database on it.
- Local learning memory, validators, retrieval v1, test runner and report generation should remain lightweight and offline.
- Do not use paid API/model/web-search calls without explicit per-run owner approval.
- Do not assume the existing API budget cap is authorization for FUTURE 2030.
- No production DB, Timeweb setting, deployment, website publishing, outreach, advertising or supplier commitment in this backlog.
- Staging migrations require separate approval and must target only `agent_hq_staging`.
- Keep the FUTURE 2030 branch isolated and stacked on its declared prerequisite branch; refresh SHAs before every PR or merge action.

---

## 11. Immediate next 10 tasks

The first implementation sprint should do only these tasks:

1. F2030-001 — refresh the parent PR stack and baseline.
2. F2030-002 — inventory all 19 roles and runtime prompt/tool boundaries.
3. F2030-003 — build deterministic baseline benchmark for two pilot roles.
4. F2030-004 — finalize capability scorecard.
5. F2030-010 — harden local memory lifecycle and input limits.
6. F2030-011 — define structured task/outcome envelope.
7. F2030-013 — add injection and secret-redaction tests.
8. F2030-020 — implement deterministic ranked local retrieval.
9. F2030-030 — add compact common reasoning contract.
10. F2030-040 — implement deterministic evaluator runner.

**Pilot role recommendation:** Coordinator and Fact Checker/QA Security, subject to confirming exact names and existing role boundaries in the authoritative registry. They provide orchestration and independent evidence checking without requiring a new worker container.

No external source adapter, paid model call, production integration or new worker role is needed for this first sprint.

---

## 12. Definition of done

FUTURE 2030 may claim that an agent has improved only when:
- the baseline and candidate versions were tested on the same held-out benchmark;
- results are broken down by capability dimension and task type;
- the improvement exceeds the agreed threshold and uncertainty is reported;
- there is no critical safety, privacy, authorization or evidence regression;
- the improvement is reproducible and linked to a reviewed skill/knowledge version;
- QA/Supervisor approved the candidate;
- any production-facing change has separate owner approval.

**Final principle:** more memory is not more intelligence. More agents are not more intelligence. A stronger system is one that understands the task, reasons correctly, knows what it does not know, uses tools honestly, checks its work, learns from measured outcomes and becomes demonstrably more reliable on new problems.
