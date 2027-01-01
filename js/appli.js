'use strict';
/* Les écrans et ce qui se passe quand on touche un bouton. E = l'état donné par la base (voir hmg.etat dans serveur/hmg.sql).
   Trois rôles : membre, Mentor HMG (E.moi.assistant), responsable (E.moi.coach). */
const $ = s => document.querySelector(s);
const appli = $('#app');

/* ---------- écrire du HTML sans risque : tout ce qui est inséré est échappé, sauf un morceau déjà fait avec H */
class Brut { constructor(s) { this.s = s; } toString() { return this.s; } }
const echap = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dedans = v => v == null || v === false || v === true ? '' : v instanceof Brut ? v.s : Array.isArray(v) ? v.map(dedans).join('') : echap(v);
const typo = s => s.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const H = (m, ...v) => new Brut(m.reduce((r, x, i) => r + typo(x) + (i < v.length ? dedans(v[i]) : ''), ''));
const brut = s => new Brut(s);

// Tabler Icons 3.34.1, licence MIT (js/LICENCE-Tabler-MIT.txt), https://tabler.io/icons
const traits = {
  lune: 'M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454z', cible: 'M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0',
  maison: 'M5 12l-2 0l9-9l9 9l-2 0M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7M9 21v-6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6',
  haltere: 'M2 12h1M6 8h-2a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2M6 7v10a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-10a1 1 0 0 0-1-1h-1a1 1 0 0 0-1 1zM9 12h6M15 7v10a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-10a1 1 0 0 0-1-1h-1a1 1 0 0 0-1 1zM18 8h2a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2M22 12h-1',
  bulle: 'M21 14l-3-3h-7a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v10M14 15v2a1 1 0 0 1-1 1h-7l-3 3v-10a1 1 0 0 1 1-1h2',
  courbe: 'M3 17l6-6l4 4l8-8M14 7l7 0l0 7',
  suivi: 'M5 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.13a4 4 0 0 1 0 7.75M21 21v-2a4 4 0 0 0-3-3.85',
  loupe: 'M10 10m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M21 21l-6-6',
  retour: 'M15 6l-6 6l6 6',
  fermer: 'M18 6l-12 12M6 6l12 12',
  plus: 'M12 5v14M5 12h14',
  moins: 'M5 12h14',
  envoi: 'M10 14l11-11M21 3l-6.5 18a.55 .55 0 0 1-1 0l-3.5-7l-7-3.5a.55 .55 0 0 1 0-1l18-6.5',
  coeur: 'M19.5 12.572l-7.5 7.428l-7.5-7.428a5 5 0 1 1 7.5-6.566a5 5 0 1 1 7.5 6.572',
  cloche: 'M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2-3v-3a7 7 0 0 1 4-6M9 17v1a3 3 0 0 0 6 0v-1',
  calendrier: 'M4 5m0 2a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-12a2 2 0 0 1-2-2zM16 3l0 4M8 3l0 4M4 11h16M8 15h2v2h-2z',
  haut: 'M12 5v14M18 11l-6-6M6 11l6-6',
  bas: 'M12 5v14M18 13l-6 6M6 13l6 6',
  micro: 'M9 2m0 3a3 3 0 0 1 3-3h0a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h0a3 3 0 0 1-3-3zM5 10a7 7 0 0 0 14 0M8 21l8 0M12 17l0 4',
  camera: 'M15 10l4.553-2.276a1 1 0 0 1 1.447 .894v6.764a1 1 0 0 1-1.447 .894l-4.553-2.276v-4zM3 6m0 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2z',
  poubelle: 'M4 7h16M10 11l0 6M14 11l0 6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7v-3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3',
  change: 'M7 10h14l-4-4M17 14h-14l4 4',
  fleche: 'M9 6l6 6l-6 6',
  copier: 'M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667zM4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1',
  partage: 'M8 9h-1a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1M12 14v-11M9 6l3-3l3 3',
  ajouter: 'M9 12h6M12 9v6M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-14a2 2 0 0 1-2-2z',
  trois: 'M11 5a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 19a1 1 0 1 0 2 0a1 1 0 1 0-2 0',
  points: 'M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M18 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0',
  aide: 'M4 14v-3a8 8 0 1 1 16 0v3M18 19c0 1.657-2.686 3-6 3M4 14a2 2 0 0 1 2-2h1a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3zM15 14a2 2 0 0 1 2-2h1a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3z',
  image: 'M15 8h.01M3 6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-12a3 3 0 0 1-3-3v-12zM3 16l5-5c.928-.893 2.072-.893 3 0l5 5M14 14l1-1c.928-.893 2.072-.893 3 0l3 3',
  alerte: 'M12 9v4M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636-2.87l-8.106-13.536a1.914 1.914 0 0 0-3.274 0zM12 16h.01',
  ami: 'M8 7a4 4 0 1 0 8 0a4 4 0 0 0-8 0M16 19h6M19 16v6M6 21v-2a4 4 0 0 1 4-4h4',
  gens: 'M9 7m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.13a4 4 0 0 1 0 7.75M21 21v-2a4 4 0 0 0-3-3.85',
  horloge: 'M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0M12 7v5l3 3',
  crayon: 'M4 20h4l10.5-10.5a2.828 2.828 0 1 0-4-4l-10.5 10.5v4M13.5 6.5l4 4',
  coche: 'M5 12l5 5l10-10',
  doigt: 'M8 13v-8.5a1.5 1.5 0 0 1 3 0v7.5M11 11.5v-2a1.5 1.5 0 1 1 3 0v2.5M14 10.5a1.5 1.5 0 0 1 3 0v1.5M17 11.5a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1-6 6h-2h.208a6 6 0 0 1-5.012-2.7a69.74 69.74 0 0 1-.196-.3c-.312-.479-1.407-2.388-3.286-5.728a1.5 1.5 0 0 1 .536-2.022a1.867 1.867 0 0 1 2.28.28l1.47 1.47',
  cadenas: 'M5 13a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-10a2 2 0 0 1-2-2zM11 16a1 1 0 1 0 2 0a1 1 0 0 0-2 0M8 11v-4a4 4 0 1 1 8 0v4',
  eclair: 'M13 3v7h6l-8 11v-7h-6l8-11',
  son: 'M15 8a5 5 0 0 1 0 8M17.7 5a9 9 0 0 1 0 14M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5', muet: 'M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5M16 10l4 4m0 -4l-4 4',
  insigne: 'M11.46 20.846a12 12 0 0 1-7.96-14.846a12 12 0 0 0 8.5-3a12 12 0 0 0 8.5 3a12 12 0 0 1-.09 7.06M15 19l2 2l4-4',
};
const ico = n => brut(`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="${traits[n]}"/></svg>`);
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
const av = (m, plus = '') => { const p = m && photos[m.id]; return H`<span class="${'av t' + (m ? m.t : 0) + ' ' + plus + (charge(m) ? ' ec' : '')}" ${p && p.p === m.p && p.p ? brut(`style="background-image:url(${p.src})"`) : ''}>${m && !(p && p.p === m.p && p.p) ? m.nom.slice(0, 1).toUpperCase() : ''}${anneauEclair(m)}</span>`; };
const de = nom => (/^[aeiouyhàâäéèêëîïôöùûü]/i.test(nom) ? 'd’' : 'de ') + nom;

/* Chaque groupe a un objectif. On trie par objectif, jamais par sexe. */
/* L'objectif, choisi une seule fois à l'arrivée : c'est aussi le groupe, et donc le programme. Les trois font travailler tout le corps. */
const BUTS = { muscle: 'Muscle', gras: 'Perte de gras', force: 'Force' };
const CIBLES = { muscle: ['Prendre du muscle', 'Des exercices lourds et beaucoup de séries, muscle par muscle.'], gras: ['Perdre du gras', 'Tout le corps, puis 15 minutes de cardio tranquille.'], force: ['Gagner en force', 'Les grands exercices, des séries courtes et de longs repos.'] };
// un deuxième objectif, si on veut : le premier donne le groupe, celui-ci ajoute un petit plus aux séances. Il reste sur le téléphone.
const EN_PLUS = { muscle: 'Un exercice de plus (épaules, biceps ou triceps).', gras: '10 minutes de cardio à la fin.', force: 'Le premier exercice plus lourd, avec de longs repos.' };
const aussi = principal => { const v = Api.lire('aussi'); return CIBLES[v] && v !== principal ? v : null; };
const lesDeux = (a, b) => b ? `${a} et ${b.toLowerCase()}` : a;
const aideur = () => E.moi.coach || E.moi.assistant;
const badge = m => !m ? '' : m.coach ? H`<i class="ba r">Responsable</i>${hexagone(m)}` : m.a ? H`<i class="ba">Mentor HMG</i>${hexagone(m)}` : '';
const aQuoi = e => (CIBLES[e.objectif] || CIBLES.muscle)[1];
const but = e => BUTS[e && e.objectif] || BUTS.muscle, autres = () => (E.equipes || []).filter(e => e.id !== E.equipe.id);
const combien = n => n ? pluriel(n, 'membre') : 'personne pour l’instant';
const detail = e => { const c = combien(e.membres); return e.nom === but(e) ? c[0].toUpperCase() + c.slice(1) : but(e) + ', ' + c; };

const erreurs = { reseau: 'Pas de réseau. Réessaie dans un instant.', compte: 'Ton compte n’est plus ouvert sur ce téléphone.', nom: 'Écris un prénom ou un pseudo.', age: 'L’appli est réservée aux 16 ans et plus.', pris: 'Ce prénom est déjà pris dans le groupe. Ajoute une lettre.', complet: 'Ce groupe est complet. Choisis-en un autre.',
  inconnu: 'Introuvable. Vérifie le code.', servie: 'Cette invitation a déjà servi. Demande un nouveau lien. Si c’est toi qui l’as utilisée, touche « J’ai déjà un compte ».', ferme: 'Les inscriptions sont fermées pour l’instant. Reviens plus tard, ou demande une invitation à quelqu’un qui utilise déjà l’appli.', plafond: 'Trop de demandes aujourd’hui. Réessaie demain.', doucement: 'Doucement, attends quelques secondes.', cle: 'Ce lien n’est plus valable.', programme: 'Il manque quelque chose : au moins un exercice par séance.', change: 'Ça vient de changer. Relis avant de décider.',
  date: 'Cette date n’est pas possible.', interdit: 'Tu n’as pas accès à ça.', son: 'Cet enregistrement ne passe pas. Fais-le plus court.', plein: 'Il n’y a plus de place. Supprime d’anciens fichiers.', format: 'Choisis une vidéo MP4 ou MOV.', lourd: 'Vidéo trop lourde : 40 Mo au plus, soit 10 à 20 secondes.', photo: 'Cette photo ne passe pas.', vide: 'Écris un message.',
  mentor: 'Cette personne ne répond plus aux questions. Choisis quelqu’un d’autre.',
  simple: 'Trop facile à deviner. Choisis d’autres chiffres.', bloque: 'Trop d’essais. Entre ton code de secours.',
  annees: 'Il faut au moins 4 ans de salle régulière.', parcours: 'Raconte ton parcours en une ou deux phrases.', deja: 'Ta candidature est déjà envoyée.', silence: 'Tes messages au groupe sont coupés pour le moment.' };
let finToast, quandToast = 0;
// Une feuille qui a une place pour ses soucis les garde à côté de son bouton, sans rien recouvrir.
function toast(t) { const s = $('.feuille .souci'); if (s) { s.textContent = typo(t); s.hidden = false; return s.scrollIntoView({ block: 'nearest' }); }
  const z = $('#toast'); quandToast = Date.now(); z.textContent = typo(t); z.hidden = false; clearTimeout(finToast); finToast = setTimeout(() => z.hidden = true, 3600); }
const auHasard = () => [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, '0')).join('');
const probleme = r => { if (r && r.err) { toast(erreurs[r.err] || 'Ça n’a pas marché. Réessaie.'); return true; } return false; };

function poser(etat) { if (!etat || etat.err || !etat.moi) return; E = etat; Api.garder('etat', E); noterAvance(); chercherPhotos(); }
async function chercherPhotos() {
  if (![...E.membres, ...(E.programmes || []).map(p => ({ id: p.m, p: p.p }))].some(m => m.p && (!photos[m.id] || photos[m.id].p !== m.p))) return;   // ceux du groupe, et les mentors qu'on peut suivre
  const r = await Api.appel('photos'); if (r.err) return;
  photos = r; Api.garder('photos', photos); rendreSiCalme();
}
function oublierFils() { fil = { cle: '', liste: null, sig: '' }; props = { cle: '', l: [], i: 0 }; for (const k in images) delete images[k]; }
function vider() { relecture++; if (typeof recu === 'object') recu = {}; if (typeof bureau === 'object') bureau = null; if (typeof registre === 'object') registre = null; progres = null; oublierFils(); for (const k of ['jeton', 'etat', 'photos', 'cours', 'file', 'code', 'brouillon', 'attente', 'efforts', 'avis', 'avisPlus', 'jours', 'niveau', 'rodage', 'aussi', 'badgesVus', 'cible', 'nouveau', 'pourQui', 'quota', 'visite', 'avance', 'allure', 'parcours', 'souple']) Api.garder(k, null); E = null; photos = {}; cours = null; feuille = null; vue = { nom: 'accueil' }; history.replaceState(null, '', location.pathname); }
/* Le responsable a trois modes sur son téléphone. Celui qui est ouvert occupe les clés habituelles, les deux autres attendent dans « comptes ». */
const role = () => E.moi.coach ? 'responsable' : E.moi.essai || 'membre', comptes = () => Api.lire('comptes', {});
{ const a = Api.lire('autre'); if (a) { if (a.etat && a.etat.moi && a.etat.moi.coach) Api.garder('comptes', { responsable: a }); Api.garder('autre', null); } }   // avant le 27/12/2026, un seul compte attendait
// le compte ouvert n'existe plus : un profil d'essai laisse la place au responsable
function deconnecter() { const { responsable: a, ...reste } = comptes(); vider(); Api.garder('comptes', a ? reste : null); if (a) ouvrirCompte(a); else rendre(); }
const DU_COMPTE = ['jeton', 'code', 'etat', 'jours', 'niveau', 'rodage', 'aussi', 'brouillon', 'efforts', 'avis', 'badgesVus', 'pourQui', 'quota', 'avance', 'visite', 'allure', 'parcours', 'souple'];
function ouvrirCompte(a) { for (const k of DU_COMPTE) Api.garder(k, a[k] || null); E = a.etat; aller(E.moi.coach ? 'suivi' : 'accueil', {}, true); rafraichir(); }

/* Les séances finies sans réseau attendent ici, puis partent toutes seules. */
const file = () => Api.lire('file', []);
let envoiEnCours = false;
async function envoyerFile() {
  if (envoiEnCours || !jeton()) return false; let refus = false; envoiEnCours = true;
  try {
    while (file().length) {
      const s = file()[0], r = await Api.appel('seance', s);
      if (r.err && !['date', 'invalide'].includes(r.err)) return refus;   // elle attend son tour
      Api.garder('file', file().slice(1));
      if (r.err) { refus = true; toast(r.err === 'date' ? 'Une séance de plus de 14 jours n’a pas pu être envoyée.' : 'Une séance n’a pas pu être envoyée.'); } else poser(r);
    }
  } finally { envoiEnCours = false; if (vue.nom === 'envoyee' && !feuille) rendre(); }   // la page de fin dit si c'est parti
  return refus;
}
let relecture = 0;
async function rafraichir() {
  if (!jeton()) return;
  const n = ++relecture; await envoyerFile(); if (!minuterie && brouillonCarnet()) await enregistrerCarnet();
  const r = await Api.appel('etat');
  if (n !== relecture) return;
  if (r.err === 'compte') { deconnecter(); toast(erreurs.compte); return; }
  if (r.err) return;
  const avant = JSON.stringify(E), aidait = E && aideur(); poser(r);
  if (feuille?.nom === 'evolution' && feuille.photos
    && feuille.photos.length !== (E.evolutions?.[feuille.id] || 0)) fermer();
  if (aidait && !aideur()) { feuille = null; oublierFils(); return aller('accueil', {}, true); }   // plus mentor : les questions des autres quittent l'écran
  if (avant !== JSON.stringify(E)) rendreSiCalme();
}
// ne redessine pas pendant qu'on écrit, qu'une feuille est ouverte ou qu'une séance est en cours
function rendreSiCalme() { const a = document.activeElement; if (feuille || ['joue', 'chat', 'editer', 'candidater', 'bureau', 'choisirExos', 'choisirAssistant', 'relire', 'carnets', 'carnetDe', 'membres', 'progres', 'moncorps', 'arrivees'].includes(vue.nom) || vue.nom === 'aide' && !(aideur() && !vue.fil) || a && /INPUT|TEXTAREA/.test(a.tagName)) { majNav(); return; } rendre(); }

/* faites = les séances de la semaine, celles en attente d'envoi comprises */
const lundi = () => lundiDe(aujourdhui());
function faites() { const l = E.lundi === lundi() ? E.faites.slice() : []; for (const s of file()) if (lundiDe(s.jour) === lundi() && !l.some(x => x.m === E.moi.id && x.s === s.seance)) l.push({ m: E.moi.id, s: s.seance, j: s.jour }); return l; }
const programmeGroupe = (lu = lundi()) => { const p = E.prochain && E.prochain.semaine <= lu ? E.prochain : E.programme; return p ? p.data : { seances: [] }; };
const programmeEcrit = lu => E.perso ? E.perso.data : programmeGroupe(lu);   // « perso » : le carnet du responsable. Il ne touche jamais au programme du groupe, que lui seul modifie
/* Depuis quand on va à la salle, et ce que ça change (demande de HMG du 28/12/2026). Tout le groupe fait les mêmes exercices, seul le nombre de séries bouge :
   1 à 3 pour qui commence, la moitié pour qui revient d'un arrêt, 3 à 4 pour qui s'entraîne depuis longtemps (ACSM 2009, Stronger by Science).
   Elle donne aussi le nombre de jours au choix : 3 pour qui commence, 5 pour qui y va de temps en temps, 7 pour qui y va chaque semaine (même jour, HMG).
   La réponse est gardée sur le téléphone et se change dans le profil. Un carnet qu'on suit reste comme son auteur l'a écrit. */
const NIVEAUX = {
  debut: { titre: 'Je commence', qui: 'Première fois, ou presque', jours: 3, plus: -1, effet: 'Une série de moins, le temps d’apprendre les gestes.', carte: ['Moins de séries pour commencer', 'Le temps d’apprendre les gestes.'],
    conseil: 'Des poids légers, deux séries par exercice, et le temps d’apprendre les gestes. Une question ? Pose-la pendant l’exercice.' },
  reprise: { titre: 'Je reprends', qui: 'J’ai arrêté, ou j’y vais parfois', jours: 5, plus: -1, effet: 'Une série de moins, le temps de te remettre.', carte: ['Moins de séries pour reprendre', 'Le temps de te remettre.'],
    conseil: 'Commence plus léger qu’avant, avec deux séries par exercice. Tu remonteras vite.' },
  mois: { titre: 'Moins d’un an', qui: 'J’y vais assez souvent', jours: 7, plus: 0, effet: 'Les séries prévues pour le groupe.', conseil: 'Prends tes poids habituels et note-les. L’appli te les rappelle la fois d’après.' },
  an: { titre: 'Un an ou plus', qui: 'J’ai déjà mes habitudes', jours: 7, plus: 1, effet: 'Une série de plus avec les poids, sauf si la séance est déjà longue.', carte: ['Une série de plus pour toi', 'Tu t’entraînes depuis un an ou plus.'],
    conseil: 'Prends tes poids habituels et note-les. L’appli te les rappelle la fois d’après.' },
};
// un mentor va à la salle depuis quatre ans : il choisit seulement entre les séries du groupe et une de plus
const mentorIci = () => !!(E && E.moi && aideur());   // sur l'écran d'arrivée, il n'y a pas encore de compte
const niveau = () => { const n = NIVEAUX[Api.lire('niveau')]; return mentorIci() && n !== NIVEAUX.an ? NIVEAUX.mois : n; };
// qui commence ou reprend fait moins de séries, puis l'appli lui propose de les faire toutes ; « rodage » compte ses séances jusque-là
const RODAGE = 6, enRodage = () => niveau() && niveau().plus < 0 && Api.lire('rodage') !== 'fini';
const pourMoi = () => !E.moi.coach && !suivi();
const seriesEnPlus = () => { const n = niveau(); return !n || !pourMoi() || n.plus < 0 && !enRodage() ? 0 : n.plus; };
const monPlus = () => pourMoi() ? aussi(E.equipe.objectif) : null;
/* Un mentor n'a pas de conseil à recevoir (demande de HMG du 30/12/2026) : le programme du groupe lui arrive sans le mot du responsable, sans sa voix et sans ses consignes.
   Dans un carnet qu'il a choisi de suivre, il garde les notes de celui qui l'a écrit. Partout ailleurs, les conseils passent par `aideur()`. */
const sansConseils = d => ({ ...d, mot: '', voix: null, seances: d.seances.map(s => ({ ...s, exos: s.exos.map(({ conseil, voix, ...e }) => e) })) });
// le programme du groupe suit le nombre de jours choisis, trois sans réponse (demande de HMG du 31/12/2026). Un carnet, et ce que voit le responsable, restent entiers
const pourMesJours = d => E.moi.coach || suivi() ? d : Seance.selon(d, parSemaine() || 3);
// au début, deux séries partout ; ensuite, la série de plus va aux exercices avec poids, si la séance n'est pas déjà longue
const aMonNiveau = (l, n) => l.flatMap(s => n > 0 && Seance.minutes(s) >= Seance.LONGUE ? [{ ...s, entiere: true }] : Seance.regler([s], n < 0 ? () => true : aPoids, n));
function semainePleine(lu) {   // toutes les séances d'une semaine, sans regarder les jours déjà passés
  const jours = pourMesJours(programmeEcrit(lu)), d = aideur() && !suivi() ? sansConseils(jours) : jours, n = seriesEnPlus(), plus = monPlus(), j = E.moi.coach ? 0 : parSemaine(); if (!n && !plus && j <= d.seances.length) return d;
  const l = plus ? EXOS.completer(d.seances, plus) : d.seances, reglees = n ? aMonNiveau(l, n) : l;
  return { ...d, seances: Seance.semaine(reglees, j, suivi() ? undefined : (s, i) => Seance.regler([l[i]], () => true, -1)[0]) };   // plus de jours que de séances : on refait les premières, en plus court
}
/* La semaine qu'on voit (demande de HMG du 31/12/2026). Elle ne montre que les séances des jours choisis qui restent, le jour d'arrivée compris (`quota`, noté à l'entrée,
   quand on change ses jours ou le programme qu'on suit). La suivante s'affiche dès que tout est fait, sinon le dimanche à 20 h, sauf si dimanche est un de ses jours et que la séance attend encore.
   Une séance de la semaine d'après, faite en avance, porte son nom suivi de SUIV : la base la range à son vrai jour, et « avance » la fait compter le lundi venu. */
const SUIV = 'suiv', enPlusTot = id => id.endsWith(SUIV), semaineApres = () => plusJours(lundi(), 7);
const avanceDe = lu => (Api.lire('avance') || {})[lu] || [];
function noterAvance() { const l = miennes().filter(x => enPlusTot(x.s)).map(x => x.s.slice(0, -SUIV.length)), a = Api.lire('avance') || {}, v = semaineApres();
  if (E.lundi !== lundi() || !l.length && !a[v]) return; Api.garder('avance', Object.fromEntries([...Object.entries(a).filter(([k]) => k >= lundi() && k !== v), [v, l]])); }
