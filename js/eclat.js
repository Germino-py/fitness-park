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
    const page = document.querySelector('.studioPorte.entre,.studioAccueil.entre,.accueil.entre,.raccord.entre,.directJeu.entre');
    page?.classList.remove('entre', 'construit');
    page?.querySelector('.avance i')?.getAnimations?.().forEach(a => a.cancel());
  }
  // La porte se redessine quand l'invitation répond, souvent avant la fin de
  // l'ouverture. La nouvelle page reprend le mouvement là où il en était.
  let ouverte = 0;
  document.addEventListener('animationstart', e => { if (e.animationName === 'ouvrirH' && !e.target.dataset.suite) ouverte = performance.now() - e.elapsedTime * 1000; }, true);
  function poursuivre(page) {
    const passe = ouverte ? performance.now() - ouverte : 0;
    if (!page?.matches('.studioPorte') || reduit.matches || passe > 1720) return;
    page.classList.add('entre');
    const amorce = page.querySelector('.studioAmorce');
    if (amorce) amorce.dataset.suite = '1';
    for (const a of page.getAnimations?.({ subtree: true }) || []) if (a.effect.getComputedTiming().iterations === 1) a.currentTime = passe;
  }
  reduit.addEventListener?.('change', passer);
  window.addEventListener('pagehide', passer);
  // La vignette choisie a priorité sur la grande affiche. Les deux écrans
  // réutilisent le même bouton de mouvement quand le geste est identique.
  const cible = '.afficheJour .podium, .directApercu, .directJeu .scene, .plateau.plan';
  let vignette;
  document.addEventListener('click', e => {
    vignette = e.target.closest?.('.accueil .vignette')?.querySelector('.scenette');
  }, true);
  function source(page) {
    if (reduit.matches || !page.animate || document.hidden) return;
    const vue = vignette && page.contains(vignette) ? vignette : page.querySelector(cible);
    vignette = null;
    if (!vue) return;
    const r = vue.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight || r.height < 50) return;
    return { r, geste: vue.querySelector('.mouv') };
  }
  function relier({ r, geste }, page) {
    const vue = page.querySelector(cible);
    if (!vue || reduit.matches) return;
    // Le podium du groupe n'a pas de fond propre. Seule sa carte entière
    // peut bouger sans isoler le noir de l'image du dégradé de la carte.
    if (page.matches('.accueil, .studioAccueil')) return;
    page.classList.add('raccord');
    // Dans le jeu, le dégradé est sur la page, au-delà de la scène.
    const plan = page.matches('.directJeu') ? vue.querySelector('.mouv,video') : vue;
    if (!plan) return;
    const s = plan.getBoundingClientRect();
    if (s.height < 50 || s.width < 50) return;
    const x = r.left - s.left + (r.width - s.width) / 2;
    const y = r.top - s.top + (r.height - s.height) / 2;
    const k = Math.min(r.width / s.width, r.height / s.height);
    jouer(plan, [
      { transform: `translate(${x}px,${y}px) scale(${k})` },
      { transform: 'none' }
    ], 540);
    const suivant = vue.querySelector('.mouv');
    if (vue === plan && geste && suivant && !geste.isConnected && geste.dataset.v !== suivant.dataset.v) {
      // Si la séance commence par un échauffement, fondre le geste de la carte
      // dans le premier exercice sans changer l'ordre du programme.
      const image = geste.querySelector('img');
      if (image && image.complete && image.naturalWidth) {
        image.className = 'gesteRelais';
        image.alt = '';
        vue.append(image);
        const a = jouer(image, [{ opacity: 1 }, { opacity: 0 }], 260, 100);
        a?.finished.then(() => image.remove(), () => image.remove());
        if (!a) image.remove();
        else jouer(suivant, [{ opacity: 0 }, { opacity: 1 }], 320, 100);
      }
    }
  }

  // Une lecture à l'appui. Pendant le geste, seule la dernière position
  // reçue avant le rafraîchissement est appliquée.
  let prise, imageJour;
  function incliner(e) {
    const p = prise;
    if (!p || e.pointerId !== p.id) return;
    p.x = Math.min(1, Math.max(-1, (e.clientX - p.r.left) * 2 / p.r.width - 1));
    p.y = Math.min(1, Math.max(-1, (e.clientY - p.r.top) * 2 / p.r.height - 1));
    if (imageJour) return;
    imageJour = requestAnimationFrame(() => {
      imageJour = 0;
      p.carte.style.transform = `perspective(850px) rotateX(${-6 * p.y}deg) rotateY(${7 * p.x}deg) scale(.972)`;
      p.reflet.style.transform = `translate(${p.x * 46}%,${p.y * 45}%)`;
    });
  }
  function poserCarte() {
    if (!prise) return;
    cancelAnimationFrame(imageJour); imageJour = 0;
    const { carte, reflet } = prise; prise = null;
    const transform = carte.style.transform;
    carte.style.transform = '';
    reflet.remove();
    if (transform && carte.isConnected) jouer(carte, [{ transform }, { transform: 'none' }], 290);
  }
  document.addEventListener('pointermove', incliner, { passive: true });
  reduit.addEventListener?.('change', poserCarte);

  // Safari ne maintient pas toujours :active sur les boutons créés après un appui.
  // Pas de capture du pointeur : le menu, les glissières et le défilement gardent le doigt.
  let appui;
  function relacher() {
    poserCarte();
    appui?.classList.remove('enfonce');
    appui = null;
  }
  document.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    passer();
    relacher();
    const carte = e.target.closest?.('.afficheJour');
    if (carte && !reduit.matches) {
      const reflet = document.createElement('i');
      reflet.className = 'refletJour';
      carte.append(reflet);
      prise = { carte, reflet, r: carte.getBoundingClientRect(), id: e.pointerId };
      incliner(e);
    }
    const b = e.target.closest?.('button:enabled, a.btn');
    if (!b || b.closest('.ilot') || b.matches('.cible, .bilanPasser')) return;
    appui = b;
    b.classList.add('enfonce');
  }, { passive: true, capture: true });
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, relacher, true);
  for (const type of ['blur', 'pagehide']) window.addEventListener(type, relacher);
  return { source, relier, poursuivre, jouer, passer };
})();
