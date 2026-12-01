# Modèles 3D de l'Aventure : licences

Règle : un modèle n'entre dans `assets/` que si sa licence permet un usage **commercial** dans une appli payante
(CC0 de préférence ; CC-BY accepté si l'auteur est crédité dans l'écran « À propos »). Une ligne par fichier, avant le commit.
Les fichiers sources (packs complets, .blend) restent sur le PC de Mino, dans `~/hmg-assets/`, pas dans le dépôt.

| Fichier | Source (pack, auteur, lien) | Licence | Modifié ? | Ajouté le |
|---|---|---|---|---|
| test/caisse-test.glb | Fait par Claude (3 boîtes), fichier de test du chargeur, pas un asset du jeu | CC0 | – | 01/12/2026 |

## Dossiers
- `characters/` héros et PNJ (squelette + animations)
- `buildings/` bâtiments et façades
- `nature/` arbres, buissons, rochers
- `props/` mobilier urbain, coffres, matériel de salle

## Format
GLB, compressé meshopt (`gltf-transform optimize in.glb out.glb --compress meshopt`), validé à 0 erreur
(`gltf-validate`), textures 1024 px max. Quand un fichier change, changer son nom (ex. `-v2`) : le site le garde en cache.
