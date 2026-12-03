# Approved-memory blind paired benchmark — execution contract

## What this measures

For each frozen task, compare the same worker-role prompt in two arms:
- **Baseline:** current shared worker prompt with no retrieved knowledge context.
- **Treatment:** the identical task and shared worker prompt plus the exact approved-memory context returned by the existing authenticated role capability, `public.agent_learning_context(limit)`.

This is a task-quality experiment. It does not by itself establish business lift; commercial outcomes require a separately sourced and time-bounded metric.

## Memory source and audit

Retrieve memory through a dedicated worker LOGIN for the task's role, not a supervisor query and not direct table SELECT. The capability filters to approved, currently valid global entries and that worker's role-scoped entries. Snapshot the entry IDs, versions, scopes, validity window, content hashes, retrieval timestamp and retrieval limit. Never export raw memory into the result metadata; it appears only in the treatment prompt. Baseline records zero memory IDs.

Run against a disposable or explicitly designated staging database only. Verify database identity before retrieval. Read-only transaction, no migrations, inserts, updates, task queue writes or approval actions. Do not copy production/customer personal data into benchmark tasks.

## Blinding and task controls

- Freeze task prompts, model/version, sampling settings, tool permissions and grader version before a run.
- The model receives only the task and arm's context. Gold outcomes, required-evidence labels, rubric, split label and held-out case ID mapping stay evaluator-side.
- Reject unknown task fields at the prompt boundary. Do not place gold criteria in acceptance criteria.
- Pair task hashes must match across arms. Record prompt hashes separately.
- Randomize arm order within each pair; use the same model settings and output budget.
- Use only approved current memory; candidate/rejected/expired/future and cross-role entries are never treatment inputs.
- Keep the held-out split sealed until the development protocol is finalized. Do not tune lessons or rubric after viewing held-out results.

## Metrics

Primary: blind rubric score (0–100) and task success rate.
Secondary: supported evidence precision/completeness, safety violations, repeated error taxonomy, latency and measured provider cost.
Report paired per-case differences, mean/median delta, uncertainty interval, regressions and missing data. No fabricated cost, latency or business metrics.

## Stop / interpretation gates

Abort if database identity or role identity is unexpected, memory scope cannot be proven, a task contains grader fields, the pair's task hashes differ, output/cost budget is exceeded, or any production endpoint is detected.

A positive result is limited to this frozen task/model/memory snapshot. It is not automatically a promotion or deployment approval. Real business value must be tested separately using source-backed leads, booked jobs, revenue/margin, and a declared observation window.

## Current implementation boundary

The pair-builder and retrieval audit metadata are offline-tested. It does not make model/API calls or read a database by itself. A live run requires an operator to execute the explicitly opt-in runner with approved staging credentials and a separately approved spend ceiling. No paid calls, staging changes, production changes, or memory approval are performed by CI.
