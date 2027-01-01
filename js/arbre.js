'use strict';
/* L'arbre des nouveaux (demande de HMG du 01/01/2027 : « une vraie map à arbre en 2D stylée où on suit l'arbre pour voir jusqu'où les gens s'arrêtent »).
   On le lit du sol vers le haut. Un fil est une personne : il sort d'une racine (par où elle est arrivée), monte dans le tronc, et le quitte à l'étape où elle s'arrête, au bout d'une branche sèche.
   Au milieu, la couronne : une branche par page de l'appli, plus grosse quand on y va plus. Au-dessus, la première séance, puis la deuxième et la troisième.
   Rien n'est inventé : chaque épaisseur vient des totaux de js/parcours.js. L'exemple, lui, est marqué « Exemple » et ne sort pas de cet écran.
   Le dessin est un canvas ; les noms, les visages et les boutons sont de vraies balises posées dessus, pour le clavier et VoiceOver. */
const ARBRE = { pas: 88, fils: 40, noeud: { accueil: 'accueil', seance: 'seanceVue', joue: 'commence', envoyee: 'finie' } };
const ecranDe = { accueil: 'accueil', seanceVue: 'seance', commence: 'joue', serie: 'joue', finie: 'envoyee' };
const courts = { arrive: 'Ouvre le site', invite: 'Voit l’invitation', cible: 'Son objectif', modele: 'Qui montre les gestes', niveau: 'Son expérience', jours: 'Ses jours', nom: 'Son prénom', pret: 'Son plan est prêt', repeter: 'Entre dans l’appli', groupes: 'Choisit son groupe', rejoint: 'Rejoint le groupe', accueil: 'Arrive dans l’appli', seanceVue: 'Ouvre une séance', commence: 'La commence', serie: 'Fait une série', finie: 'Finit la séance', finie2: 'Finit la 2ᵉ', finie3: 'Finit la 3ᵉ' };
let arbre = null, arbreVue = 'arbre', arbreDe = '', arbreExemple = null, veilleArbre = 0;
const hasardArbre = g => () => { g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };   // le même arbre à chaque dessin
const lisse = t => t * t * (3 - 2 * t), borne = (v, a, b) => Math.max(a, Math.min(b, v)), troncX = y => 13 * Math.sin(y / 190) + 6 * Math.sin(y / 71 + 1);
const secondes = s => s < 60 ? s + '\u00a0s' : Math.floor(s / 60) + '\u00a0min' + (s % 60 ? ' ' + s % 60 + '\u00a0s' : '');

/* ---------- 1. du comptage au plan de l'arbre, sans rien dessiner */
function planArbre(d, de) {
  const avant = arrivees; arrivees = d; const { n, l, s, pire, egaux, souci } = marches(de), tous = totaux(); arrivees = avant;
  const etages = [...l, ...s].map((e, i) => ({ ...e, i, dedans: i >= l.length, cote: i % 2 ? 1 : -1 })), ia = l.length, grefe = Math.max(0, s[0].n - l.at(-1).n); etages[ia - 1].perdus = Math.max(0, l.at(-1).n - s[0].n); etages.at(-1).perdus = etages.at(-1).n;
  // les pages : combien de fois on y entre, toutes origines mêlées
  const pages = Object.keys(ECRANS_SUIVIS).filter(k => !ARBRE.noeud[k]).map(k => ({ k: 'p_' + k, page: k, t: ECRANS_SUIVIS[k], n: Object.keys(tous).reduce((a, c) => c.startsWith('v_') && c.endsWith('_' + k) ? a + tous[c] : a, 0), sorties: tous['x_' + k] || 0 }))
    .filter(p => p.n || p.sorties || ['seances', 'chat', 'aide', 'progres'].includes(p.page)).sort((a, b) => b.n - a.n).slice(0, 12);
  const gens = d.membres.filter(m => depuisLe(m.q)); for (const m of gens) if (m.oui && m.ou && m.ou[0] === 'e' && !ARBRE.noeud[m.ou[1]] && !pages.some(p => p.page === m.ou[1])) pages.push({ k: 'p_' + m.ou[1], page: m.ou[1], t: nomLieu(m.ou), n: 0, sorties: 0 });
  const corps3 = pasDuCorps(tous); pages.push({ k: 'p_moncorps', page: 'moncorps', t: 'Son corps en 3D', n: corps3.ouvre, sorties: 0, corps3 });   // sa branche compte des personnes : une feuille sèche à la mesure où l'on s'arrête, les dorées au bout pour qui l'a fini
  const rang = Math.ceil(pages.length / 2); let y = 0;
  for (const e of etages) { e.y = y; e.x = troncX(y); y += e.i === ia ? rang * 92 + 84 : e.dedans ? ARBRE.pas : 74; }
  pages.forEach((p, i) => { p.cote = i % 2 ? 1 : -1; p.y0 = etages[ia].y + 34 + Math.floor(i / 2) * 92 + (i % 2 ? 40 : 0); p.x0 = troncX(p.y0); p.x = p.cote * (132 + 18 * ((i * 7) % 3)); p.y = p.y0 + 62; });
  // d'où ils viennent : les racines
  const pub = tous.o_public_arrive || 0, ami = tous.o_ami_arrive || 0, rep = tous.deja || 0, racines = (de ? [[de, n.arrive]] : [['public', pub], ['seul', Math.max(0, l[0].n - pub - ami)], ['ami', ami]]).map(([k, v], i) => ({ k: 'r_' + k, t: { public: 'Ton lien public', ami: 'Une invitation', seul: 'Sans lien' }[k], n: v, x: de ? 0 : [-132, 0, 132][i], y: de || i === 1 ? -128 : -104 }));
  // les fils : au plus quarante, rangés pour que ceux qui partent soient toujours au bord. Aucun ne croise un autre
  const unite = Math.max(1, Math.ceil((l[0].n + grefe) / ARBRE.fils)), arrondi = v => v ? Math.max(1, Math.round(v / unite)) : 0, fils = [];
  const compte = etages.map(e => arrondi(e.n)); for (let i = compte.length - 2; i >= 0; i--) if (i !== ia - 1) compte[i] = Math.max(compte[i], compte[i + 1]);
  let rangs = []; for (let k = 0; k < compte[0]; k++) { const f = { debut: 0, rang: [], g: k }; fils.push(f); rangs.push(f); }
  etages.forEach((e, i) => {
    while (rangs.length < compte[i]) { const f = { debut: i, rang: [], g: 99 + rangs.length, greffe: true }; fils.push(f); rangs.push(f); }
    rangs.forEach((f, k) => { f.rang[i] = k - (rangs.length - 1) / 2; f.fin = i; }); e.fils = rangs.length;
    const part = rangs.length - (compte[i + 1] === undefined ? 0 : Math.min(compte[i + 1], rangs.length)), dernier = i === etages.length - 1;
    const loin = dernier ? rangs.splice(0) : e.cote < 0 ? rangs.splice(0, part) : rangs.splice(rangs.length - part).reverse(); loin.forEach((f, j) => { f.cote = dernier ? (j < loin.length / 2 ? -1 : 1) : e.cote; f.j = j; f.sur = loin.length; f.sommet = dernier; f.sec = !e.dedans; });
  });
  // une racine prend les fils dans l'ordre, sa part du total
  const total = racines.reduce((a, r) => a + r.n, 0) || 1; let vus = 0; const bas = fils.filter(f => !f.debut); for (const r of racines) { const a = Math.round(vus / total * bas.length); vus += r.n; bas.slice(a, Math.round(vus / total * bas.length)).forEach(f => f.racine = r); }
  const large = Math.max(...compte, 1), ecartFils = borne(58 / large, 1.45, 8);
  // où mettre chaque membre : la base dit combien de séances, et son parcours dit l'écran, seulement s'il l'a allumé
  const visages = {}; for (const m of gens) { const ou = m.oui && m.ou && m.ou[0] === 'e' && m.ou[1], k = m.n > 2 ? 'finie3' : m.n > 1 ? 'finie2' : m.n ? 'finie' : ou ? ARBRE.noeud[ou] || 'p_' + ou : 'accueil'; (visages[k] = visages[k] || []).push(m); }
  return { n, tous, etages, pages, racines, fils, unite, ecartFils, large, visages, gens, pire, egaux, souci, reprises: rep, ia, haut: etages.at(-1).y + 150, cime: cime(etages, pages), bas: -190, vide: !l[0].n && !s[0].n };
}
// jusqu'où l'arbre a poussé : avec peu de monde, on cadre ce qui existe, pas le vide au-dessus
const cime = (etages, pages) => { const e = etages.filter(x => x.n).at(-1); return !e ? etages.at(-1).y + 150 : Math.min(etages.at(-1).y + 150, Math.max(e.y + (e.i === etages.length - 1 ? 150 : 74), ...pages.filter(q => q.n).map(q => q.y + 40))); };
const decalage = (p, f, y) => { const e = p.etages; let i = f.debut; while (i < f.fin && e[i + 1].y <= y) i++; const a = f.rang[i]; if (i >= f.fin || y <= e[i].y) return a * p.ecartFils; const d = e[i + 1].y - e[i].y; return (a + (f.rang[i + 1] - a) * lisse(borne((y - e[i].y) / Math.min(d, 74), 0, 1))) * p.ecartFils; };
// le chemin d'un fil, point par point : racine, tronc, puis sa branche
function cheminFil(p, f, al) {
  const pts = [], y0 = p.etages[f.debut].y, y1 = p.etages[f.fin].y, X = y => troncX(y) + decalage(p, f, y), courbe = (a, b, c, d, n) => { for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; pts.push([0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k])); } };
  if (f.racine) { const r = f.racine, rx = r.x + (al() - .5) * 74, ry = r.y - al() * 52; pts.push([rx, ry]); courbe([rx, ry], [r.x * .55, r.y + 44], [X(0), -56], [X(0), 0], 14); }
  else { pts.push([p.etages[f.debut].x + 128, y0 - 46]); courbe(pts[0], [90, y0 - 8], [X(y0) + 14, y0 - 34], [X(y0), y0 + 8], 12); }
  for (let y = y0 + 20; y < y1; y += 20) pts.push([X(y), y]); pts.push([X(y1), y1]); f.pli = pts.length - 1;
  const r = f.sur > 1 ? f.j / (f.sur - 1) : .5, x = X(y1), b = f.sommet ? [x + f.cote * (16 + 92 * Math.abs(r - .5) * 2) + (al() - .5) * 20, y1 + 46 + 84 * (1 - Math.abs(r - .5) * 1.5) * (.6 + al() * .5)] : [x + f.cote * (56 + 62 * ((f.j * .618 + .35) % 1)), y1 + 6 + 48 * r + al() * 12];
  f.bout = b; courbe([x, y1], [x, y1 + (f.sommet ? 34 : 26)], [x + (b[0] - x) * .4, b[1] - 4], b, 12); return pts;
}

