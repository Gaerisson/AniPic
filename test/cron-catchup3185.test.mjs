import { test } from "node:test";
import assert from "node:assert/strict";
import { syncDue } from "../shared/sync-schedule.mjs";

const cfg = {
  sourceMode: "spa_public_api",
  syncScheduleMode: "cron",
  syncCron: "0 3 * * *",
  syncTimeZone: "UTC",
};
const yesterday = "2026-12-05T03:00:05.000Z";

test("a cron sync still runs when the scheduler tick lands a minute late", () => {
  assert.equal(syncDue(cfg, yesterday, new Date("2026-12-06T03:00:40Z")), true);
  // A slow tick (backup, heavy job) can skip 03:00 entirely.
  assert.equal(syncDue(cfg, yesterday, new Date("2026-12-06T03:01:20Z")), true);
});

test("a cron sync already run for that minute is not repeated", () => {
  assert.equal(
    syncDue(cfg, "2026-12-06T03:00:10Z", new Date("2026-12-06T03:01:20Z")),
    false,
  );
  assert.equal(
    syncDue(cfg, yesterday, new Date("2026-12-06T04:00:00Z")),
    false,
  );
});
