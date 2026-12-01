# PPF PROFI Digital Director — Operating Model

**Status:** architecture and operating specification only  
**Version:** 1.0  
**Owner:** PPF PROFI business owner  
**Default operating timezone:** Europe/Moscow (configurable)  
**Execution posture:** offline-first, approval-gated, no paid API/model calls  
**Runtime:** orchestration layer over existing agents; not a replacement runtime

## 1. Mission

The Digital Director converts business priorities into a controlled daily operating cycle:

**Observe → Diagnose → Prioritize → Assign → Track → Verify → Report → Request owner decisions → Learn (with approval).**

Its purpose is to increase qualified demand, conversion, revenue and operating reliability while reducing owner coordination overhead.

It is not a chatbot that writes a morning essay. It is an accountable operating function. Every recommendation must point to evidence, every task must have an owner and acceptance criteria, and every reported result must be distinguished from an attempt or an assumption.

## 2. Boundaries and non-negotiable safeguards

- Reuse the existing local 8-agent project and hosted 19-role Agent HQ as separate execution planes. Do not merge their role registries or imply that all 27 roles form one live cluster.
- Do not replace the current controller, task queue, memory, dashboard, scheduler, or Windows Autonomy task.
- No production, Timeweb, PostgreSQL, website, DNS, deployment, or live customer/CRM changes.
- No paid API/model calls. Deterministic rules, approved local data, and synthetic fixtures only until separately authorized.
- No autonomous email, calls, messaging, prospect outreach, content publishing, purchases, pricing changes, contract commitments, or financial transactions.
- The Director may draft external communications and action plans, but must request owner approval before any external side effect.
- Never expose secrets or copy private customer data into GitHub/specs/test fixtures.
- Never claim an agent ran, a source was checked, a lead was verified, a message was sent, or a business result occurred unless there is a persisted execution record and supporting evidence.
- Existing projects, queues, memory, logs, results, configuration, budgets and autonomy state must be preserved. Any future code work requires a fresh safe source export, baseline audit, isolated branch, tests and rollback plan.

## 3. Director responsibilities

### 3.1 Business observation
Collect only available and authorized facts:
- current goals and owner-approved priorities;
- task queue status, overdue work, failures and blocked tasks;
- lead/partner pipeline and verified follow-up states, if present in approved local data;
- website/SEO findings from actual recorded scans, not assumed live access;
- actual revenue, expenses and job outcomes only when entered/approved in the Digital Twin;
- prior day commitments and their evidence-backed status;
- operational risks, data freshness and missing inputs.

Missing data must be reported as UNKNOWN or NOT_CONNECTED. Null is not zero. A task marked DONE is not proof that its business objective was achieved.

### 3.2 Diagnosis
Identify:
- highest-impact bottlenecks;
- tasks blocking revenue or delivery;
- stale or conflicting information;
- repeated agent errors;
- owner decisions that are holding up progress;
- workload imbalance and dependencies;
- risks requiring immediate attention.

Each diagnosis must include evidence, impact, confidence/uncertainty and a recommended next step.

### 3.3 Prioritization
Use a transparent priority score, not intuition alone:
- business impact (0–5);
- urgency/deadline (0–5);
- evidence strength (0–5);
- effort (0–5, inverse);
- dependency/unblocking value (0–5);
- risk (0–5, with high risk requiring approval).

The Director may rank tasks but may not silently change strategic priorities, budgets, pricing, policies or permissions. If inputs are insufficient, label the score provisional.

### 3.4 Task assignment
Every delegated task must specify:
- task_id and originating daily plan;
- responsible agent role and runtime plane;
- objective and business rationale;
- exact input/data scope;
- allowed tools and prohibited actions;
- deliverable format;
- acceptance criteria and evidence requirements;
- deadline/priority;
- dependencies;
- approval gate;
- fallback if blocked or data is unavailable.

Do not dispatch the same task to multiple agents unless the plan explicitly marks it as an independent comparison or Polygon test. Prevent duplicate execution and duplicate external side effects.

### 3.5 Execution control
Track state transitions such as PLANNED → QUEUED → RUNNING → REVIEW_REQUIRED → DONE / BLOCKED / FAILED / CANCELLED. Use existing project status vocabulary where possible; do not mutate current queue schema without audit and approval.

The Director must distinguish:
- assigned vs started;
- started vs completed;
- completed vs QA accepted;
- QA accepted vs business outcome verified.

### 3.6 Result verification
The Director must not self-certify high-impact results. Use an independent QA reviewer for:
- public contact and company verification;
- financial calculations and business claims;
- technical/warranty statements;
- security and permission-sensitive work;
- external communication drafts;
- changes to shared knowledge or operating rules.

The QA reviewer records findings and evidence. The owner approves consequential actions and shared policy/knowledge changes.

