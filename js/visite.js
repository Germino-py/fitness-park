'use strict';
/* La visite de la première arrivée (demande de HMG du 31/12/2026) : quatre arrêts dans la vraie appli, et on avance en touchant le vrai bouton du menu, pas en lisant une suite de pages.
   Quatre et pas plus : 74 % des gens finissent une visite de quatre étapes, 16 % à partir de sept (Chameleon). « Passer » est toujours là.
   Elle est due à qui vient de rejoindre un groupe (`visite`, sur le téléphone), et suit la personne de Safari à l'icône (js/passage.js) : on ne la voit qu'une fois. */
const ARRETS = [
  { ecran: 'accueil', vise: ['.grande'], vers: 'chat', dit: () => aFaire() ? ['Ta séance est prête', `Calée sur ${souple() ? 'ton rythme' : 'tes jours'}, chaque geste expliqué.`] : ['Tes séances arrivent ici', 'Elles suivent tes jours, et l’appli te montre chaque geste.'] },
  { ecran: 'chat', vise: ['.chat .haut'], vers: 'aide', dit: () => ['Ton groupe est là', 'On se parle, on se motive. Pour inviter un ami, passe par son nom.'] },
  { ecran: 'aide', vise: ['#rapides', '.ecrire'], vers: 'accueil', dit: () => ['Une question ? Demande', 'Un Mentor HMG te répond. Ton groupe ne voit pas ta question.'] },
  { ecran: 'accueil', onglet: 'progres', dit: () => ['Tes progrès s’allument ici', 'Chaque séance finie éclaire les muscles que tu as travaillés.'] },
];
let arret = -1, trous = null, voileVisite = null;
// vrai tant que la visite est à l'écran : rien d'autre ne doit s'ouvrir tout seul par-dessus
function visiteEnCours() { return arret >= 0; }
const boutonMenu = v => $(`.ilot [data-v="${v}"]`);

// appelée à chaque écran dessiné : elle commence sur l'accueil, et s'arrête si la personne part ailleurs
function suivreVisite() {
  if (arret < 0) { if (Api.lire('visite') && jeton() && E && !E.moi.coach && vue.nom === 'accueil' && !feuille && !cours) allerArret(0); return; }
  if (vue.nom !== ARRETS[arret].ecran || feuille || !jeton()) finirVisite();
}
function allerArret(n) {
  const a = ARRETS[n], [titre, mot] = a.dit(), onglet = a.vers && onglets().find(o => o[0] === a.vers); arret = n;
  if (vue.nom !== a.ecran) aller(a.ecran, {}, true);   // sans rien ajouter au bouton retour
  if (!voileVisite) {
    voileVisite = document.createElement('div'); voileVisite.className = 'visite'; trous = null; $('#toast').hidden = true; appli.inert = true;
    voileVisite.innerHTML = H`<svg aria-hidden="true"><path fill-rule="evenodd"/></svg><button class="cible" data-visite="suite"></button><section role="dialog" aria-modal="true" aria-labelledby="motVisite" tabindex="-1"></section>`.s;
    document.body.append(voileVisite); requestAnimationFrame(dessinerVisite);
  }
  const carte = voileVisite.lastChild, cible = voileVisite.children[1];
  carte.innerHTML = H`<div class="pasVisite"><span role="img" aria-label="Étape ${n + 1} sur ${ARRETS.length}">${ARRETS.map((x, i) => H`<i class="${i <= n ? 'y' : ''}"></i>`)}</span>${onglet ? H`<button data-visite="fin">Passer</button>` : ''}</div>
    <div id="motVisite"><h2>${titre}</h2><p>${mot}</p></div>${onglet ? H`<p class="aToucher">Touche ${ico(onglet[1])}<b>${onglet[2]}</b></p>` : H`<button class="btn" data-visite="fin">C’est parti</button>`}`.s;
  cible.hidden = !onglet; if (onglet) cible.setAttribute('aria-label', onglet[2]);
  if (carte.animate && !fige) carte.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 80, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
  carte.focus({ preventScroll: true });
}
function sortirVisite() { finirVisite(); if (vue.nom !== 'accueil') aller('accueil', {}, true); else $('.accueil')?.scrollTo(0, 0); }
function finirVisite() { arret = -1; Api.garder('visite', null); if (voileVisite) voileVisite.remove(); voileVisite = null; appli.inert = false; donnerPasse(); }

