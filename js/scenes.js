'use strict';
/* L'inscription vivante (demande de HMG du 01/01/2027, d'après un avis de ChatGPT) : chaque réponse se voit tout de suite sur une scène, au lieu d'un vide noir.
   L'objectif fait avancer son mannequin, le prénom s'écrit derrière le sien, « ton plan est prêt » se construit sous les yeux, et une lumière orange fait entrer dans l'appli.
   Rien ici ne change une réponse ni ne part à la base. Avec les animations réduites, tout est posé d'un coup. */

/* ---------- la page d'entrée : elle l'assure pendant qu'il pousse. HMG Community, avant même de lire le texte (outils/duo/ le refabrique) */
const DUO = 'img/entree/duo';
const duo = () => H`<span class="duo"><img src="${DUO}-mini.webp?v=1" alt="">${fige ? '' : H`<img src="${DUO}.webp?v=1" alt="">`}</span>`;

/* ---------- l'objectif : trois mannequins attendent dans l'ombre, celui qu'on choisit s'avance et s'entraîne */
const SCENE_BUT = { muscle: ['couche', 'h', 100], gras: ['velo', 'h', 100], force: ['squat', 'f', 122] };   // l'exercice, le modèle, la taille sur la scène
const sceneBut = () => H`<div class="plateau buts" aria-hidden="true"><i class="sol"></i>${Object.entries(SCENE_BUT).map(([v, [k, m, h]]) => H`<span class="acteur" data-but="${v}" style="${`--h:${h}`}"><img src="${EXOS.image(k, m, 'mini')}" alt=""></span>`)}</div>`;
// le premier au milieu, le deuxième objectif à sa droite, les autres restent derrière
function placerButs() {
  const p = $('.plateau.buts'); if (!p) return; const un = Api.lire('cible'), deux = un && aussi(un), l = Object.keys(SCENE_BUT), reste = l.filter(v => v !== un && v !== deux);
  p.dataset.but = un || '';
  for (const a of p.querySelectorAll('.acteur')) { const v = a.dataset.but, role = v === un ? 'un' : v === deux ? 'deux' : un ? 'loin' : 'attend', [k, m] = SCENE_BUT[v];
    const x = role === 'un' ? (deux ? -13 : 0) : role === 'deux' ? 29 : role === 'loin' ? (deux || !reste.indexOf(v) ? -38 : 38) : (l.indexOf(v) - 1) * 33;
    a.className = 'acteur ' + role; a.style.setProperty('--x', x);
    const vif = a.children[1], bouge = (role === 'un' || role === 'deux') && !fige;
    if (bouge && !vif) a.insertAdjacentHTML('beforeend', H`<img src="${EXOS.image(k, m)}" alt="">`.s); else if (!bouge && vif) vif.remove(); }
}

/* ---------- qui montre les gestes (demande de HMG du 01/01/2027) : les deux attendent dans l'ombre ; celui qu'on choisit vient au premier plan, le sol s'allume sous ses pieds et l'autre recule */
const gesteQui = () => ({ gras: 'fente', force: 'squat' }[Api.lire('cible')] || 'curl');
const sceneQui = () => H`<div class="plateau qui" aria-hidden="true" data-but=""><i class="sol"></i><i class="rai"></i><i class="onde"></i><i class="onde"></i>${['h', 'f'].map(m => H`<span class="acteur" data-a="devant" data-v="${m}" style="--h:100"><img src="${EXOS.image(gesteQui(), m, 'mini')}" alt=""></span>`)}</div>`;
function placerQui(vif) {
  const p = $('.plateau.qui'); if (!p) return; const un = Api.lire('modele'), avant = p.dataset.un; p.dataset.un = un || ''; p.dataset.but = un ? Api.lire('cible') || 'muscle' : '';
  for (const a of p.querySelectorAll('.acteur')) { const m = a.dataset.v, cote = m === 'h' ? -1 : 1, devant = m === un;
    a.className = 'acteur ' + (devant ? 'un' : un ? 'loin' : 'attend'); a.style.setProperty('--x', devant ? 0 : cote * (un ? 35 : 23));
    const bouge = a.children[1]; if (devant && !fige && !bouge) a.insertAdjacentHTML('beforeend', H`<img src="${EXOS.image(gesteQui(), m)}" alt="">`.s); else if (!devant && bouge) bouge.remove(); }
  if (!vif || !un || un === avant || fige || !p.animate) return;
  const a = p.querySelector('.un'), x = avant ? 35 : 23, d = un === 'h' ? -1 : 1, t = (x, e, y = 0) => `translateX(calc(-50% + ${x}cqw)) translateY(${y}cqh) scale(${e})`;
  // il s'avance, arrive un peu trop près, puis se pose : c'est à cet instant que le sol répond
  a.animate([{ transform: t(d * x, avant ? .5 : .8), filter: 'brightness(.5)', easing: 'cubic-bezier(.5,0,.3,1)' }, { transform: t(0, 1.07, 2), filter: 'brightness(1.28)', offset: .58, easing: 'cubic-bezier(.3,0,.3,1)' }, { transform: t(0, 1), filter: 'brightness(1)' }], { duration: 760 });
  p.querySelector('.rai').animate([{ opacity: 0, transform: 'translateX(-50%) scaleX(.3)' }, { opacity: .9, transform: 'translateX(-50%) scaleX(1.15)', offset: .5 }, { opacity: .2, transform: 'translateX(-50%)' }], { duration: 820, easing: 'ease-out' });
  p.querySelectorAll('.onde').forEach((o, i) => o.animate([{ opacity: .95, transform: 'translate(-50%,50%) scale(.25)' }, { opacity: 0, transform: 'translate(-50%,50%) scale(1.5)' }], { duration: 760, delay: 380 + i * 150, easing: 'cubic-bezier(.15,.7,.3,1)' }));
}
actions.devant = v => { const b = $(`.cartes [data-a=repondre][data-v=${v}]`); if (b && Api.lire('modele') !== v) actions.repondre(v, b); };   // on peut aussi toucher la personne elle-même

