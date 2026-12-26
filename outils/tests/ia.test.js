'use strict';
// Le tri de ce que l'IA rend, sans réseau : serveur/ia/tri.mjs
const test = require('node:test'), assert = require('node:assert/strict');
const EXOS = require('../../js/exercices.js');
const tri = import('../../serveur/ia/tri.mjs');
const q = (id, plus = {}) => ({ id, question: true, ...plus }), r = (id, plus = {}) => ({ id, gravite: 0, motif: '', reponse: '', exo: 'aucun', ...plus });

test('l’IA connaît exactement les fiches de l’appli', async () => {
  const { FICHES } = await tri; assert.deepEqual(FICHES, Object.fromEntries(Object.values(EXOS.par).map(e => [e.k, e.nom])));
});
test('une réponse seulement pour une question, une alerte seulement au-dessus de 0', async () => {
  const { trier } = await tri;
  assert.deepEqual(trier([q(1), q(2, { question: false }), q(3)], [r(1, { reponse: ' Commence léger. ', exo: 'squat' }), r(2, { reponse: 'Bravo', gravite: 2, motif: 'Insulte' }), r(3, { gravite: 3 })]),
    { ids: [1, 2, 3], alertes: [{ id: 2, gravite: 2, motif: 'Insulte' }, { id: 3, gravite: 3, motif: 'À vérifier' }], reponses: [{ id: 1, texte: 'Commence léger.', exo: 'squat' }] });
});
test('un message inconnu, en double ou oublié ne compte pas comme lu', async () => {
  const { trier } = await tri;
  assert.deepEqual(trier([q(1), q(2)], [r(1), r(1, { gravite: 3 }), r(99, { gravite: 3 })]), { ids: [1], alertes: [], reponses: [] });
  for (const x of [null, 'texte', {}, [null]]) assert.deepEqual(trier([q(1)], x).ids, []);
});
test('ni lien ni numéro dans une réponse, sauf les secours', async () => {
  const { trier } = await tri, garde = t => trier([q(1)], [r(1, { reponse: t })]).reponses.length;
  for (const t of ['Va sur https://exemple.test', 'Écris à a@b.fr', 'Appelle le 06 12 34 56 78', 'Regarde exemple.com']) assert.equal(garde(t), 0, t);
  for (const t of ['Appelle le 15 ou le 112.', 'Appelle le 3114, jour et nuit.', 'Fais 3 séries de 10, puis 60 secondes de repos.', 'Prends 2,5 kilos.']) assert.equal(garde(t), 1, t);
});
