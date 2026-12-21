import { randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import { z } from "zod";
import sharp from "sharp";
import { id, now, audit, settings, transaction } from "./db.mjs";
import { hashToken } from "./auth.mjs";
import { derivative, fullJpeg } from "./storage.mjs";
import { sourcePhotoBuffer } from "./source-photo.mjs";
import { publicAnimalMetadata } from "./animal-facts.mjs";
import { isAnimalTrashed } from "./trash.mjs";
import { publicAlbum } from "./albums.mjs";

const roles = ["admin", "editor", "agent", "volunteer"];
import { canPublish } from "./publishers.mjs";
const targetSchema = z
  .object({
    kind: z.enum(["animal", "photo", "collection"]),
    targetId: z.string().uuid(),
  })
  .strict();
const createSchema = targetSchema.extend({
  includeChildren: z.boolean().default(false),
});
const MAX_ALBUMS = 40;
const escape = (value = "") =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const missing = () =>
  Object.assign(
    new Error(
      "Cet élément ne peut pas être partagé : il est privé, supprimé ou indisponible.",
    ),
    { statusCode: 404 },
  );
const css = `:root{color-scheme:light;font-family:system-ui,sans-serif;color:#24231f;background:#f6f3ed}*{box-sizing:border-box}body{margin:0}main{max-width:1020px;margin:auto;padding:28px 20px 48px}.brand{font-size:24px;font-weight:850;margin-bottom:32px}.brand span{color:#b7521b}.app-entry{margin:0 0 28px}.open-app{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:11px 18px;border-radius:999px;background:#a94e1c;color:white;font-size:15px;font-weight:700;text-decoration:none}.open-app:hover{background:#873d15}.open-app:focus-visible{outline:3px solid #24231f;outline-offset:4px}.tag{font-size:13px;color:#6b533e;letter-spacing:.03em}h1{font-size:clamp(30px,6vw,54px);line-height:1.1;margin:12px 0 20px}h1:after{content:'.';color:#bd5d25}p{line-height:1.7;white-space:pre-line;overflow-wrap:anywhere}.facts{display:flex;flex-wrap:wrap;gap:10px;margin:20px 0}.facts span{border:1px solid #ddd3c4;border-radius:20px;padding:8px 14px;font-size:14px}.gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:18px;margin:28px 0}figure{margin:0;padding:12px;background:white;border-radius:20px;box-shadow:0 8px 30px #3021120c}figure:first-child{grid-column:1/-1}.gallery.uniform figure:first-child{grid-column:auto}.gallery.uniform img{aspect-ratio:4/3;object-fit:cover;max-height:none}img{display:block;width:100%;max-height:72vh;object-fit:contain;border-radius:12px;background:#f2eee8}figcaption{padding:12px 4px 2px;line-height:1.5;overflow-wrap:anywhere}a{color:#914317;text-underline-offset:3px}.download{display:inline-block;margin:12px 4px 4px}footer{margin-top:36px;border-top:1px solid #ddd3c4;padding-top:18px;color:#756c62;font-size:13px}.notice{background:white;border-radius:20px;padding:24px}.hint{font-size:14px;color:#756c62;margin:0 0 18px}nav.albums{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 22px}nav.albums a{display:inline-flex;gap:8px;align-items:center;border:1px solid #ddd3c4;border-radius:999px;padding:8px 14px;background:white;color:#5b3a22;font-size:14px;font-weight:600;text-decoration:none}nav.albums a span{color:#8a7d70;font-weight:500}.gallery.grid{grid-template-columns:repeat(auto-fill,minmax(min(44%,210px),1fr));gap:12px;margin:14px 0 30px}.grid figure,.grid figure:first-child{grid-column:auto;padding:0;background:none;box-shadow:none;border-radius:16px}.grid .open-photo{display:block;overflow:hidden;border-radius:16px;background:#ece5da;box-shadow:0 6px 22px #3021121a}.grid .open-photo:focus-visible{outline:3px solid #a94e1c;outline-offset:3px}.grid img{aspect-ratio:1;object-fit:cover;max-height:none;border-radius:0;pointer-events:none;-webkit-touch-callout:none;user-select:none;-webkit-user-drag:none;transition:transform .3s}.grid .open-photo:hover img{transform:scale(1.04)}.grid figcaption{font-size:13px;color:#4d443b;padding:8px 4px 0}section.album{margin-top:34px;padding-top:26px;border-top:1px solid #e4dccf;scroll-margin-top:16px}section.album h2{font-size:clamp(22px,4vw,30px);margin:0}.meta{font-size:13px;color:#7a6f63;margin:4px 0 0}.viewer-bar{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:14px;color:#756c62}h1.small{font-size:clamp(22px,4vw,32px);margin:14px 0 16px}.full-link{display:block}img.full{width:auto;max-width:100%;max-height:68vh;margin:auto;border-radius:16px;box-shadow:0 10px 36px #30211224}.caption{text-align:center;margin:14px auto 0;max-width:720px}.viewer-actions{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:20px 0 8px}.btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;margin:0;padding:10px 18px;border-radius:999px;border:1px solid #ddd3c4;background:white;color:#5b3a22;font-weight:650;text-decoration:none}.btn.primary{background:#a94e1c;border-color:#a94e1c;color:white}.btn.primary:hover{background:#873d15}.viewer-actions+.hint{text-align:center}@media(max-width:440px){main{padding:20px 16px}.brand{margin-bottom:24px}.viewer-actions .btn{flex:1 1 40%}.viewer-actions .download{order:3;flex-basis:100%}}`;

function headers(reply) {
  return reply
    .header("Cache-Control", "no-store")
    .header("Referrer-Policy", "no-referrer")
    .header("X-Robots-Tag", "noindex, nofollow, noarchive")
    .header(
      "Content-Security-Policy",
      "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    );
}
function page(title, body, image = "", url = "") {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><meta name="referrer" content="no-referrer"><title>${escape(title)} · AniPic</title><meta property="og:title" content="${escape(title)}"><meta property="og:type" content="website">${image ? `<meta property="og:image" content="${escape(image)}">` : ""}${url ? `<meta property="og:url" content="${escape(url)}">` : ""}<style>${css}</style></head><body><main><div class="brand">AniPic<span>.</span></div>${body}</main></body></html>`;
}

async function sendPhoto(reply, data, download) {
  if (download === "1") {
    const jpeg = await sharp(data)
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 90 })
      .toBuffer();
    return reply
      .header("Content-Disposition", 'attachment; filename="portrait.jpg"')
      .type("image/jpeg")
      .send(jpeg);
  }
  return reply.type("image/webp").send(data);
}

export async function registerPublicShares(app, { db, c, authorized }) {
  const schema = `CREATE TABLE IF NOT EXISTS public_shares(
    id TEXT PRIMARY KEY,token_hash TEXT UNIQUE NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('animal','photo','collection')),
    target_id TEXT NOT NULL,created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,expires_at TEXT NOT NULL,revoked_at TEXT);`;
  const existing = db
    .prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='public_shares'")
    .get();
  // SQLite cannot alter a CHECK constraint: rebuild the table, keeping links.
  if (existing && !existing.sql.includes("'collection'"))
    transaction(db, () =>
      db.exec(`ALTER TABLE public_shares RENAME TO public_shares_v1;
        ${schema}
        INSERT INTO public_shares SELECT id,token_hash,kind,target_id,created_by,created_at,expires_at,revoked_at FROM public_shares_v1;
        DROP TABLE public_shares_v1;`),
    );
  db.exec(`${schema}
    CREATE INDEX IF NOT EXISTS public_share_target ON public_shares(kind,target_id,created_at);`);
  // A collection link may also show the sub-albums (chosen at creation).
  if (
    !db
      .prepare("PRAGMA table_info(public_shares)")
      .all()
      .some((col) => col.name === "include_children")
  )
    db.exec(
      "ALTER TABLE public_shares ADD COLUMN include_children INTEGER NOT NULL DEFAULT 0",
    );
  const animal = (animalId) => {
    const row = db.prepare("SELECT * FROM animals WHERE id=?").get(animalId);
    if (!row || isAnimalTrashed(db, row.id)) throw missing();
    return row;
  };
  const photo = (photoId, animalId = null) => {
    const row = db
      .prepare(
        "SELECT p.* FROM photos p WHERE p.id=? AND p.hidden=0 AND p.deleted_at IS NULL AND p.archived_at IS NULL",
      )
      .get(photoId);
    if (row) {
      if (animalId && row.animal_id !== animalId) throw missing();
      animal(row.animal_id);
      return row;
    }
    if (animalId) throw missing();
    const albumPhoto = db
      .prepare(
        "SELECT p.*,c.name album_name FROM album_photos p JOIN collections c ON c.id=p.collection_id WHERE p.id=? AND p.deleted_at IS NULL",
      )
      .get(photoId);
    if (!albumPhoto || !publicAlbum(db, albumPhoto.collection_id))
      throw missing();
    return albumPhoto;
  };
  // A collection link shows only the album's own visible images. Admins and
  // agents may share a private album; others only albums whose whole ancestry
  // is public. The creator's current role is re-checked on every view.
  // Same rule as publishing an album (server/publishers.mjs).
  const privateSharer = (sharer) => canPublish(db, sharer);
  const collection = (collectionId, sharer) => {
    const row = db
      .prepare("SELECT * FROM collections WHERE id=?")
      .get(collectionId);
    if (!row || (!privateSharer(sharer) && !publicAlbum(db, row.id)))
      throw missing();
    return row;
  };
  const collectionPhotos = (collectionId) =>
    db
      .prepare(
        `SELECT p.id AS id,p.caption AS caption,p.created_at AS created_at,NULL AS animal_id FROM album_photos p JOIN blobs b ON b.hash=p.hash WHERE p.collection_id=? AND p.deleted_at IS NULL AND b.mime LIKE 'image/%'
        UNION ALL
        SELECT p.id,p.caption,p.created_at,p.animal_id FROM collection_photos cp JOIN photos p ON p.id=cp.photo_id JOIN animals a ON a.id=p.animal_id WHERE cp.collection_id=? AND p.hidden=0 AND p.deleted_at IS NULL AND p.archived_at IS NULL AND a.archived_at IS NULL
        ORDER BY created_at DESC,id LIMIT 120`,
      )
      .all(collectionId, collectionId)
      .filter((p) => !p.animal_id || !isAnimalTrashed(db, p.animal_id));
  const creator = (share) => ({ id: share.created_by, role: share.creator_role });
  // The album, then (if the link includes them) its sub-albums depth first,
  // by name. Same visibility rule as the album, re-checked on every view.
  const shareAlbums = (share) => {
    const sharer = creator(share),
      root = collection(share.target_id, sharer);
    const out = [{ album: root, path: [], photos: collectionPhotos(root.id) }];
    if (!share.include_children) return out;
    const children = db.prepare("SELECT * FROM collections WHERE parent_id=?");
    const seen = new Set([root.id]);
    const walk = (parentId, trail, depth) => {
      if (depth > 12) return;
      const rows = children
        .all(parentId)
        .sort((a, b) => a.name.localeCompare(b.name, "fr"));
      for (const row of rows) {
        if (seen.has(row.id) || out.length >= MAX_ALBUMS) continue;
        seen.add(row.id);
        if (!privateSharer(sharer) && !publicAlbum(db, row.id)) continue;
        out.push({ album: row, path: trail, photos: collectionPhotos(row.id) });
        walk(row.id, [...trail, row.name], depth + 1);
      }
    };
    walk(root.id, [], 1);
    return out;
  };
  // Every photo a link opens, in page order (for the viewer's neighbours).
  const sharePhotos = (share) => {
    if (share.kind === "collection")
      return shareAlbums(share).flatMap((section) =>
        section.photos.map((p) => ({ ...p, album: section.album.name })),
      );
    if (share.kind === "photo") {
      const p = photo(share.target_id);
      return [{ id: p.id, caption: p.caption, album: p.album_name }];
    }
    const a = animal(share.target_id);
    return db
      .prepare(
        "SELECT id,caption FROM photos WHERE animal_id=? AND hidden=0 AND deleted_at IS NULL AND archived_at IS NULL ORDER BY id=? DESC,created_at DESC LIMIT 60",
      )
      .all(a.id, a.cover_id || "")
      .map((p) => ({ ...p, animal: a.name }));
  };
  const collectionPhoto = (photoId, share) => {
    if (!sharePhotos(share).some((p) => p.id === photoId)) throw missing();
    const row =
      db.prepare("SELECT * FROM album_photos WHERE id=?").get(photoId) ||
      db.prepare("SELECT * FROM photos WHERE id=?").get(photoId);
    if (!row) throw missing();
    return row;
  };
  const target = (kind, targetId, sharer) =>
    kind === "animal"
      ? animal(targetId)
      : kind === "collection"
        ? collection(targetId, sharer)
        : photo(targetId);
  const find = (token) => {
    if (!/^[\w-]{43}$/.test(token)) throw missing();
    const row = db
      .prepare(
        "SELECT s.*,u.role creator_role FROM public_shares s JOIN users u ON u.id=s.created_by WHERE s.token_hash=? AND s.revoked_at IS NULL AND s.expires_at>? AND u.active=1 AND u.role IN ('admin','editor','agent','volunteer')",
      )
      .get(hashToken(token), now());
    if (!row) throw missing();
    target(row.kind, row.target_id, creator(row));
    return row;
  };
  const publicPath = (token) => `/s/${token}`;
  const until = (share) =>
    new Date(share.expires_at).toLocaleDateString("fr-FR", {
      timeZone: "Europe/Paris",
    });
  const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;
  // Square thumbnails; the link opens the viewer in full resolution. The
  // thumbnail itself ignores the pointer, so a right click or a long press
  // offers the link (full photo), not a small copy of the image.
  const grid = (base, photos, name, eager = 0) =>
    `<div class="gallery grid">${photos
      .map(
        (item, i) =>
          `<figure id="p-${escape(item.id)}"><a class="open-photo" href="${escape(`${base}/v/${item.id}`)}" aria-label="${escape(`Afficher en grand : ${item.caption || name}`)}"><img src="${escape(`${base}/photo/${item.id}?size=grid`)}" alt="${escape(item.caption || name)}" draggable="false" ${i < eager ? "" : 'loading="lazy"'}></a>${item.caption ? `<figcaption>${escape(item.caption)}</figcaption>` : ""}</figure>`,
      )
      .join("")}</div>`;
  function collectionPage(share, token) {
    const sections = shareAlbums(share),
      album = sections[0].album,
      base = publicPath(token),
      refuge = settings(db).refugeName;
    const subs = sections.slice(1).filter((s) => s.photos.length),
      total = sections.reduce((n, s) => n + s.photos.length, 0),
      first = sections.find((s) => s.photos.length)?.photos[0];
    const nav = subs.length
      ? `<nav class="albums" aria-label="Albums de la collection">${subs
          .map(
            (s) =>
              `<a href="#a-${escape(s.album.id)}">${escape(s.album.name)}<span>${s.photos.length}</span></a>`,
          )
          .join("")}</nav>`
      : "";
    const own = sections[0].photos.length
      ? grid(base, sections[0].photos, album.name, 8)
      : "";
    const children = subs
      .map(
        (s) =>
          `<section class="album" id="a-${escape(s.album.id)}"><h2>${escape(s.album.name)}</h2><p class="meta">${s.path.length ? `Dans ${escape(s.path.join(" › "))} · ` : ""}${plural(s.photos.length, "photo")}</p>${s.album.description ? `<p>${escape(s.album.description)}</p>` : ""}${grid(base, s.photos, s.album.name)}</section>`,
      )
      .join("");
    const body = `<p class="app-entry"><a class="open-app" href="/#collections">Ouvrir AniPic</a></p><div class="tag">${escape(refuge)} · Collection partagée · ${plural(total, "photo")}${subs.length ? ` · ${plural(subs.length, "sous-album")}` : ""}</div><h1>${escape(album.name)}</h1>${album.description ? `<p>${escape(album.description)}</p>` : ""}${total ? '<p class="hint">Touchez une photo pour l’afficher en pleine qualité, puis l’enregistrer.</p>' : ""}${nav}${own}${children}${total ? "" : '<p class="notice">Aucune photo publique dans cette collection pour le moment.</p>'}<footer>Partagé par l’équipe du refuge · accessible sans compte ni code PIN jusqu’au ${escape(until(share))}. Ce lien peut être désactivé par l’équipe.</footer>`;
    return page(
      album.name,
      body,
      first ? new URL(`${base}/photo/${first.id}`, c.origin).href : "",
      new URL(base, c.origin).href,
    );
  }
  function viewerPage(share, token, photoId) {
    const items = sharePhotos(share),
      i = items.findIndex((p) => p.id === photoId);
    if (i < 0) throw missing();
    const item = items[i],
      base = publicPath(token),
      name = item.album || item.animal || "Photo",
      total = items.length;
    const at = (p) => `${base}/v/${p.id}`;
    const body = `<div class="viewer-bar"><a class="back" href="${escape(`${base}#p-${item.id}`)}">← Retour ${share.kind === "collection" ? "à l’album" : "au partage"}</a><span>${i + 1} / ${total}</span></div><h1 class="small">${escape(name)}</h1><a class="full-link" href="${escape(`${base}/photo/${item.id}?size=full`)}"><img class="full" src="${escape(`${base}/photo/${item.id}?size=full`)}" alt="${escape(item.caption || name)}" fetchpriority="high"></a>${item.caption ? `<p class="caption">${escape(item.caption)}</p>` : ""}<div class="viewer-actions">${i > 0 ? `<a class="btn prev" href="${escape(at(items[i - 1]))}">← Précédente</a>` : ""}<a class="btn primary download" href="${escape(`${base}/photo/${item.id}?download=1`)}" download>Télécharger en pleine qualité (JPG)</a>${i < total - 1 ? `<a class="btn next" href="${escape(at(items[i + 1]))}">Suivante →</a>` : ""}</div><p class="hint">Un clic droit ou un appui long sur la photo l’enregistre aussi en pleine qualité.</p>`;
    return page(name, body);
  }
  const list = (kind, targetId, user) =>
    db
      .prepare(
        "SELECT id,created_at,expires_at,include_children FROM public_shares WHERE kind=? AND target_id=? AND revoked_at IS NULL AND expires_at>? AND (created_by=? OR ?='admin') ORDER BY created_at DESC LIMIT 100",
      )
      .all(kind, targetId, now(), user.id, user.role);
  app.get("/api/shares", { preHandler: authorized(roles) }, async (req) => {
    const v = targetSchema.parse(req.query);
    let shareable = true;
    try {
      target(v.kind, v.targetId, req.user);
    } catch {
      shareable = false;
    }
    return { items: list(v.kind, v.targetId, req.user), shareable };
  });
  app.post(
    "/api/shares",
    {
      preHandler: authorized(roles),
      config: { rateLimit: { max: 20, timeWindow: "1 minute" } },
    },
    async (req) => {
      const v = createSchema.parse(req.body);
      const includeChildren = v.kind === "collection" && v.includeChildren;
      target(v.kind, v.targetId, req.user);
      const count = db
        .prepare(
          "SELECT COUNT(*) n FROM public_shares WHERE kind=? AND target_id=? AND created_by=? AND revoked_at IS NULL AND expires_at>?",
        )
        .get(v.kind, v.targetId, req.user.id, now()).n;
      if (count >= 20)
        throw Object.assign(
          new Error("Désactivez un ancien lien avant d’en créer un nouveau."),
          { statusCode: 429 },
        );
      const token = randomBytes(32).toString("base64url"),
        shareId = id(),
        createdAt = now(),
        expiresAt = new Date(Date.now() + 30 * 86400000).toISOString();
      db.prepare(
        "INSERT INTO public_shares(id,token_hash,kind,target_id,created_by,created_at,expires_at,include_children) VALUES (?,?,?,?,?,?,?,?)",
      ).run(
        shareId,
        hashToken(token),
        v.kind,
        v.targetId,
        req.user.id,
        createdAt,
        expiresAt,
        includeChildren ? 1 : 0,
      );
      audit(db, req.user, "public_share_created", {
        shareId,
        kind: v.kind,
        targetId: v.targetId,
        includeChildren,
        expiresAt,
      });
      return {
        id: shareId,
        url: new URL(publicPath(token), c.origin).href,
        created_at: createdAt,
        expires_at: expiresAt,
        include_children: includeChildren ? 1 : 0,
        includeChildren,
      };
    },
  );
  app.delete(
    "/api/shares/:id",
    { preHandler: authorized(roles) },
    async (req, reply) => {
      const shareId = z.string().uuid().parse(req.params.id);
      const row = db
        .prepare(
          "SELECT id FROM public_shares WHERE id=? AND (created_by=? OR ?='admin')",
        )
        .get(shareId, req.user.id, req.user.role);
      if (!row) return reply.code(404).send({ error: "Lien introuvable." });
      db.prepare("UPDATE public_shares SET revoked_at=? WHERE id=?").run(
        now(),
        shareId,
      );
      audit(db, req.user, "public_share_revoked", { shareId });
      return { ok: true };
    },
  );

  app.get("/s/:token", async (req, reply) => {
    headers(reply);
    try {
      const share = find(req.params.token);
      if (share.kind === "collection")
        return reply
          .type("text/html; charset=utf-8")
          .send(collectionPage(share, req.params.token));
      const p = share.kind === "photo" ? photo(share.target_id) : null;
      const a = p?.collection_id
          ? { name: p.album_name }
          : animal(p?.animal_id || share.target_id),
        metadata = publicAnimalMetadata(JSON.parse(a.source_metadata || "{}"));
      const base = publicPath(req.params.token),
        refuge = settings(db).refugeName;
      const photos = p
        ? [p]
        : db
            .prepare(
              "SELECT id,caption FROM photos WHERE animal_id=? AND hidden=0 AND deleted_at IS NULL AND archived_at IS NULL ORDER BY id=? DESC,created_at DESC LIMIT 60",
            )
            .all(a.id, a.cover_id || "");
      const images = photos.map((item) => ({
        src: `${base}/photo/${item.id}`,
        view: `${base}/v/${item.id}`,
        caption: item.caption || `Portrait de ${a.name}`,
      }));
      if (!images.length && metadata.thumbnail)
        images.push({
          src: `${base}/source-photo`,
          caption: `Photo du site SPA · ${a.name}`,
        });
      const facts = p
        ? []
        : [
            { dog: "Chien", cat: "Chat", other: "NAC" }[a.species],
            a.breed,
            { female: "Femelle", male: "Mâle" }[a.sex],
            metadata.ageLabel,
          ];
      const gallery = images
        .map(
          (item, i) =>
            `<figure><a href="${escape(item.view || item.src)}" aria-label="Afficher en grand la photo de ${escape(a.name)}"><img src="${escape(item.src)}" alt="${escape(item.caption)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}></a><figcaption>${escape(item.caption)}</figcaption><a class="download" href="${escape(item.src)}?download=1" download="portrait.jpg">Télécharger la photo (JPG)</a></figure>`,
        )
        .join("");
      const source = (() => {
        try {
          const u = new URL(a.source_url);
          return u.protocol === "https:" &&
            ["www.la-spa.fr", "la-spa.fr"].includes(u.hostname)
            ? u.href
            : "";
        } catch {
          return "";
        }
      })();
      const until = new Date(share.expires_at).toLocaleDateString("fr-FR", {
        timeZone: "Europe/Paris",
      });
      const appLink = p?.collection_id
        ? '<p class="app-entry"><a class="open-app" href="/#collections">Ouvrir AniPic</a></p>'
        : `<p class="app-entry"><a class="open-app" href="/#animal/${encodeURIComponent(a.id)}">Ouvrir la fiche dans AniPic</a></p>`;
      const body = `${appLink}<div class="tag">${escape(refuge)} · ${p ? "Photo partagée" : "Fiche partagée"}</div><h1>${escape(a.name)}</h1>${
        p
          ? ""
          : `<div class="facts">${facts
              .filter(Boolean)
              .map((f) => `<span>${escape(f)}</span>`)
              .join("")}</div><p>${escape(a.description)}</p>`
      }<div class="gallery">${gallery || '<p class="notice">Aucune photo publique disponible pour le moment.</p>'}</div>${!p && source ? `<p><a href="${escape(source)}" target="_blank" rel="noopener noreferrer">Voir la fiche sur le site de la SPA</a></p>` : ""}<footer>Partagé par l’équipe du refuge · accessible sans compte ni code PIN jusqu’au ${escape(until)}. Ce lien peut être désactivé par l’équipe.</footer>`;
      return reply
        .type("text/html; charset=utf-8")
        .send(
          page(
            a.name,
            body,
            images[0] ? new URL(images[0].src, c.origin).href : "",
            new URL(base, c.origin).href,
          ),
        );
    } catch {
      return reply
        .code(404)
        .type("text/html; charset=utf-8")
        .send(
          page(
            "Lien indisponible",
            "<h1>Lien indisponible</h1><p>Ce lien a expiré, a été désactivé ou son contenu n’est plus disponible. Demandez un nouveau lien à l’équipe du refuge.</p>",
          ),
        );
    }
  });
  app.get("/s/:token/photo/:id", async (req, reply) => {
    headers(reply);
    try {
      const share = find(req.params.token),
        photoId = z.string().uuid().parse(req.params.id);
      if (share.kind === "photo" && share.target_id !== photoId)
        throw missing();
      const p =
          share.kind === "collection"
            ? collectionPhoto(photoId, share)
            : photo(photoId, share.kind === "animal" ? share.target_id : null),
        cfg = settings(db),
        limit = cfg.cacheMB * 1024 ** 2;
      // Downloads and the viewer get the original resolution.
      if (req.query.download === "1" || req.query.size === "full") {
        const data = await fs.readFile(await fullJpeg(c, p, limit));
        if (req.query.download === "1")
          reply.header(
            "Content-Disposition",
            `attachment; filename="${share.kind === "collection" ? `photo-${photoId.slice(0, 8)}` : "portrait"}.jpg"`,
          );
        return reply.type("image/jpeg").send(data);
      }
      const width = req.query.size === "grid" ? 640 : 1280;
      const file = await derivative(c, p, width, cfg.thumbQuality, limit);
      return reply.type("image/webp").send(await fs.readFile(file));
    } catch {
      return reply.code(404).send({ error: "Photo partagée indisponible." });
    }
  });
  app.get("/s/:token/v/:id", async (req, reply) => {
    headers(reply);
    try {
      const share = find(req.params.token),
        photoId = z.string().uuid().parse(req.params.id);
      return reply
        .type("text/html; charset=utf-8")
        .send(viewerPage(share, req.params.token, photoId));
    } catch {
      return reply
        .code(404)
        .type("text/html; charset=utf-8")
        .send(
          page(
            "Photo indisponible",
            "<h1>Photo indisponible</h1><p>Cette photo n’est plus partagée par ce lien.</p>",
          ),
        );
    }
  });
  app.get("/s/:token/source-photo", async (req, reply) => {
    headers(reply);
    let share;
    try {
      share = find(req.params.token);
      if (share.kind !== "animal") throw missing();
    } catch {
      return reply.code(404).send({ error: "Photo partagée indisponible." });
    }
    try {
      const data = await sourcePhotoBuffer(db, c, share.target_id, 1280);
      return await sendPhoto(reply, data, req.query.download);
    } catch {
      return reply
        .code(503)
        .header("Retry-After", "2")
        .send({ error: "Photo SPA temporairement indisponible." });
    }
  });
}
