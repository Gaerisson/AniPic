import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./helpers.mjs";
import { normalizeSnapshot, applySnapshot } from "../server/source.mjs";
import { guardInventory, collectorConfig } from "../server/source-collect.mjs";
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
const H = 3600_000;

async function refuge(t) {
  const { db } = await fixture(t);
  saveSettings(db, { sourceMode: "spa" });
  applySnapshot(db, snap(ids(100)));
  return db;
}

test("a real drop seen identically three times over twelve hours is accepted", async (t) => {
  const db = await refuge(t),
    cfg = collectorConfig({}),
    start = Date.now();
  const check = (at, record = true) =>
    guardInventory(db, snap(ids(60)), cfg, { record, now: start + at });
  assert.equal(check(0).absenceSafe, false);
  assert.equal(check(6 * H).absenceSafe, false);
  // A diagnostic run must not count as a confirmation.
  assert.equal(check(13 * H, false).absenceSafe, false);
  const third = check(13 * H);
  assert.equal(third.absenceSafe, true, third.protection);
  assert.equal(third.dropConfirmed, true);
});

test("a changing inventory restarts the confirmation of a drop", async (t) => {
  const db = await refuge(t),
    cfg = collectorConfig({}),
    start = Date.now();
  guardInventory(db, snap(ids(60)), cfg, { record: true, now: start });
  guardInventory(db, snap(ids(60)), cfg, { record: true, now: start + 6 * H });
  const changed = guardInventory(db, snap(ids(59)), cfg, {
    record: true,
    now: start + 13 * H,
  });
  assert.equal(changed.absenceSafe, false);
});

test("three identical inventories within minutes do not unlock a drop", async (t) => {
  const db = await refuge(t),
    cfg = collectorConfig({}),
    start = Date.now();
  let last;
  for (let i = 0; i < 4; i++)
    last = guardInventory(db, snap(ids(60)), cfg, {
      record: true,
      now: start + i * 60000,
    });
  assert.equal(last.absenceSafe, false);
  assert.match(last.protection, /Baisse.*confirm/);
});
