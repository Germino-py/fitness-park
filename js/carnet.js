'use strict';
/* Le carnet : les séances qu'une personne construit elle-même, sept au plus, une par jour (demande de HMG du 31/12/2026). Il s'enregistre tout seul.
   Celui d'un Mentor HMG arrive chez le responsable, qui choisit de le proposer aux membres.
   Un membre demande l'avis du mentor de son choix, et suit ses séances une fois validées.
   Le responsable a le sien aussi, le même dans tous ses groupes : personne d'autre ne le voit, et le programme du groupe ne change pas.
   L'écran qui modifie une séance est celui du programme (js/coach.js) : « vue.pour » dit quand un mentor corrige celle d'un membre. */
const SEANCES_MAX = 7;
const titreDe = s => !s.titre || s.auto ? EXOS.titre(s.exos) : s.titre;   // sans titre, la séance prend le nom de ses muscles
const titrer = s => !s.titre || s.auto ? { ...s, titre: EXOS.titre(s.exos), auto: true } : s;
const auPropre = d => ({ titre: (d.titre || '').trim(), mot: (d.mot || '').trim(), seances: d.seances.filter(s => s.exos.length).map(titrer) });

/* ---------- l'enregistrement : une seconde après le dernier changement, et plus tard s'il n'y a pas de réseau */
let minuterie = 0, envoiCarnet = null, horsLigne = false;
const brouillonCarnet = () => E ? brouillons(MIEN)[MIEN] : null;
const jeterBrouillon = cle => { const b = brouillons(cle); delete b[cle]; garderBrouillons(b, cle); };
// un mentor vient de corriger la séance : un vieux changement resté sur ce téléphone ne doit pas l'effacer
const perime = b => { const c = E.carnet; return !!(b && b.base && c && c.etat === 'valide' && !c.change && c.version !== b.base); };
function planifierCarnet() { clearTimeout(minuterie); minuterie = setTimeout(enregistrerCarnet, 1200); direCarnet(); }
async function enregistrerCarnet() {   // vrai quand la base a tout ce qui peut être gardé
  clearTimeout(minuterie); minuterie = 0;
  while (envoiCarnet) await envoiCarnet;
  const b = brouillonCarnet(); if (!b) { direCarnet(); return true; }
  if (perime(b)) { jeterBrouillon(MIEN); return true; }
  const moi = E.moi.id, data = auPropre(b.data), vide = b.data.seances.some(s => !s.exos.length);
  if (!data.seances.length) { direCarnet(); return false; }
  if (JSON.stringify((recu[MIEN] || {}).data) === JSON.stringify(data)) { if (!vide) jeterBrouillon(MIEN); direCarnet(); return true; }
  let fini; envoiCarnet = new Promise(f => fini = f); direCarnet();
  const r = await Api.appel('carnet', { data }); envoiCarnet = null; fini();
  if (!E || E.moi.id !== moi) return false;
  horsLigne = r.err === 'reseau';
  if (r.err) { direCarnet(); if (!horsLigne && ['carnet', 'editer'].includes(vue.nom)) probleme(r); return false; }
  const l = brouillons(MIEN), encore = l[MIEN];
  if (encore) { if (!vide && JSON.stringify(encore.data) === JSON.stringify(b.data)) delete l[MIEN]; else encore.base = r.carnet.version; garderBrouillons(l, MIEN); }
  recu[MIEN] = { data, version: r.carnet.version }; relecture++; E.carnet = r.carnet;
  if (E.moi.coach) E.perso = r.suivi; else if (r.suivi) { E.programme = r.suivi; E.prochain = null; }
  Api.garder('etat', E); direCarnet(); return true;
}
function etatEnregistre() {
  if (envoiCarnet || minuterie) return H`${ico('horloge')}Enregistrement…`;
  if (horsLigne && brouillonCarnet()) return H`${ico('alerte')}Pas de réseau. C’est gardé sur ton téléphone, ça partira tout seul.`;
  return E.carnet ? H`${ico('coche')}${E.moi.assistant ? 'Enregistré, le responsable l’a reçu' : 'Enregistré'}` : '';
}
const ligneGarde = () => H`<p class="garde" id="garde" role="status">${etatEnregistre()}</p>`;
function direCarnet() { const z = $('#garde'); if (z) z.innerHTML = dedans(etatEnregistre()); }

