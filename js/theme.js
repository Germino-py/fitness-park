'use strict';
/* Le thème choisi dans le profil : clair par défaut, ou sombre. Ce fichier est lu avant l'affichage, sinon l'écran changerait de couleur en s'ouvrant.
   noir = la couleur de l'écran ouvert quand il est noir dans les deux thèmes (l'entrée, la séance) : la barre du téléphone suit. */
function poserTheme(noir) {
  let sombre = false; try { sombre = localStorage.getItem('hmgeq-theme') === '"sombre"'; } catch { /* pas de mémoire : clair */ }
  document.documentElement.dataset.theme = sombre ? 'sombre' : 'clair';
  document.querySelector('meta[name=theme-color]').content = noir || (sombre ? '#0d0b09' : '#f7f2ec');
}
poserTheme();
