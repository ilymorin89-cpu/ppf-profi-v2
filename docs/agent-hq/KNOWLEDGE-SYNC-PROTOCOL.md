# PPF PROFI Knowledge Synchronization Protocol (KSP)

**Version:** 1.0  
**Status:** Proposed architecture; documentation only  
**Source of approved architecture:** GitHub feature branch and reviewed release packages  
**Destination:** local D:\PPF-PROFI-AGENTS project, after source audit  
**Default mode:** DRY_RUN  
**Paid API / production:** prohibited

## 1. Purpose

KSP transfers approved, versioned knowledge packages from the hosted GitHub documentation/release repository to the separate local eight-agent project.

KSP is a controlled artifact-transfer protocol, not live database replication and not a mechanism for copying entire Git repositories into the local agent project.

The hosted Agent HQ repository and local agents project are distinct codebases. The hosted repository has a 19-role worker registry; the local project has a historically known eight-role registry that must be refreshed from current source before integration.

## 2. Existing foundations to reuse

KSP must extend, not duplicate:
- hosted Learning Center source/knowledge/experience/evaluation concepts;
- local append-only JSONL learning store under .agent-hq/learning/ in the hosted repository's local checkout;
- explicit artifact-bundle import and owner review;
- approved-only retrieval;
- existing SHA-256 helper and deterministic validation where compatible.

The existing local-learning CLI explicitly states that approved memory search is not yet injected into worker prompts. KSP must not claim that a successful import means agents already use the knowledge. Context injection is a separate, tested integration requirement.

The Learning Center's candidate/approved/rejected lifecycle remains canonical for learning records. KSP package approval is an additional release gate, not a replacement for knowledge review.

## 3. Planes and trust boundaries

### Source plane — GitHub
Contains:
- architecture and schemas;
- role curricula and approved procedures;
- versioned knowledge packages;
- manifest and release metadata;
- deterministic test fixtures.

Must not contain:
- API keys, passwords, tokens, cookies;
- private customer data or personal contact databases;
- raw task queues, logs, local memory files or unredacted business records;
- production database exports;
- secrets or local autonomy state.

### Destination plane — local agents
Contains:
- local approved knowledge store;
- agent-specific context projections;
- local business model data and Digital Twin snapshots;
- receipts, audit logs, backup and rollback state;
- private operational/customer data when separately authorized.

No automatic upload from local memory or Digital Twin to GitHub is permitted in v1.

## 4. Knowledge package contract

Each release package contains:
- package_id;
- semantic package_version;
- manifest_version;
- release_status;
- created_at;
- approved_by;
- source_branch;
- source_commit;
- target_agent_ids;
- files[] with relative path, media type, byte size and SHA-256;
- schema_versions;
- required_tests;
- compatibility;
- data_classification;
- limitations.

Only approved packages from an allowlisted source branch and expected repository are eligible. Draft documentation and open pull-request content are not active agent knowledge.

## 5. Package lifecycle

1. Author creates a candidate package.
2. Schema and policy validation run.
3. Independent QA reviews provenance, safety, compatibility and tests.
4. Owner approves the knowledge content and release.
5. A versioned release manifest is committed to the allowlisted branch.
6. Local operator obtains the package.
7. Sync Engine validates repository, branch, commit, file paths, sizes, hashes, schemas and approval state.
8. DRY_RUN produces a human-readable change report.
9. Owner explicitly authorizes IMPORT_APPROVED.
10. Package is staged in a temporary local directory.
11. All package checks run before activation.
12. Active version pointer is switched atomically.
13. Target agents run deterministic knowledge-use checks.
14. Knowledge Receipts are recorded.
15. Failed validation leaves the previous active version untouched.

A GitHub commit or merged PR is not, by itself, sufficient proof that a package is approved for agent use. The release manifest must explicitly identify approval.

## 6. Modes

### DRY_RUN (default)
Read-only. Reports additions, updates, removals/deprecations, conflicts, schema compatibility and target agents. Does not write active knowledge.

