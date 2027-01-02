'use strict';
// Studio d'inscription. Les images animées et leurs poses fixes sont celles des séances.
// On garde la pose tant que l'animation n'est pas chargée, y compris hors connexion.
document.addEventListener('load', e => {
  if (e.target.matches?.('.studioActeur img+img,.studioDuo img+img')) e.target.classList.add('charge');
}, true);
const DUO = 'img/entree/duo';
// Les deux découpes reprennent exactement le tracé de la marque. La lumière
// monte à gauche et descend à droite. Le séparateur devient l'éclair.
const studioOuverture = () => fige ? '' : H`<span class="studioAmorce" aria-hidden="true">
  <svg viewBox="130 175 994 904">
    <defs>
      <clipPath id="decoupeH"><path d="${moitie}"/></clipPath>
      <linearGradient id="lameH" x2="0" y2="1">
        <stop stop-color="var(--sur-nuit)"/><stop offset=".045" stop-color="var(--cuivre)"/>
        <stop offset=".23" stop-color="var(--b)"/><stop offset="1" stop-color="var(--cuivre)"/>
      </linearGradient>
      <clipPath id="failleH"><path d="M743 185L528 663L676 607L511 1069L744 570L593 632Z"/></clipPath>
    </defs>
    ${['rotate(0)', 'rotate(180 627 627)'].map(t => H`<g transform="${t}">
      <path class="contourH" d="${moitie}"/>
      <g clip-path="url(#decoupeH)"><rect class="lameH" x="221" y="221" width="460" height="760" fill="url(#lameH)"/></g>
    </g>`)}
    <g clip-path="url(#failleH)"><rect class="arcH" x="500" y="175" width="260" height="910"/></g>
  </svg>
</span>`;
const duo = () => H`${studioOuverture()}<span class="studioDuo"><img src="${DUO}-mini.webp?v=1" alt="">${fige ? '' : H`<img src="${DUO}.webp?v=1" alt="">`}</span>`;
const POSES = { debut: 'laterales', reprise: 'fente', mois: 'epaules', an: 'squat' };
const studioModele = () => Api.lire('modele') || 'h';
const studioGeste = (k, m = studioModele(), actif = true) => H`<span class="studioActeur" data-k="${k}" aria-hidden="true">
  <img src="${EXOS.image(k, m, 'mini')}" alt="">${actif && !fige ? H`<img src="${EXOS.image(k, m)}" alt="">` : ''}
</span>`;
const studioScene = (k, fond = '') => H`<div class="studioScene" aria-hidden="true">${fond || fondH()}<i class="studioSol"></i>${studioGeste(k)}</div>`;
function studioRemplacer(k, m) {
  const ancien = $('.studioScene .studioActeur');
  if (!ancien || ancien.dataset.k === k && ancien.lastElementChild.src.endsWith(EXOS.image(k, m, fige ? 'mini' : undefined))) return;
  ancien.outerHTML = studioGeste(k, m).s;
  const acteur = $('.studioScene .studioActeur');
  if (!fige) acteur.animate?.([{ opacity: .2, transform: 'translateY(6px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
}

// Une personne au centre, même avant le premier choix. La deuxième réponse ne change pas le groupe.
const studioButs = { muscle: ['curl', 'h', 'haltere'], gras: ['velo', 'f', 'coeur'], force: ['squat', 'f', 'eclair'] };
const studioBut = () => studioButs[Api.lire('cible')] || ['couche', 'h'];
const sceneBut = () => { const [k, m] = studioBut(); return H`<div class="studioScene" aria-hidden="true">${fondH()}<i class="studioSol"></i>${studioGeste(k, m)}</div>`; };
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
  if (change && !fige) a.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 240 });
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
  zone.onpointerdown = e => { if (e.isPrimary) { depart = e.clientX; zone.setPointerCapture?.(e.pointerId); } };
  zone.onpointercancel = () => { depart = null; };
  zone.onpointerup = e => {
    if (!e.isPrimary || depart == null) return;
    const dx = e.clientX - depart; depart = null;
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
  if (!m || !p || Date.now() - p.t > 900 || fige || !m.animate) return;
  const r = m.getBoundingClientRect(); if (r.height < 30) return;
  const dx = p.r.left + p.r.width / 2 - r.left - r.width / 2, dy = p.r.bottom - r.bottom;
  m.animate([{ transform: `translate(${dx}px,${dy}px) scale(${Math.min(1.34, Math.max(.68, p.r.height / r.height))})` }, { transform: 'none' }], { duration: 430, easing: 'cubic-bezier(.2,.8,.25,1)' });
}
const sceneNom = nom => studioScene(studioDepart(), H`<b class="studioNom" style="${'--n:' + Math.max(4, [...(nom || '')].length)}">${nom || ''}</b>`);
document.addEventListener('input', e => {
  if (e.target.id !== 'nom') return;
  const b = $('.studioNom'), v = e.target.value.trim();
  if (b) { b.textContent = v; b.style.setProperty('--n', Math.max(4, [...v].length)); }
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
  if (!fige && s.animate) s.animate([{ opacity: 0, transform: 'translateY(8px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
let tourGeste = 0;
const rythmerGestes = () => { clearInterval(tourGeste); if (fige) return; tourGeste = setInterval(() => { if (!$('.plateau.plan')) return clearInterval(tourGeste); if (!document.hidden && !fige) montrerGeste(gesteMontre + 1); }, 4200); };
actions.montrerGeste = v => { montrerGeste(+v); rythmerGestes(); };
apres.pret = () => { const qui = JSON.stringify(nouveau()); rythmerGestes(); placeAvant = null; if (planVu === qui || fige) return; planVu = qui; gesteMontre = 0;
  const p = $('.page.pret'); p.classList.add('construit'); const finir = () => p.classList.remove('construit'); setTimeout(finir, 2600); p.addEventListener('pointerdown', finir, { once: true }); };   // un toucher suffit pour tout voir

/* ---------- entrer dans l'appli : la lumière orange du sol grandit, et l'accueil est derrière */
function aube(suite) {
  if (fige || !document.body.animate) return suite();
  const d = document.createElement('div'); d.className = 'aube'; document.body.append(d);
  const fini = () => d.remove(); setTimeout(fini, 1600);   // quoi qu'il arrive, elle ne reste pas devant l'appli
  d.animate([{ clipPath: 'circle(0% at 50% 56%)' }, { clipPath: 'circle(120% at 50% 56%)' }], { duration: 430, easing: 'cubic-bezier(.5,0,.7,.4)', fill: 'forwards' }).onfinish = () => { suite(); d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'forwards' }).onfinish = fini; };
}
