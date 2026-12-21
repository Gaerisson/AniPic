# Journal des versions

## 3.19.0 — Liens de collection : pleine qualité et sous-albums

- La page publique de collection affiche des vignettes. Un clic ouvre une visionneuse en pleine résolution, avec Précédente / Suivante et le téléchargement en pleine qualité.
- Tous les téléchargements publics donnent la photo d’origine, sans métadonnées.
- Option **Inclure les sous-albums** à la création du lien : une section par sous-album, selon la même règle de visibilité que l’album.

[Notes de version](RELEASE_v3.19.0.md).

## 3.18.9 — Légendes proposées par l’IA locale

Un bouton **Suggérer une légende** demande une phrase à l’IA locale du refuge, à partir d’une version réduite de la photo et des informations publiques de l’animal. La suggestion se relit avant d’être enregistrée. Un modèle vision facultatif se règle dans Services du refuge. [Notes de version](RELEASE_v3.18.9.md).

## 3.18.8 — Publication d’album réservée
 les comptes admin et agent personnels peuvent rendre un album public ; le compte du réseau du refuge ne le peut pas. Rendre un album privé ou le renommer reste ouvert à tous ceux qui peuvent l’éditer. [Notes de version](RELEASE_v3.18.8.md).

## 3.18.7 — Services du refuge, albums privés partageables et nouveaux thèmes
 encadré explique comment partager un album, et un compte admin ou agent personnel peut partager un album privé (jamais le compte du réseau du refuge). Un écart SPA qui se résoudra à la prochaine synchronisation ne déclenche plus d’alerte. Une IA locale compatible OpenAI et le studio GSpeech se branchent dans API & connexions, pour l’assistant, la rédaction et la voix off. Ambre est complété, et deux thèmes arrivent : Forêt et Lin. Les photos archivées ou d’un animal en corbeille ne sont plus servies sans connexion. [Notes de version](RELEASE_v3.18.7.md).

## 3.18.6 — Partager une collection

Un album public se partage maintenant par un lien de 30 jours, sans compte ni code PIN, que l’on peut désactiver. La page partagée affiche les photos visibles de l’album, avec téléchargement JPG. Les aperçus avant envoi sont de petites miniatures, ce qui ménage la mémoire des téléphones. Après audit, une photo supprimée n’est plus téléchargeable sans connexion, les exceptions du code d’accès ne couvrent plus que les routes exactes, et les dépendances sont mises à jour. [Notes de version](RELEASE_v3.18.6.md).

## 3.18.5 — Envois fiables et synchro qui se débloque seule

Les lots de grandes photos partent en envois de 200 Mo au plus, et un envoi peut être annulé. Une vraie baisse de l’inventaire SPA est acceptée après 3 inventaires identiques sur 12 h, et une synchro programmée n’est plus manquée. Un original manquant ne bloque plus les sauvegardes et il est signalé. Un fichier illisible du dossier de dépôt n’est plus relu à chaque passage. Sessions de sonde, cache du flux RSS, verrou des opérations et suivi du test de source sont corrigés. [Notes de version](RELEASE_v3.18.5.md).

## 3.18.4 — Le bouton de l’alerte SPA répond

Le bouton **Vérifier la synchronisation** de l’alerte SPA ouvre enfin la page Synchronisation : le lien n’annule plus la navigation quand aucune action ne la remplace. [Notes de version](RELEASE_v3.18.4.md).

## 3.18.3 — Grandes photos et inventaire SPA débloqué

Photos d’appareil de 30 à 40 Mo acceptées : 60 Mo par défaut, originaux jusqu’à 120 mégapixels, plafond mémoire au décodage et messages d’erreur en français avec la limite ; studio photo jusqu’à 60 Mo / 64 MP. L’écart « AniPic ↔ inventaire SPA » se résorbe : la baisse se mesure par rapport au dernier inventaire fiable, et non plus aux fiches locales qui gardaient les départs. Contournement du code d’accès par adresse encodée corrigé, réponses de proxy lisibles et fiches protégées des réponses tardives. [Notes de version](RELEASE_v3.18.3.md).

## 3.18.2 — Un tri qui se termine vraiment

