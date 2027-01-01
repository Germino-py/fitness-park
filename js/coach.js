'use strict';
/* L'espace du responsable : le suivi du groupe, ce que lui seul voit (candidatures, alertes, santé de l'appli), puis le programme (deux semaines : celle en cours et la suivante).
   Les changements non publiés restent sur le téléphone, dans « brouillon », jusqu'à l'envoi, équipe par équipe.
   Les carnets (js/carnet.js) se modifient avec les mêmes écrans, sans voix ni vidéo. */

/* ---------- le suivi */
const joursSans = s => ecart(s.derniere || s.arrive, aujourdhui());
ecrans.suivi = () => {
  const eleves = E.membres.filter(m => !m.coach), f = faites().filter(x => eleves.some(m => m.id === x.m)), venus = new Set(f.map(x => x.m));
  const parJour = [...Array(7)].map((_, i) => f.filter(x => x.j === plusJours(lundi(), i)).length), max = Math.max(2, ...parJour);
  const suivi = (E.suivi || []).filter(s => membre(s.id)),
    relancer = suivi.filter(s => !membre(s.id).a && joursSans(s) >= 5),   // un Mentor HMG n'est pas un membre à relancer
    z = E.bureau || {},
    aVoir = (z.evolutions || 0) + (z.carnets || 0) + (z.candidatures || 0)
      + (z.alertes || 0) + (z.pannes || 0) + (z.cadeaux || 0);
  return cadre(H`<main class="page"><div class="tete"><h1>Bonjour ${E.moi.nom}</h1>${boutonProfil()}</div>
    <button class="${'carte' + (aVoir ? ' rep' : '')}" data-a="bureau">
      ${ico('insigne')}
      <div>
        <b>Ton espace privé</b>
        <small>${aVoir ? [
          z.carnets && pluriel(z.carnets, 'carnet'),
          z.evolutions && pluriel(z.evolutions, 'photo'),
          z.candidatures && pluriel(z.candidatures, 'candidature'),
          z.cadeaux && pluriel(z.cadeaux, 'cadeau à donner', 'cadeaux à donner'),
          z.alertes && pluriel(z.alertes, 'alerte'),
          z.pannes && pluriel(z.pannes, 'panne')
        ].filter(Boolean).join(', ')
          : 'Carnets des mentors, candidatures, alertes. Rien de nouveau.'}</small>
      </div>
      ${ico('fleche')}
    </button>
    ${derniersMembres()}
    <button class="carte" data-a="arrivees">${ico('doigt')}<div><b>Où les nouveaux s’arrêtent</b><small>Chaque étape, et le parcours de chacun</small></div>${ico('fleche')}</button>
    <button class="carte" data-a="equipes"><div><b>${E.equipe.nom}</b><small>${E.membres.length > 1 ? pluriel(eleves.length, 'membre') : 'Personne pour l’instant'}</small></div>${ailleurs() ? H`<span class="point">${ailleurs()}</span>` : ''}<span class="puce s">${autres().length ? 'Changer' : 'Autre groupe'}</span></button>
    ${eleves.length ? H`<div class="kpi"><div><b>${venus.size}/${eleves.length}</b><small>${venus.size > 1 ? 'déjà venus' : 'déjà venu'}<br>cette semaine</small></div><div class="bars" role="img" aria-label="${'Séances par jour, de lundi à dimanche : ' + parJour.join(', ')}">${parJour.map((n, i) => H`<span><i style="height:${Math.max(4, 58 * n / max)}px${n ? '' : ';background:var(--k3)'}"></i>${'LMMJVSD'[i]}</span>`)}</div></div>`
      : z.membres ? H`<button class="btn s" data-a="inviter">${ico('partage')}Inviter quelqu’un</button>`   // seul ce groupe est vide : ne pas faire croire que l'appli l'est
      : H`<div class="grande repos2"><h2>Ton groupe est prêt</h2><p>Il ne manque que les membres. Envoie ton lien, ils choisissent leur groupe en arrivant.</p><button class="btn" data-a="inviter">Inviter des gens</button></div>`}
    ${relancer.length ? H`<h2 class="sous">À relancer</h2>${relancer.map(s => H`<div class="carte">${av(membre(s.id))}<div><b>${membre(s.id).nom}</b><small>${s.derniere ? joursSans(s) + ' jours sans séance' : 'Pas encore commencé'}</small></div><button class="puce" data-a="prive" data-v="${s.id}">Écrire</button></div>`)}` : ''}
    ${eleves.length ? H`<h2 class="sous">Tout le groupe</h2><div>${eleves.map(m => { const s = suivi.find(x => x.id === m.id) || {}, n = f.filter(x => x.m === m.id).length; return H`<button class="ex" data-a="prive" data-v="${m.id}">${av(m)}<div><b>${m.nom}</b><small>${n ? pluriel(n, 'séance') + ' cette semaine' : 'Pas encore venu cette semaine'}${s.ressenti ? ', la dernière était ' + ['facile', 'bien', 'dure'][s.ressenti - 1] : ''}</small></div>${rond(n > 0)}</button>`; })}</div><button class="btn s" data-a="inviter">${ico('partage')}Inviter quelqu’un</button>` : ''}
    <div class="carte">${ico('calendrier')}<div><b>${groupeAutre() ? 'De nouvelles séances lundi' : 'La semaine prochaine, mêmes séances'}</b><small>${groupeAutre() ? 'Le groupe les voit déjà.' : 'Tu n’as rien à faire.'}</small></div><button class="puce s" data-a="semaineProchaine">Changer</button></div></main>`);
};
actions.semaineProchaine = () => { semaineEditee = plusJours(lundi(), 7); aller('programme'); };
actions.programmeGroupe = () => { semaineEditee = null; aller('programme'); };

