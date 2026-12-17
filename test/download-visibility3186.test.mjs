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

test("an archived photo or a trashed animal's photo is not served anonymously", async (t) => {
  const { app, db, c } = await fixture(t);
  const data = await sharp({
    create: { width: 60, height: 40, channels: 3, background: "#448822" },
  })
    .jpeg()
    .toBuffer();
  const archived = await ingest(db, c, animal(db), Readable.from(data), "a.jpg", false);
  db.prepare("UPDATE photos SET archived_at=? WHERE id=?").run(
    new Date().toISOString(),
    archived.id,
  );
  const trashedAnimal = animal(db, "Corbeille");
  const other = await sharp({
    create: { width: 60, height: 40, channels: 3, background: "#224488" },
  })
    .jpeg()
    .toBuffer();
  const trashed = await ingest(db, c, trashedAnimal, Readable.from(other), "t.jpg", false);
  db.prepare("INSERT INTO settings(key,value) VALUES (?,?)").run(
    "animalTrash:" + trashedAnimal,
    JSON.stringify({ at: new Date().toISOString() }),
  );
  const admin = await login(app);
  for (const p of [archived, trashed]) {
    assert.equal((await app.inject({ url: `/media/${p.id}` })).statusCode, 404);
    assert.equal(
      (await app.inject({ url: `/media/${p.id}`, headers: admin.headers }))
        .statusCode,
      200,
    );
  }
});