Cartes allégées avec le seul badge Photo SPA, boutons espacés et grandes photos plus pratiques sur téléphone. Téléchargement JPG dans le tri, file actualisée après un import direct sur une fiche. Les exports traités sont aussi retirés du dossier de dépôt après vérification de la copie AniPic ; restauration, fichiers modifiés, permissions et reprise après interruption sont pris en compte. [Notes de version](RELEASE_v3.18.2.md).

## 3.18.1 — Filtres lisibles sur mobile

Le bouton « Tous les compagnons » garde la largeur de son libellé et les espèces passent à la ligne sur petit écran, sans chevauchement. Cette version conserve toutes les nouveautés de la [3.18.0](RELEASE_v3.18.0.md), dont le bouton **Synchroniser** dans la barre supérieure. [Notes de version](RELEASE_v3.18.1.md).

## 3.18.0 — Un quotidien photo plus simple

Tri avec compteur, grandes photos et comparaison des suggestions ; purge facultative des photos écartées après sauvegarde ; quotidien à heure fixe, exception de présence courte et synchronisation manuelle dans la barre supérieure. Filtres/photos locales plus lisibles, fiche allégée, planning compact et impression isolée. Relecture stable, résultats asynchrones protégés, modules étendus et demandes Google mises en avant. Compteurs anonymes locaux sans identification, partage préparé dans WhatsApp et étude des bots. [Notes de version](RELEASE_v3.18.0.md).

## 3.17.1 — Ouverture dans AniPic et photos JPG

Les pages partagées proposent de retrouver la fiche dans AniPic ou d’ouvrir la section Albums, avec les règles d’accès habituelles du refuge. Le téléchargement d’une photo produit un véritable fichier JPG sans EXIF, y compris pour les références SPA ; la page continue d’afficher un aperçu WebP.

## 3.17.0 — Liens de partage public

Boutons pour copier le lien public d’une fiche animal ou de la photo sélectionnée. Pages dédiées accessibles sans PIN ni compte, liens de 30 jours et désactivation depuis la fiche. Les photos privées restent exclues et les liens ne donnent pas accès au reste du site ni aux originaux. [Guide du partage](docs/PARTAGE_PUBLIC.md) · [Notes de version](RELEASE_v3.17.0.md). L’APK native reste en 3.14.0.

## 3.16.1 — Photos SPA et visiteurs

Les erreurs temporaires de photos SPA renvoient une réponse JSON non mise en cache, permettant une nouvelle tentative sans erreur de format Fastify. Le tableau Visiteurs s’actualise automatiquement et précise si la collecte est désactivée, sans consentement ou bloquée par GPC. Les retours sur un onglet sont enregistrés avec consentement ; une connexion juste après une consultation anonyme ne masque plus le compte. La durée de conservation affichée suit le réglage du site. [Notes complètes](RELEASE_v3.16.1.md). L’APK native reste en 3.14.0.

## 3.16.0 — Studio vidéo et narration synchronisée

Timeline avec pistes image, voix, musique et sous-titres, réglages regroupés et ajout d’un album complet. Calage automatique sur la durée réelle de la voix, reprises de visuels signalées, animations variées et mixage progressif. Aperçu et MP4 utilisent le même timing sans écraser les clips source. [Notes complètes](RELEASE_v3.16.0.md). L’APK native reste en 3.14.0.

## 3.15.1 — Titres et en-têtes alignés

Un seul point orange dans les titres, boutons d'action alignés à droite et meilleur alignement vertical des en-têtes sans sous-titre. La photothèque et les autres pages partagent la correction, avec menus utilisables sur petit écran. [Notes complètes](RELEASE_v3.15.1.md). L'APK native reste en 3.14.0.

## 3.15.0 — Ateliers, bannières et outils du refuge

Proportions liées par défaut dans Canvas, neuf modèles et atelier partagé avec les bannières ; outils organisés par rubrique, galerie Liquid glass, corrections françaises et émojis d’entente. Retour automatique des écrans retirés hors ligne, sauvegardes avec durée et suppression manuelle, nouvelles tentatives DNS bornées. [Notes complètes](RELEASE_v3.15.0.md).

## 3.14.3 — Ententes longues et synchronisation SPA

