// Responde con lo guardado y se actualiza por detrás: en el parque la cobertura va justa
const C='cola-4',F=['./','index.html','app.js','datos.js','iconos.js','estilo.css','qr.svg','icono.svg','icono.png','manifest.json'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!=C&&x.startsWith('cola-')).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!='GET'||new URL(e.request.url).origin!=location.origin)return;e.respondWith(caches.open(C).then(async c=>{const g=await c.match(e.request,{ignoreSearch:true});const r=fetch(e.request).then(x=>{if(x.ok)c.put(e.request,x.clone());return x});if(g){e.waitUntil(r.catch(()=>{}));return g}return r}))});
