'use strict';
/* L'appli des équipes : les écrans et ce qui se passe quand on touche un bouton.
   E = l'état donné par la base (voir hmg.etat dans serveur/hmg.sql). */
const $ = s => document.querySelector(s);
const appli = $('#app');

/* ---------- écrire du HTML sans risque : tout ce qui est inséré est échappé, sauf un morceau déjà fait avec H */
class Brut { constructor(s) { this.s = s; } toString() { return this.s; } }
const echap = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dedans = v => v == null || v === false || v === true ? '' : v instanceof Brut ? v.s : Array.isArray(v) ? v.map(dedans).join('') : echap(v);
const typo = s => s.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const H = (m, ...v) => new Brut(m.reduce((r, x, i) => r + typo(x) + (i < v.length ? dedans(v[i]) : ''), ''));
const brut = s => new Brut(s);

const traits = {
  maison: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', haltere: 'M3 12h18M6 7v10M18 7v10', bulle: 'M4 5h16v11H10l-5 4v-4H4z', courbe: 'M4 19l5-7 4 4 7-10', suivi: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
  retour: 'M15 5l-7 7 7 7', fermer: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', moins: 'M5 12h14', envoi: 'M12 19V5M6 11l6-6 6 6', coeur: 'M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.400-7 10-7 10z',
  calendrier: 'M5 6h14v14H5zM5 10h14M9 4v4M15 4v4', haut: 'M12 19V6M6 11l6-6 6 6', bas: 'M12 5v13M6 13l6 6 6-6', micro: 'M12 4a3 3 0 0 1 3 3v4a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4', camera: 'M4 7h11v10H4zM15 11l5-3v8l-5-3', poubelle: 'M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13', change: 'M5 9h13l-3-3M19 15H6l3 3', fleche: 'M9 5l7 7-7 7', partage: 'M12 15V4M8 8l4-4 4 4M5 12v8h14v-8',
};
const ico = n => brut(`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${traits[n]}"/></svg>`);
const LECTURE = brut('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>'), PAUSE = brut('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>');

/* ---------- l'état */
let E = Api.lire('etat'), photos = Api.lire('photos', {}), cours = Api.lire('cours'), vue = { nom: 'accueil' }, feuille = null, fil = { cle: '', liste: null, sig: '' };
const jeton = () => Api.lire('jeton');
const membre = id => (E.membres || []).find(m => m.id === id);
const coach = () => E.membres.find(m => m.coach);
const pluriel = (n, s, p) => n + '\u00a0' + (n > 1 ? p || s + 's' : s);
const jourDe = d => new Date(d + 'T12:00:00');
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const plusJours = (d, n) => { const x = jourDe(d); x.setDate(x.getDate() + n); return iso(x); };
const ecart = (a, b) => Math.round((jourDe(b) - jourDe(a)) / 864e5);
const dateFr = (d, o = { day: 'numeric', month: 'long' }) => jourDe(d).toLocaleDateString('fr-FR', o);
const aujourdhui = () => iso(new Date());
const lundiDe = d => plusJours(d, -((jourDe(d).getDay() + 6) % 7));
const kilo = n => String(n).replace('.', ',') + '\u00a0kg';
const temps = s => s >= 60 && s % 60 === 0 ? s / 60 + '\u00a0min' : s >= 100 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : s + '\u00a0s';
const quoiFaire = e => pluriel(e.series, 'série') + ' de ' + (e.temps ? temps(e.reps) : e.reps);
const av = (m, plus = '') => { const p = m && photos[m.id]; return H`<span class="${'av t' + (m ? m.t : 0) + ' ' + plus}" ${p && p.p === m.p && p.p ? brut(`style="background-image:url(${p.src})"`) : ''}>${m && !(p && p.p === m.p && p.p) ? m.nom.slice(0, 1).toUpperCase() : ''}</span>`; };
const de = nom => (/^[aeiouyhàâäéèêëîïôöùûü]/i.test(nom) ? 'd’' : 'de ') + nom;

/* Chaque équipe a un objectif. On trie par objectif, jamais par sexe. */
const BUTS = { bas: 'Jambes et fessiers', haut: 'Haut du corps', tout: 'Tout le corps' };
const but = e => BUTS[e && e.objectif] || BUTS.tout, autres = () => (E.equipes || []).filter(e => e.id !== E.equipe.id);
const combien = n => n ? pluriel(n, 'membre') : 'personne pour l’instant';

const erreurs = { reseau: 'Pas de réseau. Réessaie dans un instant.', compte: 'Ton compte n’est plus ouvert sur ce téléphone.', nom: 'Écris un prénom.', pris: 'Ce prénom est déjà pris dans l’équipe. Ajoute une lettre.', complet: 'L’équipe est complète.',
  inconnu: 'Introuvable. Vérifie le code.', plafond: 'Trop de demandes aujourd’hui. Réessaie demain.', doucement: 'Doucement, attends quelques secondes.', cle: 'Ce lien de coach n’est plus valable.', programme: 'Il manque quelque chose dans le programme.',
  date: 'Cette date n’est pas possible.', interdit: 'Seul le coach peut faire ça.', son: 'Cet enregistrement ne passe pas. Fais-le plus court.', plein: 'Il n’y a plus de place. Supprime d’anciens fichiers.', format: 'Choisis une vidéo MP4 ou MOV.', lourd: 'Vidéo trop lourde : 40 Mo au plus, soit 10 à 20 secondes.', photo: 'Cette photo ne passe pas.', vide: 'Écris un message.' };
let finToast, quandToast = 0;
function toast(t) { const z = $('#toast'); quandToast = Date.now(); z.textContent = typo(t); z.hidden = false; clearTimeout(finToast); finToast = setTimeout(() => z.hidden = true, 3600); }
const probleme = r => { if (r && r.err) { toast(erreurs[r.err] || 'Ça n’a pas marché. Réessaie.'); return true; } return false; };

function poser(etat) { if (!etat || etat.err || !etat.moi) return; E = etat; Api.garder('etat', E); chercherPhotos(); }
async function chercherPhotos() {
  if (!E.membres.some(m => m.p && (!photos[m.id] || photos[m.id].p !== m.p))) return;
  const r = await Api.appel('photos'); if (r.err) return;
  photos = r; Api.garder('photos', photos); rendreSiCalme();
}
function deconnecter() { if (typeof recu === 'object') recu = {}; progres = null; for (const k of ['jeton', 'etat', 'photos', 'cours', 'file', 'code', 'brouillon']) Api.garder(k, null); E = null; photos = {}; cours = null; feuille = null; vue = { nom: 'accueil' }; history.replaceState(null, '', location.pathname); rendre(); }

/* Les séances finies sans réseau attendent ici, puis partent toutes seules. */
const file = () => Api.lire('file', []);
let envoiEnCours = false;
async function envoyerFile() {
  if (envoiEnCours || !jeton()) return; envoiEnCours = true;
  try {
    while (file().length) {
      const s = file()[0], r = await Api.appel('seance', s);
      if (r.err === 'reseau' || r.err === 'compte') return;
      Api.garder('file', file().slice(1));
      if (r.err) toast('Une séance trop ancienne n’a pas pu être envoyée.'); else poser(r);
    }
  } finally { envoiEnCours = false; }
}
let relecture = 0;
async function rafraichir() {
  if (!jeton()) return;
  const n = ++relecture; await envoyerFile();
  const r = await Api.appel('etat');
  if (n !== relecture) return;
  if (r.err === 'compte') { deconnecter(); toast(erreurs.compte); return; }
  if (r.err) return;
  const avant = JSON.stringify(E); poser(r); if (avant !== JSON.stringify(E)) rendreSiCalme();
}
// ne redessine pas pendant qu'on écrit, qu'une feuille est ouverte ou qu'une séance est en cours
function rendreSiCalme() { const a = document.activeElement; if (feuille || ['joue', 'chat', 'editer'].includes(vue.nom) || a && /INPUT|TEXTAREA/.test(a.tagName)) { majNav(); return; } rendre(); }

/* faites = les séances de la semaine, celles en attente d'envoi comprises */
const lundi = () => lundiDe(aujourdhui());
function faites() { const l = E.lundi === lundi() ? E.faites.slice() : []; for (const s of file()) if (lundiDe(s.jour) === lundi() && !l.some(x => x.m === E.moi.id && x.s === s.seance)) l.push({ m: E.moi.id, s: s.seance, j: s.jour }); return l; }
function programme() { const p = E.prochain && E.prochain.semaine <= lundi() ? E.prochain : E.programme; return p ? p.data : { seances: [] }; }
const miennes = () => faites().filter(x => x.m === E.moi.id);
const estFaite = id => miennes().some(x => x.s === id);
const aFaire = () => programme().seances.find(s => !estFaite(s.id));
const nonLus = () => { const n = E.nonlus || { equipe: 0, prives: {} }; return { equipe: n.equipe, prive: Object.values(n.prives || {}).reduce((a, b) => a + b, 0) }; };

