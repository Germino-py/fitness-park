'use strict';
// Studio d'inscription. Les images animées et leurs poses fixes sont celles des séances.
// On garde la pose tant que l'animation n'est pas chargée, y compris hors connexion.
document.addEventListener('load', e => {
  if (e.target.matches?.('.studioActeur img+img,.studioDuo img+img')) e.target.classList.add('charge');
}, true);
const DUO = 'img/entree/duo';
// L'ouverture choisie par HMG : le H en métal arrive de biais, un éclat tourne
// entre ses moitiés, elles se referment, un reflet passe et le nom se pose.
// Le relief vient de copies du tracé, rangées l'une derrière l'autre.
const TITRE_H = 'M38 900V41H209V348H290V41H461V900H290V510H209V900ZM537 900V41H799L871 565L943 41H1207V900H1050V281L951 900H797L692 281V900ZM1460 908Q1276 908 1276 644V274Q1276 33 1487 33Q1574 33 1621 68Q1667 103 1685 170Q1702 236 1702 333H1534V256Q1534 229 1527 210Q1519 191 1495 191Q1465 191 1456 211Q1446 231 1446 255V671Q1446 706 1455 728Q1464 750 1491 750Q1518 750 1527 728Q1536 706 1536 671V548H1490V400H1700V900H1631L1602 828Q1557 908 1460 908ZM2002 900V41H2346V208H2175V345H2337V510H2175V900ZM2394 900V41H2560V900ZM2702 900V206H2600V41H2976V206H2874V900ZM3023 900V41H3200L3279 452V41H3445V900H3277L3191 470V900ZM3521 900V41H3865V207H3696V374H3858V536H3696V733H3876V900ZM4137 908Q4020 908 3968 849Q3916 791 3916 663V579H4085V686Q4085 716 4094 733Q4104 750 4126 750Q4149 750 4158 736Q4167 722 4167 691Q4167 651 4160 625Q4152 598 4133 574Q4113 550 4079 518L4002 444Q3916 363 3916 258Q3916 148 3967 90Q4018 33 4114 33Q4232 33 4282 96Q4332 159 4332 287H4157V228Q4157 211 4147 201Q4137 191 4120 191Q4099 191 4090 202Q4080 214 4080 232Q4080 250 4090 271Q4100 292 4128 319L4228 415Q4257 443 4282 474Q4307 506 4322 548Q4337 589 4337 650Q4337 771 4293 839Q4248 908 4137 908ZM4599 908Q4481 908 4429 849Q4377 791 4377 663V579H4547V686Q4547 716 4556 733Q4565 750 4587 750Q4611 750 4620 736Q4629 722 4629 691Q4629 651 4621 625Q4613 598 4594 574Q4575 550 4541 518L4463 444Q4377 363 4377 258Q4377 148 4428 90Q4479 33 4576 33Q4694 33 4743 96Q4793 159 4793 287H4618V228Q4618 211 4608 201Q4598 191 4581 191Q4561 191 4551 202Q4542 214 4542 232Q4542 250 4551 271Q4561 292 4590 319L4689 415Q4719 443 4744 474Q4769 506 4784 548Q4799 589 4799 650Q4799 771 4754 839Q4709 908 4599 908Z';   // « HMG FITNESS » en Anton, tracé une fois pour toutes
const BRAISES_H = 'M165 174l2 8M274 116l2 15M109 58l-8 13M35 266l-8 7M289 146l-2 16M299 426l-5 7M285 156l8 9M276 140l4 8M297 604l-7 8M280 84l-5 14M348 564l7 14M299 484l6 10M92 269l-6 15M253 371l6 16M37 140l4 19M175 175l8 7M342 99l7 18M179 628l9 8M47 296l3 7M374 337l6 18M197 375l-9 12M86 139l2 10M393 314l-5 13M200 528l-4 14M205 582l4 20M220 583l8 12';
const studioTranches = (id, n) => Array.from({ length: n }, (_, i) => H`<svg viewBox="130 175 994 904" class="${i === n - 1 ? 'faceH' : 'trancheH'}" style="--p:${n - 1 - i}"><use href="#${id}"/>${i === n - 1 ? H`<g clip-path="url(#${id}C)"><rect class="refletH" x="-420" y="100" width="330" height="1100" fill="url(#orH)"/></g>` : ''}</svg>`);
const studioOuverture = () => fige ? '' : H`<span class="studioAmorce" aria-hidden="true">
  <svg class="tracesH"><defs>
    <path id="demiH" d="${moitie}"/><path id="demiH2" d="${moitie}" transform="rotate(180 627 627)"/>
    <path id="eclatH" d="M742 505L528 640L622 640L512 749L726 614L632 614Z"/><path id="titreH" d="${TITRE_H}"/>
    <clipPath id="demiHC"><use href="#demiH"/></clipPath><clipPath id="demiH2C"><use href="#demiH2"/></clipPath><clipPath id="eclatHC"><use href="#eclatH"/></clipPath>
    <linearGradient id="metalH" gradientUnits="userSpaceOnUse" x1="560" y1="270" x2="690" y2="985"><stop class="m1"/><stop offset=".5" class="m2"/><stop offset="1" class="m3"/></linearGradient>
    <linearGradient id="metalH2" href="#metalH" gradientTransform="rotate(180 627 627)"/><linearGradient id="areteH" gradientUnits="userSpaceOnUse" x1="222" y1="282" x2="1032" y2="972"><stop class="a1"/><stop offset=".3" class="a2"/><stop offset=".55" class="a1"/><stop offset=".8" class="a2"/><stop offset="1" class="a1"/></linearGradient>
    <linearGradient id="orH"><stop class="o0"/><stop offset=".5" class="o1"/><stop offset="1" class="o0"/></linearGradient>
  </defs></svg>
  <svg class="murH" viewBox="0 0 9000 9600" preserveAspectRatio="xMidYMid slice">${[0, 1, 2, 3, 4, 5, 6, 7].map(y => [0, 1].map(x => H`<use href="#titreH" x="${x * 5100 - (y % 2 ? 2300 : 300)}" y="${y * 1180}"/>`))}</svg>
  <svg class="braisesH" viewBox="0 0 400 660" preserveAspectRatio="xMidYMid slice"><path d="${BRAISES_H}"/></svg>
  <span class="plateauH"><span class="volumeH">
    <span class="demiG">${studioTranches('demiH', 8)}</span><span class="demiD">${studioTranches('demiH2', 8)}</span><span class="eclatT">${studioTranches('eclatH', 4)}</span>
  </span></span>
  <svg class="nomH" viewBox="0 0 4818 1000"><use href="#titreH"/></svg><i class="traitH"></i>
</span>`;
const duo = () => H`${studioOuverture()}<span class="studioDuo"><img src="${DUO}-mini.webp?v=1" alt="">${fige ? '' : H`<img src="${DUO}.webp?v=1" alt="">`}</span>`;
const POSES = { debut: 'laterales', reprise: 'fente', mois: 'epaules', an: 'squat' };
const studioModele = () => Api.lire('modele') || 'h';
const studioGeste = (k, m = studioModele(), actif = true) => H`<span class="studioActeur" data-k="${k}" aria-hidden="true">
  <img src="${EXOS.image(k, m, 'mini')}" alt="">${actif && !fige ? H`<img src="${EXOS.image(k, m)}" alt="">` : ''}
</span>`;
const studioScene = (k, fond = '', m = studioModele()) => H`<div class="studioScene" aria-hidden="true">
  ${fond || fondH()}<i class="studioFaisceau"></i><i class="studioSol"></i><i class="studioEcho"></i>${studioGeste(k, m)}
</div>`;

