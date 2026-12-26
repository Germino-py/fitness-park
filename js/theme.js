'use strict';
/* Le thème choisi dans le profil : clair, ou sombre. Ce fichier est lu avant l'affichage, sinon l'écran serait blanc un instant en thème sombre.
   nuit = l'écran ouvert est noir dans les deux thèmes (l'entrée, la séance) : la barre du téléphone suit. */
function poserTheme(nuit) {
  let sombre = false; try { sombre = localStorage.getItem('hmgeq-theme') === '"sombre"'; } catch { /* pas de mémoire : clair */ }
  document.documentElement.dataset.theme = sombre ? 'sombre' : 'clair';
  document.querySelector('meta[name=theme-color]').content = sombre || nuit ? '#0c0d0f' : '#ffffff';
}
poserTheme();
