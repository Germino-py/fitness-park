'use strict';
// Atelier local. L'essai reste distinct du style enregistré, y compris dans la story.
const avatarTissus = [
  ['', 'Graphite', '#303035'], ['braise', 'Braise', '#f77532'], ['craie', 'Craie', '#e9e4dc'],
  ['sauge', 'Sauge', '#819987'], ['lagon', 'Lagon', '#2c838b'], ['nuit', 'Bleu nuit', '#445586'], ['prune', 'Prune', '#975775']
];
const avatarCoupes = [['', 'Originale'], ['debardeur', 'Débardeur'], ['longue', 'Longue']];
const avatarCheveux = () => modele('squat') === 'f' ? [['', 'Attachés'], ['bandeau', 'Bandeau']] : [['', 'Court'], ['fondu', 'Dégradé'], ['bandeau', 'Bandeau']];
const avatarVues = { face: ['Face', 0], profil: ['Profil', Math.PI / 2], arriere: ['Dos', Math.PI] };
const avatarParties = { tenue: 'Tenue', peau: 'Peau', cheveux: 'Cheveux', forme: 'Forme' };
const avatarProfil = ['ventre', 'fesses', 'dos'];
function avatarVetement(a) {
  const teinte = avatarTissus.find(t => t[0] === a.tissu) || avatarTissus[0];
  const coiffure = a.coiffure === 'bandeau' ? 2 : a.coiffure === 'fondu' && modele('squat') === 'h' ? 1 : 0;
  return { coiffure, tissu: enLumiere(teinte[2]), coupe: Math.max(0, avatarCoupes.findIndex(c => c[0] === a.coupe)) };
}
const avatarStyle = a => a?.essai && !a.avant ? a.essai : allure();
function avatarRaccourci() {
  const b = $('.avatarSuite'), a = atelier;
  if (!b) return;
  b.hidden = !(a.corps?.forme && assezMesure(a.valeurs));
  b.disabled = !!a.touche;
  if (!b.hidden && a.touche) b.textContent = 'Valide ou passe cette mesure';
}
// Choisir directement une mesure, sans enregistrer le chiffre proposé ni modifier les autres.
actions.avatarMesures = () => {
  const a = atelier;
  if (a.envoi || !(accordMesures || a.accord)) return;
  const d = document.createElement('dialog'); d.className = 'avatarListe';
  d.setAttribute('aria-labelledby', 'avatarListeTitre');
  d.innerHTML = H`<div><h2 id="avatarListeTitre">Mes mesures</h2><button class="rb" aria-label="Fermer" data-a="avatarFermer">${ico('fermer')}</button></div>
    <div class="avatarGrille">${ETAPES.map(([q], i) => {
      const [nom, u] = MESURES[q], valeur = a.valeurs[q];
      return H`<button data-a="avatarAller" data-v="${i}" class="${i === a.etape ? 'y' : ''}"><small>${nom}</small><b>${valeur ? nombre(valeur) + ' ' + u : 'Ajouter'}</b></button>`;
    })}</div><p>Seules les mesures validées sont enregistrées.</p>`.s;
  d.addEventListener('close', () => d.remove(), { once: true });
  $('.moncorps').append(d); d.showModal();
};
actions.avatarFermer = () => $('.avatarListe')?.close();
actions.avatarAller = i => {
  actions.avatarFermer();
  atelier.corps?.former(mesuresAtelier(), true);
  allerEtape(+i);
};
actions.avatarSuite = () => {
  const a = atelier;
  if (a.envoi || a.touche || !a.corps?.forme || !assezMesure(a.valeurs)) return;
  a.retourStyle = a.etape;
  allerEtape(ETAPES.length);
};

