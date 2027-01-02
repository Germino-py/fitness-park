// La planche du vestiaire de l'avatar (img/corps/vestiaire-<h|f>.webp) : chaque vêtement et chaque accessoire, photographié dans la vraie vue 3D.
// À refaire quand une pièce change ou s'ajoute, puis augmenter son ?v= dans js/avatar.js (avatarVitrine).
// node outils/corps/vestiaire.js [h|f] [dossier]     (Playwright : PLAYWRIGHT=/chemin si besoin)
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), racine = path.join(__dirname, '..', '..');
const sortes = { js: 'text/javascript;charset=utf-8', html: 'text/html', css: 'text/css', webp: 'image/webp', svg: 'image/svg+xml' };
const serveur = http.createServer((q, r) => { const f = path.join(racine, path.normalize(decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'))); if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': sortes[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(f => serveur.listen(0, '127.0.0.1', f));
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), ici = `http://127.0.0.1:${serveur.address().port}/`;
  await Promise.all((process.argv[2] ? [process.argv[2]] : ['h', 'f']).map(async m => {
    const p = await b.newPage({ viewport: { width: 400, height: 660 } });
    await p.route('**/*', r => r.request().url().startsWith(ici) ? r.continue() : r.abort()); p.on('pageerror', e => console.log(e.message)); await p.goto(ici);
    const u = await p.evaluate(async m => {
      Api.garder('avatar', m); const C = 216, N = 7, D = C * 2;
      const l = Object.entries(avatarRayons()).flatMap(([q, v]) => v.map(([k]) => [q, k]));
      const s = document.createElement('canvas'); s.width = C * N; s.height = C * Math.ceil(l.length / N); const x = s.getContext('2d'); x.imageSmoothingQuality = 'high';
      const cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:300px;height:300px;z-index:99'; document.body.append(cv);
      const base = { cheveux: '2', peau: '3', coiffure: m === 'h' ? 'fondu' : 'tresses', haut: 'ajuste', bas: 'court', tissu: 'braise', tissuBas: 'nuit' };
      // [angle, zone regardée (COTES dans js/corps.js), recul, part gardée en haut au milieu]
      const vues = { tenue: [.2, 'tenue', .8, .78], bas: [.2, 'bas', .66], baskets: [.5, 'baskets', .72], bracelet: [-.63, 'bracelet', .8], gants: [-.74, 'gants', .85], sangles: [-.65, 'sangles', .85], ceinture: [.26, 'ceinture', .8], casque: [1.04, 'casque', .85], coiffe: [.53, 'coiffe', .75], lunettes: [.3, 'lunettes', .8], barbe: [.28, 'barbe', .95], lumiere: [.3, 'tenue', .85] };
      const c = await Corps.monter(cv, { modele: m, mesures: m === 'h' ? { grandeur: 178, poids: 75 } : { grandeur: 166, poids: 60 }, couleurs: couleursCorps(base), immobile: true });
      for (const [i, [q, k]] of l.entries()) { const [angle, zone, recul, part = 1] = vues[q]; c.peindre(couleursCorps({ ...base, [q === 'tenue' ? 'haut' : q]: k })); const t = c.photographier(D, D, { angle, zone, recul }); x.drawImage(t, t.width * (1 - part) / 2, 0, t.width * part, t.height * part, i % N * C, Math.floor(i / N) * C, C, C); }
      c.arreter(); cv.remove(); return s.toDataURL('image/webp', .86);
    }, m);
    const f = path.join(process.argv[3] || path.join(racine, 'img/corps'), 'vestiaire-' + m + '.webp'), o = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(f, o); console.log(path.basename(f), o.length);
  }));
  await b.close(); serveur.close();
})().catch(e => { console.error(String(e).slice(0, 900)); process.exit(1); });
