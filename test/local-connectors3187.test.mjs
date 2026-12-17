import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture, login, wav } from "./helpers.mjs";

const SECRET_AI = "local-ai-secret-123",
  SECRET_TTS = "gspeech-secret-456";

async function configure(app, headers, body) {
  return app.inject({
    method: "PUT",
    url: "/api/admin/connectors",
    headers,
    payload: body,
  });
}
const full = {
  localAi: {
    url: "http://192.168.0.63:11434/v1/",
    model: "qwen3:8b",
    apiKey: SECRET_AI,
  },
  gspeech: {
    url: "http://192.168.0.63:8004",
    presetId: "voix-refuge",
    apiKey: SECRET_TTS,
  },
};

test("only an admin configures the connectors, and keys never come back", async (t) => {
  const { app } = await fixture(t);
  const admin = await login(app),
    agent = await login(app, "agent");
  assert.equal((await configure(app, agent.headers, full)).statusCode, 403);
  const saved = await configure(app, admin.headers, full);
  assert.equal(saved.statusCode, 200, saved.body);
  const view = await app.inject({
    url: "/api/admin/connectors",
    headers: admin.headers,
  });
  assert.equal(view.json().localAi.url, "http://192.168.0.63:11434/v1");
  assert.equal(view.json().localAi.configured, true);
  assert.equal(view.json().gspeech.configured, true);
  for (const r of [saved, view]) {
    assert.doesNotMatch(r.body, new RegExp(SECRET_AI));
    assert.doesNotMatch(r.body, new RegExp(SECRET_TTS));
  }
  const status = await app.inject({
    url: "/api/team-ai/status",
    headers: agent.headers,
  });
  assert.equal(status.json().localai, true);
  assert.equal(status.json().gspeech, true);
});

test("connector URLs must be plain http(s) addresses", async (t) => {
  const { app } = await fixture(t);
  const admin = await login(app);
  for (const url of [
    "ftp://192.168.0.63/v1",
    "http://user:pass@192.168.0.63/v1",
    "http://192.168.0.63/v1?x=1",
    "javascript:alert(1)",
  ])
    assert.equal(
      (
        await configure(app, admin.headers, {
          localAi: { url, model: "m" },
        })
      ).statusCode,
      400,
      url,
    );
});

test("the assistant can answer with the local AI", async (t) => {
  const calls = [];
  const { app } = await fixture(t, {
    aiFetcher: async (url, init) => {
      calls.push({ url, init });
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: "Bonjour depuis l’IA locale." } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
  });
  const admin = await login(app);
  await configure(app, admin.headers, { localAi: full.localAi });
  const r = await app.inject({
    method: "POST",
    url: "/api/assistant/chat",
    headers: admin.headers,
    payload: { query: "Comment trier les photos ?", provider: "localai" },
  });
  assert.equal(r.statusCode, 200, r.body);
  assert.match(r.json().text, /IA locale/);
  assert.equal(calls[0].url, "http://192.168.0.63:11434/v1/chat/completions");
  assert.equal(calls[0].init.headers.Authorization, "Bearer " + SECRET_AI);
  assert.equal(calls[0].init.redirect, "error");
  assert.equal(JSON.parse(calls[0].init.body).model, "qwen3:8b");
});

test("a voice-over can be rendered by GSpeech with its preset", async (t) => {
  const calls = [];
  const { app } = await fixture(t, {
    gspeechFetcher: async (url, init) => {
      calls.push({ url, init });
      return new Response(wav(2), {
        status: 200,
        headers: { "Content-Type": "audio/wav" },
      });
    },
  });
  const admin = await login(app),
    agent = await login(app, "agent");
  await configure(app, admin.headers, { gspeech: full.gspeech });
  const body = { text: "Voici Nala, une chatte très douce.", engine: "gspeech" };
  const r = await app.inject({
    method: "POST",
    url: "/api/video/narration/generate",
    headers: agent.headers,
    payload: body,
  });
  assert.equal(r.statusCode, 200, r.body);
  assert.equal(
    calls[0].url,
    "http://192.168.0.63:8004/v1/presets/voix-refuge/speech",
  );
  assert.equal(calls[0].init.headers.Authorization, "Bearer " + SECRET_TTS);
  assert.deepEqual(JSON.parse(calls[0].init.body), { input: body.text });
  assert.doesNotMatch(r.body, new RegExp(SECRET_TTS));
  const again = await app.inject({
    method: "POST",
    url: "/api/video/narration/generate",
    headers: agent.headers,
    payload: body,
  });
  assert.equal(again.json().cached, true);
  assert.equal(calls.length, 1);
});

test("GSpeech refusing the request gives a clear error without the key", async (t) => {
  const { app } = await fixture(t, {
    gspeechFetcher: async () => new Response("nope", { status: 401 }),
  });
  const admin = await login(app);
  await configure(app, admin.headers, { gspeech: full.gspeech });
  const r = await app.inject({
    method: "POST",
    url: "/api/video/narration/generate",
    headers: admin.headers,
    payload: { text: "Bonjour à tous.", engine: "gspeech" },
  });
  assert.equal(r.statusCode, 502);
  assert.match(r.json().error, /GSpeech/);
  assert.doesNotMatch(r.body, new RegExp(SECRET_TTS));
});

test("a GSpeech preset in a format AniPic cannot store is explained", async (t) => {
  const { app } = await fixture(t, {
    gspeechFetcher: async () =>
      new Response(Buffer.alloc(500, 1), {
        status: 200,
        headers: { "Content-Type": "audio/ogg" },
      }),
  });
  const admin = await login(app);
  await configure(app, admin.headers, { gspeech: full.gspeech });
  const r = await app.inject({
    method: "POST",
    url: "/api/admin/connectors/test",
    headers: admin.headers,
    payload: { target: "gspeech" },
  });
  assert.equal(r.statusCode, 502);
  assert.match(r.json().error, /WAV ou MP3/);
});

test("moving a connector to another host requires its key again", async (t) => {
  const { app } = await fixture(t);
  const admin = await login(app);
  await configure(app, admin.headers, { gspeech: full.gspeech });
  const moved = { ...full.gspeech, url: "http://10.0.0.9:8004" };
  delete moved.apiKey;
  const r = await configure(app, admin.headers, { gspeech: moved });
  assert.equal(r.statusCode, 400);
  assert.match(r.json().error, /clé/);
  // Same host, other preset: the key is kept.
  const samePlace = { ...full.gspeech, presetId: "autre" };
  delete samePlace.apiKey;
  assert.equal((await configure(app, admin.headers, { gspeech: samePlace })).statusCode, 200);
  assert.equal(
    (await configure(app, admin.headers, { gspeech: { ...moved, apiKey: "new-key" } }))
      .statusCode,
    200,
  );
});

test("the local AI is asked at most twice", async () => {
  const { requestAiText } = await import("../server/ai-response.mjs");
  let calls = 0;
  await assert.rejects(
    requestAiText({
      fetcher: async () => {
        calls++;
        return new Response(JSON.stringify({ choices: [{ message: { content: "" } }] }), {
          status: 200,
        });
      },
      url: "http://x/v1/chat/completions",
      headers: {},
      body: { max_tokens: 10 },
      provider: "tokenharbor",
      attempts: 2,
    }),
    (e) => e.code === "AI_EMPTY_RESPONSE",
  );
  assert.equal(calls, 2);
});