/* ---------- l'espace privé : personne d'autre ne voit cet écran, et la base le refuse à tout autre compte */
let bureau = null;

actions.validerEvo = () => aller('validerEvo');

ecrans.validerEvo = () => pageEvo('Photos à valider');

apres.validerEvo = async () => {
  const z = $('#album');

  await chargerEvo('evolution_attente', p => !p.id
    ? H`<p>Tout est à jour.</p>`
    : H`
      <h2>${p.nom}</h2>

      <p>${'Photo ' + PLACES_EVO[p.place]}, ${moisPhoto(p)}. ${p.equipe}</p>

      <img class="photo-evo" src="${p.src}"
        alt="${'Photo proposée par ' + p.nom}">

      <p>${p.phrase}</p>

      <small>
        La personne se déclare majeure, seule et en tenue de sport.
        Vérifie la photo et la phrase.
        Refuse les mesures, notes, classements et promesses.
      </small>

      <div class="duo">
        <button class="btn" disabled data-a="accepterEvo"
          data-v="${p.id}">Accepter</button>

        <button class="btn s d" data-a="refuserEvo"
          data-v="${p.id}">Refuser</button>
      </div>`);

  const img = z.querySelector('img');

  if (!img || !z.isConnected) return;

  // Impossible d’accepter une image que le navigateur n’a pas décodée.
  try {
    await img.decode();
    z.querySelector('[data-a=accepterEvo]').disabled = false;
  } catch {
    if (z.isConnected) toast(erreurs.photo);
  }
};

actions.accepterEvo = id => modifierEvo(
  'evolution_decider',
  { id, choix: 'accepter' },
  'Photo acceptée.'
);

actions.refuserEvo = id => question(
  'Refuser cette photo ?',
  'La photo et sa phrase seront effacées.',
  'Refuser',
  'refuserEvoOui',
  id
);

actions.refuserEvoOui = id => modifierEvo(
  'evolution_decider',
  { id, choix: 'refuser' },
  'Photo refusée et effacée.'
);

