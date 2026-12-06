# HANDOFF
- Date : 2026-12-06
- Dernier assistant : Claude Code (Opus 5.5)
- Branche : main | tag v3.18.4 (voir git log) ; prod en 3.18.3 jusqu’au redéploiement Portainer de la 3.18.4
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
`npm test` → 401/401 réussis (2026-12-06, état final) ; `npm run build` → OK.
Non testé : upload réel en prod, comportement du proxy au-delà de 30 Mo, studio photo sur mobile (64 MP).

## Après déploiement (à vérifier en prod)
- Si la stack Portainer définit `MAX_UPLOAD_MB=25` explicitement, la passer à 60 ou la retirer. Proxy : vérifier ≥ 60 Mo par requête (30 photos par lot envoyées en une requête depuis une fiche !).
- Synchro SPA : à la prochaine synchro, l'inventaire passe à ~72 et ~58 fiches apparaissent « non retrouvées ». Elles ne sont archivées que si l'archivage automatique est activé (`archiveMissing`, 3 confirmations espacées de 24 h) ; sinon les archiver depuis « Voir les fiches à vérifier ».

## Corrigé après 3.18.4 (non commité, non publié)
- Sessions agent créées à chaque sonde `/api/health` depuis le réseau refuge → plus de session pour `/api/health` + purge des sessions expirées à chaque nouvelle session agent (`server/site-access.mjs`).
- Verrou de tâche définitif si l'INSERT du job échoue → INSERT avant `running.add` (`server/app.mjs`).
- Cron qui saute la minute programmée → rattrapage sur 15 min (`shared/sync-schedule.mjs`).
- `/feed.xml` en `Cache-Control: public` → `private` (`server/extras.mjs`).
- Sauvegarde bloquée par un original manquant → original ignoré et listé (`missing` dans le résultat et le manifeste) ; `.stage-*` de plus de 6 h supprimés (`server/backup.mjs`). Les purges (corbeille, dépôt, compression) vérifient toujours leurs propres originaux.
- UI : lot découpé en envois ≤ 200 Mo (`src/upload-batches.js`) ; fermeture du dialogue pendant l'envoi → confirmation et annulation (`uploadWithProgress` accepte `signal`) + alerte `beforeunload` ; compagnon choisi conservé après une recherche ; suivi infini du test de source arrêté (`src/source-poll.js`).
- Tests : `test/{sessions,cron-catchup,feed-cache,backup-missing,source-poll,upload-batches}3185.test.mjs`, et un test d'annulation dans `api-responses3183`.

## Bugs connus / risques (restants)
- Une vraie baisse SPA > 20 % bloque encore la synchro : remonter temporairement `sourceMaxDropPercent`. Amélioration : accepter après N inventaires complets identiques.
- Dossier de dépôt : un fichier illisible est relu à chaque passage et consomme le quota de 100.
- Rate limit login/PIN partagé si `TRUST_PROXY=false` derrière un proxy (réglage de déploiement).
- UI : aperçus pleine résolution lourds sur mobile ; l'UI n'affiche pas encore `missing` d'une sauvegarde (seulement le journal d'audit).
- Mémoire : files d'attente sharp séparées, donc plusieurs gros décodages simultanés restent possibles.
- Test instable préexistant `inbox318` (voir plus bas).

## Release 3.18.3 publiée et déployée
CI du tag au vert : application, Android, Docker et publication. Contrôles en prod : /api/health renvoie 3.18.3 ; une requête de 55 Mo traverse le proxy (401, sans code d'accès) ; /%61pi/animals renvoie 400.

## Correctif publié en 3.18.4
- Bouton « Vérifier la synchronisation » de l'alerte SPA sans effet : `NavLink` annulait la navigation et n'appelait aucun `onClick`. Corrigé dans `src/nav-click.js` et `src/nav-link.jsx` : sans gestionnaire, le lien `#sync` suit sa navigation normale. Test : `test/nav-link3183.test.mjs`. C'était le seul `NavLink` sans `onClick`.
- Test instable préexistant : `inbox318`, « each retention pass removes at most two hundred photos ». Il échoue aussi en 3.18.2 (1 fois sur 10), surtout sous charge. Échec observé : `verifyArchive` lève « Sauvegarde incomplète. » avec un manifeste de 202 fichiers pour 201 entrées comptées. Piste : `parser.on("end")` résout avant la fin de la dernière entrée. Non reproduit sur 56 essais instrumentés, donc non corrigé. Sans danger : la purge est annulée puis refaite au passage suivant.

## Prochaine action
Avec l'accord de l'utilisateur : commit des correctifs listés dans « Corrigé après 3.18.4 », puis release 3.18.5 (skill release). Ensuite, en prod : envoyer un lot de plusieurs photos de 30-40 Mo depuis une fiche et lancer une synchronisation (inventaire SPA ≈ 72).
