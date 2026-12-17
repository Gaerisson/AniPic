# AniPic 3.18.7 — Services du refuge, partage d’albums privés et nouveaux thèmes

## Partager un album, expliqué

Chaque album affiche maintenant un encadré **Partager cet album**, sous son titre. Il dit ce que fait le lien (photos visibles sans compte ni code, pendant 30 jours, désactivable) et propose **Créer le lien de partage**, puis **Copier le lien**.

Un **admin** ou un **agent** connecté avec son propre compte peut partager un album **privé** : seules les personnes qui reçoivent le lien voient les photos. Le compte du réseau du refuge, utilisé par les postes connectés sans mot de passe, ne peut pas le faire. Les autres rôles partagent toujours un album public. Si le créateur perd son rôle, ses liens d’albums privés cessent de fonctionner.

## Plus d’alerte pour un écart qui se résout seul

Quand l’écart avec l’inventaire SPA va disparaître à la prochaine synchronisation programmée, l’alerte n’est plus affichée. C’est le cas pour des départs que l’archivage automatique confirmera, ou pour un relevé plus récent que la prochaine synchronisation appliquera. Un écart qui demande une vérification humaine reste signalé.

## Services du refuge : IA locale et GSpeech

Dans **Administration › API & connexions**, l’encadré **Services du refuge** relie AniPic à des serveurs installés au refuge. Le texte ne sort pas du réseau.
- **IA locale** : tout serveur compatible OpenAI (Ollama, LM Studio, vLLM…), avec son adresse `/v1`, son modèle et une clé facultative. Elle devient un choix de l’assistant, du chatbot, du brouillon de voix off et de l’atelier de rédaction.
- **GSpeech** : le studio de voix du refuge, avec l’adresse, l’identifiant d’un préréglage et sa clé dédiée. Dans le studio vidéo, la voix off peut être générée par GSpeech ou par Mistral.

Seul un administrateur règle ces services. Les clés restent sur le serveur et ne sont jamais renvoyées. **Tester la connexion** fait un vrai appel court. Les variables `LOCAL_AI_URL`, `LOCAL_AI_MODEL`, `LOCAL_AI_API_KEY`, `GSPEECH_URL`, `GSPEECH_PRESET_ID` et `GSPEECH_API_KEY` peuvent aussi être définies dans la stack.

## Thèmes

- **Ambre** reçoit enfin tous les réglages du thème sombre et devient aussi soigné que **Studio nuit**.
- Deux nouveaux thèmes : **Forêt**, sombre et vert, et **Lin**, clair et chaud avec l’accent vert SPA.
- Chaque thème garde sa couleur d’accent tant que l’administration n’en a pas choisi une autre.

## Sécurité

Un nouvel audit n’a relevé aucune faille critique ni grave. Corrections :
- une photo archivée, ou la photo d’un animal mis à la corbeille, n’est plus servie sans connexion par son adresse directe ;
- les dépendances sont mises à jour quand c’est possible sans changement de version majeure.

## Mise à jour Docker / Portainer

Utiliser `ghcr.io/gaerisson/anipic:3.18.7` dans la même stack, en gardant ses volumes et ses variables. Aucune migration n’est nécessaire. [Procédure](docs/DEPLOIEMENT.md).

Version native et APK maintenues en **3.14.0**.