/* ---------- l'écran du carnet */
const nomCarnet = () => E.moi.coach ? 'Mes séances' : E.moi.assistant ? 'Mon carnet' : !E.carnet ? 'Construire ma séance' : E.carnet.n > 1 ? 'Mes séances' : 'Ma séance';
function etatCarnet() { const c = E.carnet; if (E.moi.coach) return !c ? 'à créer' : c.suit ? c.n + ' par semaine' : 'en pause';
  if (E.moi.assistant) return !c ? 'à commencer' : c.propose ? 'proposé aux membres' : 'enregistré';
  return !c ? '' : c.etat === 'attente' ? c.pour ? 'en relecture' : 'à renvoyer' : c.etat === 'conseil' ? 'conseil reçu' : c.valide && !c.change ? 'validée' : 'à faire valider'; }
actions.carnet = () => { if (E.reponse && E.reponse.carnet) { E.reponse = null; Api.appel('fil', { fil: E.moi.id }); } aller('carnet'); };   // la réponse est lue ici, pas besoin d'ouvrir la discussion
apres.carnet = async () => {
  const r = await Api.appel('carnet'); if (vue.nom !== 'carnet' || envoiCarnet || minuterie || probleme(r)) return;
  if (perime(brouillonCarnet())) jeterBrouillon(MIEN);
  const neuf = JSON.stringify(r) !== JSON.stringify(recu[MIEN]); recu[MIEN] = r;
  if (neuf && !feuille && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName)) rendre();
};
function debutCarnet() { const a = E.moi.assistant;
  return H`<main class="page">${teteRetour(nomCarnet())}<div class="affiche"><span class="scenette">${rangee({ exos: imagesDe(E.equipe) })}</span></div>
    ${E.moi.coach ? H`<h2>Ton programme à toi</h2><p class="doux">Jusqu’à sept séances par semaine, avec tes exercices, tes répétitions et tes repos. Personne d’autre ne les voit, et le groupe garde son programme.</p>`
      : a ? H`<h2>Tes séances peuvent en inspirer d’autres</h2><p class="doux">Note celles que tu fais vraiment, jusqu’à sept par semaine. Le responsable les reçoit toutes seules, et peut les proposer à ceux qui ont le même objectif que toi.</p>`
      : H`<h2>Tu choisis, un Mentor HMG relit</h2><ol class="etapes">${['Choisis tes exercices.', 'Envoie ta séance au mentor de ton choix.', 'Il la valide, te conseille ou la modifie. Une fois validée, tu la suis toute la semaine.'].map((t, i) => H`<li><span>${i + 1}</span><span>${t}</span></li>`)}</ol>`}
    <div style="flex:1"></div><button class="btn" data-a="seanceVide">Choisir mes exercices</button><button class="btn s" data-a="seanceNeuve">Partir d’une séance toute prête</button></main>`; }
