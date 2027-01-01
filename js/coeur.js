/* Dire bravo : un cœur à côté de chaque message. Quand on le touche, il éclate tout de suite, et le serveur l'apprend ensuite.
   Le principe des grandes applis : le cœur grossit d'un coup, un anneau s'ouvre, des étincelles partent. */
const ETINCELLE = 'M12 0c.8 8.3 3.7 11.2 12 12c-8.3.8-11.2 3.7-12 12c-.8-8.3-3.7-11.2-12-12c8.3-.8 11.2-3.7 12-12';
const demandes = new Map();   // les bravos en route : message, et ce qu'on veut
let vague = 0, tourCoeur = Promise.resolve();

function boutonCoeur(m) {
  const n = m.b ? pluriel(m.b, 'bravo') : '', seance = m.g === 'seance', a = filCle() ? qui(m.m) : membre(m.m);
  if (seance && !filCle()) return carteCoeur(m, n, a);
  if (deMoi(m)) return n ? H`<span class="bv s y" data-c="${m.id}">${ico('coeur')}${n}</span>` : '';
  return H`<button class="${'bv' + (seance ? ' s' : '') + (m.moi ? ' y' : '')}" data-a="bravo" data-v="${m.id}" data-c="${m.id}" aria-pressed="${m.moi ? 'true' : 'false'}" aria-label="${'Dire bravo à ' + (a ? a.nom : 'ce membre') + (n ? ', ' + n : '')}">${ico('coeur')}${seance ? H`${m.moi ? n : 'Dire bravo'}${!m.moi && m.b ? H`<small>${m.b}</small>` : ''}` : m.b || ''}</button>`;
}
// sous la carte d'une séance, le bravo prend toute la largeur : c'est le geste qu'on attend
function carteCoeur(m, n, a) {
  if (deMoi(m)) return n ? H`<span class="bv s y csBravo" data-c="${m.id}">${ico('coeur')}${n}</span>` : '';
  const autres = (m.b || 0) - (m.moi ? 1 : 0);
  return H`<button class="${'bv s csBravo' + (m.moi ? ' y' : '')}" data-a="bravo" data-v="${m.id}" data-c="${m.id}" aria-pressed="${m.moi ? 'true' : 'false'}" aria-label="${'Dire bravo à ' + (a ? a.nom : 'ce membre') + (n ? ', ' + n : '')}">${ico('coeur')}${m.moi ? H`Bravo envoyé${autres ? H`<small>et ${autres} autre${autres > 1 ? 's' : ''}</small>` : ''}` : H`Dire bravo${m.b ? H`<small>${m.b}</small>` : ''}`}</button>`;
}
const signature = f => JSON.stringify([f.liste, f.regle, f.gens, f.aidees, f.choisis]) + aujourdhui();
const vouloir = (m, oui) => { if (!!m.moi !== oui) { m.moi = oui; m.b = Math.max(0, (m.b || 0) + (oui ? 1 : -1)); } };
const leCoeur = id => $(`#msgs [data-c="${id}"]`);
function redire(m) {   // seulement ce bouton : redessiner toute la discussion couperait l'animation
  const b = leCoeur(m.id), t = document.createElement('div'); fil.sig = signature(fil); if (!b) return;
  t.innerHTML = boutonCoeur(m).s; for (const x of t.firstChild.attributes) b.setAttribute(x.name, x.value); b.innerHTML = t.firstChild.innerHTML; return b;
}
actions.bravo = id => {
  id = +id; const m = (fil.liste || []).find(x => x.id === id); if (!m) return;
  const oui = !m.moi; vague++; demandes.set(id, oui); vouloir(m, oui); const b = redire(m);
  if (oui) eclat(b); else if (b && b.animate && !fige) b.firstElementChild.animate({ transform: ['none', 'scale(.7)', 'none'] }, 220);
  // l'un après l'autre, sans bloquer les autres boutons
  tourCoeur = tourCoeur.then(async () => {
    const r = await Api.appel('bravo', { id }); if (r.err) { probleme(r); const x = (fil.liste || []).find(y => y.id === id); if (x) { vouloir(x, !oui); redire(x); } }
    if (demandes.get(id) === oui) demandes.delete(id); if (E && lireFil()) await chargerFil();
  }).catch(x => panne(x, 'bravo'));
};
actions.bravoFerme = id => { fermer(); actions.bravo(id); };