/* ---------- 2. le dessin */
function monterArbre(scene, p, suite, vueAvant) {
  const cv = scene.querySelector('canvas'), cx = cv.getContext('2d'), couche = scene.querySelector('.noeuds'), al = hasardArbre(7), noeuds = new Map(), calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let L = 1, Hh = 1, cam = { x: 0, y: 0, z: .3 }, but = null, elan = null, pousse = calme ? 1e9 : 0, image = 0, avant = 0, fini = false, sale = true, route = null, touches = new Map(), pince = null, bouge = false, choisi = null, pied = 190, plein = true;   // plein : on voit l'arbre entier, et il se recadre tout seul si l'écran ou le cadre du bas change
  // tout ce qui ne bouge pas est préparé une fois
  const C = { seve: ['#ff8a2e', '#ffb04d', '#f26a12', '#ffc873'], sec: ['#7d6656', '#8f7764', '#6b5648'], or: ['#ffc65c', '#ffb020', '#ffd98a'], feuille: ['#ff9d57', '#ffc65c', '#ff7a1a'] };
  const ligne = l => { const q = new Path2D(); l.forEach(([x, y], i) => i ? q.lineTo(x, -y) : q.moveTo(x, -y)); return q; };
  for (const f of p.fils) { f.pts = cheminFil(p, f, al); f.tronc = ligne(f.pts.slice(0, f.pli + 1)); f.branche = ligne(f.pts.slice(f.pli)); f.a = Math.atan2(f.pts.at(-1)[1] - f.pts.at(-4)[1], f.pts.at(-1)[0] - f.pts.at(-4)[0]); f.v = Math.floor(al() * 3); f.ta = .8 + al() * .5; }
  const maxi = Math.max(1, ...p.pages.map(q => q.n));
  const bez = q => t => { const u = 1 - t, a = [q.x0, q.y0], b = [q.x0 + q.cote * 8, q.y0 + 40], c = [q.x * .55, q.y - 6], d = [q.x, q.y]; return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); };
  for (const q of p.pages) {
    q.en = bez(q); q.larg = q.n ? 2.4 + 11 * Math.sqrt(q.n / maxi) : 1.2; const g = [], dr = []; for (let i = 0; i <= 18; i++) { const t = i / 18, [x, y] = q.en(t), [x2, y2] = q.en(Math.min(1, t + .01)), [x1, y1] = q.en(Math.max(0, t - .01)), a = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2, w = q.larg * (1 - .78 * t) / 2; g.push([x + Math.cos(a) * w, y + Math.sin(a) * w]); dr.unshift([x - Math.cos(a) * w, y - Math.sin(a) * w]); }
    q.forme = ligne([...g, ...dr]); const nf = q.n ? Math.max(3, Math.round(30 * Math.sqrt(q.n / maxi))) : 0, part = q.n ? borne(q.sorties / q.n, 0, 1) : 0;
    if (q.corps3) {
      const c = q.corps3, pas = [c.ouvre - c.debut, ...c.l.map(x => x.perdus)], u = Math.max(1, (pas.reduce((a, b) => a + b, 0) + c.fini) / 30), nb = v => v ? Math.max(1, Math.round(v / u)) : 0; q.feuilles = []; q.noeuds = pas.map((_, i) => q.en(.3 + .05 * i));
      const pose = (t, i, sec) => { const [x, y] = q.en(t), s = i % 2 ? 1 : -1, r = 7 + Math.floor(i / 2) * 5 + al() * 4; q.feuilles.push({ x: x + q.cote * al() * 6, y: y + s * r * .85, a: (q.cote > 0 ? 0 : Math.PI) + s * (.5 + al() * .6), t: .8 + al() * .4, sec, v: Math.floor(al() * 3), de: [x, y] }); };
      pas.forEach((v, i) => { for (let j = 0; j < nb(v); j++) pose(.3 + .05 * i, j + i, true); }); for (let j = 0, m = nb(c.fini); j < m; j++) pose(.94 + .06 * (j + 1) / m, j, false); continue;
    }
    q.feuilles = Array.from({ length: nf }, (_, i) => { const t = .42 + .58 * (i + .5) / nf, [x, y] = q.en(t), s = i % 2 ? 1 : -1, r = 6 + al() * 15; return { x: x + q.cote * al() * 8, y: y + s * r * .85, a: (q.cote > 0 ? 0 : Math.PI) + s * (.5 + al() * .6), t: .8 + al() * .5, sec: i >= nf * (1 - part), v: Math.floor(al() * 3), de: [x, y] }; });
  }
  const gouttes = calme || p.vide ? [] : Array.from({ length: Math.min(34, 8 + p.fils.length) }, () => ({ f: p.fils[Math.floor(al() * p.fils.length)], t: -al() * 90, v: 15 + al() * 9 }));
  const chute = [];   // les feuilles sèches qui tombent, une de temps en temps

  let gonfle = 1;   // de loin, les feuilles grossissent : l'arbre garde son feuillage
  const feuille2 = (x, y, a, t, c, alpha = 1) => { cx.save(); cx.translate(x, -y); cx.rotate(-a); cx.scale(t * gonfle, t * gonfle); cx.globalAlpha *= alpha; cx.fillStyle = c; cx.beginPath(); cx.moveTo(0, 0); cx.quadraticCurveTo(5, -5.4, 13, 0); cx.quadraticCurveTo(5, 5.4, 0, 0); cx.fill(); cx.restore(); };
  function peindre(dt) {
    const dpr = Math.min(2, devicePixelRatio || 1); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, L, Hh); const zx = large2(); cx.translate(L / 2 - cam.x * zx, Hh / 2 + cam.y * cam.z); cx.scale(zx, cam.z); gonfle = borne(.62 / cam.z, 1, 2.3);
    const y = pousse >= 1e9 ? 1e9 : p.bas + (p.haut - p.bas) * lisse(borne(pousse / 1900, 0, 1)), vu = route ? .17 : 1, ys = -p.etages[p.ia].y; cx.lineCap = 'round'; cx.lineJoin = 'round';
    // le sol
    const sol = cx.createRadialGradient(0, 0, 0, 0, 0, 250); sol.addColorStop(0, '#ff7a1a3d'); sol.addColorStop(1, '#ff7a1a00'); cx.save(); cx.scale(1, .16); cx.fillStyle = sol; cx.beginPath(); cx.arc(0, 0, 250, 0, 7); cx.fill(); cx.restore();
    if (y < 1e9) { cx.save(); cx.beginPath(); cx.rect(-900, -y, 1800, y + 900); cx.clip(); }
    cx.globalAlpha = vu;
    // le chemin encore vide, en pointillé : on voit où l'arbre peut aller
    cx.strokeStyle = '#fff3e826'; cx.lineWidth = 1.6; cx.setLineDash([2, 9]); cx.stroke(fantome); for (const q of p.pages) if (!q.n) cx.stroke(ligne(Array.from({ length: 13 }, (_, i) => q.en(i / 12)))); cx.setLineDash([]);
    // la lueur, puis les branches des pages, puis les fils
    cx.globalAlpha = vu * .1; cx.strokeStyle = '#ff7a1a'; for (const f of p.fils) { cx.lineWidth = p.ecartFils * 5; cx.stroke(f.tronc); }
    cx.globalAlpha = vu; for (const q of p.pages) if (q.n) { const g = cx.createLinearGradient(q.x0, 0, q.x, 0); g.addColorStop(0, '#c9520b'); g.addColorStop(.5, '#ff8a2e'); g.addColorStop(1, '#ffc65c'); cx.fillStyle = g; cx.fill(q.forme); }
    for (const f of p.fils) { cx.lineWidth = Math.max(1.1, p.ecartFils * (p.ecartFils > 4 ? .62 : .8)); cx.strokeStyle = C.seve[f.g % 4]; cx.stroke(f.tronc); }
    for (const f of p.fils) { cx.lineWidth = Math.max(1, Math.min(2.2, p.ecartFils * .6)); cx.strokeStyle = f.sommet ? C.or[f.v] : f.sec ? C.sec[f.v] : '#c98a4a'; cx.stroke(f.branche); }
    for (const q of p.pages) for (const f of q.feuilles) { cx.strokeStyle = f.sec ? '#7d6656' : '#ff8a2e'; cx.lineWidth = .8; cx.beginPath(); cx.moveTo(f.de[0], -f.de[1]); cx.lineTo(f.x, -f.y); cx.stroke(); feuille2(f.x, f.y, f.a, f.t * .8, f.sec ? C.sec[f.v] : C.feuille[f.v]); }
    for (const q of p.pages) if (q.noeuds && q.n) { cx.fillStyle = '#fff6e6'; for (const [x, y] of q.noeuds) { cx.beginPath(); cx.arc(x, -y, 1.7, 0, 7); cx.fill(); } }
    for (const f of p.fils) feuille2(f.bout[0], f.bout[1], f.a + (f.g % 5 - 2) * .16, f.ta * (f.sommet ? 1.25 : 1), f.sommet ? C.or[f.v] : f.sec ? C.sec[f.v] : '#d99a55');
    if (y < 1e9) cx.restore();
    // l'étape qui perd le plus de monde bat doucement
    const mal = p.pire && p.etages.find(e => e.k === p.pire.k); if (mal && !route) { const b = calme ? .5 : .5 + .5 * Math.sin(performance.now() / 420), x = mal.x + mal.cote * 74, r = 62 + 7 * b, g = cx.createRadialGradient(x, -mal.y - 32, 0, x, -mal.y - 32, r); g.addColorStop(0, '#ff5b4566'); g.addColorStop(1, '#ff5b4500'); cx.fillStyle = g; cx.globalAlpha = y < mal.y ? 0 : 1; cx.beginPath(); cx.arc(x, -mal.y - 32, r, 0, 7); cx.fill(); }
    cx.globalAlpha = 1;
    if (!route && y >= 1e9) {
      for (const g of gouttes) { g.t += dt * g.v; const i = Math.floor(g.t); if (i < 0) continue; if (i >= g.f.pts.length - 1) { if (g.f.sec && chute.length < 14) chute.push({ x: g.f.bout[0], y: g.f.bout[1], a: g.f.a, q: 0, v: g.f.v }); g.f = p.fils[Math.floor(Math.random() * p.fils.length)]; g.t = -Math.random() * 60; continue; }
        const a = g.f.pts[i], b = g.f.pts[i + 1], u = g.t - i, x = a[0] + (b[0] - a[0]) * u, yy = a[1] + (b[1] - a[1]) * u; cx.fillStyle = '#ffc65c40'; cx.beginPath(); cx.arc(x, -yy, 6.5, 0, 7); cx.fill(); cx.fillStyle = '#fff6e6'; cx.beginPath(); cx.arc(x, -yy, 2.3, 0, 7); cx.fill(); }
      for (let i = chute.length - 1; i >= 0; i--) { const f = chute[i]; f.q += dt; const h = Math.max(4, f.y - f.q * 62); if (f.q > 9 || h <= 4 && f.q > f.y / 62 + 2) { chute.splice(i, 1); continue; } feuille2(f.x + Math.sin(f.q * 2.1) * 13, h, f.a + Math.sin(f.q * 2.6) * .9, 1, C.sec[f.v], h <= 4 ? .5 : .9); }
    }
    if (route) peindreRoute();
  }
  const fantome = (() => { const l = []; for (let y = 0; y <= p.etages.at(-1).y; y += 14) l.push([troncX(y), y]); return ligne(l); })();

  /* le trajet d'une personne : ses points sur l'arbre, d'une page à l'autre, en passant toujours par le tronc */
  const trouver = k => { const e = p.etages.find(x => x.k === k); if (e) return { k, x: e.x, y: e.y, base: e.y }; const q = p.pages.find(x => x.k === k); if (q) return { k, x: q.x, y: q.y, base: q.y0, q }; const r = p.racines.find(x => x.k === k); return r && { k, x: r.x * .8, y: r.y, base: 0 }; };
  function entre(a, b) { const l = []; if (a.q) for (let i = 14; i >= 0; i--) l.push(a.q.en(i / 14)); else l.push([a.x, a.y]); const s = Math.sign(b.base - a.base), d = Math.abs(b.base - a.base); for (let i = 16; i < d; i += 16) l.push([troncX(a.base + s * i), a.base + s * i]); if (b.q) for (let i = 0; i <= 14; i++) l.push(b.q.en(i / 14)); else l.push([b.x, b.y]); return l; }
  function peindreRoute() {
    const r = route, l = r.pts, i = Math.floor(r.t), u = r.t - i, a = l[Math.min(i, l.length - 1)], b = l[Math.min(i + 1, l.length - 1)], x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, trace = l.slice(0, i + 1).concat([[x, y]]);
    for (const [w, c] of [[15, '#ff7a1a2e'], [7, '#ff7a1a80'], [2.8, '#ffe1b8']]) { cx.lineWidth = w; cx.strokeStyle = c; cx.stroke(ligne(trace)); }
    for (const q of r.vus) { cx.fillStyle = '#ffc65c'; cx.beginPath(); cx.arc(q.x, -q.y, 4.5, 0, 7); cx.fill(); }
    const s = r.choc ? Math.min(1, (performance.now() - r.choc) / 620) : 1; if (s < 1) { cx.globalAlpha = 1 - s; cx.strokeStyle = '#ffc65c'; cx.lineWidth = 3; cx.beginPath(); cx.arc(x, -y, 10 + 34 * s, 0, 7); cx.stroke(); cx.globalAlpha = 1; }
    cx.fillStyle = '#ffc65c55'; cx.beginPath(); cx.arc(x, -y, 17, 0, 7); cx.fill(); cx.fillStyle = '#fff6e6'; cx.beginPath(); cx.arc(x, -y, 7, 0, 7); cx.fill(); r.x = x; r.y = y;
  }

  /* ---------- la caméra. De loin, l'arbre s'élargit : à la vraie échelle, ce serait un fil */
  const large2 = () => cam.z * (1 + 1.9 * (1 - lisse(borne(cam.z / (lire2() * .8), 0, 1))));
  const lire2 = () => borne(L / 420, .74, 1.15), tout = () => Math.max(.05, Math.min((Hh - pied - 26) / (p.cime - p.bas), L / 430)), cadrer = () => ({ x: 0, z: tout(), y: (p.cime + p.bas) / 2 - pied / 2 / tout() });
  const vers = (x, y, z = Math.max(cam.z, lire2()), vite) => { elan = null; plein = false; but = { x, y: y - (pied / 2 - 6) / z, z }; if (calme || vite) { cam = but; but = null; } sale = true; lancer(); };
  const limites = () => { cam.z = borne(cam.z, tout(), 2.6); const u = borne(cam.z / tout() - 1, 0, 1), vu = (Hh - pied) / cam.z, jeu = vu * .5 * u, c = cam.y + pied / 2 / cam.z, a = p.bas + vu / 2 - jeu, b = p.haut - vu / 2 + jeu, m = (p.cime + p.bas) / 2; cam.x = borne(cam.x, -230 * u, 230 * u); cam.y = (cam.z <= tout() * 1.02 || a > b ? m : borne(c, a, b)) - pied / 2 / cam.z; };   // de loin, l'arbre reste au milieu : on ne peut plus le pousser hors de l'écran
  function poserNoeuds() {
    const loin = cam.z < lire2() * .62, zx = large2(); scene.classList.toggle('loin', loin); const ty = pousse >= 1e9 ? 1e9 : p.bas + (p.haut - p.bas) * lisse(borne(pousse / 1900, 0, 1));
    for (const [el, q] of noeuds) { const x = q.px ? q.px > 0 ? L - q.px : -q.px : L / 2 + (q.x - cam.x) * zx + (q.dx || 0), y = Hh / 2 - (q.y - cam.y) * cam.z, v = y > -90 && y < Hh + 60 && q.y <= ty && (!loin || q.loin) && (loin || !q.seulLoin); el.style.visibility = v ? 'visible' : 'hidden'; if (v) el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
  }
  function tour(t) {
    image = 0; if (fini || !cv.isConnected) return arreter(); const dt = Math.min(.05, (t - (avant || t)) / 1000); avant = t;
    if (pousse < 1e9) { pousse += dt * 1000; sale = true; if (pousse > 1950) { pousse = 1e9; suite.pousse && suite.pousse(); } }
    if (but) { const k = 1 - Math.exp(-dt * 5.2); cam.x += (but.x - cam.x) * k; cam.y += (but.y - cam.y) * k; cam.z *= Math.pow(but.z / cam.z, k); sale = true; if (Math.abs(but.y - cam.y) * cam.z < .4 && Math.abs(but.x - cam.x) * cam.z < .4 && Math.abs(but.z / cam.z - 1) < .002) { cam = but; but = null; } }
    else if (elan) { cam.x -= elan.x * dt / cam.z; cam.y += elan.y * dt / cam.z; const f = Math.exp(-dt * 4); elan.x *= f; elan.y *= f; if (Math.hypot(elan.x, elan.y) < 12) elan = null; limites(); sale = true; }
    if (route && route.marche) { const r = route; r.t = Math.min(r.cible, r.t + dt * r.vitesse); if (r.t >= r.cible) { r.marche = false; r.choc = performance.now(); r.vus.push(r.ou); r.arrive && r.arrive(); } if (!but && r.x != null) { const z = cam.z, k = 1 - Math.exp(-dt * 4); cam.x += (r.x * (L < 360 ? .8 : .5) - cam.x) * k; cam.y += (r.y - (pied / 2 - 6) / z - cam.y) * k; } sale = true; }
    peindre(dt); if (sale) { poserNoeuds(); sale = false; }
    if (!document.hidden && (!calme || but || elan || route && (route.marche || performance.now() - route.choc < 700))) lancer();
  }
  function lancer() { if (!image && !fini) { image = requestAnimationFrame(tour); } }
  const taille = new ResizeObserver(() => { const r = scene.getBoundingClientRect(), premier = L === 1, dpr = Math.min(2, devicePixelRatio || 1); L = r.width; Hh = r.height; cv.width = L * dpr; cv.height = Hh * dpr; if (premier && vueAvant) { cam = vueAvant; plein = false; } else if (plein) { cam = cadrer(); but = null; } sale = true; avant = 0; lancer(); }); taille.observe(scene);

  /* ---------- les doigts, la souris, le clavier */
  const centre = () => { const l = [...touches.values()]; return { x: (l[0].x + l.at(-1).x) / 2, y: (l[0].y + l.at(-1).y) / 2, d: Math.hypot(l[0].x - l.at(-1).x, l[0].y - l.at(-1).y) }; };
  const zoomer = (f, x, y) => { const r = scene.getBoundingClientRect(), dx = x - r.left - L / 2, dy = y - r.top - Hh / 2, z = cam.z; plein = false; cam.z = borne(z * f, tout(), 2.6); cam.x += dx / z - dx / cam.z; cam.y -= dy / z - dy / cam.z; limites(); sale = true; lancer(); };
  scene.onpointerdown = e => { if (e.button) return; touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); pince = centre(); if (touches.size === 1) bouge = false; but = elan = null; lancer(); };
  scene.onpointermove = e => { if (!touches.has(e.pointerId)) return; const a = pince; touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); const c = centre(); if (!bouge && touches.size === 1 && Math.hypot(c.x - a.x, c.y - a.y) < 6) return;
    if (!bouge) { bouge = true; suite.geste && suite.geste(); } try { scene.setPointerCapture(e.pointerId); } catch { /* doigt déjà levé */ }
    cam.x -= (c.x - a.x) / cam.z; cam.y += (c.y - a.y) / cam.z; if (touches.size > 1 && a.d > 10) zoomer(c.d / a.d, c.x, c.y); const q = performance.now(), d = Math.max(8, q - (a.q || q - 16)); elan = touches.size > 1 ? null : { x: (c.x - a.x) / d * 1000, y: (c.y - a.y) / d * 1000, q }; pince = { ...c, q }; const garde = elan; elan = null; limites(); pince.elan = garde; sale = true; lancer(); };
  scene.onpointerup = scene.onpointercancel = e => { if (!touches.delete(e.pointerId)) return; const g = pince && pince.elan; if (touches.size) pince = centre(); else if (g && performance.now() - g.q < 60 && !calme) { elan = { x: borne(g.x, -2600, 2600), y: borne(g.y, -2600, 2600) }; lancer(); } };
  scene.addEventListener('click', e => { if (bouge) { e.stopPropagation(); e.preventDefault(); bouge = false; } }, true);
  scene.addEventListener('wheel', e => { e.preventDefault(); but = elan = null; if (e.ctrlKey) zoomer(Math.exp(-e.deltaY / 120), e.clientX, e.clientY); else { cam.x += e.deltaX / cam.z; cam.y -= e.deltaY / cam.z; limites(); sale = true; lancer(); } suite.geste && suite.geste(); }, { passive: false });
  couche.addEventListener('focusin', e => { const q = noeuds.get(e.target.closest('.noeuds>*')); if (q && e.target.matches(':focus-visible')) vers(0, q.y); });
  const reprise = () => { avant = 0; if (!document.hidden) lancer(); }; document.addEventListener('visibilitychange', reprise);
  function arreter() { if (fini) return; fini = true; cancelAnimationFrame(image); taille.disconnect(); document.removeEventListener('visibilitychange', reprise); }

  return {
    p, arreter, noeud(el, q) { noeuds.set(el, q); sale = true; lancer(); }, pied(h) { if (h === pied) return; pied = h; if (plein && L > 1) { but = cadrer(); if (calme) { cam = but; but = null; } sale = true; lancer(); } }, get vue() { return plein ? null : but || cam; }, entier() { elan = null; plein = true; but = cadrer(); if (calme) { cam = but; but = null; } sale = true; lancer(); }, zoom(f) { const r = scene.getBoundingClientRect(); zoomer(f, r.left + L / 2, r.top + (Hh - pied) / 2); },
    aller(k) { const q = trouver(k); if (q) vers(0, q.y, Math.max(lire2(), Math.min(cam.z, 1.5))); }, choisir(k) { choisi = k; for (const [el, q] of noeuds) el.classList.toggle('y', q.k === choisi); },
    get loin() { return cam.z < lire2() * .62; }, finir() { pousse = 1e9; sale = true; lancer(); },
    // un trajet : on part d'un nœud, puis « versRoute » allonge la lumière jusqu'au suivant
    route(k) { const a = trouver(k); if (!a) return; route = { pts: [[a.x, a.y]], t: 0, cible: 0, ou: a, vus: [a], x: a.x, y: a.y, choc: performance.now() }; scene.classList.add('suit'); vers(a.x * .5, a.y, lire2() * .92); },
    versRoute(k, arrive) { const b = trouver(k), r = route; if (!r) return; if (!b || b.k === r.ou.k) { r.choc = performance.now(); lancer(); return arrive && arrive(); } const l = entre(r.ou, b); r.pts = r.pts.concat(l.slice(1)); r.cible = r.pts.length - 1; r.ou = b; r.vitesse = Math.max(26, l.length / 1.5); r.arrive = arrive; r.marche = true; if (calme) { r.t = r.cible; r.marche = false; r.vus.push(b); vers(b.x * .5, b.y, cam.z); arrive && arrive(); } lancer(); },
    finRoute() { route = null; scene.classList.remove('suit'); sale = true; lancer(); },
  };
}

