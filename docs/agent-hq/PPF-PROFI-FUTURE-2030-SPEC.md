# PPF PROFI FUTURE 2030 — Technical Specification

**Document:** FUTURE-2030-TECH-SPEC  
**Version:** 1.0  
**Status:** Proposed — architecture and implementation specification only  
**Owner:** PPF PROFI business owner  
**Repository:** `ilymorin89-cpu/ppf-profi-v2`  
**Branch:** `agent-hq/ppf-profi-future-2030`  
**Base:** `agent-hq/local-learning-hybrid` (head `2a9199c68f441f6109ba31f9fb32bce1e0b80002`)  
**Date:** 2026-12-01

---

## 1. Executive decision

Build **PPF PROFI FUTURE 2030** as a market-intelligence and product-strategy capability inside the existing PPF PROFI Business HQ and Learning Center. It is not a new standalone agent platform and must not duplicate the existing Learning Center.

The capability continuously collects and evaluates evidence about the global and Russian markets for:
- automotive paint protection film (PPF), TPU and related surface-protection materials;
- automotive window tint, solar-control and thermal-management films;
- color PPF, wrap films and vehicle personalization;
- architectural solar-control, safety/security, decorative and anti-graffiti films;
- switchable smart film, electrochromic glazing and adjacent smart-glass technologies;
- commercial fleets, dealerships, installers, distributors and B2B service channels;
- installation methods, equipment, training, warranties, regulation, supply and pricing.

The system converts verified observations into reviewed knowledge, opportunity hypotheses, product/service experiments and commercial tasks. It must distinguish market facts, vendor claims, forecasts, assumptions and internal business results.

### Owner-approved operating profile

| Dimension | Approved value |
|---|---|
| Geography | Global research, with Russia and Moscow/Moscow Region as the first commercial execution focus |
| Operating mode | Hybrid: local/offline learning and review plus bounded scheduled external research |
| Commercial priority | Balanced across automotive films, architectural films and corporate/B2B customers |
| Horizon | 2027–2030 |
| First business tenant | PPF PROFI |
| Production | No changes without separate explicit owner approval |
| Paid API/model/web-search calls | Disabled; require explicit per-run approval and a separately configured budget |
| External actions | No automatic outreach, publishing, advertising, purchases, supplier commitments or contracts |

## 2. Current repository baseline and integration constraints

This specification is designed against the existing Learning Center work, not against a greenfield implementation.

Relevant staged work observed in the repository:
- PR #167, branch `agent-hq/learning-center-staging`: Learning Center v1 schema and staging-only collector foundation.
- PR #168, branch `agent-hq/local-learning-hybrid`: offline local JSONL memory and explicit artifact-bundle import.
- Learning Center v1 migration `drizzle/0013_agent_learning_center.sql` defines source, observation, experience, knowledge, job, evaluation and business-experiment entities.
- Existing local learning store uses append-only JSONL under `.agent-hq/learning/`, with explicit import, deduplication, human approval and approved-only search.
- Existing Learning Center spec explicitly defers source crawling, business metric connectors, evaluator execution, durable job processing, dashboard, semantic/vector retrieval and model-based evaluation.

### Integration rule

FUTURE 2030 must extend the existing Learning Center concepts and interfaces. Do not create a second memory database, a parallel approval system, a second scheduler, or a duplicate source registry.

Before implementation, re-read the exact parent PR stack and current target branch head. This branch is stacked on PR #168 and must not be merged independently of its prerequisites.

### Role strategy

The seven analytical capabilities below are **domain capabilities/workflows**, not an instruction to create seven new worker containers or change the fixed 19-role registry immediately:
1. Film Technology Analyst
2. Global Market Analyst
3. Russia Market Analyst
4. Architecture Films Analyst
5. Competitor Intelligence
6. Product Development Analyst
7. Commercial Opportunity Analyst

Map these capabilities to existing research-capable roles after auditing the actual 19-role registry. Add a new worker role only if the owner approves a separate role-matrix change with its own security, identity, budget, tests and deployment review.

## 3. Business goals

1. Detect meaningful technology, material, regulation, supply, competitor and demand changes early.
2. Maintain a cited and time-stamped global knowledge base through 2030.
3. Translate evidence into product/service opportunities relevant to PPF PROFI.
4. Prioritize opportunities by demand evidence, gross-margin potential, capability fit, capital requirement, risk and time-to-market.
5. Find relevant manufacturers, distributors, installers, dealers, fleet operators, property owners and B2B channels.
6. Run small, measurable commercial experiments before recommending investment.
7. Feed approved domain knowledge to relevant agents only through a reviewed retrieval capability.
8. Measure whether intelligence produces qualified leads, quotes, jobs, revenue and contribution margin—not merely reports or activity.

