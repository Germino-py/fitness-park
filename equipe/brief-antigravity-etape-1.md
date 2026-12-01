# Brief pour Antigravity — HMG, étape 1 : enlever le « look IA »

> À coller tel quel dans Antigravity, dans le dossier du dépôt `fitness-park`.
> Commence par `git pull` : Claude travaille aussi sur ce dépôt.

## Contexte

HMG est une appli de motivation à la salle (dépôt `fitness-park`, site hmgfitness.fr, appli iPhone via Capacitor).
Des testeurs trouvent que l'appli, surtout le mode **Aventure**, « fait IA ». On ne change **aucune règle de jeu**
ni le serveur : seulement l'habillage. Ne casse rien : pointage, cœurs, coffres, classement, compte doivent marcher pareil.

## Ce qui fait « IA » aujourd'hui (à corriger dans cette étape)

1. **Lueurs partout** : boutons en dégradé citron avec halo (`box-shadow` vert), cartes en verre flouté, contours qui brillent.
   → Boutons en **aplat** Volt (`#c8ff1a` ou proche), **sans dégradé ni halo**. Une ombre dure décalée (ex. `box-shadow: 0 3px 0 #000`) est permise, pas de flou coloré.
   → Cartes : fond uni, bord 1 px net, **pas de `backdrop-filter`**, pas de `radial-gradient` décoratif en fond d'écran.
2. **Petits titres en capitales espacées** (« L'AVENTURE HMG », « MONDE 1 · ❄️ HIVER », « RÉCOMPENSE »).
   → Les supprimer, ou les écrire en minuscules normales, sans `letter-spacing`.
3. **Emojis dans l'interface** (🍔 💪 ❄️ 🔥 ⚡ 👑 ⚔ 🌮 ✅ dans les textes, bandeaux et toasts de `js/*.js`).
   → Les retirer de l'interface. Si une icône est utile, utiliser une petite icône SVG au trait, de la même famille que celles de la barre d'onglets.
4. **Polices Space Grotesk + Inter** (le duo standard des applis générées).
   → Titres : **Archivo** en largeur condensée/expanded gras (ou **Anton** si trop compliqué), corps : **Atkinson Hyperlegible**. Fichiers woff2 en local dans `fonts/` (pas de Google Fonts dans l'appli), déclarés dans `css/polices.css`.
5. **Noms de mondes génériques** (« Plaine Néon », « Paris Néon », « Legging néon »).
   → Noms français concrets, avec de l'humour de salle. Proposition :
   Plaine Néon → **La Zone Industrielle** (« Là où tout commence, entre le Lidl et la salle »),
   Paris Néon → **Paris, Pigalle → Montmartre**, Désert des Haltères → **Les Calanques en plein août**,
   garder Glacier du Mont-Blanc et Volcans d'Auvergne, Station Orbitale → **La Salle du Futur**. Supprimer le mot « néon » partout.
6. **Écran Aventure surchargé** : le bandeau du haut prend un quart de l'écran (monde, cœurs, barre, semaine, phrase d'essai).
   → Bandeau compact sur **2 lignes** : nom du monde + cœurs, puis la barre fine. La semaine (L M M J V S D) se replie et s'ouvre en touchant la barre.

## Ne pas toucher dans cette étape

- Le dessin des héros (`js/heros.js`) et le monde 3D (`js/aventure3d.js`) : ce sera l'étape 2, une fois la direction artistique choisie par Mino.
- La couleur Volt elle-même (c'est la marque HMG).
- Les règles de jeu, le serveur Supabase, les textes légaux.

## Fin de tâche

- `python3 outils/versions.py` (tampons ?v=) avant le commit.
- Vérifier sur un écran de téléphone (390 × 844) : accueil, choix du héros, Aventure, Salles, Classement, Moi.
- Un commit par point (1 à 6), messages en français. Pousser sur `main`.
