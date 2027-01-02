'use strict';
/* L'écran Progrès, refait à la demande de HMG le 30/12/2026 : « des courbes représentatives », « une base hyper moderne avec un effet wao », « un endroit futuriste ».
   Toujours noir, comme la séance. En haut, le corps en 3D (js/corps.js) : les muscles travaillés s'allument. Dessous, trois sortes de courbes : les charges, le corps, la régularité.
   Un point est une séance ou une mesure, jamais une estimation : avec un seul point, on montre le point et on le dit. Une mesure n'est jamais bonne ni mauvaise,
   sans but ni couleur qui juge : un membre peut avoir 16 ans. Lui seul la voit (`membres.mesures`, hmg.parcours). */
const MESURES = { poids: ['Poids', 'kg', 25, 300], taille: ['Tour de taille', 'cm', 40, 200], hanches: ['Tour de hanches', 'cm', 50, 200], poitrine: ['Pectoraux', 'cm', 50, 200], epaules: ['Épaules', 'cm', 60, 220], bras: ['Bras', 'cm', 15, 80], avantbras: ['Avant-bras', 'cm', 12, 60], cuisse: ['Cuisse', 'cm', 25, 120], mollet: ['Mollet', 'cm', 18, 80], cou: ['Cou', 'cm', 20, 70], entrejambe: ['Entrejambe', 'cm', 50, 130], grandeur: ['Taille', 'cm', 100, 230] };
const PERIODES = { semaine: 'Cette semaine', mois: '4 semaines', tout: 'Tout' }, COURBES = { charges: 'Charges', corps: 'Mon corps', rythme: 'Régularité' };
const labo = { periode: 'semaine', courbe: 'charges', exo: '', mesure: 'poids', muscle: '', corps: null, toile: null };
let mesures = [], accordMesures = false;   // il a déjà dit oui, une fois, avant sa première mesure
const rangerMesures = o => { accordMesures = !!(o && o.accord); mesures = Object.keys(MESURES).flatMap(quoi => Object.entries(o && o[quoi] || {}).map(([jour, valeur]) => ({ quoi, jour, valeur }))).sort((a, b) => a.jour < b.jour ? -1 : 1); };
const mesuresDe = quoi => mesures.filter(m => m.quoi === quoi);
const nombre = (n, d = 1) => n.toLocaleString('fr-FR', { maximumFractionDigits: d }).replace(/\u202f/g, '\u00a0');
const depuisQuand = () => labo.periode === 'semaine' ? lundi() : labo.periode === 'mois' ? plusJours(lundi(), -21) : '';
const dansPeriode = () => progres.filter(s => s.semaine >= depuisQuand());

/* Les séries de chaque muscle. Un exercice compte en entier pour son muscle principal et pour moitié pour les autres, comme chez Hevy. Dix séries par semaine allument un muscle en plein. */
function travail(seances) {
  const n = Object.fromEntries(Corps.GROUPES.map(g => [g, 0])); let cardio = 0;
  for (const s of seances) for (const e of s.data) { const x = EXOS.par[e.k]; if (!x) continue; if (x.parts[0] === 'Cardio') { if (x.temps) cardio += (+e.s || 0) * (+e.r || 0); continue; } x.parts.forEach((m, i) => { if (m in n) n[m] += (+e.s || 0) * (i ? .5 : 1); }); }
  return { n, cardio: Math.round(cardio / 60) };
}
const semainesVues = seances => labo.periode === 'semaine' ? 1 : labo.periode === 'mois' ? 4 : Math.max(1, new Set(seances.map(s => s.semaine)).size);
const lumiere = (t, semaines) => Corps.GROUPES.map(g => t.n[g] ? Math.min(1, .3 + .7 * t.n[g] / (10 * semaines)) : 0);
const souleve = seances => seances.reduce((a, s) => a + s.data.reduce((b, e) => b + (e.kg > 0 && !(EXOS.par[e.k] || {}).temps ? e.kg * (+e.s || 0) * (+e.r || 0) : 0), 0), 0);
const lourd = kg => kg >= 10000 ? [nombre(kg / 1000), 't'] : [nombre(kg, 0), 'kg'];
function semainesDeSuite() { let d = lundi(), n = 0; const l = new Set(progres.map(s => s.semaine)); if (!l.has(d)) d = plusJours(d, -7); while (l.has(d)) { n++; d = plusJours(d, -7); } return n; }