const hasard = (a, b) => a + Math.random() * (b - a);
function eclat(b) {
  const s = b && b.querySelector('svg'), z = $('#msgs'); if (!s || !z) return;
  const r = s.getBoundingClientRect(), v = z.getBoundingClientRect(); if (r.bottom < v.top || r.top > v.bottom) return;
  if (!deMoi((fil.liste || []).find(m => m.id === +b.dataset.c) || {})) try { navigator.vibrate && navigator.vibrate(12); } catch { /* pas de vibreur */ }
  if (fige || !s.animate) return;
  s.animate([{ transform: 'scale(.1)' }, { transform: 'scale(1.85)', offset: .3 }, { transform: 'scale(.84)', offset: .54 }, { transform: 'scale(1.12)', offset: .76 }, { transform: 'none' }], { duration: 640, easing: 'ease-out' });
  const f = document.createElement('div'), k = b.classList.contains('s') ? 1.25 : 1, fins = []; f.className = 'eclat'; f.setAttribute('aria-hidden', 'true');
  f.style.left = r.left + r.width / 2 + 'px'; f.style.top = r.top + r.height / 2 + 'px';
  const lancer = (html, taille, images, duree, delai = 0) => {
    const t = document.createElement('div'); t.innerHTML = html; const e = t.firstChild; e.style.width = e.style.height = taille + 'px'; e.style.margin = -taille / 2 + 'px'; f.append(e);
    fins.push(e.animate(images, { duration: duree, delay: delai, fill: 'both' }).finished);
  };
  const dessin = (trace, c) => `<svg viewBox="0 0 24 24" class="c${c}"><path d="${trace}"/></svg>`, vers = (x, y, e, t = 0) => `translate(${x}px,${y}px) scale(${e}) rotate(${t}deg)`;
  lancer('<b></b>', 150 * k, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(.8)', opacity: 1, offset: .3 }, { transform: 'scale(1)', opacity: 0 }], 700);
  lancer('<i></i>', 74 * k, [{ transform: 'scale(.1)', borderWidth: 24 * k + 'px', opacity: 1, easing: 'cubic-bezier(.1,.8,.3,1)' }, { transform: 'scale(.96)', borderWidth: 2 * k + 'px', opacity: .85, offset: .6 }, { transform: 'scale(1.06)', borderWidth: '0px', opacity: 0 }], 460);
  for (let i = 0, n = 12, tour = hasard(0, 1); i < n; i++) {   // les étincelles partent en rond et clignotent avant de s'éteindre
    const a = (i + tour + hasard(-.2, .2)) / n * 2 * Math.PI, d = (i % 2 ? hasard(28, 38) : hasard(46, 68)) * k, x = Math.cos(a) * d, y = Math.sin(a) * d, t = hasard(40, 120);
    lancer(dessin(ETINCELLE, i % 4 === 3 ? 1 : 2), (i % 2 ? hasard(9, 13) : hasard(16, 25)) * k, [{ transform: vers(0, 0, 0), easing: 'cubic-bezier(0,.9,.57,1)' }, { transform: vers(x * .9, y * .9, 1, t * .5), offset: .42 }, { transform: vers(x * .95, y * .95, .45, t * .7), offset: .6 }, { transform: vers(x, y, .95, t * .85), offset: .76 }, { transform: vers(x * 1.02, y + 7, 0, t) }], hasard(760, 1080), 70);
  }
  for (let i = 0, haut = [92, 62, 138, 78, 112]; i < 5; i++) {   // et quelques petits cœurs montent
    const x = (i - 2) * hasard(13, 21) * k, y = -(haut[i] + hasard(-8, 8)) * k, t = hasard(-22, 22);
    lancer(dessin(traits.coeur + 'z', i % 2), hasard(12, 21) * k, [{ transform: vers(0, 0, 0), opacity: 1, easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: vers(x * .8, y * .45, 1, t), opacity: 1, offset: .4 }, { transform: vers(x * 1.2, y * .8, .9, -t * .6), opacity: .9, offset: .72 }, { transform: vers(x * .9, y, .6, t * .5), opacity: 0 }], hasard(1100, 1650), 60 + [120, 0, 60, 200, 30][i]);
  }
  document.body.append(f); Promise.allSettled(fins).then(() => f.remove());
}
/* un bravo reçu pendant qu'on regarde la discussion éclate aussi, sur son propre message */
function bravosRecus(avant) { for (const m of avant && fil.liste || []) if (deMoi(m) && avant.some(x => x.id === m.id && x.b < m.b)) eclat(leCoeur(m.id)); }
