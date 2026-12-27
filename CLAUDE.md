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

## L'appli

HMG Fitness est une appli web pour débutants en salle, sur invitation. Un groupe par objectif, la même semaine pour tout le groupe, et des assistants coachs qui répondent aux questions. Tout est à la racine : `index.html`, `css/appli.css`, `js/`, `img/`, `icons/`, `sw.js`, `manifest.webmanifest`. Aucun outil de construction.

L'ancien jeu et Casier 07 ont été retirés le 26/12/2026. Leur code reste sur la branche `archive/avant-appli-seule`, leurs données restent dans la base (`serveur-casier/`, `supabase/`) tant que HMG ne demande pas de les effacer.

- `js/api.js` parle à la base, `exercices.js` contient les fiches des exercices, la recherche et le programme de départ, `exercices-plus.js` les 69 fiches ajoutées, une par ligne, `seance.js` les règles d'une séance en cours, `aide.js` les réponses toutes prêtes, `appli.js` les écrans, `carnet.js` les carnets et « Construire ma séance », `coach.js` l'espace du responsable. Ces fichiers partagent leurs noms : deux `const` pareils, et un fichier entier ne se charge plus (`outils/tests/page.test.js` le vérifie). Tout texte venu d'un membre passe par le modèle `H`, qui l'échappe.
- Les mouvements en 3D sont dans `img/gestes/` : `<exercice>-<h|f>.webp` (animé, fond noir pur) , `-mini.webp` (fixe, la même image que le début de l'animation) et `-pose.webp` (la même sans le vide autour, pour les listes). Ils sont créés par IA avec Google Flow, choisis par HMG le 26/12/2026 : le mannequin gris de HMG, un homme et une femme, muscles en orange. Ils sont posés en `mix-blend-mode: screen` sur un fond sombre avec une lumière au sol (`--sol`) : leur noir disparaît. Un parent sans fond, ou `isolation` au mauvais endroit, fait réapparaître leur cadre. `hauteur`, dans `js/exercices.js`, leur garde la même taille côte à côte. Pour ajouter un exercice, repars des mêmes personnages ou de Talktofit 3D, jamais d'un dessin. Quand une image change, augmente le `?v=` dans `js/exercices.js` et dans `sw.js` : sans ça, les téléphones gardent l'ancienne. `sw.js` a la liste des exercices pour le mode hors ligne.
- Trois rôles. Le **responsable** (colonne `coach`, c'est HMG) voit seul les candidatures, les alertes et les pannes. L'**assistant coach** (`membres.assistant`) répond aux questions de tous les groupes : au moins 4 ans de salle, candidature lue par le responsable, preuve possible. Le **membre** s'entraîne et pose ses questions.
- Le responsable a trois modes (`MODES` dans `js/appli.js`, demande de HMG du 26/12/2026) : le sien, un profil assistant et un profil membre. Les deux derniers sont de vrais membres, marqués `membres.essai` et créés par `hmg('mode')`. Sur le téléphone, le mode ouvert garde les clés habituelles et les autres attendent dans `comptes`.
- Six chiffres (`hmg.codes_courts`) rouvrent le compte du responsable, seulement sur un téléphone où il s'est déjà connecté : ils ne valent rien sans le secret gardé par ce téléphone, et cinq erreurs les bloquent. Ne les fais jamais marcher ailleurs : ce compte lit les messages de membres de 16 ans. Il les choisit lui-même dans l'appli, ils ne s'écrivent ni ici ni dans une demande de fusion.
- On n'entre qu'avec le lien personnel ou le code d'un membre (`#e=…`). Chaque membre a le sien et peut le changer. 16 ans minimum.
- L'arrivée (`questions` dans `js/appli.js`) pose une question par écran : objectif (prendre du muscle, perdre du gras ou gagner en force, demande de HMG du 27/12/2026), modèle, habitude, jours, prénom, puis « ton plan est prêt » et « Les mêmes exercices, chaque semaine ». L'objectif donne le groupe : l'appli propose le bon, on le rejoint d'un geste (`choisirGroupe`), et on peut en changer dans le profil. D'ici là, il n'y a pas de compte : le prénom, l'objectif (`cible`) et l'invitation attendent sur le téléphone. Une question n'existe que si l'appli se sert de la réponse. Jamais de poids visé, de date promise ni de prix : un membre peut avoir 16 ans. Les jours (`jours`), l'habitude (`niveau`) et le modèle restent sur le téléphone. Ces écrans sont toujours sombres, presque sans orange (demande de HMG du 26/12/2026 : « sans trop de couleur »).
- Une question d'aide est lue par tous les assistants et le responsable, jamais en tête à tête.
- Un assistant coach peut montrer son évolution en 6 photos datées au plus (`hmg.evolutions`, demande de HMG du 26/12/2026) : majeur, seul sur la photo, en tenue de sport, et le responsable accepte chaque photo avant qu'elle soit vue. Elles restent dans la base, jamais à une adresse publique, et ne passent pas dans `hmg.etat`. Jamais de poids, de mesure ni de promesse à côté.
- Un groupe par objectif (demande de HMG du 27/12/2026) : `muscle`, `gras` ou `force`, jamais par sexe. Chacun a son programme pour tout le corps, trois séances de 35 minutes (`depart` dans `js/exercices.js`). Les mêmes séances reviennent chaque semaine, et l'appli le dit en peu de mots (`REPETER`, une image et trois lignes) : ne change pas les exercices d'une semaine à l'autre sans raison.
- Carnets (demande de HMG du 27/12/2026, `hmg.carnets`). Chaque assistant coach note ses séances dans le sien : tout s'enregistre pendant qu'il écrit, sans bouton pour envoyer, et le responsable le reçoit avec ses mises à jour. Le responsable seul le propose aux membres du même objectif (`propose` garde la version proposée), qui peuvent le suivre à la place du programme du groupe (`membres.suit`). Trois séances au plus, sans vidéo ni voix.
- Retours de la simulation du 27/12/2026 (10 débutants, 3 semaines). Une question écrite pendant une séance reçoit tout de suite une réponse toute prête (`Aide.proposer`, feuille `reponse` avec `attente`), et part quand même à un assistant. Si aucune règle ne reconnaît la question, on ne montre rien : jamais une réponse au hasard. Le ressenti de chaque exercice reste sur le téléphone (`efforts`) : après « Facile », l'appli dit quel poids essayer. Les actions, écrans et feuilles partagent un seul objet entre les fichiers : deux fois le même nom, et le dernier efface l'autre (`outils/tests/page.test.js` le vérifie).
- « Construire ma séance », dans le profil et dans Séances : le membre choisit ses exercices, puis demande un avis à l'assistant de son choix, ou au responsable. Celui-ci valide, conseille ou corrige. Le membre ne suit que la version validée (`valide`) ; s'il la change, il redemande un avis. La demande passe par le fil d'aide, donc les autres assistants et le responsable la lisent aussi.
- Les 69 exercices ajoutés sont dessinés avec Talktofit 3D (licence MIT, à garder dans `img/gestes/LICENCE-Talktofit-3D.txt`), accepté par HMG le 27/12/2026 : mannequin sans visage, dans nos couleurs, à côté des 23 du début. Ils ne sont pas dans la liste de `sw.js` : le téléphone les garde la première fois qu'il les voit. Un exercice de plus s'ajoute dans `js/exercices-plus.js`, `serveur/ia/tri.mjs` (puis republier la fonction `ia`) et `img/gestes/`.
- `serveur/hmg.sql` décrit toute la base (schéma `hmg`, projet Supabase `hmgfitness`, Paris) et peut être rejoué. Le site n'a qu'une fonction ouverte, `public.hmg(op, t, a)` ; aucune table n'est lisible. Une clé de responsable se crée en ajoutant son empreinte dans `hmg.cles_coach`, jamais dans le dépôt, qui est public.
- Surveillance : `hmg.regles` repère tout de suite les messages à risque, sans IA. La fonction Supabase `ia` (`serveur/ia/`) fait lire chaque nouveau message à Claude Haiku, qui propose des réponses aux assistants et des alertes au responsable. Le site ne peut pas l'appeler. Sa clé est un secret Supabase, et sa dépense est bornée.
- `donnees/` explique ce qu'on garde. Quand tu ajoutes une donnée, un délai ou un lecteur, corrige cette page.
- `appli/` ne contient qu'une redirection pour les anciens liens et un service worker qui se retire.
- `app/` (Android et iPhone) emballe encore l'ancien jeu et ne se construit plus. L'appli s'installe depuis le navigateur.

## Vérifier

```bash
node --test outils/tests/*.test.js                               # règles de séance et réponses proposées
bash serveur/base-locale.sh node serveur/tests/equipes.js        # tout le serveur, sur un Postgres jetable
bash serveur/base-locale.sh node serveur/essai.js                # l'appli complète en local
```

La dernière commande ouvre [l'appli d'essai](http://127.0.0.1:8080/#coach=essai), reliée à une base jetable : rien ne touche à la vraie. Regarde à 320 et 390 px, puis sur ordinateur. Pour vérifier le mode hors ligne, attends que le service worker soit actif puis coupe le serveur. Lance `python3 outils/versions.py` après chaque changement : `sw.js` lit les adresses `?v=` dans la page et n'a pas besoin d'être modifié, sauf pour une nouvelle image ou une nouvelle police (liste `fixes`).

## Règles de style & périmètre
- **Style** : noir chaud, orange `#ff7a1a` et verre, demandé par HMG le 26/12/2026 d'après une image de référence. Il remplace le bleu. Thème clair par défaut (demande de HMG du 26/12/2026), thème sombre au choix dans le profil ; l’entrée, l’arrivée et la séance en cours restent noires. Police Host Grotesk en local, icônes Tabler (MIT). Aucune photo de vraie personne : on montre les mannequins. Seule exception : les photos d'évolution que les assistants envoient eux-mêmes.
- **Marque** : un H en deux moitiés pareilles avec un éclair au milieu, fourni par HMG le 26/12/2026 (`icons/marque.svg`, et `marque` dans `js/appli.js`). Orange sur sombre ou brun `#1f0d00` sur orange, jamais déformé. L'icône de l'écran d'accueil est orange sur noir : un iPhone en icônes sombres remplace lui-même un fond uni par du noir et garde le dessin, donc un H brun y disparaît (vu par HMG le 27/12/2026). Le nom sous l'icône est « Fit ensemble » (`manifest.webmanifest` et `apple-mobile-web-app-title`), le site garde « HMG Fitness » (demande de HMG du 27/12/2026). Quand une icône change, augmente son `?v=` dans `index.html` et `manifest.webmanifest`.
- **Verre** : seulement sur ce qui flotte (menu, boutons ronds, feuilles), jamais sur les cartes : c'est la règle d'Apple, et le défilement reste fluide. Une séance se montre par ses mouvements (`rangee`), pas par une liste de noms.
- **Menu du bas** : une seule barre de verre, choisie par HMG le 26/12/2026. La pastille orange glisse jusqu'à l'onglet ouvert, qui seul montre son nom, et on peut la tirer du doigt (`placesMenu` et `glisser` dans `js/appli.js`). La règle `display-mode:standalone` de `css/appli.css` corrige une bande noire d'iOS 26 sous le menu : ne l'enlève pas sans essayer sur un iPhone.
- **Couleurs** : toujours par les variables en haut de `css/appli.css` (`--k`, `--s`, `--t`…), jamais écrites en dur dans un écran, sinon le thème sombre casse. `js/theme.js` pose le thème avant l'affichage. Vérifie chaque écran dans les deux thèmes.
- **Mots** : « assistant coach » pour les bénévoles, « responsable » pour HMG. Ne présente jamais un assistant comme un coach diplômé. Aucun prix n'est décidé.
- **Interdit (look « IA »)** : pas d'emojis dans l'interface (utiliser les icônes SVG trait existantes), pas de titres en capitales espacées. Le flou et la lumière orange ne vont pas ailleurs que sur le verre et sous les mannequins.
- **Périmètre protégé** : ne pas modifier l'ancienne base (`supabase/`) ni les anciens textes légaux (`confidentialite/`, `regles/`) sans demande explicite de HMG.
- Messages de commit en **français**.

Guide pas-à-pas complet pour les nouveaux venus : `equipe/BIENVENUE-POTES.md`.
