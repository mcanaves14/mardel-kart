// Guarda el juego para que abra rápido y se pueda correr solo sin señal
const C='mardel-3',F=['./','index.html','three.min.js','peerjs.min.js','mundo.js','red.js','sonido.js','juego.js','fotos.bin','fonts/lilita.woff2','fonts/barlow.woff2','icono-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('mardel-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.location.origin))return;
  e.respondWith((async()=>{const c=await caches.open(C),g=await c.match(e.request,{ignoreSearch:true});const n=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(e.request,r.clone());return r});
    if(!g)return n;return Promise.race([n,new Promise(r=>setTimeout(()=>r(g),2500))]).catch(()=>g)})())});
