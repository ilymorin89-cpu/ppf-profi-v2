# Tiny paid run of actual approved-memory pairs (opt-in)

This runner consumes the private prompt pack created by `build-approved-memory-pack.mjs`. It does **not** connect to PostgreSQL, create prompts from memory, score answers, promote knowledge, or change any environment. CI never executes it.

## Guardrails
- Requires `LC_APPROVED_MEMORY_CONFIRM_PAID=YES`, explicit model and operator-supplied current prices.
- Calls only the official OpenAI Responses endpoint; rejects custom endpoints before sending the key.
- Maximum 2 task pairs / 4 requests, 500 output tokens/request, and a hard configured ceiling of USD 0.10. It pre-estimates cost with a 30% input buffer, reserves per-request ceiling, and stops on API errors or incomplete output (no retries).
- Randomizes baseline/treatment order within each pair and labels responses X/Y. The treatment key and memory provenance are written separately from blind responses, both with exclusive creation and restrictive file mode.
- Does not use production, customer data, or held-out grader labels. It outputs unscored blind responses. The benchmark is not complete until an independent blind scoring pass is performed.

## Local execution (only after the staging prompt pack is built and reviewed)

Set these environment variables locally. Never paste or commit credentials or prompt pack contents:
- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `OPENAI_INPUT_PRICE_PER_1M`, `OPENAI_OUTPUT_PRICE_PER_1M` (current model pricing)
- `LC_APPROVED_MEMORY_PROMPT_PACK` (private pack)
- `LC_APPROVED_MEMORY_OUTPUT` (new path for blind responses)
- `LC_APPROVED_MEMORY_KEY_OUTPUT` (different new path, keep sealed)
- `LC_APPROVED_MEMORY_MAX_COST_USD=0.10`
- `LC_APPROVED_MEMORY_CONFIRM_PAID=YES`

Run: `node tools/learning-center-benchmark/run-approved-memory-pairs.mjs`

This PR adds the runner and tests only. It has not been executed; no API spend or staging access occurred. Do not treat the small pilot as evidence of business lift.