// La lumière se pose sous le point de contact puis revient aux pieds du modèle.
// Les commandes restent à leur place, y compris pendant un glissement.
function studioImpulsion(scene, x, y) {
  if (!scene || fige || mouvementReduit.matches) return;
  const r = scene.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const dx = Math.max(-.45, Math.min(.45, (x - r.left) / r.width - .5));
  const dy = Math.max(-.4, Math.min(.4, (y - r.top) / r.height - .5));
  const sol = scene.querySelector('.studioSol');
  const rayon = scene.querySelector('.studioFaisceau');
  rayon.style.transform = `skewX(${-dx * 28}deg)`;
  Eclat.jouer(rayon, [
    { opacity: 0, transform: `translateX(${dx * 92}%) scaleX(.12)` },
    { opacity: 1, transform: `skewX(${-dx * 55}deg) scaleX(1.3)`, offset: .36 },
    { opacity: .38, transform: rayon.style.transform }
  ], 720);
  Eclat.jouer(sol, [
    { transform: `translateX(${-50 + dx * 54}%) scale(.48)`, opacity: .44 },
    { transform: 'translateX(-50%) scale(1.22)', opacity: 1, offset: .54 },
    { transform: 'translateX(-50%)' }
  ], 540);
  Eclat.jouer(scene.querySelector('.studioEcho'), [
    { opacity: 1, transform: `translate(${-50 + dx * 80}%,50%) scale(.16)` },
    { opacity: 0, transform: 'translate(-50%,50%) scale(1.65)' }
  ], 670);
  Eclat.jouer(scene.querySelector('.studioActeur'), [
    { transform: `translate(${dx * 14}%,${dy * 10}%) scale(.84)`, opacity: .38 },
    { transform: 'scale(1.045)', opacity: 1, offset: .62 }, { transform: 'none' }
  ], 510);
}
// Le chemin du clic garde le bouton d'origine même si la liste a été reconstruite.
document.addEventListener('click', e => {
  const b = e.composedPath().find(el => el.dataset?.a);
  if (!b || !['cible','repondre','jour','rythme','fois'].includes(b.dataset.a)) return;
  const scene = $('.studioAccueil>.studioScene');
  if (!scene) return;
  const r = b.getBoundingClientRect();
  studioImpulsion(scene, e.detail ? e.clientX : r.left + r.width / 2, e.detail ? e.clientY : r.bottom);
});
document.addEventListener('change', e => {
  if (e.target.id === 'accord') studioImpulsion($('.studioAccueil>.studioScene'), e.target.getBoundingClientRect().left, innerHeight);
});

