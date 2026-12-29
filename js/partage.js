/* L'image « Séance finie », à partager en story (demande de HMG du 29/12/2026).
   Elle est dessinée sur le téléphone et rien ne part chez nous, même la photo que la personne choisit. Sans photo par défaut : personne n'est obligé de se montrer.
   On y met la séance, le temps, les séries et la semaine, jamais un poids ni un prénom. Ses couleurs sont écrites ici parce que l'image reste sombre dans les deux thèmes.
   Instagram couvre le haut (270 px) et le bas (320 px) d'une story : tout le texte est entre les deux. */
const STORY = { l: 1080, h: 1920, noir: '#0d0b09', clair: '#fff6ec', doux: '#eadfd3', orange: '#ff7a1a', brun: '#1f0d00' };
let story = null;   // { d, url, fichier, photo }

function chiffresStory(c) {
  const l = Seance.bilan(c), n = l.reduce((a, e) => a + e.s, 0), min = Seance.minutesFaites(c), ids = new Set([...miennes().map(x => x.s), c.sid]), total = programme().seances.length, jours = new Set([...miennes().map(x => x.j), c.jour]);
  return { titre: c.titre, k: mouvements({ exos: l })[0] || (l[0] || {}).k, jours: [0, 1, 2, 3, 4, 5, 6].map(i => jours.has(plusJours(lundi(), i))),
    chiffres: [min ? [min, min > 1 ? 'minutes' : 'minute'] : [l.length, l.length > 1 ? 'exercices' : 'exercice'], [n, n > 1 ? 'séries' : 'série'], [ids.size <= total ? ids.size + '/' + total : ids.size, 'cette semaine']] };
}
const lireImage = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };
async function dessinerStory(d, photo) {
  const { l, h, noir, clair, doux, orange, brun } = STORY, z = document.createElement('canvas'), c = z.getContext('2d'); z.width = l; z.height = h;
  await Promise.all([500, 650, 700, 750].map(p => document.fonts.load(p + ' 50px "Host Grotesk"', 'é')));
  const ecrire = (t, x, y, taille, gras, couleur, serre = 0) => { c.font = `${gras} ${taille}px "Host Grotesk",system-ui,sans-serif`; if ('letterSpacing' in c) c.letterSpacing = serre * taille + 'px'; c.fillStyle = couleur; c.fillText(t, x, y); return c.measureText(t).width; };
  const degrade = (g, arrets) => { for (const [p, a] of arrets) g.addColorStop(p, `rgba(13,11,9,${a})`); c.fillStyle = g; c.fillRect(0, 0, l, h); };
  c.fillStyle = noir; c.fillRect(0, 0, l, h);
  if (photo) {
    const r = Math.max(l / photo.naturalWidth, h / photo.naturalHeight), w = photo.naturalWidth * r, t = photo.naturalHeight * r;
    c.drawImage(photo, (l - w) / 2, (h - t) / 2, w, t); degrade(c.createLinearGradient(0, 0, 0, h), [[0, .9], [.3, .78], [.365, .7], [.47, 0], [.54, 0], [.66, .82], [.8, .94], [1, .98]]);
  } else {
    c.save(); c.translate(540, 1150); c.scale(1, .68); const g = c.createRadialGradient(0, 0, 0, 0, 0, 620); g.addColorStop(0, 'rgba(255,122,26,.4)'); g.addColorStop(1, 'rgba(255,122,26,0)'); c.fillStyle = g; c.fillRect(-540, -620, l, 1240); c.restore();
    const i = EXOS.par[d.k] && await lireImage(EXOS.image(d.k, modele(d.k), 'pose')).catch(() => null);
    if (i) { const r = Math.min(620 / i.naturalWidth, 510 / i.naturalHeight), w = i.naturalWidth * r, t = i.naturalHeight * r; c.globalCompositeOperation = 'screen'; c.drawImage(i, (l - w) / 2, 1000 - t / 2, w, t); c.globalCompositeOperation = 'source-over'; }
  }
  ecrire('Séance', 80, 429, 176, 750, clair, -.045); ecrire('finie.', 80, 583, 176, 750, orange, -.045);
  let taille = 50; while (taille > 34 && ecrire(d.titre, 0, -200, taille, 500, doux, -.03) > 920) taille -= 2;
  let titre = d.titre; while (titre.length > 1 && ecrire(titre, 0, -200, taille, 500, doux, -.03) > 920) titre = titre.replace(/…$/, '').slice(0, -1).trimEnd() + '…';
  ecrire(titre, 84, 680, taille, 500, doux, -.03);
  let x = 80; for (const [n, mot] of d.chiffres) x += 64 + Math.max(ecrire(String(n), x, 1356, 112, 700, clair, -.05), ecrire(mot, x, 1411, 36, 500, doux, -.02));
  c.fillStyle = 'rgba(255,255,255,.24)'; c.fillRect(80, 1462, 920, 2);
  c.textAlign = 'center'; [...'LMMJVSD'].forEach((j, i) => { const fait = d.jours[i], a = 112 + i * 76; c.beginPath(); c.arc(a, 1532, 31, 0, 7); c.lineWidth = 2; c.strokeStyle = fait ? orange : 'rgba(255,255,255,.3)'; c.stroke(); if (fait) { c.fillStyle = orange; c.fill(); } ecrire(j, a, 1543, 30, 650, fait ? brun : '#cbbdaf'); });
  c.textAlign = 'right'; const w = ecrire('hmgfitness.fr', 1000, 1544, 36, 650, clair, -.03); c.textAlign = 'left';
  const e = 50 / 690, m = new Path2D(moitie); c.fillStyle = orange;
  c.save(); c.translate(1000 - w - 18 - 810 * e, 1507); c.scale(e, e); c.translate(-222, -282); c.fill(m); c.translate(627, 627); c.rotate(Math.PI); c.translate(-627, -627); c.fill(m); c.restore();
  return new Promise((oui, non) => z.toBlob(b => b ? oui(b) : non(new Error('image')), 'image/jpeg', .92));
}
async function preparerStory(d, photo) {
  const b = await dessinerStory(d, photo); if (story) URL.revokeObjectURL(story.url);
  story = { d, photo, url: URL.createObjectURL(b), fichier: new File([b], 'seance-finie.jpg', { type: 'image/jpeg' }) }; ouvrir({ nom: 'story' });
}
const peutPartager = f => { try { return !!navigator.share && !!navigator.canShare && navigator.canShare({ files: [f] }); } catch { return false; } };
actions.story = async () => { if (!cours) return; garderMot(); try { await preparerStory(chiffresStory(cours)); } catch { toast('L’image n’a pas pu être faite. Réessaie.'); } };
feuilles.story = () => H`<h2>Ta séance en image</h2><img class="story" src="${story.url}" alt="${`Séance finie. ${story.d.titre}. ${story.d.chiffres.map(x => x.join(' ')).join(', ')}.`}"><p class="doux">${story.photo ? 'Ta photo reste sur ton téléphone. Vérifie que personne d’autre n’est dessus.' : 'Tu peux y mettre ta photo. Elle reste sur ton téléphone.'}</p>
  <button class="btn" data-a="partagerStory">${ico('partage')}${peutPartager(story.fichier) ? 'Partager' : 'Enregistrer l’image'}</button><label class="btn s">${ico('image')}${story.photo ? 'Changer la photo' : 'Mettre ma photo'}<input type="file" id="photoStory" accept="image/*" hidden></label>${story.photo ? H`<button class="btn v" data-a="storySansPhoto">Retirer ma photo</button>` : ''}<button class="btn v" data-a="fermer">Fermer</button>`;
actions.storySansPhoto = () => preparerStory(story.d);
actions.partagerStory = async () => {   // l'image est déjà prête : un iPhone refuse le partage si on la fabrique après l'appui
  const f = story.fichier;
  if (peutPartager(f)) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = story.url; a.download = f.name; a.click(); toast('Image enregistrée. Ajoute-la dans ta story.');
};
document.addEventListener('change', async e => {
  if (e.target.id !== 'photoStory' || !e.target.files[0] || !story) return; const u = URL.createObjectURL(e.target.files[0]);
  try { await preparerStory(story.d, await lireImage(u)); } catch { toast(erreurs.photo); } finally { URL.revokeObjectURL(u); }
});
