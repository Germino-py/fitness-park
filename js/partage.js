/* L'image « Séance finie », à partager en story (demande de HMG du 29/12/2026).
   Elle est dessinée sur le téléphone et rien ne part chez nous, même la photo que la personne choisit. Sans photo par défaut : personne n'est obligé de se montrer.
   On peut la faire avant ou après l'envoi au groupe, et la retrouver plus tard dans Progrès.
   On y met la séance, le temps, les séries et la semaine, jamais un poids ni un prénom. Ses couleurs sont écrites ici parce que l'image garde les siennes dans les deux thèmes.
   La photo d'abord (demande de HMG du 31/12/2026 : elle était noyée sous un voile noir). Aucun voile sur le visage, le texte reste en bas ou au bord, et on déplace la photo du doigt. On ne retouche jamais un corps ni un visage : seulement le cadrage, la mise en page, et le noir et blanc si on le demande.
   De base, c'est son corps en 3D (demande de HMG du 01/01/2027 : « le truc de base est ton bonhomme en 3D, ou sinon tu mets ta photo »), à ses mesures s'il l'a créé, sinon le mannequin : les muscles de la séance s'allument, et on le tourne du doigt.
   Aucune mesure n'est écrite, mais c'est sa silhouette : on la voit avant de partager, et on peut montrer le mannequin à la place.
   « Transparent », comme les autocollants de Strava et de Hevy : les chiffres seuls, à coller sur sa propre story.
   Instagram couvre le haut (270 px) et le bas (320 px) d'une story : tout le texte est entre les deux. */
const STORY = { l: 1080, h: 1920, noir: '#0d0b09', clair: '#fff6ec', doux: '#eadfd3', orange: '#ff7a1a', brun: '#1f0d00', creme: '#f7f0e7', terre: '#75665a' };
const STYLES = { avatar: { carte: 'Carte', podium: 'Podium', couverture: 'Magazine', seul: 'Transparent' }, photo: { plein: 'Plein écran', verre: 'Verre', tranche: 'Affiche', cadre: 'Cadre', seul: 'Transparent' }, corps: { studio: 'Studio', papier: 'Affiche', gros: 'Gros plan', duo: 'Duo', seul: 'Transparent' }, rien: { plein: 'Mannequin', seul: 'Transparent' } };   // « rien » : un téléphone sans 3D
const AU_DOS = ['Lombaires', 'Dorsaux', 'Haut du dos', 'Trapèzes'], EN_ENTIER = ['Quadriceps', 'Adducteurs', 'Ischios', 'Fessiers'];   // une séance de dos se montre de dos. Pour le haut des jambes, pas de gros plan : tout le corps, en plus grand (un membre peut avoir 16 ans)
const TROP_PETITE = 1.4;   // au-delà, une photo agrandie pour remplir l'écran devient floue : on la met dans un cadre
const HAUT_SEUL = 640, HAUT_CORPS = 1000;
let story = null;   // { d, mode, photo, legere, geste, corps, neutre, tourne, vues, style, nb, fonce, place, url, fichier, minis, prete }

// la semaine vient de tout ce que le téléphone connaît. Le temps, lui, n'est pas dans la base : une séance partagée plus tard montre ses exercices à la place
function chiffresStory({ titre, jour, seance, data: l }, min) {
  const lu = lundiDe(jour), ici = lu === lundi(), n = l.reduce((a, e) => a + (+e.s || 0), 0), total = programme(lundi()).seances.length;
  const faites = [{ s: seance, j: jour }, ...(E.lundi === lu ? E.faites.filter(x => x.m === E.moi.id) : []), ...[...file(), ...progres || []].filter(x => lundiDe(x.jour) === lu).map(x => ({ s: x.seance, j: x.jour }))];
  const nb = new Set([...faites.map(x => x.s), ...(ici ? avanceDe(lu) : [])]).size, jours = new Set(faites.map(x => x.j));
  return { titre, muscles: travail([{ data: l }]).n, k: mouvements({ exos: l })[0] || (l[0] || {}).k, jours: [0, 1, 2, 3, 4, 5, 6].map(i => jours.has(plusJours(lu, i))),
    chiffres: [min ? [min, min > 1 ? 'minutes' : 'minute'] : [l.length, l.length > 1 ? 'exercices' : 'exercice'], [n, n > 1 ? 'séries' : 'série'], [ici && nb <= total ? nb + '/' + total : nb, ici ? 'cette semaine' : 'dans la semaine']] };
}
const lireImage = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };
const fixer = (x, a, b) => Math.min(b, Math.max(a, x));
// combien de fois la photo est agrandie pour remplir l'écran d'une story
const agrandie = p => p ? Math.max(STORY.l / p.naturalWidth, STORY.h / p.naturalHeight) : 0;

