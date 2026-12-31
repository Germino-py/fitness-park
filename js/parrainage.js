/* Qui fait venir ses amis (demande de HMG du 31/12/2026) : à cinq amis, le responsable offre un cadeau. Lui seul voit cette page.
   Rien n'est annoncé pour l'instant, parce que l'appli est encore gratuite : aucun écran des membres ni des mentors n'en parle.
   Un ami compte après six jours d'entraînement sur trois semaines, comptés par la base (hmg.amis), pas par le téléphone. Et c'est le responsable qui donne : il vérifie qu'il connaît les prénoms. */
const AMIS = 5, JOURS_AMI = 6, SEMAINES_AMI = 3;
let parrains = null;
const duParrain = id => (parrains || []).find(x => x.id === id);
const pointsAmis = p => H`<span class="amis" role="img" aria-label="${Math.min(AMIS, p.n) + ' sur ' + AMIS}">${Array.from({ length: AMIS }, (_, i) => H`<i class="${i < p.n ? 'la' : ''}"></i>`)}</span>`;
const enRoute = p => p.amis.length - p.n;
const ditParrain = p => p.cadeau ? 'Cadeau donné ' + depuis(p.cadeau) : p.n >= AMIS ? 'Cadeau à donner' : [p.n && pluriel(p.n, 'ami compte', 'amis comptent'), enRoute(p) && enRoute(p) + '\u00a0en\u00a0route'].filter(Boolean).join(', ');
// des amis entrés le même jour : souvent une vraie bande, parfois une seule personne avec plusieurs comptes
const memeJour = p => { const n = {}; for (const a of p.amis) { const j = entreLe(a); n[j] = (n[j] || 0) + 1; } return Math.max(...Object.values(n)); };

actions.parrainages = () => aller('parrainages');
apres.parrainages = async () => { if (feuille) return; const r = await Api.appel('parrainages'); if (vue.nom !== 'parrainages') return; if (r.err) { const v = $('.parrains .vide'); if (!parrains && v) v.textContent = erreurs[r.err] || erreurs.reseau; return; } recevoirParrains(r); };
function recevoirParrains(r) {
  const neuf = JSON.stringify(r.parrains) !== JSON.stringify(parrains); parrains = r.parrains;
  if (E.bureau) E.bureau.cadeaux = parrains.filter(p => p.n >= AMIS && !p.cadeau).length; if (neuf && !feuille && vue.nom === 'parrainages') rendre();
}
ecrans.parrainages = () => H`<main class="page parrains">${teteRetour('Parrainages')}<p class="doux">Toi seul vois cette page. Rien n’est annoncé aux membres.</p>
  ${!parrains ? H`<p class="vide">Chargement…</p>` : parrains.length ? H`<div>${parrains.map(p => H`<button class="ex" data-a="voirParrain" data-v="${p.id}">${av(p)}<div><b>${p.nom} ${badge(p)}</b><small class="${p.n >= AMIS && !p.cadeau ? 'pret' : ''}">${ditParrain(p)}</small></div>${pointsAmis(p)}</button>`)}</div>` : H`<div class="grande repos2"><h2>Personne pour l’instant</h2><p>Dès qu’un membre fait venir un ami, tu le vois ici.</p></div>`}
  <div class="carte col"><b>Quand un ami compte</b><p class="doux">Il s’est entraîné ${JOURS_AMI} jours différents, sur ${SEMAINES_AMI} semaines. Un compte créé juste pour gagner ne compte donc pas. À ${AMIS} amis, tu peux offrir ton cadeau.</p></div></main>`;
actions.voirParrain = id => ouvrir({ nom: 'parrain', id });
feuilles.parrain = f => { const p = duParrain(f.id), n = memeJour(p);
  return H`<div class="identite">${av(p)}<h2>${p.nom} ${badge(p)}<small>${Math.min(AMIS, p.n)} sur ${AMIS}</small></h2><button class="outil" data-a="fermer" aria-label="Fermer">${ico('fermer')}</button></div>
    <div class="parrains">${p.amis.map(a => H`<div class="ex">${av(a)}<div><b>${a.nom}</b><small>${a.ok ? `${a.jours} jours d’entraînement, sur ${a.semaines} semaines` : `${Math.min(JOURS_AMI, a.jours)} jour${a.jours > 1 ? 's' : ''} sur ${JOURS_AMI}, ${Math.min(SEMAINES_AMI, a.semaines)} semaine${a.semaines > 1 ? 's' : ''} sur ${SEMAINES_AMI}`}</small><small>Entrée ${ditEntree(a)}</small></div>${rond(a.ok)}</div>`)}</div>
    ${n > 2 && !p.cadeau ? H`<p class="cite">${n} comptes sont entrés le même jour. Vérifie que ce sont bien des personnes différentes.</p>` : ''}
    ${p.cadeau ? H`<p class="doux">Tu as donné son cadeau à ${p.nom}, ${depuis(p.cadeau)}.</p><button class="btn v" data-a="cadeau" data-v="${p.id}" data-w="non">Je ne l’ai pas encore donné</button>`
      : p.n >= AMIS ? H`<button class="btn" data-a="cadeau" data-v="${p.id}" data-w="oui">J’ai donné le cadeau</button>` : ''}`; };
actions.cadeau = async (id, b) => { const donne = b.dataset.w === 'oui', p = duParrain(id), r = await Api.appel('cadeau', { membre: id, donne }); if (probleme(r)) return; fermer(); recevoirParrains(r); toast(donne ? `C’est noté pour ${p.nom}.` : 'C’est annulé.'); };
