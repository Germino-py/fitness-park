'use strict';
// Atelier local. L'essai reste distinct du style enregistré, y compris dans la story.
// 21 repères du plus clair au plus foncé. Les identifiants historiques 1…6
// restent inchangés. couleursCorps lit ces mêmes tableaux pour le bilan et la story.
const avatarSousTons = [['n','Neutre'],['c','Chaud'],['f','Froid']];
const avatarPeaux = (() => {
  const bases = ['fff1e5','fce5d2','f7dac3','f2d0b8','ecc4a8','e5b593','daaa86','cf9a70','c69069','bb845d',
    'b17a54','a8714a','9a6542','8c583a','7b4d33','70432f','623929','553324','472b21','38211b','281914'];
  const existantes = ['',3,5,7,11,14,17], liste=[];
  for(const [ton,nom] of avatarSousTons) for(let i=0;i<=100;i++) {
    const j=Math.min(19,Math.floor(i/5)), t=i/5-j, dose=ton==='n'?0:(ton==='c'?1:-1)*(.5+.5*Math.sin(i*Math.PI/100));
    const couleur=[0,1,2].map(k=>{
      const canal=j=>parseInt(bases[j].slice(2*k,2*k+2),16);
      const c=canal(j)*(1-t)+canal(j+1)*t+dose*[3,1,-10][k];
      return Math.max(0,Math.min(255,Math.round(c))).toString(16).padStart(2,'0');
    }).join('');
    liste.push(['s'+ton+i,nom+' '+(i+1),'#'+couleur]);
  }
  // Chargé après moncorps.js. On complète le nuancier sans réassigner la constante.
  PEAUX.push(...liste);
  function lire(id) {
    const m=/^s([ncf])(\d{1,3})$/.exec(id||'');
    return m ? [m[1],Math.min(100,+m[2])] : ['n', existantes[+id]*5 || 40];
  }
  return { lire, gamme:ton=>liste.slice(101*avatarSousTons.findIndex(x=>x[0]===ton)).slice(0,101) };
})();
CHEVEUX.push(['ebene','Ébène','#100e10'],['cafe','Café','#493228'],['chocolat','Chocolat','#724132'],
  ['cuivre','Cuivre','#ab582b'],['miel','Miel','#b3834d'],['sable','Sable','#e2c99e'],
  ['cendre','Cendré','#988373'],['platine','Platine','#e7e2db'],['bordeaux','Acajou','#682e41']);
