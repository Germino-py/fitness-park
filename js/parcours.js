'use strict';
/* Où les nouveaux s'arrêtent (demande de HMG du 01/01/2027 : « voir quand mes potes ont quitté l'appli, comme ça on améliore en fonction »).
   Deux choses séparées, et toute la règle est là :
   1. On compte les téléphones qui atteignent chaque étape, sans prénom, sans compte ni identifiant : un « +1 » par étape, une fois par téléphone. Les pages ouvertes, les boutons touchés, le temps passé et l'écran de sortie aussi, par des totaux.
   2. Avec un compte, et seulement après un oui, on note les écrans ouverts et les boutons touchés. La CNIL ne dispense d'accord que les comptages anonymes : avec un prénom, il faut demander.
   On ne note que des noms écrits ici. Jamais data-v, jamais un texte, une mesure ou une photo. Ce qui n'a pas de nom n'est pas noté.
   Si ça casse ou si la base ne répond pas, l'appli continue et personne ne voit rien. */
const ECRANS_SUIVIS = { accueil: 'Accueil', seances: 'Séances', seance: 'Le détail d’une séance', joue: 'Séance en cours', envoyee: 'Séance finie', chat: 'Groupe', aide: 'Aide', progres: 'Progrès', mentors: 'Choisir qui suivre', programmeDe: 'Les séances d’un mentor', carnet: 'Ses propres séances',
  carnetDe: 'Le carnet d’un mentor', choisirExos: 'Choisir des exercices', choisirAssistant: 'Choisir un mentor', candidater: 'Devenir Mentor HMG', mesEvolutions: 'Ses photos d’évolution', ecran: 'Mets l’appli sur ton écran', modes: 'Changer de mode' };
const FEUILLES_SUIVIES = { profil: 'Profil', inviter: 'Inviter un ami', jours: 'Ses jours', niveau: 'Son niveau', changer: 'Changer d’objectif', changerVoir: 'Changer de groupe', fiche: 'La fiche d’un exercice', poids: 'Noter une charge', options: 'Options d’un exercice', quitter: 'Quitter la séance ?', remplacerCours: 'Une autre séance est en cours',
  story: 'Image à partager', prevenir: 'Activer les notifications', badges: 'Les badges', fonds: 'Fond du chat', pourquoi: 'Pourquoi les mêmes exercices', demander: 'Poser une question', reponse: 'La réponse reçue', evolution: 'L’évolution d’un mentor', photoAide: 'Envoyer une photo dans Aide', copier: 'Copier une séance', seanceNeuve: 'Créer une séance', equipe: 'Le groupe' };
const APPUIS = { commencer: 'Commencer la séance', lancer: 'Lancer la séance', reprendre: 'Reprendre la séance', serie: 'Série faite', sauter: 'Passer l’exercice', reculer: 'Revenir à l’exercice d’avant', finRepos: 'Passer le repos', plusRepos: 'Plus de repos', pause: 'Pause', chrono: 'Lancer le chrono', stopChrono: 'Arrêter le chrono', remplacerExo: 'Changer d’exercice',
  quitterSeance: 'Quitter la séance', finirIci: 'Finir la séance ici', abandonner: 'Effacer la séance en cours', ressenti: 'Dire si c’était dur', envoyerSeance: 'Envoyer la séance au groupe', partagerStory: 'Partager l’image', copierStory: 'Copier l’image', poidsOui: 'Garder la charge', envoyerLien: 'Envoyer une invitation', copierLien: 'Copier l’invitation', copierMsg: 'Copier le message d’invitation',
  poserQuestion: 'Envoyer la question', lireReponse: 'Lire la réponse', rapide: 'Question toute prête', bravoFerme: 'Dire bravo', suivre: 'Suivre des séances', quitterEcran: 'Passer « sur ton écran »', installer: 'Installer l’appli', prevenirOui: 'Accepter les notifications', prevenirPlus: 'Refuser les notifications', envoyerCandidature: 'Envoyer la candidature', changerOui: 'Confirmer le nouveau groupe', toutMontrer: 'Voir tous les exercices',
  copierCode: 'Copier son code', theme: 'Changer le thème', discret: 'Régler la vibration du chrono', fermerCompte: 'Se déconnecter', partir: 'Supprimer son compte', revoirGuide: 'Revoir le guide', ecrire: 'Envoyer un message', visitePassee: 'Passer la visite', visiteFinie: 'Finir la visite' };
