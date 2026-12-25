// Ne conserve ni paramètres de navigation, ni invitations, ni données Supabase.
const V='hmg-casier-07-v2';
const CORE=['index.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png',
'apple-touch-icon.png','css/polices.css','css/casier.css','js/episodes.js','js/casier-core.js','js/casier.js',
'img/casier-07.webp','fonts/archivo-narrow-latin-700-normal.woff2',
'fonts/atkinson-hyperlegible-latin-400-normal.woff2','fonts/atkinson-hyperlegible-latin-700-normal.woff2'];
const tracks=['js/casier.mp3','js/voix/extrait.mp3','js/voix/1.mp3',
  ...[2,3,4,5,7,8].flatMap(n=>['','a','b'].map(s=>'js/voix/'+n+s+'.mp3'))];
const url=p=>new URL(p,self.registration.scope).href;
const audio=new Set(tracks.map(url)),staticFiles=new Set(CORE.map(url));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(V);
  await cache.addAll(CORE.map(p=>new Request(url(p),{cache:'reload'})));
  // Une panne de média ne doit pas empêcher la lecture du texte.
  await Promise.allSettled(tracks.map(p=>cache.add(new Request(url(p),{cache:'reload'}))));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>/^hmg-(v\d+|casier-07-v\d+)$/.test(k)&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
async function track(request,href){
  const cache=await caches.open(V);
  let file=await cache.match(href);
  if(!file){
    file=await fetch(href);
    if(file.status===200)await cache.put(href,file.clone()).catch(()=>{});
  }
  const header=request.headers.get('range');
  if(!header||file.status!==200)return file;
  const m=/^bytes=(\d*)-(\d*)$/.exec(header);
  if(!m||(!m[1]&&!m[2]))return file;
  const data=await file.arrayBuffer(),size=data.byteLength;
  const first=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
  const last=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
  if(first>last)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  return new Response(data.slice(first,last+1),{status:206,headers:{
    'Accept-Ranges':'bytes','Content-Type':'audio/mpeg','Content-Length':String(last-first+1),
    'Content-Range':'bytes '+first+'-'+last+'/'+size
  }});
}
self.addEventListener('fetch',event=>{
  const r=event.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return;
  u.search='';u.hash='';
  if(u.href===self.registration.scope)u.href=url('index.html');
  if(audio.has(u.href)){event.respondWith(track(r,u.href));return}
  if(!staticFiles.has(u.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(V);
    try{
      const response=await fetch(r);
      if(response.ok&&!response.redirected)await cache.put(u.href,response.clone()).catch(()=>{});
      return response;
    }catch{return (await cache.match(u.href))||Response.error()}
  })());
});