function studioRemplacer(k, m) {
  const ancien = $('.studioScene .studioActeur');
  if (!ancien || ancien.dataset.k === k && ancien.lastElementChild.src.endsWith(EXOS.image(k, m, fige ? 'mini' : undefined))) return;
  ancien.outerHTML = studioGeste(k, m).s;
}

// Une personne au centre, même avant le premier choix. La deuxième réponse ne change pas le groupe.
const studioButs = { muscle: ['curl', 'h', 'haltere'], gras: ['velo', 'f', 'coeur'], force: ['squat', 'f', 'eclair'] };
const studioBut = () => studioButs[Api.lire('cible')] || ['couche', 'h'];
const sceneBut = () => { const [k, m] = studioBut(); return studioScene(k, fondH(), m); };
function studioMotBut() {
  const un = Api.lire('cible'), deux = un && aussi(un);
  return deux ? 'En plus, ' + EN_PLUS[deux].toLowerCase() : 'Choisis-en un ou deux. Le premier détermine ton groupe.';
}
function placerButs() {
  if (!$('.studioObjectifs')) return;
  const [k, m] = studioBut(); studioRemplacer(k, m);
  $('.studioAccueil .titre p').textContent = studioMotBut();
}
function cartesCible() {
  const un = Api.lire('cible'), deux = un && aussi(un);
  return H`<div class="studioObjectifs" role="group" aria-label="Tes objectifs">${Object.entries(CIBLES).map(([v, [t]]) => {
    const n = v === un ? 1 : v === deux ? 2 : 0;
    return H`<button type="button" role="checkbox" data-a="cible" data-v="${v}" class="${n ? 'y' : ''}" aria-checked="${String(!!n)}">
      ${ico(studioButs[v][2])}<b>${t}</b>${deux && n ? H`<small>${n === 1 ? 'Principal' : 'En plus'}</small>` : ''}
      <i aria-hidden="true">${n ? deux ? n : ico('coche') : ico('plus')}</i></button>`;
  })}</div>`;
}

