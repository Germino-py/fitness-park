/* L'image « Séance finie », à partager en story (demande de HMG du 29/12/2026).
   Elle est dessinée sur le téléphone et rien ne part chez nous, même la photo que la personne choisit. Sans photo par défaut : personne n'est obligé de se montrer.
   On peut la faire avant ou après l'envoi au groupe, et la retrouver plus tard dans Progrès.
   On y met la séance, le temps, les séries et la semaine, jamais un poids ni un prénom. Ses couleurs sont écrites ici parce que l'image garde les siennes dans les deux thèmes.
   La photo d'abord (demande de HMG du 31/12/2026 : elle était noyée sous un voile noir). Aucun voile sur le visage, le texte reste en bas ou au bord, et on déplace la photo du doigt. On ne retouche jamais un corps ni un visage : seulement le cadrage, la mise en page, et le noir et blanc si on le demande.
   « Transparent », comme les autocollants de Strava et de Hevy : les chiffres seuls, à coller sur sa propre story.
   Instagram couvre le haut (270 px) et le bas (320 px) d'une story : tout le texte est entre les deux. */
const STORY = { l: 1080, h: 1920, noir: '#0d0b09', clair: '#fff6ec', doux: '#eadfd3', orange: '#ff7a1a', brun: '#1f0d00', creme: '#f7f0e7', terre: '#75665a' };
const STYLES = { plein: 'Plein écran', verre: 'Verre', tranche: 'Affiche', cadre: 'Cadre', seul: 'Transparent' }, SANS_PHOTO = { plein: 'Mannequin', seul: 'Transparent' };
const TROP_PETITE = 1.4;   // au-delà, une photo agrandie pour remplir l'écran devient floue : on la met dans un cadre
const HAUT_SEUL = 640;
let story = null;   // { d, photo, legere, geste, style, nb, fonce, place, url, fichier, minis, prete }

// la semaine vient de tout ce que le téléphone connaît. Le temps, lui, n'est pas dans la base : une séance partagée plus tard montre ses exercices à la place
function chiffresStory({ titre, jour, seance, data: l }, min) {
  const lu = lundiDe(jour), ici = lu === lundi(), n = l.reduce((a, e) => a + (+e.s || 0), 0), total = programme(lundi()).seances.length;
  const faites = [{ s: seance, j: jour }, ...(E.lundi === lu ? E.faites.filter(x => x.m === E.moi.id) : []), ...[...file(), ...progres || []].filter(x => lundiDe(x.jour) === lu).map(x => ({ s: x.seance, j: x.jour }))];
  const nb = new Set([...faites.map(x => x.s), ...(ici ? avanceDe(lu) : [])]).size, jours = new Set(faites.map(x => x.j));
  return { titre, k: mouvements({ exos: l })[0] || (l[0] || {}).k, jours: [0, 1, 2, 3, 4, 5, 6].map(i => jours.has(plusJours(lu, i))),
    chiffres: [min ? [min, min > 1 ? 'minutes' : 'minute'] : [l.length, l.length > 1 ? 'exercices' : 'exercice'], [n, n > 1 ? 'séries' : 'série'], [ici && nb <= total ? nb + '/' + total : nb, ici ? 'cette semaine' : 'dans la semaine']] };
}
const lireImage = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };
const fixer = (x, a, b) => Math.min(b, Math.max(a, x));
// combien de fois la photo est agrandie pour remplir l'écran d'une story
const agrandie = p => p ? Math.max(STORY.l / p.naturalWidth, STORY.h / p.naturalHeight) : 0;

/* Tout le dessin, d'un seul coup : le même pour l'image finale, les petites vignettes et pendant que le doigt déplace la photo.
   Les polices et le mannequin sont déjà chargés par chargerStory. */
