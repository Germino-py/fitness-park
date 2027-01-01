'use strict';
/* Le corps à ses mesures (js/forme.js) : le mètre, passé autour du corps en 3D, doit relire les chiffres de la personne. */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const Forme = require('../../js/forme.js');
const ouvrir = m => { const b = zlib.gunzipSync(fs.readFileSync(path.join(__dirname, '../../img/corps', `forme-${m}.bin`))); return Forme.ouvrir(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), m); };
const M = { h: ouvrir('h'), f: ouvrir('f') };
const points = (m, x) => { const v = new Float32Array(6 * m.NF); m.poser(Forme.melange(x), v, 6, 0); return v; };

const CAS = [
  ['h', { grandeur: 182, poids: 62 }], ['h', { grandeur: 175, poids: 150 }], ['h', { grandeur: 168, poids: 52 }],
  ['h', { grandeur: 180, poids: 90, epaules: 132, poitrine: 114, taille: 82, hanches: 101, bras: 42, cuisse: 63, mollet: 41 }],
  ['h', { grandeur: 178, poids: 92, taille: 108, bras: 32, poitrine: 104 }], ['h', { grandeur: 180, taille: 80, bras: 36 }],
  ['f', { grandeur: 170, poids: 50 }], ['f', { grandeur: 163, poids: 95 }],
  ['f', { grandeur: 168, poids: 64, taille: 68, hanches: 102, cuisse: 61, epaules: 108, bras: 30 }],
  ['f', { grandeur: 166, poids: 68, epaules: 106, poitrine: 95, bras: 30, taille: 80, hanches: 104, cuisse: 61 }],
];
test('le corps a les mesures de la personne, au demi-centimètre, et son poids à 2 % près', () => {
  for (const [s, mes] of CAS) {
    const r = M[s].mesurer(M[s].regler(mes), mes.grandeur);
    for (const t of Forme.TOURS) if (mes[t]) assert.ok(Math.abs(r[t] - mes[t]) < .5, `${s} ${JSON.stringify(mes)} : ${t} ${r[t].toFixed(1)}`);
    if (mes.poids) assert.ok(Math.abs(r.poids / mes.poids - 1) < .02, `${s} ${JSON.stringify(mes)} : poids ${r.poids.toFixed(1)}`);
  }
});
test('changer une mesure, une par une, garde les autres', () => {
  const [s, mes] = CAS.at(-1), c = {}; let x = null;
  for (const q in mes) { c[q] = mes[q]; x = M[s].regler({ poids: 65, ...c }, x, x ? 3 : undefined); x = M[s].regler({ poids: 65, ...c }, x); const r = M[s].mesurer(x, mes.grandeur); for (const t of Forme.TOURS) if (c[t]) assert.ok(Math.abs(r[t] - c[t]) < .5, `après ${q} : ${t} ${r[t].toFixed(1)}`); }
});
test('deux personnes différentes ont deux corps différents, des mesures pareilles le même', () => {
  for (const s of ['h', 'f']) {
    const g = { grandeur: 172, poids: 72 }, a = points(M[s], M[s].regler({ ...g, taille: 74, epaules: 124 })), b = points(M[s], M[s].regler({ ...g, taille: 94, epaules: 108 })), c = points(M[s], M[s].regler({ ...g, taille: 94, epaules: 108 }));
    let loin = 0; for (let i = 0; i < a.length; i += 6) loin = Math.max(loin, Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2])); assert.ok(loin * 172 > 2, `${s} : ${(loin * 172).toFixed(1)} cm d'écart`); assert.deepEqual(b, c);
  }
});
test('aucun point perdu, même loin des corps courants', () => {
  for (const s of ['h', 'f']) for (const mes of [{ grandeur: 130, poids: 30 }, { grandeur: 215, poids: 200 }, { grandeur: 170, poids: 60, taille: 180 }, { grandeur: 170, poids: 250, cou: 20 }, {}]) assert.ok(points(M[s], M[s].regler(mes)).every(Number.isFinite), s + JSON.stringify(mes));
});
test('les deux fichiers du corps restent légers', () => { for (const m of ['h', 'f']) assert.ok(fs.statSync(path.join(__dirname, '../../img/corps', `forme-${m}.bin`)).size < 260e3); });

