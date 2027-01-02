'use strict';
/* Son corps en 3D, à ses mesures (demande de HMG du 01/01/2027 : « la personne renseigne ses dimensions, l'application met la personne en 3D, et le but c'est d'améliorer le 3D au fur et à mesure du temps »).
   Ici : la page où l'on entre ses mesures une par une, pendant que le corps change sous ses yeux, et, dans Progrès, la glissière qui remonte le temps et l'avant / maintenant. Le calcul est dans js/forme.js, le dessin dans js/corps.js.
   Une mesure n'est gardée que si la personne la valide : un chiffre proposé n'est jamais enregistré tout seul. Ni but, ni note, ni couleur qui juge : un membre peut avoir 16 ans. Personne d'autre ne voit ce corps. */
const ETAPES = [
  ['grandeur', 'Ta taille', 'Debout, sans chaussures.', 1], ['poids', 'Ton poids', 'Le même moment de la journée à chaque fois.', .5],
  ['epaules', 'Tour d’épaules', 'Au plus large, par-dessus les bras.', .5], ['poitrine', 'Tour de pectoraux', 'Au plus large, bras relâchés.', .5], ['bras', 'Tour de bras', 'Au milieu du bras, relâché.', .5],
  ['taille', 'Tour de taille', 'À hauteur du nombril, sans rentrer le ventre.', .5], ['hanches', 'Tour de hanches', 'Au plus large des fesses.', .5], ['cuisse', 'Tour de cuisse', 'Juste sous la fesse, debout.', .5], ['entrejambe', 'Entrejambe', 'Pieds nus, un livre serré tout en haut des jambes : du sol au livre.', .5],
  ['mollet', 'Tour de mollet', 'Au plus large.', .5], ['avantbras', 'Tour d’avant-bras', 'Au plus large, près du coude.', .5], ['cou', 'Tour de cou', 'À mi-hauteur, sans serrer.', .5],
];
const FIN = ETAPES.length + 1;   // après les mesures : ce que la personne règle à l'œil, puis « C'est toi, en 3D »
/* Ce qu'un mètre ne dit pas : elle le règle en se regardant de profil dans un miroir. Ses tours ne bougent pas, le corps les relit toujours. La peau et les cheveux aussi, pour se reconnaître ; gris mannequin au départ. Gardé sur le téléphone (`allure`), jamais dans la base. */
const REGLAGES = { peau: ['Peau'], cheveux: ['Cheveux'], quadriceps: ['Quadriceps', 'Moins', 'Plus'], abdos: ['Abdos', 'Cachés', 'Marqués'], ventre: ['Ventre', 'Plat', 'En avant'], fesses: ['Fesses', 'Moins', 'Plus'], dos: ['Dos', 'Droit', 'Cambré'] };
const PEAUX = [['', 'Mannequin gris', '#9b958e'], ['1', 'Très claire', '#f2d0b8'], ['2', 'Claire', '#e5b593'], ['3', 'Mate', '#cf9a70'], ['4', 'Brune', '#a8714a'], ['5', 'Foncée', '#7b4d33'], ['6', 'Très foncée', '#553324']];
const CHEVEUX = [['', 'Noirs', '#1d1714'], ['1', 'Bruns', '#3d271a'], ['2', 'Châtains', '#6b4528'], ['3', 'Blonds', '#c09a5c'], ['4', 'Roux', '#84401f'], ['5', 'Gris', '#96928d'], ['0', 'Sans', '']];
const allure = () => Api.lire('allure') || {};
const enLumiere = c => [1, 3, 5].map(i => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2);
const couleursCorps = (a = allure()) => { const p = PEAUX.find(x => x[0] === (a.peau || '')) || PEAUX[0], c = CHEVEUX.find(x => x[0] === (a.cheveux || '')) || CHEVEUX[0]; return { ...avatarVetement(a), teint: enLumiere(p[2]), crin: c[2] ? enLumiere(c[2]).map(x => x * .9) : sexe() === 'h' ? [-1, 0, 0] : enLumiere(CHEVEUX[0][2]) }; };
const COTE = 9;   // la règle : un cran tous les neuf pixels
let atelier = null;   // la page des mesures ouverte : { etape, valeurs, faites, toile, corps, touche }

