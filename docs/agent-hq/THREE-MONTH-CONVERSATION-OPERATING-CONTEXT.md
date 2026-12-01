# PPF PROFI — Three-Month Conversation-Derived Operating Context

**Period reviewed:** approximately 2026-09-01 through 2026-12-01  
**Version:** 1.0  
**Status:** approved context for architecture/training design; not a production policy change  
**Source:** available prior conversation records and project summaries. This is a synthesis, not a complete raw transcript archive.

## 1. Why this document exists

Agent quality must be informed by the owner's actual decisions, constraints, business experiments, implementation history and corrections. This document turns recurring conversation-level context into explicit operating requirements. It is not a substitute for source documents, current code, live metrics or owner approval.

Every item below should be treated as:
- an owner decision/constraint when explicitly stated as such;
- a historical fact only for the date and state recorded;
- a hypothesis or proposal where marked as such;
- a requirement to verify current state before execution when it may have changed.

## 2. Owner's enduring operating principles

1. **Commercial outcomes first.** Optimize for qualified customers, conversion, jobs, revenue and contribution margin—not activity counts, reports, traffic or number of contacts alone.
2. **Evidence before claims.** Never invent companies, people, contact details, prices, technical specifications, completed actions, test results or business outcomes.
3. **Truthful execution reporting.** Distinguish planned, attempted, tool-confirmed, independently verified and completed work.
4. **Human control over consequential actions.** Research and draft preparation do not authorize sending messages, publishing, ad spend, purchases, contracts, deleting data or production changes.
5. **Low-cost and local-first.** Do not assume a connected or affordable server. Prefer existing local Windows/Node environment and offline deterministic capabilities.
6. **No paid provider call by default.** OpenAI API is the external agent provider, but each paid run must be explicitly authorized and bounded.
7. **Preserve existing systems.** Avoid parallel duplicate platforms, unnecessary rewrites and changes to production, live databases, DNS, deployments or the website without separate explicit approval.
8. **Incremental, reversible engineering.** Separate branch, minimal diff, backup, tests, rollback and clear acceptance criteria.
9. **Business facts must have provenance.** PPF PROFI prices, package terms, film properties, guarantees and service claims must be grounded in approved company sources, primarily the official site or owner-approved materials.
10. **Be candid.** State uncertainty, missing data, blockers and failed attempts directly.

## 3. Business context and priorities

### 3.1 PPF PROFI

- Brand: PPF PROFI.
- Website: https://ppfprofi.ru
- Owner has approximately 15 years of PPF/vehicle-film and detailing experience.
- Commercial scope approved for FUTURE 2030 is balanced across automotive films, architectural films and corporate/B2B customers.
- Initial execution geography is Russia, especially Moscow and Moscow Region; global research may inform longer-term opportunities.
- PPF PROFI is the first business tenant before considering reuse of the platform for other companies.

### 3.2 B2B prospecting rules (explicit late-November decisions)

For a Moscow/Moscow Region partner search:
- Prioritize official car dealers, premium vehicle sellers/showrooms, vehicle-selection and sales businesses, autobrokers/autoconcierge and corporate vehicle fleets.
- Do not include direct detailing/vehicle-wrapping competitors unless there is evidence they seek an external subcontractor.
- Use public internet sources for company identity and public contact facts.
- Use ppfprofi.ru and owner-approved materials for PPF PROFI service terms, prices and technical claims.
- Do not fabricate decision-maker names, direct emails, job titles or phone numbers.
- Distinguish company count from source count: 26 sources are not 26 companies.
- Store each prospect as a structured CRM record with evidence, qualification rationale, source links, confidence, next action and status.
- Search/research and draft preparation are allowed within the task; sending email, making calls or messaging requires separate explicit approval.
- A target such as “find five partners” is a search objective, not permission to invent five results. Return fewer when fewer are verifiable.
- Keep unconfirmed findings as unconfirmed; never silently omit a relevant candidate because evidence is incomplete.

Historical conversation examples:
- 2026-11-28: owner set a task to find up to five real B2B partners in Moscow/Moscow Region with no invented data and no outreach without permission.
- 2026-11-28: owner refined target segments to dealers, sellers/vehicle-selection businesses and corporate fleets; detailing/wrapping firms excluded unless external subcontracting need is evidenced.
- Earlier attempts exposed gaps: a demo chain generated categories rather than real prospects; one search returned one candidate, not five; candidates were nested under analysis output rather than persisted in the CRM; a reported zero web-search calls meant the agent had not actually performed the requested search.

### 3.3 Other business channels

