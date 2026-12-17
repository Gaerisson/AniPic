import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture, login } from "./helpers.mjs";

const publish = (app, headers, id, isPublic) =>
  app.inject({
    method: "PATCH",
    url: `/api/collections/${id}`,
    headers,
    payload: { isPublic },
  });

async function album(t) {
  const ctx = await fixture(t);
  const admin = await login(ctx.app);
  const r = await ctx.app.inject({
    method: "POST",
    url: "/api/collections",
    headers: admin.headers,
    payload: { name: "Sortie" },
  });
  return { ...ctx, admin, albumId: r.json().id };
}

test("only an admin or an agent publishes an album", async (t) => {
  const s = await album(t);
  for (const role of ["editor", "volunteer"]) {
    const u = await login(s.app, role);
    const r = await publish(s.app, u.headers, s.albumId, true);
    assert.equal(r.statusCode, 403, role);
    assert.match(r.json().error, /admin|agent/);
  }
  const agent = await login(s.app, "agent");
  assert.equal((await publish(s.app, agent.headers, s.albumId, true)).statusCode, 200);
  assert.equal((await publish(s.app, s.admin.headers, s.albumId, false)).statusCode, 200);
});

test("anyone allowed to edit can make an album private again or rename it", async (t) => {
  const s = await album(t);
  await publish(s.app, s.admin.headers, s.albumId, true);
  const volunteer = await login(s.app, "volunteer");
  assert.equal(
    (await publish(s.app, volunteer.headers, s.albumId, true)).statusCode,
    200,
    "keeping the current state is not publishing",
  );
  const renamed = await s.app.inject({
    method: "PATCH",
    url: `/api/collections/${s.albumId}`,
    headers: volunteer.headers,
    payload: { name: "Sortie au parc" },
  });
  assert.equal(renamed.statusCode, 200);
  assert.equal((await publish(s.app, volunteer.headers, s.albumId, false)).statusCode, 200);
});

test("the refuge network account cannot publish an album", async (t) => {
  const s = await album(t);
  const agent = await login(s.app, "agent", "poste-refuge");
  s.db
    .prepare(
      "INSERT INTO settings(key,value) VALUES ('refugeAgentId',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
    )
    .run(JSON.stringify(agent.user.id));
  assert.equal((await publish(s.app, agent.headers, s.albumId, true)).statusCode, 403);
});

test("the session tells the interface whether the user may publish", async (t) => {
  const s = await album(t);
  const volunteer = await login(s.app, "volunteer");
  const own = await s.app.inject({ url: "/api/session", headers: s.admin.headers });
  const other = await s.app.inject({ url: "/api/session", headers: volunteer.headers });
  assert.equal(own.json().user.canPublish, true);
  assert.equal(other.json().user.canPublish, false);
});
