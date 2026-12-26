# HMG Fitness — Guide pour Claude Code & collaborateurs

Ce dépôt contient l'application web/mobile **HMG Fitness** (`hmgfitness.fr`).
Avant de commencer une tâche, lis aussi `AGENTS.md` et `equipe/TACHES.md`.

## Règles de travail en équipe (collaborateurs)
1. **Toujours partir à jour** : `git pull origin main`.
2. **Ne jamais pousser directement sur `main`** : crée une branche dédiée `prenom/nom-tache` (ex. `karim/decor-montmartre`), pousse ta branche, puis ouvre une **Pull Request** sur GitHub pour relecture par HMG.
3. **Une seule tâche à la fois** : regarde `equipe/TACHES.md` (ou la consigne donnée par HMG) et évite de toucher aux fichiers hors périmètre.
4. **Tests obligatoires avant chaque commit** :
   - `python3 outils/versions.py` (met à jour les empreintes `?v=` dans les pages HTML)
   - `node --test outils/tests/*.test.js` (tous les tests doivent passer)
   - Vérification visuelle en local sur **390 × 844** (mobile).

## Casier 07 sur le site et dans les versions mobiles

La page principale est désormais **Casier 07**. Le jeu fonctionne localement et sans compte. Vérifie le chargement direct de `/`, l’extrait en un geste, la validation d’une séance et le vote depuis un second navigateur. Contrôle le rendu à 320 et 390 px ainsi que sur ordinateur. Pour vérifier le mode hors ligne, attends que le service worker soit actif puis coupe le serveur de test. Actualise le cache dans `sw.js` quand tu modifies ces fichiers.

Le choix à distance et le transfert vers un autre téléphone passent par le projet Supabase `hmgfitness` (Paris). `serveur-casier/casier07.sql` décrit cette base, `bash serveur-casier/tester.sh` la vérifie sur un Postgres local jetable. Le site ne connaît que la clé publiable, dans `js/casier-serveur.js`. Sans réseau, le jeu doit toujours proposer le code à recopier : teste aussi ce cas.

Le fond vert sombre `#081411` prolonge le métal du casier. Les commandes de lecture reprennent l’orange du casque `#ff633b`. Les caractères clairs et l’action principale utilisent `#f7f4e9`. Garde DM Sans en local, le titre dessiné au pochoir et les visuels de chapitre. Le lecteur reflète les véritables durées de la voix. Quand tu remplaces une piste, recalcule les 48 niveaux correspondants dans `js/casier.js`.

## Tester en local sans toucher à la vraie base Supabase
Lance un serveur local à la racine du dépôt :
```bash
python3 -m http.server 8080 --bind 127.0.0.1
```
Ouvre [Casier 07](http://127.0.0.1:8080/) sans paramètres. Les liens suivants sont réservés au jeu historique.
- Mode normal (démo locale sans serveur) : `http://127.0.0.1:8080/ancien.html?invite=HMG1&hmgs=demo`
- Mode 3D GLB (sur la branche GLB) : `http://127.0.0.1:8080/ancien.html?invite=HMG1&hmgs=demo&decor=glb`

## Règles de style & périmètre
- **Palette du jeu historique uniquement** : rouge disque `#ed492c` sur charbon chaud `#14110f`, surfaces `#1d1b18` / `#272421`, polices locales `Archivo Narrow` + `Atkinson Hyperlegible`.
- **Interdit (look « IA »)** : pas d'emojis dans l'interface (utiliser les icônes SVG trait existantes), pas de `backdrop-filter`, pas de lueurs colorées (`box-shadow` flous, `addGlowSprite`), pas de dégradés décoratifs ni de titres en capitales espacées.
- **Périmètre protégé** : ne pas modifier les règles du jeu (`outils/tests/`, `js/serveur.js`), la base Supabase (`supabase/`) ni les textes légaux (`confidentialite/`, `regles/`) sans demande explicite de HMG.
- Messages de commit en **français**.

Guide pas-à-pas complet pour les nouveaux venus : `equipe/BIENVENUE-POTES.md`.