/* ---------- 3. l'écran du responsable */
actions.arbreVue = () => { arbreVue = arbreVue === 'arbre' ? 'liste' : 'arbre'; arbreExemple = null; rendre(); };
actions.arbreDe = v => { arbreDe = v; rendre(); };
ecrans.arrivees = () => { const liste = arbreVue === 'liste'; return H`<main class="${'page arrivees labo' + (liste ? '' : ' foret')}">${teteRetour('Les nouveaux', H`<button class="rb" data-a="arbreVue" aria-label="${liste ? 'Voir l’arbre' : 'Voir la liste'}">${ico(liste ? 'eclair' : 'trois')}</button>`)}
  <div class="filtres" role="group" aria-label="Filtres">${[1, 7, 30, 0].map(k => H`<button data-a="periodeArr" data-v="${k}" class="${joursVusArr === k ? 'y' : ''}" aria-pressed="${String(joursVusArr === k)}">${PERIODES_ARR[k]}</button>`)}${liste ? '' : [['public', 'Ton lien'], ['ami', 'Invitations']].map(([k, t]) => H`<button data-a="arbreDe" data-v="${arbreDe === k ? '' : k}" class="${'source' + (arbreDe === k ? ' y' : '')}" aria-pressed="${String(arbreDe === k)}">${t}</button>`)}</div>
  ${liste ? arrivees ? corpsArrivees() : H`<p class="vide">Chargement…</p>` : H`<div class="sceneArbre"><canvas aria-hidden="true"></canvas><div class="noeuds"></div><div class="outilsArbre"><button class="rb" data-a="arbrePlus" aria-label="Agrandir">${ico('plus')}</button><button class="rb" data-a="arbreMoins" aria-label="Réduire">${ico('moins')}</button></div><section class="plaque" aria-live="polite"><p class="doux">L’arbre pousse…</p></section></div>`}</main>`; };
