'use strict';
/* Les exercices de base, leur mouvement en 3D et le programme de départ.
   Les mouvements sont des images animées, dans img/gestes/ : un modèle homme (h) et un modèle femme (f) par exercice. */
const EXOS = (() => {
  // nom, zone, matériel, consignes, l'erreur à éviter, et par quoi le remplacer si la machine est prise
  const liste = {
    squat: ['Squat avec haltère', 'Jambes', 'Un haltère', ['Pieds largeur d’épaules, haltère contre le torse.', 'Descends comme pour t’asseoir, dos droit.', 'Pousse dans les talons pour remonter.'], 'Les genoux qui rentrent vers l’intérieur.', ['presse', 'fente']],
    presse: ['Presse à cuisses', 'Jambes', 'Machine', ['Dos et bassin collés au dossier.', 'Plie les genoux jusqu’à environ 90 degrés.', 'Pousse sans verrouiller les genoux en haut.'], 'Le bas du dos qui se décolle.', ['squat', 'extension']],
    fente: ['Fente arrière', 'Jambes', 'Haltères ou rien', ['Recule un pied, buste droit.', 'Descends le genou arrière vers le sol.', 'Pousse sur le pied avant pour revenir. Alterne.'], 'Un trop petit pas, qui fait partir le genou loin devant.', ['squat', 'presse']],
    roumain: ['Soulevé de terre roumain', 'Cuisses et fessiers', 'Haltères', ['Genoux à peine pliés, haltères contre les cuisses.', 'Recule les fesses, dos plat, jusqu’aux tibias.', 'Serre les fessiers pour te redresser.'], 'Le dos qui s’arrondit.', ['pont', 'presse']],
    extension: ['Extension de jambes', 'Cuisses', 'Machine', ['Genoux au bord du siège, boudin sur les chevilles.', 'Tends les jambes sans à-coup.', 'Redescends lentement.'], 'Donner de l’élan avec le bassin.', ['squat', 'presse']],
    pont: ['Pont de fessiers', 'Fessiers', 'Un tapis', ['Allonge-toi, genoux pliés, pieds à plat.', 'Monte le bassin en serrant les fessiers.', 'Tiens une seconde en haut, puis redescends.'], 'Creuser le bas du dos pour monter plus haut.', ['roumain', 'presse']],
    ischios: ['Leg curl allongé', 'Cuisses', 'Machine', ['Sur le ventre, genoux au bord du banc, boudin juste au-dessus des talons.', 'Plie les genoux pour ramener les talons vers les fesses.', 'Redescends lentement, sans laisser claquer le poids.'], 'Le bassin qui se décolle du banc.', ['roumain', 'pont']],
    thrust: ['Hip thrust', 'Fessiers', 'Banc et barre', ['Haut du dos contre le banc, barre sur les hanches avec une mousse.', 'Monte le bassin jusqu’à être droit des épaules aux genoux.', 'Serre les fessiers une seconde, puis redescends.'], 'Creuser le bas du dos en haut.', ['pont', 'roumain']],
    tirage: ['Tirage vertical', 'Dos', 'Machine', ['Cale tes cuisses, attrape la barre un peu plus large que les épaules.', 'Tire la barre vers le haut des pectoraux.', 'Remonte en contrôlant, bras presque tendus.'], 'Se balancer en arrière pour tirer.', ['rowing', 'tractionassistee']],
    rowing: ['Tirage horizontal', 'Dos', 'Machine', ['Assis, dos droit, genoux un peu pliés.', 'Tire la poignée vers le nombril, serre les omoplates.', 'Reviens lentement, sans arrondir le dos.'], 'Tirer avec le bas du dos au lieu des bras.', ['tirage', 'roumain']],
    developpe: ['Développé assis', 'Pectoraux', 'Machine', ['Poignées à hauteur des pectoraux, dos collé.', 'Pousse devant toi en soufflant.', 'Reviens lentement, sans laisser claquer le poids.'], 'Les épaules qui montent vers les oreilles.', ['pompe', 'epaules']],
    couche: ['Développé couché', 'Pectoraux', 'Banc et barre', ['Allongé, les yeux sous la barre, pieds à plat au sol.', 'Descends la barre vers le milieu des pectoraux.', 'Pousse jusqu’à tendre les bras. Commence avec la barre seule.'], 'Charger lourd sans personne à côté pour t’aider.', ['developpe', 'pompe']],
    incline: ['Développé incliné', 'Pectoraux', 'Haltères et banc incliné', ['Dossier à 30 degrés, haltères à hauteur d’épaules.', 'Pousse vers le haut sans cogner les haltères.', 'Redescends lentement jusqu’aux épaules.'], 'Un dossier trop droit, qui fait travailler les épaules à la place.', ['couche', 'developpe']],
    ecarte: ['Écartés à la machine', 'Pectoraux', 'Machine', ['Dos collé, poignées à hauteur des pectoraux.', 'Referme les bras devant toi, coudes à peine pliés.', 'Reviens lentement, sans laisser partir les bras trop loin derrière.'], 'Pousser avec les bras au lieu de les refermer.', ['developpe', 'pompe']],
    pompe: ['Pompes sur banc', 'Pectoraux', 'Un banc', ['Mains sur le banc, corps bien droit.', 'Descends le torse vers le banc.', 'Pousse pour remonter. Plus c’est haut, plus c’est facile.'], 'Le bassin qui s’affaisse.', ['developpe', 'epaules']],
    epaules: ['Développé épaules', 'Épaules', 'Haltères', ['Assis, dos collé, haltères à hauteur d’oreilles.', 'Pousse au-dessus de la tête.', 'Redescends lentement jusqu’aux oreilles.'], 'Cambrer le dos en poussant.', ['developpe', 'pompe']],
    laterales: ['Élévations latérales', 'Épaules', 'Haltères', ['Debout, un haltère léger dans chaque main, bras le long du corps.', 'Monte les bras sur les côtés, jusqu’à hauteur d’épaules.', 'Redescends lentement.'], 'Hausser les épaules ou prendre de l’élan.', ['epaules', 'developpe']],
    curl: ['Curl biceps', 'Biceps', 'Haltères', ['Debout, coudes collés au corps.', 'Monte les haltères sans bouger les coudes.', 'Redescends lentement.'], 'Prendre de l’élan avec le dos.', ['marteau', 'curlpoulie']],
    triceps: ['Extension triceps', 'Triceps', 'Poulie', ['Debout, coudes collés au corps.', 'Pousse la poignée vers le bas, bras tendus.', 'Remonte jusqu’à 90 degrés, pas plus.'], 'Les coudes qui s’écartent.', ['pompe', 'developpe']],
    gainage: ['Gainage', 'Abdos', 'Un tapis', ['Sur les avant-bras, coudes sous les épaules.', 'Corps droit des épaules aux talons.', 'Serre les abdos et respire normalement.'], 'Les fesses trop hautes ou le dos creusé.', ['chien', 'pont'], 1],
    chien: ['Bras et jambe opposés', 'Abdos et dos', 'Un tapis', ['À quatre pattes, dos plat.', 'Tends un bras et la jambe opposée.', 'Tiens deux secondes, puis change de côté.'], 'Le bassin qui tourne.', ['gainage', 'pont']],
    velo: ['Vélo', 'Échauffement', 'Vélo', ['Règle la selle à hauteur de hanche.', 'Pédale tranquillement : tu dois pouvoir parler.', 'Accélère un peu sur la dernière minute.'], 'Partir trop vite.', ['marche'], 1],
    marche: ['Marche sur tapis', 'Échauffement', 'Tapis de course', ['Commence à plat, à ton rythme.', 'Monte un peu la pente si c’est trop facile.', 'Tiens la barre au début si besoin, puis balance les bras.'], 'Regarder ses pieds.', ['velo'], 1],
  };
  // ce que l'image montre en orange
  const muscles = {
    squat: 'l’avant des cuisses et les fessiers', presse: 'l’avant des cuisses et les fessiers', fente: 'l’avant des cuisses et les fessiers',
    roumain: 'l’arrière des cuisses et les fessiers', extension: 'l’avant des cuisses', pont: 'les fessiers',
    tirage: 'le dos et les épaules', rowing: 'le milieu du dos', developpe: 'les pectoraux et les épaules', pompe: 'les pectoraux et les triceps',
    epaules: 'les épaules et les triceps', curl: 'les biceps', triceps: 'les triceps', gainage: 'les abdos',
    couche: 'les pectoraux', incline: 'le haut des pectoraux', ecarte: 'les pectoraux', laterales: 'les épaules', ischios: 'l’arrière des cuisses', thrust: 'les fessiers',
    chien: 'le bas du dos et les fessiers', velo: 'les cuisses et les fessiers', marche: 'les jambes et les fessiers',
  };
  // pour chercher un exercice : les muscles (le premier est le principal), le matériel, et les autres mots qu'on tape pour le trouver
  const MUSCLES = ['Quadriceps', 'Ischios', 'Adducteurs', 'Mollets', 'Fessiers', 'Lombaires', 'Dorsaux', 'Haut du dos', 'Trapèzes', 'Pectoraux', 'Épaules', 'Biceps', 'Triceps', 'Avant-bras', 'Abdos', 'Cardio'], MATERIEL = ['Machine', 'Haltères', 'Barre', 'Poids du corps'];
  const tri = {
    squat: ['Quadriceps Fessiers', 'Haltères', 'goblet quadriceps quadri'], presse: ['Quadriceps Fessiers', 'Machine', 'leg press quadriceps quadri'], fente: ['Quadriceps Fessiers', 'Haltères, Poids du corps', 'lunge quadriceps quadri'],
    roumain: ['Fessiers Ischios Lombaires', 'Haltères', 'sdt rdl deadlift ischios ischio jambiers'], extension: ['Quadriceps', 'Machine', 'leg extension quadriceps quadri'], pont: ['Fessiers', 'Poids du corps', 'glute bridge relevé de bassin'],
    ischios: ['Ischios', 'Machine', 'ischio jambiers couché flexion'], thrust: ['Fessiers', 'Barre', 'poussée de hanches'],
    tirage: ['Dorsaux Biceps Haut du dos', 'Machine', 'lat pulldown poulie haute dorsaux'], rowing: ['Haut du dos Dorsaux Biceps', 'Machine', 'rameur poulie basse dorsaux tirage assis'],
    developpe: ['Pectoraux Triceps', 'Machine', 'chest press pecs pectoraux'], couche: ['Pectoraux Triceps', 'Barre', 'dc bench press pecs pectoraux'], incline: ['Pectoraux Épaules', 'Haltères', 'dc di haut des pecs pectoraux'],
    ecarte: ['Pectoraux', 'Machine', 'butterfly pec deck pecs pectoraux'], pompe: ['Pectoraux Triceps', 'Poids du corps', 'push up pecs pectoraux'],
    epaules: ['Épaules Triceps', 'Haltères', 'militaire shoulder press deltoïdes'], laterales: ['Épaules', 'Haltères', 'lateral raise deltoïdes'],
    curl: ['Biceps', 'Haltères', ''], triceps: ['Triceps', 'Machine', 'barre poulie pushdown'],
    gainage: ['Abdos', 'Poids du corps', 'planche'], chien: ['Abdos Lombaires', 'Poids du corps', 'bird dog lombaires bas du dos'],
    velo: ['Cardio', 'Machine', 'échauffement bike'], marche: ['Cardio', 'Machine', 'échauffement tapis de course'],
  };
  // le numéro ?v= change quand les images changent, ici et dans sw.js : sinon un téléphone garde les anciennes
  const image = (k, modele, sorte) => `img/gestes/${k}-${modele}${sorte ? '-' + sorte : ''}.webp?v=3`;   // sorte : rien = animée, mini = sa première image, pose = la même sans le vide autour
  // la hauteur de chaque pose par rapport à quelqu'un debout : côte à côte, les mannequins gardent la même taille
  const hauteur = { squat: 74, presse: 82, fente: 94, roumain: 80, extension: 80, pont: 40, tirage: 100, rowing: 86, developpe: 82, pompe: 58, epaules: 90, curl: 96, triceps: 100, gainage: 32, chien: 50, velo: 88, marche: 94, couche: 77, incline: 80, ecarte: 94, laterales: 98, ischios: 86, thrust: 58 };
  // les exercices ajoutés pour construire ses séances ont leur fichier, avec tout sur une ligne
  const plus = typeof EXOS_PLUS !== 'undefined' ? EXOS_PLUS : require('./exercices-plus.js'), options = {};
  for (const [k, v] of Object.entries(plus)) { liste[k] = [...v.slice(0, 6), (v[11] || '').includes('t')]; muscles[k] = v[6]; tri[k] = v.slice(7, 10); hauteur[k] = v[10]; options[k] = v[11] || ''; }
  const par = {};
  for (const [k, v] of Object.entries(liste)) par[k] = { k, h: hauteur[k], nom: v[0], zone: v[1], mat: v[2], etapes: v[3], piege: v[4], alt: v[5], muscles: muscles[k], temps: !!v[6], parts: tri[k][0].split(/ (?=[A-ZÉ])/), avec: tri[k][1].split(', '), poids: k in options ? !options[k].includes('s') : !['pont', 'gainage', 'chien', 'pompe', 'velo', 'marche'].includes(k), ...((options[k] || '').includes('c') ? { court: true } : {}) };

  const x = (k, series, reps, repos) => ({ k, nom: par[k].nom, series, reps, repos, ...(par[k].temps ? { temps: true } : {}) });
  /* Une semaine par objectif, que le responsable modifie comme il veut : quatre séances, pour deux, trois ou quatre jours (demande de HMG du 31/12/2026).
     On montre autant de séances que de jours choisis (`Seance.selon`). Muscle vient des séances de HMG, par groupes de muscles : pour deux ou trois jours, prendre
     les premières laisserait les jambes ou les épaules de côté, donc `courtes` a sa version à part. Un nom seul y désigne une séance de la semaine complète.
     Perte de gras et Force font travailler tout le corps à chaque fois : les deux premières séances suffisent déjà à une semaine complète.
     Repères : chaque muscle deux fois par semaine quand c'est possible, une dizaine de séries par semaine pour le muscle, 80 % du maximum pour la force (ACSM 2026) ;
     découpage ou tout le corps, même résultat à nombre de séries égal (méta-analyse de 2024) ; musculation et cardio ensemble pour perdre du gras (méta-analyse de 2025).
     Les numéros diffèrent d'un groupe à l'autre, et d'une version à l'autre quand la séance change : sinon, l'une cocherait l'autre. */
  const dit = (conseil, e) => ({ ...e, conseil }), velo = () => x('velo', 1, 300, 30), marche = () => x('marche', 1, 300, 30), fin = (k, s = 600) => dit('Va à un rythme où tu peux parler.', x(k, 1, s, 0));
  // les gestes à la barre : ce qu'il faut savoir la première fois, et par quoi commencer si c'est trop dur
  const RESERVE = 'Choisis un poids où il te reste 2 répétitions.', couche = (s, r, z) => dit('Commence par la barre seule, puis monte. Garde 2 répétitions en réserve et fais-toi assurer.', x('couche', s, r, z));
  const squat = (s, r, z) => dit('Première fois ? Apprends avec la barre seule, ou change pour le squat guidé. Garde 2 répétitions en réserve.', x('squatbarre', s, r, z));
  const traction = (s, r, z) => dit('Trop dur pour l’instant ? Change pour les tractions assistées ou le tirage vertical.', x('traction', s, r, z));
  const roumain = (s, r, z) => dit('Commence léger et garde le dos plat. Arrête la descente dès qu’il s’arrondit.', x('roumainbarre', s, r, z)), rowing = (s, r, z) => dit('Le dos fatigue ? Change pour le rowing haltère.', x('rowingbarre', s, r, z));
  const departs = {
    muscle: ['Garde toujours 2 répétitions en réserve et un geste propre. Quand toutes tes séries passent, monte un peu le poids la semaine d’après.', () => [
      { id: 'm1', titre: 'Pectoraux et triceps', exos: [velo(), couche(4, 6, 180), x('incline', 3, 8, 120), x('poulies', 3, 12, 90), x('cordenuque', 3, 12, 90), x('tricepscorde', 3, 12, 75), x('laterales', 3, 15, 60)] },
      { id: 'm2', titre: 'Dos et biceps', exos: [marche(), traction(4, 8, 150), rowing(3, 8, 150), x('tirageserre', 3, 10, 120), x('pullover', 3, 12, 90), x('curlbarre', 3, 10, 90), x('marteau', 3, 12, 60)] },
      { id: 'm3', titre: 'Jambes et abdos', exos: [velo(), squat(4, 6, 180), roumain(3, 8, 150), x('presse', 3, 10, 120), x('ischios', 3, 12, 90), x('extension', 3, 12, 90), x('mollets', 3, 12, 60), x('crunchmachine', 3, 12, 60)] },
      { id: 'm4', titre: 'Épaules et haut du corps', exos: [marche(), dit(RESERVE, x('epaules', 4, 8, 150)), x('tirage', 3, 10, 120), x('inclinebarre', 3, 8, 150), x('lateralepoulie', 4, 15, 60), x('oiseaumachine', 3, 15, 60), x('pupitre', 2, 12, 60), x('triceps', 2, 12, 60)] }], () => ({
      3: [{ id: 'm13', titre: 'Pectoraux, épaules et triceps', exos: [velo(), couche(4, 6, 180), x('incline', 3, 8, 120), x('epaules', 3, 8, 120), x('poulies', 3, 12, 90), x('laterales', 3, 15, 60), x('cordenuque', 3, 12, 75)] }, 'm2', 'm3'],
      2: [{ id: 'm12', titre: 'Cuisses, pectoraux et dos', exos: [velo(), squat(3, 8, 150), couche(4, 6, 180), rowing(3, 8, 150), x('laterales', 3, 15, 60), x('tricepscorde', 3, 12, 75), x('crunchmachine', 3, 12, 60)] },
        { id: 'm22', titre: 'Fessiers, dos et épaules', exos: [marche(), roumain(3, 8, 150), traction(4, 8, 150), x('incline', 3, 8, 120), x('presse', 3, 10, 120), x('epaules', 3, 8, 120), x('curlbarre', 3, 10, 75)] }] })],
    gras: ['On bouge tout le corps, puis 15 minutes de cardio tranquille. Marcher les autres jours aide aussi.', () => [
      { id: 'g1', titre: 'Jambes, dos et pectoraux, puis marche', exos: [velo(), x('presse', 3, 12, 60), x('tirage', 3, 12, 60), x('developpe', 3, 12, 60), x('pont', 2, 15, 45), x('gainage', 2, 30, 45), fin('marche', 900)] },
      { id: 'g2', titre: 'Fessiers, dos et épaules, puis vélo', exos: [marche(), x('thrust', 3, 12, 60), x('rowing', 3, 12, 60), x('epaulesmachine', 3, 12, 60), x('ischios', 2, 12, 60), x('deadbug', 2, 10, 45), fin('velo', 900)] },
      { id: 'g3', titre: 'Tout le corps, puis marche', exos: [velo(), x('squat', 3, 12, 60), x('pompe', 3, 10, 60), x('rowinghaltere', 3, 12, 60), x('fente', 2, 12, 60), x('crunch', 2, 15, 45), fin('marche', 900)] },
      { id: 'g4', titre: 'Tout le corps, puis elliptique', exos: [marche(), x('roumain', 3, 12, 60), x('tirageserre', 3, 12, 60), x('ecarte', 3, 12, 60), x('montee', 2, 12, 60), x('planchecote', 2, 20, 45), fin('elliptique', 900)] }]],
    force: ['Peu de répétitions, des poids lourds pour toi et de longs repos. Ajoute 2,5 kg quand toutes tes séries passent proprement.', () => [
      { id: 'f1', titre: 'Squat et développé couché', exos: [velo(), squat(4, 5, 180), couche(4, 5, 180), rowing(3, 8, 120), x('gainage', 3, 30, 45)] },
      { id: 'f2', titre: 'Soulevé de terre et développé militaire', exos: [marche(), dit('Première fois ? Apprends le geste très léger, dos plat. Arrête la série dès que le dos s’arrondit.', x('terre', 3, 5, 180)), dit(RESERVE, x('militaire', 4, 6, 150)), traction(3, 6, 150), x('deadbug', 3, 10, 45)] },
      { id: 'f3', titre: 'Presse et développé incliné', exos: [velo(), dit(RESERVE, x('presse', 4, 6, 150)), dit(RESERVE, x('inclinebarre', 4, 6, 150)), x('rowing', 3, 8, 120), x('ischios', 3, 8, 90), x('crunchmachine', 3, 12, 60)] },
      { id: 'f4', titre: 'Roumain et développé couché serré', exos: [marche(), roumain(4, 6, 150), dit(RESERVE, x('coucheserre', 4, 6, 150)), x('tirage', 3, 8, 120), x('fente', 3, 8, 90), x('planchecote', 2, 30, 45)] }]],
  };
  /* Un deuxième objectif ajoute un petit plus à chaque séance du groupe, sans changer le reste (demande de HMG du 28/12/2026). Un objectif principal et d'autres en soutien, comme chez Tonal.
     Gras : dix minutes de cardio à la fin. Force : le premier exercice avec poids en séries de 8, deux minutes de repos. Muscle : un exercice de plus : épaules, biceps ou triceps. */
  const cardioLong = e => e && par[e.k] && par[e.k].parts[0] === 'Cardio' && e.temps && e.reps >= 300 && e.series === 1;
  const completer = (seances, aussi) => seances.map((s, i) => {
    const exos = s.exos.slice(), long = exos.length > 1 && cardioLong(exos.at(-1));
    if (aussi === 'gras' && !long) { const l = i % 2 ? ['velo', 'marche'] : ['marche', 'velo']; exos.push(fin(l.find(k => !exos.some(e => e.k === k)) || l[0])); }
    if (aussi === 'force') { const n = exos.findIndex(e => par[e.k] && par[e.k].poids && !e.temps); if (n >= 0) exos[n] = { ...exos[n], reps: Math.min(8, exos[n].reps), repos: Math.max(120, exos[n].repos) }; }
    if (aussi === 'muscle') { const k = ['laterales', 'curl', 'triceps'].map((_, n, l) => l[(i + n) % 3]).find(k => !exos.some(e => e.k === k)); if (k) exos.splice(long ? -1 : exos.length, 0, x(k, 2, 12, 60)); }
    return { ...s, exos };
  });
  const depart = but => { const [mot, seances, courtes] = departs[but] || departs.muscle; return { mot, seances: seances(), ...(courtes ? { courtes: courtes() } : {}) }; };
  /* La recherche : chaque mot tapé doit se retrouver dans le nom, les muscles, le matériel ou les autres noms de l'exercice, sans tenir compte des accents. */
  const simple = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ');
  const AUSSI = { Quadriceps: 'cuisses jambes', Ischios: 'ischio jambiers cuisses jambes', Adducteurs: 'cuisses jambes', Mollets: 'jambes', 'Avant-bras': 'bras poignets', Dorsaux: 'dos grand dorsal', 'Haut du dos': 'rhomboïdes milieu du dos', Trapèzes: 'dos', Lombaires: 'bas du dos', Fessiers: 'fesses', Biceps: 'bras', Triceps: 'bras', Abdos: 'ventre abdominaux', Pectoraux: 'pecs poitrine', Cardio: 'échauffement' };   // comment on appelle aussi ces muscles
  const index = Object.fromEntries(Object.values(par).map(e => [e.k, ' ' + simple([e.nom, e.zone, e.mat, e.muscles, e.parts.join(' '), e.avec.join(' '), tri[e.k][2], ...e.parts.map(m => AUSSI[m] || '')].join(' '))]));
  // en premier, ceux dont c'est le nom ou le muscle principal : « triceps » montre l'extension à la corde avant le développé couché
  const premiers = Object.fromEntries(Object.values(par).map(e => [e.k, ' ' + simple([e.nom, e.parts[0], AUSSI[e.parts[0]] || ''].join(' '))])), loin = (e, mots) => mots.every(m => premiers[e.k].includes(' ' + m)) ? 0 : 1;
  const chercher = (q = '', muscle = '', avec = '') => { const mots = simple(q).split(/\s+/).filter(Boolean);
    return Object.values(par).filter(e => (!muscle || e.parts.includes(muscle)) && (!avec || e.avec.includes(avec)) && mots.every(m => index[e.k].includes(' ' + m)))
      .sort((a, b) => (muscle ? a.parts.indexOf(muscle) - b.parts.indexOf(muscle) : 0) || loin(a, mots) - loin(b, mots)); };
  // un exercice ajouté à la main prend les réglages de l'objectif, que la personne change ensuite comme elle veut
  const REGLAGES = { muscle: [3, 10, 75], gras: [3, 12, 60], force: [3, 8, 120] };
  const ajout = (k, but) => { const e = par[k], [series, reps, repos] = REGLAGES[but] || REGLAGES.muscle; return e.parts[0] === 'Cardio' && !e.court ? x(k, 1, 300, 30) : e.temps ? x(k, 3, 30, 45) : e.parts[0] === 'Abdos' ? x(k, 3, 10, 45) : x(k, series, reps, repos); };
  // le titre d'une séance qui n'en a pas : ses deux muscles principaux
  // il parle comme en salle : « Dos et biceps », « Jambes », pas la partie exacte
  const FAMILLE = { Quadriceps: 'Jambes', Ischios: 'Jambes', Adducteurs: 'Jambes', Mollets: 'Jambes', Dorsaux: 'Dos', 'Haut du dos': 'Dos', Trapèzes: 'Dos', Lombaires: 'Dos' };
  const titre = exos => { const n = {}; for (const e of exos) if (par[e.k] && par[e.k].parts[0] !== 'Cardio') { const m = FAMILLE[par[e.k].parts[0]] || par[e.k].parts[0]; n[m] = (n[m] || 0) + 1; }
    const l = Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 2); return l.length ? l[0] + (l[1] ? ' et ' + l[1].toLowerCase() : '') : exos.some(e => par[e.k]) ? 'Cardio' : 'Ma séance'; };
  return { par, liste: Object.values(par), image, neuf: x, depart, completer, chercher, ajout, titre, MUSCLES, MATERIEL };
})();
if (typeof module !== 'undefined') module.exports = EXOS;