/* ---------- la page */
ecrans.progres = () => {
  preparerGuide();   // la première fois, une démonstration avec des séances d'exemple (js/guide.js)
  const tete = H`<div class="tete"><h1>Tes progrès</h1>${boutonProfil()}</div>`;
  if (progres === null) return cadre(H`<main class="page labo">${tete}<p class="vide" role="status">Chargement…</p></main>`);
  return cadre(H`<main class="page labo">${tete}
    <section class="${'corps3d' + (labo.muscle && labo.corps ? ' pres' : '')}" aria-label="Tes muscles">${lectures()}<div class="toile"></div>${invite()}${deTout()}</section>
    <button class="btn s" data-a="storyAvatar">${ico('partage')}Partager mon avatar</button>
    ${volet()}
    <div class="bascule labo-choix" role="group" aria-label="Période">${Object.entries(PERIODES).map(([v, t]) => H`<button data-a="periode" data-v="${v}" class="${labo.periode === v ? 'y' : ''}" aria-pressed="${labo.periode === v ? 'true' : 'false'}">${t}</button>`)}</div>
    <div id="fiche-muscle">${ficheMuscle()}</div>
    <div class="parmuscle">${muscles()}</div>
    ${progres.length ? '' : H`<div class="premiere"><p>Après ta première séance, les muscles que tu as travaillés s’allument ici.</p><button class="btn" data-a="onglet" data-v="seances">Voir mes séances</button></div>`}
    <h2 class="sous">Tes courbes</h2>
    <div class="bascule labo-choix" role="group" aria-label="Courbe">${Object.entries(COURBES).map(([v, t]) => H`<button data-a="courbe" data-v="${v}" class="${labo.courbe === v ? 'y' : ''}" aria-pressed="${labo.courbe === v ? 'true' : 'false'}">${t}</button>`)}</div>
    <section class="courbe" data-sorte="${labo.courbe}">${panneau()}</section>
    ${progres.length ? H`<h2 class="sous">Tes séances <small>${progres.length > 40 ? `40 sur ${progres.length}` : progres.length}</small></h2>
    <div class="trace lignes">${progres.slice(-40).reverse().map(s => H`<button class="ex" data-a="detail" data-v="${cleSeance(s)}"><div><b>${s.titre}</b><small>${dateFr(s.jour, { weekday: 'long', day: 'numeric', month: 'long' })}${s.ressenti ? ', ' + ['facile', 'bien', 'dur'][s.ressenti - 1] : ''}</small></div>${ico('fleche')}</button>`)}</div>` : ''}
    <button class="btn v" data-a="revoirGuide">Revoir la démonstration</button></main>`);
};
function lectures() {
  const l = dansPeriode(), n = l.length, series = l.reduce((a, s) => a + s.data.reduce((b, e) => b + (+e.s || 0), 0), 0), prevues = labo.periode === 'semaine' ? programme(lundi()).seances.length : 0, kg = souleve(l), [v, u] = lourd(kg), suite = semainesDeSuite();
  return H`<div class="lecture hg"><b>${n}${prevues >= n && prevues ? H`<i>/${prevues}</i>` : ''}</b><small>${n > 1 || prevues > 1 ? 'séances' : 'séance'}</small></div>
    <div class="lecture hd"><b>${series}</b><small>${series > 1 ? 'séries' : 'série'}</small></div>
    ${kg ? H`<div class="lecture bg"><b>${v}<i>${u}</i></b><small>soulevés</small></div>` : ''}${suite > 1 ? H`<div class="lecture bd"><b>${suite}</b><small>semaines de\u00a0suite</small></div>` : ''}`;
}
function muscles() {
  const t = travail(dansPeriode()), f = lumiere(t, semainesVues(dansPeriode()));
  return H`${Corps.GROUPES.map((g, i) => { const n = Math.ceil(t.n[g]); return H`<button data-a="muscle" data-v="${g}" class="${labo.muscle === g ? 'y' : ''}" aria-pressed="${labo.muscle === g ? 'true' : 'false'}" aria-label="${g + ' : ' + (n ? pluriel(n, 'série') : 'pas encore')}"><span>${g}</span><b>${n || '–'}</b><i style="${'--f:' + f[i].toFixed(2)}"></i></button>`; })}
    <div><span>Cardio</span><b>${t.cardio ? H`${t.cardio}<small> min</small>` : '–'}</b><i style="${'--f:' + Math.min(1, t.cardio / (75 * semainesVues(dansPeriode()))).toFixed(2)}"></i></div>`;
}
actions.periode = v => { labo.periode = v; const y = $('.labo'); for (const x of y.querySelectorAll('.lecture')) x.remove(); y.querySelector('.toile').insertAdjacentHTML('beforebegin', lectures().s); y.querySelector('.parmuscle').innerHTML = muscles().s; $('#fiche-muscle').innerHTML = dedans(ficheMuscle()); choisirDans('periode', v); if (labo.corps) labo.corps.allumer(lumiere(travail(dansPeriode()), semainesVues(dansPeriode()))); };
actions.muscle = v => choisirMuscle(labo.muscle === v ? '' : v, true);
const choisirDans = (a, v) => { for (const b of document.querySelectorAll(`.labo [data-a=${a}]`)) { const y = b.dataset.v === v; b.classList.toggle('y', y); b.setAttribute('aria-pressed', y); } };
const montrerCourbe = () => { const c = $('.courbe'); c.dataset.sorte = labo.courbe; c.innerHTML = panneau().s; suivreDoigt(); };
actions.courbe = v => { labo.courbe = v; choisirDans('courbe', v); montrerCourbe(); };
actions.choisirSerie = v => { if (labo.courbe === 'corps') labo.mesure = v; else labo.exo = v; const r = $('.serie-choix'), x = r ? r.scrollLeft : 0; montrerCourbe(); if ($('.serie-choix')) $('.serie-choix').scrollLeft = x; };

