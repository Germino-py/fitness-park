'use strict';
// Le site complet en local, branché sur un Postgres jetable : bash serveur/base-locale.sh node serveur/essai.js
// Rien ne touche la vraie base. Au démarrage, une clé de coach d'essai est créée : http://127.0.0.1:8080/#coach=essai
const http = require('node:http'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn, execFileSync } = require('node:child_process');
const racine = path.resolve(__dirname, '..'), port = +process.env.PORT || 8080, videos = fs.mkdtempSync(path.join(os.tmpdir(), 'hmg-videos-'));
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', mp3: 'audio/mpeg', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' };
const lit = x => x == null ? 'null' : "'" + String(x).replace(/'/g, "''") + "'";
const sql = q => new Promise((ok, non) => {
  const p = spawn('psql', ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1']); let o = '', e = '';
  p.stdout.on('data', d => o += d); p.stderr.on('data', d => e += d); p.on('close', c => c ? non(new Error(e)) : ok(o.trim())); p.stdin.end('set role anon;\n' + q + ';\n');
});
const corps = r => new Promise(f => { const b = []; r.on('data', d => b.push(d)); r.on('end', () => f(Buffer.concat(b))); });
execFileSync('psql', ['-X', '-q', '-c', "insert into hmg.cles_coach values (hmg.empreinte('essai'), 1000, now() + interval '1 day') on conflict do nothing"]);
const serveur = http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'), rendre = (c, t, b) => { r.writeHead(c, { 'content-type': t, 'cache-control': 'no-store' }); r.end(b); };
  try {
    if (u.pathname === '/supabase/rest/v1/rpc/hmg' && q.method === 'POST') {
      const x = JSON.parse(await corps(q)); return rendre(200, types.json, await sql(`select public.hmg(${lit(x.op)},${lit(x.t)},${lit(JSON.stringify(x.a || {}))}::jsonb)`));
    }
    const v = u.pathname.match(/^\/supabase\/storage\/v1\/object\/(public\/)?hmg-videos\/([\w.-]+)$/);
    if (v) {
      const f = path.join(videos, v[2]);
      if (q.method === 'POST') { const b = await corps(q); await sql(`insert into storage.objects (bucket_id, name) values ('hmg-videos', ${lit(v[2])})`); fs.writeFileSync(f, b); return rendre(200, types.json, '{}'); }
      if (q.method === 'DELETE') { const n = await sql(`with x as (delete from storage.objects where bucket_id = 'hmg-videos' and name = ${lit(v[2])} returning 1) select count(*) from x`); if (n === '1') fs.rmSync(f, { force: true }); return rendre(n === '1' ? 200 : 400, types.json, '{}'); }
      return fs.existsSync(f) ? rendre(200, types[v[2].split('.').pop()], fs.readFileSync(f)) : rendre(404, types.json, '{}');
    }
    let f = path.join(racine, decodeURIComponent(u.pathname)); if (f !== racine && !f.startsWith(racine + path.sep)) return rendre(403, 'text/plain', '');
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) { if (!u.pathname.endsWith('/')) { r.writeHead(301, { location: u.pathname + '/' + u.search }); return r.end(); } f = path.join(f, 'index.html'); }
    if (!fs.existsSync(f)) return rendre(404, 'text/plain', 'Introuvable');
    rendre(200, types[path.extname(f).slice(1)] || 'application/octet-stream', fs.readFileSync(f));
  } catch (e) { rendre(400, types.json, JSON.stringify({ message: e.message })); }
});
serveur.on('error', e => { console.error(e.message); process.exit(1); });
serveur.listen(port, '127.0.0.1', () => {
  console.log(`Le site d'essai est ouvert : http://127.0.0.1:${port}/#coach=essai`);
  // avec un script en argument, on le lance puis on ferme tout
  const s = process.argv[2]; if (s) spawn(process.execPath, [s, ...process.argv.slice(3)], { stdio: 'inherit', env: { ...process.env, BASE: `http://127.0.0.1:${port}` } }).on('close', c => { fs.rmSync(videos, { recursive: true, force: true }); process.exit(c); });
});
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { fs.rmSync(videos, { recursive: true, force: true }); process.exit(0); });
