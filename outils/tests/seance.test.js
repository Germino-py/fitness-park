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
  assert.ok(ks('', 'Pectoraux', 'Machine').every(k => EXOS.par[k].parts.includes('Pectoraux') && EXOS.par[k].avec.includes('Machine'))); assert.equal(ks('zzz').length, 0);
  // demande de HMG du 31/12/2026 : biceps, triceps et abdos à la place de bras et ventre, et des triceps à la corde. Les mots d'avant trouvent encore les exercices
  assert.ok(!EXOS.MUSCLES.includes('Bras') && !EXOS.MUSCLES.includes('Ventre')); for (const e of EXOS.liste) { assert.doesNotMatch(e.zone, /^(Bras|Ventre)/, e.k); assert.doesNotMatch(e.muscles, /ventre|(?<!avant-)bras/, e.k); assert.ok(!(e.parts.includes('Biceps') && e.parts.includes('Triceps')), e.k); }
  // même jour : le bas du corps est séparé, et les avant-bras ont leurs exercices. « Jambes » et « avant bras » trouvent toujours
  assert.ok(!EXOS.MUSCLES.includes('Jambes')); for (const [m, k] of [['Quadriceps', 'squat'], ['Ischios', 'ischios'], ['Mollets', 'mollets'], ['Adducteurs', 'adducteurs'], ['Avant-bras', 'curlinverse']]) assert.ok(EXOS.par[k].parts.includes(m) && ks('', m).includes(k), m);
  for (const k of ['squat', 'ischios', 'mollets', 'adducteurs']) assert.ok(ks('jambes').includes(k), k); for (const q of ['avant-bras', 'avant bras', 'poignets']) assert.ok(ks(q).length >= 10, q); assert.ok(ks('', 'Avant-bras').length >= 14);
  // le dos aussi : chaque partie a ses exercices, et le tirage large ne compte pas comme le tirage serré
  assert.ok(!EXOS.MUSCLES.includes('Dos')); for (const m of ['Dorsaux', 'Haut du dos', 'Trapèzes', 'Lombaires']) { assert.ok(ks('', m).filter(k => EXOS.par[k].parts[0] === m).length >= 3, m); assert.ok(ks('dos').includes(ks('', m)[0]), m); }
  assert.deepEqual([...EXOS.par.tiragelarge.parts], ['Dorsaux', 'Haut du dos']); assert.deepEqual([...EXOS.par.tirageserre.parts], ['Dorsaux', 'Biceps']);
  assert.equal(EXOS.titre([{ k: 'tirage' }, { k: 'rowing' }, { k: 'curl' }]), 'Dos et biceps'); assert.equal(EXOS.titre([{ k: 'squat' }, { k: 'ischios' }]), 'Jambes');
  assert.deepEqual([...ks('triceps corde')].sort(), ['cordenuque', 'cordeunbras', 'tricepscorde']); for (const m of ['Biceps', 'Triceps', 'Abdos']) { assert.ok(ks('', m).length >= 10, m); assert.equal(EXOS.par[ks(m)[0]].parts[0], m); }
  assert.ok(ks('ventre').includes('crunch') && ks('bras').includes('curl') && ks('bras').includes('triceps')); assert.equal(EXOS.titre([{ k: 'curl' }, { k: 'triceps' }]), 'Biceps et triceps');
  assert.equal(EXOS.ajout('corde', 'gras').reps, 30); assert.equal(EXOS.ajout('rameur', 'gras').reps, 300);
});
const JOURS = [1, 2, 3, 4], semaines = but => JOURS.map(j => S.selon(EXOS.depart(but), j).seances), series = (l, zone) => l.flatMap(x => x.exos).reduce((n, e) => n + (EXOS.par[e.k].parts.some(m => zone === 'Jambes' ? ['Quadriceps', 'Ischios', 'Adducteurs', 'Mollets'].includes(m) : zone === 'Dos' ? ['Dorsaux', 'Haut du dos'].includes(m) : m === zone) ? e.series : 0), 0);
test('une semaine par objectif, pour un à quatre jours, sans numéro de séance en commun', () => {
  const ids = new Map();
  for (const but of ['muscle', 'gras', 'force']) {
    const d = EXOS.depart(but); assert.equal(d.seances.length, 4); assert.ok(d.mot && d.mot.length <= 300);
    // une séance par jour choisi, et chacune tient dans l'heure
    semaines(but).forEach((l, i) => { assert.equal(l.length, i + 1, but); assert.equal(new Set(l.map(x => x.id)).size, l.length); });
    const toutes = [...new Set(semaines(but).flat())], poids = e => EXOS.par[e.k].poids;
    for (const x of toutes) { assert.ok(!ids.has(x.id) || ids.get(x.id) === x.titre, x.id); ids.set(x.id, x.titre); assert.match(x.id, /^[a-z0-9]{1,15}$/); assert.ok(x.titre.length <= 60);
      assert.ok(S.minutes(x) >= 40 && S.minutes(x) <= 65, x.titre + ' ' + S.minutes(x)); assert.equal(new Set(x.exos.map(e => e.k)).size, x.exos.length); assert.equal(EXOS.par[x.exos[0].k].parts[0], 'Cardio', 'on s’échauffe d’abord');
      for (const e of x.exos) { assert.ok(EXOS.par[e.k], e.k); assert.ok(!e.conseil || e.conseil.length <= 140, e.k); }
      // une série de moins pour qui commence ou reprend : la séance raccourcit, les exercices restent
      const [y] = S.regler([x], () => true, -1); assert.ok(S.minutes(y) <= 50 && S.minutes(y) < S.minutes(x), x.titre); y.exos.forEach((e, j) => { assert.equal(e.k, x.exos[j].k); assert.ok(e.series >= Math.min(2, x.exos[j].series)); });
      // une de plus après un an, seulement si la séance n'est pas déjà longue
      if (S.minutes(x) < S.LONGUE) assert.ok(S.minutes(S.regler([x], poids, 1)[0]) <= 60, x.titre); }
    // dès deux jours, les jambes, le dos et les muscles qui poussent sont tous là
    for (const l of semaines(but).slice(1)) for (const z of ['Jambes', 'Fessiers', 'Dos', 'Pectoraux', 'Épaules', 'Triceps', 'Biceps', 'Abdos']) assert.ok(series(l, z) >= 3, `${but} ${l.length} jours ${z}`);
    // un deuxième objectif ajoute son petit plus, une seule fois, et le reste de la séance ne bouge pas
    for (const plus of ['muscle', 'gras', 'force'].filter(p => p !== but)) EXOS.completer(d.seances, plus).forEach((x, i) => { const a = d.seances[i], long = l => l.at(-1).reps >= 600 && EXOS.par[l.at(-1).k].parts[0] === 'Cardio'; assert.equal(new Set(x.exos.map(e => e.k)).size, x.exos.length, x.titre);
      if (plus === 'gras') { assert.ok(long(x.exos)); assert.deepEqual(x.exos.slice(0, a.exos.length), a.exos); }
      if (plus === 'muscle') { assert.equal(x.exos.length, a.exos.length + 1); assert.equal(long(x.exos), long(a.exos)); assert.deepEqual(x.exos.filter(e => a.exos.some(y => y.k === e.k)), a.exos); }
      if (plus === 'force') { assert.equal(x.exos.length, a.exos.length); const n = x.exos.findIndex(e => EXOS.par[e.k].poids && !e.temps); assert.ok(x.exos[n].reps <= 8 && x.exos[n].repos >= 120); } });
    assert.deepEqual(S.regler([{ exos: [{ k: 'squat', series: 5 }, { k: 'curl', series: 2 }] }], poids, 1)[0].exos.map(e => e.series), [5, 2]);
  }
  assert.equal(EXOS.depart().seances[0].id, 'm1');
});
test('chaque programme de départ suit son objectif', () => {
  const muscu = but => semaines(but).flat().flatMap(x => x.exos).filter(e => EXOS.par[e.k].poids && EXOS.par[e.k].parts[0] !== 'Cardio');
  // muscle : une dizaine de séries par semaine pour les grands muscles, dès trois jours
  for (const l of semaines('muscle').slice(2)) for (const z of ['Pectoraux', 'Dos', 'Jambes']) assert.ok(series(l, z) >= 10, `${l.length} jours ${z}`);
  // force : le premier exercice est lourd, avec au moins deux minutes et demie de repos
  for (const x of EXOS.depart('force').seances) { const e = x.exos[1]; assert.ok(e.reps <= 6 && e.repos >= 150 && EXOS.par[e.k].poids, x.titre); }
  assert.ok(muscu('gras').every(e => e.reps >= 10 && e.repos <= 60));
  for (const x of EXOS.depart('gras').seances) { const e = x.exos.at(-1); assert.ok(EXOS.par[e.k].parts[0] === 'Cardio' && e.temps && e.reps === 900, x.titre); }
});
test('autant de séances que de jours choisis', () => {
  const x = id => ({ id, titre: id, exos: [{ k: 'squat', series: 3, reps: 10, repos: 60 }] }), vide = id => ({ id, titre: '', exos: [] }), ids = (d, j) => S.selon(d, j).seances.map(s => s.id).join(' ');
  const d = { mot: 'ok', seances: ['a', 'b', 'c', 'd'].map(x) };
  assert.equal(S.selon(d, 4), d); assert.equal(S.selon(d, 7), d); assert.equal(S.selon(d), d); assert.equal(ids(d, 3), 'a b c'); assert.equal(ids(d, 1), 'a'); assert.equal(S.selon(d, 2).mot, 'ok');
  // une version à part : ses séances, et celles de la semaine complète citées par leur nom
  const e = { ...d, courtes: { 3: [x('z'), 'b', 'c'], 2: [x('y1'), x('y2')] } };
  assert.equal(ids(e, 3), 'z b c'); assert.equal(ids(e, 2), 'y1 y2'); assert.equal(ids(e, 1), 'y1'); assert.equal(ids(e, 4), 'a b c d'); assert.equal(S.selon(e, 3).seances[1], d.seances[1]);
  // rien ne casse si elle cite une séance supprimée, si elle est vide ou mal faite
  assert.equal(ids({ ...d, courtes: { 2: ['parti', 'b'] } }, 2), 'b'); assert.equal(ids({ ...d, courtes: { 2: [vide('v')] } }, 2), 'a b'); assert.equal(ids({ ...d, courtes: { 2: 'non' } }, 2), 'a b'); assert.equal(ids({ ...d, courtes: { 2: [null, 4, {}] } }, 2), 'a b');
  // sans version pour deux jours, on part de celle pour trois
  assert.equal(ids({ ...d, courtes: { 3: [x('z'), 'b', 'c'] } }, 2), 'z b');
});