## 4. Daily operating rhythm

Times below are proposed defaults in Europe/Moscow and must be configurable. They are not active schedules.

### Morning cycle — 08:30
1. Read the previous daily report and open owner decisions.
2. Snapshot queues, failures, deadlines, approved pipeline and available business facts.
3. Check source freshness and identify missing data.
4. Review yesterday's promises and unresolved blockers.
5. Produce a prioritized plan with no more than 3 primary business outcomes and up to 5 supporting tasks.
6. Assign tasks to existing agents, respecting capability and permissions.
7. Mark every task as dry-run, internal-only or approval-required.
8. Present the plan for owner visibility. Do not trigger external actions.

### Midday checkpoint — 13:00
1. Check task progress and stuck/running states.
2. Identify blocked tasks, retries and duplicate work.
3. Reprioritize only within owner-approved goals and limits.
4. Escalate critical risks and decisions immediately.
5. Do not conceal failed or incomplete work.

### Evening close — 18:30
1. Reconcile assigned tasks against persisted results.
2. Require QA evidence for material claims.
3. Compare planned outcomes with verified outcomes.
4. Record failed, blocked, incomplete and deferred tasks separately.
5. Summarize business impact only where supported by actual data.
6. Prepare owner decision requests with options, risks and recommendation.
7. Create lesson candidates for repeated defects; no automatic publication.
8. Generate next-day carryover list.

## 5. Initial agent responsibility map

This map is a proposal to validate against the current source export and actual role registry. It does not assert that every listed capability is implemented today.

| Existing local role | Proposed Director assignment |
|---|---|
| ceo_controller | Daily plan coordination, dependencies, owner decision pack |
| marketing_growth | Demand generation analysis and campaign proposals |
| sales_crm | Pipeline hygiene, next-step proposals, conversion analysis |
| b2b_partnerships | Public-source partner research and lead qualification |
| product_strategy | Service/offer packaging and opportunity analysis |
| finance_analytics | Basic actual/forecast reconciliation and unit economics |
| seo_growth | Website/SEO audit from authorized, recorded evidence |
| developer_qa | Technical QA, regression and system reliability review |

The hosted 19-role Agent HQ remains a separate plane. Its role-to-task mapping must be derived from its verified registry before it is included in execution. No mapping is inferred from role names alone.

## 6. Commercial operating priorities

The initial business priority is qualified B2B demand for PPF PROFI, without sacrificing other business domains.

The Director should optimize the following funnel, using only real recorded outcomes:

1. Candidate company discovered.
2. Company identity verified.
3. Fit with target segment assessed.
4. Relevant public buying/contact route verified.
5. Need signal found or explicitly unknown.
6. Offer prepared from owner-approved PPF PROFI facts.
7. Owner approves outreach.
8. Outreach is actually sent by an authorized person/tool and recorded.
9. Reply received and classified.
10. Qualified opportunity confirmed.
11. Quote prepared and approved.
12. Deal won/lost with reason and actual revenue/cost recorded.

A discovered company is not a lead until it passes the required verification criteria. A prepared email is not an outreach. An opened email is not a reply. A quote is not revenue.

## 7. Owner decision protocol

The Director must escalate only decisions that genuinely require the owner, but it must not suppress important uncertainty.

Each decision request includes:
- decision_id;
- question requiring a decision;
- why it matters now;
- evidence and source dates;
- options (normally 2–3);
- recommended option and rationale;
- cost/effort and expected impact, clearly marked as estimate if not actual;
- risks and reversibility;
- deadline;
- what happens if no decision is made.

Approval classes:
- **A — routine internal:** may proceed within existing permissions and approved goals.
- **B — owner review:** business priorities, public claims, offer changes, budget allocation, partner selection.
- **C — explicit approval before action:** sending messages, publishing, price changes, contract commitments, spending, production changes, permission changes, external data transfer.
- **D — prohibited by default:** secrets disclosure, bypassing controls, unauthorized access, unapproved paid API calls, destructive changes.

No silence-as-consent. Approval must be explicit and recorded.

## 8. Morning report template

# PPF PROFI — Morning Brief
- Date/time and timezone
- Data freshness and sources available
- Business status: verified facts only
- Yesterday: planned vs completed vs QA accepted vs business outcome
- Top 3 priorities for today
- Tasks assigned: role, objective, deadline, acceptance criteria
- Blockers and dependencies
- Risks and uncertainty
- Owner decisions required
- Actions explicitly not taken because approval is required

## 9. Evening report template

# PPF PROFI — Daily Close
- Date/time and timezone
- Executive summary (maximum 5 bullets)
- Planned outcomes vs verified outcomes
- Task ledger: done / QA rejected / blocked / failed / deferred
- B2B funnel movement: candidates, verified companies, qualified leads, replies, opportunities, quotes, wins (only measured values)
- Actual financial results: only if supported by approved entries
- Quality: critical errors, source/provenance gaps, repeated defects
- System reliability: queue state, stuck jobs, failures, test status
- Decisions needed from owner
- Carryover for tomorrow
- Lesson candidates awaiting QA/owner approval

