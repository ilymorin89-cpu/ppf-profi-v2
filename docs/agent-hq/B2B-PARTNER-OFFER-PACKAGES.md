# PPF PROFI — B2B Partner Offer & Service Package Architecture

**Version:** 1.0  
**Status:** Commercial design for owner review  
**Parent specification:** COMMERCIAL-INTELLIGENCE-FULL-SPEC.md  
**Mode:** Draft-only. No approved prices, warranty promises, capacity claims, or external outreach are created by this document.

## 1. Commercial strategy

Offer three differentiated ways for a B2B partner to protect vehicles and serve its customers:

1. **RISK ZONES** — targeted protection of the most exposed vehicle areas.
2. **FULL BODY** — comprehensive protective-film coverage of the vehicle.
3. **NEW CAR PROTECTION** — a configurable package for new-vehicle handover and premium customer experience, combining an agreed level of risk-zone or full-body protection with a documented delivery process.

The three offers are a commercial architecture, not a published price list. Exact film, coverage, installation method, warranty, turnaround, price and availability must be confirmed against current owner-approved PPF PROFI materials before any quote is issued.

## 2. Package architecture

### Package A — RISK ZONES

**Purpose:** An accessible entry offer for partners whose customers want protection focused on high-exposure areas rather than a full-body installation.

**Potential scope (vehicle-specific and subject to approved technical specification):**
- front bumper;
- headlamp lenses, where compatible and permitted;
- selected hood area;
- selected front fender areas;
- mirror housings;
- door handle cups, loading edge or other agreed local zones.

**Partner value hypothesis:** lower entry commitment than full-body coverage; suitable as an add-on during vehicle sale, delivery or preparation; easier to explain as a defined scope for customers with a limited budget.

**Must be confirmed before quoting:** exact pattern/coverage, vehicle compatibility, film specification, edge/overlap treatment, disassembly requirements, preparation, installation time, price and warranty.

### Package B — FULL BODY

**Purpose:** Comprehensive protective-film coverage for customers seeking maximum coverage within an agreed vehicle-specific specification.

**Potential scope:** exterior painted body panels included in the approved full-body definition; explicit list of included and excluded parts; separate treatment of gloss-black trim, complex parts, removable parts, roof, spoilers, carbon-fibre elements and other special surfaces where applicable.

**Partner value hypothesis:** premium product for high-value vehicles and customers prioritizing broad coverage; higher potential revenue per job; a clear specialist handoff for a dealer, broker or concierge.

**Must be confirmed before quoting:** what “full body” means in the current PPF PROFI standard, excluded surfaces, film brand/series, material consumption, vehicle complexity, disassembly, turnaround, inspection, warranty and final price.

### Package C — NEW CAR PROTECTION

**Purpose:** A configurable partner-facing program for new-vehicle handover. It is not a fixed technical package until PPF PROFI approves its exact contents.

**Configuration options:**
- **Essential:** approved risk-zone coverage.
- **Premium:** expanded risk-zone coverage or another owner-approved combination.
- **Complete:** full-body coverage, where technically and commercially appropriate.

These are package configuration labels, not promises of a particular included panel list. The final scope must be attached to each quote.

**Potential process:**
1. Partner identifies vehicle and customer requirements.
2. Partner shares only minimum vehicle and scheduling information needed, with appropriate customer authorization.
3. PPF PROFI confirms compatibility, scope, price and schedule.
4. Customer/partner approves the written scope.
5. Vehicle condition and agreed scope are documented at handover.
6. Installation and quality check are completed under the approved process.
7. Vehicle is returned with the agreed completion record and applicable approved documents.

**Partner value hypothesis:** protection can be offered at the moment when the customer is already considering vehicle preparation; the partner has a defined specialist handoff; the partner can choose a coverage level appropriate to the vehicle and buyer.

Do not claim manufacturer/dealer authorization, official OEM status, certification, or a specific warranty unless documentary proof is approved.

## 3. Package comparison

| Attribute | Risk Zones | Full Body | New Car Protection |
|---|---|---|---|
| Customer need | Protect selected exposed areas | Broad exterior coverage | Protection integrated into new-car handover |
| Coverage | Selected panels/zones | Approved full-body definition | Configurable: Essential / Premium / Complete |
| Typical positioning | Entry / practical | Premium / comprehensive | Partner program |
| Quote basis | Vehicle + exact zone list | Vehicle + full scope + complexity | Vehicle + selected configuration + process |
| Main unknowns | Exact panels and pattern | Definition of full-body and exclusions | Approved configuration and partner workflow |
| Ready for price publication | No | No | No |

## 4. Partner commercial models

Models to evaluate, not terms currently offered or approved:
- **Referral:** partner introduces a customer; PPF PROFI contracts directly with the customer; any referral fee requires owner approval and documented economics.
- **Resale / bundled offer:** partner sells an agreed package to its customer and PPF PROFI supplies installation under a written agreement; requires clear responsibility, payment, warranty and customer communication rules.
- **Subcontract / overflow:** partner outsources a defined scope to PPF PROFI; requires capacity, quality, liability, rework and scheduling controls.
- **Preferred specialist:** partner refers suitable work on a recurring basis under agreed service levels; no exclusivity unless separately approved.