const faitesIci = () => [...new Set([...miennes().map(x => x.s).filter(s => !enPlusTot(s)), ...avanceDe(lundi())])];
const iciJour = () => (jourDe(aujourdhui()).getDay() + 6) % 7, venuCeJour = () => miennes().some(x => x.j === aujourdhui());
function reglerSemaine() { if (!E || !jeton() || E.moi.coach) return; const n = Seance.quota(mesJours(), iciJour(), faitesIci().length, venuCeJour(), souple() || 3); Api.garder('quota', n == null ? null : { lundi: lundi(), n }); }
const quotaIci = () => { const q = Api.lire('quota'); return q && q.lundi === lundi() && !E.moi.coach ? q.n : null; };
function programme(lu = semaineMontree()) {
  const p = semainePleine(lu); if (lu > lundi()) return { ...p, seances: p.seances.map(s => ({ ...s, id: s.id + SUIV })) };
  const n = quotaIci(); return n == null ? p : { ...p, seances: Seance.garder(p.seances, faitesIci(), n) };
}
const semaineFinie = () => semainePleine(lundi()).seances.length > 0 && programme(lundi()).seances.every(s => estFaite(s.id));
// en « Flexible », dimanche peut être son jour : s'il ne manque qu'une séance, on la laisse jusqu'à minuit
const dimancheSoir = () => iciJour() === 6 && new Date().getHours() >= Seance.SOIR && (venuCeJour() || !(mesJours().includes(6) || souple() && programme(lundi()).seances.filter(s => !estFaite(s.id)).length === 1));
const semaineMontree = () => semaineFinie() || dimancheSoir() ? semaineApres() : lundi(), enAvance = () => semaineMontree() > lundi();
// une page ouverte sur une séance reste lisible quand la semaine change
const seanceNommee = id => [programme(), programme(lundi()), programme(semaineApres())].flatMap(p => p.seances).find(s => s.id === id);
// les mêmes séances reviennent tant que personne ne change le programme : on le dit, sauf si la semaine d'après est vraiment différente
const autreSemaine = lire => { const n = E.prochain && E.prochain.semaine > lundi() ? E.prochain : null; return n && JSON.stringify(lire(n.data)) !== JSON.stringify(lire(programmeGroupe())) ? n : null; };
const groupeAutre = () => autreSemaine(d => [d.seances, d.courtes || {}]), semaineAutre = () => E.perso ? null : autreSemaine(d => pourMesJours(d).seances);
const suivi = () => (E.perso || E.programme || {}).de;   // on suit un carnet à la place du programme du groupe : celui d'un mentor, ou le sien
const miennes = () => faites().filter(x => x.m === E.moi.id);
const estFaite = id => miennes().some(x => x.s === id) || avanceDe(lundi()).includes(id);
const aFaire = () => programme().seances.find(s => !estFaite(s.id));
const nonLus = () => { const n = E.nonlus || {}; return { chat: n.equipe || 0, aide: aideur() ? (E.aide || []).filter(q => q.attend).length + (E.moi.assistant ? n.aide || 0 : 0) : n.aide || 0 }; };

/* ---------- aller d'un écran à l'autre ; le bouton retour du téléphone marche */
const sens = n => document.documentElement.style.setProperty('--sens', n);   // une question arrive de la droite, ou de la gauche quand on revient
function aller(nom, p = {}, remplace = false) {
  sens(1); arreterSon(); feuille = null; vue = { nom, ...p }; if (Date.now() - quandToast > 500) $('#toast').hidden = true;
  history[remplace ? 'replaceState' : 'pushState']({ vue }, '', adresse()); rendre();
}
addEventListener('popstate', e => {
  arreterSon(); sens(-1);
  if (feuille) { feuille = null; history.pushState({ vue }, '', adresse()); rendre(); return; }
  vue = e.state && e.state.vue || { nom: E && E.moi.coach ? 'suivi' : 'accueil' }; rendre();
});
const retour = () => history.state && history.length > 1 ? history.back() : aller(E && E.moi.coach ? 'suivi' : 'accueil', {}, true);
function ouvrir(f) { feuille = f; const v = $('.voile'); if (v) v.remove(); dessinerFeuille(); }
function fermer() { feuille = null; arreterSon(); const v = $('.voile'); if (v) v.remove(); rendre(); }

const ecrans = {}, feuilles = {}, actions = {}, apres = {};
const onglets = () => E && E.moi.coach ? [['suivi', 'suivi', 'Suivi'], ['seances', 'haltere', 'Séances'], ['chat', 'bulle', 'Groupe'], ['aide', 'aide', 'Aider'], ['progres', 'courbe', 'Progrès']]   // il s'entraîne aussi (demande de HMG du 30/12/2026) ; son programme s'ouvre depuis Séances et Suivi
  : [['accueil', 'maison', 'Accueil'], ['seances', 'haltere', 'Séances'], ['chat', 'bulle', 'Groupe'], ['aide', 'aide', E && E.moi.assistant ? 'Aider' : 'Aide'], ['progres', 'courbe', 'Progrès']];
const nav = () => { const n = E ? nonLus() : {}; return H`<nav aria-label="Menu"><div class="ilot">${onglets().map(([v, i, t2]) => {
  const y = vue.nom === v, k = n[v] && !(y && (v === 'chat' || v === 'aide' && !aideur())) ? n[v] : 0;
  return H`<button data-a="onglet" data-v="${v}" class="${y ? 'y' : ''}" aria-label="${t2}${k ? ', ' + k + ' à lire' : ''}" ${y ? brut('aria-current="page"') : ''}>${y ? brut('<i class="goutte"></i>') : ''}<span class="ic">${ico(i)}${k ? H`<span class="point">${k > 99 ? '99' : k}</span>` : ''}</span><span class="nom">${t2}</span></button>`; })}</div></nav>`; };
