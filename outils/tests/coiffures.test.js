'use strict';
/* Les coupes en volume (js/coiffures.js) : elles poussent sur le crâne de la personne, tombent sur elle sans la traverser, et restent assez légères pour un téléphone. */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const racine = path.join(__dirname, '..', '..'), lire = f => fs.readFileSync(path.join(racine, f), 'utf8');
const Forme = require('../../js/forme.js'), Coiffures = require('../../js/coiffures.js');
function corps(sexe, mes) {
  const b = zlib.gunzipSync(fs.readFileSync(path.join(racine, `img/corps/forme-${sexe}.bin`))), f = Forme.ouvrir(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), sexe), din = new Float32Array(6 * f.NF), repos = new Float32Array(3 * f.NF);
  f.poser(Forme.melange(f.regler(mes)), din, 6, .5);
  for (let j = 0; j < f.N; j++) for (let c = 0; c < 3; c++) repos[3 * j + c] = j < f.n ? f.repos[3 * j + c] : (c ? 1 : -1) * f.repos[3 * (j - f.nk) + c];
  for (let j = f.N, e = 0; j < f.NF; j++, e += 2) for (let c = 0; c < 3; c++) repos[3 * j + c] = (repos[3 * f.aretes[e] + c] + repos[3 * f.aretes[e + 1] + c]) / 2;
  const un = i => f.muscles[7 * f.n + (i < f.n ? i : i - f.nk)] / 255;
  return { repos, triangles: f.fins, n: f.N, saut: 6, din, bras: i => i < f.N ? un(i) : (un(f.aretes[2 * (i - f.N)]) + un(f.aretes[2 * (i - f.N) + 1])) / 2 };
}
const CORPS = [['h', corps('h', { grandeur: 180, poids: 78 })], ['f', corps('f', { grandeur: 165, poids: 58 })], ['h', corps('h', { grandeur: 172, poids: 120 })]], T = Coiffures.TAILLE;

test('chaque coupe se dessine, légère, et ne traverse ni la tête ni le dos', () => {
  for (const [s, c] of CORPS) for (const nom in Coiffures.NUMERO) {
    const g = Coiffures.coiffer(nom, c, s === 'f'), n = g.points.length / T; assert.ok(n > 2000 && n < 65536, `${s} ${nom} : ${n} points`); assert.ok(g.points.every(Number.isFinite), nom); assert.ok(g.triangles.every(i => i < n), nom);
    if (nom === 'afro') continue;
    // combien de points sont enfoncés de plus d'un centimètre sous la peau, racines à part
    let dedans = 0, vus = 0; for (let i = 0; i < n; i += 37) { const p = g.points.subarray(T * i, T * i + 3); let m = 1, o = 0; for (let j = 0; j < c.n; j++) { if (c.bras(j) > .1) continue; const e = (c.din[6 * j] - p[0]) ** 2 + (c.din[6 * j + 1] - p[1]) ** 2 + (c.din[6 * j + 2] - p[2]) ** 2; if (e < m) { m = e; o = 6 * j; } } vus++; if ((p[0] - c.din[o]) * c.din[o + 3] + (p[1] - c.din[o + 1]) * c.din[o + 4] + (p[2] - c.din[o + 2]) * c.din[o + 5] < -.006) dedans++; }
    assert.ok(dedans / vus < .02, `${s} ${nom} : ${dedans} points sur ${vus} dans le corps`);
  }
});
test('la même personne retrouve la même coiffure', () => { const [s, c] = CORPS[0]; assert.deepEqual(Coiffures.coiffer('locks', c, s === 'f').points, Coiffures.coiffer('locks', c, s === 'f').points); });
test('le menu, la planche des images et les numéros parlent des mêmes coupes', () => {
  const avatar = lire('js/avatar.js'), planche = eval('(' + avatar.match(/const avatarPlanche = (\{.*\});/)[1] + ')'), menu = avatar.slice(avatar.indexOf('const avatarCheveux'), avatar.indexOf('// La planche des coupes'));
  for (const m of ['h', 'f']) { for (const k of planche[m]) assert.ok(k === '' || menu.includes(`['${k}'`), k); for (const k in Coiffures.NUMERO) assert.ok(planche[m].includes(k), `${m} ${k}`); assert.ok(fs.existsSync(path.join(racine, `img/corps/coupes-${m}.webp`))); }
});
// demande de HMG du 01/01/2027 : l'avatar est celui du modèle choisi à l'arrivée, sans bouton pour en changer
test('le corps en 3D ne suit pas la bascule des exercices', () => {
  for (const f of ['avatar', 'moncorps', 'progres']) assert.doesNotMatch(lire(`js/${f}.js`), /modele\('squat'\)|autreCorps/, f);
  assert.match(lire('js/appli.js'), /actions\.modele = v => \{ if \(!Api\.lire\('avatar'\)\)/); assert.match(lire('js/moncorps.js'), /actions\.modeleCorps = v => \{ if \(corpsChoisi\(\)\) return;/);
  for (const [f, l] of [['appli', 'DU_COMPTE'], ['passage', 'DU_SAC']]) assert.match(lire(`js/${f}.js`).match(new RegExp(`const ${l} = \\[[^\\]]*`))[0], /'avatar'/);
});
