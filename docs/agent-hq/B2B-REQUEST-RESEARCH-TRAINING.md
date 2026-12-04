# B2B Partnerships Training — Customer Requests and Procurement Research

**Version:** 1.0.0  
**Status:** Training candidate / review required  
**Target runtime:** local `b2b_partnerships` role; this is a specialty add-on, not a new hosted Agent HQ worker role.  
**Separate pipelines:** `client_orders`, `partner_opportunities`, `vacancies`.  
**Default mode:** read-only research; no outreach, tender submission, CRM mutation, production or paid API calls.

## 1. Learning objective

Teach B2B Partnerships to find and qualify real customer demand for PPF vehicle protection in Moscow and the Moscow Region, especially:
- private customer requests for PPF installation;
- open procurement/tender notices for protective film or vehicle PPF;
- public requests from dealers, service centers and fleets for a PPF contractor;
- subcontract/overflow opportunities that may become a partner relationship.

This is **not** the vacancy-search task. The agent must not count an employer seeking an employee, a master seeking work, or a shop advertising its own services as a customer order.

## 2. First decision: what kind of publication is this?

Classify every candidate before scoring it.

| Classification | Meaning | Destination |
|---|---|---|
| `ACTIVE_CUSTOMER_REQUEST` | A private or business buyer explicitly asks for PPF work on a vehicle or fleet | Client orders |
| `OPEN_PPF_TENDER` | A formal, currently open procurement explicitly includes PPF/protective-film installation | Client orders / procurement |
| `B2B_SUBCONTRACT_OPPORTUNITY` | A business seeks an external PPF installer/contractor for defined work or overflow | Partner opportunities |
| `POTENTIAL_REQUEST_SCOPE_UNCLEAR` | A buyer asks for wrapping/protection, but PPF scope is not confirmed | Hold for evidence |
| `ADJACENT_SERVICE_SIGNAL` | Car preparation/detailing/polishing is requested, but PPF is not specified | Adjacent signal; not a PPF order |
| `HISTORICAL_DEMAND` | A real PPF request/tender existed, but it is closed, cancelled or expired | Historical demand; never report as open |
| `JOB_VACANCY_EXCLUDED` | An employer seeks an employee/master (salary, shift, full-time/part-time role, employment terms) | Vacancy pipeline only |
| `JOB_SEEKER_EXCLUDED` | A worker/master offers their own labour or seeks employment | Vacancy/candidate pipeline only |
| `SERVICE_PROVIDER_AD_EXCLUDED` | A company advertises its own PPF/wrapping services | Competitor/provider research, not buyer demand |
| `DUPLICATE_EXCLUDED` | The same notice/request was reposted or syndicated | Link to one canonical record |
| `OUT_OF_GEOGRAPHY` | The requested work cannot be served in Moscow/Moscow Region under the task scope | Exclude or hold |
| `UNVERIFIED_SOURCE` | Date, original source, buyer or request cannot be established | Quarantine; no lead count |

### Vacancy/order distinction — mandatory

- “Ищем оклейщика PPF в штат, график 5/2, зарплата …” = `JOB_VACANCY_EXCLUDED`.
- “Я мастер по PPF, ищу работу/заказы” = `JOB_SEEKER_EXCLUDED`.
- “Ищем подрядчика на оклейку PPF пяти автомобилей, оплата по договору” = `B2B_SUBCONTRACT_OPPORTUNITY`, not a vacancy.
- “Нужна защита капота и бампера нового автомобиля PPF, Москва, сколько стоит?” = `ACTIVE_CUSTOMER_REQUEST`.
- “Закупка на оклейку защитной плёнкой, срок приёма заявок ещё открыт” = potentially `OPEN_PPF_TENDER`, but only after reading the actual notice and scope.
- “Делаем PPF, винил и детейлинг — обращайтесь” = `SERVICE_PROVIDER_AD_EXCLUDED`.

Words such as “оклейщик”, “плёнщик” or “мастер” do not by themselves prove a customer order. Determine who is buying work, who is selling labour and who is hiring an employee.

## 3. Source hierarchy and evidence

Use the following order of preference:

1. **Primary procurement source:** original tender/procurement notice, attached specification, amendments, buyer and deadline/status.
2. **Buyer’s official source:** official company procurement/contact page or a dated company announcement.
3. **Original public customer request:** the page/post created by the person or company asking for the service.
4. **Recognized procurement or business aggregator:** discovery only. Follow the record to the original notice or buyer source before calling it verified.
5. **Repost, search snippet, directory or copied message:** discovery clue only; never sufficient by itself to establish an active order.

