import { test } from "node:test";
import assert from "node:assert/strict";
import { backupNotice } from "../src/job-messages.js";

test("a complete backup reads as verified", () => {
  const detail = JSON.stringify({ filename: "a.tar.gz", missing: [] });
  assert.deepEqual(backupNotice(detail), {
    message: "Sauvegarde terminée et vérifiée.",
    warning: false,
  });
  // Backups made before 3.18.5 have no missing list.
  assert.equal(backupNotice('{"filename":"a.tar.gz"}').warning, false);
  assert.equal(backupNotice("not json").warning, false);
});

test("missing originals are reported instead of a silent success", () => {
  const notice = backupNotice(JSON.stringify({ missing: ["a", "b"] }));
  assert.equal(notice.warning, true);
  assert.match(notice.message, /2 originaux introuvables/);
  assert.match(
    backupNotice(JSON.stringify({ missing: ["a"] })).message,
    /1 original introuvable/,
  );
});
