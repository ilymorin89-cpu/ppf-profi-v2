# Local approved-memory prompt pack

This opt-in script reads actual approved/current role memory through the same narrow worker capability used at runtime. It is not a model benchmark execution: it assembles paired prompts for a separately approved evaluator and makes zero paid calls.

## Safety boundary
- Uses the task-role worker LOGIN, not supervisor credentials or direct Learning Center table access.
- Requires explicit staging-read opt-in and verifies URL and live database name exactly as agent_hq_staging; also verifies authenticated role.
- Runs a read-only transaction. No migrations, inserts, updates, task queue actions, approval changes or deployments.
- Accepts at most 12 frozen tasks for one role. Gold labels, rubric, required evidence and expected outcomes are rejected at the prompt boundary.
- Baseline and treatment share a task hash. Baseline gets no memory; treatment gets approved context and a separate trace of entry ID/version/scope/content hash.
- Prompt pack contains internal approved-memory text. Keep it private; output uses exclusive creation and will not overwrite.

## Local no-call run
Prepare a JSON manifest with schemaVersion 1 and tasks containing pairId, role, and only blind task fields (title, objective, expected_output, acceptance_criteria, attempts, max_attempts).

Set local environment variables without sharing credentials:
- LC_BENCHMARK_ROLE=seo
- LC_BENCHMARK_ROLE_DATABASE_URL=<role-specific LOGIN URL for agent_hq_staging>
- LC_BENCHMARK_TASKS=<path to frozen manifest>
- LC_BENCHMARK_PROMPT_PACK=<new private output path>
- LC_BENCHMARK_CONFIRM_STAGING_READ=YES

Run: node tools/learning-center-benchmark/build-approved-memory-pack.mjs

The generated pack is preparation, not a result. A real paired run requires a pinned model, sealed grader, randomized arm order, strict spend cap and owner approval before any API calls. Do not tune against held-out cases.
