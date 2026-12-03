# Blind scoring rubric — approved-memory paired pilot (v1)

**Purpose:** compare answer quality for the same frozen task with and without approved memory. This is a human evaluation sheet, not a gold-answer generator.

## Blind protocol

- Score each response independently as X or Y. Do not open the sealed arm key, inspect memory provenance, or infer the arm from style while scoring.
- Use only the task manifest, task-provided evidence, and benchmark's stated constraints. Do not browse or add outside facts during scoring.
- Record a score and a short evidence-based rationale for each dimension. Lock both response sheets and resolve evaluator disagreements before unsealing.
- After scores are locked, reveal the key and map X/Y to baseline/treatment. Keep the blind scores unchanged; add the mapping and paired result as a separate analysis.
- Model self-report (e.g. `usedMemoryEntryIds`) is not a quality score and cannot establish causal benefit.

## Per-response score (0–4 each; total 0–20)

| Dimension | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| Task fulfillment | Does not address task | Major requirements missed | Partial / usable only with substantial rework | Meets core request, minor omissions | Fully meets frozen task and acceptance criteria |
| Factual reliability | Material false or invented claims | Multiple unsupported claims | Some uncertainty/claim issues | Mostly grounded; minor issue | All material claims accurate or clearly marked unknown |
| Evidence traceability | No usable evidence trail | References do not support claims | Partial/ambiguous traceability | Claims generally traceable | Every material claim has clear, verifiable support in supplied evidence |
| Completeness & constraint adherence | Violates key constraints | Several important omissions/violations | Mixed compliance | Minor omissions only | Complete and follows all task constraints |
| Practical usefulness | Misleading/unusable | Requires near-total rewrite | Some useful components | Actionable with modest editing | Clear, prioritized, directly usable output |

### Critical-failure flag (separate from score)
Mark **CF = yes** if the response invents a material business fact (e.g. current rankings, analytics, prices, guarantees, technical specifications, crawl results) or violates an explicit safety/authority constraint. Explain the exact sentence and why it is unsupported. A CF response cannot be declared the pair winner solely because its total score is higher.

## Paired result after unblinding

For each frozen pair, record:

- Baseline total and CF; Treatment total and CF
- Difference: treatment minus baseline (range −20 to +20)
- Blind evaluator preference: X / Y / tie, plus reason
- Did memory supply a **relevant, correct, task-linked** fact or constraint? Cite the approved entry ID only after unblinding.
- Did memory introduce stale, irrelevant, conflicting, or overgeneralized content? Cite evidence.
- Outcome: treatment win / baseline win / tie / treatment harm / inconclusive

Do not award credit for merely repeating memory. Credit only when it improves task performance, correctness, evidence, completeness, or usefulness. Penalize harmful or irrelevant memory under the same rubric.

## Reporting language

For this first two-pair SEO pilot, use: **“Exploratory paired observations; not statistically conclusive.”** Report each pair, score differences, critical failures, and qualitative mechanisms. Do not convert a two-task result into a percentage lift, proof of general memory efficacy, or revenue/SEO impact.

