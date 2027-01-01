'use strict';
/* Le bruit des choix, à l'arrivée (demande de HMG du 29/12/2026) : un clic mécanique court quand on touche une réponse, plus léger quand on la retire, plus grave sur Continuer et sur les boutons de la première page.
   Le bouton avec le haut-parleur le coupe. Un iPhone en mode silencieux le coupe aussi, et la musique de la personne continue.
   Un vrai interrupteur ne fait jamais deux fois le même bruit : cinq prises tournent, à peine plus aiguës ou plus graves. Tout tient dans un fichier (sons/LICENCE.txt), toujours aux mêmes places. */
const FICHIER_CLICS = 'sons/clics.wav?v=1', LEGER = 5, GRAVE = 6, VALIDER = ['porte', 'voirInvite', 'retrouver', 'sortirIci', 'suite', 'versGroupes'];
let clics = null, contexteClics = null, dernierClic = 0, tourClic = 0, reposClics = 0;
const avecClics = () => !Api.lire('sansClic'), saitCliquer = () => !!(window.AudioContext || window.webkitAudioContext);
// demandé par la première page et par l'arrivée : le fichier est là quand on touche le premier bouton
async function chargerClics() {
  if (clics || !avecClics() || !saitCliquer()) return;
  clics = {};
  try { const r = await fetch(FICHIER_CLICS); if (!r.ok) throw 0; clics.son = await new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100).decodeAudioData(await r.arrayBuffer()); }
  catch { clics = null; }   // sans réseau ou sur un vieux téléphone, les boutons marchent sans bruit
}
function clic(n) {
  if (!avecClics() || !clics || !clics.son) return;
  try {
    const c = contexteClics = contexteClics || new (window.AudioContext || window.webkitAudioContext)(), tour = ++tourClic, t = performance.now();
    const jouer = () => { if (tour !== tourClic || performance.now() - t > 400) return;   // un son qui se réveille trop tard ne rattrape pas les touchers d'avant
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = clics.son; s.playbackRate.value = .97 + Math.random() * .06; g.gain.value = .8; s.connect(g).connect(c.destination); s.start(0, n / 10, n === GRAVE ? .18 : .09); };
    if (c.state === 'running') jouer(); else c.resume().then(jouer, () => {});
    clearTimeout(reposClics); reposClics = setTimeout(() => { c.suspend().catch(() => {}); }, 30000);
  } catch { /* pas de son sur cet appareil */ }
}
const toucheClic = () => { dernierClic = (dernierClic + 1 + Math.floor(Math.random() * 4)) % 5; return dernierClic; };   // jamais deux fois la même prise de suite
// avant l'action : on sait encore si la réponse était déjà choisie
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-a]'); if (!b || occupe || feuille || !b.closest('.arrivee,.porte,.entrer')) return;
  const a = b.dataset.a, y = b.classList.contains('y');
  if (VALIDER.includes(a)) clic(GRAVE);
  else if (a === 'repondre' || a === 'devant' && Api.lire('modele') !== b.dataset.v || a === 'rythme' || a === 'fois') clic(toucheClic());
  else if (a === 'cible' || a === 'jour') clic(y || a === 'jour' && mesJours().length >= joursMax() ? LEGER : toucheClic());
}, true);
document.addEventListener('touchstart', () => {}, { passive: true });   // sans lui, Safari n'enfonce pas les boutons sous le doigt
const boutonClics = () => saitCliquer() ? H`<button class="retour bruit" data-a="clics" aria-label="Bruit des boutons" aria-pressed="${avecClics() ? 'true' : 'false'}">${ico(avecClics() ? 'son' : 'muet')}</button>` : '';
actions.clics = async (v, b) => { Api.garder('sansClic', avecClics() || null); await chargerClics(); clic(toucheClic()); b.outerHTML = boutonClics().s; $('.bruit').focus({ preventScroll: true }); };
