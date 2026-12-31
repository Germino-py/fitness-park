'use strict';
/* Copier une séance : un appui long dessus, un clic droit, ou le bouton en haut de la séance (demande de HMG du 31/12/2026).
   Chacun la copie dans ses propres séances. Le responsable peut aussi la mettre dans le programme de n'importe quel groupe.
   La copie est à part : la changer ne change pas l'originale. */
const toutesLes = d => [...d.seances, ...Object.keys(d.courtes || {}).flatMap(n => Seance.version(d, n))];
// les séances que l'écran montre
const seancesIci = () => { const p = vue.nom === 'programmeDe' ? programmeLu && programmeLu.data : vue.nom === 'carnetDe' ? carnetLu() && carnetLu().data
  : ['programme', 'carnet', 'editer', 'relire'].includes(vue.nom) ? plan() && plan().data : vue.nom === 'seance' && seanceNommee(vue.id) ? { seances: [seanceNommee(vue.id)] } : programme(); return p ? toutesLes(p) : []; };
// celle sous le doigt : une carte, un titre de programme lu, ou la grande carte de l'accueil
const seanceTouchee = c => { const g = c.closest('.grande'), z = c.closest('[data-a=seance],[data-a=editer],.lue') || g && g.querySelector('[data-a=seance]'); if (!z) return null;
  const id = z.dataset.v || z.dataset.s, s = seancesIci().find(x => x.id === id && x.exos.length); return s ? () => copierCelle(s) : null; };
// ses notes à lui (ses poids, par exemple) ne partent pas dans le programme d'un groupe
const aLui = () => E.moi.coach && (aMoi() || !!E.perso && ['seances', 'accueil', 'seance'].includes(vue.nom));
const copierCelle = s => ouvrir({ nom: 'copier', s: copie(s), aLui: aLui() });
actions.copier = id => { const s = seancesIci().find(x => x.id === id && x.exos.length); if (s) copierCelle(s); else toast('Cette séance est vide.'); };
const boutonCopier = s => H`<button class="rb" data-a="copier" data-v="${s.id}" aria-label="Copier cette séance">${ico('copier')}</button>`;
feuilles.copier = f => H`<h2>Copier cette séance</h2><div class="affiche petite"><span class="scenette">${rangee(f.s, 1)}</span><span class="ligne"><span><b>${titreDe(f.s)}</b>${infos(f.s)}</span></span></div>
  ${E.moi.coach ? H`<div class="choix">${[['moi', ico('crayon'), 'Mes séances', 'Personne d’autre ne les voit.'], ...E.equipes.map(e => [e.id, vignetteBut(e), e.nom, 'Le programme du groupe'])].map(([v, i, t, p]) => H`<button class="rang" data-a="copierDans" data-v="${v}">${v === 'moi' ? H`<span class="mini">${i}</span>` : i}<span><b>${t}</b><small>${p}</small></span></button>`)}</div>`
    : H`<p class="doux">${E.moi.assistant ? 'Elle s’ajoute à ton carnet. Tu peux ensuite la changer.' : 'Elle s’ajoute à tes séances. Tu peux la changer, puis demander l’avis d’un mentor pour la suivre.'}</p><button class="btn" data-a="copierDans" data-v="moi">${E.moi.assistant ? 'Copier dans mon carnet' : 'Copier dans mes séances'}</button>`}<button class="btn v" data-a="fermer">Annuler</button>`;
// une copie propre : un autre nom dans la base, sans voix ni vidéo, qui restent dans leur groupe
const doubleDe = (s, sansNotes) => ({ ...neuveSeance(), titre: titreDe(s), ...(s.auto ? { auto: true } : {}), exos: copie(s.exos).map(({ voix, video, conseil, ...e }) => conseil && !sansNotes ? { ...e, conseil } : e) });
actions.copierDans = v => { const { s, aLui } = feuille; return v === 'moi' ? copierChezMoi(doubleDe(s)) : copierDansGroupe(v, doubleDe(s, aLui)); };
const placePour = d => { if (d.seances.length < SEANCES_MAX) return true; toast('Sept séances au plus. Supprimes-en une avant de copier.'); return false; };
async function copierChezMoi(s) {
  if (E.carnet && !recu[MIEN]) { const r = await Api.appel('carnet'); if (probleme(r)) return; recu[MIEN] = r; }   // sans l'avoir lu, la copie remplacerait tout le reste
  if (perime(brouillonCarnet())) jeterBrouillon(MIEN);
  feuille = null; if (vue.nom === 'carnet') rendre(); else aller('carnet');
  const p = plan(), d = p && p.data ? copie(p.data) : { titre: '', mot: '', seances: [] }; d.seances = d.seances.filter(x => x.exos.length); if (!placePour(d)) return;
  d.seances.push(s); noter(d); rendre(); montrerCopie(s); toast('Copiée. Touche-la pour la changer.');
}
async function copierDansGroupe(id, s) {
  if (id !== E.equipe.id && !await autreEquipe('passer', { equipe: id })) return;
  if (vue.nom !== 'programme' || id !== E.equipe.id) semaineEditee = null;
  joursVus = null; feuille = null; if (vue.nom === 'programme') rendre(); else aller('programme');
  const q = semaineVue(); if (!recu[q]) { const r = await Api.appel('programme', { semaine: q }); if (probleme(r)) return; recu[q] = r; }
  const p = plan(), d = p && p.data ? copie(p.data) : { mot: '', seances: [] }; if (!placePour(d)) return;
  d.seances.push(s); noter(d); rendre(); montrerCopie(s); toast(`Copiée dans « ${E.equipe.nom} ». Envoie les changements pour que le groupe la voie.`);
}
const montrerCopie = s => { const z = $(`[data-a=editer][data-v="${s.id}"]`); if (z) z.scrollIntoView({ block: 'center' }); };
