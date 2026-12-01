# Brief pour Antigravity — HMG, étape 2 : une Aventure 100 % 3D, cohérente et « faite main »

> À coller tel quel dans Antigravity, dans le dossier du dépôt `fitness-park`. Commence par `git pull`.
> À faire **après** l'étape 1 (habillage : plus de lueurs, d'emojis ni de Space Grotesk/Inter).

## Le problème

Dans `js/aventure3d.js`, le héros et les sportifs (PNJ) sont des **images SVG plates** (`drawHero` → `svgToCanvasTex` → Sprite)
posées dans un monde 3D, avec des bras 3D ajoutés par-dessus. Ce mélange 2D/3D, plus les halos (`addGlowSprite`), les aurores
et les couleurs néon des biomes, c'est ce qui fait « IA ». Mino a choisi : **tout en 3D**.

## Direction artistique : « jouet en pâte »

Référence de style : figurines en pâte à modeler / jouets en vinyle mat. Formes rondes et simples, matières **mates**,
lumière de jour douce avec de vraies ombres, couleurs posées et peu nombreuses. Pas de brillance, pas de lueur, pas de néon.

**Un prototype existe déjà** : `outils/heros3d-proto/` (déjà dans le dépôt) (ouvrir `index.html` ; `?vue=seul` pour tourner autour d'un héros
et changer de palier). Il contient `heros3d.js` : `HMGHero3D.buildHero({hero, tone, stage})` construit le héros en
primitives Three.js (sphères, capsules, boîtes arrondies), sans aucun fichier 3D à charger, avec un gras (`fat`) et un muscle
(`mus`) réglables en continu. **Pars de ce fichier** et améliore-le, ne repars pas de zéro.

## À faire

### A. Héros 3D (remplace le Sprite SVG)
1. Brancher `HMGHero3D.buildHero` dans `aventure3d.js` à la place de `heroSprite`. Garder **exactement la même API**
   `window.HMG3D` (`mount, sync, place, mark, paintHero, setHeroMood, setGhosts, popPlus, jumpHero, heroScreenPos, uiEl,
   range, pause, isActive, supported`) : `js/app.js` ne doit pas changer.
2. Morphologie selon `GM_MUS` de `js/app.js` (6 paliers : Tacos XL → Colosse). Transition douce (interpolation de `fat`/`mus`
   sur ~0,8 s) quand on change de palier, et le « Mode Tacos XL » doit garder son gros ventre avec un objet équipé.
3. Lui / Elle / Robot et les 4 teintes (clair, hale, brun, fonce) comme aujourd'hui.
4. **Tenues en 3D** : chaque objet équipé (`gmS.eq` : legs, feet, skin = haut, hat, neck, face, back, hand, aura) devient
   une pièce 3D simple posée sur le corps (une « coque » un peu plus grande que la partie du corps, couleur de l'objet).
   Commencer par le kit de départ (haltère, t-shirt blanc, short noir, baskets HMG) + les 10 objets les plus fréquents ;
   pour les autres, une version simple (bonne couleur, bonne forme générale) suffit dans un premier temps.
   Les « auras » : pas de halo lumineux ; à remplacer par un socle ou un petit effet de particules mat (poussière, confettis).
5. Humeurs (`setHeroMood`) et états (`window.HMG_HEROS_ETAT` : malade, convalescent, pause) : changer l'expression du visage
   (yeux, bouche, sourcils) et la posture (épaules basses, grelottement en hiver), pas des filtres de couleur.
6. Petites animations procédurales : respiration, clignement des yeux, petit saut quand il avance d'un pas, coup de poing
   en l'air à l'ouverture d'un coffre. Pas besoin de squelette.

### B. Sportifs du chemin (PNJ) et fantômes du classement
7. Même `buildHero` avec un `eq` au hasard (déjà calculé dans `app.js`). Supprimer les textures SVG et les bras IK ajoutés.
   Les fantômes : même modèle, matériau semi-transparent gris-bleu, sans lueur.

### C. Le monde
8. **Biomes** (`biomeColors`) : remplacer les palettes de nuit néon par des **palettes de jour** naturelles, 4-5 couleurs par
   monde, peu saturées (ex. Zone industrielle : bitume gris chaud, herbe vert sauge, briques ; Paris : pierre de taille crème,
   toits zinc ; Calanques : calcaire blanc, pins, mer turquoise ; Mont-Blanc : neige, sapins ; Auvergne : herbe, basalte).
9. **Supprimer** `addGlowSprite`, les aurores du ciel, les `emissive` décoratifs et tout effet de bloom. Ciel en dégradé doux
   de jour ; la nuit seulement si la vraie heure du téléphone est la nuit (option).
10. Lumière : `HemisphereLight` + un soleil `DirectionalLight` avec ombres douces (`PCFSoftShadowMap`), tone mapping ACES,
    couleurs converties en sRGB (`convertSRGBToLinear`, comme dans le prototype).
11. Décor : moins d'objets, plus grands et plus lisibles. Des lieux qui racontent l'histoire : un snack tacos au départ,
    un supermarché, des lampadaires, bancs, panneaux de rue français, et **la salle** au bout de chaque monde.
    Les monuments existants restent mais en matières mates. Coffres : vrais coffres en bois (ou cartons de livraison) mats,
    sans faisceau ni gemme lumineuse.

### D. Partout ailleurs, le même héros
12. Les écrans 2D (accueil, choix du héros, coffre, Ma collection, classement, image story) affichent encore `drawHero` en SVG.
    Faire un **rendu 3D en image** du même modèle : un petit renderer hors écran qui sort une image (PNG/dataURL) mise en cache
    par combinaison `hero+tone+stage+eq`. Ainsi le héros a le même visage partout. Garder `drawHero` uniquement en secours
    si WebGL n'est pas disponible.

## Contraintes
- iPhone : 60 images/s visées, `setPixelRatio(Math.min(devicePixelRatio, 2))`, fusionner les géométries du décor, réutiliser
  géométries et matériaux (le prototype partage déjà `SPH`). Libérer (`dispose`) ce qui est retiré de la scène.
- Ne pas toucher aux règles du jeu, au serveur, aux cœurs, au pointage.
- `python3 outils/versions.py` avant chaque commit ; un commit par point (A, B, C, D), messages en français ; pousser sur `main`.
- Vérifier sur un écran 390 × 844 avec le mode admin (+1 / +10) que les 6 paliers et les 7 mondes s'affichent bien,
  et faire des captures de chaque palier dans `outils/heros3d-proto/captures/`.
