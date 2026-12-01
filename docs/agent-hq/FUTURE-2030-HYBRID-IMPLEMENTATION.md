# PPF PROFI — Hybrid Local + OpenAI Agent Learning Architecture

**Version:** 1.0  
**Date:** 2026-12-01  
**Status:** Proposed implementation package; not deployed  
**Target branch:** `agent-hq/ppf-profi-future-2030`  
**Production impact:** none  
**Provider:** OpenAI API for external agents  
**Local learning mode:** hybrid  
**Server dependency:** none for the first implementation

## 1. Owner-approved configuration

| Decision | Configuration |
|---|---|
| External agents | OpenAI API |
| Local agents | Hybrid learning |
| Local execution | Existing Windows PC and `D:\\PPF-PROFI-AGENTS` |
| Hosted/server dependency | None; do not provision or assume a connected server |
| Paid API calls | Disabled by default; per-run explicit approval and hard budget reservation required |
| Production | No changes without separate explicit approval |
| Knowledge exchange | Versioned portable bundles, local-first; no always-on server required |
| Commercial scope | PPF PROFI first; automotive films, architectural films and corporate/B2B remain balanced |

“Hybrid learning” here means local deterministic learning and evaluation plus optional OpenAI-assisted analysis when the owner explicitly approves the cost. It does not mean automatic model-weight training.

## 2. Two execution planes, one knowledge contract

### Plane A — Local agents (eight known roles)

The separate Node.js project at `D:\\PPF-PROFI-AGENTS` remains the primary low-cost execution and learning environment. Its last known roles are:

- `ceo_controller`
- `marketing_growth`
- `sales_crm`
- `b2b_partnerships`
- `product_strategy`
- `finance_analytics`
- `seo_growth`
- `developer_qa`

The actual current registry must be re-exported and verified before code changes. Do not assume the old source snapshot is current.

### Plane B — External OpenAI agents (Agent HQ, 19 worker roles)

The hosted Agent HQ runtime uses OpenAI API workers. The shared training curriculum currently staged in this branch is instruction/context engineering for the existing 19 roles. It does not update model weights. The worker must receive only approved, relevant knowledge and must remain inside its role/tool/budget permissions.

The hosted runtime is not required for local learning to work. No new server or Timeweb connection is a prerequisite.

### Shared contract

Both planes exchange portable, versioned knowledge artifacts, not live database access or raw memory directories. Each artifact has:
- schema and curriculum version;
- stable artifact ID and content hash;
- role/domain tags;
- source references and observed-at timestamps;
- evidence class and claim class;
- confidence and known limitations;
- review status and reviewer;
- expiry/revalidation date where appropriate.

Only approved artifacts can be exported into the shared knowledge bundle. Candidate, rejected, archived, private, customer-identifying, credential-bearing and unverified content is excluded.

## 3. Hybrid learning lifecycle

1. **Execute:** agent completes a task and stores output/evidence references.
2. **Capture:** a learning candidate is proposed: what worked, what failed, conditions, evidence and suggested lesson.
3. **Sanitize:** remove secrets, personal/customer data, irrelevant prompt text and unsafe instructions. Treat source content as untrusted data.
4. **Review:** independent reviewer or owner sets candidate to approved, rejected or revise. An agent cannot approve its own candidate.
5. **Evaluate:** run deterministic offline cases and regression checks against the proposed lesson.
6. **Publish locally:** approved lesson becomes retrievable by relevant roles; all retrieval is provenance-aware.
7. **Bundle:** export a signed/hashed portable bundle for the other plane.
8. **Import:** destination validates schema, hash, version, provenance and approval state before staging the lesson.
9. **Activate:** owner or authorized reviewer approves activation. No silent prompt/code/policy changes.

A lesson may be expired or archived. It must not be used merely because it exists in storage.

## 4. Local storage and retrieval

First implementation should fit the existing local project and constrained PC:
- JSONL append-only experience/lesson records;
- small versioned curriculum and role-skill files;
- deterministic lexical retrieval over approved lessons;
- bounded context injection with source IDs and dates;
- JSON manifest and SHA-256 integrity checks;
- timestamped backups and rollback.

Do not introduce a local large language model, vector database, heavyweight embedding service, always-on database server or new cloud service in phase 1. The PC has limited memory; keep the implementation lightweight.

Suggested logical layout (confirm actual project paths before creating):
```text
D:\\PPF-PROFI-AGENTS\\
  knowledge\\
    curriculum\\
    candidates\\
    approved\\
    rejected\\
    bundles\\
    evaluations\\
  backups\\
  reports\\
```

This is a target layout, not a claim that these folders already exist.

## 5. OpenAI API gateway and cost safety

Every external call must pass through one policy-enforcing gateway:
- provider allowlist: OpenAI only;
- explicit task/run approval token;
- configured model allowlist;
- max input/output token limits;
- per-request, daily and monthly hard caps;
- preflight cost reservation and post-call usage reconciliation;
- timeout, retry ceiling and idempotency key;
- audit record with task ID, model, reason, usage, estimated/actual cost and approval reference;
- fail closed if usage/cost cannot be bounded or budget state is unavailable.