// ce qu'on choisit de ne jamais noter avec un prénom : le corps, les mesures, les signalements, le mentor choisi
const PRIVES = ['storyAvatar', 'enregistrerStory', 'choisirSerie', 'courbe', 'detail', 'effacerMesure', 'effacerMesures', 'garderMesure', 'mesMesures', 'mesurer', 'muscle', 'oublier', 'periode', 'quoiMesurer', 'ajusterCorps', 'avatarAller', 'avatarAngle', 'avatarAnnuler', 'avatarAvant', 'avatarCentre', 'avatarCoiffure', 'avatarCouleur', 'avatarCoupe', 'avatarFermer', 'avatarMesures', 'avatarObjet', 'avatarRubrique', 'avatarSuite', 'avatarZone', 'avatarZoom', 'avantMaintenant', 'avantMesure', 'commencerCorps', 'creerCorps', 'fermerCorps', 'finirCorps', 'mesureDirecte', 'modeleCorps', 'passerMesure', 'quitterCorps', 'reglage', 'reprendreReglage', 'teinte', 'validerMesure',
  'signaler', 'signalerOui', 'choisirQui', 'ouvrirATous', 'pourQui', 'retourQui', 'message', 'effacer', 'exporter', 'codeNeuf', 'choisirCourt', 'parcoursOui', 'parcoursNon', 'parcours', 'terminerSeance'];

// la question d'accord à l'inscription attend l'ouverture au grand public (HMG, 01/01/2027 : « enlève ça pour l'instant »). D'ici là, on l'ouvre soi-même depuis le profil
const QUESTION_PARCOURS = false;

