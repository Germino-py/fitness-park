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
const REGLAGES = { peau: ['Peau'], cheveux: ['Cheveux'], ventre: ['Ventre', 'Plat', 'En avant'], fesses: ['Fesses', 'Moins', 'Plus'], dos: ['Dos', 'Droit', 'Cambré'] };
const PEAUX = [['', 'Mannequin gris', '#9b958e'], ['1', 'Très claire', '#f2d0b8'], ['2', 'Claire', '#e5b593'], ['3', 'Mate', '#cf9a70'], ['4', 'Brune', '#a8714a'], ['5', 'Foncée', '#7b4d33'], ['6', 'Très foncée', '#553324']];
const CHEVEUX = [['', 'Noirs', '#1d1714'], ['1', 'Bruns', '#3d271a'], ['2', 'Châtains', '#6b4528'], ['3', 'Blonds', '#c09a5c'], ['4', 'Roux', '#84401f'], ['5', 'Gris', '#96928d'], ['0', 'Sans', '']];
const allure = () => Api.lire('allure') || {};
const enLumiere = c => [1, 3, 5].map(i => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2);
const couleursCorps = () => { const a = allure(), p = PEAUX.find(x => x[0] === (a.peau || '')) || PEAUX[0], c = CHEVEUX.find(x => x[0] === (a.cheveux || '')) || CHEVEUX[0]; return { teint: enLumiere(p[2]), crin: c[2] ? enLumiere(c[2]).map(x => x * .9) : modele('squat') === 'h' ? [-1, 0, 0] : enLumiere(CHEVEUX[0][2]) }; };
const COTE = 9;   // la règle : un cran tous les neuf pixels
let atelier = null;   // la page des mesures ouverte : { etape, valeurs, faites, toile, corps, touche }

// ce qu'on sait de son corps un jour donné : la dernière mesure de chaque sorte ce jour-là, ou la première s'il l'a prise plus tard (elle est alors la même partout, et n'invente aucun changement)
function corpsAu(jour) { const r = { allure: allure() }; for (const m of mesures) if (m.jour <= jour || !(m.quoi in r)) r[m.quoi] = m.valeur; return r; }
const assezMesure = m => !!m.grandeur && ['poids', 'taille', 'poitrine', 'hanches', 'epaules'].some(k => m[k]);
const monCorps = () => { const m = corpsAu(aujourdhui()); return assezMesure(m) ? m : null; };
const joursDuCorps = () => [...new Set(mesures.filter(m => m.quoi !== 'grandeur').map(m => m.jour))].sort().slice(-24);