/* ---------- aller d'un écran à l'autre ; le bouton retour du téléphone marche */
function aller(nom, p = {}, remplace = false) {
  arreterSon(); feuille = null; vue = { nom, ...p }; if (Date.now() - quandToast > 500) $('#toast').hidden = true;
  history[remplace ? 'replaceState' : 'pushState']({ vue }, '', location.pathname); rendre();
}
addEventListener('popstate', e => {
  arreterSon();
  if (feuille) { feuille = null; history.pushState({ vue }, '', location.pathname); rendre(); return; }
  vue = e.state && e.state.vue || { nom: E && E.moi.coach ? 'suivi' : 'accueil' }; rendre();
});
const retour = () => history.state && history.length > 1 ? history.back() : aller(E && E.moi.coach ? 'suivi' : 'accueil', {}, true);
function ouvrir(f) { feuille = f; const v = $('.voile'); if (v) v.remove(); dessinerFeuille(); }
function fermer() { feuille = null; arreterSon(); const v = $('.voile'); if (v) v.remove(); rendre(); }

const ecrans = {}, feuilles = {}, actions = {};
const onglets = () => E.moi.coach ? [['suivi', 'suivi', 'Suivi'], ['programme', 'calendrier', 'Programme'], ['chat', 'bulle', 'Équipe'], ['seances', 'haltere', 'Séances']] : [['accueil', 'maison', 'Accueil'], ['seances', 'haltere', 'Séances'], ['chat', 'bulle', 'Équipe'], ['progres', 'courbe', 'Progrès']];
const nav = () => { const n = nonLus(), t = n.equipe + n.prive; return H`<nav aria-label="Menu">${onglets().map(([v, i, t2]) => H`<button data-a="onglet" data-v="${v}" class="${vue.nom === v ? 'y' : ''}" ${vue.nom === v ? brut('aria-current="page"') : ''}>${ico(i)}${t2}${v === 'chat' && t && vue.nom !== 'chat' ? H`<span class="point">${t > 99 ? '99' : t}</span>` : ''}</button>`)}</nav>`; };
function majNav() { const n = appli.querySelector('nav'); if (n && E) n.outerHTML = nav(); }
const cadre = (corps, menu = true) => H`${corps}${menu ? nav() : ''}`;

let dernierEcran = '';
function rendre() {
  const cle = JSON.stringify([vue.nom, vue.id, vue.fil]), page = $('.page'), y = cle === dernierEcran && page ? page.scrollTop : 0;
  if (!E || !jeton()) { if (!['porte', 'rejoindre', 'coacher', 'retrouver'].includes(vue.nom)) vue = { nom: 'porte' }; }
  else if (!ecrans[vue.nom] || ['porte', 'rejoindre', 'coacher', 'retrouver'].includes(vue.nom) || vue.nom === 'accueil' && E.moi.coach) vue = { nom: E.moi.coach ? 'suivi' : 'accueil' };
  appli.innerHTML = ecrans[vue.nom]().s;
  const p2 = $('.page'); if (p2 && y) p2.scrollTop = y;
  dernierEcran = cle; if (feuille) dessinerFeuille(); if (apres[vue.nom]) apres[vue.nom](); animer(); veiller();
}
const apres = {};
function dessinerFeuille() {
  const v = document.createElement('div'); v.className = 'voile'; v.innerHTML = H`<section class="feuille" role="dialog" aria-modal="true">${feuilles[feuille.nom](feuille)}</section>`.s;
  const w = $('.voile'), y = w ? w.firstChild.scrollTop : 0; if (w) { w.replaceWith(v); v.firstChild.style.animation = 'none'; v.firstChild.scrollTop = y; } else appli.append(v); animer();
}

/* ---------- les gestes dessinés bougent */
let boucle = 0;
function animer() {
  cancelAnimationFrame(boucle);
  const l = [...document.querySelectorAll('svg[data-geste]')]; if (!l.length) return;
  const calme = matchMedia('(prefers-reduced-motion:reduce)').matches; let dernier = 0;
  const pas = q => {
    if (q - dernier > 30) { dernier = q; for (const s of l) if (s.isConnected) { const g = EXOS.gestes[s.dataset.geste]; s.lastChild.innerHTML = EXOS.dessin(s.dataset.geste, calme ? .2 : (q / 1000 / g.s) % 1); } }
    if (!calme && l.some(s => s.isConnected)) boucle = requestAnimationFrame(pas);
  };
  boucle = requestAnimationFrame(pas);
}
const geste = (k, bouge) => EXOS.gestes[k] ? brut(`<svg viewBox="0 0 240 200" ${bouge ? `data-geste="${k}"` : ''} role="img" aria-label="Le geste en dessin">${bouge ? '<path d="M8 178H232" stroke="#3a3e46" stroke-width="2"/>' : ''}<g>${EXOS.dessin(k, .47)}</g></svg>`) : ico('haltere');

/* ---------- la porte d'entrée */
const lien = () => { const h = new URLSearchParams(location.hash.slice(1)); return { e: h.get('e'), coach: h.get('coach') }; };
let porte = {};
ecrans.porte = () => H`<main class="page porte"><img class="fond" src="img/salle.jpg" alt=""><span class="logo">HMG Fitness</span><div class="bas"><h1>Ton équipe à la salle</h1><p>Un vrai coach, une équipe de débutants, la même semaine pour tous.</p>
  <button class="btn" data-a="porte" data-v="rejoindre">J’ai une invitation</button><button class="btn s" data-a="porte" data-v="retrouver">J’ai déjà un compte</button><a class="btn v" href="../coach/">Je suis coach</a></div></main>`;
actions.porte = v => { porte = {}; aller(v); };
const teteRetour = t => H`<div class="tete"><button class="retour" data-a="retour" aria-label="Retour">${ico('retour')}</button><h1>${t}</h1></div>`;
actions.retour = retour;
const accord = H`<label class="case"><input type="checkbox" id="accord"><span>J’ai 16 ans ou plus et j’ai lu <a href="confidentialite/" target="_blank" rel="noopener">comment mes données sont utilisées</a>.</span></label><p class="doux" style="font-size:15px">Si tu as une douleur, tu t’arrêtes. En cas de problème de santé, demande d’abord à ton médecin.</p>`;
const choix = (l, action, y) => H`<div class="choix" role="radiogroup">${l.map(([v, t, petit]) => H`<button type="button" role="radio" data-a="${action}" data-v="${v}" class="${v === y ? 'y' : ''}" aria-checked="${v === y ? 'true' : 'false'}"><b>${t}</b>${petit ? H`<small>${petit}</small>` : ''}</button>`)}</div>`;
// coche sans redessiner, pour garder ce qui est déjà écrit
function cocher(b) { for (const x of b.parentNode.children) { x.classList.toggle('y', x === b); x.setAttribute('aria-checked', x === b); } }
const plusieurs = () => (porte.info.equipes || []).length > 1;
ecrans.rejoindre = () => H`<main class="page">${porte.info ? H`<div class="tete"><button class="retour" data-a="retour" aria-label="Retour">${ico('retour')}</button></div><div><h1>${plusieurs() ? H`${porte.info.coach} t’invite à t’entraîner` : H`${porte.info.coach} t’invite dans son équipe`}</h1><p class="doux" style="margin-top:10px;font-size:17px">${plusieurs() ? 'Choisis l’équipe qui correspond à ton objectif. Tu pourras en changer.' : H`${porte.info.equipe}. Objectif : ${but(porte.info).toLowerCase()}. ${pluriel(porte.info.membres, 'personne')} pour l’instant.`}</p></div>
  ${plusieurs() ? choix(porte.info.equipes.map(e => [e.invite, e.nom, but(e) + ', ' + combien(e.membres)]), 'choisirEquipe', porte.choix) : ''}
  <label class="champ" style="margin-top:14px"><span>Ton prénom</span><input type="text" id="nom" maxlength="20" autocomplete="given-name" placeholder="Comme l’équipe t’appelle"></label>${accord}<button class="btn" data-a="rejoindre">Rejoindre l’équipe</button>`
  : H`${teteRetour('Ton invitation')}<p class="doux">Le plus simple est d’ouvrir le lien envoyé par ton coach. Sinon, colle-le ici.</p><label class="champ"><span>Lien ou code d’invitation</span><input type="text" id="invite" autocomplete="off" autocapitalize="characters" value="${porte.code || ''}"></label><button class="btn" data-a="voirInvite">Continuer</button>`}</main>`;
