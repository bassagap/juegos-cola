// ---- La partida: un solo juego para todo el grupo, cada persona con su móvil. Van saliendo rondas distintas.
// La fase sale del plan y de la hora del servidor; los puntos, del plan y de lo que ha hecho cada persona.
// Así todos los móviles ven lo mismo sin que ninguno dirija.
const PA_COL=['#111111','#d9001b','#0b5bd3','#0a8a3a','#ff9500'];
const RONDAS={q:"Preguntes",v:"Cert o fals",d:"Dibuix",t:"Paraula prohibida",m:'Mímica',s:"Cançons",i:"L'impostor",p:"A qui li escau més?"},RON_I={q:'trivial',v:'pie',d:'dibuja',t:'tabu',m:'probable',s:'mix',i:'impostor',p:'probable'};
const DURA=[["Curta",6],['Normal',12],["Llarga",20]],ajustes=()=>({r:'qvdtmsip',l:1,...G?.aj});
let paN=0,paOff=0,paRtt=1e9;const paAhora=()=>Date.now()+paOff;
const paTel=()=>{let t=mem.get('mz-tel');if(!t){t=Math.random().toString(36).slice(2,14);mem.set('mz-tel',t)}return t};

// --- Parte pura: misma entrada, mismo resultado en todos los móviles
const limpiaP=t=>llano(String(t)).replace(/·/g,'').replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(x=>x&&!['el','la','los','las','un','una','unos','unas','lo','de','del','al','a','en','els','les','l','d','dels','als'].includes(x)).map(x=>x.length>3?x.replace(/s$/,''):x).join('');
function igualP(a,b){a=limpiaP(a);b=limpiaP(b);if(!a||!b)return false;if(a==b)return true;
  if(b.length<6||Math.abs(a.length-b.length)>1)return false; // una errata en palabras largas vale
  let i=0;while(i<a.length&&a[i]==b[i])i++;const x=a.length>=b.length?1:0,y=b.length>=a.length?1:0;return a.slice(i+x)==b.slice(i+y)}
const paDoc=(D,k,i)=>D[k]?.a?.[i]||{};
// Quiénes han estado en la ronda i con el equipo eq (cada móvil lo apunta al empezarla)
const paDe=(D,eq,i)=>Object.keys(D).filter(k=>paDoc(D,k,i).e==eq).sort();
// Quien dibuja, describe o tararea: el que toca, o el último de su equipo que ha dicho «lo hago yo»
const paActor=(L,D,i)=>{const p=L.p[i],y=paDe(D,p.eq,i).filter(k=>paDoc(D,k,i).yo).sort((a,b)=>paDoc(D,b,i).yo-paDoc(D,a,i).yo)[0];return y||p.quien};
// Si a mitad de turno cambia quien juega, se suma lo de los dos
function paJunta(L,D,i){const p=L.p[i],l=paDe(D,p.eq,i).map(k=>paDoc(D,k,i)),su=c=>l.reduce((a,x)=>a+(x[c]||0),0);
  return{h:su('h'),p:su('p'),k:su('k'),x:su('x'),fin:l.some(x=>x.fin),v:l.flatMap(x=>x.v||[]).sort((a,b)=>a[1]-b[1]),tu:paDoc(D,paActor(L,D,i),i).tu}}
const paAcierta=(p,x,k)=>(x.w||[]).find(w=>w[2]==k&&igualP(w[1],p.w[k]||''));
// Canción: quien tararea fija de quién es el turno y si ha acertado, así nadie ve un ganador distinto
function paCancion(L,i,D){const p=L.p[i],h=paJunta(L,D,i),v=h.v,otros=L.eqs.filter(e=>e!=p.eq),k=v.length%otros.length,fuera=k?v.slice(-k).map(x=>x[0]):[];
  const gana=v.find(x=>x[2]),r=v.length,pueden=otros.filter(e=>!fuera.includes(e));
  const pul=pueden.flatMap(e=>paDe(D,e,i).map(q=>[e,(paDoc(D,q,i).b||[]).find(b=>b[0]==r)?.[1],q])).filter(x=>x[1]!=null).sort((a,b)=>a[1]-b[1]||(a[2]<b[2]?-1:1));
  return{gana,r,fuera,pueden,pul,otros,turno:gana||h.fin?0:h.tu?.[0]||0,quien:h.tu?.[2],fin:h.fin,c:p.c[h.x%p.c.length]}}
// Votaciones: la frase la gana quien más votos recibe (mínimo dos); a un impostor se le pilla si tiene más votos que cualquiera que no lo sea
function paVotos(L,i,D){const p=L.p[i],n=p.o.map(()=>0);L.eqs.forEach(e=>paDe(D,e,i).forEach(k=>{const o=paDoc(D,k,i).o;if(n[o]!=null)n[o]++}));
  const M=Math.max(...n),es=j=>!!p.imp?.includes(xClave(p.o[j])),lim=Math.max(0,...n.filter((_,j)=>!es(j)));
  return{n,top:M>1?p.o.map((_,j)=>j).filter(j=>n[j]==M):[],es,pillado:k=>{const j=p.o.findIndex(x=>xClave(x)==k);return j>=0&&n[j]>lim}}}
const rapP=(b,x,t,p)=>b+Math.round(x*Math.max(0,1-t/(p.j*1000)));
// Puntos de cada persona y de cada equipo en una ronda
function paGana(L,i,D){const p=L.p[i],g={},u={},mas=(k,n)=>u[k]=(u[k]||0)+n;L.eqs.forEach(e=>g[e]=0);
  if('qv'.includes(p.k))for(const e of L.eqs){const l=paDe(D,e,i);let s=0;for(const k of l){const x=paDoc(D,k,i);if(x.o===p.ok){const n=rapP(40,10,x.t,p);s+=n;mas(k,n)}}g[e]=l.length?Math.round(s/l.length):0}
  if('pw'.includes(p.k)){const V=paVotos(L,i,D),pts=p.k=='p'?30:40;
    for(const e of L.eqs){const l=paDe(D,e,i).filter(k=>!p.imp?.includes(k));let s=0;for(const k of l){const o=paDoc(D,k,i).o;if(o!=null&&(p.k=='p'?V.top.includes(o):V.es(o))){s+=pts;mas(k,pts)}}g[e]=l.length?Math.round(s/l.length):0}
    for(const k of p.imp||[]){const e=paDoc(D,k,i).e;if(e&&!V.pillado(k)){g[e]=Math.min(50,g[e]+30);mas(k,30)}}}
  if(p.k=='d'){for(const v of paJunta(L,D,i).v)if(v[0]){g[v[0]]+=10;g[p.eq]+=8;mas(v[3],10)}L.eqs.forEach(e=>g[e]=Math.min(50,g[e]))}
  if(p.k=='s'){const c=paCancion(L,i,D);if(c.gana){const n=rapP(30,20,c.gana[3],p);g[c.gana[0]]=n;g[p.eq]=30;mas(c.gana[4],n)}}
  if(p.k=='t'||p.k=='m')g[p.eq]=Math.min(50,paJunta(L,D,i).h*(p.k=='t'?8:10));
  return{g,u}}
function paPuntos(L,D,hasta){const tot={},per={};L.eqs.forEach(e=>tot[e]=0);let r={g:{},u:{}};
  for(let i=0;i<=hasta&&i<L.p.length;i++){r=paGana(L,i,D);L.eqs.forEach(e=>tot[e]+=r.g[e]);for(const k in r.u)per[k]=(per[k]||0)+r.u[k]}
  return{tot,per,...r}}
