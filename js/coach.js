'use strict';
/* L'espace du responsable : le suivi du groupe, ce que lui seul voit (candidatures, alertes, santé de l'appli), puis le programme (deux semaines : celle en cours et la suivante).
   Les changements non publiés restent sur le téléphone, dans « brouillon », jusqu'à l'envoi, équipe par équipe.
   Un assistant coach écrit son programme avec les mêmes écrans, sans voix, sans vidéo ni exercice libre, et le responsable le lit avant tout le monde. */

/* ---------- le suivi */
const joursSans = s => ecart(s.derniere || s.arrive, aujourdhui());
ecrans.suivi = () => {
  const eleves = E.membres.filter(m => !m.coach), f = faites().filter(x => eleves.some(m => m.id === x.m)), venus = new Set(f.map(x => x.m));
  const parJour = [...Array(7)].map((_, i) => f.filter(x => x.j === plusJours(lundi(), i)).length), max = Math.max(2, ...parJour);
  const suivi = (E.suivi || []).filter(s => membre(s.id)),
    relancer = suivi.filter(s => joursSans(s) >= 5),
    z = E.bureau || {},
    aVoir = (z.evolutions || 0) + (z.programmes || 0) + (z.candidatures || 0)
      + (z.alertes || 0) + (z.pannes || 0);
  return cadre(H`<main class="page"><div class="tete"><h1>Bonjour ${E.moi.nom}</h1>${boutonProfil()}</div>
    <button class="${'carte' + (aVoir ? ' rep' : '')}" data-a="bureau">
      ${ico('insigne')}
      <div>
        <b>Ton espace privé</b>
        <small>${aVoir ? [
          z.programmes && pluriel(z.programmes, 'programme'),
          z.evolutions && pluriel(z.evolutions, 'photo'),
          z.candidatures && pluriel(z.candidatures, 'candidature'),
          z.alertes && pluriel(z.alertes, 'alerte'),
          z.pannes && pluriel(z.pannes, 'panne')
        ].filter(Boolean).join(', ')
          : 'Candidatures, alertes, santé de l’appli. Rien à signaler.'}</small>
      </div>
      ${ico('fleche')}
    </button>
    <button class="carte" data-a="equipes"><div><b>${E.equipe.nom}</b><small>${E.membres.length > 1 ? pluriel(eleves.length, 'membre') : 'Personne pour l’instant'}</small></div>${ailleurs() ? H`<span class="point">${ailleurs()}</span>` : ''}<span class="puce s">${autres().length ? 'Changer' : 'Autre groupe'}</span></button>
    ${eleves.length ? H`<div class="kpi"><div><b>${venus.size}/${eleves.length}</b><small>${venus.size > 1 ? 'déjà venus' : 'déjà venu'}<br>cette semaine</small></div><div class="bars" role="img" aria-label="${'Séances par jour, de lundi à dimanche : ' + parJour.join(', ')}">${parJour.map((n, i) => H`<span><i style="height:${Math.max(4, 58 * n / max)}px${n ? '' : ';background:var(--k3)'}"></i>${'LMMJVSD'[i]}</span>`)}</div></div>`
      : H`<div class="grande repos2"><h2>Ton groupe est prêt</h2><p>Il ne manque que les membres. Envoie ton lien, ils choisissent leur groupe en arrivant.</p><button class="btn" data-a="inviter">Inviter des gens</button></div>`}
    ${relancer.length ? H`<h2 class="sous">À relancer</h2>${relancer.map(s => H`<div class="carte">${av(membre(s.id))}<div><b>${membre(s.id).nom}</b><small>${s.derniere ? joursSans(s) + ' jours sans séance' : 'Pas encore commencé'}</small></div><button class="puce" data-a="prive" data-v="${s.id}">Écrire</button></div>`)}` : ''}
    ${eleves.length ? H`<h2 class="sous">Tout le groupe</h2><div>${eleves.map(m => { const s = suivi.find(x => x.id === m.id) || {}, n = f.filter(x => x.m === m.id).length; return H`<button class="ex" data-a="prive" data-v="${m.id}">${av(m)}<div><b>${m.nom}</b><small>${n ? pluriel(n, 'séance') + ' cette semaine' : 'Pas encore venu cette semaine'}${s.ressenti ? ', la dernière était ' + ['facile', 'bien', 'dure'][s.ressenti - 1] : ''}</small></div>${rond(n > 0)}</button>`; })}</div><button class="btn s" data-a="inviter">${ico('partage')}Inviter quelqu’un</button>` : ''}
    <div class="carte">${ico('calendrier')}<div><b>${semaineAutre() ? 'De nouvelles séances lundi' : 'La semaine prochaine, mêmes séances'}</b><small>${semaineAutre() ? 'Le groupe les voit déjà.' : 'Tu n’as rien à faire.'}</small></div><button class="puce s" data-a="semaineProchaine">Changer</button></div></main>`);
};
actions.semaineProchaine = () => { semaineEditee = plusJours(lundi(), 7); aller('programme'); };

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

      <p>${p.equipe} · ${moisPhoto(p)}</p>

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
  'Photo publiée.'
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