/* ---------- dans Progrès, sous le corps */
function volet() {
  if (!monCorps()) return H`<section class="moi vide-moi"><div><b>Et si c’était toi ?</b><small>Entre tes mesures : le corps en 3D prend ta forme, et il change avec toi.</small></div><button class="btn" data-a="creerCorps">${ico('suivi')}Créer mon corps en 3D</button></section>`;
  if (labo.sansForme) return H`<section class="moi"><div class="temps"><div><b>Tes mesures sont gardées</b><small>Ton corps en 3D n’a pas pu se charger. Reviens sur cette page avec du réseau.</small></div></div><button class="btn s" data-a="creerCorps">${ico('plus')}Ajouter une mesure</button></section>`;
  const l = joursDuCorps(), n = l.length - 1, k = Math.min(labo.jour ?? n, n);
  return H`<section class="moi" aria-label="Ton corps dans le temps">${n > 0 ? H`<div class="temps"><div><b class="quand">${quandCorps(l, k)}</b><small>Remonte le temps</small></div><button class="${'puce' + (labo.deux ? ' y' : '')}" data-a="avantMaintenant" aria-pressed="${labo.deux ? 'true' : 'false'}">Avant / maintenant</button></div>
      <label class="glissiere"><span class="crans" aria-hidden="true">${l.map((_, i) => H`<i class="${i <= k ? 'y' : ''}"></i>`)}</span><input type="range" id="jourCorps" min="0" max="${n}" step="1" value="${k}" style="${'--p:' + (k / n).toFixed(3)}" aria-label="Le jour" aria-valuetext="${quandCorps(l, k)}"></label>
      <div class="ecarts">${ecarts(l, k)}</div>` : H`<div class="temps"><div><b class="quand">Ton corps, ${quandCorps(l, 0).toLowerCase()}</b><small>À tes prochaines mesures, tu pourras le comparer avec aujourd’hui.</small></div></div>`}
    <div class="deux-boutons"><button class="btn s" data-a="ajusterCorps">Ajuster</button><button class="btn s" data-a="creerCorps">${ico('plus')}Mes mesures</button></div></section>`;
}
const quandCorps = (l, k) => l[k] === aujourdhui() ? 'Aujourd’hui' : dateFr(l[k], { day: 'numeric', month: 'short' }) + (l[k].slice(0, 4) === aujourdhui().slice(0, 4) ? '' : ' ' + l[k].slice(0, 4));
// ce qui a changé depuis le premier jour : des écarts entre deux vraies mesures, sans dire si c'est bien ou mal
function ecarts(l, k) {
  const a = corpsAu(l[0]), b = corpsAu(l[k]), r = Object.keys(MESURES).filter(q => q !== 'grandeur' && a[q] && b[q] && Math.abs(b[q] - a[q]) >= .1).map(q => H`<span><b>${(b[q] > a[q] ? '+' : '−') + nombre(Math.abs(b[q] - a[q]))}</b> ${MESURES[q][1]} <small>${MESURES[q][0]}</small></span>`);
  return k && r.length ? r : H`<small>${k ? 'Les mêmes chiffres que le premier jour.' : 'Ton point de départ.'}</small>`;
}
function majVolet() { const v = $('.moi'); if (v) v.outerHTML = volet().s; suivreTemps(); }
function suivreTemps() {
  const r = $('#jourCorps'); if (!r) return;
  r.oninput = () => { const l = joursDuCorps(), k = +r.value; labo.jour = k; r.style.setProperty('--p', k / (l.length - 1)); r.setAttribute('aria-valuetext', quandCorps(l, k)); $('.moi .quand').textContent = quandCorps(l, k); $('.moi .ecarts').innerHTML = dedans(ecarts(l, k)); document.querySelectorAll('.crans i').forEach((x, i) => x.classList.toggle('y', i <= k)); if (labo.deux) poserDeux(); if (labo.corps) labo.corps.former(corpsAu(l[k])); };
}
function poserDeux() { const s = $('.corps3d'), l = joursDuCorps(), n = l.length - 1, k = labo.jour ?? n; if (!s) return; s.classList.toggle('deux', !!labo.deux); for (const x of s.querySelectorAll('.legende')) x.remove(); if (labo.deux) s.insertAdjacentHTML('beforeend', H`<b class="legende g">${quandCorps(l, 0)}</b><b class="legende d">${quandCorps(l, k)}</b>`.s); }
actions.avantMaintenant = () => { labo.deux = !labo.deux; if (labo.muscle) choisirMuscle('', false); if (labo.deux && !(labo.jour > 0)) labo.jour = joursDuCorps().length - 1; majVolet(); poserDeux(); if (labo.corps) { labo.corps.former(corpsAu(joursDuCorps()[labo.jour ?? joursDuCorps().length - 1])); labo.corps.comparer(labo.deux ? corpsAu(joursDuCorps()[0]) : null); } };
// la page Progrès vient d'être dessinée, son corps est prêt
function corpsPret() { const sans = !!monCorps() && !(labo.corps && labo.corps.forme); if (sans !== !!labo.sansForme) { labo.sansForme = sans; if (sans) labo.deux = false; majVolet(); } if (!monCorps() || sans) return; suivreTemps(); if (labo.deux && joursDuCorps().length > 1) { poserDeux(); if (labo.corps) labo.corps.comparer(corpsAu(joursDuCorps()[0])); } else labo.deux = false; }

