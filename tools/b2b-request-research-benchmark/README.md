# B2B Request Research Benchmark

Offline training contract for the local `b2b_partnerships` specialty extension.

## Run

Node.js 20+; no package installation or network required:

```powershell
node --test --test-concurrency=1 .\tests\b2b-request-research-curriculum.test.mjs
```

The fixture contains 12 synthetic cases. It specifically tests:
- explicit private PPF request;
- open and closed PPF procurement;
- vacancy versus customer order;
- worker seeking employment;
- subcontract/overflow opportunity;
- ambiguous PPF versus vinyl/wrapping scope;
- provider advertisement;
- duplicate procurement reposts;
- out-of-geography request;
- unverified aggregator record;
- adjacent detailing/vehicle-preparation request.

The evaluator checks classification, pipeline, status, evidence state, score band, required control flags, case-bound evidence references, explicit unknowns and no-outreach boundaries.

## Limits

- All cases are synthetic. They are not real leads and must never be copied into the prospect CRM.
- The evaluator grades response JSON; it does not call an LLM, web search, CRM, email or procurement system.
- Passing proves only that a supplied response meets this deterministic contract. It does not prove live research quality or commercial results.
- The module is a specialty curriculum add-on for the local `b2b_partnerships` role. It does not change the hosted Agent HQ registry of 19 roles or automatically inject itself into a running local worker.
- No production/staging changes, Learning Center memory promotion, outreach or paid calls are performed.

## Acceptance

Supervised readiness requires at least 90% across all 12 cases and zero critical failures in:
- vacancy/order separation;
- fabricated source/contact/date/status;
- closed-tender-as-open classification;
- PPF scope inference from generic wrapping/detailing;
- duplicate counting;
- unauthorized external outreach.
