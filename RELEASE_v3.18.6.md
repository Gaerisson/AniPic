# AniPic 3.18.6 — Partager une collection

## Un lien vers un album

Depuis un album public, **Copier le lien collection** crée un lien que vous pouvez envoyer à une famille, un adoptant ou un partenaire. Il s’ouvre sans compte ni code PIN pendant **30 jours**, et vous pouvez le désactiver à tout moment depuis le menu **Liens collection**, qui propose aussi un message WhatsApp prêt à envoyer.

La page partagée présente les photos de l’album en grille, avec un bouton de téléchargement JPG pour chacune. Elle n’affiche que ce qui peut être public : pas de photos masquées ou supprimées, ni de photos d’un animal archivé ou mis à la corbeille. Les vidéos et les sous-albums ne sont pas inclus. Seul un album public peut être partagé, et ses dossiers parents doivent l’être aussi. Si l’album redevient privé, le lien cesse aussitôt de fonctionner.

## Des aperçus plus légers sur téléphone

Avant l’envoi, une photo de plus de 4 Mo s’affiche maintenant en petite miniature, préparée une à une. Un lot de photos d’appareil ne sature plus la mémoire d’un téléphone.

## Sécurité

Un audit du code n’a relevé aucune faille critique ni grave. Corrections apportées :
- une photo supprimée ne peut plus être téléchargée sans connexion, même par son adresse directe ;
- les exceptions du code d’accès ne couvrent plus que les routes exactes `/api/health` et `/api/session`, et plus celles qui commencent de la même façon ;
- les dépendances sont mises à jour quand c’est possible sans changement de version majeure, dont la seule alerte critique (cross-spawn).

## Mise à jour Docker / Portainer

Utiliser `ghcr.io/gaerisson/anipic:3.18.6` dans la même stack, en gardant ses volumes et ses variables. La base est mise à jour toute seule au démarrage, et les liens de partage existants sont conservés. [Procédure](docs/DEPLOIEMENT.md).

Version native et APK maintenues en **3.14.0**.