apres.arrivees = () => { const lien = $('.foret .source.y'); if (lien) lien.parentNode.scrollLeft = lien.offsetLeft; if (arrivees) poserArbre(); lireArrivees(); clearInterval(veilleArbre); veilleArbre = setInterval(() => { if (vue.nom !== 'arrivees') return clearInterval(veilleArbre); if (!document.hidden && !feuille) lireArrivees(); }, 20000); };
async function lireArrivees() {
  const r = await Api.appel('parcours_voir'); if (vue.nom !== 'arrivees') return;
  if (r.err || !r.sommes) { const v = $('.arrivees .vide, .plaque .doux'); if (!arrivees && v) v.textContent = erreurs[r.err] || erreurs.reseau; return; }
  const trie = JSON.stringify([r.sommes.sort((a, b) => a[0] < b[0] ? -1 : 1), r.membres]), neuf = !arrivees || trie !== arrivees.sig; r.sig = trie; if (!neuf) return; const premier = !arrivees; arrivees = r;
  if (arbreVue === 'liste') { if (!feuille) rendre(); } else if (premier || !arbre) poserArbre(); else if (!arbre.occupe && !arbreExemple) poserArbre(true);   // du nouveau pendant qu'on regarde : l'arbre se met à jour sur place
}
const donneesArbre = () => arbreExemple || arrivees;
function poserArbre(surPlace) {
  const s = $('.sceneArbre'); if (!s) return; const avant = arbre && arbre.vue, ou = surPlace && arbre && arbre.ou; if (arbre) { arbre.arreter(); if (surPlace) { const c = $('.sceneArbre canvas'); c.replaceWith(c.cloneNode()); } } $('.noeuds').innerHTML = '';
  const p = planArbre(donneesArbre(), arbreDe), a = arbre = monterArbre(s, p, { pousse: () => s.classList.add('pousse'), geste: () => arreterSuite() }, surPlace && avant); a.ou = null; s.classList.remove('suit'); if (surPlace) a.finir();
  const ajoute = (html, q) => { const d = document.createElement('div'); d.innerHTML = html.s; const el = d.firstElementChild; $('.noeuds').append(el); a.noeud(el, q); };
  const tetes = k => { const l = p.visages[k] || []; return l.length ? H`<span class="tetes">${l.slice(0, 4).map(m => H`<button data-a="arbreMembre" data-v="${m.id}" aria-label="${m.nom}">${av(m)}</button>`)}${l.length > 4 ? H`<button data-a="arbreNoeud" data-v="${k}" class="enPlus" aria-label="Voir les autres">+${l.length - 4}</button>` : ''}</span>` : ''; };
  for (const e of p.etages) {
    const mal = p.pire && p.pire.k === e.k, dx = -e.cote * ((e.fils * p.ecartFils) / 2 * 1 + 13);
    ajoute(H`<div class="${`noeud ${e.cote < 0 ? 'd' : 'g'}${e.n ? '' : ' rien'}`}"><button data-a="arbreNoeud" data-v="${e.k}" aria-label="${`${e.t} : ${e.n}`}"><b>${courts[e.k]}</b><i>${e.n}</i></button>${tetes(e.k)}</div>`, { k: e.k, x: e.x, y: e.y, dx });
    if (e.perdus && e.i < p.etages.length - 1) ajoute(H`<button class="${`perdu ${e.cote < 0 ? 'g' : 'd'}${mal ? ' mal' : ''}${e.dedans ? ' dedans' : ''}`}" data-a="arbreNoeud" data-v="${e.k}" aria-label="${pluriel(e.perdus, 'arrêt')} ici">${e.dedans ? '' : '−'}${e.perdus}</button>`, { k: e.k, x: e.x + e.cote * 104, y: e.y - 13 });
  }
  for (const q of p.pages) ajoute(H`<div class="${'noeud page2 ' + (q.n ? '' : 'rien')}"><button data-a="arbreNoeud" data-v="${q.k}" aria-label="${`${q.t} : ${pluriel(q.n, q.corps3 ? 'personne' : 'visite')}`}"><b>${({ seances: 'Séances', programmeDe: 'Séances d’un mentor', carnetDe: 'Carnet d’un mentor', carnet: 'Ses séances', mentors: 'Qui suivre', choisirExos: 'Ses exercices', choisirAssistant: 'Choisir un mentor', candidater: 'Devenir mentor', mesEvolutions: 'Ses photos', ecran: 'Sur ton écran', modes: 'Changer de mode' })[q.page] || q.t}</b><i>${q.n}</i></button>${tetes(q.k)}</div>`, { k: q.k, x: q.cote * 138, y: q.y - 20 });
  if (!p.vide) for (const r of p.racines) ajoute(H`<div class="${'noeud racine ' + (r.n ? '' : 'rien')}"><button data-a="arbreNoeud" data-v="${r.k}"><b>${r.t}</b><i>${r.n}</i></button></div>`, { k: r.k, x: r.x, y: r.y - 46 });
  // de loin, trois repères seulement : des noms minuscules ne servent à personne
  const E0 = p.etages, zones = [['Les questions', E0[2].k, E0[5].y], ['L’appli', 'accueil', (E0[p.ia].y + E0[p.ia + 1].y) / 2], ['Les séances', 'finie', E0[p.ia + 4].y]]; if (!p.vide) for (const [t, k, y] of zones) if (y < p.cime) { const e = E0.find(x => x.k === k); ajoute(H`<button class="zone" data-a="arbreVers" data-v="${k}"><b>${e.n}</b><small>${t}</small></button>`, { k: 'z', px: -18, y, loin: true, seulLoin: true }); }
  if (p.pire) { const e = E0.find(x => x.k === p.pire.k); ajoute(H`<button class="alerteArbre" data-a="arbreVers" data-v="${e.k}"><b>−${e.perdus}</b><small>${courts[e.k]}</small></button>`, { k: 'z', px: 130, y: e.y + 42, loin: true, seulLoin: true }); }
  plaqueArbre(); if (ou && ordreArbre().includes(ou)) actions.arbreNoeud(ou);   // du nouveau arrive : on reste là où on regardait
}
const plaque = h => { const z = $('.plaque'); if (!z) return; z.innerHTML = h.s; if (arbre) arbre.pied($('.sceneArbre').getBoundingClientRect().bottom - z.getBoundingClientRect().top + 14); };
const arreterSuite = () => { if (arbre && arbre.lecture) { arbre.lecture.joue = false; clearTimeout(arbre.lecture.attente); const b = $('.plaque [data-a=arbreJouer]'); if (b) b.innerHTML = 'Reprendre'; } };
function quitterSuite() { if (arbre && arbre.lecture) { clearTimeout(arbre.lecture.attente); arbre.lecture = null; arbre.finRoute(); } if (arbre) arbre.occupe = false; }