// ce qu'on sait de son corps un jour donné : la dernière mesure de chaque sorte ce jour-là, ou la première s'il l'a prise plus tard (elle est alors la même partout, et n'invente aucun changement)
function corpsAu(jour) { const r = { allure: allure() }; for (const m of mesures) if (m.jour <= jour || !(m.quoi in r)) r[m.quoi] = m.valeur; return r; }
const assezMesure = m => !!m.grandeur && ['poids', 'taille', 'poitrine', 'hanches', 'epaules'].some(k => m[k]);
const monCorps = () => { const m = corpsAu(aujourdhui()); return assezMesure(m) ? m : null; };
const joursDuCorps = () => [...new Set(mesures.filter(m => m.quoi !== 'grandeur').map(m => m.jour))].sort().slice(-24);

// Un jour de séance déjà enregistré prouve l'ancienneté sur un nouveau téléphone.
// Une mesure antidatée ou les séances du guide ne la prouvent pas.
function attenteEcarts() {
  const faites = exemple ? [] : (progres || []).filter(s => s.data?.some(e => e.s > 0));
  const debut = faites.reduce((d, s) => s.jour < d ? s.jour : d, Api.lire('debutCompte') || aujourdhui());
  if (ecart(debut, aujourdhui()) < 7) return 'Les écarts apparaissent après une semaine dans l’appli et une séance faite.';
  return faites.length ? '' : 'Les écarts apparaîtront après ta première séance.';
}
function quitterComparaison() {
  if (labo.deux) labo.corps?.comparer(null);
  if (labo.jour != null && monCorps()) labo.corps?.former(monCorps(), true);
  labo.deux = false; labo.jour = undefined;
}
function nettoyerMesures() {
  lacherCorps(); atelier?.corps?.arreter(); avatarStop(); atelier = null;
  labo.deux = false; labo.jour = undefined; labo.muscle = ''; labo.sansForme = false;
  rangerMesures(null);
}
function confirmerAvatar() {
  toast('Avatar sauvegardé sur ce téléphone.');
  const z = $('#toast');
  z.insertAdjacentHTML('afterbegin', dedans(ico('coche')));
  z.classList.add('styleSauve');
  z.insertAdjacentHTML('beforeend', H`<button data-a="storyAvatar">Partager mon avatar</button>`.s);
}

