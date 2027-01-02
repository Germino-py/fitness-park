'use strict';
/* L'appli s'ouvre sans réseau. La page vient du réseau si possible, sinon du téléphone ; les fichiers marqués ?v= ne changent jamais.
   Il remplace celui de l'ancien jeu : à la première ouverture, il efface ses fichiers et recharge la page. */
const CACHE = 'hmg-site', VOIX = 'hmg-voix', PAGE = './';
// ces exercices ont deux images fixes par modèle, gardées dès l'installation : ce sont ceux des groupes. Les images animées, plus lourdes, et celles des exercices ajoutés (js/exercices-plus.js) sont gardées la première fois qu'on les voit
const exercices = 'squat presse fente roumain extension pont tirage rowing developpe pompe epaules curl triceps gainage chien velo marche couche incline ecarte laterales ischios thrust'.split(' ');
const gestes = '?v=3';   // la version des images, la même que dans js/exercices.js
const fixes = ['fonts/host-grotesk-latin-wght-normal.woff2'], minis = exercices.flatMap(k => ['h-mini', 'f-mini', 'h-pose', 'f-pose'].map(x => `img/gestes/${k}-${x}.webp${gestes}`));
// les fonds du chat, la même version que dans css/appli.css
const fonds = ['trait.svg', 'plein.svg', ...['vrai', 'relief'].flatMap(n => ['muscle', 'gras', 'force'].flatMap(g => ['sombre', 'clair'].map(t => `${n}-${g}-${t}.webp`)))].map(x => `img/fonds/${x}?v=1`);
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE), r = await fetch(PAGE, { cache: 'reload' }), html = await r.clone().text();
  await c.put(PAGE, r);
  const liens = [...html.matchAll(/(?:src|href)="((?:css|js|icons)\/[^"]+|manifest\.webmanifest[^"]*)"/g)].map(x => x[1]);
  await c.addAll([...liens, ...fixes]); await Promise.allSettled([...minis, ...fonds, 'img/corps/avatar-h.webp?v=1', 'img/corps/avatar-f.webp?v=1'].map(u => c.add(u))); await self.skipWaiting();   // une miniature ratée ne bloque pas l'installation
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const vieux = (await caches.keys()).filter(k => k !== CACHE && k !== VOIX);
  await Promise.all(vieux.map(k => caches.delete(k))); await self.clients.claim();
  const c = await caches.open(CACHE); for (const k of await c.keys()) if (k.url.includes('/img/gestes/') && !k.url.endsWith(gestes)) await c.delete(k);   // les images remplacées
  if (vieux.length) for (const c of await self.clients.matchAll({ type: 'window' })) if (new URL(c.url).pathname === new URL(PAGE, self.location).pathname) c.navigate(c.url).catch(() => {});
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), ici = new URL(PAGE, self.location).pathname;
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(ici) || e.request.headers.has('range')) return;
  if (e.request.mode === 'navigate') { if (u.pathname === ici || u.pathname === ici + 'index.html') e.respondWith(page(e.request)); return; }
  e.respondWith(fichier(e.request, u));
});
async function page(q) {
  const c = await caches.open(CACHE), arret = new AbortController(), m = setTimeout(() => arret.abort(), 4000);
  try { const r = await fetch(q.url, { signal: arret.signal, cache: 'no-cache' }); if (!r.ok) throw 0; await c.put(PAGE, r.clone()); return r; }
  catch { return (await c.match(PAGE)) || Response.error(); } finally { clearTimeout(m); }
}
async function fichier(q, u) {
  const c = await caches.open(CACHE), deja = await c.match(q); if (deja) return deja;
  try {
    const r = await fetch(q);
    if (r.ok && r.status === 200) { for (const k of await c.keys()) { const x = new URL(k.url); if (x.pathname === u.pathname && x.search !== u.search) await c.delete(k); } await c.put(q, r.clone()); }
    return r;
  } catch { return (await c.match(q, { ignoreSearch: true })) || Response.error(); }
}

/* ---------- les notifications (serveur/avis/). Un iPhone récent les affiche sans passer ici ; ailleurs, c'est ce fichier qui les montre. */
self.addEventListener('push', e => {
  let n = {}; try { n = e.data.json().notification || {}; } catch { /* illisible : on affiche quand même quelque chose, sinon l'autorisation saute */ }
  e.waitUntil(self.registration.showNotification(n.title || 'Fit ensemble', { body: n.body || 'Il y a du nouveau.', lang: 'fr', tag: n.tag || 'nouveau', renotify: true, icon: 'icons/icone-192.png?v=3', badge: 'icons/pastille-96.png', data: { vers: n.navigate } }));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(ouvrirAvis(e.notification.data)); });
async function ouvrirAvis(d) {
  const ici = new URL(PAGE, self.location); let u = ici; try { u = new URL(d.vers); if (u.origin !== ici.origin) u = ici; } catch { /* l'accueil */ }
  const c = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find(c => new URL(c.url).pathname === ici.pathname);
  if (c) { c.postMessage({ ouvre: u.searchParams.get('ouvre') }); return c.focus(); }
  return self.clients.openWindow(u.href);
}