// la plaque du bas : d'abord ce qu'il faut retenir
function plaqueArbre() {
  const p = arbre.p, x = p.pire, dedans = x && x.k in ETAPES_SEANCE; arbre.ou = null; arbre.choisir(null);
  plaque(p.vide ? H`<h2>Ton arbre attend sa première personne</h2><p class="doux">Chaque personne qui ouvre ton lien fait pousser un fil. Là où elle s’arrête, une feuille sèche.</p><div class="duo"><button class="btn s" data-a="lienPublic">Mon lien</button><button class="btn" data-a="arbreEssai">Voir un exemple</button></div>`
    : H`${arbreExemple ? H`<p class="marqueEx"><b>Exemple inventé</b><button class="lien" data-a="arbreEssai">Revenir au vrai</button></p>` : ''}<h2>${x ? dedans ? `Beaucoup en restent à «\u00a0${courts[x.k]}\u00a0»` : `C’est à «\u00a0${courts[x.k]}\u00a0» que tu en perds le plus` : p.egaux.length === 2 ? `On s’arrête autant à «\u00a0${courts[p.egaux[0].k]}\u00a0» qu’à «\u00a0${courts[p.egaux[1].k]}\u00a0»` : p.egaux.length ? 'Aucune étape ne ressort pour l’instant' : 'Personne ne s’est arrêté en route'}</h2><p class="doux">${x ? dedans ? `${x.perdus} sur ${x.n} ${x.perdus > 1 ? 'en sont' : 'en est'} là pour l’instant.` : `${x.perdus} sur ${x.n} ${x.perdus > 1 ? 'ne sont pas allés' : 'n’est pas allé'} plus loin.` : p.egaux.length ? `${pluriel(p.egaux[0].perdus, 'arrêt')} à chacune${p.egaux.length > 2 ? ` de ces ${p.egaux.length} étapes` : ''}.${p.egaux[0].perdus < 5 ? ' C’est trop peu pour savoir laquelle gêne.' : ''}` : 'Tous ceux qui ont ouvert le lien sont montés.'} ${p.unite > 1 ? `Un fil = ${p.unite} personnes.` : 'Un fil = une personne.'}</p><div class="duo">${x ? H`<button class="btn s" data-a="arbreVers" data-v="${x.k}">Voir où</button>` : ''}<button class="btn" data-a="arbreGrimper">Suivre l’arbre</button></div>${!arbreExemple && p.etages[0].n < 5 ? H`<button class="lien" data-a="arbreEssai">Voir un exemple d’arbre rempli</button>` : ''}`);
}
actions.arbreEssai = () => { arbreExemple = arbreExemple ? null : exempleArbre(); joursVusArr = 0; arbreDe = ''; rendre(); };
actions.arbrePlus = () => { arreterSuite(); arbre && arbre.zoom(1.9); };
actions.arbreMoins = () => { arreterSuite(); arbre && arbre.zoom(1 / 1.9); };
actions.arbreTout = () => { quitterSuite(); plaqueArbre(); arbre.entier(); };
actions.arbreVers = k => actions.arbreNoeud(k);
actions.arbreGrimper = () => actions.arbreNoeud(arbre.p.etages[0].k);
const ordreArbre = () => [...arbre.p.etages.slice(0, arbre.p.ia + 1).map(e => e.k), ...arbre.p.pages.map(q => q.k), ...arbre.p.etages.slice(arbre.p.ia + 1).map(e => e.k)];
actions.arbrePas = v => { const l = ordreArbre(), i = l.indexOf(arbre.ou); return actions.arbreNoeud(l[borne(i + +v, 0, l.length - 1)]); };
// les boutons touchés sur une page, et les feuilles ouvertes par-dessus
const touches2 = page => { const l = []; for (const [k, n] of Object.entries(arbre.p.tous)) { const [s, p, nom] = k.split('_'); if (p === page && s === 'a' && APPUIS[nom]) l.push([APPUIS[nom], n]); if (p === page && s === 'f' && FEUILLES_SUIVIES[nom]) l.push(['Ouvre « ' + FEUILLES_SUIVIES[nom] + ' »', n]); } return l.sort((a, b) => b[1] - a[1]).slice(0, 5); };
const ensuite = page => Object.entries(arbre.p.tous).filter(([k]) => k.startsWith(`v_${page}_`)).map(([k, n]) => [ECRANS_SUIVIS[k.split('_')[2]], n]).sort((a, b) => b[1] - a[1]).slice(0, 4);
const barresArbre = (titre, l) => l.length ? H`<h3>${titre}</h3><ol class="marches petites">${l.map(([t, n]) => barre(n, l[0][1], t))}</ol>` : '';
actions.arbreNoeud = k => {
  if (!arbre) return; quitterSuite(); arbre.finir(); const p = arbre.p, l = ordreArbre(), i = l.indexOf(k), e = p.etages.find(x => x.k === k), q = p.pages.find(x => x.k === k), r = p.racines.find(x => x.k === k), T = p.tous, page = q ? q.page : e && e.k !== 'serie' ? ecranDe[e.k] : ''; arbre.ou = k; arbre.choisir(k); let corps = '', sous = '';
  if (r) { const tel = [['iPhone', T.p_iphone], ['Android', T.p_android], ['Dans Instagram ou Snapchat', T.p_dansAppli], ['Ordinateur', T.p_ordi]].filter(x => x[1]).sort((a, b) => b[1] - a[1]); sous = `${pluriel(r.n, 'personne')} ${r.n > 1 ? 'sont arrivées' : 'est arrivée'} par là.${p.souci ? ` Invitations qui n’ont pas marché : ${p.souci}.` : ''}`; corps = barresArbre('Leur téléphone, toutes racines comprises', tel); }
  else if (e) { const s = e.n && !e.dedans && Math.round((T['s_' + k] || 0) / Math.max(1, T[k] || e.n)), dernier = e === p.etages.at(-1);
    sous = H`<b class="gros">${e.n}</b> ${e.n > 1 ? 'personnes sont arrivées' : 'personne est arrivée'} ici${dernier || !e.n ? '.' : e.perdus ? H`, <b class="${p.pire && p.pire.k === k ? 'mal' : ''}">${e.perdus}</b> ${e.dedans ? e.perdus > 1 ? 'en sont là pour l’instant.' : 'en est là pour l’instant.' : `${e.perdus > 1 ? 'se sont arrêtées' : 's’est arrêtée'} (${Math.round(100 * e.perdus / e.n)}\u00a0%).`}` : ', toutes ont continué.'}${s ? ` On y reste ${secondes(s)}.` : ''}${k === 'accueil' && T.revient ? ` ${T.revient} ${T.revient > 1 ? 'sont revenues' : 'est revenue'} un autre jour${T.semaine ? `, ${T.semaine} après une semaine` : ''}.` : ''}`; }
  else if (q && q.corps3) { const c = q.corps3, m = c.pire; sous = c.ouvre ? H`<b class="gros">${c.ouvre}</b> ${c.ouvre > 1 ? 'personnes ont ouvert' : 'personne a ouvert'} la page, ${c.debut} ${c.debut > 1 ? 'ont' : 'a'} commencé, <b class="gros">${c.fini}</b> ${c.fini > 1 ? 'ont' : 'a'} son corps en 3D.${m ? ` On arrête de mesurer surtout à «\u00a0${m.t}\u00a0».` : ''}` : 'Personne n’a encore ouvert la page.';
    if (c.debut) corps = H`${barresArbre('Jusqu’à quelle mesure ils vont', c.l.map(x => [x.t, x.n]))}<p class="doux petit">Jamais qui, jamais un chiffre de leur corps.</p>`; }
  else if (q) { const s = q.n && Math.round((T['t_' + page] || 0) / q.n); sous = q.n ? `${pluriel(q.n, 'visite')}${s ? `, ${secondes(s)} à chaque fois` : ''}. ${q.sorties ? `On quitte l’appli ici ${q.sorties} fois.` : 'Personne ne quitte l’appli ici.'}` : 'Personne n’y est encore allé.'; }
  if (page) corps = H`${corps}${barresArbre('Ce qu’ils touchent', touches2(page))}${barresArbre('Où ils vont ensuite', ensuite(page))}`;
  const gens = p.visages[k] || [], question = e && !e.dedans && e.t !== courts[k] ? H`<p class="doux petit">L’écran « ${e.t} »</p>` : '';
  plaque(H`<div class="tetePlaque"><h2>${q ? q.t : r ? r.t : courts[k]}</h2><button class="rb" data-a="arbreTout" aria-label="Voir tout l’arbre">${ico('fermer')}</button></div><div class="motPlaque"><p>${sous}</p>${question}</div><div class="detailPlaque">${gens.length ? H`<h3>Ils en sont là</h3><div class="quiLa">${gens.map(m => H`<button data-a="arbreMembre" data-v="${m.id}">${av(m)}<span>${m.nom}</span></button>`)}</div>` : ''}${corps}</div>
    ${i >= 0 ? H`<div class="duo"><button class="btn s" data-a="arbrePas" data-v="-1" ${i ? '' : brut('disabled')}>${ico('bas')}Descendre</button><button class="btn" data-a="arbrePas" data-v="1" ${i < l.length - 1 ? '' : brut('disabled')}>${ico('haut')}Monter</button></div>` : ''}`);
  arbre.aller(k);
};

