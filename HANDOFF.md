# HANDOFF
- Date : 2026-12-17
- Dernier assistant : Claude Code (Opus 5.5)
- Branche : main | tag v3.18.9 publié (CI 50137601813 verte) ; 3.19.0 commitée en local
- Clone de travail : `C:\Users\gaetan\Documents\Codex\2026-12-06\anipic` (les anciennes copies `2026-10-13\voi\outputs\anipic` et `work\publish313` sont périmées, non touchées)

## Objectif
1. Upload de photos de 30-40 Mo. 2. Écart « 130 dans AniPic ↔ 83 dans l'inventaire SPA ». 3. Revue du code.

## Terminé (commité et poussé, non déployé)
- **Upload** — cause : Portainer ne définit pas `MAX_UPLOAD_MB` → défaut 25 Mo ; en plus refus des images > 40 MP. Le proxy laisse passer 30 Mo (testé). Correctif : défaut 60 Mo (max 200), décodage jusqu'à 120 MP partout où les originaux sont relus (`server/image-limits.mjs`), plafond de 512 Mo décodés à l'import (PNG 16 bits géants), messages 413 en français avec la limite, studio photo navigateur 60 Mo / 64 MP (`shared/photo-limits.mjs`).
- **Écart SPA** — cause : `guardInventory` mesurait la baisse par rapport aux fiches **locales actives** (130). Les départs non confirmés gonflaient ce nombre → baisse > 20 % à chaque passage → inventaire jamais enregistré, absences jamais comptées → blocage auto-entretenu. Correctif : baisse mesurée par rapport au dernier inventaire fiable (83 → 72 = 13 %). API SPA publique le 2026-12-06 : 41 chiens + 31 chats + 0 NAC = 72.
- **Revue** : contournement du code PIN et des modules désactivés par chemin encodé (`/%61pi/animals`) → refus 400 ; réponses non-JSON (413/502 d'un proxy) affichées en clair ; fiche animal qui pouvait afficher l'animal précédent ; worker du studio photo mort non remplacé ; % de baisse faux avec filtre d'espèce ; affiches de groupe qui chargeaient jusqu'à 60 originaux entiers en mémoire (réduits à 3200 px à la lecture) ; page HTML 200 (portail captif) prise pour un succès.
- Écarté après vérification : « photos d'un animal en corbeille publiques » (la corbeille marque déjà les photos supprimées).
- Note : les chemins encodant un caractère ordinaire (ex. `%7E`) reçoivent désormais 400 ; aucun navigateur ne le fait.

## Fichiers modifiés
server/{app,config,storage,source-collect,group-posters,archive-compression,assignment-suggestions,communication,cutout-worker,exports,gazette,group-posters,logo-poster,photo-quality,similar-photos,source-match}.mjs, nouveau server/image-limits.mjs, shared/photo-limits.mjs, src/{api.js,dialogs.jsx,photo-editor.jsx}, compose.yml, .env.example, IMPORT_PHOTOS.md, docs/ARCHIVES.md, tests test/*3183.test.mjs (5 fichiers).

## Tests
`npm test` → 432/432 réussis (2026-12-16, après 3.18.5) ; `npm run build` → OK.
Non testé : upload réel en prod, comportement du proxy au-delà de 30 Mo, studio photo sur mobile (64 MP).

## Après déploiement (à vérifier en prod)
- Si la stack Portainer définit `MAX_UPLOAD_MB=25` explicitement, la passer à 60 ou la retirer. Proxy : vérifier ≥ 60 Mo par requête (30 photos par lot envoyées en une requête depuis une fiche !).
- Synchro SPA : à la prochaine synchro, l'inventaire passe à ~72 et ~58 fiches apparaissent « non retrouvées ». Elles ne sont archivées que si l'archivage automatique est activé (`archiveMissing`, 3 confirmations espacées de 24 h) ; sinon les archiver depuis « Voir les fiches à vérifier ».

## 3.18.5 (publiée le 2026-12-07, non déployée)
- Sessions agent créées à chaque sonde `/api/health` depuis le réseau refuge → plus de session pour `/api/health` + purge des sessions expirées à chaque nouvelle session agent (`server/site-access.mjs`).
- Verrou de tâche définitif si l'INSERT du job échoue → INSERT avant `running.add` (`server/app.mjs`).
- Cron qui saute la minute programmée → rattrapage sur 15 min (`shared/sync-schedule.mjs`).
- `/feed.xml` en `Cache-Control: public` → `private` (`server/extras.mjs`).
- Sauvegarde bloquée par un original manquant → original ignoré et listé (`missing` dans le résultat et le manifeste) ; `.stage-*` de plus de 6 h supprimés (`server/backup.mjs`). Les purges (corbeille, dépôt, compression) vérifient toujours leurs propres originaux.
- UI : lot découpé en envois ≤ 200 Mo (`src/upload-batches.js`) ; fermeture du dialogue pendant l'envoi → confirmation et annulation (`uploadWithProgress` accepte `signal`) + alerte `beforeunload` ; compagnon choisi conservé après une recherche ; suivi infini du test de source arrêté (`src/source-poll.js`).
- Dossier de dépôt : fichier en échec mémorisé dans la table `import_failures` et retenté une fois par jour ou s'il est modifié (`server/inbox.mjs`, `server/db.mjs`).
- Baisse SPA réelle : acceptée si le même inventaire complet est vu 3 fois sur au moins 12 h (`sourceDropConfirm:<scope>` dans settings ; seule la synchro enregistre, `guardInventory(..., { record: true })`, pas le diagnostic) (`server/source-collect.mjs`, `server/source.mjs`).
- Administration : une sauvegarde avec originaux manquants est signalée (`src/job-messages.js`, `src/admin.jsx`).
- Tests : `test/{sessions,cron-catchup,feed-cache,backup-missing,source-poll,upload-batches,inbox-failures,drop-confirm,backup-notice}3185.test.mjs`, et un test d'annulation dans `api-responses3183`.

## 3.18.6 (publiée, CI verte)
- Lien vers une collection : `public_shares.kind='collection'` (migration de la contrainte CHECK au démarrage, liens existants conservés), seulement pour un album public sur toute sa lignée. La page `/s/:token` affiche les photos d'album (images seulement) et les photos de fiches visibles (non masquées, non archivées, animal non archivé ni en corbeille), sans sous-albums, 120 max. Bouton « Copier le lien collection » dans l'en-tête de l'album (`src/album-manager.jsx`, `src/share-link.jsx`).
- Aperçus d'envoi : miniatures de 320 px faites une à une au-delà de 4 Mo (`src/upload-thumbs.js`, `src/upload-feedback.jsx`).
- Sécurité (audit 2026-12-16) : téléchargement anonyme d'une photo supprimée refusé (`server/extras.mjs` findPhoto) ; exceptions du code PIN ancrées (`server/site-access.mjs`) ; `npm audit fix` sans changement majeur (le seul critique, cross-spawn, est corrigé).
- Tests : `test/{collection-share,upload-thumbs,download-visibility,gate-anchor}3186.test.mjs` ; `public-shares.test.mjs` utilise maintenant un type inconnu (`folder`) pour le cas 400.

## 3.18.7 (poussée, tag v3.18.7 ; `npm test` 450/450, build OK)
- Écart SPA qui se résoudra seul → état `pending`, plus d'alerte. Cas couverts : synchros programmées + archivage auto des absences, ou diagnostic plus récent que la prochaine synchro appliquera (`server/source-health.mjs`, `src/source-sync-alert.jsx`).
- Partage d'album : panneau « Partager cet album » explicite. Album privé partageable par un compte admin/agent personnel. Jamais par le compte réseau du refuge (`refugeAgentId`) ni par une session IP. Le rôle du créateur est revérifié à chaque vue (`server/public-shares.mjs`, `src/album-manager.jsx`).
- Services du refuge (Administration › API & connexions, admin seul) : IA locale compatible OpenAI (fournisseur `localai` pour l'assistant, le chatbot, la voix off et l'atelier de rédaction) et GSpeech (`POST {url}/v1/presets/{id}/speech`, moteur de voix off). Clés dans `.localai-key` / `.gspeech-key` (mode 600, jamais renvoyées). Variables : `LOCAL_AI_URL`, `LOCAL_AI_MODEL`, `LOCAL_AI_API_KEY`, `GSPEECH_URL`, `GSPEECH_PRESET_ID`, `GSPEECH_API_KEY` (`server/local-connectors.mjs`, `src/local-connectors.jsx`).
- Thèmes : les correctifs CSS réservés à « night » s'appliquent à tous les thèmes sombres (`data-scheme="dark"`), ce qui complète Ambre. Nouveaux thèmes Forêt (sombre vert) et Lin (clair chaud). Ils gardent leur propre accent tant que l'accent admin reste par défaut (`src/theme-store.mjs`, `src/studio-theme.css`).
- Audit 2026-12-17 : `/media/:id` anonyme refuse les photos archivées et celles d'un animal en corbeille. `npm audit fix` non majeur appliqué. glob/minimatch restent (via @fastify/static, chemins internes seulement).
- Tests : `test/{sync-pending,private-collection-share,local-connectors}3187.test.mjs`, ajouts dans `download-visibility3186` et `features35`.

## 3.18.8 (publiée, tag v3.18.8 ; `npm test` 454/454, build OK)
- Publication d'album réservée aux comptes admin/agent personnels, décision de l'utilisateur du 2026-12-17 : rendre public → 403 pour les autres et pour le compte réseau du refuge. Rendre privé ou renommer reste ouvert à qui peut éditer. Règle commune `server/publishers.mjs` (`canPublish`), utilisée aussi par le partage d'album privé. `/api/session` renvoie `user.canPublish` ; la case « Rendre cet album public » est désactivée avec une explication (`src/album-manager.jsx`). Test : `test/album-publish3188.test.mjs`.

## 3.18.9 : légendes par IA locale (publiée, tag v3.18.9 ; `npm test` 458/458, build OK)
- `POST /api/captions/suggest` {kind: photo|album, id}, rôles admin/editor/agent/volunteer. Envoie un JPEG ≤ 768 px et les faits publics (ou le nom de l'album) à l'IA locale seulement, puis renvoie une suggestion sans rien enregistrer (`server/captions.mjs`, `cleanCaption` retire `<think>`, les guillemets et « Légende : »).
- `teamText(..., { image })` : contenu multimodal OpenAI (`image_url` en data URL), réservé à `localai`. Modèle vision facultatif `localAiVisionModel` / `LOCAL_AI_VISION_MODEL`, sinon le modèle texte.
- UI : bouton « Suggérer une légende » dans l'éditeur de légende des photos d'animal et des photos d'album privées (`src/caption-suggest.jsx`), visible seulement si l'IA locale est configurée ; champ « Modèle vision » dans Services du refuge.
- Vérifié dans la démo avec un faux serveur OpenAI : le champ se remplit et un message demande de vérifier. Non testé avec un vrai modèle vision.
- Tests : `test/captions3189.test.mjs`.

## 3.19.0 : page publique de collection (commit local, non poussée, pas de tag ; `npm test` 462/462, build OK)
- Galerie en vignettes carrées 640 px (`/s/:token/photo/:id?size=grid`). La vignette ignore le pointeur (`pointer-events:none`) : un clic droit ou un appui long propose le lien vers la grande photo, pas une petite copie.
- Clic sur une photo : visionneuse `/s/:token/v/:id` avec la photo en pleine résolution (`?size=full`, JPEG d'origine redressé, sans métadonnées, mis en cache via `fullJpeg` dans `storage.mjs`, évincé par `sweepCache`). Elle a Précédente/Suivante, la position « n / total », le retour à l'album (ancre `#p-<id>`) et « Télécharger en pleine qualité ».
- `?download=1` renvoie désormais la pleine résolution pour tous les types de lien (avant : 1280 px). Les fiches et les liens photo ouvrent aussi la visionneuse.
- Sous-albums : `POST /api/shares` accepte `includeChildren` (collection seulement), stocké dans `public_shares.include_children` (colonne ajoutée par `ALTER`, l'INSERT nomme les colonnes). La page affiche une section par sous-album (parcours en profondeur, tri par nom, 40 albums max, 12 niveaux) et une navigation par pastilles. La visibilité suit la règle de l'album, vérifiée à chaque vue : admin et agent incluent les sous-albums privés, les autres seulement les publics.
- UI : case « Inclure les sous-albums » dans le panneau de partage, visible si l'album a des sous-albums ; un nouveau lien est créé si le choix diffère du dernier. La liste des liens indique « avec sous-albums » ou « album seul ».
- Tests : `test/share-gallery3190.test.mjs` (4). Ont été adaptés : `public-shares` (téléchargement en largeur d'origine) et `collection-share3186` (requête `?size=grid`, copie des 8 colonnes v1 dans le test de migration).

## Bugs connus / risques (restants)
- Rate limit login/PIN partagé si `TRUST_PROXY=false` derrière un proxy (réglage de déploiement).
- Audit restant : `tar` 7.5.x toujours signalé (ne lit que nos propres archives) ; Remotion (zod, ws, semver) à mettre à jour seulement par une montée de version majeure ; `cheerio` 0.22 (moderate).
- Choix à confirmer avec l'utilisateur : liens d'animal et de photo valides pour un animal archivé, alors que les collections l'excluent ;  studio photo (`edit-source`/`edits`) réservé à admin+volunteer depuis la V3.2 ; écrans TV anonymes qui peuvent remplir les 100 places (déni de service, faible).
- Mémoire : files d'attente sharp séparées, donc plusieurs gros décodages simultanés restent possibles.
- Test instable préexistant `inbox318` (voir plus bas).

## Release 3.18.3 publiée et déployée
CI du tag au vert : application, Android, Docker et publication. Contrôles en prod : /api/health renvoie 3.18.3 ; une requête de 55 Mo traverse le proxy (401, sans code d'accès) ; /%61pi/animals renvoie 400.

## Correctif publié en 3.18.4
- Bouton « Vérifier la synchronisation » de l'alerte SPA sans effet : `NavLink` annulait la navigation et n'appelait aucun `onClick`. Corrigé dans `src/nav-click.js` et `src/nav-link.jsx` : sans gestionnaire, le lien `#sync` suit sa navigation normale. Test : `test/nav-link3183.test.mjs`. C'était le seul `NavLink` sans `onClick`.
- Test instable préexistant : `inbox318`, « each retention pass removes at most two hundred photos ». Il échoue aussi en 3.18.2 (1 fois sur 10), surtout sous charge. Échec observé : `verifyArchive` lève « Sauvegarde incomplète. » avec un manifeste de 202 fichiers pour 201 entrées comptées. Piste : `parser.on("end")` résout avant la fin de la dernière entrée. Non reproduit sur 56 essais instrumentés, donc non corrigé. Sans danger : la purge est annulée puis refaite au passage suivant.

## Prochaine action
Avec l'accord de l'utilisateur : `git push` puis tag `v3.19.0` (la CI publie l'image). Puis Portainer : `ghcr.io/gaerisson/anipic:3.19.0` ; en prod, configurer l'IA locale et GSpeech et les tester.