function carteAvis(c) {
  if (E.moi.coach) return !c ? '' : c.suit ? H`<div class="carte">${rond(true)}<div><b>Tu les suis chaque semaine</b><small>Personne d’autre ne les voit. Le groupe garde son programme.</small></div></div>`
    : H`<div class="carte">${ico('calendrier')}<div><b>Tu suis le programme du groupe</b><small>Tes séances restent gardées ici.</small></div><button class="puce" data-a="suivre" data-v="${E.moi.id}">Suivre</button></div>`;
  if (E.moi.assistant) return c && c.propose ? H`<div class="carte">${rond(true)}<div><b>Proposé aux membres</b><small>${c.suivis ? c.suivis + (c.suivis > 1 ? ' personnes le suivent.' : ' personne le suit.') : 'Personne ne le suit encore.'}</small></div></div>` : '';
  if (!c) return '';
  if (c.etat === 'attente') return c.pour ? H`<div class="carte">${av(c.pour)}<div><b>${c.pour.nom} relit ta séance</b><small>Sa réponse s’affichera ici.</small></div><button class="puce s" data-a="annulerAvis">Annuler</button></div>`
    : H`<div class="carte">${ico('alerte')}<div><b>Choisis un autre mentor</b><small>La personne que tu avais choisie n’est plus Mentor HMG.</small></div></div>`;
  if (c.etat === 'conseil') return H`<div class="carte col avis"><div>${c.pour ? av(c.pour) : ico('bulle')}<div><b>${c.pour ? 'Le conseil ' + de(c.pour.nom) : 'Le conseil reçu'}</b><small>Change ta séance, puis redemande un avis.</small></div></div>${c.avis ? H`<p class="cite">${c.avis}</p>` : ''}<button class="puce s" data-a="onglet" data-v="aide">Lui répondre</button></div>`;
  if (!c.valide) return '';
  const par = c.par ? 'Validée par ' + c.par : 'Validée';
  if (c.change) return H`<div class="carte">${ico('crayon')}<div><b>Tu l’as changée depuis</b><small>${c.suit ? 'Dans Séances, tu suis encore la version validée.' : par + ', puis changée.'} Redemande un avis pour suivre la nouvelle.</small></div></div>`;
  return H`<div class="carte">${rond(true)}<div><b>${par}</b><small>${c.suit ? 'Tu la suis chaque semaine, dans Séances.' : 'Elle peut remplacer le programme du groupe.'}</small></div>${c.suit ? '' : H`<button class="puce" data-a="suivre" data-v="${E.moi.id}">Suivre</button>`}</div>`;
}
const placesNoms = { muscle: 'Muscle en douceur', gras: 'Bouger sans se presser', force: 'Mes premiers kilos' };
ecrans.carnet = () => { const p = plan(), c = E.carnet, a = E.moi.assistant;
  if (!p) return H`<main class="page">${teteRetour(nomCarnet())}<p class="vide">Chargement…</p></main>`;
  if (p.vide || !c && !p.data.seances.some(s => s.exos.length)) return debutCarnet();
  const d = p.data, attend = c && c.etat === 'attente' && c.pour, aDemander = !a && !E.moi.coach && !attend && !(c && c.valide && !c.change && c.etat !== 'attente');
  return H`<main class="page">${teteRetour(nomCarnet())}${ligneGarde()}${carteAvis(c)}
    ${d.seances.map((x, i) => H`<button class="affiche petite" data-a="editer" data-v="${x.id}"><span class="scenette">${rangee(x, 1)}</span><span class="ligne"><span><small>Séance ${i + 1}</small><b>${x.exos.length ? titreDe(x) : 'À remplir'}</b>${infos(x)}</span>${ico('crayon')}</span></button>`)}
    ${d.seances.length < SEANCES_MAX ? H`<button class="btn s" data-a="seanceNeuve">${ico('plus')}Ajouter une séance</button>` : ''}
    ${a ? H`<label class="champ"><span>Un nom, si tu veux</span><input type="text" id="titreProgramme" maxlength="40" value="${d.titre || ''}" placeholder="${placesNoms[E.equipe.objectif] || placesNoms.muscle}" autocomplete="off"></label>
    <label class="champ"><span>Un mot pour ceux qui le suivent</span><textarea id="motCoach" rows="3" maxlength="300" placeholder="Pour qui c’est, et comment bien commencer">${d.mot || ''}</textarea></label>` : ''}
    <div style="flex:1"></div>${aDemander ? H`<button class="btn" data-a="demanderAvis">${c && (c.etat || c.valide) ? 'Redemander un avis' : 'Demander l’avis d’un mentor'}</button>` : ''}
    ${!a && c && c.suit ? H`<button class="btn s" data-a="suivre">Revenir au programme du groupe</button>` : ''}
    <button class="btn v d" data-a="effacerCarnet">${a ? 'Effacer mon carnet' : d.seances.length > 1 ? 'Supprimer mes séances' : 'Supprimer ma séance'}</button></main>`; };
