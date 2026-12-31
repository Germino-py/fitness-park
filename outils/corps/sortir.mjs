// le corps debout, ses muscles par groupe : tout ce que l'écran Progrès dessine
import fs from 'node:fs'; import { Skin, Asset, readClip, paintMuscles } from './lot.mjs'
const D = '/chemin/talktofit-3d-exercises/data/', [, , clip = 'dumbbell-lateral-raise', cible = '0.10'] = process.argv
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const cat = JSON.parse(fs.readFileSync(D + 'catalog.json'))
const GROUPES = [['Quads', 'Hamstrings', 'Adductors', 'Calves'], ['Glutes', 'Abductors'], ['Upper Back', 'Lats', 'Lower Back', 'Traps'], ['Chest'], ['Front Delts', 'Side Delts', 'Rear Delts'], ['Biceps'], ['Triceps'], ['Core', 'Obliques'],
  ['Quads'], ['Hamstrings'], ['Adductors'], ['Calves'], ['Forearms'],
  ['Lats'], ['Upper Back'], ['Traps'], ['Lower Back']]   // le premier groupe, toutes les jambes, et le troisième, tout le dos, restent pour l'ancienne version de l'appli
const pas = (a, x0, x1) => { const t = Math.max(0, Math.min(1, (a - x0) / (x1 - x0))); return t * t * (3 - 2 * t) }
for (const s of ['male', 'female']) {
  const rig = new Asset(JSON.parse(fs.readFileSync(`${D}rigs/body-grip-${s}.json`)), ab(`${D}rigs/body-grip-${s}.bin`)), H = s === 'female' ? 1.71 : 1.82
  const k = new Skin(readClip(ab(`${D}clips/${clip}-${s}.bin`)), rig), N = k.points.length / 3, R = k.rest, T = k.triangles
  // chaque muscle vient des mouvements qui le montrent ; on garde le plus fort
  const poids = GROUPES.map(() => new Float32Array(N))
  for (const [g, noms] of GROUPES.entries()) for (const nom of noms) { let n = 0
    for (const e of cat) { const i = e.muscles.findIndex(m => m.name === nom); if (i < 0 || n > 11) continue; const c = readClip(ab(`${D}clips/${e.id}-${s}.bin`)); if (c.header.rig !== 'body-grip-' + s) continue; n++
      const w = paintMuscles(new Skin(c, rig), e.muscles.map((_, j) => j === i ? .8 : 0)); for (let v = 0; v < N; v++) poids[g][v] = Math.max(poids[g][v], w[v]) } console.log(s, nom, n) }
  // un corps de mannequin : le relief du buste et du bassin est lissé, comme sous une tenue
  const bras = new Float32Array(N); for (let i = 0, c = 0; i < N; i++) for (let j = 0; j < k.spans[i]; j++, c++) if (/^(upper|fore|grip|hand|finger)/.test(k.joints[k.bones[c]].name)) bras[i] += k.bind[4 * c + 3]
  k.pose(0); const depart = Math.min(...k.depth), fin = Math.max(...k.depth); let f = 0; while (f < k.frames - 1 && (k.depth[f] - depart) / (fin - depart) < +cible) f++
  k.pose(f); const P = Float64Array.from(k.points), force = new Float32Array(N)
  for (let v = 0; v < N; v++) { const x = Math.abs(R[3 * v]) / H, y = R[3 * v + 1] / H, z = R[3 * v + 2], corps = 1 - pas(bras[v], .3, .7)
    const bassin = pas(y, .44, .47) * (1 - pas(y, .53, .57)) * (1 - pas(x, .06, .09)) * pas(z, -.02, .02), poitrine = pas(y, .65, .68) * (1 - pas(y, .76, .79)) * pas(z, .0, .03) * (s === 'female' ? .95 : .45), slip = pas(y, .415, .44) * (1 - pas(y, .575, .61))
    force[v] = corps * Math.max(bassin, poitrine, slip * (s === 'female' ? .92 : .7)) }
  // chaque point prend la moyenne de ce qui l'entoure à deux centimètres près, selon la surface : sinon les zones très découpées tirent tout à elles
  const aire = new Float32Array(N), V = (l, i) => [l[3 * i], l[3 * i + 1], l[3 * i + 2]]; for (let i = 0; i < T.length; i += 3) { const [o, p, q] = [V(P, T[i]), V(P, T[i + 1]), V(P, T[i + 2])], u = p.map((x, c) => x - o[c]), v = q.map((x, c) => x - o[c]), S = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 6; for (let j = 0; j < 3; j++) aire[T[i + j]] += S }
  const cote = .06, cases = new Map(), cle = (x, y, z) => x + ',' + y + ',' + z, ou = i => V(P, i).map(n => Math.floor(n / cote))
  for (let v = 0; v < N; v++) if (bras[v] < .7) { const c = cle(...ou(v)); cases.has(c) ? cases.get(c).push(v) : cases.set(c, [v]) }
  const forts = [...force.keys()].filter(v => force[v] > .01), sigma = .017, proches = forts.map(v => { const [X, Y, Z] = ou(v), l = [], g = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const j of cases.get(cle(X + a, Y + b, Z + c)) || []) { const d = (P[3 * j] - P[3 * v]) ** 2 + (P[3 * j + 1] - P[3 * v + 1]) ** 2 + (P[3 * j + 2] - P[3 * v + 2]) ** 2; if (d < cote * cote) { l.push(j); g.push(aire[j] * Math.exp(-d / (2 * sigma * sigma))) } } return [l, g] })
  for (let t = 0; t < 8; t++) { const a = P.slice(); forts.forEach((v, n) => { const [l, g] = proches[n], m = [0, 0, 0]; let q = 0; l.forEach((j, i) => { q += g[i]; for (let c = 0; c < 3; c++) m[c] += g[i] * a[3 * j + c] }); for (let c = 0; c < 3; c++) P[3 * v + c] += force[v] * (m[c] / q - a[3 * v + c]) }) }
  fs.writeFileSync(`corps-${s === 'male' ? 'h' : 'f'}.json`, JSON.stringify({ H, image: f, bras: [...bras].map(n => +n.toFixed(2)), points: [...P].map(n => +n.toFixed(5)), triangles: [...T], poids: poids.map(p => [...p].map(n => +n.toFixed(3))) })); console.log(s, N, 'image', f, '/', k.frames)
}