/* ---------- 1. sans prénom : un nombre par étape */
const ETAPES_ENTREE = { arrive: 'Ouvre le site', invite: 'Voit son invitation', cible: 'Quel est ton objectif ?', modele: 'Qui te montre les gestes ?', niveau: 'La salle et toi ?', jours: 'Quel rythme te convient ?', nom: 'Comment on t’appelle ?', pret: 'Ton plan est prêt', repeter: 'Entre dans l’appli', groupes: 'Choisit son groupe', rejoint: 'Rejoint un groupe' };
const ETAPES_SEANCE = { accueil: 'Arrive dans l’appli', seanceVue: 'Ouvre une séance', commence: 'La commence', serie: 'Fait une série', finie: 'La finit', finie2: 'Finit une 2ᵉ séance', finie3: 'Finit une 3ᵉ séance' };
const enVol = new Set();
// ni le responsable qui essaie son lien, ni un robot, ni un navigateur qui demande à ne pas être suivi
const aCompter = () => !Api.lire('court') && !comptes().responsable && !navigator.globalPrivacyControl && (Api.local || !navigator.webdriver && !/bot|crawl|spider|preview|facebookexternalhit/i.test(navigator.userAgent));
// arrivé par le lien public, ou par l'invitation de quelqu'un : gardé sur le téléphone, et envoyé avec chaque étape
function origine() { const c = E && jeton() ? '' : porte.code || lien().e || Api.lire('invite'); if (c) Api.garder('origine', c === 'rejoindre' ? 'public' : 'ami'); return Api.lire('origine') || undefined; }
const telephone = () => autreAppli() ? 'dansAppli' : /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'iphone' : /Android/.test(navigator.userAgent) ? 'android' : 'ordi';
async function etape(...l) {
  try {
    const faits = Api.lire('etapes') || [], e = l.filter(x => !faits.includes(x) && !enVol.has(x)); if (!e.length || !aCompter()) return;
    for (const x of e) enVol.add(x);
    const r = await Api.glisser('etape', { e, o: origine(), ...(e.includes('arrive') ? { c: { ['p_' + telephone()]: 1 } } : {}) }, null); for (const x of e) enVol.delete(x);   // pas parti : on réessaiera au prochain écran
    if (r && r.ok) Api.garder('etapes', [...new Set([...Api.lire('etapes') || [], ...e])]);
  } catch { /* l'appli passe d'abord */ }
}
// une séance finie compte une fois par jour : la 2e et la 3e veulent dire qu'on est revenu s'entraîner. « venu » et « finies » sont des dates, et restent sur le téléphone
function seancesFinies() { const l = Api.lire('finies') || [], j = aujourdhui(); if (!l.includes(j) && l.length < 3) { l.push(j); Api.garder('finies', l); } return ['finie', 'finie2', 'finie3'].slice(0, l.length); }
function retours() { if (!Api.lire('venu')) Api.garder('venu', aujourdhui()); const n = ilYa(Api.lire('venu')); return n >= 7 ? ['revient', 'semaine'] : n >= 1 ? ['revient'] : []; }
// dans l'appli : pas le compte, seulement l'étape
const etapeDedans = () => [...({ accueil: ['accueil'], seance: ['accueil', 'seanceVue'], joue: ['accueil', 'seanceVue', 'commence'], envoyee: seancesFinies() })[vue.nom] || [], ...retours()];
const etapeIci = ecran => ecran === 'porte' ? ['arrive'] : ecran === 'rejoindre' ? questions[vue.etape] && porte.info ? [vue.etape] : porte.info ? ['arrive', 'invite'] : porte.souci ? ['arrive', 'souci'] : ['arrive'] : ecran === 'choisirGroupe' ? ['repeter', 'groupes'] : ecran === 'pret' ? ['pret'] : [];   // « repeter » était une page à part jusqu'au 01/01/2027 : le nom reste dans la base, et compte ceux qui entrent dans l'appli
/* Les branches : d'une page à l'autre, les boutons touchés, le temps passé. Toujours des « +1 » mélangés à ceux des autres : rien ne relie deux nombres à la même personne.
   Ils attendent dix secondes et partent ensemble, sans jeton. */
let sac = {}, envoiSac = 0, ici = { nom: 'ouvre', depuis: 0, feuille: '', cache: 0 };
function compter(k, n = 1) { if (n < 1 || !aCompter()) return; sac[k] = Math.min(600, (sac[k] || 0) + n); if (!envoiSac) envoiSac = setTimeout(viderSac, 10000); }
function viderSac() { clearTimeout(envoiSac); envoiSac = 0; const c = Object.entries(sac).slice(0, 80); sac = {}; if (c.length) Api.glisser('etape', { c: Object.fromEntries(c) }, null); }
const finirLieu = () => { if (ici.depuis) compter(({ page: 't_', question: 's_' })[ici.sorte] + ici.nom, Math.min(600, Math.round((Date.now() - ici.depuis) / 1000))); ici.depuis = 0; };
function compterLieu(sorte, nom) {
  if (ici.sorte !== sorte || ici.nom !== nom) { finirLieu(); if (sorte === 'page') compter(`v_${ici.sorte === 'page' ? ici.nom : 'ouvre'}_${nom}`); ici = { sorte, nom, depuis: Date.now(), feuille: '', cache: 0 }; } else if (!ici.depuis) ici.depuis = Date.now();
  const f = sorte === 'page' && feuille && FEUILLES_SUIVIES[feuille.nom] ? feuille.nom : ''; if (f && f !== ici.feuille) compter(`f_${nom}_${f}`); ici.feuille = f;
}
/* Son corps en 3D (demande de HMG du 01/01/2027) : combien de téléphones l'ouvrent, le commencent, arrivent à chaque mesure et le finissent. Une fois par téléphone, sans prénom même si le parcours est allumé, et jamais un chiffre. */
const noterCorps = n => { try { if (!concerne()) return; const q = ETAPES[n]; etape('corps', ...(n >= 0 ? ['corpsDebut'] : []), ...(q ? ['c_' + q[0]] : []), ...(n === FIN && atelier && atelier.corps && atelier.corps.forme && assezMesure(atelier.valeurs) ? ['corpsFini'] : [])); } catch { /* l'appli passe d'abord */ } };
const sortie = () => { finirLieu(); ici.cache = Date.now(); if (concerne() && ECRANS_SUIVIS[vue.nom]) compter('x_' + vue.nom); viderSac(); };
const retourIci = () => { if (ici.cache && Date.now() - ici.cache > PAUSE_MAX) { ici = { nom: 'ouvre', depuis: 0, feuille: '', cache: 0 }; noterLieu(); } else if (ici.sorte) ici.depuis = Date.now(); ici.cache = 0; };

