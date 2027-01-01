// Compare le corps en 3D à de vraies personnes, sur ce que le calcul n'a pas vu : largeurs, profondeurs, hauteur du nombril.
// node outils/corps/forme/juge.js DOSSIER [nombre]   où DOSSIER contient les deux fichiers ANSUR II (voir gens.py). Ce sont les personnes que gens.py laisse de côté.
// Pour chaque chiffre, en centimètres : erreur moyenne avec son signe / sans son signe / 95 personnes sur 100 sont en dessous. Moins d'une minute.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), Forme = require('../../../js/forme.js');
const [, , dossier, combien = 200] = process.argv;
const NOMS = { grandeur: 'stature', poids: 'weightkg', epaules: 'shouldercircumference', poitrine: 'chestcircumference', taille: 'waistcircumference', hanches: 'buttockcircumference', bras: 'bicepscircumferenceflexed', avantbras: 'forearmcircumferenceflexed', cuisse: 'thighcircumference', mollet: 'calfcircumference', cou: 'neckcircumference', entrejambe: 'crotchheight' };
const CACHES = { 'largeur des épaules': ['epaules', 0, 'bideltoidbreadth'], 'profondeur du buste': ['poitrine', 1, 'chestdepth'], 'largeur de la taille': ['taille', 0, 'waistbreadth'], 'profondeur de la taille': ['taille', 1, 'waistdepth'], 'largeur du bassin': ['hanches', 0, 'hipbreadth'], 'profondeur des fesses': ['hanches', 1, 'buttockdepth'], 'hauteur du nombril': ['taille', 2, 'waistheightomphalion'] };
for (const s of ['h', 'f']) {
  const f = fs.readdirSync(dossier).find(n => /\.csv$/i.test(n) && (s === 'f' ? /FEMALE/i : /(?<!FE)MALE/i).test(n)), [tete, ...lignes] = fs.readFileSync(path.join(dossier, f), 'latin1').trim().split(/\r?\n/).map(l => l.split(',')), cle = tete.map(t => t.trim().toLowerCase());
  const gens = lignes.filter((_, i) => i % 5 === 0).filter((_, i) => i % 2).map(l => q => +l[cle.indexOf(q)] / 10), b = zlib.gunzipSync(fs.readFileSync(path.join(__dirname, `../../../img/corps/forme-${s}.bin`))), M = Forme.ouvrir(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), s), v = new Float32Array(6 * M.NF), e = {};
  const n = Math.min(+combien, gens.length); for (let i = 0; i < n; i++) {
    const p = gens[Math.floor(i * gens.length / n)], mes = Object.fromEntries(Object.entries(NOMS).map(([k, q]) => [k, p(q) * ({ bras: .94, avantbras: .975 }[k] || 1)])), x = M.regler(mes), lu = M.mesurer(x, mes.grandeur); M.poser(Forme.melange(x), v, 6, 0);
    for (const [nom, [t, c, q]] of Object.entries(CACHES)) { const m = M.metres.find(z => z.nom === t), a = Array.from({ length: m.l }, (_, k) => [0, 1, 2].map(j => (v[6 * m.A[k] + j] * (1 - m.f[k]) + v[6 * m.B[k] + j] * m.f[k]) * mes.grandeur)), de = j => Math.max(...a.map(z => z[j])) - Math.min(...a.map(z => z[j])); (e[nom] ??= []).push((c === 2 ? a.reduce((r, z) => r + z[1], 0) / m.l : de(c ? 2 : 0)) - p(q)); }
    (e['le pire des tours'] ??= []).push(Math.max(...Forme.TOURS.map(t => Math.abs(lu[t] - mes[t])))); (e['poids (kg)'] ??= []).push(lu.poids - mes.poids);
  }
  console.log(s === 'h' ? 'hommes' : 'femmes', n); for (const [k, a] of Object.entries(e)) { const t = a.map(Math.abs).sort((x, y) => x - y), moy = l => l.reduce((x, y) => x + y, 0) / l.length; console.log('  ' + k.padEnd(26), moy(a).toFixed(1), '/', moy(t).toFixed(1), '/', t[Math.floor(.95 * t.length)].toFixed(1)); }
}