actions.choisirEquipe = (v, b) => { porte.choix = v; cocher(b); };
async function voirInvite(code) { porte = { code }; const r = await Api.appel('voir', { invite: code }); if (probleme(r)) return; porte = { code, info: r }; rendre(); }
actions.voirInvite = () => { const v = $('#invite').value, m = v.match(/[#&]e=([^&\s]+)/); return voirInvite(m ? m[1] : v); };
function entrer(r) { Api.garder('jeton', r.jeton); poser(r.etat); if (r.code) Api.garder('code', r.code); porte = {}; }
actions.rejoindre = async () => {
  const nom = $('#nom').value; if (plusieurs() && !porte.choix) return toast('Choisis ton équipe.'); if (!nom.trim()) return toast(erreurs.nom);
  if (!$('#accord').checked) return toast('Coche la case pour continuer.');
  const r = await Api.appel('rejoindre', { invite: porte.choix || porte.code, nom }); if (probleme(r)) return; entrer(r); aller('code', {}, true);
};
const champsEquipe = () => H`<div class="champ"><span>L’objectif de l’équipe</span>${choix(Object.entries(BUTS), 'objectif', porte.objectif)}</div><label class="champ"><span>Le nom de l’équipe</span><input type="text" id="equipe" maxlength="40" autocomplete="off" placeholder="Les potes du samedi"></label>`;
actions.objectif = (v, b) => { porte.objectif = v; cocher(b); };
const equipeOk = () => { const t = !porte.objectif ? 'Choisis l’objectif de l’équipe.' : !$('#equipe').value.trim() ? 'Donne un nom à l’équipe.' : ''; if (t) toast(t); return !t; };
ecrans.coacher = () => H`<main class="page"><div class="tete"><span class="logo" style="position:static">HMG Fitness</span></div><h1>Crée ton équipe</h1><p class="doux">Tu seras le coach. Un premier programme pour débutants est déjà prêt, tu pourras tout changer.</p>
  <label class="champ"><span>Ton prénom</span><input type="text" id="nom" maxlength="20" autocomplete="given-name"></label>${champsEquipe()}<p class="doux" style="font-size:15px">Tes amis n’ont pas tous le même objectif ? Tu pourras ouvrir d’autres équipes juste après.</p>${accord}<button class="btn" data-a="creer">Créer l’équipe</button></main>`;
actions.creer = async () => {
  const nom = $('#nom').value, equipe = $('#equipe').value;
  if (!nom.trim()) return toast(erreurs.nom); if (!equipeOk()) return; if (!$('#accord').checked) return toast('Coche la case pour continuer.');
  const r = await Api.appel('creer', { cle: porte.cle, nom, equipe, objectif: porte.objectif, programme: EXOS.depart(porte.objectif) }); if (probleme(r)) return; entrer(r); aller('code', {}, true);
};
ecrans.retrouver = () => H`<main class="page">${teteRetour('Retrouver ton compte')}<p class="doux">Entre ton code de secours. Il est dans ton profil, sur le téléphone où tu utilises déjà l’appli.</p><label class="champ"><span>Code de secours</span><input type="text" id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX"></label><button class="btn" data-a="retrouver">Ouvrir mon compte</button></main>`;
actions.retrouver = async () => { const code = $('#code').value, r = await Api.appel('retrouver', { code }); if (probleme(r)) return; entrer(r); Api.garder('code', code.toUpperCase().replace(/[^0-9A-Z]/g, '')); aller(E.moi.coach ? 'suivi' : 'accueil', {}, true); };
const codeLisible = () => (Api.lire('code') || '').replace(/(.{4})(?=.)/g, '$1-');
const installee = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, iphone = () => /iPhone|iPad/.test(navigator.userAgent);
let invitation = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); invitation = e; });
const aideInstall = () => iphone() ? H`Dans Safari, touche le bouton Partager, puis « Sur l’écran d’accueil ». L’appli s’ouvrira ensuite avec ton code de secours.` : H`Dans le menu du navigateur, touche « Installer l’application » ou « Ajouter à l’écran d’accueil ».`;
ecrans.code = () => H`<main class="page"><div class="tete"></div><h1>Bienvenue ${E.moi.nom} !</h1><p class="doux" style="font-size:17px">Garde ce code. Il sert à retrouver ton compte si tu changes de téléphone ou si tu installes l’appli.</p><div class="code">${codeLisible()}</div><button class="btn s" data-a="copierCode">Copier le code</button>
  ${installee() ? '' : H`<div class="carte"><div><b>Mets l’appli sur ton écran d’accueil</b><small style="margin-top:4px">${aideInstall()}</small></div></div>`}<div style="flex:1"></div><button class="btn" data-a="onglet" data-v="${E.moi.coach ? 'suivi' : 'accueil'}">C’est noté, on y va</button></main>`;
async function copier(t, dit) { try { await navigator.clipboard.writeText(t); toast(dit); } catch { toast('Appuie longtemps dessus pour le copier.'); } }
actions.copierCode = () => copier(codeLisible(), 'Code copié.');
actions.onglet = v => aller(v, {}, onglets().some(o => o[0] === vue.nom) || vue.nom === 'code');

/* ---------- accueil du membre */
function semaine() {
  const l = lundi(), a = aujourdhui(), j = new Set(miennes().map(x => x.j));
  return H`<div class="sem" aria-label="Ta semaine">${'LMMJVSD'.split('').map((c, i) => { const d = plusJours(l, i); return H`<span class="${(j.has(d) ? 'd ' : '') + (d === a ? 'n' : '')}">${c}<i>${jourDe(d).getDate()}</i></span>`; })}</div>`;
}
const boutonProfil = () => H`<button data-a="profil" aria-label="Mon profil">${av(membre(E.moi.id))}</button>`;
function carteSeance() {
  const p = programme(), s = cours ? p.seances.find(x => x.id === cours.sid) || { id: cours.sid, titre: cours.titre, exos: cours.exos } : aFaire(), n = p.seances.length;
  if (!s) return H`<div class="grande"><img src="img/duo.jpg" alt=""><h2>${n ? 'Ta semaine est faite' : 'Le programme arrive'}</h2><p>${n ? 'Bravo. Repose-toi, la prochaine semaine commence lundi.' : 'Ton coach prépare les premières séances.'}</p>${n ? H`<button class="btn" data-a="onglet" data-v="chat">Voir l’équipe</button>` : ''}</div>`;
  const i = p.seances.findIndex(x => x.id === s.id);
  return H`<div class="grande"><img src="img/duo.jpg" alt=""><h2>${s.titre}</h2><p>${i >= 0 ? `Séance ${i + 1} sur ${n}, environ ` : 'Environ '}${Seance.minutes(s)} minutes</p>${cours ? H`<button class="btn" data-a="reprendre">Reprendre</button>` : H`<button class="btn" data-a="seance" data-v="${s.id}">Commencer</button>`}</div>`;
}
function dejaFaite(id) {
  const l = [...new Set(faites().filter(x => x.s === id && x.m !== E.moi.id).map(x => x.m))].map(membre).filter(Boolean);
  return H`<button class="carte" data-a="onglet" data-v="chat"><div><b>${l.length ? (l.length > 1 ? pluriel(l.length, 'personne') + ' l’ont déjà faite' : l[0].nom + ' l’a déjà faite') : 'Personne ne l’a encore faite'}</b><small>dans ton équipe</small></div>${l.length ? H`<span class="pile">${l.slice(0, 4).map(m => av(m))}</span>` : ico('fleche')}</button>`;
}
function motDuCoach() {
  const p = programme(), c = coach(); if (!c || !p.mot && !p.voix) return '';
  return H`<div class="carte">${av(c)}<div><b>${c.nom}, coach</b>${p.mot ? H`<small>${p.mot}</small>` : ''}</div>${p.voix ? H`<button class="lec" data-a="ecouter" data-v="${p.voix}" aria-label="Écouter le message">${LECTURE}</button>` : ''}</div>`;
}
ecrans.accueil = () => { const s = aFaire(), n = nonLus();
  return cadre(H`<main class="page"><div class="tete"><h1>Salut ${E.moi.nom}</h1>${boutonProfil()}</div>${semaine()}${carteSeance()}
    ${n.prive ? H`<button class="carte" data-a="prive" data-v="${E.moi.id}">${av(coach())}<div><b>${coach().nom} t’a écrit</b><small>Message privé</small></div><span class="point">${n.prive}</span></button>` : ''}${s && !cours ? dejaFaite(s.id) : ''}${motDuCoach()}${file().length ? H`<p class="doux" style="text-align:center;font-size:15px">Une séance attend le réseau pour partir.</p>` : ''}</main>`); };

/* ---------- les séances de la semaine */
const rond = y => H`<span class="${'rond ' + (y ? 'y' : '')}" ${y ? brut('role="img" aria-label="Faite"') : ''}></span>`;
ecrans.seances = () => { const p = programme(), pr = E.prochain && E.prochain.semaine > lundi() ? E.prochain : null, f = miennes().length;
  return cadre(H`<main class="page"><div class="tete"><h1>Séances</h1>${boutonProfil()}</div><p class="doux">Semaine du ${dateFr(lundi())}${p.seances.length ? H`, ${f} sur ${p.seances.length} ${f > 1 ? 'faites' : 'faite'}` : ''}</p>
    ${cours ? H`<button class="carte" data-a="reprendre"><div><b>${cours.titre}</b><small>Séance commencée</small></div><span class="puce b">Reprendre</span></button>` : ''}
    ${p.seances.map(s => H`<button class="carte" data-a="seance" data-v="${s.id}"><span class="mini">${geste((s.exos.find(e => EXOS.gestes[e.k] && EXOS.par[e.k].zone !== 'Échauffement') || s.exos[0]).k)}</span><div><b style="font-size:18px">${s.titre}</b><small>${pluriel(s.exos.length, 'exercice')}, environ ${Seance.minutes(s)} min</small></div>${rond(estFaite(s.id))}</button>`)}
    ${p.seances.length ? '' : H`<p class="vide">Ton coach prépare le programme.</p>`}${motDuCoach()}
    ${pr ? H`<h2 class="sous">La semaine prochaine</h2>${pr.data.seances.map(s => H`<div class="carte"><div><b>${s.titre}</b><small>${s.exos.map(e => e.nom).join(', ')}</small></div></div>`)}` : ''}</main>`); };