/* ---------- un muscle à la fois (demande de HMG du 31/12/2026) : on touche le corps, ou son nom dans la liste, et ses chiffres s'ouvrent sous le corps, pour la période choisie.
   Que des séances faites : ni objectif, ni « pas assez », ni conseil. */
const invite = () => labo.muscle || Api.lire('muscleVu') ? '' : H`<p class="touche-moi">Touche un muscle</p>`;
// l'œil est sur un muscle : les chiffres du corps entier s'effacent, son nom s'affiche, et un bouton ramène au corps entier
const deTout = () => H`<b class="nom-muscle" aria-hidden="true">${labo.muscle}</b><button class="de-tout" data-a="muscle" data-v="${labo.muscle}">${ico('retour')}Tout le corps</button>`;
function approcher() { const y = $('.corps3d'), pres = !!(labo.muscle && labo.corps); if (!y) return; y.classList.toggle('pres', pres); if (pres) { $('.nom-muscle').textContent = labo.muscle; $('.de-tout').dataset.v = labo.muscle; } }
const ilYA = d => { const n = Math.round(jourNb(aujourdhui()) - jourNb(d)); return n < 1 ? 'aujourd’hui' : n === 1 ? 'hier' : n < 7 ? `il y a ${n} jours` : 'le ' + dateFr(d); };
const quiTouche = (e, g) => { const x = EXOS.par[e.k], i = x && x.parts[0] !== 'Cardio' ? x.parts.indexOf(g) : -1; return i < 0 ? 0 : (+e.s || 0) * (i ? .5 : 1); };
function chiffresDe(g, seances) {
  const l = new Map(); let series = 0, n = 0;
  for (const s of seances) { let ici = 0; for (const e of s.data) { const q = quiTouche(e, g); if (!q) continue; ici += q; const x = l.get(e.k) || { k: e.k, nom: EXOS.par[e.k].nom, series: 0, kg: 0, jour: '' }; x.series += +e.s || 0; if (e.kg > 0 && s.jour >= x.jour) { x.kg = e.kg; x.jour = s.jour; } l.set(e.k, x); } if (ici) { n++; series += ici; } }
  return { series: Math.ceil(series), seances: n, exos: [...l.values()].sort((a, b) => b.series - a.series) };
}
function ficheMuscle() {
  const g = labo.muscle; if (!g) return '';
  const c = chiffresDe(g, dansPeriode()), derniere = progres.filter(s => s.data.some(e => quiTouche(e, g))).reduce((a, s) => s.jour > a ? s.jour : a, ''), sem = Array.from({ length: 8 }, (_, i) => { const d = plusJours(lundi(), 7 * (i - 7)); return { d, n: chiffresDe(g, progres.filter(s => s.semaine === d)).series }; }), max = Math.max(1, ...sem.map(x => x.n));
  const faits = new Set(c.exos.map(e => e.k)), autres = EXOS.chercher('', g).filter(e => e.parts[0] === g && !faits.has(e.k)).slice(0, 10);
  return H`<section class="fiche-muscle" aria-label="${g}"><div class="tete-muscle"><div><h2>${g}</h2><p>${derniere ? 'Dernière fois ' + ilYA(derniere) : 'Pas encore travaillé ici'}</p></div><button class="rb" data-a="muscle" data-v="${g}" aria-label="Fermer">${ico('fermer')}</button></div>
    ${derniere ? H`<div class="chiffres-muscle"><div><b>${c.series}</b><small>${c.series > 1 ? 'séries' : 'série'}</small></div><div><b>${c.seances}</b><small>${c.seances > 1 ? 'séances' : 'séance'}</small></div><div><b>${c.exos.length}</b><small>${c.exos.length > 1 ? 'exercices' : 'exercice'}</small></div></div>
    <div class="semaines" role="img" aria-label="${'Séries par semaine : ' + sem.map(x => dateFr(x.d) + ', ' + x.n).join(' ; ')}">${sem.map((x, i) => H`<div class="${i === 7 ? 'y' : ''}"><b>${x.n || ''}</b><i style="${`--h:${(x.n / max).toFixed(2)};--x:${i}`}"></i></div>`)}</div><div class="axe"><small>${dateFr(sem[0].d)}</small><small>Séries par semaine</small><small>Maintenant</small></div>` : ''}
    ${c.exos.length ? H`<h3>Ce qui l’a fait travailler</h3><div>${c.exos.slice(0, 5).map(e => H`<button class="ex" data-a="fiche" data-v="${e.k}" data-w="${e.nom}"><span class="mini">${geste(e.k)}</span><div><b>${e.nom}</b><small>${pluriel(e.series, 'série')}${e.kg ? `, ${kilo(e.kg)} la dernière fois` : ''}</small></div>${ico('fleche')}</button>`)}</div>` : ''}
    ${autres.length ? H`<h3>${c.exos.length ? 'D’autres exercices' : 'Des exercices pour ce muscle'}</h3><div class="serie-choix">${autres.map(e => H`<button data-a="fiche" data-v="${e.k}" data-w="${e.nom}"><span class="mini">${geste(e.k)}</span><b>${e.nom}</b></button>`)}</div>` : ''}</section>`;
}
function choisirMuscle(g, tourner) {
  const neuf = g && g !== labo.muscle; labo.muscle = g; if (g && labo.deux) { labo.deux = false; labo.corps?.comparer(null); poserDeux(); majVolet(); } if (g) { Api.garder('muscleVu', 1); const p = $('.touche-moi'); if (p) p.remove(); }
  for (const b of document.querySelectorAll('.parmuscle button')) { const y = b.dataset.v === g; b.classList.toggle('y', y); b.setAttribute('aria-pressed', y); }
  $('#fiche-muscle').innerHTML = dedans(ficheMuscle()); if (labo.corps) labo.corps.montrer(g, !tourner); approcher();
  if (neuf && tourner) $('.page').scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });   // choisi dans la liste : on remonte voir le corps
}

