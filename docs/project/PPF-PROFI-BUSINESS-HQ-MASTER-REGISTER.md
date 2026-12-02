# PPF PROFI Business HQ — Master Project Register

**Snapshot date:** 2026-12-03  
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


## Additional backlog audit — open PRs beyond Learning Center

**GitHub snapshot:** 2026-12-02. This list was obtained from the repository's open-PR listing. It is an inventory for triage, not a declaration that the code is correct or ready to merge.

### Newer architecture / future strategy chain

- [#171 Collective Intelligence: memory, reasoning, uncertainty and self-improvement](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/171) — Draft; based on #170.
- [#170 Digital Twin + Knowledge Sync architecture and implementation plan](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/170) — Draft; based on #169.
- [#169 FUTURE 2030 shared curriculum and safe local update/training](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/169) — Draft; based on #168.
- [#168 offline local learning memory / hybrid mode](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/168) — Draft; based on #167.
- [#167 staging-only Learning Center v1 foundation](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/167) — Draft; based on #166.

**Audit finding:** these are separate stacked proposals and overlap conceptually with #172–178. Before implementation, compare both chains and choose one canonical sequence; do not merge parallel versions of the same learning architecture without a diff-level reconciliation.

### Runtime, security and staging chain

- [#166 staging documentation aligned with migration 0012](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/166) — Draft; based on #165.
- [#165 bounded project file reads](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/165) — Draft; based on #164.
- [#164 selective safe project-read and role-tool port](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/164) — Draft; based on #157.
- [#157 clean message capability / CI](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/157) — Draft; based on #139.
- [#139 register worker principals before grants](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/139) — Draft; based on #138.
- [#138 isolate deterministic CI task queues](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/138) — Draft; based on #137.
- [#137 19-role Compose runtime with isolated PostgreSQL logins](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/137) — Draft; based on #136.
- [#136 bounded model input and budget evidence](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/136) — Draft; based on #134.
- [#134 staging identity provisioning order](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/134) — Draft; based on #133.
- [#133 four-agent no-egress orchestration proof](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/133) — Draft; based on #132.
- [#132 CI DB connectivity diagnostic paths](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/132) — Draft; based on #131.
- [#131 safe Timeweb PostgreSQL connectivity diagnostics](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/131) — Draft; based on #130 (parent not present in the recent PR snapshot; re-check ancestry).

**Audit finding:** this older chain contains important operational work—runtime principals, CI queue isolation, no-egress orchestration, bounded inputs, staging identity and DB diagnostics. These items must be reconciled against the newer PRs and current `main`; the existence of a Draft PR does not establish that the fix is absent from main, nor that it was safely completed. Check commit ancestry and file diffs before reopening work.

### Additional safety / test branches

- [#122 bind idempotency keys to provider evidence](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/122) — Draft.
- [#121 force launcher onto isolated no-egress test stack](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/121) — Draft.
- [#120 narrow trusted budget function-owner privileges](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/120) — Draft.
- [#119 align simulator with fail-closed test preflight](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/119) — Draft.
- [#117 revert accidental preflight file from main](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/117) — Draft; base main. Confirm whether this revert is still necessary before any action.

### Product, SEO and growth proposals

- [#163 car landing page array syntax fix](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/163) — open, non-Draft; based on main.
- [#162 Agent HQ runtime, safety and usage accounting](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/162) — open, non-Draft; based on main. High-priority review candidate because it touches runtime controls and accounting.
- [#158 expand PPF brand hub](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/158) — Draft, based on main.
- [#89 cited web research and read-only GitHub inspection](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/89) — Draft, based on main.
- [#88 VK static content and image-generation roles](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/88) — Draft, based on main.
- [#86 Agent HQ foundation](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/86) — Draft, based on main.
- [#79 Growth Bot v2: budget guard, audit log and control panel](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/79) — Draft, based on main; compare with current Agent HQ mobile-control and budget-governance plans.
- [#63 homepage hero redesign](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/63) — Draft, based on main.

### Older open PRs with a main base

- [#85 Yandex Metrika Webvisor](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/85) — open, non-Draft; review privacy/consent and production analytics configuration before merge.
- [#78 cache pricing catalog](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/78) — open, non-Draft; performance change, validate tests and pricing correctness.
- [#65 contrast and typography improvements](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/65) — open, non-Draft; UI/accessibility review.
- [#58 Google Analytics 4 environment-based setup](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/58) — open, non-Draft; verify current analytics config and consent requirements.
- [#52 listings reference: remove personal email and confirm Telegram](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/52) — open, non-Draft; check whether information remains current and safe to publish.

## Backlog triage rules

1. First compare each PR's changed files and commits with current `main`; a stale open PR may already be superseded.
2. Group overlapping PRs and choose a single canonical implementation chain.
3. Prioritize security, queue correctness, staging isolation, budget enforcement, and observability over new features.
4. Review the non-Draft main-based PRs separately; non-Draft is not equivalent to approval or merge authorization.
5. Close or archive stale PRs only after checking owner intent and preserving useful work; no PR was closed or merged during this audit.
6. No deployments, migrations, production writes, outreach, or paid calls were performed in this backlog pass.


## Commit ancestry and branch-overlap audit — 2026-12-02

Read-only comparison against current `main` was run using the PR head commit SHAs. This is a commit/file comparison, not a merge-conflict simulation and not a test result.

### Confirmed branch facts

- **PR #162** (`32d2850a64cddad61b5cab39a1ddcb482955d561`) compares as `diverged`: 37 commits ahead, 2 behind; merge base `6a9cd68f9b2030859f7187ea7f9c8074e9b70279`. Its compare reports 14 changed files, including runtime worker/bus, file-policy, usage migration `0006_agent_run_events.sql`, tests and OpenSEO adapter. Its own description says local tests and isolated PostgreSQL integration were not run. **Review separately; do not merge without tests.**
- **PR #131** and **PR #139** share merge base `9d7ef78b0806eb8bf4bd3534e783a910b5053148` and both compare as diverged from main, 6 commits behind. #131 is 414 commits ahead; #139 is 480 ahead. #139 includes a broad accumulated Agent HQ implementation (Compose, migrations, runtime, staging, tests), not merely its final principal-registration fix. Review the complete branch against main, not only the PR's last patch.
- **PR #167** compares as diverged, 545 ahead / 6 behind, with the same merge base `9d7ef78b0806eb8bf4bd3534e783a910b5053148`. Its changed-file inventory contains much of the runtime/security/staging stack plus Learning Center migration `0013` and collector/core. This is a large accumulated feature branch, not an isolated Learning Center foundation.
- **PR #178** compares as diverged, 640 ahead / 6 behind, with the same merge base. Its file inventory spans runtime, security migrations `0005–0015`, Learning Center, local training, business benchmark tooling and strategy documents. Its final application test is a deterministic fixture, not a live model experiment.
- **PR #179** is a documentation-only register branch based on main at its creation; it remains Draft and unmerged. It is not a code integration candidate.

### Canonicalization decision

1. Treat the runtime/security/staging line ending in **#139** and the Learning Center line ending in **#178** as accumulated branches requiring a clean, file-by-file rebase/cherry-pick plan. Do not merge the stacked PRs one by one as if each were independent.
2. Keep **#162** as a separate review candidate: it is smaller and main-based in intent, but diverged and untested. Its safety/budget work overlaps accumulated runtime branches; compare those implementations before selecting one canonical source.
3. For Learning Center, use **one canonical implementation chain only**. #167's foundation and #172–178's later training/evidence chain overlap materially in their cumulative file inventories. Choose the code path after review of migrations, worker imports, capability/RLS and tests; do not deploy both stacks or apply migrations to production.
4. Prioritize a fresh branch from current main containing only the smallest validated security/runtime slice, then isolated tests. Any branch creation, cherry-pick, PR replacement or closure is a separate owner-visible action; this audit performed none.

### Limitations / status

- GitHub compare reports commit counts and changed-file summaries; it does not prove which individual change is already semantically implemented, nor guarantee conflict-free merge.
- No code branches were modified, PRs merged/closed, CI rerun, database touched, deployment performed, agent enabled, external outreach sent, or paid model call made in this audit.
- Next gate: inspect current main files and each candidate's patch for security-critical migrations/RLS and test scripts; run tests on an isolated local or disposable CI environment before proposing any merge.


## Follow-up correction — 2026-12-02

- Updated the Draft #178 lesson-application test on its existing feature branch (commit `a829569b9680df3c36ea6b75c4539edd83e0cac6`). The prior fixture self-certified `lessonApplied: true`; the revised test derives lesson conformance from observable title/query/character-count fields and makes the measured denominator explicit.
- GitHub file read-back confirms the patch is present. The commit-check endpoint currently reports zero check runs, so **the patch is not yet CI-verified**. It remains Draft and unmerged; no live model call or production change occurred.
- Next remediation gate: execute the exact Node test plus relevant Learning Center and Agent HQ suites in an isolated checkout; then inspect #172–177 for concrete code defects and test gaps before any merge decision.


## Batch remediation log — 2026-12-02 (continued)

### Completed source corrections on isolated Draft branches

1. **PR #178 — lesson outcome contract:** removed fixture self-attestation (`lessonApplied: true`). The pass rate now derives from observable output checks; exact denominator is checked. Commit: `a829569b9680df3c36ea6b75c4539edd83e0cac6`.
2. **PR #177 — full lifecycle CI wiring:** the PostgreSQL lifecycle test existed in the branch but was not invoked by the Agent HQ workflow. Added syntax validation and an explicit `node --test tests/agent-hq-learning-full-cycle.test.mjs` CI step. Commit: `f262801a980ee67ba6973127137a074d69bb6549`.

### Validation state

- GitHub read-back confirms both source patches.
- CI for PR #177 commit is queued (4 jobs observed: syntax, website-build, all-19-container-e2e, four-agent-orchestration-e2e). Queued is not PASS; wait for completion and inspect the new lifecycle test result.
- Both PRs remain Draft and unmerged. Production, hosted DB and local machine were not changed. No paid model calls.

### Remaining batch, not declared complete

- Audit PR #162 runtime/accounting/security and compare with the accumulated #131–139 implementation; require isolated tests and reconcile migration ownership before selecting a mergeable slice.
- Audit Learning Center chain #172–178 as one dependency stack: migration order, SQL capability/RLS, role identity, evidence/provenance, CI coverage and runtime import paths. Do not merge a chain with missing/skip-only checks.
- Audit staging/19-worker provisioning and the real Coordinator → specialist → QA → Supervisor workflow. Distinguish 19 role definitions/container smoke from proven task handoff.
- Audit remaining open PRs for duplicate branches, obsolete fixes, workflow trigger gaps and test coverage; create a single ranked remediation register before any production change.


## Live audit update — December 2, 2026

### Exact CI evidence

- PR [#177](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/177): current head `f262801a980ee67ba6973127137a074d69bb6549`; Agent HQ checks completed successfully, including the Learning Center full-cycle integration test.
- PR [#178](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/178): current head `a829569b9680df3c36ea6b75c4539edd83e0cac6`; Agent HQ checks completed successfully. The outcome test validates observable fields rather than trusting a self-asserted `lessonApplied` fixture.
- PR [#162](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/162): its syntax job failed because CI applied migrations 0003 and 0004 but the integration test queries `agent_run_events`, introduced by migration 0006. A correction was committed to the existing branch: `5d803283a34ce16b5ca7fb6bb66abbc44388d360`. The workflow now includes migration 0006 in path filters and applies it to disposable PostgreSQL. **The corrected commit's CI result was not yet visible during this audit; do not mark it green until a fresh run is confirmed.**
- PR [#139](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/139): four-agent E2E failed when QA sent a message to Coordinator. Diagnostics showed the QA principal and message INSERT helper were authorized; the worker's `INSERT ... RETURNING` attempted a recipient-only RLS read. Correction committed to the existing branch: `89ee1e7b8c294493e4e14e13da3e9bee9cda8565`. It removes `RETURNING` while preserving INSERT-only worker access. **Await a fresh CI result.**
- PR [#167](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/167): Agent HQ checks passed, but the recovery-proof job failed its role-isolation assertion for `agent_learning_sources`. This remains unresolved; determine whether the disposable recovery fixture omitted migration 0013 or the test's migration sequence is incomplete, then fix and rerun.

### Branch consolidation finding

The current GitHub compare against `main` confirms substantial stacked divergence: #139 is 480 commits ahead / 6 behind, #167 545 ahead / 6 behind, #172 594 ahead / 6 behind, #176 635 ahead / 6 behind, #177 639 ahead / 6 behind, and #178 641 ahead / 6 behind. These are accumulated branch histories, not small isolated diffs. **Do not merge these PRs directly.** Build a clean, current-main-based integration branch and selectively port validated commits after migration and runtime dependency review. PR #162 is separately 37 ahead / 2 behind and also requires rebase/reconciliation before merge.

### Current safe state

The two targeted CI fixes above are committed only to their existing feature branches. No PR was merged, no production deployment or database migration was run, no hosted agent was activated, and no external outreach or paid model call was made. Remaining priority: obtain fresh CI for #162/#139 fixes, repair #167 recovery migration coverage, then create a minimal current-main integration slice rather than carrying hundreds of divergent commits forward.


### Follow-up fixes in progress (same audit window)

- PR #139: committed `89ee1e7b8c294493e4e14e13da3e9bee9cda8565` to avoid `INSERT ... RETURNING` on recipient-hidden messages; this preserves the worker's INSERT-only RLS design. CI is running/awaiting result.
- PR #167: recovery proof was missing migration 0013 from its explicit migration loop and workflow path filter. Added migration 0013 to the recovery-proof chain and its trigger in commits `6dd4d7e8bbd3e00d4109919b8270ac1a1a24d0a8` and `699e8844c939a29bc77c8259a6742d108a1a1e44`. CI is running/awaiting result.
- PR #162: migration 0006 CI fix commit `5d803283a34ce16b5ca7fb6bb66abbc44388d360`; CI is running/awaiting result.


### Audit correction — latest run results

- PR #162's Agent HQ checks are now green after migration 0006 was added to CI; the separate Website CI still failed because its build job lacks `DATABASE_URL`. A focused Draft PR [#180](https://github.com/ilymorin89-cpu/ppf-profi-v2/pull/180) supplies a non-production placeholder for build-time imports. Its CI has not yet been confirmed green.
- PR #167's recovery-proof job passed after adding migration 0013 to the recovery script. The other Agent HQ checks were still running at the last query.
- PR #139: the attempted `INSERT ... RETURNING` adjustment did **not** resolve the RLS violation in the latest four-agent E2E; that speculative change was reverted. Keep #139 blocked. The next diagnosis must inspect the exact effective INSERT policies/migration chain in the disposable DB and capture a policy-by-policy evaluation; do not make another code guess.


## Live audit update — December 3, 2026 (Learning Center consolidation)

### Exact CI evidence — successful on current PR heads

- **PR #182 — canonical paired benchmark candidate:** head `b739cd138a020fc696bf521fd57dc5fd079d44db`; workflow run [46967292583](https://github.com/ilymorin89-cpu/ppf-profi-v2/actions/runs/46967292583). All four jobs passed: syntax/PostgreSQL integration, four-agent orchestration E2E, all-19-container no-egress E2E, and website build.
- **PR #183 — stacked lifecycle/application integration:** head `e0cffc6a159a29c264acf14df1d96c03cc95a76e`, base exactly #182 head `b739cd138a020fc696bf521fd57dc5fd079d44db`; workflow run [46967421569](https://github.com/ilymorin89-cpu/ppf-profi-v2/actions/runs/46967421569). All four same required jobs passed.
- These runs are CI evidence for the stated commits and disposable test environment. They do **not** establish deployment, production health, a paid-model experiment, or business lift. Both PRs remain Draft and unmerged.

### Canonical dependency map

- #172 curriculum worker import/Docker path → #173 role-scoped approved-memory retrieval → #174 evidence review → #175 owner approval/provenance.
- #182 is the single benchmark candidate, consolidating #176 and safety contracts previously duplicated in #181 into one 32-case evaluator (24 development + 8 held-out).
- #183 stacks on #182 and brings in the full lifecycle and observable lesson-outcome tests from #177/#178.
- #176 and #181 are source branches for the consolidated benchmark, not parallel benchmark candidates. #177/#178 are source branches for #183. Keep them open until owner review and explicit supersession/closure decision; do not merge them separately.

### Paid smoke call status and boundary

Owner explicitly authorized paid calls in the conversation on 2026-12-03. The repository's opt-in `paid-smoke.mjs` is designed for exactly four Responses API requests on two synthetic development cases, with output capped at 350 tokens/request and a default aggregate cost ceiling of USD 0.10. It does not retrieve real approved memory and cannot establish learning efficacy. **The paid smoke has not been executed in this audit:** this GitHub connector can inspect and commit repository files but cannot access the user's local API-key environment or execute the local runner. Do not paste the key into chat, GitHub files, PR comments, or logs. Run only from the authorized local environment with current model prices and the stated cap; retain the usage report.

### Next gate

1. Review the #182/#183 diff as one feature and verify the full required test set remains included in `npm run agent-hq:test` (current branch preserves the original glob; the obsolete #181 package-script narrowing is not present).
2. Owner-review the canonical benchmark and lifecycle PRs; no merge/close action has been taken.
3. If a paid smoke is still desired, execute it from the local/API-enabled runner with the explicit USD 0.10 cap, inspect actual token/cost ledger and report limitations. No production/staging changes, migrations, deployment, outreach, or model-driven memory promotion.


## Paid smoke safety hardening — December 3, 2026

- Updated the opt-in local runner on the canonical benchmark branch: commit `38b72319d3138f328bb601ff5582293dc6b4d2e6`; README commit `c2edada90fe5128e7f07dc81da87d3d224d24eca`. The same files were synchronized into the stacked lifecycle branch through commits `47ed23b9f6aff194deb8ed016f18e4f345a20e6a` and `e7ee45e161821888d4ae185ea1a3fe3d451256cf`.
- Runner now requires `LC_BENCHMARK_CONFIRM_PAID=YES`, rejects non-OpenAI `OPENAI_BASE_URL` before sending the key, refuses a configured cap above USD 0.10, and reserves a conservative estimated cost before each request. This reduces risk; it is not a mathematically absolute billing guarantee because actual provider usage is reported after each request.
- Fresh CI is running on exact updated heads: #182 `c2edada90fe5128e7f07dc81da87d3d224d24eca` (run [46982131388](https://github.com/ilymorin89-cpu/ppf-profi-v2/actions/runs/46982131388)); #183 `e7ee45e161821888d4ae185ea1a3fe3d451256cf` (run [46982297872](https://github.com/ilymorin89-cpu/ppf-profi-v2/actions/runs/46982297872)). At this snapshot, four-agent E2E and website-build had passed on #182; syntax and 19-container E2E remained in progress. #183's four checks were in progress.
- **Paid API smoke status: not executed.** This session cannot access the user's local environment/API key or run the local Node process. No API charge was made by this session. Keep the key local; no key copied to GitHub or chat.
