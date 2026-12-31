'use strict';
/* Les réponses toutes prêtes. Elles viennent des fiches d'exercices et de quelques règles simples : gratuit, immédiat, sans réseau et sans IA.
   Le membre les voit tout de suite ; le mentor les reçoit en proposition, qu'il envoie, modifie ou ignore.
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
    mots: () => [{ x: 'Une répétition, c’est le geste fait une fois. Une série, c’est plusieurs répétitions d’affilée. « 3 séries de 12 » : tu fais 12 fois le geste, tu te reposes, et tu recommences deux fois.' }],
    souffle: () => [{ x: 'Souffle pendant l’effort, quand tu pousses ou que tu tires, et inspire en revenant. L’important est de ne pas bloquer ta respiration.' }],
    monter: () => [{ x: 'Quand tu finis toutes tes séries et que tu pouvais encore en faire 2 proprement, monte d’un cran la fois d’après : le plus petit poids au-dessus. Si le geste se casse, redescends, ce n’est pas grave.' }],
    dur: () => [{ x: 'Baisse le poids d’un cran, ou fais moins de répétitions. Une série plus courte avec un geste propre compte autant. Repose-toi un peu plus longtemps si tu en as besoin.' }],
    rate: () => [{ x: 'Reprends là où l’appli te le propose. Rien n’est perdu, et pas besoin de rattraper.' }],
    deux: () => [{ x: 'Une séance par jour suffit : c’est pendant le repos que ton corps progresse. Garde l’autre pour un autre jour.' }],
    unefois: () => [{ x: 'Une fois par semaine, c’est déjà utile, surtout si tu tiens dans le temps. Si un jour tu peux en ajouter une deuxième, tu progresseras plus vite.' }],
    echauffement: () => [{ x: 'Ta séance commence par quelques minutes de vélo ou de marche : c’est ton échauffement. Fais aussi la première série de chaque exercice plus léger.' }],
    etirer: () => [{ x: 'Ce n’est pas obligé. Si ça te fait du bien, étire-toi doucement à la fin, sans forcer ni donner d’à-coups.' }],
    muscles: () => [{ x: 'Non, ça n’arrive pas par surprise : prendre beaucoup de muscle demande des années de travail exprès pour ça. Au début, tu te sens surtout plus solide.' }],
    pascourbatures: () => [{ x: 'Non, les courbatures ne disent pas si tu as bien travaillé. Elles viennent surtout avec la nouveauté, puis elles diminuent. Regarde plutôt tes poids.' }],
    motivation: () => [{ x: 'C’est normal d’avoir des jours sans. Donne-toi juste le droit d’y aller et de faire le premier exercice : souvent, le reste suit. Et écris dans ton groupe, d’autres y vont aussi.' }],
    ou: () => [{ x: 'La réponse s’affiche sur ton accueil et dans l’onglet Aide. Tant qu’il n’y a rien, personne n’a encore répondu.' }],
    historique: () => [{ x: 'Non, tu ne perds rien : tes séances, tes poids et tes questions te suivent quand tu changes d’objectif.' }],
    couper: () => [{ x: 'Oui. Touche la croix en haut, puis « Mettre en pause » : ta séance t’attend où tu en étais.' }],
    longueur: () => [{ x: 'Trois petites séances, si ta semaine le permet : tu répètes plus souvent les gestes et tu te fatigues moins à chaque fois. Deux, c’est très bien aussi.' }],
    essouffle: () => [{ x: 'Oui, c’est normal au début. Prends quinze secondes de repos en plus et respire pendant le geste. Si tu te sens mal ou que ça serre dans la poitrine, arrête-toi et préviens quelqu’un.' }],
    memepoids: () => [{ x: 'Garde le même poids pour les trois séries si tu y arrives proprement. Si la dernière est trop dure, baisse un peu : l’important est de finir avec un geste propre.' }],
    profondeur: e => e ? sujets.geste(e) : [],
    ventrerentre: () => [{ x: 'Serre légèrement les abdos, comme si quelqu’un allait te pousser, sans bloquer ta respiration. Ça protège ton dos.' }],
    annuler: () => [{ x: 'En haut de l’écran, touche « Machine prise ? » ou « Changer », puis « Précédent » : la série d’avant revient.' }],
    noter: () => [{ x: 'Une séance envoyée ne se modifie plus, et ce n’est pas grave. Note tes poids la prochaine fois : l’appli te les rappellera ensuite.' }],
    minuteur: () => [{ x: 'Oui, le repos continue de compter même si tu ouvres ta musique. Mais l’appli ne sonne que si elle est à l’écran : reviens dessus de temps en temps.' }],
    prive: () => [{ x: 'Non. Ton groupe voit que tu as fini une séance, jamais tes poids ni tes questions.' }],
    parhaltere: () => [{ x: 'Le nombre écrit sur un haltère, c’est le poids de cet haltère-là. Avec deux haltères de 6 kg, note 6 : c’est plus simple à retrouver la fois d’après.' }],
    unite: () => [{ x: 'En France, ce sont presque toujours des kilos. S’il est écrit « lb », ce sont des livres : divise par deux pour avoir à peu près les kilos.' }],
    attaches: () => [{ x: 'Oui, mets-les dès qu’il y a des disques sur la barre, une de chaque côté. Elles empêchent les disques de glisser.' }],
    cran: () => [{ x: 'Ne force pas : chaque machine a son système, souvent une goupille à tirer ou une poignée sur le côté. Demande à l’accueil de te le montrer une fois, à vide.' }],
    serviette: () => [{ x: 'Prends une serviette, elle est souvent obligatoire sur les machines, une bouteille d’eau et un cadenas pour le casier. Des chaussures plates et stables suffisent.' }],
    ranger: () => [{ x: 'Oui, on range toujours : les disques sur leur support, les haltères sur le rack, à leur numéro. Et un coup de serviette sur le siège.' }],
    partager: () => [{ x: 'Demande simplement : « Il te reste combien de séries ? On peut alterner ? ». Presque tout le monde dit oui, et chacun passe pendant le repos de l’autre.' }],
    regles: () => [{ x: 'Oui, si tu te sens bien. Prends plus léger, ou fais une séance plus courte si tu en as envie. Écoute-toi.' }],
    materiel: () => [{ x: 'Pas besoin pour commencer. Une serviette, une bouteille d’eau et des chaussures plates suffisent.' }],
    disques: () => [{ x: 'Mets le même disque de chaque côté, puis bloque avec les attaches. Pour enlever, retire un côté puis l’autre, petit à petit, sinon la barre bascule. La barre seule pèse déjà jusqu’à 20 kg : commence sans disque.' }],
    craque: () => [{ x: 'Un bruit sans douleur, c’est fréquent. Si ça fait mal, si ça gonfle ou si ça bloque, arrête l’exercice et montre-le à un médecin.' }],
    sante: () => [{ x: 'Demande d’abord à ton médecin ce que tu peux faire. Et si tu ne te sens pas bien pendant la séance, arrête-toi et préviens l’accueil.' }],
    fatigue: () => [{ x: 'Tu peux venir, mais plus léger et plus court. Si tu te sens vraiment vidé, repose-toi et reviens demain.' }],
    pasmanger: () => [{ x: 'Manger trop peu te fatigue et ne t’aide pas. Reprends des repas normaux, et ne t’entraîne pas le ventre vide. Parles-en à un médecin, ou à quelqu’un en qui tu as confiance.' }],
    chaquecote: () => [{ x: 'Compte un geste complet à chaque fois. Si tu travailles un bras ou une jambe après l’autre, fais le nombre indiqué de chaque côté.' }],
    barre: () => [{ x: 'Oui, compte-la. Une grande barre pèse le plus souvent 20 kg, les plus petites 10 ou 15 : c’est parfois écrit au bout. Ajoute ensuite les disques des deux côtés.' }],
    echec: () => [{ x: 'Non, garde une ou deux répétitions en réserve. Quand le geste se casse, la série est finie. Tu progresses quand même, et tu te blesses moins.' }],
    tremble: () => [{ x: 'C’est normal quand un muscle découvre un geste, et un côté est souvent moins sûr que l’autre. Prends un peu plus léger et va lentement.' }],
    suite: () => [{ x: 'Tu peux, mais un jour de repos entre deux séances, c’est mieux pour récupérer. Si tu viens quand même le lendemain, prends plus léger.' }],
    ordre: () => [{ x: 'Non, ce n’est pas grave. Garde seulement l’échauffement en premier, et fais les exercices les plus durs tant que tu es en forme.' }],
    moinsfort: () => [{ x: 'Ça arrive à tout le monde : le sommeil, le repas et la fatigue changent tout d’un jour à l’autre. Baisse un peu aujourd’hui, ça reviendra.' }],
    enplus: () => [{ x: 'Garde plutôt cette énergie pour la prochaine séance, ou monte un peu les poids la prochaine fois. Mieux vaut revenir trois fois que tout donner aujourd’hui.' }],
    cardio: () => [{ x: 'Oui, dix à vingt minutes tranquilles après la séance, c’est très bien. Garde un rythme où tu peux encore parler.' }],
    memes: () => [{ x: 'Oui, et c’est fait exprès : à force de répéter les mêmes gestes, tu les maîtrises mieux et tu peux soulever un peu plus lourd.' }],
    progres: () => [{ x: 'Regarde l’onglet Progrès : si tu soulèves un peu plus, ou la même chose plus facilement, tu progresses. Au début, ça se voit là bien avant le miroir.' }],
    video: () => [{ x: 'On ne peut pas envoyer de vidéo ici. Mets-toi de côté devant un miroir, compare avec le mouvement de l’appli, et écris ce que tu sens : on t’aide avec ça.' }],
    ventre: () => [{ x: 'On ne choisit pas l’endroit où le gras part : c’est tout le corps qui travaille. Le gainage de tes séances s’occupe déjà des abdos.' }],
    balance: () => [{ x: 'C’est fréquent au début : le corps garde un peu plus d’eau, et la balance bouge d’un jour à l’autre. Regarde plutôt comment tu te sens et ce que tu soulèves.' }],
    poids: e => e && !e.poids ? [{ x: `Pas besoin de poids pour ${min(e.nom)}. Fais le geste lentement et arrête-toi quand il n’est plus propre.`, e: e.k }]
      : [{ x: 'Commence très léger. Si à la fin de la série tu pouvais encore en faire 2 ou 3 proprement, c’est le bon poids. Si tu pouvais en faire 6 de plus, monte un peu. Si le geste se casse, descends.', e: e && e.k }],
    sens: e => e ? [{ x: `Prends plus léger et va deux fois plus lentement. ${e.etapes[1]} Le piège classique : ${min(e.piege)}`, e: e.k }] : [{ x: 'Prends plus léger, ralentis, et garde une seconde la position la plus dure. Dis-moi quel exercice tu fais et je t’explique mieux.' }],
    prise: e => e ? e.alt.map(k => E.par[k]).map(a => ({ x: `Tu peux remplacer par : ${min(a.nom)}, même nombre de séries. ${a.etapes[0]} ${a.etapes[1]}`, e: a.k })) : [{ x: 'Demande combien de séries il reste, ou passe à l’exercice suivant et reviens après. L’ordre n’est pas très important.' }],
    repos: () => [{ x: 'Entre 60 et 90 secondes suffisent pour la plupart des exercices. Sur les gros exercices de jambes, tu peux aller jusqu’à 2 minutes. Reprends quand tu as retrouvé ton souffle.' }],
    courbatures: () => [{ x: 'C’est normal au début, ça passe en deux ou trois jours. Tu peux bouger doucement et travailler une autre partie du corps. Si la douleur est vive, d’un seul côté ou dans une articulation, arrête et montre-la à un médecin.' }],
    frequence: () => [{ x: 'Trois séances par semaine, c’est très bien. Laisse un jour de repos entre deux quand tu peux. Si tu n’en fais qu’une cette semaine, c’est déjà gagné.' }],
    manger: () => [{ x: 'Pas besoin de régime ni de complément pour commencer. Mange normalement, avec une source de protéines à chaque repas (œufs, poisson, viande, yaourt, lentilles), et bois de l’eau. Pour un régime ou un problème de santé, demande à un médecin ou à un diététicien.' }],
    stress: () => [{ x: 'Tout le monde a commencé comme ça, et franchement les gens regardent surtout leur propre séance. Viens à une heure calme si tu peux, suis l’appli exercice par exercice, et écris ici si tu bloques. Tu as ta place.' }],
    resultat: () => [{ x: 'Les premières semaines, tu progresses surtout en force et en aisance. Pour voir un changement, compte plutôt deux ou trois mois réguliers. Note tes charges : c’est là que tu verras tes progrès en premier.' }],
    trouver: e => e ? [{ x: `Regarde l’image et cherche ${/^(Un|Rien)/.test(e.mat) ? 'un endroit libre' : 'la même forme'} dans la salle. Tu peux aussi la montrer à l’accueil : « où est-ce que je peux faire ${min(e.nom)} ? ». Sinon, remplace par ${min(E.par[e.alt[0]].nom)}.`, e: e.k }] : [],
    // ceux qui s'entraînent déjà, qui reviennent, qui viennent seuls ou de temps en temps
    stagner: () => [{ x: 'Ça arrive à tout le monde après quelques mois. Baisse d’un cran cette semaine, puis essaie de faire une répétition de plus à chaque séance avant de remettre du poids. Regarde aussi ton sommeil et tes repas : ils comptent autant.' }],
    series: () => [{ x: 'Trois séries bien faites suffisent pour progresser. Si tu t’entraînes déjà chaque semaine et que la dernière reste facile, ajoute une série, ou monte un peu le poids. Pas les deux en même temps.' }],
    souvent: () => [{ x: 'Oui, si tu récupères bien. Choisis tes jours dans ton profil : l’appli te donne une séance par jour choisi. Pour commencer, trois jours suffisent. Et garde au moins un jour de repos.' }],
    split: () => [{ x: 'Les deux marchent aussi bien, si tu fais autant de séries dans la semaine. Avec deux jours, travaille plutôt tout le corps à chaque fois. Si tu préfères ton découpage, tu peux le créer dans ton profil, avec « Construire ma séance » : une à sept séances par semaine.' }],
    lesien: () => [{ x: 'Oui. Dans ton profil, ouvre « Construire ma séance » : choisis tes exercices et demande l’avis d’un mentor. Dès qu’il a validé, tu la suis à la place des séances du groupe.' }],
    reprise: () => [{ x: 'Bon retour ! Commence plus léger qu’avant, sans chercher tes anciens poids, puis remonte un peu à chaque séance si c’est facile. Ton corps retrouve ses habitudes plus vite que la première fois.' }],
    irregulier: () => [{ x: 'Choisis un seul jour fixe, même pour une séance courte, et mets-le dans ton profil. Quand ce jour tient, ajoute le deuxième. Et dis à ton groupe quand tu y vas : c’est plus facile quand d’autres suivent.' }],
    seul: () => [{ x: 'Ton groupe fait les mêmes séances que toi. Écris-lui quel jour tu y vas, et si tu bloques à la salle, pose ta question ici : un mentor te répond.' }],
    pourqui: () => [{ x: 'Non, elle est pour tout le monde : ceux qui commencent, ceux qui reprennent et ceux qui s’entraînent depuis longtemps. Chacun met ses poids.' }],
    merci: () => [{ x: 'Avec plaisir. Tu as bien fait de demander, continue comme ça.' }],
  };
  const indices = [
    ['mal', /\b(mal (a(?! l aise)|au|aux|dans|quand|en (?!ce moment))|j ai mal(?! (dormi|partout|fait))|(fait|font|faisait|faisaient) mal|me lance|douleurs?|blessee?|coince|pince|tire dans|vertiges?|malaises?|tete qui tourne|evanoui(r|e)?|a respirer|respire mal|coeur (qui )?(s emballe|bat trop)|plus de souffle)\b|(serre|oppress\w*|appuie|brule|lance|point) .{0,14}poitrine/],
    ['pasmanger', /\b(mange (plus|presque|quasi(ment)?) ?(rien|le soir|le midi|le matin)?|mange rien|(saute|sauter) (des|les|mes|un|le) repas|a jeun depuis)\b/],
    ['courbatures', /(?<!pas |pas de |sans |pas eu de )courbature|mal partout/], ['craque', /\b(craque(nt)?|craquements?)\b/], ['sante', /asthm|enceinte|grossesse|diabet|hernie|cardiaque|epileps|\b(operee?|hypertension)\b/], ['fatigue', /\b(dors mal|mal dormi|pas dormi|dormi que|fatiguee?|crevee?)\b/],
    ['pourqui', /\b(que|seulement|juste) pour (les )?debutante?s?\b/], ['stagner', /\b(stagne(r|s)?|stagnation|plafonne(r|s)?|(avance|progresse|bouge) plus|bloquee? (a|au|aux|sur) .{0,25}(\d+ ?(kg|kilos?)|depuis))\b/], ['lesien', /\b(garder|suivre|faire|creer|avoir) (mon|ma|mes) (propres? )?(programme|split|routine|seance a moi)|(mon|mes) propres? (programme|seances?|routine)\b/],
    ['split', /\b(split|full ?body|half ?body|ppl|push pull)\b/], ['series', /\b(\d|deux|trois|quatre) series .{0,20}(assez|suffi\w*)|(ajouter|rajouter|faire|mettre) (une|des|\d|deux|quatre|cinq) (autres? )?series?\b(?! d un coup| d affilee| a la suite)|combien de series (par|je|il faut|faut)\b/], ['souvent', /\b(faire|venir|aller|entrainer|passer a) .{0,15}\b(4|quatre|5|cinq|6|six) (seances|jours|fois par)\b(?! (de suite|d affilee))/],
    ['reprise', /\b(reprends?|reprendre|recommence|reviens|revenir) .{0,30}(arret|pause|mois|semaines?|ans?|vacances)\b|\bpas (ete|venue?|alle|allee|entraine|entrainee)\b.{0,20} depuis\b|\barretee? (pendant|depuis)\b/], ['irregulier', /\b(pas (tres |trop |assez )?|ir)reguli(er|ere|erement)\b|\b(pour|a|de) tenir (dans|sur|le rythme|toute|longtemps)|j arrete (toujours|a chaque fois|au bout)\b/],
    ['seul', /\b(viens|vais|entraine|suis) (toute? )?seule? (a la salle|a chaque|la bas|pour)|\b(viens|vais|entraine) toute? seule?\b|connais personne\b/], ['chaquecote', /\b(par|chaque) (bras|jambe|cote)\b/], ['barre', /(poids de|pese) la barre|la barre (pese|compte)|compter? la barre/], ['echec', /plus soulever|a l echec|jusqu a (ce que|l echec)/], ['tremble', /\btrembl/],
    ['suite', /\bjours? (de suite|d affilee)\b/], ['ordre', /\b(desordre|dans l ordre|quel ordre)\b/], ['moinsfort', /\bmoins fort|(arrive|arrives) plus a (soulever|porter|faire)\b/], ['enplus', /\b(faire (plus|encore)|en faire plus|encore de l energie|(rajouter|ajouter) (un|une|des))\b/],
    ['cardio', /\bcardio\b|\b(velo|tapis|courir|marcher?) (apres|en plus|avant)\b/], ['memes', /\b(memes? (exos?|exercices?|seances?)|toujours pareil)\b/], ['progres', /\b(si je progresse|je progresse (vraiment|bien)|voir (mes|si) .*progr)/], ['video', /\b(envoyer?|poster?|montrer?) .*videos?\b|\bfilmer?\b/],
    ['ventre', /^(?!.*(combien|rentrer|contracter|serrer|gainer)).*\b(abdos?|ventre)\b/], ['balance', /\b(balance|(pris|prends|grossi) .*(kg|kilos?))\b/],
    ['mots', /\b(series?|repetitions?) (d un coup|d affilee|a la suite)\b|\b(c est quoi|c koi|ca veut dire quoi|comprends? pas|c est combien) .*\b(series?|repetitions?|reps?)\b/], ['souffle', /\b(respirer?|respiration|souffler?|inspirer?|expirer?)\b/],
    ['monter', /\b((?<!mis )facile(?! mais)|augmenter?|memes (poids|charges)|(monte|monter|passe|passer) (a combien|le poids|en poids|de poids|plus lourd))\b/], ['dur', /\b(trop (dur|lourd)|que \d+ au lieu de|(arrive|arrives|reussis?) pas a (la |les |le )?finir)\b/],
    ['deux', /\b(deux|2|plusieurs) seances .*\bjour\b/], ['unefois', /\bque (le|les) (lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|week ?end)|qu une (seule )?(fois|seance)\b/], ['rate', /\b(rate|ratee|loupe|loupee|manque|pas pu venir)\b/],
    ['echauffement', /\bechauff/], ['etirer', /\betire(r|ments?)?\b/], ['muscles', /\btrop (musclee?|de muscles?)\b/],
    ['pascourbatures', /pas (de |eu de )?courbature|sans courbature/], ['motivation', /\bmotiv|plus envie|la flemme|pas envie/], ['ou', /(ou est|est ou|elle est ou|vois pas|trouve pas) (la |ma |une )?reponse/], ['historique', /\bhistorique\b|perds? (tout|mes)|change d objectif/], ['couper', /couper (ma|la) seance|finir (ce soir|plus tard|demain)|mettre en pause/],
    ['longueur', /(petites?|courtes?|longues?) seances/], ['essouffle', /\bessouffle/], ['memepoids', /meme (poids|charge) (pour|a|sur) (les|chaque|toutes)|baisser (a chaque|entre les)/], ['profondeur', /jusqu ?ou\b|descendre (bas|jusqu)/], ['ventrerentre', /(rentrer|contracter|serrer|gainer) (le |mon |les )?(ventre|abdos)/],
    ['annuler', /\bannuler?\b|appuye (2|deux) fois|trompee? de (bouton|serie)/], ['noter', /oublie de (noter|mettre|rentrer)/], ['minuteur', /\b(chrono|minuteur)\b|(ferme|quitte) l appli/], ['prive', /(voient|voir|voit) (combien|mes poids|mes charges)/],
    ['parhaltere', /(chaque|par) main|chaque haltere|les deux halteres|un seul haltere/], ['unite', /\b(livres|lbs?|pounds?)\b/], ['attaches', /au bout de la barre|\b(attaches?|clips?|pinces|colliers?)\b/], ['cran', /\b(debloquer?|securite|goupille|cran)\b|descendre la poulie|monter la poulie/],
    ['serviette', /\b(serviette|cadenas|vestiaires?|casier|converse|baskets?|chaussures?)\b/], ['ranger', /\branger?s?\b|enlever les poids/], ['partager', /\b(tourner|alterner|partager)\b/], ['regles', /\bmes regles\b/],
    ['materiel', /\b(gants?|ceinture|sangles?)\b/], ['disques', /\bdisques?\b|poids sur la barre|charger la barre/], ['prise', /\b(prise|occupee?|quelqu un (est )?(dessus|deja)|remplacer?|a la place|alternative)\b/],
    ['trouver', /\b(trouve pas|c est ou|ou est|laquelle|quelle machine|ressemble pas)\b/],
    ['reglage', /\b(regle|regler|reglage|siege|hauteur|dossier)\b/], ['poids', /\b((quels?|quelles?|combien de|bons?|bonnes?) (poids|charges?|kilos?|kg)|(mets?|met|mettre|prends?|prend|prendre|commence) .{0,12}combien|combien (je|tu|on) (mets?|prends?)|trop leger)\b/],
    ['sens', /\b(sens pas|sens (plus|surtout) mes|sens rien|ressens|quel muscle|bon muscle)\b/], ['repos', /\b(repos|reposer?|entre les series|combien de temps (entre|j attends|je me pose))\b/],
    ['frequence', /\b(par semaine|combien de fois|tous les jours|jours de repos)\b/], ['manger', /\b(manger|mange|proteines?|whey|creatine|regime|seche|calories?)\b/],
    ['resultat', /\b(resultats?|combien de mois|quand je vais voir|progresse pas|maigrir|perdre)\b/], ['stress', /\b(peur|stress|honte|regardent?|ose pas|nul|gene|timide|ridicule)\b/],
    ['geste', /\b(comment (on|je|tu)? ?(fait|fais|faire)(?! pour (tenir|venir))|mouvement|geste|explique|comprends? pas|technique|bien fait|dos droit)\b/], ['merci', /\b(merci|super|top|parfait)\b/],
  ];
  const surnoms = { squat: ['squat'], presse: ['presse', 'leg press'], fente: ['fente'], roumain: ['roumain', 'rdl'], extension: ['extension de jambes', 'leg extension'], pont: ['pont'], thrust: ['hip thrust', 'hip-thrust', 'thrust'], ischios: ['leg curl', 'ischio', 'curl allonge', 'curl jambe'], tirage: ['tirage', 'lat pull'], rowing: ['rowing', 'tirage horizontal', 'tirage assis'],
    developpe: ['developpe assis', 'developpe', 'chest press', 'pec'], couche: ['developpe couche', 'bench', 'le dc', 'du dc', 'au dc'], incline: ['developpe incline', 'couche incline', 'banc incline', 'dc incline'], ecarte: ['ecarte a la machine', 'ecartes', 'butterfly', 'pec deck', 'papillon'], laterales: ['elevations laterales', 'elevation laterale', 'laterales', 'laterale'],
    pompe: ['pompe'], epaules: ['epaule'], curl: ['curl', 'biceps'], triceps: ['triceps'], gainage: ['gainage', 'planche'], velo: ['velo'], marche: ['tapis', 'marche'],
    terre: ['souleve de terre', 'deadlift', 'sdt'], traction: ['traction'], tractionassistee: ['traction assistee'], mollets: ['mollet'], abducteurs: ['abducteur'], adducteurs: ['adducteur'], smith: ['smith'], hack: ['hack'], bulgare: ['bulgare'], sumo: ['sumo'], lombaires: ['lombaire'], swing: ['swing', 'kettlebell'],
    facepull: ['face pull'], militaire: ['militaire'], oiseau: ['oiseau'], dips: ['dips'], marteau: ['marteau'], pupitre: ['pupitre'], crunch: ['crunch', 'abdos'], rameur: ['rameur'], elliptique: ['elliptique'], escalier: ['escalier'], course: ['courir'], corde: ['corde a sauter'], fermier: ['fermier'],
    tricepscorde: ['triceps a la corde', 'triceps corde', 'corde triceps', 'pushdown'], cordenuque: ['extension nuque', 'nuque a la corde'], coucheserre: ['couche serre', 'prise serree'], pompeserree: ['pompes serrees', 'pompe serree', 'pompes diamant', 'pompe diamant'],
    tiragelarge: ['tirage large', 'prise large'], supination: ['chin up', 'traction supination', 'tractions supination'], tbarre: ['t bar', 't-bar'], curlinverse: ['curl inverse', 'reverse curl'], zottman: ['zottman'], marteaucorde: ['marteau a la corde', 'marteau corde'], poignethalt: ['flexion des poignets', 'wrist curl'], extpoignet: ['extension des poignets'], rouleau: ['rouleau a poignet'], suspension: ['dead hang', 'suspension'] };
  for (const e of E.liste) if (!(surnoms[e.k] ||= []).includes(plat(e.nom))) surnoms[e.k].push(plat(e.nom));   // le nom entier marche toujours
  // l'exercice cité dans le texte : le surnom le plus long gagne
  const citer = t => { const p = plat(t); let k = null, n = 0; for (const [c, l] of Object.entries(surnoms)) for (const s of l) if (s.length > n && p.includes(s)) { k = c; n = s.length; } return k; };
  function proposer(texte, exo) {
    const p = plat(texte), vus = indices.filter(([, r]) => r.test(p)).map(([c]) => c),
      e = E.par[citer(texte)] || E.par[exo] || null;   // « je peux remplacer le squat ? » parle du squat, même si un autre exercice est ouvert
    for (const c of ['mal', 'pasmanger']) if (vus.includes(c)) return sujets[c]();   // une douleur, ou quelqu'un qui ne mange plus : jamais un autre conseil
    const l = vus.flatMap(c => sujets[c](e)); if (!l.length && e && citer(texte)) l.push(...sujets.geste(e), ...sujets.sens(e));   // rien de reconnu : mieux vaut se taire que répondre à côté
    const deja = new Set(); return l.filter(s => !deja.has(s.x) && deja.add(s.x)).slice(0, 3);
  }
  const douleur = t => indices[0][1].test(plat(t));
  const reponse = (c, exo) => sujets[c](E.par[exo] || null);
  return { rapides, proposer, reponse, douleur, STOP };
})();
if (typeof module !== 'undefined') module.exports = Aide;