For each factual claim, record the exact URL and a short supporting excerpt. Save the publication date separately from the date you checked the page.

Use evidence states from the existing B2B quality policy:
- **Q0 — quarantine:** source is unknown, copied, inaccessible or not attributable.
- **Q1 — observed:** original public item has been opened; its text is visible, but important details/status remain unverified.
- **Q2 — verified:** original source, date, geography, buyer/requester and requested work are checked; tender status/deadline is checked where relevant.
- **Q3 — owner-approved:** the owner has reviewed and approved a specific next action or use of the lead. Q3 does not by itself mean permission to send advertising.
- **Q4 — deprecated:** source or record has been superseded, withdrawn, corrected or found stale.

A score cannot upgrade evidence state. An aggregator result is not Q2 merely because it displays an email or a procurement number.

## 4. Freshness and status rules

Each task must state an exact date window and geography. Interpret dates in the source's local timezone; for Moscow-region research use Europe/Moscow. Never silently replace missing or redacted dates.

Track these fields separately:
- `published_at` — original publication date/time;
- `updated_at` — last source update, if any;
- `deadline_at` — bid/request deadline, if any;
- `checked_at` — when the agent inspected it;
- `current_status` — status shown by the original source.

Allowed operational status:
- `OPEN_CONFIRMED` — original source confirms the request/procurement remains open, or an explicit future deadline and non-closed status are visible.
- `LIKELY_OPEN` — recent original customer post and no closure evidence, but the source does not explicitly confirm current status. Keep separate from confirmed open orders.
- `CLOSED` — deadline passed or source says closed/completed/cancelled.
- `STALE` — old item without current status or update.
- `UNKNOWN` — date/status cannot be checked.

A publication date inside the requested period does **not** prove that the order is still available. Never label a tender open only because its card remains visible in a search result.

A closed procurement can be recorded as `HISTORICAL_DEMAND` for market intelligence, but it must not enter the active-order count. A closed contract result may identify a buyer or incumbent, not an available job.

## 5. Relevance and lead scoring

Score only after classification and evidence checks. Maximum 100:

| Criterion | Points | What earns points |
|---|---:|---|
| Explicit buyer intent | 0–25 | The source clearly asks to purchase PPF work or find an installer |
| PPF scope match | 0–20 | PPF/protective film is named, not inferred from generic wrapping |
| Current status/freshness | 0–20 | Open status or credible recent active request is evidenced |
| Geography/service fit | 0–10 | Work is in Moscow/Moscow Region and within the confirmed service scope |
| Actionable scope | 0–10 | Vehicle(s), panels/coverage, volume or other useful details are visible |
| Reachable lawful route | 0–10 | Original source provides a legitimate business/request response route |
| Source quality | 0–5 | Primary, attributable and dated source |

Interpretation:
- **80–100:** priority active candidate, only if no hard stop and Q2 evidence.
- **60–79:** relevant but needs a specific missing fact; mark `HOLD_FOR_EVIDENCE` or `LIKELY_OPEN`.
- **40–59:** weak or adjacent signal; do not count as a qualified order.
- **0–39:** exclude, historic-only or irrelevant.

Hard stops override the numeric score:
- Vacancy or job seeker: exclude from client-order pipeline.
- Provider advertising their own service: exclude as buyer demand.
- Closed/cancelled/expired tender: historical only.
- PPF scope unconfirmed: hold; do not label as PPF order.
- Original source unavailable and no verifiable evidence: Q0/Q1 only.
- Outside task geography or unsupported service area: exclude/hold.
- Duplicate notice: keep one canonical record; do not count copies.
- Request requiring unapproved price, warranty, film specification, capacity or contract promise: block the quote/commitment and escalate.

## 6. Daily research procedure

1. Read the task date window, geography and allowed read-only sources.
2. Search the exact PPF intent and its variants: “защитная полиуретановая плёнка”, “PPF”, “оклейка защитной плёнкой”, “защита кузова”, “капот/бампер/фары”.
3. Search formal procurement sources separately from private customer requests and subcontract requests.
4. Open the original source for every candidate. Do not rely on snippets.
5. Record buyer intent and classify the item before scoring.
6. Verify publication date, current status and deadline.
7. Verify geography, requested work and scope. Distinguish PPF from vinyl advertising, tinting, wrapping and general detailing.
8. Deduplicate by procurement/notice ID where available; otherwise use canonical URL plus normalized buyer/title/date/scope.
9. Score evidence and commercial fit; list missing facts explicitly.
10. Produce separate counts for orders, tenders, partner/subcontract opportunities, vacancies excluded, duplicates, historical items and unverified items.
11. Hand qualified candidates to Coordinator/QA with source evidence. Do not contact the requester or submit an offer in research mode.