actions.seance = v => aller('seance', { id: v });
ecrans.seance = () => { const s = programme().seances.find(x => x.id === vue.id); if (!s) return H`<main class="page">${teteRetour('Séance')}<p class="vide">Cette séance n’est plus au programme.</p></main>`;
  return H`<main class="page">${teteRetour(s.titre)}<p class="doux">${pluriel(s.exos.length, 'exercice')}, environ ${Seance.minutes(s)} minutes</p>
    <div>${s.exos.map(e => H`<button class="ex" data-a="fiche" data-v="${e.k}" data-w="${e.nom}"><span class="mini">${geste(e.k)}</span><div><b>${e.nom}</b><small>${quoiFaire(e)}${e.conseil ? H`. ${e.conseil}` : ''}</small></div></button>`)}</div>
    <div style="flex:1"></div>${estFaite(s.id) ? H`<p class="doux" style="text-align:center">Tu l’as déjà faite cette semaine.</p>` : ''}<div style="position:sticky;bottom:0"><button class="btn" data-a="commencer" data-v="${s.id}">${estFaite(s.id) ? 'La refaire' : 'Commencer'}</button></div></main>`; };
feuilles.fiche = f => { const e = EXOS.par[f.k]; return H`<h2>${e ? e.nom : f.titre}</h2>${e ? H`<div style="background:var(--k2);border-radius:22px"><svg viewBox="0 0 240 200" data-geste="${e.k}" style="display:block;width:100%;max-height:250px"><g>${brut(EXOS.dessin(e.k, .47))}</g></svg></div><p class="doux">${e.zone}. ${e.mat}.</p><ol class="etapes">${e.etapes.map((t, i) => H`<li><span>${i + 1}</span><span>${t}</span></li>`)}</ol><p><b>À éviter :</b> ${e.piege}</p>` : H`<p class="doux">Cet exercice a été ajouté par ton coach. Pose-lui ta question si tu as un doute.</p>`}<button class="btn s" data-a="fermer">Fermer</button>`; };
actions.fiche = (k, b) => ouvrir({ nom: 'fiche', k, titre: b.dataset.w });
actions.fermer = fermer;

/* ---------- la séance en cours */
const garderCours = () => Api.garder('cours', cours);
let son = null, ctx = null;
function reveillerSon() { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); if (!son) { son = new Audio(); son.preload = 'auto'; } } catch { /* pas de son sur cet appareil */ } }
function bip() { try { if (navigator.vibrate) navigator.vibrate([90, 60, 90]); if (!ctx) return; [0, .22].forEach((d, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + d; o.frequency.value = i ? 1040 : 780; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .18); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .2); }); } catch { /* idem */ } }
const lancer = async id => {
  const s = programme().seances.find(x => x.id === id); if (!s) return;
  reveillerSon(); cours = Seance.creer(s, aujourdhui(), E.charges); garderCours(); aller('joue', {}, vue.nom === 'seance'); prechargerVoix(); direConsigne();
};
actions.commencer = v => cours && cours.sid !== v && cours.exos.some(e => e.faites) ? ouvrir({ nom: 'remplacerCours', id: v }) : lancer(v);
feuilles.remplacerCours = f => H`<h2>Une séance est déjà commencée</h2><p class="doux">« ${cours.titre} » n’est pas terminée. Si tu en commences une autre, elle sera perdue.</p><button class="btn" data-a="reprendre">Reprendre « ${cours.titre} »</button><button class="btn s" data-a="lancer" data-v="${f.id}">Commencer l’autre</button>`;
actions.lancer = v => { feuille = null; return lancer(v); };
actions.reprendre = () => { reveillerSon(); aller('joue'); prechargerVoix(); };
const segments = () => H`<div class="seg" role="img" aria-label="Exercice ${cours.i + 1} sur ${cours.exos.length}">${cours.exos.map((e, i) => H`<i class="${i < cours.i || cours.phase === 'fin' ? 'y' : i === cours.i ? 'y' : ''}" ${i === cours.i && cours.phase !== 'fin' ? brut('style="opacity:.75"') : ''}></i>`)}</div>`;
function sceneExo(e) {
  if (e.video) return H`<video src="${Api.videoUrl(e.video)}" autoplay muted loop playsinline></video>`;
  if (vue.photo !== false && e.k === 'squat') return H`<img class="photo" src="img/squat.jpg" alt="Une femme fait un squat avec un haltère">`;
  return H`<img class="flou" src="img/salle.jpg" alt="">${EXOS.gestes[e.k] ? geste(e.k, true) : ''}`;
}
const consigne = e => e.conseil || (EXOS.par[e.k] ? EXOS.par[e.k].etapes[1] : '');
ecrans.joue = () => {
  if (!cours) return ecrans[E.moi.coach ? 'suivi' : 'accueil']();
  if (cours.phase === 'fin') return finSeance();
  const e = Seance.exo(cours), c = coach(), barre = H`<div class="barre">${segments()}<div><button class="rb" data-a="quitterSeance" aria-label="Quitter la séance">${ico('fermer')}</button><button class="rb" data-a="optionsExo" aria-label="Autres choix">${ico('change')}</button></div></div>`;
  if (cours.phase === 'repos') { const r = Seance.reste(cours);
    return H`<main class="joue">${barre}<div class="repos"><p style="font-size:20px;font-weight:600">Repos</p><div class="compte" id="compte" role="timer">${r}</div><div class="jauge"><i id="jauge" style="width:${100 * r / cours.total}%"></i></div><p class="doux">Ensuite</p><h2>${e.nom}</h2><p class="doux">Série ${cours.s} sur ${e.series}, ${e.temps ? temps(e.reps) : pluriel(e.reps, 'répétition')}${e.kg ? H`, ${kilo(e.kg)}` : ''}</p></div>
      <div class="bas2" style="margin-top:0"><div class="duo"><button class="btn s" data-a="plusRepos">+ 15 secondes</button><button class="btn" data-a="finRepos">Je suis prêt</button></div></div></main>`; }
  const chrono = cours.phase === 'chrono';
  return H`<main class="joue"><div class="scene">${sceneExo(e)}${barre}</div><div class="bas2"><h1>${e.nom}</h1>
    <div class="trois"><div><b id="compte">${e.temps ? temps(chrono ? Seance.reste(cours) : e.reps) : e.reps}</b><small>${e.temps ? (chrono ? 'il reste' : 'durée') : 'répétitions'}</small></div><div><b>${cours.s} / ${e.series}</b><small>série</small></div><div><b>${temps(e.repos)}</b><small>repos</small></div></div>
    ${aPoids(e) ? H`<div class="pas"><button data-a="poids" data-v="-1" aria-label="Moins lourd">${ico('moins')}</button><button data-a="saisirPoids" style="display:block"><b>${e.kg ? kilo(e.kg) : 'Noter ma charge'}</b><small>${e.kg ? 'ta charge' : 'en kilos'}</small></button><button data-a="poids" data-v="1" aria-label="Plus lourd">${ico('plus')}</button></div>` : ''}
    <div class="carte">${av(c)}<button data-a="fiche" data-v="${e.k || ''}" data-w="${e.nom}" style="flex:1"><b>${c.nom}, coach</b><small>${consigne(e) || 'Prends ton temps, le geste d’abord.'}</small></button>${e.voix ? H`<button class="lec" data-a="ecouter" data-v="${e.voix}" aria-label="Écouter la consigne">${LECTURE}</button>` : ''}</div>
    ${e.temps ? (chrono ? H`<button class="btn s" data-a="stopChrono">Arrêter</button>` : H`<button class="btn" data-a="chrono">Démarrer ${temps(e.reps)}</button>`) : H`<button class="btn" data-a="serie">${cours.s === e.series ? 'Dernière série faite' : 'Série faite'}</button>`}</div></main>`;
};
const aPoids = e => EXOS.par[e.k] ? EXOS.par[e.k].poids : !e.temps;
const suite = f => (...a) => { f(...a); garderCours(); rendre(); };
actions.serie = suite(() => { reveillerSon(); const i = cours.i; Seance.serieFaite(cours); if (cours.i !== i && cours.phase === 'serie') direConsigne(); });
actions.chrono = suite(() => { reveillerSon(); Seance.chrono(cours); });
actions.stopChrono = suite(() => Seance.arreterChrono(cours));
actions.plusRepos = suite(() => Seance.plusDeRepos(cours, 15));
actions.finRepos = suite(() => { Seance.finRepos(cours); if (cours.s === 1) direConsigne(); });
actions.poids = suite(v => { const e = Seance.exo(cours), n = +v, p = Seance.pas(n < 0 ? (e.kg || 0) - .1 : e.kg); e.kg = Seance.charge(Math.round(((e.kg || 0) + n * p) * 2) / 2); });
actions.saisirPoids = () => { ouvrir({ nom: 'poids' }); $('#kg').focus(); };
feuilles.poids = () => H`<h2>Ta charge</h2><p class="doux">Le poids que tu utilises, en kilos. L’appli te le proposera la prochaine fois.</p><input type="text" id="kg" inputmode="decimal" maxlength="5" autocomplete="off" aria-label="Charge en kilos" value="${Seance.exo(cours).kg ? String(Seance.exo(cours).kg).replace('.', ',') : ''}"><button class="btn" data-a="poidsOui">Enregistrer</button><button class="btn v" data-a="fermer">Annuler</button>`;
actions.poidsOui = () => { const v = $('#kg').value.trim().replace(',', '.'), n = v === '' ? null : Number(v); if (n !== null && !(n >= 0 && n <= 400)) return toast('Écris un nombre entre 0 et 400.'); Seance.exo(cours).kg = n && Math.round(n * 4) / 4; garderCours(); fermer(); };
actions.quitterSeance = () => ouvrir({ nom: 'quitter' });
feuilles.quitter = () => H`<h2>Faire une pause ?</h2><p class="doux">Ta séance reste gardée. Tu pourras la reprendre où tu en es.</p><button class="btn" data-a="pause">Mettre en pause</button>${cours.exos.some(e => e.faites) ? H`<button class="btn s" data-a="finirIci">Finir ici et l’envoyer</button>` : ''}<button class="btn v d" data-a="abandonner">Abandonner la séance</button><button class="btn v" data-a="fermer">Continuer</button>`;
const sortir = () => { feuille = null; aller(E.moi.coach ? 'seances' : 'accueil', {}, true); };
actions.pause = sortir;
actions.abandonner = () => { cours = null; garderCours(); sortir(); };
actions.finirIci = () => { cours.phase = 'fin'; garderCours(); fermer(); };
actions.optionsExo = () => ouvrir({ nom: 'options' });
feuilles.options = () => { const e = Seance.exo(cours), alt = (EXOS.par[e.k] ? EXOS.par[e.k].alt : []).map(k => EXOS.par[k]);
  return H`<h2>${e.nom}</h2>${EXOS.par[e.k] ? H`<button class="btn s" data-a="fiche" data-v="${e.k}">Voir le geste</button>` : ''}${alt.length ? H`<p class="sous">La machine est prise ?</p><p class="doux">Fais un de ces exercices à la place.</p>${alt.map(a => H`<button class="carte" data-a="remplacerExo" data-v="${a.k}"><span class="mini">${geste(a.k)}</span><div><b>${a.nom}</b><small>${a.mat}</small></div>${ico('fleche')}</button>`)}` : ''}
    <div class="duo"><button class="btn s" data-a="reculer" ${cours.i === 0 && cours.s === 1 ? brut('disabled') : ''}>Précédent</button><button class="btn s" data-a="sauter">Passer</button></div><button class="btn v" data-a="fermer">Fermer</button>`; };
