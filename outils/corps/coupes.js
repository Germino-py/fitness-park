// La planche des coupes de l'avatar (img/corps/coupes-<h|f>.webp), photographiée dans la vraie vue 3D. À refaire quand une coupe change, puis augmenter son ?v= dans js/avatar.js.
// node outils/corps/coupes.js     (Playwright : PLAYWRIGHT=/chemin si besoin)
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), racine = path.join(__dirname, '..', '..');
const sortes = { js: 'text/javascript;charset=utf-8', html: 'text/html', css: 'text/css', webp: 'image/webp', svg: 'image/svg+xml' };
const serveur = http.createServer((q, r) => { const f = path.join(racine, path.normalize(decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'))); if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': sortes[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(f => serveur.listen(0, '127.0.0.1', f));
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 400, height: 660 } }), ici = `http://127.0.0.1:${serveur.address().port}/`;
  await p.route('**/*', r => r.request().url().startsWith(ici) ? r.continue() : r.abort()); p.on('pageerror', e => console.log(e.message)); await p.goto(ici);
  for (const m of ['h', 'f']) {
    const u = await p.evaluate(async m => {
      Api.garder('avatar', m); const C = 132, l = avatarPlanche[m], s = document.createElement('canvas'); s.width = C * l.length; s.height = C; const x = s.getContext('2d'); x.imageSmoothingQuality = 'high';
      const cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:300px;height:500px;z-index:99'; document.body.append(cv);
      const style = { cheveux: '2', peau: '' }, c = await Corps.monter(cv, { modele: m, mesures: m === 'h' ? { grandeur: 178, poids: 75 } : { grandeur: 166, poids: 60 }, couleurs: couleursCorps(style), immobile: true });
      for (const [i, k] of l.entries()) { c.peindre(couleursCorps({ ...style, coiffure: k })); const W = 1500, H = 2500, t = c.photographier(W, H, { angle: k === 'attachees' ? 1 : .6 }), e = .215 * W; x.drawImage(t, W / 2 - e / 2 - (k === 'attachees' ? .035 * W : 0), .1475 * H, e, e, i * C, 0, C, C); }
      c.arreter(); cv.remove(); return s.toDataURL('image/webp', .84);
    }, m);
    const f = path.join(racine, 'img/corps/coupes-' + m + '.webp'), o = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(f, o); console.log(path.relative(racine, f), o.length);
  }
  await b.close(); serveur.close();
})().catch(e => { console.error(String(e).slice(0, 900)); process.exit(1); });