const SOURCES = { membre: 'Signalé', regle: 'Repéré automatiquement', ia: 'Repéré par l’IA' };
actions.bureau = () => aller('bureau');
apres.bureau = async () => { const r = await Api.appel('bureau'); if (probleme(r) || vue.nom !== 'bureau') return; const neuf = JSON.stringify(r) !== JSON.stringify(bureau); bureau = r; if (neuf && !feuille) rendre(); };
ecrans.bureau = () => {
  const b = bureau; if (!b) return H`<main class="page">${teteRetour('Ton espace privé')}<p class="vide">Chargement…</p></main>`;
  const z = b.sante, k = b.candidatures;
  return H`<main class="page">${teteRetour('Ton espace privé')}<p class="doux">Toi seul vois cette page.</p>
    <button class="${'carte' + (E.bureau?.carnets ? ' rep' : '')}" data-a="carnets">${ico('calendrier')}<div><b>Carnets des mentors</b><small>${E.bureau?.carnets ? pluriel(E.bureau.carnets, 'nouveau ou changé', 'nouveaux ou changés') : 'Tu choisis ceux que les membres voient'}</small></div>${ico('fleche')}</button>
    <button class="carte" data-a="validerEvo">
      ${ico('image')}
      <div>
        <b>Photos à valider</b>
        <small>${pluriel(E.bureau?.evolutions || 0, 'photo')} en attente</small>
      </div>
      ${ico('fleche')}
    </button>
    <button class="${'carte' + (E.bureau?.cadeaux ? ' rep' : '')}" data-a="parrainages">${ico('gens')}<div><b>Parrainages</b><small>${E.bureau?.cadeaux ? pluriel(E.bureau.cadeaux, 'cadeau à donner', 'cadeaux à donner') : 'Qui fait venir ses amis'}</small></div>${ico('fleche')}</button>
    <h2 class="sous">Comportements à surveiller</h2>${b.alertes.length ? b.alertes.map(a => H`<div class="carte col danger"><div style="display:flex;gap:13px;align-items:center"><span class="${'grav g' + a.gravite}">${ico('alerte')}</span><div style="flex:1"><b>${a.motif}</b><small>${a.nom || 'Compte supprimé'}, ${depuis(a.q)}. ${SOURCES[a.source]}${a.par ? ' par ' + a.par : a.source === 'membre' ? ' par un membre' : ''}</small></div></div>${a.extrait ? H`<p class="cite">${a.extrait}</p>` : ''}
      <div class="duo">${a.fil ? H`<button class="btn s" data-a="prive" data-v="${a.fil}">Voir l’échange</button>` : a.m ? H`<button class="btn s" data-a="prive" data-v="${a.m}">Lui écrire</button>` : ''}<button class="btn s" data-a="classer" data-v="${a.id}">Rien de grave</button></div><div class="duo">${a.message ? H`<button class="btn v d" data-a="retirerMessage" data-v="${a.message}" data-w="${a.id}">Retirer le message</button>` : ''}${a.m ? H`<button class="btn v d" data-a="gerer" data-v="${a.m}">Silence ou exclusion</button>` : ''}</div></div>`) : H`<p class="doux">Rien de suspect.</p>`}
    <h2 class="sous">Candidatures</h2>${k.length ? k.map(c => H`<div class="carte col"><div style="display:flex;gap:13px;align-items:center">${av({ t: c.t, nom: c.nom })}<div style="flex:1"><b>${c.nom}, ${c.annees} ans de salle</b><small>${[c.salle, c.equipe].filter(Boolean).join(', ')}</small></div></div><p>${c.parcours}</p>
      ${c.demande ? H`<p class="doux">Tu as demandé : ${c.demande}</p>` : ''}${c.reponse ? H`<p><b>Sa réponse :</b> ${c.reponse}</p>` : ''}${c.preuve ? H`<button class="btn s" data-a="voirPreuve" data-v="${c.id}">Voir la photo</button>` : ''}
      ${c.etat === 'preuve' ? H`<p class="doux">En attente de sa preuve.</p>` : ''}<div class="duo"><button class="btn b" data-a="accepter" data-v="${c.id}" data-w="${c.nom}">Accepter</button><button class="btn s" data-a="demanderPreuve" data-v="${c.id}" data-w="${c.nom}">Demander une preuve</button></div><button class="btn v d" data-a="refuser" data-v="${c.id}" data-w="${c.nom}">Refuser</button></div>`) : H`<p class="doux">Aucune candidature à lire.</p>`}
    <h2 class="sous">Santé de l’appli</h2><div class="trois quatre">${[[z.membres, 'membres'], [z.actifs, 'actifs sur 24 h'], [z.messages, 'messages sur 24 h'], [z.seances, 'séances sur 24 h']].map(([n, t]) => H`<div><b>${n}</b><small>${t}</small></div>`)}</div>
    ${z.pannes.length ? H`<div class="carte col"><b>${pluriel(z.pannes.length, 'panne repérée', 'pannes repérées')}</b>${z.pannes.map(p => H`<small>${p.quoi} (${p.n} fois, ${depuis(p.q)})</small>`)}<button class="btn s" data-a="copierPannes">Copier pour Claude</button><button class="btn v" data-a="viderPannes">C’est réparé</button></div>` : H`<div class="carte"><div><b>Aucune panne</b><small>L’appli te prévient ici si un écran casse chez quelqu’un.</small></div>${rond(true)}</div>`}
    <p class="doux" style="font-size:15px">${z.ia ? 'L’IA lit chaque nouveau message. Le dernier : ' + depuis(z.ia) + '.' : 'L’IA n’a pas encore lu de message.'}</p>
    <h2 class="sous">Mentors HMG</h2>${b.assistants.length ? H`<div>${b.assistants.map(a => H`<div class="ex">${av({ t: a.t, nom: a.nom })}<div><b>${a.nom}</b><small>${a.ici ? 'En ligne' : a.equipe}, ${pluriel(a.reponses, 'réponse')}</small></div><button class="puce s" data-a="retirerAssistant" data-v="${a.m}" data-w="${a.nom}">Retirer</button></div>`)}</div>` : H`<p class="doux">Personne pour l’instant. On postule depuis son profil.</p>`}</main>`;
};
const suiteBureau = async (op, a, dit) => { const r = await Api.appel(op, a); if (probleme(r)) return; if (r.moi) poser(r); feuille = null; const v = $('.voile'); if (v) v.remove(); toast(dit); await apres.bureau(); };
actions.voirPreuve = async id => { const r = await Api.appel('preuve_voir', { id }); if (!probleme(r)) ouvrir({ nom: 'image', src: r.src }); };
actions.accepter = (v, b) => question('Accepter ' + b.dataset.w + ' ?', 'Le badge « Mentor HMG » s’affiche dans le chat et le groupe est prévenu. Tu pourras le retirer quand tu veux.' + (E.fondateurs ? ` Cette personne aura aussi le numéro ${FONDATEURS + 1 - E.fondateurs} des Fondateurs, à vie.` : ''), 'Accepter', 'accepterOui', v, 'b');
actions.accepterOui = id => suiteBureau('decider', { id, choix: 'accepter' }, 'C’est fait. Le groupe est prévenu.');
actions.refuser = (v, b) => question('Refuser ' + b.dataset.w + ' ?', 'La personne reste membre et pourra refaire une candidature.', 'Refuser', 'refuserOui', v);
actions.refuserOui = id => suiteBureau('decider', { id, choix: 'refuser' }, 'C’est noté.');
actions.demanderPreuve = (v, b) => ouvrir({ nom: 'demanderPreuve', id: v, qui: b.dataset.w });
feuilles.demanderPreuve = f => H`<h2>Que demandes-tu à ${f.qui} ?</h2><textarea id="demandePreuve" rows="4" maxlength="400" aria-label="Ta demande">Peux-tu m’envoyer une photo qui montre ta régularité ? Par exemple ton abonnement ou d’anciennes séances, en cachant ton nom de famille et les numéros.</textarea><button class="btn" data-a="demanderPreuveOui" data-v="${f.id}">Envoyer</button><button class="btn v" data-a="fermer">Annuler</button>`;
actions.demanderPreuveOui = id => suiteBureau('decider', { id, choix: 'preuve', mot: $('#demandePreuve').value }, 'Demande envoyée.');
actions.classer = id => suiteBureau('classer', { id }, 'Classé.');
actions.retirerMessage = async (id, b) => { const alerte = b.dataset.w, r = await Api.appel('effacer', { id: +id }); if (!probleme(r)) await suiteBureau('classer', { id: alerte }, 'Message retiré.'); };
actions.retirerAssistant = (v, b) => question('Retirer ' + b.dataset.w + ' des mentors ?', 'La personne reste membre, sans le badge et sans accès aux questions des autres.', 'Retirer', 'retirerAssistantOui', v);
actions.retirerAssistantOui = membre => suiteBureau('assistant_retirer', { membre }, 'C’est fait.');
actions.copierPannes = () => copier(bureau.sante.pannes.map(p => `${p.quoi} (${p.n} fois, ${p.q})`).join('\n'), 'Copié. Colle-le dans ta discussion avec Claude.');
actions.viderPannes = () => suiteBureau('pannes_vider', {}, 'Liste vidée.');

/* ---------- le lien public (demande de HMG du 31/12/2026) : une seule adresse pour une bio, une story ou une vidéo. Tout le monde peut entrer avec tant qu'il est ouvert.
   L'adresse ne change jamais : fermé, elle dit de revenir plus tard. Les liens des membres et des mentors restent pour une seule personne. */