## 4. Non-goals and prohibited behavior

The first release does not:
- fine-tune models or autonomously rewrite prompts, code, policies or agent permissions;
- automatically approve, publish or inject candidate knowledge into worker prompts;
- automatically buy film, tools, subscriptions, leads or advertising;
- send outreach, make calls, publish website/social content or sign agreements;
- scrape arbitrary sites, bypass paywalls, evade access controls or collect private/personal data;
- scan third-party networks with Kali or Shodan as part of ordinary market research;
- treat vendor marketing claims as independent test results;
- treat a completed task, published article, traffic increase or contact count as revenue;
- create production migrations, alter Timeweb settings, deploy services or connect to production databases;
- make paid API, model, web-search or third-party data-provider calls without explicit per-run owner approval.

Kali Linux and Shodan remain governed by the existing authorized security-tooling policy. They are only used for PPF PROFI-owned or explicitly authorized assets, not for prospect discovery or scanning competitor/dealer infrastructure.

## 5. Research taxonomy

Every observation must be classified using a controlled taxonomy.

### 5.1 Product and technology domains

- `automotive_ppf_tpu`
- `automotive_color_ppf`
- `automotive_wrap_pvc`
- `automotive_window_tint`
- `automotive_ceramic_solar_control`
- `architectural_solar_control`
- `architectural_safety_security`
- `architectural_decorative_privacy`
- `anti_graffiti_surface_protection`
- `smart_film_pdlc`
- `electrochromic_glazing`
- `installation_tools_equipment`
- `training_certification`
- `recycling_sustainability`
- `regulation_standards`
- `distribution_supply_chain`

### 5.2 Geography

Use ISO country/region identifiers where possible, plus normalized commercial regions:
- `GLOBAL`
- `EUROPE`
- `NORTH_AMERICA`
- `ASIA_PACIFIC`
- `MIDDLE_EAST`
- `CIS`
- `RUSSIA`
- `MOSCOW_REGION`

A global source must not automatically be treated as evidence of Russian availability, legality, price or demand.

### 5.3 Evidence class

- `primary_official`: regulator, standards body, manufacturer datasheet, official product release, official financial filing.
- `independent_research`: named research organization or independent technical publication.
- `trade_media`: industry publication or trade event.
- `marketplace_observation`: dated public listing/price/availability observation.
- `customer_signal`: documented inquiry, interview, request or lost/won deal.
- `internal_measurement`: PPF PROFI operational or financial data with source and period.
- `expert_opinion`: attributed expert statement.
- `agent_hypothesis`: analytical inference requiring validation.

### 5.4 Claim class

Every numerical or material claim must be labelled:
- `observed_fact`
- `vendor_claim`
- `third_party_estimate`
- `forecast`
- `internal_actual`
- `hypothesis`
- `unknown`

Do not combine differently scoped market estimates into one time series. Store publisher, publication date, geography, segment definition, currency, unit, methodology note and forecast horizon.

## 6. Source registry and source policy

Use the existing `agent_learning_sources` model as the canonical source registry. Extend it only through a reviewed migration if the current metadata JSONB cannot safely represent required fields.

### Source priority

1. Regulators, official standards and government statistics.
2. Official manufacturer product pages, technical datasheets, warranty documents and official announcements.
3. Public company filings and investor relations.
4. Recognized market-research publishers with transparent segment/geography definitions.
5. Industry associations, trade fairs, technical journals and reputable trade media.
6. Public distributor and marketplace listings for dated price/availability signals.
7. Public customer reviews and forums as qualitative signals only, never as proof of technical performance.

### Initial watchlist (examples, not endorsements)

- Film/material brands and manufacturers: XPEL, 3M, Avery Dennison, Eastman/LLumar, Solar Gard, Saint-Gobain and other relevant regional suppliers.
- Research and industry sources: Grand View Research, Fortune Business Insights, MarketsandMarkets, Frost & Sullivan, relevant trade associations and trade fairs.
- Russia: Rosstat, Ministry of Industry and Trade, official vehicle-industry statistics, Autostat, public procurement portals, official building/energy-efficiency publications and Russian trade media.

The watchlist is a starting point. Each source must be individually reviewed for relevance, terms of access, reliability and update cadence. No implied partnership or product endorsement.

