'use strict';
// La carte peut déjà proposer lundi prochain. La bande garde les dates réelles
// de cette semaine, y compris les séances placées dans la file hors ligne.
function semaineVive() {
  const lu = lundi(), jour = aujourdhui(), programmeIci = programme(lu).seances;
  const total = programmeIci.length, choix = parSemaine();
  const dates = Array.from({ length: 7 }, (_, i) => plusJours(lu, i));
  const faites = miennes().filter(x => dates.includes(x.j));
  const reste = programmeIci.filter(s => !estFaite(s.id)).length;
  const ici = semaineMontree() === lu;
  const finie = total > 0 && !reste;
  const libres = souple() || !mesJours().length;
  const aPlacer = ici ? reste : 0;
  // Une séance décalée prend d'abord la place d'un jour déjà passé.
  // Une séance faite en avance la semaine dernière n'a pas de date ici.
  const fixes = mesJours().filter(i => !faites.some(x => x.j === dates[i])).sort((a, b) => a - b);
  const places = aPlacer ? fixes.slice(-aPlacer) : [];
  const flottants = libres ? aPlacer : Math.max(0, aPlacer - places.length);
  const lundiPlein = semainePleine(semaineApres()).seances.length;
  const courte = total > 0 && total < choix && total < lundiPlein && quotaIci() != null;
  const jours = dates.map((date, i) => {
    const nb = faites.filter(x => x.j === date).length, prevu = places.includes(i);
    const etat = nb ? 'semaineVivePose' : prevu ? 'semaineVivePrevu' : '';
    const dit = nb ? ', ' + pluriel(nb, 'séance faite', 'séances faites') : prevu ? ', jour de séance' : '';
    return H`<div class="${etat}" role="img" aria-label="${dateFr(date, { weekday: 'long', day: 'numeric' }) + dit}" ${date === jour ? brut('aria-current="date"') : ''}>
      <small>${JOURS[i][0]}</small><b>${jourDe(date).getDate()}</b>
      ${nb || prevu ? H`<i>${ico('haltere')}${nb > 1 ? H`<em>×${nb}</em>` : ''}</i>` : ''}
    </div>`;
  });
  return H`<section class="${'semaineVive' + (finie ? ' semaineVivePleine' : '')}" aria-label="Ta semaine">
    <div class="semaineViveJours">${jours}</div>
    ${flottants ? H`<div class="semaineViveLibres" role="img" aria-label="${pluriel(flottants, 'séance restante', 'séances restantes') + ', sans jour imposé'}">${Array.from({ length: flottants }, () => ico('haltere'))}</div>` : ''}
    ${courte ? H`<p>${total} cette semaine, puis ${lundiPlein} dès lundi</p>` : ''}
  </section>`;
}

// Marquer après insertion uniquement. L'identifiant reste le même quand
// une séance en attente passe de la file locale à la réponse du serveur.
const semaineViveMemoire = new Map();
apres.accueil = () => {
  const bande = $('.accueil .semaineVive');
  if (!bande || !E || feuille) return;
  if (document.hidden) {
    document.addEventListener('visibilitychange', () => {
      if (bande.isConnected) apres.accueil();
    }, { once: true });
    return;
  }
  const lu = lundi(), cle = 'semaineVive-' + E.moi.id;
  const memo = semaineViveMemoire.get(cle) || Api.lire(cle);
  const vus = new Set(memo?.lu === lu ? memo.ids : []);
  const nouveaux = new Set();
  for (const x of miennes()) {
    const i = ecart(lu, x.j);
    if (i < 0 || i > 6 || vus.has(x.s)) continue;
    vus.add(x.s);
    nouveaux.add(i);
  }
  const pleine = bande.classList.contains('semaineVivePleine');
  const ensemble = pleine && !(memo?.lu === lu && memo.pleine);
  const etat = { lu, ids: [...vus], pleine: pleine || !!(memo?.lu === lu && memo.pleine) };
  if (memo?.lu !== lu || memo.ids.length !== vus.size || ensemble) {
    if (Api.garder(cle, etat)) semaineViveMemoire.delete(cle);
    else semaineViveMemoire.set(cle, etat);
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const jours = bande.querySelector('.semaineViveJours').children;
  for (const i of nouveaux) jours[i]?.classList.add('semaineViveChute');
  if (ensemble) bande.classList.add('semaineViveBravo');
};
