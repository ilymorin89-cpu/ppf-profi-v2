# Learning Center paired regression benchmark

The offline benchmark compares two paired conditions on the same fixed synthetic cases:

- **Baseline:** approved-memory retrieval disabled.
- **Treatment:** approved-memory retrieval enabled.

The fixture contract covers role scoping, source provenance, conflicting evidence, validity windows, explicit uncertainty, external-action and paid-call prohibitions, and owner-approval boundaries.

Run the contract suite with:

```powershell
node --test tools/learning-center-benchmark/engine.test.mjs
```

To compare response JSON files, see [the harness README](../../tools/learning-center-benchmark/README.md).

A measured score delta is only a result on this frozen test set. It is not proof of causal learning, runtime deployment, or business lift. Semantic correctness and evidence quality require owner/QA review. The harness performs no model calls and does not access databases, queues, staging, production, or external services. Use synthetic data only.