/* ---------- le mannequin choisi suit la personne de page en page : il quitte sa carte, rejoint la question suivante et change de geste avec la réponse */
const POSES = { debut: 'laterales', reprise: 'fente', mois: 'epaules', an: 'squat' };
const compagnon = k => { const m = Api.lire('modele') || 'h'; return H`<span class="compagnon" aria-hidden="true" data-k="${k}"><img src="${EXOS.image(k, m, 'mini')}" alt="">${fige ? '' : H`<img src="${EXOS.image(k, m)}" alt="">`}</span>`; };
function changerPose(k) { const c = $('.compagnon'); if (!c || c.dataset.k === k) return; c.outerHTML = compagnon(k).s; const n = $('.compagnon'); if (!fige && n.animate) n.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,1.3,.4,1)' }); }
let placeAvant = null;   // où il était sur la page d'avant
const leMannequin = () => $('.compagnon') || $('.plateau.qui .un') || $('.plateau.prenom .acteur') || $('.plateau.plan .mouv');
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.arrivee [data-a=suite],.arrivee [data-a=retour]'), m = b && leMannequin(), r = m && m.getBoundingClientRect(); placeAvant = r && r.height > 30 ? { r, t: Date.now() } : b ? null : placeAvant; }, true);
function suivreCompagnon() {
  const m = leMannequin(), p = placeAvant; placeAvant = null; if (!m || !p || Date.now() - p.t > 900 || fige || !m.animate) return;
  const r = m.getBoundingClientRect(); if (r.height < 30) return;
  const acteur = m.matches('.acteur'), fin = acteur ? 'translateX(-50%)' : 'none', dx = p.r.left + p.r.width / 2 - r.left - r.width / 2, dy = p.r.bottom - r.bottom;
  m.style.transformOrigin = '50% 100%';
  m.animate([{ transform: `translate(${dx}px,${dy}px) ${acteur ? fin : ''} scale(${p.r.height / r.height})` }, { transform: `translate(0,0) ${acteur ? fin : ''} scale(1)` }], { duration: 560, easing: 'cubic-bezier(.3,.9,.25,1)' });
}

/* ---------- le prénom : il s'écrit en grand derrière le mannequin choisi, pendant qu'on le tape */
const sceneNom = nom => { const k = gesteQui(), m = Api.lire('modele') || 'h';
  return H`<div class="plateau prenom" aria-hidden="true" data-but="${Api.lire('cible') || 'muscle'}"><i class="sol"></i><b style="${`--n:${Math.max(4, [...(nom || '')].length)}`}">${nom || ''}</b><span class="acteur un" style="--h:112;--x:0"><img src="${EXOS.image(k, m, 'mini')}" alt="">${fige ? '' : H`<img src="${EXOS.image(k, m)}" alt="">`}</span></div>`; };
document.addEventListener('input', e => { if (e.target.id !== 'nom') return; const b = $('.plateau.prenom b'), v = e.target.value.trim(); if (b) { b.textContent = v; b.style.setProperty('--n', Math.max(4, [...v].length)); } });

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
const rythmerGestes = () => { clearInterval(tourGeste); tourGeste = setInterval(() => { if (!$('.plateau.plan')) return clearInterval(tourGeste); if (!document.hidden && !fige) montrerGeste(gesteMontre + 1); }, 4200); };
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
