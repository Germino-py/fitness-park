'use strict';
// Les règles d'une séance en cours et les exercices de base. node --test serveur/tests/seance.test.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const S = require('../../appli/js/seance.js');
const EXOS = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../appli/js/exercices.js'), 'utf8') + ';EXOS');
const s = () => ({ id: 's1', titre: 'Jambes', exos: [{ k: 'squat', nom: 'Squat', series: 2, reps: 10, repos: 60 }, { k: 'gainage', nom: 'Gainage', series: 1, reps: 20, repos: 0, temps: true }] });
test('série, repos, exercice suivant, fin', () => {
  const c = S.creer(s(), '2026-12-26', { squat: 8 }, 0); assert.equal(S.exo(c).kg, 8);
  S.serieFaite(c, 1000); assert.equal(c.phase, 'repos'); assert.equal(c.s, 2); assert.equal(S.reste(c, 31000), 30); S.plusDeRepos(c, 15); assert.equal(S.reste(c, 31000), 45);
  S.serieFaite(c, 1000); assert.equal(c.s, 2, 'un double appui pendant le repos ne compte pas');
  S.finRepos(c); S.serieFaite(c, 0); assert.equal(c.i, 1); assert.equal(c.phase, 'repos'); S.finRepos(c);
  S.chrono(c, 0); assert.equal(S.reste(c, 5000), 15); c.phase = 'serie'; S.serieFaite(c); assert.equal(c.phase, 'fin');
  assert.deepEqual(S.bilan(c), [{ k: 'squat', nom: 'Squat', s: 2, r: 10, kg: 8 }, { k: 'gainage', nom: 'Gainage', s: 1, r: 20 }]);
});
test('un exercice passé ne compte pas, un exercice commencé compte ses séries', () => {
  const c = S.creer(s(), '2026-12-26', {}, 0); S.sauter(c); assert.equal(c.i, 1); S.reculer(c); assert.equal(c.i, 0); S.serieFaite(c, 0); S.sauter(c); S.sauter(c);
  assert.equal(c.phase, 'fin'); assert.deepEqual(S.bilan(c), [{ k: 'squat', nom: 'Squat', s: 1, r: 10 }]);
});
test('machine prise : autre geste, même nombre de séries', () => {
  const c = S.creer(s(), '2026-12-26', { fente: 4 }, 0); S.remplacer(c, EXOS.neuf('fente', 3, 10, 60), { fente: 4 }); assert.equal(S.exo(c).k, 'fente'); assert.equal(S.exo(c).series, 2); assert.equal(S.exo(c).kg, 4);
});
test('chaque exercice a son geste, ses consignes et des remplaçants qui existent', () => {
  for (const e of EXOS.liste) {
    assert.ok(EXOS.gestes[e.k], e.k); assert.ok(e.nom && e.zone && e.mat && e.piege && e.etapes.length >= 2, e.k);
    for (const a of e.alt) assert.ok(EXOS.par[a] && a !== e.k, `${e.k} vers ${a}`);
    for (const t of [0, .25, .5, .99]) assert.ok(!/NaN|undefined/.test(EXOS.dessin(e.k, t)), e.k);
  }
});
test('une semaine de départ par objectif, sans numéro de séance en commun', () => {
  const ids = [];
  for (const but of ['bas', 'haut', 'tout']) {
    const d = EXOS.depart(but); assert.equal(d.seances.length, 3);
    for (const x of d.seances) { ids.push(x.id); assert.ok(S.minutes(x) >= 25 && S.minutes(x) <= 45, x.titre + ' ' + S.minutes(x)); for (const e of x.exos) assert.ok(EXOS.par[e.k], e.k); assert.equal(new Set(x.exos.map(e => e.k)).size, x.exos.length); }
  }
  assert.equal(new Set(ids).size, 9); assert.deepEqual(EXOS.depart().seances.map(x => x.id), EXOS.depart('tout').seances.map(x => x.id));
});