/* ---------- dans Progrès, sous le corps */
function volet() {
  if (!corpsChoisi()) return H`<section class="moi vide-moi"><div><b>Ton corps en 3D</b><small>Femme ou homme ? Choisis bien : ensuite, il ne change plus.</small></div>${choixFH()}</section>`;
  if (!monCorps()) return H`<section class="moi vide-moi"><div><b>Et si c’était toi ?</b><small>Entre tes mesures : le corps en 3D prend ta forme, et il change avec toi.</small></div><button class="btn" data-a="creerCorps">${ico('suivi')}Créer mon corps en 3D</button></section>`;
  if (labo.sansForme) return H`<section class="moi"><div class="temps"><div><b>Tes mesures sont gardées</b><small>Ton corps en 3D n’a pas pu se charger. Reviens sur cette page avec du réseau.</small></div></div><button class="btn s" data-a="creerCorps">${ico('plus')}Ajouter une mesure</button></section>`;
  const l = joursDuCorps(), n = l.length - 1, k = Math.min(labo.jour ?? n, n), attente = attenteEcarts();
  if (labo.jour != null) labo.jour = k;
  if (labo.deux && (n < 1 || attente)) quitterComparaison();
  return H`<section class="moi" aria-label="Ton corps dans le temps">${n > 0 ? H`<div class="temps"><div><b class="quand">${quandCorps(l, k)}</b><small>Remonte le temps</small></div>${attente ? '' : H`<button class="${'puce' + (labo.deux ? ' y' : '')}" data-a="avantMaintenant" aria-pressed="${labo.deux ? 'true' : 'false'}">Avant / maintenant</button>`}</div>
      <label class="glissiere"><span class="crans" aria-hidden="true">${l.map((_, i) => H`<i class="${i <= k ? 'y' : ''}"></i>`)}</span><input type="range" id="jourCorps" min="0" max="${n}" step="1" value="${k}" style="${'--p:' + (k / n).toFixed(3)}" aria-label="Le jour" aria-valuetext="${quandCorps(l, k)}"></label>
      ${attente ? H`<small class="attenteEcarts">${attente}</small>` : labo.deux ? H`<div class="ecarts" aria-live="polite">${ecarts(l, k)}</div>` : ''}` : H`<div class="temps"><div><b class="quand">Ton corps, ${quandCorps(l, 0).toLowerCase()}</b><small class="attenteEcarts">${attente || 'Reprends une même mesure un autre jour pour comparer.'}</small></div></div>`}
    <div class="deux-boutons"><button class="btn s" data-a="ajusterCorps">${ico('crayon')}Mon avatar</button><button class="btn s" data-a="creerCorps">${ico('crayon')}Mes mesures</button></div></section>`;
}
const quandCorps = (l, k) => l[k] === aujourdhui() ? 'Aujourd’hui' : dateFr(l[k], { day: 'numeric', month: 'short' }) + (l[k].slice(0, 4) === aujourdhui().slice(0, 4) ? '' : ' ' + l[k].slice(0, 4));
// ce qui a changé depuis le premier jour : des écarts entre deux vraies mesures, sans dire si c'est bien ou mal
function ecarts(l, k) {
  if (!labo.deux || attenteEcarts()) return '';
  const a = corpsAu(l[0]), b = corpsAu(l[k]);
  const communes = Object.keys(MESURES).filter(q => q !== 'grandeur' && mesures.some(m => m.quoi === q && m.jour <= l[0]) &&
    mesures.some(m => m.quoi === q && m.jour > l[0] && m.jour <= l[k]));
  if (k && !communes.length) return H`<small>Reprends une mesure du premier jour pour voir l’écart.</small>`;
  const r = communes.filter(q => Math.round(Math.abs(b[q] - a[q]) * 10) > 0).map(q => H`<span><b>${(b[q] > a[q] ? '+' : '−') + nombre(Math.abs(b[q] - a[q]))}</b> ${MESURES[q][1]} <small>${MESURES[q][0]}</small></span>`);
  return k && r.length ? r : H`<small>${k ? 'Les mêmes chiffres que le premier jour.' : 'Ton point de départ.'}</small>`;
}
function majVolet() { const v = $('.moi'); if (v) v.outerHTML = volet().s; suivreTemps(); }
function suivreTemps() {
  const r = $('#jourCorps'); if (!r) return;
  r.oninput = () => { const l = joursDuCorps(), k = +r.value; labo.jour = k; r.style.setProperty('--p', k / (l.length - 1)); r.setAttribute('aria-valuetext', quandCorps(l, k)); $('.moi .quand').textContent = quandCorps(l, k); const chiffres = $('.moi .ecarts'); if (chiffres) chiffres.innerHTML = dedans(ecarts(l, k)); document.querySelectorAll('.crans i').forEach((x, i) => x.classList.toggle('y', i <= k)); if (labo.deux) poserDeux(); if (labo.corps) labo.corps.former(corpsAu(l[k])); };
}
function poserDeux() { const s = $('.corps3d'), l = joursDuCorps(), n = l.length - 1, k = labo.jour ?? n; if (!s) return; s.classList.toggle('deux', !!labo.deux); for (const x of s.querySelectorAll('.legende')) x.remove(); if (labo.deux) s.insertAdjacentHTML('beforeend', H`<b class="legende g">${quandCorps(l, 0)}</b><b class="legende d">${quandCorps(l, k)}</b>`.s); }
actions.avantMaintenant = () => { if (attenteEcarts() || joursDuCorps().length < 2) return; labo.deux = !labo.deux; if (labo.muscle) choisirMuscle('', false); if (labo.deux && !(labo.jour > 0)) labo.jour = joursDuCorps().length - 1; majVolet(); poserDeux(); if (labo.corps) { labo.corps.former(corpsAu(joursDuCorps()[labo.jour ?? joursDuCorps().length - 1])); labo.corps.comparer(labo.deux ? corpsAu(joursDuCorps()[0]) : null); } };
// la page Progrès vient d'être dessinée, son corps est prêt
function corpsPret() { const sans = !!monCorps() && !(labo.corps && labo.corps.forme); if (sans !== !!labo.sansForme) { labo.sansForme = sans; if (sans) labo.deux = false; majVolet(); } if (!monCorps() || sans) return; suivreTemps(); if (labo.deux && joursDuCorps().length > 1) { poserDeux(); if (labo.corps) labo.corps.comparer(corpsAu(joursDuCorps()[0])); } else labo.deux = false; }