/* ---------- les programmes des assistants : le responsable lit tout, puis valide la version qu'il a lue */
let aLire = null;
actions.validerProgrammes = () => { aLire = null; aller('validerProgrammes'); };
apres.validerProgrammes = async () => { const r = await Api.appel('programmes_assistants'); if (vue.nom !== 'validerProgrammes' || probleme(r)) return; const neuf = JSON.stringify(r) !== JSON.stringify(aLire); aLire = r; if (neuf && !feuille) rendre(); };
ecrans.validerProgrammes = () => { const l = aLire;
  return H`<main class="page">${teteRetour('Programmes')}${!l ? H`<p class="vide">Chargement…</p>` : H`
    ${l.programmes.length ? l.programmes.map(p => H`<section class="aValider"><div class="carte mot">${av(p)}<div><b>${p.data.titre}</b><small>${p.neuf ? 'Proposé' : 'Nouvelle version'} par ${p.nom}, ${depuis(p.q)}. Pour l’objectif ${but(p).toLowerCase()}.</small></div></div>${p.data.mot ? H`<p class="cite">${p.data.mot}</p>` : ''}${seancesLues(p.data)}
      <div class="duo"><button class="btn" data-a="validerProg" data-v="${p.m}">Valider</button><button class="btn s" data-a="corrigerProg" data-v="${p.m}">À corriger</button></div></section>`)
      : H`<p class="doux">Rien à valider. Quand un assistant t’envoie un programme, tu le lis ici avant tout le monde.</p>`}
    ${l.enligne.length ? H`<h2 class="sous">En ligne</h2><div>${l.enligne.map(p => H`<div class="ex">${av(p)}<div><b>${p.titre}</b><small>${p.nom}, ${but(p).toLowerCase()}, ${p.suivis ? p.suivis + (p.suivis > 1 ? ' le suivent' : ' le suit') : 'personne ne le suit encore'}</small></div><button class="puce s" data-a="retirerProg" data-v="${p.m}">Retirer</button></div>`)}</div>` : ''}`}</main>`; };
const lu = m => aLire.programmes.find(p => p.m === m);
actions.validerProg = v => { const p = lu(v); question(`Valider « ${p.data.titre} » ?`, `Les membres de l’objectif ${but(p).toLowerCase()} le verront dans Séances et pourront le suivre.`, 'Valider', 'validerProgOui', v, 'b'); };
actions.validerProgOui = v => deciderProg(v, { choix: 'valider', version: lu(v).version }, 'C’est en ligne.');
actions.corrigerProg = v => ouvrir({ nom: 'corrigerProg', v });
feuilles.corrigerProg = f => H`<h2>Que faut-il corriger ?</h2><textarea id="motCorrection" rows="4" maxlength="300" aria-label="Ce qu’il faut corriger" placeholder="Deux séries suffisent pour débuter sur le squat."></textarea><button class="btn" data-a="corrigerProgOui" data-v="${f.v}">Envoyer à ${lu(f.v).nom}</button><button class="btn v" data-a="fermer">Annuler</button>`;
actions.corrigerProgOui = v => { const mot = $('#motCorrection').value.trim(); return mot ? deciderProg(v, { choix: 'corriger', version: lu(v).version, mot }, 'C’est envoyé.') : toast('Écris ce qu’il faut corriger.'); };
actions.retirerProg = v => question('Retirer ce programme ?', 'Les personnes qui le suivent reviennent au programme du groupe. L’assistant garde le sien et peut te le renvoyer.', 'Retirer', 'retirerProgOui', v);
actions.retirerProgOui = v => deciderProg(v, { choix: 'retirer' }, 'Il n’est plus en ligne.');
async function deciderProg(membre, a, dit) {
  const r = await Api.appel('programme_decider', { membre, ...a }); if (probleme(r) && !['change', 'inconnu'].includes(r.err)) return;
  if (r.moi) { poser(r); toast(dit); } aLire = null; fermer();
}