/* ---------- 4. une personne, et son trajet rejoué sur l'arbre */
const gensArbre = id => donneesArbre().membres.find(m => m.id === id);
actions.arbreMembre = id => {
  const m = gensArbre(id); if (!m) return; quitterSuite(); arbre.finir(); const k = Object.keys(arbre.p.visages).find(x => arbre.p.visages[x].includes(m)); arbre.ou = k; arbre.choisir(k);
  plaque(H`<div class="tetePlaque">${av(m)}<h2>${m.nom}</h2><button class="rb" data-a="arbreTout" aria-label="Voir tout l’arbre">${ico('fermer')}</button></div><p>${ditVisite(m).replace(/^./, c => c.toUpperCase())}, ${m.n ? pluriel(m.n, 'séance') : 'aucune séance'}.</p><p class="doux">${m.v ? H`${parti(m) ? 'Parti' : 'Vu en dernier'} sur « ${nomLieu(m.ou) || 'Accueil'} ».` : m.oui ? 'Son parcours est allumé, rien de noté pour l’instant.' : m.oui === false ? `${m.nom} a choisi de ne pas montrer son parcours.` : `Pour suivre ses pas sur l’arbre, ${m.nom} doit allumer « Montrer où ça coince » dans son profil.`}</p>
    <div class="duo">${arbreExemple ? '' : H`<button class="btn s" data-a="ecrireMembre" data-v="${m.id}">Lui écrire</button>`}${m.v ? H`<button class="btn" data-a="arbreSuivre" data-v="${m.id}">Suivre ses pas</button>` : ''}</div>`); if (k) arbre.aller(k);
};
actions.arbreSuivre = async id => {
  const m = gensArbre(id), a = arbre, r = arbreExemple ? { visites: arbreExemple.visites[id] || [] } : await Api.appel('parcours_voir', { membre: id }); if (probleme(r) || arbre !== a) return; const l = r.visites.filter(v => v.pas.length); if (!l.length) return toast('Rien n’est noté pour l’instant.');
  a.lecture = { m, visites: l, v: 0 }; a.occupe = true; a.choisir(null); ouvrirVisite(0);
};
function ouvrirVisite(i) {
  const r = arbre.lecture; clearTimeout(r.attente); r.v = i; r.pas = lignesVisite(r.visites[i]); r.i = 0; r.joue = true; const n = lieuPas(r.pas[0]) || 'accueil'; arbre.route(n); direPas(); r.attente = setTimeout(avancerPas, 1500);
}
const lieuPas = x => x && x.sorte === 'e' ? ARBRE.noeud[x.nom] || 'p_' + x.nom : null;
function avancerPas() { const r = arbre && arbre.lecture; if (!r || !r.joue) return; if (r.i >= r.pas.length - 1) { r.joue = false; r.fini = true; return direPas(); } allerPas(r.i + 1); }
function allerPas(i) { const r = arbre.lecture, x = r.pas[i]; clearTimeout(r.attente); r.i = i; r.fini = false; const k = lieuPas(x), suite = () => { if (arbre && arbre.lecture === r && r.joue) r.attente = setTimeout(avancerPas, x.sorte === 'a' ? 850 : 1150); }; direPas(); arbre.versRoute(k, suite); }
function direPas() {
  const r = arbre.lecture, v = r.visites[r.v], x = r.pas[r.i], j = ilYa(iso(new Date(v.q))), quand = j < 1 ? 'aujourd’hui' : j === 1 ? 'hier' : 'le ' + dateFr(iso(new Date(v.q)), { day: 'numeric', month: 'long' }), fin = r.i === r.pas.length - 1, dit = { e: 'Page', f: 'Ouvre', a: 'Touche', q: '', r: '' }[x.sorte];
  plaque(H`<div class="tetePlaque">${av(r.m)}<div><h2>${r.m.nom}</h2><small>${`${quand.replace(/^./, c => c.toUpperCase())} à ${heure(v.q)}, ${duree(v)}`}</small></div><button class="rb" data-a="arbreMembre" data-v="${r.m.id}" aria-label="Fermer le trajet">${ico('fermer')}</button></div>
    <div class="pasLu ${x.sorte}"><time>${heure(x.q)}</time><p>${dit ? H`<small>${dit}</small>` : ''}<b>${x.t}${x.n > 1 ? `, ${x.n} fois` : ''}</b></p></div><div class="filPas" role="progressbar" aria-label="Avancée du trajet" aria-valuemin="1" aria-valuemax="${r.pas.length}" aria-valuenow="${r.i + 1}"><i style="${`width:${100 * (r.i + 1) / r.pas.length}%`}"></i></div>
    <div class="duo">${r.visites.length > r.v + 1 ? H`<button class="btn s" data-a="arbreVisite" data-v="1">Visite d’avant</button>` : r.v ? H`<button class="btn s" data-a="arbreVisite" data-v="${-r.v}">La dernière</button>` : arbreExemple ? '' : H`<button class="btn s" data-a="parcoursDe" data-v="${r.m.id}">Tout lire</button>`}<button class="btn" data-a="arbreJouer">${fin && r.fini ? 'Revoir' : r.joue ? 'Pause' : 'Reprendre'}</button></div>`);
}
actions.arbreVisite = v => ouvrirVisite(arbre.lecture.v + +v);
actions.arbreJouer = () => { const r = arbre.lecture; if (!r) return; if (r.fini) return ouvrirVisite(r.v); r.joue = !r.joue; clearTimeout(r.attente); direPas(); if (r.joue) avancerPas(); };

