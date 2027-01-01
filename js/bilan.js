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
    const m = modele('squat'), muscles = data.muscles;
    const noms = Object.keys(muscles).filter(g => muscles[g] > 0);
    const dos = angleCorps(data, '') > 2;
    const angle = g => Corps.VUE[g] ?? .22;
    noms.sort((a, b) => (angle(a) - angle(b)) * (dos ? 1 : -1));
    const cle = JSON.stringify([E.moi.id, debut, m, data.cles, muscles, n]);
    attente = { cle, n, m, muscles, noms, neuf, fin: dos ? Math.PI + .22 : .32 };
    const cles = data.cles || [], nb = Math.min(9, cles.length);
    const arc = cles.slice(0, nb).map((k, i) => {
      const a = nb === 1 ? 0 : (i / (nb - 1) - .5) * 3.94;
      const style = '--bx:' + (50 + 41 * Math.sin(a)) + '%;--by:' + (62 - 50 * Math.cos(a)) + '%';
      return H`<span class="bilanMini" style="${style}">${i === 8 && cles.length > 9 ? '+' + (cles.length - 8) : geste(k)}</span>`;
    });
    return H`<section class="victoire bilanVictoire">
      <div class="bilanScene">
        <div class="bilanPlateau" aria-hidden="true">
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
    if (!navigator.onLine || typeof Corps === 'undefined') return;
    const cv = document.createElement('canvas'), debut = performance.now();
    const fin = d.fin, fort = Math.max(1, ...Object.values(d.muscles));
    const forces = Corps.GROUPES.map(g => d.muscles[g] ? .3 + .34 * d.muscles[g] / fort : 0);
    let corps, raf, delai, fini = false, dernier = -1, largeur = 320, hauteur = 420;
    const ok = () => !fini && el.isConnected && !feuille && navigator.onLine;
    function dessiner(a) {
      if (!corps.photographier(largeur, hauteur, { angle: a })) throw Error('3D');
    }
    function terminer(fixer = true) {
      if (fini) return;
      fini = true;
      cancelAnimationFrame(raf); clearTimeout(delai);
      removeEventListener('offline', panne); removeEventListener('pagehide', panne);
      reduit.removeEventListener('change', calmer);
      bouton.hidden = true; bouton.onclick = null;
      score.textContent = d.n;
      for (const item of [...minis, ...noms]) { item.removeAttribute('data-bilan'); item.style.removeProperty('opacity'); item.style.removeProperty('transform'); }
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
    // Animations réduites : pas de mouvement, mais les muscles de la séance restent allumés.
    function calmer() { if (corps) terminer(); }
    actif = { el, panne };
    addEventListener('offline', panne); addEventListener('pagehide', panne);
    reduit.addEventListener('change', calmer);
    delai = setTimeout(() => terminer(), 2400);
    bouton.hidden = !d.neuf || reduit.matches; bouton.onclick = () => terminer();
    function jouer(t) {
      if (!ok()) return panne();
      const p = Math.max(0, Math.min(1, (t - depart) / duree));
      if (p >= 1 || t - debut >= 2380) return terminer();
      const i = Math.min(noms.length - 1, Math.floor(p * noms.length));
      try {
        if (i !== dernier) {
          dernier = i;
          corps.allumer(Corps.GROUPES.map((g, j) => d.noms.indexOf(g) <= i ? forces[j] : 0));
          noms.forEach((s, j) => s.dataset.bilan = j > i ? 'attente' : j === i ? 'actif' : 'vu');
        }
        const u = p * noms.length, a = j => j < 0 ? (fin > 2 ? 1.65 : 1.1) : Corps.VUE[d.noms[j]] ?? .22;
        const f = Math.min(1, (u - i) * 1.7), lisse = f * f * (3 - 2 * f);
        const cible = a(i - 1) + (a(i) - a(i - 1)) * lisse;
        const retour = Math.max(0, (p - .86) / .14);
        dessiner(noms.length ? cible + (fin - cible) * retour : fin);
        score.textContent = Math.floor(d.n * p);
        minis.forEach((s, j) => {
          const q = Math.max(0, Math.min(1, (p - .72 * j / minis.length) * 4));
          s.style.opacity = q; s.style.transform = 'translate(-50%,-50%) translateY(' + (1-q)*16 + 'px) scale(' + (.72 + .28*q) + ')';
        });
        raf = requestAnimationFrame(jouer);
      } catch { panne(); }
    }
    let depart, duree;
    async function monter() {
      const moi = E.moi.id;
      if (progres === null && !monCorps()) {
        const r = await Api.appel('progres');
        if (!ok() || E?.moi.id !== moi) return panne();
        if (r.err) return panne();
        if (progres === null && !mesures.length) rangerMesures(r.mesures);
      }
      const perso = monCorps();
      if (perso) await Forme.charger(d.m).catch(() => null);
      else await Corps.charger(d.m);
      if (!ok()) return panne();
      cv.style.visibility = 'hidden'; place.append(cv);
      const c = await Corps.monter(cv, { modele: d.m, mesures: perso, couleurs: perso ? couleursCorps() : null, immobile: true, perdu: panne });
      if (!c || !ok()) { c?.arreter(); return panne(); }
      corps = c;
      // Même tampon que Corps.pas pour éviter de redimensionner WebGL à chaque image.
      const ratio = Math.min(2.5, devicePixelRatio || 1);
      largeur = Math.round(cv.clientWidth * ratio) || 320;
      hauteur = Math.round(cv.clientHeight * ratio) || 420;
      depart = performance.now(); duree = Math.min(2050, 2350 - (depart - debut));
      if (!d.neuf || reduit.matches || duree < 650) return terminer();
      cv.style.visibility = '';
      place.classList.add('bilanEnCours');
      jouer(depart);
    }
    monter().catch(panne);
  }
  new MutationObserver(() => {
    if (actif && (!actif.el.isConnected || feuille)) actif.panne();
    const el = appli.querySelector('.bilanScene');
    if (!el) photo = null;
    if (attente && el && !feuille) { const d = attente; attente = null; afficher(el, d); }
  }).observe(appli, { childList: true });
  return { liste, ligne, scene };
})();
