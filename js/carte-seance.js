/* Une séance finie dans le chat du groupe : une carte avec le mannequin, les muscles travaillés allumés, les gestes et un grand bravo (demande de HMG du 01/01/2027).
   La base donne les exercices et le nombre de séries (`f`), jamais un poids ni des répétitions. Le mannequin est celui de la personne qui regarde, comme pour les exercices :
   ni le corps en 3D ni la photo de l'autre ne sont ici. Sans `f` (séance effacée depuis), la carte se contente du titre. */
const DOS_ENTIER = ['Dorsaux', 'Haut du dos', 'Trapèzes', 'Lombaires'], BAS_ENTIER = ['Quadriceps', 'Ischios', 'Mollets', 'Fessiers'];
const exosCarte = m => (m.f && Array.isArray(m.f.d) ? m.f.d : []).filter(e => e && EXOS.par[e.k]).map(e => ({ k: e.k, s: Math.max(0, Math.min(99, Math.round(Number(e.s)) || 0)) }));
const cardio = e => EXOS.par[e.k].parts[0] === 'Cardio', enBasCarte = n => Object.entries(n).reduce((a, [g, x]) => a + ([...BAS_ENTIER, 'Adducteurs'].includes(g) ? x : -x), 0) > 0;
function musclesCarte(m) {   // ce que la séance a fait travailler ; sans le détail, ce que dit son titre
  const l = exosCarte(m); if (l.length) return travail([{ data: l }]).n;
  const t = sansAccent(m.t || ''), a = g => t.includes(sansAccent(g)), n = {};
  for (const g of Corps.GROUPES) if (a(g)) n[g] = 1;
  if (/\bdos\b/.test(t)) for (const g of DOS_ENTIER) n[g] = 1;
  if (/\bjambes\b/.test(t)) for (const g of BAS_ENTIER) n[g] = 1;
  if (/\bfessiers?\b/.test(t)) n.Fessiers = 1;
  return n;
}
function carteFinie(m, nom, moi) {
  const l = exosCarte(m), series = l.reduce((a, e) => a + e.s, 0), rang = m.f && Math.round(Number(m.f.n)) || 0, muscles = musclesCarte(m), montres = l.length > 5 ? 4 : 5;
  const c = cleMannequin(muscles), pret = mannequins.get(c);
  const chiffres = [[l.length, l.length > 1 ? 'exercices' : 'exercice'], [series, series > 1 ? 'séries' : 'série'], [rang > 1 ? rang + 'e' : '1re', 'de la semaine']].filter((x, i) => i < 2 ? x[0] : rang > 0);
  return H`<div class="cs"><button class="csVue" data-a="message" data-v="${m.id}" aria-label="${`Séance finie de ${nom} : ${m.t}. Voir le détail`}">
    <span class="${'csCorps' + (enBasCarte(muscles) ? ' bas' : '')}" data-corps="${c}">${pret ? H`<img src="${pret}" alt="">` : ''}</span>
    <span class="csTexte"><small class="csFini">${ico('coche')}Séance finie</small><b class="${(m.t || '').length > 30 ? 'long' : ''}">${m.t}</b>
    ${l.length ? H`<span class="csNb">${chiffres.map(x => H`<span><strong>${x[0]}</strong><small>${x[1]}</small></span>`)}</span>` : ''}</span>
    ${l.length ? H`<span class="csGestes">${[...l.filter(e => !cardio(e)), ...l.filter(cardio)].slice(0, montres).map(e => H`<span>${geste(e.k, true)}</span>`)}${l.length > montres ? H`<span class="csPlus">+${l.length - montres}</span>` : ''}</span>` : ''}
    ${m.x ? H`<q class="csMot">${m.x}</q>` : ''}</button>${boutonCoeur(m)}</div>`;
}
/* le détail, en touchant la carte */
const detailCarte = m => { const l = exosCarte(m); return l.length ? H`<div class="bloc">${l.map(e => H`<button class="ex" data-a="fiche" data-v="${e.k}"><span class="mini">${geste(e.k)}</span><div><b>${EXOS.par[e.k].nom}</b><small>${e.s ? pluriel(e.s, 'série') : 'Voir le geste'}</small></div>${ico('fleche')}</button>`)}</div>` : ''; };

/* ---------- les mannequins : une seule vue 3D cachée les dessine l'un après l'autre, puis s'arrête. Chaque image sert à toutes les cartes qui ont les mêmes muscles */
const mannequins = new Map(); let dessinEnCours = false, essaisCarte = 0;
function cleMannequin(n) {   // arrondi au quart : deux séances presque pareilles partagent la même image
  const fort = Math.max(1, ...Object.values(n)); return modele('squat') + Corps.GROUPES.map(g => n[g] ? Math.max(1, Math.round(4 * n[g] / fort)) : 0).join('');
}
async function dessinerCartes() {
  if (dessinEnCours || essaisCarte > 2) return; const reste = () => [...new Set([...document.querySelectorAll('#msgs [data-corps]')].reverse().map(x => x.dataset.corps))].filter(c => !mannequins.has(c));
  if (!reste().length) return; dessinEnCours = true;
  const cv = document.createElement('canvas'); cv.className = 'coulisse'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv); let corps = null;
  try {
    let c = reste()[0]; const m = c[0];
    corps = await avecLimite(Corps.monter(cv, { modele: m, immobile: true }), 9000); if (!corps) throw new Error('3D');
    while ((c = reste().find(x => x[0] === m))) {
      const f = [...c.slice(1)].map(Number), dos = Corps.GROUPES.reduce((a, g, i) => a + (AU_DOS.includes(g) ? f[i] : 0), 0) > f.reduce((a, x) => a + x, 0) / 2;
      corps.allumer(f.map(x => x ? .26 + .1 * x : 0));
      const vue = corps.photographier(400, 640, { angle: dos ? Math.PI + .42 : .42 }); if (!vue) throw new Error('3D');
      const z = document.createElement('canvas'); z.width = 400; z.height = 640; z.getContext('2d').drawImage(vue, 0, 0);
      mannequins.set(c, URL.createObjectURL(await enImage(z, 'image/webp')));
      for (const x of document.querySelectorAll(`#msgs [data-corps="${c}"]`)) { x.innerHTML = `<img class="neuve" src="${mannequins.get(c)}" alt="">`; }
    }
  } catch { essaisCarte++; if (navigator.onLine) for (const x of document.querySelectorAll('#msgs [data-corps]:empty')) x.innerHTML = `<img class="fixe" src="img/corps/corps-${x.dataset.corps[0]}.webp?v=1" alt="">`; }
  finally { if (corps) corps.arreter(); cv.remove(); dessinEnCours = false; }
}