/* le menu coule d'un onglet à l'autre : le bord qui avance part vite, l'autre suit avec un petit rebond, et les icônes se poussent */
const ressort = CSS.supports('transition-timing-function', 'linear(0,1)') ? 'linear(0,.009,.035 2.1%,.141 4.4%,.723 12.9%,.938 16.7%,1.017 19.1%,1.067 22%,1.085 25.6%,1.072 29.9%,1.017 41.5%,.998 51%,.995 60%,1)' : 'cubic-bezier(.3,1.35,.5,1)';
const placesMenu = () => { const m = $('.ilot'); if (!m) return null; const g = $('.goutte'), o = {}; for (const b of m.children) o[b.dataset.v] = b.firstElementChild.className === 'ic' ? b.firstElementChild.getBoundingClientRect().x : b.querySelector('.ic').getBoundingClientRect().x; return { o, g: g && g.getBoundingClientRect(), v: g && g.parentNode.dataset.v }; };
function glisser(avant) {
  const m = $('.ilot'), g = $('.goutte'); if (!avant || !m || !g || !avant.g || fige || !g.animate || avant.v === g.parentNode.dataset.v && Math.abs(avant.g.x - g.getBoundingClientRect().x) < 1) return;
  const r = g.getBoundingClientRect(), droite = r.x > avant.g.x, vite = { duration: 300, easing: 'cubic-bezier(.2,.9,.25,1)' }, lent = { duration: 760, easing: ressort };
  g.animate([{ left: avant.g.x - r.x + 'px' }, { left: '0px' }], droite ? lent : vite);
  g.animate([{ right: r.right - avant.g.right + 'px' }, { right: '0px' }], droite ? vite : lent);
  for (const b of m.children) {
    const i = b.querySelector('.ic'), d = avant.o[b.dataset.v] - i.getBoundingClientRect().x; if (d) i.animate([{ transform: `translateX(${d}px)` }, { transform: 'none' }], lent);
  }
  const y = g.parentNode; if (avant.v === y.dataset.v) return;
  y.querySelector('.nom').animate([{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 90, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
  y.querySelector('path').animate([{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: 520, delay: 60, easing: 'ease-out', fill: 'backwards' });
}
/* le doigt peut aussi glisser sur le menu : la goutte le suit, et l'onglet s'ouvre quand il se lève */
let doigt = null;
document.addEventListener('pointerdown', e => { const m = e.target.closest && e.target.closest('.ilot'); if (m && e.isPrimary && !fige) doigt = { x: e.clientX, m, glisse: false }; });
document.addEventListener('pointermove', e => {
  if (!doigt || !e.isPrimary || !doigt.m.isConnected) return; if (!doigt.glisse && Math.abs(e.clientX - doigt.x) < 9) return;
  const m = doigt.m, g = m.querySelector('.goutte'), c = m.getBoundingClientRect(); if (!g) return; doigt.glisse = true; m.classList.add('tenu');
  const p = g.parentNode.getBoundingClientRect(), l = 62, x = Math.max(c.x + 6, Math.min(c.right - 6 - l, e.clientX - l / 2));
  g.style.left = x - p.x + 'px'; g.style.right = p.right - x - l + 'px';
  let pres = null, dm = 1e9; for (const b of m.children) { const r = b.querySelector('.ic').getBoundingClientRect(), d = Math.abs(r.x + r.width / 2 - x - l / 2); b.classList.remove('vise'); if (d < dm) { dm = d; pres = b; } } pres.classList.add('vise'); doigt.v = pres.dataset.v;
});
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, e => {
  const d = doigt; if (!d || !e.isPrimary) return; doigt = null; if (!d.glisse || !d.m.isConnected) return;
  evite = Date.now(); if (t === 'pointerup' && d.v !== vue.nom) actions.onglet(d.v); else { const a = placesMenu(); majNav(); glisser(a); }
});
let evite = 0;   // un glissé ne compte pas aussi comme un appui
document.addEventListener('click', e => { if (Date.now() - evite < 350 && e.target.closest('.ilot')) { e.stopPropagation(); e.preventDefault(); } }, true);
function majNav() { const n = appli.querySelector('nav'); if (n && (E || nouveau()) && !(doigt && doigt.glisse)) n.outerHTML = nav(); }
const cadre = (corps, menu = true) => H`${corps}${menu ? nav() : ''}`;

let dernierEcran = '';
function rendre() {
  const cle = JSON.stringify([vue.nom, vue.id, vue.fil, vue.etape]), page = $('.page'), y = cle === dernierEcran && page ? page.scrollTop : 0;
  const sans = nouveau();
  if (!E || !jeton()) { if (vue.choisir || !['porte', 'rejoindre', 'coacher', 'retrouver', 'court', 'passage', ...sans ? ['pret', 'repeter', ...onglets().map(o => o[0])] : []].includes(vue.nom) || sans && vue.nom === 'rejoindre' && !porte.info) vue = { nom: sans ? 'accueil' : 'porte' }; }
  else if (!ecrans[vue.nom] || ['porte', 'rejoindre', 'coacher', 'retrouver', 'passage', 'pret', 'repeter', 'choisirGroupe', 'sansGroupe'].includes(vue.nom) || vue.nom === 'court' && !(vue.choisir && E.moi.coach) || vue.nom === 'accueil' && E.moi.coach) vue = { nom: E.moi.coach ? 'suivi' : 'accueil' };
  if (parcoursDu()) vue = { nom: 'parcours' };   // la question d'accord, restée sans réponse
  const vus = [...document.querySelectorAll('.mouv')], avant = placesMenu(); const ecran = sans && onglets().some(o => o[0] === vue.nom) ? vue.nom === 'accueil' ? 'choisirGroupe' : 'sansGroupe' : vue.nom; appli.innerHTML = ecrans[ecran]().s; glisser(avant);
  const p2 = $('.page'); if (p2 && y) p2.scrollTop = y; if (p2 && cle !== dernierEcran) p2.classList.add('entre');
  dernierEcran = cle; if (feuille) dessinerFeuille(); if (apres[ecran]) apres[ecran](); garderMouvements(vus); veiller(); noterLieu(ecran); poserTheme($('.joue, .porte, .arrivee, .labo') ? '#0d0b09' : ''); if ($('.arrivee')) document.documentElement.dataset.theme = 'sombre'; donnerPasse(); feterBadge(); suivreVisite();
}
function dessinerFeuille() {
  const v = document.createElement('div'); v.className = 'voile'; v.innerHTML = H`<section class="feuille" data-nom="${feuille.nom}" role="dialog" aria-modal="true">${feuilles[feuille.nom](feuille)}</section>`.s;
  const w = $('.voile'), y = w ? w.firstChild.scrollTop : 0; if (w) { w.replaceWith(v); v.firstChild.style.animation = 'none'; v.firstChild.scrollTop = y; } else appli.append(v); noterLieu();
}

/* ---------- les mouvements en 3D : l'image fixe dans les listes, l'image animée quand on ouvre l'exercice */
let fige = matchMedia('(prefers-reduced-motion:reduce)').matches;
const modele = k => Api.lire('modele') || 'hf'[EXOS.liste.findIndex(e => e.k === k) % 2];   // tant qu'on n'a rien choisi, un homme et une femme en alternance
const geste = (k, longue) => EXOS.par[k] ? H`<img src="${EXOS.image(k, modele(k), 'pose')}" alt="" decoding="async"${longue ? brut(' loading="lazy"') : ''} style="${'--h:' + EXOS.par[k].h}">` : ico('haltere');
const mouvement = k => H`<button class="mouv" data-a="figer" data-v="${k}" aria-label="${(fige ? 'Lancer' : 'Arrêter') + ' le mouvement'}" style="${`background-image:url(${EXOS.image(k, modele(k), 'mini')})`}"><img src="${EXOS.image(k, modele(k), fige && 'mini')}" alt="${EXOS.par[k].nom}">${fige ? H`<span class="lec">${LECTURE}</span>` : ''}</button>`;
/* une séance se montre par ses mouvements, côte à côte ; l'échauffement n'en fait pas partie */
const mouvements = s => s.exos.filter(e => EXOS.par[e.k] && EXOS.par[e.k].zone !== 'Échauffement').map(e => e.k);
const rangee = (s, n = 3) => H`<span class="rangee">${mouvements(s).length ? mouvements(s).slice(0, n).map(k => geste(k)) : ico('haltere')}</span>`;
const infos = s => H`<span class="infos"><span>${ico('haltere')}${pluriel(s.exos.length, 'exercice')}</span>${s.exos.length ? H`<span>${ico('horloge')}${Seance.minutes(s)} min</span>` : ''}</span>`;
actions.figer = () => { fige = !fige; for (const m of document.querySelectorAll('.mouv')) m.outerHTML = mouvement(m.dataset.v).s; };
actions.modele = v => { Api.garder('modele', v); rendre(); };
// l'image animée remplace l'image fixe une fois arrivée ; sans réseau, l'image fixe reste
const deGeste = e => e.target.parentNode && e.target.parentNode.classList && e.target.parentNode.classList.contains('mouv');
document.addEventListener('load', e => { if (deGeste(e)) e.target.parentNode.classList.add('pret'); }, true);
document.addEventListener('error', e => {
  if (deGeste(e)) e.target.hidden = true;
  if (e.target.matches && e.target.matches('.scene>video') && cours && EXOS.par[Seance.exo(cours).k]) e.target.outerHTML = mouvement(Seance.exo(cours).k).s;   // la vidéo du responsable n'arrive pas : le mouvement en 3D
}, true);
// l'écran se redessine souvent : le mouvement déjà lancé reprend sa place au lieu de repartir de zéro
function garderMouvements(vus) { for (const n of document.querySelectorAll('.mouv')) { const v = vus.find(x => x !== n && !x.isConnected && !x.firstChild.hidden && x.firstChild.src === n.firstChild.src); if (v) n.replaceWith(v); } }
addEventListener('online', () => { for (const m of document.querySelectorAll('.mouv')) if (m.firstChild.hidden) m.outerHTML = mouvement(m.dataset.v).s; if (cours) prechargerGestes(cours.exos); });
const prets = new Set();
async function prechargerGestes(l) {   // les mouvements de la séance restent sur le téléphone : à la salle, le réseau est souvent mauvais
  const c = navigator.connection; if (!navigator.serviceWorker || !navigator.serviceWorker.controller || c && c.saveData) return;
  for (const e of l) { const u = EXOS.par[e.k] && EXOS.image(e.k, modele(e.k)); if (!u || prets.has(u)) continue; prets.add(u); try { if (!(await fetch(u)).ok) prets.delete(u); } catch { prets.delete(u); } }
}

/* ---------- la porte d'entrée */
// la marque, choisie par HMG : un H fait de deux moitiés pareilles, un éclair au milieu. Le même dessin que dans icons/
const moitie = 'M288 282H423A66 66 0 0 1 489 348V550H658Q674 550 661 560L489 682V906A66 66 0 0 1 423 972H288A66 66 0 0 1 222 906V348A66 66 0 0 1 288 282Z';
const marque = plus => H`<span class="logo ${plus || ''}">${brut(`<svg viewBox="222 282 810 690" aria-hidden="true"><path d="${moitie}"/><path transform="rotate(180 627 627)" d="${moitie}"/></svg>`)}HMG Fitness</span>`;
const adresse = () => location.pathname + (jeton() ? '' : location.hash);   // dès qu'on a un compte, l'invitation quitte l'adresse
const lien = () => { const h = new URLSearchParams(location.hash.slice(1)); return { e: h.get('e'), coach: h.get('coach') }; };
let porte = {};
const scene = l => H`<span class="rangee">${l.map(x => x.split('-')).map(([k, m]) => H`<img src="${EXOS.image(k, m, 'pose')}" alt="" style="${'--h:' + EXOS.par[k].h}">`)}</span>`;
const entree = (titre, mot, boutons) => H`<main class="page porte"><div class="fond scenette">${scene(['curl-h', 'squat-f'])}</div>${marque()}<div class="bas"><h1>${titre}</h1><p>${mot}</p>${boutons}</div></main>`;
// la même invitation partout : lien public, lien d'un ami, simple ouverture. On rejoint des gens, pas un programme (demande de HMG du 31/12/2026)
const COMMUNITY = H`<span class="nomEntier">HMG Community</span>`, ENTRAIDE = H`<span class="entraide">Un jour t’as la flemme, on te motive.<br>Un jour t’es à fond, tu motives les autres.</span>`;
ecrans.porte = () => Api.lire('court') ? entree('Plus jamais seul à la salle', ENTRAIDE, H`<button class="btn" data-a="porte" data-v="court">Entrer mon code</button><button class="btn s" data-a="porte" data-v="rejoindre">J’ai une invitation</button><button class="btn v" data-a="porte" data-v="retrouver">Utiliser mon code de secours</button>`)
  : entree(H`Rejoins ${COMMUNITY}`, ENTRAIDE, H`<button class="btn" data-a="porte" data-v="rejoindre">J’ai une invitation</button><button class="btn s" data-a="porte" data-v="retrouver">J’ai déjà un compte</button><p class="doux petit">On entre avec le lien d’un membre.</p>`);
apres.porte = () => { chargerClics(); };
actions.porte = v => { porte = {}; aller(v); };
const teteRetour = (t, plus) => H`<div class="tete"><button class="retour" data-a="retour" aria-label="Retour">${ico('retour')}</button><h1>${t}</h1>${plus || ''}</div>`;
actions.retour = retour;
const accord = H`<label class="case"><input type="checkbox" id="accord"><span>J’ai 16 ans ou plus, j’accepte <a href="charte/" target="_blank" rel="noopener">les règles</a> et j’ai lu <a href="donnees/" target="_blank" rel="noopener">comment mes données sont utilisées</a>.</span></label><p class="doux" style="font-size:15px">Si tu as une douleur, tu t’arrêtes. En cas de problème de santé, demande d’abord à ton médecin.</p>`;
const choix = (l, action, y) => H`<div class="choix" role="radiogroup">${l.map(([v, t, petit, dessin]) => H`<button type="button" role="radio" data-a="${action}" data-v="${v}" class="${(dessin ? 'rang' : '') + (v === y ? ' y' : '')}" aria-checked="${v === y ? 'true' : 'false'}">${dessin || ''}<span><b>${t}</b>${petit ? H`<small>${petit}</small>` : ''}</span></button>`)}</div>`;
// un objectif se choisit par son mouvement : des tuiles avec le mannequin, dans la lumière de l'objectif
const tuile = (v, y, action, role, titre, petit) => H`<button type="button" role="${role}" data-a="${action}" data-v="${v}" class="${'tuile ' + v + (y ? ' y' : '')}" aria-checked="${y ? 'true' : 'false'}"><span class="scenette"><span class="rangee">${geste(GROUPES[v][0])}</span><span class="rond" aria-hidden="true"></span></span><b>${titre}</b>${petit ? H`<small>${petit}</small>` : ''}</button>`;
const choixBut = y => H`<div class="objectifs" role="radiogroup" aria-label="L’objectif du groupe">${Object.entries(BUTS).map(([v, t]) => tuile(v, v === y, 'objectif', 'radio', t))}</div>`;
// le haut des feuilles « Ton objectif » et du groupe
const teteBut = (e, titre, petit) => H`<div class="${'teteBut scenette ' + (BUTS[e.objectif] ? e.objectif : 'muscle')}">${rangee({ exos: imagesDe(e) })}<div><h2>${titre}</h2><p>${petit}</p></div><button class="rb" data-a="fermer" aria-label="Fermer">${ico('fermer')}</button></div>`;
// coche sans redessiner, pour garder ce qui est déjà écrit
function cocher(b) { for (const x of b.parentNode.children) { x.classList.toggle('y', x === b); x.setAttribute('aria-checked', x === b); } }
// par le responsable, on rejoint HMG Community ; par un ami ou un mentor, son prénom passe d'abord
const accueillir = () => { const { parrain, coach } = porte.info, dans = autreAppli();
  return entree(coach ? H`Rejoins ${COMMUNITY}` : H`<span class="long">${parrain} t’invite dans ${COMMUNITY}</span>`, ENTRAIDE,
    H`${dans ? H`<button class="btn" data-a="sortirIci">Ouvrir dans ${navigateur()}</button><button class="btn s" data-a="suite">Continuer ici</button>` : H`<button class="btn" data-a="suite">Je rejoins</button>`}<button class="${dans ? 'btn v' : 'btn s'}" data-a="porte" data-v="retrouver">J’ai déjà un compte</button><p class="${dans ? 'doux petit utile' : 'doux petit'}">${dans ? `Tu es dans ${dans}. Passe dans ${navigateur()} pour mettre l’appli sur ton écran.` : 'Quelques questions, une minute, et c’est fait.'}</p>`); };
ecrans.rejoindre = () => porte.cherche ? entree('On ouvre ton invitation', 'Une seconde.', '') : porte.info ? questions[vue.etape] ? ecranQuestion() : accueillir()
  : H`<main class="page entrer">${teteRetour('Ton invitation')}${porte.souci ? H`<p class="souci" role="alert">${porte.souci}</p>` : H`<p class="doux">Le plus simple est d’ouvrir le lien envoyé par ton ami ou par un Mentor HMG. Sinon, colle le lien ou le code ici.</p>`}<label class="champ"><span>Lien ou code d’invitation</span><input type="text" id="invite" autocomplete="off" autocapitalize="characters" value="${porte.code || ''}"></label><button class="btn" data-a="voirInvite">Continuer</button>${porte.souci ? H`<button class="btn s" data-a="porte" data-v="retrouver">J’ai déjà un compte</button>` : ''}<p class="doux" style="font-size:15px">Pas d’invitation ? Demande à quelqu’un qui utilise déjà l’appli. Un lien fait entrer une seule personne.</p></main>`;

/* ---------- l'arrivée : une question par écran. L'objectif, le modèle, l'expérience et les jours restent sur le téléphone ; le prénom part à la base en rejoignant un groupe */
const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'], joursMax = () => (niveau() || NIVEAUX.debut).jours;
const GROUPES = { muscle: ['curl', 'rowing', 'couche'], gras: ['epaules', 'pompe', 'thrust'], force: ['squat', 'roumain', 'tirage'] }, imagesDe = e => (GROUPES[e.objectif] || GROUPES.muscle).map(k => ({ k }));
/* « Flexible » (demande de HMG du 01/01/2027) : pas de jours fixes, un nombre de séances par semaine, qu'on fait quand on veut. Fitbod laisse le même choix, « Days Per Week » ou « Specific Days ».
   `souple` garde ce nombre, sur le téléphone. Les jours choisis avant restent notés : on les retrouve en revenant aux jours fixes. */
const souple = () => Api.lire('souple') || 0;
const mesJours = () => souple() ? [] : Api.lire('jours') || [];
const parSemaine = () => souple() || mesJours().length;
// moins de jours au choix qu'avant : on garde des jours espacés. Rend vrai s'il a fallu en retirer
function garderNiveau(v) { Api.garder('niveau', v); const avant = parSemaine(), l = Api.lire('jours') || [], g = Seance.garderJours(l, joursMax()); if (g.length < l.length) Api.garder('jours', g); if (souple() > joursMax()) Api.garder('souple', joursMax());
  const moins = parSemaine() < avant; if (moins) reglerSemaine(); return moins; }
const carteChoix = (v, y, x, titre, petit) => H`<button type="button" role="radio" data-a="repondre" data-v="${v}" class="${v === y ? 'y' : ''}" aria-checked="${v === y ? 'true' : 'false'}">${x ? montre(x, v === y) : ''}<span class="dit"><b>${titre}</b>${petit ? H`<small>${petit}</small>` : ''}</span><span class="rond" aria-hidden="true"></span></button>`;
// le mouvement de la réponse choisie se lance : l'image fixe reste dessous le temps que l'image animée arrive
const montre = (x, bouge) => { const [k, m] = x.split('-'); return H`<span class="montre" data-x="${x}" style="${`background-image:url(${EXOS.image(k, m, 'mini')})`}">${bouge && !fige ? H`<img src="${EXOS.image(k, m)}" alt="">` : ''}</span>`; };
// un ou deux objectifs, dans l'ordre où on les touche : le premier donne le groupe, le deuxième un petit plus à chaque séance
const cartesCible = () => { const un = Api.lire('cible'), deux = un && aussi(un);
  return H`<div class="cartes lignes3 seules" role="group" aria-label="Tes objectifs">${Object.entries(CIBLES).map(([v, [t]]) => { const n = v === un ? 1 : v === deux ? 2 : 0;
    return H`<button type="button" role="checkbox" data-a="cible" data-v="${v}" class="${n ? 'y' : ''}" aria-checked="${n ? 'true' : 'false'}"><span class="dit"><b>${t}</b>${deux && n ? H`<small>${n === 1 ? 'Le principal : il donne ton groupe.' : 'En plus : ' + EN_PLUS[v].toLowerCase()}</small>` : ''}</span><span class="rond" aria-hidden="true" ${deux && n ? brut(`data-n="${n}"`) : ''}></span></button>`; })}</div>`; };
actions.cible = v => {
  const un = Api.lire('cible'), deux = un && aussi(un);
  if (v === un) { Api.garder('cible', deux); Api.garder('aussi', null); } else if (v === deux) Api.garder('aussi', null); else if (!un) { Api.garder('cible', v); Api.garder('aussi', null); } else Api.garder('aussi', v);
  // sur place : une carte remplacée rejouerait l'entrée de l'écran et perdrait le clavier
  const neuf = document.createElement('div'); neuf.innerHTML = cartesCible().s; [...$('.cartes').children].forEach((x, i) => { const n = neuf.firstChild.children[i]; x.className = n.className; x.setAttribute('aria-checked', n.getAttribute('aria-checked')); x.innerHTML = n.innerHTML; });
  $('.pied [data-a=suite]').disabled = !Api.lire('cible');
};
const questions = {
  cible: { titre: 'Quel est ton objectif ?', mot: 'Tu peux en choisir deux. Le premier compte le plus.', lit: () => Api.lire('cible'), corps: () => cartesCible() },
  modele: { titre: 'Qui te montre les gestes ?', mot: 'Tu pourras changer à chaque exercice.', lit: () => Api.lire('modele'), ecrit: v => Api.garder('modele', v),
    corps: y => { const k = { gras: 'fente', force: 'squat' }[Api.lire('cible')] || 'curl'; return H`<div class="cartes deux" role="radiogroup">${[['h', 'Un homme'], ['f', 'Une femme']].map(([v, t]) => carteChoix(v, y, k + '-' + v, t))}</div>`; } },
  niveau: { titre: 'Depuis quand tu vas à la salle ?', mot: 'Que tu débutes ou non, tes séances s’adaptent.', lit: () => niveau() && Api.lire('niveau'), ecrit: v => garderNiveau(v),
    corps: y => H`<div class="cartes lignes3" role="radiogroup">${Object.entries(NIVEAUX).map(([v, n]) => carteChoix(v, y, null, n.titre, n.qui))}</div>` },
  jours: { titre: 'Quels jours te vont le mieux ?', mot: () => motJours(), lit: () => parSemaine(), corps: () => choixJours() },
  nom: { titre: 'Comment on t’appelle ?', mot: 'Ton prénom ou un pseudo. Ton groupe le verra.', lit: () => true, bouton: 'Voir mon plan',
    corps: () => H`<input type="text" id="nom" maxlength="20" autocomplete="nickname" aria-label="Ton prénom ou un pseudo" placeholder="Ton prénom" value="${porte.nom || ''}">${accord}` },
};
const etapes = () => Object.keys(questions);
const ecranQuestion = () => { const l = etapes(), i = l.indexOf(vue.etape), q = questions[vue.etape], y = q.lit();
  return H`<main class="page arrivee"><div class="tete"><button class="retour" data-a="retour" aria-label="Retour">${ico('retour')}</button><div class="avance" role="progressbar" aria-label="${`Question ${i + 1} sur ${l.length}`}" aria-valuemin="0" aria-valuemax="${l.length}" aria-valuenow="${i + 1}"><i style="${`width:${100 * (i + 1) / l.length}%`}"></i></div>${boutonClics()}</div>
    <div class="titre"><h1>${q.titre}</h1>${q.mot ? H`<p class="doux">${typeof q.mot === 'function' ? q.mot() : q.mot}</p>` : ''}</div>${q.corps(y)}<div class="pied"><button class="btn" data-a="suite" ${y ? '' : brut('disabled')}>${q.bouton || 'Continuer'}</button></div></main>`; };
let avance = 0;   // la barre part d'où elle était
apres.rejoindre = () => { chargerClics(); const i = $('.avance i'), n = i ? parseFloat(i.style.width) : 0; if (i && i.animate && !fige) i.animate([{ width: avance + '%' }, { width: n + '%' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' }); avance = n; };
actions.repondre = (v, b) => { questions[vue.etape].ecrit(v); cocher(b); $('.pied [data-a=suite]').disabled = false;
  for (const m of document.querySelectorAll('.cartes .montre')) { const la = m.closest('.y'); if (!la) m.innerHTML = ''; else if (!m.firstChild) m.outerHTML = montre(m.dataset.x, true).s; } };
actions.suite = () => { const l = etapes(), i = l.indexOf(vue.etape); return vue.etape === 'nom' ? finirQuestions() : aller('rejoindre', { etape: l[i + 1] }); };
// les jours : à l'arrivée, puis dans le profil
const choixJours = () => H`<div class="choixJours">${corpsJours()}</div>`;
const corpsJours = () => H`<div class="bascule" role="group" aria-label="Ton rythme">${[['', 'Jours fixes'], ['1', 'Flexible']].map(([v, t]) => { const y = !!v === !!souple(); return H`<button type="button" data-a="rythme" data-v="${v}" class="${y ? 'y' : ''}" aria-pressed="${String(y)}">${t}</button>`; })}</div>${souple() ? semaineLibre() : joursFixes()}`;
// la semaine libre : le nombre de séances au milieu, et les haltères qui changent de jour tout seuls, pour montrer que n'importe lequel va
const semaineLibre = () => { const n = souple();
  return H`<div class="libre7"><div class="combien"><button type="button" class="rb" data-a="fois" data-v="-1" aria-label="Une séance de moins" ${n > 1 ? '' : brut('disabled')}>${ico('moins')}</button><p aria-live="polite"><b>${n}</b><span>${n > 1 ? 'séances' : 'séance'} par semaine</span></p><button type="button" class="rb" data-a="fois" data-v="1" aria-label="Une séance de plus" ${n < joursMax() ? '' : brut('disabled')}>${ico('plus')}</button></div>
    <div class="flotte" aria-hidden="true">${[...'LMMJVSD'].map(j => H`<span>${j}</span>`)}${placesLibres(n).map(d => H`<i style="${`--d:${d}`}">${ico('haltere')}</i>`)}</div><p class="doux">${motLibre(n)}</p></div>`; };
const motLibre = n => n > 6 && !mentorIci() ? 'Viens quand tu veux. Prends un jour de repos dès que tu en as besoin, c’est là que le corps récupère.' : `Viens quand tu veux${n > 1 ? ', dans l’ordre qui t’arrange' : ''}. Ta prochaine séance t’attend toujours à l’accueil.`;
// n jours au hasard, dans l'ordre : chaque haltère glisse vers un jour voisin sans en doubler un autre
const placesLibres = n => { const l = [0, 1, 2, 3, 4, 5, 6]; while (l.length > n) l.splice(Math.floor(Math.random() * l.length), 1); return l; };
setInterval(() => { const l = document.hidden || fige ? [] : [...document.querySelectorAll('.flotte i')]; if (!l.length || l.length > 6) return; const p = placesLibres(l.length); l.forEach((x, i) => x.style.setProperty('--d', p[i])); }, 1900);
function redessinerJours() { $('.choixJours').innerHTML = corpsJours().s; const m = $('.feuille .motJours') || $('.arrivee .titre p'), s = $('.pied [data-a=suite]'); if (m) m.textContent = motJours(); if (s) s.disabled = !parSemaine(); }
actions.rythme = v => { if (!!v === !!souple()) return; Api.garder('souple', v ? Math.min(joursMax(), mesJours().length || 3) : null); reglerSemaine(); redessinerJours(); $('.choixJours .bascule .y').focus({ preventScroll: true }); };
actions.fois = v => { const n = Math.max(1, Math.min(joursMax(), souple() + +v)); Api.garder('souple', n); reglerSemaine(); redessinerJours(); const b = $(`.choixJours [data-a=fois][data-v="${v}"]`); (b.disabled ? $(`.choixJours [data-a=fois][data-v="${-v}"]`) : b).focus({ preventScroll: true }); };
const joursFixes = () => H`<div class="jours" role="group" aria-label="Tes jours">${JOURS.map((j, i) => H`<button type="button" data-a="jour" data-v="${i}" class="${mesJours().includes(i) ? 'y' : ''}" aria-pressed="${mesJours().includes(i) ? 'true' : 'false'}" aria-label="${j}">${j[0]}</button>`)}</div><div class="semaineType" aria-live="polite">${semaineType()}</div>`;
const motJours = () => souple() ? { 3: 'Trois fois au plus pour commencer. Deux suffisent déjà pour progresser.', 5: 'Jusqu’à cinq fois. Deux ou trois suffisent déjà pour progresser.', 7: 'Pas de jours fixes, tu décides au fur et à mesure.' }[joursMax()] : ({ 3: 'Trois jours au plus pour commencer. Deux suffisent déjà pour progresser.', 5: 'Jusqu’à cinq jours. Deux ou trois suffisent déjà pour progresser.', 7: 'Choisis autant de jours que tu veux.' })[joursMax()];
const semaineType = () => { const l = mesJours(), k = l.length, n = (E && jeton() ? programmeEcrit() : EXOS.depart(Api.lire('cible'))).seances.length || 3, suivis = l.some((d, i) => l[i + 1] === d + 1);
  return k ? H`<ol class="${k > 4 ? 'serre' : ''}">${l.map((d, i) => H`<li><b>${JOURS[d]}</b><span>${`Séance ${i + 1}${i < n ? '' : `, comme la ${i % n + 1}`}`}</span></li>`)}</ol><p class="doux">${k > 6 && !mentorIci() ? 'Prends un jour de repos dès que tu en as besoin. C’est là que le corps récupère.' : k > n ? `À partir de la séance ${n + 1}, tu refais les mêmes${niveau() && niveau().plus < 0 ? '' : ', en plus court'}.` : mentorIci() ? '' : suivis ? 'Si tu peux, garde un jour de repos entre deux séances.' : k > 1 ? 'Un jour de repos entre deux séances aide ton corps à récupérer.' : 'Une séance par semaine, c’est déjà bien.'}</p>` : H`<p class="doux">Touche les jours où tu peux y aller. Si ça change tout le temps, prends Flexible.</p>`; };
actions.jour = (v, b) => {
  const l = mesJours(), d = +v, y = !l.includes(d); if (y && l.length >= joursMax()) return toast(joursMax() === 3 ? 'Trois jours au plus pour commencer. Retire un jour pour en choisir un autre.' : 'Cinq jours au plus pour l’instant. Retire un jour pour en choisir un autre.');
  Api.garder('jours', y ? [...l, d].sort((x, z) => x - z) : l.filter(x => x !== d)); reglerSemaine(); b.classList.toggle('y', y); b.setAttribute('aria-pressed', y); $('.semaineType').innerHTML = semaineType().s;
  const s = $('.pied [data-a=suite]'); if (s) s.disabled = !mesJours().length;
};
// l'invitation est gardée avant la réponse, et le code reste dans l'adresse : une page rechargée ou une adresse recopiée ne la perd plus
async function voirInvite(code) {
  const nom = porte.nom; porte = { ...porte, code }; Api.garder('invite', code); const r = await Api.appel('voir', { invite: code });
  if (r.err) { if (r.err !== 'reseau') { Api.garder('invite', null); if (lien().e) history.replaceState(history.state, '', location.pathname); } porte = { nom, code: r.err === 'servie' || r.err === 'ferme' ? '' : code, souci: erreurs[r.err] || 'Ça n’a pas marché. Réessaie.' }; return rendre(); }
  if (!jeton()) history.replaceState(history.state, '', location.pathname + '#e=' + encodeURIComponent(code)); porte = { nom, code, info: r }; rendre();
}
const codeDans = v => { const m = v.match(/[#&]e=([^&\s]+)/); return m ? m[1] : /\/rejoindre\b/i.test(v) ? 'rejoindre' : v.trim(); };   // un lien, le lien public du responsable, ou un code
actions.voirInvite = () => { const v = codeDans($('#invite').value); if (!v) return toast('Colle le lien ou le code.'); return voirInvite(v); };
// un lien collé dans la case : pas besoin de toucher Continuer
document.addEventListener('paste', e => { if (e.target.id === 'invite') setTimeout(() => { const z = $('#invite'); if (z && /[#&]e=\w{9}|\/rejoindre\b/i.test(z.value)) actions.voirInvite(); }); });
// un lien suivi depuis dehors : on ne montre pas la page du code pendant qu'on le lit
function ouvrirInvite(code) { porte = { nom: porte.nom, code, cherche: true }; vue = { nom: 'rejoindre' }; rendre(); return voirInvite(code); }
function entrer(r) { Api.garder('jeton', r.jeton); if (r.etat.equipe && Api.lire('aussi') === r.etat.equipe.objectif) Api.garder('aussi', Api.lire('cible')); for (const k of ['invite', 'nouveau', 'cible']) Api.garder(k, null); poser(r.etat); if (r.code) Api.garder('code', r.code); porte = {}; }
/* Les questions sont finies, mais on n'a pas encore de groupe. Rien n'est parti à la base : le prénom et l'invitation attendent sur le téléphone, et l'appli s'ouvre sur les groupes. */
const nouveau = () => E && jeton() ? null : Api.lire('nouveau');
function finirQuestions() {
  const nom = $('#nom').value.trim(); if (!nom) return toast(erreurs.nom); if (!$('#accord').checked) return toast('Coche la case pour continuer.');
  porte.nom = nom; Api.garder('nouveau', { nom, code: porte.code, info: porte.info, cle: auHasard() }); Api.garder('invite', null); aller('pret', {}, true);
}
const enLigne = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l.at(-1) : l[0];
ecrans.pret = () => { const [but, regle] = CIBLES[Api.lire('cible')] || CIBLES.muscle, plus = aussi(Api.lire('cible')), j = mesJours();
  return H`<main class="page arrivee pret"><div class="titre"><h1>${nouveau().nom}, ton plan est prêt</h1></div><div class="scenette">${rangee({ exos: imagesDe({ objectif: Api.lire('cible') }) })}</div>
    <ul class="recap">${[['cible', lesDeux(but, plus && CIBLES[plus][0]), plus ? `${regle} En plus : ${EN_PLUS[plus].toLowerCase()}` : regle], ['calendrier', souple() ? `Flexible, ${souple()} par semaine` : j.length > 6 ? 'Tous les jours' : j.length ? enLigne(j.map((d, i) => i ? JOURS[d].toLowerCase() : JOURS[d])) : 'Tes jours, plus tard', souple() ? 'Tu viens quand tu veux.' : j.length ? 'Ils seront marqués sur ta semaine.' : 'Tu les choisiras dans ton profil.'], ['haltere', 'Pour commencer', (niveau() || NIVEAUX.debut).conseil]].map(([i, t, p]) => H`<li>${ico(i)}<div><b>${t}</b><small>${p}</small></div></li>`)}</ul>
    <div class="pied"><button class="btn" data-a="repeter">Continuer</button></div></main>`; };
/* Pourquoi les séances ne changent pas : trois lignes et le même geste, trois fois. Demande de HMG du 27/12/2026. À l'arrivée, puis depuis Séances. */
const REPETER = [['coche', 'Tu maîtrises mieux le geste', 'Il devient plus naturel chaque semaine.'], ['haltere', 'Tu soulèves plus lourd', 'Un peu à la fois, quand c’est facile.'], ['courbe', 'Tu évolues plus facilement', 'L’appli retient tes poids d’une fois sur l’autre.']];
const repeter = objectif => { const [e] = imagesDe({ objectif }); return H`<p class="doux">Plus tu les répètes, plus tu progresses.</p><div class="scenette fois3">${rangee({ exos: [e, e, e] })}</div><ul class="recap pourquoi">${REPETER.map(([i, t, p]) => H`<li>${ico(i)}<div><b>${t}</b><small>${p}</small></div></li>`)}</ul>`; };
actions.repeter = () => aller('repeter');
ecrans.repeter = () => H`<main class="page arrivee pret"><div class="titre"><h1>Les mêmes exercices, chaque semaine</h1></div>${repeter(Api.lire('cible'))}<div class="pied"><button class="btn" data-a="versGroupes">Entrer dans l’appli</button></div></main>`;
actions.pourquoi = () => ouvrir({ nom: 'pourquoi' });
feuilles.pourquoi = () => H`<h2>Les mêmes exercices, chaque semaine</h2>${repeter(E.equipe.objectif)}<button class="btn" data-a="fermer">J’ai compris</button>`;
actions.versGroupes = () => aller('accueil', {}, true);
/* dans l'appli, sans groupe : l'accueil propose celui de l'objectif donné à l'arrivée, les autres onglets disent ce qui arrive */
ecrans.choisirGroupe = () => { const n = nouveau(), jour = aujourdhui(), l = n.info.equipes, miens = l.filter(e => e.objectif === Api.lire('cible')), e = !vue.tous && miens.length === 1 && miens[0];
  return cadre(H`<main class="page accueil groupes"><div class="tete jour"><div><h1>Salut ${n.nom}</h1><time datetime="${jour}">${dateFr(jour, { weekday: 'long', day: 'numeric', month: 'long' })}</time></div></div>
    ${e ? H`<section class="grande"><div class="podium">${mouvement(imagesDe(e)[0].k)}</div><div class="dit"><p>Ton groupe</p><h2>${e.nom}</h2><span class="infos"><span>${ico('ami')}${e.membres ? pluriel(e.membres, 'membre') : 'Tu ouvres le groupe'}</span>${avecQui(e)}</span></div><button class="btn" data-a="rejoindreGroupe" data-v="${e.id}">Rejoindre${ico('fleche')}</button></section>
      <p class="doux">${aQuoi(e)} Le groupe verra ton prénom, ${n.nom}.</p><button class="btn v" data-a="autresObjectifs">Voir les autres objectifs</button>`
    : H`<div><h2 class="grandTitre">Choisis ton objectif</h2><p class="doux">Chaque objectif a son groupe et ses séances. Tu pourras en changer.</p></div>
      ${(vue.tous || !miens.length ? l : miens).map(e => H`<button class="affiche" data-a="groupe" data-v="${e.id}"><span class="scenette">${rangee({ exos: imagesDe(e) })}</span><span class="ligne"><span><b>${e.nom}</b><span class="infos"><span>${ico('ami')}${e.membres ? pluriel(e.membres, 'membre') : 'Nouveau groupe'}</span>${avecQui(e)}</span></span><span class="rb plein">${ico('fleche')}</span></span></button>`)}
      <button class="btn v" data-a="refaire">Refaire les questions</button>`}</main>`); };
actions.autresObjectifs = () => aller('accueil', { tous: true });
const avecQui = e => { const i = nouveau().info; return i.equipe === e.id && !i.coach ? H`<span>${ico('coche')}${i.parrain} y est</span>` : ''; };
const ATTENTES = { seances: ['haltere', 'Séances', 'Tes séances arrivent avec ton groupe', 'Tu n’auras qu’à appuyer sur Commencer.'], chat: ['bulle', 'Groupe', 'Ton groupe sera ici', 'Vous pourrez vous parler et voir qui s’est entraîné.'], aide: ['aide', 'Aide', 'Tes questions iront ici', 'Un Mentor HMG te répond. Les mentors vont à la salle depuis au moins 4 ans.'], progres: ['courbe', 'Tes progrès', 'Tes progrès s’afficheront ici', 'Tu verras tes séances et les charges que tu notes.'] };
ecrans.sansGroupe = () => { const [i, t, titre, mot] = ATTENTES[vue.nom]; return cadre(H`<main class="page"><div class="tete"><h1>${t}</h1></div><section class="trace depart">${ico(i)}<h2>${titre}</h2><p>${mot}</p><button class="btn" data-a="onglet" data-v="accueil">Voir mon groupe</button></section></main>`); };
actions.refaire = () => { const n = nouveau(); porte = { code: n.code, info: n.info, nom: n.nom }; aller('rejoindre'); };
actions.groupe = id => ouvrir({ nom: 'groupe', id });
feuilles.groupe = f => { const n = nouveau(), e = n.info.equipes.find(x => x.id === f.id), { k } = imagesDe(e)[0];
  return H`<div class="studio large">${mouvement(k)}<button class="rb" data-a="fermer" aria-label="Fermer">${ico('fermer')}</button></div><div><h2>${e.nom}</h2><p class="infos"><span>${ico('ami')}${combien(e.membres)}</span>${avecQui(e)}</p></div>
    <p class="doux">${aQuoi(e)} Vous faites les mêmes séances, vous vous parlez dans le groupe, et les Mentors HMG, au moins 4 ans de salle, répondent à tes questions.</p>
    ${f.pris ? H`<label class="champ"><span>« ${n.nom} » est déjà pris dans ce groupe. Choisis un autre prénom.</span><input type="text" id="nom" maxlength="20" autocomplete="nickname" value="${n.nom}"></label>` : H`<p class="doux">Le groupe verra ton prénom : ${n.nom}.</p>`}
    <button class="btn" data-a="rejoindreGroupe" data-v="${e.id}">Rejoindre ce groupe</button><button class="btn v" data-a="fermer">Voir les autres objectifs</button>`; };
actions.rejoindreGroupe = async id => {
  const n = nouveau(), z = $('#nom'), nom = z ? z.value.trim() : n.nom; if (!nom) return toast(erreurs.nom);
  if (nom !== n.nom) Api.garder('nouveau', { ...n, nom });
  const r = await Api.appel('rejoindre', { invite: n.code, equipe: id, nom, seize: true, cle: n.cle });   // la clé : si la réponse se perd, ce téléphone peut recommencer
  if (r.err === 'pris') { ouvrir({ nom: 'groupe', id, pris: true }); return $('#nom').select(); }
  if (['inconnu', 'servie', 'ferme'].includes(r.err)) { feuille = null; return relireGroupes(); }
  if (probleme(r)) return; entrer(r); reglerSemaine(); Api.garder('visite', 1); etape('rejoint'); if (QUESTION_PARCOURS) { Api.garder('parcours', 'demander'); return demanderParcours(); } bienvenue(); toast(`Te voilà dans « ${E.equipe.nom} ».`);
};
// l'appli se rouvre sans groupe : on relit l'invitation, ou celle d'un nouveau lien. Sans réseau, on garde ce qu'on avait
async function relireGroupes(code) {
  const n = nouveau(), r = await Api.appel('voir', { invite: code || n.code, cle: n.cle }); if (!nouveau() || r.err === 'reseau') return;
  if (r.err && code && code !== n.code) return probleme(r);
  if (r.err) { if (!['inconnu', 'servie', 'ferme'].includes(r.err)) return probleme(r);
    Api.garder('nouveau', null); porte = { nom: n.nom, souci: r.err !== 'inconnu' ? erreurs[r.err] : 'Cette invitation ne marche plus. Demande un nouveau lien.' }; feuille = null; history.replaceState({ vue: vue = { nom: 'rejoindre' } }, '', location.pathname); return rendre(); }
  Api.garder('nouveau', { ...nouveau(), code: code || n.code, info: r }); if (!feuille && onglets().some(o => o[0] === vue.nom)) rendre();
}
const champsEquipe = () => H`<div class="champ"><span>L’objectif du groupe</span>${choixBut(porte.objectif)}</div><label class="champ"><span>Le nom du groupe</span><input type="text" id="equipe" maxlength="40" autocomplete="off" placeholder="Muscle, le soir"></label>`;
actions.objectif = (v, b) => { porte.objectif = v; cocher(b); };
const equipeOk = () => { const t = !porte.objectif ? 'Choisis l’objectif du groupe.' : !$('#equipe').value.trim() ? 'Donne un nom au groupe.' : ''; if (t) toast(t); return !t; };
ecrans.coacher = () => H`<main class="page"><div class="tete">${marque('pose')}</div><h1>Ouvre ton appli</h1><p class="doux" style="font-size:17px">Tu es le responsable. Trois groupes sont créés avec leur programme de départ : ${Object.values(BUTS).map(b => b.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' et $1')}. Tu pourras tout changer.</p>
  <label class="champ"><span>Ton prénom</span><input type="text" id="nom" maxlength="20" autocomplete="given-name"></label>${accord}<button class="btn" data-a="creer">Ouvrir mes groupes</button></main>`;
actions.creer = async () => {
  const nom = $('#nom').value; if (!nom.trim()) return toast(erreurs.nom); if (!$('#accord').checked) return toast('Coche la case pour continuer.');
  const r = await Api.appel('creer', { cle: porte.cle, nom, seize: true, equipes: Object.entries(BUTS).map(([objectif, n]) => ({ nom: n, objectif, programme: EXOS.depart(objectif) })) }); if (probleme(r)) return; entrer(r); bienvenue();
};
ecrans.retrouver = () => H`<main class="page entrer">${teteRetour('Retrouver ton compte')}<p class="doux">Entre ton code de secours. Il est dans ton profil, sur le téléphone où tu utilises déjà l’appli.</p><label class="champ"><span>Code de secours</span><input type="text" id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX"></label><button class="btn" data-a="retrouver">Ouvrir mon compte</button></main>`;
actions.retrouver = async () => {
  const code = $('#code').value; if (/^\s*(\d\s*){6}$/.test(code)) return Api.lire('court') ? aller('court') : toast('Sur un nouveau téléphone, entre d’abord ton code de secours. Tes 6 chiffres marcheront ensuite.');
  const r = await Api.appel('retrouver', { code }); if (probleme(r)) return; entrer(r); etape('deja'); Api.garder('code', code.toUpperCase().replace(/[^0-9A-Z]/g, '')); if (!E.moi.coach) return bienvenue();   // un membre qui passe de Snapchat à Safari voit ici la page pour mettre l'appli sur l'écran, s'il ne l'a pas encore vue
  aller(Api.lire('court') ? 'suivi' : 'court', { choisir: true }, true);
};
/* Les six chiffres du responsable, comme pour déverrouiller un téléphone. « court » est le secret de ce téléphone : sans lui, les chiffres n'ouvrent rien. */
ecrans.court = () => H`<main class="${'page court' + (vue.choisir ? '' : ' entrer')}">${teteRetour(vue.choisir ? vue.un ? 'Encore une fois' : 'Choisis 6 chiffres' : 'Ton code')}<p class="doux">${vue.choisir ? vue.un ? 'Entre les mêmes chiffres pour vérifier.' : 'Ils rouvriront tes trois modes sur ce téléphone, sans lien. Ailleurs, ils n’ouvrent rien.' : 'Entre tes 6 chiffres.'}</p>
  <label class="six"><input type="text" id="six" inputmode="numeric" maxlength="6" autocomplete="off" aria-label="Tes 6 chiffres"><span aria-hidden="true">${[...'123456'].map(() => H`<i></i>`)}</span></label>
  ${vue.choisir ? H`<button class="btn v" data-a="onglet" data-v="suivi">Plus tard</button>` : H`<button class="btn v" data-a="porte" data-v="retrouver">Utiliser mon code de secours</button>`}</main>`;
apres.court = () => { if (!vue.choisir) chargerClics(); $('#six').focus({ preventScroll: true }); };
function nonSix(mot) { const z = $('.six'); z.firstChild.value = ''; points(z.firstChild); if (z.animate && !fige) z.animate([0, -9, 8, -6, 4, 0].map(x => ({ transform: `translateX(${x}px)` })), 380); if (navigator.vibrate) navigator.vibrate(60); toast(mot); }
const points = i => [...i.nextElementSibling.children].forEach((x, n) => x.classList.toggle('y', n < i.value.length));
async function six(i) {
  i.value = i.value.replace(/\D/g, ''); points(i); const code = i.value; if (code.length < 6 || i.disabled) return;
  if (vue.choisir && !vue.un) { if (/^(\d)\1{5}$/.test(code) || ['123456', '654321'].includes(code)) return nonSix(erreurs.simple); vue.un = code; rendre(); return; }
  if (vue.choisir && code !== vue.un) { vue.un = null; rendre(); return nonSix('Ce n’est pas le même code. Recommence.'); }
  i.disabled = true; const appareil = Api.lire('court') || auHasard();
  const r = await Api.appel(vue.choisir ? 'court' : 'court_ouvrir', { appareil, code }); i.disabled = false; if (!i.isConnected) return;
  if (vue.choisir) { if (probleme(r)) { vue.un = null; return rendre(); } Api.garder('court', appareil); aller('suivi', {}, true); return toast('C’est noté. Ces 6 chiffres rouvrent l’appli sur ce téléphone.'); }
  if (r.err === 'faux') { nonSix(`Ce n’est pas ça. Il te reste ${pluriel(r.reste, 'essai')}.`); return i.focus(); }
  if (r.err === 'bloque' || r.err === 'inconnu') { Api.garder('court', null); aller('retrouver', {}, true); return toast(r.err === 'bloque' ? erreurs.bloque : 'Ces 6 chiffres ne marchent plus ici. Entre ton code de secours.'); }
  if (probleme(r)) { i.value = ''; return points(i); }
  entrer(r); aller('modes', {}, true);
}
actions.choisirCourt = () => aller('court', { choisir: true });
// le code de secours se lit dans le profil, plus sur une page à l'entrée (demande de HMG du 30/12/2026)
const codeLisible = () => (Api.lire('code') || '').replace(/(.{4})(?=.)/g, '$1-');
const installee = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, iphone = () => /iPhone|iPad/.test(navigator.userAgent);
async function copier(t, dit) { try { await navigator.clipboard.writeText(t); toast(dit); } catch { toast('Appuie longtemps dessus pour le copier.'); } }
actions.copierCode = () => copier(codeLisible(), 'Code copié.');
actions.onglet = v => aller(v, {}, onglets().some(o => o[0] === vue.nom) || vue.nom === 'envoyee');

/* ---------- accueil du membre */
function semaine() {
  const l = lundi(), a = aujourdhui(), j = new Set(miennes().map(x => x.j)), m = enAvance() ? [] : mesJours();
  return H`<div class="sem" role="group" aria-label="Ta semaine">${'LMMJVSD'.split('').map((c, i) => { const d = plusJours(l, i), fait = j.has(d), prevu = !fait && d >= a && m.includes(i); return H`<span class="${(fait ? 'd ' : prevu ? 'p ' : '') + (d === a ? 'n' : '')}" role="img" aria-label="${dateFr(d, { weekday: 'long', day: 'numeric' }) + (fait ? ', séance faite' : prevu ? ', jour de séance' : '')}" ${d === a ? brut('aria-current="date"') : ''}>${c}<i>${fait ? ico('coche') : jourDe(d).getDate()}</i></span>`; })}</div>`;
}
// le prochain jour choisi ; un jour passé sans séance n'est jamais montré du doigt
const prochainJour = () => { if (souple()) return enAvance() ? iciJour() === 6 ? 'dès demain' : 'dès lundi' : iciJour() > 3 ? 'avant lundi' : 'quand tu veux';   // « Flexible » : aucun jour n'est attendu
  if (enAvance()) { const d = mesJours()[programme().seances.filter(s => estFaite(s.id)).length]; return d == null ? '' : d === 0 && iciJour() === 6 ? 'demain' : JOURS[d].toLowerCase(); }
  const a = aujourdhui(), l = mesJours(), ici = (jourDe(a).getDay() + 6) % 7, n = [0, 1, 2, 3, 4, 5, 6].find(x => l.includes((ici + x) % 7) && !(x === 0 && miennes().some(y => y.j === a))); return n == null ? '' : n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : JOURS[(ici + n) % 7].toLowerCase(); };
const boutonProfil = () => H`<button data-a="profil" aria-label="Mon profil">${av(membre(E.moi.id))}</button>`;
function carteSeance() {
  const p = programme(), s = cours ? seanceNommee(cours.sid) || { id: cours.sid, titre: cours.titre, exos: cours.exos } : aFaire(), n = p.seances.length;
  if (!s) return H`<section class="grande repos2">${n ? rangee(p.seances[0], 3) : ''}<h2>${n ? 'Une semaine d’avance' : 'Le programme arrive'}</h2><p>${n ? `Bravo${aideur() ? '' : ', repose-toi'}. La suite arrive lundi.` : 'Les premières séances sont en préparation.'}</p>${n ? H`<button class="btn" data-a="onglet" data-v="chat">Voir le groupe</button>` : ''}</section>`;
  const i = p.seances.findIndex(x => x.id === s.id), k = mouvements(s)[0];
  return H`<section class="grande">${k ? H`<div class="podium">${mouvement(k)}</div>` : ''}<div class="dit"><p>${cours ? 'En cours' : i < 0 ? 'Ta séance' : `Séance ${i + 1} sur ${n}${prochainJour() ? ', ' + prochainJour() : ''}`}</p><h2>${s.titre}</h2>${infos(s)}</div>
    ${cours ? H`<button class="btn" data-a="reprendre">Reprendre${ico('fleche')}</button>` : H`<button class="btn" data-a="seance" data-v="${s.id}">Commencer${ico('fleche')}</button>`}</section>`;
}
// les autres séances de la semaine, en images
function autresSeances() {
  const p = programme(), la = cours ? cours.sid : (aFaire() || {}).id, l = p.seances.filter(s => s.id !== la); if (!l.length) return '';
  return H`<div class="tetiere"><h2 class="sous">${enAvance() ? `Semaine du ${dateFr(semaineMontree())}` : 'Cette semaine'}</h2><button data-a="onglet" data-v="seances">Tout voir</button></div><div class="defile">${l.map(s => H`<button class="vignette" data-a="seance" data-v="${s.id}"><span class="scenette">${rangee(s, 2)}<span class="num">${p.seances.indexOf(s) + 1}</span>${estFaite(s.id) ? rond(true) : ''}</span><b>${s.titre}</b>${infos(s)}</button>`)}</div>`;
}
function dejaFaite(id) {
  const l = [...new Set(faites().filter(x => x.s === id && x.m !== E.moi.id).map(x => x.m))].map(membre).filter(Boolean);
  return H`<button class="carte" data-a="onglet" data-v="chat">${l.length ? H`<span class="pile">${l.slice(0, 4).map(m => av(m))}</span>` : ''}<div><b>${l.length ? (l.length > 1 ? pluriel(l.length, 'personne') + ' l’ont déjà faite' : l[0].nom + ' l’a déjà faite') : 'Personne ne l’a encore faite'}</b><small>dans ton groupe</small></div>${ico('fleche')}</button>`;
}
// ce que ChatGPT nous a conseillé : rassurer à la première séance, ne jamais culpabiliser après
const debut = () => !Object.keys(E.charges || {}).length && !miennes().length && !Api.lire('premiere');
// la semaine d'après est déjà là : on dit pourquoi, et quand elle commence. Une semaine pas finie n'est jamais montrée du doigt
function motSemaine() {
  if (cours || !enAvance() || !aFaire()) return ''; const n = faitesIci().length, j = prochainJour(), suite = j ? `La suite commence ${j}.` : 'La suite commence lundi.';
  return semaineFinie() && n ? H`<div class="carte pale">${rond(true)}<div><b>Semaine finie, bravo</b><small>${pluriel(n, 'séance faite', 'séances faites')}. ${aideur() ? suite : 'Repose-toi. ' + suite}</small></div></div>`
    : debut() && niveau() && !aideur() ? '' : H`<div class="carte pale"><div><b>Ta nouvelle semaine est prête</b><small>${j ? `Première séance ${j}.` : 'Elle commence lundi.'}</small></div></div>`;
}
function motDouceur() {
  if (aideur() || cours) return '';
  if (!niveau()) return suivi() ? '' : H`<button class="carte pale" data-a="monNiveau"><div><b>Depuis quand tu vas à la salle ?</b><small>Réponds une fois, et tes séances s’adaptent.</small></div>${ico('fleche')}</button>`;   // entré avant cette question
  if (debut()) return H`<div class="carte pale"><div><b>${enAvance() && prochainJour() ? `Ta première séance : ${prochainJour()}` : 'Ta première séance ici'}</b><small>${niveau().conseil}</small></div></div>`;
  if (enRodage() && !suivi() && Api.lire('rodage') >= RODAGE) return H`<div class="carte pale col"><b>${Api.lire('rodage')} séances faites, bravo</b><small>On ajoute une série par exercice ?</small><span class="deuxPuces"><button class="puce" data-a="finRodage" data-v="1">Oui, j’ajoute</button><button class="puce s" data-a="finRodage">Pas encore</button></span></div>`;
  const ici = (jourDe(aujourdhui()).getDay() + 6) % 7;   // pas de rappel tant qu'il reste un de ses jours cette semaine
  if (!enAvance() && Api.lire('premiere') && !miennes().length && ici >= 3 && !mesJours().some(j => j >= ici) && aFaire()) return H`<div class="carte pale"><div><b>Pas encore venu cette semaine ? Pas grave.</b><small>Une seule séance, même courte, et tu gardes le rythme.</small></div></div>`;
  return '';
}
function carteReponse() {   // un mentor a répondu
  const q = E.reponse; if (!q || aideur()) return '';
  if (q.carnet) return H`<button class="carte rep" data-a="carnet">${av({ t: q.t, nom: q.nom })}<div><b>${q.nom} a relu ta séance</b><small>${q.x}</small></div>${ico('fleche')}</button>`;
  if (q.a && q.m) return auteurReponse(q, false);
  return H`<button class="carte rep" data-a="onglet" data-v="aide">${av({ t: q.t, nom: q.nom })}<div><b>${q.nom} t’a répondu</b><small>${q.x.length > 110 ? q.x.slice(0, 108) + '…' : q.x || 'Une photo'}</small></div>${ico('fleche')}</button>`;
}
function carteAider() {
  const n = (E.aide || []).filter(q => q.attend).length; if (!E.moi.assistant || !n) return '';
  return H`<button class="carte rep" data-a="onglet" data-v="aide">${ico('aide')}<div><b>${n > 1 ? n + ' personnes attendent' : 'Quelqu’un attend'} une réponse</b><small>Tu peux aider en deux touches.</small></div>${ico('fleche')}</button>`;
}
function motDuCoach() {
  const p = programme(), c = suivi() || coach(); if (!c || c.id === E.moi.id && !E.moi.coach || !p.mot && !p.voix) return '';
  return H`<div class="carte mot">${av(c)}<div><b>Le mot ${de(c.nom)}</b>${p.mot ? H`<small>${p.mot}</small>` : ''}</div>${p.voix ? H`<button class="lec" data-a="ecouter" data-v="${p.voix}" aria-label="Écouter le message">${LECTURE}</button>` : ''}</div>`;
}
ecrans.accueil = () => { const s = aFaire(), jour = aujourdhui();
  return cadre(H`<main class="page accueil"><div class="tete jour">${boutonProfil()}<div><h1>Salut ${E.moi.nom}</h1><time datetime="${jour}">${dateFr(jour, { weekday: 'long', day: 'numeric', month: 'long' })}</time></div><button class="rb" data-a="inviter" aria-label="Inviter un ami">${ico('ami')}</button></div>${carteReponse()}${carteAider()}${semaine()}${motSemaine()}${motDouceur()}${carteSeance()}
    ${carteEvolution()}
    ${s && !cours && !debut() && !enAvance() ? dejaFaite(s.id) : ''}${autresSeances()}${motDuCoach()}${file().length ? H`<p class="doux" style="text-align:center;font-size:15px">Une séance attend le réseau pour partir.</p>` : ''}</main>`); };

/* ---------- les séances de la semaine */
const rond = y => H`<span class="${'rond ' + (y ? 'y' : '')}" ${y ? brut('role="img" aria-label="Faite"') : ''}></span>`;
ecrans.seances = () => { const p = programme(), de = suivi(), pr = enAvance() ? null : semaineAutre(), f = p.seances.filter(s => estFaite(s.id)).length, la = cours ? null : (aFaire() || {}).id;
  return cadre(H`<main class="page"><div class="tete"><h1>Séances</h1>${boutonProfil()}</div><p class="doux">Semaine du ${dateFr(semaineMontree())}${p.seances.length ? H`, ${f} sur ${p.seances.length}` : ''}</p>${motSemaine()}${!enAvance() && p.seances.length < semainePleine().seances.length ? H`<p class="doux">Selon les jours qu’il te reste. Lundi, ta semaine complète.</p>` : ''}${quiSuivre()}
    ${E.moi.coach ? H`<button class="carte" data-a="programmeGroupe">${ico('calendrier')}<div><b>Le programme du groupe</b><small>Changer les séances ou ton mot.</small></div>${ico('fleche')}</button>${de ? '' : H`<button class="carte" data-a="carnet">${ico('crayon')}<div><b>Mes séances</b><small>${E.carnet ? 'En pause. Tu suis celles du groupe.' : 'Ton programme à toi, séparé de celui du groupe.'}</small></div>${ico('fleche')}</button>`}` : ''}
    ${p.seances.length && !semaineAutre() && !aideur() ? H`<button class="carte pale" data-a="pourquoi">${ico('change')}<div><b>Mêmes exercices chaque semaine</b><small>C’est comme ça qu’on progresse.</small></div>${ico('fleche')}</button>` : ''}
    ${de && de.id === E.moi.id ? H`<button class="carte" data-a="carnet">${ico('crayon')}<div><b>${nomCarnet()}</b><small>${de.par ? 'Validé par ' + de.par : 'Tu suis tes propres séances'}</small></div>${ico('fleche')}</button>`
      : ''}
    ${cours ? H`<button class="carte" data-a="reprendre"><div><b>${cours.titre}</b><small>Séance commencée</small></div><span class="puce b">Reprendre</span></button>` : ''}
    ${p.seances.map((s, i) => s.id === la ? H`<button class="affiche" data-a="seance" data-v="${s.id}"><span class="scenette">${rangee(s)}<span class="num">${i + 1}</span></span><span class="ligne"><span><b>${s.titre}</b>${infos(s)}</span><span class="rb plein">${ico('fleche')}</span></span></button>`
      : H`<button class="affiche petite" data-a="seance" data-v="${s.id}"><span class="scenette">${rangee(s, 1)}</span><span class="ligne"><span><small>Séance ${i + 1}${s.encore ? `, comme la ${s.encore}` : ''}</small><b>${s.titre}</b>${infos(s)}</span>${estFaite(s.id) ? H`<span class="rond y" role="img" aria-label="Séance faite"></span>` : ico('fleche')}</span></button>`)}
    ${p.seances.length ? '' : H`<p class="vide">Le programme arrive.</p>`}${motDuCoach()}${autresProgrammes()}
    ${p.seances.length ? H`<p class="doux petit astuce">Appuie longtemps sur une séance pour la copier.</p>` : ''}
    ${pr ? H`<h2 class="sous">La semaine prochaine</h2>${pourMesJours(pr.data).seances.map(s => H`<div class="carte"><span class="mini">${mouvements(s).length ? geste(mouvements(s)[0]) : ico('haltere')}</span><div><b>${s.titre}</b>${infos(s)}</div></div>`)}` : ''}</main>`); };
/* Suivre un mentor (demande de HMG du 31/12/2026 : « comme un réseau où on suit la séance de qui on veut, ou sinon séance générale »).
   En haut de Séances, une rangée de visages : la séance générale, puis tous les mentors que le responsable propose, quel que soit leur objectif. Sans rien faire, on suit la générale. */
const enNom = m => de(m.nom);
const mentorSuivi = p => ({ id: p.m, nom: p.nom, t: p.t, p: p.p, a: true });
const aSuivre = () => { const ici = suivi(); return (E.programmes || []).slice().sort((a, b) => (ici ? (b.m === ici.id) - (a.m === ici.id) : 0)); };   // celui qu'on suit d'abord, puis l'ordre de la base
const visage = (y, geste, qui, nom, dit) => H`<button data-a="${geste[0]}" data-v="${geste[1] || ''}" class="${y ? 'y' : ''}" aria-label="${dit + (y ? ', tu suis ces séances' : '')}"><span>${qui}${y ? rond(true) : ''}</span><b>${nom}</b></button>`;
function quiSuivre() {
  const l = aSuivre(), ici = suivi(); if (E.moi.coach || !l.length) return '';
  return H`<div class="tetiere"><h2 class="sous">Tu suis</h2><button data-a="mentors">Tous les mentors</button></div>
    <div class="visages">${visage(!ici, ici ? ['suivre'] : ['mentors'], H`<span class="av tous">${ico('gens')}</span>`, 'Générale', 'La séance générale')}${ici && ici.id === E.moi.id ? visage(true, ['carnet'], av(membre(E.moi.id)), 'Toi', nomCarnet()) : ''}${l.map(p => visage(!!ici && ici.id === p.m, ['programmeDe', p.m], av(mentorSuivi(p)), p.nom, 'Les séances ' + de(p.nom)))}</div>`;
}
const carteMentor = p => { const y = !!suivi() && suivi().id === p.m; return H`<button class="affiche petite" data-a="programmeDe" data-v="${p.m}"><span class="scenette">${rangee({ exos: p.exos.map(k => ({ k })) }, 1)}</span><span class="ligne"><span><small class="par">${av(mentorSuivi(p))}${p.nom}</small><b>${p.titre || 'Ses séances'}</b><span class="infos">${p.objectif ? H`<span>${ico('cible')}${BUTS[p.objectif]}</span>` : ''}<span>${ico('calendrier')}${pluriel(p.n, 'séance')}</span>${p.suivis ? H`<span>${ico('ami')}${p.suivis}</span>` : ''}</span></span>${y ? rond(true) : ico('fleche')}</span></button>`; };
actions.mentors = () => aller('mentors');
ecrans.mentors = () => { const ici = suivi(), l = aSuivre();
  return H`<main class="page">${teteRetour('Quelles séances suivre ?')}<div class="choix"><button class="${'rang' + (ici ? '' : ' y')}" data-a="${ici ? 'suivre' : 'versSeances'}" aria-pressed="${String(!ici)}">${vignetteBut(E.equipe)}<span><b>La séance générale</b><small>Celle du groupe ${E.equipe.nom}</small></span></button></div>
    <h2 class="sous">Les séances d’un mentor</h2>${l.length ? l.map(carteMentor) : H`<p class="doux">Aucun mentor ne propose ses séances pour l’instant.</p>`}</main>`; };
actions.versSeances = () => aller('seances', {}, true);
// en bas de Séances : ses propres séances, et de quoi attendre tant qu'aucun mentor ne propose les siennes
function autresProgrammes() {
  const ici = suivi(), l = E.programmes || [];
  if (E.moi.coach) return l.length ? H`<h2 class="sous">Les mentors que les membres peuvent suivre</h2>${l.map(carteMentor)}` : '';
  return H`${l.length || E.moi.assistant ? '' : H`<div class="carte pale">${ico('gens')}<div><b>Bientôt, les séances des mentors</b><small>Tu pourras suivre celles de la personne de ton choix.</small></div></div>`}
    ${ici && ici.id === E.moi.id ? '' : H`<button class="btn s" data-a="carnet">${ico('crayon')}${nomCarnet()}</button>`}`;
}
let programmeLu = null;   // celui qu'on regarde avant de le suivre
actions.programmeDe = v => { programmeLu = null; aller('programmeDe', { id: v }); };
apres.programmeDe = async () => { if (programmeLu && programmeLu.m === vue.id) return; const r = await Api.appel('programme_assistant', { membre: vue.id }); if (vue.nom !== 'programmeDe' || probleme(r)) return; programmeLu = r; if (!feuille) rendre(); };
// ce que contient un programme, à lire séance par séance : pour un membre, et pour le responsable avant de valider
const seancesLues = (d, modifiable) => d.seances.map((s, i) => H`<section class="lue" data-s="${s.id}"><div class="tetiere"><h2 class="sous">${d.seances.length > 1 ? `${i + 1}. ` : ''}${s.titre}</h2>${modifiable ? H`<button data-a="editer" data-v="${s.id}">Modifier</button>` : ''}</div>${infos(s)}<div>${s.exos.map(e => H`<button class="ex" data-a="fiche" data-v="${e.k}" data-w="${e.nom}"><span class="mini">${geste(e.k)}</span><div><b>${e.nom}</b><small>${quoiFaire(e)}, repos ${temps(e.repos)}${e.conseil ? H`. ${e.conseil}` : ''}</small></div></button>`)}</div></section>`);
ecrans.programmeDe = () => { const p = programmeLu && programmeLu.m === vue.id && programmeLu, ici = suivi(); if (!p) return H`<main class="page">${teteRetour('Programme')}<p class="vide">Chargement…</p></main>`;
  const l = (E.programmes || []).find(x => x.m === p.m) || {}, qui = mentorSuivi({ ...l, ...p }), y = ici && ici.id === p.m;
  return H`<main class="page">${teteRetour(p.data.titre || 'Les séances ' + de(p.nom))}<div class="carte mot">${av(qui)}<div><b>${p.nom} ${badge(qui)}</b>${p.data.mot ? H`<small>${p.data.mot}</small>` : ''}</div></div><p class="infos">${l.objectif ? H`<span>${ico('cible')}${BUTS[l.objectif]}</span>` : ''}<span>${ico('calendrier')}${pluriel(p.data.seances.length, 'séance')} par semaine</span>${l.suivis ? H`<span>${ico('ami')}${l.suivis > 1 ? l.suivis + ' personnes suivent' : '1 personne suit'}</span>` : ''}</p>${seancesLues(p.data)}
    <div style="flex:1"></div>${E.moi.coach ? '' : y ? H`<button class="btn s" data-a="suivre">Revenir à la séance générale</button>` : H`<p class="doux" style="text-align:center">Elles remplacent la séance générale, et tu peux revenir quand tu veux. Un mentor a au moins 4 ans de salle, pas un diplôme de coach.</p><button class="btn" data-a="suivre" data-v="${p.m}">Suivre ${p.nom}</button>`}</main>`; };
actions.suivre = async v => {
  if (cours) return toast('Finis d’abord ta séance en cours.');
  const r = await Api.appel('suivre', v ? { membre: v } : {}); if (probleme(r)) return;
  relecture++; poser(r); reglerSemaine(); aller('seances', {}, true); toast(!suivi() ? 'Te revoilà sur la séance générale.' : v === E.moi.id ? 'Tu suis tes propres séances.' : `Tu suis les séances ${enNom(suivi())}.`);
};
actions.seance = v => aller('seance', { id: v });
apres.seance = () => { const s = seanceNommee(vue.id); if (s) prechargerGestes(s.exos); };
ecrans.seance = () => { const s = seanceNommee(vue.id); if (!s) return H`<main class="page">${teteRetour('Séance')}<p class="vide">Cette séance n’est plus au programme.</p></main>`;
  return H`<main class="page">${teteRetour(s.titre, boutonCopier(s))}<p class="doux">${pluriel(s.exos.length, 'exercice')}, environ ${Seance.minutes(s)} minutes</p>
    ${monPlus() ? H`<p class="doux">${CIBLES[monPlus()][0]} en plus : ${EN_PLUS[monPlus()].toLowerCase()}</p>` : ''}${seriesEnPlus() && !s.entiere && !aideur() ? H`<button class="carte pale" data-a="monNiveau">${ico(seriesEnPlus() > 0 ? 'plus' : 'moins')}<div><b>${niveau().carte[0]}</b><small>${niveau().carte[1]}</small></div>${ico('fleche')}</button>` : ''}
    <div>${s.exos.map(e => H`<button class="ex" data-a="fiche" data-v="${e.k}" data-w="${e.nom}"><span class="mini">${geste(e.k)}</span><div><b>${e.nom}</b><small>${quoiFaire(e)}${e.conseil ? H`. ${e.conseil}` : ''}</small>${(E.charges || {})[e.k] ? H`<small class="avant">${kilo(E.charges[e.k])} la dernière fois</small>` : ''}</div></button>`)}</div>
    <div style="flex:1"></div>${estFaite(s.id) ? H`<p class="doux" style="text-align:center">Tu l’as déjà faite cette semaine.</p><button class="btn s" data-a="story" data-v="${s.id}">${ico('partage')}Partager en story</button>` : ''}<div><button class="btn" data-a="commencer" data-v="${s.id}">${estFaite(s.id) ? 'La refaire' : 'Commencer'}</button></div></main>`; };
const choixModele = k => H`<div class="bascule" role="group" aria-label="Modèle montré">${[['f', 'Femme'], ['h', 'Homme']].map(([v, t]) => H`<button data-a="modele" data-v="${v}" class="${modele(k) === v ? 'y' : ''}" aria-pressed="${modele(k) === v ? 'true' : 'false'}">${t}</button>`)}</div>`;
feuilles.fiche = f => { const e = EXOS.par[f.k];
  if (!e) return H`<h2>${f.titre}</h2><p class="doux">Cet exercice a été ajouté à la main, il n’a pas encore d’image. Pose ta question dans Aide si tu as un doute.</p><button class="btn s" data-a="fermer">Fermer</button>`;
  const s = vue.nom === 'joue' && cours ? cours : vue.nom === 'seance' ? seanceNommee(vue.id) : null, x = s && s.exos.find(y => y.k === e.k);
  return H`<div class="studio large">${mouvement(e.k)}${choixModele(e.k)}<button class="rb" data-a="fermer" aria-label="Fermer">${ico('fermer')}</button></div><div><h2>${e.nom}</h2>${x ? H`<p class="infos"><span>${ico('change')}${quoiFaire(x)}</span><span>${ico('horloge')}repos ${temps(x.repos)}</span></p>` : H`<p class="infos"><span>${ico('haltere')}${e.mat}</span></p>`}<p class="muscles">En orange, ce que tu travailles : ${e.muscles}.</p></div>
    <ol class="etapes">${e.etapes.map((t, i) => H`<li><span>${i + 1}</span><span>${t}</span></li>`)}</ol><div class="evite"><b>À éviter</b><p>${e.piege}</p></div>
    <p class="doux">Matériel : ${e.mat.toLowerCase()}.</p>${e.alt.length ? H`<div><p class="sous" style="margin:0 0 10px">À faire à la place</p><div class="tuiles">${e.alt.map(k => H`<button data-a="fiche" data-v="${k}"><span class="mini">${geste(k)}</span><b>${EXOS.par[k].nom}</b></button>`)}</div></div>` : ''}<button class="btn s" data-a="fermer">Fermer</button>`; };
actions.fiche = (k, b) => ouvrir({ nom: 'fiche', k, titre: b.dataset.w });
actions.fermer = fermer;

/* ---------- la séance en cours */
const garderCours = () => Api.garder('cours', cours);
let son = null, ctx = null;
function reveillerSon() { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); if (!son) { son = new Audio(); son.preload = 'auto'; } } catch { /* pas de son sur cet appareil */ } }
function bip() { try { if (navigator.vibrate) navigator.vibrate([90, 60, 90]); if (!ctx || Api.lire('discret')) return; [0, .22].forEach((d, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + d; o.frequency.value = i ? 1040 : 780; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .18); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .2); }); } catch { /* idem */ } }
const lancer = async id => {
  const s = seanceNommee(id); if (!s) return;
  reveillerSon(); cours = Seance.creer(s, aujourdhui(), E.charges); garderCours(); aller('joue', {}, vue.nom === 'seance'); prechargerVoix(); prechargerGestes(cours.exos); direConsigne();
};
actions.commencer = v => { const faite = cours && cours.exos.some(e => e.faites); return cours && cours.sid === v && (faite || cours.jour === aujourdhui()) ? actions.reprendre() : faite ? ouvrir({ nom: 'remplacerCours', id: v }) : lancer(v); };
feuilles.remplacerCours = f => H`<h2>Une séance est déjà commencée</h2><p class="doux">« ${cours.titre} » n’est pas terminée. Si tu en commences une autre, elle sera perdue.</p><button class="btn" data-a="reprendre">Reprendre « ${cours.titre} »</button><button class="btn s" data-a="lancer" data-v="${f.id}">Commencer l’autre</button>`;
actions.lancer = v => { feuille = null; return lancer(v); };
actions.reprendre = () => { reveillerSon(); aller('joue'); prechargerVoix(); prechargerGestes(cours.exos); };
const segments = () => H`<div class="seg" role="img" aria-label="Exercice ${cours.i + 1} sur ${cours.exos.length}">${cours.exos.map((e, i) => H`<i class="${i < cours.i ? 'y' : i === cours.i ? 'ici2' : ''}"></i>`)}</div>`;
function sceneExo(e) {
  if (e.video) return H`<video src="${Api.videoUrl(e.video)}" ${EXOS.par[e.k] ? H`poster="${EXOS.image(e.k, modele(e.k), 'mini')}"` : ''} muted playsinline ${matchMedia('(prefers-reduced-motion: reduce)').matches ? 'controls' : 'autoplay loop'}></video>`;
  return EXOS.par[e.k] ? mouvement(e.k) : H`<span class="libre">${ico('haltere')}</span>`;
}
apres.joue = () => { const v = $('.scene>video'); if (v && v.autoplay) v.play().catch(x => { if (x.name === 'NotAllowedError') v.controls = true; }); };   // iPhone en économie d'énergie : un bouton lecture
const consigne = e => e.conseil || (EXOS.par[e.k] ? EXOS.par[e.k].etapes[1] : '');
ecrans.joue = () => {
  if (!cours) return ecrans[E.moi.coach ? 'suivi' : 'accueil']();
  if (cours.phase === 'fin') return finSeance();
  const e = Seance.exo(cours), barre = H`<div class="barre">${segments()}<div><button class="rb" data-a="quitterSeance" aria-label="Quitter la séance">${ico('fermer')}</button><span class="etape" aria-hidden="true" data-long="Exercice ${cours.i + 1} sur ${cours.exos.length}" data-court="${cours.i + 1} / ${cours.exos.length}"></span><button class="rb texte" data-a="optionsExo">${ico('change')}${/Machine|Poulie|Vélo|Tapis de course|banc/.test((EXOS.par[e.k] || {}).mat) ? 'Machine prise ?' : 'Changer'}</button></div></div>`;
  if (cours.phase === 'repos') { const r = Seance.reste(cours);
    return H`<main class="joue">${barre}<div class="repos"><p style="font-size:20px;font-weight:600">Repos</p><div class="compte" id="compte" role="timer">${r}</div><div class="jauge"><i id="jauge" style="width:${100 * r / cours.total}%"></i></div><p class="doux">Ensuite</p>${EXOS.par[e.k] ? H`<span class="suite">${geste(e.k)}</span>` : ''}<h2>${e.nom}</h2><p class="doux">Série ${cours.s} sur ${e.series}, ${e.temps ? temps(e.reps) : pluriel(e.reps, 'répétition')}${e.kg ? H`, ${kilo(e.kg)}` : ''}</p></div>
      <div class="bas2" style="margin-top:0">${bandeauReponse()}<div class="duo"><button class="btn s" data-a="plusRepos">+ 15 secondes</button><button class="btn" data-a="finRepos">Je suis prêt</button></div></div></main>`; }
  const chrono = cours.phase === 'chrono';
  return H`<main class="joue"><div class="scene">${sceneExo(e)}${barre}</div><div class="bas2"><h1>${e.nom}</h1>
    <div class="trois"><div><b id="compte">${e.temps ? temps(chrono ? Seance.reste(cours) : e.reps) : e.reps}</b><small>${e.temps ? (chrono ? 'il reste' : 'durée') : 'répétitions'}</small></div><div><b>${cours.s} / ${e.series}</b><small>série</small></div><div><b>${temps(e.repos)}</b><small>repos</small></div></div>
    ${aPoids(e) ? H`<div class="pas"><button data-a="poids" data-v="-1" aria-label="Moins lourd">${ico('moins')}</button><button data-a="saisirPoids" style="display:block"><b>${e.kg ? kilo(e.kg) : 'Noter ma charge'}</b><small>${derniere(e)}</small></button><button data-a="poids" data-v="1" aria-label="Plus lourd">${ico('plus')}</button></div>` : ''}
    ${bandeauReponse()}<div class="carte">${aideur() ? H`<button data-a="fiche" data-v="${e.k || ''}" data-w="${e.nom}" style="flex:1"><b>Voir la fiche</b>${e.conseil ? H`<small>${e.conseil}</small>` : ''}</button>` : H`<button data-a="fiche" data-v="${e.k || ''}" data-w="${e.nom}" style="flex:1"><b>Le bon geste</b><small>${consigne(e) || 'Prends ton temps, le geste d’abord.'}</small>${EXOS.par[e.k] ? H`<small><span>À éviter :</span> ${EXOS.par[e.k].piege}</small>` : ''}</button>`}${e.voix ? H`<button class="lec" data-a="ecouter" data-v="${e.voix}" aria-label="Écouter la consigne">${LECTURE}</button>` : ''}</div>
    ${e.temps ? (chrono ? H`<button class="btn s" data-a="stopChrono">Arrêter</button>` : H`<button class="btn" data-a="chrono">Démarrer ${temps(e.reps)}</button>`) : H`<button class="btn" data-a="serie">${cours.s === e.series ? 'Dernière série faite' : 'Série faite'}</button>`}<button class="btn v q" data-a="demander">${ico('aide')}J’ai une question</button></div></main>`;
};
/* « J'ai une question » : une réponse tout de suite, puis un mentor si ça ne suffit pas */
const presence = () => { if (pourQui()) return quiLit(); const a = E.aidants || { total: 0, ici: 0 }; return a.ici ? H`<span class="ici"></span>${a.ici > 1 ? a.ici + ' personnes peuvent te répondre maintenant' : 'Une personne peut te répondre maintenant'}` : 'Personne n’est en ligne tout de suite. Tu auras la réponse ici.'; };
function bandeauReponse() {
  if (E.reponse?.a && E.reponse.m && !aideur())
    return auteurReponse(E.reponse, true);
  const q = E.reponse; if (q && !aideur()) return H`<button class="carte rep" data-a="lireReponse">${av({ t: q.t, nom: q.nom })}<div><b>${q.nom} t’a répondu</b><small>${q.x || 'Une photo'}</small></div></button>`;
  return Api.lire('attente') && !aideur() ? H`<p class="doux" style="font-size:15px;text-align:center">Ta question est partie. La réponse s’affichera ici.</p>` : '';
}
actions.lireReponse = () => { const q = E.reponse; ouvrir({ nom: 'reponse', q: { x: q.x || 'Une photo t’attend dans Aide.', e: q.e }, de: q.nom, badge: q }); Api.garder('attente', null); E.reponse = null; Api.appel('fil', { fil: E.moi.id }); };
actions.demander = () => ouvrir({ nom: 'demander' });
feuilles.demander = f => { const e = Seance.exo(cours); return H`<h2>Ta question sur : ${e.nom}</h2><div class="choix">${Aide.rapides.filter(q => aideur() ? q.c === 'mal' : EXOS.par[e.k] || !['geste', 'prise'].includes(q.c)).map(q => H`<button data-a="rapide" data-v="${q.c}"><b>${q.t}</b></button>`)}</div>
  <label class="champ"><span>Ou écris-la</span><textarea id="maQuestion" rows="2" maxlength="600" placeholder="${aideur() ? 'Écris ta question' : 'Il n’y a pas de question bête'}">${f.texte || ''}</textarea></label>${aQui()}<button class="btn b" data-a="poserQuestion">Demander à ${unMentor()}</button><p class="doux" style="font-size:15px;text-align:center">${presence()}${pourQui() ? '' : brut('<br>Ton groupe ne voit pas ta question.')}</p><button class="btn v" data-a="fermer">Fermer</button>`; };
actions.rapide = c => { const e = Seance.exo(cours), l = Aide.reponse(c, e.k); ouvrir({ nom: 'reponse', q: l[0] || { x: 'Pose la question à un mentor, il te répond avec tes mots.' }, plus: l.slice(1), c }); };
feuilles.reponse = f => { const m = f.c === 'mal', r = f.c && Aide.rapides.find(x => x.c === f.c);
  return H`<h2>${f.de ? lienPhoto({ ...f.badge, id: f.badge?.m }, f.de + ' te répond') : f.attente ? 'En attendant ' + unMentor() : r.t}</h2>${f.q.e && EXOS.par[f.q.e] && !m ? H`<div class="studio court">${mouvement(f.q.e)}</div>` : ''}<p style="font-size:17px;white-space:pre-wrap">${f.q.x}</p>
  ${f.c === 'prise' ? H`<div>${[f.q, ...(f.plus || [])].filter(x => x.e).map(x => H`<button class="carte" style="margin-bottom:8px" data-a="remplacerExo" data-v="${x.e}"><span class="mini">${geste(x.e)}</span><div><b>${EXOS.par[x.e].nom}</b><small>Remplacer maintenant</small></div>${ico('fleche')}</button>`)}</div>` : ''}
  ${m ? H`<button class="btn" data-a="sauter">Passer cet exercice</button>` : H`<button class="btn" data-a="fermer">${f.de ? 'Merci, je reprends' : 'C’est bon, j’ai compris'}</button>`}
  ${f.attente ? H`<p class="doux" style="font-size:15px;text-align:center">Ta question est partie. La réponse ${pourQui() ? de(pourQui().nom) : 'd’un mentor'} s’affichera ici.</p>${etatAvis() === 'non' ? H`<button class="btn s" data-a="prevenir">${ico('cloche')}Préviens-moi quand on me répond</button>` : ''}` : f.de || f.envoye ? H`<button class="btn s" data-a="onglet" data-v="aide">Ouvrir la discussion</button>` : H`${aQui()}<button class="btn s" data-a="envoyerRapide" data-v="${f.c}">${m && !pourQui() ? 'Prévenir un mentor' : 'Demander à ' + unMentor()}</button><p class="doux" style="font-size:15px;text-align:center">${presence()}</p>`}`; };
async function envoyerQuestion(texte) {
  const mal = Aide.douleur(texte); if (mal && !(feuille && feuille.c === 'mal')) ouvrir({ nom: 'reponse', q: { x: Aide.STOP }, c: 'mal' });   // la consigne d'arrêt d'abord, même sans réseau
  const r = await Api.appel('ecrire', { fil: E.moi.id, texte, exo: Seance.exo(cours).k, ...pourLui() }); if (probleme(r)) { if (r.err === 'mentor') { oublierQui(); if (feuille?.nom === 'demander') feuille.texte = texte; if (feuille) dessinerFeuille(); } return; }
  Api.garder('attente', Date.now()); const deja = feuille && feuille.nom === 'reponse', prete = !mal && !deja && !aideur() && Aide.proposer(texte, Seance.exo(cours).k)[0];   // personne n'est toujours là : la réponse de la fiche d'abord, celle d'un mentor ensuite
  if (mal) ouvrir({ nom: 'reponse', q: { x: Aide.STOP }, c: 'mal', envoye: true }); else if (prete) ouvrir({ nom: 'reponse', q: prete, attente: true }); else fermer(); const p = pourQui(); toast(mal ? (p ? `C’est envoyé à ${p.nom}.` : 'Les mentors sont prévenus.') + ' Arrête cet exercice.' : `C’est envoyé${p ? ' à ' + p.nom : ''}. La réponse s’affichera ici.`);
}
actions.poserQuestion = () => { const t = $('#maQuestion').value.trim(); return t ? envoyerQuestion(t) : toast('Écris ta question.'); };
actions.envoyerRapide = c => envoyerQuestion(Aide.rapides.find(x => x.c === c).t);
// « Facile » la dernière fois : on dit de combien monter, au lieu de laisser la personne deviner
const facile = k => (Api.lire('efforts') || {})[k] === 1;
const derniere = e => { const d = (E.charges || {})[e.k]; return d ? (d === e.kg ? (facile(e.k) && !aideur() ? `c’était facile : essaie ${kilo(d + Seance.pas(d))}` : 'comme la dernière fois') : 'la dernière fois : ' + kilo(d)) : e.kg ? 'ta charge' : aideur() ? 'pas encore notée' : !niveau() || niveau() === NIVEAUX.debut ? 'première fois ? prends léger' : niveau() === NIVEAUX.reprise ? 'commence plus léger qu’avant' : 'mets ton poids habituel'; };
const aPoids = e => EXOS.par[e.k] ? EXOS.par[e.k].poids : !e.temps;
const suite = f => (...a) => { f(...a); garderCours(); rendre(); };
actions.serie = suite(() => { reveillerSon(); const i = cours.i; Seance.serieFaite(cours); if (cours.i !== i && cours.phase === 'serie') direConsigne(); });
actions.chrono = suite(() => { reveillerSon(); Seance.chrono(cours); });
actions.stopChrono = suite(() => Seance.arreterChrono(cours));
actions.plusRepos = suite(() => Seance.plusDeRepos(cours, 15));
actions.finRepos = suite(() => { Seance.finRepos(cours); if (cours.s === 1) direConsigne(); });
actions.poids = suite(v => { const e = Seance.exo(cours), n = +v, p = Seance.pas(n < 0 ? (e.kg || 0) - .1 : e.kg); e.kg = Seance.charge(Math.round(((e.kg || 0) + n * p) * 2) / 2); });
actions.saisirPoids = () => { ouvrir({ nom: 'poids' }); $('#kg').focus(); };
feuilles.poids = () => H`<h2>Ta charge</h2><p class="doux">Le poids que tu utilises, en kilos${/Haltères/.test((EXOS.par[Seance.exo(cours).k] || {}).mat) ? H`. <b>Avec deux haltères, note le poids d’un seul</b>` : ''}. L’appli te le proposera la prochaine fois.</p><input type="text" id="kg" inputmode="decimal" maxlength="5" autocomplete="off" aria-label="Charge en kilos" value="${Seance.exo(cours).kg ? String(Seance.exo(cours).kg).replace('.', ',') : ''}"><button class="btn" data-a="poidsOui">Enregistrer</button><button class="btn v" data-a="fermer">Annuler</button>`;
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

let fetee = null;   // l'anneau ne se remplit qu'une fois, pas à chaque réponse touchée
const anneau = (part, contenu, neuf) => H`<div class="${'cercle' + (neuf ? ' neuf' : '')}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/>${part > 0 ? H`<circle cx="50" cy="50" r="44" pathLength="100" stroke-dasharray="${Math.min(100, 100 * part)} 100"/>` : ''}</svg><p>${contenu}</p></div>`;
const chezMoi = () => E.moi.coach ? 'seances' : 'accueil';
const teteFin = mot => H`<div class="tete"><button class="retour" data-a="onglet" data-v="${chezMoi()}" aria-label="${mot}">${ico('fermer')}</button><small>Fin de séance</small></div>`;
const victoire = (n, total, titre, exos, neuf) => H`<section class="victoire">${anneau(n / total, H`<b>${n}<span>/${total}</span></b><small>séries</small>`, neuf)}<h1>Bravo, ${E.moi.nom} !</h1><p>${titre}, ${pluriel(exos, 'exercice')}. ${n === total ? 'Tu as tout validé.' : 'Chaque série compte.'}</p></section>`;
function finSeance() {
  const liste = Seance.bilan(cours), r = cours.ressenti || 0, neuf = fetee !== cours; fetee = cours;
  const n = liste.reduce((a, e) => a + e.s, 0), total = cours.exos.reduce((a, e) => a + Number(e.series), 0), avant = E.charges || {}, kg = liste.filter(e => e.kg);
  return H`<main class="page bilan">${teteFin('Plus tard')}
    ${n ? H`${victoire(n, total, cours.titre, liste.length, neuf)}
    ${kg.length ? H`<div class="trace lignes">${kg.map(e => H`<div class="ex"><span class="mini">${geste(e.k)}</span><div><b>${e.nom}</b><small>${!avant[e.k] ? 'Première charge notée' : e.kg > avant[e.k] ? 'Plus lourd que la dernière fois' : e.kg === avant[e.k] ? 'Comme la dernière fois' : 'Dernière fois : ' + kilo(avant[e.k])}</small></div><strong>${kilo(e.kg)}</strong></div>`)}</div>` : ''}
    <p class="sous" id="questionEffort">C’était comment ?</p><div class="choix3" role="group" aria-labelledby="questionEffort">${['Facile', 'Bien', 'Dur'].map((t, i) => H`<button data-a="ressenti" data-v="${i + 1}" class="${r === i + 1 ? 'y' : ''}" aria-pressed="${String(r === i + 1)}">${t}</button>`)}</div>
    ${enSilence(E.moi.silence) ? '' : H`<details class="motGroupe" ${cours.motOuvert || cours.mot ? 'open' : ''}><summary>${ico('plus')}Ajouter un mot pour le groupe</summary><textarea id="mot" rows="2" maxlength="300" aria-label="Un mot pour le groupe" placeholder="Séance finie, ça fait du bien !">${cours.mot || ''}</textarea></details>`}<button class="btn" data-a="envoyerSeance">Envoyer au groupe</button><button class="btn s" data-a="story">${ico('partage')}Partager en story</button>`
    : H`<h1>À ton rythme</h1><section class="trace depart">${ico('haltere')}<h2>${cours.titre}</h2><p>Tu n’as validé aucune série. Tu pourras réessayer quand tu voudras.</p></section><button class="btn d s" data-a="abandonner">Supprimer la séance</button>`}</main>`;
}
const garderMot = () => { const z = $('#mot'); if (z) { cours.mot = z.value; cours.motOuvert = $('.motGroupe').open; } garderCours(); };   // en silence, il n'y a pas de mot à écrire
actions.ressenti = v => { cours.ressenti = +v; garderMot(); rendre(); };
const seanceDe = c => ({ jour: c.jour, seance: c.sid, titre: c.titre, data: Seance.bilan(c) });
actions.envoyerSeance = () => {
  if (!cours) return; garderMot();
  const s = { ...seanceDe(cours), ressenti: cours.ressenti || 2, mot: enSilence(E.moi.silence) ? '' : (cours.mot || '').trim() };
  const fin = { jour: s.jour, seance: s.seance, image: chiffresStory(s, Seance.minutesFaites(cours)), n: s.data.reduce((a, e) => a + e.s, 0), total: cours.exos.reduce((a, e) => a + Number(e.series), 0), titre: s.titre, exos: s.data.length };
  if (!Api.garder('file', [...file(), s])) return toast('Le téléphone n’a plus de place pour garder la séance.'); noterAvance();
  if (enRodage()) Api.garder('rodage', (Api.lire('rodage') || 0) + 1); Api.garder('premiere', 1); Api.garder('attente', null); Api.garder('efforts', { ...Api.lire('efforts'), ...Object.fromEntries(s.data.map(e => [e.k, s.ressenti])) });
  cours = null; garderCours(); const envoi = envoyerFile(); aller('envoyee', fin, true);
  envoi.then(refus => { if (refus && vue.nom === 'envoyee') aller(chezMoi(), {}, true); });   // sans l'attendre : la story s'ouvre pendant que ça part
};
/* La séance est partie, mais la page reste : on peut encore la mettre en story, et c'est la personne qui ferme (demande de HMG du 29/12/2026).
   Tout est dans `vue` : la séance en cours, elle, n'existe plus. */
ecrans.envoyee = () => {
  const attend = file().some(s => s.jour === vue.jour && s.seance === vue.seance);
  return H`<main class="page bilan partie">${teteFin('Terminer')}${victoire(vue.n, vue.total, vue.titre, vue.exos)}
    <p class="groupeOk" role="status">${ico(attend ? 'horloge' : 'coche')}<span>${!attend ? 'Envoyée au groupe' : envoiEnCours ? 'Envoi au groupe…' : 'Pas de réseau, elle partira toute seule'}</span></p>
    <button class="btn" data-a="story">${ico('partage')}Partager en story</button><button class="btn s" data-a="onglet" data-v="${chezMoi()}">Terminer</button></main>`;
};

/* ---------- la voix du responsable */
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
function direConsigne() { const e = cours && cours.phase !== 'fin' && Seance.exo(cours); if (e && e.voix && !Api.lire('discret')) jouer(e.voix); }

/* ---------- le chat du groupe et les fils d'aide
   Le chat est lu par tout le groupe. Un fil d'aide est lu par la personne qui demande, par tous les mentors et par le responsable. Une question posée à un seul mentor n'est lue que par lui et le responsable (js/mentor.js). */
const filCle = () => vue.nom === 'aide' ? vue.fil || (aideur() ? '' : E.moi.id) : '';
const lireFil = () => vue.nom === 'chat' || vue.nom === 'aide' && !!filCle();
/* En silence (HMG, 28/12/2026) : le responsable a coupé les messages au groupe pour un moment. La personne voit jusqu'à quand, les autres ne voient rien. Sa question d'aide et ses séances marchent toujours. */
const enSilence = q => q && new Date(q) > new Date() ? q : '';
const jusqua = q => { const d = iso(new Date(q)), n = ecart(aujourdhui(), d); return n < 1 ? 'jusqu’à ' + heure(q) : n === 1 ? 'jusqu’à demain ' + heure(q) : 'jusqu’au ' + dateFr(d) + ' à ' + heure(q); };
const saisie = (place, photo) => enSilence(E.moi.silence) && filCle() !== E.moi.id ? H`<div class="ecrire coupe"><p>${vue.nom === 'chat' ? 'Tu ne peux pas écrire au groupe' : 'Tu ne peux pas répondre'} ${jusqua(E.moi.silence)}. Le responsable l’a décidé. <a href="charte/#decision" target="_blank" rel="noopener">Voir les règles</a></p>${vue.nom === 'chat' ? H`<p class="doux">Tes séances continuent, et tu peux poser une question dans Aide.</p>` : ''}</div>` : H`<form class="ecrire" data-f="ecrire">${photo ? H`<label class="outil" aria-label="Ajouter une photo">${ico('image')}<input type="file" id="photoAide" accept="image/*" hidden></label>` : ''}<textarea id="texte" rows="1" maxlength="1000" aria-label="Ton message" placeholder="${place}">${vue.texte || ''}</textarea><button class="envoi" aria-label="Envoyer">${ico('envoi')}</button></form>`;
const messages = brut('<div class="msgs" id="msgs" role="log" aria-label="Messages"></div>');
/* Le fond du chat change avec l'objectif du groupe (demande de HMG du 30/12/2026) : un dégradé de la couleur du groupe, dessiné par css/appli.css (.fond). Seulement dans le chat du groupe, pas dans l'aide. */
const FONDS = { vrai: 'En 3D', pleins: 'Lumineux', traits: 'Traits fins', relief: 'En relief' }, fondChoisi = () => FONDS[Api.lire('fond')] ? Api.lire('fond') : 'vrai';
const fondChat = (f = fondChoisi()) => `haltes ${f} ${BUTS[E.equipe.objectif] ? E.equipe.objectif : 'muscle'}`;
// chacun choisit son fond, gardé sur son téléphone : par un appui long dans la discussion, ou depuis la page du groupe
actions.fonds = () => ouvrir({ nom: 'fonds' });
feuilles.fonds = () => H`<div><h2>Ton fond de chat</h2><p class="doux" style="margin-top:6px">Toi seul le vois. Il prend la couleur de ton groupe.</p></div>
  <div class="fonds" role="radiogroup" aria-label="Ton fond de chat">${Object.entries(FONDS).map(([v, t]) => H`<button type="button" role="radio" data-a="fond" data-v="${v}" class="${'tuile' + (v === fondChoisi() ? ' y' : '')}" aria-checked="${v === fondChoisi() ? 'true' : 'false'}"><span class="${'apercu ' + fondChat(v)}"><i></i><i></i><span class="rond" aria-hidden="true"></span></span><b>${t}</b></button>`)}</div><button class="btn" data-a="fermer">C’est bon</button>`;
actions.fond = (v, b) => { Api.garder('fond', v); cocher(b); const c = $('.chat.haltes'); if (c) { c.classList.remove(...Object.keys(FONDS)); c.classList.add(v); } };
// un appui long dans la discussion ouvre les fonds ; sur une séance, il propose de la copier (js/copier.js)
const appuiLong = c => feuille || !c.closest || !E ? null : c.closest('.chat.haltes .msgs') ? actions.fonds : seanceTouchee(c);
let appui = null, relache = 0;   // relache : le clic qui suit un appui long ne doit rien ouvrir ni fermer
const finAppui = () => { if (appui && appui.long) relache = Date.now(); if (appui) clearTimeout(appui.m); appui = null; };
document.addEventListener('pointerdown', e => {
  finAppui(); relache = 0;
  const f = e.isPrimary && !e.button && appuiLong(e.target); if (!f) return;
  const a = appui = { x: e.clientX, y: e.clientY, m: setTimeout(() => { if (appui !== a || feuille || !e.target.isConnected) return; a.long = true; f(); }, 480) };
});
document.addEventListener('pointermove', e => { if (appui && !appui.long && Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 10) finAppui(); });
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, finAppui);
document.addEventListener('scroll', () => { if (appui && !appui.long) finAppui(); }, true);
document.addEventListener('contextmenu', e => { if (appui) return e.preventDefault();   // Android ouvre son propre menu au même moment
  const f = !feuille && E && jeton() && e.target.closest && seanceTouchee(e.target); if (f) { e.preventDefault(); f(); } });   // un clic droit, ou la touche menu du clavier
document.addEventListener('click', e => { if (appui && appui.long || Date.now() - relache < 400) { relache = 0; e.stopPropagation(); e.preventDefault(); } }, true);
ecrans.chat = () => cadre(H`<div class="${'chat sousnav ' + fondChat()}"><div class="haut"><button class="tete" data-a="equipe"><span class="pile" style="padding-left:10px">${E.membres.slice(0, 3).map(m => av(m))}</span><span style="flex:1"><b style="font-size:19px;display:block;overflow-wrap:anywhere;line-height:1.15">${E.equipe.nom}</b><small>${pluriel(E.membres.length, 'membre')}</small></span>${ico('fleche')}</button></div>${messages}${saisie('Écrire au groupe')}</div>`);
ecrans.aide = () => aideur() && !vue.fil ? listeAide() : vue.fil && vue.fil !== E.moi.id ? repondre() : cadre(H`<div class="chat sousnav"><div class="haut"><div class="tete">${aideur() ? H`<button class="retour" data-a="retour" aria-label="Retour">${ico('retour')}</button>` : ''}<h1>${ico('aide')}${aideur() ? 'Ma question' : 'Aide'}</h1>${boutonProfil()}</div><p class="doux" id="quilit">${presence()}${pourQui() ? '' : brut('<br>Ton groupe ne voit pas cette discussion.')}</p></div>${messages}<div id="prevenir"></div>
  ${aideur() ? '' : H`<div class="rapides" id="rapides">${['Comment je m’organise ?', 'J’ai peur du regard des autres', 'Quel poids prendre ?', 'J’ai des courbatures'].map(t => H`<button class="puce s" data-a="phrase" data-v="${t}">${t}${ico('fleche')}</button>`)}</div>`}${aQui()}${saisie('Ta question', true)}</div>`);
actions.phrase = t => { const z = $('#texte'); z.value = t; vue.texte = t; taille(z); z.focus(); };
const depuis = q => { const n = Math.floor((Date.now() - new Date(q)) / 60000); return n < 1 ? 'à l’instant' : n < 60 ? 'il y a ' + n + '\u00a0min' : n < 1440 ? 'il y a ' + Math.floor(n / 60) + '\u00a0h' : jourMsg(q).toLowerCase(); };
const ligneAide = q => q.relire ? H`<button class="carte rep" data-a="relire" data-v="${q.m}">${av({ t: q.t, nom: q.nom })}<div><b>${q.nom}</b><small>${E.moi.coach && q.pour !== E.moi.nom ? 'Demande l’avis ' + de(q.pour) + ' sur sa séance' : 'Te demande ton avis sur sa séance'}</small></div>${ico('fleche')}</button>` : H`<button class="${'carte' + (q.attend ? ' rep' : '')}" data-a="prive" data-v="${q.m}">${av({ t: q.t, nom: q.nom })}<div><b>${q.nom}${q.pour ? H`<span class="pour">${q.moi || E.moi.coach && q.pour === E.moi.nom ? 'Pour toi' : 'Pour ' + q.pour}</span>` : ''}</b><small>${q.exo && EXOS.par[q.exo] ? EXOS.par[q.exo].nom + ' : ' : ''}${(q.texte || (q.image ? 'Une photo' : '')).slice(0, 110)}</small><small>${q.equipe}, ${depuis(q.q)}</small></div>${ico('fleche')}</button>`;
function listeAide() {
  const l = E.aide || [], a = l.filter(q => q.attend).sort((x, y) => !!y.moi - !!x.moi), f = l.filter(q => !q.attend);
  return cadre(H`<main class="page"><div class="tete"><h1>Aider</h1>${boutonProfil()}</div><p class="doux">Les questions de tous les groupes. Les autres mentors et le responsable les lisent aussi${E.moi.coach ? '. Une question posée à un seul mentor, lui et toi la lisez.' : ', sauf celles marquées « Pour toi » : là, seulement le responsable.'}</p>${cartePrevenir()}
    ${a.length ? H`<h2 class="sous">En attente</h2>${a.map(ligneAide)}` : H`<div class="carte"><div><b>Aucune question en attente</b><small>Les questions et les séances à relire s’affichent ici.</small></div></div>`}
    ${f.length ? H`<h2 class="sous">Déjà répondu</h2>${f.map(ligneAide)}` : ''}
    ${E.moi.assistant ? H`<div style="flex:1"></div><button class="btn s" data-a="prive" data-v="${E.moi.id}">J’ai une question, moi aussi</button>` : ''}</main>`);
}
const qui = id => (fil.gens || {})[id] || membre(id) || (E.aide || []).find(q => q.m === id) || duRegistre(id);
function repondre() {
  const m = qui(vue.fil), q = (E.aide || []).find(x => x.m === vue.fil);
  return H`<div class="chat"><div class="haut"><div class="tete"><button class="retour" data-a="retour" aria-label="Retour">${ico('retour')}</button>${m ? av(m) : ''}<span style="flex:1"><b style="font-size:19px;display:block;line-height:1.15">${m ? m.nom : ''}</b><small>${q ? q.equipe : nomGroupe((duRegistre(vue.fil) || {}).equipe)}</small></span><button class="puce s" data-a="regler1" id="regle" hidden>Réglé</button></div></div>${messages}<div id="propositions"></div>${saisie('Écrire ta réponse', true)}</div>`;
}
actions.regler1 = async () => { const r = await Api.appel('regler', { fil: vue.fil, dernier: (fil.liste || []).reduce((n, m) => Math.max(n, m.id), 0) }); if (probleme(r)) return; poser(r); toast('C’est réglé.'); aller('aide', {}, true); };
actions.prive = v => aller('aide', { fil: v });

/* les réponses proposées : celles de l'IA d'abord, puis celles tirées des fiches. Le mentor envoie, modifie ou ignore. */
let props = { cle: '', l: [], i: 0 };
function chercherProps() {
  const l = fil.liste || [], d = l.at(-1);
  if (!vue.fil || vue.fil === E.moi.id || !d || d.m !== vue.fil || d.t === 'carnet' || d.id <= (fil.regle || 0)) { props = { cle: '', l: [], i: 0 }; return; }
  const cle = d.id + (d.s ? 's' : ''); if (props.cle === cle) return;
  const suite = []; for (let i = l.length - 1; i >= 0 && l[i].m === vue.fil; i--) suite.unshift(l[i]);   // tout ce que la personne vient d'écrire
  const exo = (suite.findLast(m => m.e) || l.findLast(m => m.e) || {}).e;
  const tout = suite.map(m => m.x).join(' ');
  props = { cle, i: 0, l: Aide.douleur(tout) ? [{ x: Aide.STOP }] : [...suite.filter(m => m.s).map(m => m.s).reverse(), ...Aide.proposer(tout, exo)] };   // une douleur : la consigne d'arrêt, rien d'autre
}
function dessinerProps() {
  const z = $('#propositions'); if (!z) return; chercherProps(); const b = $('#regle'), d = (fil.liste || []).at(-1);
  if (b) b.hidden = !(d && d.m === vue.fil && d.t !== 'carnet' && d.id > (fil.regle || 0));
  const p = props.l[props.i], sig = props.cle + props.i; if (z.dataset.sig === sig) return; z.dataset.sig = sig;
  z.innerHTML = p ? H`<div class="prop"><div>${p.e && EXOS.par[p.e] ? H`<span class="mini">${geste(p.e)}</span>` : ''}<p><b>Réponse proposée</b>${p.x}</p></div><div><button class="puce b" data-a="envoyerProp">Envoyer</button><button class="puce s" data-a="modifierProp">Modifier</button>${props.l.length > 1 ? H`<button class="puce s" data-a="autreProp">Une autre</button>` : ''}</div></div>`.s : '';
  const m = $('#msgs'); if (m) m.scrollTop = m.scrollHeight;
}
actions.autreProp = () => { props.i = (props.i + 1) % props.l.length; dessinerProps(); };
actions.envoyerProp = () => { const p = props.l[props.i]; return envoyer({ texte: p.x, exo: p.e }); };
actions.modifierProp = () => { const p = props.l[props.i], z = $('#texte'); z.value = vue.texte = p.x; vue.exo = p.e; taille(z); z.focus(); };

apres.chat = apres.aide = () => { if (!lireFil()) return; if (fil.cle !== filCle() || !fil.pour || fil.pour !== vue.nom) fil = { cle: filCle(), pour: vue.nom, liste: null, sig: '' }; dessinerFil(true); chargerFil(); };
const heure = q => new Date(q).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
function jourMsg(q) { const d = iso(new Date(q)), n = ecart(d, aujourdhui()); return n === 0 ? 'Aujourd’hui' : n === 1 ? 'Hier' : dateFr(d, { weekday: 'long', day: 'numeric', month: 'long' }); }
const deMoi = m => m.m === E.moi.id || E.moi.coach && !!(qui(m.m) || {}).coach;   // le responsable a une ligne par groupe
// deux messages de la même personne à moins de cinq minutes se touchent : son nom et sa photo ne sont pas répétés
const suit = (a, m) => !!a && a.m === m.m && !['arrivee', 'seance', 'programme'].includes(a.g) && !['seance', 'programme'].includes(m.g) && jourMsg(a.q) === jourMsg(m.q) && new Date(m.q) - new Date(a.q) < 3e5;
function bulle(m, avant) {
  const a = filCle() ? qui(m.m) : membre(m.m), moi = deMoi(m), nom = a ? a.nom : 'Ancien membre';
  if (m.g === 'arrivee' && m.t === 'programme') return H`<p class="note">Nouveau programme à suivre dans Séances. ${m.x}</p>`;
  const montre = a && (a.a || a.coach);   // sa fiche s'ouvre : ses badges, son avant et son après
  if (m.g === 'arrivee' && !moi && montre)
    return H`<p class="note">${lienPhoto(a, nom)} ${m.t === 'assistant'
      ? 'est maintenant Mentor HMG'
      : 'a rejoint le groupe'}</p>`;

  const fiche = !moi && montre, lie = suit(avant, m);
  if (m.g === 'arrivee') { const p = a && a.r && membre(a.r); return H`<p class="note">${m.t === 'assistant' ? (moi ? 'Tu es maintenant Mentor HMG' : nom + ' est maintenant Mentor HMG') : moi ? 'Tu as rejoint le groupe' : nom + ' a rejoint le groupe' + (p ? ', invité par ' + p.nom : '')}</p>`; }
  const e = m.e && EXOS.par[m.e], corps = m.g === 'seance' ? H`<span class="at">${m.t}<small>Séance terminée</small></span>${m.x}` : m.g === 'programme' ? H`${m.x || 'Le programme est prêt.'}<span class="at">Semaine du ${dateFr(m.t)}<small>Nouveau programme</small></span>` : m.x || (m.i ? 'Photo' : '');
  return H`<div class="${'mg t' + (a ? a.t : 0) + (moi ? ' me' : '') + (suit(avant, m) ? ' lie' : '')}">${moi ? '' : fiche && !lie ? lienPhoto(a, av(a)) : av(a)}<div class="bu">${fiche && !lie ? lienPhoto(a, H`<b>${nom} ${badge(a)}</b>`) : ''}<button data-a="message" data-v="${m.id}">${moi || fiche ? '' : H`<b>${nom} ${badge(a)}</b>`}${corps}<time datetime="${m.q}">${heure(m.q)}${pourBulle(m)}</time></button>${m.i ? H`<button class="ph" data-a="voirImage" data-v="${m.id}">${images[m.id] ? H`<img src="${images[m.id]}" alt="Photo envoyée">` : 'Photo'}</button>` : ''}${e ? H`<button class="at fi" data-a="fiche" data-v="${e.k}"><span class="mini">${geste(e.k)}</span><span>${e.nom}<small>Voir le geste</small></span>${ico('fleche')}</button>` : ''}${m.t === 'carnet' && filCle() ? H`<button class="at fi" data-a="${vue.fil && vue.fil !== E.moi.id ? 'relire' : 'carnet'}" data-v="${vue.fil || ''}"><span class="mini">${ico('calendrier')}</span><span>${vue.fil && vue.fil !== E.moi.id ? 'Sa séance' : 'Ma séance'}<small>Ouvrir</small></span>${ico('fleche')}</button>` : ''}</div>${boutonCoeur(m)}</div>${boutonAide(m, a)}`;
}
/* les photos d'un fil d'aide ne sont chargées qu'une fois, et jamais gardées sur le téléphone */
const images = {};
async function chargerImages() { for (const m of fil.liste || []) if (m.i && !(m.id in images)) { images[m.id] = ''; const r = await Api.appel('image', { id: m.id }); if (r.src) { images[m.id] = r.src; dessinerFil(); } else if (r.err === 'reseau') delete images[m.id]; } }
actions.voirImage = id => images[id] && ouvrir({ nom: 'image', src: images[id] });
feuilles.image = f => H`<img src="${f.src}" alt="Photo envoyée" style="width:100%;border-radius:20px"><button class="btn v" data-a="fermer">Fermer</button>`;
const vide = () => !filCle() ? 'Aucun message pour l’instant.' : vue.fil && vue.fil !== E.moi.id ? 'Écris-lui un petit mot.' : H`${aideur() ? H`<b>Pose ta question aux autres mentors.</b>` : H`<b>Pose ta question, même la plus simple.</b>Les Mentors HMG ont au moins 4 ans de salle.`}${pourQui() ? '' : ' Ils peuvent tous la lire et te répondre, le responsable aussi. Ton groupe ne la voit pas.'}`;
function dessinerFil(forcer) {
  const z = $('#msgs'); if (!z) return;
  const enBas = forcer || z.scrollHeight - z.scrollTop - z.clientHeight < 90;
  if (!fil.liste) { z.innerHTML = '<p class="vide">Chargement…</p>'; return; }
  let j = '', avant = null; const v = [];
  for (const m of fil.liste) { const d = jourMsg(m.q); if (d !== j) { j = d; v.push(H`<p class="note">${d}</p>`); } v.push(bulle(m, avant)); avant = m; }
  z.innerHTML = H`${v}${!fil.liste.length ? H`<p class="vide">${vide()}</p>` : ''}${suiteQui()}`.s;
  const ra = $('#rapides'); if (ra) ra.hidden = !!fil.liste.length; dessinerAvis();
  dessinerProps(); if (enBas) z.scrollTop = fil.liste.length ? z.scrollHeight : 0;
}
async function chargerFil() {
  const cle = filCle(), nom = vue.nom, v = vague, r = await Api.appel('fil', cle ? { fil: cle } : {});
  if (cle !== filCle() || vue.nom !== nom || !lireFil() || v !== vague) return;   // un bravo est parti entre-temps : cette réponse est déjà vieille
  if (r.err === 'compte') { deconnecter(); return toast(erreurs.compte); }
  if (r.err === 'interdit') { oublierFils(); aller(E.moi.coach ? 'suivi' : 'accueil', {}, true); rafraichir(); return toast(erreurs.interdit); }   // le rôle a changé : les questions des autres disparaissent
  if (r.err) { if (!fil.liste) { const z = $('#msgs'); if (z) z.innerHTML = '<p class="vide">Pas de réseau. Les messages arriveront dès que possible.</p>'; } return; }
  if (!cle) E.nonlus.equipe = 0; else if (cle === E.moi.id) { E.nonlus.aide = 0; E.reponse = null; Api.garder('attente', null); }
  for (const m of r.messages) if (demandes.has(m.id)) vouloir(m, demandes.get(m.id));
  const avant = fil.liste, neuf = { cle, pour: nom, liste: r.messages, gens: r.gens, regle: r.regle, aidees: r.aidees, choisis: r.choisis }; neuf.sig = signature(neuf); if (neuf.sig === fil.sig) return;
  fil = neuf; dessinerFil(!avant); bravosRecus(avant); chargerImages();
  if (!cle && r.messages.some(m => !membre(m.m))) rafraichir();
}
async function envoyer(a) {
  const r = await Api.appel('ecrire', { ...a, ...(filCle() ? { fil: filCle() } : {}), ...(filCle() === E.moi.id ? pourLui() : {}) }, a.image ? 45000 : 15000);
  if (probleme(r)) { if (r.err === 'silence') { await rafraichir(); rendre(); } if (r.err === 'mentor') oublierQui(); return false; }
  await chargerFil(); const m = $('#msgs'); if (m) m.scrollTop = m.scrollHeight; if (aideur() && filCle()) rafraichir(); return true;
}
async function ecrire() {
  const z = $('#texte'), texte = z.value.trim(), exo = vue.exo; if (!texte) return;
  z.value = vue.texte = ''; vue.exo = null; taille(z);
  if (!await envoyer({ texte, ...(exo && filCle() ? { exo } : {}) }) && !z.value) { z.value = vue.texte = texte; vue.exo = exo; taille(z); }
}
async function reduire(f, cote, poids) {   // une photo en JPEG, assez petite pour partir vite ; sans les infos cachées (lieu, date)
  const u = URL.createObjectURL(f), i = new Image(); i.src = u; await i.decode(); let k = Math.min(1, cote / Math.max(i.naturalWidth, i.naturalHeight)), q = .8, src;
  const c = document.createElement('canvas');
  do { c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); src = c.toDataURL('image/jpeg', q); k *= .8; q = .7; } while (src.length > poids);
  URL.revokeObjectURL(u); return src;
}
async function photoAide(f) {
  let image; try { image = await reduire(f, 1000, 250000); } catch { return toast(erreurs.photo); }
  ouvrir({ nom: 'photoAide', image });
}
feuilles.photoAide = f => H`<h2>Envoyer cette photo ?</h2><img src="${f.image}" alt="" style="width:100%;max-height:46vh;object-fit:contain;border-radius:20px;background:#000"><p class="doux">Prends la machine ou le réglage, pas les gens autour. ${pourQui() && filCle() === E.moi.id ? pourQui().coach ? 'Seul le responsable la voit.' : pourQui().nom + ' et le responsable la voient.' : 'Tous les Mentors HMG et le responsable la voient.'} Elle s’efface après 14 jours.</p><button class="btn b" data-a="photoAideOui">Envoyer la photo</button><button class="btn v" data-a="fermer">Annuler</button>`;
actions.photoAideOui = async () => { const image = feuille.image, texte = ($('#texte') || {}).value || ''; feuille = null; const v = $('.voile'); if (v) v.remove(); if (await envoyer({ image, texte: texte.trim() }) && $('#texte')) { $('#texte').value = vue.texte = ''; } };
const taille = z => { z.style.height = 'auto'; z.style.height = Math.min(130, z.scrollHeight + 2) + 'px'; };
actions.message = id => { const m = fil.liste.find(x => x.id === +id); if (m) ouvrir({ nom: 'message', m }); };
feuilles.message = ({ m }) => { const moi = deMoi(m), a = filCle() ? qui(m.m) : membre(m.m); return H`<h2>${moi ? 'Ton message' : 'Message ' + (a ? de(a.nom) : '')}</h2><p class="doux">${jourMsg(m.q)}, ${heure(m.q)}</p>${moi ? '' : H`<button class="btn b" data-a="bravoFerme" data-v="${m.id}">${ico('coeur')}${m.moi ? 'Retirer mon bravo' : 'Dire bravo'}</button>`}${m.x ? H`<button class="btn s" data-a="copierMsg">Copier le texte</button>` : ''}${moi || E.moi.coach ? H`<button class="btn s d" data-a="effacer" data-v="${m.id}">Supprimer pour tout le monde</button>` : ''}${moi || E.moi.coach ? '' : H`<button class="btn s d" data-a="signaler" data-v="${m.id}">Signaler au responsable</button>`}${!moi && E.moi.coach && a && !a.coach ? H`<button class="btn s" data-a="gerer" data-v="${m.m}">Gérer ${a.nom}</button>` : ''}<button class="btn v" data-a="fermer">Fermer</button>`; };
actions.signaler = id => ouvrir({ nom: 'signaler', id });
feuilles.signaler = f => H`<h2>Qu’est-ce qui ne va pas ?</h2><p class="doux">Seul le responsable voit ton signalement. La personne n’est pas prévenue. <a href="charte/#signaler" target="_blank" rel="noopener">Voir les règles</a></p><div class="choix">${['Propos déplacés ou gênants', 'Insulte ou moquerie', 'Conseil dangereux', 'Demande trop personnelle', 'Pub ou arnaque'].map(t => H`<button data-a="signalerOui" data-v="${t}"><b>${t}</b></button>`)}</div><button class="btn v" data-a="fermer">Annuler</button>`;
actions.signalerOui = async motif => { const r = await Api.appel('signaler', { id: +feuille.id, motif }); fermer(); if (!probleme(r)) toast('Merci. Le responsable est prévenu.'); };
actions.copierMsg = () => { const x = feuille.m.x; fermer(); return copier(x, 'Texte copié.'); };
actions.effacer = async id => { const r = await Api.appel('effacer', { id: +id }); fermer(); if (!probleme(r)) await chargerFil(); };

const lienAppli = () => 'https://hmgfitness.fr/', lienInvite = () => (Api.local ? location.origin + location.pathname : lienAppli()) + '#e=' + feuille.lien;
const texteInvite = () => `Rejoins-nous dans HMG Community. Un jour t’as la flemme, on te motive. Un jour t’es à fond, tu motives les autres. Ton invitation, pour toi seulement : ${lienInvite()}`;
feuilles.equipe = () => H`${teteBut(E.equipe, E.equipe.nom, combien(E.membres.length))}<button class="btn b" data-a="inviter">${ico('partage')}Inviter quelqu’un</button><div class="bloc gens">${E.membres.map(m => H`<div class="ex">${lienPhoto(m, av(m))}<div>${lienPhoto(m, H`<b>${m.nom} ${badge(m)}</b>`)}<small>${m.coach ? 'Gère l’appli' : pluriel(faites().filter(x => x.m === m.id).length, 'séance') + ' cette semaine'}</small></div>${E.moi.coach && !m.coach ? H`<button class="puce s" data-a="gerer" data-v="${m.id}">Gérer</button>` : ''}</div>`)}</div><div class="bloc">${ligneProfil('fonds', 'image', 'Mon fond de chat', FONDS[fondChoisi()].toLowerCase().replace('3d', '3D'))}</div>${E.moi.coach ? H`${autres().length ? H`<button class="btn s" data-a="equipes">${ico('change')}Changer de groupe</button>` : ''}<button class="btn v" data-a="reglerEquipe">Changer le nom du groupe</button>` : boutonChanger()}`;
actions.equipe = () => ouvrir({ nom: 'equipe' });
/* Une invitation fait entrer une seule personne (demande de HMG du 29/12/2026) : chaque ouverture de cette feuille en crée une neuve, et celles déjà envoyées marchent toujours.
   « Copier » dans le menu de partage d'un iPhone copie toute la phrase, que Safari cherche au lieu d'ouvrir : notre bouton, lui, copie seulement le lien. */
actions.inviter = async () => {
  ouvrir({ nom: 'inviter' }); const f = feuille, r = await Api.appel('inviter'); if (feuille !== f) return;
  if (r.err) { fermer(); return probleme(r); } f.lien = r.lien; dessinerFeuille();
};
feuilles.inviter = f => H`<h2>Invite une personne</h2><p class="doux">Ce lien marche une seule fois : il s’arrête dès que la personne a créé son profil.</p>
  <div class="code petit" aria-live="polite">${f.lien ? lienInvite() : 'On prépare ton lien…'}</div>
  <button class="btn" data-a="copierLien" ${f.lien ? '' : brut('disabled')}>Copier le lien</button>
  ${navigator.share ? H`<button class="btn s" data-a="envoyerLien" ${f.lien ? '' : brut('disabled')}>${ico('partage')}Envoyer</button>` : H`<a class="btn s" href="${f.lien ? 'https://wa.me/?text=' + encodeURIComponent(texteInvite()) : '#'}" target="_blank" rel="noopener">Envoyer par WhatsApp</a>`}
  ${f.lien ? H`<p class="doux" style="text-align:center">Ou donne ce code : <b style="color:var(--t)">${f.lien.replace(/(.{5})(?=.)/, '$1-')}</b></p>` : ''}
  <div class="bloc"><button class="btn l" data-a="inviter">${ico('ajouter')}Un lien pour une autre personne${ico('fleche')}</button><button class="btn l" data-a="annulerLiens">${ico('poubelle')}Annuler mes anciens liens${ico('fleche')}</button>${E.moi.coach ? ligneProfil('lienPublic', 'gens', 'Un lien pour tout le monde') : ''}</div><button class="btn v" data-a="fermer">Fermer</button>`;
actions.copierLien = () => copier(lienInvite(), 'Lien copié. Il est pour une seule personne.');
actions.envoyerLien = async () => { try { await navigator.share({ text: texteInvite() }); } catch (e) { if (e.name !== 'AbortError') toast('Copie plutôt le lien.'); } };
const question = (titre, texte, bouton, action, v = '', style = 's d') => ouvrir({ nom: 'question', titre, texte, bouton, action, v, style });
feuilles.question = f => H`<h2>${f.titre}</h2><p class="doux">${f.texte}</p><button class="${'btn ' + f.style}" data-a="${f.action}" data-v="${f.v}">${f.bouton}</button><button class="btn v" data-a="fermer">Annuler</button>`;
actions.annulerLiens = () => question('Annuler tes liens ?', 'Les liens que tu as envoyés et que personne n’a encore utilisés ne marcheront plus. Les personnes déjà entrées restent.', 'Annuler ces liens', 'liensOui');
actions.liensOui = async () => { const r = await Api.appel('lien_neuf'); if (probleme(r)) return; poser(r); fermer(); toast('Tes anciens liens ne marchent plus.'); };
// le nom seulement : un groupe garde son objectif. Avec le choix ici, HMG croyait changer de groupe et changeait celui où il était, trois fois (31/12/2026)
actions.reglerEquipe = () => ouvrir({ nom: 'saisie', titre: 'Le nom du groupe', max: 40, valeur: E.equipe.nom, action: 'reglerEquipeOui' });
feuilles.saisie = f => H`<h2>${f.titre}</h2><input type="text" id="saisie" maxlength="${f.max}" value="${f.valeur}" aria-label="${f.titre}" autocomplete="off"><button class="btn" data-a="${f.action}">${f.bouton || 'Enregistrer'}</button><button class="btn v" data-a="fermer">Annuler</button>`;
actions.reglerEquipeOui = async () => { const r = await Api.appel('equipe', { nom: $('#saisie').value }); if (probleme(r)) return; poser(r); fermer(); };

/* ---------- passer d'un groupe à l'autre : un membre en change, le responsable ouvre n'importe lequel */
async function autreEquipe(op, a) {
  if (cours) { toast('Finis d’abord ta séance en cours.'); return false; }
  await envoyerFile(); if (file().length) { toast(erreurs.reseau); return false; }   // une séance gardée part d'abord dans son équipe
  const r = await Api.appel(op, a); if (probleme(r)) return false;
  relecture++; nouvelleEquipe(r); return true;
}
function nouvelleEquipe(etat) { recu = {}; semaineEditee = null; joursVus = null; progres = null; fil = { cle: '', liste: null, sig: '' }; poser(etat); }
const boutonChanger = () => autres().length ? H`<button class="btn s" data-a="changer">${ico('change')}Changer d’objectif</button>` : '';
actions.changer = () => ouvrir({ nom: 'changer' });
feuilles.changer = () => { const o = BUTS[E.equipe.objectif] ? E.equipe.objectif : 'muscle', l = autres(), plus = aussi(o);
  return H`${teteBut(E.equipe, CIBLES[o][0], `Ton objectif, avec le groupe ${E.equipe.nom}`)}
    <div><p class="sous">Ajouter un deuxième objectif</p><p class="doux">${suivi() ? 'Tu suis un autre programme en ce moment. Il servira quand tu reviendras à celui du groupe.' : 'Tes séances changent juste un peu.'}</p></div>
    <div class="objectifs deux">${Object.keys(CIBLES).filter(v => v !== o).map(v => tuile(v, v === plus, 'aussi', 'checkbox', CIBLES[v][0], EN_PLUS[v]))}</div>
    ${l.length ? H`<div><p class="sous">Changer de groupe</p><p class="doux">Tes progrès et tes questions te suivent.</p></div><div class="choix">${l.map(e => H`<button class="rang" data-a="changerVoir" data-v="${e.id}">${vignetteBut(e)}<span><b>${e.nom}</b><small>${aQuoi(e)}</small></span></button>`)}</div>` : ''}`; };
const vignetteBut = e => H`<span class="${'mini ' + (BUTS[e.objectif] ? e.objectif : 'muscle')}">${geste(imagesDe(e)[0].k)}</span>`;
// un deuxième toucher retire l'objectif ajouté
actions.aussi = (v, b) => { const y = !b.classList.contains('y'); Api.garder('aussi', y ? v : null); for (const x of b.parentNode.children) { x.classList.toggle('y', y && x === b); x.setAttribute('aria-checked', y && x === b); } };
actions.changerVoir = id => ouvrir({ nom: 'changerVoir', id });
feuilles.changerVoir = f => { const e = E.equipes.find(x => x.id === f.id) || E.equipe;
  return H`${teteBut(e, e.nom, aQuoi(e))}<p class="doux">Tu quittes le groupe ${E.equipe.nom} et tu suis les séances de ${e.nom}. Tes progrès et tes questions te suivent, et tu peux revenir quand tu veux.</p>
    <button class="btn" data-a="changerOui" data-v="${e.id}">Passer dans ce groupe</button><button class="btn v" data-a="changer">Retour</button>`; };
// le deuxième objectif devient le premier : l'ancien prend sa place
actions.changerOui = async v => { const avant = E.equipe.objectif; if (await autreEquipe('changer', { equipe: v })) { if (Api.lire('aussi') === E.equipe.objectif) Api.garder('aussi', avant); reglerSemaine(); aller('accueil', {}, true); toast(`Te voilà dans « ${E.equipe.nom} ».`); } };

let progres = null;   // les séances déjà faites ; l'écran est dans js/progres.js

/* ---------- profil */

/* ---------- les photos d’évolution */

Object.assign(erreurs, {
  photos: 'Tu as envoyé 20 photos en 24 heures. Réessaie demain.',
  ordre: 'La photo Avant doit être plus ancienne que la photo Après.',
  attestation: 'Confirme les trois points avant d’envoyer la photo.',
  phrase: 'Parle de ton expérience en 80 caractères au plus, sans mesures ni promesse.'
});

const moisPhoto = (p, court = false) => dateFr(p.mois + '-01', {
  month: court ? 'short' : 'long',
  year: 'numeric'
});

const lienPhoto = (m, contenu) => m && (m.a || m.coach) && m.id
  ? H`<button class="vers-evo" data-a="evolution" data-v="${m.id}"
      aria-label="${'Voir la fiche ' + de(m.nom)}">${contenu}</button>`
  : contenu;

const parcoursVisibles = () => Object.keys(E.evolutions || {})
  .filter(id => E.evolutions[id] >= 2);

function carteEvolution() {
  const id = parcoursVisibles()[0];

  // « Ils ont commencé comme toi » parle aux membres. Un mentor a le sien dans son profil.
  return !id || aideur() ? '' : H`
    <button class="carte" data-a="evolution" data-v="${id}">
      ${ico('image')}
      <div>
        <b>Ils ont commencé comme toi</b>
        <small>L’avant et l’après des Mentors HMG.</small>
      </div>
      ${ico('fleche')}
    </button>`;
}

function auteurReponse(q, seance) {
  const m = membre(q.m) || { ...q, id: q.m };

  return H`
    <div class="carte rep evo-rep">
      ${lienPhoto(m, av(m))}
      <div>
        ${lienPhoto(m, H`<b>${q.nom} t’a répondu</b>`)}
        <button data-a="${seance ? 'lireReponse' : 'onglet'}"
          data-v="aide">
          <small>${q.x || 'Une photo'}</small>
          ${ico('fleche')}
        </button>
      </div>
    </div>`;
}

// La fiche se ferme normalement même pendant le chargement.
actions.evolution = id => { chargerFiche(id); };

async function chargerFiche(id) {
  const f = { nom: 'evolution', id }, t = jeton();

  ouvrir(f);

  const r = await Api.appel('evolution', { membre: id });

  // La personne a pu fermer la fiche ou changer de compte.
  if (feuille !== f || jeton() !== t) return;

  if (probleme(r)) {
    fermer();
    return;
  }

  Object.assign(f, { auteur: r.nom, coach: r.coach, photos: r.photos, badges: r.badges || {} });

  dessinerFeuille();
  $('.feuille .outil').focus({ preventScroll: true });
}

feuilles.evolution = f => {
  const l = f.photos, ids = parcoursVisibles(), i = ids.indexOf(f.id);

  if (!l) return H`
    <p role="status">Chargement…</p>
    <button class="btn v" data-a="fermer">Fermer</button>`;

  return H`
    <div class="tete">
      ${av(mentorSuivi(f), 'grand')}<h2>${f.auteur}<small>${f.coach ? 'Responsable et Mentor HMG' : 'Mentor HMG bénévole'}. Chaque corps avance à son rythme.</small></h2>
      <button class="outil" data-a="fermer"
        aria-label="Fermer la fiche">${ico('fermer')}</button>
    </div>

    ${vitrine(mentorSuivi(f))}
    ${boutonMerci(mentorSuivi(f))}

    ${l.length < 2
      ? H`<p class="doux">Pas encore de photos à montrer.</p>`
      : comparer(l)}

    ${i >= 0 && ids.length > 1 ? H`
      <button class="btn s" data-a="evolution"
        data-v="${ids[(i+1)%ids.length]}">
        Voir un autre parcours
      </button>` : ''}`;
};

const partsPhoto = n => `Avant ${n} %, après ${100-n} %`;

// « 2023 - 2026 », comme HMG l'a demandé le 30/12/2026. Dans la même année, les mois disent plus : « Mars - novembre 2026 »
function anneesEvo(a, b) {
  const [x, y] = [a, b].map(p => p.mois.slice(0, 4));

  if (x !== y) return `${x} - ${y}`;
  return a.mois === b.mois ? moisPhoto(b) : `${dateFr(a.mois + '-01', { month: 'long' })} - ${moisPhoto(b)}`;
}

// l'étiquette est collée à sa photo : la poignée la découvre et la cache avec elle
const coteEvo = (p, nom) => H`<div class="cote">
      <img src="${p.src}" alt="${nom + ', ' + moisPhoto(p)}"><b aria-hidden="true">${nom}</b>
    </div>`;

// sous les photos : les années, puis un chemin avec les deux phrases du mentor (demande de HMG du 29/12/2026)
const comparer = ([a, b]) => H`
  <div class="compare-evo">
    ${coteEvo(b, 'Après')}${coteEvo(a, 'Avant')}

    <span aria-hidden="true">
      ${ico('retour')}${ico('fleche')}
    </span>

    <input type="range" min="0" max="100" value="50"
      aria-label="${'Comparer ' + moisPhoto(a) + ' à ' + moisPhoto(b)}"
      aria-valuetext="${partsPhoto(50)}">
  </div>

  <div class="chemin-evo">
    <h3>${anneesEvo(a, b)}</h3>
    ${(a.phrase || b.phrase) && H`<ol>
      ${a.phrase && H`<li class="depart-evo">${a.phrase}</li>`}
      ${b.phrase && H`<li><i aria-hidden="true">${ico('eclair')}</i>${b.phrase}</li>`}
    </ol>`}
  </div>`;

document.addEventListener('input', ({ target: s }) => {
  if (!s.matches('.compare-evo input')) return;

  s.parentNode.classList.add('touche');
  s.parentNode.style.setProperty('--part', s.value + '%');
  s.setAttribute('aria-valuetext', partsPhoto(+s.value));
});

// Les images restent dans l’écran ou la feuille,
// jamais dans E ni dans l’historique.
const pageEvo = titre => H`
  <main class="page">
    ${teteRetour(titre)}
    <div id="album" aria-live="polite">Chargement…</div>
  </main>`;

async function chargerEvo(op, dessin) {
  const z = $('#album'), t = jeton(), r = await Api.appel(op);

  if (!z || !z.isConnected || t !== jeton()) return;

  z.innerHTML = probleme(r)
    ? H`<button class="btn s" data-a="relireEvo">Réessayer</button>`.s
    : dessin(r).s;
}

actions.relireEvo = () => rendre();
actions.mesEvolutions = () => aller('mesEvolutions');

ecrans.mesEvolutions = () => pageEvo('Mon évolution');

const PLACES_EVO = { avant: 'Avant', apres: 'Après' };

apres.mesEvolutions = () => chargerEvo('mes_evolutions', ({ photos: l }) => {
  const chef = E.moi.coach, lui = E.moi.assistant || chef;   // le responsable n'attend l'accord de personne
  const montree = place => l.find(p => p.place === place && p.acceptee);
  const attend = place => l.find(p => p.place === place && !p.acceptee);
  const paire = montree('avant') && montree('apres');
  const autres = l.filter(p => !p.place);

  return H`
    <p>${!lui
      ? 'Toi seul peux voir ces photos. Tu peux toujours les enlever.'
      : paire
        ? 'Les membres voient ton avant et ton après.'
        : 'Une photo de tes débuts, une d’aujourd’hui. Les membres les voient ' + (chef ? 'dès que tu as mis les deux.' : 'quand le responsable a accepté les deux.')}</p>

    <div class="cases-evo">
      ${Object.keys(PLACES_EVO).map(place => {
        const p = attend(place) || montree(place), nom = PLACES_EVO[place];

        if (!p) return lui ? H`
          <button data-a="ajoutEvo" data-v="${place}">
            ${ico('plus')}<b>${nom}</b>
            <small>${place === 'avant' ? 'À tes débuts' : 'Aujourd’hui'}</small>
          </button>` : '';

        return H`
          <div>
            <img src="${p.src}" alt="${p.phrase || 'Photo ' + nom}">
            <b>${nom}</b>
            <small>${moisPhoto(p)}</small>

            <small>${!lui
              ? 'Privée'
              : chef ? (paire ? 'En ligne' : 'Enregistrée') : p.acceptee ? 'Acceptée'
              : montree(place) ? 'En attente, l’ancienne reste visible' : 'En attente'}</small>

            ${lui ? H`
              <button class="btn s" data-a="ajoutEvo" data-v="${place}"
                aria-label="${'Changer la photo ' + nom}">Changer</button>` : ''}

            <button class="btn v d" data-a="enleverEvo"
              data-v="${p.id}"
              aria-label="${'Enlever la photo ' + nom}">
              Enlever
            </button>
          </div>`;
      })}
    </div>

    ${lui && paire ? H`
      <button class="btn s" data-a="evolution" data-v="${E.moi.id}">
        Voir comme un membre
      </button>` : ''}

    ${autres.length ? H`
      <div class="carte col autres-evo">
        <p>${pluriel(autres.length, 'ancienne photo', 'anciennes photos')}, que toi seul vois.</p>
        <div>${autres.map(p => H`
          <img src="${p.src}" alt="${moisPhoto(p)}">`)}</div>
        <button class="btn v d" data-a="enleverEvo" data-v="autres">
          ${autres.length > 1 ? 'Les effacer' : 'L’effacer'}
        </button>
      </div>` : ''}`;
});

actions.ajoutEvo = place => ouvrir({ nom: 'ajoutEvo', place });

feuilles.ajoutEvo = f => H`
  <h2>${'Ta photo ' + PLACES_EVO[f.place]}</h2>

  <p class="doux">${f.place === 'avant'
    ? 'Une photo de tes débuts, de face si tu peux.'
    : 'Même pose et même distance que ta photo Avant : on voit mieux la différence.'}</p>

  <label class="btn s">${ico('image')}Choisir la photo
    <input id="fichierEvo" type="file" accept="image/*" hidden></label>

  <img class="photo-evo" id="apercuEvo"
    alt="Photo à envoyer" hidden>

  <label class="champ">
    <span>Mois et année de la photo</span>
    <input id="moisEvo" type="month"
      placeholder="AAAA-MM" required max="${E.jour.slice(0,7)}">
  </label>

  <label class="champ">
    <span>Ma phrase (facultatif, 80 caractères)</span>
    <textarea rows="2" maxlength="80"
      id="phraseEvo" placeholder="J’ai trouvé mon rythme."></textarea>
  </label>

  <label class="case">
    <input id="accordEvo" type="checkbox" required>
    J’ai 18 ans ou plus, je suis la seule personne sur la photo et je porte une tenue de sport.
  </label>

  <p class="souci" role="alert" hidden></p>

  <button class="btn" data-a="envoyerEvo">
    ${E.moi.coach ? 'Enregistrer la photo' : 'Envoyer au responsable'}
  </button>

  <button class="btn v" data-a="fermer">Annuler</button>`;

document.addEventListener('change', async ({ target: s }) => {
  if (s.id !== 'fichierEvo') return;

  const f = s.files[0], img = $('#apercuEvo');

  img.hidden = true;
  img.removeAttribute('src');

  $('.feuille .souci').hidden = true;

  // Une nouvelle photo demande une nouvelle confirmation.
  $('#accordEvo').checked = false;

  if (!f) return;

  try {
    const src = await reduire(f, 1200, 180000);

    if (s.isConnected && s.files[0] === f) {
      img.src = src;
      img.hidden = false;
    }
  } catch {
    if (s.isConnected) toast(erreurs.photo);
  }
});

async function modifierEvo(op, a, dit) {
  const t = jeton(), page = vue, f = feuille;
  const r = await Api.appel(op, a, 45000);

  if (t !== jeton() || page !== vue || f !== feuille) return;

  if (probleme(r)) {
    if (r.err === 'inconnu') fermer();
    return;
  }

  relecture++;
  poser(r);
  fermer();
  toast(dit);
}

actions.envoyerEvo = () => {
  const mois = $('#moisEvo').value;
  const atteste = $('#accordEvo').checked;

  $('.feuille .souci').hidden = true;

  if ($('#apercuEvo').hidden)
    return toast('Choisis une photo et attends son aperçu.');

  if (!mois || !$('#moisEvo').checkValidity())
    return toast(erreurs.date);

  if (!atteste) return toast(erreurs.attestation);

  return modifierEvo('evolution_ajouter', {
    place: feuille.place,
    src: $('#apercuEvo').src,
    mois,
    atteste,
    phrase: $('#phraseEvo').value
  }, E.moi.coach ? 'Photo enregistrée.' : 'Photo en attente.');
};

actions.enleverEvo = id => question(
  id === 'autres' ? 'Effacer tes anciennes photos ?' : 'Enlever cette photo ?',
  id === 'autres' ? 'Ton avant et ton après restent.' : 'La photo et sa phrase seront effacées.',
  id === 'autres' ? 'Effacer' : 'Enlever',
  'enleverEvoOui',
  id
);

actions.enleverEvoOui = id => modifierEvo(
  'evolution_enlever',
  { id },
  id === 'autres' ? 'Anciennes photos effacées.' : 'Photo effacée.'
);

actions.profil = () => ouvrir({ nom: 'profil' });
actions.discret = () => { const o = !Api.lire('discret'); Api.garder('discret', o || null); dessinerFeuille(); toast(o ? 'Séance discrète : ton téléphone vibre, sans son.' : 'Les sons sont remis.'); };
actions.theme = () => { Api.garder('theme', Api.lire('theme') === 'sombre' ? null : 'sombre'); poserTheme(); dessinerFeuille(); };   // clair par défaut
actions.mesJours = () => ouvrir({ nom: 'jours' });
feuilles.jours = () => H`<h2>Tes jours de séance</h2><p class="doux motJours">${motJours()}</p>${choixJours()}<button class="btn" data-a="fermer">C’est bon</button>`;
// la question de l'arrivée, avec ce qu'elle change ; une nouvelle réponse fait repartir le compte des séances
actions.monNiveau = () => ouvrir({ nom: 'niveau' });
actions.niveau = (v, b) => { if (v !== Api.lire('niveau')) Api.garder('rodage', null); if (garderNiveau(v)) toast(souple() ? `On passe à ${pluriel(souple(), 'séance')} par semaine. Tu peux changer dans ton profil.` : `On garde ${enLigne(mesJours().map(d => JOURS[d].toLowerCase()))}. Tu peux changer tes jours dans ton profil.`); cocher(b); };
actions.finRodage = v => { Api.garder('rodage', v ? 'fini' : null); rendre(); if (v) toast('C’est réglé : une série de plus par exercice.'); };
// les séries en image : une barre de moins ou de plus que le groupe
const barres = n => H`<span class="barres" aria-hidden="true">${[1, 2, 3, 4].map(i => H`<i class="${i <= n ? 'oui' : ''}"></i>`)}</span>`;
feuilles.niveau = () => aideur() ? H`<h2>Tes séries</h2>${choix([['mois', 'Les séries du groupe', '', barres(3)], ['an', 'Une série de plus', 'Sur les exercices avec poids.', barres(4)]], 'niveau', niveau() === NIVEAUX.an ? 'an' : 'mois')}<button class="btn" data-a="fermer">C’est bon</button>` : H`<h2>Depuis quand tu vas à la salle ?</h2><p class="doux">Tout le groupe fait les mêmes exercices. Ta réponse règle le nombre de séries.</p>${choix(Object.entries(NIVEAUX).map(([v, n]) => [v, n.titre, n === niveau() && n.plus < 0 && !enRodage() ? 'Tu fais maintenant toutes les séries.' : n.effet, barres(3 + (n === niveau() && n.plus < 0 && !enRodage() ? 0 : n.plus))]), 'niveau', Api.lire('niveau'))}<button class="btn" data-a="fermer">C’est bon</button>`;
const reglage2 = (action, titre, y, dessin) => H`<button class="btn l" data-a="${action}" role="switch" aria-checked="${y ? 'true' : 'false'}">${dessin ? ico(dessin) : ''}${titre}<i></i></button>`;
const ligneProfil = (action, dessin, titre, etat, style = '') => H`<button class="${'btn l ' + style}" data-a="${action}">${ico(dessin)}${titre}${etat ? H`<small>${etat}</small>` : ''}${ico('fleche')}</button>`;
feuilles.profil = () => { const o = E.equipe.objectif, j = mesJours();
  return H`<div class="${'moiTete' + (aideur() ? ' mentor' : '')}"><button class="outil" data-a="fermer" aria-label="Fermer le profil">${ico('fermer')}</button>
    <label class="maPhoto">${av(membre(E.moi.id))}<span class="rond">${ico('image')}</span><input type="file" id="photo" accept="image/*" aria-label="Changer ma photo" hidden></label>
    <h2><button data-a="monNom" aria-label="${E.moi.nom + ', changer mon prénom'}">${E.moi.nom}${ico('crayon')}</button></h2><p class="doux">${E.moi.coach ? 'Responsable et Mentor HMG' : 'Groupe ' + E.equipe.nom}</p>
    ${photos[E.moi.id] && membre(E.moi.id).p ? H`<button class="lien" data-a="sansPhoto">Retirer ma photo</button>` : ''}</div>
  <button class="btn b" data-a="inviter">${ico('partage')}Inviter un ami</button>${E.moi.invites ? H`<p class="doux" style="text-align:center">${E.moi.invites > 1 ? E.moi.invites + ' personnes sont venues' : 'Une personne est venue'} grâce à toi.</p>` : ''}
  ${E.moi.coach ? H`<div class="bloc">${ligneProfil('lienPublic', 'gens', 'Mon lien public', 'Instagram')}</div><h3>Mon entraînement</h3><div class="bloc">${ligneProfil('carnet', 'crayon', nomCarnet(), etatCarnet())}</div>` : H`<h3>Mon entraînement</h3><div class="bloc">${ligneProfil('changer', 'cible', 'Mon objectif', lesDeux(but(E.equipe).toLowerCase(), aussi(o) && BUTS[aussi(o)]))}${ligneProfil('mesJours', 'calendrier', 'Mes jours', souple() ? `flexible, ${souple()} par semaine` : j.length > 6 ? 'tous les jours' : j.length ? j.map(d => JOURS[d].slice(0, 3).toLowerCase()).join(', ') : 'à choisir')}${ligneProfil('monNiveau', 'haltere', aideur() ? 'Mes séries' : 'Mon niveau', aideur() ? niveau() === NIVEAUX.an ? 'une de plus' : 'celles du groupe' : niveau() ? niveau().titre.toLowerCase() : 'à choisir')}${ligneProfil('carnet', 'crayon', nomCarnet(), etatCarnet())}</div>`}
  ${E.moi.assistant || E.moi.coach || E.moi.evolutions || comptes().responsable ? H`<div class="bloc">${E.moi.assistant || E.moi.coach || E.moi.evolutions ? ligneProfil('mesEvolutions', 'image', 'Mon évolution') : ''}${boutonMode()}</div>` : ''}${blocCandidature()}
  <h3>Réglages</h3><div class="bloc">${reglage2('theme', 'Thème sombre', Api.lire('theme') === 'sombre', 'lune')}${reglage2('discret', 'Séance sans son', Api.lire('discret'), 'muet')}${reglageAvis()}${reglageParcours()}</div>
  ${E.moi.essai ? '' : H`<h3>Mon code de secours</h3><div class="bloc">${codeLisible() ? H`<div class="code">${codeLisible()}</div>${ligneProfil('copierCode', 'partage', 'Copier le code')}` : H`<p class="doux">Ce code sert à ouvrir ton compte sur un autre téléphone.</p>`}${ligneProfil('codeNeuf', 'change', 'Créer un nouveau code')}${E.moi.coach ? ligneProfil('choisirCourt', 'cadenas', Api.lire('court') ? 'Changer mes 6 chiffres' : 'Choisir un code à 6 chiffres') : ''}</div>`}
  <h3>Mon compte</h3><div class="bloc"><a class="btn l" href="charte/" target="_blank" rel="noopener">${ico('insigne')}Les règles${ico('fleche')}</a><a class="btn l" href="donnees/" target="_blank" rel="noopener">${ico('cadenas')}Mes données et mes droits${ico('fleche')}</a>${ligneProfil('exporter', 'bas', 'Télécharger mes données')}${ligneProfil('fermerCompte', 'retour', 'Me déconnecter de ce téléphone')}${ligneProfil('partir', 'poubelle', E.moi.coach ? 'Supprimer ce groupe' : 'Supprimer mon compte', '', 'd')}</div><p class="doux droits">© 2026 HMG Fitness, tous droits réservés</p>`; };

/* ---------- les trois modes du responsable : il essaie l'appli comme un mentor ou comme un membre, puis revient d'un geste.
   Ce sont de vrais profils du groupe. La base les crée la première fois, et les rouvre sur ses autres téléphones. */
const MODES = { responsable: ['Responsable', 'Tes groupes, les candidatures et les alertes.', 'suivi'], assistant: ['Mentor HMG', 'Tu réponds aux questions des membres.', 'insigne'], membre: ['Membre', 'Tu t’entraînes comme les autres.', 'haltere'] };
const boutonMode = () => E.moi.coach || comptes().responsable ? H`<button class="btn l" data-a="modes">${ico('change')}Changer de mode<small>${MODES[role()][0]}</small>${ico('fleche')}</button>` : '';
const choixMode = () => H`<div class="choix modes" role="radiogroup" aria-label="Ton mode">${Object.entries(MODES).map(([v, [t, mot, i]]) => H`<button type="button" role="radio" class="${'rang' + (v === role() ? ' y' : '')}" aria-checked="${v === role() ? 'true' : 'false'}" data-a="mode" data-v="${v}">${ico(i)}<span><b>${t}</b><small>${mot}</small></span></button>`)}</div>`;
actions.modes = () => ouvrir({ nom: 'modes' });
feuilles.modes = () => H`<h2>Changer de mode</h2><p class="doux">Tes profils Mentor et Invité sont dans le groupe comme les autres. Toi seul passes de l’un à l’autre.</p>${choixMode()}<button class="btn v" data-a="fermer">Fermer</button>`;
ecrans.modes = () => H`<main class="page"><div class="tete"><h1>Quel mode ?</h1></div><p class="doux">Tu pourras en changer dans ton profil.</p>${choixMode()}</main>`;
actions.mode = async v => {
  if (v === role()) return vue.nom === 'modes' ? aller(v === 'responsable' ? 'suivi' : 'accueil', {}, true) : fermer();
  if (cours) return toast('Finis d’abord ta séance en cours.');
  await envoyerFile(); if (file().length) return toast(erreurs.reseau);   // une séance gardée part d'abord avec son compte
  const l = comptes(), moi = { ...Object.fromEntries(DU_COMPTE.map(k => [k, Api.lire(k)])), etat: E };
  let vers = l[v]; const neuf = !vers; if (neuf) { const chef = E.moi.coach ? moi : l.responsable; vers = await Api.appel('mode', { quoi: v }, 15000, chef.jeton); if (probleme(vers)) return; }
  l[role()] = moi; delete l[v]; if (!Api.garder('comptes', l)) return toast('Ce téléphone n’a plus de place. Rien n’a changé.');
  vider(); ouvrirCompte(vers); if (neuf) { reglerSemaine(); rendre(); } toast(v === 'responsable' ? 'Te revoilà responsable.' : v === 'assistant' ? 'Tu es Mentor HMG.' : 'Tu es un membre du groupe.');
};
/* ---------- devenir Mentor HMG : le responsable lit et décide */
const blocCandidature = () => {
  const k = E.moi.candidature;
  if (E.moi.assistant || E.moi.coach) return mesBadges();
  if (k && k.etat === 'attente') return H`<div class="carte">${ico('insigne')}<div><b>Candidature envoyée</b><small>Le responsable la lit et te répond ici.</small></div></div>`;
  if (k && k.etat === 'preuve') return H`<button class="carte rep" data-a="candidater">${ico('insigne')}<div><b>Le responsable te demande une preuve</b><small>${k.demande}</small></div>${ico('fleche')}</button>`;
  return H`<button class="carte" data-a="candidater">${medaille('eclair100')}<div><b>Devenir Mentor HMG</b><small>${k ? 'Ta candidature n’a pas été retenue cette fois. Tu peux la refaire.' : 'Tu t’entraînes depuis 4 ans ou plus ? Aide les autres.'}</small></div>${ico('fleche')}</button>`;
};
actions.candidater = () => aller('candidater');
ecrans.candidater = () => { const k = E.moi.candidature;
  if (k && k.etat === 'preuve') return H`<main class="page">${teteRetour('Ta preuve')}<div class="carte"><div><b>Le responsable demande</b><small style="font-size:16px;color:var(--t)">${k.demande}</small></div></div><label class="champ"><span>Ta réponse</span><textarea id="preuveTexte" rows="4" maxlength="600"></textarea></label>
    ${vue.preuve ? H`<img src="${vue.preuve}" alt="Ta preuve" style="width:100%;max-height:300px;object-fit:contain;border-radius:20px;background:#000">` : ''}<label class="btn s">${ico('image')}${vue.preuve ? 'Changer la photo' : 'Ajouter une photo'}<input type="file" id="preuve" accept="image/*" hidden></label><p class="doux" style="font-size:15px">Par exemple une photo de ton abonnement ou de tes anciennes séances. Cache ton nom de famille, ton adresse et tout numéro. Seul le responsable la voit, et elle est effacée dès sa décision.</p><button class="btn" data-a="envoyerPreuve">Envoyer</button></main>`;
  if (E.moi.assistant || k && k.etat === 'attente') return H`<main class="page">${teteRetour('Candidature')}${blocCandidature()}</main>`;
  return H`<main class="page">${teteRetour('Devenir Mentor HMG')}<p class="doux" style="font-size:17px">Tu réponds en direct aux questions des membres, tous groupes compris. L’appli te propose des réponses, tu gardes le dernier mot. C’est bénévole, et ce n’est pas un diplôme de coach.</p>
    ${attirer()}
    <label class="champ"><span>Depuis combien d’années vas-tu régulièrement à la salle ?</span><input type="text" id="annees" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="4 au minimum"></label>
    <label class="champ"><span>Ta salle ou ta ville</span><input type="text" id="salle" maxlength="60" autocomplete="off" placeholder="Facultatif"></label>
    <label class="champ"><span>Ton parcours</span><textarea id="parcours" rows="4" maxlength="600" placeholder="Ce que tu pratiques, et ce que tu sais expliquer"></textarea></label>
    <label class="case"><input type="checkbox" id="regles"><span>Je réponds avec respect. Je ne donne pas d’avis médical, je ne parle pas de produits dopants, et je n’emmène pas les gens sur une autre appli.</span></label>
    <p class="doux" style="font-size:15px">Le responsable lit chaque candidature et peut te demander une preuve.</p><button class="btn" data-a="envoyerCandidature">Envoyer ma candidature</button></main>`; };
actions.envoyerCandidature = async () => {
  const annees = $('#annees').value.trim(); if (!/^\d+$/.test(annees) || +annees < 4) return toast(erreurs.annees);
  if ($('#parcours').value.trim().length < 20) return toast(erreurs.parcours); if (!$('#regles').checked) return toast('Coche la case pour continuer.');
  const r = await Api.appel('candidater', { annees, salle: $('#salle').value, parcours: $('#parcours').value }); if (probleme(r)) return; poser(r); rendre(); toast('Candidature envoyée.');
};
actions.envoyerPreuve = async () => { const r = await Api.appel('preuve', { texte: $('#preuveTexte').value, ...(vue.preuve ? { photo: vue.preuve } : {}) }, 45000); if (probleme(r)) return; vue.preuve = null; poser(r); rendre(); toast('C’est envoyé.'); };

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
actions.codeNeuf = () => question('Créer un nouveau code ?', E.moi.coach ? 'L’ancien code et tes 6 chiffres ne marcheront plus.' : 'L’ancien code ne marchera plus.', 'Créer un nouveau code', 'codeOui');
actions.codeOui = async () => { const r = await Api.appel('code'); if (probleme(r)) return; Api.garder('code', r.code); if (E.moi.coach) Api.garder('court', null); ouvrir({ nom: 'profil' }); };
actions.exporter = async () => { const r = await Api.appel('donnees'); if (probleme(r)) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' })); a.download = 'mes-donnees-hmg.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
actions.fermerCompte = () => boutonMode() ? question('Te déconnecter ?', 'Tes trois modes se ferment sur ce téléphone. ' + (Api.lire('court') ? 'Tes 6 chiffres suffiront pour revenir ici.' : 'Pour revenir, il faudra ton code de secours de responsable. Choisis plutôt 6 chiffres avant de partir, en mode Responsable.'), 'Me déconnecter', 'deconnecterOui') : codeLisible() ? question('Te déconnecter ?', 'Note d’abord ton code de secours : ' + codeLisible() + '. Sans lui, tu ne pourras pas revenir.', 'Me déconnecter', 'deconnecterOui') : question('Te déconnecter ?', 'Crée d’abord un nouveau code de secours et note-le. Sans lui, tu ne pourras pas revenir.', 'Me déconnecter quand même', 'deconnecterOui');
actions.deconnecterOui = async () => {
  const l = comptes();   // le compte ouvert en dernier : s'il ne part pas, rien n'a changé
  for (const j of [...Object.values(l).map(x => x.jeton), jeton()]) { const r = await Api.appel('sortir', {}, 15000, j); if (r.err === 'reseau') return toast('Pas de réseau. Connecte-toi pour fermer ton compte sur ce téléphone.'); }
  Api.garder('comptes', null); deconnecter();
};
actions.partir = () => E.moi.coach ? question('Supprimer « ' + E.equipe.nom + ' » ?', 'Tous les comptes, les séances, les messages et les vidéos du groupe seront effacés pour tout le monde. Tu ne pourras pas revenir en arrière.', 'Tout supprimer', 'partirOui') : question('Supprimer ton compte ?', 'Tes séances et tes messages seront effacés tout de suite. Tu ne pourras pas revenir en arrière.', 'Supprimer mon compte', 'partirOui');
actions.partirOui = async () => { const r = await Api.appel('partir'); if (probleme(r)) return; for (const v of r.videos || []) await Api.jeter(v); try { await caches.delete('hmg-voix'); } catch { /* rien à vider */ } if (r.etat) { nouvelleEquipe(r.etat); aller('suivi', {}, true); toast(`C’est effacé. Tu es dans « ${E.equipe.nom} ».`); return; } deconnecter(); toast('Tout est effacé.'); };

/* ---------- les doigts */
let occupe = false;
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]');
  if (!b) { if (e.target.classList.contains('voile') && !(feuille && feuille.bloque)) fermer(); return; }
  const f = actions[b.dataset.a]; if (!f || occupe) return;
  e.preventDefault(); occupe = true; const lent = setTimeout(() => { b.disabled = true; }, 250);
  try { await f(b.dataset.v, b); } catch (x) { console.error(x); panne(x, b.dataset.a); toast('Ça n’a pas marché. Réessaie.'); } finally { clearTimeout(lent); b.disabled = false; occupe = false; }
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.dataset.f === 'ecrire') ecrire(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && feuille && !feuille.bloque) fermer();
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.id === 'texte' && matchMedia('(hover:hover)').matches) { e.preventDefault(); ecrire(); }
  if (e.key === 'Enter' && e.target.matches('input[type=text]')) { const b = e.target.closest('.page,.feuille').querySelector('.btn:not(.s):not(.v):not(.b)'); if (b) b.click(); }
});
document.addEventListener('input', e => { if (e.target.id === 'texte') { taille(e.target); vue.texte = e.target.value; } if (e.target.id === 'six') six(e.target); if (e.target.id === 'mot' && cours) { cours.mot = e.target.value; garderCours(); } });
document.addEventListener('change', e => { if (e.target.id === 'photo' && e.target.files[0]) maPhoto(e.target.files[0]); if (e.target.id === 'photoAide' && e.target.files[0]) { photoAide(e.target.files[0]); e.target.value = ''; } if (e.target.id === 'preuve' && e.target.files[0]) reduire(e.target.files[0], 1400, 390000).then(x => { const t = $('#preuveTexte').value; vue.preuve = x; rendre(); $('#preuveTexte').value = t; }, () => toast(erreurs.photo)); });

/* ---------- quand l'appli casse, le responsable le voit dans son espace. Rien sur la personne n'est envoyé. */
const pannes = new Set();
function panne(x, ou = '') {
  const m = String(x && x.message || x || '').slice(0, 120), l = String(x && x.stack || '').match(/([\w-]+\.js)[^:\s]*:(\d+)/), quoi = [m, ou, l ? l[1] + ':' + l[2] : ''].filter(Boolean).join(', ');
  if (!m || pannes.has(quoi) || pannes.size > 5) return; pannes.add(quoi); Api.appel('panne', { quoi });
}
/* Snapchat, Instagram et les extensions ajoutent leurs propres scripts à la page. Quand ils cassent, l'appli continue et HMG n'y peut rien (SCDynimacBridge, le 28/12/2026).
   Une erreur de chez nous cite toujours un de nos fichiers. On ne se tait que si l'erreur montre qu'elle vient d'ailleurs : dans le doute, on prévient. */
const CHEZ_NOUS = new URL('js/', document.baseURI).href;
function dAilleurs(x, fichier) { const pile = `${x && x.stack || ''} ${fichier || ''}`; return !pile.includes(CHEZ_NOUS) && (fichier != null || !!x && x.name === 'ReferenceError' || /:\d+:\d+/.test(pile)); }
addEventListener('error', e => { if (e.error && !dAilleurs(e.error, e.filename || '')) panne(e.error); });
addEventListener('unhandledrejection', e => { if (!dAilleurs(e.reason)) panne(e.reason); });
Api.surErreur = (statut, op) => panne('La base a répondu ' + statut, op);

/* ---------- garder tout à jour */
setInterval(() => { if (document.hidden || !E) return; if (lireFil() && !feuille) chargerFil();
  else if (Api.lire('attente') || aideur() && vue.nom === 'aide') rafraichir().then(montrerReponse); }, 5000);
// la réponse d'un mentor arrive pendant la séance : on l'affiche sans rien interrompre
let vueReponse = null;
function montrerReponse() { const q = E && E.reponse; if (!q || q.id === vueReponse) return; vueReponse = q.id; Api.garder('attente', null); if (vue.nom === 'joue' && !feuille && cours && cours.phase !== 'fin') { if (navigator.vibrate) navigator.vibrate(120); rendre(); } }
setInterval(() => { if (!document.hidden) rafraichir().then(montrerReponse); }, 30000);
// l'appli reste ouverte le dimanche à 20 h, ou à minuit sans réseau : la semaine change toute seule
let momentVu = ''; const moment = () => E && jeton() ? semaineMontree() + aujourdhui() : '';
function voirSemaine() { const m = moment(); if (m === momentVu) return; const avant = momentVu; momentVu = m; if (avant && m) rendreSiCalme(); }
setInterval(() => { if (!document.hidden) voirSemaine(); }, 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { voirSemaine(); rafraichir(); veiller(); if (E && lireFil()) chargerFil(); } });
addEventListener('online', rafraichir);

async function demarrer() {
  const l = lien(), avait = jeton(), q = new URLSearchParams(location.search), vers = q.get('ouvre');
  history.replaceState({ vue }, '', l.coach ? location.pathname : adresse());   // la clé du responsable ne reste jamais dans l'adresse. Une invitation y reste tant qu'il n'y a pas de compte : on peut la recopier, ou l'emporter dans Safari
  if (await recevoirPasse()) { /* l'icône vient d'être ajoutée : le compte de Safari est là */ }
  else if (nouveau() && !l.coach) { vue = { nom: 'accueil' }; rendre(); relireGroupes(l.e); }   // les questions sont faites, il reste à choisir un groupe
  else if (l.coach || l.e) {
    if (jeton() && E) { rendre(); toast(l.e && !E.moi.coach && autres().length ? 'Tu as déjà un compte. Pour changer de groupe, ouvre ton profil.' : 'Tu as déjà un compte sur ce téléphone.'); }
    else if (l.coach) { porte = { cle: l.coach }; vue = { nom: 'coacher' }; rendre(); const r = await Api.appel('cle', { cle: l.coach }); if (r.ok === false) { vue = { nom: 'porte' }; rendre(); toast(erreurs.cle); } }
    else await ouvrirInvite(l.e);
  } else if (!E && Api.lire('invite')) await ouvrirInvite(Api.lire('invite'));   // la page s'est rechargée pendant l'arrivée
  else { if (!E && Api.lire('court')) vue = { nom: 'court' }; rendre(); }   // un téléphone connu demande tout de suite les six chiffres
  // le compte gardé ici n'existe plus : l'invitation qu'on vient d'ouvrir sert quand même (vu par HMG le 29/12/2026)
  rafraichir().then(() => { if (avait && l.e && !l.coach && !jeton()) ouvrirInvite(l.e); });
  if ('serviceWorker' in navigator && !Api.local || q.has('sw')) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (vers) await ouvrirAvis(vers); revoirAvis(); revoirParcours();
}
addEventListener('hashchange', () => { if (history.state) { if (jeton()) history.replaceState(history.state, '', location.pathname); return; }   // on revient en arrière dans l'appli : ce n'est pas un nouveau lien
  if (lien().e || lien().coach) demarrer(); });
