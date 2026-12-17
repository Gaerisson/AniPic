// Self-hosted services on the refuge network: an OpenAI-compatible text model
// (Ollama, LM Studio, vLLM…) and the GSpeech voice studio. Only an admin sets
// their addresses; keys stay in files beside the database and never leave
// the server.
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { audit, settings, saveSettings } from "./db.mjs";

// publicMessage: these messages hold no secret, so 5xx keep their wording.
const fail = (message, statusCode = 400) =>
  Object.assign(new Error(message), {
    statusCode,
    publicMessage: message,
    code: "AI_CONNECTOR",
  });

const keyFiles = { localAi: ".localai-key", gspeech: ".gspeech-key" };
const keyFile = (c, name) => path.join(c.dbDir, keyFiles[name]);
function storedKey(c, name) {
  try {
    return readFileSync(keyFile(c, name), "utf8").trim();
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
    return "";
  }
}
function writeKey(c, name, value) {
  const temporary = keyFile(c, name) + ".tmp";
  writeFileSync(temporary, value, { encoding: "utf8", mode: 0o600 });
  renameSync(temporary, keyFile(c, name));
}

// A base address: http(s), no credentials, no query or fragment.
export function serviceUrl(value) {
  let u;
  try {
    u = new URL(value);
  } catch {
    return null;
  }
  if (
    !["http:", "https:"].includes(u.protocol) ||
    u.username ||
    u.password ||
    u.search ||
    u.hash
  )
    return null;
  return u.href.replace(/\/+$/, "");
}
const urlField = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || serviceUrl(v), "Adresse http(s) invalide.")
  .transform((v) => (v ? serviceUrl(v) : ""));
const keyField = z
  .string()
  .trim()
  .max(500)
  .regex(/^[\x21-\x7e]*$/)
  .optional();

export function localAiConfig(c, db) {
  const s = settings(db);
  const url = serviceUrl(process.env.LOCAL_AI_URL || s.localAiUrl || "");
  const model = process.env.LOCAL_AI_MODEL || s.localAiModel || "";
  // Captions need a model that reads images; by default the text model.
  const visionModel =
    process.env.LOCAL_AI_VISION_MODEL || s.localAiVisionModel || "";
  const key = process.env.LOCAL_AI_API_KEY || storedKey(c, "localAi");
  return { url, model, visionModel, key, configured: !!(url && model) };
}
export function gspeechConfig(c, db) {
  const s = settings(db);
  const url = serviceUrl(process.env.GSPEECH_URL || s.gspeechUrl || "");
  const presetId = process.env.GSPEECH_PRESET_ID || s.gspeechPresetId || "";
  const key = process.env.GSPEECH_API_KEY || storedKey(c, "gspeech");
  return { url, presetId, key, configured: !!(url && presetId && key) };
}

async function readBounded(response, max) {
  const chunks = [];
  let count = 0;
  for await (const part of response.body || []) {
    count += part.length;
    if (count > max) throw fail("Réponse du service trop volumineuse.", 502);
    chunks.push(part);
  }
  return Buffer.concat(chunks);
}

// Renders text with the configured GSpeech preset. Returns the audio bytes
// and a file extension; the preset decides the voice and the format.
export async function gspeechSpeech(c, db, text) {
  const cfg = gspeechConfig(c, db);
  if (!cfg.configured)
    throw fail("Configurez GSpeech dans API & connexions.", 409);
  let r;
  try {
    r = await (c.gspeechFetcher || fetch)(
      `${cfg.url}/v1/presets/${encodeURIComponent(cfg.presetId)}/speech`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + cfg.key,
        },
        body: JSON.stringify({ input: text }),
        redirect: "error",
        signal: AbortSignal.timeout(180000),
      },
    );
  } catch {
    throw fail("GSpeech ne répond pas. Vérifiez que le studio est démarré.", 504);
  }
  if (!r.ok) {
    await r.body?.cancel();
    throw fail(
      r.status === 401 || r.status === 403
        ? "GSpeech a refusé la clé. Vérifiez la clé du préréglage."
        : r.status === 404
          ? "Préréglage GSpeech introuvable."
          : `GSpeech a refusé la demande (${r.status}).`,
      502,
    );
  }
  // The video studio stores WAV and MP3 only (see mediaMetadata in video.mjs).
  const type = (r.headers.get("content-type") || "").toLowerCase();
  const ext = /mpeg|mp3/.test(type)
    ? "mp3"
    : /wav|wave/.test(type) || type === "" || type === "application/octet-stream"
      ? "wav"
      : null;
  if (!ext) {
    await r.body?.cancel();
    throw fail(
      type.startsWith("audio/")
        ? "Réglez le préréglage GSpeech en sortie WAV ou MP3 : AniPic n’enregistre pas ce format."
        : "GSpeech n’a pas renvoyé un fichier audio.",
      502,
    );
  }
  const audio = await readBounded(r, 60 * 1024 ** 2);
  if (audio.length < 100) throw fail("Audio GSpeech vide.", 502);
  return { audio, ext };
}

