# Frozen two-pair task manifest for the approved-memory pilot

This manifest is the proposed first tiny task set for the SEO worker role. It contains only task instructions and output expectations: no gold answers, grading rubric, hidden labels, customer records, credentials, or database data.

## Freeze / review
- Manifest version: v1; SHA-256 should be recorded by the local operator before prompt-pack generation.
- Role: `seo`; both pairs must use the dedicated SEO worker LOGIN against `agent_hq_staging`.
- Before running the pack builder, the owner should review the task wording and confirm these two tasks are representative of the work the SEO agent is expected to do.
- The resulting pack will embed the exact approved memory snapshot. Keep that artifact private and do not upload it to GitHub or this chat.

## Safe sequence
1. Fetch this branch on the designated local machine.
2. Set `LC_BENCHMARK_TASKS` to the manifest path and the documented role/staging-only variables.
3. Run `build-approved-memory-pack.mjs` with `LC_BENCHMARK_CONFIRM_STAGING_READ=YES`; this performs a read-only role-scoped staging retrieval and zero model calls.
4. Review the pack privately: confirm database and role, task hashes, baseline memory count zero, and treatment memory provenance.
5. Only after the pack is available and reviewed, pin a model and its current pricing, then run the separately opt-in paid pair runner. Maximum two pairs / four calls and hard ceiling USD 0.10. Stop if preflight exceeds the cap.
6. Seal the assignment key; score X/Y blind using a rubric prepared before viewing outputs. Do not treat raw responses or a tiny pilot as proof of business lift.

The remote GitHub connector cannot access the user's local Windows filesystem or private staging credentials. Therefore this branch prepares the reviewed manifest; it does not claim that a real staging prompt pack has been generated or that a paid benchmark has run.
