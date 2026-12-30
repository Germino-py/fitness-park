/* Les badges des Mentors HMG (demande de HMG du 28/12/2026).
   L'éclair du logo se charge autour de la photo du mentor, à 1, 10, 50 puis 100 personnes aidées. On compte des personnes, jamais des messages,
   et seulement quand un membre touche « Ça m'a aidé » sous une réponse à sa question. « Fondateur » est numéroté, pour les 20 premiers mentors, à vie.
   « Merci » est donné par le responsable, avec un mot. Un badge dit combien de gens on a aidés, pas ce qu'on sait : rien ici ne doit ressembler à un diplôme.
   Le responsable les porte tous (demande de HMG du 30/12/2026) : son rôle le dit, jamais un nombre de personnes aidées qui serait faux. Le numéro 1 est à lui.
   Un mentor porte trois champs, venus de hmg.badges : nb (personnes aidées), fo (son numéro) et me (le merci : x le mot, de qui). */
const ECLAIRS = [[1, 'Étincelle', 'eclair1'], [10, 'Courant', 'eclair10'], [50, 'Haute tension', 'eclair50'], [100, 'Foudre', 'eclair100']];
const FONDATEURS = 20, VERSION_BADGES = '?v=1';
const charge = m => m && m.coach ? 4 : m && m.a ? ECLAIRS.filter(([s]) => (m.nb || 0) >= s).length : 0;   // de 0 à 4
const personnes = n => n > 1 ? n + ' personnes' : 'une personne';
const fichierBadge = f => 'img/badges/' + f + '.webp' + VERSION_BADGES;
const medaille = (f, plus = '', vif = '') => H`<img class="${'medaille ' + plus}" src="${fichierBadge(f)}" alt="" width="480" height="480" decoding="async" data-vif="${vif}">`;
const grande = f => medaille(f, 'une', fige || f.startsWith('fondateur') ? '' : f);

const TRAIT_ECLAIR = 'M25.1 33.5L17.6 43.2Q17 44.1 18.1 44.1H21.4L19.5 49.4L26.6 39.9Q27.3 38.9 26.1 38.9H23.4Z';
// l'anneau part du bas et monte des deux côtés, comme l'éclair des médailles
function anneauEclair(m) {
  const c = charge(m), l = c * 25; if (!c) return '';
  return H`<svg class="${'foudre c' + c}" viewBox="0 0 44 48" aria-hidden="true"><circle class="fond" cx="22" cy="22" r="20"/><circle class="plein" cx="22" cy="22" r="20" pathLength="100" transform="${`rotate(${90 - l * 1.8} 22 22)`}" stroke-dasharray="${l + ' 100'}"/><circle class="pile2" cx="22" cy="41.2" r="6.6"/><path d="${TRAIT_ECLAIR}" transform="translate(6.94 13.01) scale(.68)"/></svg>`;
}
const hexagone = m => { const n = m && (m.coach ? 1 : m.a && m.fo); return n ? H`<span class="hexa" role="img" aria-label="${'Fondateur numéro ' + n}">${n}</span>` : ''; };

/* ---------- la fiche d'un mentor, et ses propres badges */
const carteBadge = (image, titre, mot) => H`<div class="carte gagne">${medaille(image)}<div><b>${titre}</b><small>${mot}</small></div></div>`;
const vitrineResponsable = moi => H`<div class="vitrine">${grande('eclair100')}<div><b>Tous les badges</b><small>${moi ? 'Tu es responsable de HMG Fitness : tu les portes tous.' : 'Le responsable de HMG Fitness les porte tous.'}</small></div></div>
  ${carteBadge('fondateur1', 'Fondateur n° 1', 'À l’origine de HMG Fitness.')}${carteBadge('merci', 'Merci', 'Pour avoir créé HMG Fitness.')}`;