// Une scène façon pub de foot (demande de HMG du 02/01/2027) : lui jongle avec un haltère, elle n'est pas impressionnée.
// La personne choisie vient au premier plan, pas contente. Images : outils/pub/pub.py.
const PUB = 'img/entree/pub-', PUB_V = '?v=1', studioClips = {};
const studioPubImage = (k, anime) => `${PUB}${k}${anime ? '' : '-mini'}.webp${PUB_V}`;
// Un choix se rejoue depuis le début : il lui faut une adresse neuve, sinon le navigateur reste sur la dernière image.
const studioClip = m => studioClips[m] ||= fetch(studioPubImage(m, true)).then(r => r.ok ? r.blob() : Promise.reject()).catch(() => { delete studioClips[m]; });
function studioModeles(y) {
  if (!fige) { studioClip('h'); studioClip('f'); }
  return H`<div class="studioModeles" data-un="${y || ''}" role="radiogroup" aria-label="Modèle des exercices">
    <span class="studioPub" aria-hidden="true"><i class="studioRai"></i><i class="studioSol"></i><i class="studioOnde"></i><i class="studioOnde"></i>
      <span class="studioActeur"><img src="${studioPubImage(y || 'b')}" alt="">${y || fige ? '' : H`<img src="${studioPubImage('b', true)}" alt="">`}</span></span>
    ${[['h', 'Homme'], ['f', 'Femme']].map(([m, nom]) =>
    H`<button type="button" role="radio" data-a="repondre" data-v="${m}" class="${m === y ? 'y' : ''}" aria-checked="${String(m === y)}"><b>${nom}${ico('coche')}</b></button>`)}</div>`;
}
async function studioChoisirModele(v) {
  const scene = $('.studioModeles'), a = scene.querySelector('.studioActeur');
  if (scene.dataset.un === v) return;
  const change = !!scene.dataset.un; scene.dataset.un = v;
  const clip = !fige && await Promise.race([studioClip(v), new Promise(r => setTimeout(r, 700))]);
  if (scene.dataset.un !== v || !scene.isConnected) return;   // l'autre a été touché entre-temps
  const im = new Image(); im.alt = ''; im.src = clip ? URL.createObjectURL(clip) : studioPubImage(v);
  await im.decode().catch(() => {});
  if (scene.dataset.un !== v) return;
  a.replaceChildren(im); if (clip) setTimeout(() => URL.revokeObjectURL(im.src), 4000);
  if (change && !fige) a.animate?.([{ opacity: .45 }, { opacity: 1 }], { duration: 240 });
  studioAvancer(scene, clip ? 1250 : 0);
}
// Le sol répond quand la personne choisie s'arrête devant toi.
function studioAvancer(scene, attente) {
  if (fige || !scene.animate) return;
  scene.querySelector('.studioRai').animate([{ opacity: 0, transform: 'translateX(-50%) scaleX(.3)' }, { opacity: .85, transform: 'translateX(-50%) scaleX(1.15)', offset: .5 }, { opacity: .22, transform: 'translateX(-50%)' }], { duration: 900, delay: attente, easing: 'ease-out' });
  scene.querySelectorAll('.studioOnde').forEach((o, i) => o.animate([{ opacity: 1, transform: 'translate(-50%,50%) scale(.3)' }, { opacity: 0, transform: 'translate(-50%,50%) scale(1.6)' }], { duration: 800, delay: attente + i * 160, easing: 'cubic-bezier(.15,.7,.3,1)' }));
}