test('plus de jours que de séances : on les refait dans l’ordre, chacune avec son nom', () => {
  const l = ['m1', 'm2', 'm3'].map(id => ({ id, titre: id, exos: [{ k: 'squat', series: 3, reps: 10, repos: 60 }] }));
  assert.deepEqual(S.semaine(l, 3), l); assert.deepEqual(S.semaine(l, 0), l); assert.deepEqual(S.semaine([], 5), []);
  const s = S.semaine(l, 7, (x, i) => S.regler([l[i]], () => true, -1)[0]);
  assert.deepEqual(s.map(x => x.id), ['m1', 'm2', 'm3', 'm1b', 'm2b', 'm3b', 'm1c']); assert.deepEqual(s.map(x => x.encore || 0), [0, 0, 0, 1, 2, 3, 1]);
  assert.deepEqual(s.map(x => x.exos[0].series), [3, 3, 3, 2, 2, 2, 2]); assert.equal(l[0].exos[0].series, 3);
  assert.ok(S.semaine([{ id: 's12345678', titre: 'x', exos: [] }], 9).every(x => /^[a-z0-9]{1,16}$/.test(x.id)));   // la base refuse les autres
  assert.equal(new Set(S.semaine([{ id: 'a', titre: 'x', exos: [] }], 7).map(x => x.id)).size, 7);
});