actions.effacerCarnet = () => question(E.moi.assistant ? 'Effacer ton carnet ?' : 'Tout supprimer ?', E.moi.assistant ? 'Ceux qui le suivent reviennent au programme du groupe.' : 'Tu reviens au programme du groupe.', 'Supprimer', 'effacerCarnetOui');
actions.effacerCarnetOui = async () => {
  clearTimeout(minuterie); minuterie = 0; while (envoiCarnet) await envoiCarnet;
  if (E.carnet) { const r = await Api.appel('carnet_effacer'); if (probleme(r)) return; relecture++; poser(r); }
  jeterBrouillon(MIEN); recu[MIEN] = { vide: true }; feuille = null; retour(); toast('C’est supprimé.');
};

/* une nouvelle séance : vide, ou copiée d'une séance toute prête */
function ouvrirNeuve(s) {
  const p = plan(), d = p && p.data ? copie(p.data) : { titre: '', mot: '', seances: [] };
  d.seances = [...d.seances.filter(x => x.exos.length), s]; noter(d); aller('editer', { id: s.id, ...garderVue() }); if (!s.exos.length) actions.choisirExo();
}
actions.seanceVide = () => ouvrirNeuve(neuveSeance());
actions.seanceNeuve = () => ouvrir({ nom: 'seanceNeuve', vide: vue.nom === 'carnet' && !!$('[data-a=editer]') });
const toutesPretes = () => { const l = suivi() && suivi().id === E.moi.id ? [] : programme().seances.filter(s => !s.encore); return l.length ? l : EXOS.depart(E.equipe.objectif).seances; };
feuilles.seanceNeuve = f => H`<h2>${f.vide ? 'Ajouter une séance' : 'Laquelle veux-tu changer ?'}</h2>${f.vide ? H`<button class="btn" data-a="seanceVide">Choisir mes exercices</button><p class="sous">Ou partir d’une séance toute prête</p>` : ''}
  ${toutesPretes().map((s, i) => H`<button class="affiche petite" data-a="copierSeance" data-v="${i}"><span class="scenette">${rangee(s, 1)}</span><span class="ligne"><span><b>${s.titre}</b>${infos(s)}</span>${ico('plus')}</span></button>`)}<button class="btn v" data-a="fermer">Fermer</button>`;
actions.copierSeance = v => { const s = copie(toutesPretes()[v]); for (const e of s.exos) { delete e.voix; delete e.video; } ouvrirNeuve({ ...neuveSeance(), titre: s.titre, exos: s.exos }); };

/* ---------- choisir des exercices : une recherche, deux rangées de filtres, et on en prend plusieurs d'un coup */
let recherche = null;   // {q, muscle, avec, pris: [{k, nom}]}
actions.choisirExo = () => { recherche = { q: '', muscle: '', avec: '', pris: [] }; aller('choisirExos', { id: vue.id, ...garderVue() }); };
const filtres = (cle, l, dit) => H`<div class="filtres" role="group" aria-label="${dit}">${l.map(t => H`<button data-a="filtrer" data-v="${cle}" data-w="${t}" class="${recherche[cle] === t ? 'y' : ''}" aria-pressed="${String(recherche[cle] === t)}">${t}</button>`)}</div>`;
const enPhrase = l => l.map((x, i) => i ? x.toLowerCase() : x).join(', ');
const ligneExo = (e, deja) => { const y = recherche.pris.some(p => p.k === e.k), connu = EXOS.par[e.k];
  return H`<div class="${'ex prendre' + (y ? ' y' : '')}">${connu ? H`<button class="mini" data-a="fiche" data-v="${e.k}" data-w="${e.nom}" aria-label="${'Voir le geste : ' + e.nom}">${geste(e.k, true)}</button>` : H`<span class="mini">${ico('haltere')}</span>`}<button data-a="prendreExo" data-v="${e.k}" aria-pressed="${String(y)}"><span><b>${e.nom}</b><small>${connu ? enPhrase(connu.parts) : 'Ajouté par toi'}${deja.has(e.k) ? '. Déjà dans la séance' : ''}</small></span><span class="${'rond' + (y ? ' y' : '')}"></span></button></div>`; };