// Quatre points sur une seule ligne. La légende décrit la règle appliquée au programme.
const studioEffets = {
  debut: 'Une série de moins pour découvrir les gestes.',
  reprise: 'Une série de moins pour la reprise.',
  mois: 'Tu suis le nombre de séries du groupe.',
  an: 'Une série en plus avec les poids sur les séances courtes.'
};
const studioDepart = () => ({ gras: 'fente', force: 'squat' }[Api.lire('cible')] || 'curl');
function studioNiveau(y) {
  const reperes = H`<div class="studioArc">${Array.from({ length: 49 }, (_, i) =>
    H`<i style="${'--angle:' + (i * 5 - 120) + 'deg'}"></i>`)}</div>`;
  return H`${studioScene(POSES[y] || studioDepart(), reperes)}
    <div class="studioNiveaux" role="radiogroup" aria-label="Ton expérience en salle">${Object.entries(NIVEAUX).map(([v, n]) =>
      H`<button type="button" role="radio" aria-checked="${String(v === y)}" data-a="repondre" data-v="${v}" class="${v === y ? 'y' : ''}">
        <i aria-hidden="true"></i><b>${n.titre.replace(/^Je /, 'Je\n')}</b></button>`)}</div>
    <p class="studioEffet" aria-live="polite">${studioEffets[y] || 'Touche un repère ou glisse sur le modèle.'}</p>`;
}
function studioNiveauChoisi(v) {
  studioRemplacer(POSES[v], studioModele());
  $('.studioEffet').textContent = studioEffets[v];
}
function studioGlisser() {
  const l = [...document.querySelectorAll('.studioNiveaux button')], zone = $('.studioScene');
  if (!l.length || !zone) return;
  let depart;
  zone.onpointermove = e => {
    if (depart == null || !e.isPrimary || fige || mouvementReduit.matches) return;
    const dx = Math.min(1, Math.max(-1, (e.clientX - depart) / 110));
    zone.querySelector('.studioFaisceau').style.transform = `skewX(${-dx * 21}deg)`;
    zone.querySelector('.studioActeur').style.transform = `translateX(${dx * 8}%) scale(${1 - Math.abs(dx) * .08})`;
    zone.querySelector('.studioSol').style.transform = `translateX(${-50 + dx * 10}%)`;
  };
  zone.onpointerdown = e => { if (e.isPrimary) { depart = e.clientX; zone.setPointerCapture?.(e.pointerId); } };
  zone.onpointercancel = () => {
    depart = null;
    for (const el of zone.querySelectorAll('.studioFaisceau,.studioActeur,.studioSol')) el.style.transform = '';
  };
  zone.onpointerup = e => {
    if (!e.isPrimary || depart == null) return;
    const dx = e.clientX - depart; zone.onpointercancel();
    if (Math.abs(dx) < 26) return;
    const i = l.findIndex(b => b.classList.contains('y')), pas = dx < 0 ? 1 : -1;
    const b = l[i === -1 ? (pas === 1 ? 0 : l.length - 1) : i + pas]; b?.click();
  };
}
function studioTouches() {
  const groupe = $('.studioNiveaux, .studioModeles');
  if (!groupe) return;
  groupe.onkeydown = e => {
    const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!delta) return;
    const l = [...groupe.children], i = l.indexOf(e.target); if (i < 0) return;
    e.preventDefault(); const b = l[(i + delta + l.length) % l.length]; b.focus(); b.click();
  };
}

