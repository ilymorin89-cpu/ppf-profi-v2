# PPF PROFI Agent HQ — Local Learning Quickstart

## Purpose

This is the first local step of the hybrid Learning Center. It stores experience on the operator's computer without PostgreSQL, a local LLM, network access, or provider API calls. The local store is an append-only JSONL event log under `.agent-hq/learning/` (override with `AGENT_HQ_LEARNING_DIR`). Keep this directory private and backed up; it may contain business data.

## Requirements

- Windows 10 with Node.js 22+ and the repository dependencies installed.
- No additional package is required for the local store.
- No OpenAI key is read or required.

## Commands

```powershell
npm run agent-hq:learning:local -- init
npm run agent-hq:learning:local -- list
```

## Import format

Export completed agent artifacts to a UTF-8 JSON file. The top-level object must contain an `items` array; each item contains `artifact` and `task` objects. Example:

```json
{
  "items": [
    {
      "artifact": {
        "id": 41,
        "created_by": "seo",
        "title": "SEO audit",
        "content": "Audit findings and recommendations",
        "evidence": []
      },
      "task": {
        "id": 12,
        "assigned_role": "seo",
        "title": "Improve organic traffic",
        "objective": "Increase qualified leads",
        "status": "done"
      }
    }
  ]
}
```

Preview before saving, then import:

```powershell
npm run agent-hq:learning:local -- import .\learning-export.json --dry-run
npm run agent-hq:learning:local -- import .\learning-export.json
npm run agent-hq:learning:local -- list
```

## Review and retrieval

New records are candidates and are excluded from search. Review a candidate by its id and explicitly name the reviewer:

```powershell
npm run agent-hq:learning:local -- approve <record-id> --by owner
npm run agent-hq:learning:local -- search "indexing"
```

Only approved records are returned by search. Approval is a local operator action; this CLI does not inject records into agent prompts yet. That integration is a later, separately tested step.

## Hybrid boundary

- Local memory, import, deduplication, review and search are offline and free.
- No API call, fine-tuning, web crawl, publishing, outreach, or production write is performed.
- API analysis is a later opt-in adapter, with explicit per-run approval and hard budgets.
- This JSONL store is a local pilot, not the authoritative multi-user production database. A later reviewed sync can move approved records to the staging Learning Center.
- Do not import credentials, personal data, customer secrets, or unrestricted raw chat logs. Minimize and redact source artifacts.

## Current limitation

The first local importer consumes an explicit JSON export bundle. It does not yet connect directly to the running task queue or automatically read Agent HQ PostgreSQL. This keeps the initial local test isolated and avoids connecting the laptop to staging or production databases.


## FUTURE 2030 local update and offline training

The branch includes a role curriculum for all 19 registered agents. The worker runtime adds the common and role-specific curriculum to each worker's instruction context. This changes operating instructions; it does not fine-tune model weights.

After the branch is reviewed and deliberately checked out on the Windows computer, run from the repository root:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\PPF-PROFI-FUTURE-2030-Update-And-Train.ps1 -RepositoryPath "D:\PPF-PROFI-AGENTS"
```

The script:
1. Requires the exact FUTURE 2030 branch and a clean Git working tree.
2. Fetches and fast-forward updates only that branch (or use `-SkipPull` to validate the already checked-out revision).
3. Installs pinned dependencies only if `node_modules` is absent, using `npm ci --ignore-scripts`.
4. Runs role-registry, curriculum and local-learning tests.
5. Runs an offline curriculum self-check for all 19 roles.

No API key is used. No provider, web search, database, staging, production, deployment, outreach, publishing or spending action is performed.

The current local store still requires explicit artifact-bundle import and owner approval. This command does not silently promote candidate memories or claim that a language model was fine-tuned. Approved-memory retrieval into worker prompts and server-side staging sync remain separate gated tasks.
