import test from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";
import { randomUUID } from "node:crypto";

const ownerUrl = process.env.AGENT_HQ_TEST_DATABASE_URL;

test("workers retrieve only approved current global and own-role knowledge", async () => {
  assert.ok(ownerUrl, "Set AGENT_HQ_TEST_DATABASE_URL to a disposable PostgreSQL database.");
  assert.notEqual(ownerUrl, process.env.DATABASE_URL, "Test database must not equal DATABASE_URL.");
  const seoUrl = process.env.AGENT_HQ_ROLE_TEST_URL_ROLE_SEO;
  const growthUrl = process.env.AGENT_HQ_ROLE_TEST_URL_ROLE_GROWTH;
  assert.ok(seoUrl, "Missing disposable SEO worker LOGIN URL.");
  assert.ok(growthUrl, "Missing disposable growth worker LOGIN URL.");

  const owner = postgres(ownerUrl, { max: 2, idle_timeout: 5 });
  const marker = randomUUID();
  const ids = {};
  const fixtures = [
    { key: "global", scope: "global", role: null, status: "approved", valid: "current", content: "shared approved guidance" },
    { key: "seo", scope: "role", role: "seo", status: "approved", valid: "current", content: "seo only approved guidance" },
    { key: "growth", scope: "role", role: "growth", status: "approved", valid: "current", content: "growth only approved guidance" },
    { key: "candidate", scope: "role", role: "seo", status: "candidate", valid: "current", content: "candidate must stay hidden" },
    { key: "rejected", scope: "role", role: "seo", status: "rejected", valid: "current", content: "rejected must stay hidden" },
    { key: "expired", scope: "role", role: "seo", status: "approved", valid: "expired", content: "expired must stay hidden" },
    { key: "future", scope: "role", role: "seo", status: "approved", valid: "future", content: "future must stay hidden" }
  ];
  try {
    for (const item of fixtures) {
      const validFrom = item.valid === "future" ? new Date(Date.now() + 60_000) : new Date(Date.now() - 60_000);
      const validUntil = item.valid === "expired" ? new Date(Date.now() - 1_000) : null;
      const [row] = await owner`
        INSERT INTO agent_knowledge_entries
          (scope,agent_role,title,content,status,version,valid_from,valid_until,approved_by,approved_at,created_by)
        VALUES
          (${item.scope},${item.role},${marker + ":" + item.key},${item.content},
           ${item.status},1,${validFrom},${validUntil},
           ${item.status === "approved" ? "test-owner" : null},
           ${item.status === "approved" ? new Date() : null},${"retrieval-test"})
        RETURNING id
      `;
      ids[item.key] = row.id;
    }

    const seo = postgres(seoUrl, { max: 1, idle_timeout: 5 });
    const growth = postgres(growthUrl, { max: 1, idle_timeout: 5 });
    try {
      const seoRows = await seo`SELECT entry_id,scope,title,content FROM public.agent_learning_context(10)`;
      const seoIds = seoRows.map(row => String(row.entry_id));
      assert.ok(seoIds.includes(String(ids.global)), "SEO must receive approved global knowledge.");
      assert.ok(seoIds.includes(String(ids.seo)), "SEO must receive its own approved knowledge.");
      for (const key of ["growth","candidate","rejected","expired","future"]) {
        assert.ok(!seoIds.includes(String(ids[key])), "SEO must not receive " + key + " knowledge.");
      }

      const growthRows = await growth`SELECT entry_id,scope,title,content FROM public.agent_learning_context(10)`;
      const growthIds = growthRows.map(row => String(row.entry_id));
      assert.ok(growthIds.includes(String(ids.global)), "Growth must receive approved global knowledge.");
      assert.ok(growthIds.includes(String(ids.growth)), "Growth must receive its own approved knowledge.");
      assert.ok(!growthIds.includes(String(ids.seo)), "Growth must not receive SEO-only knowledge.");

      await assert.rejects(
        () => seo`SELECT id FROM public.agent_knowledge_entries WHERE id=${ids.seo}`,
        error => error.code === "42501",
        "Workers must not receive direct table SELECT."
      );
      await assert.rejects(
        () => seo`SELECT * FROM public.agent_learning_context(11)`,
        error => error.code === "22023",
        "Retrieval limit must be bounded."
      );
    } finally {
      await seo.end({ timeout: 5 });
      await growth.end({ timeout: 5 });
    }
  } finally {
    const allIds = Object.values(ids);
    if (allIds.length) await owner`DELETE FROM agent_knowledge_entries WHERE id = ANY(${allIds}::bigint[])`;
    await owner.end({ timeout: 5 });
  }
});