/* ---------- 2. avec un compte et un oui : le chemin dans l'appli */
const concerne = () => !!E && !!E.moi && !!jeton() && !E.moi.coach && !E.moi.essai;
const suiviOk = () => concerne() && Api.lire('parcours') === 'oui';
const MAX_PAS = 590, PAUSE_MAX = 18e5;   // une demi-heure sans l'appli : c'est une nouvelle visite
let visite = null, envoiPas = 0;
function visiteIci() {
  if (!visite || visite.de !== E.moi.id) visite = { de: E.moi.id, cle: auHasard().slice(0, 16), t0: Date.now(), pas: [], su: 0, lieu: '', cache: 0 };
  return visite;
}
function noterPas(sorte, nom) {
  const v = visiteIci(); if (v.pas.length >= MAX_PAS) return;
  v.pas.push([Math.min(86400, Math.max(0, Math.round((Date.now() - v.t0) / 1000))), sorte, nom]);
  if (!envoiPas) envoiPas = setTimeout(envoyerPas, 5000);
}
async function envoyerPas() {
  clearTimeout(envoiPas); envoiPas = 0; const v = visite; if (!v || !suiviOk() || v.de !== E.moi.id || v.su >= v.pas.length) return;
  const r = await Api.glisser('parcours_pas', { cle: v.cle, n: v.su, t: Math.max(0, Math.round((Date.now() - v.t0) / 1000)), pas: v.pas.slice(v.su, v.su + 100) }); if (!r) return;
  if (r.oui === false) { if (suiviOk() && v.de === E.moi.id) Api.garder('parcours', 'non'); visite = null; return; }   // repris depuis un autre téléphone
  if (r.n > v.su) { v.su = r.n; if (v.su < v.pas.length && !envoiPas) envoiPas = setTimeout(envoyerPas, 1000); }
}
// appelée à chaque écran et à chaque feuille dessinés
const partagePrive = () => feuille?.nom === 'story' && feuille.avatar;
function noterLieu(ecran) {
  if (partagePrive()) return;
  try {
    if (!E || !jeton()) { const l = etapeIci(ecran), q = l.at(-1); etape(...l); if (ETAPES_ENTREE[q]) compterLieu('question', q); return; }
    if (concerne()) { etape(...etapeDedans()); if (ECRANS_SUIVIS[vue.nom]) compterLieu('page', vue.nom); else finirLieu(); }
    if (!suiviOk()) return;
    const v = visiteIci(), f = feuille && FEUILLES_SUIVIES[feuille.nom] ? ['f', feuille.nom] : feuille ? null : ECRANS_SUIVIS[vue.nom] ? ['e', vue.nom] : null;
    if (!f || v.lieu === f.join()) return; v.lieu = f.join(); noterPas(...f);
  } catch { /* l'appli passe d'abord */ }
}
const noterAppui = nom => { try { if (partagePrive()) return; if (concerne() && APPUIS[nom]) { if (nom === 'serie') etape('serie'); if (ECRANS_SUIVIS[vue.nom]) compter(`a_${vue.nom}_${nom}`); } if (APPUIS[nom] && suiviOk()) noterPas('a', nom); } catch { /* l'appli passe d'abord */ } };
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-a],[data-visite]'); if (!b) return;
  if (b.dataset.a) noterAppui(b.dataset.a); else if (b.dataset.visite === 'fin') noterAppui(arret < ARRETS.length - 1 ? 'visitePassee' : 'visiteFinie');
}, true);
document.addEventListener('submit', e => { if (e.target.dataset.f === 'ecrire') noterAppui('ecrire'); }, true);
document.addEventListener('visibilitychange', () => {
  try {
    if (document.hidden) sortie(); else retourIci();
    if (!suiviOk()) return;
    if (document.hidden) { if (visite && (visite.pas.at(-1) || [])[1] !== 'q') { visite.cache = Date.now(); noterPas('q', ''); } if (visite) envoyerPas(); return; }
    if (visite && visite.cache && Date.now() - visite.cache > PAUSE_MAX) { visite = null; noterLieu(); } else if (visite) noterPas('r', '');
  } catch { /* l'appli passe d'abord */ }
});

