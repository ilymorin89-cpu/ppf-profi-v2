import test from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";
import { randomUUID } from "node:crypto";
import { collectCompletedArtifacts } from "../src/agent-hq/learning/learning-collector.mjs";
import { reviewExperienceForProposal } from "../src/agent-hq/learning/learning-reviewer.mjs";
import { ownerReviewExperience } from "../src/agent-hq/learning/learning-owner-approval.mjs";

test("Learning Center full lifecycle: completed artifact → measured candidate → owner approval → scoped worker retrieval", async t => {
  const ownerUrl = process.env.AGENT_HQ_TEST_DATABASE_URL;
  const workerUrl = process.env.AGENT_HQ_ROLE_TEST_URL_ROLE_SEO;
  if (!ownerUrl || !workerUrl) {
    t.skip("Requires disposable CI PostgreSQL plus authenticated SEO worker URL");
    return;
  }
  assert.notEqual(ownerUrl, process.env.DATABASE_URL, "must never use DATABASE_URL");
  assert.match(new URL(ownerUrl).pathname, /agent_hq_test$/, "only disposable agent_hq_test allowed");
  assert.match(new URL(workerUrl).pathname, /agent_hq_test$/, "worker URL must target disposable test DB");

  const owner = postgres(ownerUrl, { max: 2, idle_timeout: 5 });
  const worker = postgres(workerUrl, { max: 1, idle_timeout: 5 });
  const marker = "learning-full-cycle-" + randomUUID();
  const ids = { task: null, artifact: null, observation: null, experience: null, knowledge: null, sources: [] };
  try {
    const [task] = await owner`
      INSERT INTO agent_tasks(title,objective,expected_output,assigned_role,status,created_by)
      VALUES (${marker},'Synthetic measured Learning Center integration objective',
        'One synthetic artifact is collected and reviewed','seo','done','learning_full_cycle_test')
      RETURNING id
    `;
    ids.task = Number(task.id);
    const [artifact] = await owner`
      INSERT INTO agent_artifacts(task_id,created_by,artifact_type,title,content,evidence)
      VALUES (${ids.task},'seo','test_fixture',${marker},
        'Synthetic test artifact. This content is fixture-only and contains no customer or production data.',
        '[]'::jsonb)
      RETURNING id
    `;
    ids.artifact = Number(artifact.id);

    const collected = await collectCompletedArtifacts({ sql: owner, taskId: ids.task, limit: 1, dryRun: false });
    assert.equal(collected.created, 1, "collector must create one observation/experience from the selected completed artifact");
    ids.observation = collected.records[0].observationId;
    ids.experience = collected.records[0].experienceId;
    assert.ok(ids.experience);

    const [sourceA] = await owner`
      INSERT INTO agent_learning_sources(source_type,title,trust_status)
      VALUES ('business_metric',${marker + ":synthetic-measurement"},'verified') RETURNING id
    `;
    const [sourceB] = await owner`
      INSERT INTO agent_learning_sources(source_type,title,trust_status)
      VALUES ('web',${marker + ":independent-validation"},'verified') RETURNING id
    `;
    ids.sources = [Number(sourceA.id), Number(sourceB.id)];
    const evidence = [
      { type: "business_metric", metric_key: marker, source_id: ids.sources[0] },
      { type: "verified_external_source", url: "https://example.org/synthetic/" + marker, source_id: ids.sources[1] }
    ];
    await owner`
      UPDATE agent_experience_records
      SET outcome_status='success',confidence=0.91,
          lesson='In this isolated synthetic test, a measured outcome and independently verified evidence allow a role-scoped lesson to pass the review gate.',
          evidence=${JSON.stringify(evidence)}::jsonb
      WHERE id=${ids.experience}
    `;
    const [observation] = await owner`SELECT evidence FROM agent_learning_observations WHERE id=${ids.observation}`;
    await owner`
      UPDATE agent_learning_observations SET evidence=${JSON.stringify(evidence)}::jsonb
      WHERE id=${ids.observation}
    `;

    const proposal = reviewExperienceForProposal({
      id: ids.experience, observation_id: ids.observation, agent_role: "seo",
      objective: "Synthetic measured Learning Center integration objective",
      outcome_status: "success",
      lesson: "In this isolated synthetic test, a measured outcome and independently verified evidence allow a role-scoped lesson to pass the review gate.",
      confidence: 0.91, evidence, review_status: "candidate"
    });
    assert.equal(proposal.verdict, "eligible_for_owner_review");
    assert.equal(proposal.approvalState, "not_approved", "review eligibility must not equal approval");

    const approved = await ownerReviewExperience(owner, {
      databaseUrl: ownerUrl, allowTestDatabase: true, experienceId: ids.experience,
      decision: "approve", ownerId: "test-owner", configuredOwnerId: "test-owner",
      confirmation: "APPROVE " + ids.experience
    });
    ids.knowledge = approved.knowledgeEntryId;
    assert.equal(approved.published, true);
    assert.deepEqual(new Set(approved.sourceIds), new Set(ids.sources));

    const contextRows = await worker`SELECT entry_id,scope,title,content FROM public.agent_learning_context(10)`;
    const retrieved = contextRows.find(row => Number(row.entry_id) === ids.knowledge);
    assert.ok(retrieved, "authenticated SEO worker must retrieve the newly approved role-scoped entry");
    assert.equal(retrieved.scope, "role");
    assert.match(retrieved.content, /isolated synthetic test/);
    await assert.rejects(
      () => worker`SELECT id FROM public.agent_knowledge_entries WHERE id=${ids.knowledge}`,
      error => error.code === "42501",
      "worker must retrieve through the narrow capability, not direct table access"
    );
  } finally {
    if (ids.knowledge) await owner`DELETE FROM agent_knowledge_entries WHERE id=${ids.knowledge}`;
    if (ids.experience) await owner`DELETE FROM agent_experience_records WHERE id=${ids.experience}`;
    if (ids.observation) await owner`DELETE FROM agent_learning_observations WHERE id=${ids.observation}`;
    if (ids.artifact) await owner`DELETE FROM agent_artifacts WHERE id=${ids.artifact}`;
    if (ids.task) await owner`DELETE FROM agent_tasks WHERE id=${ids.task}`;
    if (ids.sources.length) await owner`DELETE FROM agent_learning_sources WHERE id=ANY(${ids.sources}::bigint[])`;
    await worker.end({ timeout: 5 });
    await owner.end({ timeout: 5 });
  }
});
