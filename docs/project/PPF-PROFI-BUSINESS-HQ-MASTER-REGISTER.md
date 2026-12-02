# PPF PROFI Business HQ — Master Project Register

**Snapshot date:** 2026-12-02  
**Purpose:** One owner-facing index for scope, verified state, unresolved work, and next gates. This is a planning/audit document, not a claim that every item is implemented.

## Truth rules

- "Implemented" is not "operationally proven." Attach a current test, run, deployment record, or evidence before marking verified.
- A green build proves buildability only; it does not prove production health, commercial outcomes, or autonomous reliability.
- Open Draft PRs are proposals. None of the PRs listed below is merged.
- Production, live customer data, external outreach, paid model calls, deployment, and database migrations require their own explicit approval and safety checks.
- Do not store credentials, tokens, API keys, or personal contact data in this register.

## Strategic decisions captured from owner conversations

1. Build toward a full autonomous digital-business platform, not just a chatbot.
2. Hybrid architecture; begin commercial validation with PPF PROFI, then expand to other businesses.
3. Preserve production; conduct risky changes and migrations in isolated staging.
4. Keep a human owner in control of permissions, budgets, approvals, and production changes.
5. The longer-range strategic horizon discussed includes global reach and a balanced-growth approach; treat it as direction, not a funded or delivered roadmap.

## Workstreams and current evidence

| Workstream | Known state | Evidence / next verification | Status |
|---|---|---|---|
| Hosted Agent HQ (19-role design) | System and container orchestration are under active development; role count in runtime historically differed from intended 19 | Run current role inventory against runtime, DB LOGINs, Supervisor/Operator, and container list; publish one reconciled count | **Re-audit** |
| Local Agent HQ (8-role system) | Local scripts/tests and autonomy daemon were previously installed; scheduler task and local dashboard reported active in prior logs | No current machine heartbeat available from this GitHub-only audit. At next PC session: inspect daemon, scheduled task, status, queue, and latest run | **Previously reported working; not live-verified now** |
| Reliability / task queue | Retry, stuck-task, duplicate-claim, restart recovery, and failure visibility are essential | Run fault-injection tests; verify task leases/idempotency and recovery after worker/Supervisor restart | **Open verification** |
| Learning Center / corporate memory | Curriculum, approved memory retrieval, evidence gate, owner approval/provenance, benchmark, and lifecycle/application tests are being proposed across PR chain | Review the full chain as one feature; prove real approved lesson retrieval and measurable task outcome, not only synthetic/mock contracts | **In progress; not production-ready** |
| Staging / Timeweb / PostgreSQL | Prior work required separate `agent_hq_staging`, role accounts, TLS/network checks, and staging-only migrations | Verify actual staging connection, role grants, migration state, TLS, and backup/restore. Do not touch production | **Unverified / blocker until evidence** |
| CI / GitHub Actions | Recent PR checks have shown successful syntax/build/orchestration jobs; PR #178's 19-container E2E was still running at last check | Check latest SHA and all required jobs before declaring green; verify runner/billing constraints and stable CI | **Active** |
| B2B partnerships | Earlier goal: qualified Moscow/Moscow-region prospects across dealers, detailing, car washes, fleets, brokers; target published business decision-maker contacts | Validate source quality, duplicate handling, contact verification, CRM status, and approval before any outreach | **Business pilot not yet evidenced end-to-end** |
| CRM / sales / finance / marketing analytics | Previously planned as connected business data, pipeline, partner registry, and measurable revenue/marketing metrics | Identify actual integrations and data ownership; define dashboard KPIs; don't substitute generated reports for source data | **Planned / verify implementation** |
| Mobile owner control panel | User frequently works from phone; intended control surface includes agent health, tasks, errors, budget, outputs, and gated controls | Confirm live mobile usability and authorized actions; alert delivery and safe stop must be tested | **Requirement; not confirmed complete** |
| Budget and AI governance | Prior local autonomy configuration reported caps of $10/month, $0.50/day, $0.02/request | Re-read current config and enforce server-side; compare actual spend ledger. Treat old values as historical until verified | **Previously configured; current enforcement unverified** |
| Kali / Shodan / contact research tools | User requested tool-enabled research for permitted infrastructure and public business-contact discovery | Integrate only authorized, lawful use; no closed-database access, credential harvesting, or scanning third-party systems without permission | **Capability requirement; implementation unverified** |
| 2030 strategy | Global/hybrid/balanced-growth direction discussed | Convert into milestones, assumptions, capital/operating constraints, and review cadence after PPF PROFI pilot | **Strategy, not implementation** |