const SOURCES = { membre: 'Signalé', regle: 'Repéré automatiquement', ia: 'Repéré par l’IA' };
actions.bureau = () => aller('bureau');
apres.bureau = async () => { const r = await Api.appel('bureau'); if (probleme(r) || vue.nom !== 'bureau') return; const neuf = JSON.stringify(r) !== JSON.stringify(bureau); bureau = r; if (neuf && !feuille) rendre(); };
ecrans.bureau = () => {
  const b = bureau; if (!b) return H`<main class="page">${teteRetour('Ton espace privé')}<p class="vide">Chargement…</p></main>`;
  const z = b.sante, k = b.candidatures;
  return H`<main class="page">${teteRetour('Ton espace privé')}<p class="doux">Toi seul vois cette page.</p>
    <button class="${'carte' + (E.bureau?.programmes ? ' rep' : '')}" data-a="validerProgrammes">${ico('calendrier')}<div><b>Programmes des assistants</b><small>${E.bureau?.programmes ? pluriel(E.bureau.programmes, 'programme') + ' à valider' : 'Rien à valider'}</small></div>${ico('fleche')}</button>
    <button class="carte" data-a="validerEvo">
      ${ico('image')}
      <div>
        <b>Photos à valider</b>
        <small>${pluriel(E.bureau?.evolutions || 0, 'photo')} en attente</small>
      </div>
      ${ico('fleche')}
    </button>
    <h2 class="sous">Comportements à surveiller</h2>${b.alertes.length ? b.alertes.map(a => H`<div class="carte col danger"><div style="display:flex;gap:13px;align-items:center"><span class="${'grav g' + a.gravite}">${ico('alerte')}</span><div style="flex:1"><b>${a.motif}</b><small>${a.nom || 'Compte supprimé'}, ${depuis(a.q)}. ${SOURCES[a.source]}${a.par ? ' par ' + a.par : a.source === 'membre' ? ' par un membre' : ''}</small></div></div>${a.extrait ? H`<p class="cite">${a.extrait}</p>` : ''}
      <div class="duo">${a.fil ? H`<button class="btn s" data-a="prive" data-v="${a.fil}">Voir l’échange</button>` : a.m ? H`<button class="btn s" data-a="prive" data-v="${a.m}">Lui écrire</button>` : ''}<button class="btn s" data-a="classer" data-v="${a.id}">Rien de grave</button></div><div class="duo">${a.message ? H`<button class="btn v d" data-a="retirerMessage" data-v="${a.message}" data-w="${a.id}">Retirer le message</button>` : ''}${a.m ? H`<button class="btn v d" data-a="exclure" data-v="${a.m}" data-w="${a.nom}">Exclure</button>` : ''}</div></div>`) : H`<p class="doux">Rien de suspect.</p>`}
    <h2 class="sous">Candidatures</h2>${k.length ? k.map(c => H`<div class="carte col"><div style="display:flex;gap:13px;align-items:center">${av({ t: c.t, nom: c.nom })}<div style="flex:1"><b>${c.nom}, ${c.annees} ans de salle</b><small>${[c.salle, c.equipe].filter(Boolean).join(', ')}</small></div></div><p>${c.parcours}</p>
      ${c.demande ? H`<p class="doux">Tu as demandé : ${c.demande}</p>` : ''}${c.reponse ? H`<p><b>Sa réponse :</b> ${c.reponse}</p>` : ''}${c.preuve ? H`<button class="btn s" data-a="voirPreuve" data-v="${c.id}">Voir la photo</button>` : ''}
      ${c.etat === 'preuve' ? H`<p class="doux">En attente de sa preuve.</p>` : ''}<div class="duo"><button class="btn b" data-a="accepter" data-v="${c.id}" data-w="${c.nom}">Accepter</button><button class="btn s" data-a="demanderPreuve" data-v="${c.id}" data-w="${c.nom}">Demander une preuve</button></div><button class="btn v d" data-a="refuser" data-v="${c.id}" data-w="${c.nom}">Refuser</button></div>`) : H`<p class="doux">Aucune candidature à lire.</p>`}
    <h2 class="sous">Santé de l’appli</h2><div class="trois quatre">${[[z.membres, 'membres'], [z.actifs, 'actifs sur 24 h'], [z.messages, 'messages sur 24 h'], [z.seances, 'séances sur 24 h']].map(([n, t]) => H`<div><b>${n}</b><small>${t}</small></div>`)}</div>
    ${z.pannes.length ? H`<div class="carte col"><b>${pluriel(z.pannes.length, 'panne repérée', 'pannes repérées')}</b>${z.pannes.map(p => H`<small>${p.quoi} (${p.n} fois, ${depuis(p.q)})</small>`)}<button class="btn s" data-a="copierPannes">Copier pour Claude</button><button class="btn v" data-a="viderPannes">C’est réparé</button></div>` : H`<div class="carte"><div><b>Aucune panne</b><small>L’appli te prévient ici si un écran casse chez quelqu’un.</small></div>${rond(true)}</div>`}
    <p class="doux" style="font-size:15px">${z.ia ? 'L’IA lit chaque nouveau message. Le dernier : ' + depuis(z.ia) + '.' : 'L’IA n’a pas encore lu de message.'}</p>
    <h2 class="sous">Assistants coachs</h2>${b.assistants.length ? H`<div>${b.assistants.map(a => H`<div class="ex">${av({ t: a.t, nom: a.nom })}<div><b>${a.nom}</b><small>${a.ici ? 'En ligne' : a.equipe}, ${pluriel(a.reponses, 'réponse')}</small></div><button class="puce s" data-a="retirerAssistant" data-v="${a.m}" data-w="${a.nom}">Retirer</button></div>`)}</div>` : H`<p class="doux">Personne pour l’instant. On postule depuis son profil.</p>`}</main>`;
};
const suiteBureau = async (op, a, dit) => { const r = await Api.appel(op, a); if (probleme(r)) return; if (r.moi) poser(r); feuille = null; const v = $('.voile'); if (v) v.remove(); toast(dit); await apres.bureau(); };
actions.voirPreuve = async id => { const r = await Api.appel('preuve_voir', { id }); if (!probleme(r)) ouvrir({ nom: 'image', src: r.src }); };
actions.accepter = (v, b) => question('Accepter ' + b.dataset.w + ' ?', 'Le badge « Assistant coach » s’affiche dans le chat et le groupe est prévenu. Tu pourras le retirer quand tu veux.', 'Accepter', 'accepterOui', v, 'b');
actions.accepterOui = id => suiteBureau('decider', { id, choix: 'accepter' }, 'C’est fait. Le groupe est prévenu.');
actions.refuser = (v, b) => question('Refuser ' + b.dataset.w + ' ?', 'La personne reste membre et pourra refaire une candidature.', 'Refuser', 'refuserOui', v);
actions.refuserOui = id => suiteBureau('decider', { id, choix: 'refuser' }, 'C’est noté.');
actions.demanderPreuve = (v, b) => ouvrir({ nom: 'demanderPreuve', id: v, qui: b.dataset.w });
feuilles.demanderPreuve = f => H`<h2>Que demandes-tu à ${f.qui} ?</h2><textarea id="demandePreuve" rows="4" maxlength="400" aria-label="Ta demande">Peux-tu m’envoyer une photo qui montre ta régularité ? Par exemple ton abonnement ou d’anciennes séances, en cachant ton nom de famille et les numéros.</textarea><button class="btn" data-a="demanderPreuveOui" data-v="${f.id}">Envoyer</button><button class="btn v" data-a="fermer">Annuler</button>`;
actions.demanderPreuveOui = id => suiteBureau('decider', { id, choix: 'preuve', mot: $('#demandePreuve').value }, 'Demande envoyée.');
actions.classer = id => suiteBureau('classer', { id }, 'Classé.');
actions.retirerMessage = async (id, b) => { const alerte = b.dataset.w, r = await Api.appel('effacer', { id: +id }); if (!probleme(r)) await suiteBureau('classer', { id: alerte }, 'Message retiré.'); };
actions.exclure = (v, b) => question('Exclure ' + b.dataset.w + ' ?', 'Son compte, ses séances et ses messages seront effacés. Tu ne pourras pas revenir en arrière.', 'Exclure', 'exclureOui', v);
actions.exclureOui = membre => suiteBureau('retirer', { membre }, 'C’est fait.');
actions.retirerAssistant = (v, b) => question('Retirer ' + b.dataset.w + ' des assistants ?', 'La personne reste membre, sans le badge et sans accès aux questions des autres.', 'Retirer', 'retirerAssistantOui', v);
actions.retirerAssistantOui = membre => suiteBureau('assistant_retirer', { membre }, 'C’est fait.');
actions.copierPannes = () => copier(bureau.sante.pannes.map(p => `${p.quoi} (${p.n} fois, ${p.q})`).join('\n'), 'Copié. Colle-le dans ta discussion avec Claude.');
actions.viderPannes = () => suiteBureau('pannes_vider', {}, 'Liste vidée.');

