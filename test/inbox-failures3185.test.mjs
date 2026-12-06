import { test } from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { fixture } from "./helpers.mjs";
import { scanImports } from "../server/inbox.mjs";

const stable = async (file) => {
  const old = new Date(Date.now() - 60000);
  await fs.utimes(file, old, old);
};

test("an unreadable file in the drop folder is not retried at every scan", async (t) => {
  const { db, c, base } = await fixture(t);
  c.importDir = path.join(base, "depot");
  await fs.mkdir(c.importDir);
  const broken = path.join(c.importDir, "broken.jpg");
  await fs.writeFile(broken, "not an image");
  await stable(broken);
  const first = await scanImports(db, c);
  assert.equal(first.errors.length, 1);
  const second = await scanImports(db, c);
  // It used to fail again and consume the 100-file quota of each pass.
  assert.equal(second.errors.length, 0);
  assert.equal(second.skipped, 1);
  // A corrected file (new content, new date) is read again.
  await fs.writeFile(
    broken,
    await sharp({
      create: { width: 40, height: 30, channels: 3, background: "#123456" },
    })
      .jpeg()
      .toBuffer(),
  );
  await stable(broken);
  const third = await scanImports(db, c);
  assert.equal(third.added, 1);
});
