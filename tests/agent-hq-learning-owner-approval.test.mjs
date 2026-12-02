import test from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";
import { validateOwnerDecision, ownerReviewExperience } from "../src/agent-hq/learning/learning-owner-approval.mjs";

test("owner-controlled learning promotion lifecycle", async t => {
  await t.test("requires configured owner and exact typed confirmation", () => {
    assert.throws(() => validateOwnerDecision({
      decision: "approve", experienceId: 3, ownerId: "Ilya", configuredOwnerId: "Ilya", confirmation: "approve 3"
    }), /confirmation phrase/);
    assert.throws(() => validateOwnerDecision({
      decision: "approve", experienceId: 3, ownerId: "other", configuredOwnerId: "owner", confirmation: "APPROVE 3"
    }), /owner identity/);
    assert.equal(validateOwnerDecision({
      decision: "revise", experienceId: 3, ownerId: "owner", configuredOwnerId: "owner"
    }).decision, "revise");
  });

  await t.test("revision is read-only and approval atomically publishes with provenance", async () => {
    const url = process.env.AGENT_HQ_TEST_DATABASE_URL;
    assert.ok(url, "Set AGENT_HQ_TEST_DATABASE_URL to disposable PostgreSQL");
    assert.notEqual(url, process.env.DATABASE_URL);
    const sql = postgres(url, { max: 2, idle_timeout: 5 });
    let expId;
    let obsId;
    let sourceId;
    let sourceId2;
    let entryId;
    const marker = "owner-review-test-" + Date.now();
    try {
      const [source] = await sql`
        INSERT INTO agent_learning_sources(source_type,title,trust_status)
        VALUES ('business_metric',${marker},'verified') RETURNING id
      `;
      sourceId = Number(source.id);
      const [source2] = await sql`
        INSERT INTO agent_learning_sources(source_type,title,trust_status)
        VALUES ('web',${marker + "-independent"},'verified') RETURNING id
      `;
      sourceId2 = Number(source2.id);
      const [observation] = await sql`
        INSERT INTO agent_learning_observations(agent_role,observation_type,summary,source_id,evidence)
        VALUES ('growth','measured_outcome',${marker},${sourceId},
          ${JSON.stringify([{type:'business_metric',metric_key:marker,source_id:sourceId},{type:'verified_external_source',url:'https://example.org/'+marker,source_id:sourceId2}])}::jsonb)
        RETURNING id
      `;
      obsId = Number(observation.id);
      const [experience] = await sql`
        INSERT INTO agent_experience_records(observation_id,agent_role,objective,outcome_status,lesson,confidence,evidence)
        VALUES (${obsId},'growth',${marker},'success',
          'Measured evidence indicates this controlled follow-up improved qualified conversion in the documented test cohort.',
          0.9,${JSON.stringify([{type:'business_metric',metric_key:marker,source_id:sourceId},{type:'verified_external_source',url:'https://example.org/'+marker,source_id:sourceId2}])}::jsonb)
        RETURNING id
      `;
      expId = Number(experience.id);
      const revise = await ownerReviewExperience(sql, {
        databaseUrl: url, allowTestDatabase: true, experienceId: expId, decision: "revise",
        ownerId: "test-owner", configuredOwnerId: "test-owner"
      });
      assert.equal(revise.persisted, false);
      const approved = await ownerReviewExperience(sql, {
        databaseUrl: url, allowTestDatabase: true, experienceId: expId, decision: "approve",
        ownerId: "test-owner", configuredOwnerId: "test-owner", confirmation: "APPROVE " + expId
      });
      entryId = approved.knowledgeEntryId;
      assert.equal(approved.published, true);
      assert.equal(approved.sourceIds.includes(sourceId), true);
      assert.equal(approved.sourceIds.includes(sourceId2), true);
      const [knowledge] = await sql`SELECT status,source_experience_id,approved_by FROM agent_knowledge_entries WHERE id=${entryId}`;
      assert.equal(knowledge.status, "approved");
      assert.equal(Number(knowledge.source_experience_id), expId);
      assert.equal(knowledge.approved_by, "test-owner");
      const [review] = await sql`SELECT review_status,reviewed_by FROM agent_experience_records WHERE id=${expId}`;
      assert.equal(review.review_status, "approved");
      assert.equal(review.reviewed_by, "test-owner");
      await assert.rejects(() => ownerReviewExperience(sql, {
        databaseUrl: url, allowTestDatabase: true, experienceId: expId, decision: "approve",
        ownerId: "test-owner", configuredOwnerId: "test-owner", confirmation: "APPROVE " + expId
      }), /no longer a candidate|already promoted/);
    } finally {
      if (entryId) await sql`DELETE FROM agent_knowledge_entries WHERE id=${entryId}`;
      if (expId) await sql`DELETE FROM agent_experience_records WHERE id=${expId}`;
      if (obsId) await sql`DELETE FROM agent_learning_observations WHERE id=${obsId}`;
      if (sourceId && sourceId2) await sql`DELETE FROM agent_learning_sources WHERE id=ANY(${[sourceId,sourceId2]}::bigint[])`;
      await sql.end({ timeout: 5 });
    }
  });
});