function resultats() {
  const { q, muscle, avec } = recherche, l = EXOS.chercher(q, muscle, avec), deja = new Set(seanceEditee(plan().data).exos.map(e => e.k)), miens = recherche.pris.filter(p => !EXOS.par[p.k]), nom = q.trim();
  return H`<p class="doux compteur" role="status">${l.length ? pluriel(l.length, 'exercice') : 'Aucun exercice trouvé'}${nom || muscle || avec ? H`<button data-a="toutMontrer">Tout montrer</button>` : ''}</p>
    ${miens.map(e => ligneExo(e, deja))}${l.map(e => ligneExo(e, deja))}
    ${nom.length > 2 ? H`<button class="btn s" data-a="ajouterLibre">${ico('plus')}Ajouter « ${nom} »</button><p class="doux petit">Sans image ni explication : il n’est pas encore dans l’appli.</p>` : ''}`;
}
const boutonAjout = () => { const n = recherche.pris.length; return H`<button class="btn" data-a="ajouterExos" ${n ? '' : brut('disabled')}>${n ? 'Ajouter ' + pluriel(n, 'exercice') : 'Touche les exercices à ajouter'}</button>`; };
ecrans.choisirExos = () => { const p = plan(); if (!recherche || !p || !p.data || !seanceEditee(p.data)) return H`<main class="page">${teteRetour('Exercices')}<p class="vide">Reviens à ta séance pour ajouter un exercice.</p></main>`;
  return H`<main class="page choisir"><div class="chercher">${teteRetour('Exercices')}<label class="cherche">${ico('loupe')}<input type="search" id="cherche" maxlength="40" value="${recherche.q}" placeholder="Développé, dos, haltères" aria-label="Chercher un exercice" autocomplete="off" autocorrect="off" enterkeyhint="search"></label>${filtres('muscle', EXOS.MUSCLES, 'Muscles')}${filtres('avec', EXOS.MATERIEL, 'Matériel')}</div>
    <div id="resultats">${resultats()}</div></main><div class="pied" id="pied">${boutonAjout()}</div>`; };
function majChoix(haut) {
  for (const b of document.querySelectorAll('.filtres button')) { const y = recherche[b.dataset.v] === b.dataset.w; b.className = y ? 'y' : ''; b.setAttribute('aria-pressed', String(y)); }
  $('#resultats').innerHTML = resultats().s; $('#pied').innerHTML = boutonAjout().s; if (haut) $('.page').scrollTop = 0;
}
actions.filtrer = (cle, b) => { recherche[cle] = recherche[cle] === b.dataset.w ? '' : b.dataset.w; majChoix(true); };
actions.toutMontrer = () => { recherche.q = recherche.muscle = recherche.avec = ''; $('#cherche').value = ''; majChoix(true); };
const placeEncore = () => { const libre = 15 - seanceEditee(plan().data).exos.length - recherche.pris.length; if (libre < 1) toast('Quinze exercices au plus par séance.'); return libre > 0; };
actions.prendreExo = k => { const i = recherche.pris.findIndex(p => p.k === k); if (i >= 0) recherche.pris.splice(i, 1); else if (placeEncore()) recherche.pris.push({ k, nom: EXOS.par[k].nom }); majChoix(); };
actions.ajouterLibre = () => { const t = recherche.q.trim(); if (!t || !placeEncore()) return; recherche.pris.push({ k: 'x' + Math.random().toString(36).slice(2, 10), nom: t[0].toUpperCase() + t.slice(1) }); recherche.q = $('#cherche').value = ''; majChoix(true); };
actions.ajouterExos = () => {
  const pris = recherche.pris, objectif = vue.pour ? (recu[semaineVue()] || {}).objectif : E.equipe.objectif;
  modifier(d => { seanceEditee(d).exos.push(...pris.map(p => EXOS.par[p.k] ? EXOS.ajout(p.k, objectif) : { k: p.k, nom: p.nom, series: 3, reps: 10, repos: 60 })); });
  recherche = null; retour();
};

