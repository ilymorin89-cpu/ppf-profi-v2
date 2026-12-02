# PPF PROFI Digital Corporation v2 — Target Architecture

**Status:** architecture proposal; not a deployment specification or evidence that every component exists.
**Owner:** Ilya (business/system owner).
**Starting business:** PPF PROFI. Multi-company support is a later capability, not a launch dependency.
**Operating model:** hybrid — local workstation agents for private/local workflows; cloud Agent HQ for persistent shared orchestration after staging validation.

## 1. Architecture principles

1. Preserve the existing repository, local `D:\PPF-PROFI-AGENTS` system, website and Agent HQ work. Do not replace them with a new repository or rewrite.
2. Keep the public Next.js website separate from long-running agent workers and supervisor processes.
3. PostgreSQL is the durable source of truth for task state, messages, artifacts, approvals and budget accounting. Queue/message transport must be auditable and recoverable.
4. Agents propose and execute only within role-scoped permissions. A successful agent response is not business approval.
5. Owner approval is required for production deployment/migrations, publishing, advertising, customer outreach, payments, destructive operations, permission changes and budget changes.
6. All shared learning follows evidence → review → owner approval → versioned retrieval. Agents cannot silently promote their own output into trusted memory.
7. Fail closed: missing credentials, invalid model pricing, disabled budget, unknown task state, failed QA or unavailable approval must block the action.
8. Build and verify in feature branches, disposable CI, then isolated staging. Production remains a separate explicit decision.

## 2. Logical system

```mermaid
flowchart TB
  Owner[Owner / mobile control panel] --> Auth[Identity, RBAC, approval policy]
  Auth --> API[HQ control API]
  API --> Controller[Coordinator / task planner]
  Controller --> Queue[(PostgreSQL task queue)]
  Queue --> Workers[Role-scoped specialist workers]
  Workers <--> Bus[Message bus + durable artifacts]
  Workers --> QA[Independent QA / Security]
  QA --> Supervisor[Supervisor / lifecycle gate]
  Supervisor --> Review[Owner review & decision]
  Review --> Outcome[Business outcome + experience record]
  Outcome --> Evidence[Evidence review / benchmark]
  Evidence --> Memory[Approved, versioned knowledge]
  Memory --> Workers
  Workers --> Guard[Budget + tool permission guard]
  Guard --> Audit[Append-only action/provenance ledger]
  Local[Local agent system] <--> Sync[Approved, minimized exchange]
  Sync <--> HQ[Cloud Agent HQ]
  HQ --> PPF[PPF PROFI business workflows]
  PPF --> Metrics[Leads, jobs, revenue, margin, conversion]
```

The diagram is a target logical view. It does not imply that the owner panel, all adapters, local/cloud synchronization or the full commercial workflow are implemented or deployed.

## 3. Planes and responsibilities

### Control plane
Owner identity, roles, policy, approvals, task creation, status, spend limits and audit. The control plane must show who requested an action, which agent proposed it, evidence, approval status and final result.

### Orchestration plane
Coordinator decomposes work into typed tasks with acceptance criteria, dependencies and allowed tools. PostgreSQL persists tasks and messages. Supervisor handles leases/retries, specialist completion, independent QA and consolidation. A failed or inconclusive QA result blocks completion.

### Agent execution plane
Specialists are isolated worker processes. Each receives only its role, task context, approved memory and permitted tool adapters. Never pass secrets or unrestricted owner credentials into prompts. The number of configured roles is not the same as the number of proven active workers.

### Knowledge and learning plane
- Raw output and observations remain untrusted.
- Evidence review checks source, timestamp, relevance, confidence, conflicts and expiry.
- Owner approval promotes a specific version into role-scoped approved memory.
- Benchmark/regression suites test retrieval and lesson application.
- Corrections and superseded facts remain traceable; do not erase provenance.

### Business plane — PPF PROFI first
Initial workflows: website/SEO research, partner discovery and qualification, content drafts, service/product strategy, sales pipeline support, operating analysis and customer follow-up preparation. External communication or publishing stays draft/approval gated until a separately approved workflow is implemented.

### Local/cloud boundary
Local agents may access approved local files and local runtime capabilities under the local security policy. Cloud workers use server-side secrets and staging/production isolation. Synchronize only explicitly approved, minimized artifacts; no automatic sync of keys, private files or customer-sensitive data.

## 4. Data domains

- `tasks`: parent/child, owner, role, status, priority, acceptance criteria, lease, retry and timestamps.
- `messages`: sender/recipient, task linkage, typed payload, correlation and provenance.
- `artifacts`: immutable output/evidence, content hash, source references and access scope.
- `approvals`: action type, exact scope, requester, evidence, approver, decision, expiry and execution receipt.
- `budget`: model/provider, estimated reservation, reported usage, price version, caps and reconciliation.
- `knowledge`: candidate/approved/deprecated versions, review record, source and role scope.
- `outcomes`: intended metric, baseline, action, observed result, attribution limits and lesson candidate.
- `audit`: security-relevant events, policy decisions and tool invocations.

Treat this as a logical schema; map it onto existing migrations and tables only after a schema audit. Do not create production migrations from this document.

## 5. Permission and trust model

- Q0 Quarantine: raw/unverified content; never used as trusted instruction.
- Q1 Observed: source-backed observation, limited use with citation.
- Q2 Verified: independently checked fact or test result, still scoped and time-bounded.
- Q3 Approved: owner-approved reusable policy/lesson.
- Q4 Deprecated: retained for audit, excluded from current retrieval.

A trust level applies to a specific artifact/version, not to an agent globally. Tool permissions are separate from knowledge trust.

## 6. Reliability and observability

Every task must have a traceable lifecycle, timeout/lease, retry policy, terminal reason and linked artifact. Dashboard metrics should include queue age, failure/retry rate, QA rejection, pending approvals, spend reservations vs reported spend, and business KPI outcomes. Alert on stuck tasks, repeated worker restarts, budget blocks and integrity failures.

## 7. Deployment topology

- Website: existing public web application; no agent secret or worker process exposed through it.
- Worker runtime: dedicated long-running host/service, least-privilege service account, private network, no inbound public ports unless specifically justified.
- Database: separate staging and production instances/credentials; migrations reviewed and staged first.
- CI: deterministic, synthetic, no-egress tests; disposable PostgreSQL; paid model tests are separate, explicitly confirmed, capped and never part of ordinary CI.
- Local: independent runtime; startup/daemon changes require explicit local-machine authorization.

## 8. Explicitly out of scope for this proposal

No production rollout, database migration, DNS/Timeweb change, automatic publishing, live email outreach, ad spend, payment execution, unrestricted shell, external closed-data access or autonomous approval. These require separate implementation and owner authorization.

## 9. Definition of architecture acceptance

This proposal is accepted as implemented only when:
1. Each logical component is mapped to code, a PR, or a clearly marked backlog item.
2. Critical transitions have automated tests and independent QA.
3. Permissions and approval paths are tested negatively (unauthorized action must fail).
4. Staging proves a full coordinator → specialist → QA → supervisor → owner review cycle.
5. The business workflow records a measurable PPF PROFI outcome.
6. Owner explicitly approves any production rollout.
