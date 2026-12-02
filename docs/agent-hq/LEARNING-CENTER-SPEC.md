# PPF PROFI Business HQ — Learning Center v1 specification

## Decision

- Level: Advanced.
- Priority: Business.
- First-version capabilities: experience, memory, business, QA, scheduler.
- Deployment order: isolated staging only.
- Production database, production deployment, external publishing and paid model calls are out of scope.
- Initial learning runtime is deterministic and model-free. It records completed work and supports reviewed knowledge; it does not fine-tune a language model.

## Goals

1. Turn completed Agent HQ work into traceable observations and experience candidates.
2. Maintain shared and role-scoped knowledge without mixing unreviewed drafts with approved knowledge.
3. Connect learning to business evidence: qualified leads, funnel conversion, partner pipeline, revenue and cost where source data exists.
4. Evaluate agents against repeatable QA cases and detect regressions.
5. Run bounded scheduled collection and evaluation jobs without requiring a continuously running model process.

## Non-goals for v1

- No model fine-tuning or autonomous prompt/code mutation.
- No automatic approval of knowledge or skill versions.
- No autonomous website publishing, outreach, advertising, spend, production migration or deployment.
- No ingestion of arbitrary external websites in the first implementation.
- No claim that task completion equals commercial success.
- No vector database dependency; begin with PostgreSQL full-text search.
- No OpenAI API key required by the Learning Center collector or scheduler.

## Architecture

The Learning Center is a separate module alongside the existing Agent HQ bus, workers and supervisor.

- Experience collector: reads completed tasks and artifacts and creates idempotent observations.
- Experience memory: stores outcome candidates with explicit evidence and uncertainty.
- Knowledge memory: stores sources and knowledge entries with candidate/approved/rejected/archived lifecycle.
- Business layer: stores metric observations and experiments; missing data stays missing, never inferred.
- QA layer: stores evaluation cases and immutable evaluation runs with verdicts and evidence.
- Scheduler v1: runs bounded periodic collector ticks. The durable learning-job table is schema groundwork; consuming and retrying queued learning jobs is a follow-up implementation. The CLI defaults to dry-run; writes require an explicit staging apply flag.
- Supervisor: reviews candidate knowledge and skill changes. The first release does not publish skills automatically.

## Data lifecycle

1. A worker completes a task and persists an artifact through the existing Agent HQ lifecycle.
2. Collector scans unprocessed artifacts and inserts one observation per artifact/event type.
3. It creates an experience candidate with outcome unknown unless a separately measured business outcome exists.
4. A human or approved QA workflow reviews evidence and classifies the candidate.
5. Only approved knowledge is eligible for agent retrieval.
6. Evaluation cases run in a deterministic harness. Results are stored with evaluator version, model identifier if any, cost and verdict.
7. The initial scheduler runs bounded collector ticks and enforces batch size. Durable job claiming, retry and lease processing are follow-up work.

## Initial database entities

- agent_learning_sources: provenance, canonical URL/hash, trust and freshness.
- agent_learning_observations: task/artifact observations and optional measured business metrics.
- agent_experience_records: candidate lessons, outcome classification, evidence and review status.
- agent_knowledge_entries: global or role-scoped knowledge with explicit approval and version.
- agent_learning_jobs: bounded scheduler queue with lease and retry fields.
- agent_eval_cases: versioned repeatable QA cases.
- agent_eval_runs: immutable result, verdict, evidence and cost.
- agent_business_experiments: hypothesis, metric, baseline, target, status and observed outcome.

All new tables are isolated behind RLS and initially accessible to the dedicated agent_supervisor control-plane LOGIN. Worker LOGINs do not receive direct table access in v1. Knowledge retrieval for workers will be exposed later through a narrowly scoped, reviewed read capability.

## Business measurement rules

- Record metric name, numeric value, unit, time window, source and capture time.
- Do not infer leads, revenue, conversion or attribution from a task artifact.
- Separate leading indicators (rankings, traffic, outreach attempts) from outcomes (qualified leads, booked jobs, revenue, margin).
- Experiments require a baseline and a defined observation window.
- Report insufficient_data rather than inventing a win when attribution is unavailable.

## QA and promotion gates

- Candidate knowledge is never injected into normal worker prompts.
- Every approved entry must have provenance, reviewer and review timestamp.
- Skill/instruction changes are not part of automatic v1 promotion.
- Evaluation runs record case version, agent role, verdict, score, evidence and run metadata.
- A failed or missing QA verdict blocks promotion.
- Rejected or stale entries remain auditable and are excluded from retrieval.

## Security and operating limits

- Staging database only; collector accepts STAGING_DATABASE_URL and verifies database name agent_hq_staging.
- Default CLI mode is dry-run. Writes require --apply.
- No API key is read or used by collector/scheduler.
- Bounded batch size, bounded retries and idempotency keys.
- No direct worker grants on learning tables.
- No production connection, migration or deployment is performed by this implementation.

## Acceptance criteria for v1

1. Migration applies to a disposable PostgreSQL 16 database after migrations 0003–0012.
2. RLS denies worker LOGINs and permits the dedicated supervisor path.
3. Collector is idempotent: repeated runs do not duplicate observations or experience candidates.
4. Collector never marks a task as commercially successful merely because its task status is done.
5. Scheduler dry-run performs no writes; --apply refuses a database other than agent_hq_staging.
6. No OpenAI/network call is made by collector or scheduler.
7. QA evaluation records preserve case version, verdict and evidence.
8. Existing Agent HQ queue, worker, supervisor and budget behavior remains unchanged.

## Rollout

1. Merge prerequisite Agent HQ migration/security stack only after its own reviews and CI.
2. Apply Learning Center migration to a dedicated disposable/staging database only.
3. Run SQL/RLS and collector integration tests with synthetic data.
4. Run collector in dry-run, inspect candidate observations, then run --apply in staging.
5. Add QA cases and business metric ingestion from explicitly connected/verified data sources.
6. Add read-only knowledge retrieval for the first pilot roles.
7. Expand to the remaining 19 roles only after access, quality and cost gates pass.

## Implementation status in the initial PR

Implemented: schema foundation, RLS/control-plane grants, deterministic artifact-to-observation/experience candidate collector, staging-only dry-run/apply CLI, primitive tests and CI migration/security assertions.

Not yet implemented: knowledge retrieval in worker prompts, source crawling/ingestion, business metric connectors, evaluator execution harness, durable learning-job claiming/retry, dashboard and automatic skill versioning. These remain follow-up stages and are not claimed as complete.

## Explicitly deferred

- Automated source crawling and external research ingestion.
- Vector embeddings and semantic retrieval.
- Automated skill drafting/promotion.
- Model-based evaluator and any paid model use.
- Production rollout and user-facing Learning Center dashboard.


## Domain playbook: B2B contact research and technical tools

The shared operating playbook for local and external agents is:
`docs/agent-hq/B2B-CONTACT-RESEARCH-AND-KALI-SHODAN-POLICY.md`.

It defines the public-source hierarchy for finding named dealer/service/aftersales decision-makers, evidence and verification states, owner-supplied seed leads, outreach quality controls, and mandatory tool-selection rules for Kali Linux and Shodan. The playbook is candidate knowledge until QA/Supervisor review; it does not automatically change live prompts. Kali/Shodan use is mandatory when technically relevant and authorized, not a requirement to scan unrelated third-party networks during sales research.
