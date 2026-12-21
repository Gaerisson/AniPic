import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import sharp from "sharp";
import * as cheerio from "cheerio";
import { fixture, login } from "./helpers.mjs";
import { ingest } from "../server/storage.mjs";

const jpeg = (background, width = 2400, height = 1600) =>
  sharp({ create: { width, height, channels: 3, background } })
    .jpeg()
    .toBuffer();
async function album(app, headers, payload) {
  const r = await app.inject({ method: "POST", url: "/api/collections", headers, payload });
  assert.equal(r.statusCode, 201, r.body);
  return r.json().id;
}
const publish = (app, headers, albumId) =>
  app.inject({ method: "PATCH", url: `/api/collections/${albumId}`, headers, payload: { isPublic: true } });
const upload = async (s, albumId, color) =>
  ingest(s.db, s.c, null, Readable.from(await jpeg(color)), `${color}.jpg`, true, albumId);
async function link(app, headers, targetId, includeChildren) {
  const r = await app.inject({
    method: "POST",
    url: "/api/shares",
    headers,
    payload: { kind: "collection", targetId, ...(includeChildren === undefined ? {} : { includeChildren }) },
  });
  assert.equal(r.statusCode, 200, r.body);
  return { ...r.json(), path: new URL(r.json().url).pathname };
}

// Parent > (Chiots public > Bébés public), Secret private.
async function tree(t) {
  const s = await fixture(t);
  s.owner = await login(s.app);
  s.root = await album(s.app, s.owner.headers, { name: "Portes ouvertes" });
  s.pups = await album(s.app, s.owner.headers, { name: "Chiots", parentId: s.root });
  s.babies = await album(s.app, s.owner.headers, { name: "Bébés", parentId: s.pups });
  s.secret = await album(s.app, s.owner.headers, { name: "Secret", parentId: s.root });
  for (const a of [s.root, s.pups, s.babies]) await publish(s.app, s.owner.headers, a);
  s.rootPhoto = await upload(s, s.root, "#a05030");
  s.pupPhoto = await upload(s, s.pups, "#30a050");
  s.babyPhoto = await upload(s, s.babies, "#3050a0");
  s.secretPhoto = await upload(s, s.secret, "#808080");
  return s;
}
const ids = (body) => {
  const $ = cheerio.load(body);
  return $(".gallery a.open-photo")
    .map((_, el) => $(el).attr("href").split("/").pop())
    .get();
};

test("a collection link leaves sub-albums out unless asked", async (t) => {
  const s = await tree(t);
  const share = await link(s.app, s.owner.headers, s.root);
  assert.equal(share.includeChildren, false);
  const page = await s.app.inject({ url: share.path });
  assert.deepEqual(ids(page.body), [s.rootPhoto.id]);
  assert.equal((await s.app.inject({ url: `${share.path}/photo/${s.pupPhoto.id}` })).statusCode, 404);
});

test("with sub-albums, each one gets its own section, including private ones for an admin", async (t) => {
  const s = await tree(t);
  const share = await link(s.app, s.owner.headers, s.root, true);
  assert.equal(share.includeChildren, true);
  const page = await s.app.inject({ url: share.path });
  assert.equal(page.statusCode, 200, page.body);
  const $ = cheerio.load(page.body);
  assert.deepEqual(
    $("section.album h2").map((_, el) => $(el).text()).get(),
    ["Chiots", "Bébés", "Secret"],
  );
  // A table of contents jumps to each section.
  assert.equal($("nav.albums a").length, 3);
  assert.deepEqual(
    ids(page.body).sort(),
    [s.rootPhoto.id, s.pupPhoto.id, s.babyPhoto.id, s.secretPhoto.id].sort(),
  );
  for (const p of [s.pupPhoto, s.babyPhoto, s.secretPhoto])
    assert.equal((await s.app.inject({ url: `${share.path}/photo/${p.id}` })).statusCode, 200);
  const listed = await s.app.inject({
    url: `/api/shares?kind=collection&targetId=${s.root}`,
    headers: s.owner.headers,
  });
  assert.equal(listed.json().items[0].include_children, 1);
});

test("a volunteer's link with sub-albums shows only the public ones", async (t) => {
  const s = await tree(t);
  const volunteer = await login(s.app, "volunteer");
  const share = await link(s.app, volunteer.headers, s.root, true);
  const page = await s.app.inject({ url: share.path });
  assert.deepEqual(ids(page.body).sort(), [s.rootPhoto.id, s.pupPhoto.id, s.babyPhoto.id].sort());
  assert.doesNotMatch(page.body, /Secret/);
  assert.equal((await s.app.inject({ url: `${share.path}/photo/${s.secretPhoto.id}` })).statusCode, 404);
  // Making a sub-album private removes it from the link at once.
  await s.app.inject({
    method: "PATCH",
    url: `/api/collections/${s.pups}`,
    headers: s.owner.headers,
    payload: { isPublic: false },
  });
  assert.deepEqual(ids((await s.app.inject({ url: share.path })).body), [s.rootPhoto.id]);
});

test("the gallery shows light thumbnails; a click opens the full photo in a viewer", async (t) => {
  const s = await tree(t);
  const share = await link(s.app, s.owner.headers, s.root, true);
  const $ = cheerio.load((await s.app.inject({ url: share.path })).body);
  const first = $(".gallery figure").first();
  const thumb = await s.app.inject({ url: first.find("img").attr("src") });
  assert.equal(thumb.statusCode, 200);
  assert.ok((await sharp(thumb.rawPayload).metadata()).width <= 640);
  // The viewer: full resolution image, caption area, download, neighbours.
  const viewerUrl = first.find("a.open-photo").attr("href");
  const viewer = await s.app.inject({ url: viewerUrl });
  assert.equal(viewer.statusCode, 200, viewer.body);
  assert.equal(viewer.headers["cache-control"], "no-store");
  const v = cheerio.load(viewer.body);
  const full = await s.app.inject({ url: v("img.full").attr("src") });
  assert.equal(full.headers["content-type"], "image/jpeg");
  assert.equal((await sharp(full.rawPayload).metadata()).width, 2400);
  assert.equal(v("a.next").length, 1);
  assert.match(v("a.back").attr("href"), new RegExp(`^${share.path}`));
  const download = await s.app.inject({ url: v("a.download").attr("href") });
  assert.match(download.headers["content-disposition"], /^attachment;/);
  assert.equal((await sharp(download.rawPayload).metadata()).width, 2400);
  // A viewer for a photo outside the link is refused.
  const outside = await link(s.app, s.owner.headers, s.pups);
  assert.equal(
    (await s.app.inject({ url: `${outside.path}/v/${s.rootPhoto.id}` })).statusCode,
    404,
  );
});
