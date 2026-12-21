# AniPic 3.19.0 — Liens de collection : pleine qualité et sous-albums

## Une page de partage plus claire

La page ouverte par un lien de collection présente désormais les photos en vignettes carrées, légères à charger. Un clic sur une photo ouvre une visionneuse avec :

- la photo en **pleine résolution** ;
- les boutons **Précédente / Suivante** et la position dans l’album ;
- le retour à l’album, à l’endroit de la photo ;
- le bouton **Télécharger en pleine qualité (JPG)**.

Dans la galerie, un clic droit ou un appui long sur une vignette ne propose plus d’enregistrer une petite copie : il mène à la grande photo. Dans la visionneuse, « Enregistrer l’image » donne la pleine résolution.

Sur tous les types de lien (fiche, photo, collection), les boutons de téléchargement donnent maintenant la photo d’origine (avant : 1280 px). La photo est redressée, et ses métadonnées (position GPS, appareil) restent retirées. Les fiches et les liens photo ouvrent aussi la visionneuse.

## Inclure les sous-albums

Quand un album a des sous-albums, le panneau **Partager cet album** propose la case **Inclure les sous-albums** avant de créer le lien. La page affiche alors une section par sous-album, avec son nom, son emplacement et son nombre de photos, plus des pastilles pour y aller directement. La liste des liens indique « avec sous-albums » ou « album seul ».

La visibilité suit la règle de l’album et elle est vérifiée à chaque ouverture : un compte admin ou agent inclut aussi les sous-albums privés, les autres comptes seulement les sous-albums publics. Un sous-album rendu privé disparaît aussitôt des liens bénévoles. Les vidéos restent exclues.

## Mise à jour Docker / Portainer

Utiliser `ghcr.io/gaerisson/anipic:3.19.0` dans la même stack, en gardant ses volumes et ses variables. La base ajoute seule une colonne aux liens de partage ; les liens existants restent valides (album seul). [Procédure](docs/DEPLOIEMENT.md).

Version native et APK maintenues en **3.14.0**.