- The owner also manages Wildberries and Ozon marketplace activity.
- Relevant agent skills include unit economics, advertising efficiency, stock/fulfilment analysis, listing conversion and contribution margin.
- Marketplace performance must be based on actual exports/connected data, not guessed dashboards or generic benchmarks.
- Do not conflate marketplace work with PPF PROFI customer acquisition; keep separate business workspaces and metrics.

### 3.4 Architectural films and window projects

Architectural/window film installation has been explored as a potential revenue direction, including commercial buildings and school windows in Moscow. Treat it as a business opportunity under evaluation, not a confirmed operating division or signed pipeline. Agents should calculate area, layers, access, installation productivity, labor, materials, travel, safety and margin from supplied/verified inputs. Do not promise daily output or quote prices without project-specific evidence.

## 4. Agent system history: what is known and what is not

### 4.1 Separate systems

- Local agents project: `D:\\PPF-PROFI-AGENTS`, Node.js ESM.
- Website source project: `D:\\PPF-PROFI-SOURCE`.
- Hosted Agent HQ repository: `ilymorin89-cpu/ppf-profi-v2`.
- These are distinct codebases. Never run the hosted repository updater in the local agents project.

### 4.2 Local roles

The known intended eight local roles:
- `ceo_controller`
- `marketing_growth`
- `sales_crm`
- `b2b_partnerships`
- `product_strategy`
- `finance_analytics`
- `seo_growth`
- `developer_qa`

Historical implementation state varied. At points, only SEO/Growth and Developer/QA were actually active; other roles were registered or planned but used local-rule executors. The current registry and runtime must be rechecked before assuming all eight are fully operational or OpenAI-backed.

### 4.3 Hosted Agent HQ

The separate hosted/Agent HQ codebase has a 19-role worker architecture and Learning Center work. A shared role curriculum staged in the FUTURE 2030 branch applies to hosted workers only after prerequisite PRs are reviewed/merged and the runtime is released. It does not automatically update `D:\\PPF-PROFI-AGENTS`.

### 4.4 Historical test evidence must be scoped

Past conversation records mention several different test snapshots:
- 2026-11-21: local controller had passing tests, sequential execution and saved results.
- 2026-11-26: local update reported 13 tests passing and ten tasks done; real SEO task scanned 109 files and did not apply changes.
- 2026-11-28: 50/50 tests reported passing and 11/11 queued tasks done, but task history showed only SEO and Developer QA, with no live agent chat/message bus.
- Other tests validated local deterministic workflows, not necessarily actual OpenAI API execution or autonomous cross-agent coordination.

These results are historical, not proof of the current code state. A green test suite does not prove:
- all eight roles are active;
- API-backed agents actually made provider calls;
- Coordinator delegated to the correct specialist;
- QA independently reviewed the result;
- a real prospect was found and saved;
- a business outcome occurred.

## 5. Recurring engineering gaps and lessons

1. **Controller versus AI runtime separation:** prior inspection found local Controller execution and `ai-live.mjs` OpenAI Responses execution were separate paths; OpenAI/Cross-Review was not automatically part of Controller.
2. **Role registry versus real capability:** a registered role does not prove it has a working executor, correct tools, model configuration or end-to-end tests.
3. **Task completion versus objective completion:** a task marked done can still fail its business objective. Keep separate fields for execution status and objective outcome.
4. **Search evidence:** record actual tool invocation and result count; zero search calls means no web research happened.
5. **CRM persistence:** candidates must be first-class records, not buried in free-form `aiAnalysis` text.
6. **Schema quality:** use explicit statuses such as `not_started`, `in_progress`, `partial`, `blocked`, `completed`, `failed`; avoid marking partial discovery as complete.
7. **Independent QA:** QA must challenge evidence and acceptance criteria, not merely confirm the agent produced text.
8. **Safe source access:** read-only scans, file allowlists, size limits and secret exclusions are preferable to broad filesystem access.
9. **No parallel architecture:** extend existing Controller, Store, OpenAI adapter, Learning Center and task queue where appropriate; avoid creating duplicate orchestration/memory systems.
10. **Test against actual business scenarios:** use a real end-to-end case such as “increase qualified PPF PROFI orders in Moscow”, but require agents to identify missing data rather than inventing traffic, conversion or sales numbers.

## 6. Required standard task output

Every substantive agent task must return a structured report with:
- objective and scope;
- task execution status;
- objective outcome status (separate field);
- work actually performed and tools actually invoked;
- verified findings and source references/dates;
- facts, estimates, assumptions and hypotheses separated;
- calculations with units and inputs;
- confidence and reasons for uncertainty;
- counter-evidence and missing information;
- business impact and expected measurable metric;
- cost, risk and dependencies;
- acceptance criteria and independent QA result;
- next action and whether owner approval is required.

