'use strict';
/* L'espace du coach : le suivi de l'équipe, puis le programme (deux semaines : celle en cours et la suivante).
   Les changements non publiés restent sur le téléphone, dans « brouillon », jusqu'à l'envoi, équipe par équipe. */

/* ---------- le suivi */
const joursSans = s => ecart(s.derniere || s.arrive, aujourdhui());
ecrans.suivi = () => {
  const eleves = E.membres.filter(m => !m.coach), f = faites().filter(x => eleves.some(m => m.id === x.m)), venus = new Set(f.map(x => x.m));
  const parJour = [...Array(7)].map((_, i) => f.filter(x => x.j === plusJours(lundi(), i)).length), max = Math.max(2, ...parJour);
  const suivi = (E.suivi || []).filter(s => membre(s.id)), relancer = suivi.filter(s => joursSans(s) >= 5), questions = (E.questions || []).filter(q => membre(q.m));
  return cadre(H`<main class="page"><div class="tete"><h1>Bonjour ${E.moi.nom}</h1>${boutonProfil()}</div>
    <button class="carte" data-a="equipes"><div><b>${E.equipe.nom}</b><small>${but(E.equipe)}</small></div>${ailleurs() ? H`<span class="point">${ailleurs()}</span>` : ''}<span class="puce s">${autres().length ? 'Changer' : 'Autre équipe'}</span></button>
    ${eleves.length ? H`<div class="kpi"><div><b>${venus.size}/${eleves.length}</b><small>${venus.size > 1 ? 'déjà venus' : 'déjà venu'}<br>cette semaine</small></div><div class="bars" role="img" aria-label="${'Séances par jour, de lundi à dimanche : ' + parJour.join(', ')}">${parJour.map((n, i) => H`<span><i style="height:${Math.max(4, 58 * n / max)}px${n ? '' : ';background:var(--k3)'}"></i>${'LMMJVSD'[i]}</span>`)}</div></div>`
      : H`<div class="grande"><img src="img/duo.jpg" alt=""><h2>Ton équipe est prête</h2><p>Il ne manque que les membres. Envoie-leur ton lien, ils entrent en deux touches.</p><button class="btn" data-a="inviter">Inviter mon équipe</button></div>`}
    ${relancer.length ? H`<h2 class="sous">À relancer</h2>${relancer.map(s => H`<div class="carte">${av(membre(s.id))}<div><b>${membre(s.id).nom}</b><small>${s.derniere ? joursSans(s) + ' jours sans séance' : 'Pas encore commencé'}</small></div><button class="puce" data-a="prive" data-v="${s.id}">Écrire</button></div>`)}` : ''}
    ${questions.length ? H`<h2 class="sous">${questions.length > 1 ? 'Questions' : 'Question'}</h2>${questions.map(q => H`<button class="carte" data-a="prive" data-v="${q.m}">${av(membre(q.m))}<div><b>${membre(q.m).nom}</b><small>« ${q.texte.length > 120 ? q.texte.slice(0, 118) + '…' : q.texte} »</small></div>${ico('fleche')}</button>`)}` : ''}
    ${eleves.length ? H`<h2 class="sous">Toute l’équipe</h2><div>${eleves.map(m => { const s = suivi.find(x => x.id === m.id) || {}, n = f.filter(x => x.m === m.id).length; return H`<button class="ex" data-a="prive" data-v="${m.id}">${av(m)}<div><b>${m.nom}</b><small>${n ? pluriel(n, 'séance') + ' cette semaine' : 'Pas encore venu cette semaine'}${s.ressenti ? ', la dernière était ' + ['facile', 'bien', 'dure'][s.ressenti - 1] : ''}</small></div>${rond(n > 0)}</button>`; })}</div><button class="btn s" data-a="inviter">${ico('partage')}Inviter quelqu’un</button>` : ''}
    ${E.prochain && E.prochain.semaine > lundi() ? H`<div class="carte"><div><b>La semaine prochaine est prête</b><small>L’équipe la voit déjà.</small></div>${rond(true)}</div>` : H`<button class="btn b" data-a="semaineProchaine">Préparer la semaine prochaine</button>`}</main>`);
};
actions.semaineProchaine = () => { semaineEditee = plusJours(lundi(), 7); aller('programme'); };

