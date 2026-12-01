# FUTURE 2030 — integration plan for the separate local agents project

**Local project:** `D:\PPF-PROFI-AGENTS`  
**Package:** `ppf-profi-local-agents@0.1.0`  
**Known architecture:** independent Node.js ESM project, not a Git working tree at the last confirmed inspection. It has a task queue/store/controller, role registry, OpenAI adapter/runtime and budget controls, autonomous scheduler/daemon, dashboard and a Windows scheduled task.

## 1. Do not confuse the two runtimes

There are two separate systems:

1. **Agent HQ hosted/runtime repository** — `ilymorin89-cpu/ppf-profi-v2`, with 19 worker roles. FUTURE 2030 PR #169 adds the shared role curriculum to this worker runtime. It only affects hosted workers after the PR stack is reviewed/merged in order and the relevant service is deployed/restarted.
2. **Local agents project** — `D:\PPF-PROFI-AGENTS`, with its own local controller, local task/result files, OpenAI adapter, autonomy daemon and Windows startup. It is not updated by GitHub branch `agent-hq/ppf-profi-future-2030`.

The PowerShell updater in this PR is for a clean checkout of the `ppf-profi-v2` Agent HQ repository only. Do not run it inside `D:\PPF-PROFI-AGENTS`.

## 2. Known local role registry

The last inspected local registry listed eight roles:

- `ceo_controller`
- `marketing_growth`
- `sales_crm`
- `b2b_partnerships`
- `product_strategy`
- `finance_analytics`
- `seo_growth`
- `developer_qa`

The last known package had a task queue, sequential execution, saved JSON results, cross-review, a business-growth workflow and an autonomous scheduler/daemon. Do not assume the source files or tests are unchanged since the last export. Refresh the actual files before writing a patch.

## 3. Intended local learning design

### Learning layers

1. **Shared curriculum:** common reasoning standards plus role-specific competencies for all eight local roles.
2. **Local experience store:** record task objective, role, output reference, evidence, outcome status, lesson, confidence and timestamps. Keep it on the local disk.
3. **Review lifecycle:** candidate → approved/rejected/revised/archived. No agent may approve its own candidate.
4. **Retrieval:** inject only approved, relevant, non-expired lessons into the next task context. Keep source and reviewer provenance.
5. **Evaluation:** deterministic offline cases first; provider-backed quality evaluation only after explicit per-run approval.
6. **Autonomous refresh:** daemon checks for a signed/versioned curriculum manifest, validates hashes and updates local instruction assets. It must not run arbitrary remote code or silently overwrite source files.

### Local command target

After implementation and tests, the intended operator experience is:

```powershell
cd D:\PPF-PROFI-AGENTS
npm run training:update
npm run training:check
```

A single convenience command may combine these once the installer is verified. It must:
- create a timestamped backup and manifest before modifying files;
- verify the expected project identity and current source hashes;
- update only allowlisted curriculum/training files;
- refuse dirty/unknown state or hash mismatches;
- never overwrite tasks, results, logs, business data, .env files, API keys or autonomy state;
- run `npm test` and targeted training tests;
- rollback modified files if validation fails;
- leave the existing Windows scheduled task and daemon configuration unchanged;
- make zero provider/API calls by default.

## 4. Local project source required before implementation

The last exact source exports available in conversation predate some later autonomy and business-cycle patches. To avoid a brittle patch against stale code, refresh the current source for:

- `package.json`, `README.md`
- `src/core/agent-registry.mjs`, `controller.mjs`, `store.mjs`
- `src/core/openai-agent-runtime.mjs`, `openai-agent-adapter.mjs`, `openai-client.mjs`, `openai-budget.mjs`
- all eight `src/agents/*.mjs`
- `src/core/autonomous-scheduler.mjs`, `src/core/ppf-site-source.mjs`
- `scripts/autonomous-daemon.mjs`, `scripts/autonomy-status.mjs`, `scripts/start-autonomy-hidden.ps1`
- the autonomy installer and relevant tests

Do not export `.env`, credentials, tokens, private keys, live task payloads, customer data or raw memory/results. Source-only export is sufficient.

## 5. Acceptance criteria for local installation

- All eight local role keys receive the shared curriculum and their own role-specific competencies.
- A deterministic test proves that approved learning context reaches the local agent runtime.
- Candidate/rejected/archived knowledge never enters worker context.
- Prompt-injection strings in lessons are treated as quoted untrusted evidence.
- The updater is idempotent and verifies file hashes.
- Backup and rollback are tested.
- Full `npm test` passes; no task/result/log data changes.
- No network/provider call occurs during `training:update` or `training:check`.
- The existing daemon/scheduled task remains running or can restart without losing queue state.
- A report lists version, updated files, checksums, test totals and any skipped/failed step.

## 6. External/hosted agents

The shared curriculum in PR #169 is the first external-agent learning layer. It improves instructions and output standards; it does not fine-tune model weights. After the stacked PRs #167 → #168 → #169 pass review and are merged, the hosted worker deployment must be updated/restarted under a separately approved release. Approved knowledge retrieval from Learning Center and business-outcome feedback are still follow-up implementation tasks.
