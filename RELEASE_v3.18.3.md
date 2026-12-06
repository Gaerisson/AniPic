# AniPic 3.18.3 — Grandes photos et inventaire SPA débloqué

## Les photos d’appareil passent

Les photos de 30 à 40 Mo étaient refusées : sans `MAX_UPLOAD_MB` dans la stack, la limite par défaut restait à 25 Mo, et toute image de plus de 40 mégapixels était écartée. La limite par défaut passe à **60 Mo par photo** (réglable jusqu’à 200 Mo). Les originaux sont acceptés jusqu’à **120 mégapixels**, de quoi couvrir les boîtiers plein format de 45 à 61 MP et le moyen format. Les miniatures, téléchargements, affiches et exports relisent ces originaux avec la même limite.

Pour protéger le conteneur, une image dont le décodage demanderait plus de 512 Mo, comme un PNG 16 bits géant, est refusée avec un conseil d’export en JPEG 8 bits. Les refus affichent maintenant un message en français avec la limite, y compris quand le serveur ou le reverse proxy répond par une page d’erreur. Le studio photo du navigateur ouvre les fichiers jusqu’à 60 Mo et 64 mégapixels. Les affiches de groupe réduisent chaque photo dès sa lecture au lieu de garder jusqu’à 60 originaux entiers en mémoire.

## L’écart de synchronisation SPA se résorbe

L’alerte « 130 dans AniPic ↔ 83 dans l’inventaire SPA » venait d’un blocage du garde-fou de baisse. Il comparait chaque nouvel inventaire au nombre de fiches actives dans AniPic, qui comptait aussi les départs jamais confirmés. La baisse dépassait toujours 20 % : l’inventaire n’était plus enregistré et les absences n’étaient plus comptées, ce qui entretenait l’écart.

La baisse se mesure désormais par rapport au **dernier inventaire SPA fiable**. Après la mise à jour, la prochaine synchronisation enregistre l’inventaire réel et liste les fiches non retrouvées. Elles sont archivées selon la règle configurée (confirmations espacées) si l’archivage automatique est activé ; sinon, **Voir les fiches à vérifier** permet de les traiter. Une baisse brutale par rapport au dernier inventaire fiable suspend toujours l’archivage.

## Sécurité et fiabilité

Une adresse qui encode inutilement un caractère ordinaire (`/%61pi/…`) est refusée : elle permettait de contourner le code d’accès du site et les modules désactivés. Aucun navigateur ne produit ce type d’adresse. La fiche d’un animal ne peut plus afficher l’animal précédent après une navigation rapide. Le studio photo signale clairement un moteur interrompu au lieu de rester bloqué.

## Mise à jour Docker / Portainer

Utiliser `ghcr.io/gaerisson/anipic:3.18.3` en gardant la stack, ses volumes et ses variables. Si la stack définit `MAX_UPLOAD_MB=25`, la passer à 60 ou la retirer. Le reverse proxy doit accepter au moins la taille d’un lot : depuis une fiche, jusqu’à 30 photos partent en une requête. L’exemple Apache autorise 800 Mo. [Procédure](docs/DEPLOIEMENT.md).

Version native et APK maintenues en **3.14.0**.
