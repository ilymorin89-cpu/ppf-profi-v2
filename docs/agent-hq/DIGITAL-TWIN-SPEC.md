# PPF PROFI Digital Twin — Technical Specification

**Version:** 1.0  
**Status:** Proposed architecture; documentation only  
**Owner decisions:** manual data entry/import; basic financial model; all PPF PROFI business directions in scope  
**Execution:** local-first; synthetic/manual approved data in phase 1  
**Production / paid APIs:** prohibited in this scope

## 1. Purpose and boundaries

Digital Twin is a structured, versioned model of PPF PROFI's business state. It is a business-data model and scenario calculator, not a second agent memory system, accounting ledger, CRM, or autonomous business operator.

It must extend the existing Agent HQ Learning Center and local learning store without duplicating their source registry, experience records, knowledge approval lifecycle, or scheduler.

The Learning Center answers: what did agents do, observe, learn, and have approved?  
Digital Twin answers: what is the modeled state of the business, what data supports it, and what happens under a stated scenario?

The first version uses manually entered data and explicitly imported files. No live integrations, crawlers, bank connections, marketplace APIs, CRM connections, or paid data providers are included.

## 2. Owner-approved scope

- Business coverage: all PPF PROFI directions from the first model, including automotive PPF/protective films, vinyl/wrap, detailing, architectural/window films and glass work, B2B/partners, and other owner-confirmed services.
- Financial depth: basic revenue, direct costs/COGS, gross profit, operating expenses, and operating result.
- Data ingestion: manual entry and approved CSV/JSON/XLSX/document imports.
- Geography: preserve the existing commercial priority of Russia, especially Moscow and Moscow Region; do not infer availability or legal applicability from global data.
- No production writes, deployments, Timeweb changes, production DB access, paid API calls, automatic outreach, publishing, ad spend, purchases, contracts, or changes to business rules.
- Unknown values remain unknown; they must never be silently replaced by zero or estimates.

## 3. Logical architecture

1. **Business Registry:** stable business identity, directions, regions, goals and constraints.
2. **Product/Service Twin:** service catalog, packages, materials, prices and known cost components.
3. **Customer Segment Twin:** segment-level needs and commercial context. Personal customer data is out of scope for GitHub and must remain local if separately authorized.
4. **Partner Twin:** organizations, public business contacts, qualification, relationship state and actual commercial outcomes.
5. **Operations Twin:** people/skills, equipment, materials, capacity, lead times and constraints, only where supplied/verified.
6. **Marketing Twin:** campaigns, channel spend, inquiries, qualified leads, deals and measured outcomes, only where supplied/verified.
7. **Financial Twin Basic:** revenue, direct costs, gross profit, operating expenses and operating result.
8. **Scenario Engine:** isolated what-if calculations; never overwrites actuals.
9. **Data Validation & Snapshot Manager:** schema checks, provenance, period, versioned snapshots and rollback.

## 4. Canonical entities

### Business
business_id, name, directions[], regions[], goals[], constraints[], status, version.

### Direction
direction_id, name, description, status, source_refs[].

### Product/Service
item_id, direction_id, name, category, unit, price_amount?, currency?, direct_cost_amount?, cost_breakdown?, labor_hours?, material_requirements[], warranty_reference?, valid_from?, valid_to?, status, source_refs[].

### Customer Segment
segment_id, name, needs[], relevant_item_ids[], notes, source_refs[]. This is a segment model, not a personal customer profile.

### Partner
partner_id, organization_name, segment_id, region, official_site?, public_contact_refs[], qualification_status, relationship_status, last_verified_at?, actual_deals[], source_refs[]. Keep personal data and private correspondence out of shared GitHub artifacts.

### Operational Capacity
capacity_id, direction_id, resource_type, quantity?, unit, period, constraints[], source_refs[].

### Marketing Observation
observation_id, channel, period, spend_amount?, currency?, inquiries?, qualified_leads?, deals?, attributed_revenue?, source_refs[].

