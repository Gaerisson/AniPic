import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import sharp from "sharp";
import { fixture, login, animal } from "./helpers.mjs";
import { ingest } from "../server/storage.mjs";

test("a deleted photo can no longer be downloaded anonymously", async (t) => {
  const { app, db, c } = await fixture(t),
    a = animal(db);
  const data = await sharp({
    create: { width: 60, height: 40, channels: 3, background: "#884422" },
  })
    .jpeg()
    .toBuffer();
  const p = await ingest(db, c, a, Readable.from(data), "p.jpg", false);
  const url = `/api/photos/${p.id}/download`;
  assert.equal((await app.inject({ url })).statusCode, 200);
  db.prepare("UPDATE photos SET deleted_at=? WHERE id=?").run(
    new Date().toISOString(),
    p.id,
  );
  // /media already refused it; the download route still served it.
  assert.equal((await app.inject({ url: `/media/${p.id}` })).statusCode, 404);
  assert.equal((await app.inject({ url })).statusCode, 404);
  const admin = await login(app);
  assert.equal(
    (await app.inject({ url, headers: admin.headers })).statusCode,
    200,
  );
});