## Current Learning Center PR chain (GitHub snapshot)

All listed PRs were verified as **open, Draft, and not merged** at snapshot time. They form a stacked dependency chain; review in order and do not merge merely because an individual check passes.

- [#172 curriculum worker import/Docker path](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/172)
- [#173 approved, role-scoped memory retrieval](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/173)
- [#174 deterministic evidence review gate](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/174)
- [#175 owner approval and provenance publishing](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/175)
- [#176 offline paired regression benchmark / optional manual paid smoke runner](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/176)
- [#177 disposable-DB full lifecycle integration test](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/177)
- [#178 lesson application/outcome contract test](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/178)

**Important benchmark limitation:** synthetic fixtures and mocked contracts can validate software behavior, but they do not prove model learning, generalization, or real-world business improvement. Paid smoke tests are opt-in and must never run automatically in CI.

## Historic implementation notes requiring current re-check

- Local autonomy was previously reported installed with Windows scheduled startup, heartbeat, local dashboard, and a $10/month budget. This is a historic report, not a current machine check.
- Earlier staging diagnostics included password-authentication and network-reachability failures. Do not assume those were permanently resolved without a fresh connection test.
- A prior runtime audit found fewer active role workers than the intended 19. Resolve this discrepancy before declaring the hosted system fully operational.
- Previously discussed work included 12 measurable competencies, an 8-stage Learning Center rollout, and 30+ implementation tasks. The current PR chain covers only a subset; reconcile against the original detailed plan before closing the program.

## Recommended sequence — no production mutation

1. **Inventory first:** current PRs/issues/branches, runtime roles, worker containers, database roles, scheduled local daemon, and current CI.
2. **Stabilize:** resolve CI and full 19-container E2E; test queue recovery, duplicate claims, and restart behavior.
3. **Stage safely:** validate staging DB/TLS/permissions/backup; run migrations only after explicit approval and only on staging.
4. **Complete Learning Center evidence:** real approved-memory retrieval in isolated test DB; lesson used by agent; independent QA; measured outcome; no auto-publishing.
5. **Prove one business workflow:** partner discovery → qualification → draft offer → owner-approved outreach → reply/status capture → pipeline metric.
6. **Build phone-first operations:** alerts, health, queue, budget, reports, and safe stop/approval controls.
7. **Scale only after evidence:** expand roles or other companies after reliability and first commercial KPI are demonstrated.

## Definition of "stable"

Do not use the word stable until all of these are evidenced:

- required CI is green on the exact current commit;
- 19-role/container inventory reconciles with the intended architecture;
- full E2E passes repeatedly, not once only;
- queue survives worker and Supervisor restarts without lost/duplicate work;
- failures are visible and safely recoverable;
- budget caps are enforced and reconciled with usage;
- staging is isolated and production remains untouched;
- one complete business cycle produces source-backed, owner-reviewed, measurable output.

## Owner review fields

Keep this section updated after each audit:

- Last verified commit:
- Last full E2E run:
- Actual active roles / intended roles:
- Staging health:
- Local daemon heartbeat (only when machine is accessible):
- Current spend / configured caps:
- First business KPI and measured result:
- Top blocker:
- Owner decision required:
