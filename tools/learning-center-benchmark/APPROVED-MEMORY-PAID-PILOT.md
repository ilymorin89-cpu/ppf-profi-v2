# Tiny paid run of actual approved-memory pairs (opt-in)

This runner consumes the private prompt pack created by `build-approved-memory-pack.mjs`. It does **not** connect to PostgreSQL, create prompts from memory, score answers, promote knowledge, or change any environment. CI never executes it.

## Guardrails
- Requires `LC_APPROVED_MEMORY_CONFIRM_PAID=YES`, explicit model, operator-supplied current prices, and a pricing source/date recorded in the output.
- Calls only the official OpenAI Responses endpoint; rejects custom endpoints before sending the key.
- Maximum 2 task pairs / 4 requests, 500 output tokens/request, and a configured USD 0.10 preflight threshold. Token estimation uses UTF-8 byte length plus framing allowance and 30% headroom; this is a conservative estimate, **not a guarantee of final provider billing**. Usage is checked after each response and execution stops if reported cost exceeds the threshold.
- Randomizes baseline/treatment order within each pair and labels responses X/Y. The treatment key and memory provenance are written separately from blind responses, both with restrictive file mode. A separate completion marker is written last and contains hashes of both artifacts; score only when the marker exists and both hashes match. If publication fails, the runner attempts to remove partial files.
- Does not use production, customer data, or held-out grader labels. It outputs unscored blind responses. The benchmark is not complete until an independent blind scoring pass is performed.

## Local execution (only after the staging prompt pack is built and reviewed)

Set these environment variables locally. Never paste or commit credentials or prompt pack contents:
- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `OPENAI_INPUT_PRICE_PER_1M`, `OPENAI_OUTPUT_PRICE_PER_1M` (current model pricing)\n- `OPENAI_PRICING_SOURCE`, `OPENAI_PRICING_AS_OF` (pricing reference and YYYY-MM-DD date)
- `LC_APPROVED_MEMORY_PROMPT_PACK` (private pack)
- `LC_APPROVED_MEMORY_OUTPUT` (new path for blind responses)
- `LC_APPROVED_MEMORY_KEY_OUTPUT` (different new path, keep sealed)\n- `LC_APPROVED_MEMORY_COMPLETE_OUTPUT` (third distinct path; completion marker)
- `LC_APPROVED_MEMORY_MAX_COST_USD=0.10`
- `LC_APPROVED_MEMORY_CONFIRM_PAID=YES`

Run: `node tools/learning-center-benchmark/run-approved-memory-pairs.mjs`

The prompt pack now carries a hash of the frozen source manifest, builder version, normalized task payload, and verified task hash. This PR hardens the runner and tests. The runner has not been executed; no API spend or staging access occurred. Do not treat the small pilot as evidence of business lift.