const etFermer = f => (...a) => { f(...a); garderCours(); feuille = null; rendre(); };
actions.remplacerExo = etFermer(k => { Seance.remplacer(cours, EXOS.neuf(k, 3, EXOS.par[k].temps ? 30 : 10, 60), E.charges); });
actions.reculer = etFermer(() => { if (cours.s > 1) { cours.s--; Seance.exo(cours).faites = cours.s - 1; cours.phase = 'serie'; } else Seance.reculer(cours); });
actions.sauter = etFermer(() => Seance.sauter(cours));
// le compte à rebours
setInterval(() => {
  if (!cours || vue.nom !== 'joue' || !['repos', 'chrono'].includes(cours.phase)) return;
  const r = Seance.reste(cours);
  if (r > 0) { const z = $('#compte'), j = $('#jauge'); if (z) z.textContent = cours.phase === 'repos' ? r : temps(r); if (j) j.style.width = 100 * r / cours.total + '%'; return; }
  bip();
  if (cours.phase === 'repos') { Seance.finRepos(cours); garderCours(); if (cours.s === 1) direConsigne(); }
  else { cours.phase = 'serie'; Seance.serieFaite(cours); garderCours(); }
  rendre();
}, 250);
// l'écran reste allumé pendant la séance
let veille = null;
async function veiller() { const il = vue.nom === 'joue' && cours && cours.phase !== 'fin'; try { if (il && !veille && navigator.wakeLock) { veille = await navigator.wakeLock.request('screen'); veille.addEventListener('release', () => veille = null); } else if (!il && veille) { await veille.release(); veille = null; } } catch { veille = null; } }

function finSeance() {
  const l = Seance.bilan(cours), r = cours.ressenti || 0;
  return H`<main class="page"><div class="tete"><button class="retour" data-a="onglet" data-v="${E.moi.coach ? 'seances' : 'accueil'}" aria-label="Plus tard">${ico('fermer')}</button></div><h1 style="font-size:40px">Séance terminée</h1><p class="doux" style="font-size:17px">${l.length ? H`${cours.titre}, ${pluriel(l.length, 'exercice fait', 'exercices faits')}.` : 'Tu n’as validé aucun exercice.'}</p>
    ${l.length ? H`<p class="sous">C’était comment ?</p><div class="choix3">${['Facile', 'Bien', 'Dur'].map((t, i) => H`<button data-a="ressenti" data-v="${i + 1}" class="${r === i + 1 ? 'y' : ''}" aria-pressed="${r === i + 1 ? 'true' : 'false'}">${t}</button>`)}</div>
    <label class="champ"><span>Un mot pour l’équipe</span><textarea id="mot" rows="2" maxlength="300" placeholder="Facultatif">${cours.mot || ''}</textarea></label><div style="flex:1"></div><button class="btn" data-a="envoyerSeance">Envoyer à l’équipe</button>` : H`<div style="flex:1"></div><button class="btn d s" data-a="abandonner">Supprimer la séance</button>`}</main>`;
}
actions.ressenti = v => { cours.ressenti = +v; cours.mot = $('#mot').value; garderCours(); rendre(); };
actions.envoyerSeance = async () => {
  if (!cours) return;
  const s = { jour: cours.jour, seance: cours.sid, titre: cours.titre, data: Seance.bilan(cours), ressenti: cours.ressenti || 2, mot: $('#mot').value.trim() };
  if (!Api.garder('file', [...file(), s])) return toast('Le téléphone n’a plus de place pour garder la séance.');
  cours = null; garderCours(); await envoyerFile();
  toast(file().length ? 'Pas de réseau. Ta séance est gardée et partira toute seule.' : 'C’est envoyé. Bravo !'); aller(E.moi.coach ? 'seances' : 'accueil', {}, true);
};

/* ---------- la voix du coach */
const sons = {};
async function chercherVoix(id) {
  if (sons[id]) return sons[id];
  let c = null; try { c = await caches.open('hmg-voix'); const x = await c.match('/voix/' + id); if (x) return sons[id] = URL.createObjectURL(await x.blob()); } catch { c = null; }
  const r = await Api.appel('voix', { id }, 30000); if (r.err) return null;
  const b = new Blob([Uint8Array.from(atob(r.son), x => x.charCodeAt(0))], { type: r.type });
  if (c) c.put('/voix/' + id, new Response(b, { headers: { 'content-type': r.type } })).catch(() => {});
  return sons[id] = URL.createObjectURL(b);
}
async function prechargerVoix() { if (cours) for (const e of cours.exos) if (e.voix) await chercherVoix(e.voix); }
let enLecture = null;
function marquer() { for (const b of document.querySelectorAll('[data-a=ecouter]')) { const y = b.dataset.v === enLecture; b.innerHTML = (y ? PAUSE : LECTURE).s; } }
function arreterSon() { if (son && enLecture) { son.pause(); enLecture = null; } }
async function jouer(id) {
  const url = await chercherVoix(id); if (!url) { toast(erreurs.reseau); return; }
  if (!son) son = new Audio();
  son.src = url; enLecture = id; marquer(); son.onended = son.onerror = () => { enLecture = null; marquer(); };
  try { await son.play(); } catch { enLecture = null; marquer(); }
}
actions.ecouter = id => { if (enLecture === id) { arreterSon(); marquer(); } else { arreterSon(); reveillerSon(); return jouer(id); } };
function direConsigne() { const e = cours && cours.phase !== 'fin' && Seance.exo(cours); if (e && e.voix) jouer(e.voix); }