// ce qu'on éclaire : le morceau de l'écran dont on parle, et le bouton à toucher
function aEclairer() {
  const a = ARRETS[arret], l = (a.vise || []).map($).filter(Boolean).map(x => x.getBoundingClientRect()), b = boutonMenu(a.vers || a.onglet), i = b && b.querySelector('.ic').getBoundingClientRect();
  const r = i ? { x: i.x + i.width / 2 - 27, y: i.y + i.height / 2 - 27, w: 54, h: 54, r: 27 } : null;
  if (!l.length) return [r && { ...r, x: r.x + 27, y: r.y + 27, w: 0, h: 0, r: 0 }, r];
  const bord = appli.getBoundingClientRect(), x = Math.max(bord.left + 6, Math.min(...l.map(q => q.left)) - 6), y = Math.min(...l.map(q => q.top)) - 6;
  return [{ x, y, w: Math.min(bord.right - 6, Math.max(...l.map(q => q.right)) + 6) - x, h: Math.max(...l.map(q => q.bottom)) + 6 - y, r: 30 }, r];
}
const trace = ({ x, y, w, h, r }) => { r = Math.min(r, w / 2, h / 2); return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`; };
let avantVisite = 0;
/* À chaque image, la lumière glisse vers ce qu'elle doit montrer : elle suit donc aussi un écran qui se redessine ou un téléphone qu'on tourne. */
function dessinerVisite(t) {
  if (!voileVisite) return; requestAnimationFrame(dessinerVisite);
  const page = $('.page.accueil'), g = page && $('.grande');
  if (g && arret === 0) page.scrollTop += g.getBoundingClientRect().top - parseFloat(getComputedStyle(page).paddingTop);   // la séance monte en haut, la carte se pose dessous
  else if (page && page.scrollTop) page.scrollTop = 0;
  const but = aEclairer(); if (!but[1]) return;
  const f = fige || !trous ? 1 : 1 - Math.exp(-Math.min(60, t - avantVisite) / 85); avantVisite = t;
  trous = but.map((b, i) => Object.fromEntries(Object.entries(b).map(([k, v]) => { const d = trous ? trous[i][k] : v; return [k, Math.abs(v - d) < .3 ? v : d + (v - d) * f]; })));
  const d = `M0 0H${innerWidth}V${innerHeight}H0z` + trous.map(trace).join(''), p = voileVisite.querySelector('path'); if (p.getAttribute('d') !== d) p.setAttribute('d', d);
  const [z, b] = but, a = appli.getBoundingClientRect(), menu = $('.ilot').getBoundingClientRect().top, carte = voileVisite.lastChild, c = voileVisite.children[1], haut = parseFloat(getComputedStyle(carte).getPropertyValue('scroll-margin-top')) || 0;
  c.style.cssText = `left:${b.x}px;top:${b.y}px`;
  // sous ce qu'on éclaire, juste au-dessus du menu ; ou en haut quand l'endroit éclairé touche le menu
  const enBas = z.w < 1 || z.y < menu - (z.y + z.h), y = enBas ? menu - 14 - carte.offsetHeight : Math.max(haut + 12, z.y - 14 - carte.offsetHeight);
  carte.style.left = a.left + 14 + 'px'; carte.style.width = a.width - 28 + 'px'; carte.style.top = y + 'px';
}
document.addEventListener('click', e => {
  if (!voileVisite || !voileVisite.contains(e.target)) return; const b = e.target.closest('[data-visite]');
  if (!b) { const c = voileVisite.children[1]; if (!c.hidden && c.animate && !fige) c.animate([{ transform: 'none' }, { transform: 'scale(1.28)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }); return; }   // à côté : le bon bouton fait signe
  if (b.dataset.visite === 'fin') sortirVisite(); else allerArret(arret + 1);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && visiteEnCours()) sortirVisite(); });
