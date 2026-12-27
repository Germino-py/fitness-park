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