/* ---------- plusieurs équipes, une par objectif */
const coupOeil = id => (E.autres || {})[id] || { venus: 0, nonlus: 0 };
const ailleurs = () => autres().reduce((n, e) => n + coupOeil(e.id).nonlus, 0);   // messages pas lus dans les autres équipes
actions.equipes = () => ouvrir({ nom: 'equipes' });
feuilles.equipes = () => H`<h2>${autres().length ? 'Tes équipes' : 'Une équipe par objectif'}</h2>${autres().length ? H`<div class="choix">${E.equipes.map(e => { const c = coupOeil(e.id), ici = e.id === E.equipe.id; return H`<button data-a="${ici ? 'fermer' : 'passer'}" data-v="${e.id}" class="${'rang ' + (ici ? 'y' : '')}" ${ici ? brut('aria-current="true"') : ''}><span><b>${e.nom}</b><small>${but(e)}. ${e.membres ? `${c.venus}/${e.membres} ${c.venus > 1 ? 'venus' : 'venu'} cette semaine` : 'Personne pour l’instant'}</small></span>${!ici && c.nonlus ? H`<span class="point">${c.nonlus}</span>` : ''}</button>`; })}</div>` : H`<p class="doux">Jambes et fessiers, haut du corps, tout le corps : chaque équipe a son programme et son chat. Tes amis gardent le même lien et choisissent leur équipe en arrivant.</p>`}
  ${E.equipes && E.equipes.length < 6 ? H`<button class="btn ${autres().length ? 's' : ''}" data-a="equipeNeuve">${ico('plus')}Créer une autre équipe</button>` : ''}<button class="btn v" data-a="fermer">Fermer</button>`;
actions.passer = async v => { if (await autreEquipe('passer', { equipe: v })) aller('suivi', {}, true); };
actions.equipeNeuve = () => { porte = {}; aller('equipeNeuve'); };
ecrans.equipeNeuve = () => H`<main class="page">${teteRetour('Une autre équipe')}<p class="doux">Elle a son programme et son chat. Un premier programme pour débutants est déjà prêt selon l’objectif.</p>${champsEquipe()}<div style="flex:1"></div><button class="btn" data-a="creerEquipe">Créer l’équipe</button></main>`;
actions.creerEquipe = async () => {
  if (!equipeOk()) return;
  if (await autreEquipe('equipe_neuve', { equipe: $('#equipe').value, objectif: porte.objectif, programme: EXOS.depart(porte.objectif) })) { porte = {}; aller('suivi', {}, true); toast(`« ${E.equipe.nom} » est prête.`); }
};