Suppression de la limite de 100 caractères qui bloquait tout l’inventaire et des coupures silencieuses dans les ententes. Les conseils enfant/chat/chien sont conservés ; les protections d’archivage et les photos restent inchangées. [Notes complètes](RELEASE_v3.14.3.md).

## 3.14.2 — Modèles Glass et saisons

Sauvegarde et restauration des ombres du modèle Glass corrigées, sans autoriser les objets auxiliaires comme calques. Modèles Glass et saisonniers essayés dans le navigateur, exports téléchargés et relus hors serveur. [Notes complètes](RELEASE_v3.14.2.md). L’APK native reste en3.14.0.

## 3.14.1 — Finitions du Canvas

Duplication fiable des sélections multiples, exports SVG avec images intégrées et contrôle des limites avant ajout. [Notes complètes](RELEASE_v3.14.1.md). L’APK native reste en3.14.0 : la mise à jour du site fournit ces correctifs à l’application.

## 3.14.0 — Atelier Canvas, navigation et fiabilité

Voir [les notes complètes](RELEASE_v3.14.0.md). Éditeur visuel avec calques et sauvegarde, relecture interactive, formats de réponse IA, bilan annuel SPA, player TV sans PIN, journal et horloge, suppression définitive des fiches après sauvegarde.

## 3.13.0 — 22 octobre 2026

Interface et pied de page harmonisés, bannières avec détourage et placement libre, relecture annotée, historique SPA regroupé, prénoms enrichis avec catalogue nocturne, application personnalisable, notifications réparables et testables, aperçus TV rapprochés, statistiques annuelles ajustables et sondages à partager sur WhatsApp. Miniatures 160 px, photos supprimées et date des adoptions corrigées. [Notes détaillées](RELEASE_v3.13.0.md).

## 3.12.0 — 21 octobre 2026

Planning des bénévoles, accueil mobile et fil simplifiés, notifications et appareils révocables, mises à jour APK, page Android et lien d’accueil, modules activables, rédaction/relecture, affiches publiques, capture et configuration des TV, confidentialité et consentement avant statistiques. [Notes détaillées](RELEASE_v3.12.0.md).

## 3.11.1 — Installation Android dans le même projet

- Page `/android` avec téléchargement direct de l’APK signée, instructions, QR code et empreintes publiques.
- APK livrée dans le dépôt, le ZIP et l’image web ; contrôles de contenu, reprise du téléchargement et certificat en CI.
- Liens d’installation depuis le site et l’accueil mobile ; corrections web 3.11.0 conservées.

## 3.11.0 — Android, accueil et adoptions

- APK Android signée pour anipic.gaerisson.fr, navigation mobile Adoptions / Photos / C8 / Plus, association de domaine et écran hors connexion public.
- Météo compacte près de l’horloge ; effectifs et progression des portraits locaux par espèce ; photos et validation directe dans le fil d’accueil.
- Confirmation automatique ou après 24 h sans réponse, historique des décisions, annulation/rétablissement par les agents et refus conservés entre synchronisations.
- Compilation Android et lint en CI ; documentation d’installation, signature et mises à jour. PIN, rôles et volumes existants conservés.

## 3.10.4 — 18 octobre 2026

Fil d’accueil avec +/−/cœur, couleurs des mouvements et dates. Liste « Adoptions à confirmer » avec compteur dans le menu et validation par les agents sans double comptage. Profil rapide 2 confirmations / 30 min, synchronisation 15 min. Poster en silhouette SPA avec noms lisibles, jusqu’à 60 portraits. [Détail](RELEASE_v3.10.4.md).

## 3.10.3 — 18 octobre 2026

Menus au-dessus des cartes et des fenêtres, actions séance/publication visibles, badges sans chevauchement, formulaires équipe et titres corrigés. Horloge/météo harmonisées en sombre. Correction de l’export poster dans Docker avec ressources `dist/` et test de production ajouté. Fréquence et confirmations réglables dès 15 minutes, reprise progressive après échec/inventaire partiel, contrôles SPA par espèce renforcés et listes actualisées en arrière-plan. [Détail](RELEASE_v3.10.3.md).

## 3.10.2 — 18 octobre 2026

