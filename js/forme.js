'use strict';
/* Le corps à ses mesures (demande de HMG du 01/01/2027 : « la personne renseigne ses dimensions et l'application met la personne en 3D »). Un vrai modèle de corps humain, MakeHuman (CC0), et non un mannequin qu'on étire :
   neuf silhouettes, de la plus mince à la plus musclée ou la plus ronde, et un réglage par tour mesuré. `regler` cherche le mélange où le mètre, passé autour du corps en 3D, lit les chiffres de la personne.
   Ce qu'elle n'a pas mesuré suit un corps courant de sa taille et de son poids. Fabriqué par outils/corps/forme/. Ici, aucun écran : tout se teste dans outils/tests/forme.test.js. */
const Forme = (() => {
  const TOURS = ['epaules', 'poitrine', 'taille', 'hanches', 'bras', 'avantbras', 'cuisse', 'mollet', 'cou'];
  /* Ce que les tours ne disent pas : la longueur des jambes, et la profondeur des épaules, du buste, de la taille et des fesses. Deux personnes au même tour de taille peuvent être larges et plates, ou étroites et épaisses. */
  const PROPORTIONS = ['jambes', 'pepaules', 'pbuste', 'ptaille', 'pfesses'], PECS = ['pechaut', 'pecmilieu', 'pecbas'], ALLURE = ['ventre', 'fesses', 'dos', ...PECS, 'quadriceps'], NP = 2 + TOURS.length + PROPORTIONS.length, NX = NP + ALLURE.length;
  /* De vraies personnes, pour deviner ce qui n'est pas mesuré : 4 082 hommes et 1 986 femmes (ANSUR II, données publiques). Moyennes et liens entre les mesures, en logarithmes, écrits par outils/corps/forme/gens.py. Jamais montré en chiffres. */
  const GENS = {h:{moy:[5.1676,4.4371,4.7687,4.6598,4.5377,4.6225,3.5133,3.4072,4.1323,3.667,3.682,4.4365,3.9314,3.23,3.1588,3.1977,3.4805,3.5411],et:[0.0389,0.1646,0.0538,0.0816,0.118,0.0748,0.0964,0.0708,0.0934,0.0754,0.0641,0.0547,0.0637,0.1029,0.1434,0.1074,0.106,0.0695],liens:[472,385,859,248,908,845,211,889,706,883,343,936,763,836,879,185,815,795,792,684,745,296,807,793,748,639,706,879,255,906,745,803,831,943,788,721,265,832,688,725,709,794,710,712,805,185,791,756,794,746,710,710,736,682,629,857,312,265,120,58,184,109,200,137,133,68,313,884,918,890,794,819,803,765,798,719,759,176,219,855,735,919,845,786,751,698,761,686,733,115,764,160,839,660,835,955,814,645,614,770,662,737,34,740,815,215,878,709,818,877,900,708,666,884,735,720,79,774,789,859,254,870,690,860,957,878,658,600,824,706,692,82,780,813,867,836,390,852,680,755,818,931,631,602,835,714,611,208,739,702,728,768,853]},f:{moy:[5.0914,4.2017,4.6314,4.5469,4.4472,4.6232,3.3522,3.2457,4.1159,3.6168,3.4936,4.3571,3.8054,3.2024,3.0465,3.1421,3.3935,3.5633],et:[0.0388,0.1582,0.0509,0.087,0.1146,0.0732,0.099,0.0687,0.0898,0.0752,0.0576,0.056,0.0634,0.1106,0.1429,0.1018,0.109,0.0744],liens:[522,472,833,246,831,725,222,836,680,845,366,914,690,742,798,233,858,713,746,756,793,338,819,731,662,654,712,854,297,892,683,690,751,938,819,733,321,799,606,556,568,736,721,716,768,291,766,718,730,699,644,698,715,614,533,847,382,362,103,112,229,160,261,208,201,179,350,867,887,819,790,768,789,731,754,635,725,230,216,797,664,945,806,715,720,627,671,537,684,95,750,146,786,636,785,930,734,728,632,715,534,683,100,734,765,237,851,661,721,792,875,774,691,868,670,659,177,728,711,797,274,815,650,824,953,793,719,614,725,555,657,117,763,779,835,725,375,827,595,676,730,941,692,615,839,669,543,203,685,642,634,728,774]}};
  const DEPART = { h: { grandeur: 177, poids: 76 }, f: { grandeur: 164, poids: 61 } };   // où se pose la règle tant qu'on ne sait rien
  const DENSITE = { h: 1.012, f: 1.02 };   // kilos par litre : réglé pour que le poids et les tours de vraies personnes tombent d'accord
  const MESURES = ['grandeur', 'poids', ...TOURS, 'entrejambe', 'carrure', 'pbuste', 'ptaille', 'pfesses', 'ltaille', 'lhanches'];
  const adresse = m => `img/corps/forme-${m}.bin?v=2`, gardes = {};
  const borne = (x, a, b) => Math.max(a, Math.min(b, x));

  function ouvrir(b, sexe) {
    const d = new DataView(b), nc = d.getUint16(4, true), nk = d.getUint16(6, true), nt = d.getUint16(8, true), ns = d.getUint16(10, true), nm = d.getUint16(12, true), n = nc + nk, N = nc + 2 * nk; let o = 14;
    const suite = l => { const a = new Int16Array(l), u = new Uint8Array(b, o, 2 * l); for (let i = 0; i < l; i++) a[i] = u[i] | u[l + i] << 8; o += 2 * l; return a; };   // les octets bas, puis les hauts : le fichier se compresse mieux
    const cumul = (l, k) => { const a = suite(k * l), r = new Int32Array(k * l); for (let c = 0; c < k; c++) { let s = 0; for (let i = 0; i < l; i++) r[c * l + i] = s = (s + a[c * l + i]) << 16 >> 16; } return r; };
    const points = k => { const a = cumul(n, 3), r = new Float32Array(3 * n); for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) r[3 * i + c] = a[c * n + i] / k; return r; };
    const base = points(20000), repos = points(20000), formes = Array.from({ length: ns }, () => points(8000)), muscles = new Uint8Array(b, o, 19 * n); o += 19 * n;
    const t = cumul(nt, 3), triangles = new Uint16Array(3 * nt); for (let c = 0; c < 3; c++) for (let i = 0; i < nt; i++) triangles[3 * i + c] = t[c * nt + i];
    /* Le haut, le milieu et le bas des pectoraux, chacun son réglage (demande de HMG du 01/01/2027). Calculés ici, rien de plus à télécharger : la peau avance sur le muscle, le creux du milieu reste, et le bas s'arrête net sur son pli. */
    for (const [haut, sur, sous, cote, fort, large] of [[.799, .022, .0180, .050, .0135, .031], [.771, .0175, .0165, .053, .0100, .031], [.748, .0190, .0125, .052, .0070, .038]]) { const f = new Float32Array(3 * n), pas = (a, b, v) => { const u = borne((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
      for (let i = 0; i < n; i++) { const x = Math.abs(repos[3 * i]), y = repos[3 * i + 1]; if (Math.abs(y - haut) > .06 || repos[3 * i + 2] < -.03) continue; const k = fort * Math.exp(-(((y - haut) / (y > haut ? sur : sous)) ** 2)) * Math.exp(-(((x - cote) / large) ** 2)) * pas(.002, .020, x) * pas(-.03, .0, repos[3 * i + 2]) * (1 - muscles[7 * n + i] / 255); f[3 * i] = .22 * k * Math.sign(base[3 * i]) * pas(.03, .07, x); f[3 * i + 1] = haut < .75 ? -.10 * k : 0; f[3 * i + 2] = k - (haut < .75 ? .0042 * Math.exp(-(((y - .744) / .013) ** 2) - (((x - .061) / .018) ** 2)) * (1 - muscles[7 * n + i] / 255) * pas(-.03, .0, repos[3 * i + 2]) : 0); }   // le bas avance en plateau : la pointe s'efface
      formes.push(f); }
    // Volume visuel entre le genou et le mètre de la cuisse. Le masque 9 suit le quadriceps
    // du modèle. La face avance, le bord externe s'arrondit, la jambe opposée est son miroir.
    const quad = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) {
      const x = repos[3 * i], y = repos[3 * i + 1], z = repos[3 * i + 2];
      const u = borne((y - .274) / (sexe === 'h' ? .14 : .115), 0, 1);
      if (!u || u === 1) continue;
      const relief = Math.sin(Math.PI * u) ** 2 * muscles[9 * n + i] / 255;
      quad[3 * i] = .005 * relief * borne((x - .057) / .037, -.35, 1);
      quad[3 * i + 2] = .009 * relief * borne((z + .038) / .058, 0, 1);
    }
    formes.push(quad);
    // le corps est pareil des deux côtés : le fichier n'en garde qu'un
    const V = (F, i, c) => i < n ? F[3 * i + c] : (c ? 1 : -1) * F[3 * (i - nk) + c];
    const metres = TOURS.slice(0, nm).map(nom => { const l = d.getUint16(o, true), w = [1, 2, 3].map(k => d.getInt16(o + 2 * k, true) / 30000); o += 8; const lire = () => { const r = new Uint16Array(l); for (let i = 0; i < l; i++) r[i] = d.getUint16(o + 2 * i, true); o += 2 * l; return r; }, A = lire(), B = lire(), f = Float32Array.from(lire(), x => x / 65535);
      const u = Math.abs(w[2]) < .9 ? [w[1], -w[0], 0] : [1, 0, 0], lu = Math.hypot(...u); u.forEach((_, i) => { u[i] /= lu; }); const q = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
      const plat = F => { const r = new Float32Array(2 * l); for (let i = 0; i < l; i++) for (let c = 0; c < 3; c++) { const x = V(F, A[i], c) * (1 - f[i]) + V(F, B[i], c) * f[i]; r[2 * i] += x * u[c]; r[2 * i + 1] += x * q[c]; } return r; };
      return { nom, l, A, B, f, w, u, q, base: plat(base), formes: formes.map(plat) }; });
    // Figer aussi les voisins du ruban. Le calcul des normales sur le maillage
    // affiné ne doit pas décaler un sommet mesuré, même sur une cuisse courte.
    const cuisse = metres.find(m => m.nom === 'cuisse');
    const demiPoint = i => i < n ? i : i - nk;
    const fixes = new Set([...cuisse.A, ...cuisse.B].map(demiPoint));
    for (let j = 0; j < triangles.length; j += 3) {
      const a = demiPoint(triangles[j]), b = demiPoint(triangles[j + 1]), c = demiPoint(triangles[j + 2]);
      if (fixes.has(a) || fixes.has(b) || fixes.has(c)) {
        for (const i of [a, b, c]) quad[3 * i] = quad[3 * i + 2] = 0;
      }
    }
    cuisse.formes[formes.length - 1].fill(0);
    const beau = new Uint8Array(b, o, n); o += n; const ampleur = d.getFloat32(o, true); o += 4; const fin = affiner(beau), relief = Float32Array.from(new Int8Array(b, o, fin.NF), x => x * ampleur / 127), jour = new Uint8Array(b, o + fin.NF, n);   // « jour » : la lumière qui arrive en chaque point, moins sous les bras et entre les jambes
    return modeleDe({ sexe, n, nc, nk, N, nt, base, repos, formes, muscles, triangles, metres, relief, jour, ...fin });

    // là où il y a des muscles, chaque triangle devient quatre : le milieu de chaque arête est un point de plus (même ordre que outils/corps/forme/fabrique.py)
    function affiner(beau) {
      const num = new Map(), aretes = [], fins = [], oui = i => beau[i < n ? i : i - nk];
      for (let q = 0; q < 3 * nt; q += 3) {
        const [a, b, c] = triangles.subarray(q, q + 3), [u, v, w] = [[a, b], [b, c], [c, a]].map(([x, y]) => { if (!oui(x) || !oui(y)) return -1; const k = Math.min(x, y) * 65536 + Math.max(x, y); if (!num.has(k)) { num.set(k, N + aretes.length / 2); aretes.push(Math.min(x, y), Math.max(x, y)); } return num.get(k); });
        if (u >= 0 && v >= 0 && w >= 0) fins.push(a, u, w, u, b, v, w, v, c, u, v, w); else if (u >= 0) fins.push(a, u, c, u, b, c); else if (v >= 0) fins.push(a, b, v, a, v, c); else if (w >= 0) fins.push(a, b, w, w, b, c); else fins.push(a, b, c);
      }
      return { aretes: Uint16Array.from(aretes), fins: Uint16Array.from(fins), NF: N + aretes.length / 2 };
    }
  }

  // le tour d'un nuage de points à plat : un mètre de couturière passe par-dessus les creux
  function enveloppe(p, l) {
    const o = Array.from({ length: l }, (_, i) => i).sort((a, b) => p[2 * a] - p[2 * b] || p[2 * a + 1] - p[2 * b + 1]), h = [], va = (s, deb) => { for (const i of s) { while (h.length >= deb + 2) { const a = h.at(-2), b = h.at(-1); if ((p[2 * b] - p[2 * a]) * (p[2 * i + 1] - p[2 * a + 1]) - (p[2 * b + 1] - p[2 * a + 1]) * (p[2 * i] - p[2 * a]) <= 0) h.pop(); else break; } h.push(i); } };
    va(o, 0); h.pop(); const m = h.length; va(o.reverse(), m); h.pop(); return h;
  }
  const perimetre = (p, l, h = enveloppe(p, l)) => { let s = 0; for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length]; s += Math.hypot(p[2 * a] - p[2 * b], p[2 * a + 1] - p[2 * b + 1]); } return s; };

  /* x = [muscle, rondeur, un nombre par tour, un par proportion, puis l'allure que la personne a réglée]. Muscle et rondeur vont de 0 à 1 et mélangent les neuf silhouettes, 0,5 et 0,5 donnant celle du milieu. */
  const tiers = a => { const t = 2 * a - 1, s = Math.sqrt(t * t + .03); return [(s - t) / 2, 1 - s, (s + t) / 2]; };   // un passage arrondi au milieu : le calcul ne bute pas dessus
  function melange(x) { const a = tiers(x[0]), b = tiers(x[1]), r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== 1 || j !== 1) r.push(a[i] * b[j]); return Float32Array.from([...r, ...x.slice(2)]); }
  /* Ce qu'on attend d'une personne dont on connaît ces mesures-là : { nom: [valeur, incertitude] }, l'incertitude en part de la valeur. Plus elle en donne, plus on devine juste. */
  function attendus(sexe, mes) {
    const g = GENS[sexe], n = MESURES.length, lien = (i, j) => i === j ? 1 : g.liens[i > j ? i * (i - 1) / 2 + j : j * (j - 1) / 2 + i] / 1000, su = [], in_ = [];
    MESURES.forEach((k, i) => (mes[k] > 0 ? su : in_).push(i));
    const m = su.length, z = su.map(i => (Math.log(mes[MESURES[i]]) - g.moy[i]) / g.et[i]), L = su.map(() => []);   // Cholesky, avec un peu d'erreur de mètre sur la diagonale
    for (let i = 0; i < m; i++) for (let j = 0; j <= i; j++) { let s = lien(su[i], su[j]) + (i === j ? .004 : 0); for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-6)) : s / L[j][j]; }
    const bas = v => { const r = []; for (let i = 0; i < m; i++) { let s = v[i]; for (let k = 0; k < i; k++) s -= L[i][k] * r[k]; r[i] = s / L[i][i]; } return r; }, a = bas(z), r = {};
    for (const i of in_) { const c = bas(su.map(j => lien(i, j))); r[MESURES[i]] = [Math.exp(g.moy[i] + g.et[i] * c.reduce((s, v, k) => s + v * a[k], 0)), g.et[i] * Math.sqrt(Math.max(.01, 1 - c.reduce((s, v) => s + v * v, 0)))]; }
    for (const i of su) r[MESURES[i]] = [mes[MESURES[i]], 0];
    return r;
  }
  const courants = (sexe, grandeur, poids) => { const a = attendus(sexe, { grandeur, poids }); return Object.fromEntries([...TOURS, 'entrejambe'].map(t => [t, a[t][0]])); };

  function modeleDe(M) {
    const { n, nc, nk, N, nt, base, formes, triangles, metres } = M, demi = new Float32Array(3 * n), aire = new Float32Array(3 * N), { aretes, fins, NF, relief } = M, Q = new Float32Array(3 * NF), A2 = new Float32Array(3 * NF);
    const plat = (m, S) => { const p = m.base.slice(); for (let s = 0; s < S.length; s++) { const k = S[s]; if (!k) continue; const f = m.formes[s]; for (let i = 0; i < p.length; i++) p[i] += k * f[i]; } return p; }, lu = (m, S) => perimetre(plat(m, S), m.l);
    // l'entrejambe : le point le plus bas entre les jambes
    const entre = (() => { const r = []; let m = 9; for (let i = 0; i < nc; i++) if (base[3 * i + 1] > .4) m = Math.min(m, base[3 * i + 1]); for (let i = 0; i < nc; i++) if (base[3 * i + 1] > .4 && base[3 * i + 1] < m + .03) r.push(3 * i + 1); return r; })(), pli = S => { let b = 9, j = 0; for (const i of entre) { let y = base[i]; for (let s = 0; s < S.length; s++) y += S[s] * formes[s][i]; if (y < b) { b = y; j = i; } } return [b, j]; };
    /* Tout ce que le calcul compare, dans l'ordre de MESURES : les neuf tours, l'entrejambe, puis des largeurs (0) et des profondeurs (1). Avec « pentes », de combien chaque chiffre change avec chaque forme : quand la peau bouge un peu, le mètre reste posé sur les mêmes points. */
    const COTES = [[0, 0], [1, 1], [2, 1], [3, 1], [2, 0], [3, 0]];
    function lire(S, pentes) {
      const P = metres.map(m => plat(m, S)), val = [], der = [], [y, j] = pli(S);
      metres.forEach((m, t) => { const p = P[t], h = enveloppe(p, m.l), c = h.length; val.push(perimetre(p, m.l, h)); if (!pentes) return;
        const g = h.map((i, k) => { const a = h[(k + c - 1) % c], b = h[(k + 1) % c], ux = p[2 * i] - p[2 * a], uy = p[2 * i + 1] - p[2 * a + 1], vx = p[2 * b] - p[2 * i], vy = p[2 * b + 1] - p[2 * i + 1], lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1; return [ux / lu - vx / lv, uy / lu - vy / lv]; });
        der.push(m.formes.map(f => { let s = 0; for (let k = 0; k < c; k++) s += g[k][0] * f[2 * h[k]] + g[k][1] * f[2 * h[k] + 1]; return s; })); });
      val.push(y); if (pentes) der.push(formes.map(f => f[j]));
      for (const [t, c] of COTES) { const p = P[t]; let a = c, b = c; for (let i = c; i < p.length; i += 2) { if (p[i] < p[a]) a = i; if (p[i] > p[b]) b = i; } val.push(p[b] - p[a]); if (pentes) der.push(metres[t].formes.map(f => f[b] - f[a])); }
      return pentes ? { val, der } : val;
    }
    // Le dernier relief est purement visuel. Il ne contribue ni à la masse cible ni
    // aux tours (tous ses déplacements sont sous la ligne du mètre).
    function placer(S, P, dessiner = false) {
      const fin = dessiner ? S.length : formes.length - 1;
      demi.set(base); for (let s = 0; s < fin; s++) { const k = S[s]; if (!k) continue; const f = formes[s]; for (let i = 0; i < demi.length; i++) demi[i] += k * f[i]; }
      P.set(demi); for (let i = 0, a = 3 * nc, b = 3 * n; i < nk; i++, a += 3, b += 3) { P[b] = -demi[a]; P[b + 1] = demi[a + 1]; P[b + 2] = demi[a + 2]; }
    }
    function normales(P, t, n) { n.fill(0); for (let q = 0; q < t.length; q += 3) { const a = 3 * t[q], b = 3 * t[q + 1], c = 3 * t[q + 2], ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; n[a] += x; n[a + 1] += y; n[a + 2] += z; n[b] += x; n[b + 1] += y; n[b + 2] += z; n[c] += x; n[c + 1] += y; n[c + 2] += z; } }
    // les normales, chacune aussi longue que la surface autour du point ; rend le volume du corps
    function gonfler(P) {
      aire.fill(0); let vol = 0;
      for (let q = 0; q < 3 * nt; q += 3) { const a = 3 * triangles[q], b = 3 * triangles[q + 1], c = 3 * triangles[q + 2], ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
        vol += ax * x + ay * y + az * z; aire[a] += x; aire[a + 1] += y; aire[a + 2] += z; aire[b] += x; aire[b + 1] += y; aire[b + 2] += z; aire[c] += x; aire[c + 1] += y; aire[c + 2] += z; }
      return vol / 6;
    }
    const P = new Float32Array(3 * N);
    const volume = S => { placer(S, P); return gonfler(P); };
    // de combien le volume change avec chaque forme, autour du dernier corps calculé
    const pentes = () => formes.map(f => { let s = 0; for (let i = 0; i < 3 * nc; i++) s += aire[i] * f[i]; for (let i = 3 * nc, b = 3 * n; i < 3 * n; i += 3, b += 3) s += (aire[i] - aire[b]) * f[i] + (aire[i + 1] + aire[b + 1]) * f[i + 1] + (aire[i + 2] + aire[b + 2]) * f[i + 2]; return s / 6; });

    const J = 2 + TOURS.length, BAS = a => a === J ? -5 : a > 1 ? -3.2 : 0, HAUT = a => a === J ? 5 : a > 1 ? 3.2 : a ? 1.45 : 1;   // les jambes ont une plus longue course
    function resoudre(A0, bloque) {
      const A = A0.map((l, a) => bloque.includes(a) ? l.map((_, b) => +(a === b)) : l.map((z, b) => bloque.includes(b) ? 0 : z));
      for (let a = 0; a < NP; a++) { let p = a; for (let b = a + 1; b < NP; b++) if (Math.abs(A[b][a]) > Math.abs(A[p][a])) p = b; [A[a], A[p]] = [A[p], A[a]]; for (let b = 0; b < NP; b++) { if (b === a) continue; const f = A[b][a] / A[a][a]; for (let q = a; q <= NP; q++) A[b][q] -= f * A[a][q]; } }
      return A.map((l, a) => l[NP] / l[a]);
    }
    /* Les mesures → la forme. Moindres carrés, en quelques pas (Gauss-Newton) : les tours mesurés comptent le plus, le poids ensuite, et ce qu'on voit chez de vraies personnes aux mêmes mesures complète le reste, chaque chiffre selon sa certitude. */
    function regler(mes, depart = null, pas = 24) {
      let su = mes, a = attendus(M.sexe, su); const al = ALLURE.map(k => { const v = borne(mes.allure?.[k] || 0, -1, 1); return v < 0 && k === 'pechaut' ? .55 * v : v; });   // vers le bas, le haut des pecs se creuse vite
      // un ventre plus en avant, des fesses plus rebondies : le même tour, avec plus de profondeur et moins de largeur
      if (al[0] || al[1]) { su = { ...mes }; [['ptaille', al[0]], ['pfesses', al[1]]].forEach(([k, v]) => { if (v) su[k] = a[k][0] * Math.exp(2 * v * a[k][1]); }); a = attendus(M.sexe, su); }
      const h = a.grandeur[0], VUS = MESURES.slice(2), veut = VUS.map(k => a[k][0] / h), sur = VUS.map(k => mes[k] ? h / (k === 'entrejambe' ? .4 : .25) : 1 / (Math.max(a[k][1], .012) * a[k][0] / h)), V = a.poids[0] / DENSITE[M.sexe] / 1000 / (h / 100) ** 3, surV = 1 / (V * (mes.poids ? .010 : Math.max(.03, a.poids[1])));
      const x = depart ? Array.from(depart) : Array(NX).fill(0); if (!depart) x[0] = x[1] = .5; while (x.length < NX) x.push(0); al.forEach((v, i) => { x[NP + i] = v; });
      const libre = i => i > 1 ? i < 2 + TOURS.length ? .8 : 2.5 : i ? .45 : .3, repos = i => i > 1 ? 0 : .5;
      const au = x => { const S = melange(x), vol = volume(S), l = lire(S); let cout = ((V - vol) * surV) ** 2; l.forEach((g, t) => { cout += ((veut[t] - g) * sur[t]) ** 2; }); for (let i = 0; i < NP; i++) cout += ((repos(i) - x[i]) / libre(i)) ** 2; return { S, vol, l, cout }; };
      let ici = au(x);
      for (let k = 0; k < pas; k++) {
        const { S, vol } = ici, { val, der } = lire(S, true), gv = pentes(), e = .01, ids = Array.from({ length: NP }, (_, i) => i);
        const dS = [0, 1].map(i => { const u = x.slice(), w = x.slice(); u[i] += e; w[i] -= e; const a = melange(u), b = melange(w); return a.map((z, j) => (z - b[j]) / (2 * e)); });
        const J = [], R = [], ligne = (j, r) => { J.push(j); R.push(r); }, selon = g => ids.map(i => i > 1 ? g[6 + i] : dS[i].reduce((a, z, s) => a + z * g[s], 0));   // des formes vers x
        val.forEach((g0, t) => ligne(selon(der[t]).map(v => v * sur[t]), (veut[t] - g0) * sur[t]));
        ligne(selon(gv).map(v => v * surV), (V - vol) * surV);
        ids.forEach(i => ligne(ids.map(j => +(j === i) / libre(i)), (repos(i) - x[i]) / libre(i)));
        const A = ids.map(a => [...ids.map(b => J.reduce((s, l) => s + l[a] * l[b], 0) + (a === b ? 1e-6 : 0)), J.reduce((s, l, q) => s + l[a] * R[q], 0)]), bloque = [];
        // un réglage déjà au bout de sa course n'y pousse plus : on refait le calcul sans lui
        let pasA = resoudre(A, bloque); for (let q = 0; q < 3; q++) { const l = ids.filter(a => !bloque.includes(a) && (x[a] <= BAS(a) && pasA[a] < 0 || x[a] >= HAUT(a) && pasA[a] > 0)); if (!l.length) break; bloque.push(...l); pasA = resoudre(A, bloque); }
        const court = Math.min(1, ...pasA.map((d, a) => (a > 1 ? .9 : .22) / Math.max(1e-9, Math.abs(d))));
        // un pas trop grand ferait osciller le calcul : tant qu'il n'améliore rien, on le coupe en deux
        let bouge = 0, mieux = false; for (let f = court; f > court / 40 && !mieux; f /= 2) { const y = x.map((v, a) => a < NP ? borne(v + f * pasA[a], BAS(a), HAUT(a)) : v), la = au(y); if (la.cout <= ici.cout) { bouge = Math.max(...y.map((v, a) => Math.abs(v - x[a]))); mieux = true; ici = la; x.splice(0, NX, ...y); } }
        if (!mieux || bouge < .002) break;
      }
      return x;
    }
    const mesurer = (x, h) => { const S = melange(x); return { ...Object.fromEntries(metres.map(m => [m.nom, lu(m, S) * h])), entrejambe: pli(S)[0] * h, poids: volume(S) * (h / 100) ** 3 * 1000 * DENSITE[M.sexe] }; };
    /* Écrit les points et les normales, « saut » nombres par point. « trait » : combien les lignes des muscles ressortent. */
    function poser(S, v, saut, trait = 0) {
      placer(S, P, true); gonfler(P); for (let a = 0; a < 3 * N; a += 3) { const l = Math.hypot(aire[a], aire[a + 1], aire[a + 2]) || 1; aire[a] /= l; aire[a + 1] /= l; aire[a + 2] /= l; }
      for (let i = 0, a = 0; i < N; i++, a += 3) { const r = trait * relief[i]; Q[a] = P[a] + r * aire[a]; Q[a + 1] = P[a + 1] + r * aire[a + 1]; Q[a + 2] = P[a + 2] + r * aire[a + 2]; }
      for (let i = N, e = 0, o = 3 * N; i < NF; i++, e += 2, o += 3) {   // le milieu suit la courbe du corps (triangles « PN »), pas la ligne droite entre les deux points
        const a = 3 * aretes[e], b = 3 * aretes[e + 1], dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], u = (dx * aire[a] + dy * aire[a + 1] + dz * aire[a + 2]) / 8, w = -(dx * aire[b] + dy * aire[b + 1] + dz * aire[b + 2]) / 8, r = trait * relief[i] / 2;
        Q[o] = (P[a] + P[b]) / 2 + (r - u) * aire[a] + (r - w) * aire[b]; Q[o + 1] = (P[a + 1] + P[b + 1]) / 2 + (r - u) * aire[a + 1] + (r - w) * aire[b + 1]; Q[o + 2] = (P[a + 2] + P[b + 2]) / 2 + (r - u) * aire[a + 2] + (r - w) * aire[b + 2]; }
      normales(Q, fins, A2);
      for (let i = 0, a = 0, o = 0; i < NF; i++, a += 3, o += saut) { const l = Math.hypot(A2[a], A2[a + 1], A2[a + 2]) || 1; v[o] = Q[a]; v[o + 1] = Q[a + 1]; v[o + 2] = Q[a + 2]; v[o + 3] = A2[a] / l; v[o + 4] = A2[a + 1] / l; v[o + 5] = A2[a + 2] / l; }
    }
    /* Combien les muscles se dessinent : peu sous du gras, beaucoup sur un corps sec et musclé. Une estimation par le cou, la taille et les hanches (méthode de la marine américaine), jamais montrée à personne. */
    function dessin(x, h) {
      const m = mesurer(x, h), f = M.sexe === 'f', l = Math.log10, gras = borne(f ? 495 / (1.29579 - .35004 * l(Math.max(10, m.taille + m.hanches - m.cou)) + .221 * l(h)) - 450 : 495 / (1.0324 - .19077 * l(Math.max(10, m.taille - m.cou)) + .15456 * l(h)) - 450, 3, 60), sec = borne((( f ? 33 : 25) - gras) / 15, 0, 1), maigre = m.poids * (1 - gras / 100) / (h / 100) ** 2, fort = borne((maigre - (f ? 13 : 16)) / (f ? 5 : 6), 0, 1);
      return sec * (.4 + .6 * fort);
    }
    /* où passe le mètre, sur le corps tel qu'il est : les points de la ligne, dans l'ordre */
    function ruban(nom, S) { const m = metres.find(z => z.nom === nom); if (!m) return null; const p = m.base.slice(); S.forEach((k, s) => { for (let i = 0; i < p.length; i++) p[i] += k * m.formes[s][i]; }); const X = (i, c) => { const lire = j => { const a = j < n ? j : j - nk; let z = base[3 * a + c]; for (let s = 0; s < S.length; s++) z += S[s] * formes[s][3 * a + c]; return j < n || c ? z : -z; }; return lire(m.A[i]) * (1 - m.f[i]) + lire(m.B[i]) * m.f[i]; }; return enveloppe(p, m.l).map(i => [X(i, 0), X(i, 1), X(i, 2)]); }
    const fil = S => { const [y, j] = pli(S); let z = base[j + 1]; for (let s = 0; s < S.length; s++) z += S[s] * formes[s][j + 1]; return [y, z]; };   // l'entrejambe : sa hauteur, et où il est d'avant en arrière
    return { ...M, regler, mesurer, poser, dessin, ruban, fil };
  }
  const charger = m => gardes[m] ??= (async () => { const r = await fetch(adresse(m)); if (!r.ok) throw new Error('forme ' + r.status); return ouvrir(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), m); })().catch(e => { delete gardes[m]; throw e; });
  return { TOURS, RUBANS: [...TOURS, 'entrejambe'], ALLURE, PECS, DEPART, charger, ouvrir, melange, attendus, courants };
})();
if (typeof module !== 'undefined') module.exports = Forme;
