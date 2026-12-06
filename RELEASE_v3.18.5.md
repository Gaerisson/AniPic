# AniPic 3.18.5 — Envois fiables et synchro qui se débloque seule

## Grandes photos par lots

Un lot de 30 photos d’appareil partait en une seule requête de plus d’un gigaoctet, au-dessus de la limite du reverse proxy. Il part maintenant en plusieurs envois de **200 Mo au plus**, avec une seule barre de progression. Fermer la fenêtre pendant un envoi demande confirmation, annule l’envoi et indique combien de photos sont déjà dans l’album. Le navigateur prévient aussi avant de quitter la page. Le compagnon choisi reste sélectionné après une nouvelle recherche.

## Synchronisation SPA

Une vraie baisse de plus de 20 % de l’inventaire (beaucoup d’adoptions d’un coup) bloquait chaque synchronisation jusqu’à un changement de réglage. Si **le même inventaire complet** revient **3 fois sur au moins 12 heures**, la baisse est acceptée. Un test de source ne compte pas comme confirmation. Ensuite, l’archivage des fiches absentes suit toujours ses propres confirmations. Le message de protection affiche l’avancement (1/3, 2/3). Une synchro programmée à heure fixe ne saute plus son heure quand le serveur est occupé : elle la rattrape pendant 15 minutes.

## Sauvegardes et dossier de dépôt

Une seule photo originale absente du disque faisait échouer toutes les sauvegardes. Elle est maintenant ignorée. La sauvegarde se termine, et l’Administration signale le nombre d’originaux introuvables. Les dossiers temporaires laissés par un arrêt brutal sont supprimés. Dans le dossier de dépôt, un fichier illisible n’est plus relu à chaque passage, où il occupait une partie des 100 fichiers traités par passage. Il est retenté une fois par jour, ou dès qu’il est modifié.

## Fiabilité et confidentialité

Les contrôles de santé (`/api/health`) depuis le réseau du refuge ne créent plus de session, et les sessions expirées sont supprimées. Le flux RSS n’est plus mis en cache public. Une opération ne reste plus bloquée comme « déjà en cours » si son enregistrement échoue. Le test de source arrête son suivi quand la tâche disparaît.

## Mise à jour Docker / Portainer

Utiliser `ghcr.io/gaerisson/anipic:3.18.5` dans la même stack, en gardant ses volumes et ses variables. Le reverse proxy doit accepter au moins 200 Mo par requête (l’exemple Apache autorise 800 Mo). [Procédure](docs/DEPLOIEMENT.md).

Version native et APK maintenues en **3.14.0**.
