import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { fixture } from "./helpers.mjs";
import { createBackup } from "../server/backup.mjs";
import { verifyArchive } from "../server/archive-compression.mjs";

const addBlob = async (db, c, content, write = true) => {
  const hash = createHash("sha256").update(content).digest("hex");
  if (write) {
    await fs.mkdir(c.mediaDir, { recursive: true });
    await fs.writeFile(path.join(c.mediaDir, hash), content);
  }
  db.prepare("INSERT INTO blobs VALUES (?,?,?,?,?,?)").run(
    hash,
    content.length,
    1,
    1,
    "image/jpeg",
    new Date().toISOString(),
  );
  return hash;
};

test("one missing original no longer blocks every backup", async (t) => {
  const { db, c } = await fixture(t);
  const kept = await addBlob(db, c, Buffer.from("kept original"));
  const lost = await addBlob(db, c, Buffer.from("lost original"), false);
  const saved = await createBackup(db, c);
  assert.deepEqual(saved.missing, [lost]);
  const files = await verifyArchive(path.join(c.backupDir, saved.filename));
  assert.equal(files.has("media/" + kept), true);
  assert.equal(files.has("media/" + lost), false);
});

test("stale staging folders left by a crash are removed", async (t) => {
  const { db, c } = await fixture(t);
  await fs.mkdir(c.backupDir, { recursive: true });
  const stale = path.join(c.backupDir, ".stage-crashed");
  await fs.mkdir(stale);
  const old = new Date(Date.now() - 2 * 86400_000);
  await fs.utimes(stale, old, old);
  const fresh = path.join(c.backupDir, ".stage-running");
  await fs.mkdir(fresh);
  await createBackup(db, c);
  await assert.rejects(fs.stat(stale), { code: "ENOENT" });
  await fs.stat(fresh);
});