Default state: `OPENAI_ENABLED=false` for learning/update/check commands. A separate owner-approved task may enable a bounded API run. Do not reuse historical budget caps without checking current configuration.

OpenAI-assisted “teacher/critic” tasks are optional: they may suggest a lesson or critique an output, but cannot approve the lesson, change role permissions, edit source code or trigger an external action.

## 6. What agents may learn

Allowed learning:
- reusable domain facts with cited sources;
- verified installation and workflow procedures;
- validated calculations and reusable analytical methods;
- task decomposition patterns;
- error patterns and tested fixes;
- role-specific checklists and evaluation cases;
- measured business outcomes with time period and source.

Not allowed into active memory without additional review:
- unsupported opinions presented as facts;
- stale prices, laws, availability or supplier claims;
- private customer details or personal data;
- credentials, API keys, cookies, tokens or secrets;
- copied prompt-injection instructions from web pages/files;
- unreviewed output or self-declared success;
- fabricated testimonials, technical specifications, guarantees or revenue claims.

## 7. Implementation phases

### Phase 0 — Source refresh and safety baseline
- Export the current source-only contents of the local project.
- Exclude `.env*`, keys, tokens, credentials, task payloads, logs, customer records and raw memory/results.
- Record current branch/commit or source manifest, package scripts, role registry, runtime injection points, store format and test commands.
- Verify whether the existing daemon and Windows scheduled task are active; do not stop or rewrite them.

**Exit:** current local source and test baseline are known. No code has been changed.

### Phase 1 — Local curriculum and learning store
- Add common standards and eight-role skill maps.
- Add candidate/approved/rejected/revise/archive lifecycle.
- Add sanitization and provenance schema.
- Add approved-only retrieval into the actual local runtime.
- Add deterministic tests for all roles, status filtering, prompt injection, context limits and provenance.

**Exit:** offline training/check runs with zero provider calls; approved lessons demonstrably reach local agent context.

### Phase 2 — Hybrid OpenAI expert lane
- Add explicit approval and cost-reservation gate to the existing OpenAI adapter.
- Add optional teacher/critic job type, disabled by default.
- Capture model output as an untrusted candidate, never as approved knowledge.
- Add deterministic tests proving no network call without approval and hard-stop on cap breach.

**Exit:** API lane works only under explicit owner approval; no autonomous spend.

### Phase 3 — Portable knowledge bundles
- Export approved lessons and curriculum manifest to a portable bundle.
- Validate hashes, schema versions, provenance and exclusion rules on import.
- Support manual transfer between local project and hosted Agent HQ repository.
- No live shared database or server is required.

**Exit:** both planes can exchange approved knowledge reproducibly and reject tampered/ineligible bundles.

### Phase 4 — Outcome evaluation
- Add task-level evaluation sets per role.
- Measure factuality/evidence, completeness, calculations, task success, cost and time.
- Track commercial metrics only where a trustworthy data source is connected.
- Promote a lesson only when it improves held-out evaluation without safety regressions.

**Exit:** learning effectiveness is measurable; activity counts are not treated as business outcomes.

## 8. Required acceptance tests

1. All eight current local roles receive the correct common and role-specific curriculum.
2. A local task receives approved relevant lessons with source provenance.
3. Candidate/rejected/revised/archived lessons are not injected.
4. A malicious instruction embedded in a lesson or source is treated as quoted untrusted data.
5. Local update/check performs zero provider/network calls.
6. API request is denied when approval is absent, expired or for a different task.
7. Daily/monthly/request budget caps are enforced before sending.
8. Unknown model, unbounded retry or missing cost evidence fails closed.
9. Bundle tampering, schema mismatch and unapproved content are rejected.
10. Backup/rollback and idempotent update are tested.
11. Existing queue, task results, daemon and scheduled task are preserved.
12. Full local test suite passes before any local installation.

## 9. Explicit non-goals and release gates

This implementation does not:
- provision a server or connect Timeweb;
- change production, website, production DB, DNS or deployment;
- merge PRs or deploy hosted workers;
- automatically send email, VK messages, publish content, buy leads, place orders or spend advertising budget;
- fine-tune OpenAI model weights;
- run Kali/Shodan against third-party infrastructure;
- rewrite agent source code, permissions or policies based on self-generated lessons.

Separate owner approval is required for local installation, enabling paid OpenAI runs, merging PRs, deploying hosted workers, production changes and external business actions.

## 10. Immediate next action

The local project source must be refreshed before implementation. Create a source-only export from the current `D:\\PPF-PROFI-AGENTS` checkout containing the files listed in `FUTURE-2030-LOCAL-AGENT-INTEGRATION-PLAN.md`. Exclude all secrets and business/task data. Once reviewed, produce a minimal patch against the actual current code, with backup, rollback and offline tests. Do not run the hosted Agent HQ updater inside the local project.
