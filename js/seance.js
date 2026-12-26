'use strict';
/* La séance en cours : aucune page ici, seulement les règles. Tout tient dans un objet simple, gardé sur le téléphone,
   pour reprendre au même endroit si l'appli se ferme. Les heures sont en millisecondes. */
const Seance = (() => {
  const charge = kg => typeof kg === 'number' && isFinite(kg) ? Math.min(400, Math.max(0, kg)) : null;
  function creer(s, jour, charges = {}, maintenant = Date.now()) {
    return { sid: s.id, titre: s.titre, jour, debut: maintenant, phase: 'serie', i: 0, s: 1, fin: 0, total: 0,
      exos: s.exos.map(e => ({ ...e, kg: charge(charges[e.k]), faites: 0, saute: false })) };
  }
  const exo = c => c.exos[c.i];
  const suivant = c => c.exos[c.i + 1] || null;
  function avancer(c) {   // passer à l'exercice suivant, ou finir
    if (c.i + 1 < c.exos.length) { c.i++; c.s = 1; return false; }
    c.phase = 'fin'; c.fin = 0; return true;
  }
  function serieFaite(c, maintenant = Date.now()) {
    if (c.phase === 'fin' || c.phase === 'repos') return c;
    const e = exo(c), repos = e.repos;
    e.faites = c.s;
    if (c.s < e.series) c.s++; else if (avancer(c)) return c;
    if (repos > 0) { c.phase = 'repos'; c.total = repos; c.fin = maintenant + repos * 1000; } else { c.phase = 'serie'; c.fin = 0; }
    return c;
  }
  function chrono(c, maintenant = Date.now()) { const e = exo(c); c.phase = 'chrono'; c.total = e.reps; c.fin = maintenant + e.reps * 1000; return c; }
  const reste = (c, maintenant = Date.now()) => Math.max(0, Math.ceil((c.fin - maintenant) / 1000));
  function finRepos(c) { if (c.phase === 'repos') { c.phase = 'serie'; c.fin = 0; } return c; }
  function arreterChrono(c) { if (c.phase === 'chrono') { c.phase = 'serie'; c.fin = 0; } return c; }
  function plusDeRepos(c, sec) { if (c.phase === 'repos') { c.fin += sec * 1000; c.total += sec; } return c; }
  function sauter(c) { const e = exo(c); if (!e.faites) e.saute = true; if (!avancer(c)) { c.phase = 'serie'; c.fin = 0; } return c; }
  function reculer(c) { if (c.phase === 'fin') { c.phase = 'serie'; return c; } if (c.i > 0) { c.i--; c.s = Math.min(exo(c).faites + 1, exo(c).series); exo(c).saute = false; } c.phase = 'serie'; c.fin = 0; return c; }
  function remplacer(c, neuf, charges = {}) {   // la machine est prise : même nombre de séries, autre geste
    const e = exo(c);
    c.exos[c.i] = { ...neuf, series: e.series, repos: e.repos, reps: !!neuf.temps === !!e.temps ? e.reps : neuf.reps, kg: charge(charges[neuf.k]), faites: 0, saute: false };
    c.s = 1; c.phase = 'serie'; c.fin = 0; return c;
  }
  // ce qui part à la base : les exercices vraiment faits
  const bilan = c => c.exos.filter(e => e.faites > 0).map(e => ({ k: e.k, nom: e.nom, s: e.faites, r: e.reps, ...(e.kg != null && e.kg > 0 ? { kg: e.kg } : {}) }));
  const pas = kg => (kg ?? 0) < 10 ? 1 : 2.5;
  const duree = e => e.series * ((e.temps ? e.reps : e.reps * 4) + e.repos) + 45;
  const minutes = s => Math.max(5, Math.round(s.exos.reduce((n, e) => n + duree(e), 0) / 300) * 5);
  /* La séance du groupe, réglée pour l'objectif de la personne : mêmes exercices, même ordre, même numéro.
     Force : 8 répétitions et deux minutes de repos au moins sur les gros exercices. L'ACSM conseille 8 à 12 répétitions aux débutants : jamais moins ici.
     Gras : dix minutes de cardio tranquille à la fin. Muscle : la séance telle quelle. */
  const GROS = ['squat', 'presse', 'roumain', 'thrust', 'tirage', 'rowing', 'developpe', 'couche', 'incline', 'epaules'];
  function regler(s, cible, cardio) {
    let exos = s.exos;
    if (cible === 'force') exos = exos.map(e => GROS.includes(e.k) && (e.reps > 8 || e.repos < 120) ? { ...e, reps: Math.min(8, e.reps), repos: Math.max(120, e.repos) } : e);
    else if (cible === 'gras' && exos.length) { const k = ['marche', 'velo'].find(x => !exos.some(e => e.k === x)); if (k) exos = [...exos, cardio(k)]; }
    return exos.length !== s.exos.length || exos.some((e, i) => e !== s.exos[i]) ? { ...s, exos, regle: cible } : s;
  }
  return { regler, creer, exo, suivant, serieFaite, chrono, reste, finRepos, arreterChrono, plusDeRepos, sauter, reculer, remplacer, bilan, pas, minutes, charge };
})();
if (typeof module !== 'undefined') module.exports = Seance;
