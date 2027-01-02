'use strict';
/* Les coupes en volume (demande de HMG du 01/01/2027 : « tresses ou locks, il manque quelques coupes, et les tresses sont un peu mal modélisées »). Cherché avant de fabriquer : les modèles gratuits trouvés sont des images plates collées sur des bandes, ou des dessins trop simples.
   Ici, chaque tresse est faite de trois mèches qui passent l'une sur l'autre : la courbe est celle publiée par les studios Pixar pour leurs tresses plaquées, et les conseils de pose viennent du guide « Code My Crown » (raies en quinconce, tresses toutes pareilles, plus fines devant, bouts effilés).
   Une coiffure pousse sur le vrai crâne de la personne, puis tombe et glisse sur son cou, ses épaules et son dos. Calculé une fois par coiffure et par corps, sur le téléphone. Unités : la taille de la personne vaut 1. */
const Coiffures = (() => {
  const NUMERO = { boucles: 3, tresses: 5, longues: 6, courtes: 7, locks: 8, attachees: 9, afro: 10, twists: 11, vanilles: 12, nattes: 13, taper: 14, waves: 15, carre: 16, lisses: 17, haute: 18, bas: 19 };
  const TRESSE = 0, LOCK = 1, MECHE = 2, AFRO = 3, LIEN = 4, TAILLE = 15, PI = Math.PI;
  const C = [0, .943, -.013], SOMMET = [0, .9285, -.3714], AXE = [0, .885, -.01], PENTE = [0, .4543, .8908];   // le milieu du crâne, son sommet, et l'axe dont partent les tresses plaquées
  const RANG = .145, CASES = { longues: .295, courtes: .25, locks: .30, attachees: .285, boucles: .205 };   // l'écart entre deux raies, en radians : js/corps.js dessine les mêmes sur le crâne
  const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], moins = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], fois = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const point = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => fois(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1)), aplat = (a, n) => plus(a, n, -point(a, n));
  const pas = (a, b, v) => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * (3 - 2 * u); }, mix = (a, b, k) => a + (b - a) * k;
  const hasard = (k, n = 1) => { const x = Math.sin(k * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };   // toujours le même : la coiffure ne change pas d'un dessin à l'autre
  // où s'arrêtent les cheveux : la même ligne que dans js/corps.js
  const ligne = (x, z) => mix(mix(.898, .938, pas(-.034, -.026, z)), .953, pas(.012, .034, z)) + .0035 * pas(.011, .026, x) * (1 - pas(.028, .041, x)) * pas(.010, .034, z);

  /* Le crâne au repos. « toucher » suit une direction jusqu'à la peau et rend les trois points du triangle : la racine reste à sa place quand la silhouette change. */
  function crane(repos, triangles, bras) {
    const t = []; for (let q = 0; q < triangles.length; q += 3) { const l = [triangles[q], triangles[q + 1], triangles[q + 2]]; if (l.every(i => repos[3 * i + 1] > .875 && bras(i) === 0)) t.push(l); }
    const P = i => [repos[3 * i], repos[3 * i + 1], repos[3 * i + 2]], f = t.map(l => { const [a, b, c] = l.map(P); return { l, a, u: moins(b, a), v: moins(c, a) }; });
    return (d, o = C) => { let loin = 0, r = null;
      for (const { l, a, u, v } of f) { const h = croix(d, v), e = point(u, h); if (Math.abs(e) < 1e-12) continue; const s = moins(o, a), x = point(s, h) / e; if (x < -1e-4 || x > 1.0001) continue; const q = croix(s, u), y = point(d, q) / e; if (y < -1e-4 || x + y > 1.0001) continue; const k = point(v, q) / e; if (k > loin) { loin = k; r = { l, w: [1 - x - y, x, y], q: plus(o, d, k), d }; } }
      return r; };
  }
  // les raies en quinconce : des anneaux autour du sommet, chacun coupé en cases
  function racines(toucher, ecart, marge, garder = () => true) {
    const cote = unit(croix(SOMMET, [0, 0, 1])), face = croix(cote, SOMMET), l = [];   // « face » regarde vers l'avant
    for (let i = 0; i < Math.ceil(2.3 / ecart); i++) { const a = (i + .5) * ecart, nb = Math.max(1, Math.floor(2 * PI * Math.sin(a) / ecart + .5));
      for (let j = 0; j < nb; j++) { const z = (j + .5 + .5 * (i % 2)) * 2 * PI / nb, d = unit(plus(plus(fois(SOMMET, Math.cos(a)), face, Math.sin(a) * Math.cos(z)), cote, Math.sin(a) * Math.sin(z))), r = toucher(d); if (!r) continue;
        const x = Math.abs(r.q[0]), dessus = r.q[1] - ligne(x, r.q[2]); if (dessus < marge || (x > .040 && r.q[1] < .945 && r.q[2] > -.03)) continue;   // ni sur le front, ni sur l'oreille
        r.a = a; r.dessus = dessus; r.k = l.length; if (garder(r)) l.push(r); } }
    return l;
  }

  /* Le corps d'aujourd'hui, pour que les mèches se posent dessus sans jamais le traverser. */
  function peau(din, saut, n, sert) {
    const T = .016, cases = new Map(), cle = (x, y, z) => (x + 64) * 65536 + (y + 64) * 256 + z + 64;
    for (let j = 0; j < n; j++) if (sert(j)) { const o = saut * j, c = cle(Math.round(din[o] / T), Math.round(din[o + 1] / T), Math.round(din[o + 2] / T)); (cases.get(c) ?? cases.set(c, []).get(c)).push(o); }
    return p => { const X = Math.round(p[0] / T), Y = Math.round(p[1] / T), Z = Math.round(p[2] / T), pres = []; let m = 1;
      for (let x = X - 1; x <= X + 1; x++) for (let y = Y - 1; y <= Y + 1; y++) for (let z = Z - 1; z <= Z + 1; z++) for (const o of cases.get(cle(x, y, z)) || []) { const e = (din[o] - p[0]) ** 2 + (din[o + 1] - p[1]) ** 2 + (din[o + 2] - p[2]) ** 2; m = Math.min(m, e); pres.push([o, e]); }
      if (!pres.length) return null; let s = 0, w = 0, n = [0, 0, 0];
      for (const [o, e] of pres) { const k = Math.exp((m - e) / 3e-5); if (k < .01) continue; w += k; s += k * ((p[0] - din[o]) * din[o + 3] + (p[1] - din[o + 1]) * din[o + 4] + (p[2] - din[o + 2]) * din[o + 5]); n = plus(n, [din[o + 3], din[o + 4], din[o + 5]], k); }
      return { loin: s / w, n: unit(n) }; };
  }
  /* Une mèche tombe pas à pas : elle garde un peu son élan, la gravité la tire, et la peau la repousse. « couche » : combien de mèches il y a déjà dessous. */
  function tomber(sous, { p, d, long, n = 30, r, couche = 0, souple = .30, tire = () => [0, -1, 0] }) {
    const l = [p], h = long / n; let a = unit(d);
    for (let k = 1; k <= n; k++) { const s = k * h, q = l[k - 1]; a = unit(plus(fois(a, 1 - souple), unit(tire(q, s)), souple)); let b = plus(q, a, h);
      for (let e = 0; e < 2; e++) { const t = sous(b), veut = r * .8 + couche * pas(0, .045, s); if (t && t.loin < veut) b = plus(b, t.n, veut - t.loin); }
      a = unit(moins(b, q)); l.push(plus(q, a, h)); }
    for (let e = 0; e < 2; e++) for (let k = 1; k < n; k++) l[k] = plus(fois(l[k], .5), plus(l[k - 1], l[k + 1]), .25);
    return l;
  }

  /* Le dessin : un tube autour de chaque mèche. Le relief fin (trois brins, torsades) est calculé point par point par la carte graphique, avec la même formule. */
  function atelier() {
    const v = [], t = [];
    const brins = (u, f) => { const x = Math.cos(u), y = Math.sin(u); let r = .2; for (let i = 0; i < 3; i++) { const a = f + i * 2.0944, cx = .58 * Math.sin(a), cy = .28 * Math.sin(2 * a), b = cx * x + cy * y, d = .2 - cx * cx - cy * cy + b * b; if (d > 0) r = Math.max(r, b + Math.sqrt(d)); } return r; };
    // « dehors(k) » : de quel côté regarde le plat de la tresse
    function tube(l, { r, sorte, graine, cotes = 7, tour = 5.2, dehors, ombre = () => 1, bout = .10, plat = 1, fin = .35 }) {
      const n = l.length - 1, base = v.length / TAILLE; let long = 0;
      for (let k = 0; k <= n; k++) {
        const T = unit(moins(l[Math.min(n, k + 1)], l[Math.max(0, k - 1)])), N = unit(aplat(dehors(k), T)), B = croix(N, T); if (k) long += Math.hypot(...moins(l[k], l[k - 1]));
        const e = k / n, R = (typeof r === 'function' ? r(e) : r) * (bout ? mix(fin, 1, Math.sqrt(Math.min(1, (1 - e) / bout))) : 1), f = sorte === TRESSE ? long / (typeof r === 'function' ? r(.5) : r) * 2 * PI / tour : long / (typeof r === 'function' ? r(.5) : r);
        for (let j = 0; j <= cotes; j++) { const u = j / cotes * 2 * PI, D = plus(fois(B, Math.cos(u)), N, Math.sin(u) * plat), E = unit(plus(fois(B, Math.cos(u) * plat), N, Math.sin(u))), q = sorte === TRESSE ? brins(u, f + graine * 6) : sorte === LOCK ? 1 + .09 * Math.sin(3 * u + f * .9 + graine * 9) + .10 * Math.sin(f * .55 + graine * 40) : 1;
          v.push(...plus(l[k], D, R * q), ...E, ...T, u, f, sorte, graine, ombre(e, Math.sin(u)), plat); }
        if (k < n) for (let j = 0; j < cotes; j++) { const a = base + k * (cotes + 1) + j; t.push(a, a + 1, a + cotes + 1, a + 1, a + cotes + 2, a + cotes + 1); }
      }
      const a = base + n * (cotes + 1); for (let j = 1; j < cotes - 1; j++) t.push(a, a + j, a + j + 1);   // le bout est fermé
    }
    return { v, t, tube };
  }

  /* Une coiffure entière. corps : { repos, triangles, bras(i), din, saut, n } ; rend les points et les triangles, ou rien si ce n'est pas une coupe en volume. */
  const cranes = new WeakMap();
  function coiffer(nom, corps, femme) {
    if (!(nom in NUMERO)) return null;
    const { repos, triangles, bras, din, saut } = corps; let garde = cranes.get(repos); if (!garde) cranes.set(repos, garde = { toucher: crane(repos, triangles, bras) });
    const { toucher } = garde, { v, t, tube } = atelier(), rac = (e, m, g) => (garde["racines"+nom] ??= racines(toucher, e, m, g));
    const sur = r => { const p = [0, 0, 0], n = [0, 0, 0]; r.l.forEach((i, k) => { for (let c = 0; c < 3; c++) { p[c] += r.w[k] * din[saut * i + c]; n[c] += r.w[k] * din[saut * i + 3 + c]; } }); return { p, n: unit(n) }; };
    const sous = peau(din, saut, corps.n, j => repos[3 * j + 1] > .58 && (bras(j) < .12 || repos[3 * j + 1] > .74) && !(bras(j) > .02 && repos[3 * j + 1] > .86));
    const haut = sur(garde.haut ??= toucher([0, 1, 0])).p, dos = sur(garde.bas ??= toucher([0, 0, -1])).p, M = [0, haut[1] - .057, dos[2] + .058];   // le milieu de sa tête à elle
    const cap = p => Math.atan2(Math.abs(p[0]), p[2] - M[2]);   // 0 devant, π derrière
    const dehors = l => k => moins(l[k], [0, Math.min(l[k][1], M[1]), M[2]]);   // on voit toujours le plat d'une tresse : il regarde loin de la tête, puis loin du cou

    if (nom === 'tresses' || nom === 'nattes') {   // plaquées : la tresse suit le crâne, puis un bout libre tombe sur la nuque
      const rangs = garde.rangs ??= (() => { const l = [], H = croix(PENTE, [1, 0, 0]);
        for (let j = -6; j <= 6; j++) { const a = j * RANG, u = plus(fois(H, Math.cos(a)), [1, 0, 0], Math.sin(a)); let ici = [], mieux = [];
          for (let k = 0; k <= 64; k++) { const b = .25 + k / 64 * 2.75, d = unit(plus(fois(PENTE, Math.cos(b)), u, Math.sin(b))), r = toucher(d, AXE), bon = r && r.q[1] > ligne(Math.abs(r.q[0]), r.q[2]) + .0015 && !(Math.abs(r.q[0]) > .0455 && r.q[1] < .944); if (bon) ici.push(r); if (!bon || k === 64) { if (ici.length > mieux.length) mieux = ici; ici = []; } }
          if (mieux.length > 6) l.push({ j, l: mieux }); } return l; })();
      const nattes = nom === 'nattes';
      for (const { j, l } of rangs) {
        if (nattes && j % 2) continue;
        const pts = l.map(sur), n = pts.length, w = k => (nattes ? .56 : .37) * RANG * (l[k].q[1] - AXE[1] - .51 * (l[k].q[2] - AXE[2])) / Math.cos(j * RANG), fil = pts.map(({ p, n }, k) => plus(p, n, w(k) * .42)), fin = pts[n - 1], d = moins(fil[n - 1], fil[n - 3]);
        const queue = tomber(sous, { p: fil[n - 1], d, long: nattes ? .142 - Math.abs(j) * .007 : femme ? .085 - Math.abs(j) * .004 : .040 - Math.abs(j) * .002, n: nattes ? 32 : femme ? 22 : 12, r: nattes ? .005 : .0035, souple: .34, tire: q => [(Math.abs(j) < 1 ? 0 : -Math.sign(j) * .12), -1, -.12] });
        const tout = [...fil, ...queue.slice(1)], serre = []; for (let k = 0; k < tout.length - 1; k++) { const e = Math.max(1, Math.round(Math.hypot(...moins(tout[k + 1], tout[k])) / .0013)); for (let q = 0; q < e; q++) serre.push([k + q / e, plus(fois(tout[k], 1 - q / e), tout[k + 1], q / e)]); }
        const larg = k => { const e = Math.min(n - 1, k); return Math.min(nattes ? .009 : .0062, w(Math.floor(e))) * mix(.45, 1, pas(0, 6, k)) * (k > n - 1 ? mix(1, .62, (k - n + 1) / (tout.length - n)) : 1); };
        tube(serre.map(x => x[1]), { r: e => larg(serre[Math.min(serre.length - 1, Math.round(e * (serre.length - 1)))][0]), sorte: TRESSE, graine: 0, cotes: 9, dehors: k => { const e = serre[k][0], a = Math.min(n - 1, Math.floor(e)); return e < n - 1 ? pts[a].n : unit(plus(pts[n - 1].n, [0, 0, -1], .6)); }, ombre: (e, s) => .55 + .45 * pas(-.6, .5, s), bout: .05, fin: .4, plat: .92 });
      }
    }

    if (nom === 'longues' || nom === 'locks') {
      const lock = nom === 'locks', r = lock ? .0058 : .0052, L = (femme ? .285 : .205) * (lock ? .93 : 1);
      for (const q of rac(CASES[nom], .004)) {
        const { p, n } = sur(q), h = hasard(q.k), s = Math.abs(p[0]) < .002 ? (q.k % 2 ? 1 : -1) : Math.sign(p[0]), c = cap(p), but = Math.max(c, mix(1.42, 1.72, c / 1.6) + .10 * (h - .5)), devant = but < 1.62 && h < (femme ? .8 : .6), couche = r * (1.9 * (1 - pas(.35, 1.5, q.a)) + .5 * hasard(q.k, 3));
        // elle part vers le côté, tombe derrière la joue, puis se pose devant l'épaule ou dans le dos
        const l = lisse(tomber(sous, { p: plus(p, n, -r * .3), d: plus(fois(n, lock ? .30 : .18), unit(aplat([s * Math.sin(but), -.25, Math.cos(but)], n)), .9), long: L * (lock ? .86 + .22 * hasard(q.k, 2) : .97 + .05 * hasard(q.k, 2)), n: lock ? 40 : 38, r, couche, souple: lock ? .24 : .28,
          tire: x => { const o = cap(x), g = Math.sign(x[0]) || s, hors = (but - o) * (x[1] > M[1] - .05 ? 2.2 : 0), b = pas(M[1] - .015, M[1] - .075, x[1]), t = devant ? .62 * b * (1 - pas(M[2] + .025, M[2] + .055, x[2])) : -.62 * b * pas(M[2] - .050, M[2] - .020, x[2]), serre = x[1] < M[1] - .05 ? -1.6 * pas(.045, .085, Math.abs(x[0])) * g : 0; return [g * Math.cos(o) * hors + serre, -1, -Math.sin(o) * hors + t]; } }), lock ? 1 : 2);
        tube(l, { r: lock ? e => r * mix(.82, 1.06, pas(0, .25, e)) * (1 + .08 * Math.sin(e * 23 + h * 30)) : r, sorte: lock ? LOCK : TRESSE, graine: h, dehors: dehors(l), bout: lock ? .05 : .09, fin: lock ? .45 : .38, ombre: e => mix(.5, 1, pas(0, .18, e)) * (q.a < .75 ? 1 : mix(.72, 1, pas(.25, .5, e))) });
      }
    }

    if (nom === 'courtes') for (const q of rac(CASES.courtes, .003)) {
      const { p, n } = sur(q), h = hasard(q.k), r = .0046 * (.9 + .2 * hasard(q.k, 4)), c = cap(p), front = 1 - pas(.35, 1.05, c), L = mix(mix(.070, .044, pas(.8, 1.7, q.a)), .047, front) * (.88 + .24 * hasard(q.k, 2)), a = 2 * PI * hasard(q.k, 5);
      const l = tomber(sous, { p: plus(p, n, -r * .3), d: plus(n, [.34 * Math.cos(a), .25, .34 * Math.sin(a)]), long: L, n: 15, r, couche: r * (q.a < .55 ? 2.2 : q.a < 1 ? 1.1 : 0), souple: .24 + .08 * h, tire: x => [.55 * (x[0] - M[0]) / .05 + .35 * Math.cos(a), -1, .40 * (x[2] - M[2]) / .06 + .25 * Math.sin(a)] });
      tube(l, { r: e => r * mix(.86, 1.05, pas(0, .3, e)), sorte: LOCK, graine: h, dehors: dehors(l), bout: .14, fin: .5, ombre: e => mix(.45, 1, pas(0, .6, e)) });
    }

    if (nom === 'attachees') {   // tirées vers l'arrière, tenues par un élastique, puis elles retombent
      const noeud = garde.noeud ??= toucher(unit([0, .50, -.866])), { p: T, n: nT } = sur(noeud), cote = [1, 0, 0], monte = unit(croix(nT, cote)), liste = rac(CASES.attachees, .004), r = .0050, centre = plus(T, nT, .012);
      liste.forEach((q, i) => {
        const h = hasard(q.k), a = i * 2.39996, ray = .0125 * Math.sqrt((i + .5) / liste.length), tenu = plus(plus(centre, cote, ray * Math.cos(a)), monte, ray * Math.sin(a)), chemin = [], nb = 11; let vus = garde[q.k + nom]; if (!vus) { vus = []; for (let k = 0; k <= nb; k++) { const e = k / nb, z = toucher(unit(plus(fois(q.d, 1 - e), noeud.d, e))); if (z) vus.push(z); } garde[q.k + nom] = vus; }
        vus.forEach((z, k) => { const { p, n } = sur(z), e = k / (vus.length - 1), libre = plus(p, n, r * (k ? .75 + .5 * h + 1.5 * e * (q.a > .9 ? 0 : 1) : -.2)); chemin.push(plus(fois(libre, 1 - pas(.72, 1, e)), tenu, pas(.72, 1, e))); });
        const queue = tomber(sous, { p: tenu, d: plus(plus(nT, monte, .35), plus(fois(cote, Math.cos(a)), monte, Math.sin(a)), .55 * Math.sqrt((i + .5) / liste.length)), long: (femme ? .175 : .115) * (.86 + .22 * hasard(q.k, 2)), n: 26, r, couche: r * 3.2 * hasard(q.k, 3), souple: .23, tire: x => [x[0] * 3, -1, x[1] > M[1] - .02 ? -.25 : -.05] });
        const l = [...chemin, ...queue.slice(1)]; tube(l, { r: e => r * (1 + .07 * Math.sin(e * 23 + h * 30)), sorte: LOCK, graine: h, dehors: k => k < chemin.length - 2 ? sur(vus[k]).n : moins(l[k], plus(centre, [0, -.05, .02])), bout: .05, fin: .45, ombre: e => mix(.62, 1, pas(0, .1, e)) });
      });
      const anneau = [], R = .0155; for (let k = 0; k <= 22; k++) { const a = k / 22 * 2 * PI; anneau.push(plus(plus(plus(centre, nT, .001), cote, R * Math.cos(a)), monte, R * Math.sin(a))); }
      tube(anneau, { r: .0036, sorte: LIEN, graine: 0, dehors: k => moins(anneau[k], centre), bout: 0 });
    }

    const court = nom === 'taper';
    if (nom === 'boucles' || court) for (const q of rac(court ? .178 : CASES.boucles, .002, q => !court || q.q[1] > .952)) {   // de vraies boucles en ressort
      const { p, n } = sur(q), h = hasard(q.k), c = cap(p), front = 1 - pas(.35, 1.05, c), L = (court ? .59 : 1) * mix(mix(.047, .031, pas(.9, 1.7, q.a)), .030, front) * (.85 + .3 * hasard(q.k, 2)), a = 2 * PI * hasard(q.k, 5);
      const axe = tomber(sous, { p: plus(p, n, -.001), d: plus(n, [.4 * Math.cos(a), .15, .4 * Math.sin(a)]), long: L, n: 9, r: .005, couche: q.a < .7 ? .004 : 0, souple: .18, tire: x => [1.3 * (x[0] - M[0]) / .05 + .5 * Math.cos(a), -1, .8 * (x[2] - M[2]) / .06 + .5 * Math.sin(a)] }), l = [], tours = L / .0105, nb = Math.round(tours * 9), sens = h > .5 ? 1 : -1;
      for (let k = 0; k <= nb; k++) { const e = k / nb, g = e * 9, i = Math.min(8, Math.floor(g)), m = plus(fois(axe[i], 1 - g + i), axe[i + 1], g - i), D = unit(moins(axe[i + 1], axe[i])), N = unit(aplat(Math.abs(D[1]) < .9 ? [0, 1, 0] : [1, 0, 0], D)), B = croix(D, N), o = sens * e * tours * 2 * PI + a, R = .0056 * mix(.35, 1, pas(0, .25, e)) * mix(1, .7, pas(.8, 1, e)); l.push(plus(plus(m, N, R * Math.cos(o)), B, R * Math.sin(o))); }
      tube(l, { r: .0023, sorte: MECHE, graine: h, cotes: 5, dehors: dehors(l), bout: .12, fin: .4, plat: .8, ombre: e => mix(.35, 1, pas(0, .75, e)) });
    }

    // Deux brins qui s'enroulent autour d'un même axe. Le repère se
    // transporte le long de la courbe pour éviter de retourner la torsade.
    if (nom === 'twists' || nom === 'vanilles') {
      const longs = nom === 'vanilles';
      for (const q of rac(longs ? .317 : .275, .003)) {
        const { p, n } = sur(q), h = hasard(q.k), s = Math.sign(p[0]) || 1;
        const L = (longs ? .199 : .065) * (.79 + .36 * h) * (longs ? 1 : 1 - .30 * pas(.75, 1.65, q.a));
        const R = longs ? .0058 : .0051, nb = longs ? 49 : 29;
        const axe = tomber(sous, { p: plus(p, n, .002), d: plus(n, [s * .5, .2, -.3]), long: L, n: nb, r: R, couche: R * (1.8 - pas(.54, 1.6, q.a)),
          souple: longs ? .19 : .11, tire: x => [s * (longs ? 1.3 * (1 - pas(.012, .051, Math.abs(x[0]))) - .60 * pas(.055,.078,Math.abs(x[0])) : .19), -1, longs ? -.54 * pas(-.035, .036, x[2]) - .34*pas(.91,.855,x[1]) : .17 * Math.cos(20*h)] });
        const brins = [[], []];
        let b = unit(aplat([s, .32, .03], n));
        for (let k = 0; k <= nb; k++) {
          const d = unit(moins(axe[Math.min(k + 1, nb)], axe[Math.max(0, k - 1)]));
          b = unit(aplat(b, d));
          const u = k / nb, a = h * 5 + u * PI * (longs ? 14 : 8), r = .45 * R * (1 - .85 * pas(.89, 1, u));
          const v = plus(fois(b, Math.cos(a)), croix(d, b), Math.sin(a));
          brins[0].push(plus(axe[k], v, r)); brins[1].push(plus(axe[k], v, -r));
        }
        for (const l of brins) tube(l, { r: .59 * R, sorte: MECHE, graine: h, cotes: 5, dehors: dehors(l), bout: .09, ombre: u => mix(.57, 1, pas(0, .28, u)) });
      }
    }

    // Vagues concentriques coupées à la naissance des cheveux.
    if (nom === 'waves') {
      const ondulations = garde.vagues ??= (() => {
        const lignes = [];
        for (let i = 0; i < 13; i++) {
          let vague = [];
          for (let j = 0; j <= 56; j++) {
            const z = j * PI / 28, a = .095 + .15*i + .035*Math.sin(z*3+i*.47);
            const d = plus(fois(SOMMET,Math.cos(a)), [Math.sin(z),.3714*Math.cos(z),.9285*Math.cos(z)],Math.sin(a));
            const r = toucher(d);
            if (r && r.q[1] > ligne(Math.abs(r.q[0]),r.q[2])+.004) vague.push(r);
            else { if (vague.length > 3) lignes.push(vague); vague = []; }
          }
          if (vague.length > 3) lignes.push(vague);
        }
        return lignes;
      })();
      for (const vague of ondulations) {
        const pts = vague.map(sur);
        tube(pts.map(({p,n}) => plus(p,n,.0007)), { r:.0049, sorte:MECHE, graine:.37, dehors:k=>pts[k].n, cotes:8, plat:.31, bout:0, ombre:(e,s)=>.61+.28*pas(.2,1,s) });
      }
    }

    // Une raie au sommet, deux pans bombés qui retombent de chaque côté.
    // Les pointes du carré s'arrêtent à la mâchoire. Les longueurs suivent le dos.
    if (nom === 'carre' || nom === 'lisses') {
      const long = nom === 'lisses';
      // Un profil du dos et du devant des épaules. Une mèche reste du
      // même côté de l'épaule, même près de la verticale du cou.
      const limite = (y, sens) => {
        let v = .023;
        for (let i=0;i<corps.n;i++) {
          const j=i*saut;
          if (Math.abs(din[j+1]-y)<.018 && Math.abs(din[j])<.077 && bras(i)<.1) v=Math.max(v,sens*din[j+2]);
        }
        return v+.015;
      };
      const dosNu = long ? [-1,1].map(s=>[.83,.785,.736,.68,.622].map(y=>limite(y,s))) : null;
      for (let i=0; i<56; i++) {
        const s=i%2 ? -1 : 1, u=Math.floor(i/2)/27, h=hasard(i), z=.67+2.47*u;
        const racine=garde['pan'+i] ??= Array.from({length:14}, (_,k)=>{
          const a=k/13, f=a*1.075, b=z+.27*Math.sin(a*PI)*(1-u);
          return toucher(unit([s*Math.sin(b)*Math.sin(f),Math.cos(f),Math.cos(b)*Math.sin(f)+(.92-1.6*u)*(1-a)]));
        }).filter(Boolean);
        const pts=racine.map(sur), chemin=pts.map(({p,n},k)=>plus(p,n,.002+.003*h+.006*Math.sin(PI*k/18)));
        const p=chemin[chemin.length-1], ep=.004*h, devant=u<.20, sens=devant?1:-1;
        const x=s*(.061+ep)*Math.sin(z), face=M[2]+(.069+ep)*Math.cos(z);
        const points=[...chemin.slice(-2),[x,M[1]+.002,face],[x*1.01,M[1]-.027,face-.002]];
        if (long) {
          const a=devant ? u*3.1 : 1-(u-.20)/.8, cote=s*(devant?.054+.022*a:.079*a);
          const profil=dosNu[devant?1:0].map(v=>sens*(v+.010*h));
          points.push([mix(x,cote,.47),M[1]-.066,mix(face,profil[0],.49)]);
          for(const [k,y] of [.83,.785,.736,.68,.622].entries()) {
            points.push([cote+.004*Math.sin(21*u+1.3*k),y+(k===4?.016*h+.034*a:0),profil[k]+(k===4?.007*sens:0)]);
          }
        } else {
          points.push([x*.98,M[1]-.057,face-.004],[x*.86,M[1]-.082+.012*u+.006*h,face*.91-.005]);
        }
        const l=[...chemin,...lisse(points,5).slice(6)];
        for (let t=0;t<4;t++){
          const debut=l.slice();
          for (let k=1;k<l.length-1;k++) l[k]=plus(fois(debut[k],.50),plus(debut[k-1],debut[k+1]),.25);
        }
        tube(l,{r:e=>.0095*(.56+.51*pas(0,.27,e)),sorte:MECHE,graine:h,cotes:9,dehors:dehors(l),plat:.59,bout:long?.22:.06,fin:long?.13:.63,ombre:e=>mix(.65,.97,pas(0,.12,e))});
      }
    }

    // Cheveux tirés. Le point d'attache est pris sur la nuque ou au sommet
    // du crâne. Les mèches du chignon s'enroulent derrière l'élastique.
    if (nom === 'haute' || nom === 'bas') {
      const haut=nom==='haute', noeud=garde['lien'+nom] ??= toucher(unit(haut?[0,.81,-.59]:[0,-.47,-.88]));
      const {p:T,n:N}=sur(noeud), X=[1,0,0], Y=unit(croix(X,N)), centre=plus(T,N,.014);
      const liste=rac(.31,.002);
      for(const q of liste) {
        const h=hasard(q.k),a=2.39996*q.k,r=.012*Math.sqrt((q.k+.5)/liste.length);
        const radial=u=>plus(fois(X,Math.cos(u)),Y,Math.sin(u));
        const tenu=plus(centre,radial(a),r);
        const chemin=garde[nom+q.k] ??= Array.from({length:17},(_,j)=>{
          const u=j/16, d=plus(fois(q.d,1-u),noeud.d,u);
          return toucher(unit(plus(d,[Math.sign(q.q[0])*.65,.83,0],Math.sin(u*PI))));
        }).filter(Boolean);
        const pts=chemin.map(sur), l=pts.map(({p,n},k)=>{
          const u=k/(pts.length-1),e=pas(.76,1,u);
          return plus(fois(plus(p,n,.0015+.003*h+.002*Math.sin(u*PI)),1-e),tenu,e);
        });
        if(haut) l.push(...tomber(sous,{p:tenu,d:plus(N,radial(a),r*31),long:.203+.044*h,n:34,r:.006,couche:.007,souple:.195,
          tire:x=>[-x[0]*2,-1,.37*pas(-.094,-.14,x[2])-.08]}).slice(1));
        else for(let j=1;j<=30;j++){
          const u=j/30;
          l.push(plus(plus(centre,N,.046*Math.sin(u*PI/2)),radial(a+3.45*u),r*(1-u)+(.019+.005*h)*Math.sin(PI*u)));
        }
        tube(l,{r:e=>.0058*(1-.38*Math.exp(-900*(e-.32)**2)),sorte:MECHE,graine:h,plat:.78,bout:haut?.28:.06,fin:.19,
          dehors:k=>k<pts.length-2?pts[k].n:moins(l[k],centre),ombre:e=>mix(.65,1,pas(0,.20,e))});
      }
      const cercle=Array.from({length:25},(_,k)=>plus(plus(centre,X,.014*Math.cos(k*PI/12)),Y,.014*Math.sin(k*PI/12)));
      tube(cercle,{r:.004,sorte:LIEN,graine:0,dehors:k=>moins(cercle[k],centre),bout:0});
    }

    if (nom === 'afro') {   // des couches de plus en plus claires, comme une fourrure : le bord est duveteux
      const A = 60, H = 32, F = 13, face = garde.face ??= unit(croix(unit(croix(SOMMET, [0, 0, 1])), SOMMET)), cote = unit(croix(SOMMET, [0, 0, 1])), grille = garde.grille ??= Array.from({ length: (H + 1) * (A + 1) }, (_, i) => { const a = .02 + Math.floor(i / (A + 1)) / H * 2.15, z = (i % (A + 1)) / A * 2 * PI; return toucher(unit(plus(plus(fois(SOMMET, Math.cos(a)), face, Math.sin(a) * Math.cos(z)), cote, Math.sin(a) * Math.sin(z)))); });
      const bord = grille.map(q => { if (!q) return null; const { p, n } = sur(q), d = unit(moins(p, M)), b = pas(-.0035, .012, q.q[1] - ligne(Math.abs(q.q[0]), q.q[2])), R = 1 / Math.hypot(d[0] / .078, d[1] / .092, d[2] / .086), e = Math.max(.004, R - Math.hypot(...moins(p, M))) * Math.sqrt(b); return { p, n: unit(plus(n, d, 1.2)), d, e, b }; });
      for (let f = 0; f < F; f++) { const k = f / (F - 1), base = v.length / TAILLE;
        bord.forEach((q, i) => { if (!q) { v.push(...M, 0, 1, 0, 1, 0, 0, 0, 0, AFRO, 0, 0, 1); return; } v.push(...plus(q.p, q.d, .0006 + q.e * k), ...q.n, ...q.d, 0, k, AFRO, q.b, 1, 1); });
        for (let h = 0; h < H; h++) for (let a = 0; a < A; a++) { const o = h * (A + 1) + a; const l = [o, o + 1, o + A + 1, o + A + 2].map(x => bord[x]); if (!l.every(Boolean) || !l.some(x => x.b > 0)) continue; t.push(base + o, base + o + 1, base + o + A + 1, base + o + 1, base + o + A + 2, base + o + A + 1); } }
    }
    return v.length ? { points: new Float32Array(v), triangles: new Uint16Array(t) } : null;
  }
  // une courbe plus fine que le calcul
  function lisse(l, k) { if (k < 2) return l; const r = []; for (let i = 0; i < l.length - 1; i++) { const a = l[Math.max(0, i - 1)], b = l[i], c = l[i + 1], d = l[Math.min(l.length - 1, i + 2)]; for (let e = 0; e < k; e++) { const u = e / k, u2 = u * u, u3 = u2 * u; r.push([0, 1, 2].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * u + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * u2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * u3))); } } r.push(l[l.length - 1]); return r; }

  const VS = `attribute vec3 p,n,d;attribute vec4 i;attribute vec2 o;uniform mat4 vp;uniform float tour,decale;uniform vec4 alors,ici;varying vec3 er,tg,vp3,repos;varying vec4 info;varying vec2 omb;
void main(){float s=sin(tour),k=cos(tour);mat3 r=mat3(k,0.,-s,0.,1.,0.,s,0.,k);repos=p-alors.xyz;vec3 q=r*(repos*(ici.w/alors.w)+ici.xyz);q.x+=decale;vp3=q;er=r*n;tg=r*d;info=i;omb=o;gl_Position=vp*vec4(q,1.);}`;
  const FS = `precision highp float;varying vec3 er,tg,vp3,repos;varying vec4 info;varying vec2 omb;uniform vec3 oeil,crin,ton,contre,reflet;uniform float lever,intensite;
float ha(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float bruit(vec3 p){vec3 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(mix(ha(i),ha(i+vec3(1,0,0)),f.x),mix(ha(i+vec3(0,1,0)),ha(i+vec3(1,1,0)),f.x),f.y),mix(mix(ha(i+vec3(0,0,1)),ha(i+vec3(1,0,1)),f.x),mix(ha(i+vec3(0,1,1)),ha(i+vec3(1,1,1)),f.x),f.y),f.z);}
// trois brins qui passent l'un sur l'autre : jusqu'où va le plus en avant, lequel c'est, et où l'on est dessus
vec3 tresse(float u,float f){vec2 d=vec2(cos(u),sin(u));float R=.2,q=0.,k=0.;for(int j=0;j<3;j++){float a=f+float(j)*2.0944;vec2 c=vec2(.58*sin(a),.28*sin(2.*a));float b=dot(c,d),D=.2-dot(c,c)+b*b;if(D>0.){float t=b+sqrt(D);if(t>R){R=t;k=a;q=(d.x*t-c.x)/.447;}}}return vec3(R,k,q);}
float lock(float u,float f,float g){return .17*bruit(vec3(cos(u)*1.3+g*37.,sin(u)*1.3,f*.42))+.07*bruit(vec3(cos(u)*3.4+g*11.,sin(u)*3.4,f*1.5))+.030*sin(u*3.+f*1.1+g*20.);}
void main(){if(vp3.y>lever)discard;
float sorte=info.z,g=info.w,ao=omb.x,mat=0.,raie=1.;vec3 n=normalize(er),T=normalize(tg),e=normalize(oeil-vp3),c=crin;
if(sorte<.5){float f=info.y+g*6.,h=.05;vec3 a=tresse(info.x,f),b=tresse(info.x+h,f),z=tresse(info.x,f+h);vec3 eu=cross(T,n),B=cos(info.x)*n-sin(info.x)*eu;
  n=normalize(n-clamp((b.x-a.x)/h/a.x,-1.6,1.6)*eu-clamp((z.x-a.x)/h*1.208,-1.6,1.6)*T);T=normalize(T+.70*cos(a.y)*B);
  ao*=mix(1.,.30,pow(abs(a.z),3.));raie=.80+.20*sin(a.z*17.+g*9.)+.18*(bruit(vec3(a.z*13.,f*1.1,g*50.))-.5);}
else if(sorte<1.5){float h=.16,a=lock(info.x,info.y,g),b=lock(info.x+h,info.y,g),z=lock(info.x,info.y+h,g);vec3 eu=cross(T,n);n=normalize(n-clamp((b-a)/h,-1.,1.)*1.9*eu-clamp((z-a)/h,-1.,1.)*1.9*T);
  ao*=.58+2.3*a;mat=1.;raie=.74+.52*bruit(vec3(cos(info.x)*7.+g*90.,sin(info.x)*7.,info.y*1.9));}
else if(sorte<2.5){raie=.82+.18*sin(info.x*4.+g*30.);}
else if(sorte<3.5){if(g<.06)discard;float k=info.y;vec3 d=normalize(repos+vec3(0.,.005,.013));vec3 q=d*86.+.9*vec3(sin(k*9.+d.y*60.),cos(k*8.+d.z*50.),sin(k*7.+d.x*55.));float touffe=bruit(d*15.)*.16+bruit(d*34.)*.16;float brin=ha(floor(q));
  if(k>.02&&brin*.62+.30<k-.10+touffe*.9)discard;if(k>.86+touffe*.44)discard;n=normalize(n+.55*vec3(ha(floor(q)+3.)-.5,ha(floor(q)+7.)-.5,ha(floor(q)+11.)-.5)+1.5*(touffe-.16)*d);ao=mix(.10,1.,k*k)*(.62+2.4*touffe);mat=1.;raie=.72+.56*ha(floor(q*1.7));}
else{c=ton;mat=1.;raie=.85+.15*sin(info.y*9.);}
if(dot(n,e)<0.)n=normalize(n-1.02*dot(n,e)*e);
vec3 L=normalize(vec3(-.48,.62,.62)),H=normalize(L+e),L2=normalize(vec3(.8,.15,.55)),H2=normalize(L2+e);float nl=dot(n,L),doux=clamp((nl+.45)/1.45,0.,1.),haut=.5+.5*n.y,fil=max(dot(n,L2),0.);
vec3 lum=vec3(.15,.155,.17)*(.35+.75*haut)+vec3(1.,.965,.915)*(doux*doux*.50+max(nl,0.)*.58)+vec3(.34,.38,.46)*fil*.30;
float st=dot(T,H),s1=sqrt(max(0.,1.-st*st)),t2=dot(T,H2),s2=sqrt(max(0.,1.-t2*t2));
float eclat=(pow(s1,mix(46.,9.,mat))*max(nl+.15,0.)*mix(.062,.010,mat)+pow(s1,mix(13.,5.,mat))*max(nl+.2,0.)*mix(.014,.007,mat)+pow(s2,18.)*fil*mix(.018,.004,mat))*raie;
vec3 lin=(c*1.25+vec3(.0016,.0012,.0010)*(1.-step(3.5,sorte)))*lum*raie*ao+eclat*ao*mix(vec3(1.,.93,.86),normalize(c+.02)*1.4,.45);
vec3 col=pow(max(lin,0.),vec3(.6455));
float face=max(dot(n,e),0.),bord=pow(1.-face,2.6),arriere=max(dot(n,normalize(vec3(.7,.35,-.65))),0.),autre=max(dot(n,normalize(vec3(-.8,.2,-.5))),0.);
col+=vec3(1.,.80,.62)*(bord*.17*(.15+arriere+autre)+pow(arriere,3.)*.055+pow(autre,4.)*.04)*(.2+.8*ao);
float bD=pow(max(0.,dot(n,normalize(vec3(.92,.24,-.26)))),2.),bG=pow(max(0.,dot(n,normalize(vec3(-.92,.1,-.28)))),2.);
col*=1.-intensite*.21;col+=intensite*(contre*bD+reflet*bG)*(.55+.4*bord)*(.3+.7*ao);
gl_FragColor=vec4(pow(max(col,0.),vec3(.7045)),1.);}`;

  /* Dessine la coiffure dans la vue 3D du corps. Une place par silhouette (« maintenant » et « avant »). Pendant qu'un curseur bouge, la coiffure suit la tête ; elle retombe sur les épaules dès qu'il s'arrête. */
  function monter(gl, programme, forme, repos, femme) {
    const attaches = avatarAttaches(forme), places = [{}, {}], corps = { repos, triangles: forme.fins, n: forme.N, saut: 6, bras: i => { const j = i < forme.N ? (i < forme.n ? i : i - forme.nk) : -1; return j < 0 ? (repos[3 * i + 1] > .875 ? (corps.bras(forme.aretes[2 * (i - forme.N)]) + corps.bras(forme.aretes[2 * (i - forme.N) + 1])) / 2 : 1) : forme.muscles[7 * forme.n + j] / 255; } };
    let moteur;
    return (style, place, din, version, pose, { vp, oeil, tour, decale, lever }) => {
      const nom = Object.keys(NUMERO).find(k => NUMERO[k] === style.coiffure); if (!nom) return;
      const c = places[place], tete = attaches(din)[0];
      if (c.nom !== nom || (pose && c.version !== version)) {
        const geo = coiffer(nom, { ...corps, din }, femme); c.nom = nom; c.version = version; c.taille = geo ? geo.triangles.length : 0; c.tete = tete; if (!c.taille) return;
        c.v ??= gl.createBuffer(); c.i ??= gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, c.v); gl.bufferData(gl.ARRAY_BUFFER, geo.points, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.triangles, gl.DYNAMIC_DRAW);
      }
      if (!c.taille) return; moteur ??= programme(VS, FS); const u = moteur.u;
      gl.useProgram(moteur.p); gl.uniformMatrix4fv(u.vp, false, vp); gl.uniform3fv(u.oeil, oeil); gl.uniform4fv(u.alors, c.tete); gl.uniform4fv(u.ici, tete); gl.uniform1f(u.tour, tour); gl.uniform1f(u.decale, decale); gl.uniform1f(u.lever, lever);
      gl.uniform3fv(u.crin, style.crin.map(x => Math.max(.004, x))); gl.uniform3fv(u.ton, style.tissu); gl.uniform3fv(u.contre, style.lampe[0]); gl.uniform3fv(u.reflet, style.lampe[1]); gl.uniform1f(u.intensite, style.lampe[2]);
      gl.bindBuffer(gl.ARRAY_BUFFER, c.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c.i); const ouverts = [];
      for (const [q, d, n] of [['p', 0, 3], ['n', 3, 3], ['d', 6, 3], ['i', 9, 4], ['o', 13, 2]]) { const k = moteur.a(q); if (k < 0) continue; gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 4 * TAILLE, 4 * d); ouverts.push(k); }
      gl.drawElements(gl.TRIANGLES, c.taille, gl.UNSIGNED_SHORT, 0); for (const k of ouverts) gl.disableVertexAttribArray(k);
    };
  }
  return { NUMERO, coiffer, monter, CASES, RANG, TAILLE };
})();
if (typeof module !== 'undefined') module.exports = Coiffures;
