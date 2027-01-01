'use strict';
/* Le corps à ses mesures (demande de HMG du 01/01/2027 : « la personne renseigne ses dimensions et l'application met la personne en 3D »). Un vrai modèle de corps humain, MakeHuman (CC0), et non un mannequin qu'on étire :
   neuf silhouettes, de la plus mince à la plus musclée ou la plus ronde, et un réglage par tour mesuré. `regler` cherche le mélange où le mètre, passé autour du corps en 3D, lit les chiffres de la personne.
   Ce qu'elle n'a pas mesuré suit un corps courant de sa taille et de son poids. Fabriqué par outils/corps/forme/. Ici, aucun écran : tout se teste dans outils/tests/forme.test.js. */
const Forme = (() => {
  const TOURS = ['epaules', 'poitrine', 'taille', 'hanches', 'bras', 'avantbras', 'cuisse', 'mollet', 'cou'], NP = 2 + TOURS.length;
  /* Un corps courant : taille, poids, puis chaque tour, et comment ce tour change quand le poids change (exposant). Il ne sert qu'à deviner ce qui n'est pas mesuré, et n'est jamais montré. */
  const COURANT = { h: { grandeur: 176, poids: 80, tours: [117, 102, 89, 101, 33.5, 29, 58, 38.5, 39], e: [.38, .5, .74, .44, .5, .36, .5, .38, .34] }, f: { grandeur: 164, poids: 65, tours: [103, 92, 79, 101, 29, 25, 58, 36.5, 33], e: [.38, .5, .74, .46, .55, .36, .5, .38, .32] } };
  const adresse = m => `img/corps/forme-${m}.bin?v=1`, gardes = {};
  const borne = (x, a, b) => Math.max(a, Math.min(b, x));

  function ouvrir(b, sexe) {
    const d = new DataView(b), nc = d.getUint16(4, true), nk = d.getUint16(6, true), nt = d.getUint16(8, true), ns = d.getUint16(10, true), nm = d.getUint16(12, true), n = nc + nk, N = nc + 2 * nk; let o = 14;
    const suite = l => { const a = new Int16Array(l), u = new Uint8Array(b, o, 2 * l); for (let i = 0; i < l; i++) a[i] = u[i] | u[l + i] << 8; o += 2 * l; return a; };   // les octets bas, puis les hauts : le fichier se compresse mieux
    const cumul = (l, k) => { const a = suite(k * l), r = new Int32Array(k * l); for (let c = 0; c < k; c++) { let s = 0; for (let i = 0; i < l; i++) r[c * l + i] = s = (s + a[c * l + i]) << 16 >> 16; } return r; };
    const points = k => { const a = cumul(n, 3), r = new Float32Array(3 * n); for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) r[3 * i + c] = a[c * n + i] / k; return r; };
    const base = points(20000), repos = points(20000), formes = Array.from({ length: ns }, () => points(8000)), muscles = new Uint8Array(b, o, 19 * n); o += 19 * n;
    const t = cumul(nt, 3), triangles = new Uint16Array(3 * nt); for (let c = 0; c < 3; c++) for (let i = 0; i < nt; i++) triangles[3 * i + c] = t[c * nt + i];
    // le corps est pareil des deux côtés : le fichier n'en garde qu'un
    const V = (F, i, c) => i < n ? F[3 * i + c] : (c ? 1 : -1) * F[3 * (i - nk) + c];
    const metres = TOURS.slice(0, nm).map(nom => { const l = d.getUint16(o, true), w = [1, 2, 3].map(k => d.getInt16(o + 2 * k, true) / 30000); o += 8; const lire = () => { const r = new Uint16Array(l); for (let i = 0; i < l; i++) r[i] = d.getUint16(o + 2 * i, true); o += 2 * l; return r; }, A = lire(), B = lire(), f = Float32Array.from(lire(), x => x / 65535);
      const u = Math.abs(w[2]) < .9 ? [w[1], -w[0], 0] : [1, 0, 0], lu = Math.hypot(...u); u.forEach((_, i) => { u[i] /= lu; }); const q = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
      const plat = F => { const r = new Float32Array(2 * l); for (let i = 0; i < l; i++) for (let c = 0; c < 3; c++) { const x = V(F, A[i], c) * (1 - f[i]) + V(F, B[i], c) * f[i]; r[2 * i] += x * u[c]; r[2 * i + 1] += x * q[c]; } return r; };
      return { nom, l, A, B, f, w, u, q, base: plat(base), formes: formes.map(plat) }; });
    const beau = new Uint8Array(b, o, n); o += n; const ampleur = d.getFloat32(o, true); o += 4; const relief = Float32Array.from(new Int8Array(b, o), x => x * ampleur / 127);
    return modeleDe({ sexe, n, nc, nk, N, nt, base, repos, formes, muscles, triangles, metres, relief, ...affiner(beau) });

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
  const perimetre = (p, l) => { const h = enveloppe(p, l); let s = 0; for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length]; s += Math.hypot(p[2 * a] - p[2 * b], p[2 * a + 1] - p[2 * b + 1]); } return s; };

  /* x = [muscle, rondeur, puis un nombre par tour]. Muscle et rondeur vont de 0 à 1 et mélangent les neuf silhouettes, 0,5 et 0,5 donnant celle du milieu. */
  const tiers = a => { const t = 2 * a - 1, s = Math.sqrt(t * t + .03); return [(s - t) / 2, 1 - s, (s + t) / 2]; };   // un passage arrondi au milieu : le calcul ne bute pas dessus
  function melange(x) { const a = tiers(x[0]), b = tiers(x[1]), r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== 1 || j !== 1) r.push(a[i] * b[j]); return Float32Array.from([...r, ...x.slice(2)]); }
  const courants = (sexe, grandeur, poids) => { const c = COURANT[sexe], r = (poids / grandeur ** 3) / (c.poids / c.grandeur ** 3); return Object.fromEntries(TOURS.map((t, i) => [t, c.tours[i] * grandeur / c.grandeur * r ** c.e[i]])); };

  function modeleDe(M) {
    const { n, nc, nk, N, nt, base, formes, triangles, metres } = M, demi = new Float32Array(3 * n), aire = new Float32Array(3 * N), { aretes, fins, NF, relief } = M, Q = new Float32Array(3 * NF), A2 = new Float32Array(3 * NF);
    const lu = (m, S) => { const p = m.base.slice(); for (let s = 0; s < S.length; s++) { const k = S[s]; if (!k) continue; const f = m.formes[s]; for (let i = 0; i < p.length; i++) p[i] += k * f[i]; } return perimetre(p, m.l); };
    function placer(S, P) {
      demi.set(base); for (let s = 0; s < S.length; s++) { const k = S[s]; if (!k) continue; const f = formes[s]; for (let i = 0; i < demi.length; i++) demi[i] += k * f[i]; }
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

    const BAS = a => a > 1 ? -3.2 : 0, HAUT = a => a > 1 ? 3.2 : a ? 1.45 : 1;
    function resoudre(A0, bloque) {
      const A = A0.map((l, a) => bloque.includes(a) ? l.map((_, b) => +(a === b)) : l.map((z, b) => bloque.includes(b) ? 0 : z));
      for (let a = 0; a < NP; a++) { let p = a; for (let b = a + 1; b < NP; b++) if (Math.abs(A[b][a]) > Math.abs(A[p][a])) p = b; [A[a], A[p]] = [A[p], A[a]]; for (let b = 0; b < NP; b++) { if (b === a) continue; const f = A[b][a] / A[a][a]; for (let q = a; q <= NP; q++) A[b][q] -= f * A[a][q]; } }
      return A.map((l, a) => l[NP] / l[a]);
    }
    /* Les mesures → la forme. Moindres carrés, en quelques pas (Gauss-Newton) : les tours mesurés comptent le plus, le poids ensuite, et le corps courant ne fait que compléter. */
    function regler(mes, depart = null, pas = 24) {
      const c = COURANT[M.sexe], h = mes.grandeur || c.grandeur; let poids = mes.poids;
      if (!poids) { const l = []; TOURS.forEach((t, i) => { if (mes[t] && i < 4) l.push(c.poids * (h / c.grandeur) ** 3 * (mes[t] / (c.tours[i] * h / c.grandeur)) ** (1 / c.e[i])); }); poids = l.length ? Math.exp(l.reduce((a, b) => a + Math.log(b), 0) / l.length) : c.poids * (h / c.grandeur) ** 2; }
      const suppose = courants(M.sexe, h, poids), x = depart ? Array.from(depart) : [.5, .5, ...TOURS.map(() => 0)], veut = TOURS.map(t => (mes[t] || suppose[t]) / h), sur = TOURS.map(t => mes[t] ? h / .25 : 1 / (.07 * suppose[t] / h)), V = poids / 1000 / (h / 100) ** 3, surV = 1 / (V * (mes.poids ? .008 : .2));
      const au = x => { const S = melange(x), vol = volume(S), l = metres.map(m => lu(m, S)); let cout = ((V - vol) * surV) ** 2; l.forEach((g, t) => { cout += ((veut[t] - g) * sur[t]) ** 2; }); x.forEach((v, i) => { cout += (((i > 1 ? 0 : .5) - v) / (i > 1 ? .8 : i ? .45 : .3)) ** 2; }); return { S, vol, l, cout }; };
      let ici = au(x);
      for (let k = 0; k < pas; k++) {
        const { S, vol, l: lus } = ici, gv = pentes(), e = .01, dS = x.map((v, i) => { if (i > 1) return null; const u = x.slice(), w = x.slice(); u[i] = v + e; w[i] = v - e; const a = melange(u), b = melange(w); return a.map((z, j) => (z - b[j]) / (u[i] - w[i])); });
        const J = [], R = [], ligne = (j, r) => { J.push(j); R.push(r); };
        metres.forEach((m, t) => { const g0 = lus[t], j = x.map((_, i) => { const u = S.slice(), q = .02; if (i > 1) u[6 + i] += q; else for (let s = 0; s < 8; s++) u[s] += q * dS[i][s]; return (lu(m, u) - g0) / q * sur[t]; }); ligne(j, (veut[t] - g0) * sur[t]); });
        ligne(x.map((_, i) => surV * (i > 1 ? gv[6 + i] : dS[i].reduce((a, z, s) => a + z * gv[s], 0))), (V - vol) * surV);
        x.forEach((v, i) => { const s = i > 1 ? .8 : i ? .45 : .3; ligne(x.map((_, j) => j === i ? 1 / s : 0), ((i > 1 ? 0 : .5) - v) / s); });
        const A = x.map((_, a) => [...x.map((_, b) => J.reduce((s, l) => s + l[a] * l[b], 0) + (a === b ? 1e-6 : 0)), J.reduce((s, l, q) => s + l[a] * R[q], 0)]), bloque = [];
        // un réglage déjà au bout de sa course n'y pousse plus : on refait le calcul sans lui
        let pasA = resoudre(A, bloque); for (let q = 0; q < 3; q++) { const l = x.flatMap((v, a) => bloque.includes(a) || !(v <= BAS(a) && pasA[a] < 0 || v >= HAUT(a) && pasA[a] > 0) ? [] : [a]); if (!l.length) break; bloque.push(...l); pasA = resoudre(A, bloque); }
        const court = Math.min(1, ...pasA.map((d, a) => (a > 1 ? .9 : .22) / Math.max(1e-9, Math.abs(d))));
        // un pas trop grand ferait osciller le calcul : tant qu'il n'améliore rien, on le coupe en deux
        let bouge = 0, mieux = false; for (let f = court; f > court / 40 && !mieux; f /= 2) { const y = x.map((v, a) => borne(v + f * pasA[a], BAS(a), HAUT(a))), la = au(y); if (la.cout <= ici.cout) { bouge = Math.max(...y.map((v, a) => Math.abs(v - x[a]))); mieux = true; ici = la; x.splice(0, NP, ...y); } }
        if (!mieux || bouge < .002) break;
      }
      return x;
    }
    const mesurer = (x, h) => { const S = melange(x); return { ...Object.fromEntries(metres.map(m => [m.nom, lu(m, S) * h])), poids: volume(S) * (h / 100) ** 3 * 1000 }; };
    /* Écrit les points et les normales, « saut » nombres par point. « trait » : combien les lignes des muscles ressortent. */
    function poser(S, v, saut, trait = 0) {
      placer(S, P); gonfler(P); for (let a = 0; a < 3 * N; a += 3) { const l = Math.hypot(aire[a], aire[a + 1], aire[a + 2]) || 1; aire[a] /= l; aire[a + 1] /= l; aire[a + 2] /= l; }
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
    return { ...M, regler, mesurer, poser, dessin, ruban };
  }
  const charger = m => gardes[m] ??= (async () => { const r = await fetch(adresse(m)); if (!r.ok) throw new Error('forme ' + r.status); return ouvrir(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), m); })().catch(e => { delete gardes[m]; throw e; });
  return { TOURS, COURANT, charger, ouvrir, melange, courants };
})();
if (typeof module !== 'undefined') module.exports = Forme;
