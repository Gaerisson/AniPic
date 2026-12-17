import { useEffect, useState } from "react";
import { Server, Save, PlugZap } from "lucide-react";
import { api } from "./api.js";
import "./connectors.css";
import { Button } from "./ui.jsx";

// Self-hosted services: a local OpenAI-compatible model and GSpeech.
// Keys are write-only: the server never sends them back.
const blocks = {
  localAi: {
    title: "IA locale",
    hint: "Adresse compatible OpenAI, avec /v1 : Ollama (http://IP:11434/v1), LM Studio (http://IP:1234/v1), vLLM…",
    fields: [
      ["url", "Adresse du serveur", "http://192.168.0.63:11434/v1"],
      ["model", "Modèle", "qwen3:8b"],
      [
        "visionModel",
        "Modèle vision · légendes (facultatif)",
        "qwen2.5vl:7b",
      ],
    ],
    keyLabel: "Clé API (facultative)",
  },
  gspeech: {
    title: "GSpeech · voix off",
    hint: "Studio GSpeech du refuge. Utilisez de préférence la clé dédiée d’un préréglage : elle ne permet que ce rendu.",
    fields: [
      ["url", "Adresse du studio", "http://192.168.0.63:8004"],
      ["presetId", "Identifiant du préréglage", "voix-refuge"],
    ],
    keyLabel: "Clé du préréglage",
  },
};

function ConnectorBlock({ name, value, onSaved, notify }) {
  const spec = blocks[name];
  const [v, setV] = useState(value),
    [key, setKey] = useState(""),
    [remove, setRemove] = useState(false),
    [busy, setBusy] = useState(""),
    [message, setMessage] = useState(null);
  useEffect(() => setV(value), [value]);
  async function save() {
    setBusy("save");
    setMessage(null);
    try {
      const body = { url: v.url, apiKey: key || undefined, removeKey: remove };
      for (const [k] of spec.fields) body[k] = v[k] || "";
      const next = await api("/admin/connectors", {
        method: "PUT",
        body: { [name]: body },
      });
      setKey("");
      setRemove(false);
      onSaved(next);
      notify(`${spec.title} enregistrée.`);
    } catch (e) {
      setMessage({ error: true, text: e.message });
    } finally {
      setBusy("");
    }
  }
  async function test() {
    setBusy("test");
    setMessage(null);
    try {
      const r = await api("/admin/connectors/test", {
        method: "POST",
        body: { target: name },
      });
      setMessage({
        text:
          name === "gspeech"
            ? `Connexion réussie : ${Math.round(r.bytes / 1024)} Ko d’audio ${r.ext.toUpperCase()} en ${(r.ms / 1000).toFixed(1)} s.`
            : `Connexion réussie en ${(r.ms / 1000).toFixed(1)} s · réponse : « ${r.sample} »`,
      });
    } catch (e) {
      setMessage({ error: true, text: e.message });
    } finally {
      setBusy("");
    }
  }
  return (
    <div className="connector-block">
      <div className="connection-status">
        <strong>{spec.title}</strong>
        <span className={value.configured ? "ok" : ""}>
          {value.configured
            ? "Connecté" + (value.hasKey ? " · clé présente" : "")
            : "À configurer"}
          {value.fromEnvironment ? " · variables d’environnement" : ""}
        </span>
      </div>
      <p className="fineprint">{spec.hint}</p>
      <div className="form-two">
        {spec.fields.map(([k, label, placeholder]) => (
          <label key={k}>
            {label}
            <input
              value={v[k] || ""}
              placeholder={placeholder}
              onChange={(e) => setV({ ...v, [k]: e.target.value })}
              maxLength={k === "url" ? 300 : 150}
              spellCheck={false}
            />
          </label>
        ))}
      </div>
      <label>
        {spec.keyLabel}
        <input
          type="password"
          autoComplete="new-password"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder={
            value.hasKey ? "Laisser vide pour conserver la clé" : "Coller la clé"
          }
          maxLength={500}
        />
      </label>
      {value.hasKey && (
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={remove}
            onChange={(e) => setRemove(e.target.checked)}
          />
          Retirer la clé enregistrée
        </label>
      )}
      <div className="connector-actions">
        <Button
          type="button"
          icon={Save}
          variant="secondary"
          disabled={!!busy}
          onClick={save}
        >
          {busy === "save" ? "Enregistrement…" : "Enregistrer"}
        </Button>
        <Button
          type="button"
          icon={PlugZap}
          variant="quiet"
          disabled={!!busy || !value.configured}
          onClick={test}
        >
          {busy === "test" ? "Test en cours…" : "Tester la connexion"}
        </Button>
      </div>
      {message && (
        <p
          role={message.error ? "alert" : "status"}
          className={message.error ? "error-text" : "success-text"}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}

export function LocalConnectors({ notify }) {
  const [v, setV] = useState(null),
    [error, setError] = useState("");
  useEffect(() => {
    api("/admin/connectors")
      .then(setV)
      .catch((e) => setError(e.message));
  }, []);
  return (
    <section className="panel audio-config local-connectors">
      <h2>
        <Server size={20} /> Services du refuge
      </h2>
      <p className="fineprint">
        Serveurs installés chez vous : le texte n’en sort pas. Seul un
        administrateur règle ces adresses ; les clés restent sur le serveur
        AniPic.
      </p>
      {error && <p role="alert">{error}</p>}
      {v &&
        Object.keys(blocks).map((name) => (
          <ConnectorBlock
            key={name}
            name={name}
            value={v[name]}
            onSaved={setV}
            notify={notify}
          />
        ))}
    </section>
  );
}
