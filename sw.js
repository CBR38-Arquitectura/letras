// Guarda la app en el mÃ³vil para que abra rÃ¡pido. Primero intenta la red (asÃ­ siempre ve la Ãºltima versiÃ³n) y, si no hay, usa la copia.
const V='karaoke-v14',SHELL=['./','index.html','app.js?v=14','manifest.webmanifest','canciones.enc.json','ingles/indice.json','icono-192.png','icono-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(fetch(new Request(e.request.url,{cache:'no-cache'})).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))))});