const vitrine = m => { const c = charge(m), moi = m.id === E.moi.id; if (m.coach) return vitrineResponsable(moi); return H`
  <div class="vitrine">${c ? grande(ECLAIRS[c - 1][2]) : medaille('eclair1', 'une eteinte')}<div><b>${c ? ECLAIRS[c - 1][1] : 'Un éclair à charger'}</b><small>${c ? (moi ? 'Tu as aidé ' : m.nom + ' a aidé ') + personnes(m.nb) : 'La première personne aidée l’allume.'}</small></div></div>
  ${m.fo ? carteBadge('fondateur' + m.fo, 'Fondateur n° ' + m.fo, `Parmi les ${FONDATEURS} premiers mentors. Ce badge reste à vie.`) : ''}
  ${m.me ? carteBadge('merci', 'Merci de ' + m.me.de, `« ${m.me.x} »`) : ''}`; };
// la personne de la fiche ouverte : elle peut venir d'un autre groupe
const mentorDe = f => ({ id: f.id, nom: f.auteur, t: 0, ...(membre(f.id) || qui(f.id)), ...f.badges, a: true, coach: !!f.coach });

// les quatre médailles côte à côte, toujours dans leur métal : celles qui restent à gagner portent un cadenas (grises, elles se ressemblaient toutes)
const echelle = nb => H`<ol class="echelle">${ECLAIRS.map(([s, , f]) => { const pris = nb == null || nb >= s; return H`<li class="${pris ? '' : 'attend'}"><span class="metal">${medaille(f)}${pris ? '' : H`<i class="verrou" role="img" aria-label="À gagner">${ico('cadenas')}</i>`}</span><b>${s}</b></li>`; })}</ol>`;
actions.badges = () => ouvrir({ nom: 'badges' });
feuilles.badges = () => {
  const m = membre(E.moi.id), nb = m.nb || 0, c = charge(m), suivant = ECLAIRS[c], avant = c ? ECLAIRS[c - 1][0] : 0;
  return H`<div class="tete"><h2>Tes badges</h2><button class="outil" data-a="fermer" aria-label="Fermer">${ico('fermer')}</button></div>
    ${vitrine(m)}
    ${m.coach ? H`<div class="carte col"><b>Les quatre éclairs</b>${echelle()}</div><p class="doux">Un mentor les gagne en aidant 1, 10, 50 puis 100 personnes. Toi, tu les as parce que tu es responsable.</p>` : H`<div class="carte col">${suivant ? H`<b>Encore ${personnes(suivant[0] - nb)} avant « ${suivant[1]} »</b><span class="montee" role="img" aria-label="${nb + ' sur ' + suivant[0]}"><i style="${`width:${Math.max(4, Math.round(100 * (nb - avant) / (suivant[0] - avant)))}%`}"></i></span>` : H`<b>Ton éclair est plein. Merci pour eux.</b>`}${echelle(nb)}</div>
    <p class="doux">Une personne compte une seule fois, quand elle touche « Ça m’a aidé » sous ta réponse.</p>`}`;
};
const mesBadges = () => { const m = membre(E.moi.id), c = charge(m); return m.coach ? H`<button class="carte mes-badges" data-a="badges">${medaille('eclair100')}<div><b>Tous tes badges</b><small>Les quatre éclairs, Fondateur n° 1 et Merci.</small></div>${ico('fleche')}</button>` : H`<button class="carte mes-badges" data-a="badges">${medaille(ECLAIRS[Math.max(0, c - 1)][2], c ? '' : 'eteinte')}<div><b>Tes badges de Mentor HMG</b><small>${c ? `« ${ECLAIRS[c - 1][1]} », ${personnes(m.nb)} ${m.nb > 1 ? 'aidées' : 'aidée'}` : 'La première personne aidée allume ton éclair.'}</small></div>${ico('fleche')}</button>`; };

