'use strict';
/* Le thème choisi dans le profil : clair par défaut, ou sombre. Ce fichier est lu avant l'affichage, sinon l'écran changerait de couleur en s'ouvrant.
   noir = la couleur de l'écran ouvert quand il est noir dans les deux thèmes (l'entrée, la séance) : les barres du téléphone suivent. Depuis iOS 26,
   Safari ne lit plus theme-color : il prend le fond de la page (--fond, par data-noir). Sans compte, l'appli s'ouvre sur la première page :
   elle est noire tout de suite. Pas les règles ni les données, qui lisent aussi ce fichier. */
function poserTheme(noir) {
  let sombre = false; try { sombre = localStorage.getItem('hmgeq-theme') === '"sombre"'; } catch { /* pas de mémoire : clair */ }
  document.documentElement.dataset.theme = sombre ? 'sombre' : 'clair'; document.documentElement.toggleAttribute('data-noir', !!noir);
  document.querySelector('meta[name=theme-color]').content = noir || (sombre ? '#0d0b09' : '#f7f2ec');
}
poserTheme((() => { if (!('appli' in document.documentElement.dataset)) return false; try { return !localStorage.getItem('hmgeq-jeton') && !localStorage.getItem('hmgeq-nouveau'); } catch { return true; } })() ? '#0d0b09' : '');
