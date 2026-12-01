# Bienvenue sur le dépôt HMG Fitness

Ce guide te permet de travailler sur l'appli avec ton propre Claude Code (ou ton éditeur) sans risquer de casser le site en ligne (`hmgfitness.fr`).

## 1. Démarrer en 3 commandes

Une fois que HMG t'a ajouté comme collaborateur sur GitHub :

```bash
git clone https://github.com/Germino-py/fitness-park.git
cd fitness-park
git checkout -b tonprenom/nom-de-ta-tache
```

*(Si tu travailles sur la refonte 3D GLB, demande à HMG le nom de la branche en cours, ex. `claude/project-thread-vehqji`, et crée ta branche à partir d'elle.)*

## 2. Lancer l'appli en local (mode démo)

Pas besoin d'accès Supabase ni de serveur externe : tout est simulé localement.

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

Ouvre ensuite dans ton navigateur (en mode téléphone **390 × 844** avec les outils développeur) :
- Version standard : `http://127.0.0.1:8080/index.html?invite=HMG1&hmgs=demo`
- Version 3D GLB : `http://127.0.0.1:8080/index.html?invite=HMG1&hmgs=demo&decor=glb`

## 3. Travailler avec ton Claude Code

Lance `claude` dans le dossier `fitness-park/`. Il lit automatiquement `CLAUDE.md` et connaît les règles du projet.

Exemple de prompt à lui donner :
> « Lis `CLAUDE.md` et `equipe/TACHES.md`, crée une branche `monprenom/ma-tache`, fais la tâche qui m'est assignée, lance `python3 outils/versions.py` et `node --test outils/tests/*.test.js`, puis prépare le commit en français. »

## 4. Envoyer ton travail (Pull Request)

Avant de pousser :
```bash
python3 outils/versions.py
node --test outils/tests/*.test.js
git push -u origin tonprenom/nom-de-ta-tache
```

Puis va sur GitHub (`https://github.com/Germino-py/fitness-park`) et clique sur **Compare & pull request** : HMG relira et fusionnera dans `main`.

## Règles rapides
- **Jamais de push direct sur `main`.**
- **1 tâche = 1 branche**, sans toucher aux fichiers des autres.
- **Zéro secret** dans le code (pas de clé API ni de mot de passe).
- **Pas de modifs** sur Supabase, les règles du jeu ou les pages légales sans accord de HMG.