/* ---------- plusieurs groupes, un par objectif */
const coupOeil = id => (E.autres || {})[id] || { venus: 0, nonlus: 0 };
const ailleurs = () => autres().reduce((n, e) => n + coupOeil(e.id).nonlus, 0);   // messages pas lus dans les autres groupes
actions.equipes = () => ouvrir({ nom: 'equipes' });
feuilles.equipes = () => H`<h2>${autres().length ? 'Tes groupes' : 'Un groupe par objectif'}</h2>${autres().length ? H`<div class="choix">${E.equipes.map(e => { const c = coupOeil(e.id), ici = e.id === E.equipe.id; return H`<button data-a="${ici ? 'fermer' : 'passer'}" data-v="${e.id}" class="${'rang ' + (ici ? 'y' : '')}" ${ici ? brut('aria-current="true"') : ''}><span><b>${e.nom}</b><small>${e.nom === but(e) ? '' : but(e) + '. '}${e.membres ? `${c.venus}/${e.membres} ${c.venus > 1 ? 'venus' : 'venu'} cette semaine` : 'Personne pour l’instant'}</small></span>${!ici && c.nonlus ? H`<span class="point">${c.nonlus}</span>` : ''}</button>`; })}</div>` : H`<p class="doux">Muscle, perte de gras, force : chaque groupe a son programme et son chat. Le même lien sert pour tous.</p>`}
  ${E.equipes && E.equipes.length < 6 ? H`<button class="btn ${autres().length ? 's' : ''}" data-a="equipeNeuve">${ico('plus')}Créer un autre groupe</button>` : ''}<button class="btn v" data-a="fermer">Fermer</button>`;
