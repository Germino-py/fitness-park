'use strict';
/* Les réponses toutes prêtes. Elles viennent des fiches d'exercices et de quelques règles simples : gratuit, immédiat, sans réseau et sans IA.
   Le débutant les voit tout de suite ; l'assistant les reçoit en proposition, qu'il envoie, modifie ou ignore.
   Une proposition = { x: le texte, e: la clé de l'exercice à montrer, ou rien }. */
const Aide = (() => {
  const E = typeof EXOS !== 'undefined' ? EXOS : require('./exercices.js');
  const plat = t => String(t || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ');
  const STOP = 'Arrête cet exercice tout de suite. Si tu as mal à la poitrine, du mal à respirer ou l’impression de t’évanouir, préviens quelqu’un à l’accueil et appelle le 15 ou le 112. Si la douleur reste après la séance, montre-la à un médecin ou à un kiné.';
  const min = t => t.charAt(0).toLowerCase() + t.slice(1);

  // les questions en un geste, pendant l'exercice
  const rapides = [
    { c: 'geste', t: 'Je ne comprends pas le mouvement' }, { c: 'reglage', t: 'Comment je règle la machine ?' }, { c: 'poids', t: 'Quel poids je prends ?' },
    { c: 'sens', t: 'Je ne sens pas le bon muscle' }, { c: 'prise', t: 'La machine est prise' }, { c: 'stress', t: 'J’ai peur du regard des autres' }, { c: 'mal', t: 'J’ai mal' }];

  // ce qu'on répond, par sujet ; e = la fiche de l'exercice dont on parle, si on la connaît
  const sujets = {
    mal: () => [{ x: STOP }],
    geste: e => e ? [{ x: `${e.nom} : ${e.etapes.join(' ')} À éviter : ${min(e.piege)}`, e: e.k }] : [],
    reglage: e => e ? [{ x: `Pour ${min(e.nom)} : ${min(e.etapes[0])} Fais une première série presque à vide pour vérifier que c’est confortable. Si tu ne trouves pas le réglage, demande à l’accueil, ils ont l’habitude.`, e: e.k }]
      : [{ x: 'La plupart des machines ont un dessin et une tige ou un bouton de réglage sur le côté. Règle-la pour que l’articulation qui bouge soit en face de l’axe de la machine, puis teste presque à vide.' }],
    poids: e => e && !e.poids ? [{ x: `Pas besoin de poids pour ${min(e.nom)}. Fais le geste lentement et arrête-toi quand il n’est plus propre.`, e: e.k }]
      : [{ x: 'Commence très léger. Si à la fin de la série tu pouvais encore en faire 2 ou 3 proprement, c’est le bon poids. Si tu pouvais en faire 6 de plus, monte un peu. Si le geste se casse, descends.', e: e && e.k }],
    sens: e => e ? [{ x: `Prends plus léger et va deux fois plus lentement. ${e.etapes[1]} Le piège classique : ${min(e.piege)}`, e: e.k }] : [{ x: 'Prends plus léger, ralentis, et garde une seconde la position la plus dure. Dis-moi quel exercice tu fais et je t’explique mieux.' }],
    prise: e => e ? e.alt.map(k => E.par[k]).map(a => ({ x: `Tu peux remplacer par : ${min(a.nom)}, même nombre de séries. ${a.etapes[0]} ${a.etapes[1]}`, e: a.k })) : [{ x: 'Demande combien de séries il reste, ou passe à l’exercice suivant et reviens après. L’ordre n’est pas très important.' }],
    repos: () => [{ x: 'Entre 60 et 90 secondes suffisent pour la plupart des exercices. Sur les gros exercices de jambes, tu peux aller jusqu’à 2 minutes. Reprends quand tu as retrouvé ton souffle.' }],
    courbatures: () => [{ x: 'C’est normal au début, ça passe en deux ou trois jours. Tu peux bouger doucement et travailler une autre partie du corps. Si la douleur est vive, d’un seul côté ou dans une articulation, arrête et montre-la à un médecin.' }],
    frequence: () => [{ x: 'Trois séances par semaine, c’est très bien pour débuter. Laisse un jour de repos entre deux quand tu peux. Si tu n’en fais qu’une cette semaine, c’est déjà gagné.' }],
    manger: () => [{ x: 'Pas besoin de régime ni de complément pour commencer. Mange normalement, avec une source de protéines à chaque repas (œufs, poisson, viande, yaourt, lentilles), et bois de l’eau. Pour un régime ou un problème de santé, demande à un médecin ou à un diététicien.' }],
    stress: () => [{ x: 'Tout le monde a commencé comme ça, et franchement les gens regardent surtout leur propre séance. Viens à une heure calme si tu peux, suis l’appli exercice par exercice, et écris ici si tu bloques. Tu as ta place.' }],
    resultat: () => [{ x: 'Les premières semaines, tu progresses surtout en force et en aisance. Pour voir un changement, compte plutôt deux ou trois mois réguliers. Note tes charges : c’est là que tu verras tes progrès en premier.' }],
    trouver: e => e ? [{ x: `Cherche ce matériel : ${min(e.mat)}. Si tu ne le trouves pas, demande à l’accueil « où est-ce que je peux faire ${min(e.nom)} ? ». Sinon tu peux le remplacer par ${min(E.par[e.alt[0]].nom)}.`, e: e.k }] : [],
    merci: () => [{ x: 'Avec plaisir. Tu as bien fait de demander, continue comme ça.' }],
  };
  const indices = [
    ['mal', /\b(mal (a(?! l aise)|au|aux|dans|quand|en)|j ai mal|ca fait mal|douleurs?|blessee?|coince|pince|tire dans|vertiges?|malaises?|tete qui tourne|evanoui(r|e)?|a respirer|respire mal|poitrine|coeur (qui )?(s emballe|bat trop)|plus de souffle)\b/],
    ['courbatures', /courbature/], ['prise', /\b(prise|occupee?|quelqu un (est )?(dessus|deja)|remplacer?|a la place|alternative)\b/],
    ['trouver', /\b(trouve pas|c est ou|ou est|laquelle|quelle machine)\b/],
    ['reglage', /\b(regle|regler|reglage|siege|hauteur|dossier)\b/], ['poids', /\b(poids|kilos?|kg|charge|lourd|leger)\b/],
    ['sens', /\b(sens pas|sens rien|ressens|quel muscle|bon muscle)\b/], ['repos', /\b(repos|entre les series|combien de temps)\b/],
    ['frequence', /\b(par semaine|combien de fois|tous les jours|jours de repos)\b/], ['manger', /\b(manger|mange|proteines?|whey|creatine|regime|seche|calories?)\b/],
    ['resultat', /\b(resultats?|combien de mois|quand je vais voir|progresse pas|maigrir|perdre)\b/], ['stress', /\b(peur|stress|honte|regardent?|ose pas|nul|gene|timide|ridicule)\b/],
    ['geste', /\b(comment (on|je|tu)? ?(fait|fais|faire)|mouvement|geste|explique|comprends? pas|technique|bien fait|dos droit)\b/], ['merci', /\b(merci|super|top|parfait)\b/],
  ];
  const surnoms = { squat: ['squat'], presse: ['presse', 'leg press'], fente: ['fente'], roumain: ['roumain', 'rdl'], extension: ['extension de jambes', 'leg extension'], pont: ['pont'], thrust: ['hip thrust', 'hip-thrust', 'thrust'], ischios: ['leg curl', 'ischio', 'curl allonge', 'curl jambe'], tirage: ['tirage', 'lat pull'], rowing: ['rowing', 'tirage horizontal', 'tirage assis'],
    developpe: ['developpe assis', 'developpe', 'chest press', 'pec'], couche: ['developpe couche', 'bench', 'le dc', 'du dc', 'au dc'], incline: ['developpe incline', 'couche incline', 'banc incline', 'dc incline'], ecarte: ['ecarte a la machine', 'ecartes', 'butterfly', 'pec deck', 'papillon'], laterales: ['elevations laterales', 'elevation laterale', 'laterales', 'laterale'],
    pompe: ['pompe'], epaules: ['epaule'], curl: ['curl', 'biceps'], triceps: ['triceps'], gainage: ['gainage', 'planche'], velo: ['velo'], marche: ['tapis', 'marche'],
    terre: ['souleve de terre', 'deadlift', 'sdt'], traction: ['traction'], tractionassistee: ['traction assistee'], mollets: ['mollet'], abducteurs: ['abducteur'], adducteurs: ['adducteur'], smith: ['smith'], hack: ['hack'], bulgare: ['bulgare'], sumo: ['sumo'], lombaires: ['lombaire'], swing: ['swing', 'kettlebell'],
    facepull: ['face pull'], militaire: ['militaire'], oiseau: ['oiseau'], dips: ['dips'], marteau: ['marteau'], pupitre: ['pupitre'], crunch: ['crunch', 'abdos'], rameur: ['rameur'], elliptique: ['elliptique'], escalier: ['escalier'], course: ['courir'], corde: ['corde a sauter'], fermier: ['fermier'] };
  for (const e of E.liste) if (!(surnoms[e.k] ||= []).includes(plat(e.nom))) surnoms[e.k].push(plat(e.nom));   // le nom entier marche toujours
  // l'exercice cité dans le texte : le surnom le plus long gagne
  const citer = t => { const p = plat(t); let k = null, n = 0; for (const [c, l] of Object.entries(surnoms)) for (const s of l) if (s.length > n && p.includes(s)) { k = c; n = s.length; } return k; };
  function proposer(texte, exo) {
    const p = plat(texte), e = E.par[exo] || E.par[citer(texte)] || null, vus = indices.filter(([, r]) => r.test(p)).map(([c]) => c);
    if (vus.includes('mal')) return sujets.mal();                       // une douleur : jamais un autre conseil
    const l = vus.flatMap(c => sujets[c](e)); if (!l.length && e) l.push(...sujets.geste(e), ...sujets.sens(e));
    const deja = new Set(); return l.filter(s => !deja.has(s.x) && deja.add(s.x)).slice(0, 3);
  }
  const douleur = t => indices[0][1].test(plat(t));
  const reponse = (c, exo) => sujets[c](E.par[exo] || null);
  return { rapides, proposer, reponse, douleur, STOP };
})();
if (typeof module !== 'undefined') module.exports = Aide;
