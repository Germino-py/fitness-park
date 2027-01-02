'use strict';
// Une seule scène, puis une copie 2D en mémoire pour le ressenti et la confirmation.
const bilan = (() => {
  let actif, photo, attente;
  const reduit = matchMedia('(prefers-reduced-motion: reduce)');
  function liste(c, envoi = false) {
    const faits = c.exos.filter(e => e.faites > 0);
    return Seance.bilan(c).map((e, i) => {
      if (faits[i].temps || EXOS.par[e.k]?.temps) {
        delete e.kg;
        if (!envoi) e.bilanSecondes = e.s * e.r;
      }
      return e;
    });
  }
  function ligne(e, avant) {
    const duree = e.bilanSecondes != null;
    const note = duree ? 'Durée totale' : !avant ? 'Première charge notée' :
      e.kg > avant ? 'Plus lourd que la dernière fois' : e.kg === avant ?
      'Comme la dernière fois' : 'Dernière fois : ' + kilo(avant);
    return H`<div class="ex"><span class="mini">${geste(e.k)}</span><div><b>${e.nom}</b><small>${note}</small></div><strong>${duree ? temps(e.bilanSecondes) : kilo(e.kg)}</strong></div>`;
  }
  function scene(n, total, titre, exos, data, debut, neuf = false) {
    const m = sexe(), muscles = data.muscles;
    const noms = Object.keys(muscles).filter(g => muscles[g] > 0);
    const dos = angleCorps(data, '') > 2;
    const angle = g => Corps.VUE[g] ?? .22;
    noms.sort((a, b) => (angle(a) - angle(b)) * (dos ? 1 : -1));
    const cle = JSON.stringify([E.moi.id, debut, m, data.cles, muscles, n]);
    attente = { cle, n, m, muscles, noms, neuf, fin: dos ? Math.PI + .22 : .32 };
    const cles = data.cles || [], nb = Math.min(9, cles.length);
    const arc = cles.slice(0, nb).map((k, i) => {
      const a = nb === 1 ? 0 : (i / (nb - 1) - .5) * 3.94;
      const style = '--attente:' + Math.round(960 * i / nb) + 'ms;--bx:' + (50 + 41 * Math.sin(a)) + '%;--by:' + (62 - 50 * Math.cos(a)) + '%';
      return H`<span class="bilanMini" style="${style}">${i === 8 && cles.length > 9 ? '+' + (cles.length - 8) : geste(k)}</span>`;
    });
    return H`<section class="victoire bilanVictoire">
      <div class="bilanScene">
        <div class="bilanPlateau" aria-hidden="true">
          <i class="bilanOnde"></i><i class="bilanOnde"></i>
          <div class="bilanCorps">${ico('haltere')}<img src="img/corps/corps-${m}.webp?v=1" alt=""></div>
          ${arc}
        </div>
        <div class="bilanPied">
          <div class="bilanScore" aria-label="${pluriel(n, 'série') + ' sur ' + total}"><span aria-hidden="true"><b>${n}</b>/${total} ${total === 1 ? 'série' : 'séries'}</span></div>
          <div class="bilanNoms">${noms.map(g => H`<span>${g}</span>`)}</div>
        </div>
        <button type="button" class="bilanPasser" hidden aria-label="Passer l’animation"></button>
      </div>
      <h1>Bravo, ${E.moi.nom} !</h1><p>${titre}, ${pluriel(exos, 'exercice')}. ${n === total ? 'Tu as tout validé.' : 'Chaque série compte.'}</p>
    </section>`;
  }
  function afficher(el, d) {
    const place = el.querySelector('.bilanCorps'), img = place.querySelector('img');
    const bouton = el.querySelector('button'), score = el.querySelector('b');
    const noms = [...el.querySelectorAll('.bilanNoms span')], minis = [...el.querySelectorAll('.bilanMini')];
    for (const im of el.querySelectorAll('img')) {
      const erreur = () => { if (im === img) im.remove(); else im.parentNode?.replaceChildren(document.createTextNode(String(1 + minis.indexOf(im.parentNode)))); };
      im.onerror = erreur;
      if (im.complete && !im.naturalWidth) erreur();
    }
    if (photo?.cle === d.cle) { place.replaceChildren(photo.cv); return; }
    photo = null;
    const anime = d.neuf && !reduit.matches && !document.hidden;
    const cv = document.createElement('canvas'), debut = performance.now();
    const fin = d.fin, fort = Math.max(1, ...Object.values(d.muscles));
    const forces = Corps.GROUPES.map(g => d.muscles[g] ? .3 + .34 * d.muscles[g] / fort : 0);
    let corps, raf, delai, fini = false, dernier = -1, largeur = 320, hauteur = 420;
    let actif3D = -1, dernierAngle, compte = -1;
    const rangs = Corps.GROUPES.map(g => d.noms.indexOf(g));
    const ok = () => !fini && el.isConnected && !feuille;
    function dessiner(a) {
      if (!corps.photographier(largeur, hauteur, { angle: a })) throw Error('3D');
    }
    function terminer(fixer = true) {
      if (fini) return;
      fini = true;
      cancelAnimationFrame(raf); clearTimeout(delai);
      removeEventListener('offline', panne); removeEventListener('pagehide', panne);
      reduit.removeEventListener('change', calmer);
      document.removeEventListener('pointerdown', passer, true);
      el.classList.remove('bilanVif');
      el.closest('.bilan')?.querySelector('.sceau')?.classList.remove('neuf');
      bouton.hidden = true; bouton.onclick = null;
      score.textContent = d.n;
      for (const item of noms) item.removeAttribute('data-bilan');
      try {
        if (fixer && corps && el.isConnected) {
          corps.allumer(forces); dessiner(fin);
          const copie = document.createElement('canvas');
          copie.width = cv.width; copie.height = cv.height;
          copie.getContext('2d').drawImage(cv, 0, 0);
          photo = { cle: d.cle, cv: copie };
          place.replaceChildren(copie);
        }
      } catch { photo = null; }
      finally { place.classList.remove('bilanEnCours'); cv.remove(); corps?.arreter(); actif = null; }
    }
    function panne() { terminer(false); }
    function passer() { terminer(); }
    function calmer() { if (reduit.matches) terminer(); }
    actif = { el, panne };
    addEventListener('offline', panne); addEventListener('pagehide', panne);
    reduit.addEventListener('change', calmer);
    delai = setTimeout(passer, 2400);
    if (anime) {
      bouton.hidden = false; bouton.onclick = passer;
      document.addEventListener('pointerdown', passer, { capture: true, passive: true });
      score.style.minWidth = String(d.n).length + 'ch';
      el.classList.add('bilanVif');
      jouer(debut);
    }

    // L'horloge démarre avec la page, même si la 3D tarde ou manque.
    // Les derniers instants sont réservés au retour et à l'onde.
    function jouer(t) {
      if (!ok()) return panne();
      const p = Math.max(0, (t - debut) / 2250);
      if (p >= 1) return terminer();
      const n = Math.floor(d.n * Math.min(1, p / .82));
      if (n !== compte) { compte = n; score.textContent = n; }
      const u = Math.min(1, Math.max(0, (p - .09) / .64)) * noms.length;
      const i = p < .09 ? -1 : Math.min(noms.length - 1, Math.floor(u));
      if (i !== dernier || t === debut) {
        dernier = i;
        noms.forEach((s, j) => s.dataset.bilan = j > i ? 'attente' : j === i ? 'actif' : 'vu');
      }
      if (corps) {
        try {
          const change = actif3D !== i;
          if (change) {
            actif3D = i;
            corps.allumer(rangs.map((rang, j) => rang < 0 || rang > i ? 0 :
              rang === i ? Math.min(1, forces[j] + .32) : forces[j]));
          }
          const angle = j => j < 0 ? (fin > 2 ? 1.65 : 1.1) : Corps.VUE[d.noms[j]] ?? .22;
          const f = Math.min(1, (u - i) * 1.7);
          const cible = angle(i - 1) + (angle(i) - angle(i - 1)) * f * f * (3 - 2 * f);
          const retour = Math.min(1, Math.max(0, (p - .73) / .17));
          const a = noms.length ? cible + (fin - cible) * retour * retour * (3 - 2 * retour) : fin;
          if (change || a !== dernierAngle) { dessiner(a); dernierAngle = a; }
        } catch { return panne(); }
      }
      raf = requestAnimationFrame(jouer);
    }
    async function monter() {
      const moi = E.moi.id;
      if (progres === null && !monCorps()) {
        const r = await Api.appel('progres');
        if (!ok() || E?.moi.id !== moi) return panne();
        if (!r.err && progres === null && !mesures.length) rangerMesures(r.mesures);
      }
      const perso = monCorps();
      if (perso) await Forme.charger(d.m).catch(() => null);
      else await Corps.charger(d.m);
      if (!ok()) return panne();
      cv.style.visibility = 'hidden'; place.append(cv);
      const c = await Corps.monter(cv, { modele: d.m, mesures: perso, couleurs: perso ? couleursCorps() : null, immobile: true, perdu: panne });
      if (!c || !ok()) { c?.arreter(); if (!anime || !ok()) panne(); return; }
      corps = c;
      // Même tampon que Corps.pas pour éviter de redimensionner WebGL à chaque image.
      const ratio = Math.min(2.5, devicePixelRatio || 1);
      largeur = Math.round(cv.clientWidth * ratio) || 320;
      hauteur = Math.round(cv.clientHeight * ratio) || 420;
      if (!anime || reduit.matches || performance.now() - debut > 1550) return terminer();
      corps.allumer(forces.map(() => 0));
      dessiner(fin > 2 ? 1.65 : 1.1);
      cv.style.visibility = '';
      place.classList.add('bilanEnCours');
    }
    if (navigator.onLine) monter().catch(() => {
      // L'image fixe conserve le compteur, les noms et l'onde hors WebGL.
      if (!anime || corps) panne();
    });
  }
  new MutationObserver(() => {
    if (actif && (!actif.el.isConnected || feuille)) actif.panne();
    const el = appli.querySelector('.bilanScene');
    if (!el) photo = null;
    if (attente && el && !feuille) { const d = attente; attente = null; afficher(el, d); }
  }).observe(appli, { childList: true });
  return { liste, ligne, scene };
})();