// Premios del final: salen de lo que ha hecho cada persona
function paPremios(L,D){const P=[],mejor=(o,min,f)=>{const[k,n]=Object.entries(o).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1))[0]||[];if(n>=min)P.push(f(k,n))},ojo={},racha={},va={},t={},men=new Set();let voto;
  L.p.forEach((p,i)=>{
    if('qv'.includes(p.k))for(const k of Object.keys(D)){const x=paDoc(D,k,i);if(!x.e)continue;if(x.o===p.ok){va[k]=(va[k]||0)+1;racha[k]=Math.max(racha[k]||0,va[k]);(t[k]=t[k]||[]).push(x.t)}else va[k]=0}
    if(p.k=='d')for(const v of paJunta(L,D,i).v)if(v[0])ojo[v[3]]=(ojo[v[3]]||0)+1;
    if(p.k=='p'){const V=paVotos(L,i,D),j=V.top[0];if(j!=null&&!(voto?.n>=V.n[j]))voto={n:V.n[j],k:xClave(p.o[j]),q:p.q}}
    if(p.k=='w')for(const k of p.imp)if(paDoc(D,k,i).e&&!paVotos(L,i,D).pillado(k))men.add(k)});if(men.size)P.push(['mentira',[...men]]);
  if(voto)P.unshift(['pega',voto.k,voto.q]);
  mejor(ojo,2,(k,n)=>['ojo',k,n]);mejor(racha,3,(k,n)=>['racha',k,n]);
  const m=Object.entries(t).filter(([,l])=>l.length>2).map(([k,l])=>[k,l.reduce((a,x)=>a+x,0)/l.length/1000]).sort((a,b)=>a[1]-b[1]||(a[0]<b[0]?-1:1))[0];if(m)P.push(['rapidez',...m]);
  return P.slice(0,4)}
const paDur=p=>p.a+p.j+p.r,paTotal=L=>L.p.reduce((a,p)=>a+paDur(p),0);
function paFase(L,el){if(el<0)return{f:'c',i:0,r:el,q:-el};let x=0;
  for(let i=0;i<L.p.length;i++){const p=L.p[i];for(const f of['a','j','r']){if(el<x+p[f])return{f,i,r:el-x,q:x+p[f]-el};x+=p[f]}}
  return{f:'f',i:L.p.length,r:el-x,q:0}}
// T: equipos [{eq,j:[nombres],m:[claves con móvil]}]. Siempre se empieza con preguntas; después se alternan con las demás rondas
const paMov=T=>T.reduce((a,t)=>a+t.m.length,0),paSolos=T=>T.some(t=>t.j.length<2);
function planea(T,aj){
  const f=window.MZ_F||1,o=baraja(T),n=o.length,va={},corto=n>2,s2=corto?45:60;let usa=[...aj.r].filter(k=>k in RONDAS&&!(paSolos(T)&&'tm'.includes(k))&&!(paMov(T)<4&&'ip'.includes(k)));if(!usa.length)usa=['q'];
  const qs=usa.filter(k=>'qv'.includes(k)),act=baraja(usa.filter(k=>!'qv'.includes(k))),p=[],visto={},meta=DURA[aj.l][1]*60;let seg=0,b=0;
  o.forEach(t=>t.m=baraja(t.m));
  const mete=(k,x,a,j,r)=>{const pri=visto[k]?0:1;visto[k]=1;p.push({k,b,pri,a:a*f,j:j*f,r:r*f,...x});seg+='qv'.includes(k)?a+j*.5+r:a*.7+j+r};
  const pregs=c=>{b++;for(let i=0;i<c;i++){const k=qs.length<2?qs[0]:i%3==2?'v':'q',a=visto[k]?i?2.5:6:9;
    if(k=='q'){const q=sacaQ(),op=baraja(q.slice(2));mete('q',{c:q[0],q:q[1],o:op,ok:op.indexOf(q[2])},a,20,6)}
    else{const v=saca('vf',VF);mete('v',{q:v[0],o:["Cert","Fals"],ok:v[1]?0:1,x:v[2]},a,15,7)}}};
  const orden=l=>l.sort((a,b)=>a.localeCompare(b)),todos=orden(o.flatMap(t=>t.j)),conM=orden(o.flatMap(t=>t.j.filter(n=>t.m.includes(xClave(n)))));
  const prueba=k=>{b++;const a0=visto[k]?12:24;
    if(k=='p'){for(let i=0;i<3;i++)mete(k,{q:saca('probable',PROBABLE),o:todos},i?3:visto[k]?6:12,15,7);return}
    // El impostor va en dos partes: hablar y votar
    if(k=='i'){const m=baraja(conM.map(xClave)),x={c:saca('impostor',PALABRAS),imp:m.slice(0,m.length>7?2:1)};mete(k,{...x,ini:m[m.length-1]},a0,Math.min(150,40+8*m.length),0);mete('w',{...x,o:conM},0,25,10);return}
    for(const t of o){const g=va[t.eq]=(va[t.eq]??-1)+1,x={eq:t.eq,quien:t.m[g%t.m.length]},a=visto[k]?14:28,va_=c=>[...Array(c)];
    if(k=='d')mete(k,{...x,w:va_(9).map(()=>saca('dibuja',DIBUJA))},a,s2,8);
    if(k=='t')mete(k,{...x,c:va_(14).map(()=>saca('tabu',TABU))},a,s2,6);
    if(k=='m')mete(k,{...x,c:va_(10).map(()=>saca('mimica',MIMICA))},a,s2,6);
    if(k=='s')mete(k,{...x,c:va_(3).map(()=>saca('tararea',TARAREA))},a,45,7)}};
  if(!act.length)while(seg<meta&&p.length<70)pregs(3);
  else for(let i=0;seg<meta-30&&p.length<60;i++){if(qs.length)pregs(i?3:4);prueba(act[i%act.length])}
  if(act.length&&qs.length)pregs(3);
  return{v:3,eqs:o.map(t=>t.eq).sort(),j:Object.fromEntries(o.map(t=>[t.eq,t.j])),p}}

// --- Red
async function xApi(b){const a=Date.now(),j=await red.pide('x',G.c,b),z=Date.now();if(z-a<=paRtt+50){paRtt=z-a;paOff=j.ahora-(a+z)/2}return j}
async function xIns(b){for(let i=0;;i++)try{return await xApi(b)}catch(e){if(i>4||(e.st&&e.st<429))throw e;await new Promise(o=>setTimeout(o,300+Math.random()*600*(i+1)))}}
const xOjo=(e,s=15)=>paAhora()-(e.h||0)<s*1000,xClave=n=>String(n).toLowerCase();
// Una partida empezada sirve mientras no haya terminado y alguien siga en ella
const xViva=(d,s=90)=>!!d.s?.t0&&!!d.s.plan&&paAhora()-d.s.t0<paTotal(d.s.plan)*1000&&Object.values(d.e).some(e=>xOjo(e,s));

// Imagen con el resultado para mandarla al chat del grupo. Se hace en el móvil; no se sube a ningún sitio
async function comparteTarjeta(d){const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d'),INK='#231942',CO=['#ff8573','#7fd0f5','#cbacf7','#97d755'],car=n=>`${n}px Cartel, sans-serif`,sis=(n,p=600)=>`${p} ${n}px system-ui, sans-serif`;await document.fonts?.load(car(40)).catch(()=>{});
  const cabe=(t,f,n,w)=>{do c.font=f(n);while(c.measureText(t).width>w&&(n-=2)>20);return n},caja=(x,y,w,h,col)=>{c.fillStyle=col;c.strokeStyle=INK;c.lineWidth=6;c.beginPath();c.roundRect?c.roundRect(x,y,w,h,24):c.rect(x,y,w,h);c.fill();c.stroke()};
  c.fillStyle='#ffc928';c.fillRect(0,0,W,H);for(let i=0;i<18;i++){c.fillStyle=i%2?'#fff':INK;c.beginPath();c.rect(i*60,0,60,26);c.ellipse(i*60+30,26,30,24,0,0,Math.PI);c.fill()}
  c.fillStyle=INK;c.textBaseline='alphabetic';c.textAlign='center';c.font=car(54);c.fillText('PartyCola',W/2,140);cabe(d.tt,car,120,W-120);c.fillText(d.tt,W/2,275);let y=335;
  for(const[e,n,p]of d.eqs){caja(70,y,W-140,96,CO[e-1]);c.fillStyle=INK;c.textAlign='left';c.font=car(50);c.fillText(n,104,y+66);c.textAlign='right';c.fillText(p,W-104,y+66);y+=112}
  y+=28;const pr=d.pr.slice(0,Math.floor((H-120-y)/128));if(pr.length){caja(70,y,W-140,pr.length*128+24,'#fff');c.textAlign='left';for(const[a,x,n]of pr){c.fillStyle=INK;const t=`${a}: ${n}`;cabe(t,car,44,W-230);c.fillText(t,110,y+66);cabe(x,sis,34,W-230);c.fillText(x,110,y+112);y+=128}}
  c.textAlign='center';c.fillStyle=INK;c.font=sis(32,700);c.fillText(location.host+location.pathname.replace(/index\.html$|\/$/g,''),W/2,H-44);
  const bl=await new Promise(o=>cv.toBlob(o,'image/png')),f=new File([bl],'partycola.png',{type:'image/png'});
  if(navigator.canShare?.({files:[f]}))try{return await navigator.share({files:[f]})}catch(e){if(e.name=='AbortError')return}
  // Sin menú de compartir: se enseña para guardarla a mano
  const u=URL.createObjectURL(bl),m=document.createElement('dialog');m.className='menu';m.innerHTML=`<p>Mantén el dit a la imatge per desar-la o enviar-la.</p><img src="${u}" alt="${esc(d.tt)}" style="width:100%;border-radius:12px"><button class="p">Tanca</button>`;document.body.append(m);m.onclose=()=>{m.remove();URL.revokeObjectURL(u)};m.querySelector('button').onclick=()=>m.close();m.showModal()}

