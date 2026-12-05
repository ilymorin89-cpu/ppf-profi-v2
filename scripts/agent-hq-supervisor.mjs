import postgres from "postgres";
import { createSupervisorLifecycle } from "./agent-hq-supervisor-lifecycle.mjs";

const databaseUrl = process.env.DATABASE_URL;
const workerId = process.env.AGENT_SUPERVISOR_ID || `supervisor-${process.pid}`;
const pollMs = Number(process.env.AGENT_POLL_MS || 5000);
if (!databaseUrl) throw new Error("DATABASE_URL is required");
const sql = postgres(databaseUrl, { max: 2, idle_timeout: 20 });
const [databaseIdentity] = await sql`SELECT session_user AS login`;
if (databaseIdentity?.login !== "agent_supervisor") {
  await sql.end({ timeout: 5 });
  throw new Error(`Supervisor must authenticate as PostgreSQL LOGIN "agent_supervisor"; received "${databaseIdentity?.login || "unknown"}".`);
}
const once = process.argv.includes("--once");
const lifecycle = createSupervisorLifecycle({
  onStop: signal => console.log("Supervisor received " + signal + "; finishing the current database cycle and stopping.")
});
process.once("SIGTERM", () => lifecycle.requestStop("SIGTERM"));
process.once("SIGINT", () => lifecycle.requestStop("SIGINT"));

function parsePositiveIdList(value) {
  let parsed;
  try { parsed = JSON.parse(value); } catch { return null; }
  if (!Array.isArray(parsed) || parsed.length < 1 || parsed.length > 100 ||
      parsed.some(item => !Number.isSafeInteger(Number(item)) || Number(item) < 1)) return null;
  const ids = parsed.map(Number);
  if (new Set(ids).size !== ids.length) return null;
  return ids.sort((a, b) => a - b);
}

function reviewOnlyArtifactIds(objective) {
  const match = String(objective || "").match(/REVIEW_ONLY_ARTIFACT_IDS\s*:\s*(\[[^\r\n]*\])/i);
  return match ? parsePositiveIdList(match[1]) : null;
}

function reviewedArtifactIds(content) {
  const match = String(content || "").match(/REVIEWED_ARTIFACT_IDS\s*:\s*(\[[^\r\n]*\])/i);
  return match ? parsePositiveIdList(match[1]) : null;
}

function sameIdList(left, right) {
  return Boolean(left && right && left.length === right.length &&
    left.every((value, index) => value === right[index]));
}