/* ---------- demander l'avis d'un mentor, au choix parmi ceux qui sont là */
let dispo = null;
actions.demanderAvis = async () => {
  if (!await enregistrerCarnet()) return toast(horsLigne ? erreurs.reseau : 'Ajoute d’abord un exercice.');
  dispo = null; aller('choisirAssistant');
};
apres.choisirAssistant = async () => { if (dispo) return; const r = await Api.appel('assistants'); if (vue.nom !== 'choisirAssistant' || probleme(r)) return; dispo = r.assistants; rendre(); };
const presente = z => H`${z.ici ? H`<span class="ici"></span>En ligne. ` : ''}${z.coach ? 'Responsable de l’appli' : 'Objectif ' + (BUTS[z.objectif] || '').toLowerCase()}${z.avis ? ', ' + pluriel(z.avis, 'séance validée', 'séances validées') : ''}`;
ecrans.choisirAssistant = () => { const l = dispo, x = l && l.find(z => z.id === vue.a);
  return H`<main class="page">${teteRetour('À qui demander ?')}${!l ? H`<p class="vide">Chargement…</p>` : H`<div class="choix assistants" role="radiogroup" aria-label="Mentors HMG">${l.map(z => H`<button role="radio" aria-checked="${String(z === x)}" class="${'rang' + (z === x ? ' y' : '')}" data-a="choisirAssistant" data-v="${z.id}">${av(z)}<span><b>${z.nom}</b><small>${presente(z)}</small></span></button>`)}</div>
    <label class="champ"><span>${x ? 'Un mot pour ' + x.nom : 'Ajoute un mot'}</span><textarea id="motAvis" rows="3" maxlength="300" placeholder="C’est ma nouvelle séance. Tu en penses quoi ?">${vue.mot || ''}</textarea></label>
    <div style="flex:1"></div><p class="doux petit">Les autres mentors et le responsable peuvent lire cette discussion. Ton groupe ne la voit pas.</p><button class="btn" data-a="envoyerAvis" ${x ? '' : brut('disabled')}>${x ? 'Envoyer à ' + x.nom : 'Choisis un mentor'}</button>`}</main>`; };
actions.choisirAssistant = v => { vue.a = v; rendre(); };
actions.envoyerAvis = async () => {
  const x = dispo.find(z => z.id === vue.a), r = await Api.appel('carnet_demander', { a: x.id, mot: (vue.mot || '').trim() }); if (probleme(r)) { if (r.err === 'inconnu') { dispo = null; rendre(); } return; }
  relecture++; poser(r); retour(); toast(`C’est envoyé à ${x.nom}.`);
};
actions.annulerAvis = async () => { const r = await Api.appel('carnet_annuler'); if (probleme(r)) return; relecture++; poser(r); rendre(); toast('Demande annulée.'); };