actions.passer = async v => { if (await autreEquipe('passer', { equipe: v })) aller('suivi', {}, true); };
actions.equipeNeuve = () => { porte = {}; aller('equipeNeuve'); };
ecrans.equipeNeuve = () => H`<main class="page">${teteRetour('Un autre groupe')}<p class="doux">Il a son programme et son chat. Un premier programme pour débutants est déjà prêt selon l’objectif.</p>${champsEquipe()}<div style="flex:1"></div><button class="btn" data-a="creerEquipe">Créer le groupe</button></main>`;
actions.creerEquipe = async () => {
  if (!equipeOk()) return;
  if (await autreEquipe('equipe_neuve', { equipe: $('#equipe').value, objectif: porte.objectif, programme: EXOS.depart(porte.objectif) })) { porte = {}; aller('suivi', {}, true); toast(`« ${E.equipe.nom} » est prêt.`); }
};

/* ---------- le programme */
let semaineEditee = null, recu = {};   // recu[semaine] = ce que la base connaît : {data, publie} ou {vide}
const MIEN = 'mien', tiroir = () => E.moi.coach ? E.equipe.id : E.moi.id;   // un assistant n'a qu'un programme, le même chaque semaine
const brouillons = () => Api.lire('brouillon', {})[tiroir()] || {};
const garderBrouillons = b => Api.garder('brouillon', { ...Api.lire('brouillon', {}), [tiroir()]: b });
const copie = x => JSON.parse(JSON.stringify(x));
const semaineVue = () => !E.moi.coach ? MIEN : semaineEditee && semaineEditee >= lundi() ? semaineEditee : lundi();
function plan() {   // ce qu'on voit à l'écran pour la semaine choisie
  const s = semaineVue(), b = brouillons()[s], r = recu[s];
  if (b) return { ...b, semaine: s, modifie: true, publie: !!(r ? r.publie : b.publie) };
  if (!r) return null;
  if (r.vide && s === lundi() && E.programme) return { semaine: s, data: E.programme.data, publie: false, suite: true };
  return r.vide ? { semaine: s, vide: true } : { semaine: s, data: r.data, publie: r.publie };
}
function noter(data, jetees = []) {
  const s = semaineVue(), b = brouillons(), p = plan();
  b[s] = { data, publie: p ? !!p.publie : false, jetees: [...(b[s] && b[s].jetees || []), ...jetees] };
  for (const k in b) if (k !== MIEN && k < lundi()) delete b[k];
  if (!garderBrouillons(b)) toast('Le téléphone n’a plus de place pour garder tes changements.');
}
const modifier = f => { const d = copie(plan().data), jetees = f(d) || []; noter(d, Array.isArray(jetees) ? jetees : []); };
ecrans.programme = () => {
  const s = semaineVue(), suivante = s !== lundi(), p = plan();
  return cadre(H`<main class="page"><div class="tete"><h1>Programme</h1>${boutonProfil()}</div>
    <div class="onglets"><button data-a="semaine" data-v="0" class="${suivante ? '' : 'y'}">Cette semaine</button><button data-a="semaine" data-v="1" class="${suivante ? 'y' : ''}">La prochaine</button></div>
    <p class="doux">Semaine du ${dateFr(s)}${p && p.data ? (p.modifie ? ', changements pas encore envoyés' : p.publie ? ', publiée' : p.suite ? ', la même que la semaine passée' : ', pas encore publiée') : ''}</p>
    ${!p ? H`<p class="vide">Chargement…</p>` : p.vide ? H`<div class="carte col"><h2>Rien de prêt pour l’instant</h2><p class="doux">Sans nouveau programme, le groupe refait la semaine en cours.</p><button class="btn b" data-a="reprendreSemaine">Partir de cette semaine</button><button class="btn s" data-a="semaineVide">Partir d’une page vide</button></div>`
      : H`${p.data.seances.map((x, i) => H`<button class="affiche" data-a="editer" data-v="${x.id}"><span class="scenette">${rangee(x)}<span class="num">${i + 1}</span></span><span class="ligne"><span><b>${x.titre || 'Sans titre'}</b>${infos(x)}</span><span class="puce s">${ico('crayon')}Modifier</span></span></button>`)}
      ${p.data.seances.length < 7 ? H`<button class="btn s" data-a="ajouterSeance">${ico('plus')}Ajouter une séance</button>` : ''}
      <label class="champ" style="margin-top:8px"><span>Ton mot pour le groupe</span><textarea id="motCoach" rows="3" maxlength="300" placeholder="Ce qu’on travaille cette semaine">${p.data.mot || ''}</textarea></label>${blocVoix(p.data.voix, 'mot')}
      <div style="flex:1"></div>${p.modifie || !p.publie && !p.suite ? H`<button class="btn b" data-a="publier">${p.publie ? 'Envoyer les changements' : 'Publier pour le groupe'}</button>` : ''}${p.modifie && !p.publie ? H`<button class="btn s" data-a="garderProgramme">Garder sans publier</button>` : ''}${p.modifie ? H`<button class="btn v" data-a="annulerBrouillon">Annuler mes changements</button>` : ''}`}</main>`);
};
apres.programme = async () => {
  const s = semaineVue(); if (recu[s]) return;
  const r = await Api.appel('programme', { semaine: s });
  if (r.err) { const v = $('.vide'); if (v && vue.nom === 'programme') v.textContent = erreurs[r.err] || erreurs.reseau; return; }
  recu[s] = r; if (vue.nom === 'programme' && !feuille && !/TEXTAREA/.test((document.activeElement || {}).tagName)) rendre();
};
actions.semaine = v => { arreterSon(); semaineEditee = +v ? plusJours(lundi(), 7) : lundi(); rendre(); };
actions.reprendreSemaine = () => { const d = copie((E.programme || { data: EXOS.depart(E.equipe.objectif) }).data); d.mot = ''; delete d.voix; noter(d); rendre(); };
actions.semaineVide = () => { noter({ mot: '', seances: [neuveSeance()] }); rendre(); };
const neuveSeance = () => ({ id: 's' + Math.random().toString(36).slice(2, 10), titre: '', exos: [] });
actions.ajouterSeance = () => { const s = neuveSeance(); modifier(d => { d.seances.push(s); }); aller('editer', { id: s.id }); };
actions.annulerBrouillon = () => question('Annuler tes changements ?', 'Le programme redevient comme avant.', 'Annuler mes changements', 'annulerOui');
actions.annulerOui = () => { const b = brouillons(); delete b[semaineVue()]; garderBrouillons(b); fermer(); };
function incomplet(d) {   // dit ce qui manque, et ouvre la séance concernée
  const vide = d.seances.find(x => !x.titre.trim() || !x.exos.length);
  if (!d.seances.length) toast('Ajoute au moins une séance.');
  else if (vide) { toast(vide.titre.trim() ? `« ${vide.titre} » n’a aucun exercice.` : 'Une séance n’a pas de titre.'); aller('editer', { id: vide.id }); }
  return !d.seances.length || !!vide;
}
async function envoyerProgramme(publier) {
  const p = plan(), s = semaineVue(); if (incomplet(p.data)) return;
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

/* ---------- le programme d'un assistant coach */
const SEANCES_MAX = 3;   // deux ou trois séances par semaine pour débuter, comme le programme du groupe
actions.monProgramme = () => aller('monProgramme');
apres.monProgramme = async () => { const r = await Api.appel('mon_programme'); if (vue.nom !== 'monProgramme' || probleme(r)) return; const neuf = JSON.stringify(r) !== JSON.stringify(recu[MIEN]); recu[MIEN] = r; if (neuf && !feuille && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName)) rendre(); };
ecrans.monProgramme = () => { const p = plan(), z = recu[MIEN] || {}, n = (E.monprogramme || {}).suivis, objectif = but(E.equipe).toLowerCase();
  if (!p) return H`<main class="page">${teteRetour('Mon programme')}<p class="vide">Chargement…</p></main>`;
  if (p.vide) return H`<main class="page">${teteRetour('Mon programme')}<div class="affiche"><span class="scenette">${rangee({ exos: imagesDe(E.equipe) })}</span></div><h2>Fais suivre tes séances aux débutants</h2><p class="doux">Prépare une à trois séances pour l’objectif ${objectif}. Le responsable les lit, et dès qu’il valide, les membres du même objectif peuvent les suivre.</p><div style="flex:1"></div><button class="btn" data-a="partirPret">Partir d’un programme prêt</button><button class="btn s" data-a="partirVide">Partir d’une page vide</button></main>`;
  const d = p.data, envoyer = p.modifie || z.retour;
  return H`<main class="page">${teteRetour('Mon programme')}
    ${z.retour ? H`<div class="carte rep">${ico('crayon')}<div><b>Le responsable te répond</b><small>${z.retour}</small></div></div>` : ''}
    ${z.attente ? H`<div class="carte">${ico('horloge')}<div><b>Envoyé au responsable</b><small>Tu verras sa réponse ici.${z.publie ? ' En attendant, ta version d’avant reste en ligne.' : ''}</small></div></div>` : z.publie ? H`<div class="carte">${rond(true)}<div><b>En ligne</b><small>${n ? n + (n > 1 ? ' personnes le suivent.' : ' personne le suit.') : 'Personne ne le suit encore.'}</small></div></div>` : ''}
    <label class="champ"><span>Son nom</span><input type="text" id="titreProgramme" maxlength="40" value="${d.titre || ''}" placeholder="${{ muscle: 'Muscle en douceur', gras: 'Bouger sans se presser', force: 'Mes premiers kilos' }[E.equipe.objectif] || 'Mon programme'}" autocomplete="off"></label>
    <p class="doux">Pour l’objectif ${objectif}. Touche une séance pour la changer.</p>
    ${d.seances.map((x, i) => H`<button class="affiche petite" data-a="editer" data-v="${x.id}"><span class="scenette">${rangee(x, 1)}</span><span class="ligne"><span><small>Séance ${i + 1}</small><b>${x.titre || 'Sans titre'}</b>${infos(x)}</span>${ico('crayon')}</span></button>`)}
    ${d.seances.length < SEANCES_MAX ? H`<button class="btn s" data-a="ajouterSeance">${ico('plus')}Ajouter une séance</button>` : ''}
    <label class="champ"><span>Ton mot pour ceux qui le suivent</span><textarea id="motCoach" rows="3" maxlength="300" placeholder="Pour qui c’est, et comment bien commencer">${d.mot || ''}</textarea></label>
    <div style="flex:1"></div>${envoyer ? H`<button class="btn" data-a="envoyerMien">Envoyer au responsable</button>` : ''}${p.modifie ? H`<button class="btn v" data-a="annulerBrouillon">Annuler mes changements</button>` : z.data ? H`<button class="btn v d" data-a="retirerMien">Supprimer mon programme</button>` : ''}</main>`; };
