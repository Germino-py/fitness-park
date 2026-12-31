'use strict';
/* Le guide de Progrès (demande de HMG du 31/12/2026 : « en démonstration réelle, pas de vidéo ») : la première fois, dans le vrai écran, on fait soi-même cinq gestes. L'appli montre où, et avance quand le geste est fait.
   Un nouveau membre n'a encore rien à voir : le guide montre donc des séances d'exemple, marquées comme telles. Elles restent dans `exemple`, jamais dans la base ni sur le téléphone, et les siennes reviennent à la fin.
   Même allure que la visite de la première arrivée. Une seule fois (`progresGuide`, sur le téléphone), « Passer » toujours là, à revoir en bas de Progrès. */
const GESTES = [
  { titre: 'Fais tourner le corps', mot: 'Voici un exemple, avec des séances inventées. Un muscle qui travaille s’allume.', geste: ['change', 'Glisse ton doigt sur le corps'], bravo: 'Il tourne dans tous les sens', reste: 700, corps: true, haut: () => 0, vise: () => ['.labo>.tete', '.toile'], fait: () => labo.corps.tire() > 1.2 },
  { titre: 'Touche un muscle', mot: 'Tu veux savoir ce qu’il a fait ? Demande-lui.', geste: ['doigt', 'Touche les quadriceps, ou un autre'], bravo: 'On s’en approche', reste: 1900, corps: true, haut: () => 0, vise: () => ['.labo>.tete', '.toile'], entre: () => labo.corps.guider('Quadriceps'), point: () => labo.corps.ou('Quadriceps'), fait: () => !!labo.muscle },
  { titre: 'Tout ce qu’il a fait', mot: 'Tes séries, tes séances et tes huit dernières semaines.', geste: ['fermer', 'Touche la croix pour revenir'], bravo: 'Retour au corps entier', reste: 1300, haut: () => '.fiche-muscle', vise: () => ['.tete-muscle', '.chiffres-muscle', '.semaines', '.fiche-muscle .axe'], cible: '.tete-muscle .rb', fait: () => !labo.muscle },
  { titre: 'Suis tes charges', mot: 'Note-les pendant ta séance : chaque séance ajoute un point.', geste: ['change', 'Glisse ton doigt sur la courbe'], bravo: 'Un point, c’est une séance', reste: 900, haut: () => '.courbe', vise: () => ['.courbe .chiffre', '.trait'], cible: '.trait', glisse: true, fait: () => doigtee.points > 2 && !$('.trait.tenu') },
  { titre: 'Et ton corps ?', mot: 'Poids, tour de bras, tour de taille : seulement si tu en as envie.', geste: ['doigt', 'Touche « Mon corps »'], haut: () => '.bascule[aria-label=Courbe]', vise: () => ['.bascule[aria-label=Courbe]', '.courbe .chiffre', '.trait'], cible: '[data-a=courbe][data-v=corps]', fait: () => labo.courbe === 'corps' },
];
let exemple = null, guide = null, guideVoulu = false;   // exemple : ses vraies données, mises de côté pendant le guide
const doigtee = { points: 0, mot: '' };
const guideAttendu = () => (guideVoulu || !Api.lire('progresGuide')) && !exemple && !feuille && !!E && !(typeof visiteEnCours === 'function' && visiteEnCours());

