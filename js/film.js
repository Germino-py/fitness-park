'use strict';
/* La vidéo de Progrès (demande de HMG du 31/12/2026) : elle s'ouvre toute seule la première fois qu'on ouvre l'écran, une seule fois, et se passe d'un geste. On la revoit en bas de Progrès.
   Sans son : tout se lit à l'image. Elle est chargée en entier avant de partir, donc le service worker la garde. Sans réseau, elle se retire sans rien dire et revient la prochaine fois. */
const VERSION_FILM = 1, adresseFilm = x => `img/film/progres-${modele('squat')}.${x}?v=${VERSION_FILM}`, filmsLus = {};
let filmTente = false;   // un seul essai par ouverture de l'appli : fermée ou pas arrivée, elle ne revient pas aussitôt
const filmOuvert = () => !!feuille && feuille.nom === 'filmProgres';
// jamais par-dessus une autre feuille, ni par-dessus le guide de la première visite
const filmAttendu = () => !Api.lire('progresFilm') && !filmTente && !feuille && !(typeof visiteEnCours === 'function' && visiteEnCours());
feuilles.filmProgres = () => H`<h2 class="film-titre">Comment marche Progrès</h2><div class="film-ecran"><video muted playsinline preload="auto" poster="${adresseFilm('webp')}" aria-label="Vidéo sans son : ton programme, ton groupe et les mentors, puis Progrès. Chaque séance allume tes muscles, touche un muscle pour voir ce que tu as fait, tourne le corps, note tes charges pour dessiner ta courbe. Tes mesures restent privées."></video><button class="film-lire" data-a="lireFilm" aria-label="Lancer la vidéo" hidden>${LECTURE}</button></div>
  <div class="film-bas"><i class="film-avance"></i><button class="btn s" data-a="passerFilm">Passer la vidéo</button></div>`;
async function ouvrirFilm(premiere) {
  filmTente = true; ouvrir({ nom: 'filmProgres' }); const v = $('.film-ecran video'), src = adresseFilm('mp4'); v.muted = true; $('.film-bas .btn').focus({ preventScroll: true });
  try {
    if (!filmsLus[src]) { const arret = new AbortController(), m = setTimeout(() => arret.abort(), 12000); try { const r = await fetch(src, { signal: arret.signal }); if (!r.ok) throw 0; filmsLus[src] = URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'video/mp4' })); } finally { clearTimeout(m); } }
  } catch { if (v.isConnected) ratee(); return; }
  if (!v.isConnected) return;
  function ratee() { fermer(); if (!premiere) toast('La vidéo n’arrive pas. Réessaie avec du réseau.'); }
  v.onerror = () => { if (v.isConnected) ratee(); };
  v.onplaying = () => { Api.garder('progresFilm', 1); $('.film-lire').hidden = true; };
  v.ontimeupdate = () => { const b = $('.film-avance'); if (b && v.duration) b.style.setProperty('--f', v.currentTime / v.duration); };
  v.onended = () => { const b = $('.film-bas .btn'); $('.film-avance').style.setProperty('--f', 1); b.classList.remove('s'); b.textContent = 'Voir mes progrès'; };
  v.src = filmsLus[src]; if (matchMedia('(prefers-reduced-motion:reduce)').matches) $('.film-lire').hidden = false; else lireFilm();
}
// un iPhone en économie d'énergie refuse de lancer une vidéo tout seul : on montre le bouton
const lireFilm = async () => { const v = $('.film-ecran video'); if (!v) return; try { await v.play(); } catch { if (v.isConnected) $('.film-lire').hidden = false; } };
actions.lireFilm = () => { lireFilm(); };
actions.passerFilm = () => { Api.garder('progresFilm', 1); fermer(); };
actions.revoirFilm = () => { ouvrirFilm(false); };   // sans l'attendre : « Passer » doit répondre pendant le chargement
// l'appli quittée au milieu, le téléphone met la vidéo en pause : elle reprend au retour
document.addEventListener('visibilitychange', () => { const v = $('.film-ecran video'); if (!document.hidden && v && v.src && v.currentTime > 0 && v.paused && !v.ended) lireFilm(); });
