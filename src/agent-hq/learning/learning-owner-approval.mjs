import { reviewExperienceForProposal } from "./learning-reviewer.mjs";
import { validateStagingDatabaseUrl } from "./learning-core.mjs";

const decisions = new Set(["approve", "reject", "revise"]);

export function validateOwnerDecision({ decision, experienceId, ownerId, configuredOwnerId, confirmation }) {
  if (!decisions.has(decision)) throw new Error("decision must be approve, reject or revise");
  const id = Number(experienceId);
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("experience id must be a positive integer");
  if (!configuredOwnerId || ownerId !== configuredOwnerId) {
    throw new Error("owner identity does not match LEARNING_OWNER_ID");
  }
  if (decision !== "revise" && confirmation !== decision.toUpperCase() + " " + id) {
    throw new Error("explicit confirmation phrase does not match the requested decision and id");
  }
  return { decision, experienceId: id, ownerId };
}

function evidenceSourceIds(record) {
  const values = [record.observation_source_id];
  let evidence = record.evidence;
  if (typeof evidence === "string") {
    try { evidence = JSON.parse(evidence); } catch { evidence = []; }
  }
  if (!Array.isArray(evidence)) evidence = [];
  for (const item of evidence) {
    if (item && typeof item === "object") values.push(item.source_id);
  }
  return [...new Set(values.map(Number).filter(value => Number.isSafeInteger(value) && value > 0))];
}

export async function ownerReviewExperience(sql, request) {
  let parsed;
  if (request.allowTestDatabase === true) {
    parsed = new URL(request.databaseUrl);
    const dbName = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
    if (!["postgres:", "postgresql:"].includes(parsed.protocol) || dbName !== "agent_hq_test") {
      throw new Error("test override only permits disposable agent_hq_test");
    }
  } else {
    parsed = validateStagingDatabaseUrl(request.databaseUrl);
  }
  const validated = validateOwnerDecision(request);
  const [session] = await sql`SELECT current_user AS role`;
  if (request.allowTestDatabase !== true && session.role !== "agent_supervisor") {
    throw new Error("owner review must connect as the restricted agent_supervisor database role");
  }
  if (validated.decision === "revise") {
    const [record] = await sql`
      SELECT e.id,e.observation_id,e.agent_role,e.objective,e.outcome_status,e.lesson,
             e.confidence,e.evidence,e.review_status,o.source_id AS observation_source_id
      FROM public.agent_experience_records e
      JOIN public.agent_learning_observations o ON o.id=e.observation_id
      WHERE e.id=${validated.experienceId}
    `;
    if (!record) throw new Error("experience record not found");
    return { decision: "revise", review: reviewExperienceForProposal(record), persisted: false, database: parsed.pathname.slice(1) };
  }

  return sql.begin(async tx => {
    const [record] = await tx`
      SELECT e.id,e.observation_id,e.agent_role,e.objective,e.outcome_status,e.lesson,
             e.confidence,e.evidence,e.review_status,o.source_id AS observation_source_id
      FROM public.agent_experience_records e
      JOIN public.agent_learning_observations o ON o.id=e.observation_id
      WHERE e.id=${validated.experienceId}
      FOR UPDATE OF e
    `;
    if (!record) throw new Error("experience record not found");
    if (record.review_status !== "candidate") throw new Error("experience is no longer a candidate; no changes made");
    const reviewed = reviewExperienceForProposal(record);
    if (validated.decision === "approve" && reviewed.verdict !== "eligible_for_owner_review") {
      throw new Error("approval blocked: " + reviewed.findings.join(", "));
    }

    if (validated.decision === "reject") {
      await tx`
        UPDATE public.agent_experience_records
        SET review_status='rejected',reviewed_by=${validated.ownerId},reviewed_at=now()
        WHERE id=${validated.experienceId} AND review_status='candidate'
      `;
      return { decision: "reject", experienceId: validated.experienceId, ownerId: validated.ownerId, persisted: true, published: false };
    }

    const [existing] = await tx`
      SELECT id FROM public.agent_knowledge_entries
      WHERE source_experience_id=${validated.experienceId}
      LIMIT 1
    `;
    if (existing) throw new Error("experience already promoted to knowledge entry " + existing.id);

    const proposed = reviewed.proposal;
    const sourceIds = evidenceSourceIds(record);
    const validSourceIds = sourceIds.length
      ? await tx`SELECT id,trust_status FROM public.agent_learning_sources WHERE id=ANY(${sourceIds}::bigint[])`
      : [];
    const verifiedSourceIds = new Set(
      validSourceIds.filter(row => row.trust_status === "verified").map(row => Number(row.id))
    );
    if (verifiedSourceIds.size < 2) {
      throw new Error("approval blocked: at least two distinct verified source records must exist");
    }
    const sourceIdArray = [...verifiedSourceIds];
    const [entry] = await tx`
      INSERT INTO public.agent_knowledge_entries
        (scope,agent_role,title,content,source_ids,status,version,approved_by,approved_at,created_by,source_experience_id)
      VALUES
        (${proposed.scope},${proposed.agentRole},${proposed.title.slice(0,300)},${proposed.content},
         ${sourceIdArray}::bigint[],'approved',1,${validated.ownerId},now(),
         'learning_owner_review_cli',${validated.experienceId})
      RETURNING id,version
    `;
    await tx`
      UPDATE public.agent_experience_records
      SET review_status='approved',reviewed_by=${validated.ownerId},reviewed_at=now()
      WHERE id=${validated.experienceId} AND review_status='candidate'
    `;
    return {
      decision: "approve",
      experienceId: validated.experienceId,
      knowledgeEntryId: Number(entry.id),
      version: entry.version,
      ownerId: validated.ownerId,
      sourceIds: sourceIdArray,
      persisted: true,
      published: true,
      publicationNote: "Entry is marked approved in this staging database. Runtime availability requires separately approved migration/deployment."
    };
  });
}
