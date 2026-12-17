import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import sharp from "sharp";
import { fixture, login } from "./helpers.mjs";
import { ingest } from "../server/storage.mjs";

const share = (app, headers, targetId) =>
  app.inject({
    method: "POST",
    url: "/api/shares",
    headers,
    payload: { kind: "collection", targetId },
  });

async function privateAlbum(t) {
  const ctx = await fixture(t);
  const admin = await login(ctx.app);
  const r = await ctx.app.inject({
    method: "POST",
    url: "/api/collections",
    headers: admin.headers,
    payload: { name: "Album privé" },
  });
  const albumId = r.json().id;
  const data = await sharp({
    create: { width: 80, height: 60, channels: 3, background: "#406080" },
  })
    .jpeg()
    .toBuffer();
  const photo = await ingest(
    ctx.db,
    ctx.c,
    null,
    Readable.from(data),
    "p.jpg",
    true,
    albumId,
  );
  return { ...ctx, admin, albumId, photo };
}

test("an admin or an agent can share a private album; a volunteer cannot", async (t) => {
  const s = await privateAlbum(t);
  const agent = await login(s.app, "agent"),
    volunteer = await login(s.app, "volunteer");
  assert.equal((await share(s.app, volunteer.headers, s.albumId)).statusCode, 404);
  for (const user of [s.admin, agent]) {
    const r = await share(s.app, user.headers, s.albumId);
    assert.equal(r.statusCode, 200, r.body);
    const path = new URL(r.json().url).pathname;
    assert.equal((await s.app.inject({ url: path })).statusCode, 200);
    assert.equal(
      (await s.app.inject({ url: `${path}/photo/${s.photo.id}` })).statusCode,
      200,
    );
  }
  const listed = await s.app.inject({
    url: `/api/shares?kind=collection&targetId=${s.albumId}`,
    headers: volunteer.headers,
  });
  assert.equal(listed.json().shareable, false);
});

test("the refuge network account cannot share a private album", async (t) => {
  // Devices on the refuge Wi-Fi are signed in as this agent without any
  // password: a private album must not leave through it.
  const s = await privateAlbum(t);
  const agent = await login(s.app, "agent", "poste-refuge");
  const r = await share(s.app, agent.headers, s.albumId);
  const path = new URL(r.json().url).pathname;
  s.db
    .prepare(
      "INSERT INTO settings(key,value) VALUES ('refugeAgentId',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
    )
    .run(JSON.stringify(agent.user.id));
  assert.equal((await s.app.inject({ url: path })).statusCode, 404);
  assert.equal((await share(s.app, agent.headers, s.albumId)).statusCode, 404);
});

test("a private album link stops when its creator loses the right to share it", async (t) => {
  const s = await privateAlbum(t);
  const agent = await login(s.app, "agent");
  const path = new URL(
    (await share(s.app, agent.headers, s.albumId)).json().url,
  ).pathname;
  s.db.prepare("UPDATE users SET role='volunteer' WHERE id=?").run(agent.user.id);
  assert.equal((await s.app.inject({ url: path })).statusCode, 404);
});
