// ---- Red: un WebSocket por grupo. El servidor avisa de cada cambio y aquí queda la última copia,
// así que preguntar «¿qué hay?» no gasta nada. Si el WebSocket no abre, se pregunta por HTTP.
const BASE=window.API_LOCAL||'https://juegos-cola.paula-bassaganas.workers.dev';
const red=(()=>{let lat,sin,ws,cod,listo,hay=null,n=0,falla=0,cita;const esp=new Map(),err=st=>Object.assign(Error('red'),{st});
  let dif=0,mejor=1e9;const hora=()=>Date.now()+dif;
  const manda=(t,b,ms=6000)=>new Promise((ok,no)=>{const r=++n,a=Date.now(),k=setTimeout(()=>{esp.delete(r);no(err());cae()},ms);
    esp.set(r,x=>{clearTimeout(k);esp.delete(r);if(!x)return no(err());const z=Date.now();if(x.j?.ahora&&z-a<=mejor+30){mejor=z-a;dif=x.j.ahora-(a+z)/2}x.st<300?ok(x.j):no(Object.assign(err(x.st),{message:x.j?.error||'red'}))});ws.send(JSON.stringify({r,t,b}))});
  const cae=()=>{clearInterval(lat);clearTimeout(sin);const w=ws;ws=listo=hay=null;for(const f of[...esp.values()])f(null);try{w?.close()}catch{}};
  const copia=j=>JSON.stringify(j);
  function mete(x){if(!hay)return;if(x.t=='me'){const m=JSON.parse(hay.m);if(m.s?.id!=x.id)return;m.e=[...m.e.filter(e=>e.eq!=x.e.eq),x.e];hay.m=copia(m)}else if(x.t=='xe'){const j=JSON.parse(hay.x),d=j.e[x.k];if(j.s?.id!=x.id||!d)return;j.e[x.k]={...d,...x.e,a:{...d.a,...x.e.a}};hay.x=copia(j)}else if(x.j)hay[x.t]=copia(x.j)}
  function abre(c){if(c!=cod){cae();cod=c;falla=0}if(listo)return listo;
    if(falla>1&&Date.now()<cita)return Promise.reject(err());
    return listo=new Promise((ok,no)=>{let w;try{w=new WebSocket(BASE.replace('http','ws')+'/ws/'+c)}catch{return no(err())}ws=w;const k=setTimeout(()=>w.close(),5000);
      w.onmessage=e=>{clearTimeout(sin);if(e.data=='pong')return;const x=JSON.parse(e.data);if(x.r)esp.get(x.r)?.(x);else mete(x)};
      w.onclose=()=>{clearTimeout(k);if(ws!=w)return no(err());if(!hay){falla++;cita=Date.now()+Math.min(60000,4000*2**falla)}cae();no(err())};
      w.onopen=async()=>{clearTimeout(k);try{await manda('hora');const j=await manda('todo');if(ws!=w)return;hay={g:copia(j.g),d:copia(j.d),m:copia(j.m),x:copia(j.x||{e:{}})};falla=0;lat=setInterval(()=>{if(document.hidden)return;clearTimeout(sin);sin=setTimeout(()=>ws==w&&cae(),7000);try{w.send('ping')}catch{cae()}},20000);ok()}catch(e){if(e.st==404&&ws==w){hay={no:1};return ok()}no(e)}}})}
  async function http(t,c,b){const r=await fetch(`${BASE}/${t}/${c}`,{...(b?{method:'POST',headers:{'content-type':'application/json'},body:copia(b)}:{}),signal:AbortSignal.timeout?.(8000)}),j=await r.json();if(!r.ok)throw Object.assign(err(r.status),{message:j.error});return j}
  // Sin WebSocket se pregunta como mucho cada 3 segundos
  const ult={};async function lee(t,c){const k=t+c,u=ult[k];if(u&&Date.now()-u.z<3000){const j=await u.j;return{...j,ahora:j.ahora+Date.now()-u.f}}
    const n={z:Date.now()};n.j=http(t,c).then(j=>{n.f=Date.now();return j});ult[k]=n;n.j.catch(()=>delete ult[k]);return n.j}
  async function pide(t,c,b){let abierto=1;try{await abre(c)}catch{abierto=0}
    if(!abierto){if(!b)return lee(t,c);delete ult[t+c];return http(t,c,b)}
    if(!b){if(hay?.no)throw err(404);if(hay)return{...JSON.parse(hay[t]),ahora:hora()};throw err()}
    if(!ws)throw err();const j=await manda(t,b);
    if(b.tipo=='grupo'||hay?.no){cae()}else if(hay){if(t=='x'&&j.ok)return{...JSON.parse(hay.x),ahora:j.ahora};if(t!='g')hay[t]=copia(j);else hay.g=copia(await manda('g',null))}
    return j}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ws){const w=ws;manda('hora',null,3000).catch(()=>{if(ws==w)cae()})}});
  return{pide,cae}})();