function avatarEditeur(p) {
  const a = atelier;
  a.essai ??= { ...allure() };
  a.reglage ??= 'tenue';
  a.angle ??= 'face';
  p.innerHTML = H`<div class="avatarCadre"><div class="avatarAngles" role="group" aria-label="Orientation du modèle">${Object.entries(avatarVues).map(([v, [t]]) =>
    H`<button data-a="avatarAngle" data-v="${v}" aria-label="${'Vue ' + t.toLowerCase()}">${t}</button>`)}</div>
    <button class="avatarZoom" data-a="avatarZoom">${ico('loupe')}<span></span></button></div>
    <div class="avatarVerre"><div class="avatarMenu" role="group" aria-label="Personnalisation">${Object.entries(avatarParties).map(([v, t]) =>
    H`<button data-a="avatarRubrique" data-v="${v}">${t}</button>`)}</div>
    <div class="avatarOptions"></div></div>
    <div class="avatarActions"><button class="btn s" data-a="avatarAvant" aria-pressed="false">Voir avant</button><button class="btn" data-a="finirCorps">Garder ce style</button></div>`.s;
  avatarOptions();
}
function avatarPalette(q) {
  return q === 'tenue' ? avatarTissus : q === 'peau' ? PEAUX : CHEVEUX.filter(c => c[2] || modele('squat') === 'h');
}
function avatarOptions() {
  const a = atelier, q = a.reglage, zone = $('.avatarOptions'), style = avatarStyle(a);
  const forme = avatarProfil.includes(q);
  if (!zone) return;
  const ligne = (l, actif, action, titre) => H`<div class="avatarLigne" role="group" aria-label="${titre}">${l.map(([k, t]) =>
    H`<button data-a="${action}" data-v="${k}" aria-pressed="${String(actif === k)}">${t}</button>`)}</div>`;
  if (forme) {
    const [nom, gauche, droite] = REGLAGES[q];
    zone.innerHTML = H`${ligne(avatarProfil.map(k => [k, REGLAGES[k][0]]), q, 'avatarZone', 'Zone du corps')}
      <label class="glissiere"><span class="crans" aria-hidden="true"><i></i><i></i><i></i></span>
      <input type="range" id="reglageCorps" min="-1" max="1" step=".1" value="${style[q] || 0}" aria-label="${nom}"></label>
      <div class="bouts"><span>${gauche}</span><button data-a="avatarCentre">Centrer</button><span>${droite}</span></div>`.s;
    $('#reglageCorps').oninput = e => avatarDeformer(+e.target.value);
  } else {
    const palette = avatarPalette(q), valeur = style[q === 'tenue' ? 'tissu' : q] || '';
    const actif = palette.find(c => c[0] === valeur) || palette[0];
    const coiffure = avatarCheveux().some(c => c[0] === style.coiffure) ? style.coiffure : '';
    zone.innerHTML = H`${q === 'tenue' ? ligne(avatarCoupes, style.coupe || '', 'avatarCoupe', 'Coupe de la tenue') :
      q === 'cheveux' ? ligne(avatarCheveux(), !coiffure && actif[0] === '0' ? null : coiffure, 'avatarCoiffure', 'Coiffure') :
      H`<div class="avatarLigne avatarInfo">Teinte de peau</div>`}
      <div class="teintes" role="group" aria-label="${q === 'tenue' ? 'Couleur de la tenue' : REGLAGES[q][0]}">${palette.map(([k, nom, c]) =>
      H`<button data-a="avatarCouleur" data-v="${k}" class="${actif[0] === k ? 'y' : ''}" aria-pressed="${String(actif[0] === k)}" aria-label="${nom}"><i class="${c ? '' : 'sans'}" style="${'--c:' + (c || 'transparent')}"></i></button>`)}</div>
      <p class="nom-teinte">${actif[1]}</p>`.s;
  }
  for (const b of document.querySelectorAll('.avatarMenu button')) b.setAttribute('aria-pressed', b.dataset.v === (forme ? 'forme' : q));
  const avant = $('[data-a=avatarAvant]');
  avant.setAttribute('aria-pressed', a.avant ? 'true' : 'false');
  avant.textContent = a.avant ? 'Voir l’essai' : 'Voir avant';
  for (const b of zone.querySelectorAll('input,button')) b.disabled = !!a.avant;
  $('[data-a=finirCorps]').disabled = !!a.avant;
  avatarOrientation();
}
function avatarOrientation() {
  const a = atelier, bouton = $('.avatarZoom');
  if (!bouton) return;
  for (const b of document.querySelectorAll('.avatarAngles button')) b.setAttribute('aria-pressed', b.dataset.v === a.angle);
  bouton.querySelector('span').textContent = a.zoom ? 'En pied' : 'Détail';
  bouton.setAttribute('aria-label', a.zoom ? 'Voir le corps entier' : 'Agrandir cette zone');
}
function avatarCadrer() {
  const a = atelier;
  a.corps?.regarder(a.zoom ? a.reglage : 'entier', a.angle === 'libre' ? null : avatarVues[a.angle]?.[1]);
  avatarOrientation();
}
actions.avatarAngle = v => { atelier.angle = v; avatarCadrer(); };
actions.avatarZoom = () => { atelier.zoom = !atelier.zoom; avatarCadrer(); };
actions.avatarRubrique = q => {
  const a = atelier;
  a.reglage = q === 'forme' ? a.zone || 'ventre' : q;
  a.angle = q === 'forme' ? 'profil' : 'face'; a.zoom = q !== 'tenue';
  avatarOptions(); avatarCadrer();
};
function avatarRefaire(b) {
  avatarOptions();
  const boutons = [...document.querySelectorAll('.avatarOptions [data-a]')];
  boutons.find(x => x.dataset.a === b.dataset.a && x.dataset.v === b.dataset.v)?.focus({ preventScroll: true });
}
actions.avatarZone = (q, b) => { atelier.reglage = atelier.zone = q; atelier.angle = 'profil'; atelier.zoom = true; avatarRefaire(b); avatarCadrer(); };
actions.avatarCoupe = (v, b) => { atelier.essai.coupe = v; avatarAppliquer(false); avatarRefaire(b); };
actions.avatarCoiffure = (v, b) => {
  atelier.essai.coiffure = v;
  if (v !== 'bandeau' && atelier.essai.cheveux === '0') atelier.essai.cheveux = '';
  avatarAppliquer(false); avatarRefaire(b);
};
actions.avatarCouleur = (v, b) => {
  const q = atelier.reglage;
  if (q === 'cheveux' && v === '0' && atelier.essai.coiffure === 'fondu') atelier.essai.coiffure = '';
  atelier.essai[q === 'tenue' ? 'tissu' : q] = v;
  avatarAppliquer(false); avatarRefaire(b);
};
function avatarAppliquer(former = true) {
  const a = atelier, style = avatarStyle(a);
  if (!a.corps?.forme) return;
  a.corps.peindre(couleursCorps(style));
  if (former) a.corps.former({ ...mesuresAtelier(), allure: style });
}
let avatarImage = 0, avatarFin = 0;
function avatarStop() { cancelAnimationFrame(avatarImage); avatarImage = 0; clearTimeout(avatarFin); }
function avatarDeformer(v) {
  const a = atelier;
  if (a.avant) return;
  a.essai[a.reglage] = v;
  const rendreForme = pas => {
    if (atelier === a && a.essai && !a.avant && a.corps?.forme) a.corps.former({ ...mesuresAtelier(), allure: a.essai }, false, pas);
  };
  clearTimeout(avatarFin); avatarFin = setTimeout(() => rendreForme(), 130);
  if (!avatarImage) avatarImage = requestAnimationFrame(() => { avatarImage = 0; rendreForme(3); });
}
actions.avatarCentre = () => { $('#reglageCorps').value = 0; avatarDeformer(0); };
actions.avatarAvant = () => { avatarStop(); atelier.avant = !atelier.avant; avatarAppliquer(); avatarOptions(); };
function avatarFinEssai() {
  const a = atelier;
  avatarStop(); a.essai = null; a.avant = false; a.valeurs.allure = allure(); a.reglage = 'tenue'; a.zoom = false; a.angle = 'face'; avatarAppliquer();
}
actions.avatarAnnuler = () => {
  const a = atelier;
  if (a.direct && a.retourStyle == null) return actions.fermerCorps();
  allerEtape(a.retourStyle ?? ETAPES.length - 1);
};
actions.finirCorps = () => {
  const a = atelier;
  if (!a.essai || a.avant) return;
  if (!Api.garder('allure', a.essai)) return toast('Le style n’a pas pu être enregistré sur ce téléphone.');
  a.faites.allure = true; a.retourStyle = FIN; allerEtape(FIN);
};