Alerte d’écart SPA sur l’accueil, présence « à vérifier » et diagnostic de comparaison locale/source. Option pour archiver et compter automatiquement les adoptions après absences confirmées, avec provenance et correction lors d’un retour. Interface allégée par menus contextuels, jusqu’à 200 animaux par page et export CSV filtré. Halo corrigé en thème clair/glass, dates de tri explicites et portraits de suggestions dégagés. Suppression/restauration des archives et vidage de corbeille après sauvegarde vérifiée, avec protection des originaux partagés. [Détail](RELEASE_v3.10.2.md).

## 3.10.1 — 18 octobre 2026

Attribution et réattribution de photos avec annulation Ctrl+Z, conservation des originaux et de la confidentialité, protection contre les doublons et les modifications concurrentes. Suggestions progressives de fiches par ressemblance des couleurs et du contraste, à partir des photos locales et SPA. Case « Photos privées » décochée par défaut à l’attribution. Aucun changement des dépendances, du schéma SQLite ou des montages NAS. [Détail](RELEASE_v3.10.1.md).

## 3.10.0 — 18 octobre 2026

Livraison : images Compose alignées sur 3.10.0, option GHCR dédiée et publication image/release conditionnée aux tests, builds et rendu Docker réel. Correction du contrôle des bind mounts pour Compose v2/v5 sans diminuer les protections NAS. Anciennes notes regroupées dans `docs/history/`.

Suivi TV : écrans nommés, dernier contact, actualisation du programme, séquence en cours, incidents et reprises datés, détection des écrans hors ligne et retrait du suivi. Gestion réservée aux agents SPA et à l’administration ; PIN maintenu, aperçus exclus. Migration additive 20 → 21. [Détail](RELEASE_v3.10.0.md).

## 3.9.1 — 18 octobre 2026

Ententes : seuls « Oui » et « Non » sans précision sont définitifs. Toute autre réponse renseignée est orange, y compris les descriptions sans oui/non et les ententes à tester. Texte SPA conservé ; règle commune aux fiches, filtres et vidéos. [Détail](docs/history/RELEASE_v3.9.1.md).

## 3.9.0 — 18 octobre 2026

Gazette préremplie : résumé automatique, mouvements datés, portraits répartis entre espèces et événements partagés. Agenda d’équipe avec dates clés, rendez-vous sur plusieurs jours, annulation, module d’accueil, publication TV au choix et contrôle des modifications concurrentes. Données actualisées chaque minute ; textes et placements de l’interface assouplis sur mobile. Migration additive 19 → 20, sans changement des montages Docker. [Détail](docs/history/RELEASE_v3.9.0.md).

## 3.8.0 — 18 octobre 2026

Gazette complète avec arrivées et adoptions illustrées, dates corrigibles pour chaque édition, agenda de dates clés, brouillons partagés et travail local mémorisé. PDF, pages JPEG, ZIP d’images et visuel réseaux PNG ; partage de fichiers vers WhatsApp avec repli par téléchargement. L’atelier affiche la gazette et le suivi des affiches de box. [Détail](docs/history/RELEASE_v3.8.0.md).

## 3.7.0 — 17 octobre 2026

Atelier de tri photo avec références SPA, détourage local avec réglage du contour et export PNG, suivi des affiches installées dans les box et gazette mensuelle A4 en trois styles. Préparations privées avec progression, brouillons et choix mémorisés, originaux conservés. Migration SQLite 19 et contrôle du moteur ONNX CPU dans le smoke test Docker. [Détail](docs/history/RELEASE_v3.7.0.md).

## 3.6.0 — 17 octobre 2026

Inscription Google avec validation des comptes bénévoles et droits de création dédiés. Vidéo depuis une fiche animal, albums privés, archives, statistiques et C8. Exports de fiches en arrière-plan avec progression, PDF allégés, ZIP unique et rapport des photos en erreur. Migration SQLite 17 → 18 sans changement des montages. [Détail](docs/history/RELEASE_v3.6.0.md).

## 3.5.4 — 17 octobre 2026

Originaux chargés progressivement dans les albums pour un zoom net, sans ouvrir leur accès public. Couleurs de texte TV indépendantes du thème de l’interface, y compris messages, statistiques et aperçu du bilan annuel. Ententes avec « oui/non » dans une phrase classées en orange. Guide des API SPA/AniPic avec exemples vérifiés. [Détail](docs/history/RELEASE_v3.5.4.md).

