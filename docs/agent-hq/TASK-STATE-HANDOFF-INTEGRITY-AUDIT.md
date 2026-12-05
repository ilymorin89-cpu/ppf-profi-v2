# Agent HQ Task State & Handoff Integrity Audit

**Status:** audit plan and source-backed findings; no runtime behavior changed in this PR.

## Scope and resource policy

This audit concerns hosted Agent HQ code on the base branch. It does not certify live deployment or the separate local Windows runtime.

- No production or staging access, migrations, deployment, model/API calls, live prospecting, outbound contact, or paid spend.
- No new services, queues, registries, database tables, or status model unless a demonstrated defect cannot be corrected using existing mechanisms.
- Do not run a 19-container workload or broad benchmark on the owner's Windows laptop.
- Keep local validation small and serial: one targeted `node --test` file at a time, with no database-dependent suite unless it points to a disposable test database.
- PostgreSQL integration and concurrent-worker tests belong in isolated CI/test infrastructure, not on the laptop.
- Local `D:\PPF-PROFI-AGENTS` must be audited independently using owner-provided source/logs; GitHub hosted code is not a substitute.

## 1. Hosted source inventory and status writers

Audited source revision: `feat/b2b-request-research-training-2026-12-05` at base commit `b75bde1bc56d5e347fb2c11003bf3b1ea7c03fac`.

| Component | Observed responsibility | Status / integrity question |
|---|---|---|
| `scripts/agent-hq-bus.mjs` | Claim via `FOR UPDATE SKIP LOCKED`; heartbeat; worker-owned completion and result-artifact insert in one transaction; failure retry/dead-letter | Task-state writer; CLI global enqueue/status/recover fail closed |
| `scripts/agent-hq-worker.mjs` | Coordinator creates child tasks; worker executes task and persists artifacts/messages through existing capabilities | Child-task creation and worker handoff; verify artifact consumption rather than mere inbox visibility |
| `scripts/agent-hq-supervisor.mjs` | Expired-budget recovery; parent review; QA creation and grants; REVISE routing; parent finalization/consolidation | Several parent status writes; validate empty-parent and revision lineage behavior |
| `public.agent_budget_recover_expired_tasks()` | Trusted expiry/budget-aware recovery called by Supervisor | Existing recovery path; do not add another |
| Existing migrations | `agent_tasks`, `agent_messages`, `agent_runs`, `agent_artifacts`, approvals, task access/RLS | Existing entities remain canonical candidates; no schema gap established by this audit |

### Enumerated hosted status writers (source-level)

| Writer | Transition / mutation | Guard observed | Atomicity |
|---|---|---|---|
| Bus claim | `queued → claimed` | Role login; candidate row selected with `FOR UPDATE SKIP LOCKED`; attempt limit | Transaction |
| Bus heartbeat | `claimed/running → running` | Task owner + worker lease + active status | Single statement |
| Bus complete | `claimed/running → done` | Matching lease owner + active status | Task update and result artifact insert in one transaction |
| Bus fail | `claimed/running → queued/dead_letter` | Matching lease owner + active status; attempts/max_attempts | Task update and status message are separate SQL operations in the current script |
| Worker | Child task insert | Role and task tool authorization; existing task/message model | Child insert transaction; inspect exact worker call path in follow-up |
| Supervisor | Parent review → done/blocked/queued; creates QA children | Parent row re-locked with `FOR UPDATE` and status='review'; decisions from child/QA status | Per-parent transaction |
| Trusted recovery SQL | Expired claimed/running tasks | Budget-aware function called by Supervisor | Defined in migration/function source; inspect exact SQL for races and locking |

This is a list of observed writers, not an assertion that every possible transition has been enumerated across every migration or local runtime. The next code audit must include all SQL function definitions and all writes in the worker, not just direct `UPDATE agent_tasks` text matches.

## 2. Confirmed gaps to convert into regressions

### G1 — empty parent can be marked done without a result

In `scripts/agent-hq-supervisor.mjs`, the `!children.length` branch marks the Coordinator parent `done` and returns. It does not check for an existing parent result artifact or explicit non-delegated completion contract.

**Risk:** technical state `done` can be mistaken for a business result despite no child work and no output artifact.

**Required behavior:** fail closed unless the task has an explicit valid non-delegated completion path and a persisted result artifact satisfying its acceptance criteria. Otherwise mark blocked/review-required or return it to Coordinator according to the existing task policy. Do not invent a new state.

**Regression:** empty parent with no artifact must not become `done`; explicitly complete non-delegated parent with a valid artifact may follow the existing supported completion path.

### G2 — consolidated artifact can mix pre- and post-REVISE specialist artifacts

After QA `PASS`, Supervisor currently queries every artifact belonging to every child task of the parent, ordered by creation time. No explicit revision generation or selected-current-task set is applied in this query.

The revision flow creates new specialist child tasks and a new QA task, but the final query includes the original specialist artifacts as well as revised artifacts.

**Risk:** final consolidated artifact may contain stale findings or contradictory versions, even though the new QA pass reviewed the revised work.

