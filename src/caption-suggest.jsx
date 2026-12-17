import { useEffect, useState } from "react";
import { Sparkles, LoaderCircle } from "lucide-react";
import { api } from "./api.js";
import "./connectors.css";

// One status request for every caption form of the page.
let statusRequest = null;
const localAiReady = () =>
  (statusRequest ??= api("/team-ai/status")
    .then((s) => !!s.localai)
    .catch(() => {
      statusRequest = null;
      return false;
    }));

// Fills the "caption" field of its own form with the local AI's suggestion.
// The team reads it, edits it if needed, then saves with the form's button.
export function CaptionSuggest({ kind, id, notify }) {
  const [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    localAiReady().then((ok) => live && setReady(ok));
    return () => {
      live = false;
    };
  }, []);
  if (!ready) return null;
  return (
    <button
      type="button"
      className="button quiet caption-suggest"
      disabled={busy}
      onClick={async (e) => {
        const field = e.currentTarget.form?.elements.caption;
        setBusy(true);
        try {
          const r = await api("/captions/suggest", {
            method: "POST",
            body: { kind, id },
          });
          if (field) {
            field.value = r.caption;
            field.focus();
          }
          notify?.("Légende proposée : vérifiez-la avant d’enregistrer.");
        } catch (err) {
          notify?.(err.message, "error");
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? (
        <LoaderCircle className="spin" size={15} />
      ) : (
        <Sparkles size={15} />
      )}
      {busy ? "L’IA locale regarde la photo…" : "Suggérer une légende"}
    </button>
  );
}
