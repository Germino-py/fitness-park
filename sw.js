// Ne conserve ni paramètres de navigation, ni invitations, ni données Supabase.
const V='hmg-casier-07-v1';
const CORE=['index.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png',
'apple-touch-icon.png','css/polices.css','css/casier.css','js/episodes.js','js/casier-core.js','js/casier.js',
'img/casier-07.webp','js/casier.mp3','fonts/archivo-narrow-latin-700-normal.woff2',
'fonts/atkinson-hyperlegible-latin-400-normal.woff2','fonts/atkinson-hyperlegible-latin-700-normal.woff2'];
const home=new URL('index.html',self.registration.scope).href;
self.addEventListener('install',event=>event.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(p=>new Request(p,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>/^hmg-(v\d+|casier-07-v\d+)$/.test(k)&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const r=event.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range'))return;
  u.search='';u.hash='';
  if(u.href===self.registration.scope)u.href=home;
  if(!CORE.some(p=>new URL(p,self.registration.scope).href===u.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(V);
    try{
      const response=await fetch(r);
      if(response.ok&&!response.redirected)await cache.put(u.href,response.clone());
      return response;
    }catch{return (await cache.match(u.href))||Response.error()}
  })());
});
