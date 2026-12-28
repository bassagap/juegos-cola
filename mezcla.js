// ---- La gran mezcla en directo: un móvil por equipo, todos a la vez.
// La fase sale del plan y de la hora del servidor; los puntos, del plan y de los documentos de todos los equipos.
const MZ_COL=['#111111','#d9001b','#0b5bd3','#0a8a3a','#ff9500'];
const MZ_N={q:'Pregunta a la vez',d:'Dibujo en directo',t:'Palabra prohibida',s:'Tararea y pulsa',m:'Mímica'},MZ_I={q:'trivial',d:'dibuja',t:'tabu',s:'mix',m:'probable'};
let mzN=0,mzOff=0,mzRtt=1e9;
const mzTel=()=>{let t=mem.get('mz-tel');if(!t){t=Math.random().toString(36).slice(2,14);mem.set('mz-tel',t)}return t};
const mzEq=e=>EQ[e-1],mzAhora=()=>Date.now()+mzOff;

// --- Parte pura: misma entrada, mismo resultado en todos los móviles
const mzLimpio=t=>llano(String(t)).replace(/·/g,'').replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(x=>x&&!['el','la','los','las','un','una','unos','unas','lo','de','del','al','a','en','els','les','l','d','dels','als'].includes(x)).map(x=>x.length>3?x.replace(/s$/,''):x).join('');
function mzIgual(a,b){a=mzLimpio(a);b=mzLimpio(b);if(!a||!b)return false;if(a==b)return true;
  if(b.length<6||Math.abs(a.length-b.length)>1)return false; // una errata en palabras largas vale
  let i=0;while(i<a.length&&a[i]==b[i])i++;const x=a.length>=b.length?1:0,y=b.length>=a.length?1:0;return a.slice(i+x)==b.slice(i+y)}
const mzDoc=(D,e,i)=>D[e]?.a?.[i]||{};
// Dibujo: salen palabras seguidas. Quien dibuja lleva en su documento por cuál va (k) y quién ha sacado cada una (v)
const mzAcierta=(p,x,k)=>(x.w||[]).find(w=>w[2]==k&&mzIgual(w[1],p.w[k]||''));
// Canción: quien tararea fija en su documento de quién es el turno y si ha acertado, así nadie ve un ganador distinto
function mzCancion(L,i,D){const p=L.p[i],h=mzDoc(D,p.eq,i),v=h.v||[],otros=L.eqs.filter(e=>e!=p.eq),k=v.length%otros.length,fuera=k?v.slice(-k).map(x=>x[0]):[];
  const gana=v.find(x=>x[1]),r=v.length,pueden=otros.filter(e=>!fuera.includes(e));
  const pul=pueden.map(e=>[e,(mzDoc(D,e,i).b||[]).find(b=>b[0]==r)?.[1]]).filter(x=>x[1]!=null).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
  return{gana,r,fuera,pueden,pul,otros,turno:gana||h.fin?0:h.tu?.[0]||0,tu:h.tu,fin:!!h.fin,c:p.c[(h.x||0)%p.c.length]}}
function mzGana(L,i,D){const p=L.p[i],g={};L.eqs.forEach(e=>g[e]=0);const rap=(b,x,t)=>b+Math.round(x*Math.max(0,1-t/(p.j*1000)));
  if(p.k=='q')L.eqs.forEach(e=>{const x=mzDoc(D,e,i);if(x.o===p.ok)g[e]=rap(35,15,x.t)});
  if(p.k=='d'){for(const[e]of mzDoc(D,p.eq,i).v||[])if(e){g[e]+=12;g[p.eq]+=8}}
  if(p.k=='s'){const c=mzCancion(L,i,D);if(c.gana){g[c.gana[0]]=rap(30,20,c.gana[2]);g[p.eq]=30}}
  if(p.k=='t'||p.k=='m')g[p.eq]=Math.min(50,(mzDoc(D,p.eq,i).h||0)*(p.k=='t'?8:10));
  return g}
function mzPuntos(L,D,hasta){const tot={};L.eqs.forEach(e=>tot[e]=0);let g={};
  for(let i=0;i<=hasta&&i<L.p.length;i++){g=mzGana(L,i,D);L.eqs.forEach(e=>tot[e]+=g[e])}
  return{tot,g}}
const mzDur=p=>p.a+p.j+p.r,mzTotal=L=>L.p.reduce((a,p)=>a+mzDur(p),0);
function mzFase(L,el){if(el<0)return{f:'c',i:0,r:el,q:-el};let x=0;
  for(let i=0;i<L.p.length;i++){const p=L.p[i];for(const f of['a','j','r']){if(el<x+p[f])return{f,i,r:el-x,q:x+p[f]-el};x+=p[f]}}
  return{f:'f',i:L.p.length,r:el-x,q:0}}
function mzPlan(eqs,nom,solo){
  const f=window.MZ_F||1,o=baraja(eqs),n=o.length,s=solo?'d'.repeat(n*(n==2?3:2)):n==3?'dsqdsmdsqt':n==4?'qdmsqdqsqt':'qdtsqdsmqt',papel={2:{d:[0,1],s:[1,0]},3:{d:[0,1,2],s:[2,0,1]},4:{d:[0,2],s:[1,3]}}[n],va={d:0,s:0};
  const varias=(k,l,c)=>Object.fromEntries(eqs.map(e=>[e,[...Array(c)].map(()=>saca(k,l))]));
  const T={q:[5,20,8],d:[10,60,9],t:[11,n>2?45:60,5],s:[10,50,7],m:[11,n>2?45:60,5]};
  // Tabú y mímica van por turnos: una prueba por equipo
  const p=[...s].flatMap((k,i)=>{const[a,j,r]=T[k],b={k,a:a*f,j:j*f,r:r*f};
    if(k=='q'){const q=sacaQ(),op=baraja(q.slice(2));return{...b,c:q[0],q:q[1],o:op,ok:op.indexOf(q[2])}}
    if(k=='d')return{...b,eq:solo?o[va.d++%n]:o[papel.d[va.d++]],w:[...Array(9)].map(()=>saca('dibuja',DIBUJA))};
    if(k=='s')return{...b,eq:o[papel.s[va.s++]],c:[0,1,2].map(()=>saca('tararea',TARAREA))};
    const v=k=='t'?varias('tabu',TABU,14):varias('mimica',MIMICA,10);return baraja(o).map(e=>({...b,eq:e,c:{[e]:v[e]}}))});
  return{v:2,m:solo||'mix',eqs:[...eqs].sort(),j:nom,p}}