// Une semaine compacte. Les réglages du profil conservent leur propre présentation.
const studioLimite = () => joursMax() === 7 ? 'Choisis tes jours ou garde un rythme flexible.' : `Jusqu’à ${joursMax()} séances par semaine pour commencer.`;
function studioSemaine() {
  const j = mesJours(), n = j.length;
  return H`<strong>${n ? pluriel(n, 'séance') + ' par semaine' : 'Choisis tes jours'}</strong>
    <small>${n ? j.some((d, i) => j[i + 1] === d + 1) ? 'Si possible, espace tes séances.' : 'Tu pourras modifier tes jours dans ton profil.' : 'Tu préfères improviser ? Choisis Flexible.'}</small>`;
}
function studioJours() {
  if (souple()) {
    const n = souple();
    return H`<div class="studioLibre"><div class="combien">
      <button type="button" class="rb" data-a="fois" data-v="-1" aria-label="Une séance de moins" ${n <= 1 ? brut('disabled') : ''}>${ico('moins')}</button>
      <p aria-live="polite"><b>${n}</b><span>${n === 1 ? 'séance' : 'séances'} par semaine</span></p>
      <button type="button" class="rb" data-a="fois" data-v="1" aria-label="Une séance de plus" ${n >= joursMax() ? brut('disabled') : ''}>${ico('plus')}</button>
      </div><div class="studioLibres" aria-hidden="true">${Array.from({ length: n }, () => ico('haltere'))}</div>
      <small>${n === 7 ? 'Prends un jour de repos si tu en as besoin.' : 'Tu choisis les jours au fil de la semaine.'}</small></div>`;
  }
  return H`<div class="studioDates" role="group" aria-label="Tes jours">${JOURS.map((j, i) => {
    const y = mesJours().includes(i);
    return H`<button type="button" data-a="jour" data-v="${i}" class="${y ? 'y' : ''}" aria-pressed="${String(y)}" aria-label="${j}">${j.slice(0, 3)}<i>${ico('haltere')}</i></button>`;
  })}</div><div class="studioSemaine" aria-live="polite">${studioSemaine()}</div>`;
}
function studioActualiserJours() { $('.studioSemaine').innerHTML = studioSemaine().s; }

// Transfert du modèle entre les scènes, sans animer deux fois le parent.
let placeAvant = null;
const leMannequin = () => $('.studioModeles .studioActeur') || $('.studioAccueil>.studioScene .studioActeur') || $('.studioDuo');
document.addEventListener('click', e => {
  const b = e.target.closest?.('.studioPorte [data-a=suite],.studioAccueil [data-a=suite],.studioAccueil [data-a=retour]');
  if (!b) return;
  const r = leMannequin()?.getBoundingClientRect();
  placeAvant = r && r.height > 30 ? { r, t: Date.now() } : null;
}, true);
function suivreCompagnon() {
  studioGlisser(); studioTouches();
  const m = leMannequin(), p = placeAvant; placeAvant = null;
  const scene = $('.studioAccueil.entre>.studioScene');
  if (scene && !fige) {
    const avant = document.documentElement.style.getPropertyValue('--sens') !== '-1';
    Eclat.jouer(scene.querySelector('.studioSol'), [
      { transform: 'translateX(-50%) scale(' + (avant ? .32 : 1.65) + ')', opacity: .06 },
      { transform: 'translateX(-50%)', opacity: 1 }
    ], 630);
    Eclat.jouer(scene.querySelector('.studioFaisceau'), [
      { transform: 'scaleX(.14)', opacity: 1 }, { transform: 'none', opacity: .38 }
    ], 740);
    const depart = avant ? .62 : 1.19;
    const dx = p ? p.r.left + p.r.width / 2 - innerWidth / 2 : 0;
    Eclat.jouer(m, [{ transform: `translateX(${dx}px) scale(${depart})`, opacity: .2 },
      { transform: 'none', opacity: 1 }], 590);
    return;
  }
  if (!m || !p || Date.now() - p.t > 900 || fige || !m.animate) return;
  const r = m.getBoundingClientRect(); if (r.height < 30) return;
  const dx = p.r.left + p.r.width / 2 - r.left - r.width / 2, dy = p.r.bottom - r.bottom;
  m.animate([{ transform: `translate(${dx}px,${dy}px) scale(${Math.min(1.34, Math.max(.68, p.r.height / r.height))})` }, { transform: 'none' }], { duration: 430, easing: 'cubic-bezier(.2,.8,.25,1)' });
}
const sceneNom = nom => studioScene(studioDepart(), H`<b class="studioNom" style="${'--n:' + Math.max(4, [...(nom || '')].length)}">${nom || ''}</b>`);
document.addEventListener('input', e => {
  if (e.target.id !== 'nom') return;
  const b = $('.studioNom'), v = e.target.value.trim();
  if (b) {
    if (!fige) {
      Eclat.passer();
      studioImpulsion(b.parentNode, innerWidth * (.28 + (v.length % 5) * .11), innerHeight / 2);
    }
    b.textContent = v; b.style.setProperty('--n', Math.max(4, [...v].length)); }
});
function studioResume(but, plus, j) {
  const rythme = souple() ? `Flexible · ${pluriel(souple(), 'séance')}` : j.length > 4 ? pluriel(j.length, 'jour') + ' fixes' : j.length ? j.map(i => JOURS[i].slice(0, 3)).join(' · ') : 'Jours à choisir';
  return H`<div class="studioResume"><div>${ico('cible')}<b>${lesDeux(but, plus && CIBLES[plus][0])}</b></div>
    <div>${ico('calendrier')}<b>${rythme}</b></div>
    <p>${studioEffets[Api.lire('niveau')]} Tu retrouves les mêmes exercices chaque semaine.</p></div>`;
}

