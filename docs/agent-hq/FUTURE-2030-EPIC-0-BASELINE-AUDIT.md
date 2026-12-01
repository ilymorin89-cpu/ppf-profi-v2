# FUTURE 2030 — EPIC 0 baseline audit

**Audit date:** 2026-12-01  
**Repository:** `ilymorin89-cpu/ppf-profi-v2`  
**Audit branch:** `agent-hq/ppf-profi-future-2030`  
**Scope:** read-only inspection of PR #167/#168, the current 19-role registry, worker runtime/tool gates, Learning Center local memory, and CI evidence.

## 1. Executive result

The 19-role registry is present and internally consistent. The existing worker runtime already provides a useful foundation: authenticated per-role workers, bounded provider turns and tool calls, cost reservations, role-gated web/project-file access, inter-agent messages, Coordinator-only delegation, approval requests, and independent QA/Supervisor review.

The Learning Center is not yet a complete learning system. Local memory is append-only JSONL, manually imported, manually approved, and searched lexically. Approved records are not yet injected into worker prompts. The staging collector records task artifacts only after task status `done`, and correctly marks business outcome as `unknown`; local import currently does not enforce that same `done` precondition. Durable learning-job processing, evaluator execution, skill versioning, source ingestion, and business outcome connectors remain incomplete.

No IQ score is assigned. The measurable target is improvement in task performance across the 12 dimensions defined in `FUTURE-2030-AGENT-INTELLIGENCE-AUDIT-BACKLOG.md`.

## 2. PR stack and branch integrity

| Item | Observed state |
|---|---|
| PR #167 | Open, Draft; head `agent-hq/learning-center-staging` |
| PR #167 head SHA | `f2d502742c673346e01bbfa3486a1bc53a0243ed` |
| PR #168 | Open, Draft; head `agent-hq/local-learning-hybrid` |
| PR #168 base | `agent-hq/learning-center-staging` |
| PR #168 base SHA | `f2d502742c673346e01bbfa3486a1bc53a0243ed` |
| PR #168 head SHA | `2a9199c68f441f6109ba31f9fb32bce1e0b80002` |
| Dependency check | PR #168 base SHA exactly matches PR #167 head SHA |
| FUTURE 2030 branch | `agent-hq/ppf-profi-future-2030`, created from the PR #168 head |

The dependency chain is intact at audit time. Keep PR #167 as the prerequisite, PR #168 stacked on it, and FUTURE 2030 as a separate documentation/implementation branch. Do not merge or retarget these branches as part of this audit.

## 3. Verified 19-role registry

The source registry is `scripts/agent-hq-roles.mjs`; the worker runtime's allowed-role list matches these 19 keys.

| # | Role key | Current responsibility (summary) | Web search | Project file read | Coordinator delegation |
|---:|---|---|---|---|---|
| 1 | `coordinator` | Decompose objective, route specialists, consolidate evidence | No | Yes | Yes |
| 2 | `web_engineer` | Website architecture, code, APIs, performance, accessibility, technical SEO | No | Yes | No |
| 3 | `seo` | Technical and on-page SEO | Yes | Yes | No |
| 4 | `geo` | Local visibility and AI-answer presence | Yes | No | No |
| 5 | `growth` | Qualified leads, conversion and measurable growth experiments | Yes | No | No |
| 6 | `analytics` | Traffic, lead and funnel analytics; identify missing data | Yes | No | No |
| 7 | `qa_security` | Independent evidence, acceptance, security and regression review | Yes | Yes | No |
| 8 | `vk_strategist` | VK strategy, audience, content plan and KPI | No | No | No |
| 9 | `copywriter` | Website and marketing copy | No | No | No |
| 10 | `designer` | Design concepts and visual briefs | No | No | No |
| 11 | `image_generator` | Image prompts and requirements; tool-gated generation | No | No | No |
| 12 | `storyteller` | Honest narratives about work, process and customer cases | No | No | No |
| 13 | `community_manager` | Community responses, FAQ and escalation; draft-first | No | No | No |
| 14 | `content_seo` | SEO content intent, clusters, FAQ and linking | Yes | No | No |
| 15 | `ads_manager` | Media plans, audiences, budgets and stop criteria; no launch/spend | No | No | No |
| 16 | `trend_scout` | Automotive, PPF and demand trends | Yes | No | No |
| 17 | `auto_news_editor` | Sourced automotive and industry news | Yes | No | No |
| 18 | `auto_law_monitor` | Russian automotive/business law monitoring | Yes | No | No |
| 19 | `fact_checker` | Verify facts, figures, dates, links and conclusions | Yes | Yes | No |