/* ---------- « Devenir Mentor HMG » */
const attirer = () => { const libres = E.fondateurs || 0; return H`<div class="vitrine attire">${grande('eclair100')}<div><b>Chaque personne aidée charge ton éclair</b><small>Il entoure ta photo dans le groupe. Il change à 1, 10, 50 et 100 personnes.</small></div>${echelle()}</div>
  ${libres ? H`<div class="carte gagne">${medaille('fondateur' + (FONDATEURS + 1 - libres))}<div><b>Deviens Fondateur</b><small>Les ${FONDATEURS} premiers mentors ont leur numéro, à vie. ${libres > 1 ? `Il reste ${libres} places.` : 'Il reste une place.'}</small></div></div>` : ''}`; };

/* ---------- « Ça m'a aidé » : sous la dernière réponse de chaque mentor à ma question. Personne n'est relancé, et le mentor ne sait pas qui n'a rien touché. */
function boutonAide(m, a) {
  if (!filCle() || filCle() !== E.moi.id || E.moi.coach || !a || !a.a || a.coach || deMoi(m)) return '';
  const dit = (fil.aidees || {})[m.m];
  if (dit === m.id) return H`<button class="aidee fait" data-a="aidee" data-v="${m.id}" aria-pressed="true">${ico('eclair')}<span><b>Merci !</b> Tu charges l’éclair ${de(a.nom)}.</span></button>`;
  return dit == null && m === fil.liste.filter(x => x.m === m.m).at(-1) ? H`<button class="aidee" data-a="aidee" data-v="${m.id}" aria-pressed="false">${ico('eclair')}Ça m’a aidé</button>` : '';
}
actions.aidee = async id => {
  id = +id; const m = (fil.liste || []).find(x => x.id === id); if (!m) return;
  const oui = (fil.aidees || {})[m.m] == null, r = await Api.appel('aidee', { id, oui }); if (probleme(r)) return;
  if (vue.nom !== 'aide' || !(fil.liste || []).includes(m)) return;
  fil.aidees = { ...fil.aidees }; if (oui) fil.aidees[m.m] = id; else delete fil.aidees[m.m];
  for (const x of [(fil.gens || {})[m.m], membre(m.m)]) if (x) Object.assign(x, r.badges);
  fil.sig = signature(fil); dessinerFil(true);
  if (!oui) return; try { navigator.vibrate && navigator.vibrate(12); } catch { /* pas de vibreur */ }
  const s = $('.aidee.fait svg'); if (s && s.animate && !fige) s.animate([{ transform: 'scale(.2) rotate(-20deg)' }, { transform: 'scale(1.7) rotate(6deg)', offset: .4 }, { transform: 'scale(.9)', offset: .7 }, { transform: 'none' }], { duration: 560, easing: 'ease-out' });
};

/* ---------- un badge gagné s'affiche une fois, à l'ouverture suivante */
function badgeNeuf() {
  const m = E && E.moi.assistant && membre(E.moi.id); if (!m) return null;
  const vus = Api.lire('badgesVus') || {}, c = charge(m);
  return m.fo && vus.fo !== m.fo ? { fo: m.fo } : c > (vus.c || 0) ? { c } : m.me && vus.me !== m.me.x ? { me: m.me.x } : null;
}
function feterBadge() { const n = !feuille && ['accueil', 'aide'].includes(vue.nom) && !(vue.nom === 'aide' && vue.fil) && badgeNeuf(); if (!n) return; Api.garder('badgesVus', { ...Api.lire('badgesVus'), ...n }); ouvrir({ nom: 'badgeGagne', neuf: n }); }
feuilles.badgeGagne = f => { const m = membre(E.moi.id), n = f.neuf, e = n.c && ECLAIRS[n.c - 1];
  const [image, titre, texte] = n.fo ? ['fondateur' + n.fo, 'Tu es Fondateur n° ' + n.fo, `Tu fais partie des ${FONDATEURS} premiers Mentors HMG. Ce numéro est à toi, à vie.`]
    : n.c ? [e[2], e[1], e[0] === 1 ? 'Tu as aidé ta première personne. Ton éclair s’allume autour de ta photo.' : `Tu as aidé ${personnes(m.nb)}. ${n.c === 4 ? 'Ton éclair est plein.' : 'Ton éclair se charge encore.'}`]
      : ['merci', 'Merci de ' + (m.me ? m.me.de : ''), `« ${n.me} »`];
  return H`<div class="vitrine fete">${grande(image)}<div role="status"><h2>${titre}</h2><p>${texte}</p></div></div><button class="btn" data-a="fermer">Continuer</button>`; };