/* ---------- la page des mesures */
actions.creerCorps = () => { const m = corpsAu(aujourdhui()); atelier = { etape: accordMesures ? m.grandeur ? 1 : 0 : -1, valeurs: m, faites: {}, propose: {} }; labo.muscle = ''; aller('moncorps'); };
ecrans.moncorps = () => { atelier ??= { etape: accordMesures ? 0 : -1, valeurs: corpsAu(aujourdhui()), faites: {}, propose: {} };
  return H`<main class="page labo moncorps"><div class="haut-corps"><button class="rb" data-a="avantMesure" aria-label="Revenir">${ico('retour')}</button><div class="pas-corps" role="img"></div><button class="rb" data-a="quitterCorps" aria-label="Fermer">${ico('fermer')}</button></div><div class="scene-corps"><div class="toile"></div></div><section class="panneau" aria-live="polite"></section></main>`; };
apres.moncorps = () => { monterAtelier(); dessinerEtape(); };
async function monterAtelier() {
  const a = atelier, place = $('.moncorps .toile'); if (!place) return; if (a.toile && a.toile.vivante) { place.replaceChildren(a.toile); return; }
  const cv = document.createElement('canvas'), m = modele('squat'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Ton corps en 3D, à tes mesures'); place.replaceChildren(cv);
  let c = null; try { c = await Corps.monter(cv, { modele: m, mesures: mesuresAtelier(m), couleurs: couleursCorps(), immobile: matchMedia('(prefers-reduced-motion:reduce)').matches, perdu: () => { if (a.toile === cv) { a.toile = a.corps = null; monterAtelier(); } } }); } catch { /* pas de réseau, ou pas de 3D : les mesures s'entrent quand même */ }
  if (!cv.isConnected) return; if (!c) { place.innerHTML = `<img src="img/corps/corps-${m}.webp?v=1" alt="">`; return; }
  cv.vivante = true; a.toile = cv; a.corps = c; if (a.etape === ETAPES.length && !c.forme) return allerEtape(FIN); montrerRuban(); if (a.etape >= 0 && a.etape < ETAPES.length) proposer(); if (a.etape < FIN) regarderEtape();
}
// tant que sa taille et son poids manquent, on part d'un corps courant
const mesuresAtelier = (m = modele('squat')) => { const c = Forme.DEPART[m], v = atelier.valeurs; return { ...v, grandeur: v.grandeur || c.grandeur, ...(v.poids || ['taille', 'poitrine', 'hanches', 'epaules'].some(k => v[k]) ? {} : { poids: c.poids }) }; };
// où l'œil se pose : le ruban de la mesure, le profil pour régler son allure, tout le corps à la fin
function regarderEtape() { const { corps: c, etape: n, reglage } = atelier; if (!c || !c.forme) return; if (n === FIN) c.presenter(); else if (n === ETAPES.length) c.regarder(reglage || 'peau'); else c.entourer(n >= 0 && Forme.RUBANS.includes(ETAPES[n][0]) ? ETAPES[n][0] : ''); }
const quoiIci = () => (ETAPES[atelier.etape] || [])[0];
function depart(quoi) {   // où se pose la règle : sa dernière mesure, sinon ce que montre le corps en ce moment. Ce n'est qu'un point de départ
  const a = atelier; if (a.valeurs[quoi]) return a.valeurs[quoi]; const c = Forme.DEPART[modele('squat')]; if (quoi === 'grandeur' || quoi === 'poids') return quoi === 'poids' && a.valeurs.grandeur ? Math.round(c.poids * (a.valeurs.grandeur / c.grandeur) ** 2) : c[quoi];
  const m = a.corps && a.corps.mesurer(), v = m ? m[quoi] : Forme.courants(modele('squat'), a.valeurs.grandeur || c.grandeur, a.valeurs.poids || c.poids)[quoi]; return Math.round(v * 2) / 2;
}
function dessinerEtape() {
  const a = atelier, p = $('.panneau'), n = a.etape; if (!p) return; const pas = $('.pas-corps'); pas.innerHTML = ETAPES.map((_, i) => `<i class="${i <= n ? 'y' : ''}"></i>`).join(''); pas.setAttribute('aria-label', n < 0 || n >= ETAPES.length ? '' : `Mesure ${n + 1} sur ${ETAPES.length}`); pas.hidden = n < 0 || n >= ETAPES.length;
  $('.moncorps').dataset.etape = n < 0 ? 'debut' : n === FIN ? 'fin' : n === ETAPES.length ? 'reglage' : 'mesure';
  if (n < 0) {
    p.innerHTML = dedans(H`<h1>Ton corps en 3D</h1><p class="doux">Prends un mètre de couturière. Chaque mesure donne ta forme au corps, et il évolue avec toi.</p>${choixFH()}<label class="case"><input type="checkbox" id="accordCorps"><span>D’accord pour garder mes mesures dans mon compte. Personne d’autre ne les voit, et je peux tout effacer quand je veux.</span></label><button class="btn" data-a="commencerCorps">Commencer</button>`);
  } else if (n === ETAPES.length) {
    p.innerHTML = dedans(H`<div class="quoi"><h1>Ça te ressemble ?</h1><p class="doux">Compare avec un miroir. Tes mesures ne bougent pas.</p></div><div class="onglets-corps" role="group" aria-label="Ce que tu règles">${Object.entries(REGLAGES).map(([k, [t]]) => H`<button data-a="reglage" data-v="${k}" aria-pressed="false">${t}</button>`)}</div><div class="reglage"></div><button class="btn" data-a="finirCorps">C’est moi</button>`); dessinerReglage();
  } else if (n === FIN) {
    const l = ETAPES.filter(([q]) => a.valeurs[q]), [titre, mot] = !assezMesure(a.valeurs) ? ['Il manque ta taille ou ton poids', 'Ajoute-les pour que le corps prenne ta forme.'] : a.corps && a.corps.forme ? ['C’est toi, en 3D', 'Il est construit avec tes chiffres, et avec les proportions de milliers de vraies personnes. C’est une représentation, pas une photo.'] : ['Tes mesures sont gardées', 'Ton corps en 3D n’a pas pu se charger. Reviens avec du réseau : il prendra ta forme.'];
    p.innerHTML = dedans(H`<h1>${titre}</h1><p class="doux">${mot}</p><div class="resume">${l.map(([q]) => H`<button data-a="mesureDirecte" data-v="${q}"><small>${MESURES[q][0]}</small><b>${nombre(a.valeurs[q])}<i> ${MESURES[q][1]}</i></b></button>`)}</div>${a.corps && a.corps.forme && assezMesure(a.valeurs) ? H`<div class="deux-boutons"><button class="btn s" data-a="reprendreReglage">Ajuster</button><button class="btn" data-a="fermerCorps">Voir mes progrès</button></div>` : H`<button class="btn" data-a="fermerCorps">Voir mes progrès</button>`}`);
  } else {
    const [q, titre, comment] = ETAPES[n], [, u] = MESURES[q];
    p.innerHTML = dedans(H`<div class="quoi"><h1>${titre}</h1><p class="doux">${comment}${Forme.RUBANS.includes(q) ? H`<span class="ruban" hidden> Suis le ruban orange.</span>` : ''}</p></div><label class="grand-champ"><input type="text" id="valeurCorps" inputmode="decimal" maxlength="5" autocomplete="off" aria-label="${titre + ' en ' + (u === 'kg' ? 'kilos' : 'centimètres')}"><span>${u}</span></label>
      <div class="graduee" aria-hidden="true"><div class="graduee-fil"><div class="graduee-dos"></div></div><i></i></div>
      <div class="deux-boutons"><button class="btn s" data-a="passerMesure">Passer</button><button class="btn" data-a="validerMesure">Valider</button></div>`);
    proposer(); ecouterRegle();
  }
  montrerRuban(); regarderEtape(); noterCorps(n);
}
const montrerRuban = () => { const r = $('.ruban'); if (r) r.hidden = !(atelier.corps && atelier.corps.forme); };
const choixFH = () => H`<div class="bascule" role="group" aria-label="Ton corps">${[['f', 'Femme'], ['h', 'Homme']].map(([v, t]) => { const y = modele('squat') === v; return H`<button data-a="modeleCorps" data-v="${v}" class="${y ? 'y' : ''}" aria-pressed="${y ? 'true' : 'false'}">${t}</button>`; })}</div>`;
actions.modeleCorps = v => { const c = $('#accordCorps'), oui = c && c.checked; Api.garder('modele', v); const a = atelier; if (a.corps) a.corps.arreter(); a.corps = a.toile = null; monterAtelier(); dessinerEtape(); if (oui) $('#accordCorps').checked = true; };
actions.commencerCorps = () => { const c = $('#accordCorps'); if (!c.checked) return toast(erreurs.accord); atelier.accord = true; allerEtape(atelier.valeurs.grandeur ? 1 : 0); };
function allerEtape(n) { const a = atelier; n = Math.max(accordMesures || a.accord ? 0 : -1, Math.min(FIN, n)); if (n === ETAPES.length && !(assezMesure(a.valeurs) && a.corps && a.corps.forme)) n += a.etape > n ? -1 : 1; a.etape = n; a.touche = false; dessinerEtape(); }
actions.mesureDirecte = q => allerEtape(ETAPES.findIndex(e => e[0] === q));
actions.avantMesure = () => atelier.etape > (accordMesures || atelier.accord ? 0 : -1) ? allerEtape(atelier.etape - 1) : actions.fermerCorps();
actions.fermerCorps = () => { if (atelier && atelier.corps) atelier.corps.arreter(); atelier = null; lacherCorps(); labo.jour = undefined; aller('progres', {}, true); };
// la croix : ce qu'on vient de valider est déjà gardé, on montre d'abord le résultat
actions.quitterCorps = () => Object.keys(atelier.faites).length && atelier.etape < FIN ? allerEtape(FIN) : actions.fermerCorps();
actions.ajusterCorps = () => { atelier = { etape: ETAPES.length, valeurs: corpsAu(aujourdhui()), faites: {}, propose: {} }; labo.muscle = ''; aller('moncorps'); };
actions.reprendreReglage = () => allerEtape(ETAPES.length); actions.finirCorps = () => { atelier.faites.allure = true; allerEtape(FIN); };
function dessinerReglage() {
  const a = atelier, q = a.reglage ??= 'peau', z = $('.reglage'), [t, peu, tres] = REGLAGES[q], v = allure()[q]; if (!z) return; document.querySelectorAll('.onglets-corps button').forEach(b => { const y = b.dataset.v === q; b.classList.toggle('y', y); b.setAttribute('aria-pressed', y); });
  if (peu) { z.innerHTML = dedans(H`<label class="glissiere"><span class="crans" aria-hidden="true">${[-1, 0, 1].map(() => H`<i></i>`)}</span><input type="range" id="reglageCorps" min="-1" max="1" step=".1" value="${v || 0}" aria-label="${t}"></label><div class="bouts" aria-hidden="true"><span>${peu}</span><span>${tres}</span></div>`); $('#reglageCorps').oninput = e => reglerAllure(q, +e.target.value); return; }
  z.innerHTML = dedans(H`<div class="teintes" role="group" aria-label="${t}">${(q === 'peau' ? PEAUX : CHEVEUX.filter(c => c[2] || modele('squat') === 'h')).map(([k, nom, c]) => H`<button data-a="teinte" data-v="${k}" class="${(v || '') === k ? 'y' : ''}" aria-pressed="${(v || '') === k ? 'true' : 'false'}" aria-label="${nom}"><i class="${c ? '' : 'sans'}" style="${'--c:' + (c || 'transparent')}"></i></button>`)}</div><p class="nom-teinte">${((q === 'peau' ? PEAUX : CHEVEUX).find(c => c[0] === (v || '')) || PEAUX[0])[1]}</p>`);
}
function reglerAllure(q, v) { const a = atelier; Api.garder('allure', { ...allure(), [q]: v }); a.valeurs = { ...a.valeurs, allure: allure() }; clearTimeout(finForme); finForme = setTimeout(() => { if (atelier === a && a.corps) a.corps.former(mesuresAtelier()); }, 130); if (attendForme) return; attendForme = requestAnimationFrame(() => { attendForme = 0; if (atelier && atelier.corps) atelier.corps.former(mesuresAtelier(), false, 3); }); }
actions.reglage = q => { atelier.reglage = q; dessinerReglage(); regarderEtape(); };
actions.teinte = v => { Api.garder('allure', { ...allure(), [atelier.reglage]: v || null }); dessinerReglage(); if (atelier.corps) atelier.corps.peindre(couleursCorps()); };
actions.passerMesure = () => { const a = atelier; if (a.corps) a.corps.former(mesuresAtelier()); allerEtape(a.etape + 1); };

/* La règle sous le doigt : on la fait glisser, le chiffre suit, et le corps change pendant ce temps. On peut aussi écrire le chiffre. */
const limites = q => { const [, , a, b] = MESURES[q]; return [a, b]; };
function proposer() { const q = quoiIci(), c = $('#valeurCorps'); if (!q || !c || atelier.touche) return; const v = depart(q); atelier.choix = v; c.value = nombre(v); ajusterChamp(); poserRegle(v); }
function poserRegle(v) { const q = quoiIci(), f = $('.graduee-fil'), pas = ETAPES[atelier.etape][3], [a, b] = limites(q), d = $('.graduee-dos'); if (!f) return; d.style.width = (b - a) / pas * COTE + 'px'; d.style.setProperty('--gros', (pas === 1 ? 10 : 2) * COTE + 'px'); f.dataset.pose = String(Math.round((v - a) / pas * COTE)); f.scrollLeft = +f.dataset.pose; }
const ajusterChamp = () => { const c = $('#valeurCorps'), t = c.value || '000'; c.style.width = t.replace(/[.,]/, '').length * .9 + (/[.,]/.test(t) ? .5 : .15) + 'ch'; };   // le champ a la largeur de son chiffre : « 107,5 » tient en entier
let attendForme = 0, finForme = 0;
// pendant le geste, trois pas de calcul suffisent ; dès qu'il s'arrête, on finit le calcul
function essayer(v) { const a = atelier, q = quoiIci(); a.choix = v; a.touche = true; clearTimeout(finForme); finForme = setTimeout(() => { if (atelier === a && a.corps && quoiIci() === q) a.corps.former({ ...mesuresAtelier(), [q]: a.choix }); }, 130); if (attendForme) return; attendForme = requestAnimationFrame(() => { attendForme = 0; if (atelier && atelier.corps && quoiIci() === q) atelier.corps.former({ ...mesuresAtelier(), [q]: atelier.choix }, false, 3); }); }
function ecouterRegle() {
  const f = $('.graduee-fil'), c = $('#valeurCorps'), q = quoiIci(), pas = ETAPES[atelier.etape][3], [a, b] = limites(q);
  f.onscroll = () => { if (Math.abs(f.scrollLeft - f.dataset.pose) < 2) return; f.dataset.pose = '-99'; const v = Math.max(a, Math.min(b, a + Math.round(f.scrollLeft / COTE) * pas)); if (v === atelier.choix) return; c.value = nombre(v); ajusterChamp(); essayer(v); };
  c.onfocus = () => c.select(); c.onkeydown = e => { if (e.key === 'Enter') { c.blur(); actions.validerMesure(); } };
  c.oninput = () => { ajusterChamp(); const v = lireChiffre(c.value, q); atelier.touche = true; if (v != null) { poserRegle(v); essayer(v); } };
}
const lireChiffre = (t, q) => { const v = parseFloat(t.trim().replace(',', '.')), [a, b] = limites(q); return /^\d{1,3}([.,]\d?)?$/.test(t.trim()) && v >= a && v <= b ? v : null; };
actions.validerMesure = async () => {
  const a = atelier, q = quoiIci(), v = lireChiffre($('#valeurCorps').value, q), [x, y] = limites(q), u = MESURES[q][1]; if (v == null) return toast(`Entre un chiffre entre ${x} et ${y} ${u}.`); if (a.envoi) return;
  a.envoi = true; const r = await Api.appel('mesure', { quoi: q, jour: aujourdhui(), valeur: v, ...(accordMesures ? {} : { accord: true }) }); a.envoi = false; if (probleme(r)) return; rangerMesures(r.mesures);
  if (atelier !== a) return; a.valeurs = { ...a.valeurs, [q]: v }; a.faites[q] = true; if (a.corps) a.corps.former(mesuresAtelier()); if (navigator.vibrate) navigator.vibrate(8); allerEtape(a.etape + 1);
};