/* ---------- « ton plan est prêt » : le sol s'allume, les exercices sortent de l'ombre un par un, puis le mannequin les montre à tour de rôle */
let gesteMontre = 0, planVu = null;
const gestesDuPlan = () => { const but = Api.lire('cible'), s = Seance.selon(EXOS.depart(but), parSemaine() || 3).seances[0], l = mouvements(s); return (l.length ? l : imagesDe({ objectif: but }).map(e => e.k)).slice(0, 5); };
const scenePlan = () => { const l = gestesDuPlan(), n = gesteMontre % l.length;
  return H`<div class="plateau plan" data-but="${Api.lire('cible') || 'muscle'}"><i class="sol"></i><div class="enScene">${enScene(l[n])}</div>
    <div class="film" role="group" aria-label="Des exercices de ton plan">${l.map((k, i) => H`<button type="button" data-a="montrerGeste" data-v="${i}" class="${i === n ? 'y' : ''}" aria-pressed="${String(i === n)}" aria-label="${EXOS.par[k].nom}" style="${`--i:${i}`}">${geste(k)}</button>`)}</div></div>`; };
const enScene = k => H`${mouvement(k)}<p>${EXOS.par[k].nom}</p>`;
function montrerGeste(n) { const l = gestesDuPlan(), s = $('.plateau.plan .enScene'); if (!s) return; gesteMontre = (n + l.length) % l.length; s.innerHTML = enScene(l[gesteMontre]).s;
  [...document.querySelectorAll('.plateau.plan .film button')].forEach((b, i) => { b.classList.toggle('y', i === gesteMontre); b.setAttribute('aria-pressed', String(i === gesteMontre)); });
  if (!fige) Eclat.jouer(s, [{ opacity: 0, transform: 'translateY(8px) scale(.97)' }, { opacity: 1, transform: 'none' }], 380); }
actions.montrerGeste = v => montrerGeste(+v);
apres.pret = () => { const qui = JSON.stringify(nouveau()); placeAvant = null; if (planVu === qui || fige) return; planVu = qui; gesteMontre = 0;
  const p = $('.page.pret'); p.classList.add('construit'); const finir = () => p.classList.remove('construit'); setTimeout(finir, 1850); p.addEventListener('pointerdown', finir, { once: true }); };   // un toucher suffit pour tout voir

/* ---------- entrer dans l'appli : la lumière orange du sol grandit, et l'accueil est derrière */
function aube(suite) {
  suite();
  if (fige || mouvementReduit.matches || !document.body.animate) return;
  const d = document.createElement('div');
  d.className = 'aube'; d.setAttribute('aria-hidden', 'true'); document.body.append(d);
  const a = Eclat.jouer(d, [
    { opacity: .94, transform: 'scale(.12)' },
    { opacity: .8, transform: 'scale(.68)', offset: .36 },
    { opacity: 0, transform: 'scale(1.34)' }
  ], 790);
  if (!a) return d.remove();
  a.finished.then(() => d.remove(), () => d.remove());
}