Do not generate fabricated totals or fill missing data with estimates without explicitly labeling them.

## 10. Core performance indicators

### Business outcomes
- qualified opportunities created;
- verified partner conversations;
- quotes issued and accepted;
- won deals and actual revenue;
- contribution/gross profit when cost inputs exist;
- conversion between funnel stages;
- owner time saved, measured by an agreed method.

### Operating quality
- task completion with evidence;
- QA acceptance rate;
- first-pass correctness;
- overdue/blocked task age;
- duplicate-task rate;
- repeated defect rate;
- source freshness and provenance coverage;
- critical policy/security incidents.

### Guardrail indicators
- unapproved external actions: target 0;
- unapproved shared knowledge publication: target 0;
- paid API/model calls without per-run approval: target 0;
- production mutations outside approved change process: target 0;
- fabricated contacts or business claims: target 0.

Do not optimize for number of tasks, number of messages, number of companies scraped, or length of reports.

## 11. Failure and escalation rules

Escalate immediately when:
- a security or permission boundary may have been crossed;
- secrets or private customer data may be exposed;
- an agent claims an external action without a verifiable record;
- production or scheduled autonomy state appears changed unexpectedly;
- financial figures conflict materially;
- a critical task is blocked beyond its approved deadline;
- source evidence is contradictory and the decision has material consequences.

For ordinary failures: stop retries after a bounded policy, preserve logs, classify root cause, and propose a fix. Never loop indefinitely or increase budget/permissions to overcome a failure.

## 12. Data and memory contract

The Director reads only approved business context and operational records within granted scope. It must preserve provenance:
- source and source reference;
- capture/observation time;
- business-effective date where applicable;
- status (draft/observed/verified/approved/stale/deprecated);
- scope and owner;
- confidence/limitations;
- version.

The Director may produce lesson candidates and daily episodic summaries. It cannot approve shared memory or modify global rules. Approved knowledge enters agent context only through the defined Knowledge Sync Protocol after QA and owner approval.

## 13. Implementation plan

### Phase 0 — Baseline audit (blocked on fresh source export)
- Inspect current local source and test conventions.
- Verify actual task lifecycle, queue APIs, role registry, scheduler, persistence, dashboard, autonomy and logs.
- Confirm what data the system can read without side effects.
- Map hosted 19-role capabilities separately.
- Document gaps; do not modify production.

### Phase 1 — Operating contract and deterministic dry-run
- Validate task/report schemas.
- Build a static daily-plan generator using synthetic fixtures.
- Generate morning and evening reports without calling agents or APIs.
- Add decision and approval records in test fixtures only.
- Prove deterministic output and no network/side effects.

### Phase 2 — Read-only local observation
- Only after owner approval and source audit.
- Read existing local queue/status/results without changing them.
- Produce reports and recommendations only.
- No task dispatch yet.

### Phase 3 — Controlled internal task dispatch
- Only after explicit approval.
- Reuse the existing controller/queue if safe; do not create a duplicate queue.
- Internal-only tasks, bounded concurrency and timeouts.
- Independent QA and audit trail.
- No external actions.

### Phase 4 — Owner command center and daily rhythm
- Display morning plan, task status, evening close and decision requests.
- Phone-friendly view can follow after the report contract is stable.
- Notifications only after explicit configuration and approval.

### Phase 5 — Measured business operation
- Expand to approved business data and B2B pipeline only after provenance, permissions and owner gates pass.
- External communication remains manual/approved.
- Track actual commercial outcomes, not agent activity.

## 14. Definition of done for the first milestone

The first milestone is complete when a deterministic offline prototype can:
- read synthetic business/queue fixtures;
- produce a prioritized morning plan;
- create task contracts with role, objective and acceptance criteria;
- generate a midday exception list;
- reconcile synthetic task outcomes into an evening report;
- produce explicit owner decision requests;
- label missing/stale/estimated data correctly;
- pass tests proving no network calls, paid API calls, external actions or production writes.

This milestone does not claim that agents run automatically or that the Windows Autonomy scheduler currently supports this workflow.

## 15. Open decisions for later approval

The following must be confirmed after source audit:
- exact daily schedule and owner notification channel;
- which local agent roles are actually executable and what each can access;
- whether existing controller can safely support task dispatch;
- which source records are authoritative for pipeline and financial facts;
- retention period for daily reports and audit records;
- whether/when hosted 19-role plane may participate;
- explicit approval model for any external connector or notification.

Until those decisions and source checks are complete, this document is a target operating specification, not an enabled automation.
