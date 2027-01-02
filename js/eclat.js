'use strict';
// Changements de page synchrones. Aucun clone de l'écran, de son canevas 3D ou du menu.
// On ne relève les positions que pour une navigation, jamais pendant le défilement.
const Eclat = (() => {
  const reduit = matchMedia('(prefers-reduced-motion: reduce)');
  // Un nouveau geste achève le mouvement précédent sans absorber l'appui.
  const enCours = new Set();
  function jouer(el, images, duration, delay = 0, easing = 'cubic-bezier(.18,.8,.24,1)') {
    if (!el?.animate || reduit.matches || document.hidden) return;
    const a = el.animate(images, { duration, delay, easing, fill: 'backwards' });
    enCours.add(a);
    a.oncancel = a.onfinish = () => enCours.delete(a);
    return a;
  }
  function passer() {
    for (const a of enCours) a.cancel();
    enCours.clear();
    const page = document.querySelector('.studioPorte.entre,.studioAccueil.entre');
    page?.classList.remove('entre', 'construit');
    page?.querySelector('.avance i')?.getAnimations?.().forEach(a => a.cancel());
  }
  reduit.addEventListener?.('change', passer);
  window.addEventListener('pagehide', passer);
  const cible = '.afficheJour .podium, .directApercu, .directJeu .scene, .studioAccueil>.studioScene, .plateau.plan, .groupes .podium';
  function source(page) {
    if (reduit.matches || !page.animate || document.hidden) return;
    const vue = page.querySelector(cible);
    if (!vue) return;
    const r = vue.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight || r.height < 50) return;
    return { r, studio: !!page.closest('.studioAccueil') };
  }
  function relier({ r, studio }, page) {
    const vue = page.querySelector(cible);
    if (!vue || studio && page.querySelector('.studioActeur') || reduit.matches) return;
    const s = vue.getBoundingClientRect();
    if (s.height < 50 || s.width < 50) return;
    const x = r.left - s.left + (r.width - s.width) / 2;
    const y = r.top - s.top + (r.height - s.height) / 2;
    const k = Math.max(.72, Math.min(1.18, r.height / s.height, r.width / s.width));
    vue.animate([{ transform: `translate(${x}px,${y}px) scale(${k})` }, { transform: 'none' }],
      { duration: 385, easing: 'cubic-bezier(.18,.8,.24,1)' });
  }

  // Safari ne maintient pas toujours :active sur les boutons créés après un appui.
  // Pas de capture du pointeur : le menu, les glissières et le défilement gardent le doigt.
  let appui;
  function relacher() {
    appui?.classList.remove('enfonce');
    appui = null;
  }
  document.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    passer();
    relacher();
    const b = e.target.closest?.('button:enabled, a.btn');
    if (!b || b.closest('.ilot') || b.matches('.cible, .bilanPasser')) return;
    appui = b;
    b.classList.add('enfonce');
  }, { passive: true, capture: true });
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, relacher, true);
  for (const type of ['blur', 'pagehide']) window.addEventListener(type, relacher);
  return { source, relier, jouer, passer };
})();
