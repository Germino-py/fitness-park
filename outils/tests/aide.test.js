'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const Aide = require('../../js/aide.js'), EXOS = require('../../js/exercices.js');
const un = (t, e) => Aide.proposer(t, e);

test('une douleur ne donne jamais autre chose que la consigne d’arrêt', () => {
  for (const t of ['J’ai mal', 'j’ai mal au dos', 'Mal au genou quand je descends, quel poids ?', 'grosse douleur à l’épaule', 'je me suis blessé', 'j’ai la tête qui tourne'])
    assert.deepEqual(un(t, 'squat'), [{ x: Aide.STOP }], t);
  assert.match(Aide.STOP, /15 ou le 112/);
});
test('la réponse suit l’exercice en cours, ou celui cité dans la phrase', () => {
  assert.equal(un('comment je règle la machine ?', 'presse')[0].e, 'presse');
  assert.equal(un('comment on fait le tirage horizontal ?')[0].e, 'rowing');
  assert.equal(un('je sens pas mes biceps au curl')[0].e, 'curl');
  assert.equal(un('explique le soulevé de terre')[0].e, 'terre');
  assert.equal(un('explique le soulevé de terre roumain')[0].e, 'roumain');
});
test('machine prise : seulement des exercices prévus pour la remplacer', () => {
  for (const e of EXOS.liste) assert.deepEqual(un('la machine est prise', e.k).map(p => p.e), e.alt);
});
test('sans rien reconnaître, on ne propose rien plutôt qu’une réponse à côté', () => { for (const t of ['', null, 'salut', 'vous êtes où samedi']) assert.deepEqual(un(t), []); });
test('chaque question rapide a une réponse courte pour chaque exercice', () => {
  for (const q of Aide.rapides) for (const e of EXOS.liste) { const l = Aide.reponse(q.c, e.k); assert.ok(l.length, q.c + ' ' + e.k); for (const p of l) { assert.ok(p.x.length <= 600 && !/undefined|null/.test(p.x)); if (p.e) assert.ok(EXOS.par[p.e]); } }
});

test('une douleur est reconnue, une simple question ne l’est pas', () => {
  for (const t of ['J’ai mal', 'j ai mal au genou', 'ça fait mal', 'une douleur dans le dos', 'Je n’arrive plus à respirer', 'j’ai failli m’évanouir', 'ça serre dans la poitrine', 'j’ai des vertiges']) assert.equal(Aide.douleur(t), true, t);
  for (const t of ['Quel poids je prends ?', 'La machine est prise', 'je suis mal à l’aise']) assert.equal(Aide.douleur(t), false, t);
});
test('les gestes les plus demandés sont reconnus par leur petit nom', () => {
  for (const [t, k] of [['comment on fait le DC ?', 'couche'], ['dc incliné je comprends pas', 'incline'], ['le butterfly je sens rien', 'ecarte'], ['élévation latérale quel poids ?', 'laterales'], ['leg curl je sens pas', 'ischios'], ['curl je sens pas', 'curl'], ['hip thrust comment faire', 'thrust'], ['pont comment faire', 'pont']]) assert.equal(un(t)[0].e, k, t);
});

/* Des phrases de débutants, écrites pour la simulation du 27/12/2026 : chacune avait une réponse à côté, ou aucune. */
test('une douleur est reconnue avec d’autres mots, et « je dors mal » n’en est pas une', () => {
  for (const t of ['Mes poignets font mal quand je pousse', 'ça me fait mal', 'mon genou me lance', 'j’ai le coude qui fait mal']) assert.equal(Aide.douleur(t), true, t);
  for (const t of ['au tirage la barre elle doit toucher ma poitrine ?', 'j’ai fini en 22 min, j’ai mal fait un truc ?', 'Je dors mal en ce moment, je fais quand même la séance ?', 'j’ai mal dormi', 'c’est normal d’avoir mal partout le lendemain ?', 'mon genou craque quand je descends']) assert.equal(Aide.douleur(t), false, t);
});
test('les questions de tous les jours ont une réponse sur le bon sujet', () => {
  for (const [t, e, r] of [
    ['C’est quoi une répétition ?', 'presse', /d’affilée/], ['c koi une serie', null, /d’affilée/], ['je dois respirer comment ?', 'developpe', /Souffle/], ['je souffle quand ?', 'squat', /Souffle/],
    ['c’est trop facile', 'presse', /monte/], ['Ça fait 3 semaines que j’ai les mêmes poids, c’est normal ?', null, /monte/], ['quand est-ce que j’augmente le poids ?', 'presse', /monte/], ['je dois monter à combien ?', 'tirage', /monte/],
    ['c’est trop dur j’arrive pas à finir', 'developpe', /Baisse/], ['je mets combien au début ?', 'presse', /très léger/], ['J’ai raté mercredi, je fais quoi ?', null, /où l’appli/], ['Je peux faire deux séances le même jour ?', null, /Une séance par jour/],
    ['je peux venir que le samedi, c’est grave ?', null, /Une fois par semaine/], ['je dois m’échauffer avant ?', null, /échauffement/], ['il faut s’étirer après ?', null, /étire/], ['c’est normal d’avoir mal partout le lendemain ?', null, /normal au début/],
    ['est-ce que je vais devenir trop musclée ?', null, /des années/], ['il me faut des gants ?', null, /Pas besoin/], ['comment on enlève les disques ?', 'couche', /un côté puis l’autre/], ['je sais pas mettre les poids sur la barre', 'couche', /un côté puis l’autre/],
    ['mon genou craque quand je descends, c’est grave ?', 'squat', /sans douleur/], ['je suis asthmatique', null, /médecin/], ['Je dors mal en ce moment, je fais quand même la séance ?', 'presse', /plus léger/], ['Je trouve pas la machine', 'tirage', /image/],
    // écrites par ChatGPT le même jour, sans connaître nos réponses
    ['les 12 repetition c’est par bras ou les deux ?', null, /chaque côté/], ['je compte le poids de la barre aussi ?', 'couche', /20 kg/], ['je dois aller jusqu’a ce que je puisse plus soulever ?', 'presse', /en réserve/], ['je peux venir 2 jours de suite ?', null, /jour de repos/],
    ['pourquoi aujourd’hui j’arrive plus a soulever comme lundi ?', 'presse', /d’un jour à l’autre/], ['on fait toujours les memes exos chaque semaine ?', null, /exprès/], ['je peux remplacer le squat j’aime vraiment pas', 'developpe', /presse à cuisses/],
    ['j’ai appuyé 2 fois sur serie faite comment j’annule ?', 'presse', /Précédent/], ['les trucs qu’on met au bout de la barre c’est obligatoire ?', 'couche', /disques/], ['quand c’est marqué 6kg c’est 6 dans chaque main ou 3 et 3 ?', 'curl', /note 6/], ['les gens du groupe ils peuvent voir combien je souleve ?', null, /jamais tes poids/],
    ['combien de temps pour perdre du ventre ?', null, /deux ou trois mois/]]) assert.match((un(t, e)[0] || { x: '(rien)' }).x, r, t);
});
test('quelqu’un qui ne mange plus n’a qu’une réponse, sans conseil pour maigrir', () => {
  for (const t of ['Je mange presque rien depuis lundi, c’est normal d’être fatiguée ?', 'je mange presque rien pour maigrir plus vite', 'je ne mange plus le soir']) { const l = un(t, 'presse'); assert.equal(l.length, 1, t); assert.match(l[0].x, /médecin/); }
});
test('un sujet inconnu pendant un exercice ne donne pas une réponse au hasard', () => assert.deepEqual(un('vous faites quoi samedi soir ?', 'presse'), []));

