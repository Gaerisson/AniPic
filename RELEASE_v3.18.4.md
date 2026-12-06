# AniPic 3.18.4 — Le bouton de l’alerte SPA répond

Dans l’alerte de synchronisation SPA, le bouton **Vérifier la synchronisation** ne faisait rien. Le lien annulait la navigation du navigateur sans proposer d’autre action. Il ouvre maintenant la page **Synchronisation**, d’où **Synchroniser** lance un passage. Les autres liens de l’application ne changent pas, et un clic avec Ctrl ou Cmd ouvre toujours un nouvel onglet.

Cette version reprend toutes les nouveautés de la [3.18.3](RELEASE_v3.18.3.md) : photos d’appareil de 30 à 40 Mo, inventaire SPA débloqué et code d’accès protégé.

## Mise à jour Docker / Portainer

Utiliser `ghcr.io/gaerisson/anipic:3.18.4` dans la même stack, en gardant ses volumes et ses variables. [Procédure](docs/DEPLOIEMENT.md).

Version native et APK maintenues en **3.14.0**.
