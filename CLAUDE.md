# HMG Fitness — Guide pour Claude Code & collaborateurs

Ce dépôt contient l'application web/mobile **HMG Fitness** (`hmgfitness.fr`).
Avant de commencer une tâche, lis aussi `AGENTS.md` et `equipe/TACHES.md`.

## Règles de travail en équipe (collaborateurs)
1. **Toujours partir à jour** : `git pull origin main`.
2. **Ne jamais pousser directement sur `main`** : crée une branche dédiée `prenom/nom-tache` (ex. `karim/decor-montmartre`), pousse ta branche, puis ouvre une **Pull Request** sur GitHub pour relecture par HMG.
3. **Une seule tâche à la fois** : regarde `equipe/TACHES.md` (ou la consigne donnée par HMG) et évite de toucher aux fichiers hors périmètre.
4. **Tests obligatoires avant chaque commit** :
   - `python3 outils/versions.py` (met à jour les empreintes `?v=` dans les pages HTML)
   - `node --test outils/tests/*.test.js` (les 60 tests doivent passer)
   - Vérification visuelle en local sur **390 × 844** (mobile).

## Tester en local sans toucher à la vraie base Supabase
Lance un serveur local à la racine du dépôt :
```bash
python3 -m http.server 8080 --bind 127.0.0.1
```
Puis ouvre :
- Mode normal (démo locale sans serveur) : `http://127.0.0.1:8080/index.html?invite=HMG1&hmgs=demo`
- Mode 3D GLB (sur la branche GLB) : `http://127.0.0.1:8080/index.html?invite=HMG1&hmgs=demo&decor=glb`

## Règles de style & périmètre
- **Palette de marque** : rouge disque `#ed492c` sur charbon chaud `#14110f`, surfaces `#1d1b18` / `#272421`, polices locales `Archivo Narrow` + `Atkinson Hyperlegible`.
- **Interdit (look « IA »)** : pas d'emojis dans l'interface (utiliser les icônes SVG trait existantes), pas de `backdrop-filter`, pas de lueurs colorées (`box-shadow` flous, `addGlowSprite`), pas de dégradés décoratifs ni de titres en capitales espacées.
- **Périmètre protégé** : ne pas modifier les règles du jeu (`outils/tests/`, `js/serveur.js`), la base Supabase (`supabase/`) ni les textes légaux (`confidentialite/`, `regles/`) sans demande explicite de HMG.
- Messages de commit en **français**.

Guide pas-à-pas complet pour les nouveaux venus : `equipe/BIENVENUE-POTES.md`.