/* ---------- la question : depuis le profil, et juste après avoir rejoint un groupe quand QUESTION_PARCOURS est vrai. Oui et non ont la même taille, et rien ne change si c'est non */
const demanderParcours = () => aller('parcours', { debut: true }, true);
ecrans.parcours = () => H`<main class="page arrivee pret accordParcours"><div class="titre"><h1>Tu nous aides à améliorer l’appli ?</h1><p class="doux">On débute. Voir où ça coince nous aide à réparer.</p></div>
  <ul class="recap">${[['doigt', 'Ce que le responsable verrait', 'Ton prénom, les pages que tu ouvres, les boutons que tu touches, et quand.'], ['cadenas', 'Jamais noté ici', 'Tes messages, tes photos, tes mesures, ce que tu écris.'], ['change', 'Tu peux changer d’avis', 'Dans ton profil. Tout s’efface alors, et de toute façon après 60 jours.']].map(([i, t, p]) => H`<li>${ico(i)}<div><b>${t}</b><small>${p}</small></div></li>`)}</ul>
  <div class="pied"><p class="doux petit">L’appli marche pareil si tu dis non. <a href="donnees/" target="_blank" rel="noopener">En savoir plus</a></p><div class="duo"><button class="btn s" data-a="parcoursNon">Non merci</button><button class="btn s" data-a="parcoursOui">Oui, j’aide</button></div></div></main>`;
const repondreParcours = oui => { Api.garder('parcours', oui ? 'oui' : 'non'); Api.glisser('parcours_accord', { oui }); const debut = vue.debut; visite = null; if (!debut) return aller('accueil', {}, true); bienvenue(); toast(`Te voilà dans « ${E.equipe.nom} ».`); };
actions.parcoursOui = () => repondreParcours(true);
actions.parcoursNon = () => repondreParcours(false);
// une seule fois : la page a été fermée sans réponse, ou le compte existait avant cette question
const parcoursDu = () => QUESTION_PARCOURS && concerne() && Api.lire('parcours') === 'demander' && vue.nom === 'accueil' && !feuille && !cours;
async function revoirParcours() {
  if (!concerne() || Api.lire('parcours')) return; const de = E.moi.id, r = await Api.glisser('parcours_accord', {});
  if (!r || r.err || !E || E.moi.id !== de) return; Api.garder('parcours', r.oui === true ? 'oui' : r.oui === false ? 'non' : QUESTION_PARCOURS ? 'demander' : null);   // à la prochaine ouverture : on n'interrompt pas celle-ci
}
const reglageParcours = () => concerne() ? reglage2('parcours', 'Montrer où ça coince', Api.lire('parcours') === 'oui', 'doigt') : '';
actions.parcours = async () => {
  if (Api.lire('parcours') !== 'oui') return aller('parcours');   // on lit d'abord ce qu'on accepte
  const r = await Api.appel('parcours_accord', { oui: false }); if (probleme(r)) return;
  Api.garder('parcours', 'non'); visite = null; dessinerFeuille(); toast('C’est arrêté, et ce qui était noté est effacé.');
};

