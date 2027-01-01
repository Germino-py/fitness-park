'use strict';
// Atelier local. L'essai reste distinct du style enregistré, y compris dans la story.
const avatarTissus = [
  ['', 'Graphite', '#303035'], ['braise', 'Braise', '#f77532'], ['craie', 'Craie', '#e9e4dc'],
  ['sauge', 'Sauge', '#819987'], ['lagon', 'Lagon', '#2c838b'], ['nuit', 'Bleu nuit', '#445586'], ['prune', 'Prune', '#975775']
];
const avatarCoupes = [['', 'Originale'], ['debardeur', 'Débardeur'], ['longue', 'Longue']];
const avatarCheveux = () => [
  ...(sexe() === 'f' ? [['', 'Attachés']] : [['', 'Court'], ['fondu', 'Dégradé']]),
  ['boucles', 'Boucles'], ['afro', 'Afro'], ['tresses', 'Tresses plaquées'], ['longues', 'Tresses longues'],
  ['courtes', 'Locks courtes'], ['locks', 'Locks longues'], ['attachees', 'Locks attachées'], ['chignon', 'Chignon'], ['bandeau', 'Bandeau']
];
// La planche des coupes (img/corps/coupes-*.webp) : les mêmes têtes que dans la 3D, dans cet ordre. Refaite par outils/corps/coupes.js.
const avatarPlanche = { h: ['', 'fondu', 'boucles', 'afro', 'tresses', 'longues', 'courtes', 'locks', 'attachees', 'chignon', 'bandeau'], f: ['', 'boucles', 'afro', 'tresses', 'longues', 'courtes', 'locks', 'attachees', 'chignon', 'bandeau'] };
/* Le haut, le milieu et le bas des pectoraux se règlent à part (demande de HMG du 01/01/2027). Pour une femme, seulement le haut : plus bas, ce ne serait plus un muscle, et un membre peut avoir 16 ans. */
const avatarPecs = () => [['pechaut', 'Haut'], ...sexe() === 'h' ? [['pecmilieu', 'Milieu'], ['pecbas', 'Bas']] : []];
const avatarVues = { face: ['Face', 0], profil: ['Profil', Math.PI / 2], arriere: ['Dos', Math.PI] };
const avatarParties = { tenue: 'Style', cheveux: 'Tête', peau: 'Corps', lumiere: 'Lumière' };
const avatarProfil = ['ventre', 'fesses', 'dos'];
const avatarFamilles = () => ({
  tenue: [['tenue','Tenue'],['baskets','Baskets'],['bracelet','Poignets']],
  cheveux: [['cheveux','Cheveux'],...sexe() === 'h' ? [['barbe','Barbe']] : [],['casque','Casque']],
  peau: [['peau','Peau'],['pecs','Pectoraux'],['abdos','Abdos'],...avatarProfil.map(k=>[k,REGLAGES[k][0]])],
  lumiere: []
});
const avatarObjets = {
  baskets: [['','Pieds nus'],['craie','Blanc'],['noir','Noir'],['accord','Assorties']],
  bracelet: [['','Aucun'],['montre','Montre'],['bande','Bandes'],['tissu','Assorties']],
  casque: [['','Aucun'],['noir','Noir'],['clair','Blanc'],['accord','Assorti']],
  barbe: [['','Rasé'],['courte','3 jours'],['pleine','Pleine'],['bouc','Bouc']],
  lumiere: [['studio','Studio'],['ambre','Ambre'],['polaire','Glacier'],['nuit','Néon']]
};
const avatarNom = (q,v) => avatarObjets[q].find(r=>r[0]===v)?.[0] || '';
function avatarVetement(a) {
  const teinte = avatarTissus.find(t => t[0] === a.tissu) || avatarTissus[0];
  const homme = sexe() === 'h';
  const coiffure = Coiffures.NUMERO[a.coiffure] ?? ['', homme ? 'fondu' : null, 'bandeau', null, 'chignon'].indexOf(a.coiffure || '');
  const barbe = homme ? avatarObjets.barbe.findIndex(c=>c[0]===a.barbe) : 0;
  return { coiffure: Math.max(0,coiffure), tissu: enLumiere(teinte[2]), coupe: Math.max(0, avatarCoupes.findIndex(c => c[0] === a.coupe)),
    barbe: Math.max(0,barbe), baskets: avatarNom('baskets',a.baskets), bracelet: avatarNom('bracelet',a.bracelet),
    casque: avatarNom('casque',a.casque), abdos: +a.abdos || 0, pecbas: +a.pecbas || 0, lampe: avatarLampes[avatarNom('lumiere',a.lumiere) || 'studio'] };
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
  return q === 'tenue' ? avatarTissus : q === 'peau' ? PEAUX : CHEVEUX.filter(c => c[2] || sexe() === 'h');
}
// Dessins des accessoires sur les sélecteurs. Le modèle porte le vrai volume en 3D.
function avatarDessin(q,k) {
  if(q==='lumiere')return H`<i class="avatarSpots" data-lampe="${k}"></i>`;
  if(!k && q!=='barbe')return H`<svg viewBox="0 0 56 34"><circle cx="28" cy="17" r="13"/><path d="M19 26l18-18"/></svg>`;
  if(q==='baskets')return H`<svg viewBox="0 0 56 34"><path fill="var(--choix)" d="M6 9Q10 10 14 12L22 7Q28 17 45 20Q51 21 51 26H5Z"/><path d="M5 26H51V29H5ZM25 12l-4 4m8-1-3 3m7-1-3 3M6 21h7l4 4"/></svg>`;
  if(q==='casque')return H`<svg viewBox="0 0 56 34"><path d="M13 21V17a15 14 0 0 1 30 0v5" stroke-width="3"/><g fill="var(--choix)"><rect x="10" y="15" rx="4" width="10" height="16"/><rect x="36" y="15" rx="4" width="10" height="16"/></g></svg>`;
  if(q==='bracelet')return k==='montre'? H`<svg viewBox="0 0 56 34"><path d="M21 7V2H35V7M21 27V32H35V27"/><rect x="17" y="7" width="22" height="20" rx="6"/><circle cx="28" cy="17" r="6" stroke="var(--b)"/></svg>` : H`<svg viewBox="0 0 56 34"><rect x="13" y="6" rx="6" width="30" height="22" fill="var(--choix)"/><path d="M14 20H42M14 23H42"/></svg>`;
  return H`<svg viewBox="0 0 56 34"><path d="M16 5V17Q16 24 28 30Q40 24 40 17V5"/>${k?H`<path fill="currentColor" d="${k==='bouc'?'M22 18Q28 14 34 18L32 27L28 30L24 27Z':k==='courte'?'M17 16Q28 32 39 16Q38 25 28 30Q18 25 17 16Z':'M16 10L21 18Q28 14 35 18L40 10V18Q39 25 28 30Q17 25 16 18Z'}"/>`:''}</svg>`;
}
// Les coupes en images, comme les accessoires : on reconnaît une tête plus vite qu'un nom. La rangée glisse du doigt.
function avatarTetes(actif) {
  const m=sexe(),places=avatarPlanche[m];
  return H`<div class="avatarTetes" role="group" aria-label="Coiffure">${avatarCheveux().map(([k,nom])=>
    H`<button data-a="avatarCoiffure" data-v="${k}" aria-pressed="${String(actif===k)}"><i style="${`background-image:url(img/corps/coupes-${m}.webp?v=1);background-size:${places.length*100}% 100%;background-position:${100*places.indexOf(k)/(places.length-1)}% 0`}"></i><span>${nom}</span></button>`)}</div>`;
}
function avatarOptions() {
  const a=atelier, q=a.reglage, zone=$('.avatarOptions'), style=avatarStyle(a);
  if (!zone) return;
  const familles=avatarFamilles(), famille=Object.keys(familles).find(k=>familles[k].some(x=>x[0]===q)) || 'lumiere';
  const ligne = (l, actif, action, titre) => H`<div class="avatarLigne" role="group" aria-label="${titre}">${l.map(([k,t]) =>
    H`<button data-a="${action}" data-v="${k}" aria-pressed="${String(actif===k)}">${t}</button>`)}</div>`;
  const sous = familles[famille].length ? ligne(familles[famille],q,'avatarZone','Catégorie') : '';
  let contenu;
  if (q === 'pecs') {
    contenu=H`<div class="avatarTrois">${avatarPecs().map(([k,nom]) => H`<label><b>${nom}</b><span class="glissiere"><input type="range" data-regle="${k}" min="-1" max="1" step=".1" value="${style[k]||0}" aria-label="${nom + ' des pectoraux'}"></span></label>`)}</div>
      <div class="bouts"><span>Moins</span><button data-a="avatarCentre">Centrer</button><span>Plus</span></div>`;
  } else if (q === 'abdos' || avatarProfil.includes(q)) {
    const [nom, gauche, droite]=REGLAGES[q];
    contenu=H`<label class="glissiere"><span class="crans" aria-hidden="true"><i></i><i></i><i></i></span>
      <input type="range" id="reglageCorps" min="-1" max="1" step=".1" value="${style[q]||0}" aria-label="${nom}"></label>
      <div class="bouts"><span>${gauche}</span><button data-a="avatarCentre">Centrer</button><span>${droite}</span></div>`;
  } else if (avatarObjets[q]) {
    const choix=avatarNom(q,style[q]) || (q==='lumiere'?'studio':'');
    const ton=avatarTissus.find(t=>t[0]===style.tissu)?.[2] || '#383739';
    contenu=H`<div class="avatarObjets" role="group" aria-label="${q==='lumiere'?'Éclairage':familles[famille].find(x=>x[0]===q)[1]}">${avatarObjets[q].map(([k,nom])=>{
      const c=['craie','clair'].includes(k)?'#e5e0dc':['accord','tissu'].includes(k)?ton:'#262326';
      return H`<button data-a="avatarObjet" data-v="${k}" aria-pressed="${String(choix===k)}" style="${'--choix:'+c}">${avatarDessin(q,k)}<span>${nom}</span></button>`;
    })}</div>`;
  } else {
    const palette=avatarPalette(q), valeur=style[q==='tenue'?'tissu':q]||'';
    const actif=palette.find(c=>c[0]===valeur)||palette[0];
    const coiffure=avatarCheveux().some(c=>c[0]===style.coiffure)?style.coiffure:'';
    const options=q==='tenue'?ligne(avatarCoupes,style.coupe||'','avatarCoupe','Coupe de la tenue'):
      q==='cheveux'?avatarTetes(!coiffure&&actif[0]==='0'?null:coiffure):
      H`<div class="avatarInfo">${actif[1]}</div>`;
    contenu=H`${options}
      <div class="teintes" role="group" aria-label="${q==='tenue'?'Couleur de la tenue':REGLAGES[q][0]}">${palette.map(([k,nom,c]) =>
      H`<button data-a="avatarCouleur" data-v="${k}" class="${actif[0]===k?'y':''}" aria-pressed="${String(actif[0]===k)}" aria-label="${nom}" title="${nom}"><i class="${c?'':'sans'}" style="${'--c:'+(c||'transparent')}"></i></button>`)}</div>`;
  }
  zone.dataset.q=q;
  zone.innerHTML=H`${sous}${contenu}`.s;
  const glisse=$('#reglageCorps');
  if(glisse)glisse.oninput=e=>avatarDeformer(+e.target.value);
  for(const r of zone.querySelectorAll('[data-regle]'))r.oninput=()=>avatarDeformer(+r.value,r.dataset.regle);
  const tetes=$('.avatarTetes'),choisie=tetes?.querySelector('[aria-pressed=true]');
  if(tetes){tetes.scrollLeft=a.defile??(choisie?choisie.offsetLeft-(tetes.clientWidth-choisie.clientWidth)/2:0);tetes.onscroll=()=>{a.defile=tetes.scrollLeft;};}
  for(const b of document.querySelectorAll('.avatarMenu button'))b.setAttribute('aria-pressed',String(b.dataset.v===famille));
  const avant=$('[data-a=avatarAvant]');
  avant.setAttribute('aria-pressed',String(!!a.avant));
  avant.textContent=a.avant?'Voir l’essai':'Voir avant';
  for(const b of zone.querySelectorAll('input,button'))b.disabled=!!a.avant && b.dataset.a!=='avatarZone';
  $('[data-a=finirCorps]').disabled=!!a.avant;
  $('.moncorps').dataset.lampe=avatarNom('lumiere',style.lumiere)||'studio';
  avatarOrientation();
}
function avatarOrientation() {
  const a = atelier, bouton = $('.avatarZoom');
  if (!bouton) return;
  bouton.hidden=a.reglage==='lumiere';
  for (const b of document.querySelectorAll('.avatarAngles button')) b.setAttribute('aria-pressed', b.dataset.v === a.angle);
  bouton.querySelector('span').textContent = a.zoom ? 'En pied' : 'Détail';
  bouton.setAttribute('aria-label', a.zoom ? 'Voir le corps entier' : 'Agrandir cette zone');
}
function avatarCadrer() {
  const a = atelier;
  const auto={baskets:.50,casque:.56,bracelet:0,barbe:.28,pecs:.62,abdos:.2,cheveux:avatarStyle(a).coiffure==='attachees'?1.15:.62};
  a.corps?.regarder(a.zoom && a.reglage!=='lumiere' ? a.reglage : 'entier', a.angle === 'libre' ? null : a.angle==='auto' ? auto[a.reglage] : avatarVues[a.angle]?.[1]);
  avatarOrientation();
}
actions.avatarAngle = v => { atelier.angle = v; avatarCadrer(); };
actions.avatarZoom = () => { atelier.zoom = !atelier.zoom; avatarCadrer(); };
function avatarChoisir(q,b) {
  const a=atelier;
  a.reglage=q;
  a.angle=avatarProfil.includes(q)?'profil':['baskets','barbe','casque','cheveux','pecs','abdos'].includes(q)?'auto':'face';
  a.zoom=!['tenue','lumiere'].includes(q);
  if(b)avatarRefaire(b);else avatarOptions();
  avatarAppliquer(false);
  avatarCadrer();
}
actions.avatarRubrique = q => avatarChoisir(q==='forme'?'ventre':q);
function avatarRefaire(b) {
  avatarOptions();
  const boutons = [...document.querySelectorAll('.avatarOptions [data-a]')];
  boutons.find(x => x.dataset.a === b.dataset.a && x.dataset.v === b.dataset.v)?.focus({ preventScroll: true });
}
actions.avatarZone = (q,b) => avatarChoisir(q,b);
actions.avatarObjet = (v,b) => { atelier.essai[atelier.reglage]=v; avatarAppliquer(false); avatarRefaire(b); };
actions.avatarCoupe = (v, b) => { atelier.essai.coupe = v; avatarAppliquer(false); avatarRefaire(b); };
actions.avatarCoiffure = (v, b) => {
  atelier.essai.coiffure = v;
  if (v !== 'bandeau' && atelier.essai.cheveux === '0') atelier.essai.cheveux = '';
  avatarAppliquer(false); avatarRefaire(b); if (atelier.zoom && atelier.angle !== 'libre') avatarCadrer();
};
actions.avatarCouleur = (v, b) => {
  const q = atelier.reglage;
  if (q === 'cheveux' && v === '0' && atelier.essai.coiffure !== 'bandeau') atelier.essai.coiffure = '';
  atelier.essai[q === 'tenue' ? 'tissu' : q] = v;
  avatarAppliquer(false); avatarRefaire(b);
};
// torse nu pendant qu'on règle ses pectoraux ou ses abdos : sous un maillot, on ne verrait rien changer
const avatarPeinture = (a, style) => couleursCorps(a.essai && ['pecs', 'abdos'].includes(a.reglage) ? { ...style, coupe: '' } : style);
function avatarAppliquer(former = true) {
  const a = atelier, style = avatarStyle(a);
  if (!a.corps?.forme) return;
  a.corps.peindre(avatarPeinture(a, style));
  if (former) a.corps.former({ ...mesuresAtelier(), allure: style });
}
let avatarImage = 0, avatarFin = 0;
function avatarStop() { cancelAnimationFrame(avatarImage); avatarImage = 0; clearTimeout(avatarFin); }
function avatarDeformer(v, quoi = atelier.reglage) {
  const a = atelier;
  if (a.avant) return;
  a.essai[quoi] = v;
  if (quoi === 'abdos' || quoi === 'pecbas') a.corps?.peindre(avatarPeinture(a, a.essai));   // un relief de la peau : la silhouette ne change pas
  if (quoi === 'abdos') return;
  const rendreForme = pas => {
    if (atelier === a && a.essai && !a.avant && a.corps?.forme) a.corps.former({ ...mesuresAtelier(), allure: a.essai }, false, pas);
  };
  clearTimeout(avatarFin); avatarFin = setTimeout(() => rendreForme(), 130);
  if (!avatarImage) avatarImage = requestAnimationFrame(() => { avatarImage = 0; rendreForme(3); });
}
actions.avatarCentre = () => { if (atelier.reglage !== 'pecs') { $('#reglageCorps').value = 0; return avatarDeformer(0); } for (const r of document.querySelectorAll('[data-regle]')) { r.value = 0; avatarDeformer(0, r.dataset.regle); } };
actions.avatarAvant = () => { avatarStop(); atelier.avant = !atelier.avant; avatarAppliquer(); avatarOptions(); };
function avatarFinEssai() {
  const a = atelier;
  avatarStop(); delete $('.moncorps').dataset.lampe; a.essai = null; a.avant = false; a.valeurs.allure = allure(); a.reglage = 'tenue'; a.zoom = false; a.angle = 'face'; a.defile = null; avatarAppliquer();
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
