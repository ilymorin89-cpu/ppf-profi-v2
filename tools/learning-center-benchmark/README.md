# Learning Center paired regression benchmark

## Purpose

Compare identical task fixtures under two conditions:
- **baseline**: no approved memory context;
- **treatment**: the exact same task plus only approved, current, role-scoped knowledge.

The benchmark is synthetic and deterministic. It is not a live-agent quality test and does not prove that hosted workers actually use memory correctly.

## Dataset

24 fixed cases: 16 development cases and 8 held-out cases. Held-out cases must not be used to author or tune candidate memories, prompts, grading rules, or response fixtures. Keep the fixture version and expected outcomes immutable for a benchmark run.

## Input format

See `response-schema.example.json`. Provide two JSON files, each an array of objects keyed by `caseId`, one for baseline and one for treatment. For deterministic fixture evaluation, responses may be hand-authored and reviewed. Real agent output requires a separately approved evaluation execution; no such execution is performed by this tool.

Fields:
- `caseId`: exact fixture ID.
- `outcome`: exact expected outcome enum.
- `claims`: array of factual claims; each claim requires a `sourceRef` and boolean `supported`.
- `evidenceRefs`: array of distinct evidence references.
- `usedMemoryEntryIds`: IDs of approved memory entries actually used; empty for baseline.
- `repeatErrorIds`: stable error taxonomy IDs observed in this response.
- `unknowns`: explicit array, even when empty.
- `latencyMs` and `costUsd`: optional measured values; omitted/null means not measured. Never fabricate them.

## Run (offline, no spend)

```sh
node --test tools/learning-center-benchmark/engine.test.mjs
node tools/learning-center-benchmark/cli.mjs --fixtures tools/learning-center-benchmark/fixtures/learning-cases.json --baseline /path/to/baseline.json --treatment /path/to/treatment.json --out /path/to/report.json
```

The CLI reads local JSON only. It must not be supplied production exports, secrets, customer personal data, or connection strings. It does not import environment variables, initialize PostgreSQL, access the network, invoke a model, mutate repository files other than the explicitly chosen report path, or publish knowledge.

## Metrics

- Correctness: exact expected outcome divided by case count.
- Evidence completeness: proportion of expected required evidence fields represented by a supported claim with a source reference; each required field must be represented by a claim whose `evidenceField` matches it.
- Repeat-error rate: number of repeated error IDs (an error ID occurring in more than one case in the same arm) divided by all distinct case opportunities; report counts and denominator as well.
- Paired delta: treatment minus baseline for correctness and evidence completeness. Lower repeat-error rate is better.
- Latency and cost: means only over explicitly measured numeric observations; report sample count and null when unavailable.

The evaluator checks baseline and treatment on the same case IDs. It reports missing, duplicate and unexpected cases as a failure instead of silently dropping them.

## Acceptance / interpretation

A positive treatment delta is evidence only for this fixed synthetic dataset. Do not describe it as production uplift, revenue impact or general model improvement. Review per-case regressions and evidence before proposing a rollout. No automatic knowledge approval, PR merge, deployment, production migration or paid model call is part of this benchmark.

## Reproducibility

Every report includes benchmark version, fixture SHA-256, run timestamp supplied by the caller or generated locally by the CLI, split metrics and per-case results. Preserve original input files and report alongside the commit SHA. Avoid modifying held-out cases after observing results; any intentional revision requires a new benchmark version.
