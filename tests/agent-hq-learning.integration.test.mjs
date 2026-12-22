import test from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";
import { randomUUID } from "node:crypto";
import { recordLearningCandidates, reevaluateLearningCandidate, reviewLearningCandidatesForParent, rollbackLearningCandidate } from "../scripts/agent-learning.mjs";

const databaseUrl = process.env.AGENT_HQ_TEST_DATABASE_URL;

test("Agent HQ learning lifecycle is gated, deduplicated, audited, reversible and isolated from rejected approvals", async () => {
  assert.ok(databaseUrl, "Set AGENT_HQ_TEST_DATABASE_URL to a disposable PostgreSQL database; production DATABASE_URL is not used.");
  assert.notEqual(databaseUrl, process.env.DATABASE_URL, "Test database must not equal DATABASE_URL.");
  const sql = postgres(databaseUrl, { max: 5, idle_timeout: 5 });
  const marker = new Error("rollback learning integration fixtures");
  const token = randomUUID().replaceAll("-", "").slice(0, 12);
  const statement = `Integration learning rule ${token}: preserve verified evidence and review it independently before reuse.`;
  const evidenceExcerpt = `Verified integration evidence excerpt ${token} is present in the source artifact.`;
  const qaContent = "VERDICT: PASS\nLEARNING_REVIEW: PASS\nThe cited source is specific, traceable, and supports the reusable rule.";
  try {
    try {
      await sql.begin(async tx => {
        const [rejectedBefore] = await tx`SELECT COUNT(*)::integer AS count FROM agent_approvals WHERE status='rejected'`;
        const [parent] = await tx`INSERT INTO agent_tasks
          (assigned_role,title,objective,expected_output,created_by,status)
          VALUES ('coordinator',${`learning parent ${token}`},'test learning','result','integration','review') RETURNING id`;
        const [evidenceTask] = await tx`INSERT INTO agent_tasks
          (parent_task_id,assigned_role,title,objective,expected_output,created_by,status)
          VALUES (${parent.id},'analytics',${`evidence source ${token}`},'test evidence','result','integration','done') RETURNING id`;
        const [evidenceArtifact] = await tx`INSERT INTO agent_artifacts (task_id,created_by,artifact_type,title,content)
          VALUES (${evidenceTask.id},'analytics','result',${`evidence source ${token}`},${evidenceExcerpt}) RETURNING id`;
        const evidenceLine = `artifact:${evidenceArtifact.id} | ${evidenceExcerpt}`;
        const [sourceTask] = await tx`INSERT INTO agent_tasks
          (parent_task_id,assigned_role,title,objective,expected_output,created_by,status)
          VALUES (${parent.id},'seo',${`learning source ${token}`},'test evidence','result','integration','done') RETURNING id`;
        const [sourceArtifact] = await tx`INSERT INTO agent_artifacts (task_id,created_by,artifact_type,title,content)
          VALUES (${sourceTask.id},'seo','result',${`learning source ${token}`},${`LEARNING_CANDIDATE: ${statement}\nLEARNING_EVIDENCE: ${evidenceLine}`}) RETURNING id`;
        const [qaTask] = await tx`INSERT INTO agent_tasks
          (parent_task_id,assigned_role,title,objective,expected_output,created_by,status)
          VALUES (${parent.id},'qa_security',${`learning qa ${token}`},'verify learning','QA','integration','done') RETURNING id`;
        const [qaArtifact] = await tx`INSERT INTO agent_artifacts (task_id,created_by,artifact_type,title,content)
          VALUES (${qaTask.id},'qa_security','result',${`learning qa ${token}`},${qaContent}) RETURNING id`;

        const recorded = await recordLearningCandidates(tx, {
          sourceTaskId: sourceTask.id, sourceArtifactId: sourceArtifact.id, createdBy: "seo",
          content: `LEARNING_CANDIDATE: ${statement}\nLEARNING_EVIDENCE: ${evidenceLine}`
        });
        assert.equal(recorded.length, 1);
        assert.equal(recorded[0].status, "pending_quality");
        const redelivery = await recordLearningCandidates(tx, {
          sourceTaskId: sourceTask.id, sourceArtifactId: sourceArtifact.id, createdBy: "seo",
          content: `LEARNING_CANDIDATE: ${statement}\nLEARNING_EVIDENCE: ${evidenceLine}`
        });
        assert.equal(redelivery[0].status, "duplicate_suppressed", "redelivery of one task is not a new confirmation");
        await assert.rejects(
          reviewLearningCandidatesForParent(tx, {
            parentTaskId: parent.id, reviewerTaskId: sourceTask.id, reviewerArtifactId: sourceArtifact.id,
            qaContent: `LEARNING_CANDIDATE: ${statement}\nVERDICT: PASS\nLEARNING_REVIEW: PASS`
          }),
          /independent QA task/
        );
        const [disabledConfig] = await tx`SELECT autopromotion_enabled FROM agent_learning_config WHERE id=1`;
        assert.equal(disabledConfig.autopromotion_enabled, false);
        const disabledReview = await reviewLearningCandidatesForParent(tx, {
          parentTaskId: parent.id, reviewerTaskId: qaTask.id, reviewerArtifactId: qaArtifact.id, qaContent
        });
        assert.equal(disabledReview[0].status, "pending_quality");
        const [pending] = await tx`SELECT id,status,reviewer_artifact_id FROM agent_learning_candidates WHERE source_artifact_id=${sourceArtifact.id}`;
        assert.equal(pending.status, "pending_quality");
        assert.equal(String(pending.reviewer_artifact_id), String(qaArtifact.id));

        await tx`UPDATE agent_learning_config SET autopromotion_enabled=TRUE WHERE id=1`;
        const promoted = await reevaluateLearningCandidate(tx, { candidateId: pending.id });
        assert.equal(promoted.status, "promoted");

        const [duplicateTask] = await tx`INSERT INTO agent_tasks
          (parent_task_id,assigned_role,title,objective,expected_output,created_by,status)
          VALUES (${parent.id},'seo',${`duplicate ${token}`},'test duplicate','result','integration','done') RETURNING id`;
        const [duplicateArtifact] = await tx`INSERT INTO agent_artifacts (task_id,created_by,artifact_type,title,content)
          VALUES (${duplicateTask.id},'seo','result',${`duplicate ${token}`},'duplicate source') RETURNING id`;
        const duplicate = await recordLearningCandidates(tx, {
          sourceTaskId: duplicateTask.id, sourceArtifactId: duplicateArtifact.id, createdBy: "seo",
          content: `LEARNING_CANDIDATE: ${statement}\nLEARNING_EVIDENCE: ${evidenceLine}`
        });
        assert.equal(duplicate[0].status, "duplicate_suppressed");

        const rolledBack = await rollbackLearningCandidate(tx, { candidateId: pending.id, reason: "Integration test rollback after promotion." });
        assert.equal(rolledBack.status, "rolled_back");
        const [revertedCandidate] = await tx`SELECT status FROM agent_learning_candidates WHERE id=${pending.id}`;
        assert.equal(revertedCandidate.status, "rolled_back");
        const redeliveryAfterRollback = await recordLearningCandidates(tx, {
          sourceTaskId: sourceTask.id, sourceArtifactId: sourceArtifact.id, createdBy: "seo",
          content: `LEARNING_CANDIDATE: ${statement}\nLEARNING_EVIDENCE: ${evidenceLine}`
        });
        assert.equal(redeliveryAfterRollback[0].status, "duplicate_suppressed", "rollback does not make redelivery an independent confirmation");

        const [emptyTask] = await tx`INSERT INTO agent_tasks
          (parent_task_id,assigned_role,title,objective,expected_output,created_by,status)
          VALUES (${parent.id},'seo',${`empty evidence ${token}`},'test empty evidence','result','integration','done') RETURNING id`;
        const [emptyArtifact] = await tx`INSERT INTO agent_artifacts (task_id,created_by,artifact_type,title,content)
          VALUES (${emptyTask.id},'seo','result',${`empty evidence ${token}`},'candidate without citations') RETURNING id`;
        const empty = await recordLearningCandidates(tx, {
          sourceTaskId: emptyTask.id, sourceArtifactId: emptyArtifact.id, createdBy: "seo",
          content: `LEARNING_CANDIDATE: ${statement} Another distinct proposal about a new topic.`
        });
        assert.equal(empty[0].status, "evidence_rejected");

        const events = await tx`SELECT event_type,status_from,status_to,policy_version,decision,details
          FROM agent_learning_events WHERE source_task_id IN (${sourceTask.id},${duplicateTask.id},${emptyTask.id}) ORDER BY id`;
        assert.deepEqual(events.map(event => event.event_type), [
          "candidate_created", "duplicate_suppressed", "promotion_disabled", "promoted", "duplicate_suppressed",
          "rolled_back", "duplicate_suppressed", "evidence_rejected"
        ]);
        assert.ok(events.every(event => event.policy_version === "1"));
        assert.ok(events.some(event => event.status_from === "pending_quality" && event.status_to === "promoted"));
        assert.ok(events.some(event => event.status_from === "promoted" && event.status_to === "rolled_back"));
        assert.ok(events.some(event => event.event_type === "duplicate_suppressed" && event.details.duplicate_source_artifact_id));
        const [rejectedAfter] = await tx`SELECT COUNT(*)::integer AS count FROM agent_approvals WHERE status='rejected'`;
        assert.equal(rejectedAfter.count, rejectedBefore.count, "learning must never rewrite or reprocess existing rejected approvals");
        const [event] = await tx`SELECT id FROM agent_learning_events WHERE candidate_id=${pending.id} AND event_type='promoted'`;
        assert.ok(event);
        await assert.rejects(
          tx.savepoint(savepoint => savepoint`UPDATE agent_learning_events SET decision='tampered' WHERE id=${event.id}`),
          /append-only/
        );
        throw marker;
      });
    } catch (error) {
      if (error !== marker) throw error;
    }
  } finally {
    await sql.end({ timeout: 5 });
  }
});