**Required behavior:** final consolidated artifact must include the exact specialist artifact/task set reviewed by the final QA pass, and preserve QA artifact ID/verdict provenance. If existing task relations cannot represent that set without ambiguity, document the smallest safe extension before proposing any migration.

**Regression:** seed an initial specialist artifact, a QA REVISE, a revised specialist artifact, and a fresh QA PASS; assert consolidated output uses the revised artifact and excludes or explicitly supersedes the stale one.

### G3 — message delivery is not proof of artifact consumption

Worker prompts load inbox messages and sibling artifacts, while the current hosted E2E proves QA's scoped ability to read a marker. This is not yet a universal proof that the next decision consumed the exact referenced artifact/version.

**Required behavior:** regression fixture should assert the consumer's actual prompt/decision inputs include the expected artifact ID/content marker, not just that access grants or a completion message exist.

Do not add a new message broker or artifact registry. First use existing task/artifact IDs and current worker prompt construction.

## 3. Existing tests — preserve and extend

The current `tests/agent-hq.supervisor-cli.test.mjs` already contains coverage for:
- no duplicate QA task on repeated Supervisor passes;
- missing explicit QA verdict blocks the parent;
- expired lease recovery;
- concurrent Supervisor passes create one QA task and one scoped grant;
- QA REVISE requeues Coordinator and exhausted work blocks.

The current full-cycle tests also include Coordinator → SEO → QA → Supervisor and a separate REVISE/revision/fresh-QA flow.

Do not duplicate these tests. Add only missing assertions/cases:
1. empty parent + no artifact;
2. revised final consolidation excludes stale specialist output and captures the exact final QA references;
3. consumer uses expected artifact, not merely a delivered message or visibility grant;
4. race between Bus completion/recovery and Supervisor parent finalization, using a disposable PostgreSQL database and deterministic barriers;
5. duplicate/replayed handoff after worker restart does not create duplicate logical work, using existing idempotency constraints.

A passing test suite must report synthetic/no-egress behavior and may not be described as proof of live or local runtime behavior.

## 4. State authority and artifact version model

Current evidence supports:
- `agent_tasks` is the persisted task state record.
- State transitions are written by multiple existing components.
- `agent_artifacts` is the canonical existing artifact store candidate.
- A new artifact table/state service is not justified.

Still to prove:
- complete list of SQL functions and triggers that mutate task status;
- database-enforced transition constraints vs. application-side conventions;
- isolation/race behavior for Bus, Worker, Supervisor, and budget recovery;
- how a final QA task identifies the exact set of artifacts it reviewed;
- how the final consolidated artifact records which QA result and specialist artifact IDs it represents.

Do not add an `artifact_version` column or separate registry by default. Prefer existing task IDs, artifact IDs, parent-child relations, timestamps, and content references if they can express lineage unambiguously. If not, document a minimal schema change with compatibility and migration rollback plan before implementation.

## 5. Local Windows runtime — separate diagnostic boundary

The user's local eight-role runtime is not this hosted 19-role runtime.

Required local trace (must be supported by actual local files/logs):
`Windows Task Scheduler → local daemon → controller/queue → worker process → agent execution → result persistence → next-agent handoff → owner-visible result`.

The GitHub audit cannot inspect `D:\PPF-PROFI-AGENTS` or claim local integration passed. The follow-up should request a narrow diagnostic bundle (status output, relevant local scheduler/controller/worker files, and one failed run's sanitized logs) rather than asking the laptop to run all agents or containers.

Resource constraints:
- no more than one local test process at a time;
- avoid simultaneous Next.js, database, 8/19 worker processes, Docker, and benchmark workloads;
- do not run broad `npm test` on the 4 GB laptop;
- prefer targeted Node test files and static source inspection;
- keep the laptop as an owner interface/local runtime, not a CI runner.

## 6. Acceptance criteria

- [ ] Every SQL status writer is inventoried, including functions/triggers and direct script writes.
- [ ] Each observed writer has an allowed transition, identity/lease condition, transaction boundary, and race test.
- [ ] Empty-parent false completion is covered and rejected.
- [ ] QA REVISE → revised work → fresh QA PASS proves exact artifact set in final consolidation.
- [ ] Handoff test proves consumer used the referenced artifact, not only that a message arrived.
- [ ] Restart/replay test proves existing idempotency prevents duplicate logical work.
- [ ] Existing concurrency, missing-verdict, retry, and recovery tests remain intact.
- [ ] Local runtime report is explicitly marked unverified until owner-provided local evidence is inspected.
- [ ] No production/staging changes, migrations, paid calls, outbound contact, or live prospecting.
- [ ] No heavy local workload; target local commands are serial and narrowly scoped.

## 7. Out of scope

- New Supervisor, queue, event bus, Evidence Registry, artifact registry, global status service, dashboard rewrite, 19-role benchmark expansion, real prospecting, automatic memory promotion, and any production/staging rollout.

**Current status:** source audit and test plan only. No runtime code or database was changed by this document.