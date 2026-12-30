'use strict';
/* Choisir son mentor dans Aide (demande de HMG du 30/12/2026) : la question part à tous, ou à une seule personne.
   Alors elle et le responsable la lisent, pas les autres mentors : la base s'en charge (hmg.aide dans serveur/hmg.sql).
   Jamais en tête à tête. Le choix reste sur ce téléphone, sans rien dire de pourquoi on l'a fait, et se change à chaque question. */
const pourQui = () => Api.lire('pourQui'), unMentor = () => pourQui() ? pourQui().nom : 'un mentor', pourLui = () => pourQui() ? { pour: pourQui().id } : {};
const quiLit = () => pourQui().coach ? 'Seul le responsable lira ta question.' : `Seuls ${pourQui().nom} et le responsable liront ta question.`;
const aQui = () => { const p = pourQui(); return H`<button class="aqui" id="aqui" data-a="pourQui"><span>À</span>${p ? av(p) : ico('gens')}<b>${p ? p.nom : 'Tous les mentors'}</b><em>Changer</em></button>`; };
// la personne choisie n'aide plus : on revient à tous, et ce qui était écrit reste écrit
function oublierQui() { Api.garder('pourQui', null); const z = $('.chat #aqui'), q = $('#quilit'); if (z) z.outerHTML = aQui().s; if (q) q.innerHTML = H`${presence()}<br>Ton groupe ne voit pas cette discussion.`.s; }

actions.pourQui = () => {
  const vient = feuille, t = $('#maQuestion'); if (vient && t) vient.texte = t.value;
  ouvrir({ nom: 'pourQui', vient }); const f = feuille;
  Api.appel('assistants').then(r => { if (feuille !== f) return; if (r.err) { f.panne = erreurs[r.err] || erreurs.reseau; return dessinerFeuille(); } f.liste = r.assistants; dessinerFeuille(); });   // sans attendre : « Tous les mentors » se touche tout de suite
};
feuilles.pourQui = f => { const p = pourQui(), ligne = (id, dessin, nom, info) => H`<button role="radio" aria-checked="${String((p ? p.id : '') === id)}" class="${'rang' + ((p ? p.id : '') === id ? ' y' : '')}" data-a="choisirQui" data-v="${id}">${dessin}<span><b>${nom}</b><small>${info}</small></span></button>`;
  return H`<h2>À qui poser ta question ?</h2><div class="choix assistants" role="radiogroup" aria-label="À qui poser ta question">${ligne('', H`<span class="av tous">${ico('gens')}</span>`, 'Tous les mentors', 'La réponse la plus rapide')}${(f.liste || []).map(z => ligne(z.id, av(z), z.nom, presente(z)))}</div>
  ${f.liste ? '' : H`<p class="vide">${f.panne || 'Chargement…'}</p>`}<p class="doux petit">Si tu choisis une personne, seuls elle et le responsable liront ta question.</p><button class="btn v" data-a="retourQui">Fermer</button>`; };
actions.retourQui = () => { const { vient } = feuille; if (vient) ouvrir(vient); else fermer(); };
actions.choisirQui = id => { const z = (feuille.liste || []).find(x => x.id === id); Api.garder('pourQui', z ? { id: z.id, nom: z.nom, t: z.t, coach: z.coach } : null); actions.retourQui(); };

/* dans la discussion : à qui chaque question est posée, et quoi faire quand la réponse tarde */
const nomChoisi = id => (fil.choisis || {})[id], cestMoi = id => id === E.moi.id || E.moi.coach && nomChoisi(id) === E.moi.nom;   // le responsable a une ligne par groupe
const pourBulle = m => m.p && m.m === filCle() ? ', pour ' + (cestMoi(m.p) ? 'toi' : nomChoisi(m.p) || 'une personne partie') : '';
const ATTENTE = 6 * 36e5;
function suiteQui() {
  const m = (fil.liste || []).at(-1); if (!m || !m.p || m.m !== filCle()) return '';
  if (m.m !== E.moi.id) return H`<p class="note">${cestMoi(m.p) ? E.moi.coach ? 'Cette question est pour toi. Aucun mentor ne la lit.' : 'Cette question est pour toi. À part toi, seul le responsable la lit.' : 'Les autres mentors ne lisent pas cette question.'}</p>`;
  const nom = nomChoisi(m.p); if (nom && Date.now() - new Date(m.q) < ATTENTE) return '';
  return H`<div class="carte relance"><div><b>${nom ? nom + ' n’a pas encore répondu' : 'Cette personne ne répond plus'}</b><small>Les autres mentors peuvent t’aider. Ils liront ta question.</small></div><button class="puce" data-a="ouvrirATous">Demander à tous</button></div>`;
}
actions.ouvrirATous = async () => { const r = await Api.appel('aide_ouvrir'); if (probleme(r)) return; oublierQui(); await chargerFil(); toast('C’est envoyé à tous les mentors.'); };