/* ---------- les courbes */
const jourNb = d => jourDe(d).getTime() / 864e5;
const panneau = () => labo.courbe === 'rythme' ? panneauRythme() : labo.courbe === 'corps' ? panneauCorps() : panneauCharges();
function chargesNotees() {   // une ligne par exercice, un point par séance où une charge est notée
  const l = new Map(); for (const s of progres) for (const e of s.data) if (e.kg > 0) { const k = e.k || 'nom:' + e.nom; if (!l.has(k)) l.set(k, { k: e.k, cle: k, nom: e.nom, points: [] }); const p = l.get(k).points, d = p.at(-1); if (d && d.d === s.jour) d.v = Math.max(d.v, e.kg); else p.push({ d: s.jour, v: e.kg }); }
  for (const x of l.values()) x.points.sort((a, b) => a.d < b.d ? -1 : 1);
  return [...l.values()].sort((a, b) => b.points.length - a.points.length);
}
function panneauCharges() {
  const l = chargesNotees(); if (!l.length) return vierge('Note tes charges pendant ta séance : chaque séance ajoute un point ici.');
  const total = semaineParSemaine(souleve), x = labo.exo === 'total' ? null : l.find(e => e.cle === labo.exo) || l[0];
  return H`${x ? tableau(x.nom, x.points, 'kg') : tableau('Total soulevé par semaine', total, 'kg', 0)}
    <div class="serie-choix">${l.map(e => H`<button data-a="choisirSerie" data-v="${e.cle}" class="${x === e ? 'y' : ''}" aria-pressed="${x === e ? 'true' : 'false'}"><span class="mini">${geste(e.k)}</span><b>${e.nom}</b><small>${kilo(e.points.at(-1).v)}</small></button>`)}
      <button data-a="choisirSerie" data-v="total" class="${x ? '' : 'y'}" aria-pressed="${x ? 'false' : 'true'}"><span class="mini">${ico('haltere')}</span><b>Tout ensemble</b><small>par semaine</small></button></div>`;
}
function semaineParSemaine(f) { const debut = progres.reduce((a, s) => s.semaine < a ? s.semaine : a, lundi()), l = []; for (let d = debut; d <= lundi(); d = plusJours(d, 7)) l.push({ d, v: Math.round(f(progres.filter(s => s.semaine === d))), semaine: true }); return l.slice(-26); }
// On peut suivre son poids sans avoir créé de corps 3D, ou commencer un tour plus tard.
// La comparaison de la courbe porte toujours sur deux relevés de la même mesure.
function comparaisonCourbe(l) {
  if (!l.length || exemple) return '';
  const attente = attenteEcarts();
  if (attente) return monCorps() && corpsChoisi() && !labo.sansForme ? '' : H`<p class="doux">${attente}</p>`;
  if (l.length < 2) return H`<p class="doux">Reprends cette mesure un autre jour pour comparer.</p>`;
  return H`<div class="compareCourbe"><button class="puce" data-a="comparerMesure" aria-expanded="false">Avant / maintenant</button><small role="status"></small></div>`;
}
actions.comparerMesure = (_, b) => {
  const l = mesuresDe(labo.mesure), debut = l[0];
  const ouvert = b.getAttribute('aria-expanded') !== 'true' && l.length > 1 && !attenteEcarts();
  b.setAttribute('aria-expanded', String(ouvert));
  b.classList.toggle('y', ouvert);
  const sortie = b.nextElementSibling;
  if (!ouvert) { sortie.textContent = ''; return; }
  const d = l.at(-1).valeur - debut.valeur;
  const variation = d ? (d > 0 ? '+' : '−') + nombre(Math.abs(d), 2) + ' ' + MESURES[labo.mesure][1] : 'Pareil';
  sortie.textContent = variation + ' depuis le ' + dateFr(debut.jour, { day: 'numeric', month: 'short', year: 'numeric' });
};
function panneauCorps() {
  const l = mesuresDe(labo.mesure).map(m => ({ d: m.jour, v: m.valeur })), [nom, u] = MESURES[labo.mesure];
  return H`${l.length ? tableau(nom, l, u) : vierge(labo.mesure === 'poids' ? 'Ajoute ton poids quand tu veux : ta courbe commence au premier point.' : `${nom} : pas encore de mesure.`)}
    ${comparaisonCourbe(l)}
    <div class="serie-choix mots">${Object.entries(MESURES).map(([k, [t, unite]]) => { const d = mesuresDe(k).at(-1); return H`<button data-a="choisirSerie" data-v="${k}" class="${labo.mesure === k ? 'y' : ''}" aria-pressed="${labo.mesure === k ? 'true' : 'false'}"><b>${t}</b><small>${d ? nombre(d.valeur) + ' ' + unite : 'à ajouter'}</small></button>`; })}</div>
    <button class="btn" data-a="mesurer">${ico('plus')}Ajouter une mesure</button><p class="doux prive">${ico('cadenas')}Toi seul vois tes mesures.</p>${mesures.length ? H`<button class="btn v" data-a="mesMesures">Corriger ou effacer</button>` : ''}`;
}
function panneauRythme() {   // douze semaines, un jour par case : les séances allument leur jour
  const debut = plusJours(lundi(), -77), l = {}; for (const s of progres) if (s.jour >= debut) l[s.jour] = (l[s.jour] || 0) + 1;
  const n = Object.values(l).reduce((a, b) => a + b, 0), semaines = new Set(Object.keys(l).map(lundiDe)).size, suite = semainesDeSuite(), auj = aujourdhui();
  return H`<div class="chiffre"><b>${n}</b><div><strong>${n > 1 ? 'séances' : 'séance'} en 12 semaines</strong><small>${n ? (suite > 1 ? suite + ' semaines de suite en ce moment' : `Sur ${pluriel(semaines, 'semaine')}`) : 'Ta première séance allumera sa case.'}</small></div></div>
    <div class="cases" role="img" aria-label="${pluriel(n, 'séance') + ' en 12 semaines'}">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((j, y) => H`<span>${j}</span>${Array.from({ length: 12 }, (_, x) => { const d = plusJours(debut, x * 7 + y); return H`<i class="${(l[d] ? 'oui' : '') + (d === auj ? ' auj' : '') + (d > auj ? ' plustard' : '')}" style="${'--x:' + x}"></i>`; })}`)}</div>
    <div class="axe"><small>${dateFr(debut)}</small><small>Cette semaine</small></div>`;
}
const vierge = mot => H`<div class="vierge"><svg viewBox="0 0 340 120" aria-hidden="true"><path d="M0 100C50 96 70 84 110 80S180 62 214 50S290 34 340 14"/></svg><p>${typo(mot)}</p></div>`;

