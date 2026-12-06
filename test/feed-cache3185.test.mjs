import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture, login } from "./helpers.mjs";

test("the RSS feed is never stored by shared caches", async (t) => {
  // When activity is team-only, a public cache would hand the feed to anyone.
  const { app } = await fixture(t),
    admin = await login(app);
  const r = await app.inject({ url: "/feed.xml", headers: admin.headers });
  assert.equal(r.statusCode, 200, r.body);
  assert.match(r.headers["cache-control"], /^private\b/);
});
