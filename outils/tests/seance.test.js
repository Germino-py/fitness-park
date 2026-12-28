'use strict';
// Les règles d'une séance en cours et les exercices de base. node --test serveur/tests/seance.test.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const S = require('../../js/seance.js');
const EXOS = vm.runInNewContext(['exercices-plus.js', 'exercices.js'].map(f => fs.readFileSync(path.join(__dirname, '../../js', f), 'utf8')).join(';') + ';EXOS');
const PLUS = require('../../js/exercices-plus.js');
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
test('chaque exercice a ses mouvements en 3D, ses consignes et des remplaçants qui existent', () => {
  const racine = path.join(__dirname, '../..'), sw = fs.readFileSync(path.join(racine, 'sw.js'), 'utf8'), fichier = u => u.split('?')[0];
  for (const e of EXOS.liste) {
    assert.ok(e.nom && e.zone && e.mat && e.piege && e.muscles && e.etapes.length >= 2, e.k);
    for (const a of e.alt) assert.ok(EXOS.par[a] && a !== e.k, `${e.k} vers ${a}`);
    for (const m of ['h', 'f']) {   // animée et fixe, assez légères pour la 4G
      const poids = sorte => fs.statSync(path.join(racine, fichier(EXOS.image(e.k, m, sorte)))).size;
      assert.ok(poids() < 1.1e6, `${e.k} ${m} ${poids()}`); for (const s of ['mini', 'pose']) assert.ok(poids(s) < 25e3, `${e.k} ${m} ${s}`);
      assert.ok(fs.readFileSync(path.join(racine, fichier(EXOS.image(e.k, m)))).includes('ANIM'), e.k);
    }
    if (!(e.k in PLUS)) assert.ok(new RegExp(`['\\s]${e.k}['\\s]`).test(sw), `${e.k} hors ligne`);
  }
  // la page et le mode hors ligne demandent la même version des images
  assert.ok(sw.includes(`gestes = '?${EXOS.image('squat', 'h').split('?')[1]}'`));
});
test('la recherche trouve un exercice par son petit nom, son muscle ou son matériel', () => {
  const ks = (...a) => EXOS.chercher(...a).map(e => e.k);
  assert.equal(EXOS.liste.length, new Set(EXOS.liste.map(e => e.nom)).size, 'deux exercices portent le même nom');
  for (const e of EXOS.liste) { assert.match(e.k, /^[a-z0-9]{1,16}$/); assert.ok(e.h > 0 && e.h <= 100, e.k); for (const p of e.parts) assert.ok(EXOS.MUSCLES.includes(p), e.k); for (const a of e.avec) assert.ok(EXOS.MATERIEL.includes(a), e.k); assert.ok(ks(e.nom).includes(e.k), e.nom); }
  for (const [q, k] of [['dc', 'couche'], ['mollets', 'mollets'], ['EPAULES', 'epaules'], ['abdos', 'crunch'], ['fesses', 'pont'], ['tractions', 'traction'], ['sdt', 'terre'], ['courir', 'course']]) assert.ok(ks(q).includes(k), q);
  assert.ok(ks('', 'Poitrine', 'Machine').every(k => EXOS.par[k].parts.includes('Poitrine') && EXOS.par[k].avec.includes('Machine'))); assert.equal(ks('zzz').length, 0);
  assert.equal(EXOS.ajout('corde', 'gras').reps, 30); assert.equal(EXOS.ajout('rameur', 'gras').reps, 300);
});
test('une semaine de départ par objectif, sans numéro de séance en commun', () => {
  const ids = [], zones = { jambes: ['squat', 'presse', 'fente', 'extension', 'roumain', 'ischios', 'thrust', 'pont'], dos: ['tirage', 'rowing'], pousser: ['couche', 'incline', 'developpe', 'ecarte', 'pompe', 'epaules', 'laterales'], ventre: ['gainage', 'chien'] };
  for (const but of ['muscle', 'gras', 'force']) {
    const d = EXOS.depart(but); assert.equal(d.seances.length, 3); assert.ok(d.mot);
    // une série de plus pour qui s'entraîne déjà : seulement les exercices avec poids, et la séance reste sous l'heure
    const poids = e => EXOS.par[e.k].poids, plus = S.renforcer(d.seances, poids);
    plus.forEach((x, i) => { assert.ok(S.minutes(x) > S.minutes(d.seances[i]) && S.minutes(x) <= 60, x.titre + ' ' + S.minutes(x)); x.exos.forEach((e, j) => { const a = d.seances[i].exos[j]; assert.equal(e.series, a.series + (poids(e) && a.series >= 3 ? 1 : 0)); assert.equal(e.k, a.k); }); });
    for (const x of d.seances) { ids.push(x.id); assert.ok(S.minutes(x) >= 25 && S.minutes(x) <= 45, x.titre + ' ' + S.minutes(x)); for (const e of x.exos) assert.ok(EXOS.par[e.k], e.k); assert.equal(new Set(x.exos.map(e => e.k)).size, x.exos.length); }
    // tout le corps : les jambes, le dos et les muscles qui poussent reviennent au moins deux jours sur trois
    const jours = z => d.seances.filter(x => x.exos.some(e => zones[z].includes(e.k))).length;
    for (const z of ['jambes', 'dos', 'pousser']) assert.ok(jours(z) >= 2, but + ' ' + z); assert.ok(jours('ventre') >= 1, but);
  }
  assert.equal(new Set(ids).size, 9); assert.equal(EXOS.depart().seances[0].id, 'm1');
});
test('chaque programme de départ suit son objectif', () => {
  const muscu = but => EXOS.depart(but).seances.flatMap(x => x.exos).filter(e => !['velo', 'marche', 'gainage', 'chien'].includes(e.k)), series = but => muscu(but).reduce((n, e) => n + e.series, 0);
  for (const but of ['muscle', 'gras', 'force']) for (const e of muscu(but)) assert.ok(e.reps >= 8 && e.reps <= 12, `${but} ${e.k}`);
  assert.ok(muscu('force').every(e => e.reps === 8 && e.repos >= 120)); assert.ok(muscu('gras').every(e => e.repos <= 60)); assert.ok(series('muscle') > series('gras') && series('muscle') > series('force'));
  for (const x of EXOS.depart('gras').seances) { const e = x.exos.at(-1); assert.ok(['marche', 'velo'].includes(e.k) && e.temps && e.reps === 600, x.titre); }
});
