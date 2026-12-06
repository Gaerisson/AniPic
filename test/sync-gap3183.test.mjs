import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./helpers.mjs";
import { normalizeSnapshot, applySnapshot } from "../server/source.mjs";
import { guardInventory, collectorConfig } from "../server/source-collect.mjs";
import { readPresence } from "../server/source-presence.mjs";
import { sourceHealth } from "../server/source-health.mjs";
import { saveSettings } from "../server/db.mjs";

const ids = (from, to) =>
  Array.from({ length: to - from }, (_, i) => "spa:" + (from + i));
const snap = (sourceIds, ageMs) =>
  normalizeSnapshot({
    schemaVersion: 1,
    scope: "spa:moree",
    fetchedAt: new Date(Date.now() - ageMs).toISOString(),
    complete: true,
    expectedCount: sourceIds.length,
    animals: sourceIds.map((sourceId) => ({
      sourceId,
      name: "Animal " + sourceId,
      species: "cat",
      status: "available",
    })),
  });

// Production state seen on 2026-12-06: 130 active fiches, last trusted
// inventory 83, live SPA inventory 72. Departures had piled up locally while
// the drop guard measured each new inventory against the local count.
async function driftedRefuge(t) {
  const { db } = await fixture(t);
  saveSettings(db, { sourceMode: "spa", archiveMissing: false });
  applySnapshot(db, snap(ids(0, 130), 3 * 3600_000));
  applySnapshot(db, snap(ids(0, 83), 2 * 3600_000));
  assert.equal(readPresence(db, "spa:moree").sourceIds.length, 83);
  return db;
}

test("drop guard compares with the last trusted inventory, not with stale local fiches", async (t) => {
  const db = await driftedRefuge(t);
  const checked = guardInventory(
    db,
    snap(ids(0, 72), 1000),
    collectorConfig({}),
  );
  assert.equal(checked.absenceSafe, true, checked.protection);
  assert.ok(checked.dropPercent < 20, String(checked.dropPercent));
  applySnapshot(db, checked);
  const health = sourceHealth(db);
  assert.equal(health.sourceCount, 72);
  assert.equal(health.missingCount, 130 - 72);
});

test("a sudden loss against the last trusted inventory still suspends archiving", async (t) => {
  const db = await driftedRefuge(t);
  const checked = guardInventory(
    db,
    snap(ids(0, 20), 1000),
    collectorConfig({}),
  );
  assert.equal(checked.absenceSafe, false);
  assert.match(checked.protection, /Baisse/);
});

test("with a species filter the drop is measured on the filtered local fiches", async (t) => {
  const { db } = await fixture(t);
  saveSettings(db, { sourceMode: "spa" });
  const mixed = normalizeSnapshot({
    schemaVersion: 1,
    scope: "spa:moree",
    fetchedAt: new Date(Date.now() - 3600_000).toISOString(),
    complete: true,
    expectedCount: 10,
    animals: ids(0, 10).map((sourceId, i) => ({
      sourceId,
      name: "Animal " + i,
      species: i < 5 ? "cat" : "dog",
      status: "available",
    })),
  });
  applySnapshot(db, mixed);
  const checked = guardInventory(
    db,
    { ...mixed, fetchedAt: new Date().toISOString() },
    collectorConfig({ sourceSpecies: ["cat"] }),
  );
  assert.equal(checked.animals.length, 5);
  assert.equal(checked.dropPercent, 0);
  assert.equal(checked.absenceSafe, false);
});