function jugar(){
  const my=++paN,vivo=()=>my==paN&&location.hash=='#jugar',tel=paTel(),tit='La partida';
  const P=(h,a={})=>{pinta(h+"<p id=\"net\" class=\"mz-net\" role=\"status\" hidden>Sense connexió. Els teus punts no es perden.</p>",{...X,...a});document.body.classList.remove('mz-tec')};
  const mal=()=>{if(vivo()&&$('#net'))$('#net').hidden=false};
  const txt=(q,t)=>{const e=$(q);if(e&&e.textContent!=t)e.textContent=t},htm=(q,h)=>{const e=$(q);if(e&&e._h!=h){e._h=h;e.innerHTML=h;return 1}};
  const chip=(e,n)=>`<span class="mz-ch mz${e}">${n?esc(n):EQ[e-1]}</span>`;
  limpia();if(!G)return location.hash='';if(!soy())return quienSoy(jugar);
  const yo=soy(),kyo=xClave(yo);let viejo;

  async function abre(){limpia();MENU=null;P(`${top_(tit)}<div class="mid cen"><h1>Entrant…</h1></div>`);
    try{const[d]=await Promise.all([xIns(),trae().catch(()=>{})]);if(!vivo())return;
      if(d.s?.t0&&!xViva(d))viejo=d.s.id;
      if(!miEq())await ponEq(yo,hueco());
      const r=await xIns({tipo:'entra',n:yo,eq:miEq(),tel,...(viejo?{viejo}:{})});if(!vivo())return;r.s.t0?corre(r):sala(r)}
    catch(e){if(vivo())P(`${top_(tit)}<div class="mid"><h1>No s'hi ha pogut entrar</h1><p>${e?.st==400||e?.st==404?"Hi ha una versió nova. Tanca la pàgina i torna-la a obrir.":"Mira si tens cobertura."}</p></div><button class="p" id="s">Torna-ho a provar</button>`,{'#s':()=>abre()})}}
  // Empezar de nuevo abre otra sala, y los demás móviles entran solos
  const otra=async id=>{limpia();MENU=null;P(`${top_(tit)}<div class="mid cen"><h1>Obrint una altra partida…</h1></div>`);viejo=id;await abre()};

  function sala(d){limpia();MENU={r:REGLAS.jugar};const id=d.s.id;let ult=d,oc,yendo;
    const estan=()=>Object.entries(ult.e).filter(([k,e])=>k==kyo||xOjo(e)).sort((a,b)=>a[0]<b[0]?-1:1);
    // Empieza quien ha abierto la partida; si no está, la primera persona de la lista
    const jefe=()=>{const l=estan();return(l.find(([,e])=>e.n==G.a?.por)||l[0])[1].n},J=jefe(),m=J==yo;
    // Quien no tiene móvil también cuenta en su equipo
    const T=()=>{const l=estan();return[1,2,3,4].map(eq=>{const c=l.filter(([,e])=>e.eq==eq);return{eq,m:c.map(x=>x[0]),j:[...new Set([...c.map(x=>x[1].n),...G.j.filter(n=>G.e?.[n]==eq&&!l.some(x=>x[1].n==n))])]}}).filter(t=>t.m.length)};
    P(`${top_(tit)}<h1>${m?"Hi sou tots?":"Ja hi ets"}</h1><p>${m?"La partida comença a tots els mòbils alhora.":`Començarà ${esc(J)} quan hi sigueu tots.`}</p><div class="mz-t" id="li"></div><p id="fa"></p>${m?"<button class=\"p\" id=\"s\" disabled>Comença</button>":''}<p id="e" role="status"></p>
     <div class="card"><b>Com es juga</b>${lista_(REGLAS.jugar)}</div>
     <details id="aj"><summary>Rondes i durada</summary><div class="opc"><p id="av"></p><div class="ron">${Object.entries(RONDAS).map(([k,t])=>`<button data-r="${k}">${t}</button>`).join('')}</div><b>Durada</b><div class="row dur">${DURA.map(([t,n],i)=>`<button data-l="${i}">${t}<small>${n} min</small></button>`).join('')}</div>${edades()}</div></details>
     <button id="ca">Canvia d'equip</button>${m?'':"<button id=\"s\">Començo jo la partida</button>"}`,
      {'#ca':()=>mueve(yo,()=>abre()),'[data-r]':b=>{const a=ajustes(),k=b.dataset.r,r=a.r.includes(k)?a.r.replace(k,''):a.r+k;if(!r)return txt('#av',"Ha de quedar almenys una ronda.");pone({...a,r})},'[data-l]':b=>pone({...ajustes(),l:+b.dataset.l}),
       '#s':async b=>{if(yendo)return;yendo=1;b.disabled=true;b.textContent="Preparant…";try{const r=await xIns({tipo:'empieza',id,plan:planea(T(),ajustes())});if(vivo())r.s?.id==id&&r.s.t0?corre(r):abre()}catch{yendo=0;ve();txt('#e',"Ara mateix no hi ha connexió. Torna-ho a provar.")}}});ponEdades();
    const pone=async a=>{const antes=G.aj,c=G.c;G.aj=a;ajN++;ve();if(ajG)return;ajG=1;try{let q;do{q=G.aj;await api(c,{tipo:'ajustes',r:q.r,l:q.l})}while(G?.c==c&&q!==G.aj);guardaG()}catch{if(G?.c==c){G.aj=antes;if(vivo()){ve();txt('#av',"No s'ha pogut desar. Mira si tens cobertura.")}}}finally{ajG=0;ajN++}};
    let antes=99;const ve=()=>{if(!yendo&&jefe()!=J)return sala(ult);const l=estan(),t=T(),a=ajustes();if(l.length>antes)pita(880,.1);antes=l.length;
      htm('#li',t.map(t=>`<div class="mz${t.eq} eqp"><span><b>${EQ[t.eq-1]}</b><small>${t.j.map(n=>n==yo?`${esc(n)} (tu)`:esc(n)).join(', ')}</small></span></div>`).join(''));
      const f=G.j.filter(n=>!l.some(x=>x[1].n==n));txt('#fa',t.length<2?"Calen dos equips. Canvia d'equip o convida algú.":f.length?`Si tenen mòbil, falten per entrar: ${y_(f)}.`:"Ja hi sou tots.");
      const solo=t.length>1&&paSolos(t)&&/[tm]/.test(a.r);const poc=t.length>1&&paMov(t)<4&&/[ip]/.test(a.r);txt('#av',solo||poc?[solo?"Amb un equip d'una sola persona no surten ni la paraula prohibida ni la mímica.":'',poc?"Amb menys de quatre mòbils no surten ni L'impostor ni «A qui li escau més?».":''].join(' ').trim():"Toca una ronda per treure-la o posar-la. El grup ho recorda.");
      $$('[data-r]').forEach(b=>b.setAttribute('aria-pressed',a.r.includes(b.dataset.r)));$$('[data-l]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l==a.l));
      const b=$('#s');if(b&&!yendo){b.disabled=t.length<2;b.textContent=t.length<2?"Falta un altre equip":m?"Comença":"Començo jo la partida"}};ve();
    let u=Date.now(),fa=0;cada(700,async()=>{if(oc||yendo)return;oc=1;try{const la=Date.now()-u>4000;if(la)u=Date.now();const r=await xApi(la?{tipo:'doc',id,n:yo,eq:miEq()||1,tel}:null);if(!vivo()||!$('#li')||yendo)return;fa=0;$('#net').hidden=true;
        if(r.s?.id!=id)return abre();if(r.e[kyo]?.tel!=tel)return otroMovil(r);if(r.s.t0)return corre(r);ult=r;ve()}catch{if(++fa>2)mal()}finally{oc=0}})}

  function otroMovil(){limpia();MENU=null;P(`${top_(tit)}<div class="mid"><h1>${esc(yo)} juga amb un altre mòbil</h1><p>Només pot jugar un mòbil amb cada nom. Si et dius d'una altra manera, surt del grup i entra amb el teu nom.</p></div><button class="p" id="s">Juga amb aquest mòbil</button>`,{'#s':()=>abre()})}

  function corre(d0){
    limpia();const L=d0.s.plan,id=d0.s.id,D={},nT=L.p.length;let t0=d0.s.t0,visto='',act=()=>{},tic=()=>{},cambio=true,ocupado,ultP=0,ultN=0,espera=0,fallos=0,cortado,guardado,fresco=0,yendo,yaZ=false;
    const eq=miEq()||d0.e[kyo]?.eq||1;if(!L.eqs.includes(eq)){MENU=null;P(`${top_(tit)}<div class="mid"><h1>Ja estan jugant</h1><p>El teu equip no és en aquesta partida. Canvia a un dels que juguen o espera la següent.</p></div><button class="p" id="ca">Canvia d'equip</button>`,{'#ca':()=>mueve(yo,()=>abre())});
      let o;return void cada(2000,async()=>{if(o)return;o=1;try{const r=await xApi();if(vivo()&&$('#ca')&&$('.mid h1')&&(r.s?.id!=id||!xViva(r)))abre()}catch{}finally{o=0}})}
    MENU={r:REGLAS.jugar,b:[["Salta aquesta ronda per a tothom",()=>salta()],["Comença de zero a tots els mòbils",()=>otra(id),"S'acaba la partida a tots els mòbils. Segur?"]]};
    const m0=mem.get('px'),Y=D[kyo]={n:yo,eq,tel,h:paAhora(),a:m0?.id==id&&m0.k==kyo?m0.a:{}},suc=new Set(Object.keys(Y.a));
    const mio=i=>Y.a[i]=Y.a[i]||{e:eq};
    const guarda=i=>{suc.add(String(i));cambio=true;espera=0;mem.set('px',{id,k:kyo,a:Y.a})};
    const nom=k=>D[k]?.n||k,vive=k=>k==kyo||!!D[k]&&xOjo(D[k],12),del=e=>Object.keys(D).filter(k=>D[k].eq==e&&vive(k));
    const el=()=>(paAhora()-t0)/1000,puntos=i=>paPuntos(L,D,i);
    function mete(d){if(d.s?.id!=id){if(d.s&&!d.s.t0&&!yendo){yendo=1;pita(880,.12);guardado||paFase(L,el()).f!='f'?abre():0}return}
      if(d.s.t0&&d.s.t0<t0){t0=d.s.t0;cambio=true}
      if(d.e[kyo]&&d.e[kyo].tel!=tel)return otroMovil();
      for(const k in d.e){const e=d.e[k];if(k==kyo){for(const i in e.a)if(!Y.a[i])Y.a[i]=e.a[i];if(e.z&&!Y.z)Y.z=e.z;continue}const f=JSON.stringify([e.a,e.eq,e.z]);if(D[k]?._f!=f){D[k]={...e,_f:f};cambio=true}else D[k].h=e.h}}
    mete(d0);if(!vivo()||!MENU)return;

    // Se manda solo lo que ha cambiado; si no hay nada, un latido cada pocos segundos
    async function ciclo(){const a=Date.now(),F=paFase(L,el());if(ocupado||a<espera)return;const hay=suc.size||yaZ,env=hay&&a-ultN>(yaZ?450:80)||a-ultN>4000&&!(F.f=='f'&&F.r>120);
      if(!env&&a-ultP<250)return;ocupado=1;const van=[...suc],z=yaZ;
      try{let r;if(env){suc.clear();yaZ=false;ultN=a;const b={tipo:'doc',id,n:yo,eq,tel};if(van.length)b.a=Object.fromEntries(van.map(i=>[i,Y.a[i]]));if(z)b.z=Y.z||null;r=await xApi(b)}else r=await xApi();
        if(!vivo())return;fallos=0;if($('#net'))$('#net').hidden=true;if(F.f=='f'&&F.r>2.5&&!suc.size)fresco=1;mete(r)}
      catch{if(env){van.forEach(i=>suc.add(i));yaZ=yaZ||z}fallos++;espera=Date.now()+300+Math.random()*700*Math.min(fallos,5);if(fallos>2)mal()}finally{ocupado=0;ultP=Date.now()}}

    // ¿Ha terminado la ronda? Solo se espera a los móviles que dan señales
    function hecha(i,r){const p=L.p[i];
      const l=Object.keys(D).filter(k=>vive(k)&&L.eqs.includes(D[k].eq)),n=l.filter(k=>paDoc(D,k,i).o!=null).length;if('qvpw'.includes(p.k))return n==l.length;if(p.k=='i')return n*2>l.length;
      if(!del(p.eq).length&&r>8)return true;
      if(p.k=='d')return paJunta(L,D,i).k>=p.w.length;
      if(p.k=='s'){const c=paCancion(L,i,D);return!!c.gana||c.fin||r>p.j*.8+2.5&&!c.turno&&!c.pul.length}
      return false}
    async function corta(ms,k){if(cortado==k)return;cortado=k;const v=t0;try{const r=await xIns({tipo:'corta',id,t0:v,ms:Math.max(1,Math.round(ms))});if(vivo())mete(r)}catch{cortado=''}}
    // Lo que queda desde ahora hasta que acaba la ronda i en la fase f
    const hasta=(i,f)=>{let x=0;for(let j=0;j<=i;j++){const p=L.p[j];if(j<i)x+=paDur(p);else x+=p.a+(f=='a'?0:p.j)+(f=='r'?p.r:0)}return(x-el())*1000};
    // Saltar: si nadie ha jugado aún esta prueba se salta para todos los equipos; si no, solo el turno que queda
    function salta(){const F=paFase(L,el());if(F.f=='f')return;const p=L.p[F.i],q='qv'.includes(p.k),prim=!F.i||L.p[F.i-1].b!=p.b;let u=F.i;if(!p.eq||prim&&F.f!='r')while(L.p[u+1]?.b==p.b)u++;
      if(confirm(q?"Vols saltar aquestes preguntes a tots els mòbils? Els punts es mantenen.":"Vols saltar aquesta ronda a tots els mòbils? Els punts es mantenen.")){const G_=paFase(L,el());if(G_.i>u||G_.f=='f')return;cortado='';corta(hasta(u,'r'),'s'+u+t0)}}

    const paso=()=>{if(!vivo())return;const F=paFase(L,el()),p=L.p[F.i],ac=p&&p.eq&&F.f!='f'?paActor(L,D,F.i):'',k=F.f+F.i+(F.f=='r'?'':ac);
      if((F.f=='a'||F.f=='j')&&!Y.a[F.i]){mio(F.i);guarda(F.i)}
      if(k!=visto){visto=k;act=tic=()=>{};if(F.f=='a'&&Y.z&&Y.z.i<F.i){delete Y.z;yaZ=true}
        ({c:cuentaAtras,a:aviso,j:F.f=='j'?{q:pregunta,v:pregunta,p:pregunta,w:pregunta,i:habla,d:dibujo,t:rafaga,m:rafaga,s:cancion}[p.k]:0,r:revela,f:fin})[F.f](F.i,ac);cambio=true}
      if(cambio){cambio=false;act()}
      txt('#cu',Math.ceil(F.q));const b=$('.bar div');if(b&&p)b.style.transform=`scaleX(${Math.max(0,F.q/p.j)})`;
      if(F.f=='j'){const s=Math.ceil(F.q);if(s!=paso.s){paso.s=s;if(s<=5&&s>0)pita(660,.04)}if(F.r>1&&F.q>1&&!suc.size&&hecha(F.i,F.r)){const c=F.i+'-'+t0;if(cortado!=c&&!paso.t){paso.t=1;setTimeout(()=>{paso.t=0;const f=paFase(L,el());if(vivo()&&f.i==F.i&&f.f=='j')corta(f.q*1000,c)},100+Math.random()*300)}}}
      tic(F)};
    // Cuántas preguntas o turnos quedan se entiende mejor por bloques: «Ronda 2 de 6»
    const nb=L.p[nT-1].b,cab=(i,x='')=>top_('',`Ronda ${L.p[i].b} de ${nb}${x?'<br>'+x:''}`),bar='<div class="bar"><div></div></div>',mis=()=>`${EQ[eq-1]}: ${puntos(paFase(L,el()).i-1).tot[eq]}`;
    const t=()=>{const F=paFase(L,el());return F.f=='j'?Math.round(F.r*1000):null};
    const vivos=(f,l=L.eqs)=>`<div class="mz-v ${l.length>3?'cuatro':''}">${l.map(e=>{const[x,on]=f(e);return`<div class="mz${e} ${on?'':'off'} ${e==eq?'yo':''}">${EQ[e-1]}<b>${x}</b></div>`}).join('')}</div>`;
    const tablaP=(i,g)=>{const R=puntos(i),M=Math.max(...Object.values(R.tot));return`<div class="mz-t">${[...L.eqs].sort((a,b)=>R.tot[b]-R.tot[a]||a-b).map(e=>`<div class="mz${e}"><span>${EQ[e-1]}${M>R.tot[e]?` <small>a ${puntos_(M-R.tot[e])}</small>`:''}</span>${g?`<span>${R.g[e]?'+'+R.g[e]:'0'}</span>`:''}<b>${R.tot[e]}</b></div>`).join('')}</div>`};
    // Qué hace cada uno en la ronda: quien juega, su equipo y los demás
    const papel_=(p,ac)=>!p.eq?'todos':ac==kyo?'yo':p.eq==eq?'mio':'otro';
    const VERBO={d:" dibuixa",t:" descriu",m:" fa mímica",s:" taral·leja"},SOY={d:"Et toca dibuixar",t:"Et toca descriure",m:"Et toca fer mímica",s:"Et toca taral·lejar"};
    const HAGO={
      q:{todos:"Respon al teu mòbil. Encertar compta molt més que córrer. Cada equip puntua amb la mitjana dels seus."},
      v:{todos:"Surt una frase. Digues al teu mòbil si és certa o falsa."},
      i:{todos:"Tots rebeu la mateixa paraula, menys l'impostor. Per torns, digueu una paraula relacionada. Després, voteu qui menteix."},
      p:{todos:"Surt una frase. Voteu en secret a qui li escau més. Puntua qui vota el mateix que la majoria."},
      d:{yo:"Dibuixa les paraules que et surtin, sense lletres ni números. Els altres escriuen què és.",mio:"Escriu al teu mòbil què dibuixa. Si ho encertes tu primer, punts per a tots dos.",otro:"Escriu al teu mòbil què dibuixa. La paraula és per a qui l'encerti primer."},
      t:{yo:"Descriu la paraula al teu equip sense dir les prohibides. Quan l'endevinin, toca «Encert!».",mio:"Digues en veu alta quina paraula és. No miris els mòbils dels altres.",otro:"Juga un altre equip. Veuràs la paraula: vigila que no diguin les prohibides."},
      m:{yo:"Fes mímica per al teu equip, sense parlar. Quan ho endevinin, toca «Encert!».",mio:"Mira qui fa mímica i digues en veu alta què és.",otro:"Juga un altre equip. Veuràs què és, però no ho diguis."},
      s:{yo:"Taral·leja ben alt, sense dir la lletra. Endevinen els altres equips i tu dius si ho han encertat.",mio:"Et surt la cançó. Ajuda a taral·lejar, sense dir la lletra.",otro:"Quan la sàpigues, prem el botó vermell i digues-la en veu alta."}};
    const que=(i,ac)=>{const p=L.p[i],pa=papel_(p,ac);return`<div class="mz-av">${ICONOS[RON_I[p.k]]||''}</div><h1>${pa=='todos'?RONDAS[p.k]:pa=='yo'?SOY[p.k]:`${esc(nom(ac))}${VERBO[p.k]}`}</h1>${pa=='yo'||pa=='todos'?'':`<p>${chip(p.eq)}${pa=='mio'?" <b>És del teu equip</b>":''}</p>`}<p class="hago">${HAGO[p.k][pa]}</p>`};
    const pideYo=i=>{mio(i).yo=Math.round(paAhora());guarda(i)};
    function cuentaAtras(){P(`${top_(tit)}<div class="mid cen"><p>Jugues amb ${chip(eq)}</p><h1>Comencem!</h1><p>A cada ronda, el teu mòbil et diu què has de fer.</p><div class="mz-cu" id="cu"></div></div>`)}
    function aviso(i,ac){const p=L.p[i],pa=papel_(p,ac),q=pa=='todos',nueva=!i||L.p[i-1].b!=p.b;
      if(q&&!nueva&&!p.pri)return P(`${cab(i,mis())}<div class="mid cen"><h1>${p.k=='v'?RONDAS.v:p.k=='p'?"Frase següent":"Pregunta següent"}</h1><div class="mz-cu" id="cu"></div></div>`);
      pita(pa=='yo'?880:520,.15);if(pa=='yo')navigator.vibrate?.(200);
      P(`${cab(i,mis())}<div class="mid cen">${que(i,ac)}<div class="mz-cu" id="cu"></div></div>${pa=='yo'?"<button class=\"p\" id=\"li\">Comença ja</button>":pa=='mio'?`<button id="yo">Millor ho faig jo</button>`:''}${nueva?"<button id=\"sa\" class=\"flojo\">Salta aquesta ronda per a tothom</button>":''}`,
        {'#li':b=>{b.disabled=true;corta(hasta(i,'a'),'a'+i+t0)},'#yo':()=>pideYo(i),'#sa':salta})}

    function pregunta(i){const p=L.p[i],vot='pw'.includes(p.k);if(p.k!='w')visto_({v:'vf',q:'tri2',p:'probable'}[p.k],p.q);
      P(`${cab(i,mis())}${bar}<p>${p.k=='q'?esc(p.c):p.k=='w'?RONDAS.i:RONDAS[p.k]}</p><div class="mid"><div class="big" style="font-size:clamp(23px,6.6vw,32px)">${p.k=='w'?p.imp.length>1?"Qui és impostor? N'hi ha dos.":"Qui és l'impostor?":p.k=='p'?`A qui li escau més ${esc(p.q)}?`:esc(p.q)}</div></div><div class="ops${vot?' vot':''}">${p.o.map((o,j)=>p.k=='w'&&xClave(o)==kyo?'':`<button data-o="${j}">${esc(o)}</button>`).join('')}</div><p id="v" class="cen" role="status">&nbsp;</p>`,
        {'[data-o]':b=>{const x=t();if(x==null||mio(i).o!=null)return;Object.assign(mio(i),{o:+b.dataset.o,t:x});pita(700,.06);guarda(i)}});
      act=()=>{const m=mio(i).o;if(m!=null)$$('[data-o]').forEach(o=>{o.disabled=true;if(o.dataset.o==m){o.style.background='var(--ink)';o.style.color='#fff'}});
        const l=Object.keys(D).filter(k=>vive(k)&&L.eqs.includes(D[k].eq)),f=l.filter(k=>paDoc(D,k,i).o==null);
        txt('#v',m==null?`${vot?"Han votat":"Han respost"} ${l.length-f.length} de ${l.length}`:f.length?`Falta: ${y_(f.slice(0,3).map(nom))}${f.length>3?'…':''}`:vot?"Ja heu votat tots":"Ja heu respost tots")}}

    // El impostor: la tarjeta se ve igual para todo el mundo y se tapa sola, así nadie se delata
    function habla(i){const p=L.p[i],imp=p.imp.includes(kyo);let ve=0,tapa;visto_('impostor',p.c[0]);
      P(`${cab(i)}${bar}<p class="cen">Comença <b>${esc(nom(p.ini))}</b> i seguiu en cercle. Una paraula cada vegada.</p><div class="mid"><button id="ca" class="carta"></button></div><p class="cen">${p.imp.length>1?"Hi ha <b>dos</b> impostors. ":''}Quan hàgiu parlat tots, toqueu el botó.</p><button class="p" id="li">A punt per votar</button><p id="v" class="cen" role="status">&nbsp;</p>`,
        {'#ca':()=>{ve=!ve;clearTimeout(tapa);if(ve)tapa=setTimeout(()=>{ve=0;pon()},5000);pon()},'#li':()=>{const x=t();if(x==null||mio(i).o!=null)return;Object.assign(mio(i),{o:1,t:x});pita(700,.06);guarda(i)}});
      const pon=()=>htm('#ca',ve?imp?`<small>Ets</small><b>Impostor</b><small>Pista: ${esc(p.c[1].toLowerCase())}</small>`:`<small>La paraula és</small><b>${esc(p.c[0])}</b><small>No la diguis</small>`:"<small>Que no et vegin</small><b>Toca per veure-la</b><small>Es tapa sola</small>");pon();
      act=()=>{const l=Object.keys(D).filter(k=>vive(k)&&L.eqs.includes(D[k].eq)),n=l.filter(k=>paDoc(D,k,i).o!=null).length,b=$('#li');if(mio(i).o!=null){b.disabled=true;b.textContent="Esperant els altres"}txt('#v',`A punt: ${n} de ${l.length}. Es vota quan ho estigueu més de la meitat.`)}}

    function pintaTrazos(cv,S,max=1e9){const w=cv.clientWidth,d=devicePixelRatio||1,H=cv.clientHeight;if(cv.width!=Math.round(w*d)||cv.height!=Math.round(H*d)){cv.width=Math.round(w*d);cv.height=Math.round(H*d)}
      const c=cv.getContext('2d'),k=cv.width/512;c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,512,600);c.lineCap=c.lineJoin='round';c.lineWidth=7;let n=0;
      for(const s of S){if(n>=max)break;c.strokeStyle=PA_COL[s[0]]||'#111';c.beginPath();let x=s.charCodeAt(1)-256,y=s.charCodeAt(2)-256;c.moveTo(x,y);c.lineTo(x+.1,y);n++;
        for(let j=3;j+1<s.length&&n<max;j+=2,n++)c.lineTo(s.charCodeAt(j)-256,s.charCodeAt(j+1)-256);c.stroke()}}
    const largo=S=>S.reduce((a,s)=>a+(s.length-1)/2,0),va=i=>paJunta(L,D,i).k,trazos=(i,ac)=>{const z=D[ac]?.z;return z?.i==i&&z.k==va(i)?z.s:[]};
    // Los aciertos se anuncian sin la palabra; los fallos los ve todo el mundo
    const intentos=i=>{const p=L.p[i],k=va(i);return Object.keys(D).flatMap(q=>(paDoc(D,q,i).w||[]).filter(w=>w[2]==k).map(w=>[w[0],paDoc(D,q,i).e,igualP(w[1],p.w[k]||'')?'':w[1],q])).sort((a,b)=>b[0]-a[0]).slice(0,12).map(([,e,w,q])=>`<span class="mz-ch mz${e}">${w?`«${esc(w)}»`:`${esc(nom(q))} ho encerta!`}</span>`).join('')};
    const ultima=i=>{const x=paJunta(L,D,i).v.slice(-1)[0];return x?`<p class="cen"><b>«${esc(L.p[i].w[x[4]])}»: ${x[0]?esc(nom(x[3])):"passada"}</b></p>`:''};
    // Si quien juega desaparece, sigue otra persona de su equipo
    const rescate=(i,ac)=>{if(L.p[i].eq!=eq||ac==kyo)return;const h=!vive(ac);if(htm('#re',h?`<button id="yo">${esc(nom(ac))} s'ha quedat sense mòbil: continuo jo</button>`:'')&&h)$('#yo').onclick=()=>pideYo(i)};
    function dibujo(i,ac){const p=L.p[i];let nn=0;const suena=()=>{const n=Object.keys(D).reduce((a,k)=>a+(k==kyo?0:(paDoc(D,k,i).w||[]).length),0);if(n>nn)pita(440,.05);nn=n};
      if(ac==kyo){let col=0;if(Y.z?.i!=i)Y.z={i,k:va(i),s:[]};const S=()=>Y.z.s,manda=()=>{yaZ=true;cambio=true};
        P(`${cab(i)}${bar}<p class="cen">Dibuixa: <b id="pal" style="font:400 26px var(--cartel)"></b></p><canvas class="mz-cv" aria-label="Llenç per dibuixar"></canvas><div class="tinta">${PA_COL.map((x,j)=>`<button style="background:${x}" aria-pressed="${!j}" aria-label="${["Negre","Vermell","Blau","Verd","Taronja"][j]}"></button>`).join('')}</div><div class="row"><button id="bo">Esborra</button><button id="pa">Una altra paraula</button></div><div class="mz-w" id="w"></div>`,
          {'.tinta button':(b,j)=>{col=j;$$('.tinta button').forEach(o=>o.setAttribute('aria-pressed',o==b))},'#bo':()=>{Y.z.s=[];manda();pintaTrazos(cv,S())},'#pa':()=>pasa(0,t(),'')});
        const pasa=(e,x,q)=>{const k=va(i),m=mio(i);if(k>=p.w.length||t()==null)return;(m.v=m.v||[]).push([e,t(),x,q,k]);m.k=(m.k||0)+1;Y.z={i,k:k+1,s:[]};pid=null;if(e){pita(1040,.15);confeti(16,.8)}calma(300);manda();guarda(i);pintaTrazos(cv,S())};
        const cv=$('.mz-cv');let pid=null,px,py;const pos=e=>{const b=cv.getBoundingClientRect(),f=512/cv.clientWidth,l=v=>Math.max(0,Math.min(511,Math.round(v)));return[l((e.clientX-b.left-cv.clientLeft)*f),l((e.clientY-b.top-cv.clientTop)*f)]};
        const mas=(x,y)=>String.fromCharCode(256+x,256+y);
        cv.onpointerdown=e=>{if(pid!==null||largo(S())>8000)return;pid=e.pointerId;try{cv.setPointerCapture(pid)}catch{}[px,py]=pos(e);S().push(col+mas(px,py));manda();pintaTrazos(cv,S())};
        cv.onpointermove=e=>{if(e.pointerId!==pid||!S().length||largo(S())>8000)return;const c=e.getCoalescedEvents?.()||[];for(const q of c.length?c:[e]){const[x,y]=pos(q);if(Math.hypot(x-px,y-py)<4)continue;px=x;py=y;S()[S().length-1]+=mas(x,y)}yaZ=true;pintaTrazos(cv,S())};
        cv.onpointerup=cv.onpointercancel=e=>{if(e.pointerId===pid){pid=null;manda()}};pintaTrazos(cv,S());
        act=()=>{suena();const k=va(i),g=Object.keys(D).filter(q=>q!=kyo).map(q=>[q,paAcierta(p,paDoc(D,q,i),k)]).filter(x=>x[1]).sort((a,b)=>a[1][0]-b[1][0]||(a[0]<b[0]?-1:1))[0];if(g&&t()!=null)pasa(paDoc(D,g[0],i).e,g[1][0],g[0]);
          const q=p.w[va(i)];txt('#pal',q||"Totes!");if(q)visto_('dibuja',q);htm('#w',intentos(i)||ultima(i)||"Aquí veuràs el que escriuen els altres.")};return}
      P(`${cab(i)}${bar}<form class="mz-in" id="fo"><input id="in" maxlength="60" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="Escriu què és" aria-label="Què és el dibuix?"><button class="p" id="en">Envia</button></form><canvas class="mz-cv" aria-label="Dibuix en directe"></canvas><div class="mz-w" id="w"></div><p class="mz-no">${chip(p.eq,nom(ac))}${VERBO.d}</p><div id="re"></div>`);
      const cv=$('.mz-cv'),inp=$('#in');let vis=0,ka=0;
      inp.onfocus=()=>{document.body.classList.add('mz-tec');setTimeout(()=>scrollTo(0,0),60)};inp.onblur=()=>document.body.classList.remove('mz-tec');
      $('#en').onpointerdown=e=>e.preventDefault(); // el teclado no se cierra al enviar
      $('#fo').onsubmit=e=>{e.preventDefault();const v=inp.value.trim().replace(/\s+/g,' '),x=t(),m=mio(i),k=va(i);if(!v||x==null)return;m.w=m.w||[];inp.value='';if(m.w.length>70||paAcierta(p,m,k))return;m.w.push([x,v,k]);const si=igualP(v,p.w[k]||'');pita(si?1040:200,.15);if(si)confeti(16,.8);guarda(i)};
      tic=()=>{const S=trazos(i,ac),n=largo(S);if(n<vis||ka!=va(i)){vis=0;ka=va(i);tic.n=-1}const cw=Math.round(cv.clientWidth*(devicePixelRatio||1));if(vis<n||cw!=cv.width||tic.n!=n){vis+=Math.max(0,Math.min(n-vis,Math.ceil((n-vis)/5)));tic.n=n;pintaTrazos(cv,S,vis)}rescate(i,ac)};
      act=()=>{suena();const k=va(i);inp.placeholder=paAcierta(p,mio(i),k)?"Molt bé! En surt una altra":"Escriu què és";if(k)visto_('dibuja',p.w[k-1]);htm('#w',intentos(i)||ultima(i))}}

    function rafaga(i,ac){const p=L.p[i],c=p.c,pa=papel_(p,ac),J=()=>paJunta(L,D,i);
      const naipe=y=>p.k=='m'?`<div class="big">${esc(y)}</div>`:`<div class="big">${esc(y[0])}</div><div class="card"><b>Prohibit dir</b><h2 style="line-height:1.35;font-size:24px">${y.slice(1).map(esc).join('<br>')}</h2></div>`;
      if(pa!='yo'){let an=J().h;P(`${cab(i)}${bar}<p class="cen">${chip(p.eq,nom(ac))}${VERBO[p.k]}</p><div class="mid cen" id="c">${pa=='mio'?`<h1>Endevina!</h1><p>${HAGO[p.k].mio}</p>`:''}</div><div class="card cen"><b>Encerts</b><div class="big" id="ac">0</div></div><div id="re"></div>`);
        act=()=>{const x=J();if(x.h>an)pita(pa=='mio'?1040:880,.1);an=x.h;txt('#ac',x.h);if(pa=='otro')htm('#c',`<p>${p.k=='t'?"Vigila que no diguin les prohibides":"Està fent mímica de"}</p>${naipe(c[(x.h+x.p)%c.length])}`)};tic=()=>rescate(i,ac);return}
      let car=-1;const da=(k,f)=>()=>{if(t()==null)return;const m=mio(i);m[k]=(m[k]||0)+1;pita(f,.1);calma(300);guarda(i)};
      P(`${cab(i)}${bar}<p class="cen"><b id="v"></b></p><div class="mid cen" id="c"></div><div class="row"><button id="no">Passa</button><button class="p" id="si">Encert!</button></div>`,{'#si':da('h',1040),'#no':da('p',300)});
      act=()=>{const x=J(),k=x.h+x.p,y=c[k%c.length];if(k!=car){car=k;$('#c').innerHTML=(p.k=='m'?"<p>Fes mímica, sense parlar</p>":'')+naipe(y)}txt('#v',`Encerts: ${x.h}`)}}

    function cancion(i,ac){const p=L.p[i],pa=papel_(p,ac),cierra=p.j*.8*1000;let quT='';
      const est=c=>!c.r&&!c.turno?'':vivos(e=>e==c.turno?[esc(nom(c.quien)),1]:c.fuera.includes(e)?["Ha fallat",0]:['…',0],c.otros);
      if(pa!='otro'){P(`${cab(i)}${bar}<div class="mid cen" id="c"></div><div id="v"></div><div id="b" class="ops"></div><div id="re"></div>`);
        const h=mio(i),pone=f=>()=>{f();guarda(i)};let tu;
        act=()=>{const c=paCancion(L,i,D);if(c.turno&&c.turno!=tu)pita(990,.3);tu=c.turno;
          htm('#v',est(c));htm('#c',c.gana||c.fin?`<h1>${c.gana?`${esc(nom(c.gana[4]))} ho encerta!`:"Ens rendim"}</h1>`:c.turno?`<h1>${esc(nom(c.quien))} contesta</h1><p>Pareu de taral·lejar. Ha de dir:</p><div class="big">${esc(c.c[0])}</div>`:`<p>${pa=='yo'?"Taral·leja sense dir la lletra":"Ajuda a taral·lejar, sense dir la lletra"}</p><div class="big">${esc(c.c[0])}</div><p>${esc(c.c[1])}</p>`);
          if(pa!='yo')return;const m=c.gana||c.fin?'':c.turno?'t':'n';if($('#b')._m!=m+c.r){$('#b')._m=m+c.r;calma(300);$('#b').innerHTML=m=='t'?"<div class=\"row\"><button class=\"no\" id=\"n\">No és</button><button class=\"ok\" id=\"k\">Sí, és!</button></div>":m?`<div class="row">${c.r?'':"<button id=\"o\">Una altra cançó</button>"}<button id="r">Ens rendim</button></div>`:'';
            const on=(q,f)=>{if($(q))$(q).onclick=pone(f)},ver=ok=>()=>{if(!h.tu)return;(h.v=h.v||[]).push([h.tu[0],t()??p.j*1000,ok,h.tu[1],h.tu[2]]);delete h.tu;pita(ok?1040:200,.2)};
            on('#k',ver(1));on('#n',ver(0));on('#o',()=>h.x=((h.x||0)+1)%p.c.length);on('#r',()=>h.fin=1)}};
        // El turno se fija cuando los que pueden pulsar han dado señales después de la primera pulsación (o a los 1,5 s):
        // así una pulsación anterior que venía por una red lenta no se pierde
        tic=F=>{rescate(i,ac);if(pa!='yo')return;const c=paCancion(L,i,D);if(c.gana||c.fin||c.turno||!c.pul.length)return;if(F.r*1000-c.pul[0][1]>1500||c.pueden.every(e=>del(e).every(k=>c.pul.some(q=>q[2]==k)))){h.tu=c.pul[0];guarda(i)}};return}
      P(`${cab(i)}${bar}<p class="cen">${chip(p.eq,nom(ac))}${VERBO.s}</p><div class="mid"><button class="mz-pul" id="pu"></button></div><div id="v"></div>`);
      const b=$('#pu'),pulsa=e=>{e?.preventDefault?.();const x=t(),c=paCancion(L,i,D),m=mio(i);if(x==null||x>cierra||c.gana||c.fin||c.turno||!c.pueden.includes(eq)||(m.b||[]).some(q=>q[0]==c.r))return;(m.b=m.b||[]).push([c.r,x]);pita(1200,.15);navigator.vibrate?.(80);guarda(i);paso()};
      b.onpointerdown=pulsa;b.onclick=e=>{if(!e.detail)pulsa(e)};let cerr;
      act=()=>{const c=paCancion(L,i,D),he=(mio(i).b||[]).some(q=>q[0]==c.r),yoT=c.turno&&c.quien==kyo,k=c.gana?`${nom(c.gana[4])} ho encerta!`:c.fin?"Es rendeixen":yoT?"Et toca! Digues-la en veu alta":c.turno?`${nom(c.quien)} contesta`:he?"Has premut!":c.fuera.includes(eq)?"El teu equip ha fallat":cerr?"Temps!":"Prem!";
        txt('#pu',k);b.disabled=k!="Prem!";b.style.background=yoT?'#ffe04d':'';if(k!=quT&&c.turno)pita(yoT?990:300,.25);quT=k;htm('#v',est(c))};
      tic=F=>{if(!cerr&&F.r*1000>cierra){cerr=1;act()}}}

    function revela(i){const p=L.p[i],q='qv'.includes(p.k);let fie;pita(620,.2);P(`${cab(i)}<div class="mid" id="c"></div>`);
      act=()=>{const R=puntos(i),o=mio(i).o,bien=q?o===p.ok:!!R.g[eq],h=q?bien?`Encert! Tu: +${R.u[kyo]||0}`:o==null?"Temps!":"Error!":R.g[eq]?`${EQ[eq-1]}: +${R.g[eq]}`:"Temps!";if(bien&&!fie){fie=1;confeti(26,1)}let x='';
        if(q){const de=j=>Object.keys(D).sort().filter(k=>paDoc(D,k,i).o===j).map(k=>chip(paDoc(D,k,i).e,nom(k))).join('');x=`<p>${esc(p.q)}</p><div class="mz-op">${p.o.map((o,j)=>`<div class="${j==p.ok?'ok':''}"><span>${j==p.ok?'✓ ':''}${esc(o)}</span>${de(j)}</div>`).join('')}</div>${p.x?`<p><b>${esc(p.x)}</b></p>`:''}`}
        if('pw'.includes(p.k)){const V=paVotos(L,i,D),l=p.o.map((o,j)=>[o,V.n[j],j]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).slice(0,5),tu=R.u[kyo],y=l=>y_(l.map(k=>esc(nom(k)))),es=p.k=='w'&&p.imp.filter(k=>!V.pillado(k));
          const vs=`<div class="mz-op">${l.map(([o,n,j])=>`<div class="${(es?V.es(j):V.top.includes(j))?'ok':''}"><span>${esc(o)}</span>${n}</div>`).join('')}</div>`;if(tu&&!fie){fie=1;confeti(26,1)}
          return htm('#c',es?`<h1>${es.length?es.length<p.imp.length?"Un s'ha escapat!":p.imp.length>1?"S'han escapat!":"S'ha escapat!":"Enxampat!"}</h1><p>${p.imp.length>1?"Els impostors eren":"L'impostor era"} <b>${y(p.imp)}</b>. La paraula era <b>${esc(p.c[0])}</b>.</p>${vs}${p.imp.includes(kyo)?'':`<p><b>${tu?`El teu vot encerta: +${tu}`:"El teu vot no encerta"}</b></p>`}${tablaP(i,1)}`
            :`<h1>${V.top.length?`${y_(V.top.map(j=>esc(p.o[j])))}!`:"Ningú no coincideix"}</h1><p>A qui li escau més ${esc(p.q)}?</p>${vs}<p><b>${tu?`Has votat amb la majoria: +${tu}`:"Aquesta vegada no puntues"}</b></p>${tablaP(i,1)}`)}
        if(p.k=='d'){const J=paJunta(L,D,i),k=J.k;x=`<div class="mz-op">${J.v.slice(-5).map(q=>`<div><span>${esc(p.w[q[4]])}</span>${q[0]?chip(q[0],nom(q[3])):"Passada"}</div>`).join('')}${p.w[k]?`<div><span>${esc(p.w[k])}</span>Sense temps</div>`:''}</div>`}
        if(p.k=='s'){const c=paCancion(L,i,D);x=`<p>Era</p><div class="big">${esc(c.c[0])}</div><p>${esc(c.c[1])}</p><p><b>${c.gana?`L'ha encertada: ${esc(nom(c.gana[4]))}`:"No l'ha encertada ningú"}</b></p>`}
        if(p.k=='t'||p.k=='m'){const n=paJunta(L,D,i).h;x=`<p>${chip(p.eq)} ${n} ${n==1?"encert":"encerts"}</p>`}
        htm('#c',`<h1>${h}</h1>${x}${tablaP(i,1)}`)}}

    function fin(){MENU=null;enPartida=0;P(`${top_(tit)}<div class="mid" id="c"><h1 class="cen">Comptant punts…</h1></div><button class="p" id="s">Juga'n una altra</button><button id="co" hidden>Comparteix el resultat</button><button id="mk">Mira el marcador</button>`,{'#co':b=>tarjeta(b),'#mk':()=>location.hash='marcador','#s':()=>{yendo=1;otra(id)}});let ya,dibu;
      const PRE={pega:q=>["Li escau",q],mentira:()=>["Mentida perfecta","Ningú no ho va veure venir"],ojo:n=>["Millor ull",`${n} dibuixos endevinats`],racha:n=>["Millor ratxa",`${n} encerts seguits`],rapidez:n=>["Respostes més ràpides",`${n.toFixed(1).replace('.',',')} s de mitjana`]};
      const tarjeta=async b=>{b.disabled=true;try{await comparteTarjeta(dibu)}finally{b.disabled=false}};
      // Se espera a tener lo último de todos antes de dar el ganador y guardarlo
      act=()=>{if(!fresco)return;const R=puntos(nT-1),m=Math.max(...Object.values(R.tot)),g=L.eqs.filter(e=>R.tot[e]==m),per=Object.entries(R.per).sort((a,b)=>b[1]-a[1]).slice(0,5);
        const risas=L.p.flatMap((p,i)=>p.k=='d'?Object.keys(D).sort().flatMap(k=>(paDoc(D,k,i).w||[]).filter(w=>p.w[w[2]]&&!igualP(w[1],p.w[w[2]])).slice(-1).map(w=>`<div>${chip(paDoc(D,k,i).e,nom(k))} ha vist «${esc(w[1])}» i era «${esc(p.w[w[2]])}»</div>`)):[]).slice(0,4);
        const tt=m?g.length>1?"Empat!":`Guanyen: ${EQ[g[0]-1]}!`:"Ningú no ha puntuat",pr=paPremios(L,D).map(([c,k,x])=>[...PRE[c](x),y_([].concat(k).map(nom))]);dibu={tt,eqs:[...L.eqs].sort((a,b)=>R.tot[b]-R.tot[a]||a-b).map(e=>[e,EQ[e-1],R.tot[e]]),pr};$('#co').hidden=!m;
        htm('#c',`<h1>${tt}</h1>${tablaP(nT-1)}${pr.length?`<h2>Premis</h2><div class="card pre">${pr.map(([a,x,n])=>`<div><b>${a}: ${esc(n)}</b><span>${esc(x)}</span></div>`).join('')}</div>`:''}${per.length?`<h2>Per persona</h2><div class="card">${per.map(([k,n],i)=>`<div class="lin"><b>${i+1}. ${esc(nom(k))}</b><span>${puntos_(n)}</span></div>`).join('')}</div>`:''}${risas.length?`<h2>El que heu vist als dibuixos</h2><div class="card" style="display:grid;gap:6px">${risas.join('')}</div>`:''}`);
        if(!ya){ya=1;guardado=1;if(m)confeti(110,2.4);[660,880,1100].forEach((f,k)=>setTimeout(()=>vivo()&&pita(f,.18),k*170));
          if(!G.h?.some(h=>h.id==id)&&!pend.some(x=>x[1].id==id)&&el()-paTotal(L)<3600)apunta('jugar',L.eqs.map(e=>({n:EQ[e-1],j:[...new Set([...(L.j[e]||[]),...Object.keys(D).filter(k=>D[k].eq==e).map(nom)])],p:Math.max(0,Math.min(9999,R.tot[e]))})),{},id)}};
      tic=()=>{if(fresco&&!ya)act()}}
    vigila();cada(80,paso);cada(60,ciclo);paso()}
  abre()}