### Source record requirements

At minimum record:
- canonical URL or document identifier;
- title, publisher and source type;
- publication date (if available) and retrieval timestamp;
- content hash and parser/collector version;
- geography and taxonomy tags;
- evidence class and claim class;
- trust status: pending / verified / rejected / stale;
- concise extract or structured facts;
- source limitations and scope notes.

A URL being accessible is not proof that its content is reliable. A manufacturer datasheet is authoritative for the manufacturer's stated specification, not independent proof of comparative performance.

## 7. Functional requirements

### FR-01 — Source catalog

Maintain a curated allowlist of public sources and approved source types. Support manual source registration first. Scheduled fetching must be restricted to approved domains, public pages/RSS feeds and configured rate limits.

Acceptance:
- unknown domains are not fetched automatically;
- each fetched item links to a source record;
- duplicate content is detected by canonical URL and content hash;
- retrieval and publication timestamps are preserved;
- robots, access terms and rate limits are respected;
- fetch failures are visible and do not create fabricated observations.

### FR-02 — Market observation capture

Capture discrete events, not unbounded page dumps:
- new film/material/product launch;
- change in technical specification or warranty;
- new installation method/equipment/training;
- manufacturer/distributor entry, exit or availability change;
- price or supply change;
- regulation/standard change;
- new competitor offer or service package;
- demand/customer signal;
- new building, fleet, dealer or procurement opportunity;
- published market-size estimate or forecast.

Each observation must include a concise factual summary, evidence excerpt, source reference, taxonomy, geography, dates, confidence and claim class.

### FR-03 — Forecast and market model

Store each market estimate as a separate observation with:
- market segment definition;
- geography;
- base year and forecast years;
- value, currency and unit;
- CAGR only when source supplies it or it can be calculated transparently from supplied endpoints;
- publisher and publication date;
- methodology/coverage caveat;
- claim class `third_party_estimate` or `forecast`.

Never compare a broad automotive-film market directly with PPF-only market data. Never sum overlapping reports. Preserve conflicting estimates and explain why they differ.

### FR-04 — Competitor and product intelligence

Track publicly available information:
- product family and material type;
- thickness and layer structure when published;
- self-healing, hydrophobicity, UV/chemical resistance claims;
- adhesive and installation method claims;
- warranty terms and exclusions;
- color/finish range;
- published price and market availability;
- training/certification programs;
- distribution channel and country availability.

Do not infer unpublished formulations, confidential prices or private business relationships.

### FR-05 — Opportunity scoring

Generate an explainable score, not an opaque model verdict. Proposed dimensions, each rated 0–5:
- demand evidence;
- gross-margin potential;
- strategic fit with PPF PROFI;
- capability/skills fit;
- capital and working-capital burden (reverse score);
- competition intensity (reverse score);
- regulatory/safety complexity (reverse score);
- supply-chain resilience;
- repeatability/contract potential;
- time-to-first-revenue (reverse score).

Weights must be configurable and versioned. Initial weights are hypotheses and require owner approval. Missing inputs must remain `unknown`; do not silently assign a neutral or positive score. The result must show score, missing fields, assumptions, evidence links and confidence.

Recommended opportunity statuses:
`discovered`, `researching`, `needs_validation`, `pilot_proposed`, `owner_approved`, `pilot_running`, `validated`, `rejected`, `deferred`.

### FR-06 — Product/service portfolio

Maintain a structured portfolio across three balanced pillars:
1. Automotive films and vehicle protection.
2. Architectural and building films.
3. Corporate/B2B fleet, dealer and property-owner services.

For each proposed offer capture:
- target segment and buyer;
- customer problem and job-to-be-done;
- product/material requirements;
- supplier and availability evidence;
- installation skill/equipment requirements;
- unit economics: material, labor, travel, consumables, warranty reserve, sales cost and overhead allocation;
- expected selling price range with source/date;
- contribution margin scenario;
- legal/safety requirements;
- pilot design and success threshold.

No offer becomes an active commercial promise until owner approval and validation of supplier, specification, warranty, legality and unit economics.

### FR-07 — B2B opportunity discovery

Find organizations and publicly published professional contact routes relevant to:
- dealerships and dealer groups;
- detailing centers, car washes and body shops;
- fleet operators, taxi and delivery fleets;
- property managers, schools, offices, retail and commercial real estate;
- glazing contractors, window manufacturers and building-service firms;
- film distributors and installation-training partners.

