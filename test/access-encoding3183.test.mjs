import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture, login, animal } from "./helpers.mjs";
import { saveSettings } from "../server/db.mjs";

test("percent-encoded paths cannot bypass the site PIN", async (t) => {
  const { app, db } = await fixture(t);
  animal(db);
  saveSettings(db, { accessPinEnabled: true });
  assert.equal((await app.inject({ url: "/api/animals" })).statusCode, 401);
  for (const url of ["/%61pi/animals", "/api/%61nimals", "/%66eed.xml"]) {
    const r = await app.inject({ url });
    assert.equal(r.statusCode, 400, url);
    assert.equal(r.json().error, "Adresse invalide.");
    assert.doesNotMatch(r.body, /Nala/, url);
  }
  // Legitimate encodings (query strings, non-ASCII) still work.
  const { headers } = await login(app);
  const ok = await app.inject({
    url: "/api/animals?q=%C3%A9t%C3%A9",
    headers,
  });
  assert.equal(ok.statusCode, 200, ok.body);
});

test("percent-encoded paths cannot reach a disabled module", async (t) => {
  const { app, db } = await fixture(t);
  const { headers } = await login(app);
  saveSettings(db, { enabledModules: { stats: false } });
  assert.equal(
    (await app.inject({ url: "/api/stats", headers })).statusCode,
    503,
  );
  const r = await app.inject({ url: "/api/%73tats", headers });
  assert.equal(r.statusCode, 400, r.body);
});