/* ---------- la page des mesures */
actions.creerCorps = () => { lacherCorps(); const m = corpsAu(aujourdhui()); atelier = { etape: accordMesures ? m.grandeur ? 1 : 0 : -1, valeurs: m, faites: {}, propose: {} }; labo.muscle = ''; aller('moncorps'); };
ecrans.moncorps = () => { atelier ??= { etape: accordMesures ? 0 : -1, valeurs: corpsAu(aujourdhui()), faites: {}, propose: {} };
  return H`<main class="page labo moncorps"><div class="haut-corps"><button class="rb" data-a="avantMesure" aria-label="Revenir">${ico('retour')}</button><button type="button" class="pas-corps" data-a="avatarMesures"></button><b class="avatarTitre" hidden>Mon avatar</b><button class="rb" data-a="quitterCorps" aria-label="Fermer">${ico('fermer')}</button></div><div class="scene-corps"><div class="toile"></div></div><section class="panneau" aria-live="polite"></section></main>`; };
apres.moncorps = () => { monterAtelier(); dessinerEtape(); };
async function monterAtelier() {
  const a = atelier, place = $('.moncorps .toile'); if (!place) return; if (a.toile && a.toile.vivante) { place.replaceChildren(a.toile); return; }
  const cv = document.createElement('canvas'), m = sexe(); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Ton corps en 3D, à tes mesures'); place.replaceChildren(cv);
  let c = null; try { c = await Corps.monter(cv, { modele: m, mesures: mesuresAtelier(m), couleurs: couleursCorps(avatarStyle(a)), rotation: () => { if (a === atelier && a.etape === ETAPES.length) { a.angle = 'libre'; avatarOrientation(); } }, immobile: matchMedia('(prefers-reduced-motion:reduce)').matches, perdu: () => { if (a.toile === cv) { a.toile = a.corps = null; monterAtelier(); } } }); } catch { /* pas de réseau, ou pas de 3D : les mesures s'entrent quand même */ }
  if (atelier !== a || !cv.isConnected) { c?.arreter(); return; }
  a.charge = true;
  if (c) { cv.vivante = true; a.toile = cv;
    // Le studio sait déjà gérer une glissière de profil et son essai. Pour cette zone
    // seule, recadrer le corps entier sur les cuisses, sans afficher de ruban.
    a.corps = { ...c, regarder(zone, angle) {
      const jambes = zone === 'quadriceps';
      cv.classList.toggle('detailCuisses', jambes);
      c.regarder(jambes ? 'entier' : zone, angle);
    } }; }
  else place.innerHTML = H`<img src="${'img/corps/corps-' + m + '.webp?v=1'}" alt="Mannequin de démonstration">`.s;
  if (a.etape === ETAPES.length && !c?.forme) return allerEtape(FIN);
  if (a.etape === FIN) return dessinerEtape();
  montrerRuban(); avatarRaccourci();
  if (a.etape >= 0 && a.etape < ETAPES.length) proposer();
  if (c?.forme && a.etape === ETAPES.length) avatarAppliquer();
  regarderEtape();
}
// tant que sa taille et son poids manquent, on part d'un corps courant
const mesuresAtelier = (m = sexe()) => { const c = Forme.DEPART[m], v = atelier.valeurs; return { ...v, grandeur: v.grandeur || c.grandeur, ...(v.poids || ['taille', 'poitrine', 'hanches', 'epaules'].some(k => v[k]) ? {} : { poids: c.poids }) }; };
// où l'œil se pose : le ruban de la mesure, le profil pour régler son allure, tout le corps à la fin
function regarderEtape() { const { corps: c, etape: n } = atelier; if (n !== ETAPES.length) atelier.toile?.classList.remove('detailCuisses'); if (!c || !c.forme) return; if (n === FIN) c.presenter(); else if (n === ETAPES.length) avatarCadrer(); else c.entourer(n >= 0 && Forme.RUBANS.includes(ETAPES[n][0]) ? ETAPES[n][0] : ''); }
const quoiIci = () => (ETAPES[atelier.etape] || [])[0];
function depart(quoi) {   // où se pose la règle : sa dernière mesure, sinon ce que montre le corps en ce moment. Ce n'est qu'un point de départ
  const a = atelier; if (a.valeurs[quoi]) return a.valeurs[quoi]; const c = Forme.DEPART[sexe()]; if (quoi === 'grandeur' || quoi === 'poids') return quoi === 'poids' && a.valeurs.grandeur ? Math.round(c.poids * (a.valeurs.grandeur / c.grandeur) ** 2) : c[quoi];
  const m = a.corps && a.corps.mesurer(), v = m ? m[quoi] : Forme.courants(sexe(), a.valeurs.grandeur || c.grandeur, a.valeurs.poids || c.poids)[quoi]; return Math.round(v * 2) / 2;
}
function dessinerEtape() {
  const a = atelier, p = $('.panneau'), n = a.etape; if (!p) return;
  const pas = $('.pas-corps');
  pas.hidden = n < 0 || n >= ETAPES.length;
  if (!pas.hidden) {
    pas.setAttribute('aria-label', `Choisir une mesure, étape ${n + 1} sur ${ETAPES.length}`);
    pas.innerHTML = H`<span>Mesures · ${n + 1}/${ETAPES.length} ${ico('fleche')}</span><span aria-hidden="true">${ETAPES.map((_, i) => H`<i class="${i <= n ? 'y' : ''}"></i>`)}</span>`.s;
  }
  $('.avatarTitre').hidden = n !== ETAPES.length;
  $('.moncorps').dataset.etape = n < 0 ? 'debut' : n === FIN ? 'fin' : n === ETAPES.length ? 'reglage' : 'mesure';
  if (n < 0) {
    p.innerHTML = dedans(H`<h1>Ton corps en 3D</h1><p class="doux">Ta taille et ton poids ou un tour du tronc suffisent pour commencer. Tu peux préciser le reste plus tard.</p><label class="case"><input type="checkbox" id="accordCorps"><span>D’accord pour garder mes mesures dans mon compte. Personne d’autre ne les voit, et je peux tout effacer quand je veux.</span></label><button class="btn" data-a="commencerCorps">Commencer</button>`);
  } else if (n === ETAPES.length) {
    if (!avatarProfil.includes('quadriceps')) avatarProfil.unshift('quadriceps');
    avatarEditeur(p);
  } else if (n === FIN) {
    const l = ETAPES.filter(([q]) => a.valeurs[q]);
    const [titre, mot] = !assezMesure(a.valeurs) ? ['Complète ta silhouette', 'Il faut ta taille et soit ton poids, soit un tour de taille, de pectoraux, de hanches ou d’épaules.']
      : a.corps?.forme ? ['Ton avatar 3D', 'Cette silhouette est une estimation à partir de tes mesures. Touche une valeur pour la modifier.']
      : !a.charge ? ['Préparation de ton avatar', 'Tes mesures sont enregistrées.']
      : ['Tes mesures sont gardées', 'La 3D est indisponible. Tu peux continuer à saisir tes mesures.'];
    p.innerHTML = dedans(H`<h1>${titre}</h1><p class="doux">${mot}</p><div class="resume">${l.map(([q]) => H`<button data-a="mesureDirecte" data-v="${q}"><small>${MESURES[q][0]}</small><b>${nombre(a.valeurs[q])}<i> ${MESURES[q][1]}</i></b></button>`)}</div>${a.corps && a.corps.forme && assezMesure(a.valeurs) ? H`<div class="deux-boutons"><button class="btn s" data-a="reprendreReglage">Mon avatar</button><button class="btn" data-a="fermerCorps">Voir mes progrès</button></div>` : H`<div class="deux-boutons"><button class="btn s" data-a="avatarMesures">Mesures</button><button class="btn" data-a="fermerCorps">Voir mes progrès</button></div>`}`);
  } else {
    const [q, titre, comment] = ETAPES[n], [, u] = MESURES[q];
    p.innerHTML = dedans(H`<div class="quoi"><h1>${titre}</h1><p class="doux">${comment}${Forme.RUBANS.includes(q) ? H`<span class="ruban" hidden> Suis le ruban orange.</span>` : ''}</p></div><label class="grand-champ"><input type="text" id="valeurCorps" inputmode="decimal" maxlength="5" autocomplete="off" aria-label="${titre + ' en ' + (u === 'kg' ? 'kilos' : 'centimètres')}"><span>${u}</span></label>
      <div class="graduee" aria-hidden="true"><div class="graduee-fil"><div class="graduee-dos"></div></div><i></i></div>
      <button class="avatarSuite" data-a="avatarSuite" hidden>Personnaliser mon avatar ${ico('fleche')}</button>
      <div class="deux-boutons"><button class="btn s" data-a="passerMesure">Passer</button><button class="btn" data-a="validerMesure">Valider</button></div>`);
    proposer(); ecouterRegle(); avatarRaccourci();
  }
  montrerRuban(); regarderEtape(); noterCorps(n);
}
const montrerRuban = () => { const r = $('.ruban'); if (r) r.hidden = !(atelier.corps && atelier.corps.forme); };
// seulement quand on ne sait pas : sinon, c'est le modèle choisi à l'arrivée
const choixFH = () => H`<div class="deux-boutons" role="group" aria-label="Ton corps">${[['f', 'Femme'], ['h', 'Homme']].map(([v, t]) => H`<button class="btn s" data-a="modeleCorps" data-v="${v}">${t}</button>`)}</div>`;
actions.modeleCorps = v => { if (corpsChoisi()) return; Api.garder('avatar', v); if (!Api.lire('modele')) Api.garder('modele', v); if (labo.corps) labo.corps.arreter(); labo.corps = labo.toile = null; rendre(); };
actions.commencerCorps = () => { const c = $('#accordCorps'); if (!c.checked) return toast(erreurs.accord); atelier.accord = true; allerEtape(atelier.valeurs.grandeur ? 1 : 0); };
function allerEtape(n) { const a = atelier; n = Math.max(accordMesures || a.accord ? 0 : -1, Math.min(FIN, n)); if (n === ETAPES.length && !(assezMesure(a.valeurs) && a.corps && a.corps.forme)) n += a.etape > n ? -1 : 1; if (a.etape === ETAPES.length && n !== a.etape) avatarFinEssai();
  a.etape = n; a.touche = false; dessinerEtape(); }
