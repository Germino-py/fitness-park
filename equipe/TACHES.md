# Tâches de l'équipe HMG

Écrites par Claude (chef de projet). Antigravity : prends la première tâche `[ ]`, une seule à la fois (voir `AGENTS.md`).

## [x] 1. Enlever le « look IA » de l'habillage
Brief : `equipe/brief-antigravity-etape-1.md`
Qui : Antigravity. Claude relit et teste sur iPhone simulé après le push.
- **Fait (6 commits + vérif 390×844 et 60/60 tests Node)** : aplats Volt sans dégradés/lueurs/`backdrop-filter`, retrait des capitales espacées, remplacement des emojis UI par des icônes SVG trait (jetons DB groupes conservés), polices locales `Archivo Narrow` + `Atkinson Hyperlegible` (`fonts/`), nouveaux noms de mondes français sans « néon », et bandeau haut Aventure sur 2 lignes (84 px) avec semaine `L M M J V S D` repliable au tap.
- **Reste à faire** : relecture/test simulateur iPhone par Claude, puis Tâche 2 (3D style jouet en pâte).
- **Fichiers touchés** : `index.html`, `css/{app,coque,coeurs,accueil,heros,pages,polices}.css`, `js/{app,onglets,accueil,coeurs,compte}.js`, `fonts/*`, `sw.js`, pages HTML versionnées (`outils/versions.py`).

## [ ] 2. Aventure tout en 3D, style « jouet en pâte »
Brief : `equipe/brief-antigravity-etape-2-3d.md` — prototype de départ : `outils/heros3d-proto/`
Qui : Antigravity, en 4 commits (A héros, B sportifs, C monde, D même héros sur tous les écrans).
Si les crédits manquent : faire A et C d'abord, Claude se charge de D.