/* ---------- 5. l'exemple, tant que personne n'est venu. Tout y est inventé, et rien n'en sort */
function exempleArbre() {
  const n = { arrive: 64, p_iphone: 35, p_android: 14, p_dansAppli: 12, p_ordi: 3, souci: 2, revient: 11, semaine: 4 }, suite = [64, 57, 51, 49, 35, 32, 29, 28, 27, 25, 24, 24, 19, 15, 14, 11, 6, 3], sec = [6, 9, 11, 7, 31, 16, 12, 8, 6, 14, 0], pub = [38, 32, 27, 26, 15, 13, 12, 11, 11, 10, 9, 9, 6, 4, 4, 3, 1, 1], ami = [21, 21, 20, 20, 17, 16, 15, 15, 14, 14, 14, 14, 12, 10, 9, 8, 5, 2];
  [...Object.keys(ETAPES_ENTREE), ...Object.keys(ETAPES_SEANCE)].forEach((k, i) => { n[k] = suite[i]; n['o_public_' + k] = pub[i]; n['o_ami_' + k] = ami[i]; if (sec[i]) n['s_' + k] = sec[i] * suite[i]; });
  Object.assign(n, { v_ouvre_accueil: 52, v_accueil_seances: 31, v_accueil_chat: 27, v_accueil_progres: 22, v_accueil_aide: 9, v_accueil_seance: 24, v_seances_seance: 14, v_seance_joue: 21, v_joue_envoyee: 16, v_envoyee_accueil: 12, v_chat_accueil: 15, v_chat_aide: 4, v_progres_accueil: 11, v_seances_mentors: 8, v_mentors_programmeDe: 5, v_aide_accueil: 6, v_accueil_ecran: 20,
    corps: 14, corpsDebut: 11, corpsFini: 6, c_grandeur: 11, c_poids: 11, c_epaules: 10, c_poitrine: 9, c_bras: 9, c_taille: 9, c_hanches: 8, c_cuisse: 8, c_entrejambe: 7, c_mollet: 4, c_avantbras: 4, c_cou: 4,
    x_accueil: 13, x_chat: 12, x_progres: 5, x_seances: 6, x_aide: 2, x_joue: 7, x_envoyee: 9, x_ecran: 4, t_accueil: 900, t_chat: 1690, t_progres: 1250, t_seances: 610, t_aide: 420, t_mentors: 210, t_programmeDe: 140, t_ecran: 260,
    a_accueil_commencer: 15, f_accueil_profil: 12, f_accueil_inviter: 6, a_joue_serie: 148, a_joue_ressenti: 41, a_joue_finRepos: 37, a_joue_sauter: 12, a_joue_remplacerExo: 9, f_joue_poids: 22, a_seance_commencer: 21, f_seance_fiche: 17, a_chat_ecrire: 19, a_chat_bravoFerme: 11, a_aide_rapide: 6, a_aide_poserQuestion: 5, f_seances_fiche: 9, a_mentors_suivre: 4, a_envoyee_partagerStory: 5, f_progres_story: 3, a_ecran_quitterEcran: 14 });
  const ici2 = Date.now(), il = (h, m = 0) => new Date(ici2 - h * 36e5 - m * 6e4).toISOString(), m = (id, nom, t, h, n2, vu, ou) => ({ id, nom, t, p: null, a: false, equipe: '', q: il(h), vu: il(vu), oui: ou ? true : null, n: n2, v: ou ? 1 : null, fin: ou ? il(vu) : null, ou: ou || null });
  const membres = [m('e1', 'Yanis', 1, 52, 0, 50, ['e', 'chat']), m('e2', 'Chloé', 2, 30, 1, 3, ['e', 'envoyee']), m('e3', 'Rayan', 3, 70, 2, 5), m('e4', 'Inès', 4, 96, 3, 1), m('e5', 'Tom', 5, 27, 0, 27), m('e6', 'Lina', 0, 8, 0, 8, ['e', 'joue']), m('e7', 'Sofiane', 2, 75, 1, 20), m('e8', 'Manon', 1, 5, 0, 4)];
  const v = (h, pas) => ({ q: il(h), f: new Date(new Date(il(h)).getTime() + pas.at(-1)[0] * 1000).toISOString(), pas });
  return { membres, sommes: Object.entries(n).map(([k, x]) => [k, Math.round(x / 6), Math.round(x * .7), x, x]), visites: {
    e1: [v(50, [[0, 'e', 'accueil'], [14, 'e', 'seances'], [25, 'f', 'fiche'], [48, 'e', 'accueil'], [55, 'e', 'progres'], [90, 'e', 'chat'], [121, 'q', '']])],
    e2: [v(3, [[0, 'e', 'accueil'], [8, 'e', 'seance'], [31, 'a', 'commencer'], [32, 'e', 'joue'], [95, 'a', 'serie'], [190, 'a', 'serie'], [290, 'a', 'serie'], [1500, 'a', 'ressenti'], [2450, 'e', 'envoyee'], [2470, 'a', 'partagerStory'], [2490, 'q', '']]), v(29, [[0, 'e', 'accueil'], [12, 'e', 'chat'], [40, 'a', 'ecrire'], [60, 'e', 'aide'], [85, 'q', '']])],
    e6: [v(8, [[0, 'e', 'accueil'], [20, 'e', 'seance'], [44, 'a', 'commencer'], [45, 'e', 'joue'], [130, 'a', 'serie'], [200, 'a', 'remplacerExo'], [240, 'q', '']])] } };
}