test('passer à moins de jours garde des jours espacés', () => {
  assert.deepEqual(S.garderJours([0, 1, 2, 3, 4, 5, 6], 3), [0, 2, 4]); assert.deepEqual(S.garderJours([0, 2], 3), [0, 2]);
  assert.equal(new Set(S.garderJours([0, 1, 2, 3, 4, 5, 6], 5)).size, 5);
});
test('les minutes de l’image « Séance finie » : le vrai temps, ou rien', () => {
  const c = S.creer(s(), '2026-12-29', {}, Date.now() - 42 * 60000); assert.equal(S.minutesFaites(c), null, 'pas encore finie');
  S.sauter(c); S.sauter(c); assert.equal(c.phase, 'fin'); assert.equal(S.minutesFaites(c), 42);
  assert.equal(S.minutesFaites({ debut: 0, finie: 10000 }), null); assert.equal(S.minutesFaites({ debut: 0, finie: 5 * 3600000 }), null, 'laissée ouverte');
  assert.equal(S.minutesFaites({ debut: 0 }), null, 'séance commencée avant cette version');
});

test('la semaine suit les jours qui restent', () => {
  assert.equal(S.quota([0, 2, 4], 2), 2, 'arrivé mercredi : mercredi et vendredi'); assert.equal(S.quota([0, 2, 4], 0), null); assert.equal(S.quota([2, 4], 2), null, 'aucun jour passé : semaine entière');
  assert.equal(S.quota([0, 2, 4], 5), 0, 'plus de jour : la semaine suivante'); assert.equal(S.quota([0, 2, 4], 2, 1, true), 2, 'déjà venu ce jour'); assert.equal(S.quota([1, 3], 2, 1), 2);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(d => S.quota([], d)), [null, 3, 3, 2, 2, 1, 1]);
  // « Flexible », cinq fois par semaine : la même part des jours qui restent, jamais plus de cinq
  assert.deepEqual([0, 2, 4, 5, 6].map(d => S.quota([], d, 0, false, 5)), [null, 4, 3, 2, 1]); assert.equal(S.quota([], 5, 5, false, 5), 5); assert.equal(S.quota([], 6, 0, false, 1), 1);
  const l = ['a', 'b', 'c'].map(id => ({ id })), ids = (f, n) => S.garder(l, f, n).map(s => s.id).join('');
  assert.equal(ids([], 2), 'ab'); assert.equal(ids(['c'], 2), 'ac'); assert.equal(ids(['x'], 2), 'a'); assert.equal(ids([], 0), ''); assert.equal(ids(['a', 'b'], 1), 'ab');
});
