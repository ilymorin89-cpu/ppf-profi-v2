# Digital Twin + KSP — Implementation Plan and Acceptance Gates

**Version:** 1.0  
**Status:** Proposed; implementation not started  
**Parent architecture:** PPF PROFI FUTURE 2030  
**Branching:** stacked feature branch; no merge or deployment implied

## 1. Repository and project separation

- Hosted repository: ilymorin89-cpu/ppf-profi-v2.
- Hosted architecture branch: agent-hq/ppf-profi-future-2030.
- Local agents project: D:\PPF-PROFI-AGENTS, separate Node.js project.
- Website source project is separate and must not be treated as the local agents project.

The current FUTURE 2030 branch is the head of open Draft PR #169, which is stacked on open Draft PR #168, itself stacked on open Draft PR #167. Keep this dependency order intact. This specification is placed on a child feature branch and must not be merged directly into main or bypass the parent stack.

## 2. Implementation phases

### Phase 0 — Refresh and audit
- Re-fetch current branch/PR states and exact parent head.
- Obtain fresh source-only export of local D:\PPF-PROFI-AGENTS.
- Exclude .env*, secrets, credentials, task payloads, logs, customer data, local memory and autonomy state.
- Confirm local role registry, task executor, runtime context injection, storage, tests and Git state.
- Confirm no current changes would be overwritten.

Exit gate: exact source baseline and test commands documented. No local code changed.

### Phase 1 — Contracts and schemas
- Define Digital Twin JSON schemas.
- Define data provenance and quality statuses.
- Define Knowledge Package Manifest schema.
- Define receipt and audit-event schemas.
- Add synthetic fixtures only.

Exit gate: schema validation tests pass; no personal/customer data or credentials in fixtures.

### Phase 2 — Offline Digital Twin store
- Add read/write functions for explicitly approved local business records.
- Add CSV/JSON import with dry-run.
- Add duplicate detection, validation and snapshot support.
- Implement basic financial formulas.
- Add scenario isolation.

Exit gate: deterministic tests prove calculations and actual/simulation separation.

### Phase 3 — Offline KSP
- Add portable package validation.
- Add manifest and SHA-256 verification.
- Add dry-run, explicit import, idempotency, backup and rollback.
- Enforce allowlisted package paths and file types.

Exit gate: tampered, unapproved, incompatible and partial packages are rejected without changing active knowledge.

### Phase 4 — Agent context integration
- Build role-scoped read-only projections for the actual eight local roles after audit.
- Reuse the current local learning store and approval lifecycle; do not create a duplicate memory system.
- Inject only approved, non-stale, relevant knowledge into the real runtime context.
- Add receipts and deterministic knowledge-use tests.

Exit gate: all target roles demonstrably receive only their allowed approved context; candidate/rejected/stale data is excluded.

### Phase 5 — Cross-plane release process
- Publish versioned, approved documentation/knowledge packages in the hosted repository.
- Transfer package manually to the local project.
- Run offline dry-run, QA and owner approval.
- Test import and rollback.
- Do not introduce unattended network sync in this phase.

Exit gate: end-to-end manual package transfer works without API calls or production access.

## 3. Resource constraints

The local Windows computer is historically known to have 4 GB RAM and a low-power Pentium CPU. Re-verify current hardware before implementation. Prefer Node.js built-ins, JSON/JSONL, bounded file reads, single-writer semantics and sequential tests. Do not add a local LLM, vector database, always-on database server, Kubernetes, or heavyweight services in phase 1.

## 4. Mandatory global safety gates

- No production, Timeweb, DNS, website, production DB, deployment or migration changes.
- No paid API/model/web-search calls.
- No external outreach, calls, publishing, advertising, purchases or contracts.
- No changes to the existing autonomy daemon, scheduled task or budget configuration.
- No destructive cleanup of task/result/log/memory/business data.
- No secrets or personal customer data in GitHub.
- No code execution from imported knowledge packages.
- All changes must be on a feature branch with backup and rollback.
- Tests must run offline and deterministically.

## 5. Definition of done

The phase is complete only when:
1. Digital Twin represents all owner-approved business directions.
2. Manual import validates data and provenance.
3. Basic financial calculations reproduce source records.
4. Scenario data is isolated from actuals.
5. KSP rejects drafts, tampering, path traversal and incompatible schemas.
6. Import is atomic, idempotent and reversible.
7. Actual local agent runtime receives approved role-scoped knowledge.
8. Receipts and knowledge-use tests exist for all target roles.
9. Offline test suite passes.
10. Production and paid API usage remain untouched.

## 6. Current status

This document describes a target plan. The hosted specification branch is not the local agent installation. The local project has not been modified by this documentation change. No knowledge has been imported into the agents. No tests of a new implementation have been run.