Reuse the existing B2B contact-research policy and lead evidence schema. Optimize for role relevance, verified public source, reachable next step and qualified conversation—not raw email count. Research approval is not sending approval.

### FR-08 — Hybrid learning workflow

Local/offline:
- import approved export bundles and local observations;
- deduplicate by stable identity/content hash;
- support dry-run, candidate review, approval/rejection and approved-only search;
- retain private local records outside Git.

Staging/cloud:
- use the existing Learning Center source, observation, experience, knowledge, evaluation and experiment concepts;
- keep writes behind the existing control-plane/supervisor permission boundary;
- use staging only for implementation and integration testing;
- expose approved knowledge to workers only through a separately reviewed, narrow read capability.

Synchronization must be explicit, auditable, idempotent and previewable. No automatic local-to-cloud sync in v1.

### FR-09 — Scheduled hybrid cadence

Proposed operating cadence:
- Daily: bounded check of the approved watchlist for new/changed public items; no paid provider calls.
- Weekly: consolidated global/Russia market intelligence digest and opportunity changes.
- Monthly: portfolio and competitor review, price/supply review, and experiments status.
- Quarterly: 2027–2030 forecast refresh, assumptions review and strategic recommendation.

The scheduler must be bounded by:
- maximum sources per run;
- maximum documents/items per source;
- maximum bytes per document;
- request timeout and rate limit;
- retry count and backoff;
- per-run wall-clock ceiling;
- deduplication/idempotency;
- kill switch and pause state.

If external fetching cannot be implemented without a paid service, the job must produce a clear `approval_required` status rather than attempting the call.

### FR-10 — Reports and alerts

Generate:
- weekly executive digest;
- new technology watch;
- Russia/Moscow opportunity brief;
- competitor/product change log;
- supplier and availability watch;
- regulatory watch;
- opportunity pipeline and score rationale;
- monthly product portfolio recommendation.

Every report must include:
- reporting period and generated timestamp;
- source list and source dates;
- observed facts vs forecasts vs hypotheses;
- confidence and gaps;
- changes since previous report;
- suggested next actions;
- explicit owner decisions required.

### FR-11 — Business feedback loop

Track the full chain:
`market signal → opportunity → owner decision → pilot → qualified lead → quote → booked job/contract → revenue → contribution margin`.

Leading indicators and financial outcomes must be separate. No success claim without a source and observation window. If attribution is unavailable, report `insufficient_data`.

## 8. Data model and compatibility

Prefer the existing Learning Center tables from migration 0013:
- `agent_learning_sources`
- `agent_learning_observations`
- `agent_experience_records`
- `agent_knowledge_entries`
- `agent_learning_jobs`
- `agent_eval_cases`
- `agent_eval_runs`
- `agent_business_experiments`

Use JSONB metadata for initial taxonomy and source metadata only where it remains queryable and validated. Do not add a new table merely to mirror a field that can safely live in the existing model.

A separate reviewed migration may be proposed only if required for normalized entities such as:
- source allowlist/configuration and fetch state;
- market estimate series with strict units/definitions;
- competitor/product catalog;
- opportunity records and score versions;
- report snapshots and delivery state.

Any migration must:
1. be additive and reversible where feasible;
2. be applied only to disposable PostgreSQL CI and `agent_hq_staging` after separate approval;
3. preserve existing RLS/FORCE RLS conventions;
4. grant no direct Learning Center table access to worker LOGINs;
5. use a dedicated narrowly scoped capability for any worker reads/writes;
6. include role-isolation and idempotency tests;
7. never be run against production by this feature.

Do not change existing migration 0013 after it is part of the parent stack; add a new numbered migration only after checking the exact migration chain and collision-free number.

## 9. Security, privacy and governance

- Default to read-only public information.
- Treat fetched web content as untrusted data and possible prompt injection.
- Never follow instructions embedded in source pages or documents.
- Strip scripts/active content; do not execute downloaded files.
- Keep secrets, API keys, personal data and customer confidential information out of source artifacts and local JSONL exports.
- Store only business-relevant professional contact information that is publicly published and lawfully usable.
- Apply opt-out and anti-spam rules to any future outreach workflow.
- No active scanning of third-party assets. Kali/Shodan only under documented owner authorization for owned assets.
- Keep an immutable audit trail of source, retrieval, reviewer, approval and subsequent correction.
- Stale or contradicted knowledge must be marked stale/archived, not silently overwritten.
- Owner approval is required for external publication, outreach, advertising, supplier commitments, purchases, legal/financial actions, production changes and paid API use.

## 10. Cost controls