/* ---------- l'écran du responsable */
let arrivees = null, joursVusArr = 0;   // 0 : depuis le début
const PERIODES_ARR = { 1: 'Aujourd’hui', 7: '7 jours', 30: '30 jours', 0: 'Tout' };
const depuisLe = q => !joursVusArr || ilYa(iso(new Date(q))) < joursVusArr;
const nomLieu = ou => ou ? (ou[0] === 'f' ? FEUILLES_SUIVIES : ECRANS_SUIVIS)[ou[1]] || 'Un écran' : '';
actions.arrivees = () => aller('arrivees');
actions.periodeArr = v => { joursVusArr = +v; rendre(); };
// les totaux de la période, pour tout le monde ou pour ceux d'un seul lien (« public », « ami »)
function totaux(de = '') { const n = {}, c = { 1: 1, 7: 2, 30: 3, 0: 4 }[joursVusArr]; for (const l of arrivees.sommes) if (!de) n[l[0]] = l[c]; else if (l[0].startsWith(`o_${de}_`)) n[l[0].slice(3 + de.length)] = l[c]; n.arrive = Math.max(0, (n.arrive || 0) - (n.deja || 0)); return n; }   // ceux qui rouvraient leur compte n'ont pas abandonné
// les marches, du lien à la troisième séance, et celle où on perd le plus de monde
// là où on perd le plus de monde. À égalité, on ne désigne personne : « egaux » les garde tous, et « pire » reste vide
const leplus = (l, s, x) => { const egaux = x.perdus ? (l.includes(x) ? l : s.slice(0, 4)).filter(e => e.perdus === x.perdus) : []; return { egaux, pire: egaux.length === 1 ? x : null }; };
function marches(de) {
  const n = totaux(de), suite = o => { const l = Object.entries(o).map(([k, t]) => ({ k, t, n: n[k] || 0 })); for (let i = l.length - 2; i >= 0; i--) l[i].n = Math.max(l[i].n, l[i + 1].n);   // quelqu'un commencé avant la période
    l.forEach((x, i) => { x.perdus = i < l.length - 1 ? x.n - l[i + 1].n : 0; }); return l; };
  const l = suite(ETAPES_ENTREE), s = suite(ETAPES_SEANCE), pire = [...l, ...s.slice(0, 4)].reduce((a, b) => b.perdus > a.perdus ? b : a);
  const sorties = Object.entries(n).filter(([k]) => k.startsWith('x_') && ECRANS_SUIVIS[k.slice(2)]).map(([k, c]) => [ECRANS_SUIVIS[k.slice(2)], c]).sort((a, b) => b[1] - a[1]).slice(0, 6);
  return { n, l, s, sorties, ...leplus(l, s, pire), souci: n.souci || 0 };
}
// son corps en 3D : qui l'ouvre, le commence, jusqu'à quelle mesure on va, et qui le voit fini. On peut finir sans tout mesurer
function pasDuCorps(n) {
  const l = ETAPES.map(([k, t]) => ({ k, t, n: n['c_' + k] || 0 })); for (let i = l.length - 2; i >= 0; i--) l[i].n = Math.max(l[i].n, l[i + 1].n); l.forEach((x, i) => { x.perdus = i < l.length - 1 ? x.n - l[i + 1].n : 0; });
  const debut = Math.max(n.corpsDebut || 0, l[0].n), fini = n.corpsFini || 0, pire = l.reduce((a, b) => b.perdus > a.perdus ? b : a); return { l, debut, fini, ouvre: Math.max(n.corps || 0, debut, fini), pire: pire.perdus ? pire : null };
}
const lignesCorps = c => [['L’ouvrent', c.ouvre], ['Commencent', c.debut], ['Ont leur corps en 3D', c.fini]];
const barre = (n, max, t, plus = '', pire = false) => H`<li class="${pire ? 'pire' : ''}"><span><b>${t}</b><i>${n}</i></span><em style="${`width:${max ? Math.max(n ? 3 : 0, 100 * n / max) : 0}%`}"></em>${plus ? H`<small>${plus}</small>` : ''}</li>`;
const parti = m => Date.now() - new Date(m.vu) > 1728e5;   // deux jours sans revenir
const ditChemin = m => m.oui == null ? 'Parcours pas allumé dans son profil' : !m.oui ? 'Ne montre pas son parcours' : m.ou ? H`${parti(m) ? 'Parti sur' : 'Dernier écran :'} <b>${nomLieu(m.ou)}</b>` : 'Rien de noté pour l’instant';
function corpsArrivees() {
  const { n: tot, l, s, sorties, pire, egaux, souci } = marches(), corps3 = pasDuCorps(tot), gens = arrivees.membres.filter(m => depuisLe(m.q)), max = l[0].n, revenus = gens.filter(m => iso(new Date(m.vu)) > entreLe(m)).length;
  const lieux = {}; for (const m of gens) if (m.oui && m.ou && parti(m)) (lieux[nomLieu(m.ou)] = lieux[nomLieu(m.ou)] || []).push(m.nom);
  return H`${max ? H`<div class="carte col"><b>${pire ? `C’est ici que tu perds le plus de monde` : egaux.length ? 'Aucune étape ne ressort' : 'Personne ne s’est arrêté en route'}</b><p>${pire ? H`« ${pire.t} » : ${pire.perdus} sur ${pire.n} ${pire.perdus > 1 ? 'se sont arrêtés' : 's’est arrêté'} là.` : egaux.length ? `${pluriel(egaux[0].perdus, 'arrêt')} à chacune de ces étapes : ${egaux.map(x => `«\u00a0${x.t}\u00a0»`).join(', ')}.` : 'Tous ceux qui ont ouvert le lien sont allés au bout.'}</p></div>` : ''}
    <h2 class="sous">Du lien jusqu’au groupe</h2>${max ? H`<ol class="marches">${l.map(x => barre(x.n, max, x.t, x.perdus ? pluriel(x.perdus, 'arrêt') + ' ici' : '', x === pire))}</ol><p class="doux petit">Compté sans prénom, une fois par téléphone. Passer d’Instagram à Safari compte deux fois.${souci ? ` Invitations qui n’ont pas marché : ${souci}.` : ''}</p>` : H`<p class="vide">Personne n’a encore ouvert d’invitation sur cette période.</p>`}
    ${s[0].n ? H`<h2 class="sous">Jusqu’à leur première séance</h2><ol class="marches">${s.map(x => barre(x.n, s[0].n, x.t, x.perdus ? pluriel(x.perdus, 'arrêt') + ' ici' : '', x === pire))}</ol>` : ''}
    ${sorties.length ? H`<h2 class="sous">L’écran ouvert quand ils sortent</h2><ol class="marches">${sorties.map(([t, c]) => barre(c, sorties[0][1], t))}</ol><p class="doux petit">Chaque sortie compte, même pour revenir après.</p>` : ''}
    ${corps3.ouvre ? H`<h2 class="sous">Son corps en 3D</h2><ol class="marches">${lignesCorps(corps3).map(([t, c]) => barre(c, corps3.ouvre, t))}</ol>${corps3.debut ? H`<h2 class="sous">Jusqu’à quelle mesure ils vont</h2><ol class="marches">${corps3.l.map(x => barre(x.n, corps3.ouvre, x.t, x.perdus ? pluriel(x.perdus, 'arrêt') + ' ici' : '', x === corps3.pire))}</ol>` : ''}<p class="doux petit">Jamais qui, jamais un chiffre de leur corps.</p>` : ''}
    <h2 class="sous">Ceux qui ont un compte</h2>${gens.length ? H`<ol class="marches">${[['Ont un compte', gens.length], ['Revenus un autre jour', revenus], ['Ont fini une séance', gens.filter(m => m.n > 0).length], ['Ont fini deux séances', gens.filter(m => m.n > 1).length]].map(([t, n]) => barre(n, gens.length, t))}</ol>` : H`<p class="vide">Aucun nouveau sur cette période.</p>`}
    ${Object.keys(lieux).length ? H`<h2 class="sous">Où ils ont quitté</h2><div class="carte col">${Object.entries(lieux).sort((a, b) => b[1].length - a[1].length).map(([t, n]) => H`<p><b>${t}</b><span class="doux">${enLigne(n)}</span></p>`)}<small>Pas revenus depuis deux jours ou plus.</small></div>` : ''}
    ${gens.length ? H`<h2 class="sous">Chacun</h2><div>${gens.map(m => H`<button class="ex" data-a="parcoursDe" data-v="${m.id}">${av(m)}<div><b>${m.nom} ${badge(m)}</b><small>${ditChemin(m)}</small><small>${ditVisite(m).replace(/^./, c => c.toUpperCase())}, ${m.n ? pluriel(m.n, 'séance') : 'aucune séance'}</small></div>${ico('fleche')}</button>`)}</div>` : ''}
    <p class="doux petit">Toi seul vois cette page. Toi et tes profils d’essai n’êtes pas comptés.</p>`;
}
actions.parcoursDe = async id => { const r = await Api.appel('parcours_voir', { membre: id }); if (probleme(r)) return; aller('parcoursDe', { id, visites: r.visites }); };
// trois séries de suite font une ligne, « Série faite, 3 fois »
function lignesVisite(v) {
  const l = []; for (const [s, sorte, nom] of v.pas) { const t = sorte === 'a' ? APPUIS[nom] : 'ef'.includes(sorte) ? nomLieu([sorte, nom]) : sorte === 'q' ? 'Sort de l’appli' : 'Revient'; if (!t) continue;
    const d = l.at(-1); if (d && d.t === t) d.n++; else l.push({ t, sorte, nom, n: 1, q: new Date(new Date(v.q).getTime() + s * 1000).toISOString() }); }
  return l;
}
const duree = v => { const m = Math.round((new Date(v.f) - new Date(v.q)) / 6e4); return m < 1 ? 'moins d’une minute' : m + '\u00a0min'; };
ecrans.parcoursDe = () => { const m = arrivees && arrivees.membres.find(x => x.id === vue.id) || duRegistre(vue.id), l = vue.visites || [];
  return m ? H`<main class="page arrivees">${teteRetour(m.nom)}<p class="doux">Entrée ${ditEntree(m)}, ${m.n ? pluriel(m.n, 'séance') : 'aucune séance'}.</p>
    ${l.length ? l.map(v => { const d = iso(new Date(v.q)), n = ilYa(d); return H`<h2 class="sous">${n < 1 ? 'Aujourd’hui' : n === 1 ? 'Hier' : dateFr(d, { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase())} à ${heure(v.q)} <small>${duree(v)}</small></h2><ol class="chemin">${lignesVisite(v).map(x => H`<li class="${x.sorte}"><time>${heure(x.q)}</time><span>${x.t}${x.n > 1 ? `, ${x.n} fois` : ''}</span></li>`)}</ol>`; })
      : H`<div class="grande repos2"><h2>Pas de parcours</h2><p>${m.oui === false ? `${m.nom} a choisi de ne pas le montrer.` : m.oui == null && 'oui' in m ? `${m.nom} peut l’allumer dans son profil, avec « Montrer où ça coince ».` : 'Rien n’est noté pour l’instant.'}</p></div>`}
    <button class="btn s" data-a="ecrireMembre" data-v="${m.id}">Écrire à ${m.nom}</button><p class="doux petit">Les boutons et les pages, jamais ce qui est écrit, ni les mesures. Effacé après 60 jours.</p></main>` : H`<main class="page arrivees">${teteRetour('Parcours')}<p class="vide">Cette page se rouvre depuis Les nouveaux.</p></main>`; };