const lienPublic = () => Api.local ? location.origin + '/rejoindre/' : 'https://hmgfitness.fr/rejoindre';
async function reglerPublic(quoi) {
  if (!feuille || feuille.nom !== 'lienPublic') ouvrir({ nom: 'lienPublic' }); const f = feuille, r = await Api.appel('inviter', { public: quoi }); if (feuille !== f) return;
  if (r.err) { fermer(); return probleme(r); } f.etat = r; dessinerFeuille(); if (quoi !== 'lire') toast(r.ouvert ? 'C’est ouvert. Tu peux partager ton lien.' : 'C’est fermé. Plus personne n’entre avec ce lien.');
}
actions.lienPublic = () => reglerPublic('lire');
actions.ouvrirPublic = () => reglerPublic('ouvrir');
actions.fermerPublic = () => reglerPublic('fermer');
actions.copierPublic = () => copier(lienPublic(), 'Lien copié. Tu peux le coller dans ta bio.');
actions.envoyerPublic = async () => { try { await navigator.share({ text: `Rejoins-nous dans HMG Community. Un jour t’as la flemme, on te motive. Un jour t’es à fond, tu motives les autres. ${lienPublic()}` }); } catch (e) { if (e.name !== 'AbortError') toast('Copie plutôt le lien.'); } };
feuilles.lienPublic = f => { const r = f.etat, n = r && r.entres;
  return H`<h2>Ton lien public</h2><p class="doux">Pour ta bio, une story ou une vidéo. Tout le monde peut entrer avec, et l’adresse ne change jamais.</p>
  <div class="code petit">${lienPublic().replace('https://', '')}</div>
  ${!r ? H`<p class="doux" aria-live="polite">Une seconde…</p>` : r.ouvert ? H`<div class="carte" role="status">${ico('coche')}<div><b>Les inscriptions sont ouvertes</b><small>${n ? pluriel(n, 'personne est entrée', 'personnes sont entrées') + ' par ce lien.' : 'Personne n’est encore entré par ce lien.'}</small></div></div>
    <button class="btn" data-a="copierPublic">Copier le lien</button>${navigator.share ? H`<button class="btn s" data-a="envoyerPublic">${ico('partage')}Envoyer</button>` : ''}<button class="btn v d" data-a="fermerPublic">Fermer les inscriptions</button>`
    : H`<div class="carte" role="status">${ico('cadenas')}<div><b>Les inscriptions sont fermées</b><small>${n ? pluriel(n, 'personne est entrée', 'personnes sont entrées') + ' par ce lien. ' : ''}Qui ouvre ce lien voit qu’il faut revenir plus tard.</small></div></div>
    <button class="btn" data-a="ouvrirPublic">Ouvrir les inscriptions</button><button class="btn s" data-a="copierPublic">Copier le lien</button>`}<button class="btn v" data-a="fermer">Retour</button>`; };

/* ---------- plusieurs groupes, un par objectif */
const coupOeil = id => (E.autres || {})[id] || { venus: 0, nonlus: 0 };
const ailleurs = () => autres().reduce((n, e) => n + coupOeil(e.id).nonlus, 0);   // messages pas lus dans les autres groupes
actions.equipes = () => ouvrir({ nom: 'equipes' });
feuilles.equipes = () => H`<h2>${autres().length ? 'Tes groupes' : 'Un groupe par objectif'}</h2>${autres().length ? H`<div class="choix">${E.equipes.map(e => { const c = coupOeil(e.id), ici = e.id === E.equipe.id; return H`<button data-a="${ici ? 'fermer' : 'passer'}" data-v="${e.id}" class="${'rang ' + (ici ? 'y' : '')}" ${ici ? brut('aria-current="true"') : ''}>${vignetteBut(e)}<span><b>${e.nom}</b><small>${e.nom === but(e) ? '' : but(e) + '. '}${e.membres ? `${c.venus}/${e.membres} ${c.venus > 1 ? 'venus' : 'venu'} cette semaine` : 'Personne pour l’instant'}</small></span>${!ici && c.nonlus ? H`<span class="point">${c.nonlus}</span>` : ''}</button>`; })}</div>` : H`<p class="doux">Muscle, perte de gras, force : chaque groupe a son programme et son chat. Le même lien sert pour tous.</p>`}
  ${E.equipes && E.equipes.length < 6 ? H`<button class="btn ${autres().length ? 's' : ''}" data-a="equipeNeuve">${ico('plus')}Créer un autre groupe</button>` : ''}<button class="btn v" data-a="fermer">Fermer</button>`;
actions.passer = async v => { if (await autreEquipe('passer', { equipe: v })) aller('suivi', {}, true); };
actions.equipeNeuve = () => { porte = {}; aller('equipeNeuve'); };
ecrans.equipeNeuve = () => H`<main class="page">${teteRetour('Un autre groupe')}<p class="doux">Il a son programme et son chat. Un premier programme est déjà prêt selon l’objectif.</p>${champsEquipe()}<div style="flex:1"></div><button class="btn" data-a="creerEquipe">Créer le groupe</button></main>`;
actions.creerEquipe = async () => {
  if (!equipeOk()) return;
  if (await autreEquipe('equipe_neuve', { equipe: $('#equipe').value, objectif: porte.objectif, programme: EXOS.depart(porte.objectif) })) { porte = {}; aller('suivi', {}, true); toast(`« ${E.equipe.nom} » est prêt.`); }
};