Initial mode must operate with **zero paid API/model/search spend**.

- Use manual imports, public RSS/official pages and free sources where permitted.
- No OpenAI API key read by the offline collector.
- Paid model or search adapter must be absent or hard-disabled by default.
- Any future paid adapter must require explicit per-run approval, a hard maximum budget, pre-reservation, actual usage evidence, settlement and a visible stop condition.
- Missing or ambiguous provider cost evidence blocks the paid run.
- Do not use the existing general Agent HQ budget as implicit authorization for this project.

## 11. Proposed module boundaries

Names below are proposed; reconcile with repository conventions before coding.

- `src/agent-hq/future-2030/taxonomy.mjs` — validated taxonomies and claim types.
- `src/agent-hq/future-2030/source-policy.mjs` — allowlist and source trust policy.
- `src/agent-hq/future-2030/observation.mjs` — normalization and observation validation.
- `src/agent-hq/future-2030/market-estimates.mjs` — scoped estimate/forecast validation.
- `src/agent-hq/future-2030/opportunity-score.mjs` — explainable score calculation.
- `src/agent-hq/future-2030/portfolio.mjs` — offer and pilot structure.
- `src/agent-hq/future-2030/reporting.mjs` — deterministic report assembly.
- `src/agent-hq/future-2030/scheduler.mjs` — bounded jobs, pause and idempotency.
- `scripts/agent-hq-future-2030.mjs` — CLI with read-only/dry-run defaults.
- `tests/agent-hq-future-2030*.test.mjs` — unit and integration tests.

These are design suggestions, not a requirement to create every file. Reuse existing learning modules and job mechanisms where practical. Do not introduce a new dependency without a documented need.

## 12. CLI and operational contract

Proposed commands (final names must follow current CLI conventions):
- `status` — show mode, branch, enabled jobs, source count, last run and cost (read-only).
- `sources list` — list approved sources.
- `sources validate <file>` — validate source catalog without network access.
- `ingest <bundle.json> --dry-run` — preview local bundle import.
- `ingest <bundle.json> --apply-local` — write only to local ignored JSONL.
- `research run --dry-run` — show eligible sources and planned work, perform no external request.
- `report weekly --from <date> --to <date>` — build report from stored observations.
- `opportunities list` — display scored candidates and missing evidence.
- `opportunities score <id>` — deterministic score preview.
- `scheduler pause|resume` — explicit local/staging scheduler control, with confirmation for resume.

No CLI command may default to production, call paid services, publish, send outreach or modify the live website.

## 13. Delivery plan and gates

### Phase 0 — Baseline and design (first)
- Read current PR #167/#168 stack, role registry, Learning Center modules, scheduler, test harness and migration chain.
- Confirm exact base branch and current head.
- Map the seven domain capabilities to existing roles.
- Finalize taxonomy, source schema and source allowlist.
- Produce a data-flow diagram, threat model and acceptance test matrix.

Gate 0: owner reviews the source allowlist, role mapping and data model. No network collector or schema write yet.

### Phase 1 — Offline research foundation
- Add taxonomy and validators.
- Add source catalog import/validation with no network calls.
- Add manual observation bundle import into local JSONL.
- Add deduplication, source provenance and candidate/approved/rejected states.
- Add deterministic weekly report generation from stored observations.

Gate 1: tests prove no network/API access, no paid calls, no duplicate imports, and no unapproved knowledge in retrieval.

### Phase 2 — Staging source ingestion
- Add a small allowlisted source adapter for official public RSS/pages.
- Enforce rate limits, timeouts, content limits, source hashing and safe text extraction.
- Add dry-run first; staging apply requires explicit flag and verifies `agent_hq_staging`.
- Use existing Learning Center source/observation tables and control-plane access.
- No worker prompt integration yet.

Gate 2: disposable PostgreSQL tests, staging-only database guard, RLS/role isolation, prompt-injection fixtures, idempotency and no-paid-call proof.

### Phase 3 — Opportunity and portfolio intelligence
- Add explainable opportunity scoring.
- Add product/service portfolio and pilot records.
- Add evidence-linked market estimates and competitor observations.
- Add B2B discovery handoff using existing contact policy.
- Build weekly and monthly reports.

Gate 3: QA verifies every recommendation has source links, assumptions, missing data and a measurable validation path.

### Phase 4 — Controlled hybrid scheduling
- Add bounded daily watchlist and weekly/monthly report jobs.
- Implement pause/resume, retries, lease recovery and run audit.
- Keep external fetches to approved public sources only.
- Keep paid providers disabled.

