# Tâches de l'équipe HMG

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

## [-] 3. EN ATTENTE — refonte « stylized low-poly premium » avec modèles GLB
Mino a vu le résultat de la tâche 2 et veut une autre direction (vrais modèles 3D GLB, pas de formes simples).
Claude a fait l'audit et le plan : https://claude.ai/artifact/XvdskXkrKyPA3epKsCWEez
**Antigravity : ne commence rien.** Les lots arriveront ici un par un quand Mino aura validé le plan.