async function supervise() {
  const recovered = await sql`SELECT * FROM public.agent_budget_recover_expired_tasks()`;
  for (const item of recovered) {
    if (item.recovery_status === "blocked" && item.has_open_reservation) {
      await sql`INSERT INTO agent_messages
        (task_id,conversation_id,from_role,to_role,kind,body,idempotency_key)
        VALUES (${item.task_id},gen_random_uuid(),'supervisor','coordinator','status',
          'Expired worker lease has an active or unknown budget reservation. Automatic retry is blocked pending operator reconciliation.',
          ${"budget-recovery-" + item.task_id})
        ON CONFLICT (idempotency_key) DO NOTHING`;
    }
  }
  const parents = await sql`SELECT id,title,objective,acceptance_criteria,attempts,max_attempts FROM agent_tasks WHERE assigned_role='coordinator' AND status='review'
    ORDER BY created_at LIMIT 25`;
  for (const parent of parents) {
    await sql.begin(async tx => {
      const [locked] = await tx`SELECT id FROM agent_tasks WHERE id=${parent.id} AND status='review' FOR UPDATE`;
      if (!locked) return;
      const children = await tx`SELECT id,assigned_role,status,created_at,objective FROM agent_tasks
        WHERE parent_task_id=${parent.id} ORDER BY created_at,id`;
      for (const child of children) {
        await tx`INSERT INTO agent_task_access (task_id,principal,access_reason)
          VALUES (${child.id},'coordinator','coordinator_oversight')
          ON CONFLICT (task_id,principal) DO NOTHING`;
      }

      const qa = children.filter(child => child.assigned_role === 'qa_security').at(-1);
      const specialists = children.filter(child => child.assigned_role !== 'qa_security');

      if (!children.length) {
        const criteria = Array.isArray(parent.acceptance_criteria) ? parent.acceptance_criteria : [];
        const [selfResult] = await tx`SELECT id FROM agent_artifacts
          WHERE task_id=${parent.id} AND created_by='coordinator' AND artifact_type='result'
            AND length(btrim(content))>0
          ORDER BY created_at DESC,id DESC LIMIT 1`;
        if (!selfResult || criteria.length === 0) {
          await tx`UPDATE agent_tasks SET status='blocked',updated_at=now() WHERE id=${parent.id}`;
          await tx`INSERT INTO agent_messages
            (task_id,conversation_id,from_role,to_role,kind,body,idempotency_key)
            VALUES (${parent.id},gen_random_uuid(),'supervisor','coordinator','status',
              'Coordinator parent has no delegated tasks and no valid self-completion result with acceptance criteria. No work was verified; intervention is required.',
              ${"supervisor-" + parent.id + "-empty-parent-blocked"})
            ON CONFLICT (idempotency_key) DO NOTHING`;
          return;
        }
      }

      if (specialists.some(child => !["done","dead_letter","blocked","cancelled"].includes(child.status))) return;
      if (specialists.some(child => child.status !== "done")) {
        await tx`UPDATE agent_tasks SET status='blocked',updated_at=now() WHERE id=${parent.id}`;
        await tx`INSERT INTO agent_messages
          (task_id,conversation_id,from_role,to_role,kind,body,idempotency_key)
          VALUES (${parent.id},gen_random_uuid(),'supervisor','coordinator','status',
            'One or more specialist tasks failed or were blocked. Parent task requires coordinator intervention.',
            ${"supervisor-" + parent.id + "-blocked"})
          ON CONFLICT (idempotency_key) DO NOTHING`;
        return;
      }

      if (!qa) {
        const reviewTaskIds = specialists.length ? specialists.map(child => String(child.id)) : [String(parent.id)];
        const resultArtifacts = await tx`SELECT id,task_id FROM agent_artifacts
          WHERE task_id=ANY(${reviewTaskIds}::bigint[]) AND artifact_type='result' AND length(btrim(content))>0
          ORDER BY task_id,id`;
        const tasksWithResults = new Set(resultArtifacts.map(item => String(item.task_id)));
        if (resultArtifacts.length === 0 || reviewTaskIds.some(id => !tasksWithResults.has(id))) {
          await tx`UPDATE agent_tasks SET status='blocked',updated_at=now() WHERE id=${parent.id}`;
          await tx`INSERT INTO agent_messages
            (task_id,conversation_id,from_role,to_role,kind,body,idempotency_key)
            VALUES (${parent.id},gen_random_uuid(),'supervisor','coordinator','status',
              'Completed work has no persisted result artifact for every task in the QA scope. Parent completion was blocked.',
              ${"supervisor-" + parent.id + "-missing-result-artifact"})
            ON CONFLICT (idempotency_key) DO NOTHING`;
          return;
        }
        const artifactIds = resultArtifacts.map(item => Number(item.id)).sort((a,b) => a-b);
        const qaObjective = [
          "Parent objective: " + parent.objective,
          "Parent acceptance criteria: " + JSON.stringify(parent.acceptance_criteria || []),
          "REVIEW_ONLY_ARTIFACT_IDS: " + JSON.stringify(artifactIds),
          "Review only the listed result artifact IDs. Inspect each exact artifact, cite the IDs you reviewed, and do not use any other version.",
          "Return REVIEWED_ARTIFACT_IDS: [JSON array of exact numeric artifact IDs reviewed], then VERDICT: PASS or VERDICT: REVISE with blockers."
        ].join("\n");
        await tx`INSERT INTO agent_tasks
          (parent_task_id,assigned_role,title,objective,expected_output,acceptance_criteria,priority,created_by)
          VALUES (${parent.id},'qa_security',${"Independent QA: " + parent.title},${qaObjective},
            'Independent verdict, exact reviewed artifact IDs and blockers',
            '["Review only the listed result artifact IDs","Cite exact artifact IDs reviewed","Return explicit PASS or REVISE verdict"]'::jsonb,
            20,'supervisor')`;
        const [createdQa] = await tx`SELECT id FROM agent_tasks
          WHERE parent_task_id=${parent.id} AND assigned_role='qa_security'
          ORDER BY created_at DESC,id DESC LIMIT 1`;
        if (createdQa) {
          for (const taskId of reviewTaskIds) {
            await tx`INSERT INTO agent_task_access (task_id,principal,access_reason)
              VALUES (${taskId},'qa_security','qa_review')
              ON CONFLICT (task_id,principal) DO NOTHING`;
          }
        }
        return;
      }

      if (qa.status === "done") {
        const [qaArtifact] = await tx`SELECT id,content FROM agent_artifacts
          WHERE task_id=${qa.id} AND artifact_type IN ('result','review')
          ORDER BY created_at DESC,id DESC LIMIT 1`;
        const qaContent = qaArtifact?.content || "";
        const verdict = qaContent.match(/VERDICT\s*:\s*(PASS|REVISE)/i)?.[1]?.toUpperCase();
        const expectedIds = reviewOnlyArtifactIds(qa.objective);
        const actualIds = reviewedArtifactIds(qaContent);
        if (!qaArtifact?.id || !sameIdList(expectedIds, actualIds)) {
          await tx`UPDATE agent_tasks SET status='blocked',updated_at=now() WHERE id=${parent.id}`;
          await tx`INSERT INTO agent_messages
            (task_id,conversation_id,from_role,to_role,kind,body,idempotency_key)
            VALUES (${parent.id},gen_random_uuid(),'supervisor','coordinator','status',
              'QA result is missing a valid REVIEWED_ARTIFACT_IDS list matching the exact artifact scope. Consolidation was blocked.',
              ${"supervisor-" + parent.id + "-qa-artifact-manifest-invalid-" + qa.id})
            ON CONFLICT (idempotency_key) DO NOTHING`;
          return;
        }

        if (verdict === "REVISE") {
          const revisionTasks = specialists.filter(child =>
            new Date(child.created_at).getTime() > new Date(qa.created_at).getTime()
          );
          if (revisionTasks.length > 0) {
            const revisionTaskIds = revisionTasks.map(child => String(child.id));
            const revisionArtifacts = await tx`SELECT id,task_id FROM agent_artifacts
              WHERE task_id=ANY(${revisionTaskIds}::bigint[]) AND artifact_type='result' AND length(btrim(content))>0
              ORDER BY task_id,id`;
            const tasksWithResults = new Set(revisionArtifacts.map(item => String(item.task_id)));
            if (revisionArtifacts.length === 0 || revisionTaskIds.some(id => !tasksWithResults.has(id))) {
              await tx`UPDATE agent_tasks SET status='blocked',updated_at=now() WHERE id=${parent.id}`;
              await tx`INSERT INTO agent_messages
                (task_id,conversation_id,from_role,to_role,kind,body,idempotency_key)
                VALUES (${parent.id},gen_random_uuid(),'supervisor','coordinator','status',
                  'Revision tasks completed without a result artifact for every revised task. Parent completion was blocked.',
                  ${"supervisor-" + parent.id + "-revision-result-missing-" + qa.id})
                ON CONFLICT (idempotency_key) DO NOTHING`;
              return;
            }
            const revisionArtifactIds = revisionArtifacts.map(item => Number(item.id)).sort((a,b) => a-b);
            const qaObjective = [
              "Parent objective: " + parent.objective,
              "Parent acceptance criteria: " + JSON.stringify(parent.acceptance_criteria || []),
              "Previous QA task: " + qa.id,
              "Previous QA findings: " + qaContent.slice(0,4000),
              "REVIEW_ONLY_ARTIFACT_IDS: " + JSON.stringify(revisionArtifactIds),
              "Review only the listed revised result artifact IDs. Do not inspect prior or superseded specialist artifacts.",
              "Return REVIEWED_ARTIFACT_IDS: [JSON array of exact numeric artifact IDs reviewed], then VERDICT: PASS or VERDICT: REVISE with blockers."
            ].join("\n");
            await tx`INSERT INTO agent_tasks
              (parent_task_id,assigned_role,title,objective,expected_output,acceptance_criteria,priority,created_by)
              VALUES (${parent.id},'qa_security',${"Independent QA revision: " + parent.title},${qaObjective},
                'Independent revision verdict, exact reviewed artifact IDs and blockers',
                '["Review only the listed revised result artifact IDs","Cite exact artifact IDs reviewed","Return explicit PASS or REVISE verdict"]'::jsonb,
                20,'supervisor')`;
            for (const taskId of revisionTaskIds) {
              await tx`INSERT INTO agent_task_access (task_id,principal,access_reason)
                VALUES (${taskId},'qa_security','qa_review')
                ON CONFLICT (task_id,principal) DO NOTHING`;
            }
            return;
          }

          const objection = qaContent.slice(0,8000);
          if (Number(parent.attempts) < Number(parent.max_attempts)) {
            await tx`UPDATE agent_tasks SET status='queued',completed_at=NULL,updated_at=now() WHERE id=${parent.id}`;
          } else {
            await tx`UPDATE agent_tasks SET status='blocked',updated_at=now() WHERE id=${parent.id}`;
          }
          await tx`INSERT INTO agent_messages
            (task_id,conversation_id,from_role,to_role,kind,body,idempotency_key)
            VALUES (${parent.id},gen_random_uuid(),'qa_security','coordinator','objection',
              ${objection + (Number(parent.attempts) < Number(parent.max_attempts)
                ? "\n\nCoordinator task requeued. Create revised specialist tasks addressing the blockers before requesting another QA pass."
                : "\n\nRevision limit reached. Owner intervention is required.")},
              ${"qa-" + qa.id + "-revision-required"})
            ON CONFLICT (idempotency_key) DO NOTHING`;
          return;
        }

        if (verdict !== "PASS") {
          await tx`UPDATE agent_tasks SET status='blocked',updated_at=now() WHERE id=${parent.id}`;
          await tx`INSERT INTO agent_messages
            (task_id,conversation_id,from_role,to_role,kind,body,idempotency_key)
            VALUES (${parent.id},gen_random_uuid(),'supervisor','coordinator','status',
              'QA did not return an explicit PASS or REVISE verdict. Parent completion was blocked.',
              ${"supervisor-" + parent.id + "-qa-verdict-invalid-" + qa.id})
            ON CONFLICT (idempotency_key) DO NOTHING`;
          return;
        }

        const artifacts = await tx`SELECT a.id,a.created_by,a.artifact_type,a.title,a.content
          FROM agent_artifacts a LEFT JOIN agent_tasks child ON child.id=a.task_id
          WHERE (a.task_id=${parent.id} OR child.parent_task_id=${parent.id})
            AND a.id=ANY(${actualIds}::bigint[]) AND a.artifact_type='result'
          ORDER BY a.id`;
        const resolvedIds = artifacts.map(item => Number(item.id)).sort((a,b) => a-b);
        if (!sameIdList(actualIds, resolvedIds)) {
          await tx`UPDATE agent_tasks SET status='blocked',updated_at=now() WHERE id=${parent.id}`;
          await tx`INSERT INTO agent_messages
            (task_id,conversation_id,from_role,to_role,kind,body,idempotency_key)
            VALUES (${parent.id},gen_random_uuid(),'supervisor','coordinator','status',
              'QA-approved artifact IDs no longer resolve to the exact parent result artifacts. Consolidation was blocked.',
              ${"supervisor-" + parent.id + "-qa-artifacts-unresolved-" + qa.id})
            ON CONFLICT (idempotency_key) DO NOTHING`;
          return;
        }
        const summary = [
          "QA artifact " + qaArtifact.id + " | task " + qa.id + " | verdict PASS",
          qaContent,
          "REVIEWED_ARTIFACT_IDS: " + JSON.stringify(actualIds),
          ...artifacts.map(a => "[Artifact " + a.id + " | " + a.created_by + " | " + a.title + "]\n" + a.content)
        ].join("\n\n");
        await tx`INSERT INTO agent_artifacts (task_id,created_by,artifact_type,title,content)
          VALUES (${parent.id},'supervisor','consolidated',${parent.title},${summary.slice(0,50000)})`;
        await tx`UPDATE agent_tasks SET status='done',completed_at=now(),updated_at=now() WHERE id=${parent.id}`;
      } else if (["dead_letter","blocked","cancelled"].includes(qa.status)) {
        await tx`UPDATE agent_tasks SET status='blocked',updated_at=now() WHERE id=${parent.id}`;
      }
    });
  }
}

try {
  while (!lifecycle.stopping) {
    await supervise();
    if (once || lifecycle.stopping) break;
    await lifecycle.waitForNextCycle(pollMs);
  }
} finally {
  lifecycle.close();
  await sql.end({ timeout: 5 });
}
