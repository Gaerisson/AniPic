import { useEffect, useState } from "react";
import { Link2, Check, LoaderCircle, Unlink } from "lucide-react";
import { api, copyText } from "./api.js";
import { Button } from "./ui.jsx";
import { ActionMenu } from "./action-menu.jsx";
import "./share-link.css";

export function ShareLink({
  kind,
  targetId,
  notify,
  unavailable = false,
  childrenOption = false,
}) {
  const [withChildren, setWithChildren] = useState(false),
    [items, setItems] = useState([]),
    [link, setLink] = useState(null),
    [busy, setBusy] = useState(false),
    [copied, setCopied] = useState(false),
    [manual, setManual] = useState(false),
    [error, setError] = useState(""),
    [shareable, setShareable] = useState(false);
  const label =
    { animal: "fiche", collection: "collection" }[kind] || "photo";
  const endpoint = `/shares?kind=${kind}&targetId=${encodeURIComponent(targetId)}`;
  useEffect(() => {
    let active = true;
    api(endpoint)
      .then((d) => {
        if (active) {
          setItems(d.items);
          setShareable(d.shareable);
        }
      })
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [endpoint, unavailable]);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = async () => {
    setBusy(true);
    setError("");
    try {
      const current = await api(endpoint);
      const children = kind === "collection" && childrenOption && withChildren;
      // Reuse the last link only if it matches the sub-album choice.
      let value = link;
      if (
        !value ||
        !!value.include_children !== children ||
        !current.items.some((item) => item.id === value.id)
      ) {
        value = await api("/shares", {
          method: "POST",
          body:
            kind === "collection"
              ? { kind, targetId, includeChildren: children }
              : { kind, targetId },
        });
        setLink(value);
        setItems([value, ...current.items]);
      } else setItems(current.items);
      try {
        await copyText(value.url);
        setCopied(true);
        setManual(false);
        notify(
          "Lien public copié · accessible sans PIN ni compte pendant 30 jours.",
        );
      } catch {
        setManual(true);
        notify("Lien prêt : copiez-le dans le champ affiché.");
      }
    } catch (e) {
      setError(e.message);
      notify(e.message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="public-share-control">
      {kind === "collection" && childrenOption && (
        <label className="public-share-children">
          <input
            type="checkbox"
            checked={withChildren}
            disabled={busy || unavailable || !shareable}
            onChange={(e) => setWithChildren(e.target.checked)}
          />
          Inclure les sous-albums
        </label>
      )}
      <Button
        variant="secondary"
        icon={busy ? LoaderCircle : copied ? Check : Link2}
        disabled={busy || unavailable || !shareable}
        aria-label={`Copier le lien ${label}`}
        onClick={copy}
        title={
          unavailable || !shareable
            ? kind === "collection"
              ? "Rendez cet album public (ainsi que ses dossiers parents) pour pouvoir le partager."
              : "Cet élément est privé, archivé ou indisponible. Seules les photos publiques peuvent être partagées."
            : "Toute personne disposant du lien pourra ouvrir cet élément pendant 30 jours, sans PIN ni compte."
        }
      >
        {copied
          ? "Lien copié"
          : kind === "collection"
            ? items.length
              ? "Copier le lien"
              : "Créer le lien de partage"
            : `Copier le lien ${label}`}
      </Button>
      <ActionMenu label={`Liens ${label} (${items.length})`} busy={busy}>
        <strong>Partage public de la {label}</strong>
        <p>
          Tout détenteur du lien peut ouvrir cet élément sans PIN ni compte. Les
          liens expirent après 30 jours. Les photos privées sont exclues.
          {kind === "collection" &&
            " Les vidéos ne sont pas incluses. Les sous-albums le sont si vous cochez « Inclure les sous-albums » avant de créer le lien. Les visiteurs téléchargent les photos en pleine qualité."}
        </p>
        {link && (
          <label className="public-share-manual">
            Dernier lien créé
            <input
              aria-label={`Dernier lien public de la ${label}`}
              readOnly
              value={link.url}
              onFocus={(e) => e.currentTarget.select()}
            />
            <a href={link.url} target="_blank" rel="noopener noreferrer">
              Voir le partage
            </a>
            {shareable && !unavailable && (
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Voici la ${label} partagée sur AniPic : ${link.url}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link"
              >
                Préparer dans WhatsApp
              </a>
            )}
          </label>
        )}
        {error && <p role="alert">{error}</p>}
        {!items.length && <p>Aucun lien actif.</p>}
        {items.map((item) => (
          <div className="public-share-row" key={item.id}>
            <small>
              Créé le {new Date(item.created_at).toLocaleDateString("fr-FR")} ·
              expire le {new Date(item.expires_at).toLocaleDateString("fr-FR")}
              {kind === "collection" &&
                (item.include_children ? " · avec sous-albums" : " · album seul")}
            </small>
            <Button
              variant="quiet"
              icon={Unlink}
              disabled={busy}
              aria-label={`Désactiver le lien ${item.id.slice(0, 8)}`}
              onClick={async () => {
                setBusy(true);
                try {
                  await api(`/shares/${item.id}`, { method: "DELETE" });
                  setItems((previous) =>
                    previous.filter((row) => row.id !== item.id),
                  );
                  if (link?.id === item.id) {
                    setLink(null);
                    setManual(false);
                    setCopied(false);
                  }
                  notify(
                    "Lien désactivé. Il ne donne plus accès à cet élément.",
                  );
                } catch (e) {
                  setError(e.message);
                  notify(e.message, "error");
                } finally {
                  setBusy(false);
                }
              }}
            >
              Désactiver
            </Button>
          </div>
        ))}
      </ActionMenu>
      {manual && link && (
        <label className="public-share-manual">
          Lien à partager
          <input
            aria-label={`Lien public de la ${label}`}
            readOnly
            value={link.url}
            onFocus={(e) => e.currentTarget.select()}
          />
        </label>
      )}
    </div>
  );
}
