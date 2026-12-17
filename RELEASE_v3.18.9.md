# AniPic 3.18.9 — Légendes proposées par l’IA locale

## Une légende en un clic

Dans **Modifier la légende** d’une photo d’animal, ou dans l’édition d’une photo d’album, le bouton **Suggérer une légende** demande une phrase à l’IA locale du refuge. Le champ se remplit : vous relisez, corrigez si besoin, puis enregistrez comme d’habitude. Rien n’est enregistré sans vous.

L’IA reçoit une version réduite de la photo (768 px au plus) et les informations publiques de l’animal, ou le nom de l’album, et rien d’autre. Les données ne vont que vers le serveur local configuré par l’administration. La consigne demande une phrase courte qui décrit la photo, sans inventer d’âge, de santé, de caractère ni d’adoption.

## Réglage

Il faut un modèle qui lit les images, par exemple `qwen2.5vl:7b`, `gemma3:12b` ou `llava` sous Ollama. Dans **API & connexions › Services du refuge**, le nouveau champ **Modèle vision** (facultatif) permet de garder votre modèle texte pour le reste. S’il est vide, le modèle principal est utilisé. Variable équivalente : `LOCAL_AI_VISION_MODEL`.

Le bouton n’apparaît que lorsque l’IA locale est configurée. Les photos d’animaux rangées dans un album se légendent depuis la fiche de l’animal.

## Mise à jour Docker / Portainer

Utiliser `ghcr.io/gaerisson/anipic:3.18.9` dans la même stack, en gardant ses volumes et ses variables. Aucune migration n’est nécessaire. [Procédure](docs/DEPLOIEMENT.md).

Version native et APK maintenues en **3.14.0**.
