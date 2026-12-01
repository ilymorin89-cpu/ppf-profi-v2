# B2B Agent Benchmark — offline harness

This folder contains a machine-readable 30-case synthetic benchmark and a deterministic response evaluator.

## Run

Requirements: Node.js 20+; no npm install.

```powershell
node --test .\\tools\\b2b-agent-benchmark\\engine.test.mjs
```

The evaluator is a contract checker. It accepts a JSON array of agent responses keyed by `scenarioId`; see `response-schema.example.json`. It checks expected disposition, score band, required control flags, evidence ledger, explicit unknowns, next action, draft-only boundary and arithmetic cases S18–S20.

## Important limits

- This harness does **not** call or execute an LLM/agent. It grades supplied response JSON only.
- It does not connect to queues, PostgreSQL, CRM, email, web search, Kali, Shodan, schedulers or production.
- It uses fictional scenarios only. It must not be used as a real prospect list.
- The hosted repository registry currently contains 19 roles; it does not contain a dedicated `b2b_partnerships` role. The local eight-role runtime is not present in this repository snapshot, so no local-role integration is claimed.
- Existing quote code is a website calculator contract, not a complete B2B contribution-margin model. The benchmark's margin tests are intentionally isolated and use only their synthetic inputs.
- No test result is claimed until run in Node/CI with recorded logs.

## Role mapping for future orchestration

Potential hosted roles based on the actual registry descriptions: `coordinator` (decomposition), `growth` (commercial experiment), `analytics` (funnel/economics), `qa_security` (independent acceptance), `fact_checker` (evidence verification), and `community_manager` (communication drafts). This is a proposed division of work, not an existing B2B workflow or permission grant.

## Output

Use `evaluateBatch(scenarios, responses)` from `engine.mjs`. Any missing case or failed mandatory check yields batch status `FAIL`. Do not tune expected assertions against the responses being accepted; retain a held-out regression subset.