/* Tout le dessin, d'un seul coup : le même pour l'image finale, les petites vignettes et pendant que le doigt déplace la photo.
   Les polices et le mannequin sont déjà chargés par chargerStory. */
function peindreStory(z, s, taille = 1) {
  const { d, geste: pose, style, nb, fonce, place, legere } = s, photo = s.mode === 'photo' && s.photo, en3D = s.mode === 'corps' && s.corps;
  const { l, noir, clair, doux, orange, brun, creme, terre } = STORY, h = s.avatar || style !== 'seul' ? STORY.h : en3D ? HAUT_CORPS : HAUT_SEUL, c = z.getContext('2d');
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
  const logo = (x, y, hauteur, couleur) => {
    const e = hauteur / 690, m = new Path2D(moitie); c.save(); c.fillStyle = couleur;
    c.translate(x, y); c.scale(e, e); c.translate(-222, -282); c.fill(m); c.translate(627, 627); c.rotate(Math.PI); c.translate(-627, -627); c.fill(m); c.restore();
  };
  const signer = (droite, y, couleur, corps = 34) => {
    c.textAlign = 'right'; const w = ecrire('hmgfitness.fr', droite, y + corps * .33, corps, 650, couleur, -.03); c.textAlign = 'left';
    logo(droite - w - corps * .5 - 810 * corps * 1.4 / 690, y - corps * .7, corps * 1.4, orange);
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

  // le corps en 3D, centré en x, de la tête aux pieds : « y » est le haut de sa vue, « t » sa hauteur. Il n'a pas de fond, donc il passe devant le titre
  const debout = (x, y, t, quoi = '', sol = false) => { const v = vueCorps(s, quoi, t * (sol ? 1 : .8), t, sol, taille); if (v) c.drawImage(v, x - t * (sol ? .5 : .4), y, t * (sol ? 1 : .8), t); };
  const halo = (x, y, rx, ry, a) => { c.save(); c.translate(x, y); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(255,122,26,${a})`); g.addColorStop(.5, `rgba(255,122,26,${a * .28})`); g.addColorStop(1, 'rgba(255,122,26,0)'); c.fillStyle = g; c.fillRect(-rx, -rx, 2 * rx, 2 * rx); c.restore(); };
  const enGrand = (t, large, max) => Math.min(max, 100 * large / mesurer(t, 100, 780, -.055));   // la taille qui donne cette largeur
  const surDeux = (x, y, large, corps, couleur) => { const l = ['']; for (const m of d.titre.split(' ')) { const t = (l.at(-1) + ' ' + m).trim(); if (l.at(-1) && mesurer(t, corps, 550, -.025) > large && l.length < 2) l.push(m); else l[l.length - 1] = t; } l.forEach((t, i) => { let u = corps; while (u > 28 && mesurer(t, u, 550, -.025) > large) u -= 2; ecrire(t, x, y + i * corps * 1.16, u, 550, couleur, -.025); }); return l.length; };
  const pied = (fort, faible, bord) => { chiffres(80, 1452, 88, fort, faible); jours(82, 1576, bord, fort); signer(1000, 1576, fort); };

  // Quatre compositions plein pied. Les textes et le H restent entre 250 et 1 580 px.
  if (s.avatar) {
    const { nuit, blanc, feu, or, glace, bleu, encre } = s.teintes;
    const vue = en3D && vueCorps(s, '', 1080, 1350, false, taille) || pose;
    if (!vue) throw new Error('Avatar indisponible');
    const silhouette = (x, y, t) => c.drawImage(vue, x - t * .4, y, t * .8, t);
    const centre = (mot, y, u, couleur, esp = -.04) => {
      c.textAlign = 'center'; ecrire(mot, 540, y, u, 750, couleur, esp); c.textAlign = 'left';
    };
    const degrade = (g, ...tons) => { tons.forEach((v, i) => g.addColorStop(i / (tons.length - 1), v)); return g; };
    const fond = couleur => { c.fillStyle = couleur; c.fillRect(0, 0, l, h); };
    const disque = (x, y, a, b, couleur) => { c.fillStyle = couleur; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
    const forme = (trace, couleur) => { c.fillStyle = couleur; c.fill(new Path2D(trace)); };
    if (style === 'carte') {
      fond(degrade(c.createLinearGradient(0, 0, l, h), nuit, encre, nuit));
      const metal = degrade(c.createLinearGradient(104, 228, 1000, 1460), or, blanc, feu, or, blanc, feu);
      const carte = new Path2D('M540 172 L902 231 996 327 996 1320 895 1496 540 1662 185 1496 84 1320 84 327 178 231Z');
      c.save(); c.clip(carte);
      fond(degrade(c.createRadialGradient(540, 826, 52, 540, 826, 658), or, feu, nuit));
      c.globalAlpha = .24;
      for (let i = -4; i < 10; i++) {
        c.save(); c.translate(0, i * 164); forme('M0 0 L540 428 1080 0 1080 124 540 470 0 124Z', nuit); c.restore();
      }
      c.globalAlpha = 1;
      forme('M0 0H1080V462L540 372 0 462Z M0 1180L540 1430 1080 1180V1800H0Z', nuit);
      c.strokeStyle = metal; c.lineWidth = 28; c.stroke(carte);
      c.translate(540, 917); c.scale(.934, .954); c.translate(-540, -917); c.lineWidth = 3; c.stroke(carte); c.restore();
      logo(179, 287, 85, metal); centre('HMG Fitness', 344, 62, blanc);
      for (let i = 0; i < 3; i++) {
        c.save(); c.translate(785 + i * 32, 302); forme('M0 56L24 0H45L21 56Z', metal); c.restore();
      }
      disque(540, 1374, 228, 23, nuit); silhouette(540, 292, 1167);
      centre('hmgfitness.fr', 1504, 50, or);
    } else if (style === 'podium') {
      fond(degrade(c.createLinearGradient(0, 0, 0, h), nuit, bleu, nuit));
      c.globalAlpha = .42;
      const faisceau = degrade(c.createLinearGradient(0, 0, 0, 1350), blanc, glace, bleu);
      forme('M64 0H158L968 1370H294Z M1016 0H922L112 1370H786Z', faisceau);
      c.globalAlpha = 1;
      for (const x of [70, 1010]) {
        const lueur = c.createRadialGradient(x, 570, 0, x, 570, 206);
        lueur.addColorStop(0, blanc); lueur.addColorStop(.15, glace + '88'); lueur.addColorStop(1, glace + '00');
        disque(x, 570, 206, 206, lueur);
        c.fillStyle = glace; c.fillRect(x, 570, 6, 694);
        disque(x, 570, 9, 9, blanc);
      }
      const socle = degrade(c.createLinearGradient(72, 0, 1008, 0), bleu, nuit, encre, nuit, bleu);
      disque(540, 1480, 468, 99, socle); c.fillStyle = socle; c.fillRect(72, 1330, 936, 150);
      disque(540, 1330, 468, 99, glace);
      disque(540, 1320, 468, 98, degrade(c.createLinearGradient(0, 1222, 0, 1418), blanc, glace, bleu));
      disque(540, 1336, 176, 21, encre);
      logo(221, 272, 78, blanc); ecrire('HMG Fitness', 339, 339, 78, 750, blanc, -.045);
      silhouette(540, 303, 1115); centre('hmgfitness.fr', 1521, 62, blanc);
    } else if (style === 'couverture') {
      fond(blanc);
      forme('M1080 238V1592L0 1832V1280Z', feu);
      logo(64, 273, 63, nuit); ecrire('HMG Fitness', 160, 327, 56, 750, nuit, -.04);
      c.fillStyle = nuit; c.fillRect(64, 359, 952, 6);
      const u = enGrand('STYLE', 976, 390);
      ecrire('STYLE', 50, 392 + u * .72, u, 780, nuit, -.055);
      c.save(); c.translate(166, 1338); c.rotate(-Math.PI / 2);
      ecrire('MON AVATAR', 0, 0, enGrand('MON AVATAR', 580, 110), 780, nuit, -.055); c.restore();
      silhouette(640, 396, 1180);
      ecrire('hmgfitness.fr', 63, 1542, 61, 750, nuit, -.035);
    } else {
      silhouette(540, 158, 1350);
      c.beginPath(); c.roundRect(124, 1440, 832, 122, 61); c.fillStyle = nuit; c.fill();
      c.strokeStyle = blanc; c.lineWidth = 5; c.stroke();
      logo(173, 1468, 66, feu); ecrire('HMG Fitness', 273, 1517, 48, 750, blanc, -.04);
      c.textAlign = 'right'; ecrire('hmgfitness.fr', 902, 1517, 45, 650, feu, -.03); c.textAlign = 'left';
    }
    return;
  }

  if (en3D && style === 'seul') {
    const encre = fonce ? brun : clair; debout(212, -28, 1060); if (!fonce) ombre(22, .7);
    ecrire('Séance', 436, 250, 168, 750, encre, -.045); ecrire('finie.', 436, 404, 168, 750, orange, -.045); const n = surDeux(442, 480, 600, 46, encre); chiffres(440, 620 + (n - 1) * 46, 100, encre, encre); jours(442, 790 + (n - 1) * 30, encre, encre); signer(764, 890 + (n - 1) * 20, encre, 40); return;
  }
  if (en3D && style === 'papier') {   // une affiche claire : le titre monte derrière l'épaule
    c.fillStyle = creme; c.fillRect(0, 0, l, h); halo(660, 800, 620, 760, .34);
    c.save(); c.translate(326, 1196); c.rotate(-Math.PI / 2); const u = enGrand('Séance', 920, 350); ecrire('Séance', 0, 0, u, 780, brun, -.055); c.restore();
    debout(690, 232, 1200); ecrire('finie.', 72, 1386, 196, 780, orange, -.05);
    titre(82, 1466, 916, brun, 48); ecrire(d.chiffres.map(x => x.join(' ')).slice(0, 2).join(', '), 82, 1558, 38, 550, terre, -.015); signer(1000, 1545, brun); return;
  }
  if (en3D) {
    c.fillStyle = noir; c.fillRect(0, 0, l, h);
    if (style === 'studio') {   // « Séance » passe derrière la personne, « finie. » devant elle
      halo(540, 640, 760, 700, .42); const u = enGrand('Séance', 980, 340); ecrire('Séance', 40, 600, u, 780, clair, -.055);
      debout(540, 262, 1160, '', true); voile(c.createLinearGradient(0, 1080, 0, 1400), [[0, 0], [.75, .8], [1, .96]], 0, 1080, l, h - 1080);
      c.textAlign = 'right'; ombre(40, .45); ecrire('finie.', 1004, 1250, 230, 780, orange, -.055); c.shadowBlur = 0; c.shadowColor = 'transparent'; c.textAlign = 'left'; titre(82, 1334, 916, doux); pied(clair, doux, 'rgba(255,255,255,.42)'); return;
    }
    if (style === 'duo') {
      halo(540, 800, 800, 620, .34); for (const x of [300, 780]) halo(x, 1262, 300, 74, .95); debout(300, 352, 1010, 'face'); debout(780, 352, 1010, 'dos');
      fini(76, 392, 142); titre(82, 1352, 916, doux); pied(clair, doux, 'rgba(255,255,255,.42)'); return;
    }
    // gros plan : le muscle qui a le plus travaillé
    const fort = musclePhare(d); halo(540, 760, 900, 900, .3); if (EN_ENTIER.includes(fort)) debout(540, 150, 1480); else { const v = vueCorps(s, 'gros', l, 1500, false, taille); if (v) c.drawImage(v, 0, 0, l, 1500); }
    voile(c.createLinearGradient(0, 860, 0, 1420), [[0, 0], [.6, .72], [1, .97]], 0, 860, l, h - 860);
    ecrire('Séance finie.', 82, 1130, 54, 600, clair, -.025); const gros = (fort || 'Séance') + '.'; ecrire(gros, 74, 1284, enGrand(gros, 930, 200), 780, orange, -.05); titre(82, 1352, 916, doux, 46); pied(clair, doux, 'rgba(255,255,255,.42)'); return;
  }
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
/* ---------- le corps en 3D. Il se dessine dans un canvas caché, et chaque vue est recopiée : l'image, les vignettes et le doigt s'en servent */
const musclePhare = d => Object.entries(d.muscles || {}).reduce((a, x) => x[1] > a[1] ? x : a, ['', 0])[0];
const angleCorps = (d, quoi) => { if (quoi === 'face') return .32; if (quoi === 'dos') return Math.PI - .32; if (quoi === 'gros') return Corps.VUE[musclePhare(d)] ?? .25; const m = Object.entries(d.muscles || {}), dos = m.reduce((a, [g, n]) => a + (AU_DOS.includes(g) ? n : 0), 0), tout = m.reduce((a, x) => a + x[1], 0); return dos > tout / 2 ? Math.PI + .42 : .42; };
function vueCorps(s, quoi, l, h, sol, taille) {
  const r = Math.min(1, taille < .3 ? .4 : taille), cle = [quoi, l, h, sol, r].join(), v = s.vues; if (v[cle]) return v[cle];
  const a = Math.round(l * r), b = Math.round(h * r), cv = s.corps.photographier(a, b, { angle: angleCorps(s.d, quoi) + s.tourne, muscle: quoi === 'gros' ? musclePhare(s.d) : '', sol, recul: quoi === 'gros' ? 1.5 : 1 }); if (!cv) return null;
  const z = document.createElement('canvas'); z.width = a; z.height = b; z.getContext('2d').drawImage(cv, 0, 0); return v[cle] = z;
}
const avecLimite = (p, ms) => Promise.race([p, new Promise((_, non) => setTimeout(() => non(new Error('trop long')), ms))]);
async function monterStory(s) {
  lacherStory(s);
  // L'avatar ne lit que les réglages et la silhouette déjà sur ce téléphone.
  if (!s.avatar && progres === null) {
    const r = await avecLimite(Api.appel('progres'), 5000).catch(() => ({ err: 'reseau' }));
    if (!r.err) { progres = r.seances; rangerMesures(r.mesures); }
  }
  if (story !== s || !surStory()) return;
  const m = sexe(), valeurs = !exemple && monCorps(), moi = valeurs && !s.neutre;
  s.mien = !!valeurs;
  const tenue = allure(), style = s.avatar && !valeurs && !Object.keys(tenue).length
    ? { haut: 'ajuste', bas: 'bermuda', tissu: 'braise', tissuBas: 'encre', baskets: 'craie' } : tenue;
  const cv = s.toile = document.createElement('canvas');
  cv.className = 'coulisse'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv);
  const fort = Math.max(...Object.values(s.d.muscles || {}), 1);
  const perdu = () => {
    if (s.toile !== cv || !s.corps) return;
    lacherStory(s);
    if (story === s && surStory()) reglerStory({}, true).catch(raterStory);
  };
  const montage = Corps.monter(cv, {
    modele: m, immobile: true, perdu,
    mesures: moi ? valeurs : s.avatar ? { ...Forme.DEPART[m], allure: style } : null,
    couleurs: moi || s.avatar ? couleursCorps(style) : null,
    forces: Corps.GROUPES.map(g => { const n = (s.d.muscles || {})[g]; return n ? .3 + .34 * n / fort : 0; })
  });
  const c = await avecLimite(montage, 9000).catch(() => null);
  if (!c || story !== s || s.toile !== cv || !surStory() || (s.avatar && !c.forme)) {
    cv.remove();
    if (s.toile === cv) s.toile = null;
    // Un chargement peut se terminer après la fermeture ou après le délai.
    montage.then(v => v?.arreter()).catch(() => {});
    return;
  }
  s.corps = c; s.sorte = moi && c.forme ? 'mien' : 'mannequin';
}
function lacherStory(s = story) {
  if (!s) return;
  const c = s.corps; s.corps = null; s.vues = {};
  s.toile?.remove(); s.toile = null; c?.arreter();
}
function quitterStory() {
  lacherStory();
  if (story?.url) URL.revokeObjectURL(story.url);
  story = null; doigts.clear(); toile = null;
}
// Le retour du téléphone et un appui hors de la feuille la ferment aussi.
new MutationObserver(() => {
  if (story && !document.querySelector('.feuille[data-nom=story]')) quitterStory();
}).observe(document.getElementById('app'), { childList: true });

async function chargerStory(d, avatar) {
  await Promise.allSettled([550, 650, 700, 750].map(p => document.fonts.load(p + ' 50px "Host Grotesk"', 'é')));
  if (avatar) return lireImage(`img/corps/avatar-${sexe()}.webp?v=1`).catch(() => null);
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
  const b = await (s.travail = enImage(z, seul ? 'image/png' : 'image/jpeg')); if (story !== s || !surStory() || n !== s.tour) return false;   // un autre réglage est passé devant
  if (s.url) URL.revokeObjectURL(s.url); s.url = URL.createObjectURL(b); s.fichier = new File([b], (s.avatar ? 'avatar-hmg' : 'seance-finie') + (seul ? '.png' : '.jpg'), { type: b.type }); s.prete = true; return true;
}
const stylesDe = s => STYLES[s.avatar ? 'avatar' : s.mode === 'photo' ? 'photo' : s.corps ? 'corps' : 'rien'];
const vignettes = s => Object.keys(stylesDe(s)).map(style => { const z = document.createElement('canvas'); peindreStory(z, { ...s, style }, style === 'seul' ? .16 : .15); return [style, z.toDataURL('image/' + (style === 'seul' ? 'png' : 'jpeg'), .85)]; });
const surStory = () => feuille && feuille.nom === 'story';
const styleDe = s => s.avatar ? s.styleCorps : s.mode === 'photo' ? s.stylePhoto : s.corps ? s.styleCorps : s.style === 'seul' ? 'seul' : 'plein';
async function preparerStory(d, avatar = false) {   // la feuille s'ouvre tout de suite, l'image arrive dès que le corps est prêt
  if (story) quitterStory();
  const style = avatar ? 'carte' : 'studio';
  const s = story = { d, avatar, mode: 'corps', photo: null, corps: null, neutre: false, tourne: 0, vues: {}, nb: false, fonce: false, place: { z: 1, x: .5, y: .3 }, styleCorps: style, stylePhoto: 'plein', style, minis: [] };
  ouvrir({ nom: 'story', avatar });
  if (avatar) {
    const css = getComputedStyle(document.documentElement), ton = nom => css.getPropertyValue('--' + nom).trim();
    s.teintes = { nuit: ton('nuit'), blanc: ton('sur-nuit'), feu: ton('b'), or: ton('or'), glace: ton('story-glace'), bleu: ton('story-bleu'), encre: ton('story-encre') };
  }
  [s.geste] = await Promise.all([chargerStory(d, avatar), monterStory(s)]); if (story !== s) return; if (!surStory()) return lacherStory();
  s.style = styleDe(s); await reglerStory({}, true);
}
async function mettrePhoto(photo, s) {
  if (s !== story || s.avatar || !surStory()) return;
  Object.assign(s, { photo, legere: alleger(photo), mode: 'photo', nb: false, place: { z: 1, x: .5, y: .3 }, stylePhoto: agrandie(photo) > TROP_PETITE ? 'cadre' : s.stylePhoto === 'cadre' ? 'plein' : s.stylePhoto }); await reglerStory({ style: styleDe(s) }, true);
}
async function reglerStory(neuf, minis) {
  const s = story; Object.assign(s, neuf);
  if (s.avatar && !s.corps && !s.geste) { s.erreur = true; dessinerFeuille(); return; }
  if (!s.avatar && s.mode === 'corps' && !s.corps && s.style !== 'seul') s.style = 'plein'; if (minis) s.minis = vignettes(s);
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
actions.storyAvatar = () => {
  $('#toast').hidden = true;
  preparerStory({}, true).catch(raterStory);
};
feuilles.story = () => {
  const { d, avatar, mode, photo: laPhoto, corps, mien, neutre, style, nb, fonce, minis, url } = story, photo = mode === 'photo' && laPhoto, seul = style === 'seul', petite = photo && !['cadre', 'seul'].includes(style) && agrandie(photo) * story.place.z > TROP_PETITE;
  const titre = avatar ? 'Ton avatar en story' : 'Ta séance en image';
  const choix = avatar ? '' : H`<div class="bascule" role="group" aria-label="Sur l’image"><button class="${photo ? '' : 'y'}" data-a="storyCorps" aria-pressed="${photo ? 'false' : 'true'}">${mien && !neutre ? 'Mon corps 3D' : 'Corps 3D'}</button>${laPhoto ? H`<button class="${photo ? 'y' : ''}" data-a="storyPhoto" aria-pressed="${photo ? 'true' : 'false'}">Ma photo</button>` : H`<label>Ma photo<input type="file" id="photoStory" accept="image/*" hidden></label>`}</div>`;
  if (!url) return H`<h2>${titre}</h2>${choix}<div class="story attend" role="status"><p>${story.erreur ? 'Image indisponible. Réessaie avec du réseau.' : avatar ? 'Ton avatar arrive…' : 'Ton corps en 3D arrive…'}</p></div><button class="btn v" data-a="fermer">Fermer</button>`;
  const apercu = H`<h2>${titre}</h2>${choix}<div class="${'story' + (avatar ? ' portrait' : '') + (seul ? ' seul' + (fonce ? ' fonce' : '') + (!avatar && !photo && corps ? ' debout' : '') : '') + (photo && !seul ? ' bouge' : !photo && corps ? ' bouge tourne' : '')}"><img class="story" src="${url}" draggable="false" alt="${avatar ? `Avatar en pied. ${stylesDe(story)[style]}. HMG Fitness, hmgfitness.fr.` : `Séance finie. ${d.titre}. ${d.chiffres.map(x => x.join(' ')).join(', ')}.`}"></div>
  <div class="styles" role="group" aria-label="Style de l’image">${minis.map(([k, src]) => H`<button class="${k === style ? 'y' : ''}" data-a="styleStory" data-v="${k}" aria-pressed="${k === style ? 'true' : 'false'}"><span class="${k === 'seul' ? 'seul' + (fonce ? ' fonce' : '') : ''}"><img src="${src}" alt=""></span>${stylesDe(story)[k]}</button>`)}</div>
  `;
  if (avatar) return H`${apercu}
    <p class="doux">${corps ? 'Glisse le doigt pour tourner ton avatar.' : 'Sans la 3D, un mannequin en image fixe prend le relais.'} ${seul ? 'Ajoute cette image sur ta photo dans ta story.' : ''}</p>
    ${peutPartager(story.fichier) ? H`<button class="btn" data-a="partagerStory">${ico('partage')}Partager</button>` : ''}
    <div class="deux-boutons">${seul && peutCopier() ? H`<button class="btn s" data-a="copierStory">${ico('copier')}Copier</button>` : ''}<button class="btn s" data-a="enregistrerStory">Enregistrer</button></div>
    ${mien && corps ? H`<button class="puce s" data-a="storyNeutre">${neutre ? 'Montrer ma silhouette' : 'Montrer le mannequin'}</button>` : ''}
    <button class="btn v" data-a="fermer">Fermer</button>`;
  return H`${apercu}
  ${seul ? H`<p class="doux">Copie-la, ouvre ta story avec ta photo ou ta vidéo, appuie longtemps sur l’écran, puis touche Coller.</p>` : ''}
  ${seul && peutCopier() ? H`<button class="btn" data-a="copierStory">${ico('copier')}Copier</button><button class="btn s" data-a="partagerStory">${ico('partage')}Enregistrer l’image</button>` : H`<button class="btn" data-a="partagerStory">${ico('partage')}${peutPartager(story.fichier) ? 'Partager' : 'Enregistrer l’image'}</button>`}
  ${seul || photo || mien && corps ? H`<div class="reglages">${seul ? H`<button class="puce s" data-a="storyFonce">${fonce ? 'Texte clair' : 'Texte foncé'}</button>` : photo ? H`<button class="puce s" data-a="storyNb">${nb ? 'En couleur' : 'Noir et blanc'}</button>` : ''}${photo ? H`<label class="puce s">Changer<input type="file" id="photoStory" accept="image/*" hidden></label><button class="puce s" data-a="storySansPhoto">Retirer</button>` : mien && corps ? H`<button class="puce s" data-a="storyNeutre">${neutre ? 'Montrer mon corps' : 'Montrer le mannequin'}</button>` : ''}</div>` : ''}
  ${petite ? H`<p class="doux">Cette photo est petite : elle sera plus nette avec le style Cadre.</p>` : photo ? seul ? '' : H`<p class="doux">Glisse la photo pour la cadrer, écarte deux doigts pour zoomer. Elle reste sur ton téléphone. Vérifie que personne d’autre n’est dessus.</p>`
    : !corps ? H`<p class="doux">Ton corps en 3D n’a pas pu se charger. Reviens avec du réseau, ou mets ta photo.</p>` : mien ? H`<p class="doux">Glisse le doigt pour tourner le corps. Les muscles de ta séance sont allumés. ${neutre ? '' : 'C’est ta silhouette, sans aucun chiffre de ton corps.'}</p>`
      : vue.nom === 'joue' ? H`<p class="doux">Glisse le doigt pour le tourner. Et si c’était toi ? Une fois ta séance envoyée, crée ton corps en 3D dans Progrès.</p>` : H`<div class="carte a-toi"><div><b>Et si c’était toi ?</b><small>Entre tes mesures : le corps prend ta forme, ici aussi.</small></div><button class="puce" data-a="creerDepuisStory">Créer</button></div>`}<button class="btn v" data-a="fermer">Fermer</button>`;
};
const peutCopier = () => !!(navigator.clipboard && navigator.clipboard.write && window.ClipboardItem);
// juste après un réglage, l'image se termine encore : on l'attend un instant au lieu d'ignorer le bouton
const storyPrete = async () => { const s = story; for (let i = 0; i < 5 && !s.prete; i++) await Promise.resolve(s.travail).catch(() => 0); return story === s && s.prete; };
const raterStory = () => toast('L’image n’a pas pu être faite. Réessaie.');
actions.styleStory = v => reglerStory({ style: v, [story.mode === 'photo' ? 'stylePhoto' : 'styleCorps']: v }).catch(raterStory);
const changerMode = mode => { story.mode = mode; return reglerStory({ style: styleDe(story) }, true).catch(raterStory); };
actions.storyCorps = () => changerMode('corps');
actions.storyPhoto = () => changerMode('photo');
actions.storyNeutre = () => {
  const s = story; s.neutre = !s.neutre;
  // Retirer la silhouette et son fichier avant de proposer le mannequin.
  s.prete = false; s.tour++; URL.revokeObjectURL(s.url); s.url = null; s.fichier = null;
  dessinerFeuille();
  monterStory(s).then(() => {
    if (story === s && surStory()) return reglerStory({ style: styleDe(s) }, true);
  }).catch(raterStory);
};
actions.creerDepuisStory = () => { lacherStory(); feuille = null; const v = $('.voile'); if (v) v.remove(); actions.creerCorps(); };
actions.storyNb = () => reglerStory({ nb: !story.nb }, true).catch(raterStory);
actions.storyFonce = () => reglerStory({ fonce: !story.fonce }, true).catch(raterStory);
actions.storySansPhoto = () => { story.photo = story.legere = null; return changerMode('corps'); };
actions.copierStory = async () => {
  if (!await storyPrete()) return;
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': story.fichier })]); toast('Copié. Dans ta story, appuie longtemps puis touche Coller.'); } catch { toast('La copie n’a pas marché. Enregistre l’image, puis ajoute-la à ta story.'); }
};
actions.partagerStory = async () => {
  if (!await storyPrete()) return; const f = story.fichier;
  if (peutPartager(f)) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  return actions.enregistrerStory();
};
actions.enregistrerStory = async () => {
  if (!await storyPrete()) return;
  const a = document.createElement('a'); a.href = story.url; a.download = story.fichier.name; a.click(); toast('Image enregistrée. Ajoute-la dans ta story.');
};
document.addEventListener('change', async e => {
  if (e.target.id !== 'photoStory' || !e.target.files[0] || !story) return; const u = URL.createObjectURL(e.target.files[0]);
  try { const s = story; await mettrePhoto(await lireImage(u), s); } catch { toast(erreurs.photo); } finally { URL.revokeObjectURL(u); }
});

/* Tourner le corps, ou cadrer la photo : un doigt la déplace, deux doigts zooment. Pendant le geste on dessine sur une toile posée sur l'image, et l'image finale se refait quand le doigt se lève. */
const doigts = new Map(); let toile = null;
const entreDoigts = () => { const [a, b] = [...doigts.values()]; return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
document.addEventListener('pointerdown', e => {
  const b = e.target.closest && e.target.closest('.story.bouge'); if (!b || doigts.size > 1 || e.button) return; e.preventDefault();
  doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
document.addEventListener('pointermove', e => {
  const v = doigts.get(e.pointerId), b = v && document.querySelector('.story.bouge'); if (!b) return;
  const p = story.place, avant = entreDoigts(), dx = e.clientX - v.x, dy = e.clientY - v.y, deux = doigts.size > 1; if (!toile && !deux && Math.hypot(dx, dy) < 4) return;
  if (story.mode === 'corps') { v.x = e.clientX; v.y = e.clientY; if (!story.corps) return; story.tourne += dx * .011 / (deux ? 2 : 1); story.vues = {}; return dessinerGeste(b); }
  v.x = e.clientX; v.y = e.clientY; if (deux && avant) p.z = fixer(p.z * entreDoigts() / avant, 1, 4);
  // la photo suit le doigt : on compte en part de ce qui dépasse
  const cadre = story.style === 'cadre', w = cadre ? 920 : STORY.l, n = story.photo, t = cadre ? fixer(w * n.naturalHeight / n.naturalWidth, 620, 930) : STORY.h;
  const r = Math.max(w / n.naturalWidth, t / n.naturalHeight) * p.z, k = STORY.l / b.clientWidth / (deux ? 2 : 1), sx = n.naturalWidth * r - w, sy = n.naturalHeight * r - t;
  if (sx > 1) p.x = fixer(p.x - dx * k / sx, 0, 1); if (sy > 1) p.y = fixer(p.y - dy * k / sy, 0, 1);
  dessinerGeste(b);
});
function dessinerGeste(b) {
  toile ??= document.createElement('canvas'); if (toile.parentNode !== b) b.append(toile);
  if (!toile.attend) { toile.attend = true; const z = toile; requestAnimationFrame(() => { z.attend = false; if (z === toile && story) peindreStory(z, story, .5); }); }
}
const leverDoigt = e => { if (!doigts.delete(e.pointerId) || doigts.size || !toile) return; toile = null; reglerStory({}, true).catch(raterStory); };
document.addEventListener('pointerup', leverDoigt); document.addEventListener('pointercancel', leverDoigt);
