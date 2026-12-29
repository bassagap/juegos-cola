// Primero la red, para tener siempre la última versión; si tarda o no hay cobertura, lo guardado
const C='cola-18',F=['./','index.html','idioma.js','app.js','red.js','partida.js','ca/app.js','ca/red.js','ca/partida.js','mezcla.css','datos.js','datos.ca.js','qrcode.js','iconos.js','estilo.css','qr.svg','icono.svg','icono.png','manifest.json','privacidad.html'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))))});
// Si sustituye a una versión anterior, recarga las páginas abiertas para que nadie juegue con la antigua
self.addEventListener('activate',e=>e.waitUntil((async()=>{const k=(await caches.keys()).filter(x=>x!=C&&x.startsWith('cola-'));await Promise.all(k.map(x=>caches.delete(x)));await clients.claim();
  if(k.length)for(const c of await clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{})})()));
self.addEventListener('fetch',e=>{if(e.request.method!='GET'||new URL(e.request.url).origin!=location.origin)return;
  const red=fetch(e.request.url,{cache:'no-cache'}).then(async r=>{if(r.ok)await(await caches.open(C)).put(e.request,r.clone());return r});e.waitUntil(red.catch(()=>{}));
  e.respondWith((async()=>{const g=await caches.match(e.request,{ignoreSearch:true});if(!g)return red;return Promise.race([red.catch(()=>g),new Promise(o=>setTimeout(()=>o(g),2500))])})())});