actions.partirPret = () => { noter({ titre: '', mot: '', seances: EXOS.depart(E.equipe.objectif).seances.map(s => ({ ...s, id: neuveSeance().id })) }); rendre(); };
actions.partirVide = () => { noter({ titre: '', mot: '', seances: [neuveSeance()] }); rendre(); };
actions.envoyerMien = async () => {
  const { data } = plan(); if (!(data.titre || '').trim()) { toast(erreurs.titre); return $('#titreProgramme').focus(); } if (incomplet(data)) return;
  const r = await Api.appel('programme_proposer', { data }); if (probleme(r)) return;
  garderBrouillons({}); recu[MIEN] = { data, attente: true, publie: !!(recu[MIEN] || {}).publie, retour: null }; relecture++; poser(r); rendre(); toast('C’est parti. Le responsable va le lire.');
};
actions.retirerMien = () => question('Supprimer ton programme ?', 'Les personnes qui le suivent reviennent au programme du groupe.', 'Supprimer', 'retirerMienOui');
actions.retirerMienOui = async () => { const r = await Api.appel('programme_retirer'); if (probleme(r)) return; recu[MIEN] = { vide: true }; relecture++; poser(r); fermer(); toast('C’est supprimé.'); };

/* ---------- une séance du programme */
const seanceEditee = d => d.seances.find(s => s.id === vue.id);
ecrans.editer = () => {
  const p = plan(), s = p && p.data && seanceEditee(p.data); if (!s) return H`<main class="page">${teteRetour('Séance')}<p class="vide">Cette séance n’existe plus.</p></main>`;
  return H`<main class="page">${teteRetour('Modifier la séance')}<label class="champ"><span>Titre</span><input type="text" id="titreSeance" maxlength="60" value="${s.titre}" placeholder="Jambes et dos" autocomplete="off"></label>
    ${s.exos.length ? H`<p class="doux">${pluriel(s.exos.length, 'exercice')}, environ ${Seance.minutes(s)} minutes. Touche un exercice pour le régler.</p>` : H`<p class="vide">Ajoute le premier exercice.</p>`}
    <div>${s.exos.map((e, i) => H`<div class="ex"><button data-a="reglerExo" data-v="${i}" style="display:flex;gap:13px;align-items:center;flex:1"><span class="mini">${geste(e.k)}</span><span style="flex:1"><b>${e.nom}</b><small>${quoiFaire(e)}, repos ${temps(e.repos)}${e.voix ? ', ta voix' : ''}${e.video ? ', ta vidéo' : ''}</small></span></button><button class="outil" data-a="monterExo" data-v="${i}" aria-label="${'Monter ' + e.nom}" ${i ? '' : brut('disabled')}>${ico('haut')}</button></div>`)}</div>
    ${s.exos.length < 15 ? H`<button class="btn s" data-a="choisirExo">${ico('plus')}Ajouter un exercice</button>` : ''}<div style="flex:1"></div>
    <button class="btn" data-a="retour">C’est bon</button>${p.data.seances.length > 1 ? H`<button class="btn v d" data-a="supprimerSeance">Supprimer la séance</button>` : ''}</main>`;
};
actions.editer = v => aller('editer', { id: v });
actions.monterExo = v => { modifier(d => { const x = seanceEditee(d).exos, i = +v; [x[i - 1], x[i]] = [x[i], x[i - 1]]; }); rendre(); };
actions.supprimerSeance = () => question('Supprimer la séance ?', 'Elle ne sera plus dans le programme.', 'Supprimer', 'supprimerSeanceOui');
actions.supprimerSeanceOui = () => { const id = vue.id; let v = []; modifier(d => { v = d.seances.find(s => s.id === id).exos.map(e => e.video).filter(Boolean); d.seances = d.seances.filter(s => s.id !== id); return v; }); feuille = null; retour(); };
actions.choisirExo = () => ouvrir({ nom: 'choisir' });
feuilles.choisir = () => { const zones = [...new Set(EXOS.liste.map(e => e.zone))];
  return H`<h2>Ajouter un exercice</h2>${zones.map(z => H`<p class="sous">${z}</p><div>${EXOS.liste.filter(e => e.zone === z).map(e => H`<button class="ex" data-a="ajouterExo" data-v="${e.k}"><span class="mini">${geste(e.k)}</span><div><b>${e.nom}</b><small>${e.mat}</small></div>${ico('plus')}</button>`)}</div>`)}
    ${E.moi.coach ? H`<p class="sous">Il n’est pas dans la liste ?</p><input type="text" id="exoLibre" maxlength="60" placeholder="Nom de l’exercice" aria-label="Nom de l’exercice" autocomplete="off"><button class="btn s" data-a="ajouterLibre">Ajouter le mien</button>` : ''}<button class="btn v" data-a="fermer">Fermer</button>`; };