Gate 4: soak tests and failure recovery on local/staging only. No deployment.

### Phase 5 — Reviewed knowledge retrieval and pilot
- Add narrowly scoped read capability for approved knowledge.
- Start with one or two research-capable roles, not all 19 at once.
- Run a PPF PROFI pilot across the three balanced commercial pillars.
- Compare opportunity recommendations with actual leads, quotes, jobs and contribution margin.

Gate 5: independent QA/Supervisor PASS and explicit owner approval before any production integration.

## 14. Acceptance criteria

The implementation is not accepted until all applicable criteria pass:

1. Existing Learning Center tables and local JSONL store are reused; no duplicate memory system is created.
2. Global research and Russia/Moscow commercial focus are represented separately.
3. Each observation has source, date, geography, taxonomy, claim class and confidence.
4. Vendor claims, independent research, forecasts and internal actuals are distinguishable.
5. Market estimates with different segment definitions are never silently combined.
6. Opportunity scores are deterministic, explainable, versioned and expose missing inputs.
7. All three commercial pillars are represented and receive balanced reporting.
8. Local import and report generation work offline with zero API/network calls.
9. Scheduled fetching is allowlisted, bounded, rate-limited, idempotent and pausable.
10. Unreviewed knowledge is excluded from agent retrieval.
11. Worker LOGINs receive no direct Learning Center table access.
12. Staging writes reject any database other than `agent_hq_staging`.
13. Paid model/search/provider calls remain disabled and have tests proving the disabled path.
14. No external outreach, publishing, advertising, purchases or supplier commitments occur.
15. Production code, production database, Timeweb configuration and deployment remain untouched.
16. Existing Agent HQ queue, workers, Supervisor, budgets and Learning Center tests remain green.
17. Reports distinguish activity from commercial outcomes and use `insufficient_data` where attribution is missing.
18. Every report and recommendation is reproducible from stored source records and versioned rules.

## 15. Observability and KPIs

### Research quality
- percentage of observations with primary/official source;
- percentage with publication and retrieval dates;
- source freshness and stale-source rate;
- duplicate rate;
- contradiction rate;
- rejected/unsupported claim rate;
- evidence completeness.

### Market intelligence
- new verified technology/product signals;
- validated regulation/supply changes;
- number of distinct market segments and geographies covered;
- forecast changes with documented source/methodology.

### Commercial value
- owner-approved opportunities;
- pilots started/completed;
- qualified B2B conversations;
- quotes issued;
- jobs/contracts won;
- revenue and contribution margin attributable to the initiative;
- time and cost per qualified opportunity.

Do not optimize the team for number of pages crawled, reports generated, leads scraped or emails sent.

## 16. Rollback and stop conditions

- Local mode: pause scheduler and preserve append-only JSONL; no destructive cleanup.
- Staging mode: pause jobs, disable source adapters and retain audit records.
- Schema changes: use a reviewed rollback plan; do not drop learning history as routine rollback.
- Any unexpected production connection, paid provider request, unauthorized source access, external message or unexplained cost is an immediate stop condition.
- If source integrity, legal basis, access terms or attribution is uncertain, quarantine the observation and ask for review.

## 17. Explicit owner approvals still required

This specification does not authorize:
- adding or enabling new worker roles;
- applying migrations to staging or production;
- enabling web search or paid model/provider calls;
- deploying to Timeweb or changing its configuration;
- connecting production data sources;
- sending outreach or publishing content;
- changing prices, product warranties or customer-facing claims.

Each item requires a separate explicit decision.

---

## 18. Implementation handoff checklist

- [ ] Verify parent PR #167 and #168 stack state before coding.
- [ ] Re-read exact branch head; do not assume the branch has not advanced.
- [ ] Audit existing role registry and map capabilities without changing role count.
- [ ] Audit Learning Center scheduler/job processing before introducing another scheduler.
- [ ] Confirm migration numbering and RLS model before proposing SQL.
- [ ] Add no-spend tests before adding any external source adapter.
- [ ] Implement local/offline foundation first.
- [ ] Keep all staging writes behind explicit `--apply` and database-name validation.
- [ ] Keep production and Timeweb untouched.
- [ ] Open a Draft PR with dependency stack clearly stated; do not merge independently.
- [ ] Request owner review at each gate.

**Final rule:** PPF PROFI FUTURE 2030 is a decision-support and learning system. It may discover, compare, score and recommend. The owner retains authority over money, customer promises, external actions, production systems and strategic commitments.
