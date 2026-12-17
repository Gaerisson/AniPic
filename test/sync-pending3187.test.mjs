import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./helpers.mjs";
import { normalizeSnapshot, applySnapshot } from "../server/source.mjs";
import { sourceHealth } from "../server/source-health.mjs";
import { saveSettings } from "../server/db.mjs";

const ids = (n) => Array.from({ length: n }, (_, i) => "spa:" + i);
const snap = (sourceIds) =>
  normalizeSnapshot({
    schemaVersion: 1,
    scope: "spa:moree",
    fetchedAt: new Date().toISOString(),
    complete: true,
    expectedCount: sourceIds.length,
    animals: sourceIds.map((sourceId) => ({
      sourceId,
      name: "Animal " + sourceId,
      species: "cat",
      status: "available",
    })),
  });

async function departures(t, extra) {
  const { db } = await fixture(t);
  saveSettings(db, { sourceMode: "spa", ...extra });
  applySnapshot(db, snap(ids(10)));
  applySnapshot(db, snap(ids(8)));
  return db;
}

test("a gap that automatic archiving will close is pending, not an alert", async (t) => {
  const db = await departures(t, {
    archiveMissing: true,
    syncScheduleMode: "interval",
    syncIntervalHours: 6,
  });
  const health = sourceHealth(db);
  assert.equal(health.state, "pending");
  assert.equal(health.missingCount, 2);
  assert.match(health.resolving, /automatiquement/);
});

test("a gap that needs a person stays an alert", async (t) => {
  // Automatic archiving off: someone has to review the absent fiches.
  const manual = await departures(t, {
    archiveMissing: false,
    syncScheduleMode: "interval",
    syncIntervalHours: 6,
  });
  assert.equal(sourceHealth(manual).state, "mismatch");
});

test("without scheduled syncs nothing resolves by itself", async (t) => {
  const db = await departures(t, {
    archiveMissing: true,
    syncScheduleMode: "manual",
  });
  assert.equal(sourceHealth(db).state, "mismatch");
  assert.equal(sourceHealth(db).resolving, null);
});

test("an old inventory is not pending: the scheduled syncs may have stopped", async (t) => {
  const db = await departures(t, {
    archiveMissing: true,
    syncScheduleMode: "interval",
    syncIntervalHours: 6,
  });
  const later = Date.now() + 3 * 24 * 3600000;
  assert.equal(sourceHealth(db, undefined, later).state, "mismatch");
});

test("a missing animal the archiving pass skips keeps the alert", async (t) => {
  const db = await departures(t, {
    archiveMissing: true,
    syncScheduleMode: "interval",
    syncIntervalHours: 6,
  });
  // Adopted animals are never archived by the absence pass.
  db.prepare(
    "UPDATE animals SET status='adopted' WHERE source_id='spa:9'",
  ).run();
  assert.equal(sourceHealth(db).state, "mismatch");
});