/* ---------- le responsable donne le badge Merci, depuis la fiche du mentor */
const boutonMerci = m => !E.moi.coach || m.coach ? '' : H`<button class="btn s" data-a="merci" data-v="${m.id}">${ico('coeur')}${m.me ? 'Changer mon badge Merci' : 'Donner le badge Merci'}</button>`;
actions.merci = id => ouvrir({ nom: 'merci', id, auteur: feuille.auteur, badges: feuille.badges });
feuilles.merci = f => H`<h2>Dire merci à ${f.auteur}</h2>${medaille('merci', 'moyenne')}<p class="doux">Ce badge est rare : toi seul peux le donner. Ton mot s’affiche sur sa fiche, et tout le monde peut le lire.</p>
  <textarea id="motMerci" rows="3" maxlength="120" aria-label="Ton mot" placeholder="Pourquoi tu lui dis merci">${f.badges.me ? f.badges.me.x : ''}</textarea>
  <button class="btn" data-a="merciOui" data-v="${f.id}">${f.badges.me ? 'Enregistrer' : 'Donner le badge'}</button>${f.badges.me ? H`<button class="btn v d" data-a="merciNon" data-v="${f.id}">Retirer le badge</button>` : ''}<button class="btn v" data-a="evolution" data-v="${f.id}">Annuler</button>`;
async function donnerMerci(id, mot, dit) { const r = await Api.appel('merci', { membre: id, mot }); if (probleme(r)) return; fermer(); toast(dit); await rafraichir(); }
actions.merciOui = id => { const mot = $('#motMerci').value.trim(), { auteur } = feuille; if (!mot) return toast('Écris un petit mot d’abord.'); return donnerMerci(id, mot, `C’est fait. ${auteur} le verra à l’ouverture.`); };
actions.merciNon = id => donnerMerci(id, '', 'Badge retiré.');

/* ---------- la médaille se penche toute seule, et suit le doigt. Vingt-cinq images côte à côte, de gauche à droite ; l'image fixe reste tant qu'elles ne sont pas là. */
document.addEventListener('load', e => {
  const i = e.target; if (!i.matches || !i.matches('img.medaille[data-vif]:not([data-vif=""])')) return;
  const f = new Image(); f.src = fichierBadge(i.dataset.vif + '-vif');
  f.decode().then(() => { if (!i.isConnected) return; const s = document.createElement('span'); s.className = i.className + ' vive'; s.setAttribute('aria-hidden', 'true'); s.style.backgroundImage = `url("${f.src}")`; i.replaceWith(s); }).catch(() => {});   // sans réseau, l'image fixe suffit
}, true);
let tenue = null;
document.addEventListener('pointerdown', e => { const s = e.target.closest && e.target.closest('.medaille.vive'); if (!s) return; tenue = { s, x: e.clientX, p: parseFloat(getComputedStyle(s).backgroundPositionX) || 0 }; s.style.animation = 'none'; s.style.backgroundPositionX = tenue.p + '%'; });
document.addEventListener('pointermove', e => { if (!tenue) return; const p = Math.max(0, Math.min(100, tenue.p + (e.clientX - tenue.x) * .6)); tenue.s.style.backgroundPositionX = Math.round(p * .24) / .24 + '%'; });
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => { if (!tenue) return; const s = tenue.s, p = parseFloat(s.style.backgroundPositionX) / 100; tenue = null; s.style.animation = ''; s.style.backgroundPositionX = ''; s.style.animationDelay = -2.1 * p + 's'; });