/* ---------- le mentor choisi relit la séance d'un membre : il valide, conseille ou modifie */
const cleRelu = m => 'pour' + m;
actions.relire = v => { delete recu[cleRelu(v)]; aller('relire', { pour: v }); };
apres.relire = async () => {
  const m = vue.pour, c = cleRelu(m); if (recu[c]) return; const r = await Api.appel('carnet_lire', { membre: m });
  if (vue.nom !== 'relire' || vue.pour !== m) return; if (r.err) { retour(); toast(r.err === 'inconnu' ? 'Cette séance n’existe plus.' : erreurs[r.err] || erreurs.reseau); return; }
  recu[c] = r; const b = brouillons(c)[c]; if (b && (b.base !== r.version || !r.moi)) { jeterBrouillon(c); if (r.moi) toast('La séance a changé. Tes corrections sont à refaire.'); } rendre();
};
ecrans.relire = () => { const r = recu[semaineVue()], p = r && plan(); if (!r) return H`<main class="page">${teteRetour('Séance à relire')}<p class="vide">Chargement…</p></main>`;
  return H`<main class="page">${teteRetour('La séance ' + de(r.nom))}<div class="carte mot">${av(r)}<div><b>Objectif ${(BUTS[r.objectif] || '').toLowerCase()}</b><small>${r.mot || r.equipe}</small></div></div>
    ${p.modifie ? H`<div class="carte">${ico('crayon')}<div><b>Tu as changé la séance</b><small>${r.nom} verra ta version quand tu valideras.</small></div></div>` : ''}${seancesLues(auPropre(p.data), r.moi)}
    ${r.moi ? H`<label class="champ"><span>Ton mot pour ${r.nom}</span><textarea id="motRendu" rows="3" maxlength="600" placeholder="Deux séries suffisent pour commencer sur le squat.">${vue.mot || ''}</textarea></label>
      <button class="btn" data-a="rendreAvis" data-v="valider">${p.modifie ? 'Valider ma version' : 'Valider'}</button>${p.modifie ? H`<button class="btn s" data-a="annulerCorrection">Annuler mes changements</button>` : H`<button class="btn s" data-a="rendreAvis" data-v="conseil">Donner un conseil sans valider</button>`}`
      : H`<p class="doux">${r.etat === 'attente' ? r.pour ? r.pour + ' relit cette séance.' : 'Personne ne relit cette séance pour l’instant.' : r.etat === 'conseil' ? 'Un conseil est parti. ' + r.nom + ' peut changer sa séance et redemander.' : 'Cette séance est validée.'}</p>`}
    <button class="btn v" data-a="prive" data-v="${r.m}">Voir la discussion</button></main>`; };
actions.annulerCorrection = () => { jeterBrouillon(semaineVue()); rendre(); };
actions.rendreAvis = async v => {
  const cle = semaineVue(), r0 = recu[cle], p = plan(), mot = (vue.mot || '').trim(), corrige = v === 'valider' && p.modifie;
  if (v === 'conseil' && !mot) { toast('Écris ton conseil d’abord.'); return $('#motRendu').focus(); }
  const data = corrige ? auPropre(p.data) : null; if (corrige && !data.seances.length) return toast('Laisse au moins un exercice.');
  const r = await Api.appel('carnet_repondre', { membre: r0.m, version: r0.version, choix: corrige ? 'modifier' : v, mot, ...(data ? { data } : {}) });
  if (probleme(r)) { if (r.err === 'change') { delete recu[cle]; rendre(); } return; }
  jeterBrouillon(cle); delete recu[cle]; relecture++; poser(r); aller('aide', {}, true); toast(v === 'conseil' ? 'Ton conseil est parti.' : `C’est validé. ${r0.nom} peut commencer.`);
};

/* ---------- le responsable reçoit les carnets des mentors, et choisit ceux que les membres voient */
let carnetsLus = null;
const carnetLu = () => (carnetsLus || []).find(c => c.m === vue.id), nomDuCarnet = c => c.data.titre || 'Le carnet ' + de(c.nom);
actions.carnets = () => { carnetsLus = null; aller('carnets'); };
async function lireCarnets() {   // les avoir ouverts suffit : ils ne comptent plus comme nouveaux
  const r = await Api.appel('carnets'); if (!['carnets', 'carnetDe'].includes(vue.nom) || probleme(r)) return;
  const avant = carnetsLus || []; for (const c of r.carnets) if (avant.some(x => x.m === c.m && x.version === c.version && x.neuf)) c.neuf = true;   // reste marqué tant qu'on est là
  carnetsLus = r.carnets; if (E.bureau) E.bureau.carnets = 0; if (!feuille) rendre();
}
apres.carnets = () => { if (!carnetsLus || E.bureau && E.bureau.carnets) return lireCarnets(); };
const etatPropose = c => !c.propose ? c.neuf ? c.version > 1 ? 'Mis à jour' : 'Nouveau' : '' : c.pareil ? 'Proposé aux membres' : 'Mis à jour depuis que tu le proposes';
ecrans.carnets = () => { const l = carnetsLus;
  return H`<main class="page">${teteRetour('Carnets des mentors')}${!l ? H`<p class="vide">Chargement…</p>` : l.length ? H`<p class="doux">Ils arrivent tout seuls, à chaque changement. Les membres ne voient que ceux que tu proposes.</p>${l.map(c => H`<button class="affiche petite" data-a="carnetDe" data-v="${c.m}"><span class="scenette">${rangee(c.data.seances[0], 1)}${c.neuf ? brut('<span class="neuf" role="img" aria-label="Pas encore lu"></span>') : ''}</span><span class="ligne"><span><small>${etatPropose(c) || c.nom}</small><b>${nomDuCarnet(c)}</b><span class="infos"><span>${ico('cible')}${but(c)}</span><span>${ico('calendrier')}${pluriel(c.data.seances.length, 'séance')}</span>${c.suivis ? H`<span>${ico('ami')}${c.suivis}</span>` : ''}</span></span>${ico('fleche')}</span></button>`)}`
    : H`<p class="doux">Rien pour l’instant. Dès qu’un mentor note ses séances dans son carnet, tu les reçois ici.</p>`}</main>`; };