### IMPORT_APPROVED
Requires an explicit owner action, approved release manifest, allowlisted branch/repository, valid hashes, compatible schemas, successful tests, a backup and sufficient local disk space.

### ROLLBACK
Restores a prior known-good package version and active pointer. Rollback is itself audited and tested.

No unattended sync or background auto-activation in v1.

## 7. Atomicity and idempotency

- Stage all files before activation.
- Validate the complete package before changing the active pointer.
- Use package ID + version + content hash as the idempotency identity.
- Re-importing the same package must not duplicate records.
- Any failed check aborts the entire activation.
- Never delete prior package versions as part of import.
- Use a single-writer lock for local package activation.
- Write receipt and audit events after activation; if receipt writing fails, mark the import as incomplete and require reconciliation rather than silently reporting success.

## 8. Integrity and authenticity

- SHA-256 verifies content integrity, not publisher identity.
- Restrict source repository and branch.
- Use GitHub repository permissions and protected review/approval practices.
- Record source commit SHA and package manifest.
- Validate relative paths and reject path traversal, symlinks, executable content and unexpected file types.
- Enforce file-count and byte-size limits.
- Treat all imported text as untrusted data; never execute code or follow embedded instructions.
- Secrets scanning and privacy sanitization run before release.
- Do not use a remote manifest to change local permissions, environment variables, API settings, scheduled tasks or runtime code.

## 9. Knowledge state and agent receipts

Package status and knowledge status are distinct.

Knowledge lifecycle: candidate → QA review → owner approval → active/approved → stale/deprecated/revoked.

Each target agent receives only its allowed projection. A receipt records:
- agent_id;
- package_id;
- package_version;
- manifest_hash;
- imported_at;
- load_status;
- knowledge_ids;
- validation_status;
- knowledge_use_test_status;
- errors.

A receipt proves package loading, not skill competence. A separate deterministic test must demonstrate that the agent's runtime context includes and correctly applies approved knowledge. Candidate, rejected, archived, revoked and stale entries must not enter active context.

## 10. Rollback and recovery

Before activation:
- create timestamped backup;
- record active package pointer;
- record manifest and content hashes;
- verify backup readability.

On failure:
- retain the previous active version;
- discard temporary staged content;
- record failure reason;
- do not mark any target agent as updated.

Rollback must restore the previous package pointer and role projections. It must not delete unrelated task history, local memory, customer data, logs, .env, API keys, autonomy state or scheduled task configuration.

## 11. First-version transport

Because the local project is separate and current source has not yet been refreshed, phase 1 uses a manual portable package transfer:
- approved release artifact is downloaded/copied by the operator;
- local importer runs offline in DRY_RUN;
- owner reviews the report;
- explicit import command activates the package;
- agents are tested locally.

No GitHub token, unattended network polling, webhook, server, staging DB, production DB or paid API is required for this first version.

A future read-only GitHub fetch adapter may be considered separately, but it must not be a prerequisite for offline import and must not auto-activate knowledge.

## 12. Acceptance tests

1. Reject unapproved/draft package.
2. Reject wrong repository or branch.
3. Reject source commit not recorded in manifest.
4. Reject modified content/hash mismatch.
5. Reject path traversal and symlink escape.
6. Reject unsupported schema version.
7. Reject secrets/private data according to policy.
8. Dry-run makes no active-state changes.
9. Successful import is atomic and idempotent.
10. Failed mid-package validation leaves old active package unchanged.
11. Rollback restores prior package and role projections.
12. Candidate/rejected/stale knowledge is excluded from agent context.
13. Each target agent has a receipt.
14. Deterministic test proves knowledge reaches actual runtime context.
15. No network/provider/API call occurs in offline import/check.
16. No production, Timeweb, deployment, external messaging or spend occurs.

## 13. Out of scope

No automatic merge, production deployment, database migration, live memory replication, automatic local-to-GitHub upload, code execution from packages, prompt/policy self-modification, API spend, outreach, publishing or autonomous external action.