/* Le nombre en grand, puis la courbe. Le doigt posé dessus montre chaque point, avec sa date. */
function tableau(nom, l, u, decimales = 1) {
  const d = l.at(-1), p = l[0], ecart = d.v - p.v, quand = x => (x.semaine ? 'Semaine du ' : 'Le ') + dateFr(x.d);
  // L'écart entre mesures reste dans « Avant / maintenant » uniquement.
  const mot = labo.courbe === 'corps' ? quand(d) : l.length < 2 ? `Premier point le ${dateFr(d.d)}` : ecart ? `${ecart > 0 ? '+' : '−'}${nombre(Math.abs(ecart), decimales)} ${u} depuis le ${dateFr(p.d)}` : `Pareil depuis le ${dateFr(p.d)}`;
  return H`<div class="chiffre"><b><span class="v">${nombre(d.v, decimales)}</span><i>${u}</i></b><div><strong>${nom}</strong><small class="mot" data-mot="${mot}">${mot}</small></div></div>
    <div class="trait" data-u="${u}" data-dec="${decimales}" data-points="${JSON.stringify(l.map(x => [x.d, x.v, quand(x)]))}">${dessin(l, u, decimales, nom)}</div>`;
}
/* une courbe douce qui passe par tous les points sans jamais dépasser au-dessus ni en dessous (interpolation monotone de Fritsch et Carlson) */
function doux(p) {
  const n = p.length, m = [], t = []; if (n < 2) return ''; for (let i = 0; i < n - 1; i++) m.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0] || 1));
  t[0] = m[0]; t[n - 1] = m[n - 2]; for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (!m[i]) { t[i] = t[i + 1] = 0; continue; } const a = t[i] / m[i], b = t[i + 1] / m[i], h = Math.hypot(a, b); if (h > 3) { t[i] = 3 * a / h * m[i]; t[i + 1] = 3 * b / h * m[i]; } }
  let r = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`; for (let i = 0; i < n - 1; i++) { const h = (p[i + 1][0] - p[i][0]) / 3; r += `C${(p[i][0] + h).toFixed(1)} ${(p[i][1] + t[i] * h).toFixed(1)} ${(p[i + 1][0] - h).toFixed(1)} ${(p[i + 1][1] - t[i + 1] * h).toFixed(1)} ${p[i + 1][0].toFixed(1)} ${p[i + 1][1].toFixed(1)}`; } return r;
}
const pasRond = x => { const p = 10 ** Math.floor(Math.log10(x)), n = x / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
const HAUT = 216, SOL = 178;
function placer(l, L) {   // les dates à leur vraie place : deux semaines sans séance se voient
  const a = jourNb(l[0].d), z = jourNb(l.at(-1).d), v = l.map(x => x.v), bas = Math.min(...v), haut = Math.max(...v), marge = Math.max((haut - bas) * .16, haut * .015, .5), pas = pasRond((haut - bas + 2 * marge) / 3), y0 = Math.max(0, Math.floor((bas - marge * .6) / pas) * pas), y1 = Math.max(y0 + pas, Math.ceil((haut + marge * .4) / pas) * pas);
  const X = d => l.length < 2 ? L * .5 : 26 + (jourNb(d) - a) / (z - a || 1) * (L - 26 - 62), Y = n => SOL - (n - y0) / (y1 - y0) * (SOL - 22), lignes = []; for (let n = y0; n <= y1 + 1e-6; n += pas) lignes.push(+n.toFixed(4));
  return { p: l.map(x => [X(x.d), Y(x.v)]), lignes: lignes.map(n => [n, Y(n)]) };
}
function dessin(l, u, dec, nom) {
  const L = Math.min(520, appli.clientWidth || 390), { p, lignes } = placer(l, L), t = doux(p), fin = p.at(-1), g = 'g' + (dessin.n = (dessin.n || 0) + 1);
  return brut(`<svg class="fond" viewBox="0 0 ${L} ${HAUT}" aria-hidden="true">${lignes.map(([n, y]) => `<line x1="0" x2="${L}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/><text x="${L - 10}" y="${(y - 5).toFixed(1)}" text-anchor="end">${nombre(n, dec)}</text>`).join('')}
    ${l.length > 1 ? `<text x="20" y="${HAUT - 10}">${echap(dateFr(l[0].d, { day: 'numeric', month: 'short' }))}</text><text x="${(fin[0] + 14).toFixed(1)}" y="${HAUT - 10}" text-anchor="end">${echap(dateFr(l.at(-1).d, { day: 'numeric', month: 'short' }))}</text>` : ''}</svg>
  <svg class="ligne" viewBox="0 0 ${L} ${HAUT}" role="img" aria-label="${echap(`${nom} : ` + l.slice(-12).map(x => `${dateFr(x.d)}, ${nombre(x.v, dec)} ${u}`).join(' ; '))}"><defs><linearGradient id="${g}a" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ff7a1a" stop-opacity=".42"/><stop offset=".55" stop-color="#ff7a1a" stop-opacity=".10"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></linearGradient><linearGradient id="${g}b" gradientUnits="userSpaceOnUse" x1="${p[0][0]}" x2="${fin[0] + .1}" y1="0" y2="0"><stop offset="0" stop-color="#c24a00"/><stop offset=".6" stop-color="#ff7a1a"/><stop offset="1" stop-color="#ffd9a8"/></linearGradient><linearGradient id="${g}c" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffc48a" stop-opacity=".55"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></linearGradient></defs>
    ${t ? `<path d="${t}L${fin[0].toFixed(1)} ${SOL}L${p[0][0].toFixed(1)} ${SOL}Z" fill="url(#${g}a)"/>` : ''}${p.slice(-40).map(([x, y]) => `<rect x="${(x - .5).toFixed(1)}" y="${y.toFixed(1)}" width="1" height="${Math.max(0, SOL - y).toFixed(1)}" fill="url(#${g}c)"/>`).join('')}
    ${t ? `<g fill="none" stroke="#ff7a1a" stroke-linecap="round" stroke-linejoin="round"><path d="${t}" stroke-width="13" opacity=".10"/><path d="${t}" stroke-width="7" opacity=".20"/><path d="${t}" stroke-width="3" stroke="url(#${g}b)"/></g>` : ''}${p.length > 1 && p.length < 16 ? p.slice(0, -1).map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" fill="#0d0b09" stroke="#ff9d57" stroke-width="1.8"/>`).join('') : ''}</svg>
  <i class="bout" style="left:${(100 * fin[0] / L).toFixed(2)}%;top:${(100 * fin[1] / HAUT).toFixed(2)}%"></i><i class="visee" hidden><b></b></i>`);
}
function suivreDoigt() {
  const z = $('.trait'); if (!z) return; const l = JSON.parse(z.dataset.points), L = Math.min(520, appli.clientWidth || 390), { p } = placer(l.map(([d, v]) => ({ d, v })), L), c = $('.courbe .chiffre'), v = c.querySelector('.v'), mot = c.querySelector('.mot'), vis = z.querySelector('.visee'), dec = +z.dataset.dec; if (l.length < 2) return;
  const aller2 = e => { const r = z.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * L; let k = 0; p.forEach((q, i) => { if (Math.abs(q[0] - x) < Math.abs(p[k][0] - x)) k = i; }); vis.hidden = false; vis.style.left = 100 * p[k][0] / L + '%'; vis.firstChild.style.top = 100 * p[k][1] / HAUT + '%'; v.textContent = nombre(l[k][1], dec); mot.textContent = l[k][2]; z.classList.add('tenu'); };
  const lacher = () => { vis.hidden = true; v.textContent = nombre(l.at(-1)[1], dec); mot.textContent = mot.dataset.mot; z.classList.remove('tenu'); };
  z.onpointerdown = e => { aller2(e); try { z.setPointerCapture(e.pointerId); } catch { /* un doigt déjà levé */ } }; z.onpointermove = e => { if (e.pointerType === 'mouse' || e.buttons || e.pressure) aller2(e); }; z.onpointerup = z.onpointercancel = z.onpointerleave = lacher;
}

/* ---------- ce qui se passe une fois la page affichée */
// le mannequin, ou son corps à ses mesures : quand elles changent, on le refait
const sorteCorps = () => sexe() + JSON.stringify(monCorps());
async function monterCorps() {
  const place = $('.toile'); if (!place) return;
  if (labo.toile && labo.corps && labo.toile.vivante && labo.sorte === sorteCorps() && !labo.sansForme) { place.replaceChildren(labo.toile); corpsPret(); return; }   // la page se redessine : le corps ne repart pas de zéro
  const cv = document.createElement('canvas'), m = sexe(), l0 = joursDuCorps(), moi = monCorps() && corpsAu(labo.jour != null && l0[labo.jour] || aujourdhui()); labo.sorte = sorteCorps(); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Ton corps en 3D. Fais-le tourner du doigt, et touche un muscle pour voir ses chiffres.'); place.replaceChildren(cv);
  const trajet = avatarPassage.origine();
  let c = null; const l = dansPeriode(); try { c = await Corps.monter(cv, { modele: m, mesures: moi, histoire: true, depuis: trajet ? 2 : 0, couleurs: couleursCorps(), forces: lumiere(travail(l), semainesVues(l)), immobile: matchMedia('(prefers-reduced-motion:reduce)').matches, touche: g => { if (!labo.deux && (g || labo.muscle)) choisirMuscle(g === labo.muscle ? '' : g, false); }, perdu: () => { if (labo.toile === cv) { labo.toile = labo.corps = null; monterCorps(); } } }); } catch { /* pas de réseau, ou un téléphone sans 3D : l'image fixe */ }
  if (!cv.isConnected) { c?.arreter(); return; } if (!c) { place.innerHTML = `<img src="img/corps/corps-${m}.webp?v=1" alt="">`; corpsPret(); return; }
  cv.vivante = true; labo.toile = cv; labo.corps = c; if (labo.muscle) c.montrer(labo.muscle); approcher(); corpsPret();
  avatarPassage.arriver(cv, c, trajet);
}
apres.progres = async () => {
  if (progres !== null) { monterCorps(); suivreDoigt(); }
  if (story?.avatar && progres !== null) return;   // refermer l’affiche ne demande aucune donnée
  const compte = jeton(), r = await Api.appel('progres'); if (compte !== jeton()) return; if (r.err) { if (progres === null && vue.nom === 'progres') { const v = $('.vide'); if (v) v.textContent = 'Pas de réseau. Réessaie dans un instant.'; } return; }
  if (exemple) { const montrees = mesures; exemple.progres = r.seances; rangerMesures(r.mesures); exemple.mesures = mesures; mesures = montrees; return; }   // la démonstration est à l'écran : les siennes attendent
  const avant = JSON.stringify([progres, mesures]); progres = r.seances; rangerMesures(r.mesures); const neuf = avant !== JSON.stringify([progres, mesures]); if (neuf && vue.nom === 'progres' && !feuille) rendre();
};
const cleSeance = s => [s.semaine, s.seance, s.g].filter(Boolean).join(' ');   // g : le responsable l'a faite avec un autre de ses groupes
actions.detail = v => { const s = progres.find(x => cleSeance(x) === v); if (s) ouvrir({ nom: 'detail', s }); };
feuilles.detail = ({ s }) => H`<h2>${s.titre}</h2><p class="doux">${dateFr(s.jour, { weekday: 'long', day: 'numeric', month: 'long' })}</p><div>${s.data.map(e => H`<div class="ex"><div><b>${e.nom}</b><small>${pluriel(e.s, 'série')} de ${EXOS.par[e.k] && EXOS.par[e.k].temps ? temps(e.r) : e.r}</small></div>${e.kg ? H`<b>${kilo(e.kg)}</b>` : ''}</div>`)}</div><button class="btn" data-a="story">${ico('partage')}Partager en story</button>${s.g ? H`<p class="doux">Tu l’as faite avec le groupe ${s.g}. Pour la supprimer, ouvre ce groupe.</p>` : H`<button class="btn s d" data-a="oublier" data-v="${cleSeance(s)}">Supprimer cette séance</button>`}<button class="btn v" data-a="fermer">Fermer</button>`;
actions.oublier = async v => { const [semaine, seance] = v.split(' '), r = await Api.appel('oublier', { semaine, seance }); if (probleme(r)) return; poser(r); progres = progres.filter(x => cleSeance(x) !== v); fermer(); };

/* ---------- ses mesures : une à la fois, un chiffre et un jour. On demande son accord une seule fois, avant la première : ce sont des chiffres sur son corps. */
Object.assign(erreurs, { mesure: 'Vérifie le chiffre.', accord: 'Coche la case pour continuer.' });
actions.mesurer = () => ouvrir({ nom: 'mesurer', quoi: labo.mesure, jour: aujourdhui(), valeur: '' });
feuilles.mesurer = f => { const [t, u] = MESURES[f.quoi], d = mesuresDe(f.quoi).at(-1);
  return H`<h2>${t}</h2><div class="serie-choix mots">${Object.entries(MESURES).map(([k, [n]]) => H`<button data-a="quoiMesurer" data-v="${k}" class="${f.quoi === k ? 'y' : ''}" aria-pressed="${f.quoi === k ? 'true' : 'false'}"><b>${n}</b></button>`)}</div>
    <label class="grand-champ"><input type="text" id="mesure" inputmode="decimal" maxlength="6" autocomplete="off" placeholder="${d ? nombre(d.valeur) : '0'}" value="${f.valeur}" aria-label="${t + ' en ' + (u === 'kg' ? 'kilos' : 'centimètres')}"><span>${u}</span></label>
    <label class="champ"><span>Le jour</span><input type="date" id="jourMesure" max="${aujourdhui()}" value="${f.jour}"></label>
    ${accordMesures ? '' : H`<label class="case"><input type="checkbox" id="accordMesures"><span>D’accord pour garder mes mesures dans mon compte. Moi seul les vois, et je peux tout effacer quand je veux.</span></label>`}
    <button class="btn" data-a="garderMesure">Enregistrer</button><button class="btn v" data-a="fermer">Annuler</button>`; };
const lireMesure = () => { feuille.valeur = $('#mesure').value; feuille.jour = $('#jourMesure').value; };
actions.quoiMesurer = v => { lireMesure(); const c = $('#accordMesures'), oui = c && c.checked, x = $('.feuille .serie-choix').scrollLeft; feuille.quoi = v; feuille.valeur = ''; dessinerFeuille(); $('.feuille .serie-choix').scrollLeft = x; if (oui) $('#accordMesures').checked = true; };
actions.garderMesure = async () => {
  lireMesure(); const { quoi, jour } = feuille, [, u, bas, haut] = MESURES[quoi], v = parseFloat(feuille.valeur.trim().replace(',', '.')), c = $('#accordMesures');
  if (!/^\d{1,3}([.,]\d{0,2})?$/.test(feuille.valeur.trim()) || !(v >= bas && v <= haut)) return toast(`Entre un chiffre entre ${bas} et ${haut} ${u}.`); if (!jour || jour > aujourdhui()) return toast('Choisis un jour passé, ou aujourd’hui.'); if (c && !c.checked) return toast(erreurs.accord);
  const r = await Api.appel('mesure', { quoi, jour, valeur: v, ...(c ? { accord: true } : {}) }); if (probleme(r)) return; rangerMesures(r.mesures); labo.courbe = 'corps'; labo.mesure = quoi; fermer(); toast('Mesure enregistrée.');
};
actions.mesMesures = () => ouvrir({ nom: 'mesMesures' });
feuilles.mesMesures = () => { const l = mesuresDe(labo.mesure).slice().reverse(), [t, u] = MESURES[labo.mesure];
  return H`<h2>${t}</h2>${l.length ? H`<div>${l.map(m => H`<div class="ex"><div><b>${nombre(m.valeur)} ${u}</b><small>${dateFr(m.jour, { day: 'numeric', month: 'long', year: 'numeric' })}</small></div><button class="puce s" data-a="effacerMesure" data-v="${m.jour}" aria-label="${'Effacer la mesure du ' + dateFr(m.jour)}">Effacer</button></div>`)}</div>` : H`<p class="doux">Pas encore de mesure.</p>`}
    <button class="btn s d" data-a="effacerMesures">Effacer toutes mes mesures</button><button class="btn v" data-a="fermer">Fermer</button>`; };
actions.effacerMesure = async jour => { const r = await Api.appel('mesure', { quoi: labo.mesure, jour, valeur: null }); if (probleme(r)) return; rangerMesures(r.mesures); if (mesuresDe(labo.mesure).length) dessinerFeuille(); else fermer(); };
actions.effacerMesures = () => question('Effacer toutes tes mesures ?', 'Ton poids et toutes tes tailles seront effacés de la base tout de suite. Tu ne pourras pas revenir en arrière.', 'Tout effacer', 'effacerMesuresOui');
actions.effacerMesuresOui = async () => { const r = await Api.appel('mesures_effacer'); if (probleme(r)) return; Api.garder('avatar', '?'); if (labo.corps) labo.corps.arreter(); labo.corps = labo.toile = null; rangerMesures(r.mesures); fermer(); toast('Tes mesures sont effacées.'); };