/* ---------- le programme */
let semaineEditee = null, recu = {};   // recu[semaine] = ce que la base connaît : {data, publie} ou {vide}
const MIEN = 'mien';   // un carnet est le même chaque semaine
/* Le responsable a deux choses à modifier avec les mêmes écrans : le programme du groupe, et son carnet à lui (vue.mien). Elles ne se mélangent jamais, ni à l'écran ni dans les brouillons. */
const aMoi = () => !E.moi.coach || vue.nom === 'carnet' || !!vue.mien;
const garderVue = () => vue.pour ? { pour: vue.pour } : E.moi.coach && aMoi() ? { mien: 1 } : {};   // à passer à l'écran suivant
const tiroir = s => !E.moi.coach ? E.moi.id : s === MIEN ? 'responsable' : E.equipe.id;
const brouillons = (s = semaineVue()) => Api.lire('brouillon', {})[tiroir(s)] || {};
const garderBrouillons = (b, s = semaineVue()) => Api.garder('brouillon', { ...Api.lire('brouillon', {}), [tiroir(s)]: b });
const copie = x => JSON.parse(JSON.stringify(x));
const semaineVue = () => vue.pour ? cleRelu(vue.pour) : aMoi() ? MIEN : semaineEditee && semaineEditee >= lundi() ? semaineEditee : lundi();
function plan() {   // ce qu'on voit à l'écran pour la semaine choisie
  const s = semaineVue(), b = brouillons()[s], r = recu[s];
  if (b) return { ...b, semaine: s, modifie: true, publie: !!(r ? r.publie : b.publie) };
  if (!r) return null;
  if (r.vide && s === lundi() && E.programme) return { semaine: s, data: E.programme.data, publie: false, suite: true };
  return r.vide ? { semaine: s, vide: true } : { semaine: s, data: r.data, publie: r.publie };
}
function noter(data, jetees = []) {
  const s = semaineVue(), b = brouillons(), p = plan();
  b[s] = { data, publie: p ? !!p.publie : false, jetees: [...(b[s] && b[s].jetees || []), ...jetees], base: b[s] ? b[s].base : (recu[s] || {}).version };
  for (const k in b) if (/^\d/.test(k) && k < lundi()) delete b[k];   // les semaines passées
  if (!garderBrouillons(b)) toast('Le téléphone n’a plus de place pour garder tes changements.');
  if (s === MIEN) planifierCarnet();
}
/* Le programme d'un groupe montre autant de séances que de jours choisis (`Seance.selon`). Sans rien faire, qui vient trois jours a les trois premières.
   Le responsable peut écrire une version à part pour moins de jours (`courtes`) : elle garde des séances de la semaine complète, ou les siennes. */
let joursVus = null;   // la version ouverte dans le programme ; null : la semaine complète
const versionOuverte = d => !aMoi() && !vue.pour && joursVus && joursVus < d.seances.length ? joursVus : null;   // un carnet n'en a pas
const aPart = (d, n) => !!(d.courtes && d.courtes[n]);
const seancesVues = d => { const n = versionOuverte(d); return !n ? d.seances : aPart(d, n) ? Seance.version(d, n) : d.seances.slice(0, n); };
const partagee = (d, id) => d.seances.some(s => s.id === id) && Object.values(d.courtes || {}).some(l => l.includes(id));
function choixVersion(d) { const n = d.seances.length, v = versionOuverte(d); if (n < 3) return '';
  const l = [...new Set([n, 3, 2, ...Object.keys(d.courtes || {}).map(Number)])].filter(k => k <= n && k > 1).sort((a, b) => b - a);
  return H`<div class="versions"><p class="doux">Pour ceux qui viennent</p><div class="filtres" role="group" aria-label="Nombre de jours par semaine">${l.map(k => H`<button data-a="versionJours" data-v="${k === n ? '' : k}" class="${k === (v || n) ? 'y' : ''}" aria-pressed="${String(k === (v || n))}">${k} jours${k === n && n < 7 ? ' ou plus' : ''}</button>`)}</div></div>
    ${!v ? '' : aPart(d, v) ? H`<p class="doux">${seancesVues(d).some(s => partagee(d, s.id)) ? 'Une version à part. Si tu changes une séance marquée «\u00a0Semaine complète\u00a0», elle change aussi là-bas.' : 'Une version à part, avec ses propres séances.'}</p>` : H`<p class="doux">Ils font les ${v} premières séances de la semaine complète.</p>`}`; }
