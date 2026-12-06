import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture, login } from "./helpers.mjs";
import { saveSettings } from "../server/db.mjs";

const count = (db) => db.prepare("SELECT COUNT(*) n FROM sessions").get().n;

test("health checks from the refuge network do not create agent sessions", async (t) => {
  const { app, db } = await fixture(t),
    agent = await login(app, "agent");
  saveSettings(db, {
    refugeNetworks: ["203.0.113.20"],
    refugeAgentId: agent.user.id,
  });
  const before = count(db);
  for (let i = 0; i < 5; i++) {
    const r = await app.inject({
      url: "/api/health",
      remoteAddress: "203.0.113.20",
    });
    assert.equal(r.statusCode, 200);
  }
  assert.equal(count(db), before);
});

test("creating a refuge agent session purges expired sessions", async (t) => {
  const { app, db } = await fixture(t),
    agent = await login(app, "agent");
  saveSettings(db, {
    refugeNetworks: ["203.0.113.20"],
    refugeAgentId: agent.user.id,
  });
  const insert = db.prepare("INSERT INTO sessions VALUES (?,?,?,?)");
  for (let i = 0; i < 3; i++)
    insert.run("old" + i, agent.user.id, "x", "2000-01-01T00:00:00.000Z");
  const r = await app.inject({
    url: "/api/session",
    remoteAddress: "203.0.113.20",
  });
  assert.equal(r.json().user.role, "agent");
  assert.equal(
    db
      .prepare("SELECT COUNT(*) n FROM sessions WHERE token_hash LIKE 'old%'")
      .get().n,
    0,
  );
});
