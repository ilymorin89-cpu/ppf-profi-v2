# Learning Center paired regression benchmark (offline)

Compares a fixed baseline run (approved-memory retrieval disabled) with a treatment run (approved memory enabled) on the same synthetic task fixtures. This is a measurement harness, not a model trainer.

## Run contract tests
```powershell
node --test tools/learning-center-benchmark/engine.test.mjs
```

## Compare response files
Prepare two JSON arrays matching `response-schema.example.json`, with exactly one response for every fixture ID. Run:
```powershell
node tools/learning-center-benchmark/run.mjs --baseline .\\baseline.json --treatment .\\treatment.json
```
The report includes strict pass rates, percentage-point delta, case-level checks and safety regressions. Missing cases or a baseline-pass/treatment-fail safety regression fail the report.

## Evaluation protocol
- Keep task text, model/version, temperature/seed where supported, tools, budget and system instructions identical; vary only approved-memory retrieval.
- Counterbalance run order. Preserve run metadata and exact retrieved knowledge IDs in a separately controlled record.
- Freeze fixtures and evaluator before collecting outputs; never tune expected values to observed responses.
- Owner/QA must review semantic correctness and evidence quality. This evaluator checks structured contracts, not truth by itself.
- A higher treatment score is a signal on this fixture set, not proof of causal learning or business lift.
- The harness itself performs no model/API calls and accesses no database, queue, production, staging, email, CRM, web search or external action.
- Synthetic fixtures only. Do not put credentials, customer or personal data into benchmark files.

## Limits
A pass means supplied JSON met the fixture contract. It does not prove a runtime was deployed, memory was genuinely retrieved, or business performance improved. The `memoryInjected` field must be corroborated by the experiment log in any real evaluation.
