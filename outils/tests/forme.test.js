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