### Financial Observation
financial_record_id, period_start, period_end, record_type, amount, currency, basis (actual or plan), source_refs[], verification_status.

### Scenario
scenario_id, baseline_snapshot_id, assumptions[], changed_parameters[], calculation_version, results[], limitations[], created_at, created_by. Scenario outputs must be marked simulation, never actual.

## 5. Data provenance and quality

Every imported or manually entered business fact must carry:
- stable record ID;
- source/reference or explicit owner_input source type;
- observation/capture date;
- applicable business period;
- currency and unit where relevant;
- author/import batch;
- verification status;
- version;
- notes/limitations.

Statuses:
- draft: entered but not reviewed;
- observed: captured from a source, not yet checked;
- verified: checked against its cited/declared source;
- approved: permitted for use in the active business model;
- stale: requires revalidation;
- deprecated: superseded, retained for audit.

Missing data is null or explicitly unknown; numeric zero means a confirmed zero. Do not mix actuals, plans, estimates and scenario outputs.

## 6. Financial Twin Basic

Required metrics:
- Revenue = sum of approved revenue records for the selected period.
- Direct costs / COGS = sum of approved direct-cost records for the selected period.
- Gross profit = revenue minus direct costs.
- Operating expenses = sum of approved operating-expense records for the selected period.
- Operating result = gross profit minus operating expenses.

Every report must show period, currency, included records, formulas, data completeness and missing categories. Do not claim net profit, cash flow, tax liability, CAC, LTV, ROI or contribution margin unless the required accounting definitions and source data are explicitly supplied and approved. Avoid double-counting invoices, payments and sales records.

## 7. Scenario Engine

Initial scenarios may model:
- order-volume change;
- price change;
- direct-cost change;
- operating-expense change;
- partner-count or conversion assumptions;
- capacity constraints, only if capacity data exists.

Each scenario must preserve its baseline snapshot and list every assumption. Outputs are estimates, not facts. If a necessary input is missing, return insufficient_data or a bounded range with explicit assumptions; do not invent a point estimate.

Scenario execution is read-only against actual business data. It writes only a separate scenario result.

## 8. Agent access

The eight local roles may receive role-scoped projections:
- ceo_controller: approved high-level business model and scenarios;
- marketing_growth: marketing observations and customer segments;
- sales_crm: partner/customer segment and service catalog context;
- b2b_partnerships: partner and service context;
- product_strategy: products/services and operational constraints;
- finance_analytics: approved financial observations and formulas;
- seo_growth: public service catalog and approved market-facing descriptions;
- developer_qa: schemas, validation rules and test fixtures.

This local eight-role system is distinct from the hosted Agent HQ 19-role registry. Do not map the two role registries by position or assume that a hosted role curriculum updates local agents.

All agent access is read-only in v1. Agents may propose corrections or new records, but cannot activate them.

## 9. Storage and integration

Use lightweight local JSON/JSONL files and versioned schemas in the local project after its current source state is audited. Do not add a database server, vector database, local LLM, or new cloud service for v1.

Digital Twin is not the Learning Center:
- Learning Center retains observations, experience, approved knowledge, lessons and evaluation runs.
- Digital Twin stores business entities, measured business observations and scenario snapshots.
- Link them using stable IDs and provenance references; do not copy raw memory into business records.

## 10. Acceptance criteria

1. All business directions can be represented without inventing operational facts.
2. Manual JSON/CSV import validates required fields, types, units, currencies and duplicate IDs.
3. Unknown values remain unknown; zero is not used as a substitute.
4. Financial totals can be reproduced from included source records.
5. Actuals, plans and scenarios remain separate.
6. Scenario calculations do not mutate actual business records.
7. Each record has provenance and period metadata.
8. Role-scoped read projections do not expose restricted data.
9. No paid API, external integration, production access or external action occurs.
10. Export, backup and rollback are tested before any local installation.

## 11. Non-goals

No automatic business control, price changes, quote sending, outreach, advertising, purchasing, hiring, supplier commitments, legal/accounting determinations, live data connectors, or model fine-tuning.