// dix semaines inventées, faites avec les exercices du groupe Muscle ; rien au-delà d'hier
function donneesExemple() {
  const l = [], s = EXOS.depart('muscle').seances, kg = [20, 22.5, 22.5, 25, 27.5, 27.5, 30, 32.5, 32.5, 35], hier = plusJours(aujourdhui(), -1);
  kg.forEach((k, w) => s.forEach((x, i) => { const semaine = plusJours(lundi(), 7 * (w - 9)), jour = plusJours(semaine, [0, 1, 3, 4][i]); if (jour > hier || w === 4 && i > 1) return;
    l.push({ semaine, seance: x.id, titre: x.titre, jour, ressenti: 2, data: x.exos.map(e => ({ k: e.k, nom: e.nom, s: e.series, r: e.reps, ...(EXOS.par[e.k].temps ? {} : { kg: k }) })) }); }));
  return { seances: l, mesures: [24, 24.5, 24.5, 25, 25.5, 26].map((valeur, i) => ({ quoi: 'bras', jour: plusJours(lundi(), 7 * (i - 6)), valeur })) };
}
const lacherCorps = () => { if (labo.corps) labo.corps.arreter(); labo.corps = labo.toile = null; };
// appelée au début de l'écran Progrès, avant qu'il se dessine
function preparerGuide() {
  if (!guideAttendu()) return; guideVoulu = false; const x = donneesExemple();
  exemple = { progres, mesures, labo: { periode: labo.periode, courbe: labo.courbe, exo: labo.exo, mesure: labo.mesure } };
  lacherCorps(); progres = x.seances; mesures = x.mesures; Object.assign(labo, { periode: 'mois', courbe: 'charges', exo: '', mesure: 'bras', muscle: '' });
  requestAnimationFrame(ouvrirGuide);
}
function rendreLesSiennes() { if (!exemple) return; ({ progres, mesures } = exemple); Object.assign(labo, exemple.labo, { muscle: '' }); exemple = null; lacherCorps(); }
function ouvrirGuide(t) {
  if (!exemple || guide || vue.nom !== 'progres') return;
  const v = document.createElement('div'); v.className = 'guide'; v.innerHTML = H`<svg aria-hidden="true"><path fill-rule="evenodd"/></svg><i class="iciGuide" hidden></i><section role="dialog" aria-labelledby="motGuide" tabindex="-1"></section>`.s; document.body.append(v);
  $('#toast').hidden = true; guide = { v, etape: -1, liste: GESTES, trou: null, avant: t, depuis: t, fini: 0 }; etapeGuide(0); requestAnimationFrame(suivreGuide);
}
function etapeGuide(n) {
  const g = guide, e = g.liste[n], carte = g.v.lastChild; if (g.etape < 0 || g.liste[g.etape] !== e) { g.fini = 0; g.pret = false; g.depuis = performance.now(); } g.etape = n;
  carte.innerHTML = H`<div class="pasGuide"><span role="img" aria-label="Étape ${n + 1} sur ${g.liste.length}">${g.liste.map((x, i) => H`<i class="${i <= n ? 'y' : ''}"></i>`)}</span><em>Exemple</em><button data-guide="fin">Passer</button></div>
    <div id="motGuide"><h2>${e.titre}</h2><p>${e.mot}</p></div><p class="aFaire" role="status">${ico(e.geste[0])}<b>${e.geste[1]}</b><button data-guide="suite" hidden>Suivant</button></p>`.s;
  if (carte.animate && !fige) carte.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
  carte.focus({ preventScroll: true });
}
function gesteFait(t) {
  const g = guide, e = g.liste[g.etape], carte = g.v.lastChild; g.fini = t;
  if (g.etape < g.liste.length - 1) { const p = carte.querySelector('.aFaire'); p.classList.add('fait'); p.innerHTML = H`${ico('coche')}<b>${e.bravo}</b>`.s; return; }
  carte.querySelector('#motGuide').innerHTML = H`<h2>Tes mesures restent privées</h2><p>L’exemple est fini. Ta prochaine séance s’ajoutera à tes vrais progrès.</p>`.s;
  carte.querySelector('.aFaire').outerHTML = H`<button class="btn" data-guide="fin">Voir mes progrès</button>`.s; carte.querySelector('[data-guide=fin]').hidden = true; carte.focus({ preventScroll: true });
}
function finirGuide() {
  if (!exemple) return; Api.garder('progresGuide', 1); if (guide) guide.v.remove(); guide = null; rendreLesSiennes();
  if (vue.nom === 'progres') { const p = $('.page'); if (p) p.scrollTop = 0; } rendre(); donnerPasse();
}
// le bouton retour du téléphone : ses vraies données reviennent avant que l'écran suivant se dessine
addEventListener('popstate', () => { if (!exemple) return; if (guide) guide.v.remove(); guide = null; rendreLesSiennes(); }, true);

