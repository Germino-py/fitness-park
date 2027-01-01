'use strict';
// La fiche, l'exercice et la récupération utilisent les mêmes mouvements que l'application.
const directLogo = () => H`<svg class="directLogo" viewBox="222 282 810 690" aria-hidden="true"><path d="${moitie}"/><path transform="rotate(180 627 627)" d="${moitie}"/></svg>`;
const directEclairage = () => avatarNom('lumiere',allure().lumiere)||'studio';
function directApercu(s,depart=0) {
  const l=s.exos.filter(e=>EXOS.par[e.k]&&!e.video);
  if(!l.length)return '';
  const i=(depart+l.length)%l.length,e=l[i];
  return H`<section class="directApercu" data-lampe="${directEclairage()}" data-i="${i}" aria-label="Mouvements de la séance">
    <div class="directNumero">${directLogo()}<span>${i+1} / ${l.length}</span></div>
    ${mouvement(e.k)}
    ${l.length>1?H`<button class="rb" data-a="directDefiler" data-v="-1" aria-label="Mouvement précédent">${ico('retour')}</button><button class="rb" data-a="directDefiler" data-v="1" aria-label="Mouvement suivant">${ico('fleche')}</button>`:''}
    <button class="directNom" data-a="fiche" data-v="${e.k}" data-w="${e.nom}" aria-live="polite">${e.nom}${ico('fleche')}</button>
  </section>`;
}
actions.directDefiler = (v,b) => {
  const s=seanceNommee(vue.id),p=b.closest('.directApercu');
  if(!s||!p)return;
  p.outerHTML=directApercu(s,+p.dataset.i+Number(v)).s;
  $('.directApercu [data-v="'+v+'"]')?.focus({preventScroll:true});
};
const directLoupe = grand => H`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${grand?'M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6':'M9 4H4v5M15 4h5v5M4 15v5h5M20 15v5h-5'}"/></svg>`;
actions.directTaille = (_,b) => {
  const p=b.closest('.directJeu'),g=p.classList.toggle('directGrand');
  b.innerHTML=directLoupe(g).s;
  b.setAttribute('aria-pressed',String(g));
  b.setAttribute('aria-label',g?'Revenir aux commandes':'Agrandir le mouvement');
  p.scrollTop=0;
};
function directScene(e,barre) {
  const fiche=EXOS.par[e.k];
  return H`<div class="scene">${barre}
    <div class="directRideau" aria-hidden="true"></div>
    ${sceneExo(e)}
    ${fiche && !e.video ? H`<button class="directLoupe" data-a="directTaille" aria-label="Agrandir le mouvement" aria-pressed="false">${directLoupe(false)}</button>` : ''}
    </div>`;
}
function directTitre(e) {
  const x=EXOS.par[e.k];
  return H`<div class="directTitre">
     <div><div class="directZone">${directLogo()}${x?.zone || 'Séance'}</div><h1>${e.nom}</h1></div>
     <button class="rb directAide" data-a="demander" aria-label="J’ai une question">${ico('aide')}Question</button>
  </div>`;
}
function directRepere(e,chrono){
  return H`<div class="directMesures">
    <div><b id="compte">${e.temps ? temps(chrono ? Seance.reste(cours) : e.reps) : e.reps}</b><small>${e.temps ? (chrono?'il reste':'durée') : 'répétitions'}</small></div>
    <div><b>${cours.s} <span>/ ${e.series}</span></b><small>série</small></div>
    <div><b>${temps(e.repos)}</b><small>repos</small></div>
    ${chrono?H`<div class="directJauge"><i id="jauge" style="${'width:'+100*Seance.reste(cours)/cours.total+'%'}"></i></div>`:''}
  </div>`;
}
function directJeu(e,barre,chrono) {
  const mentor=aideur(), x=EXOS.par[e.k];
  return H`<main class="joue directJeu" data-lampe="${directEclairage()}">${directScene(e,barre)}
    <div class="bas2">
      ${directTitre(e)}
      ${directRepere(e,chrono)}
      ${!e.temps && aPoids(e) ? H`<div class="pas"><button data-a="poids" data-v="-1" aria-label="Moins lourd">${ico('moins')}</button>
        <button data-a="saisirPoids"><b>${e.kg?kilo(e.kg):'Noter ma charge'}</b><small>${derniere(e)}</small></button>
        <button data-a="poids" data-v="1" aria-label="Plus lourd">${ico('plus')}</button></div>` : ''}
      ${bandeauReponse()}
      <div class="directConseil"><button data-a="fiche" data-v="${e.k||''}" data-w="${e.nom}">
        <b>${mentor?'Voir la fiche':'Le bon geste'}${ico('fleche')}</b>
        ${mentor?(e.conseil?H`<small>${e.conseil}</small>`:''):H`<small>${consigne(e)||'Prends ton temps, le geste d’abord.'}</small>
          ${x?.piege?H`<small class="directPiege"><strong>À éviter</strong> · ${x.piege}</small>`:''}`}
        </button>
        ${e.voix ? H`<button class="lec" data-a="ecouter" data-v="${e.voix}" aria-label="Écouter la consigne">${LECTURE}</button>`:''}
      </div>
      ${e.temps ? (chrono ? H`<button class="btn s" data-a="stopChrono">Arrêter</button>` : H`<button class="btn" data-a="chrono">Démarrer ${temps(e.reps)}</button>`) : H`<button class="btn" data-a="serie">${cours.s===e.series?'Dernière série faite':'Série faite'}</button>`}
    </div></main>`;
}
function directRepos(e,barre){
  const r=Seance.reste(cours);
  return H`<main class="joue directJeu directRepos" data-lampe="${directEclairage()}">${barre}
    <div class="directTemps"><div><strong>Repos</strong><span><b id="compte" role="timer">${r}</b> s</span></div>
      <div class="directJauge"><i id="jauge" style="${'width:'+100*r/cours.total+'%'}"></i></div></div>
    <div class="scene"><div class="directRideau" aria-hidden="true"></div>
      ${EXOS.par[e.k]&&!e.video ? mouvement(e.k) : H`<span class="libre">${ico('haltere')}</span>`}</div>
    <div class="bas2">
      <div class="directZone">${directLogo()}Ensuite</div><h1>${e.nom}</h1>
      <p class="doux">Série ${cours.s} sur ${e.series} · ${e.temps ? temps(e.reps) : pluriel(e.reps,'répétition')}${!e.temps && aPoids(e) && e.kg ? H` · ${kilo(e.kg)}` : ''}</p>
      ${bandeauReponse()}
      <div class="duo"><button class="btn s" data-a="plusRepos">+ 15 s</button><button class="btn" data-a="finRepos">Je suis prêt</button></div>
    </div></main>`;
}