actions.versionJours = v => { joursVus = +v || null; rendre(); };
actions.versionAPart = () => { modifier(d => { d.courtes = { ...d.courtes, [joursVus]: d.seances.slice(0, joursVus).map(s => s.id) }; }); rendre(); };
actions.versionRetirer = () => { modifier(d => { delete d.courtes[joursVus]; if (!Object.keys(d.courtes).length) delete d.courtes; }); rendre(); };
const modifier = f => { const d = copie(plan().data), jetees = f(d) || []; noter(d, Array.isArray(jetees) ? jetees : []); };
ecrans.programme = () => {
  const s = semaineVue(), suivante = s !== lundi(), p = plan();
  return cadre(H`<main class="page">${teteRetour('Programme')}
    <div class="onglets"><button data-a="semaine" data-v="0" class="${suivante ? '' : 'y'}">Cette semaine</button><button data-a="semaine" data-v="1" class="${suivante ? 'y' : ''}">La prochaine</button></div>
    <p class="doux">Semaine du ${dateFr(s)}${p && p.data ? (p.modifie ? ', changements pas encore envoyés' : p.publie ? ', publiée' : p.suite ? ', la même que la semaine passée' : ', pas encore publiée') : ''}</p>
    ${!p ? H`<p class="vide">Chargement…</p>` : p.vide ? H`<div class="carte col"><h2>Rien de prêt pour l’instant</h2><p class="doux">Sans nouveau programme, le groupe refait la semaine en cours.</p><button class="btn b" data-a="reprendreSemaine">Partir de cette semaine</button><button class="btn s" data-a="semaineVide">Partir d’une page vide</button></div>`
      : H`${choixVersion(p.data)}${seancesVues(p.data).map((x, i) => H`<button class="affiche" data-a="editer" data-v="${x.id}"><span class="scenette">${rangee(x)}<span class="num">${i + 1}</span></span><span class="ligne"><span>${versionOuverte(p.data) && aPart(p.data, joursVus) && partagee(p.data, x.id) ? H`<small>Semaine complète</small>` : ''}<b>${x.exos.length ? titreDe(x) : 'À remplir'}</b>${infos(x)}</span><span class="puce s">${ico('crayon')}Modifier</span></span></button>`)}
      ${versionOuverte(p.data) ? aPart(p.data, joursVus) ? H`${seancesVues(p.data).length < joursVus ? H`<button class="btn s" data-a="ajouterSeance">${ico('plus')}Ajouter une séance</button>` : ''}<button class="btn v" data-a="versionRetirer">Reprendre les ${joursVus} premières séances</button>` : H`<button class="btn s" data-a="versionAPart">${ico('crayon')}Préparer une version à part</button>`
        : p.data.seances.length < 7 ? H`<button class="btn s" data-a="ajouterSeance">${ico('plus')}Ajouter une séance</button>` : ''}
      <label class="champ" style="margin-top:8px"><span>Ton mot pour le groupe</span><textarea id="motCoach" rows="3" maxlength="300" placeholder="Ce qu’on travaille cette semaine">${p.data.mot || ''}</textarea></label>${blocVoix(p.data.voix, 'mot')}
      <div style="flex:1"></div>${p.modifie || !p.publie && !p.suite ? H`<button class="btn b" data-a="publier">${p.publie ? 'Envoyer les changements' : 'Publier pour le groupe'}</button>` : ''}${p.modifie && !p.publie ? H`<button class="btn s" data-a="garderProgramme">Garder sans publier</button>` : ''}${p.modifie ? H`<button class="btn v" data-a="annulerBrouillon">Annuler mes changements</button>` : ''}`}</main>`);
};
apres.programme = async () => {
  const s = semaineVue(); if (recu[s]) return;
  const r = await Api.appel('programme', { semaine: s });
  if (r.err) { const v = $('.vide'); if (v && vue.nom === 'programme') v.textContent = erreurs[r.err] || erreurs.reseau; return; }
  recu[s] = r; if (vue.nom === 'programme' && !feuille && !/TEXTAREA/.test((document.activeElement || {}).tagName)) rendre();
};
actions.semaine = v => { arreterSon(); joursVus = null; semaineEditee = +v ? plusJours(lundi(), 7) : lundi(); rendre(); };
actions.reprendreSemaine = () => { const d = copie((E.programme || { data: EXOS.depart(E.equipe.objectif) }).data); d.mot = ''; delete d.voix; noter(d); rendre(); };
actions.semaineVide = () => { noter({ mot: '', seances: [neuveSeance()] }); rendre(); };
const neuveSeance = () => ({ id: 's' + Math.random().toString(36).slice(2, 10), titre: '', exos: [] });
actions.ajouterSeance = () => { const s = neuveSeance(); modifier(d => { const n = versionOuverte(d); if (n && aPart(d, n)) d.courtes[n].push(s); else d.seances.push(s); }); aller('editer', { id: s.id }); };
actions.annulerBrouillon = () => question('Annuler tes changements ?', 'Le programme redevient comme avant.', 'Annuler mes changements', 'annulerOui');
actions.annulerOui = () => { const b = brouillons(); delete b[semaineVue()]; garderBrouillons(b); fermer(); };
function incomplet(d) {   // dit ce qui manque, et ouvre la séance concernée
  const vide = toutesLes(d).find(x => !x.exos.length);
  if (!d.seances.length) toast('Ajoute au moins une séance.');
  else if (vide) { aller('editer', { id: vide.id }); toast('Cette séance n’a aucun exercice.'); }
  return !d.seances.length || !!vide;
}
async function envoyerProgramme(publier) {
  const p = plan(), s = semaineVue(); if (incomplet(p.data)) return; p.data = { ...p.data, seances: p.data.seances.map(titrer), ...(p.data.courtes ? { courtes: Object.fromEntries(Object.entries(p.data.courtes).map(([n, l]) => [n, l.map(s => typeof s === 'string' ? s : titrer(s))])) } : {}) };
  const jetees = (brouillons()[s] || {}).jetees || [], r = await Api.appel('programmer', { semaine: s, data: p.data, publier });
  if (probleme(r)) return;
  const b = brouillons(); delete b[s]; garderBrouillons(b); recu[s] = { semaine: s, data: p.data, publie: publier || p.publie }; poser(r); rendre();
  toast(publier ? (p.publie ? 'Le groupe voit tes changements.' : 'C’est publié. Le groupe est prévenu dans le chat.') : 'C’est gardé. Le groupe ne le voit pas encore.');
  // les vidéos remplacées partent si plus aucun programme ne s'en sert
  const encore = JSON.stringify([E.programme, E.prochain, b, recu]);
  for (const v of new Set(jetees)) if (!encore.includes(v) && !(await Api.appel('video_retirer', { nom: v })).err) await Api.jeter(v);
}
actions.publier = () => envoyerProgramme(true);
actions.garderProgramme = () => envoyerProgramme(false);