function peindreStory(z, { d, photo, legere, geste: pose, style, nb, fonce, place }, taille = 1) {
  const { l, noir, clair, doux, orange, brun, creme, terre } = STORY, h = style === 'seul' ? HAUT_SEUL : STORY.h, c = z.getContext('2d');
  z.width = Math.round(l * taille); z.height = Math.round(h * taille); c.scale(taille, taille); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  const ecrire = (t, x, y, corps, gras, couleur, serre = 0) => { c.font = `${gras} ${corps}px "Host Grotesk",system-ui,sans-serif`; if ('letterSpacing' in c) c.letterSpacing = serre * corps + 'px'; c.fillStyle = couleur; c.fillText(t, x, y); return c.measureText(t).width; };
  const mesurer = (t, corps, gras, serre = 0) => { const a = c.globalAlpha; c.globalAlpha = 0; const w = ecrire(t, 0, 0, corps, gras, '#000', serre); c.globalAlpha = a; return w; };
  const titre = (x, y, large, couleur, grand = 50) => {   // le nom de la séance rapetisse, puis se coupe
    let t = d.titre; while (grand > 32 && mesurer(t, grand, 550, -.025) > large) grand -= 2;
    while (t.length > 1 && mesurer(t, grand, 550, -.025) > large) t = t.replace(/…$/, '').slice(0, -1).trimEnd() + '…';
    ecrire(t, x, y, grand, 550, couleur, -.025);
  };
  const fini = (x, y, corps, couleur = clair) => ecrire('finie.', x + ecrire('Séance', x, y, corps, 750, couleur, -.045) + corps * .2, y, corps, 750, orange, -.045);
  const chiffres = (x, y, corps, fort, faible) => { for (const [n, mot] of d.chiffres) x += corps * .5 + Math.max(ecrire(String(n), x, y, corps, 700, fort, -.05), ecrire(mot, x, y + corps * .5, corps * .33, 550, faible, -.015)); };
  const jours = (x, y, bord, lettre) => { c.textAlign = 'center'; [...'LMMJVSD'].forEach((j, i) => { const fait = d.jours[i], a = x + 29 + i * 70; c.beginPath(); c.arc(a, y, 28, 0, 7); c.lineWidth = 2.5; c.strokeStyle = fait ? orange : bord; c.stroke(); if (fait) { c.fillStyle = orange; c.fill(); } ecrire(j, a, y + 10, 28, 650, fait ? brun : lettre); }); c.textAlign = 'left'; };
  const signer = (droite, y, couleur, corps = 34) => {
    c.textAlign = 'right'; const w = ecrire('hmgfitness.fr', droite, y + corps * .33, corps, 650, couleur, -.03); c.textAlign = 'left'; const e = corps * 1.4 / 690, m = new Path2D(moitie); c.fillStyle = orange;
    c.save(); c.translate(droite - w - corps * .5 - 810 * e, y - 345 * e); c.scale(e, e); c.translate(-222, -282); c.fill(m); c.translate(627, 627); c.rotate(Math.PI); c.translate(-627, -627); c.fill(m); c.restore();
  };
  const ombre = (flou, a) => { c.shadowColor = `rgba(0,0,0,${a})`; c.shadowBlur = flou * taille; };
  const voile = (g, arrets, x, y, w, t) => { for (const [p, a] of arrets) g.addColorStop(p, `rgba(13,11,9,${a})`); c.fillStyle = g; c.fillRect(x, y, w, t); };
  // la photo remplit la place donnée, à l'endroit et au zoom choisis du doigt
  const poser = (x, y, w, t) => {
    const r = Math.max(w / photo.naturalWidth, t / photo.naturalHeight) * place.z, a = photo.naturalWidth * r, b = photo.naturalHeight * r;
    c.save(); c.beginPath(); c.rect(x, y, w, t); c.clip(); c.drawImage(taille < 1 && legere || photo, x + (w - a) * place.x, y + (t - b) * place.y, a, b);
    if (nb) { c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(x, y, w, t); c.globalCompositeOperation = 'source-over'; }
    c.restore();
  };

  if (style === 'seul') {   // rien derrière : du texte clair avec une ombre douce, ou du texte foncé pour une photo claire
    const encre = fonce ? brun : clair; if (!fonce) ombre(22, .7);
    fini(50, 170, 150, encre); titre(54, 252, 960, encre, 48); chiffres(50, 420, 122, encre, encre); signer(1028, 560, encre, 40); jours(50, 560, encre, encre); return;
  }
  if (style === 'cadre' && photo) {   // la photo garde sa forme, presque jamais agrandie
    const w = 920, t = Math.round(fixer(w * photo.naturalHeight / photo.naturalWidth, 620, 930)), y = 290 + (930 - t) / 2;
    c.fillStyle = creme; c.fillRect(0, 0, l, h); c.save(); c.beginPath(); c.roundRect(80, y, w, t, 52); c.clip(); poser(80, y, w, t); c.restore();
    const b = y + t; fini(76, b + 128, 112, brun); titre(80, b + 194, 920, terre, 44); chiffres(78, b + 316, 84, brun, terre); c.textAlign = 'left'; signer(1000, b + 340, brun); return;
  }
  c.fillStyle = noir; c.fillRect(0, 0, l, h);
  if (photo) poser(0, 0, l, h);
  else {
    c.save(); c.translate(540, 900); c.scale(1, .68); const g = c.createRadialGradient(0, 0, 0, 0, 0, 620); g.addColorStop(0, 'rgba(255,122,26,.4)'); g.addColorStop(1, 'rgba(255,122,26,0)'); c.fillStyle = g; c.fillRect(-540, -620, l, 1240); c.restore();
    if (pose) { const r = Math.min(800 / pose.naturalWidth, 680 / pose.naturalHeight), w = pose.naturalWidth * r, t = pose.naturalHeight * r; c.globalCompositeOperation = 'screen'; c.drawImage(pose, (l - w) / 2, 730 - t / 2, w, t); c.globalCompositeOperation = 'source-over'; }
  }
  if (photo && style === 'verre') {   // une plaque de verre : la photo floutée derrière elle, et seulement là. Safari n'a pas de flou dans un dessin, on réduit puis on agrandit
    const x = 60, y = 1170, w = 960, t = 420, p = document.createElement('canvas'), q = p.getContext('2d'); p.width = 40; p.height = 18; q.imageSmoothingQuality = 'high';
    q.drawImage(z, x * taille, y * taille, w * taille, t * taille, 0, 0, 40, 18);
    c.save(); ombre(60, .3); c.fillStyle = noir; c.beginPath(); c.roundRect(x, y, w, t, 64); c.fill(); c.restore();
    c.save(); c.beginPath(); c.roundRect(x, y, w, t, 64); c.clip(); c.drawImage(p, 1, 1, 38, 16, x, y, w, t); c.fillStyle = 'rgba(20,14,9,.5)'; c.fillRect(x, y, w, t); c.restore();
    const g = c.createLinearGradient(x, y, x + w, y + t); g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(.45, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,.4)'); c.strokeStyle = g; c.lineWidth = 3; c.beginPath(); c.roundRect(x + 1.5, y + 1.5, w - 3, t - 3, 63); c.stroke();
    titre(112, 1256, 856, clair, 52); chiffres(110, 1390, 100, clair, doux); jours(112, 1520, 'rgba(255,255,255,.4)', clair); signer(968, 1520, clair, 32); return;
  }
  if (photo && style === 'tranche') {   // une affiche : le titre monte le long du bord, le milieu reste à la personne
    voile(c.createLinearGradient(0, 0, 330, 0), [[0, .62], [1, 0]], 0, 0, 330, h); voile(c.createLinearGradient(0, 1240, 0, h), [[0, 0], [.4, .6], [1, .85]], 0, 1240, l, h - 1240);
    c.save(); c.translate(232, 1400); c.rotate(-Math.PI / 2); ombre(30, .35); fini(0, 0, 196); c.restore();
    titre(80, 1490, 560, clair, 46); signer(1000, 1560, clair); c.textAlign = 'left'; ecrire(d.chiffres.map(x => x.join(' ')).slice(0, 2).join(', '), 80, 1558, 36, 550, doux, -.015); return;
  }
  voile(c.createLinearGradient(0, 1000, 0, h), [[0, 0], [.3, .5], [.55, .76], [1, .9]], 0, 1000, l, h - 1000);
  fini(76, 1262, 142); titre(82, 1334, 916, doux); chiffres(80, 1452, 88, clair, doux); jours(82, 1576, 'rgba(255,255,255,.42)', clair); signer(1000, 1576, clair);
}
async function chargerStory(d) {
  await Promise.all([550, 650, 700, 750].map(p => document.fonts.load(p + ' 50px "Host Grotesk"', 'é')));
  return EXOS.par[d.k] ? lireImage(EXOS.image(d.k, modele(d.k), 'pose')).catch(() => null) : null;
}
// une photo d'iPhone a 12 millions de points : une copie réduite suffit aux vignettes et au geste, l'image finale part toujours de la vraie
function alleger(p) {
  const r = Math.min(1, 1400 / Math.max(p.naturalWidth, p.naturalHeight)); if (r === 1) return p; const z = document.createElement('canvas'), c = z.getContext('2d');
  z.width = Math.round(p.naturalWidth * r); z.height = Math.round(p.naturalHeight * r); c.imageSmoothingQuality = 'high'; c.drawImage(p, 0, 0, z.width, z.height); return z;
}
const enImage = (z, type) => new Promise((oui, non) => z.toBlob(b => b ? oui(b) : non(new Error('image')), type, .95));
// l'image est prête avant qu'on touche le bouton : un iPhone refuse le partage ou la copie si on la fabrique après
async function finirStory(s) {
  const n = s.tour = (s.tour || 0) + 1, seul = s.style === 'seul', z = document.createElement('canvas'); s.prete = false; peindreStory(z, s);
  const b = await (s.travail = enImage(z, seul ? 'image/png' : 'image/jpeg')); if (n !== s.tour) return false;   // un autre réglage est passé devant
  if (s.url) URL.revokeObjectURL(s.url); s.url = URL.createObjectURL(b); s.fichier = new File([b], seul ? 'seance-finie.png' : 'seance-finie.jpg', { type: b.type }); s.prete = true; return true;
}
const vignettes = s => Object.keys(s.photo ? STYLES : SANS_PHOTO).map(style => { const z = document.createElement('canvas'); peindreStory(z, { ...s, style }, style === 'seul' ? .16 : .15); return [style, z.toDataURL('image/' + (style === 'seul' ? 'png' : 'jpeg'), .85)]; });
const surStory = () => feuille && feuille.nom === 'story';
async function preparerStory(d, photo) {
  const s = { d, photo, legere: photo && alleger(photo), geste: await chargerStory(d), nb: false, fonce: false, place: { z: 1, x: .5, y: .3 }, style: photo && agrandie(photo) > TROP_PETITE ? 'cadre' : 'plein' };
  s.minis = vignettes(s); await finirStory(s); if (story && story.url) URL.revokeObjectURL(story.url); story = s; if (surStory()) dessinerFeuille(); else ouvrir({ nom: 'story' });
}
async function reglerStory(neuf, minis) {
  const s = story; Object.assign(s, neuf); if (minis) s.minis = vignettes(s);
  if (await finirStory(s) && story === s && surStory()) dessinerFeuille();
}
const peutPartager = f => { try { return !!navigator.share && !!navigator.canShare && navigator.canShare({ files: [f] }); } catch { return false; } };
// à la fin d'une séance, juste après l'envoi au groupe, ou plus tard : dans Progrès (la feuille d'une séance) et sur la page d'une séance déjà faite
async function choisirStory(id) {
  if (vue.nom === 'joue') { if (!cours) return; garderMot(); return chiffresStory(seanceDe(cours), Seance.minutesFaites(cours)); }
  if (vue.nom === 'envoyee') return vue.image;
  if (feuille && feuille.nom === 'detail') return chiffresStory(feuille.s);
  const celle = l => l.find(x => x.seance === id && !x.g && lundiDe(x.jour) === lundi()) || l.find(x => x.seance === id + SUIV && !x.g && lundiDe(x.jour) === plusJours(lundi(), -7)); let s = celle(file());
  if (!s) { const r = await Api.appel('progres'); if (probleme(r)) return; progres = r.seances; s = celle(progres); }
  return s && chiffresStory(s);
}
actions.story = async id => { try { const d = await choisirStory(id); if (d) await preparerStory(d); } catch { toast('L’image n’a pas pu être faite. Réessaie.'); } };
feuilles.story = () => {
  const { d, photo, style, nb, fonce, minis, url } = story, seul = style === 'seul', petite = photo && !['cadre', 'seul'].includes(style) && agrandie(photo) * story.place.z > TROP_PETITE;
  return H`<h2>Ta séance en image</h2><div class="${'story' + (seul ? ' seul' + (fonce ? ' fonce' : '') : photo ? ' bouge' : '')}"><img class="story" src="${url}" draggable="false" alt="${`Séance finie. ${d.titre}. ${d.chiffres.map(x => x.join(' ')).join(', ')}.`}"></div>
  <div class="styles" role="group" aria-label="Style de l’image">${minis.map(([k, src]) => H`<button class="${k === style ? 'y' : ''}" data-a="styleStory" data-v="${k}" aria-pressed="${k === style}"><span class="${k === 'seul' ? 'seul' + (fonce ? ' fonce' : '') : ''}"><img src="${src}" alt=""></span>${(photo ? STYLES : SANS_PHOTO)[k]}</button>`)}</div>
  ${seul ? H`<p class="doux">Copie-la, ouvre ta story avec ta photo ou ta vidéo, appuie longtemps sur l’écran, puis touche Coller.</p>` : ''}
  ${seul && peutCopier() ? H`<button class="btn" data-a="copierStory">${ico('copier')}Copier</button><button class="btn s" data-a="partagerStory">${ico('partage')}Enregistrer l’image</button>` : H`<button class="btn" data-a="partagerStory">${ico('partage')}${peutPartager(story.fichier) ? 'Partager' : 'Enregistrer l’image'}</button>`}
  ${photo || seul ? H`<div class="reglages">${seul ? H`<button class="puce s" data-a="storyFonce">${fonce ? 'Texte clair' : 'Texte foncé'}</button>` : H`<button class="puce s" data-a="storyNb">${nb ? 'En couleur' : 'Noir et blanc'}</button>`}${photo ? H`<label class="puce s">Changer<input type="file" id="photoStory" accept="image/*" hidden></label><button class="puce s" data-a="storySansPhoto">Retirer</button>` : ''}</div>` : ''}${photo ? '' : H`<label class="btn s">${ico('image')}Mettre ma photo<input type="file" id="photoStory" accept="image/*" hidden></label>`}
  ${seul ? '' : H`<p class="doux">${petite ? 'Cette photo est petite : elle sera plus nette avec le style Cadre.' : photo ? 'Glisse la photo pour la cadrer, écarte deux doigts pour zoomer. Elle reste sur ton téléphone. Vérifie que personne d’autre n’est dessus.' : 'Avec ta photo, tu as quatre styles à essayer. Elle reste sur ton téléphone.'}</p>`}<button class="btn v" data-a="fermer">Fermer</button>`;
};
const peutCopier = () => !!(navigator.clipboard && navigator.clipboard.write && window.ClipboardItem);
// juste après un réglage, l'image se termine encore : on l'attend un instant au lieu d'ignorer le bouton
const storyPrete = async () => { const s = story; for (let i = 0; i < 5 && !s.prete; i++) await Promise.resolve(s.travail).catch(() => 0); return s.prete; };
const raterStory = () => toast('L’image n’a pas pu être faite. Réessaie.');
actions.styleStory = v => reglerStory({ style: v }).catch(raterStory);
actions.storyNb = () => reglerStory({ nb: !story.nb }, true).catch(raterStory);
actions.storyFonce = () => reglerStory({ fonce: !story.fonce }, true).catch(raterStory);
actions.storySansPhoto = () => preparerStory(story.d).catch(raterStory);
actions.copierStory = async () => {
  if (!await storyPrete()) return;
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': story.fichier })]); toast('Copié. Dans ta story, appuie longtemps puis touche Coller.'); } catch { toast('La copie n’a pas marché. Enregistre l’image, puis ajoute-la à ta story.'); }
};
actions.partagerStory = async () => {
  if (!await storyPrete()) return; const f = story.fichier;
  if (peutPartager(f)) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = story.url; a.download = f.name; a.click(); toast('Image enregistrée. Ajoute-la dans ta story.');
};
document.addEventListener('change', async e => {
  if (e.target.id !== 'photoStory' || !e.target.files[0] || !story) return; const u = URL.createObjectURL(e.target.files[0]);
  try { await preparerStory(story.d, await lireImage(u)); } catch { toast(erreurs.photo); } finally { URL.revokeObjectURL(u); }
});