/* ---------- l'équipe : chat, messages privés */
const filCle = () => vue.fil || '';
ecrans.chat = () => { const n = nonLus(), me = E.moi, prive = vue.fil, qui = prive && me.coach ? membre(prive) : null;
  if (prive && me.coach && !qui) vue = { nom: 'chat', liste: true };   // parti, ou dans une autre équipe
  if (vue.liste) return cadre(H`<div class="chat"><div class="haut">${hautChat(n)}</div><div class="page" style="padding-top:12px">${E.membres.filter(m => !m.coach).map(m => { const q = (E.questions || []).find(x => x.m === m.id), k = (E.nonlus.prives || {})[m.id]; return H`<button class="carte" data-a="prive" data-v="${m.id}">${av(m)}<div><b>${m.nom}</b><small>${q ? q.texte.slice(0, 80) : 'Écrire en privé'}</small></div>${k ? H`<span class="point">${k}</span>` : ico('fleche')}</button>`; })}${E.membres.length < 2 ? H`<p class="vide">Personne n’a encore rejoint ton équipe.</p>` : ''}</div></div>`);
  return cadre(H`<div class="${'chat ' + (qui ? '' : 'sousnav')}"><div class="haut">${qui ? H`<div class="tete"><button class="retour" data-a="retour" aria-label="Retour">${ico('retour')}</button>${av(qui)}<h1 style="font-size:23px">${qui.nom}</h1><a class="puce s" href="${'https://wa.me/?text=' + encodeURIComponent(`Salut ${qui.nom}, tu viens t’entraîner avec nous cette semaine ? ${lienAppli()}`)}" target="_blank" rel="noopener">WhatsApp</a></div>` : hautChat(n)}</div>
    <div class="msgs" id="msgs" role="log" aria-label="Messages"></div><form class="ecrire" data-f="ecrire"><textarea id="texte" rows="1" maxlength="1000" aria-label="Ton message" placeholder="${prive ? (me.coach ? 'Écrire à ' + (qui ? qui.nom : '') : 'Écrire à ' + coach().nom) : 'Écrire à l’équipe'}">${vue.texte || ''}</textarea><button class="envoi" aria-label="Envoyer">${ico('envoi')}</button></form></div>`, !qui); };
function hautChat(n) {
  const prive = vue.fil || vue.liste;
  return H`<button class="tete" data-a="equipe"><span class="pile" style="padding-left:10px">${E.membres.slice(0, 3).map(m => av(m))}</span><span style="flex:1"><b style="font-size:19px;display:block;overflow-wrap:anywhere;line-height:1.15">${E.equipe.nom}</b><small>${but(E.equipe)}, ${pluriel(E.membres.length, 'membre')}</small></span>${ico('fleche')}</button>
    <div class="onglets"><button data-a="filEquipe" class="${prive ? '' : 'y'}">Équipe</button><button data-a="filPrive" class="${prive ? 'y' : ''}">${E.moi.coach ? 'En privé' : 'Coach'}${n.prive && !prive ? H`<span class="point">${n.prive}</span>` : ''}</button></div>`;
}
actions.filEquipe = () => aller('chat', {}, true);
actions.filPrive = () => E.moi.coach ? aller('chat', { liste: true }, true) : aller('chat', { fil: E.moi.id }, true);
actions.prive = v => aller('chat', { fil: v });
apres.chat = () => { if (vue.liste) return; if (fil.cle !== filCle()) fil = { cle: filCle(), liste: null, sig: '' }; dessinerFil(true); chargerFil(); };
const heure = q => new Date(q).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
function jourMsg(q) { const d = iso(new Date(q)), n = ecart(d, aujourdhui()); return n === 0 ? 'Aujourd’hui' : n === 1 ? 'Hier' : dateFr(d, { weekday: 'long', day: 'numeric', month: 'long' }); }
function bulle(m) {
  const a = membre(m.m), moi = m.m === E.moi.id, nom = a ? a.nom : 'Ancien membre';
  if (m.g === 'arrivee') return H`<p class="note">${moi ? 'Tu as rejoint l’équipe' : nom + ' a rejoint l’équipe'}</p>`;
  const corps = m.g === 'seance' ? H`<span class="at">${m.t}<small>Séance terminée</small></span>${m.x}` : m.g === 'programme' ? H`${m.x || 'Le programme est prêt.'}<span class="at">Semaine du ${dateFr(m.t)}<small>Nouveau programme</small></span>` : m.x;
  return H`<div class="${'mg ' + (moi ? 'me' : '')}">${moi ? '' : av(a)}<button class="bu" data-a="message" data-v="${m.id}">${moi ? '' : H`<b>${nom}${a && a.coach ? ', coach' : ''}</b>`}${corps}</button>${m.b || m.g === 'seance' && !moi ? H`<button class="${'bv ' + (m.moi ? 'y' : '')}" data-a="bravo" data-v="${m.id}" aria-pressed="${m.moi ? 'true' : 'false'}" aria-label="Bravo">${ico('coeur')}${m.b ? m.b + ' bravo' + (m.b > 1 ? 's' : '') : 'Bravo'}</button>` : ''}</div>`;
}
function dessinerFil(forcer) {
  const z = $('#msgs'); if (!z) return;
  const enBas = forcer || z.scrollHeight - z.scrollTop - z.clientHeight < 90;
  if (!fil.liste) { z.innerHTML = '<p class="vide">Chargement…</p>'; return; }
  let j = ''; const v = [];
  for (const m of fil.liste) { const d = jourMsg(m.q); if (d !== j) { j = d; v.push(H`<p class="note">${d}</p>`); } v.push(bulle(m)); }
  z.innerHTML = H`${v}${!fil.liste.length ? H`<p class="vide">${vue.fil ? (E.moi.coach ? 'Écris-lui un petit mot.' : 'Pose ta question à ton coach. Le reste de l’équipe ne voit pas ces messages.') : 'Aucun message pour l’instant.'}</p>` : ''}`.s;
  if (enBas) z.scrollTop = z.scrollHeight;
}
async function chargerFil() {
  const cle = filCle(), r = await Api.appel('fil', cle ? { fil: cle } : {});
  if (cle !== filCle() || vue.nom !== 'chat' || vue.liste) return;
  if (r.err === 'compte') { deconnecter(); return toast(erreurs.compte); }
  if (r.err) { if (!fil.liste) { const z = $('#msgs'); if (z) z.innerHTML = '<p class="vide">Pas de réseau. Les messages arriveront dès que possible.</p>'; } return; }
  if (cle) { if (E.nonlus.prives) delete E.nonlus.prives[cle]; } else E.nonlus.equipe = 0;
  const sig = JSON.stringify(r.messages) + aujourdhui(); if (sig === fil.sig) return;
  const premier = !fil.liste; fil = { cle, liste: r.messages, sig }; dessinerFil(premier);
  if (r.messages.some(m => !membre(m.m))) rafraichir();
}
async function ecrire() {
  const z = $('#texte'), texte = z.value.trim(); if (!texte) return;
  z.value = ''; taille(z);
  const r = await Api.appel('ecrire', { texte, ...(filCle() ? { fil: filCle() } : {}) });
  if (probleme(r)) { if (!z.value) { z.value = texte; taille(z); } return; }
  vue.texte = ''; await chargerFil(); const m = $('#msgs'); if (m) m.scrollTop = m.scrollHeight;
}
const taille = z => { z.style.height = 'auto'; z.style.height = Math.min(130, z.scrollHeight + 2) + 'px'; };
actions.bravo = async id => { if (!probleme(await Api.appel('bravo', { id: +id }))) await chargerFil(); };
actions.message = id => { const m = fil.liste.find(x => x.id === +id); if (m) ouvrir({ nom: 'message', m }); };
feuilles.message = ({ m }) => { const moi = m.m === E.moi.id, a = membre(m.m); return H`<h2>${moi ? 'Ton message' : 'Message ' + (a ? de(a.nom) : '')}</h2><p class="doux">${jourMsg(m.q)}, ${heure(m.q)}</p>${moi ? '' : H`<button class="btn b" data-a="bravoFerme" data-v="${m.id}">${ico('coeur')}${m.moi ? 'Retirer mon bravo' : 'Dire bravo'}</button>`}${m.x ? H`<button class="btn s" data-a="copierMsg">Copier le texte</button>` : ''}${moi || E.moi.coach && !vue.fil ? H`<button class="btn s d" data-a="effacer" data-v="${m.id}">Supprimer pour tout le monde</button>` : ''}<button class="btn v" data-a="fermer">Fermer</button>`; };
actions.bravoFerme = async id => { fermer(); await actions.bravo(id); };
actions.copierMsg = () => { const x = feuille.m.x; fermer(); return copier(x, 'Texte copié.'); };
actions.effacer = async id => { const r = await Api.appel('effacer', { id: +id }); fermer(); if (!probleme(r)) await chargerFil(); };