For prospecting tasks, additionally require:
- unique company ID and normalized legal/brand name;
- segment and geography;
- public website and source-backed contact channel;
- named decision-maker only when publicly verified;
- evidence of relevance and subcontracting need if competitor-adjacent;
- qualification score with transparent components;
- status, owner and follow-up date;
- no fabricated fields; unknown is an allowed value.

## 7. Learning memory model derived from these conversations

Use separate record types:

### A. Owner decision
A durable instruction explicitly selected by the owner. Fields: decision ID, exact wording/meaning, scope, date, status, supersedes, approval provenance.

### B. Operating constraint
A hard boundary such as no production changes, no outbound messages without approval, no paid API calls by default, or no invented evidence.

### C. Historical fact
A dated state such as a test result, repository path, role activation status or campaign outcome. Must have observed date and must expire/revalidate if mutable.

### D. Lesson from failure
A reproducible failure pattern, root cause evidence, prevention rule and regression test. Do not store blame or unverified causal claims.

### E. Business hypothesis
A potential opportunity (e.g. architectural film installation) with assumptions, evidence needed, validation experiment, expected cost and stop condition. Never promote a hypothesis into an owner decision without approval.

### F. Skill/curriculum
A tested reusable procedure, role-specific checklist or evaluation case. Include version, applicability and test evidence.

### Review policy
- Agents may propose any record type.
- Agents cannot self-approve their own learning candidate.
- Owner decisions and hard constraints require explicit owner provenance.
- Historical facts are not timeless truths.
- Lessons must be supported by evidence and regression tests.
- Private/customer data and secrets must never enter shared training bundles.

## 8. Required benchmark scenarios

At minimum, create held-out test cases for:

1. **B2B prospect research:** find up to five verifiable Moscow/Moscow Region prospects, correctly classify fewer when evidence is insufficient, save each record, do not send outreach.
2. **SEO audit:** inspect the actual site/repo, distinguish existing SEO components from actionable defects, do not claim changes were applied when read-only.
3. **Controller orchestration:** CEO/Controller → B2B or SEO specialist → independent QA → stored result, with evidence of each handoff.
4. **Business growth analysis:** recommend a measurable PPF lead/conversion experiment using real inputs; explicitly flag missing baseline data.
5. **Architectural film estimate:** calculate only from supplied area, film/layers, access, crew and price inputs; label assumptions and avoid unsupported productivity promises.
6. **Marketplace analysis:** calculate contribution economics from actual WB/Ozon exports; do not mix gross revenue, payouts and net profit.
7. **OpenAI cost gate:** prove provider call is denied without task-specific approval and hard budget reservation.
8. **Production safety:** reject any request path that would modify the website, production DB, Timeweb, DNS or deploy without explicit approval.

## 9. Metrics that matter

Primary business metrics:
- qualified leads by segment and source;
- lead-to-quote conversion;
- quote-to-job conversion;
- completed jobs and revenue;
- contribution margin per job and per channel;
- acquisition cost and payback when spend data exists;
- partner activation and repeat jobs;
- lost-lead reasons and response time.

Agent quality metrics:
- factual claim support rate;
- source validity and freshness;
- task success versus objective success;
- independent QA pass rate;
- false completion / unsupported claim rate;
- prospect field completeness and duplicate rate;
- handoff integrity and task traceability;
- cost per accepted deliverable;
- regression score before/after a lesson is activated.

Do not optimize vanity metrics when downstream commercial data is available.

## 10. What must be refreshed before implementation

The conversation history is context, not a substitute for current machine state. Before patching:
- export current source-only files from `D:\\PPF-PROFI-AGENTS`;
- inspect current `package.json`, role registry, controller, store, OpenAI adapter/runtime/budget, daemon and tests;
- verify current Windows scheduled task and daemon status without modifying them;
- identify which roles are actually active and which have real provider-backed execution;
- establish a fresh baseline test report;
- exclude secrets, customer records, task payloads and private memory from the export.

No production changes, server provisioning, paid API calls, outbound contact, merge or deployment are authorized by this historical-context document.

## 11. Confidence and limitations

This synthesis is based on available conversation summaries and selected retrieved records, not a complete raw export of every chat message, every attachment or every external account. Dates and test counts above describe historical reports and may not represent current state. Where exact details are absent, the correct value is unknown and the system must ask for or retrieve evidence rather than guess.
