# Équipe HMG : Claude (chef de projet) + Antigravity

Deux IA travaillent sur ce dépôt. **Claude** est le chef de projet : il fait le diagnostic, les maquettes,
les prototypes et la relecture, et il écrit les tâches. **Antigravity** fait les gros chantiers de code.
Mino (le propriétaire) n'a pas d'argent pour d'autres IA : on économise les crédits des deux côtés.

## Règles pour Antigravity
1. **Avant tout : `git pull`**, puis lis `CLAUDE.md` : l'ancien jeu n'est plus sur le site.
2. Le travail à faire est dans **`equipe/TACHES.md`**. Prends la première tâche marquée `[ ]`, lis son brief
   (dans `equipe/`), fais-la, puis :
   - coche-la `[x]` et écris en dessous 2-3 lignes : ce qui est fait, ce qui reste, les fichiers touchés ;
   - `python3 outils/versions.py`, commit en français sur ta branche, puis une Pull Request (jamais directement sur `main`).
3. Ne fais **qu'une tâche à la fois**. Si un brief n'est pas clair ou si tu bloques, écris la question sous la
   tâche (ligne « Question pour Claude : … ») et arrête-toi : Claude répondra dans le même fichier.
4. Si tes crédits/quotas sont presque épuisés, écris-le sous la tâche en cours (« Crédits bas ») avec où tu en es,
   et pousse ce qui marche déjà. Claude reprendra la suite.
5. Ne touche pas aux tests, au serveur Supabase ni aux textes légaux sans tâche qui le demande.
6. Pas d'emojis, de lueurs (`box-shadow` colorés flous, `addGlowSprite`), de dégradés décoratifs ni de verre flouté :
   c'est ce qui fait « IA » (voir `equipe/brief-antigravity-etape-1.md`).