export async function registerLocalConnectors(app, { db, c, authorized }) {
  const view = () => {
    const ai = localAiConfig(c, db),
      tts = gspeechConfig(c, db);
    return {
      localAi: {
        url: ai.url || "",
        model: ai.model,
        visionModel: ai.visionModel,
        hasKey: !!ai.key,
        configured: ai.configured,
        fromEnvironment: !!process.env.LOCAL_AI_URL,
      },
      gspeech: {
        url: tts.url || "",
        presetId: tts.presetId,
        hasKey: !!tts.key,
        configured: tts.configured,
        fromEnvironment: !!process.env.GSPEECH_URL,
      },
    };
  };
  const admin = { preHandler: authorized(["admin"]) };
  app.get("/api/admin/connectors", admin, async () => view());
  app.put("/api/admin/connectors", admin, async (req) => {
    const v = z
      .object({
        localAi: z
          .object({
            url: urlField,
            model: z.string().trim().max(150).regex(/^[\w.:/@-]*$/),
            visionModel: z
              .string()
              .trim()
              .max(150)
              .regex(/^[\w.:/@-]*$/)
              .default(""),
            apiKey: keyField,
            removeKey: z.boolean().default(false),
          })
          .strict()
          .optional(),
        gspeech: z
          .object({
            url: urlField,
            presetId: z.string().trim().max(100).regex(/^[\w.-]*$/),
            apiKey: keyField,
            removeKey: z.boolean().default(false),
          })
          .strict()
          .optional(),
      })
      .strict()
      .parse(req.body);
    // A stored key never follows the service to another host unasked.
    const origin = (u) => (u ? new URL(u).origin : "");
    const current = { localAi: localAiConfig(c, db), gspeech: gspeechConfig(c, db) };
    for (const name of ["localAi", "gspeech"]) {
      const next = v[name];
      if (
        next &&
        storedKey(c, name) &&
        !next.apiKey &&
        !next.removeKey &&
        origin(next.url) !== origin(current[name].url)
      )
        throw fail(
          "Nouvelle adresse : saisissez à nouveau la clé, ou cochez « Retirer la clé enregistrée ».",
        );
    }
    const changes = {};
    if (v.localAi) {
      changes.localAiUrl = v.localAi.url;
      changes.localAiModel = v.localAi.model;
      changes.localAiVisionModel = v.localAi.visionModel;
      if (v.localAi.apiKey || v.localAi.removeKey)
        writeKey(c, "localAi", v.localAi.removeKey ? "" : v.localAi.apiKey);
    }
    if (v.gspeech) {
      changes.gspeechUrl = v.gspeech.url;
      changes.gspeechPresetId = v.gspeech.presetId;
      if (v.gspeech.apiKey || v.gspeech.removeKey)
        writeKey(c, "gspeech", v.gspeech.removeKey ? "" : v.gspeech.apiKey);
    }
    saveSettings(db, changes);
    audit(db, req.user, "connectors_configured", {
      localAi: !!v.localAi,
      gspeech: !!v.gspeech,
    });
    return view();
  });
  // A real, short call so the admin knows the address, key and model work.
  app.post(
    "/api/admin/connectors/test",
    { ...admin, config: { rateLimit: { max: 6, timeWindow: "1 minute" } } },
    async (req) => {
      const { target } = z
        .object({ target: z.enum(["localAi", "gspeech"]) })
        .strict()
        .parse(req.body);
      const started = Date.now();
      if (target === "gspeech") {
        const { audio, ext } = await gspeechSpeech(c, db, "Test AniPic.");
        return { ok: true, ms: Date.now() - started, bytes: audio.length, ext };
      }
      const { teamText } = await import("./team-ai.mjs");
      const text = await teamText(
        c,
        db,
        "localai",
        "Réponds uniquement par le mot OK.",
        "Test de connexion.",
      );
      return { ok: true, ms: Date.now() - started, sample: text.slice(0, 80) };
    },
  );
}
