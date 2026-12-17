import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import sharp from "sharp";
import { fixture, login, animal } from "./helpers.mjs";
import { ingest } from "../server/storage.mjs";

const jpeg = (color) =>
  sharp({ create: { width: 1600, height: 1000, channels: 3, background: color } })
    .jpeg()
    .toBuffer();

async function setup(t, reply = "« Nala profite du soleil dans le jardin. »\n") {
  const calls = [];
  const ctx = await fixture(t, {
    aiFetcher: async (url, init) => {
      calls.push({ url, body: JSON.parse(init.body) });
      return new Response(
        JSON.stringify({ choices: [{ message: { content: reply } }] }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
  });
  const admin = await login(ctx.app);
  const a = animal(ctx.db, "Nala");
  const photo = await ingest(ctx.db, ctx.c, a, Readable.from(await jpeg("#806040")), "n.jpg", false);
  return { ...ctx, admin, calls, photo };
}
const configure = (app, headers, localAi) =>
  app.inject({ method: "PUT", url: "/api/admin/connectors", headers, payload: { localAi } });
const suggest = (app, headers, payload) =>
  app.inject({ method: "POST", url: "/api/captions/suggest", headers, payload });

test("a caption needs the local AI to be configured", async (t) => {
  const s = await setup(t);
  const r = await suggest(s.app, s.admin.headers, { kind: "photo", id: s.photo.id });
  assert.equal(r.statusCode, 409);
  assert.match(r.json().error, /IA locale/);
});

test("the local AI sees a reduced image and the public facts, and only suggests", async (t) => {
  const s = await setup(t);
  await configure(s.app, s.admin.headers, {
    url: "http://192.168.0.63:11434/v1",
    model: "qwen3:8b",
    visionModel: "qwen2.5vl:7b",
  });
  const volunteer = await login(s.app, "volunteer");
  const r = await suggest(s.app, volunteer.headers, { kind: "photo", id: s.photo.id });
  assert.equal(r.statusCode, 200, r.body);
  assert.equal(r.json().caption, "Nala profite du soleil dans le jardin.");
  const body = s.calls[0].body;
  assert.equal(body.model, "qwen2.5vl:7b");
  const parts = body.messages.at(-1).content;
  const image = parts.find((p) => p.type === "image_url").image_url.url;
  assert.match(image, /^data:image\/jpeg;base64,/);
  const meta = await sharp(Buffer.from(image.split(",")[1], "base64")).metadata();
  assert.ok(meta.width <= 768, "image reduced before leaving AniPic");
  assert.match(parts.find((p) => p.type === "text").text, /Nala/);
  // Nothing saved: the team checks the suggestion first.
  assert.equal(s.db.prepare("SELECT caption FROM photos WHERE id=?").get(s.photo.id).caption, "");
  const viewer = await login(s.app, "viewer");
  assert.equal((await suggest(s.app, viewer.headers, { kind: "photo", id: s.photo.id })).statusCode, 403);
});

test("album photos can be captioned too, with the text model by default", async (t) => {
  const s = await setup(t, "Deux chiots jouent dans l’herbe.");
  await configure(s.app, s.admin.headers, { url: "http://192.168.0.63:11434/v1", model: "gemma3:12b" });
  const created = await s.app.inject({
    method: "POST",
    url: "/api/collections",
    headers: s.admin.headers,
    payload: { name: "Sortie" },
  });
  const item = await ingest(s.db, s.c, null, Readable.from(await jpeg("#408060")), "a.jpg", true, created.json().id);
  const r = await suggest(s.app, s.admin.headers, { kind: "album", id: item.id });
  assert.equal(r.statusCode, 200, r.body);
  assert.equal(r.json().caption, "Deux chiots jouent dans l’herbe.");
  assert.equal(s.calls[0].body.model, "gemma3:12b");
  assert.equal((await suggest(s.app, s.admin.headers, { kind: "album", id: s.photo.id })).statusCode, 404);
});

test("a reasoning model's thoughts and labels are removed from the caption", async () => {
  const { cleanCaption } = await import("../server/captions.mjs");
  assert.equal(
    cleanCaption("<think>Je regarde l'image…</think>\nLégende : \"Rio attend sa balade.\"", 200),
    "Rio attend sa balade.",
  );
  assert.equal(cleanCaption("un deux trois quatre", 10), "un deux…");
  assert.throws(() => cleanCaption("  \n ", 200), /aucune légende/);
});