/* ---------- une séance : celle du programme, d'un carnet, ou d'un membre qu'on corrige */
const seanceEditee = d => toutesLes(d).find(s => s.id === vue.id);
ecrans.editer = () => {
  const p = plan(), s = p && p.data && seanceEditee(p.data); if (!s) return H`<main class="page">${teteRetour('Séance')}<p class="vide">Cette séance n’existe plus.</p></main>`;
  return H`<main class="page">${teteRetour('Modifier la séance', s.exos.length ? boutonCopier(s) : '')}${vue.pour || !aMoi() ? '' : ligneGarde()}<label class="champ"><span>Titre</span><input type="text" id="titreSeance" maxlength="60" value="${s.auto ? '' : s.titre}" placeholder="${s.exos.length ? EXOS.titre(s.exos) : 'Jambes et dos'}" autocomplete="off"></label>
    ${s.exos.length ? H`<p class="doux">${pluriel(s.exos.length, 'exercice')}, environ ${Seance.minutes(s)} minutes. Touche un exercice pour le régler.</p>` : H`<p class="vide">Cette séance est vide.</p>`}
    <div>${s.exos.map((e, i) => H`<div class="ex"><button data-a="reglerExo" data-v="${i}" style="display:flex;gap:13px;align-items:center;flex:1"><span class="mini">${geste(e.k)}</span><span style="flex:1"><b>${e.nom}</b><small>${quoiFaire(e)}, repos ${temps(e.repos)}${e.voix ? ', ta voix' : ''}${e.video ? ', ta vidéo' : ''}</small></span></button><button class="outil" data-a="monterExo" data-v="${i}" aria-label="${'Monter ' + e.nom}" ${i ? '' : brut('disabled')}>${ico('haut')}</button></div>`)}</div>
    ${s.exos.length < 15 ? H`<button class="btn s" data-a="choisirExo">${ico('plus')}Ajouter des exercices</button>` : ''}<div style="flex:1"></div>
    <button class="btn" data-a="retour">C’est bon</button>${seancesVues(p.data).length > 1 ? H`<button class="btn v d" data-a="supprimerSeance">Supprimer la séance</button>` : ''}</main>`;
};
actions.editer = v => aller('editer', { id: v, ...garderVue() });
actions.monterExo = v => { modifier(d => { const x = seanceEditee(d).exos, i = +v; [x[i - 1], x[i]] = [x[i], x[i - 1]]; }); rendre(); };
actions.supprimerSeance = () => { const d = plan().data, n = versionOuverte(d); return n && aPart(d, n) && partagee(d, vue.id) ? question('Retirer la séance ?', `Ceux qui viennent ${n} jours ne la verront plus. Elle reste dans la semaine complète.`, 'Retirer', 'supprimerSeanceOui') : question('Supprimer la séance ?', 'Ses exercices et tes réglages seront effacés.', 'Supprimer', 'supprimerSeanceOui'); };
actions.supprimerSeanceOui = () => { const id = vue.id; modifier(d => retirerSeance(d, id)); feuille = null; retour(); };
function retirerSeance(d, id) {   // rend les vidéos qui ne servent plus
  const n = versionOuverte(d), s = toutesLes(d).find(x => x.id === id), videos = () => s.exos.map(e => e.video).filter(Boolean);
  if (n && aPart(d, n)) { const la = d.courtes[n].includes(id); d.courtes[n] = d.courtes[n].filter(x => x !== id && x.id !== id); return la ? [] : videos(); }
  d.seances = d.seances.filter(x => x.id !== id); let garde = false;   // les versions plus courtes qui s'en servent en gardent une copie
  for (const [k, l] of Object.entries(d.courtes || {})) d.courtes[k] = l.map(x => x === id ? (garde = true, copie(s)) : x);
  return garde ? [] : videos();
}

/* ---------- régler un exercice */
const exoRegle = d => seanceEditee(d).exos[feuille.i];
const reglage = (q, titre, val) => H`<div class="pas"><button data-a="regler" data-v="${q}" data-w="-1" aria-label="${titre + ' : moins'}">${ico('moins')}</button><div><b>${val}</b><small>${titre}</small></div><button data-a="regler" data-v="${q}" data-w="1" aria-label="${titre + ' : plus'}">${ico('plus')}</button></div>`;
feuilles.regler = () => { const e = exoRegle(plan().data), connu = !!EXOS.par[e.k];
  return H`<h2>${e.nom}</h2>${reglage('series', 'séries', e.series)}${reglage('reps', e.temps ? 'durée' : 'répétitions', e.temps ? temps(e.reps) : e.reps)}${reglage('repos', 'repos', temps(e.repos))}
    ${connu ? '' : H`<div class="onglets"><button data-a="enTemps" data-v="0" class="${e.temps ? '' : 'y'}">En répétitions</button><button data-a="enTemps" data-v="1" class="${e.temps ? 'y' : ''}">En temps</button></div>`}
    <label class="champ"><span>${E.moi.coach && !aMoi() || E.moi.assistant ? 'Ta consigne' : 'Une note pour toi'}</span><textarea id="conseil" rows="2" maxlength="140" placeholder="Descends doucement, dos droit">${e.conseil || ''}</textarea></label>
    ${aMoi() || vue.pour ? '' : H`<div><p style="font-weight:600;margin-bottom:8px">Ta voix</p>${blocVoix(e.voix, 'exo')}</div>
    <div><p style="font-weight:600;margin-bottom:8px">Ta vidéo</p>${e.video ? H`<video src="${Api.videoUrl(e.video)}" muted loop playsinline controls style="width:100%;max-height:300px;border-radius:20px;background:#000;display:block"></video><button class="btn v" data-a="retirerVideo">Retirer la vidéo</button>` : H`<label class="btn s">${ico('camera')}<span id="avance">Filmer ou choisir</span><input type="file" id="video" accept="video/mp4,video/quicktime,video/webm" hidden></label><p class="doux" style="font-size:14px;margin-top:8px">10 à 20 secondes, 40 Mo au plus. Toute personne qui a l’adresse de la vidéo peut la voir.</p>`}</div>`}
    <button class="btn" data-a="fermer">C’est bon</button><button class="btn v d" data-a="retirerExo">Retirer l’exercice</button>`; };