actions.mesureDirecte = q => allerEtape(ETAPES.findIndex(e => e[0] === q));
actions.avantMesure = () => atelier.etape === ETAPES.length ? actions.avatarAnnuler() : atelier.etape > (accordMesures || atelier.accord ? 0 : -1) ? allerEtape(atelier.etape - 1) : actions.fermerCorps();
actions.fermerCorps = () => { avatarStop(); if (atelier && atelier.corps) atelier.corps.arreter(); atelier = null; lacherCorps(); labo.jour = undefined; aller('progres', {}, true); };
// la croix : ce qu'on vient de valider est déjà gardé, on montre d'abord le résultat
actions.quitterCorps = () => Object.keys(atelier.faites).length && atelier.etape < FIN ? allerEtape(FIN) : actions.fermerCorps();
actions.ajusterCorps = () => { lacherCorps(); atelier = { etape: ETAPES.length, direct: true, valeurs: corpsAu(aujourdhui()), faites: {}, propose: {} }; labo.muscle = ''; aller('moncorps'); };
actions.reprendreReglage = () => { atelier.retourStyle = FIN; allerEtape(ETAPES.length); };
actions.passerMesure = () => { const a = atelier; if (a.corps) a.corps.former(mesuresAtelier()); allerEtape(a.etape + 1); };