function avatarCarnation(style) {
  const [ton,x]=avatarPeaux.lire(style.peau), l=avatarPeaux.gamme(ton);
  return H`<div class="avatarTons" role="group" aria-label="Sous-ton de peau">
    <button data-a="avatarTon" data-v="" aria-pressed="${String(!style.peau)}">Gris</button>
    ${avatarSousTons.map(([k,nom])=>H`<button data-a="avatarTon" data-v="${k}" aria-pressed="${String(!!style.peau&&k===ton)}">${nom}</button>`)}
  </div><label class="avatarNuancier" style="${'--plage:linear-gradient(to right,'+l.filter((_,i)=>!(i%5)).map(p=>p[2]).join(',')+');--teinte:'+l[x][2]}">
    <input type="range" min="0" max="100" step="1" value="${x}" aria-label="Teinte de peau" aria-valuetext="${l[x][1]}">
  </label>`;
}
actions.avatarTon = (v,b) => {
  const a=atelier,[,x]=avatarPeaux.lire(a.essai.peau);
  a.essai.peau=v?'s'+v+(a.essai.peau?x:a.nuance??40):'';
  a.nuance=x;
  avatarAppliquer(false); avatarRefaire(b);
};
const avatarTissus = [
  ['', 'Graphite', '#303035'], ['braise', 'Braise', '#f77532'], ['craie', 'Craie', '#e9e4dc'],
  ['sauge', 'Sauge', '#819987'], ['lagon', 'Lagon', '#2c838b'], ['nuit', 'Bleu nuit', '#445586'], ['prune', 'Prune', '#975775'],
  ['encre','Encre','#171820'],['denim','Indigo','#243957'],['cobalt','Cobalt','#306ce5'],['glace','Glacier','#80bccb'],
  ['foret','Forêt','#135643'],['olive','Olive','#646342'],['menthe','Menthe','#99d4b7'],['vanille','Vanille','#efd99e'],
  ['sable','Sable','#c7aa8e'],['argile','Argile','#bd6041'],['rouille','Rouille','#8f341f'],['grenat','Grenat','#681831'],
  ['rose','Rose','#ed9ba3'],['lilas','Lilas','#b398e4'],['iris','Iris','#5e3a9a']
];
const avatarHauts = () => [
  ...(sexe()==='f'?[['sport','Brassière'],['long','Haut long']]:[['','Torse nu']]),
  ['ajuste','T-shirt ajusté'],['ample','Oversize'],['debardeur','Débardeur'],['echancre','Échancré'],['sweat','Sweat']
];
const avatarBas = [['court','Short court'],['bermuda','Short long'],['jogging','Jogging'],['legging','Legging']];
// On retrouve aussi les trois anciennes combinaisons originale, débardeur et longue.
function avatarSeparables(a) {
  const hauts=avatarHauts();
  const ancien=a.coupe==='longue'||a.coupe==='debardeur';
  const haut=hauts.find(t=>t[0]===a.haut)?.[0]??(ancien?'debardeur':hauts[0][0]);
  const bas=avatarBas.find(t=>t[0]===a.bas)?.[0]??(a.coupe==='longue'?'legging':'court');
  return {haut,bas};
}
const avatarCheveux = () => [
  ...(sexe() === 'f' ? [['', 'Attachés']] : [['', 'Court'], ['fondu', 'Dégradé']]),
  ['boucles', 'Boucles'], ['afro', 'Afro'], ['tresses', 'Tresses plaquées'], ['longues', 'Tresses longues'],
  ['courtes', 'Locks courtes'], ['locks', 'Locks longues'], ['attachees', 'Locks attachées'], ['chignon', 'Chignon'], ['bandeau', 'Bandeau'],
  ['twists', 'Twists'], ['vanilles', 'Vanilles'], ['nattes', 'Nattes arrière'], ['taper', 'Dégradé bouclé'], ['waves', 'Waves'], ['carre', 'Carré'], ['lisses', 'Longs lisses'], ['haute', 'Queue haute'], ['bas', 'Chignon bas']
];
// La planche des coupes (img/corps/coupes-*.webp) : les mêmes têtes que dans la 3D, dans cet ordre. Refaite par outils/corps/coupes.js.
const avatarPlanche = { h: ['', 'fondu', 'boucles', 'afro', 'tresses', 'longues', 'courtes', 'locks', 'attachees', 'chignon', 'bandeau', 'twists', 'vanilles', 'nattes', 'taper', 'waves', 'carre', 'lisses', 'haute', 'bas'], f: ['', 'boucles', 'afro', 'tresses', 'longues', 'courtes', 'locks', 'attachees', 'chignon', 'bandeau', 'twists', 'vanilles', 'nattes', 'taper', 'waves', 'carre', 'lisses', 'haute', 'bas'] };
/* Le haut, le milieu et le bas des pectoraux se règlent à part (demande de HMG du 01/01/2027). Pour une femme, seulement le haut : plus bas, ce ne serait plus un muscle, et un membre peut avoir 16 ans. */
const avatarPecs = () => [['pechaut', 'Haut'], ...sexe() === 'h' ? [['pecmilieu', 'Milieu'], ['pecbas', 'Bas']] : []];
const avatarVues = { face: ['Face', 0], profil: ['Profil', Math.PI / 2], arriere: ['Dos', Math.PI] };
const avatarParties = { tenue: 'Tenue', bracelet:'Sport', cheveux: 'Tête', peau: 'Corps', lumiere: 'Lumière' };
const avatarProfil = ['ventre', 'fesses', 'dos'];
const avatarFamilles = () => ({
  tenue: [['tenue','Hauts'],['bas','Bas'],['baskets','Baskets']],
  bracelet: [['bracelet','Poignets'],['gants','Gants'],['sangles','Sangles'],['ceinture','Ceinture']],
  cheveux: [['cheveux','Coupes'],...sexe() === 'h' ? [['barbe','Barbe']] : [],['coiffe','Coiffe'],['casque','Audio'],['lunettes','Lunettes']],
  peau: [['peau','Peau'],['pecs','Pectoraux'],['abdos','Abdos'],...avatarProfil.map(k=>[k,REGLAGES[k][0]])],
  lumiere: []
});
const avatarObjets = {
  baskets: [['','Pieds nus'],['craie','Blanc'],['noir','Noir'],['accord','Assorties'],['piste','Course'],['montante','Montantes'],['levee','Force']],
  bracelet: [['','Aucun'],['montre','Montre'],['bande','Bandes'],['tissu','Assorties'],['perles','Perles']],
  gants: [['','Aucun'],['noir','Noirs'],['accord','Assortis']],
  sangles: [['','Aucune'],['noir','Noires'],['accord','Assorties']],
  ceinture: [['','Aucune'],['cuir','Cuir brun'],['sable','Sable']],
  casque: [['','Aucun'],['noir','Noir'],['clair','Blanc'],['accord','Assorti'],['studio','Studio'],['sport','Écouteurs']],
  coiffe: [['','Aucune'],['casquette','Casquette'],['bonnet','Bonnet'],['ruban','Bandeau']],
  lunettes: [['','Aucune'],['vue','Rondes'],['soleil','Sport']],
  barbe: [['','Rasé'],['courte','3 jours'],['pleine','Pleine'],['bouc','Bouc']],
  lumiere: [['studio','Studio'],['ambre','Ambre'],['polaire','Glacier'],['nuit','Néon']]
};
const avatarNom = (q,v) => avatarObjets[q].find(r=>r[0]===v)?.[0] || '';
function avatarVetement(a) {
  const {haut,bas}=avatarSeparables(a);
  const pantalon=avatarTissus.find(t => t[0]===(a.tissuBas??a.tissu))||avatarTissus[0];
  const teinte = avatarTissus.find(t => t[0] === a.tissu) || avatarTissus[0];
  const homme = sexe() === 'h';
  const coiffure = Coiffures.NUMERO[a.coiffure] ?? ['', homme ? 'fondu' : null, 'bandeau', null, 'chignon'].indexOf(a.coiffure || '');
  const barbe = homme ? avatarObjets.barbe.findIndex(c=>c[0]===a.barbe) : 0;
  // Les cheveux rentrent sous une coiffe couvrante. Leur sélection est
  // conservée et revient aussitôt qu'on retire la casquette ou le bonnet.
  const coiffe=avatarNom('coiffe',a.coiffe);
  const rentres=coiffe && (coiffe!=='ruban' || [2,3,7,10,11,12,16,17].includes(coiffure));
  return { coiffe, lunettes:avatarNom('lunettes',a.lunettes), coiffure: rentres?20:Math.max(0,coiffure), tissu: enLumiere(teinte[2]), haut,bas,
    pantalon: enLumiere(pantalon[2]).map(x=>a.tissuBas==null||a.basAssombri?x*.27:x),
    coupe: !haut?0:haut==='sport'?1:haut==='ample'?4:haut==='sweat'?5:2,
    barbe: Math.max(0,barbe), baskets: avatarNom('baskets',a.baskets), bracelet: avatarNom('bracelet',a.bracelet),
    gants:avatarNom('gants',a.gants), sangles:avatarNom('sangles',a.sangles), ceinture:avatarNom('ceinture',a.ceinture),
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
    <div class="avatarActions"><button class="btn s" data-a="avatarAvant" aria-pressed="false">Voir avant</button><button class="btn" data-a="finirCorps">Sauvegarder</button></div>`.s;
  avatarOptions();
}
function avatarPalette(q) {
  return q === 'tenue'||q === 'bas' ? avatarTissus : q === 'peau' ? PEAUX : CHEVEUX.filter(c => c[2] || sexe() === 'h');
}
// Planches de photos WebGL de l'avatar, calculées une fois à la préparation.
// Aucun second contexte, aucune mesure et aucun portrait envoyés par le téléphone.
const avatarRayons = () => ({tenue:avatarHauts(),bas:avatarBas,...avatarObjets});
function avatarVitrine(q,choix,nom) {
  const m=sexe(), coupe=q==='cheveux',l=coupe?avatarCheveux():avatarRayons()[q];
  const action=coupe?'avatarCoiffure':q==='tenue'||q==='bas'?'avatarCoupe':'avatarObjet';
  const ordre=Object.entries(avatarRayons()).flatMap(([cat,items])=>items.map(([v])=>cat+'/'+v));
  const w=coupe?avatarPlanche[m].length:7,h=coupe?1:Math.ceil(ordre.length/w);
  const lien=coupe?'img/corps/coupes-'+m+'.webp?v=2':'img/corps/vestiaire-'+m+'.webp?v=5';
  return H`<div class="avatarRail" data-n="${l.length}">
    <button data-a="avatarDefiler" data-v="-1" aria-label="Choix précédents">${ico('retour')}</button>
    <div class="avatarTetes" role="group" aria-label="${nom}">${l.map(([k,t])=>{
      const i=coupe?avatarPlanche[m].indexOf(k):ordre.indexOf(q+'/'+k);
      return H`<button data-a="${action}" data-v="${k}" aria-pressed="${String(choix===k)}">
        <i style="${'background-image:url('+lien+');background-size:'+w*100+'% '+h*100+'%;background-position:'+100*(i%w)/(w-1)+'% '+100*Math.floor(i/w)/Math.max(h-1,1)+'%'}"></i><span>${t}</span>
      </button>`;
    })}</div>
    <button data-a="avatarDefiler" data-v="1" aria-label="Choix suivants">${ico('fleche')}</button>
  </div>`;
}
actions.avatarDefiler = (v,b) => {
  const l=b.parentElement.querySelector('.avatarTetes,.teintes'), pas=l.children[1].offsetLeft-l.children[0].offsetLeft;
  const max=l.scrollWidth-l.clientWidth;
  const x=v==='1'&&l.scrollLeft>=max-1?0:v==='-1'&&l.scrollLeft<1?max:l.scrollLeft+Number(v)*Math.round(l.clientWidth/pas)*pas;
  l.scrollTo({left:x,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
};
function avatarOptions() {
  const a=atelier, q=a.reglage, zone=$('.avatarOptions'), style=avatarStyle(a);
  if (!zone) return;
  const familles=avatarFamilles(), famille=Object.keys(familles).find(k=>familles[k].some(x=>x[0]===q)) || 'lumiere';
  const ligne = (l, actif, action, titre) => H`<div class="avatarLigne" role="group" aria-label="${titre}">${l.map(([k,t]) =>
    H`<button data-a="${action}" data-v="${k}" aria-pressed="${String(actif===k)}">${t}</button>`)}</div>`;
  const sous = familles[famille].length ? ligne(familles[famille],q,'avatarZone','Catégorie') : '';
  let contenu;
  if (q === 'peau') contenu=avatarCarnation(style);
  else if (q === 'pecs') {
    contenu=H`<div class="avatarTrois">${avatarPecs().map(([k,nom]) => H`<label><b>${nom}</b><span class="glissiere"><input type="range" data-regle="${k}" min="-1" max="1" step=".1" value="${style[k]||0}" aria-label="${nom + ' des pectoraux'}"></span></label>`)}</div>
      <div class="bouts"><span>Moins</span><button data-a="avatarCentre">Centrer</button><span>Plus</span></div>`;
  } else if (q === 'abdos' || avatarProfil.includes(q)) {
    const [nom, gauche, droite]=REGLAGES[q];
    contenu=H`<label class="glissiere"><span class="crans" aria-hidden="true"><i></i><i></i><i></i></span>
      <input type="range" id="reglageCorps" min="-1" max="1" step=".1" value="${style[q]||0}" aria-label="${nom}"></label>
      <div class="bouts"><span>${gauche}</span><button data-a="avatarCentre">Centrer</button><span>${droite}</span></div>`;
  } else if (avatarObjets[q]) {
    const choix=avatarNom(q,style[q]) || (q==='lumiere'?'studio':'');
    contenu=avatarVitrine(q,choix,q==='lumiere'?'Éclairage':familles[famille].find(x=>x[0]===q)[1]);
  } else {
    const palette=avatarPalette(q), valeur=(q==='bas'?style.tissuBas??style.tissu:style[q==='tenue'?'tissu':q])||'';
    const actif=palette.find(c=>c[0]===valeur)||palette[0];
    const coiffure=avatarCheveux().some(c=>c[0]===style.coiffure)?style.coiffure:'';
    const options=q==='cheveux' ? avatarVitrine(q,!coiffure&&actif[0]==='0'?null:coiffure,'Coiffure')
      : avatarVitrine(q,avatarSeparables(style)[q==='bas'?'bas':'haut'],q==='bas'?'Bas':'Hauts');
    contenu=H`${options}
      <div class="avatarCouleurs">
      <button data-a="avatarDefiler" data-v="-1" aria-label="Couleurs précédentes">${ico('retour')}</button>
      <div class="teintes" role="group" aria-label="${q==='tenue'?'Couleur du haut':q==='bas'?'Couleur du bas':REGLAGES[q][0]}">${palette.map(([k,nom,c]) =>
      H`<button data-a="avatarCouleur" data-v="${k}" class="${actif[0]===k?'y':''}" aria-pressed="${String(actif[0]===k)}" aria-label="${nom}" title="${nom}"><i class="${c?'':'sans'}" style="${'--c:'+(c||'transparent')}"></i></button>`)}</div>
      <button data-a="avatarDefiler" data-v="1" aria-label="Couleurs suivantes">${ico('fleche')}</button></div>`;
  }
  const memoire=zone.dataset.q===q ? [...zone.querySelectorAll('.teintes,.avatarTetes,.avatarLigne')].map(e=>e.scrollLeft) : [];
  zone.dataset.q=q;
  zone.innerHTML=H`${sous}${contenu}`.s;
  const grain=zone.querySelector('.avatarNuancier input');
  if(grain)grain.oninput=()=>{
    if(a.avant)return;
    const [ton]=avatarPeaux.lire(a.essai.peau),[id,nom,c]=avatarPeaux.gamme(ton)[+grain.value];
    grain.setAttribute('aria-valuetext',nom);
    grain.parentElement.style.setProperty('--teinte',c);
    for(const b of zone.querySelectorAll('[data-a=avatarTon]'))b.setAttribute('aria-pressed',String(b.dataset.v===ton));
    a.essai.peau=id;avatarAppliquer(false);
  };
  const glisse=$('#reglageCorps');
  if(glisse)glisse.oninput=e=>avatarDeformer(+e.target.value);
  for(const r of zone.querySelectorAll('[data-regle]'))r.oninput=()=>avatarDeformer(+r.value,r.dataset.regle);
  let index=0;
  for(const rail of zone.querySelectorAll('.teintes,.avatarTetes,.avatarLigne')) {
    const choix=rail.querySelector('[aria-pressed=true]');
    rail.scrollLeft=memoire[index++]??(choix?choix.offsetLeft-(rail.clientWidth-choix.clientWidth)/2:0);
  }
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
  const auto={baskets:.50,casque:1.04,coiffe:.53,lunettes:.30,bracelet:-.63,gants:-.74,sangles:-.65,ceinture:.26,barbe:.28,pecs:.62,abdos:.2,cheveux:['attachees','nattes','haute','bas'].includes(avatarStyle(a).coiffure)?1.48:.62};
  a.corps?.regarder(a.zoom && a.reglage!=='lumiere' ? a.reglage : 'entier', a.angle === 'libre' ? null : a.angle==='auto' ? auto[a.reglage] : avatarVues[a.angle]?.[1]);
  avatarOrientation();
}
actions.avatarAngle = v => { atelier.angle = v; avatarCadrer(); };
actions.avatarZoom = () => { atelier.zoom = !atelier.zoom; avatarCadrer(); };
function avatarChoisir(q,b) {
  const a=atelier;
  a.reglage=q;
  a.angle=avatarProfil.includes(q)?'profil':['baskets','bracelet','gants','sangles','ceinture','coiffe','lunettes','barbe','casque','cheveux','pecs','abdos'].includes(q)?'auto':'face';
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
// Le reflet suit la rotation du modèle, sans seconde vue 3D.
const avatarPassage = (() => {
  let depart, rotation;
  function annuler() {
    depart = null;
    rotation?.(); rotation = null;
  }
  document.addEventListener('pointerdown', annuler, { capture: true, passive: true });
  mouvementReduit.addEventListener?.('change', annuler);
  window.addEventListener('pagehide', annuler);
  function balayer(toile, corps, angle) {
    if (!toile || !corps?.forme || mouvementReduit.matches || document.hidden) return;
    const rideau = document.createElement('i');
    rideau.className = 'avatarRayon';
    rideau.setAttribute('aria-hidden', 'true');
    const bande = document.createElement('i');
    rideau.append(bande); toile.append(rideau);
    const a = Eclat.jouer(bande, [
      { opacity: 0, transform: 'translateX(-70%) skewX(-17deg)' },
      { opacity: 1, offset: .36 },
      { opacity: 0, transform: 'translateX(70%) skewX(-17deg)' }
    ], 670, 0, 'cubic-bezier(.36,0,.24,1)');
    if (!a) return rideau.remove();
    rotation?.();
    const stop = corps.pivoter(angle, 670);
    rotation = stop;
    const finir = () => {
      rideau.remove();
      if (rotation === stop) { stop?.(); rotation = null; }
    };
    a.finished.then(finir, finir);
  }
  function essayer(b) {
    const a = atelier;
    if (b.getAttribute('aria-pressed') === 'true') return;
    balayer(a.toile?.parentElement, a.corps, a.zoom ? .42 : .94);
  }
  function partir(a) {
    if (mouvementReduit.matches || !a.toile?.isConnected) return;
    depart = { r: a.toile.getBoundingClientRect(), instant: performance.now() };
  }
  function origine() {
    return depart && !mouvementReduit.matches && performance.now() - depart.instant < 1200 ? depart : null;
  }
  function arriver(cv, corps, trajet) {
    if (!trajet || origine() !== trajet || !cv.isConnected) return;
    depart = null;
    const { r } = trajet, toile = cv.parentElement;
    toile.closest('.labo')?.classList.remove('entre');
    const s = toile.getBoundingClientRect();
    if (!r.height || !s.height) return;
    const x = r.left - s.left + (r.width - s.width) / 2;
    const y = r.top - s.top + (r.height - s.height) / 2;
    const k = Math.min(1.48, Math.max(.68, r.height / s.height));
    Eclat.jouer(cv, [
      { transform: `translate(${x}px,${y}px) scale(${k})`, opacity: .6 },
      { transform: 'scale(1.06)', opacity: 1, offset: .66 },
      { transform: 'none', opacity: 1 }
    ], 790);
    balayer(toile, corps, 1.24);
  }
  return { essayer, partir, origine, arriver };
})();

actions.avatarObjet = (v,b) => {
  atelier.essai[atelier.reglage] = v;
  avatarAppliquer(false);
  if (atelier.reglage !== 'lumiere') avatarPassage.essayer(b);
  avatarRefaire(b);
};
actions.avatarCoupe = (v, b) => {
  atelier.essai[atelier.reglage === 'bas' ? 'bas' : 'haut'] = v;
  avatarAppliquer(false); avatarPassage.essayer(b); avatarRefaire(b);
};
actions.avatarCoiffure = (v, b) => {
  atelier.essai.coiffure = v;
  atelier.essai.coiffe = '';
  if (v !== 'bandeau' && atelier.essai.cheveux === '0') atelier.essai.cheveux = '';
  avatarAppliquer(false); avatarRefaire(b); if (atelier.zoom && atelier.angle !== 'libre') avatarCadrer();
};
actions.avatarCouleur = (v, b) => {
  const q = atelier.reglage;
  if (q === 'cheveux' && v === '0' && atelier.essai.coiffure !== 'bandeau') atelier.essai.coiffure = '';
  if(q==='tenue'&&atelier.essai.tissuBas==null) {
    atelier.essai.tissuBas=atelier.essai.tissu||'';
    atelier.essai.basAssombri=true;
  }
  if(q==='bas')delete atelier.essai.basAssombri;
  atelier.essai[q==='tenue'?'tissu':q==='bas'?'tissuBas':q]=v;
  avatarAppliquer(false); avatarPassage.essayer(b); avatarRefaire(b);
};
// torse nu pendant qu'on règle ses pectoraux ou ses abdos : sous un maillot, on ne verrait rien changer
const avatarPeinture = (a, style) => couleursCorps(a.essai && ['pecs', 'abdos'].includes(a.reglage) ? { ...style, coupe: '', haut: sexe()==='f'?'sport':'' } : style);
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
  avatarPassage.partir(a);
  actions.fermerCorps(); confirmerAvatar();
};
