'use strict';
// Les règles d'une séance en cours et les exercices de base. node --test serveur/tests/seance.test.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const S = require('../../js/seance.js');
const EXOS = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../js/exercices.js'), 'utf8') + ';EXOS');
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
    assert.ok(new RegExp(`['\\s]${e.k}['\\s]`).test(sw), `${e.k} hors ligne`);
  }
  // la page et le mode hors ligne demandent la même version des images
  assert.ok(sw.includes(`gestes = '?${EXOS.image('squat', 'h').split('?')[1]}'`));
});
test('une semaine de départ par objectif, sans numéro de séance en commun', () => {
  const ids = [];
  for (const but of ['bas', 'haut', 'tout']) {
    const d = EXOS.depart(but); assert.equal(d.seances.length, 3);
    for (const x of d.seances) { ids.push(x.id); assert.ok(S.minutes(x) >= 25 && S.minutes(x) <= 45, x.titre + ' ' + S.minutes(x)); for (const e of x.exos) assert.ok(EXOS.par[e.k], e.k); assert.equal(new Set(x.exos.map(e => e.k)).size, x.exos.length); }
  }
  assert.equal(new Set(ids).size, 9); assert.deepEqual(EXOS.depart().seances.map(x => x.id), EXOS.depart('tout').seances.map(x => x.id));
});
test('l’objectif règle la séance sans changer ses exercices', () => {
  const cardio = k => EXOS.neuf(k, 1, 600, 30);
  for (const but of ['bas', 'haut', 'tout']) for (const x of EXOS.depart(but).seances) {
    const avant = JSON.stringify(x), force = S.regler(x, 'force', cardio), gras = S.regler(x, 'gras', cardio);
    assert.equal(S.regler(x, 'muscle', cardio), x); assert.equal(S.regler(x, null, cardio), x);
    assert.deepEqual([force.id, gras.id], [x.id, x.id]);
    // la force : mêmes exercices, mêmes séries, jamais moins de 8 répétitions, deux minutes de repos au moins sur les gros exercices
    assert.equal(force.regle, 'force', x.titre); assert.equal(force.exos.map(e => e.k + e.series).join(), x.exos.map(e => e.k + e.series).join());
    force.exos.forEach((e, i) => { const y = x.exos[i]; assert.ok(e.reps >= 8 && e.repos >= y.repos, e.k); if (e.reps !== y.reps) assert.ok(e.reps === 8 && e.repos >= 120 && !e.temps, e.k); });
    // le gras : la même séance, puis dix minutes de cardio qui n'y étaient pas déjà
    assert.equal(gras.exos.length, x.exos.length + 1); x.exos.forEach((e, i) => assert.equal(gras.exos[i], e));
    const fin = gras.exos.at(-1); assert.ok(['marche', 'velo'].includes(fin.k) && fin.temps && fin.reps === 600); assert.equal(new Set(gras.exos.map(e => e.k)).size, gras.exos.length);
    assert.equal(JSON.stringify(x), avant, 'le programme du groupe reste intact');
    for (const y of [force, gras]) assert.ok(S.minutes(y) <= 60, `${x.titre} ${S.minutes(y)}`);
  }
  const vide = { id: 'v', titre: 'Vide', exos: [] }; for (const c of ['force', 'gras']) assert.equal(S.regler(vide, c, cardio), vide);
  const libre = { id: 'l', titre: 'Libre', exos: [{ nom: 'Corde à sauter', series: 3, reps: 30, repos: 60, temps: true }] }; assert.equal(S.regler(libre, 'force', cardio), libre);
});
