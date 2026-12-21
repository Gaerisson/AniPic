import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import sharp from "sharp";
import * as cheerio from "cheerio";
import { fixture, login, animal } from "./helpers.mjs";
import { ingest } from "../server/storage.mjs";
import { saveSettings } from "../server/db.mjs";
import { createApp } from "../server/app.mjs";

const jpeg = (background) =>
  sharp({ create: { width: 120, height: 90, channels: 3, background } })
    .jpeg()
    .toBuffer();
const album = async (app, headers, payload) => {
  const r = await app.inject({
    method: "POST",
    url: "/api/collections",
    headers,
    payload,
  });
  assert.equal(r.statusCode, 201, r.body);
  return r.json().id;
};
const publish = async (app, headers, albumId, isPublic) => {
  const r = await app.inject({
    method: "PATCH",
    url: `/api/collections/${albumId}`,
    headers,
    payload: { isPublic },
  });
  assert.equal(r.statusCode, 200, r.body);
};
const share = (app, headers, targetId) =>
  app.inject({
    method: "POST",
    url: "/api/shares",
    headers,
    payload: { kind: "collection", targetId },
  });

async function sharedAlbum(t) {
  const ctx = await fixture(t),
    { app, db, c } = ctx,
    owner = await login(app),
    a = animal(db, "Pixel"),
    visible = await ingest(
      db,
      c,
      a,
      Readable.from(await jpeg("#a05030")),
      "v.jpg",
      false,
    ),
    hidden = await ingest(
      db,
      c,
      a,
      Readable.from(await jpeg("#3050a0")),
      "h.jpg",
      true,
    );
  const albumId = await album(app, owner.headers, {
    name: "Sortie <au parc>",
    description: "Une belle journée",
    photoIds: [visible.id, hidden.id],
  });
  const uploaded = await ingest(
    db,
    c,
    null,
    Readable.from(await jpeg("#30a050")),
    "u.jpg",
    true,
    albumId,
  );
  const child = await album(app, owner.headers, {
    name: "Sous-album",
    parentId: albumId,
  });
  const other = await ingest(
    db,
    c,
    null,
    Readable.from(await jpeg("#808080")),
    "o.jpg",
    true,
    child,
  );
  return { ...ctx, owner, albumId, child, visible, hidden, uploaded, other };
}

test("a volunteer can share only a public collection; a viewer never", async (t) => {
  const { app, owner, albumId } = await sharedAlbum(t);
  const viewer = await login(app, "viewer"),
    volunteer = await login(app, "volunteer");
  assert.equal((await share(app, volunteer.headers, albumId)).statusCode, 404);
  await publish(app, owner.headers, albumId, true);
  assert.equal((await share(app, viewer.headers, albumId)).statusCode, 403);
  const r = await share(app, volunteer.headers, albumId);
  assert.equal(r.statusCode, 200, r.body);
  const listed = await app.inject({
    url: `/api/shares?kind=collection&targetId=${albumId}`,
    headers: volunteer.headers,
  });
  assert.equal(listed.json().shareable, true);
  assert.equal(listed.json().items.length, 1);
});

test("a collection link shows its visible photos without PIN, and nothing else", async (t) => {
  const s = await sharedAlbum(t);
  const volunteer = await login(s.app, "volunteer");
  await publish(s.app, s.owner.headers, s.albumId, true);
  const url = new URL(
    (await share(s.app, volunteer.headers, s.albumId)).json().url,
  ).pathname;
  saveSettings(s.db, { accessPinEnabled: true });
  const page = await s.app.inject({ url });
  assert.equal(page.statusCode, 200, page.body);
  assert.equal(page.headers["cache-control"], "no-store");
  const $ = cheerio.load(page.body);
  assert.equal($("h1").text(), "Sortie <au parc>");
  assert.doesNotMatch(page.body, /<au parc>/);
  assert.match($("main").text(), /Une belle journée/);
  const sources = $("img")
    .map((_, el) => $(el).attr("src"))
    .get();
  assert.deepEqual(
    sources.map((src) => src.split("/").pop().split("?")[0]).sort(),
    [s.visible.id, s.uploaded.id].sort(),
  );
  for (const p of [s.visible, s.uploaded])
    assert.equal(
      (await s.app.inject({ url: `${url}/photo/${p.id}` })).statusCode,
      200,
    );
  // Hidden photo of the collection, photo of a sub-album, unrelated id.
  for (const p of [s.hidden, s.other])
    assert.equal(
      (await s.app.inject({ url: `${url}/photo/${p.id}` })).statusCode,
      404,
    );
  assert.equal(
    (await s.app.inject({ url: `${url}/source-photo` })).statusCode,
    404,
  );
  // A volunteer's link stops when the collection becomes private.
  await publish(s.app, s.owner.headers, s.albumId, false);
  for (const u of [url, `${url}/photo/${s.visible.id}`])
    assert.equal((await s.app.inject({ url: u })).statusCode, 404);
});

test("photos of an archived animal leave the shared collection", async (t) => {
  const s = await sharedAlbum(t);
  await publish(s.app, s.owner.headers, s.albumId, true);
  const url = new URL(
    (await share(s.app, s.owner.headers, s.albumId)).json().url,
  ).pathname;
  assert.equal(
    (await s.app.inject({ url: `${url}/photo/${s.visible.id}` })).statusCode,
    200,
  );
  s.db
    .prepare("UPDATE animals SET archived_at=?")
    .run(new Date().toISOString());
  assert.equal(
    (await s.app.inject({ url: `${url}/photo/${s.visible.id}` })).statusCode,
    404,
  );
  assert.doesNotMatch(
    (await s.app.inject({ url })).body,
    new RegExp(s.visible.id),
  );
});

test("an existing share table is migrated to accept collections without losing links", async (t) => {
  const { app, db, c } = await fixture(t),
    owner = await login(app),
    a = animal(db);
  const old = await app.inject({
    method: "POST",
    url: "/api/shares",
    headers: owner.headers,
    payload: { kind: "animal", targetId: a },
  });
  db.exec(`ALTER TABLE public_shares RENAME TO shares_copy;
    CREATE TABLE public_shares(
    id TEXT PRIMARY KEY,token_hash TEXT UNIQUE NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('animal','photo')),
    target_id TEXT NOT NULL,created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,expires_at TEXT NOT NULL,revoked_at TEXT);
    INSERT INTO public_shares SELECT id,token_hash,kind,target_id,created_by,created_at,expires_at,revoked_at FROM shares_copy; DROP TABLE shares_copy;`);
  await app.close();
  const reopened = await createApp(c);
  try {
    const path = new URL(old.json().url).pathname;
    assert.equal((await reopened.inject({ url: path })).statusCode, 200);
    const sql = reopened.db
      .prepare("SELECT sql FROM sqlite_master WHERE name='public_shares'")
      .get().sql;
    assert.match(sql, /'collection'/);
    assert.ok(
      reopened.db
        .prepare("PRAGMA table_info(public_shares)")
        .all()
        .some((col) => col.name === "include_children"),
    );
  } finally {
    await reopened.close();
  }
});