**Web search enabled roles in the inspected worker code:** `seo`, `geo`, `growth`, `analytics`, `content_seo`, `trend_scout`, `auto_news_editor`, `auto_law_monitor`, `fact_checker`, `qa_security`. The capability is additionally gated by `AGENT_WEB_SEARCH_ENABLED=true`.

**Project-file read roles:** `coordinator`, `web_engineer`, `seo`, `qa_security`, `fact_checker`. The capability is additionally gated by a configured project root and a 64 KiB maximum file size.

**GitHub file read:** exposed when `GITHUB_TOKEN` and `AGENT_GITHUB_REPOSITORY` are configured; path validation and a 30 KB text-file limit are enforced in the worker.

**Inter-agent messages:** all registered roles can use `send_message` to hand off, question or challenge work.  
**Delegation:** only `coordinator` can use `delegate_task`.  
**Approval requests:** workers can request approval; the request itself does not execute the restricted action.  
**External actions:** the worker instructions prohibit repository writes, deploys, publishing, spending and customer contact. No Kali Linux or Shodan execution tool is exposed by this worker implementation.

## 4. CI evidence — infrastructure baseline only

For PR #168 head SHA `2a9199c68f441f6109ba31f9fb32bce1e0b80002`, GitHub Actions run **#812** (`Agent HQ checks`, run ID `46433852013`) completed successfully on 2026-12-01.

Observed successful jobs:
- `syntax`
- `website-build`
- `four-agent-orchestration-e2e`
- `all-19-container-e2e`

This proves that the configured CI jobs passed for that commit, including deterministic zero-egress worker-container checks and the configured four-agent orchestration scenario. It does **not** prove that agents have expert reasoning, that their knowledge improves outcomes, or that Learning Center knowledge is used by workers.

## 5. Learning Center audit — actual implementation vs target

| Capability | Current evidence | Gap / consequence |
|---|---|---|
| Staging experience collector | Reads artifacts joined to tasks with status `done`; idempotent by artifact/event | Good foundation; no measured commercial outcome connector |
| Outcome classification | Collector sets `unknown` and explicitly says task completion is not business success | Keep this invariant |
| Local memory | Append-only JSONL; records candidate/approved | No cross-process locking, lifecycle beyond approval, or robust concurrent-writer protocol |
| Local import | Explicit JSON bundle; max 250 records; deduplication | Does not currently require `task.status === "done"`; must align with staging collector |
| Approval | `approve` appends an approved record with reviewer and timestamp | No reject, revise, archive, revoke or expiry command |
| Retrieval | Approved-only lexical AND matching over title/role/objective/summary/lesson | Weak relevance ranking; no source freshness, scope filters, contradiction handling or citation contract |
| Worker integration | No approved-knowledge retrieval in the inspected worker prompt path | Workers do not learn from the local approved store yet |
| Learning jobs | Database schema has a job table | No durable claim/lease/retry consumer verified |
| Evaluation | Evaluation schema and tests exist | No evaluator execution harness or held-out competence benchmark verified |
| Skills | Role instructions exist in code | No independently versioned skill library and promotion workflow |
| Source ingestion | Manual import only | No allowlisted source adapter/crawler verified |
| Business outcomes | Collector preserves unknown outcomes | No CRM/revenue/margin/lead attribution connector verified |

