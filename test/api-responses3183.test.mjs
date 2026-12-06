import { test } from "node:test";
import assert from "node:assert/strict";
import { readResponse } from "../src/api.js";

test("a proxy 413 HTML page becomes a readable size message", () => {
  const r = readResponse(413, "<html><body>413 Request Entity Too Large</body></html>");
  assert.equal(r.ok, false);
  assert.match(r.error, /trop volumineu/);
  assert.equal(r.status, 413);
});
test("gateway failures and unknown errors keep their status", () => {
  assert.match(readResponse(502, "Bad gateway").error, /indisponible/);
  assert.match(readResponse(500, "").error, /500/);
});
test("JSON errors and successes are kept; empty success is not an error", () => {
  assert.deepEqual(readResponse(400, '{"error":"Animal introuvable."}'), {
    ok: false,
    status: 400,
    error: "Animal introuvable.",
    code: undefined,
    data: { error: "Animal introuvable." },
  });
  assert.deepEqual(readResponse(200, '{"items":[]}').data, { items: [] });
  assert.deepEqual(readResponse(204, ""), { ok: true, status: 204, data: {} });
  assert.match(readResponse(400, "null").error, /400/);
});
test("a 2xx HTML page (captive portal, proxy) is an error, not an empty success", () => {
  const r = readResponse(200, "<html>Portail</html>");
  assert.equal(r.ok, false);
  assert.match(r.error, /Réponse serveur invalide/);
});

test("an upload can be cancelled and reports it in French", async () => {
  const { uploadWithProgress } = await import("../src/api.js");
  let aborted = false;
  globalThis.XMLHttpRequest = class {
    upload = {};
    open() {}
    setRequestHeader() {}
    send() {}
    abort() {
      aborted = true;
      this.onabort?.();
    }
  };
  try {
    const controller = new AbortController();
    const pending = uploadWithProgress("/x", null, () => {}, {
      signal: controller.signal,
    });
    controller.abort();
    await assert.rejects(pending, (e) => e.name === "AbortError" && /annulé/.test(e.message));
    assert.equal(aborted, true);
  } finally {
    delete globalThis.XMLHttpRequest;
  }
});