## 3.5.3 — 17 octobre 2026

Autorisation PIN sans expiration côté AniPic, conservée après redémarrage. Les anciens accès encore valides sont prolongés sans redemander le code ; changer le PIN révoque toujours les accès précédents. [Détail](docs/history/RELEASE_v3.5.3.md).

## 3.5.2 — 17 octobre 2026

Configuration TV ouverte aux agents SPA via une API dédiée, sans accès aux paramètres généraux. PIN mémorisé dans un cookie persistant de 30 jours, renouvelé lors des visites et de la diffusion, indépendant de la session de compte et révocable. [Détail](docs/history/RELEASE_v3.5.2.md).

## 3.5.1 — 17 octobre 2026

Fenêtres claires opaques sur le voile sombre, verre lisible et textes secondaires suivant le thème. Prénoms filtrés sur les animaux présents et le catalogue national SPA vérifié, avec réutilisation des noms après départ. Navigation Archives unifiée, anciens liens conservés. [Détail](docs/history/RELEASE_v3.5.1.md).

## 3.5.0 — 17 octobre 2026

Grandes affiches multi-animaux SPA/glass/éditorial/polaroids, thèmes clairs et mobile, persistance navigateur, prénoms à thème, assistant unique, filtres SOS/ententes, nuances orange, informations absentes masquées, visibilité privée des photos, retrait/annulation du planning, feuille de séance enrichie et sélection complète des affichettes. Registre interne protégé avec aperçu d’import Excel/CSV. Migration additive 16 → 17. [Détail](docs/history/RELEASE_v3.5.md).

## 3.4.0 — 17 octobre 2026

Affiches avec origine des photos et chargements visibles, ouverture du design Canva, erreurs IA explicites, assistant conversationnel et raccourcis corrigés. Thèmes et particules saisonniers réellement appliqués aux messages/infos TV, horaires en grille, lecture web interpolée, nouveaux styles de logo et bannières personnalisables.

Miniatures C8, avatars et dernières connexions, distinction des photos locales dans les statistiques, compteurs de modifications réelles en synchronisation, couvertures des albums descendants et corbeille restaurable des photos d’animaux. Compression WebP des archives après sauvegarde complète relue et vérifiée, protégée de la rotation, sans traiter les fichiers partagés avec des médias actifs. Limite audio/vidéo configurable via `MAX_MEDIA_MB`.

[Détail de la version](docs/history/RELEASE_v3.4.md) · [Archives et récupération des originaux](docs/ARCHIVES.md) · [Validation et limites](VALIDATION.md)

## 3.3.0 · 17 octobre 2026

Correctif Portainer : compilation explicite depuis Git (`pull_policy: build`), distinction de la stack avec image locale préconstruite et vérification CI des politiques d’image et des volumes.

Chargement et cache commun des photos SPA, prélecture contrôlée du studio/TV, bilan annuel réorganisé et message de fin personnalisable. Albums avec vidéos, déplacements et corbeille, progression des imports, navigation au clic molette, zoom corrigé, archives espèce/année et ententes mieux séparées. Journal d’administration et diagnostic de stockage. Correction Canva/PIN, lockfile npm régénéré, CI Docker complète et préparation NAS sûre.

Nettoyage : ancien code de présentation GPIC et assets retirés, historique documentaire regroupé, logo à quatre doigts régénérable et bundle vidéo reconstruit sans fichiers résiduels.

[Détail de la version](docs/history/RELEASE_v3.3.md) · [Validation et limites](VALIDATION.md)

## 3.2

Comparaison indicative des photos SPA, dates de séries, widgets d’accueil, PIN, connexion agent par réseau, GeoIP, timeline TV et affichettes en série. [Notes](docs/history/RELEASE_v3.2.md).

## 3.1 et précédentes

[3.1](docs/history/RELEASE_v3.1.md) · [3.0](docs/history/RELEASE_v3.0.md) · [2.9](docs/history/RELEASE_v2.9.md) · [2.8](docs/history/RELEASE_v2.8.md)

© 2026 Gaerisson.