actions.carnetDe = v => aller('carnetDe', { id: v });
apres.carnetDe = () => { if (!carnetsLus) return lireCarnets(); };
ecrans.carnetDe = () => { const c = carnetLu(); if (!c) return H`<main class="page">${teteRetour('Carnet')}<p class="vide">${carnetsLus ? 'Ce carnet n’existe plus.' : 'Chargement…'}</p></main>`;
  return H`<main class="page">${teteRetour(nomDuCarnet(c))}<div class="carte mot">${av({ id: c.m, nom: c.nom, t: c.t })}<div><b>${c.nom}, objectif ${but(c).toLowerCase()}</b><small>${c.data.mot || 'Changé ' + depuis(c.q) + '.'}</small></div></div>
    ${c.propose ? H`<div class="carte">${c.pareil ? rond(true) : ico('change')}<div><b>${c.pareil ? 'Proposé aux membres' : 'Le carnet a changé'}</b><small>${c.pareil ? c.suivis ? c.suivis + (c.suivis > 1 ? ' personnes le suivent.' : ' personne le suit.') : 'Personne ne le suit encore.' : 'Les membres voient encore la version d’avant.'}</small></div></div>` : ''}${seancesLues(c.data)}
    <div style="flex:1"></div>${c.pareil ? '' : H`<button class="btn" data-a="proposerCarnet" data-v="${c.m}">${c.propose ? 'Proposer la nouvelle version' : 'Proposer aux membres'}</button>`}${c.propose ? H`<button class="btn s" data-a="retirerCarnet" data-v="${c.m}">Ne plus le proposer</button>` : H`<p class="doux petit">Ceux qui ont l’objectif ${but(c).toLowerCase()} le verront dans Séances et pourront le suivre.</p>`}</main>`; };
async function deciderCarnet(membre, a, dit) {
  const r = await Api.appel('carnet_proposer', { membre, ...a }); if (probleme(r)) { if (['change', 'inconnu'].includes(r.err)) await lireCarnets(); return; }
  relecture++; poser(r); await lireCarnets(); toast(dit);
}
actions.proposerCarnet = v => deciderCarnet(v, { version: carnetLu().version }, 'C’est en ligne pour les membres.');
actions.retirerCarnet = v => question('Ne plus le proposer ?', 'Ceux qui le suivent reviennent au programme du groupe. Le mentor garde son carnet.', 'Ne plus le proposer', 'retirerCarnetOui', v);
actions.retirerCarnetOui = v => { fermer(); return deciderCarnet(v, { retirer: true }, 'Les membres ne le voient plus.'); };

document.addEventListener('input', e => {
  if (e.target.id === 'cherche' && recherche) { recherche.q = e.target.value; majChoix(true); }
  if (['motAvis', 'motRendu'].includes(e.target.id)) vue.mot = e.target.value;
});
