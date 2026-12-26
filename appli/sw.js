'use strict';
/* L'appli est maintenant à la racine du site. Ce fichier retire l'ancien service worker des téléphones qui l'avaient. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  await caches.delete('hmg-appli'); await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate('../').catch(() => {});
})()));
