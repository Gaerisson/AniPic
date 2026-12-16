import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./helpers.mjs";
import { saveSettings } from "../server/db.mjs";

test("PIN gate exemptions match whole routes, not prefixes", async (t) => {
  const { app, db } = await fixture(t);
  saveSettings(db, { accessPinEnabled: true });
  for (const url of ["/api/health", "/api/session", "/api/gate/status?x=1"])
    assert.notEqual((await app.inject({ url })).statusCode, 401, url);
  // A future /api/sessions or /api/healthcheck must stay behind the PIN.
  for (const url of [
    "/api/sessions",
    "/api/healthcheck",
    "/api/session-export",
  ])
    assert.equal((await app.inject({ url })).statusCode, 401, url);
});