/* ---------- le programme */
let semaineEditee = null, recu = {};   // recu[semaine] = ce que la base connaît : {data, publie} ou {vide}
const brouillons = () => Api.lire('brouillon', {})[E.equipe.id] || {};
const garderBrouillons = b => Api.garder('brouillon', { ...Api.lire('brouillon', {}), [E.equipe.id]: b });
const copie = x => JSON.parse(JSON.stringify(x));
const semaineVue = () => semaineEditee && semaineEditee >= lundi() ? semaineEditee : lundi();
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
  for (const k in b) if (k < lundi()) delete b[k];
  if (!garderBrouillons(b)) toast('Le téléphone n’a plus de place pour garder tes changements.');
}
const modifier = f => { const d = copie(plan().data), jetees = f(d) || []; noter(d, Array.isArray(jetees) ? jetees : []); };
ecrans.programme = () => {
  const s = semaineVue(), suivante = s !== lundi(), p = plan();
  return cadre(H`<main class="page"><div class="tete"><h1>Programme</h1>${boutonProfil()}</div>
    <div class="onglets"><button data-a="semaine" data-v="0" class="${suivante ? '' : 'y'}">Cette semaine</button><button data-a="semaine" data-v="1" class="${suivante ? 'y' : ''}">La prochaine</button></div>
    <p class="doux">Semaine du ${dateFr(s)}${p && p.data ? (p.modifie ? ', changements pas encore envoyés' : p.publie ? ', publiée' : p.suite ? ', la même que la semaine passée' : ', pas encore publiée') : ''}</p>
    ${!p ? H`<p class="vide">Chargement…</p>` : p.vide ? H`<div class="carte col"><h2>Rien de prêt pour l’instant</h2><p class="doux">Sans nouveau programme, l’équipe refait la semaine en cours.</p><button class="btn b" data-a="reprendreSemaine">Partir de cette semaine</button><button class="btn s" data-a="semaineVide">Partir d’une page vide</button></div>`
      : H`${p.data.seances.map((x, i) => H`<button class="carte" data-a="editer" data-v="${x.id}"><div><b style="font-size:19px">${x.titre || 'Sans titre'}</b><small>${x.exos.length ? x.exos.map(e => e.nom).join(', ') : 'Aucun exercice'}</small></div>${ico('fleche')}</button>`)}
      ${p.data.seances.length < 7 ? H`<button class="btn s" data-a="ajouterSeance">${ico('plus')}Ajouter une séance</button>` : ''}
      <label class="champ" style="margin-top:8px"><span>Ton mot pour l’équipe</span><textarea id="motCoach" rows="3" maxlength="300" placeholder="Ce qu’on travaille cette semaine">${p.data.mot || ''}</textarea></label>${blocVoix(p.data.voix, 'mot')}
      <div style="flex:1"></div>${p.modifie || !p.publie && !p.suite ? H`<button class="btn b" data-a="publier">${p.publie ? 'Envoyer les changements' : 'Publier pour l’équipe'}</button>` : ''}${p.modifie && !p.publie ? H`<button class="btn s" data-a="garderProgramme">Garder sans publier</button>` : ''}${p.modifie ? H`<button class="btn v" data-a="annulerBrouillon">Annuler mes changements</button>` : ''}`}</main>`);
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
async function envoyerProgramme(publier) {
  const p = plan(), s = semaineVue(), vide = p.data.seances.find(x => !x.titre.trim() || !x.exos.length);
  if (!p.data.seances.length) return toast('Ajoute au moins une séance.');
  if (vide) { toast(vide.titre.trim() ? `« ${vide.titre} » n’a aucun exercice.` : 'Une séance n’a pas de titre.'); return aller('editer', { id: vide.id }); }
  const jetees = (brouillons()[s] || {}).jetees || [], r = await Api.appel('programmer', { semaine: s, data: p.data, publier });
  if (probleme(r)) return;
  const b = brouillons(); delete b[s]; garderBrouillons(b); recu[s] = { semaine: s, data: p.data, publie: publier || p.publie }; poser(r); rendre();
  toast(publier ? (p.publie ? 'L’équipe voit tes changements.' : 'C’est publié. L’équipe est prévenue dans le chat.') : 'C’est gardé. L’équipe ne le voit pas encore.');
  // les vidéos remplacées partent si plus aucun programme ne s'en sert
  const encore = JSON.stringify([E.programme, E.prochain, b, recu]);
  for (const v of new Set(jetees)) if (!encore.includes(v) && !(await Api.appel('video_retirer', { nom: v })).err) await Api.jeter(v);
}
actions.publier = () => envoyerProgramme(true);
actions.garderProgramme = () => envoyerProgramme(false);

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
actions.supprimerSeance = () => question('Supprimer la séance ?', 'Elle sera retirée du programme quand tu publieras.', 'Supprimer', 'supprimerSeanceOui');
actions.supprimerSeanceOui = () => { const id = vue.id; let v = []; modifier(d => { v = d.seances.find(s => s.id === id).exos.map(e => e.video).filter(Boolean); d.seances = d.seances.filter(s => s.id !== id); return v; }); feuille = null; retour(); };
actions.choisirExo = () => ouvrir({ nom: 'choisir' });
feuilles.choisir = () => { const zones = [...new Set(EXOS.liste.map(e => e.zone))];
  return H`<h2>Ajouter un exercice</h2>${zones.map(z => H`<p class="sous">${z}</p><div>${EXOS.liste.filter(e => e.zone === z).map(e => H`<button class="ex" data-a="ajouterExo" data-v="${e.k}"><span class="mini">${geste(e.k)}</span><div><b>${e.nom}</b><small>${e.mat}</small></div>${ico('plus')}</button>`)}</div>`)}
    <p class="sous">Il n’est pas dans la liste ?</p><input type="text" id="exoLibre" maxlength="60" placeholder="Nom de l’exercice" aria-label="Nom de l’exercice" autocomplete="off"><button class="btn s" data-a="ajouterLibre">Ajouter le mien</button><button class="btn v" data-a="fermer">Fermer</button>`; };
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
    <div><p style="font-weight:600;margin-bottom:8px">Ta voix</p>${blocVoix(e.voix, 'exo')}</div>
    <div><p style="font-weight:600;margin-bottom:8px">Ta vidéo</p>${e.video ? H`<video src="${Api.videoUrl(e.video)}" muted loop playsinline controls style="width:100%;max-height:300px;border-radius:20px;background:#000;display:block"></video><button class="btn v" data-a="retirerVideo">Retirer la vidéo</button>` : H`<label class="btn s">${ico('camera')}<span id="avance">Filmer ou choisir</span><input type="file" id="video" accept="video/mp4,video/quicktime,video/webm" hidden></label><p class="doux" style="font-size:14px;margin-top:8px">10 à 20 secondes, 40 Mo au plus. Toute personne qui a l’adresse de la vidéo peut la voir.</p>`}</div>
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
  if (!E || !E.moi.coach) return;
  const v = e.target.value;
  if (e.target.id === 'motCoach') modifier(d => { d.mot = v; });
  if (e.target.id === 'titreSeance') modifier(d => { seanceEditee(d).titre = v.trim(); });
  if (e.target.id === 'conseil' && feuille) modifier(d => { const x = exoRegle(d); if (v.trim()) x.conseil = v.trim(); else delete x.conseil; });
});
document.addEventListener('change', e => {
  if (e.target.id === 'video' && e.target.files[0]) maVideo(e.target.files[0]);
  if (e.target.id === 'motCoach') rendre();   // le bouton Publier apparaît
});

demarrer();
