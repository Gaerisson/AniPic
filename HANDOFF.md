# HANDOFF
- Date : 2026-12-06
- Dernier assistant : Claude Code (Opus 5.5)
- Branche : main | commit : 628239e (poussé sur origin/main ; prod toujours en 3.18.2, image non publiée)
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

## Bugs connus / risques (non corrigés)
- Une vraie baisse SPA > 20 % bloque encore la synchro (même logique) : remonter temporairement `sourceMaxDropPercent` dans les réglages Source. Amélioration : accepter après N inventaires complets identiques.
- Sessions « agent » réseau refuge créées à chaque requête sans cookie (/api/health, TV) → table `sessions` qui grossit ; purge seulement au démarrage.
- Cron de synchro : un tick de 60 s peut sauter la minute programmée.
- `running.add(kind)` avant l'INSERT du job (app.mjs) : verrou définitif si l'INSERT échoue.
- Dossier de dépôt : un fichier illisible est relu à chaque passage et consomme le quota de 100.
- Rate limit login/PIN partagé si `TRUST_PROXY=false` derrière un proxy.
- Sauvegarde : un original manquant fait échouer toute la sauvegarde ; `.stage-*` orphelins après arrêt brutal.
- `/feed.xml` : `Cache-Control: public` même quand l'activité est réservée à l'équipe.
- UI : lot de 30 photos sans plafond de poids total ; fermeture du dialogue d'upload pendant l'envoi ; option d'animal qui disparaît à la recherche ; polling infini du test de source si le job disparaît ; aperçus pleine résolution lourds sur mobile.
- Mémoire : files d'attente sharp séparées (storage, exports, autres sans file) — plusieurs gros décodages simultanés restent possibles.

## Release 3.18.3 (préparée, non commitée)
Version portée à 3.18.3 : package.json/lock, Dockerfile, compose, stacks Portainer, README, DEPLOIEMENT, CONTROLES_RELEASE. Ajouts : RELEASE_v3.18.3.md, entrées CHANGELOG et VALIDATION. Contrôles locaux : npm test 401/401, build web et build vidéo OK. Docker est absent du PC, donc check-deploy-config et l'image sont validés par la CI au tag. CI du commit 628239e : succès.

## Prochaine action
Avec l'accord de l'utilisateur : commit « release: AniPic 3.18.3 » sur main, puis tag `v3.18.3` et push. Le tag publie l'image ghcr et la release GitHub. Ensuite, dans Portainer : image `ghcr.io/gaerisson/anipic:3.18.3` et `MAX_UPLOAD_MB` à 60 ou retiré. Vérifier enfin en prod un upload de 35 Mo et l'alerte SPA après une synchro.