function poserExo(e) { let i; modifier(d => { const x = seanceEditee(d).exos; x.push(e); i = x.length - 1; }); feuille = null; rendre(); ouvrir({ nom: 'regler', i }); }
actions.ajouterExo = k => { const e = EXOS.par[k]; poserExo(EXOS.neuf(k, 3, e.temps ? (e.zone === 'Échauffement' ? 300 : 30) : 10, e.zone === 'Échauffement' ? 0 : 60)); };
actions.ajouterLibre = () => { const nom = $('#exoLibre').value.trim(); if (!nom) return toast('Écris le nom de l’exercice.'); poserExo({ k: 'x' + Math.random().toString(36).slice(2, 10), nom, series: 3, reps: 10, repos: 60 }); };

/* ---------- régler un exercice */
const exoRegle = d => seanceEditee(d).exos[feuille.i];
const reglage = (q, titre, val) => H`<div class="pas"><button data-a="regler" data-v="${q}" data-w="-1" aria-label="${titre + ' : moins'}">${ico('moins')}</button><div><b>${val}</b><small>${titre}</small></div><button data-a="regler" data-v="${q}" data-w="1" aria-label="${titre + ' : plus'}">${ico('plus')}</button></div>`;
feuilles.regler = () => { const e = exoRegle(plan().data), connu = !!EXOS.par[e.k];
  return H`<h2>${e.nom}</h2>${reglage('series', 'séries', e.series)}${reglage('reps', e.temps ? 'durée' : 'répétitions', e.temps ? temps(e.reps) : e.reps)}${reglage('repos', 'repos', temps(e.repos))}
    ${connu ? '' : H`<div class="onglets"><button data-a="enTemps" data-v="0" class="${e.temps ? '' : 'y'}">En répétitions</button><button data-a="enTemps" data-v="1" class="${e.temps ? 'y' : ''}">En temps</button></div>`}
    <label class="champ"><span>Ta consigne</span><textarea id="conseil" rows="2" maxlength="140" placeholder="Descends doucement, dos droit">${e.conseil || ''}</textarea></label>
    ${!E.moi.coach ? '' : H`<div><p style="font-weight:600;margin-bottom:8px">Ta voix</p>${blocVoix(e.voix, 'exo')}</div>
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
  if (!E || !aideur()) return;
  const v = e.target.value;
  if (e.target.id === 'motCoach') modifier(d => { d.mot = v; });
  if (e.target.id === 'titreProgramme') modifier(d => { d.titre = v; });
  if (e.target.id === 'titreSeance') modifier(d => { seanceEditee(d).titre = v.trim(); });
  if (e.target.id === 'conseil' && feuille) modifier(d => { const x = exoRegle(d); if (v.trim()) x.conseil = v.trim(); else delete x.conseil; });
});
document.addEventListener('change', e => {
  if (e.target.id === 'video' && e.target.files[0]) maVideo(e.target.files[0]);
  // le bouton d'envoi apparaît, une fois l'appui en cours terminé et si on n'écrit pas déjà dans un autre champ
  if (['motCoach', 'titreProgramme'].includes(e.target.id)) { const v = vue; setTimeout(() => { if (vue === v && !feuille && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName)) rendre(); }, 350); }
});

demarrer();
