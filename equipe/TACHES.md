# Tâches de l'équipe HMG

> **26/12/2026** : l'ancien jeu et Casier 07 sont retirés du site. Les tâches 1 à 4 ci-dessous sont de l'histoire. L'appli est décrite dans `CLAUDE.md`. À faire un jour : adapter `app/` (Android et iPhone) à la nouvelle appli.

Écrites par Claude (chef de projet). Antigravity : prends la première tâche `[ ]`, une seule à la fois (voir `AGENTS.md`).

## [x] 1. Enlever le « look IA » de l'habillage
Brief : `equipe/brief-antigravity-etape-1.md`
Qui : Antigravity. Claude relit et teste sur iPhone simulé après le push.
- **Fait (6 commits + vérif 390×844 et 60/60 tests Node)** : aplats Volt sans dégradés/lueurs/`backdrop-filter`, retrait des capitales espacées, remplacement des emojis UI par des icônes SVG trait (jetons DB groupes conservés), polices locales `Archivo Narrow` + `Atkinson Hyperlegible` (`fonts/`), nouveaux noms de mondes français sans « néon », et bandeau haut Aventure sur 2 lignes (84 px) avec semaine `L M M J V S D` repliable au tap.
- **Relu par Claude (01/12, 12 h)** : validé. Testé en iPhone simulé (accueil, Aventure, Classement, Moi) : plus de lueurs, de verre ni de capitales espacées, bandeau compact OK. Les 36 emojis restants sont les jetons de groupes en base : on les garde.
- **Fichiers touchés** : `index.html`, `css/{app,coque,coeurs,accueil,heros,pages,polices}.css`, `js/{app,onglets,accueil,coeurs,compte}.js`, `fonts/*`, `sw.js`, pages HTML versionnées (`outils/versions.py`).

## [x] 2. Aventure tout en 3D, style « jouet en pâte »
Brief : `equipe/brief-antigravity-etape-2-3d.md` — prototype de départ : `outils/heros3d-proto/`
Qui : Antigravity, en 4 commits (A héros, B sportifs, C monde, D même héros sur tous les écrans).
Si les crédits manquent : faire A et C d'abord, Claude se charge de D.
Modèle conseillé : Gemini 4 Neon High (pas Orchestrator).
**Couleur (choix de Mino, 01/12)** : la marque passe du Volt au **rouge disque `#ed492c`** sur **fond charbon chaud `#14110f`** (Claude l'a déjà fait pour tout l'habillage, le logo et les icônes). Dans `js/aventure3d.js`, remplace les ~28 Volt restants (`#c8ff1a`, `#c8ff1e`, `200,255,30`…) par ce rouge ou par des couleurs naturelles du décor.
**À ajouter dans C (vu par Claude au test)** : maintenant que le bandeau est plus petit, on voit au loin un tas de pastilles de numéros qui se chevauchent (1, 8, 10, 11, 15, 19, 20…) et le panneau « Monde 2 » posé dessus. N'afficher que les numéros des ~5 prochains pas (estomper/masquer au-delà selon la distance caméra), et rendre le panneau du monde suivant plus petit, posé au sol dans le décor plutôt que flottant.
- **Fait (4 commits A/B/C/D + vérif 390×844, captures des 6 paliers et 60/60 tests Node)** : moteur héros 3D pâte [js/heros3d.js](js/heros3d.js) (6 paliers avec transition douce ~0,8 s, Lui/Elle/Robot + 4 légendes + 4 teintes, 9 emplacements tenues 3D, humeurs/états, animations procédurales, portraits 3D hors-écran mis en cache sur tous les écrans 2D et story avec secours SVG) ; PNJ sportifs et fantômes passés en 3D pâte sans sprites SVG ni bras IK ; monde 3D de jour mat sans lueurs/aurores/emissive avec Snack Tacos, Supermarché, Salle HMG, coffres bois/carton, panneaux de monde posés au sol et pastilles limitées aux ~5 prochains pas.
- **Reste à faire** : relecture et test simulateur iPhone par Claude.
- **Fichiers touchés** : `js/heros3d.js`, `js/aventure3d.js`, `js/heros.js`, `js/app.js`, `index.html`, `css/{heros,accueil,coque,app,coeurs}.css`, `sw.js`, `outils/heros3d-proto/{index.html,captures/*.png}`.