/* À chaque image : on regarde si le geste est fait, on amène ce dont on parle au-dessus de la carte, et la lumière le suit. Seul ce qui est éclairé répond au doigt : ailleurs, le voile l'arrête. */
function suivreGuide(t) {
  const g = guide; if (!g) return; if (vue.nom !== 'progres' || feuille || !jeton()) return finirGuide(); requestAnimationFrame(suivreGuide);
  const page = $('.page.labo'); if (!page) return; const dt = Math.min(60, t - g.avant); g.avant = t; page.classList.add('guidee');
  if (g.liste[0].corps && $('.toile>img')) { g.liste = GESTES.slice(1).map((e, i) => i ? e : { ...e, corps: false, geste: ['doigt', 'Touche « Quadriceps »'], reste: 700, haut: () => '.parmuscle', vise: () => ['.parmuscle'], entre: null, point: null, cible: '.parmuscle [data-v=Quadriceps]' }); g.etape = -1; etapeGuide(0); }   // un téléphone sans 3D : on passe par la liste des muscles
  const e = g.liste[g.etape], dernier = g.etape === g.liste.length - 1, monte = !e.corps || labo.corps && labo.corps.age() > 1.7;
  if (monte && !g.pret) { g.pret = true; g.depuis = t; doigtee.points = 0; if (labo.corps) labo.corps.guider(''); if (e.entre) e.entre(); }
  const m = $('.trait.tenu') && $('.courbe .mot').textContent; if (m && m !== doigtee.mot) { doigtee.mot = m; doigtee.points++; }
  if (g.pret && !g.fini && e.fait()) gesteFait(t);
  if (g.fini && !dernier && t - g.fini > e.reste) return etapeGuide(g.etape + 1);
  const carte = g.v.lastChild, aide = carte.querySelector('[data-guide=suite]'); if (aide && t - g.depuis > 9000) aide.hidden = false;   // le geste ne vient pas, ou un lecteur d'écran : un bouton prend le relais

  const cadreA = appli.getBoundingClientRect(), net = parseFloat(getComputedStyle(carte).scrollMarginTop) || 0, hautCarte = innerHeight - (parseFloat(getComputedStyle(carte).bottom) || 0) - carte.offsetHeight;
  carte.style.left = cadreA.left + 12 + 'px'; carte.style.width = cadreA.width - 24 + 'px';
  // la page glisse jusqu'à l'endroit ; après la croix, on reste en haut le temps de voir le corps reculer
  const ou = g.fini && e.cible === '.tete-muscle .rb' ? 0 : e.haut(), n = ou && $(ou), y = n ? page.scrollTop + n.getBoundingClientRect().top - net - 14 : ou ? page.scrollTop : 0, ecart = Math.max(0, Math.min(y, page.scrollHeight - page.clientHeight)) - page.scrollTop;
  if (Math.abs(ecart) > .6) page.scrollTop += fige || Math.abs(ecart) < 2 ? ecart : Math.sign(ecart) * Math.max(1, Math.abs(ecart) * (1 - Math.exp(-dt / 110)));

  const l = (g.fini && e.cible === '.tete-muscle .rb' ? ['.labo>.tete', '.toile'] : e.vise()).map(q => $(q)).filter(Boolean).map(x => x.getBoundingClientRect()); if (!l.length) return;
  const x1 = Math.max(cadreA.left + 5, Math.min(...l.map(r => r.left)) - 8), y1 = Math.max(net + 4, Math.min(...l.map(r => r.top)) - 8), x2 = Math.min(cadreA.right - 5, Math.max(...l.map(r => r.right)) + 8), y2 = Math.max(y1 + 40, Math.min(hautCarte - 10, Math.max(...l.map(r => r.bottom)) + 8));
  const but = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }, f = fige || !g.trou ? 1 : 1 - Math.exp(-dt / 85);
  g.trou = g.trou ? Object.fromEntries(Object.entries(but).map(([k, v]) => [k, Math.abs(v - g.trou[k]) < .3 ? v : g.trou[k] + (v - g.trou[k]) * f])) : but;
  const { x, y: h0, w, h } = g.trou, r = Math.min(28, w / 2, h / 2), d = `M0 0H${innerWidth}V${innerHeight}H0zM${x + r} ${h0}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`, p = g.v.querySelector('path'); if (p.getAttribute('d') !== d) p.setAttribute('d', d);

  // ce qui répond au doigt, et le rond qui montre où
  const actif = g.pret && !g.fini ? e.cible || '.toile' : ''; for (const q of page.querySelectorAll('.guidable')) if (!actif || !q.matches(actif)) q.classList.remove('guidable'); const cible = actif && $(actif); if (cible) cible.classList.add('guidable');
  const ici = g.v.children[1]; ici.hidden = !cible || g.trou.y + g.trou.h < 60; if (!cible) return;
  const c = cible.getBoundingClientRect(), gl = e.glisse || e.corps && !e.point, pt = e.point ? e.point() : gl ? [c.left + c.width / 2, c.top + c.height * (e.glisse ? .5 : .62)] : [c.left + c.width / 2, c.top + c.height / 2];
  ici.className = gl ? 'iciGuide glisse' : 'iciGuide'; const taille = gl || e.point ? '' : `;width:${c.width + 10}px;height:${c.height + 10}px`; ici.style.cssText = `left:${pt[0]}px;top:${pt[1]}px${taille}`; if (gl && $('.trait.tenu, .toile>canvas:active')) ici.hidden = true;
}
document.addEventListener('click', e => { const b = guide && e.target.closest('[data-guide]'); if (!b) return;
  if (b.dataset.guide === 'fin') return finirGuide(); const n = guide.etape;   // « Suivant » : l'appli fait le geste à sa place
  if (guide.liste[n].cible === '[data-a=courbe][data-v=corps]') actions.courbe('corps'); else if (guide.liste[n].cible === '.tete-muscle .rb') choisirMuscle('', false); else if (!labo.muscle && n === guide.liste.length - 4) choisirMuscle('Quadriceps', false); else gesteFait(performance.now()); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && guide) finirGuide(); });
actions.revoirGuide = () => { guideVoulu = true; $('.page').scrollTop = 0; rendre(); };
