/* Versioned, same-origin offline app shell. No third-party requests cached. */
const CACHE='everride-shell-v2.0-rc1-BUILD_REVISION';
const scope=new URL(self.registration.scope);
const files=['./','index.html','manifest.webmanifest','icon.svg','vendor/three.module.js','vendor/THREE-LICENSE'];
const shell=files.map(p=>new URL(p,scope).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(shell.map(url=>new Request(url,{cache:'reload'})));})()));
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE_UPDATE')event.waitUntil(self.skipWaiting());});
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith('everride-shell-')&&name!==CACHE)await caches.delete(name);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{const r=event.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 const key=r.mode==='navigate'&&(u.pathname===scope.pathname||u.pathname===new URL('index.html',scope).pathname)?shell[1]:u.href;
 if(!shell.includes(key))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(key))||fetch(r);})());
});