## [x] 3. Refonte GLB : chargeur, modèles et Zone Industrielle (fait par Claude)
Plan validé par Mino le 01/12 : https://claude.ai/artifact/XvdskXkrKyPA3epKsCWEez
Tout est sur la **branche `claude/project-thread-vehqji`** (pas sur main), derrière l'interrupteur `?decor=glb`
(sans lui, l'Aventure ne change pas et aucun fichier 3D n'est chargé ; `?decor=off` pour couper).
- `js/assets3d.js` : `HMGAssets` (load, instance, play, tick), `HMGDecor.PLACEMENTS` par monde, `HMGHeroGLB`.
- `js/vendor/` : GLTFLoader, meshopt_decoder, SkeletonUtils de three r147 (chargés seulement avec l'interrupteur).
- `assets/` : 3 héros (6 paliers en shape keys `tacos gros petit sec massif colosse`), 4 PNJ
  (`pnj-casual`, `pnj-debardeur`, `pnj-ouvrier`, `pnj-sportive`), 4 bâtiments, parking. Licences : `assets/LICENCES.md`.
  Animations de chaque personnage : `Idle Walk Run Wave Interact Punch_Left Punch_Right`.
- Zone Industrielle : bâtiments + 4 PNJ posés ; héros GLB avec transition de palier. Captures :
  `/mnt/project-files/fitness-park/appli/moins-ia/zone-industrielle-glb-1.png` (côté Claude).

## [x] 4. Sportifs des étapes et fantômes en modèles GLB (Zone Industrielle)
**Travaille sur la branche** : `git fetch origin && git checkout claude/project-thread-vehqji && git pull`.
Pousse sur cette branche (`git push origin claude/project-thread-vehqji`), **pas sur main**.
Modèle conseillé : Gemini 4 Neon High.
1. Dans `js/aventure3d.js`, `buildWorkoutNpc3D(stepIdx, side)` : quand `W.HMGDecor && W.HMGDecor.on()` et que le monde
   est la Zone Industrielle (`gmWorld(worldAt(stepIdx)).k === "plaine"`), remplacer le personnage `HMGHero3D.buildHero`
   par un PNJ GLB : `W.HMGAssets.instance("assets/characters/pnj-....glb").then(o => …)` (choisir le fichier selon
   `athlete.eq.hero` : femme → `pnj-sportive`, sinon `pnj-debardeur` / `pnj-casual` / `pnj-ouvrier` en alternance).
   Mettre à l'échelle comme `poser()` dans `js/assets3d.js` (hauteur ~2 unités, utiliser la même fonction `boite`
   si besoin : l'exporter dans `HMGAssets`). Garder le tapis, la barre, le sac et la citation ; animations :
   animations de sport présentes dans chaque fichier : `Bench_Press` (dos prévu pour un banc à 0,46 m à l'échelle du
   modèle, tête vers -Z), `Bag_Punch` (coups vers +Z), `Curl`, `Squat`, `Cheer` ; ajuster banc/barre/sac à l'échelle choisie.
   Pas de bras IK ni de pose manuelle sur le GLB. Ne pas toucher au code des autres mondes.
2. `setGhosts` : même chose pour les fantômes de la Zone Industrielle (fichier selon le héros, `Idle`, matériau
   cloné semi-transparent gris-bleu mat, `opacity .45`, sans lueur ; les amis gardent leur anneau doré).
   Attention : les géométries et matériaux GLB sont partagés (`userData.shared`) : cloner le matériau avant de le
   rendre transparent, et ne jamais `dispose()` une géométrie partagée.
3. Pendant le chargement, garder l'ancien personnage ; s'il échoue, garder l'ancien (aucune erreur visible).
4. Tester à 390 × 844 avec `?hmgs=demo&decor=glb` puis **sans** `decor=glb` (rien ne doit changer).
   `python3 outils/versions.py`, un commit en français, push sur la branche. Cocher ici + 2-3 lignes.
- **Fait (commit `a09b736` sur `claude/project-thread-vehqji`, 60/60 tests Node + vérif visuelle 390×844 avec et sans `decor=glb`)** : `boite` exporté dans `HMGAssets` (`js/assets3d.js`) ; `buildWorkoutNpc3D` et `setGhosts` (`js/aventure3d.js`) remplacent les sportifs et fantômes de la Zone Industrielle (`plaine`) par les modèles `pnj-*.glb` (`Bench_Press`, `Bag_Punch`, `Squat`, `Cheer`, `Curl` avec banc/barres/sac ajustés et suivi d'os `WristL`/`WristR`/`Neck` sans IK, fantômes `Idle` au matériau cloné gris-bleu mat `opacity 0.45` sans lueur et anneau doré conservé pour les amis, secours silencieux sur l'ancien modèle).
- **Reste / note pour Claude** : relecture sur la branche `claude/project-thread-vehqji` (à noter : `pnj-casual` de `PLACEMENTS.plaine` à `step: 0.9, cote: -1` chevauche un peu le tapis du développé couché de l'étape 1). Sans `decor=glb`, 0 `.glb` chargé et scène pâte inchangée.
- **Fichiers touchés (branche `claude/project-thread-vehqji`)** : `js/assets3d.js`, `js/aventure3d.js`, `index.html` (`outils/versions.py`).