const lienAppli = () => 'https://hmgfitness.fr/appli/', lienInvite = () => (Api.local ? location.origin + location.pathname : lienAppli()) + '#e=' + E.equipe.invite;
const texteInvite = () => autres().length ? `On s’entraîne ensemble sur HMG Fitness. Choisis ton équipe ici : ${lienInvite()}` : `Rejoins l’équipe « ${E.equipe.nom} » sur HMG Fitness, on s’entraîne ensemble : ${lienInvite()}`;
feuilles.equipe = () => H`<div><h2>${E.equipe.nom}</h2><p class="doux" style="margin-top:6px">Objectif : ${but(E.equipe).toLowerCase()}</p></div><button class="btn b" data-a="inviter">${ico('partage')}Inviter quelqu’un</button><div>${E.membres.map(m => H`<div class="ex">${av(m)}<div><b>${m.nom}</b><small>${m.coach ? 'Coach' : pluriel(faites().filter(x => x.m === m.id).length, 'séance') + ' cette semaine'}</small></div>${E.moi.coach && !m.coach ? H`<button class="puce s" data-a="gerer" data-v="${m.id}">Gérer</button>` : ''}</div>`)}</div>${E.moi.coach ? H`<button class="btn s" data-a="reglerEquipe">Changer le nom ou l’objectif</button><button class="btn s" data-a="nouveauLien">Changer le lien d’invitation</button>` : boutonChanger()}<button class="btn v" data-a="fermer">Fermer</button>`;
actions.equipe = () => ouvrir({ nom: 'equipe' });
actions.inviter = async () => {
  if (navigator.share) { try { await navigator.share({ text: texteInvite() }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  ouvrir({ nom: 'inviter' });
};
feuilles.inviter = () => H`<h2>Inviter quelqu’un</h2><p class="doux">${autres().length ? 'Le même lien pour tout le monde. Chacun choisit son équipe en arrivant.' : 'Envoie ce lien. La personne choisit son prénom et entre dans l’équipe.'}</p><div class="code" style="font-size:16px;letter-spacing:0;overflow-wrap:anywhere">${lienInvite()}</div><button class="btn" data-a="copierLien">Copier le lien</button><a class="btn s" href="${'https://wa.me/?text=' + encodeURIComponent(texteInvite())}" target="_blank" rel="noopener">Envoyer par WhatsApp</a><button class="btn v" data-a="fermer">Fermer</button>`;
actions.copierLien = () => copier(lienInvite(), 'Lien copié.');
const question = (titre, texte, bouton, action, v = '') => ouvrir({ nom: 'question', titre, texte, bouton, action, v });
feuilles.question = f => H`<h2>${f.titre}</h2><p class="doux">${f.texte}</p><button class="btn s d" data-a="${f.action}" data-v="${f.v}">${f.bouton}</button><button class="btn v" data-a="fermer">Annuler</button>`;
actions.gerer = id => { const m = membre(id); question('Retirer ' + m.nom + ' ?', 'Son compte, ses séances et ses messages seront effacés. Tu ne pourras pas revenir en arrière.', 'Retirer de l’équipe', 'retirerOui', id); };
actions.retirerOui = async id => { const r = await Api.appel('retirer', { membre: id }); if (probleme(r)) return; poser(r); fermer(); toast('C’est fait.'); };
actions.nouveauLien = () => question('Changer le lien ?', 'L’ancien lien ne marchera plus. Les membres déjà là restent dans l’équipe.', 'Changer le lien', 'lienOui');
actions.lienOui = async () => { const r = await Api.appel('invitation'); if (probleme(r)) return; poser(r); ouvrir({ nom: 'inviter' }); };
actions.reglerEquipe = () => { porte.objectif = E.equipe.objectif || 'tout'; ouvrir({ nom: 'reglerEquipe' }); };
feuilles.reglerEquipe = () => H`<h2>L’équipe</h2><label class="champ"><span>Son nom</span><input type="text" id="saisie" maxlength="40" value="${E.equipe.nom}" autocomplete="off"></label><div class="champ"><span>Son objectif</span>${choix(Object.entries(BUTS), 'objectif', porte.objectif)}<p class="doux" style="font-size:15px;margin-top:8px">Le programme ne change pas tout seul. Pense à l’adapter.</p></div><button class="btn" data-a="reglerEquipeOui">Enregistrer</button><button class="btn v" data-a="fermer">Annuler</button>`;
feuilles.saisie = f => H`<h2>${f.titre}</h2><input type="text" id="saisie" maxlength="${f.max}" value="${f.valeur}" aria-label="${f.titre}" autocomplete="off"><button class="btn" data-a="${f.action}">Enregistrer</button><button class="btn v" data-a="fermer">Annuler</button>`;
actions.reglerEquipeOui = async () => { const r = await Api.appel('equipe', { nom: $('#saisie').value, objectif: porte.objectif }); if (probleme(r)) return; poser(r); fermer(); };

/* ---------- passer d'une équipe à l'autre : un membre en change, un coach ouvre une autre des siennes */
async function autreEquipe(op, a) {
  if (cours) { toast('Finis d’abord ta séance en cours.'); return false; }
  await envoyerFile(); if (file().length) { toast(erreurs.reseau); return false; }   // une séance gardée part d'abord dans son équipe
  const r = await Api.appel(op, a); if (probleme(r)) return false;
  relecture++; nouvelleEquipe(r); return true;
}
function nouvelleEquipe(etat) { recu = {}; semaineEditee = null; progres = null; fil = { cle: '', liste: null, sig: '' }; poser(etat); }
const boutonChanger = () => autres().length ? H`<button class="btn s" data-a="changer">${ico('change')}Changer d’équipe</button>` : '';
actions.changer = () => ouvrir({ nom: 'changer' });
feuilles.changer = () => H`<h2>Changer d’équipe</h2><p class="doux">Tu es dans « ${E.equipe.nom} ». Tes séances et tes messages privés avec ${coach().nom} te suivent.</p><div class="choix">${autres().map(e => H`<button data-a="changerOui" data-v="${e.invite}"><b>${e.nom}</b><small>${but(e)}, ${combien(e.membres)}</small></button>`)}</div><button class="btn v" data-a="fermer">Rester ici</button>`;
actions.changerOui = async v => { if (await autreEquipe('changer', { invite: v })) { aller('accueil', {}, true); toast(`Te voilà dans « ${E.equipe.nom} ».`); } };

/* ---------- progrès */
let progres = null;
ecrans.progres = () => {
  const l = progres || [], n = [...Array(8)].map((_, i) => plusJours(lundi(), (i - 7) * 7)), c = n.map(s => l.filter(x => x.semaine === s).length), max = Math.max(3, ...c);
  const ex = {}; for (const s of l) for (const e of s.data) if (e.kg) (ex[e.nom] = ex[e.nom] || []).push(e.kg);
  return cadre(H`<main class="page"><div class="tete"><h1>Tes progrès</h1>${boutonProfil()}</div>${progres === null ? H`<p class="vide">Chargement…</p>` : H`
    <div class="kpi" style="flex-direction:column;align-items:stretch"><div style="display:flex;align-items:flex-end;gap:12px"><b>${l.length}</b><small style="margin:0 0 4px">${l.length > 1 ? 'séances faites' : 'séance faite'}<br>depuis ton arrivée</small></div><div class="bars g" role="img" aria-label="${'Séances par semaine : ' + c.join(', ')}">${c.map((v, i) => H`<span class="${v ? '' : 'z'}"><i style="height:${Math.max(4, 88 * v / max)}px"></i>${i === 7 ? 'ici' : i % 2 ? jourDe(n[i]).getDate() + '/' + (jourDe(n[i]).getMonth() + 1) : brut('&nbsp;')}</span>`)}</div></div>
    ${Object.keys(ex).length ? H`<h2 class="sous">Tes charges</h2><div>${Object.entries(ex).map(([nom, k]) => H`<div class="ex"><div><b>${nom}</b><small>${k.length > 1 && k.at(-1) !== k[0] ? (k.at(-1) > k[0] ? `+ ${kilo(k.at(-1) - k[0])} depuis le début` : `Début à ${kilo(k[0])}`) : 'Première charge notée'}</small></div><b style="font-size:21px">${kilo(k.at(-1))}</b></div>`)}</div>` : ''}
    <h2 class="sous">Tes séances</h2>${l.length ? H`<div>${l.slice().reverse().slice(0, 40).map(s => H`<button class="ex" data-a="detail" data-v="${s.semaine + ' ' + s.seance}"><div><b>${s.titre}</b><small>${dateFr(s.jour, { weekday: 'long', day: 'numeric', month: 'long' })}${s.ressenti ? ', ' + ['facile', 'bien', 'dur'][s.ressenti - 1] : ''}</small></div>${ico('fleche')}</button>`)}</div>` : H`<p class="vide">Ta première séance s’affichera ici.</p>`}`}</main>`);
};
apres.progres = async () => { const r = await Api.appel('progres'); if (r.err) { if (progres === null && vue.nom === 'progres') { const v = $('.vide'); if (v) v.textContent = 'Pas de réseau. Réessaie dans un instant.'; } return; } const neuf = JSON.stringify(r.seances) !== JSON.stringify(progres); progres = r.seances; if (neuf && vue.nom === 'progres' && !feuille) rendre(); };
actions.detail = v => { const s = progres.find(x => x.semaine + ' ' + x.seance === v); if (s) ouvrir({ nom: 'detail', s }); };
feuilles.detail = ({ s }) => H`<h2>${s.titre}</h2><p class="doux">${dateFr(s.jour, { weekday: 'long', day: 'numeric', month: 'long' })}</p><div>${s.data.map(e => H`<div class="ex"><div><b>${e.nom}</b><small>${pluriel(e.s, 'série')} de ${EXOS.par[e.k] && EXOS.par[e.k].temps ? temps(e.r) : e.r}</small></div>${e.kg ? H`<b>${kilo(e.kg)}</b>` : ''}</div>`)}</div><button class="btn s d" data-a="oublier" data-v="${s.semaine + ' ' + s.seance}">Supprimer cette séance</button><button class="btn v" data-a="fermer">Fermer</button>`;
actions.oublier = async v => { const [semaine, seance] = v.split(' '), r = await Api.appel('oublier', { semaine, seance }); if (probleme(r)) return; poser(r); progres = progres.filter(x => x.semaine + ' ' + x.seance !== v); fermer(); };

/* ---------- profil */
actions.profil = () => ouvrir({ nom: 'profil' });
feuilles.profil = () => H`<div style="display:flex;align-items:center;gap:14px">${av(membre(E.moi.id))}<h2 style="flex:1">${E.moi.nom}</h2></div>
  <div class="duo"><label class="btn s">Ma photo<input type="file" id="photo" accept="image/*" hidden></label><button class="btn s" data-a="monNom">Mon prénom</button></div>${photos[E.moi.id] && membre(E.moi.id).p ? H`<button class="btn v" data-a="sansPhoto">Retirer ma photo</button>` : ''}
  <button class="btn b" data-a="inviter">${ico('partage')}Inviter un ami</button>${E.moi.coach ? '' : boutonChanger()}
  <p class="sous">Ton code de secours</p>${codeLisible() ? H`<div class="code">${codeLisible()}</div><button class="btn s" data-a="copierCode">Copier le code</button>` : H`<p class="doux">Ce code sert à ouvrir ton compte sur un autre téléphone.</p>`}<button class="btn v" data-a="codeNeuf">Créer un nouveau code</button>
  ${installee() ? '' : H`<div class="carte col"><b>Sur ton écran d’accueil</b><small>${aideInstall()}</small>${invitation ? H`<button class="puce" data-a="installer">Installer</button>` : ''}</div>`}
  <a class="btn s" href="confidentialite/" target="_blank" rel="noopener">Mes données et mes droits</a><button class="btn s" data-a="exporter">Télécharger mes données</button><button class="btn s" data-a="fermerCompte">Me déconnecter de ce téléphone</button><button class="btn s d" data-a="partir">${E.moi.coach ? 'Supprimer cette équipe' : 'Supprimer mon compte'}</button><button class="btn v" data-a="fermer">Fermer</button>`;
actions.monNom = () => ouvrir({ nom: 'saisie', titre: 'Ton prénom', valeur: E.moi.nom, max: 20, action: 'monNomOui' });
actions.monNomOui = async () => { const r = await Api.appel('profil', { nom: $('#saisie').value }); if (probleme(r)) return; poser(r); fermer(); };
async function maPhoto(f) {
  try {
    const u = URL.createObjectURL(f), i = new Image(); i.src = u; await i.decode();
    const c = document.createElement('canvas'), n = Math.min(i.naturalWidth, i.naturalHeight); c.width = c.height = 200;
    c.getContext('2d').drawImage(i, (i.naturalWidth - n) / 2, (i.naturalHeight - n) / 2, n, n, 0, 0, 200, 200); URL.revokeObjectURL(u);
    const r = await Api.appel('profil', { photo: c.toDataURL('image/jpeg', .82) }); if (probleme(r)) return; poser(r); await chercherPhotos(); fermer(); toast('Photo changée.');
  } catch { toast(erreurs.photo); }
}
actions.sansPhoto = async () => { const r = await Api.appel('profil', { photo: null }); if (probleme(r)) return; delete photos[E.moi.id]; Api.garder('photos', photos); poser(r); fermer(); };
actions.codeNeuf = () => question('Créer un nouveau code ?', 'L’ancien code ne marchera plus.', 'Créer un nouveau code', 'codeOui');
actions.codeOui = async () => { const r = await Api.appel('code'); if (probleme(r)) return; Api.garder('code', r.code); ouvrir({ nom: 'profil' }); };
actions.installer = async () => { if (invitation) { invitation.prompt(); invitation = null; } };
actions.exporter = async () => { const r = await Api.appel('donnees'); if (probleme(r)) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' })); a.download = 'mes-donnees-hmg.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
actions.fermerCompte = () => codeLisible() ? question('Te déconnecter ?', 'Note d’abord ton code de secours : ' + codeLisible() + '. Sans lui, tu ne pourras pas revenir.', 'Me déconnecter', 'deconnecterOui') : question('Te déconnecter ?', 'Crée d’abord un nouveau code de secours et note-le. Sans lui, tu ne pourras pas revenir.', 'Me déconnecter quand même', 'deconnecterOui');
actions.deconnecterOui = deconnecter;
actions.partir = () => E.moi.coach ? question('Supprimer « ' + E.equipe.nom + ' » ?', 'Tous les comptes, les séances, les messages et les vidéos de l’équipe seront effacés pour tout le monde. Tu ne pourras pas revenir en arrière.', 'Tout supprimer', 'partirOui') : question('Supprimer ton compte ?', 'Tes séances et tes messages seront effacés tout de suite. Tu ne pourras pas revenir en arrière.', 'Supprimer mon compte', 'partirOui');
actions.partirOui = async () => { const r = await Api.appel('partir'); if (probleme(r)) return; for (const v of r.videos || []) await Api.jeter(v); try { await caches.delete('hmg-voix'); } catch { /* rien à vider */ } if (r.etat) { nouvelleEquipe(r.etat); aller('suivi', {}, true); toast(`C’est effacé. Tu es dans « ${E.equipe.nom} ».`); return; } deconnecter(); toast('Tout est effacé.'); };

/* ---------- les doigts */
let occupe = false;
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]');
  if (!b) { if (e.target.classList.contains('voile') && !(feuille && feuille.bloque)) fermer(); return; }
  const f = actions[b.dataset.a]; if (!f || occupe) return;
  e.preventDefault(); occupe = true; const lent = setTimeout(() => { b.disabled = true; }, 250);
  try { await f(b.dataset.v, b); } catch (x) { console.error(x); toast('Ça n’a pas marché. Réessaie.'); } finally { clearTimeout(lent); b.disabled = false; occupe = false; }
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.dataset.f === 'ecrire') ecrire(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && feuille && !feuille.bloque) fermer();
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.id === 'texte' && matchMedia('(hover:hover)').matches) { e.preventDefault(); ecrire(); }
  if (e.key === 'Enter' && e.target.matches('input[type=text]')) { const b = e.target.closest('.page,.feuille').querySelector('.btn:not(.s):not(.v):not(.b)'); if (b) b.click(); }
});
document.addEventListener('input', e => { if (e.target.id === 'texte') { taille(e.target); vue.texte = e.target.value; } if (e.target.id === 'mot' && cours) { cours.mot = e.target.value; garderCours(); } });
document.addEventListener('change', e => { if (e.target.id === 'photo' && e.target.files[0]) maPhoto(e.target.files[0]); });