// --- Red
async function mzApi(b){const a=Date.now(),j=await red.pide('m',G.c,b),z=Date.now();if(z-a<=mzRtt+50){mzRtt=z-a;mzOff=j.ahora-(a+z)/2}return j}
async function mzIns(b){for(let i=0;;i++)try{return await mzApi(b)}catch(e){if(i>4||(e.st&&e.st<429))throw e;await new Promise(o=>setTimeout(o,300+Math.random()*600*(i+1)))}}

function mezclaViva(solo){
  const my=++mzN,ruta_='#'+(solo||'mix')+'/vivo',vivo=()=>my==mzN&&location.hash==ruta_,tit=solo?'Dibújalo':'La gran mezcla',tel=mzTel(),manda_=()=>!G.a?.por||G.a.por==mem.get('yo')||!G.j.includes(G.a.por);
  const P=(h,a={},boom)=>{pinta(h+'<p id="net" class="mz-net" role="status" hidden>Sin conexión. Reintentando…</p>',{...X,...a},boom);document.body.classList.remove('mz-tec')};
  const mal=()=>{if(vivo()&&$('#net'))$('#net').hidden=false};
  const txt=(q,t)=>{const e=$(q);if(e&&e.textContent!=t)e.textContent=t},htm=(q,h)=>{const e=$(q);if(e&&e._h!=h){e._h=h;e.innerHTML=h}};
  const chip=e=>`<span class="mz-ch mz${e}">${mzEq(e)}</span>`;
  const reglas=solo?'<p>Un móvil por equipo. Un equipo dibuja palabras secretas durante 60 segundos y los demás escriben qué son. Cada palabra es para quien la acierte primero.</p>':'<p>Un móvil por equipo y todos a la vez: preguntas, dibujo, palabras prohibidas, mímica y canciones. Unos diez minutos.</p>';
  limpia();
  if(!G)return P(`${top_(tit)}<div class="mid"><h1>${tit}</h1>${reglas}<p>Para jugar con varios móviles hace falta un grupo.</p><p id="e" role="status"></p></div><button id="u">Unirme a un grupo</button><button class="p" id="s">Crear un grupo</button>`,{'#s':creaGrupo,'#u':()=>location.hash='unirse'});
  if(!soy())return quienSoy(()=>mezclaViva(solo));
  const ojo=e=>e.d?.h&&mzAhora()-e.d.h<15000; // el equipo ha dado señales hace poco
  const acabada=d=>d.s?.t0&&(!d.s.plan||mzAhora()-d.s.t0>mzTotal(d.s.plan)*1000||!d.e.some(e=>mzAhora()-(e.d?.h||0)<90000));
  const nombres=()=>{const f=fijos();return f.length>1?Object.fromEntries(f.map(t=>[EQ.indexOf(t.n)+1,t.j])):{1:[],2:[],3:[],4:[]}};
  let viejo;

  async function abre(aviso){limpia();MENU=null;P(`${top_(tit)}<div class="mid cen"><h1>${tit}</h1><p>Entrando…</p></div>`);
    try{const[d]=await Promise.all([mzIns(),trae().catch(()=>{})]);if(!vivo())return;
      if(acabada(d))viejo=d.s.id;
      else{const mio=d.e.find(e=>e.tel==tel);if(mio&&!aviso&&!(d.s.t0&&!d.s.plan.eqs.includes(mio.eq)))return entra(d,mio.eq)}
      const eq=miEq();if(aviso||!eq)return elige(d,aviso);
      if(d.s&&d.s.id!=viejo){const e=d.e.find(e=>e.eq==eq);if(e&&e.tel!=tel&&ojo(e))return junto(d,eq,e);if(d.s.t0&&!d.s.plan.eqs.includes(eq))return junto(d,eq)}
      const n=await toma(d,eq);if(!vivo())return;n?entra(n,eq):setTimeout(()=>vivo()&&abre(),600)}
    catch{if(vivo()){P(`${top_(tit)}<div class="mid"><h1>Sin conexión</h1><p>No se puede entrar ahora mismo. Mirad si tenéis cobertura.</p></div><button class="p" id="s">Reintentar</button>`,{'#s':()=>abre()})}}}
  const entra=(d,eq)=>d.s.t0?corre(d,eq):sala(d,eq);
  // Este móvil pasa a llevar el equipo eq
  async function toma(d,eq){const h=Math.round(mzAhora()),e=d.e.find(x=>x.eq==eq),fresca=d.s&&d.s.id!=viejo;let r;
    if(fresca&&d.s.t0)r=await mzIns({tipo:'doc',id:d.s.id,eq,tel,n:Math.max((e?.n||0)+1,h),d:{...e?.d,h,m:solo||'mix',y:mem.get('yo')}});
    else{if(fresca&&e&&e.tel!=tel)await mzIns({tipo:'suelta',id:d.s.id,eq});r=await mzIns({tipo:'entra',eq,tel,n:0,d:{h,m:solo||'mix',y:mem.get('yo')},...(viejo?{viejo}:{})})}
    return r.e.find(x=>x.eq==eq)?.tel==tel&&(!r.s.t0||r.s.plan.eqs.includes(eq))?r:null}
  // Un compañero ya lleva el móvil del equipo, o la partida empezó sin este equipo
  function junto(d,eq,e){limpia();MENU={r:REGLAS[solo?'dibujavivo':'mixvivo']};const id=d.s.id,q=e?.d?.y,otro=q&&q!=mem.get('yo')?esc(q):'';
    const libres=d=>Object.keys(nombres()).map(Number).filter(x=>x!=eq&&!d.e.some(e=>e.eq==x&&ojo(e))&&(!d.s.t0||d.s.plan.eqs.includes(x)));
    P(`${top_(tit)}<div class="mid cen"><p>${chip(eq)}</p><h1>${e?otro?`Juegas con el móvil de ${otro}`:'Tu equipo ya tiene móvil':'Entráis en la siguiente'}</h1><p>${e?'Va un móvil por equipo. Poneos juntos y mirad los dos la misma pantalla.':'Ya están jugando sin tu equipo. Esta pantalla cambiará sola cuando empiece otra partida.'}</p></div>${e?'<button id="yo">Usar mi móvil en su lugar</button>':''}<div id="lb" class="opl"></div><p id="e" role="status"></p>`,
      {'#yo':()=>coge(eq)});const des=Date.now();
    const coge=async x=>{txt('#e','Entrando…');try{const r=await toma(await mzIns(),x);if(vivo())r?entra(r,x):abre()}catch{txt('#e','No hay conexión. Vuelve a intentarlo.')}};
    let p;cada(1500,async()=>{if(p)return;p=1;try{const r=await mzApi();if(!vivo()||!$('.mid'))return;const m=r.e.find(x=>x.eq==eq);if(r.s?.id==id&&e&&r.s.t0&&r.s.plan&&mzAhora()-r.s.t0>mzTotal(r.s.plan)*1000+3000)return corre(r,eq,1);if(r.s?.id!=id||acabada(r)&&!r.s.t0||e&&!(m&&ojo(m))||miEq()!=eq)return abre();
      // Solo si pasa un rato y ese equipo sigue sin móvil
      const l=Date.now()-des>9000?libres(r):[],k=l.join();if($('#lb')&&$('#lb')._k!=k){$('#lb')._k=k;$('#lb').innerHTML=l.map(x=>`<button data-l="${x}">Llevar yo a ${los(mzEq(x))}, que no tienen móvil</button>`).join('');$$('[data-l]').forEach(b=>b.onclick=()=>coge(+b.dataset.l))}}catch{mal()}finally{p=0}})}

  function elige(d,aviso=''){limpia();MENU=null;
    P(`${top_(tit)}<h1>${tit}</h1>${reglas}<h2 id="h"></h2><div class="mz-eq" id="q"></div><p id="e" role="status"><b>${aviso}</b></p><button id="nv" hidden>Dejarla y empezar otra</button>`,{'#nv':()=>{if(confirm('Se acaba la partida en todos los móviles. ¿Seguro?')){viejo=ult.s.id;ve();txt('#e','Elegid equipo para la nueva partida.')}}});
    let oc,ult=d;const coge=async eq=>{if(oc)return;oc=1;txt('#e','Entrando…');
      try{const e=ult.e.find(x=>x.eq==eq),marcha=ult.s?.t0&&ult.s.id!=viejo;let r;
        if(marcha)r=await mzIns({tipo:'doc',id:ult.s.id,eq,tel,n:Math.max(e.n+1,Math.round(mzAhora())),d:{...e.d,h:Math.round(mzAhora())}});
        else{if(e&&e.tel!=tel&&ult.s.id!=viejo)await mzIns({tipo:'suelta',id:ult.s.id,eq});
          r=await mzIns({tipo:'entra',eq,tel,n:0,d:{h:Math.round(mzAhora()),m:solo||'mix',y:mem.get('yo')},...(viejo?{viejo}:{})})}
        if(!vivo())return;const m=r.e.find(x=>x.eq==eq);
        if(m?.tel==tel&&(!r.s.t0||r.s.plan.eqs.includes(eq)))return entra(r,eq);
        ult=r;ve();txt('#e','Ese equipo lo acaba de coger otro móvil. Elige otro.')}catch{txt('#e','No hay conexión ahora mismo. Vuelve a intentarlo.')}finally{oc=0}};
    const ve=()=>{const N=nombres(),otra=ult.s&&ult.s.id!=viejo?ult:{e:[]},L=otra.s?.t0&&otra.s.plan;
      const l=L?L.eqs:[...new Set([...Object.keys(N).map(Number),...otra.e.map(e=>e.eq)])].sort();
      txt('#h',L?'Hay una partida en marcha':'¿Qué equipo juega con este móvil?');if($('#nv'))$('#nv').hidden=!L||!manda_();const mi=miEq();if(!L)l.sort((a,b)=>(b==mi)-(a==mi)||a-b);
      const nue=l.map(q=>{const e=otra.e.find(x=>x.eq==q),oc=e&&e.tel!=tel&&ojo(e);return`<button data-q="${q}" class="mz${q}" ${oc?'disabled':''}><b>${mzEq(q)}${q==mi?' (tu equipo)':''}</b>${oc?(L?'Está jugando con otro móvil':'Ya tiene móvil'):L?'Seguir la partida con este móvil':(N[q]||[]).map(esc).join(', ')||'Libre'}</button>`}).join('');
      const c=$('#q');if(c&&c._h!=nue){c._h=nue;c.innerHTML=nue;$$('[data-q]').forEach(b=>b.onclick=()=>coge(+b.dataset.q))}};
    ve();let p;cada(1800,async()=>{if(p||oc)return;p=1;try{const r=await mzApi();if(vivo()&&$('#q')&&!oc){ult=r;if(acabada(r))viejo=r.s.id;ve();if($('#net'))$('#net').hidden=true}}catch{mal()}finally{p=0}})}

  function sala(d,eq){limpia();MENU={r:REGLAS[solo?'dibujavivo':'mixvivo']};const id=d.s.id;let n=d.e.find(e=>e.eq==eq)?.n||0,ult=d,oc,fuera;
    // Empieza quien abrió el juego; si su móvil no lleva equipo, el primero de los que sí lo llevan
    const jefe=()=>{const l=ult.e.filter(e=>e.eq==eq||ojo(e)).sort((a,b)=>a.eq-b.eq),p=G.a?.por;return l.find(e=>p&&e.d?.y==p)||l[0]},J=jefe(),m=!J||J.eq==eq,por=esc(J?.d?.y||mzEq(J?.eq||eq));
    P(`${top_(tit)}<h1>${tit}</h1><p>Este móvil lleva a ${chip(eq)}</p><p>${m?'Cuando haya un móvil de cada equipo, toca «Empezar».':`Espera a que empiece ${por}.`}</p><div class="mz-t" id="li"></div><p id="fa"></p>${m?'<button class="p" id="s" disabled>Empezar</button>':''}<p id="e" role="status"></p><div class="card"><b>Cómo se juega</b>${lista_(REGLAS[solo?'dibujavivo':'mixvivo'])}</div>
     <details><summary>Opciones</summary><div class="opc">${solo?'':edades()}<button id="ca">Llevar otro equipo con este móvil</button>${m?'':'<button id="s">Empezar yo la partida</button>'}</div></details>`,
      {'#ca':async()=>{if(fuera)return;fuera=1;try{await mzIns({tipo:'suelta',id,eq})}catch{}if(vivo())abre(' ')},
       '#s':async b=>{if(fuera)return;fuera=1;b.disabled=true;txt('#s','Preparando…');const N=nombres(),q=ult.e.filter(e=>e.eq==eq||ojo(e)).map(e=>e.eq);
         try{const r=await mzIns({tipo:'empieza',id,plan:mzPlan(q,Object.fromEntries(q.map(e=>[e,N[e]||[]])),solo)});if(vivo())r.s?.id==id&&r.s.t0?corre(r,eq):abre()}catch{fuera=0;ve();txt('#e','No hay conexión ahora mismo. Vuelve a intentarlo.')}}});ponEdades();
    let antes=1;const ve=()=>{const j=jefe();if(!fuera&&j&&J&&(j.eq!=J.eq||j.d?.y!=J.d?.y))return sala(ult,eq);const l=ult.e.filter(e=>e.eq==eq||ojo(e));if(l.length>antes)pita(880,.1);antes=l.length;
      htm('#li',l.map(e=>`<div class="mz${e.eq}"><span>${mzEq(e.eq)}</span><span>${e.eq==eq?'Este móvil':e.d?.y?'Móvil de '+esc(e.d.y):'Dentro'}</span></div>`).join(''));
      const f=fijos().filter(t=>!l.some(e=>mzEq(e.eq)==t.n));txt('#fa',f.length?`Falta un móvil de ${y_(f.map(t=>los(t.n)))}.`:'Ya están todos los equipos.');
      if(!fuera&&$('#s')){$('#s').disabled=l.length<2;if(m)txt('#s',l.length<2?'Falta otro equipo':`Empezar con ${l.length} equipos`)}};ve();
    let t=0;cada(1000,async()=>{if(oc||fuera)return;oc=1;try{const la=Date.now()-t>4000;if(la){n=Math.max(n+1,Math.round(mzAhora()));t=Date.now()}
        const r=await mzApi(la?{tipo:'doc',id,eq,tel,n,d:{h:Math.round(mzAhora()),m:solo||'mix',y:mem.get('yo')}}:null);if(!vivo()||!$('#li')||fuera)return;$('#net').hidden=true;
        if(r.s?.id!=id||(r.e.find(e=>e.eq==eq)||{tel}).tel!=tel)return abre();
        if(r.s.t0)return r.s.plan.eqs.includes(eq)?corre(r,eq):abre();ult=r;ve()}catch{t=0;mal()}finally{oc=0}})}

  // Con «mira», este móvil solo enseña el resultado: el equipo lo lleva otro
  function corre(d0,eq,mira){
    limpia();const id0=d0.s.id;MENU={r:REGLAS[solo?'dibujavivo':'mixvivo'],b:[['Empezar de cero en todos los móviles',()=>otra(id0),'Se acaba la partida en todos los móviles. ¿Seguro?']]};
    const otra=async v=>{limpia();MENU=null;P(`${top_(tit)}<div class="mid cen"><h1>Abriendo otra sala…</h1></div>`);try{const r=await mzIns({tipo:'entra',eq,tel,n:0,d:{h:Math.round(mzAhora()),m:solo||'mix',y:mem.get('yo')},viejo:v});if(!vivo())return;viejo=v;const m=r.e.find(e=>e.eq==eq);m?.tel==tel&&!r.s.t0?sala(r,eq):abre()}catch{if(vivo())abre()}};
    let yendo,guardado;const L=d0.s.plan,id=d0.s.id,D={},ns={},nT=L.p.length;let t0=d0.s.t0,sucio=!mira,ocupado,ultP=0,ultN=0,espera=0,fallos=0,cortado,visto='',act=()=>{},tic=()=>{},cambio=true,fresco=0,nueva;
    if(!L.eqs.includes(eq))return abre();
    const g=mem.get('mz');ns[eq]=0;D[eq]={a:{}};if(g?.id==id&&g.eq==eq){ns[eq]=g.n;D[eq]=g.d}
    const Y=D[eq];Y.a=Y.a||{};
    const mio=i=>Y.a[i]=Y.a[i]||{};
    const guarda=()=>{sucio=true;cambio=true;espera=Math.min(espera,Date.now());mem.set('mz',{id,eq,n:ns[eq],d:Y})};
    const mete=d=>{if(d.s?.id!=id){if(d.s){nueva=d.s.id;if(!d.s.t0&&!yendo&&(mzFase(L,el()).f!='f'||guardado)){yendo=1;pita(880,.12);if(mira)setTimeout(()=>vivo()&&abre(),2500);else otra(id)}}return}
      if(d.s.t0&&d.s.t0<t0)t0=d.s.t0;
      for(const e of d.e){if(e.eq==eq){if(e.n>ns[eq]){if(e.tel!=tel&&!mira&&mzFase(L,el()).f!='f')return fueraYa();ns[eq]=e.n;Object.keys(Y).forEach(k=>delete Y[k]);Object.assign(Y,e.d);Y.a=Y.a||{};visto='';cambio=true}}
        else if(e.n>(ns[e.eq]??-1)){ns[e.eq]=e.n;D[e.eq]=e.d||{};cambio=true}}};
    const fueraYa=()=>{abre()};
    const vive=e=>e==eq||mzAhora()-(D[e]?.h||0)<9000;
    const el=()=>(mzAhora()-t0)/1000,puntos=i=>mzPuntos(L,D,i);
    mete(d0);if(!vivo()||my!=mzN)return;

    // Una sola petición a la vez: si hay algo que contar (o toca latido) se envía; si no, se pregunta
    async function ciclo(){const a=Date.now(),F=mzFase(L,el()),k=L.p[F.i]?.k,rap=F.f=='j'&&k!='q';
      if(ocupado||a<espera)return;const paso=F.f=='f'&&F.r>12?3000:rap?600:900;
      if(!(sucio&&a-ultP>(k=='d'&&L.p[F.i]?.eq==eq?450:80))&&a-ultP<paso)return;
      ocupado=1;let env=!mira&&(sucio||(a-ultN>3000&&F.f!='f'));
      try{let r;if(env){sucio=false;ns[eq]=Math.max(ns[eq]+1,Math.round(mzAhora()));Y.h=Math.round(mzAhora());Y.y=mem.get('yo');Y.m=solo||'mix';ultN=a;const n=ns[eq];r=await mzApi({tipo:'doc',id,eq,tel,n,d:Y})}else r=await mzApi();
        if(!vivo())return;fallos=0;if($('#net'))$('#net').hidden=true;if(F.f=='f'&&F.r>2.5&&!sucio)fresco=1;mete(r)}
      catch{if(env)sucio=true;fallos++;espera=Date.now()+300+Math.random()*700*Math.min(fallos,5);if(fallos>2)mal()}finally{ocupado=0;ultP=Date.now()}}

    // ¿Ha terminado la prueba? Solo se espera a los equipos que dan señales
    function hecha(i,r){const p=L.p[i];
      if(p.k=='q'){const v=L.eqs.filter(vive);return v.every(e=>mzDoc(D,e,i).o!=null)}
      if(p.k=='d')return!vive(p.eq)&&r>8||(mzDoc(D,p.eq,i).k||0)>=p.w.length;
      if(p.k=='s'){const c=mzCancion(L,i,D);return!!c.gana||c.fin||!vive(p.eq)&&r>8||!c.otros.some(vive)||r>p.j*.8+2.5&&!c.turno&&!c.pul.length}
      if(p.k=='t'||p.k=='m')return!vive(p.eq)&&r>8;
      return false}
    async function corta(F){const k=F.i+'-'+t0;if(cortado==k||sucio||ocupado||F.q<1.2)return;cortado=k;const v=t0;
      await new Promise(o=>setTimeout(o,250+Math.random()*350));const f=mzFase(L,el());if(!vivo()||t0!=v||f.i!=F.i||f.f!='j')return;
      try{const r=await mzApi({tipo:'corta',id,t0:v,ms:Math.max(1,Math.round(f.q*1000))});if(vivo())mete(r)}catch{cortado=''}}

    const paso=()=>{if(!vivo())return;const F=mzFase(L,el()),k=F.f+F.i;
      if(k!=visto){visto=k;act=tic=()=>{};
        if(F.i>0&&F.f=='a'&&Y.z&&Y.z.i<F.i){delete Y.z;sucio=true}
        ({c:cuentaAtras,a:aviso,j:F.f=='j'?{q:pregunta,d:dibujo,t:rafaga,m:rafaga,s:cancion}[L.p[F.i].k]:0,r:revela,f:fin})[F.f](F.i,F);cambio=true}
      if(cambio){cambio=false;act()}
      txt('#cu',Math.ceil(F.q));const b=$('.bar div');if(b)b.style.transform=`scaleX(${Math.max(0,F.q/L.p[F.i].j)})`;
      if(F.f=='j'){const s=Math.ceil(F.q);if(s!=paso.s){paso.s=s;if(s<=5&&s>0)pita(660,.04)}if(F.r>1.5&&hecha(F.i,F.r))corta(F)}
      tic(F)};
    const cab=i=>top_('',`${i+1} de ${nT}`),bar='<div class="bar"><div></div></div>';
    const t=()=>{const F=mzFase(L,el());return F.f=='j'?Math.round(F.r*1000):null};
    // Marcador de lo que hace cada equipo en este momento
    const vivos=(f,l=L.eqs)=>`<div class="mz-v ${l.length>3?'cuatro':''}">${l.map(e=>{const[x,on]=f(e);return`<div class="mz${e} ${on?'':'off'} ${e==eq?'yo':''}">${mzEq(e)}<b>${x}</b></div>`}).join('')}</div>`;
    const tablaP=(i,g)=>{const R=puntos(i);const M=Math.max(...Object.values(R.tot));return`<div class="mz-t">${[...L.eqs].sort((a,b)=>R.tot[b]-R.tot[a]||a-b).map(e=>`<div class="mz${e}"><span>${mzEq(e)}${M>R.tot[e]?` <small>a ${M-R.tot[e]}</small>`:''}</span>${g?`<span>${R.g[e]?'+'+R.g[e]:'0'}</span>`:''}<b>${R.tot[e]}</b></div>`).join('')}</div>`};
    const quien=i=>{const j=L.j?.[eq]||[];return j.length?esc(j[i%j.length]):''};

    function que(i){const p=L.p[i],yo=p.eq==eq,q=quien(i),una=q||'Una persona';
      const h={q:'Respondéis todos los equipos. Cuanto antes, más puntos.',
        d:yo?`Os toca dibujar. ${una} dibuja todas las palabras que pueda en 60 segundos, sin letras ni números.`:`Dibuja el equipo ${chip(p.eq)}<br>Escribid qué es. La palabra es para quien la acierte primero, y sale otra.`,
        t:yo?`¡Os toca! ${una} describe las palabras a vuestro equipo sin decir las prohibidas.`:`Juega: ${chip(p.eq)}<br>Os sale su carta: vigilad que no digan lo prohibido.`,
        m:yo?`¡Os toca! ${una} hace mímica para vuestro equipo, sin hablar ni hacer ruidos.`:`Juega: ${chip(p.eq)}<br>Os sale su carta. Disfrutad y no la digáis.`,
        s:yo?`Os toca tararear. ${una} tararea bien alto, sin decir la letra, para los demás equipos.`:`Tararea el equipo ${chip(p.eq)}<br>En cuanto la sepáis, pulsad el botón rojo y decidla en voz alta.`}[p.k];
      const lleva=q?`Coge el móvil: <b>${q}</b>`:'<b>Pasad el móvil a otra persona</b>';
      return`<div class="mz-av">${ICONOS[MZ_I[p.k]]||''}</div><h1>${MZ_N[p.k]}</h1><p style="font-size:20px">${h}</p><div class="card" style="font-size:22px">${lleva}</div>`}
    function cuentaAtras(){P(`${top_(tit)}<div class="mid cen"><p>¡Preparados! Sois ${chip(eq)}</p>${que(0)}<div class="mz-cu" id="cu"></div></div>`)}
    function aviso(i){const p=L.p[i];pita(520,.12);
      P(`${cab(i)}<div class="mid cen">${que(i)}<div class="mz-cu" id="cu"></div></div>`)}

    function pregunta(i){const p=L.p[i];visto_('tri2',p.q);
      P(`${cab(i)}${bar}<p>${esc(p.c)}</p><div class="mid"><div class="big" style="font-size:clamp(23px,6.6vw,32px)">${esc(p.q)}</div></div><div class="ops">${p.o.map(o=>`<button data-o>${esc(o)}</button>`).join('')}</div><div id="v"></div>`,
        {'[data-o]':(b,j)=>{const x=t();if(x==null||mio(i).o!=null)return;Object.assign(mio(i),{o:j,t:x});pita(700,.06);guarda()}});let n=0;
      act=()=>{const m=mio(i).o;if(m!=null)$$('[data-o]').forEach((o,j)=>{o.disabled=true;if(j==m){o.style.background='var(--ink)';o.style.color='#fff'}});
        const c=L.eqs.filter(e=>e!=eq&&mzDoc(D,e,i).o!=null).length;if(c>n)pita(440,.05);n=c;
        htm('#v',vivos(e=>{const x=mzDoc(D,e,i).o!=null;return[x?'¡Ya!':'…',x]}))}}

    function pintaTrazos(cv,S,max=1e9){const w=cv.clientWidth,d=devicePixelRatio||1,H=cv.clientHeight;if(cv.width!=Math.round(w*d)||cv.height!=Math.round(H*d)){cv.width=Math.round(w*d);cv.height=Math.round(H*d)}
      const c=cv.getContext('2d'),k=cv.width/512;c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,512,600);c.lineCap=c.lineJoin='round';c.lineWidth=7;let n=0;
      for(const s of S){if(n>=max)break;c.strokeStyle=MZ_COL[s[0]]||'#111';c.beginPath();let x=s.charCodeAt(1)-256,y=s.charCodeAt(2)-256;c.moveTo(x,y);c.lineTo(x+.1,y);n++;
        for(let j=3;j+1<s.length&&n<max;j+=2,n++)c.lineTo(s.charCodeAt(j)-256,s.charCodeAt(j+1)-256);c.stroke()}}
    const largo=S=>S.reduce((a,s)=>a+(s.length-1)/2,0),va=i=>mzDoc(D,L.p[i].eq,i).k||0,trazos=i=>{const z=D[L.p[i].eq]?.z;return z?.i==i&&z.k==va(i)?z.s:[]};
    // Los aciertos se anuncian sin la palabra; los fallos los ve todo el mundo
    const intentos=i=>{const p=L.p[i],k=va(i);return L.eqs.flatMap(e=>(mzDoc(D,e,i).w||[]).filter(w=>w[2]==k).map(w=>[w[0],e,mzIgual(w[1],p.w[k]||'')?'':w[1]])).sort((a,b)=>b[0]-a[0]).map(([,e,w])=>`<span class="mz-ch mz${e}">${w?`«${esc(w)}»`:`¡${mzEq(e)} acierta!`}</span>`).join('')};
    const ultima=i=>{const x=(mzDoc(D,L.p[i].eq,i).v||[]).slice(-1)[0];return x?`<p class="cen"><b>«${esc(L.p[i].w[x[1]])}»: ${x[0]?mzEq(x[0]):'pasan'}</b></p>`:''};
    function dibujo(i){const p=L.p[i],yo=p.eq==eq;let nn=0;const suena=()=>{const n=L.eqs.reduce((a,e)=>a+(e==eq?0:(mzDoc(D,e,i).w||[]).length),0);if(n>nn)pita(440,.05);nn=n};
      if(yo){let col=0;if(Y.z?.i!=i)Y.z={i,k:mio(i).k||0,s:[]};const S=()=>Y.z.s;
        P(`${cab(i)}${bar}<p class="cen">Dibujad: <b id="pal" style="font:400 26px var(--cartel)"></b></p><canvas class="mz-cv" aria-label="Lienzo para dibujar"></canvas><div class="tinta">${MZ_COL.map((x,j)=>`<button style="background:${x}" aria-pressed="${!j}" aria-label="${['Negro','Rojo','Azul','Verde','Naranja'][j]}"></button>`).join('')}</div><div class="row"><button id="bo">Borrar</button><button id="pa">Pasar palabra</button></div><div class="mz-w" id="w"></div>`,
          {'.tinta button':(b,j)=>{col=j;$$('.tinta button').forEach(o=>o.setAttribute('aria-pressed',o==b))},'#bo':()=>{Y.z.s=[];guarda();pintaTrazos(cv,S())},'#pa':()=>pasa(0)});
        const pasa=(e,x=0)=>{const m=mio(i),k=m.k||0;if(k>=p.w.length||t()==null)return;(m.v=m.v||[]).push([e,k,x]);m.k=k+1;Y.z={i,k:k+1,s:[]};pid=null;if(e){pita(1040,.15);confeti(16,.8)}calma(300);guarda();pintaTrazos(cv,S())};
        const cv=$('.mz-cv');let pid=null,px,py;const pos=e=>{const b=cv.getBoundingClientRect(),f=512/cv.clientWidth,l=v=>Math.max(0,Math.min(511,Math.round(v)));return[l((e.clientX-b.left-cv.clientLeft)*f),l((e.clientY-b.top-cv.clientTop)*f)]};
        const mas=(x,y)=>String.fromCharCode(256+x,256+y);
        cv.onpointerdown=e=>{if(pid!==null||largo(S())>8000)return;pid=e.pointerId;try{cv.setPointerCapture(pid)}catch{}[px,py]=pos(e);S().push(col+mas(px,py));guarda();pintaTrazos(cv,S())};
        cv.onpointermove=e=>{if(e.pointerId!==pid||!S().length||largo(S())>8000)return;const c=e.getCoalescedEvents?.()||[];for(const q of c.length?c:[e]){const[x,y]=pos(q);if(Math.hypot(x-px,y-py)<4)continue;px=x;py=y;S()[S().length-1]+=mas(x,y)}sucio=true;pintaTrazos(cv,S())};
        cv.onpointerup=cv.onpointercancel=e=>{if(e.pointerId===pid){pid=null;guarda()}};pintaTrazos(cv,S());
        act=()=>{suena();const k=mio(i).k||0,g=L.eqs.filter(e=>e!=eq).map(e=>[e,mzAcierta(p,mzDoc(D,e,i),k)]).filter(x=>x[1]).sort((a,b)=>a[1][0]-b[1][0]||a[0]-b[0])[0];if(g&&t()!=null)pasa(g[0],g[1][0]);
          const q=p.w[mio(i).k||0];txt('#pal',q||'¡Todas!');if(q)visto_('dibuja',q);htm('#w',intentos(i)||ultima(i)||'Aquí veréis lo que escriben los demás.')};return}
      P(`${cab(i)}${bar}<form class="mz-in" id="fo"><input id="in" maxlength="60" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="¿Qué es?" aria-label="¿Qué es el dibujo?"><button class="p" id="en">Enviar</button></form><p id="ya" hidden></p><canvas class="mz-cv" aria-label="Dibujo en directo"></canvas><div class="mz-w" id="w"></div><p class="mz-no">Dibuja el equipo ${chip(p.eq)}</p>`);
      const cv=$('.mz-cv'),inp=$('#in');let vis=0,ya,ka=0;
      inp.onfocus=()=>{document.body.classList.add('mz-tec');setTimeout(()=>scrollTo(0,0),60)};inp.onblur=()=>document.body.classList.remove('mz-tec');
      $('#en').onpointerdown=e=>e.preventDefault(); // el teclado no se cierra al enviar
      $('#fo').onsubmit=e=>{e.preventDefault();const v=inp.value.trim().replace(/\s+/g,' '),x=t(),m=mio(i),k=va(i);if(!v||x==null)return;m.w=m.w||[];inp.value='';if(m.w.length>70||mzAcierta(p,m,k))return;m.w.push([x,v,k]);const si=mzIgual(v,p.w[k]||'');pita(si?1040:200,.15);if(si)confeti(16,.8);guarda()};
      tic=()=>{const S=trazos(i),n=largo(S);if(n<vis||ka!=va(i)){vis=0;ka=va(i);tic.n=-1}const cw=Math.round(cv.clientWidth*(devicePixelRatio||1));if(vis<n||cw!=cv.width||tic.n!=n){vis+=Math.max(0,Math.min(n-vis,Math.ceil((n-vis)/5)));tic.n=n;pintaTrazos(cv,S,vis)}};
      act=()=>{suena();const k=va(i);inp.placeholder=mzAcierta(p,mio(i),k)?'¡Bien! Sale otra':'Escribe qué es';if(k)visto_('dibuja',p.w[k-1]);htm('#w',intentos(i)||ultima(i))}}

    function rafaga(i){const p=L.p[i],c=p.c[p.eq];
      const naipe=y=>p.k=='m'?`<div class="big">${esc(y)}</div>`:`<div class="big">${esc(y[0])}</div><div class="card"><b>Prohibido decir</b><h2 style="line-height:1.35;font-size:24px">${y.slice(1).map(esc).join('<br>')}</h2></div>`;
      if(p.eq!=eq){let an=0;P(`${cab(i)}${bar}<p class="cen">Juega: ${chip(p.eq)}</p><div class="mid cen" id="c"></div><div class="card cen"><b>Aciertos</b><div class="big" id="ac">0</div></div>`);
        act=()=>{const x=mzDoc(D,p.eq,i),h=x.h||0;if(h>an)pita(880,.08);an=h;txt('#ac',h);htm('#c',`<p>${p.k=='t'?'Vigilad que no digan lo prohibido':'Están haciendo mímica de'}</p>${naipe(c[(h+(x.p||0))%c.length])}`)};return}
      const m=mio(i);m.h=m.h||0;m.p=m.p||0;let car=-1;
      const da=(k,f)=>()=>{if(t()==null)return;m[k]++;pita(f,.1);calma(300);guarda()};
      P(`${cab(i)}${bar}<div id="v"></div><div class="mid cen" id="c"></div><div class="row"><button id="no">Pasar</button><button class="p" id="si">¡Acierto!</button></div>`,{'#si':da('h',1040),'#no':da('p',300)});
      act=()=>{const x=mio(i),k=(x.h||0)+(x.p||0),y=c[k%c.length];if(k!=car){car=k;$('#c').innerHTML=(p.k=='m'?'<p>Haced mímica, sin hablar</p>':'')+naipe(y)}
        htm('#v',`<p class="cen"><b>Aciertos: ${x.h||0}</b></p>`)}}

    function cancion(i,F){const p=L.p[i],yo=p.eq==eq,cierra=p.j*.8*1000;let quT='';
      const est=c=>vivos(e=>e==c.turno?['Contesta',1]:c.fuera.includes(e)?['Falló',0]:['…',0],c.otros);
      if(yo){P(`${cab(i)}${bar}<div class="mid cen" id="c"></div><div id="v"></div><div id="b" class="ops"></div>`);
        const h=mio(i),pone=f=>()=>{f();guarda()};let tu;
        act=()=>{const c=mzCancion(L,i,D);if(c.turno&&c.turno!=tu)pita(990,.3);tu=c.turno;
          htm('#v',est(c));htm('#c',c.gana||c.fin?`<h1>${c.gana?`¡Acierta ${mzEq(c.gana[0])}!`:'Nos rendimos'}</h1>`:c.turno?`<h1>Contesta ${mzEq(c.turno)}</h1><p>Parad de tararear. Tienen que decir:</p><div class="big">${esc(c.c[0])}</div>`:`<p>Tararead sin decir la letra</p><div class="big">${esc(c.c[0])}</div><p>${esc(c.c[1])}</p>`);
          const m=c.gana||c.fin?'':c.turno?'t':'n';if($('#b')._m!=m+c.r){$('#b')._m=m+c.r;calma(300);$('#b').innerHTML=m=='t'?'<div class="row"><button class="no" id="n">No es</button><button class="ok" id="k">¡Sí, es!</button></div>':m?`<div class="row">${c.r?'':'<button id="o">Otra canción</button>'}<button id="r">Rendirse</button></div>`:'';
            const on=(q,f)=>{if($(q))$(q).onclick=pone(f)},ver=ok=>()=>{if(!h.tu)return;(h.v=h.v||[]).push([h.tu[0],ok,h.tu[1]]);delete h.tu;pita(ok?1040:200,.2)};
            on('#k',ver(1));on('#n',ver(0));on('#o',()=>h.x=((h.x||0)+1)%p.c.length);on('#r',()=>h.fin=1)}};
        // El turno se fija cuando todos los que pueden pulsar han dado señales después de la primera pulsación (o a los 3,5 s):
        // así una pulsación anterior que venía por una red lenta no se pierde
        tic=F=>{const c=mzCancion(L,i,D);if(c.gana||c.fin||c.turno||!c.pul.length)return;const abs=mzAhora()-F.r*1000+c.pul[0][1];if(c.pueden.filter(vive).every(e=>c.pul.some(q=>q[0]==e)||(D[e]?.h||0)>abs)||F.r*1000-c.pul[0][1]>3500){h.tu=c.pul[0];guarda()}};return}
      P(`${cab(i)}${bar}<p class="cen">Tararea el equipo ${chip(p.eq)}</p><div class="mid"><button class="mz-pul" id="pu"></button></div><div id="v"></div>`);
      const b=$('#pu'),pulsa=e=>{e?.preventDefault?.();const x=t(),c=mzCancion(L,i,D),m=mio(i);if(x==null||x>cierra||c.gana||c.fin||c.turno||!c.pueden.includes(eq)||(m.b||[]).some(q=>q[0]==c.r))return;(m.b=m.b||[]).push([c.r,x]);pita(1200,.15);navigator.vibrate?.(80);guarda();paso()};
      b.onpointerdown=pulsa;b.onclick=e=>{if(!e.detail)pulsa(e)};let cerr,visto_=-1;
      act=()=>{const c=mzCancion(L,i,D);if(c.pul.length&&!c.turno&&visto_!=c.r){visto_=c.r;sucio=true} // señal para quien tararea
        const he=(mio(i).b||[]).some(q=>q[0]==c.r),k=c.gana?`¡Acierta ${mzEq(c.gana[0])}!`:c.fin?'Se rinden':c.turno==eq?'¡Os toca! Decidla en voz alta':c.turno?`Contesta ${mzEq(c.turno)}`:he?'¡Pulsado! Mirando quién ha sido el primero':c.fuera.includes(eq)?'Habéis fallado. Turno del resto':cerr?'¡Tiempo!':'¡Pulsad!';
        txt('#pu',k);b.disabled=k!='¡Pulsad!';b.style.background=c.turno==eq?'#ffe04d':'';if(k!=quT&&c.turno)pita(c.turno==eq?990:300,.25);quT=k;htm('#v',est(c))};
      tic=F=>{if(!cerr&&F.r*1000>cierra){cerr=1;act()}}}

    function revela(i){const p=L.p[i];let fie;pita(p.k=='t'||p.k=='m'?200:620,.3);
      P(`${cab(i)}<div class="mid" id="c"></div>`);
      act=()=>{const g=puntos(i).g[eq],otro=(p.k=='t'||p.k=='m')&&p.eq!=eq,h=`<h1>${otro?'¡Tiempo!':g?`+${g} puntos`:'Esta vez, nada'}</h1>`;if(g&&!fie){fie=1;confeti(26,1)}let x='';
        if(p.k=='q'){const no=L.eqs.filter(e=>mzDoc(D,e,i).o==null);x=`<p>${esc(p.q)}</p><div class="mz-op">${p.o.map((o,j)=>`<div class="${j==p.ok?'ok':''}"><span>${j==p.ok?'✓ ':''}${esc(o)}</span>${L.eqs.filter(e=>mzDoc(D,e,i).o===j).map(chip).join('')}</div>`).join('')}</div>${no.length?`<p>Sin responder: ${no.map(chip).join(' ')}</p>`:''}`}
        if(p.k=='d'){const v=mzDoc(D,p.eq,i).v||[],k=va(i);x=`<p>Dibujaba: ${chip(p.eq)}</p><div class="mz-op">${v.slice(-6).map(q=>`<div><span>${esc(p.w[q[1]])}</span>${q[0]?chip(q[0]):'Pasada'}</div>`).join('')}${p.w[k]?`<div><span>${esc(p.w[k])}</span>Sin tiempo</div>`:''}</div>`}
        if(p.k=='s'){const c=mzCancion(L,i,D);x=`<p>Era</p><div class="big">${esc(c.c[0])}</div><p>${esc(c.c[1])}</p><h2>${c.gana?`La ha sacado ${mzEq(c.gana[0])}`:'No la ha sacado nadie'}</h2>`}
        if(p.k=='t'||p.k=='m'){const n=mzDoc(D,p.eq,i).h||0;x=`<p>${chip(p.eq)} ${n} ${n==1?'acierto':'aciertos'}</p>`};
        const n=h+x+tablaP(i,1);htm('#c',n)}}

    function fin(){MENU=null;enPartida=0;P(`${top_(tit)}<div class="mid" id="c"><h1 class="cen">Contando puntos…</h1></div><button class="p" id="s">Jugar otra vez</button><button id="ot">Elegir otro juego</button><button id="mk">Ver el marcador</button>`,
        {'#mk':()=>location.hash='marcador','#ot':()=>location.hash='elige','#s':async b=>{b.disabled=true;yendo=1;txt('#s','Entrando…');try{const r=await mzIns({tipo:'entra',eq,tel,n:0,d:{h:Math.round(mzAhora()),m:solo||'mix',y:mem.get('yo')},viejo:id});if(!vivo())return;viejo=id;const m=r.e.find(e=>e.eq==eq);m?.tel==tel&&!r.s.t0?sala(r,eq):abre()}catch{yendo=0;b.disabled=false;txt('#s','Jugar otra vez');mal()}}});let ya;
      // Se espera a tener los últimos documentos de todos antes de dar el ganador y guardarlo
      act=()=>{if(!fresco)return;const R=puntos(nT-1),m=Math.max(...Object.values(R.tot)),g=L.eqs.filter(e=>R.tot[e]==m);
        const risas=L.p.flatMap((p,i)=>p.k=='d'?L.eqs.flatMap(e=>(mzDoc(D,e,i).w||[]).filter(w=>p.w[w[2]]&&!mzIgual(w[1],p.w[w[2]])).slice(-1).map(w=>`<div>${chip(e)} vio «${esc(w[1])}» y era «${esc(p.w[w[2]])}»</div>`)):[]).slice(0,4);
        htm('#c',`<h1>${m?g.length>1?'¡Empate!':`¡Gana ${mzEq(g[0])}!`:'Nadie ha puntuado'}</h1>${tablaP(nT-1)}${risas.length?`<h2>Lo que visteis en los dibujos</h2><div class="card" style="display:grid;gap:6px">${risas.join('')}</div>`:''}`);
        if(!ya){ya=1;guardado=1;if(m)confeti(110,2.4);[660,880,1100].forEach((f,k)=>setTimeout(()=>vivo()&&pita(f,.18),k*170));
          if(!G.h?.some(h=>h.id==id)&&!pend.some(x=>x[1].id==id)&&el()-mzTotal(L)<3600)apunta(L.m||'mix',L.eqs.map(e=>({n:mzEq(e),j:L.j?.[e]||[],p:Math.max(0,Math.min(999,R.tot[e]))})),{},id)}};
      tic=()=>{if(fresco&&!ya)act();}}
    if(!mira)vigila();cada(80,paso);cada(120,ciclo);paso()}
  abre()}