actions.reglerExo = v => ouvrir({ nom: 'regler', i: +v });
const bornes = { series: [1, 10, () => 1], reps: [1, 100, () => 1], temps: [5, 3600, v => v >= 120 ? 60 : v >= 60 ? 15 : 5], repos: [0, 300, () => 15] };
actions.regler = (q, b) => { const sens = +b.dataset.w; modifier(d => { const e = exoRegle(d), [mi, ma, pas] = bornes[q === 'reps' && e.temps ? 'temps' : q], v = e[q]; e[q] = Math.min(ma, Math.max(mi, v + sens * pas(sens < 0 ? v - 1 : v))); }); dessinerFeuille(); };
actions.enTemps = v => { modifier(d => { const e = exoRegle(d); if (+v && !e.temps) { e.temps = true; e.reps = 30; } else if (!+v && e.temps) { delete e.temps; e.reps = 10; } }); dessinerFeuille(); };
actions.retirerExo = () => { modifier(d => { const x = seanceEditee(d).exos, v = x[feuille.i].video; x.splice(feuille.i, 1); return v ? [v] : []; }); fermer(); };
actions.retirerVideo = () => { modifier(d => { const e = exoRegle(d), v = e.video; delete e.video; return [v]; }); dessinerFeuille(); };
async function maVideo(f) {
  const z = () => $('#avance'); if (feuille) feuille.bloque = true; if (z()) z().textContent = 'Envoi…';
  const r = await Api.deposer(f, v => { if (z()) z().textContent = 'Envoi : ' + Math.round(v * 100) + '\u00a0%'; });
  if (feuille) feuille.bloque = false;
  if (probleme(r)) { if (z()) z().textContent = 'Filmer ou choisir'; return; }
  if (!feuille || feuille.nom !== 'regler') { await Api.appel('video_retirer', { nom: r.nom }); await Api.jeter(r.nom); return; }
  modifier(d => { exoRegle(d).video = r.nom; }); dessinerFeuille(); toast('Vidéo ajoutée. Pense à publier.');
}

/* ---------- enregistrer sa voix (30 secondes au plus) */
let micro = null;   // {rec, but, debut}
const blocVoix = (id, but) => micro && micro.but === but ? H`<button class="btn rec" data-a="finVoix">Arrêter <span id="dureeVoix">0:00</span></button>`
  : id ? H`<div class="carte"><button class="lec" data-a="ecouter" data-v="${id}" aria-label="Écouter">${LECTURE}</button><div><b>Message enregistré</b></div><button class="outil" data-a="retirerVoix" data-v="${but}" aria-label="Supprimer l’enregistrement">${ico('poubelle')}</button></div>`
  : H`<button class="btn s" data-a="debutVoix" data-v="${but}">${ico('micro')}Enregistrer un message</button>`;
const redessiner = () => feuille ? dessinerFeuille() : rendre();
actions.debutVoix = async but => {
  if (!navigator.mediaDevices || !window.MediaRecorder) return toast('Ce navigateur ne sait pas enregistrer la voix.');
  arreterSon(); let flux;
  try { flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { return toast('Autorise le micro pour enregistrer ta voix.'); }
  const type = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(flux, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 64000 }), bouts = [];
  micro = { rec, but, debut: Date.now() };
  micro.minuteur = setInterval(() => { const s = Math.floor((Date.now() - micro.debut) / 1000), z = $('#dureeVoix'); if (z) z.textContent = '0:' + String(s).padStart(2, '0'); if (s >= 30 || !z) finirVoix(); }, 250);
  rec.ondataavailable = e => { if (e.data.size) bouts.push(e.data); };
  rec.onstop = () => { flux.getTracks().forEach(t => t.stop()); micro && micro.fini && micro.fini(new Blob(bouts, { type: (rec.mimeType || type || 'audio/mp4').split(';')[0] })); };
  rec.start(); redessiner();
};
async function finirVoix() {
  const m = micro; if (!m || m.fini) return; clearInterval(m.minuteur);
  const b = await new Promise(f => { m.fini = f; m.rec.stop(); }); micro = null;
  const la = m.but === 'mot' ? vue.nom === 'programme' : feuille && feuille.nom === 'regler';
  if (!la) return;
  if (b.size < 1200) { redessiner(); return toast('L’enregistrement est trop court.'); }
  const son64 = await new Promise(f => { const l = new FileReader(); l.onload = () => f(String(l.result).split(',')[1]); l.readAsDataURL(b); });
  const r = await Api.appel('voix_garder', { type: b.type, son: son64 }, 60000);
  if (!probleme(r)) { sons[r.id] = URL.createObjectURL(b); modifier(d => { if (m.but === 'mot') d.voix = r.id; else exoRegle(d).voix = r.id; }); toast('C’est enregistré. Pense à publier.'); }
  redessiner();
}
actions.finVoix = finirVoix;
actions.retirerVoix = but => { arreterSon(); modifier(d => { if (but === 'mot') delete d.voix; else delete exoRegle(d).voix; }); redessiner(); };

document.addEventListener('input', e => {
  if (!E || !plan() || !plan().data) return;
  const v = e.target.value;
  if (e.target.id === 'motCoach') modifier(d => { d.mot = v; });
  if (e.target.id === 'titreProgramme') modifier(d => { d.titre = v; });
  if (e.target.id === 'titreSeance') modifier(d => { const x = seanceEditee(d); x.titre = v.trim(); delete x.auto; });
  if (e.target.id === 'conseil' && feuille) modifier(d => { const x = exoRegle(d); if (v.trim()) x.conseil = v.trim(); else delete x.conseil; });
});
document.addEventListener('change', e => {
  if (e.target.id === 'video' && e.target.files[0]) maVideo(e.target.files[0]);
  // le bouton d'envoi apparaît, une fois l'appui en cours terminé et si on n'écrit pas déjà dans un autre champ
  if (e.target.id === 'motCoach' && vue.nom === 'programme') { const v = vue; setTimeout(() => { if (vue === v && !feuille && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName)) rendre(); }, 350); }
});

demarrer();