/* ---------- garder tout à jour */
setInterval(() => { if (document.hidden || !E) return; if (vue.nom === 'chat' && !vue.liste && !feuille) chargerFil(); }, 5000);
setInterval(() => { if (!document.hidden) rafraichir(); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { rafraichir(); veiller(); if (vue.nom === 'chat' && !vue.liste) chargerFil(); } });
addEventListener('online', rafraichir);

async function demarrer() {
  const l = lien();
  history.replaceState({ vue }, '', location.pathname);   // le code d'invitation ne reste pas dans l'adresse
  if (l.coach || l.e) {
    if (jeton() && E) { rendre(); toast(l.e && !E.moi.coach && autres().length ? 'Tu as déjà un compte. Pour changer d’équipe, ouvre ton profil.' : 'Tu as déjà un compte sur ce téléphone.'); }
    else if (l.coach) { porte = { cle: l.coach }; vue = { nom: 'coacher' }; rendre(); const r = await Api.appel('cle', { cle: l.coach }); if (r.ok === false) { vue = { nom: 'porte' }; rendre(); toast(erreurs.cle); } }
    else { porte = { code: l.e }; vue = { nom: 'rejoindre' }; rendre(); await voirInvite(l.e); }
  } else rendre();
  rafraichir();
  if ('serviceWorker' in navigator && !Api.local || new URLSearchParams(location.search).has('sw')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
addEventListener('hashchange', () => { if (lien().e || lien().coach) demarrer(); });