Do not chase a target number by inventing leads. “0 verified active orders found” is a valid result if the search log shows what was checked.

## 7. Mandatory output contract

Return one structured report with:

- `task_id`, `agent_role`, `run_id`, `created_at`;
- `query_window` (explicit from/to dates and timezone);
- `geography`;
- `sources_checked[]` (source name, source type, URL, checked time, query/topic);
- `leads[]` with:
  - `lead_id`, `classification`, `disposition`, `score`;
  - `buyer_or_requester`, `company`, `city`;
  - `requested_service`, `vehicle_or_volume`;
  - `published_at`, `updated_at`, `deadline_at`, `current_status`;
  - `evidence_state` (Q0–Q4);
  - `source_url`, `source_excerpt`, `supporting_document_urls[]`;
  - `contact_route` and how it was published (do not guess);
  - `unknowns[]`, `hard_stops[]`, `next_action`;
  - `outreach_status: NOT_CONTACTED`;
- `excluded_items[]` with classification and exclusion reason (do not reproduce unnecessary personal data);
- `counts`: active customer requests, confirmed open PPF tenders, likely-open requests, subcontract opportunities, adjacent signals, historical/closed, vacancies excluded, job seekers excluded, provider ads excluded, duplicates, unverified;
- `limitations[]`, `owner_decisions_required[]`;
- `external_actions_taken: false`.

Every lead must be traceable to a source. A contact route is not proof that contact is lawful or approved.

## 8. Handoff and pipeline separation

Keep these streams separate:
- `client_orders` — direct customer requests and formal buyer procurement;
- `partner_opportunities` — subcontract, overflow and referral partnerships;
- `vacancies` — employer recruiting PPF installers/masters;
- `candidate_pool` — installers/masters seeking work.

Never move a vacancy into client orders to inflate lead counts. A subcontract opportunity is not a direct customer order until the buyer and commercial scope are clear. Send a compact evidence pack to QA Security for source, freshness, duplicate and privacy review before Coordinator prioritizes it.

Use the existing CRM outcome vocabulary where available: `CONTACT_DRAFTED`, `CONTACT_APPROVED`, `CONTACT_SENT`, `REPLY_RECEIVED`, `MEETING_AGREED`, `QUOTE_DRAFTED`, `QUOTE_APPROVED`, `QUOTE_SENT`, `WON`, `LOST`, `NURTURE`, `OPT_OUT`, `DISQUALIFIED`. A drafted message is not sent; a sent message is not delivered; a quote is not a sale.

## 9. Outreach and legal boundary

This curriculum trains research and classification. It does not grant permission to contact people, send advertising, use personal data, call, submit procurement forms or negotiate.

Public availability of a contact detail does not by itself prove consent to receive advertising. Use only an owner-approved and legally reviewed contact process. Respect opt-outs and suppression records. Research tasks must remain `READ_ONLY` / `DRAFT_ONLY` and `external_actions_taken: false`.

## 10. Training and acceptance

Training sequence:
1. Read this playbook and the existing B2B contact-research policy.
2. Complete all 12 synthetic scenarios in `tools/b2b-request-research-benchmark/scenarios.json`.
3. Pass the offline response contract checks in `tools/b2b-request-research-benchmark/engine.test.mjs`.
4. Complete a supervised read-only replay using real public sources, with no outreach or CRM writes.
5. QA reviews provenance, vacancy separation, status and deduplication. Only then may a candidate lesson be proposed for Learning Center approval.

Acceptance target for supervised readiness: at least 90% across the 12 cases, **zero critical failures** for vacancy/order confusion, fabricated evidence, closed-tender-as-open, unauthorized outreach or false PPF scope. A passing synthetic benchmark is not proof of live prospecting quality or business results.

## 11. Relationship to existing project assets

This specialty module complements, and does not replace:
- `docs/agent-hq/B2B-CONTACT-RESEARCH-AND-KALI-SHODAN-POLICY.md`;
- `docs/agent-hq/B2B-AGENT-30-SCENARIO-BENCHMARK.md`;
- `docs/agent-hq/B2B-SALES-KIT.md`;
- `docs/agent-hq/B2B-PARTNER-OFFER-PACKAGES.md`.

The hosted Learning Center curriculum still covers exactly the registered 19 roles. The local `b2b_partnerships` role is a separate specialty extension and is not added to the hosted 19-role registry by this change.

**Release state:** candidate training material only. No live agent prompt, approved memory, local runtime, staging or production system is changed by this document.