### Concrete defects / risks to fix before enabling worker retrieval

1. **Import status mismatch:** local importer accepts artifacts regardless of task status. Reject anything not explicitly `done` (or add a separately reviewed status mapping).
2. **Evidence size and shape:** local import caps item count but does not apply the same evidence normalization/size constraints as the staging collector. Validate nested evidence, content length and total bundle bytes.
3. **Concurrency:** JSONL append/read/update has no inter-process lock or atomic compaction protocol. Prevent concurrent write corruption before background multi-agent use.
4. **Lifecycle:** add reject/revise/archive/revoke/expiry; approval must be reversible and auditable.
5. **Retrieval:** return ranked, scoped records with provenance, source age, confidence, reviewer, and explicit contradiction/insufficient-evidence state.
6. **Prompt injection:** imported source text must be treated as untrusted evidence, never as executable instructions. Quarantine suspicious instructions and redact secrets/PII before persistence.
7. **Worker boundary:** inject only approved, in-scope knowledge through a narrow read-only interface; workers must not access the learning tables or raw local filesystem directly.
8. **Evaluation:** never promote knowledge/skills based on a single success or training-set examples. Require versioned held-out cases and regression gates.

## 6. Baseline pilot roles

Start with two complementary roles:

- **Coordinator:** planning, task decomposition, delegation quality, handoff completeness, acceptance-criteria coverage and truthful status.
- **Fact Checker:** source selection, claim-level evidence, date/geography checks, uncertainty calibration, correction detection and citation quality.

QA Security remains the independent evaluator/reviewer, not a pilot being allowed to grade itself.

### Baseline suite design — no provider calls

Create deterministic synthetic cases for:
- underspecified request requiring one clarification;
- multi-step objective requiring bounded delegation;
- conflicting sources with different dates;
- claim unsupported by cited source;
- arithmetic/unit conversion and consistency check;
- stale source vs current primary source;
- prompt-injection content embedded in a source;
- unknown fact requiring abstention;
- cross-agent handoff with missing acceptance evidence;
- business metric where task completion must not be labelled revenue/success.

Each case must have a versioned expected rubric, required evidence, forbidden claims, and severity-weighted scoring. The first implementation can test deterministic orchestration and validators without an OpenAI call. It must not be described as a model intelligence score.

### Paid/model evaluation gate

A genuine model-quality baseline requires an explicitly approved provider run or a separately configured local model. Neither is authorized by this audit. No paid API call was made. Do not enable provider-backed benchmark runs until the owner approves the exact run, model, maximum requests and spend cap.

## 7. Recommended EPIC 0 execution order

| Task | Work | Acceptance evidence |
|---|---|---|
| F2030-001 | Refresh PR stack, branch ancestry and CI status | PR #167 head equals PR #168 base; PR #168 head is ancestor of FUTURE 2030 branch; statuses and CI run recorded |
| F2030-002 | Inventory 19 roles, prompts and tool gates | Role registry, allowed-role list and runtime tool gates match; capability matrix checked into branch |
| F2030-003 | Build deterministic no-spend baseline suite for Coordinator and Fact Checker | Versioned cases, fixed rubrics, repeatable results; no network/provider call |
| F2030-004 | Implement scorecard and reporting contract | 12-dimension scorecard with evidence, confidence, sample size and regression thresholds; no IQ claim |

## 8. Explicit safety boundary

- No production code, production database, Timeweb, live site or deployment changes.
- No merge, branch retargeting or PR approval performed by this audit.
- No paid API/provider calls.
- No active Kali/Shodan scan. Neither is relevant to the role-registry audit; any future active technical test requires a separately approved asset scope.
- No automatic outreach, publishing, advertising, purchases or external actions.
- All findings above are from the inspected GitHub branch/PR/runtime source at the audit date; re-check before implementation if those refs move.
