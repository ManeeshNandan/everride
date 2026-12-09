/* Offline app shell: network-first HTML, cache-first pinned engine/assets. */
const CACHE='everride-shell-v2.0.4-BUILD_REVISION';
const scope=new URL(self.registration.scope);
const files=['index.html','manifest.webmanifest','icon.svg','vendor/three.module.js','vendor/THREE-LICENSE'];
const shell=files.map(p=>new URL(p,scope).href);
const index=shell[0];
const entryPaths=new Set(['./','index.html','latest.html'].map(p=>new URL(p,scope).pathname));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(shell.map(url=>new Request(url,{cache:'reload'})));
})()));
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE_UPDATE')event.waitUntil(self.skipWaiting());});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('everride-shell-')&&name!==CACHE)await caches.delete(name);
 await self.clients.claim();
})()));
async function networkFirst(request){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),4500);
 let response;
 try{
  response=await fetch(request,{cache:'no-store',signal:controller.signal});
  if(response.ok&&response.headers.get('content-type')?.includes('text/html')){
   try{const cache=await caches.open(CACHE);await cache.put(index,response.clone());}catch{}
   return response;
  }
 }catch{}finally{clearTimeout(timer);}
 try{const cache=await caches.open(CACHE);const saved=await cache.match(index);if(saved)return saved;}catch{}
 return response||new Response('Everride is offline and has not finished downloading. Reconnect and reopen the game.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
}
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 if(r.mode==='navigate'&&entryPaths.has(u.pathname)){event.respondWith(networkFirst(r));return;}
 if(!shell.includes(u.href))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(u.href))||fetch(r);})());
});