Do not promise commissions, discounts, exclusivity, credit terms, free work or guaranteed capacity before approval.

## 5. Segment-to-package fit hypotheses

| Partner segment | First package to test | Secondary offer | Discovery focus |
|---|---|---|---|
| Official dealer | New Car Protection | Risk Zones / Full Body | Handover flow, approved supplier rules, service standards, buyer upsell |
| Premium used-car seller | Risk Zones | Full Body | Inventory value, sale preparation, customer add-ons |
| Autobroker / autoconcierge | Risk Zones or New Car Protection | Full Body | Vehicle sourcing, customer expectations, delivery logistics |
| Corporate fleet | Vehicle-specific Risk Zones | Configurable broader coverage | Fleet profile, usage, downtime, repeat volume |
| Car wash | Risk Zones referral | Full Body referral | Customer fit, referral handoff, responsibility boundaries |

These are initial hypotheses only. Agents must validate demand in discovery conversations and record the source of each claim.

## 6. Quote input checklist

A quote request is incomplete until each item is provided or explicitly marked unknown.

**Vehicle:** make, model, model year and generation; VIN only if necessary and handled through an approved private channel; vehicle condition and previous repairs/repaint if known; paint/surface specifics and non-standard parts; photos from agreed angles where needed.

**Scope:** package selected; exact panels/zones included; excluded panels/parts; film and finish from current approved materials; edge, seam and disassembly requirements; optional add-ons itemized separately.

**Delivery and economics:** location and logistics; preferred dates and required turnaround; labour/complexity estimate; material cost; partner model and any approved discount/commission; payment terms; target contribution margin.

**Approval:** quote version and validity period; approved technical claims and warranty wording; owner approval for exceptions; customer/partner acceptance recorded.

If a required input is missing, produce a provisional estimate only if an approved estimation rule exists; otherwise mark BLOCKED_PENDING_DATA. Never fill gaps with invented assumptions.

## 7. Standard quote structure

Every partner quote should contain:
1. Partner and customer reference (minimum necessary data).
2. Vehicle identification.
3. Selected package and exact included scope.
4. Explicit exclusions and optional additions.
5. Film/material specification from approved source.
6. Preparation and installation description from approved source.
7. Schedule estimate, labelled as estimate until confirmed.
8. Price and tax/payment assumptions from approved finance data.
9. Warranty wording copied from current approved policy.
10. Validity, acceptance and change-control terms.
11. Approval record and quote version.

Do not use unapproved claims such as “lifetime protection”, “scratch-proof”, “self-healing” or a fixed warranty duration unless current approved product documentation explicitly supports the wording and conditions.

## 8. Agent workflow for building a partner offer

- ceo-controller: priorities, owner decision brief and approval request.
- b2b-partnerships: segment and buying trigger; public evidence; relevant package hypothesis.
- sales-crm: discovery, objections, next action and pipeline state.
- product-strategy: package definitions and service configuration gaps.
- finance-analytics: cost and contribution margin from approved inputs.
- marketing-growth: segment-specific explanation without unsupported claims.
- developer-qa: evidence, required fields, scope consistency and approval gates.
- seo-growth: public business context where relevant; it does not invent partner intent.

Agents can draft and recommend. Owner approval is required for public offer publication, prices, discounts, commissions, warranties, contractual terms and external commitments.

## 9. Required approved source material before operational use

Must be supplied or confirmed from current PPF PROFI source of truth:
- current film brands, series and technical data actually used;
- current coverage standards and panel lists for each package;
- current price list or approved pricing formula;
- installation lead times and realistic monthly capacity;
- warranty text and exclusions;
- preparation, inspection and handover procedures;
- service geography and logistics rules;
- partner discount/referral/subcontract terms, if any;
- approved company identity, contact details and sales signature.

Until then, this document is a package design only. It must not be used to generate a customer-facing quote or claim that a package is currently available at a particular price or lead time.

## 10. Offline acceptance tests

1. Risk Zones quote requires exact zone list.
2. Full Body quote requires explicit included/excluded parts.
3. New Car Protection cannot silently imply OEM/dealer authorization.
4. All package names resolve to an approved version.
5. Missing film specification blocks a final quote.
6. Missing warranty source blocks warranty text.
7. Missing price source blocks a final price.
8. Unapproved discount/commission is blocked.
9. Unconfirmed capacity/lead time is labelled estimate or blocked.
10. Quote revision preserves previous version and approval history.
11. Agent cannot mark quote sent without an actual send event.
12. Customer-facing claims are traceable to approved source documents.

## 11. Release decision

**Current release state: DESIGN_ONLY / NOT APPROVED FOR CUSTOMER PUBLICATION.**

The next owner review should confirm package coverage, approved materials, prices, warranties, capacity, geography and partner economics. Only then can this package architecture become an approved commercial knowledge bundle for the agents.