/* La règle sous le doigt : on la fait glisser, le chiffre suit, et le corps change pendant ce temps. On peut aussi écrire le chiffre. */
const limites = q => { const [, , a, b] = MESURES[q]; return [a, b]; };
function proposer() { const q = quoiIci(), c = $('#valeurCorps'); if (!q || !c || atelier.touche) return; const v = depart(q); atelier.choix = v; c.value = nombre(v); ajusterChamp(); poserRegle(v); }
function poserRegle(v) { const q = quoiIci(), f = $('.graduee-fil'), pas = ETAPES[atelier.etape][3], [a, b] = limites(q), d = $('.graduee-dos'); if (!f) return; d.style.width = (b - a) / pas * COTE + 'px'; d.style.setProperty('--gros', (pas === 1 ? 10 : 2) * COTE + 'px'); f.dataset.pose = String(Math.round((v - a) / pas * COTE)); f.scrollLeft = +f.dataset.pose; }
const ajusterChamp = () => { const c = $('#valeurCorps'), t = c.value || '000'; c.style.width = t.replace(/[.,]/, '').length * .9 + (/[.,]/.test(t) ? .5 : .15) + 'ch'; };   // le champ a la largeur de son chiffre : « 107,5 » tient en entier
let attendForme = 0, finForme = 0;
// pendant le geste, trois pas de calcul suffisent ; dès qu'il s'arrête, on finit le calcul
function essayer(v) { const a = atelier, q = quoiIci(); a.choix = v; a.touche = true; avatarRaccourci(); clearTimeout(finForme); finForme = setTimeout(() => { if (atelier === a && a.corps && quoiIci() === q) a.corps.former({ ...mesuresAtelier(), [q]: a.choix }); }, 130); if (attendForme) return; attendForme = requestAnimationFrame(() => { attendForme = 0; if (atelier && atelier.corps && quoiIci() === q) atelier.corps.former({ ...mesuresAtelier(), [q]: atelier.choix }, false, 3); }); }
function ecouterRegle() {
  const f = $('.graduee-fil'), c = $('#valeurCorps'), q = quoiIci(), pas = ETAPES[atelier.etape][3], [a, b] = limites(q);
  f.onscroll = () => { if (Math.abs(f.scrollLeft - f.dataset.pose) < 2) return; f.dataset.pose = '-99'; const v = Math.max(a, Math.min(b, a + Math.round(f.scrollLeft / COTE) * pas)); if (v === atelier.choix) return; c.value = nombre(v); ajusterChamp(); essayer(v); };
  c.onfocus = () => c.select(); c.onkeydown = e => { if (e.key === 'Enter') { c.blur(); actions.validerMesure(); } };
  c.oninput = () => { ajusterChamp(); const v = lireChiffre(c.value, q); atelier.touche = true; avatarRaccourci(); if (v != null) { poserRegle(v); essayer(v); } };
}
const lireChiffre = (t, q) => { const v = parseFloat(t.trim().replace(',', '.')), [a, b] = limites(q); return /^\d{1,3}([.,]\d?)?$/.test(t.trim()) && v >= a && v <= b ? v : null; };
actions.validerMesure = async () => {
  const a = atelier, q = quoiIci(), v = lireChiffre($('#valeurCorps').value, q), [x, y] = limites(q), u = MESURES[q][1]; if (v == null) return toast(`Entre un chiffre entre ${x} et ${y} ${u}.`); if (a.envoi) return;
  a.envoi = true; const r = await Api.appel('mesure', { quoi: q, jour: aujourdhui(), valeur: v, ...(accordMesures ? {} : { accord: true }) }); a.envoi = false; if (probleme(r)) return; rangerMesures(r.mesures);
  if (atelier !== a) return; a.valeurs = { ...a.valeurs, [q]: v }; a.faites[q] = true; if (q !== quoiIci()) return; if (a.corps) a.corps.former(mesuresAtelier()); if (navigator.vibrate) navigator.vibrate(8); allerEtape(a.etape + 1);
};