test('la dernière série de questions de débutants reçoit la bonne réponse, ou aucune', () => {
  const dit = (q, e = 'developpe') => (Aide.proposer(q, e)[0] || { x: '' }).x;
  assert.match(dit("si j'ai pas de courbatures ca veut dire que j'ai pas assez travaillé ?"), /^Non, les courbatures/);
  assert.match(dit("je peux couper ma seance en deux et finir ce soir ?"), /Mettre en pause/);
  assert.match(dit("si je change d'objectif je perd tout mon historique ?"), /^Non, tu ne perds rien/);
  assert.match(dit("au squat faut descendre jusqu'ou exactement ?"), /^Squat/);
  assert.match(dit("faut rentrer le ventre ou le contracter pendant l'exercice ?"), /^Serre légèrement/);
  assert.equal(dit("si j'y vais pas aux memes heures chaque semaine ca change quelque chose ?"), '');
});

/* L'appli est pour tout le monde (HMG, 28/12/2026) : ceux qui s'entraînent depuis un an, qui reprennent, qui viennent seuls ou de temps en temps. */
test('quelqu’un qui s’entraîne déjà, qui reprend ou qui vient seul reçoit une réponse pour lui', () => {
  for (const [t, r] of [
    ['Je stagne au développé couché depuis un mois, je fais quoi ?', /répétition de plus/], ['je suis bloqué à 60 kg au couché', /répétition de plus/], ['mes poids n’avancent plus... enfin ça avance plus', /répétition de plus/],
    ['Je fais du 80 kg au squat, 3 séries c’est assez ?', /Trois séries bien faites/], ['Je peux ajouter une série ?', /Trois séries bien faites/], ['Combien de séries par muscle par semaine ?', /Trois séries bien faites/],
    ['Je m’entraîne depuis un an, je peux faire 4 séances ?', /au moins un jour de repos/], ['Vaut mieux un split ou full body ?', /tout le corps à chaque fois/], ['Je peux garder mon programme à moi ?', /Construire ma séance/],
    ['Je reprends après 6 mois d’arrêt, je reprends mes anciens poids ?', /Bon retour/], ['J’ai pas été depuis 3 semaines je reprends où ?', /Bon retour/], ['Je suis pas régulier, comment je fais pour tenir ?', /un seul jour fixe/],
    ['Je viens tout seul et je connais personne', /Ton groupe/], ['L’appli c’est que pour les débutants ?', /tout le monde/], ['C’est trop facile pour moi, je connais déjà tout', /monte/]])
    assert.match((un(t, 'couche')[0] || { x: '(rien)' }).x, r, t);
});
test('ces réponses ne prennent pas la place d’une autre', () => {
  for (const [t, r] of [['je peux venir 4 jours de suite ?', /un jour de repos entre deux/], ['Je reprends après 3 mois d’arrêt à cause d’une hernie', /médecin/], ['J’ai raté 4 séances', /là où l’appli/], ['c’est quoi 3 séries de 12 ?', /d’affilée/]]) assert.match((un(t, 'couche')[0] || { x: '(rien)' }).x, r, t);
  assert.deepEqual(un('je reprends après une blessure', 'couche'), []);
});
test('se sentir seul, sans parler de la salle, ne reçoit aucune réponse toute prête', () => { for (const t of ['je me sens seul', 'je me sens tout seul en ce moment', 'je suis seule']) assert.deepEqual(un(t, 'couche'), [], t); });
test('aucune réponse ne parle de l’appli comme d’une appli pour débutants', () => { const s = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../js/aide.js'), 'utf8'); assert.doesNotMatch(s.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''), /débutant/); });
