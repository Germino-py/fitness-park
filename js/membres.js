'use strict';
/* Tous les membres de l'appli, tous groupes confondus, avec leur date d'entrée. Le responsable seul : la base refuse cette liste à tout autre compte.
   Les derniers entrés s'affichent dès l'ouverture, dans Suivi : le groupe ouvert peut être vide alors que les autres ne le sont pas (HMG, 28/12/2026).
   La recherche et les filtres se font sur le téléphone. Ses deux profils d'essai et lui-même ne sont pas dans la liste. */
let registre = null;   // {membres: [{id, nom, t, p, equipe, a, q (entrée), vu, n (séances), j (dernière séance), s (en silence jusque-là), par}], essais}
const SANS_TRI = { q: '', etat: '', equipe: '', entree: '', ordre: 'recent' };
let tri = { ...SANS_TRI };
const entreLe = m => iso(new Date(m.q)), ilYa = d => ecart(d, aujourdhui());
const sansAccent = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const nomGroupe = id => ((E.equipes || []).find(e => e.id === id) || E.equipe).nom;
// un Mentor HMG n'est pas un membre à relancer : la même règle que dans le suivi
const ETATS = {
  '': ['Tous', () => true, ''],
  actifs: ['Actifs', m => ilYa(iso(new Date(m.vu))) < 7, 'Ils ont ouvert l’appli dans les 7 derniers jours.'],
  relancer: ['À relancer', m => !m.a && ilYa(m.j || entreLe(m)) >= 5, 'Aucune séance depuis 5 jours ou plus.'],
  jamais: ['Sans séance', m => !m.n, 'Ils n’ont pas encore fait leur première séance.'],
  assistants: ['Mentors', m => m.a, 'Ils ont le badge « Mentor HMG ».'],
};
const ORDRES = {
  recent: ['Les plus récents', (a, b) => b.q.localeCompare(a.q)],
  ancien: ['Les plus anciens', (a, b) => a.q.localeCompare(b.q)],
  visite: ['Dernière visite', (a, b) => b.vu.localeCompare(a.vu)],
  nom: ['Par prénom', (a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' })],
};
const moisAnnee = d => { const t = dateFr(d, { month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1); };
const ENTREES = { 0: 'Aujourd’hui', 6: '7 derniers jours', 29: '30 derniers jours' };   // sinon un mois, « 2026-12 »
const entreeOk = m => !tri.entree || (tri.entree.includes('-') ? entreLe(m).startsWith(tri.entree) : ilYa(entreLe(m)) <= +tri.entree);
const moisConnus = () => [...new Set(registre.membres.map(m => entreLe(m).slice(0, 7)))].sort().reverse();
// ceux que les filtres gardent ; sans l'état, pour compter ce que chaque état donnerait
const gardes = etat => { const mots = sansAccent(tri.q).split(/\s+/).filter(Boolean);
  return registre.membres.filter(m => ETATS[etat][1](m) && (!tri.equipe || m.equipe === tri.equipe) && entreeOk(m) && mots.every(x => sansAccent(m.nom).includes(x))); };
const annee = d => d.slice(0, 4) === aujourdhui().slice(0, 4) ? {} : { year: 'numeric' };
const ditEntree = m => { const d = entreLe(m), n = ilYa(d); return n < 1 ? 'aujourd’hui à ' + heure(m.q) : n === 1 ? 'hier à ' + heure(m.q) : 'le ' + dateFr(d, { day: 'numeric', month: 'long', ...annee(d) }); };
const ditVisite = m => { const d = iso(new Date(m.vu)), n = ilYa(d); return Date.now() - new Date(m.vu) < 3e5 ? 'en ligne' : 'visite ' + (n < 2 ? depuis(m.vu) : n < 7 ? `il y a ${n}\u00a0jours` : 'le ' + dateFr(d, { day: 'numeric', month: 'long', ...annee(d) })); };
const periode = m => { const d = entreLe(m), n = ilYa(d); return n < 1 ? 'Aujourd’hui' : n === 1 ? 'Hier' : n < 7 ? 'Ces 7 derniers jours' : d.slice(0, 7) === aujourdhui().slice(0, 7) ? 'Plus tôt en ' + dateFr(d, { month: 'long' }) : moisAnnee(d); };

actions.membres = () => { tri = { ...SANS_TRI }; aller('membres'); };
const DERNIERS = 5;
function derniersMembres() {
  const n = (E.bureau || {}).membres, l = registre ? registre.membres.slice(0, DERNIERS) : [];
  if (!n && !l.length) return n === 0 ? '' : H`<button class="carte" data-a="membres">${ico('gens')}<div><b>Tous les membres</b><small>Leur date d’entrée, avec des filtres</small></div>${ico('fleche')}</button>`;
  return H`<section class="membres"><div class="tetiere"><h2 class="sous">Tous les membres <small>${registre ? registre.membres.length : n}</small></h2><button data-a="membres">Tout voir</button></div>${l.length ? l.map(ligneMembre) : H`<p class="vide">Chargement…</p>`}</section>`;
}
let registreLe = 0;   // Suivi se redessine souvent : on ne relit la liste qu'une fois par minute, ou quand le compte a changé
apres.suivi = async () => {
  if (registre && Date.now() - registreLe < 6e4 && registre.membres.length === (E.bureau || {}).membres) return;
  if (Date.now() - registreLe < 5e3) return; registreLe = Date.now();
  const r = await Api.appel('membres'); if (r.err) { registreLe = 0; const v = $('.membres .vide'); if (vue.nom === 'suivi' && v) v.textContent = erreurs[r.err] || erreurs.reseau; return; }
  const neuf = JSON.stringify(r) !== JSON.stringify(registre); registre = r; if (neuf && vue.nom === 'suivi' && !feuille) rendre();
};
const menuTri = (cle, dit, l) => H`<label class="${'menu' + (tri[cle] && tri[cle] !== SANS_TRI[cle] ? ' y' : '')}"><select data-tri="${cle}" aria-label="${dit}">${l.map(([v, t]) => H`<option value="${v}" ${v === tri[cle] ? brut('selected') : ''}>${t}</option>`)}</select>${ico('fleche')}</label>`;
function filtresMembres() {
  return H`<div class="filtres" role="group" aria-label="Où en sont les membres">${Object.entries(ETATS).map(([k, [t]]) => H`<button data-a="triEtat" data-v="${k}" class="${tri.etat === k ? 'y' : ''}" aria-pressed="${String(tri.etat === k)}">${t} <i>${gardes(k).length}</i></button>`)}</div>
    <div class="filtres" role="group" aria-label="Date d’entrée et groupe">${menuTri('entree', 'Date d’entrée', [['', 'Toutes les dates'], ...Object.entries(ENTREES), ...moisConnus().map(x => [x, moisAnnee(x + '-01')])])}${(E.equipes || []).length > 1 ? menuTri('equipe', 'Groupe', [['', 'Tous les groupes'], ...E.equipes.map(e => [e.id, e.nom])]) : ''}</div>`;
}
const ligneMembre = m => H`<button class="ex" data-a="voirMembre" data-v="${m.id}">${av(m)}<div><b>${m.nom} ${badge(m)}</b><small class="entre">Entrée ${ditEntree(m)}</small><small>${nomGroupe(m.equipe)}, ${enSilence(m.s) ? 'en silence' : ditVisite(m)}</small></div>${ico('fleche')}</button>`;
const filtre = () => !!(tri.q.trim() || tri.etat || tri.equipe || tri.entree);
const compteMembres = () => { const n = registre.membres.length; return typo(filtre() ? `${gardes(tri.etat).length} sur ${pluriel(n, 'membre')}` : pluriel(n, 'membre')); };
function listeMembres() {
  const l = gardes(tri.etat).sort(ORDRES[tri.ordre][1]), parDate = tri.ordre === 'recent' || tri.ordre === 'ancien'; let p = '';
  if (!registre.membres.length) return H`<div class="grande repos2"><h2>Personne pour l’instant</h2><p>Envoie ton lien. Chaque personne qui entre apparaîtra ici, avec sa date.</p><button class="btn" data-a="inviter">Inviter des gens</button></div>`;
  return H`${tri.etat ? H`<p class="doux dit">${ETATS[tri.etat][2]}</p>` : ''}
    ${l.length ? l.map(m => { const t = parDate && periode(m) !== p ? p = periode(m) : ''; return H`${t ? H`<h2 class="sous">${t}</h2>` : ''}${ligneMembre(m)}`; }) : H`<p class="vide">Aucun membre avec ces filtres.</p>`}
    ${filtre() ? H`<button class="btn s" data-a="triVide">Enlever les filtres</button>` : ''}
    <p class="doux petit">Toi seul vois cette liste.${registre.essais ? registre.essais > 1 ? ` Tes ${registre.essais} profils d’essai ne sont pas comptés.` : ' Ton profil d’essai n’est pas compté.' : ''}</p>`;
}
ecrans.membres = () => H`<main class="page choisir membres"><div class="chercher">${teteRetour('Membres')}${registre && registre.membres.length ? H`<label class="cherche">${ico('loupe')}<input type="search" id="chercheMembre" maxlength="20" value="${tri.q}" placeholder="Chercher un prénom" aria-label="Chercher un prénom" autocomplete="off" autocorrect="off" enterkeyhint="search"></label><div id="filtresMembres">${filtresMembres()}</div>` : ''}</div>
  ${registre && registre.membres.length ? H`<div class="compteur"><p class="doux" role="status">${compteMembres()}</p>${menuTri('ordre', 'Ranger', Object.entries(ORDRES).map(([v, [t]]) => [v, t]))}</div>` : ''}
  <div id="listeMembres">${registre ? listeMembres() : H`<p class="vide">Chargement…</p>`}</div></main>`;
apres.membres = async () => {
  if (vue.y) { $('.page').scrollTop = vue.y; delete vue.y; }   // on revient d'une discussion : la liste reprend où elle était
  if (feuille) return;
  const r = await Api.appel('membres'); if (vue.nom !== 'membres') return;
  if (r.err) { const v = $('#listeMembres .vide'); if (!registre && v) v.textContent = erreurs[r.err] || erreurs.reseau; return; }
  const neuf = JSON.stringify(r) !== JSON.stringify(registre), vide = !registre || !registre.membres.length; registre = r; if (!neuf || feuille) return;
  const moisNeuf = !vide && [...document.querySelectorAll('[data-tri=entree] option')].filter(o => o.value.includes('-')).length !== moisConnus().length;
  if (vide || !r.membres.length || moisNeuf && !/INPUT|SELECT/.test((document.activeElement || {}).tagName)) rendre(); else majMembres();
};
// seule la liste se redessine : le clavier reste ouvert pendant qu'on cherche, et un menu qu'on vient de toucher n'est pas remplacé sous le doigt
function majMembres(haut) {
  for (const b of document.querySelectorAll('[data-a=triEtat]')) { const y = tri.etat === b.dataset.v; b.className = y ? 'y' : ''; b.setAttribute('aria-pressed', String(y)); b.querySelector('i').textContent = gardes(b.dataset.v).length; }
  for (const s of document.querySelectorAll('[data-tri]')) { s.value = tri[s.dataset.tri]; s.parentNode.classList.toggle('y', tri[s.dataset.tri] !== SANS_TRI[s.dataset.tri]); }
  $('.membres [role=status]').textContent = compteMembres(); $('#listeMembres').innerHTML = listeMembres().s; if (haut) $('.page').scrollTop = 0;
}
actions.triEtat = (v, b) => { tri.etat = tri.etat === v ? '' : v; majMembres(true); b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: fige ? 'auto' : 'smooth' }); };
actions.triVide = () => { tri = { ...SANS_TRI, ordre: tri.ordre }; $('#chercheMembre').value = ''; majMembres(true); };
document.addEventListener('input', e => { if (e.target.id === 'chercheMembre') { tri.q = e.target.value; majMembres(true); } });
document.addEventListener('change', e => { const cle = e.target.dataset && e.target.dataset.tri; if (!cle) return; tri[cle] = e.target.value; majMembres(true); });

const duRegistre = id => registre && registre.membres.find(m => m.id === id);
actions.voirMembre = id => ouvrir({ nom: 'membre', id });
feuilles.membre = f => { const m = duRegistre(f.id), d = entreLe(m);
  return H`<div class="identite">${av(m)}<h2>${m.nom} ${badge(m)}<small>${nomGroupe(m.equipe)}</small></h2><button class="outil" data-a="fermer" aria-label="Fermer">${ico('fermer')}</button></div>
    <dl class="faits">${[['Date d’entrée', `${dateFr(d, { day: 'numeric', month: 'long', year: 'numeric' })} à ${heure(m.q)}`], m.par != null && ['Invitation', m.par ? 'De ' + m.par : 'De toi'], ['Dernière visite', ditVisite(m).replace(/^visite /, '')],
      ['Séances faites', m.n], m.j && ['Dernière séance', ilYa(m.j) < 1 ? 'aujourd’hui' : ilYa(m.j) === 1 ? 'hier' : dateFr(m.j, { day: 'numeric', month: 'long', ...annee(m.j) })]].filter(Boolean).map(([k, v]) => H`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>
    <button class="btn s" data-a="parcoursDe" data-v="${m.id}">Voir son parcours</button>
    ${enSilence(m.s) ? H`<p class="cite">${m.nom} ne peut pas écrire au groupe ${jusqua(m.s)}.</p>` : ''}
    <button class="btn" data-a="ecrireMembre" data-v="${m.id}">Écrire à ${m.nom}</button>
    <button class="btn s" data-a="${enSilence(m.s) ? 'silenceOui' : 'silence'}" data-v="${m.id}" data-w="0">${enSilence(m.s) ? 'Lui rendre la parole' : 'Mettre en silence'}</button><button class="btn v d" data-a="exclure" data-v="${m.id}">Exclure de l’appli</button>`; };
/* Gérer quelqu'un (demande de HMG du 28/12/2026) : depuis sa fiche, un de ses messages, le groupe ou une alerte. Les durées du silence sont celles de Discord. */
actions.gerer = async id => {
  if (!duRegistre(id)) { const r = await Api.appel('membres'); if (probleme(r)) return; registre = r; registreLe = Date.now(); }
  if (duRegistre(id)) ouvrir({ nom: 'membre', id }); else toast('C’est un de tes profils d’essai, ou un compte déjà supprimé.');
};
const SILENCES = { 1: '1 heure', 24: '1 jour', 168: '1 semaine' };
actions.silence = id => ouvrir({ nom: 'silence', id });
feuilles.silence = f => { const { nom } = duRegistre(f.id);
  return H`<h2>Mettre ${nom} en silence</h2><p class="doux">${nom} ne pourra plus écrire au groupe ni dire bravo, et verra jusqu’à quand. Ses séances continuent, et ses questions dans Aide aussi. Les autres ne voient rien.</p>
    <div class="choix">${Object.entries(SILENCES).map(([h, t]) => H`<button data-a="silenceOui" data-v="${f.id}" data-w="${h}"><b>${t}</b></button>`)}</div><button class="btn v" data-a="gerer" data-v="${f.id}">Annuler</button>`; };
actions.silenceOui = async (id, b) => {
  const m = duRegistre(id), r = await Api.appel('silence', { membre: id, heures: +b.dataset.w }); if (probleme(r)) return;
  m.s = r.silence; fermer(); toast(m.s ? `${m.nom} est en silence ${jusqua(m.s)}.` : `${m.nom} peut de nouveau écrire.`);
};
actions.exclure = id => { const { nom } = duRegistre(id); question('Exclure ' + nom + ' ?', 'Son compte, ses séances et ses messages seront effacés. Tu ne pourras pas revenir en arrière. Son lien a déjà servi : pour revenir, il lui faudrait une nouvelle invitation, ou ton lien public s’il est ouvert.', 'Exclure', 'exclureOui', id); };
actions.exclureOui = async id => {
  const { nom } = duRegistre(id), r = await Api.appel('retirer', { membre: id }); if (probleme(r)) return;
  registre.membres = registre.membres.filter(m => m.id !== id); poser(r); if (vue.fil === id) aller('suivi', {}, true); else fermer();
  toast(`${nom} n’est plus dans l’appli.`); if (lireFil()) chargerFil(); if (vue.nom === 'bureau') await apres.bureau();
};
actions.ecrireMembre = id => { const p = $('.page'); feuille = null; if (vue.nom === 'membres') history.replaceState({ vue: { nom: 'membres', y: p ? p.scrollTop : 0 } }, '', location.pathname); aller('aide', { fil: id }); };
