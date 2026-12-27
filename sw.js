// Primero la red, para tener siempre la última versión; si tarda o no hay cobertura, lo guardado
const C='cola-6',F=['./','index.html','app.js','datos.js','iconos.js','estilo.css','qr.svg','icono.svg','icono.png','manifest.json'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!=C&&x.startsWith('cola-')).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!='GET'||new URL(e.request.url).origin!=location.origin)return;
  const red=fetch(e.request.url,{cache:'no-cache'}).then(async r=>{if(r.ok)await(await caches.open(C)).put(e.request,r.clone());return r});e.waitUntil(red.catch(()=>{}));
  e.respondWith((async()=>{const g=await caches.match(e.request,{ignoreSearch:true});if(!g)return red;return Promise.race([red.catch(()=>g),new Promise(o=>setTimeout(()=>o(g),2500))])})())});
