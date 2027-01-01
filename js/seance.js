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
    c.phase = 'fin'; c.fin = 0; c.finie = Date.now(); return true;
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
  // le temps passé, pour l'image « Séance finie ». Une séance laissée ouverte des heures ne veut rien dire : pas de minutes
  const minutesFaites = c => { const m = Math.round((c.finie - c.debut) / 60000); return m >= 1 && m <= 180 ? m : null; };
  const pas = kg => (kg ?? 0) < 10 ? 1 : 2.5;
  const duree = e => e.series * ((e.temps ? e.reps : e.reps * 4) + e.repos) + 45;
  const minutes = s => Math.max(5, Math.round(s.exos.reduce((n, e) => n + duree(e), 0) / 300) * 5);
  // une série de plus ou de moins, selon l'expérience, sur les exercices choisis par « lesquels » ; l'échauffement et les exercices courts ne bougent pas
  const regler = (seances, lesquels, plus) => seances.map(s => ({ ...s, exos: s.exos.map(e => lesquels(e) && e.series >= 3 ? { ...e, series: Math.max(2, Math.min(5, e.series + plus)) } : e) }));
  /* Autant de séances que de jours choisis (demande de HMG du 31/12/2026). Un programme peut avoir une version à part pour moins de jours, dans « courtes » :
     { 3: [séance, 'm2', 'm3'] }, où un nom seul désigne une séance de la semaine complète. Sans version pour ce nombre, on prend les premières. */
  const version = (d, n) => { const l = d.courtes && d.courtes[n]; return Array.isArray(l) ? l.map(x => typeof x === 'string' ? d.seances.find(s => s.id === x) : x).filter(s => s && Array.isArray(s.exos)) : []; };
  const selon = (d, jours) => { const n = d.seances.length; if (!(jours < n)) return d;
    for (let k = jours; k < n; k++) { const l = version(d, k).filter(s => s.exos.length); if (l.length) return { ...d, seances: l.slice(0, jours) }; }
    return { ...d, seances: d.seances.slice(0, jours) }; };
  const LONGUE = 50;   // à partir de là, une séance ne prend pas de série en plus
  /* Plus de jours que de séances : on les refait dans l'ordre. Chacune a son propre nom (m1, puis m1b), parce que la base n'en garde qu'une par nom et par semaine.
     « court » donne la version de la séance à refaire : une fois toutes les séances faites, les suivantes ont moins de séries. */
  const semaine = (seances, jours, court = s => s) => { const n = seances.length;
    return n ? [...seances, ...Array.from({ length: Math.max(0, Math.min(7, jours) - n) }, (_, i) => ({ ...court(seances[i % n], i % n), id: seances[i % n].id + 'bcdefg'[Math.floor(i / n)], encore: i % n + 1 }))] : []; };
  // passer à moins de jours sans tout refaire : on garde des jours espacés
  const garderJours = (jours, max) => jours.length <= max ? jours : Array.from({ length: max }, (_, i) => jours[Math.floor(i * jours.length / max)]);
  /* La semaine s'adapte aux jours qui restent (demande de HMG du 31/12/2026) : qui arrive un mercredi avec lundi, mercredi et vendredi voit deux séances, pas trois.
     « ici » est le jour d'aujourd'hui, 0 pour lundi. « faites » compte les séances de la semaine, « cejour » dit s'il y en a eu une aujourd'hui.
     Rend le nombre de séances de cette semaine, ou null quand aucun jour choisi n'est déjà passé : la semaine est entière. Sans jours fixes (« Flexible », demande de HMG du 01/01/2027), « fois » séances par semaine, et la même part des jours qui restent. */
  const quota = (jours, ici, faites = 0, cejour = false, fois = 3) => { const d = ici + (cejour ? 1 : 0);
    if (!jours.length) return ici ? Math.min(fois, faites + Math.ceil(fois * (7 - d) / 7)) : null;
    return jours.some(j => j < ici) ? faites + jours.filter(j => j >= d).length : null; };
  // celles déjà faites restent, puis les premières à faire, dans l'ordre du programme. « n » compte aussi une séance faite dans un programme quitté depuis
  const garder = (seances, faites, n) => { let reste = Math.max(0, n - faites.length); return seances.filter(s => faites.includes(s.id) || reste-- > 0); };
  const SOIR = 20;   // le dimanche, la semaine suivante arrive à 20 h, à l'heure du téléphone
  return { quota, garder, SOIR, creer, exo, suivant, serieFaite, chrono, reste, finRepos, arreterChrono, plusDeRepos, sauter, reculer, remplacer, bilan, minutesFaites, pas, minutes, charge, regler, version, selon, LONGUE, semaine, garderJours };
})();
if (typeof module !== 'undefined') module.exports = Seance;
