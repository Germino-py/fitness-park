'use strict';
/* Les exercices de base et leur geste dessiné. Chaque geste a une position de départ et une position d'arrivée :
   on donne l'épaule, la hanche, la main et le pied ; le coude et le genou se calculent, les os gardent donc leur longueur.
   Repère du dessin : 240 de large, 200 de haut, le sol est à 178. */
const EXOS = (() => {
  const C = Math.cos, S = Math.sin, sol = 178;
  const os = { tronc: 50, cuisse: 42, tibia: 42, bras: 29, avant: 28 };
  const entre = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // le point du milieu d'un membre à deux os ; sens = de quel côté il plie
  function pli(a, b, l1, l2, sens) {
    let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    const m = Math.min(d, l1 + l2 - .3), x = (l1 * l1 - l2 * l2 + m * m) / (2 * m), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)) * sens;
    dx /= d; dy /= d;
    const p = [a[0] + dx * x - dy * h, a[1] + dy * x + dx * h];
    return [p, [a[0] + dx * m, a[1] + dy * m]];
  }
  const L = (p, w, c) => `<path d="M${p.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}" stroke="${c}" stroke-width="${w}"/>`;
  const R = (x, y, w, h, r, c) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const O = (x, y, r, c, plus = '') => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${c}" ${plus}/>`;
  const gris = '#6b717c', fonce = '#454a53', peau = '#e9ebef', ombre = '#9aa0ab', vif = '#5b74ff';
  const haltere = (p, face) => face ? O(p[0], p[1], 9, '#fff') + O(p[0], p[1], 3.5, gris) : R(p[0] - 13, p[1] - 7, 8, 14, 3, '#fff') + R(p[0] + 5, p[1] - 7, 8, 14, 3, '#fff') + R(p[0] - 6, p[1] - 2, 12, 4, 1, ombre);

  /* p = {ep, ha, main, pied, main2?, pied2?, tete?} ; o = {coude, genou, accent, avant(p), derriere(p)} */
  function figure(p, o) {
    const [co, ma] = pli(p.ep, p.main, os.bras, os.avant, o.coude ?? 1), [ge, pi] = pli(p.ha, p.pied, os.cuisse, os.tibia, o.genou ?? -1);
    const m2 = p.main2 || p.main, p2 = p.pied2 || p.pied, dec = o.plat ? 0 : 5;
    const [co2, ma2] = pli([p.ep[0] + dec, p.ep[1]], [m2[0] + (p.main2 ? 0 : dec), m2[1]], os.bras, os.avant, o.coude2 ?? o.coude ?? 1);
    const [ge2, pi2] = pli([p.ha[0] + dec, p.ha[1]], [p2[0] + (p.pied2 ? 0 : dec + 3), p2[1]], os.cuisse, os.tibia, o.genou2 ?? o.genou ?? -1);
    const ang = Math.atan2(p.ep[1] - p.ha[1], p.ep[0] - p.ha[0]) + (o.cou || 0), te = o.tete || [p.ep[0] + C(ang) * 23, p.ep[1] + S(ang) * 23];
    const v = o.accent || '', cj = v.includes('jambe') ? vif : peau, cf = v.includes('fesse') ? vif : cj, cb = v.includes('bras') ? vif : peau, ct = v.includes('tronc') ? vif : peau;
    const orteil = (k, q, c) => { const a = o.pointe ?? 0; return L([q, [q[0] + 11 * C(a), q[1] + 11 * S(a)]], 8, c); };
    return (o.derriere ? o.derriere(p, { ma, pi }) : '') +
      L([[p.ep[0] + dec, p.ep[1]], co2, ma2], 9, ombre) + L([[p.ha[0] + dec, p.ha[1]], ge2, pi2], 12, ombre) + orteil(ge2, pi2, ombre) +
      L([p.ha, p.ep], 21, ct) + L([p.ha, ge], 14, cf) + L([ge, pi], 11, cj) + orteil(ge, pi, cj) +
      O(te[0], te[1], 12, peau) +
      (o.milieu ? o.milieu(p, { ma, pi }) : '') + L([p.ep, co, ma], 10, cb) + O(ma[0], ma[1], 5.5, peau) + (o.devant ? o.devant(p, { ma, pi, te }) : '');
  }
  const banc = (x, y, l) => R(x, y, l, 9, 4, fonce) + R(x + 10, y + 8, 6, sol - y - 8, 2, fonce) + R(x + l - 16, y + 8, 6, sol - y - 8, 2, fonce);
  const pile = (x, haut, monte) => R(x, haut, 34, sol - haut, 4, '#24272d') + R(x + 5, sol - 44 - monte, 24, 40, 3, gris) + `<path d="M${x + 17} ${haut + 6}V${sol - 44 - monte}" stroke="${ombre}" stroke-width="2"/>`;
  const cable = pts => `<path d="M${pts.map(q => q.map(v => (+v).toFixed(1)).join(' ')).join('L')}" stroke="${ombre}" stroke-width="2"/>`;

  // d = départ, a = arrivée, o = options du dessin, s = durée d'un aller-retour (secondes)
  const gestes = {
    squat: { s: 3.4, o: { accent: 'jambe fesse', genou: -1, coude: 1, devant: (p, { ma }) => R(ma[0] - 5, ma[1] - 14, 10, 28, 4, '#fff') },
      d: { ep: [112, 41], ha: [109, 90.5], main: [128, 59], pied: [108, 173] }, a: { ep: [118, 84], ha: [84, 128], main: [136, 100], pied: [108, 173] } },
    presse: { s: 3.2, o: { accent: 'jambe fesse', genou: -1, coude: 1, pointe: -1.15, cou: -.1,
      derriere: (p, { pi }) => R(34, 160, 92, 10, 4, fonce) + R(52, 168, 8, 10, 2, fonce) + R(106, 168, 8, 10, 2, fonce) + `<path d="M62 152L40 92" stroke="${fonce}" stroke-width="13"/><path d="M130 176L220 86" stroke="${fonce}" stroke-width="6"/>` + `<path d="M${pi[0] - 4} ${pi[1] + 14}L${pi[0] + 24} ${pi[1] - 36}" stroke="${gris}" stroke-width="10"/>` + O(pi[0] + 28, pi[1] + 6, 17, '#fff') + O(pi[0] + 28, pi[1] + 6, 5, gris) },
      d: { ep: [60, 98], ha: [80, 143], main: [92, 146], pied: [124, 122] }, a: { ep: [60, 98], ha: [80, 143], main: [92, 146], pied: [146, 98] } },
    tirage: { s: 3.2, o: { accent: 'bras tronc', coude: 1, coude2: 1, genou: -1,
      derriere: (p, { ma }) => pile(180, 18, (ma[1] - 32) * .8) + R(70, 16, 128, 7, 3, fonce) + cable([[108, 22], [108, ma[1] - 6]]) + banc(74, 134, 50) + R(128, 116, 26, 9, 4, fonce) + R(146, 120, 6, 58, 2, fonce),
      devant: (p, { ma }) => R(ma[0] - 26, ma[1] - 9, 52, 6, 3, '#fff') },
      d: { ep: [96, 78], ha: [96, 127], main: [106, 24], pied: [138, 173] }, a: { ep: [92, 79], ha: [96, 127], main: [112, 74], pied: [138, 173] } },
    rowing: { s: 3, o: { accent: 'bras tronc', coude: 1, genou: -1, pointe: -1.2,
      derriere: (p, { ma }) => pile(196, 60, (170 - ma[0]) * .5) + cable([[ma[0], ma[1]], [196, 118]]) + R(40, 150, 70, 9, 4, fonce) + R(52, 158, 7, 20, 2, fonce) + `<path d="M168 172L176 128" stroke="${gris}" stroke-width="8"/>`,
      devant: (p, { ma }) => R(ma[0] - 3, ma[1] - 10, 6, 20, 3, '#fff') },
      d: { ep: [88, 95], ha: [78, 143], main: [140, 112], pied: [158, 154] }, a: { ep: [74, 94], ha: [78, 143], main: [98, 118], pied: [158, 154] } },
    developpe: { s: 3, o: { accent: 'bras', coude: 1, genou: -1,
      derriere: () => R(60, 134, 48, 9, 4, fonce) + R(80, 142, 8, 36, 2, fonce) + `<path d="M66 132L58 60" stroke="${fonce}" stroke-width="13"/>` + R(24, 44, 26, 134, 4, '#24272d'),
      devant: (p, { ma }) => `<path d="M36 66L${ma[0]} 56V${ma[1]}" stroke="${gris}" stroke-width="6"/>` + R(ma[0] - 4, ma[1] - 11, 8, 22, 4, '#fff') },
      d: { ep: [76, 78], ha: [84, 127], main: [96, 88], pied: [126, 173] }, a: { ep: [76, 78], ha: [84, 127], main: [131, 84], pied: [126, 173] } },
    epaules: { s: 3, o: { accent: 'bras', coude: -1, genou: -1,
      derriere: () => R(78, 134, 48, 9, 4, fonce) + R(98, 142, 8, 36, 2, fonce) + `<path d="M84 132L80 70" stroke="${fonce}" stroke-width="12"/>`,
      devant: (p, { ma }) => haltere(ma) },
      d: { ep: [98, 78], ha: [100, 127], main: [110, 60], pied: [142, 173] }, a: { ep: [98, 78], ha: [100, 127], main: [101, 23], pied: [142, 173] } },
    curl: { s: 2.8, o: { accent: 'bras', coude: 1, genou: -1, devant: (p, { ma }) => haltere(ma, true) },
      d: { ep: [114, 41], ha: [112, 90.5], main: [121, 96], pied: [111, 173] }, a: { ep: [114, 41], ha: [112, 90.5], main: [135, 49], pied: [111, 173] } },
    triceps: { s: 2.8, o: { accent: 'bras', coude: 1, genou: -1, derriere: (p, { ma }) => pile(176, 16, (ma[1] - 76) * .7) + R(132, 14, 60, 7, 3, fonce) + cable([[138, 20], [ma[0], ma[1]]]),
      devant: (p, { ma }) => R(ma[0] - 11, ma[1] - 3, 22, 6, 3, '#fff') },
      d: { ep: [106, 43], ha: [98, 91.5], main: [133, 69], pied: [96, 173] }, a: { ep: [106, 43], ha: [98, 91.5], main: [122, 97], pied: [96, 173] } },
    pont: { s: 3.2, o: { accent: 'fesse', coude: -1, genou: -1, plat: true, tete: [41, 165], derriere: () => R(24, sol, 192, 5, 2, vif + '55') },
      d: { ep: [64, 166], ha: [114, 166], main: [112, 171], pied: [150, 172] }, a: { ep: [66, 166], ha: [111, 144], main: [114, 171], pied: [150, 172] } },
    gainage: { s: 4, tient: true, o: { accent: 'tronc', coude: -1, genou: 1, pointe: -1.6, plat: true, derriere: () => R(24, sol, 192, 5, 2, vif + '55') },
      d: { ep: [80, 142], ha: [129, 150], main: [102, 172], pied: [210, 170] }, a: { ep: [80, 140], ha: [129, 148.5], main: [102, 172], pied: [210, 170] } },
    fente: { s: 3.4, o: { accent: 'jambe fesse', genou: -1, genou2: -1, coude: 1, devant: (p, { ma }) => haltere(ma, true) },
      d: { ep: [110, 41], ha: [110, 91], main: [113, 97], pied: [110, 173], pied2: [108, 173] }, a: { ep: [112, 80], ha: [108, 130], main: [114, 136], pied: [132, 173], pied2: [54, 168] } },
    roumain: { s: 3.4, o: { accent: 'jambe fesse', genou: -1, coude: 1, devant: (p, { ma }) => haltere(ma, true) },
      d: { ep: [112, 41], ha: [109, 90.5], main: [120, 96], pied: [108, 173] }, a: { ep: [138, 76], ha: [95, 99], main: [136, 134], pied: [108, 173] } },
    extension: { s: 3, o: { accent: 'jambe', genou: -1, coude: 1, pointe: -.7,
      derriere: () => R(62, 126, 62, 9, 4, fonce) + R(84, 134, 8, 44, 2, fonce) + `<path d="M68 124L58 58" stroke="${fonce}" stroke-width="13"/>`,
      devant: (p, { pi }) => O(pi[0] + 8, pi[1] - 6, 9, '#fff') + O(pi[0] + 8, pi[1] - 6, 3, gris) },
      d: { ep: [76, 68], ha: [86, 117], main: [90, 122], pied: [124, 159] }, a: { ep: [76, 68], ha: [86, 117], main: [90, 122], pied: [168, 112] } },
    pompe: { s: 3, o: { accent: 'bras tronc', coude: -1, genou: 1, pointe: -.9, derriere: () => banc(142, 128, 70) },
      d: { ep: [136, 80], ha: [103, 118], main: [156, 126], pied: [46, 172] }, a: { ep: [147, 101], ha: [109, 133], main: [156, 126], pied: [46, 172] } },
    chien: { s: 3.6, o: { accent: 'tronc fesse', coude: -1, genou: 1, pointe: 2.9, plat: true, derriere: () => R(24, sol, 192, 5, 2, vif + '55') },
      d: { ep: [134, 124], ha: [84, 126], main: [134, 173], pied: [44, 172], main2: [136, 173], pied2: [44, 172] }, a: { ep: [134, 122], ha: [84, 124], main: [186, 112], pied: [16, 116], main2: [136, 173], pied2: [44, 172] } },
    velo: { s: 1.6, cycle: (t, p) => { const a = t * 2 * Math.PI, c = [118, 150], r = 15; return { ...p, pied: [c[0] + r * C(a), c[1] + r * S(a)], pied2: [c[0] - r * C(a), c[1] - r * S(a)] }; },
      o: { accent: 'jambe', genou: -1, coude: 1, derriere: p => `<path d="M88 88V104L118 150L164 142L152 82M118 150H70M164 142L186 172M70 150L56 174" stroke="${fonce}" stroke-width="8"/>` + R(74, 82, 30, 9, 4, gris) + O(166, 146, 24, '#24272d') + O(166, 146, 15, gris) + `<path d="M144 78H164" stroke="#fff" stroke-width="7"/>` + O(118, 150, 6, '#fff') },
      d: { ep: [112, 36], ha: [92, 80], main: [152, 74], pied: [118, 165] }, a: { ep: [112, 36], ha: [92, 80], main: [152, 74], pied: [118, 165] } },
    marche: { s: 1.5, cycle: (t, p) => { const a = t * 2 * Math.PI, f = b => [106 + 24 * C(b), 164 - 11 * Math.max(0, S(b))]; return { ...p, ep: [112, 40 + S(2 * a)], pied: f(a), pied2: f(a + Math.PI), main: [116 - 17 * C(a), 90], main2: [116 + 17 * C(a), 90] }; },
      o: { accent: 'jambe', genou: -1, coude: 1, derriere: () => R(44, 170, 140, 10, 5, fonce) + `<path d="M178 172L166 84" stroke="${fonce}" stroke-width="8"/>` + `<path d="M150 88L170 78" stroke="#fff" stroke-width="7"/>` },
      d: { ep: [112, 40], ha: [108, 89], main: [120, 90], pied: [108, 172] }, a: { ep: [112, 40], ha: [108, 89], main: [120, 90], pied: [108, 172] } },
  };
  function dessin(cle, t) {   // t : de 0 à 1, un aller-retour complet
    const g = gestes[cle]; if (!g) return '';
    let p;
    if (g.cycle) p = g.cycle(t, g.d);
    else {
      // descendre, tenir un instant, remonter, souffler
      const x = t < .42 ? t / .42 : t < .52 ? 1 : t < .92 ? 1 - (t - .52) / .4 : 0, k = x * x * (3 - 2 * x);
      p = {}; for (const c in g.d) p[c] = entre(g.d[c], g.a[c], k);
    }
    return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${figure(p, g.o)}</g>`;
  }

  // nom, zone, matériel, consignes, l'erreur à éviter, et par quoi le remplacer si la machine est prise
  const liste = {
    squat: ['Squat avec haltère', 'Jambes', 'Un haltère', ['Pieds largeur d’épaules, haltère contre la poitrine.', 'Descends comme pour t’asseoir, dos droit.', 'Pousse dans les talons pour remonter.'], 'Les genoux qui rentrent vers l’intérieur.', ['presse', 'fente']],
    presse: ['Presse à cuisses', 'Jambes', 'Machine', ['Dos et bassin collés au dossier.', 'Plie les genoux jusqu’à environ 90 degrés.', 'Pousse sans verrouiller les genoux en haut.'], 'Le bas du dos qui se décolle.', ['squat', 'extension']],
    fente: ['Fente arrière', 'Jambes', 'Haltères ou rien', ['Recule un pied, buste droit.', 'Descends le genou arrière vers le sol.', 'Pousse sur le pied avant pour revenir. Alterne.'], 'Un trop petit pas, qui fait partir le genou loin devant.', ['squat', 'presse']],
    roumain: ['Soulevé de terre roumain', 'Cuisses et fessiers', 'Haltères', ['Genoux à peine pliés, haltères contre les cuisses.', 'Recule les fesses, dos plat, jusqu’aux tibias.', 'Serre les fessiers pour te redresser.'], 'Le dos qui s’arrondit.', ['pont', 'presse']],
    extension: ['Extension de jambes', 'Cuisses', 'Machine', ['Genoux au bord du siège, boudin sur les chevilles.', 'Tends les jambes sans à-coup.', 'Redescends lentement.'], 'Donner de l’élan avec le bassin.', ['squat', 'presse']],
    pont: ['Pont de fessiers', 'Fessiers', 'Un tapis', ['Allonge-toi, genoux pliés, pieds à plat.', 'Monte le bassin en serrant les fessiers.', 'Tiens une seconde en haut, puis redescends.'], 'Creuser le bas du dos pour monter plus haut.', ['roumain', 'presse']],
    tirage: ['Tirage vertical', 'Dos', 'Machine', ['Cale tes cuisses, attrape la barre un peu plus large que les épaules.', 'Tire la barre vers le haut de la poitrine.', 'Remonte en contrôlant, bras presque tendus.'], 'Se balancer en arrière pour tirer.', ['rowing', 'curl']],
    rowing: ['Tirage horizontal', 'Dos', 'Machine', ['Assis, dos droit, genoux un peu pliés.', 'Tire la poignée vers le nombril, serre les omoplates.', 'Reviens lentement, sans arrondir le dos.'], 'Tirer avec le bas du dos au lieu des bras.', ['tirage', 'roumain']],
    developpe: ['Développé assis', 'Poitrine', 'Machine', ['Poignées à hauteur de poitrine, dos collé.', 'Pousse devant toi en soufflant.', 'Reviens lentement, sans laisser claquer le poids.'], 'Les épaules qui montent vers les oreilles.', ['pompe', 'epaules']],
    pompe: ['Pompes sur banc', 'Poitrine', 'Un banc', ['Mains sur le banc, corps bien droit.', 'Descends la poitrine vers le banc.', 'Pousse pour remonter. Plus c’est haut, plus c’est facile.'], 'Le bassin qui s’affaisse.', ['developpe', 'epaules']],
    epaules: ['Développé épaules', 'Épaules', 'Haltères', ['Assis, dos collé, haltères à hauteur d’oreilles.', 'Pousse au-dessus de la tête.', 'Redescends lentement jusqu’aux oreilles.'], 'Cambrer le dos en poussant.', ['developpe', 'pompe']],
    curl: ['Curl biceps', 'Bras', 'Haltères', ['Debout, coudes collés au corps.', 'Monte les haltères sans bouger les coudes.', 'Redescends lentement.'], 'Prendre de l’élan avec le dos.', ['tirage', 'rowing']],
    triceps: ['Extension triceps', 'Bras', 'Poulie', ['Debout, coudes collés au corps.', 'Pousse la poignée vers le bas, bras tendus.', 'Remonte jusqu’à 90 degrés, pas plus.'], 'Les coudes qui s’écartent.', ['pompe', 'developpe']],
    gainage: ['Gainage', 'Ventre', 'Un tapis', ['Sur les avant-bras, coudes sous les épaules.', 'Corps droit des épaules aux talons.', 'Serre le ventre et respire normalement.'], 'Les fesses trop hautes ou le dos creusé.', ['chien', 'pont'], 1],
    chien: ['Bras et jambe opposés', 'Ventre et dos', 'Un tapis', ['À quatre pattes, dos plat.', 'Tends un bras et la jambe opposée.', 'Tiens deux secondes, puis change de côté.'], 'Le bassin qui tourne.', ['gainage', 'pont']],
    velo: ['Vélo', 'Échauffement', 'Vélo', ['Règle la selle à hauteur de hanche.', 'Pédale tranquillement : tu dois pouvoir parler.', 'Accélère un peu sur la dernière minute.'], 'Partir trop vite.', ['marche'], 1],
    marche: ['Marche sur tapis', 'Échauffement', 'Tapis de course', ['Commence à plat, à ton rythme.', 'Monte un peu la pente si c’est trop facile.', 'Lâche les barres et balance les bras.'], 'Regarder ses pieds.', ['velo'], 1],
  };
  const par = {};
  for (const [k, v] of Object.entries(liste)) par[k] = { k, nom: v[0], zone: v[1], mat: v[2], etapes: v[3], piege: v[4], alt: v[5], temps: !!v[6], poids: !['pont', 'gainage', 'chien', 'pompe', 'velo', 'marche'].includes(k) };

  const x = (k, series, reps, repos) => ({ k, nom: par[k].nom, series, reps, repos, ...(par[k].temps ? { temps: true } : {}) });
  // le programme de départ : trois séances pour débuter, que le coach modifie comme il veut
  // une semaine de départ par objectif ; les numéros diffèrent, pour qu'une séance faite dans une équipe ne coche rien dans une autre
  const velo = () => x('velo', 1, 300, 30), marche = () => x('marche', 1, 300, 30);
  const departs = {
    bas: () => [
      { id: 'b1', titre: 'Fessiers et cuisses', exos: [velo(), x('squat', 3, 10, 75), x('roumain', 3, 10, 75), x('pont', 3, 12, 60), x('extension', 2, 12, 60), x('gainage', 3, 20, 45)] },
      { id: 'b2', titre: 'Haut du corps et fessiers', exos: [marche(), x('developpe', 3, 10, 75), x('tirage', 3, 10, 75), x('epaules', 2, 10, 75), x('pont', 3, 12, 60), x('chien', 3, 8, 45)] },
      { id: 'b3', titre: 'Jambes complètes', exos: [velo(), x('presse', 3, 10, 75), x('fente', 3, 10, 60), x('roumain', 3, 10, 75), x('pont', 3, 12, 60), x('gainage', 3, 20, 45)] }],
    haut: () => [
      { id: 'h1', titre: 'Poitrine et épaules', exos: [marche(), x('developpe', 3, 10, 75), x('epaules', 3, 10, 75), x('pompe', 3, 8, 75), x('triceps', 3, 12, 60), x('gainage', 3, 20, 45)] },
      { id: 'h2', titre: 'Dos et bras', exos: [velo(), x('tirage', 3, 10, 75), x('rowing', 3, 10, 75), x('curl', 3, 12, 60), x('triceps', 2, 12, 60), x('chien', 3, 8, 45)] },
      { id: 'h3', titre: 'Corps entier', exos: [velo(), x('squat', 3, 10, 75), x('developpe', 3, 10, 75), x('rowing', 3, 10, 75), x('curl', 2, 12, 60), x('gainage', 3, 20, 45)] }],
    tout: () => [
      { id: 't1', titre: 'Jambes et dos', exos: [velo(), x('squat', 3, 10, 75), x('tirage', 3, 10, 75), x('pont', 3, 12, 60), x('rowing', 3, 10, 75), x('gainage', 3, 20, 45)] },
      { id: 't2', titre: 'Haut du corps', exos: [marche(), x('developpe', 3, 10, 75), x('rowing', 3, 10, 75), x('epaules', 3, 10, 75), x('curl', 2, 12, 60), x('triceps', 2, 12, 60)] },
      { id: 't3', titre: 'Corps entier', exos: [velo(), x('presse', 3, 10, 75), x('pompe', 3, 8, 75), x('roumain', 3, 10, 75), x('tirage', 3, 10, 75), x('chien', 3, 8, 45)] }],
  };
  const depart = but => ({ mot: 'On commence doucement. Prends des poids faciles et apprends les gestes.', seances: (departs[but] || departs.tout)() });
  return { par, liste: Object.values(par), gestes, dessin, neuf: x, depart };
})();
if (typeof module !== 'undefined') module.exports = EXOS;
