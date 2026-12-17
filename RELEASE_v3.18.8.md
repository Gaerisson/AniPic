# AniPic 3.18.8 — Publication d’album réservée

## Qui peut rendre un album public

Rendre un album public est maintenant réservé aux **admins** et aux **agents**, connectés avec leur propre compte. Un éditeur ou un bénévole voit la case **Rendre cet album public** grisée, avec une explication. Le compte du réseau du refuge, utilisé par les postes connectés sans mot de passe, ne peut pas non plus publier, même s’il a le rôle agent.

Rendre un album privé, le renommer ou modifier sa description reste possible pour tous ceux qui peuvent l’éditer. Les albums déjà publics le restent.

La même règle s’applique au partage d’un album privé par lien, ajouté en 3.18.7.

## Mise à jour Docker / Portainer

Utiliser `ghcr.io/gaerisson/anipic:3.18.8` dans la même stack, en gardant ses volumes et ses variables. Aucune migration n’est nécessaire. [Procédure](docs/DEPLOIEMENT.md).

Version native et APK maintenues en **3.14.0**.