test('l’entrejambe mesuré donne la longueur des jambes, sans toucher aux tours', () => {
  const [s, mes] = CAS.at(-1), lire = e => M[s].mesurer(M[s].regler({ ...mes, entrejambe: e }), mes.grandeur);
  for (const e of [72, 76, 80]) { const r = lire(e); assert.ok(Math.abs(r.entrejambe - e) < .7, `${e} : ${r.entrejambe.toFixed(1)}`); for (const t of Forme.TOURS) if (mes[t]) assert.ok(Math.abs(r[t] - mes[t]) < .5, `${t} ${r[t].toFixed(1)}`); }
});
test('le ventre, les fesses et le dos se règlent sans changer les mesures', () => {
  for (const [s, mes] of [CAS[3], CAS.at(-1)]) { const nu = points(M[s], M[s].regler(mes));
    for (const allure of [{ ventre: 1 }, { ventre: -1 }, { fesses: 1 }, { fesses: -1 }, { dos: 1 }, { dos: -1 }, { pechaut: 1 }, { pechaut: -1 }, { pecmilieu: 1 }, { pecbas: 1 }, { pechaut: 1, pecmilieu: 1, pecbas: 1 }]) {
      const x = M[s].regler({ ...mes, allure }), r = M[s].mesurer(x, mes.grandeur), p = points(M[s], x); let loin = 0; for (let i = 2; i < p.length; i += 6) loin = Math.max(loin, Math.abs(p[i] - nu[i]));
      for (const t of Forme.TOURS) if (mes[t]) assert.ok(Math.abs(r[t] - mes[t]) < .5, `${s} ${JSON.stringify(allure)} : ${t} ${r[t].toFixed(1)}`); assert.ok(loin * mes.grandeur > .6, `${s} ${JSON.stringify(allure)} se voit : ${(loin * mes.grandeur).toFixed(1)} cm`); } }
});
/* Les moyennes d'ANSUR II : un corps aux mesures moyennes doit avoir les largeurs et les profondeurs moyennes, que le calcul ne reçoit pas. */
test('aux mesures moyennes, le corps a la carrure et l’épaisseur des vraies personnes', () => {
  const MOYENS = { h: [{ grandeur: 175.5, poids: 84.5, epaules: 117.8, poitrine: 105.6, taille: 93.5, hanches: 101.8, bras: 33.6, avantbras: 30.2, cuisse: 62.3, mollet: 39.1, cou: 39.7 }, { epaules: [51, 0], poitrine: [0, 25.3], taille: [32.5, 23.5], hanches: [34.5, 24.5] }],
    f: [{ grandeur: 162.6, poids: 66.8, epaules: 102.7, poitrine: 94.3, taille: 85.4, hanches: 101.8, bras: 28.6, avantbras: 25.7, cuisse: 61.3, mollet: 37.2, cou: 32.9 }, { epaules: [44.9, 0], poitrine: [0, 24.6], taille: [29.8, 21], hanches: [35.3, 23.2] }] };
  for (const s in MOYENS) { const [mes, vrai] = MOYENS[s], p = points(M[s], M[s].regler(mes)); for (const t in vrai) { const m = M[s].metres.find(z => z.nom === t); vrai[t].forEach((v, c) => { if (!v) return; const a = Array.from({ length: m.l }, (_, k) => p[6 * m.A[k] + 2 * c] * (1 - m.f[k]) + p[6 * m.B[k] + 2 * c] * m.f[k]), d = (Math.max(...a) - Math.min(...a)) * mes.grandeur; assert.ok(Math.abs(d - v) < 1.5, `${s} ${t} ${c ? 'profondeur' : 'largeur'} : ${d.toFixed(1)} au lieu de ${v}`); }); } }
});
test('on devine mieux quand on sait plus', () => {
  const peu = Forme.attendus('h', { grandeur: 180 }), plus = Forme.attendus('h', { grandeur: 180, poids: 75, taille: 80 }); assert.ok(plus.hanches[1] < peu.hanches[1]); assert.deepEqual(plus.taille, [80, 0]); assert.ok(Object.values(Forme.attendus('f', {})).every(([v, e]) => v > 0 && e > 0));
});
test('le haut, le milieu et le bas des pectoraux se règlent chacun à sa place', () => {
  const m = M.h, mes = { grandeur: 180, poids: 80, poitrine: 106, taille: 82 }, nu = points(m, m.regler(mes)), haut = [];
  for (const k of ['pechaut', 'pecmilieu', 'pecbas']) { const p = points(m, m.regler({ ...mes, allure: { [k]: 1 } })); let fort = 0, y = 0; for (let j = 0; j < m.n; j++) { const e = p[6 * j + 2] - nu[6 * j + 2]; if (m.repos[3 * j + 1] > .7 && m.repos[3 * j + 1] < .84 && m.muscles[7 * m.n + j] < 20 && e > fort) { fort = e; y = m.repos[3 * j + 1]; } } assert.ok(fort * 180 > .6, `${k} se voit : ${(fort * 180).toFixed(1)} cm`); haut.push(y); }
  assert.ok(haut[0] > haut[1] + .012 && haut[1] > haut[2] + .012, haut.join(' '));
});
