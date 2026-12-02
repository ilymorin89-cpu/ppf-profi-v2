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