/* Cadrer la photo : un doigt la déplace, deux doigts zooment. Pendant le geste on dessine sur une toile posée sur l'image, et l'image finale se refait quand le doigt se lève. */
const doigts = new Map(); let toile = null;
const entreDoigts = () => { const [a, b] = [...doigts.values()]; return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
document.addEventListener('pointerdown', e => {
  const b = e.target.closest && e.target.closest('.story.bouge'); if (!b || doigts.size > 1 || e.button) return; e.preventDefault();
  doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
document.addEventListener('pointermove', e => {
  const v = doigts.get(e.pointerId), b = v && document.querySelector('.story.bouge'); if (!b || !story.photo) return;
  const p = story.place, avant = entreDoigts(), dx = e.clientX - v.x, dy = e.clientY - v.y, deux = doigts.size > 1; if (!toile && !deux && Math.hypot(dx, dy) < 4) return;
  v.x = e.clientX; v.y = e.clientY; if (deux && avant) p.z = fixer(p.z * entreDoigts() / avant, 1, 4);
  // la photo suit le doigt : on compte en part de ce qui dépasse
  const cadre = story.style === 'cadre', w = cadre ? 920 : STORY.l, n = story.photo, t = cadre ? fixer(w * n.naturalHeight / n.naturalWidth, 620, 930) : STORY.h;
  const r = Math.max(w / n.naturalWidth, t / n.naturalHeight) * p.z, k = STORY.l / b.clientWidth / (deux ? 2 : 1), sx = n.naturalWidth * r - w, sy = n.naturalHeight * r - t;
  if (sx > 1) p.x = fixer(p.x - dx * k / sx, 0, 1); if (sy > 1) p.y = fixer(p.y - dy * k / sy, 0, 1);
  const neuve = !toile; if (neuve) toile = document.createElement('canvas'); if (toile.parentNode !== b) b.append(toile);
  if (!toile.attend) { toile.attend = true; const z = toile; requestAnimationFrame(() => { z.attend = false; if (z === toile && story) peindreStory(z, story, .5); }); }
});
const leverDoigt = e => { if (!doigts.delete(e.pointerId) || doigts.size || !toile) return; toile = null; reglerStory({}, true).catch(raterStory); };
document.addEventListener('pointerup', leverDoigt); document.addEventListener('pointercancel', leverDoigt);
