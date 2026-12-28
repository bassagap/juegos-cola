const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],app=$('#app');
let timers=[],lock,ac;
const limpia=()=>{enPartida=0;timers.forEach(clearInterval);timers=[]};
let enPartida=0;const cada=(ms,f)=>{const t=setInterval(f,ms);timers.push(t);return t};
const baraja=(a,r=Math.random)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const mem={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
// Saca una carta que no haya salido en este móvil. Lo visto se guarda por texto, así vale aunque se amplíe la baraja
const sello=t=>{let h=5381;for(const c of t)h=Math.imul(h,33)^c.charCodeAt(0);return(h>>>0).toString(36)};
const ide=(k,x)=>sello(k=='tri2'?x[1]:Array.isArray(x)?x[0]:x),ANTES={tri2:262,vf:35,tabu:50,dibuja:77,mimica:48,tararea:50};
function vistas(k,lista){let v=mem.get('v-'+k);if(!v){const m=mem.get('m-'+k);v=m?lista.slice(0,ANTES[k]||lista.length).filter((_,n)=>!m.includes(n)).map(x=>ide(k,x)):[]}return v}
function visto(k,lista,t){const v=vistas(k,lista),h=sello(t);if(!v.includes(h)){v.push(h);mem.set('v-'+k,v)}}
function saca(k,lista,filtro){
  let v=vistas(k,lista);const todas=lista.filter(x=>!filtro||filtro(x));let l=todas.filter(x=>!v.includes(ide(k,x)));
  if(!l.length){const t=new Set(todas.map(x=>ide(k,x)));v=v.filter(h=>!t.has(h));l=todas}
  const c=l[Math.floor(Math.random()*l.length)];v.push(ide(k,c));mem.set('v-'+k,v);return c}
function pita(f=880,d=.08,v=.15){try{ac=ac||new(window.AudioContext||webkitAudioContext)();ac.resume();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;o.type='square';g.gain.value=v;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch{}}
async function despierta(){try{lock=await navigator.wakeLock?.request('screen')}catch{}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&location.hash)despierta()});
// Tras cambiar la pantalla se ignoran los toques un momento: un doble toque no puede pulsar el botón siguiente
let quieto=0;const calma=(ms=450)=>{quieto=Date.now()+ms};
document.addEventListener('click',e=>{if(Date.now()<quieto){e.stopPropagation();e.preventDefault()}},true);
const SINC=['grupo','marcador','unirse','equipos','elige','uno'];
function pinta(html,acc={},boom){calma();const k=location.hash.slice(1).split('/')[0],b=document.body;app.innerHTML=html;b.className=boom?'boom':k?'':'home';
  if(k&&!SINC.includes(k))b.dataset.juego=k;else delete b.dataset.juego;
  document.documentElement.style.setProperty('--bg',`var(--c-${boom?'boom':k&&!SINC.includes(k)?k:'home'})`);
  for(const k in acc)$$(k).forEach((e,i)=>e.onclick=()=>acc[k](e,i));scrollTo(0,0)}
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
// Menú de la partida en marcha: reglas, empezar de cero y salir. Cada juego pone el suyo en MENU
let MENU=null;
const top_=(t,d='')=>`<div class="top"><button id="x">${MENU?'Salir':'← Atrás'}</button><span>${d||t}</span>${MENU?'<button id="mn">Menú</button>':''}</div>`;
const lista_=l=>`<ul>${l.map(x=>`<li>${x}</li>`).join('')}</ul>`;
function abreMenu(){const d=document.createElement('dialog');d.className='menu';const b=MENU.b||[];
  d.innerHTML=`<h2>Cómo se juega</h2>${lista_(MENU.r)}<button class="p" data-c>Seguir jugando</button>${b.map(x=>`<button data-a>${x[0]}</button>`).join('')}<button data-f>Salir de la partida</button>`;
  document.body.append(d);const c=()=>{d.close();d.remove()};d.oncancel=()=>setTimeout(()=>d.remove());
  d.querySelector('[data-c]').onclick=c;d.querySelector('[data-f]').onclick=()=>{c();location.hash=''};
  d.querySelectorAll('[data-a]').forEach((e,i)=>e.onclick=()=>{if(!b[i][2]||confirm(b[i][2])){c();b[i][1]()}});d.showModal()}
document.addEventListener('click',e=>{if(e.target.closest?.('#mn')&&MENU)abreMenu()});
const REGLAS={
 trivial:['El turno va rotando: responde un equipo cada vez.','Quien tiene el móvil lee en voz alta la pregunta y las opciones.','Hay 30 segundos. Cada acierto vale un punto.','Al terminar, el móvil pasa al equipo siguiente.'],
 dibuja:['Juega un equipo cada vez. Una persona coge el móvil y ve la palabra secreta.','Toca «Dibujar» y dibuja, sin letras ni números. Su equipo lo dice en voz alta.','Si aciertan, sale otra palabra. Hay 60 segundos y cada acierto vale un punto.','Al terminar, el móvil pasa al equipo siguiente.'],
 tabu:['Juega un equipo cada vez. Una persona coge el móvil y describe la palabra a su equipo.','No puede decir la palabra ni las prohibidas. Alguien de otro equipo mira y vigila.','Salen palabras durante 60 segundos y cada acierto vale un punto.','Al terminar, el móvil pasa al equipo siguiente.'],
 mix:['Cada ronda trae una prueba distinta y la hacen todos los equipos, uno detrás de otro.','La pantalla dice siempre qué equipo juega y quién coge el móvil.','Al terminar cada turno, el móvil pasa al equipo siguiente.'],
 duelo:['Respondéis todos a la vez, cada uno en su móvil. No hay turnos.','Son 15 preguntas de 20 segundos. Acertar vale 80 puntos y la rapidez suma hasta 20 más.','Cuando habéis respondido todos, sale la siguiente.','Cada equipo puntúa con la media de los suyos.'],
 tabuvivo:['Juega un equipo cada vez, durante 60 segundos. El orden se sortea.','Una persona del equipo toca «Describo yo» y describe la palabra sin decir las prohibidas.','Los demás equipos ven la carta en su móvil y vigilan.'],
 mixvivo:['Un móvil por equipo. La pantalla dice en cada prueba quién juega.','En las preguntas respondéis todos a la vez. En la palabra prohibida y la mímica va un equipo detrás de otro.','En el dibujo, un equipo dibuja y los demás escriben qué es.','En las canciones, un equipo tararea y los demás pulsan para responder.'],
 dibujavivo:['Un móvil por equipo. El orden de los equipos se sortea.','Un equipo dibuja palabras secretas durante 60 segundos y los demás escriben qué son.','Cada palabra es para quien la acierta primero. Quien dibuja también puntúa.']};
const X={'#x':()=>location.hash=''};
const JUEGOS={
 duelo:['Preguntas a la vez','Un móvil por persona, unos 5 minutos',()=>duelo()],
 tabuvivo:['Palabra prohibida','Un móvil por persona, unos 8 minutos',()=>duelo('tabu')],
 mix:['La gran mezcla','Dibujo, mímica, preguntas y canciones, por equipos',a=>a=='vivo'?mezclaViva():prepara('mix')],
 trivial:['Preguntas','Por equipos, contra el reloj',()=>prepara('trivial')],
 dibuja:['Dibújalo','Dibuja con el dedo y que lo adivinen',a=>a=='vivo'?mezclaViva('dibuja'):prepara('dibuja')],
 parejas:['Telepatía','Por parejas: decid lo mismo a la vez',parejas],
 impostor:['El impostor','Cada persona con su móvil, o pasando uno',impostor],
 tabu:['Palabra prohibida','Descríbelo sin decir lo prohibido',()=>prepara('tabu')],
 pie:['Último en pie','Verdadero o falso para todo el grupo',pie],
 bomba:['La bomba','Di una palabra y pasa el móvil',bomba],
 probable:['¿A quién le pega más?','A la de tres, señalad',()=>cartas('probable',PROBABLE,'Leed la frase. A la de tres, señalad todos a la vez.',c=>`¿A quién le pega más ${c}?`)],
 nunca:['Yo nunca','Cinco dedos: quien se queda sin, pierde',()=>cartas('nunca',NUNCA,'Empezad con cinco dedos en alto. Si lo has hecho, bajas uno.',c=>`Yo nunca ${c}.`)],
 prefieres:['¿Qué prefieres?','Dividid el grupo en dos bandos',()=>cartas('prefieres',PREFIERES,'Un bando a cada lado. La minoría defiende su elección.',c=>`${c[0]}<br><span style="font-size:22px">o bien…</span><br>${c[1]}`)],
 grupo:['Vuestro grupo','',grupo],
 unirse:['Unirse','',unirse],
 equipos:['Equipos','',()=>G?equipos():location.hash=''],
 elige:['Elegir juego','',()=>G?eligeJuego():location.hash=''],
 uno:['Un solo móvil','',eligeJuego],
 marcador:['Marcador','',()=>G?(marcador(),refresca(marcador)):location.hash='']
};
const boton=(k,cl='')=>`<button data-k="${k}" class="${cl}" style="--c:var(--c-${k})"><i aria-hidden="true">${ICONOS[k]}</i><span><b>${JUEGOS[k][0]}</b><span>${JUEGOS[k][1]}</span></span></button>`;
// Los juegos con varios móviles se abren a la vez para todo el grupo
const VIVOS={duelo:['Preguntas a la vez','Un móvil por persona, unos 5 minutos','duelo'],tabuvivo:['Palabra prohibida','Un móvil por persona, unos 8 minutos','tabu'],'mix/vivo':['La gran mezcla','Un móvil por equipo, unos 10 minutos','mix'],'dibuja/vivo':['Dibújalo','Un móvil por equipo, unos 6 minutos','dibuja']};
const botonV=k=>`<button data-v="${k}" style="--c:var(--c-${VIVOS[k][2]})"><i aria-hidden="true">${ICONOS[VIVOS[k][2]]}</i><span><b>${VIVOS[k][0]}</b><span>${VIVOS[k][1]}</span></span></button>`;
const miEq=()=>G?.e?.[mem.get('yo')]||0,soy=()=>{const y=mem.get('yo');return G?.j.includes(y)?y:null};
const los=n=>(n=='Pirañas'?'las ':'los ')+n,puntos_=n=>n+(n==1?' punto':' puntos'),del_=n=>('de '+los(n)).replace(/^de els /,'dels '),y_=l=>l.join(', ').replace(/, ([^,]*)$/,' y $1');
const organiza=()=>mem.get('org')==G?.c;
function inicio(){
  if(!G)return pinta(`<div class="cabecera"><h1>PartyCola</h1>${PORTADA}</div><p class="cen">Juegos por equipos para que la cola se pase volando.</p>
   <button class="p" id="cr">Crear un grupo</button><button id="un">Unirme a un grupo</button><p id="e" role="status">${navigator.onLine?'':'Ahora no hay cobertura. Podéis jugar con un solo móvil.'}</p><button id="so">Jugar con un solo móvil</button><p class="cen"><a href="privacidad.html">Privacidad</a></p>${OTRO_IDIOMA()}`,
   {'#idi':cambiaIdioma,'#cr':creaGrupo,'#un':()=>location.hash='unirse','#so':()=>location.hash='uno'});
  if(!soy())return quienSoy(inicio);
  const q=miEq(),con=G.j.filter(n=>n!=soy()&&G.e?.[n]==q);
  pinta(`<div class="top"><span style="text-align:left">Hola, ${esc(soy())}</span><span>Grupo ${G.c}</span></div>
   <div class="mid"><h1>${q?`¡Vas con ${los(EQ[q-1])}!`:'Ya estás en el grupo'}</h1><p>${con.length?`En tu equipo: ${y_(con.map(esc))}.`:'De momento no hay nadie más en tu equipo.'}</p><div id="viv"></div><p id="esp">${organiza()?'Cuando elijas un juego, se abrirá en todos los móviles.':'Espera aquí. Cuando alguien elija un juego, se abrirá solo en tu móvil.'}</p></div>
   <button class="${organiza()?'p':''}" id="ju">Elegir juego</button>
   <div class="row"><button id="gr">Invitar a alguien</button><button id="eqs">Equipos</button></div><div class="row"><button id="mr">Marcador</button><button id="ca">Cambiar de equipo</button></div><button id="sal">Salir del grupo</button>${OTRO_IDIOMA()}`,
   {'#idi':cambiaIdioma,'#ju':()=>location.hash='elige','#gr':()=>location.hash='grupo','#eqs':()=>location.hash='equipos','#mr':()=>location.hash='marcador','#ca':()=>mueve(soy(),inicio),
    '#sal':()=>{if(confirm(`¿Salir del grupo ${G.c}? Puedes volver con el código.`)){G=null;guardaG();mem.set('yo',null);inicio()}}});
  if(q)document.documentElement.style.setProperty('--bg',`var(--e${q})`);
  refresca(inicio)}
function eligeJuego(){
  const con=G&&location.hash!='#uno',unos=['trivial','dibuja','tabu','mix','parejas','impostor','pie','bomba','probable','nunca','prefieres'];
  pinta(`${top_(con?'Grupo '+G.c:'Un solo móvil')}<h1>¿A qué jugamos?</h1>
   ${con?`<p>Se abre a la vez en todos los móviles.</p><p id="e" role="status"></p><div class="g">${Object.keys(VIVOS).map(botonV).join('')}</div><details><summary>Más juegos, con un solo móvil</summary><div class="opc">`:''}<p>Se pasa de mano en mano. Funciona sin cobertura.</p><div class="g">${unos.map(k=>boton(k)).join('')}</div>${con?'</div></details>':''}`,
   {...X,'[data-k]':b=>location.hash=b.dataset.k,'[data-v]':async b=>{const k=b.dataset.v;$('#e').textContent='Abriendo en todos los móviles…';
     try{await trae();const a=G.a?.k;if(a&&a!=k&&(await viva(a))?.s?.t0&&!confirm(`Tu grupo está jugando a ${VIVOS[a][0]}. ¿Lo dejáis todos y abrís ${VIVOS[k][0]}?`)){$('#e').textContent='';return}
      const j=await api(G.c,{tipo:'juego',k,por:soy()||''});await trae();mem.set('va',G.a?.t||0);irA(G.a?.k||k)}catch{if($('#e')){$('#e').textContent='No hay conexión. Prueba con un juego de un solo móvil.';scrollTo(0,0)}}}})}
// La partida de este juego que está abierta ahora mismo, si hay
async function viva(k){const d=k=='duelo'||k=='tabuvivo'?await dapi():await mzApi();
  return(d.p?d.p.length&&(!d.s?.t0||d.ahora<+d.s.t0+dura(d.s)*1000):d.s&&(d.e||[]).some(e=>e.d?.h&&d.ahora-e.d.h<20000)&&(!d.s.t0||!d.s.plan||d.ahora-d.s.t0<mzTotal(d.s.plan)*1000))?d:null}
// Entrar en un juego de varios móviles. Un juego no deja otro detrás en el historial
let pase;const irA=k=>{pase=k;const h=location.hash.slice(1);h&&h!='grupo'?location.replace('#'+k):location.hash=k};
// «Atrás» del teléfono en plena partida pregunta antes de salir
let guardia;const vigila=()=>{enPartida=1;if(history.state!='g'){history.pushState('g','');guardia=location.hash}};
addEventListener('popstate',()=>{if(!guardia||location.hash!=guardia||history.state=='g')return;
  if(enPartida&&!confirm('¿Salir de la partida? Tu equipo sigue jugando.'))return history.pushState('g','');guardia=0;location.hash=''});
// Vuelve a pintar la pantalla cuando cambia el grupo, y enseña la partida que haya en marcha
function refresca(vuelve){
  const firma=()=>JSON.stringify([[...G.j].sort(),G.h.length,G.j.map(n=>n+(G.e?.[n]||0)).sort()]),f0=firma(),c=G.c,h0=location.hash;let oc,ult='';
  const mira=async()=>{if(oc||document.hidden)return;oc=1;try{const k=G.a?.k;let h='';
      if(k&&$('#viv')){const d=await viva(k);
        if(d)h=`<button class="p aviso" id="ir">${d.s?.t0?'Están jugando a':'Vais a jugar a'} ${VIVOS[k][0]}<small>Toca para entrar</small></button>`}
      if(location.hash!=h0||G?.c!=c)return;
      if(h!=ult&&$('#viv')){ult=h;$('#viv').innerHTML=h;if($('#esp'))$('#esp').hidden=!!h;if($('#ir'))$('#ir').onclick=()=>irA(k)}
      if(!$('#nom')?.value&&document.activeElement!=$('#nom')&&!$('dialog')&&firma()!=f0){const y=scrollY;limpia();vuelve();scrollTo(0,y)}
    }catch{}finally{oc=0}};
  cada(1500,mira);mira()}
// Si alguien del grupo abre un juego, este móvil va detrás. Quien juega con un solo móvil no se mueve
let vigi;setInterval(async()=>{if(!G||!soy()||vigi||document.hidden)return;vigi=1;const c=G.c;
  try{await trae();const a=G?.a,h=location.hash.slice(1),k=h.split('/')[0];red_(0);
    if(G?.c==c&&a?.k&&a.t>(mem.get('va')||0)&&Date.now()-a.t<72e5&&(!h||SINC.includes(k)&&k!='uno'||h in VIVOS)&&!$('#nom')?.value&&!$('dialog')){
      // Quien llega cuando la partida ya acabó se queda en su pantalla
      if(Date.now()-a.t>6e4&&!await viva(a.k)){mem.set('va',a.t);return}
      mem.set('va',a.t);if(location.hash.slice(1)==h&&h!=a.k){pita(880,.15);irA(a.k)}}}
  catch(e){if(!e.st)red_(1)}finally{vigi=0}},1500);
let mal_=0;const red_=x=>{mal_=x?mal_+1:0;const h=location.hash.slice(1),v=G&&mal_>2&&(!h||h in VIVOS||SINC.includes(h.split('/')[0]));let e=$('#sinred');if(v&&!e){e=document.createElement('p');e.id='sinred';e.className='mz-net';e.setAttribute('role','status');e.textContent='Sin conexión. Reintentando…';document.body.append(e)}else if(!v)e?.remove()};
const enlace=()=>location.href.split('#')[0]+(G?'#grupo/'+G.c:'');

// ---- Grupo: jugadores y resultados en el servidor, con copia en el móvil por si no hay cobertura
let G=mem.get('grupo'),pend=mem.get('pend')||[],enviando;
const guardaG=()=>mem.set('grupo',G);
const api=(c,b)=>red.pide('g',c,b);
// Los grupos creados en el servidor anterior se copian desde la memoria del móvil la primera vez
async function copiaG(){const{c,j,h,e}=G;try{await api(c,{tipo:'grupo'})}catch(x){if(x.st!=409)throw x}
  for(const n of j)await api(c,{tipo:'jugador',nombre:n,e:e?.[n]||0});for(const p of h.slice(-60))await api(c,{tipo:'partida',id:p.id,juego:p.juego,equipos:p.equipos,cat:p.cat||{},t:Math.trunc(p.t)}).catch(()=>{})}
let entrando;async function trae(){if(!G||entrando)return;const c=G.c;let d;try{d=await api(c)}catch(x){if(x.st!=404||G?.c!=c||G.nube)throw x;await copiaG();d=await api(c)}if(G?.c!=c)return;const ids=new Set(d.partidas.map(p=>p.id));G={c,j:d.jugadores,h:[...d.partidas,...pend.filter(x=>x[0]==c&&x[1].tipo=='partida'&&!ids.has(x[1].id)).map(x=>({t:Date.now()/1000,...x[1]}))],e:d.eq||{},a:d.a,nube:1};guardaG()}
async function envia(){if(enviando)return;enviando=1;try{while(pend.length){const[c,b]=pend[0];try{await api(c,b)}catch(e){if(!e.st||e.st>=429)break}pend.shift();mem.set('pend',pend)}}finally{enviando=0}}
addEventListener('online',()=>envia().then(trae).catch(()=>{}));
const llano=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function apunta(juego,equipos,cat={},id){if(!G)return;
  ({equipos,cat}=pasaP('es',{equipos,cat}));const b={tipo:'partida',id:id||Date.now().toString(36)+Math.random().toString(36).slice(2,8).padEnd(6,'0'),juego,equipos,cat};
  pend.push([G.c,b]);mem.set('pend',pend);G.h.push({id:b.id,t:Date.now()/1000,juego,equipos,cat});guardaG();envia()}
const GUARDADO=()=>G?`<p>Resultado guardado en el grupo ${G.c}.</p>`:'<p>Para guardar resultados, cread un grupo desde la portada.</p>';
function grupo(cod){
  cod=(cod||'').toUpperCase();
  if(/^[A-HJ-NP-Z2-9]{6}$/.test(cod)&&G?.c!=cod){
    pinta(`${top_('Grupo')}<div class="mid"><h1>Entrando…</h1><p id="e" role="status"></p></div>`,X);entrando=cod;
    return api(cod).then(d=>{if(G)mem.set('yo',null);G={c:cod,j:d.jugadores,h:d.partidas,e:d.eq||{},a:d.a,nube:1};guardaG();mem.set('va',0);if(location.hash.startsWith('#grupo'))soy()?location.hash='':quienSoy(()=>location.hash='')}).catch(e=>{const p=$('#e');if(p){$('h1').textContent='No se ha podido entrar';p.innerHTML=e.st==404?'Ese grupo no existe. Revisa el código.':'Parece que no hay cobertura. Vuelve a intentarlo.';p.insertAdjacentHTML('afterend','<button class="p" id="o">'+(e.st==404?'Escribir otro código':'Reintentar')+'</button>');$('#o').onclick=()=>e.st==404?location.hash='grupo':grupo(cod)}}).finally(()=>entrando=0)}
  if(G){envia();return cod?location.hash='':casa()}
  return unirse()}
async function creaGrupo(b){const t=b.textContent;b.disabled=true;b.textContent='Creando…';try{const L='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',c=[...crypto.getRandomValues(new Uint8Array(6))].map(n=>L[n%32]).join('');await api(c,{tipo:'grupo'});G={c,j:[],h:[],e:{},nube:1};guardaG();mem.set('org',c);mem.set('yo',null);quienSoy(()=>location.hash=='#grupo'?casa():location.hash='grupo')}
  catch{b.disabled=false;b.textContent=t;$('#e').textContent='No se ha podido crear. Mira si tienes cobertura.'}}
function unirse(){
  pinta(`${top_('Unirse')}<h1>Escribe el código</h1><p>Son seis letras y números. Están en el móvil de quien ha creado el grupo. También puedes escanear su QR con la cámara.</p>
  <input id="k" placeholder="ABC234" aria-label="Código del grupo" autocomplete="off" autocapitalize="characters"><p id="e" role="status"></p><button class="p" id="u">Entrar</button>`,
  {...X,'#u':()=>{const v=$('#k').value,c=(/grupo\/(\w{6})/.exec(v)?.[1]||v.replace(/[^a-z0-9]/gi,'')).toUpperCase();/^[A-HJ-NP-Z2-9]{6}$/.test(c)?location.hash='grupo/'+c:$('#e').textContent=c.length==6?'Los códigos no llevan 0, 1, I ni O. Revísalo.':'El código tiene seis letras o números.'}});
  $('#k').onkeydown=e=>{if(e.key=='Enter')$('#u').click()}}
const limpiaN=v=>v.replace(/[^\p{L}\p{N}_ .'-]/gu,'').trim();
// El equipo con menos gente, para que nadie se quede sin equipo al entrar
const hueco=()=>{const n=Math.max(2,...Object.values(G.e||{})),c=i=>G.j.filter(x=>G.e?.[x]==i).length;return[...Array(n)].map((_,i)=>i+1).sort((a,b)=>c(a)-c(b)||a-b)[0]};
async function mete_(n){const e=hueco();await api(G.c,{tipo:'jugador',nombre:n,e});if(!G.j.includes(n))G.j.push(n);G.e={...G.e,[n]:e};guardaG()}
// Cada móvil dice de quién es. El equipo se asigna solo y se puede cambiar
function quienSoy(sig){limpia();
  const ya=n=>{mem.set('yo',n);sig()};
  pinta(`${top_('Grupo '+G.c)}<h1>¿Cómo te llamas?</h1><input id="nom" maxlength="16" placeholder="Tu nombre" aria-label="Tu nombre" autocomplete="off" style="text-transform:none"><p id="e" role="status"></p><button class="p" id="s">Entrar</button>
   ${G.j.length?`<b>¿Ya estás en la lista? Toca tu nombre</b><div class="ops" style="grid-template-columns:1fr 1fr">${G.j.map(n=>`<button data-n>${esc(n)}</button>`).join('')}</div>`:''}<p>Quien tenga el código del grupo ve los nombres y los resultados. Se borran solos a los 90 días.</p>`,
  {...X,'[data-n]':async(b,i)=>{const n=G.j[i];if(!confirm(`${n} ya está en el grupo. ¿Eres tú? Si os llamáis igual, toca Cancelar y escribe tu nombre con la inicial del apellido.`))return;if(!G.e?.[n])try{await mete_(n)}catch{}ya(n)},
   '#s':async b=>{const n=limpiaN($('#nom').value);if(!n)return $('#e').textContent='Escribe un nombre con letras.';b.disabled=true;
     try{await trae();if(G.j.some(x=>llano(x)==llano(n))){b.disabled=false;return $('#e').textContent='Ese nombre ya está. Si eres tú, tócalo en la lista. Si no, añade la inicial del apellido.'}await mete_(n);ya(n)}catch{b.disabled=false;$('#e').textContent='No se ha podido guardar. Mira si tienes cobertura.'}}});
  $('#nom').onkeydown=e=>{if(e.key=='Enter')$('#s').click()}}
const qr_=t=>{const q=qrcode(0,'M');q.addData(t);q.make();return q.createSvgTag({cellSize:4,margin:0,scalable:true})};
const ponEq=async(n,e)=>{const antes=G.e?.[n]||0;G.e={...G.e,[n]:e};try{await api(G.c,{tipo:'jugador',nombre:n,e});guardaG()}catch(x){G.e[n]=antes;throw x}};
// Que entren los demás
function casa(){limpia();if(!soy())return quienSoy(casa);const y=soy();
  pinta(`${top_('Grupo '+G.c)}<h1>Que entren los demás</h1><div class="card cen"><p>Escaneando esto con la cámara</p><div class="qr_">${qr_(enlace())}</div><p>o tocando «Unirme a un grupo» y escribiendo</p><div class="big cod">${G.c}</div></div>
  <div class="card"><b>${G.j.length==1?'De momento estás solo tú':`Ya estáis ${G.j.length}`}</b><p>${y_(G.j.map(n=>n==y?esc(n)+' (tú)':esc(n)))}</p></div><p id="e" role="status"></p>
  <button class="p" id="s" ${G.j.length<2?'disabled':''}>${G.j.length<2?'Esperando a los demás':'Ya estamos todos'}</button>
  <button id="sh">Enviar el enlace</button><button id="sm">Añadir a alguien sin móvil</button><div id="ad" hidden><input id="nom" maxlength="16" placeholder="Nombre" aria-label="Nombre" autocomplete="off" style="text-transform:none"><button class="p" id="mas">Añadir</button></div>`,
  {...X,'#s':()=>location.hash='equipos','#sh':e=>comparte(enlace(),`Entra en nuestro grupo de juegos: ${G.c}`,e),'#sm':b=>{b.hidden=true;$('#ad').hidden=false;$('#nom').focus();$('#ad').scrollIntoView({block:'end'})},
   '#mas':async b=>{const n=limpiaN($('#nom').value),di=t=>{$('#e').textContent=t;$('#nom').placeholder=t};if(!n)return di('Escribe un nombre');if(G.j.some(x=>llano(x)==llano(n))){$('#nom').value='';return di('Ese nombre ya está')}b.disabled=true;
     try{await mete_(n);casa();$('#e').textContent=`${n} va con ${los(EQ[G.e[n]-1])}.`;$('#sm').textContent='Añadir a otra persona sin móvil'}catch{b.disabled=false;di('No hay conexión')}}});
  $('#nom').onkeydown=e=>{if(e.key=='Enter')$('#mas').click()};refresca(casa)}
const fichas=T=>`<div class="mz-t">${T.map(t=>`<div class="mz${EQ.indexOf(t.n)+1} eqp"><span><b>${t.n}</b><small>${t.j.map(n=>n==soy()?`${esc(n)} (tú)`:esc(n)).join(', ')}</small></span></div>`).join('')}</div>`;
function equipos(aviso=''){limpia();if(!soy())return quienSoy(equipos);const T=fijos(),sin=G.j.filter(n=>!G.e?.[n]),S={n:Math.min(4,Math.max(2,T.length))};
  pinta(`${top_('Grupo '+G.c)}<h1>${T.length>1?'Estos son los equipos':'Los equipos'}</h1><p id="e" role="status"><b>${aviso}</b></p>${fichas(T)}${sin.length?`<p>Sin equipo: ${y_(sin.map(esc))}.</p>`:''}
   <button class="p" id="s" ${T.length<2?'disabled':''}>${T.length<2?'Falta otro equipo':'Nos gustan así'}</button><button id="ca">Cambiar a alguien</button><button id="al">Mezclar al azar</button>
   ${G.j.length>2?`<b>¿Cuántos equipos?</b>${seg('n',[2,3,4].filter(n=>n<=G.j.length),S.n)}`:''}`,
  {...X,'#s':()=>location.hash='elige','#al':()=>mezcla(),'#ca':()=>{limpia();pinta(`${top_('Equipos')}<h1>¿A quién cambiamos?</h1><div class="ops">${G.j.map(n=>`<button data-n>${esc(n)}${G.e?.[n]?` <span class="mz-ch mz${G.e[n]}">${EQ[G.e[n]-1]}</span>`:' (sin equipo)'}</button>`).join('')}</div>`,{'#x':()=>equipos(),'[data-n]':(b,i)=>mueve(G.j[i],equipos)})}});
  let oc;const mezcla=async()=>{if(oc)return;oc=1;$('#e').textContent='Mezclando…';const l=baraja(G.j).map((n,i)=>[n,i%S.n+1]);try{await Promise.all(l.map(([n,e])=>api(G.c,{tipo:'jugador',nombre:n,e})));G.e=Object.fromEntries(l);guardaG();equipos('Equipos nuevos, repartidos al azar.')}catch{oc=0;if($('#e'))$('#e').textContent='No hay conexión. Vuelve a intentarlo.'}};
  segs(S,()=>mezcla());refresca(equipos)}
function mueve(n,sig){limpia();const yo=n==soy(),q=G.e?.[n]||0;
  pinta(`${top_('Equipos')}<h1>${yo?'¿Con quién quieres ir?':`¿Con quién va ${esc(n)}?`}</h1><p id="e" role="status"></p><div class="mz-eq">${EQ.map((x,i)=>{const j=G.j.filter(m=>G.e?.[m]==i+1);return`<button data-e class="mz${i+1}"><b>${x}${i+1==q?' (ahora)':''}</b>${y_(j.map(esc))||'Equipo nuevo'}</button>`}).join('')}</div>${yo?'':`<div class="mid"></div><button id="qu">Quitar a ${esc(n)} del grupo</button>`}`,
  {'#x':()=>sig(),'[data-e]':async(b,i)=>{$('#e').textContent='Cambiando…';try{await ponEq(n,i+1);limpia();sig()}catch{if($('#e'))$('#e').textContent='No hay conexión. Vuelve a intentarlo.'}},
   '#qu':async()=>{if(!confirm(`¿Quitar a ${n} del grupo?`))return;try{await api(G.c,{tipo:'quitar',nombre:n});G.j=G.j.filter(x=>x!=n);guardaG();sig()}catch{$('#e').textContent='No hay conexión. Vuelve a intentarlo.'}}})}
function marcador(){
  limpia();const v={},duo={},cat={},ve={};fijos().forEach(t=>ve[t.n]=0);G.j.forEach(n=>v[n]=0);
  const H=IDIOMA=='es'?G.h:G.h.map(p=>pasaP(IDIOMA,p));for(const p of H){const m=Math.max(...p.equipos.map(e=>e.p));
    for(const e of p.equipos){if(m>0&&e.p==m&&e.n in ve)ve[e.n]++;if(m>0&&e.p==m)e.j.forEach(n=>v[n]=(v[n]||0)+1)}
    if(p.juego=='parejas')for(const e of p.equipos)if(e.j.length>1){const k=[...e.j].sort().join(' y ');duo[k]=(duo[k]||0)+e.p}
    for(const k in p.cat||{}){cat[k]=cat[k]||[0,0];cat[k][0]+=p.cat[k][0];cat[k][1]+=p.cat[k][1]}}
  const r=Object.entries(v).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])),d=Object.entries(duo).sort((a,b)=>b[1]-a[1])[0],cs=Object.entries(cat).sort((a,b)=>b[1][0]/b[1][1]-a[1][0]/a[1][1]);
  const fila=(a,b)=>`<div style="display:flex;justify-content:space-between;gap:12px;padding:7px 0"><b>${a}</b><span>${b}</span></div>`;
  pinta(`${top_('Grupo '+G.c)}<h1>Marcador</h1>${G.h.length?'<p>Partidas ganadas hoy y estos días.</p>':'<p><b>Todavía no habéis acabado ninguna partida.</b> El resultado saldrá aquí.</p>'}${Object.keys(JUEGOS).map(k=>[k,mem.get('p-'+k)]).filter(([,p])=>p?.pts&&p.T).map(([k,p])=>`<div class="card"><b>${JUEGOS[k][0]}, a medias en este móvil</b>${p.T.map((e,i)=>fila(e.n,puntos_(p.pts[i]))).join('')}</div>`).join('')}<div id="viv"></div>
  ${fijos().length>1?`<h2>Por equipos</h2><div class="card">${Object.entries(ve).sort((a,b)=>b[1]-a[1]).map(([n,x])=>fila(n,x+(x==1?' victoria':' victorias'))+`<p style="font-size:16px">${fijos().find(t=>t.n==n).j.map(esc).join(', ')}</p>`).join('')}</div>`:''}
  <h2>Por persona</h2><div class="card">${r.length?r.map(([n,x])=>fila(esc(n),x+(x==1?' victoria':' victorias'))).join(''):'Todavía no hay nadie en el grupo.'}</div>
  ${G.h.length?`<h2>Estadísticas</h2><div class="card">${fila('Partidas jugadas',G.h.length)}${d&&d[1]?fila('Pareja más compenetrada',`${esc(d[0])} (${d[1]})`):''}${cs.map(([k,x])=>fila(esc(k),`${x[0]} de ${x[1]} aciertos`)).join('')}</div>
  <h2>Últimas partidas</h2><div class="card">${[...H].sort((a,b)=>b.t-a.t).slice(0,8).map(p=>{const m=Math.max(...p.equipos.map(e=>e.p));return fila(JUEGOS[p.juego]?.[0]||'',m>0?p.equipos.filter(e=>e.p==m).map(e=>esc(e.n)).join(', '):'Sin puntos')}).join('')}</div>`:''}
  <button class="p" id="ju">Elegir juego</button>`,{...X,'#ju':()=>location.hash='elige'})}
// Apunta quién ha ganado en los juegos sin equipos
const ANOTA=()=>G?.j.length?'<button id="an">Apuntar quién ha ganado</button>':'';
function anota(k,sig){limpia();pinta(`${top_(JUEGOS[k][0])}<h1>¿Quién ha ganado?</h1><p>Puedes marcar a más de una persona.</p><div class="ops seg" style="grid-template-columns:1fr 1fr">${G.j.map(n=>`<button data-n aria-pressed="false">${esc(n)}</button>`).join('')}</div><div class="mid"></div><button class="p" id="s">Guardar</button>`,
  {...X,'[data-n]':b=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!='true'),'#s':()=>{const g=G.j.filter((_,i)=>$$('[data-n]')[i].getAttribute('aria-pressed')=='true');if(!g.length)return sig();apunta(k,g.map(n=>({n,j:[n],p:1})));pinta(`${top_(JUEGOS[k][0])}<div class="mid"><h1>Guardado</h1><p class="big">${g.map(esc).join(', ')}</p>${navigator.onLine?'':'<p>Se enviará cuando vuelva la cobertura.</p>'}</div><button class="p" id="s">Seguir jugando</button>`,{...X,'#s':sig})}})}

async function comparte(url,text,b){
  if(navigator.share){try{await navigator.share({title:text,text,url})}catch{}return}
  try{await navigator.clipboard.writeText(url);b.textContent='Enlace copiado'}catch{prompt('Copia el enlace:',url)}}
const seg=(id,l,v)=>`<div class="row seg" id="${id}">${l.map(x=>`<button data-v="${x}" aria-pressed="${x==v}">${x}</button>`).join('')}</div>`;
const segs=(S,fn)=>$$('.seg').forEach(s=>s.querySelectorAll('button').forEach(b=>b.onclick=()=>{S[s.id]=isNaN(b.dataset.v)?b.dataset.v:+b.dataset.v;s.querySelectorAll('button').forEach(o=>o.setAttribute('aria-pressed',o==b));fn&&fn()}));
function cuenta(s,cb){const b=$('.bar div'),f=Date.now()+s*1000;let u=s;return cada(100,()=>{const r=(f-Date.now())/1000;if(b)b.style.transform=`scaleX(${Math.max(0,r/s)})`;const q=Math.ceil(r);if(q<u){u=q;if(q<=5&&q>0)pita(660,.05)}if(r<=0){limpia();pita(200,.5);cb()}})}
function cartas(k,l,regla,f){const sig=()=>pinta(`${top_(JUEGOS[k][0])}<p>${regla}</p><div class="mid"><div class="big">${f(saca(k,l))}</div></div><button class="p" id="s">Siguiente</button>`,{...X,'#s':sig});sig()}

// ---- Juegos por equipos: preparar, turnos, pruebas y final
// Edades del grupo: deciden cuántas preguntas salen de cada generación, a partes iguales entre mayores y jóvenes
const edad=()=>mem.get('edad')||[20,67];let bolsa=[],bolsaE='';
function sacaQ(cat){const[a,b]=edad();if(bolsaE!=a+'-'+b){bolsaE=a+'-'+b;bolsa=[]}
  if(!bolsa.length){const p=b<14?{N:1}:{T:5,M:b<45?0:a>=45?6:3,J:a>35?0:b<=35?6:3,N:a<14?6:0};bolsa=baraja(Object.keys(p).flatMap(k=>Array(p[k]).fill(k)))}
  const g=bolsa.pop(),c=x=>!cat||cat=='Todo'||x[0]==cat;
  return[x=>c(x)&&x[6]==g,x=>c(x)&&(x[6]=='T'||x[6]=='N'),c].map(f=>TRIVIAL.some(f)&&f).filter(Boolean).slice(0,1).map(f=>saca('tri2',TRIVIAL,f))[0].slice(0,6)}
const visto_=(k,t)=>visto(k,{tri2:TRIVIAL,vf:VF,tabu:TABU,dibuja:DIBUJA,mimica:MIMICA,tararea:TARAREA}[k],t);
const ops_=(v)=>[...Array(85)].map((_,i)=>`<option ${i+6==v?'selected':''}>${i+6}</option>`).join('');
const edades=()=>`<b>Edades del grupo</b><div class="row edad"><label>De <select id="ea">${ops_(edad()[0])}</select></label><label>a <select id="eb">${ops_(edad()[1])}</select></label></div><p>Las preguntas se reparten para que nadie juegue con ventaja.</p>`;
const ponEdades=()=>['#ea','#eb'].forEach(q=>{if($(q))$(q).onchange=()=>{const v=[+$('#ea').value,+$('#eb').value].sort((a,b)=>a-b);mem.set('edad',v);$('#ea').value=v[0];$('#eb').value=v[1]}});
const EQ=['Dragones','Cóndores','Pirañas','Búfalos'];
const TIPOS={trivial:'Preguntas',dibuja:'Dibujo',mimica:'Mímica',tabu:'Palabra prohibida',tararea:'Tararea',vf:'Verdadero o falso'};
const TXT={
 mix:'Cada ronda trae una prueba distinta: preguntas, dibujo, mímica, palabras prohibidas y canciones.',
 trivial:'Una persona lee la pregunta en voz alta y responde el equipo que tiene el turno.',
 dibuja:'Una persona dibuja en el móvil y su equipo adivina. Van saliendo palabras durante 60 segundos.',
 tabu:'Una persona describe palabras a su equipo durante 60 segundos, sin decir las prohibidas.'};
// Equipos fijos: los que el grupo ha elegido y guardado
const fijos=()=>G?EQ.map((n,i)=>({n,j:G.j.filter(x=>G.e?.[x]==i+1)})).filter(t=>t.j.length):[];
function reparte(n,pref){const T=[...Array(n)].map((_,i)=>({n:pref?pref+' '+(i+1):EQ[i],j:[]}));if(G)baraja(G.j).forEach((x,i)=>T[i%n].j.push(x));return T}
const listas=T=>T.map(t=>`<div><b>${t.n}</b>: ${t.j.map(esc).join(', ')}</div>`).join('');
function prepara(k){MENU=null;
  const S={eq:2,np:k=='tabu'?3:6,cat:'Todo'},cats=['Todo',...new Set(TRIVIAL.map(q=>q[0]))],hay=()=>G&&G.j.length>=S.eq*2;let T,azar=fijos().length<2;
  const viejo=mem.get('p-'+k);if(!azar)S.eq=fijos().length;
  const mezcla=()=>{if(!azar){T=fijos();$('#li').innerHTML=listas(T);$('#rb').hidden=false;$('#rb').textContent='Repartir al azar';return}T=hay()?reparte(S.eq):EQ.slice(0,S.eq).map(n=>({n,j:[]}));$('#li').innerHTML=hay()?listas(T):(G?`Para ${S.eq} equipos al azar hacen falta ${S.eq*2} nombres y tenéis ${G.j.length}. Añadidlos en el grupo o repartíos: `:'Repartíos como queráis: ')+`decidid quiénes sois ${T.map(e=>e.n).join(', ').replace(/, ([^,]*)$/,' y $1')}.`;$('#rb').hidden=!hay();$('#rb').textContent='Volver a repartir'};
  pinta(`${top_(JUEGOS[k][0])}<h1>${JUEGOS[k][0]}</h1><p>${TXT[k]}</p>${viejo?'<button class="p" id="se">Seguir la partida a medias</button>':''}
  <div class="card" id="li"></div><div class="mid"></div><button class="${viejo?'':'p'}" id="s">${viejo?'Empezar otra':'Empezar'}</button><details><summary>Cambiar equipos, rondas o temas</summary><div class="opc"><b>Equipos</b>${seg('eq',[2,3,4],S.eq)}<button id="rb">Volver a repartir</button>
  <b>Rondas</b><p>Cada ronda, un turno por equipo.</p>${seg('np',k=='tabu'?[2,3,4]:[3,6,9],S.np)}
  ${k=='trivial'||k=='mix'?edades():''}${k=='trivial'?`<b>Tema</b><div class="seg" id="cat" style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">${cats.map(c=>`<button data-v="${c}" aria-pressed="${c=='Todo'}">${c}</button>`).join('')}</div>`:''}
  </div></details>`,
  {...X,'#rb':()=>{azar=true;mezcla()},'#se':()=>{llegan(viejo.T);juega(viejo)},'#s':()=>(!viejo||confirm('Se perderá la partida a medias. ¿Empezar otra?'))&&juega(nuevaP(k,T,S.np,S.cat))});ponEdades();let ult=S.eq;segs(S,()=>{if(S.eq!=ult){ult=S.eq;azar=true;mezcla()}});mezcla()}
const nuevaP=(k,T,np,cat)=>{T=baraja(T);return{k,T,np,cat,n:0,ini:1,pts:T.map(()=>0),st:{},ord:k=='mix'?baraja(Object.keys(TIPOS)):[k]}};
// Quien se ha unido al equipo con la partida empezada entra en los turnos siguientes
const llegan=T=>{const f=fijos();if(f.length>1&&T.every(e=>EQ.includes(e.n)))T.forEach(e=>f.find(x=>x.n==e.n)?.j.forEach(n=>{if(!T.some(o=>o.j.includes(n)))e.j.push(n)}))};
function juega(P){
  MENU={r:REGLAS[P.k],b:[['Empezar de cero, con los mismos equipos',()=>{limpia();juega(nuevaP(P.k,P.T,P.np,P.cat))},'Se perderán los puntos de esta partida. ¿Empezar de cero?'],['Cambiar equipos o rondas',()=>{limpia();prepara(P.k)}]]};
  const{k,T,ord}=P,tot=T.length*P.np;
  const marc=t=>`<div class="pts">${T.map((e,i)=>`<span class="${i==t?'on':''}">${e.n} ${P.pts[i]}</span>`).join('')}</div>`;
  const turno=()=>{limpia();if(P.n>=tot)return fin();if(P.ini)return empieza();mem.set('p-'+k,P);
    llegan(T);const t=P.n%T.length,r=Math.floor(P.n/T.length),tipo=ord[r%ord.length];
    if(tipo=='trivial')return pregunta(t);if(tipo=='vf')return verdad(t);if(tipo=='tabu')return rafaga(t,r);if(tipo=='dibuja')return dibujos(t,r);return prueba(t,r,tipo)};
  // Antes del primer turno: quién empieza, en qué orden y cómo se juega
  const empieza=()=>pinta(`${top_(JUEGOS[k][0])}<div class="mid"><p>Lo ha decidido el sorteo</p><h1>Empieza ${T[0].n}</h1><p>${T[0].j.length?`<b>${esc(T[0].j[0])}</b> coge el móvil. `:''}Después ${T.length>2?'van':'va'} ${T.slice(1).map(e=>e.n).join(', ').replace(/, ([^,]*)$/,' y $1')}.</p><div class="card"><b>Cómo se juega</b>${lista_(REGLAS[k])}</div></div><button class="p" id="s">Empezar</button>`,{...X,'#s':()=>{delete P.ini;turno()}});
  const salva=()=>mem.set('p-'+k,{...P,n:P.n+1});
  const sigue=()=>{P.n++;turno()};
  const cab=t=>`${top_('',`Turno ${P.n+1} de ${tot}`)}${marc(t)}`;
  const quien=(t,r)=>T[t].j.length?esc(T[t].j[r%T[t].j.length]):'Una persona del equipo';
  function pregunta(t){const q=sacaQ(P.cat),ops=baraja(q.slice(2));
    pinta(`${cab(t)}<div class="bar"><div></div></div><h2>Responden: ${T[t].n}</h2><p>${q[0]}</p><div class="mid"><div class="big" style="font-size:clamp(24px,7vw,34px)">${q[1]}</div></div>
      <div class="ops">${ops.map(o=>`<button data-o>${o}</button>`).join('')}</div><button class="p" id="s" hidden>Siguiente</button>`,{...X,'[data-o]':(e,i)=>res(i),'#s':sigue});
    const res=i=>{limpia();const ok=ops[i]==q[2],c=P.st[q[0]]=P.st[q[0]]||[0,0];c[1]++;if(ok){c[0]++;P.pts[t]++;pita(1040,.15)}else if(i>=0)pita(200,.3);
      $$('[data-o]').forEach((b,j)=>{b.disabled=true;if(ops[j]==q[2]){b.className='ok';b.textContent='✓ '+ops[j]}else if(j==i){b.className='no';b.textContent='✗ '+ops[j]}});
      calma();salva();$('.pts').outerHTML=marc(t);$('#s').hidden=false;$('#s').scrollIntoView({block:'end'})};
    cuenta(30,()=>res(-1))}
  function verdad(t){const q=saca('vf',VF);
    pinta(`${cab(t)}<span class="sello">Verdadero o falso</span><h2>Responden: ${T[t].n}</h2><div class="mid"><div class="big">${q[0]}</div><div id="r"></div></div><div class="row" id="vf"><button data-v>Verdadero</button><button data-v>Falso</button></div><button class="p" id="s" hidden>Siguiente</button>`,
    {...X,'#s':sigue,'[data-v]':(b,i)=>{const ok=(i==0)==!!q[1];if(ok){P.pts[t]++;pita(1040,.15)}else pita(200,.3);calma();salva();$('.pts').outerHTML=marc(t);$('#vf').hidden=true;$('#s').hidden=false;$('#r').innerHTML=`<div class="card"><h2>${ok?'¡Acierto!':'¡Fallo!'} Es ${q[1]?'verdadero':'falso'}</h2><p>${q[2]}</p></div>`}})}
  // Dibujo, mímica, tabú y tararea: una persona mira la carta y tiene 60 segundos
  function prueba(t,r,tipo){let c;
    const todos=tipo=='tararea',regla={mimica:'hace mímica. Sin hablar ni hacer ruidos.',tabu:'describe la palabra sin decir las prohibidas.',tararea:'tararea la canción sin decir la letra. Adivinan todos los equipos.'}[tipo];
    const nueva=()=>{c=tipo=='mimica'?[saca('mimica',MIMICA)]:tipo=='tabu'?saca('tabu',TABU):saca('tararea',TARAREA)};
    const carta=()=>`<div class="big">${c[0]}</div>${tipo=='tararea'?`<p>${c[1]}</p>`:tipo=='tabu'?`<div class="card"><b>Prohibido decir</b><p>${c.slice(1).join(', ')}</p></div>`:''}`;
    pinta(`${cab(t)}<span class="sello">${TIPOS[tipo]}</span><div class="mid"><h1>Turno de ${T[t].n}</h1><p><b>${quien(t,r)}</b> coge el móvil y ${regla}</p><div id="c" class="cen"></div></div><button id="ot" hidden>Cambiar la carta</button><button class="p" id="s">Ver la carta en secreto</button>`,
    {...X,'#ot':()=>{nueva();$('#c').innerHTML=carta();$('#ot').hidden=true},'#s':()=>{nueva();$('#c').innerHTML=carta();$('#ot').hidden=false;calma();$('#s').textContent='Empezar: 60 segundos';$('#s').onclick=va}});
    function va(){
      pinta(`${top_('',`${TIPOS[tipo]}: ${T[t].n}`)}<div class="bar"><div></div></div><div class="mid cen">${carta()}</div><button class="p" id="s">¡Listo!</button>`,{...X,'#s':()=>fallo()});
      cuenta(60,fallo)}
    function fallo(){limpia();const gana=i=>{if(i>=0){P.pts[i]++;pita(1040,.15)}sigue()};
      pinta(`${cab(t)}<div class="mid cen"><p>La respuesta era</p><div class="big">${c[0]}</div><h2>${todos?'¿Quién la ha adivinado?':'¿La han adivinado a tiempo?'}</h2></div><div class="ops">${todos?T.map(e=>`<button data-g>${e.n}</button>`).join(''):'<button class="ok" data-g>Sí, un punto</button>'}<button id="na">${todos?'Nadie':'No'}</button></div>`,{...X,'[data-g]':(b,i)=>gana(todos?i:t),'#na':()=>gana(-1)})}}
  // Pictionary: palabras secretas seguidas durante 60 segundos. La palabra se tapa al empezar a dibujar
  function dibujos(t,r){let n=0,w;const col=['#111111','#d9001b','#0b5bd3','#0a8a3a','#ff9500'];
    pinta(`${cab(t)}<span class="sello">Dibujo</span><div class="mid"><h1>Turno de ${T[t].n}</h1><p><b>${quien(t,r)}</b> coge el móvil y dibuja todas las palabras que pueda en 60 segundos, sin letras ni números. Su equipo adivina.</p><p>Al tocar «Dibujar», la palabra se esconde y ya podéis mirar todos.</p></div><button class="p" id="s">Empezar: 60 segundos</button>`,{...X,'#s':()=>{
      pinta(`${top_('','<span id="n"></span>')}<div class="bar"><div></div></div><div id="z" style="display:contents"></div>`,X);
      const otra=()=>{$('#n').textContent='Aciertos: '+n;$('#z').innerHTML=`<div class="mid cen"><h1>Siguiente palabra</h1><p>Que solo mire quien dibuja.</p></div><button class="p" id="vp">Ver la palabra</button>`;$('#vp').onclick=ve;calma(300)};
      const ve=()=>{w=saca('dibuja',DIBUJA);$('#n').textContent='Aciertos: '+n;$('#z').innerHTML=`<div class="mid cen"><p>Palabra secreta, solo para quien dibuja</p><div class="big">${w}</div></div><div class="row"><button id="no">Otra palabra</button><button class="p" id="di">Dibujar</button></div>`;$('#no').onclick=ve;$('#di').onclick=lienzo;calma(350)};
      const lienzo=()=>{calma(350);$('#z').innerHTML=`<canvas class="lienzo" aria-label="Lienzo para dibujar"></canvas><div class="tinta">${col.map((x,i)=>`<button style="background:${x}" aria-pressed="${!i}" aria-label="${['Negro','Rojo','Azul','Verde','Naranja'][i]}"></button>`).join('')}</div><div class="row"><button id="bo">Borrar</button><button id="no">Pasar</button></div><button class="p" id="si">¡Acierto!</button>`;
        const cv=$('.lienzo'),d=devicePixelRatio||1;cv.width=cv.clientWidth*d;cv.height=cv.clientHeight*d;const ctx=cv.getContext('2d');ctx.scale(d,d);ctx.lineWidth=5;ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle=ctx.fillStyle=col[0];
        $$('.tinta button').forEach((b,i)=>b.onclick=()=>{ctx.strokeStyle=ctx.fillStyle=col[i];$$('.tinta button').forEach(o=>o.setAttribute('aria-pressed',o==b))});
        $('#bo').onclick=()=>ctx.clearRect(0,0,cv.width,cv.height);$('#no').onclick=otra;$('#si').onclick=()=>{n++;pita(1040,.1);confeti(16,.8);otra()};
        let id=null,p;const pos=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left-cv.clientLeft,e.clientY-b.top-cv.clientTop]};
        cv.onpointerdown=e=>{if(id!==null)return;id=e.pointerId;cv.setPointerCapture(id);p=pos(e);ctx.beginPath();ctx.arc(...p,2.5,0,7);ctx.fill()};
        cv.onpointermove=e=>{if(e.pointerId!==id)return;for(const x of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const q=pos(x);ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.stroke();p=q}};
        cv.onpointerup=cv.onpointercancel=e=>{if(e.pointerId===id)id=null}};
      ve();cuenta(60,()=>{P.pts[t]+=n;salva();pinta(`${cab(t)}<div class="mid cen"><h1>¡Tiempo!</h1><div class="big">${n} ${n==1?'acierto':'aciertos'}</div><p>La última era «${w}».</p></div><button class="p" id="s">Siguiente equipo</button>`,{...X,'#s':sigue});calma(1200)})}})}
  function rafaga(t,r){let n=0;
    pinta(`${cab(t)}<div class="mid"><h1>Turno de ${T[t].n}</h1><p><b>${quien(t,r)}</b> coge el móvil y describe las palabras. Alguien de otro equipo mira la pantalla y vigila.</p></div><button class="p" id="s">Empezar: 60 segundos</button>`,{...X,'#s':()=>{
      const carta=()=>{const c=saca('tabu',TABU);$('#c').innerHTML=`<div class="big">${c[0]}</div><div class="card"><b>Prohibido decir</b><h2 style="line-height:1.4;font-size:24px">${c.slice(1).join('<br>')}</h2></div>`;$('#n').textContent='Aciertos: '+n};
      pinta(`${top_('','<span id="n"></span>')}<div class="bar"><div></div></div><div class="mid cen" id="c"></div><div class="row"><button id="no">Pasar</button><button class="p" id="si">¡Acierto!</button></div>`,{...X,'#si':()=>{n++;pita(1040,.1);carta()},'#no':carta});carta();
      cuenta(60,()=>{P.pts[t]+=n;salva();pinta(`${cab(t)}<div class="mid cen"><h1>¡Tiempo!</h1><div class="big">${n} ${n==1?'acierto':'aciertos'}</div></div><button class="p" id="s">Siguiente equipo</button>`,{...X,'#s':sigue});calma(1200)})}})}
  function fin(){MENU=null;mem.set('p-'+k,null);apunta(k,T.map((e,i)=>({n:e.n,j:e.j,p:P.pts[i]})),P.st);final(k,T,P.pts,()=>JUEGOS[k][2]())}
  turno()}
function final(k,T,pts,otra){const m=Math.max(...pts),g=T.filter((_,i)=>pts[i]==m);
  pinta(`${top_(JUEGOS[k][0])}<div class="mid"><h1>${g.length>1?'¡Empate!':`¡Gana ${g[0].n}!`}</h1><div class="card">${T.map((e,i)=>[e,pts[i]]).sort((a,b)=>b[1]-a[1]).map(([e,p])=>`<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0"><span><b>${e.n}</b>${e.j.length?`<br>${e.j.map(esc).join(', ')}`:''}</span><b>${p}</b></div>`).join('')}</div>${GUARDADO()}</div><button class="p" id="s">Jugar otra vez</button><button id="ot">Elegir otro juego</button>${G?'<button id="mk">Ver el marcador</button>':''}`,{...X,'#s':otra,'#ot':()=>location.hash=G?'elige':'uno','#mk':()=>location.hash='marcador'})}

function parejas(){
  const viejo=mem.get('p-parejas');let n=G?Math.max(2,Math.floor(G.j.length/2)):7,T;const con=G&&G.j.length>=4;
  const mezcla=()=>{if(con){n=Math.floor(G.j.length/2);T=reparte(n,'Pareja')}else T=[...Array(n)].map((_,i)=>({n:'Pareja '+(i+1),j:[]}));$('#li').innerHTML=con?listas(T):`${n} parejas. Numeraos y acordaos del vuestro.`};
  pinta(`${top_('Telepatía')}<h1>Telepatía</h1><p>Juegan todas las parejas a la vez. Se lee una pista y, a la de tres, cada pareja dice su respuesta en voz alta. Si coincide, un punto. Son 8 pistas.</p>${viejo?'<button class="p" id="se">Seguir la partida a medias</button>':''}<div class="card" id="li"></div>
  ${con?'<button id="rb">Cambiar las parejas</button>':'<div class="row"><button id="pm">Una menos</button><button id="mm">Una más</button></div>'}<div class="mid"></div><button class="${viejo?'':'p'}" id="s">${viejo?'Empezar otra':'Empezar'}</button>`,
  {...X,'#se':()=>va(viejo.T,viejo.pts,viejo.r),'#rb':mezcla,'#pm':()=>{n=Math.max(2,n-1);mezcla()},'#mm':()=>{n=Math.min(10,n+1);mezcla()},'#s':()=>{va(T,T.map(()=>0),0)}});mezcla();
  function va(T,pts,r){
    const sig=()=>{if(r>=8){mem.set('p-parejas',null);apunta('parejas',T.map((e,i)=>({n:e.n,j:e.j,p:pts[i]})));return final('parejas',T,pts,parejas)}mem.set('p-parejas',{T,pts,r});r++;
      pinta(`${top_('',`Pista ${r} de 8`)}<div class="mid"><div class="big">${saca('telepatia',TELEPATIA)}</div><p>Pensadlo sin hablar. Una, dos y tres: ¡todos a la vez!</p></div><b>Marcad las parejas que han coincidido</b><div class="ops" style="grid-template-columns:1fr 1fr">${T.map((e,i)=>`<button data-t aria-pressed="false">${e.j.length?e.j.map(esc).join(' y '):e.n} <span>(${pts[i]})</span></button>`).join('')}</div><button class="p" id="s">Siguiente</button>`,
      {...X,'[data-t]':(b,i)=>{const on=b.getAttribute('aria-pressed')!='true';b.setAttribute('aria-pressed',on);b.className=on?'ok':'';pts[i]+=on?1:-1;b.querySelector('span').textContent=`(${pts[i]})`},'#s':sig})};sig()}}

function pie(){
  const sig=()=>{const q=saca('vf',VF);pinta(`${top_('Último en pie')}<p>A la de tres: <b>mano arriba</b> si es verdad, <b>mano en la cabeza</b> si es falso.</p><div class="mid"><div class="big">${q[0]}</div><div id="r"></div></div>${ANOTA()}<button class="p" id="s">Ver la respuesta</button>`,
    {...X,'#an':()=>anota('pie',pie),'#s':()=>{$('#r').innerHTML=`<div class="card"><h2>${q[1]?'Verdadero':'Falso'}</h2><p>${q[2]}</p></div>`;calma();$('#s').textContent='Siguiente frase';$('#s').onclick=sig}})};
  pinta(`${top_('Último en pie')}<div class="mid"><h1>Último en pie</h1><ul><li>Una persona lee la frase y cuenta hasta tres.</li><li>Los demás responden a la vez con la mano.</li><li>Quien falla queda fuera. Si fallan todos, siguen todos.</li><li>Gana la última persona que quede.</li></ul></div><button class="p" id="s">Empezar</button>`,{...X,'#s':sig})}

function bomba(){
  const juega=()=>{const c=saca('bomba',BOMBA),f=Date.now()+(20+Math.random()*35)*1000;let prox=0;
    pinta(`${top_('La bomba')}<div class="mid cen"><div style="width:110px;margin:auto">${ICONOS.bomba}</div><div class="big">${c}</div><p>Di una y pasa el móvil. No vale repetir.</p></div>`,X);
    cada(100,()=>{const r=f-Date.now();if(r<=0){limpia();[180,120,80].forEach((x,i)=>setTimeout(()=>pita(x,.4,.3),i*150));navigator.vibrate?.([300,100,500]);
      pinta(`${top_('La bomba')}<div class="mid cen"><div style="width:120px;margin:auto">${ICONOS.bomba}</div><h1>¡Bum!</h1><p>Quien tiene el móvil pierde una vida. Llevad la cuenta con los dedos: con tres, fuera.</p></div>${ANOTA()}<button id="s">Otra bomba</button>`,{...X,'#an':()=>anota('bomba',bomba),'#s':juega},1);return}
      if(Date.now()>prox){pita(500,.03,.08);prox=Date.now()+(r<8000?300:r<18000?600:1000)}})};
  pinta(`${top_('La bomba')}<div class="mid"><h1>La bomba</h1><ul><li>Poneos en círculo, o en el orden de la cola.</li><li>Sale un tema: di algo que encaje y pasa el móvil.</li><li>La bomba explota sin avisar. Quien la tenga pierde una vida.</li></ul><p>Subid el volumen para oír el tictac.</p></div><button class="p" id="s">Encender la mecha</button>`,{...X,'#s':juega})}

// ---- Duelo en directo: cada móvil calcula por qué pregunta va con la hora del servidor, sin que nadie dirija
const SEG=20,PASO=26;let off=0,rtt=1e9,duN=0;
async function dapi(b){
  for(let i=0;;i++){try{const a=Date.now(),j=await red.pide('d',G.c,b&&{...b,v:3}),z=Date.now();if(z-a<=rtt+50){rtt=z-a;off=j.ahora-(a+z)/2}return j}
    catch(e){if(i>4||(e.st&&e.st<429))throw e;await new Promise(o=>setTimeout(o,300+Math.random()*600*(i+1)))}}}
// Palabra prohibida: 12 segundos para prepararse y 60 de juego por equipo
const PRE=12,PT=72,turnos=s=>{const o=s.q[0][1].split(',').map(Number);return{o,N:o.length*(o.length==2?3:2)}},dura=s=>s.q[0][0]=='Tabú'?turnos(s).N*PT+6:s.q.length*PASO;
const tablaS=P=>EQ.map((n,i)=>{const j=P.filter(x=>x.eq==i+1);return j.length&&{n,j:j.map(x=>x.n),p:j.reduce((a,x)=>a+x.p,0)}}).filter(Boolean).sort((a,b)=>b.p-a.p);
const LIBRE='Por libre',EQD=[LIBRE,...EQ];
function tabla(P){const T=EQ.map((n,i)=>{const j=P.filter(x=>x.eq==i+1);return j.length&&{n,j:j.map(x=>x.n),p:Math.round(j.reduce((a,x)=>a+x.p,0)/j.length)}}).filter(Boolean);
  return[...T,...P.filter(x=>!x.eq).map(x=>({n:x.n,j:[x.n],p:x.p}))].sort((a,b)=>b.p-a.p)}
// Clasificación con barras, distancia a la cabeza y cambios de puesto
const barras=(l,yo,ant={})=>{const m=Math.max(1,l[0]?.p||0);return l.map((e,i)=>{const d=e.n in ant?ant[e.n]-i:0;return`<div class="bf ${e.j.includes(yo)?'yo':''}"><div><span>${i+1}. ${esc(e.n)}${d?` <small class="${d>0?'sube':'baja'}">${d>0?'▲':'▼'}${Math.abs(d)}</small>`:''}</span><span>${i&&l[0].p>e.p?`<small>a ${l[0].p-e.p}</small>&ensp;`:''}<b>${e.p}</b></span></div><div class="bb"><i style="width:${Math.round(e.p/m*100)}%"></i></div></div>`}).join('')};
const puestos=l=>Object.fromEntries(l.map((e,i)=>[e.n,i]));
function fraseEq(T,yo){const i=T.findIndex(e=>e.j.includes(yo));if(i<0||T.length<2)return'';const y=T[i];
  if(!i)return T[1].p==y.p?`Tu equipo va empatado con ${los(T[1].n)}.`:`Tu equipo va en cabeza, con ${puntos_(y.p-T[1].p)} de ventaja.`;
  return T[0].p==y.p?'Tu equipo va empatado en cabeza.':`Tu equipo va ${i+1}.º, a ${puntos_(T[0].p-y.p)} ${del_(T[0].n)}.`}
function frase(P,yo){const y=P.find(x=>x.n==yo);if(!y||P.length<2)return'';const o=P.filter(x=>x!=y).sort((a,b)=>b.p-a.p),mas=o.filter(x=>x.p>y.p),pos=mas.length+1;
  if(pos==1)return o[0].p==y.p?`Vas en cabeza, empatando con ${esc(o[0].n)}.`:`Vas en cabeza, con ${y.p-o[0].p} puntos de ventaja sobre ${esc(o[0].n)}.`;
  const x=mas[mas.length-1];return`Vas ${pos}.º de ${P.length}, a ${x.p-y.p} de ${esc(x.n)}.`}
// Confeti corto por encima de la pantalla: no bloquea ningún botón
function confeti(n=40,seg=1.3){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;$('#conf')?.remove();const cv=document.createElement('canvas');cv.id='conf';document.body.append(cv);
  const W=cv.width=innerWidth,H=cv.height=innerHeight,c=cv.getContext('2d'),t0=performance.now(),col=['#d3122f','#ffffff','#0b5bd3','#0a8a3a','#ff94d2','#ff9d5c'];
  const p=[...Array(n)].map((_,i)=>({x:W*(i%2?.05:.95),y:H*.65,vx:(i%2?1:-1)*(80+Math.random()*W*.9),vy:-(H*.5+Math.random()*H*.75),g:H*1.5,a:Math.random()*6,w:7+Math.random()*7,c:col[i%col.length]}));let u=t0;
  const f=t=>{const d=Math.min(.05,(t-u)/1000),e=(t-t0)/1000;u=t;if(e>seg||!cv.isConnected)return cv.remove();c.clearRect(0,0,W,H);c.globalAlpha=Math.min(1,(seg-e)*3);
    for(const q of p){q.vy+=q.g*d;q.vx*=1-d;q.x+=q.vx*d;q.y+=q.vy*d;q.a+=d*8;c.save();c.translate(q.x,q.y);c.rotate(q.a);c.fillStyle=q.c;c.fillRect(-q.w/2,-q.w/4,q.w,q.w/2);c.restore()}requestAnimationFrame(f)};requestAnimationFrame(f)}
const filas=(l,yo)=>l.map((e,i)=>`<div style="display:flex;justify-content:space-between;gap:12px;padding:5px 0;${e.j.includes(yo)?'font-weight:900;text-decoration:underline':''}"><span>${i+1}. ${esc(e.n)}</span><span>${e.p}</span></div>`).join('');
function duelo(tb){
  const my=++duN,k_=tb?'tabuvivo':'duelo',tit=JUEGOS[k_][0],R_=REGLAS[tb?'tabuvivo':'duelo'],vivo=()=>my==duN&&location.hash=='#'+k_,manda_=()=>!G.a?.por||G.a.por==yo||!G.j.includes(G.a.por);
  if(!G)return pinta(`${top_(tit)}<div class="mid"><h1>${tit}</h1>${lista_(R_)}<p>Para jugar con varios móviles hace falta un grupo.</p><p id="e" role="status"></p></div><button id="u">Unirme a un grupo</button><button class="p" id="s">Crear un grupo</button>`,{...X,'#s':creaGrupo,'#u':()=>location.hash='unirse'});
  if(!soy())return quienSoy(()=>duelo(tb));
  let yo=mem.get('yo'),eq=miEq()||1,viejo;
  const mal=e=>{if(vivo()){const p=$('#e');if(p)p.textContent=e?.st==400?'Hay una versión nueva. Cierra la página y vuelve a abrirla.':'No hay conexión ahora mismo. Vuelve a intentarlo.'}};
  // Se entra directamente en la sala con el nombre y el equipo de este móvil
  const entra=async()=>{limpia();MENU=null;eq=miEq()||1;pinta(`${top_(tit)}<div class="mid cen"><h1>Entrando…</h1><p id="e" role="status"></p></div>`,X);
    try{let d=await dapi({tipo:'entra',n:yo,eq,viejo});if(d.s.t0&&d.ahora>=+d.s.t0+(dura(d.s)-6)*1000)d=await dapi({tipo:'entra',n:yo,eq,viejo:d.s.id});if(vivo())d.s.t0?(mem.get('du')?.id==d.s.id&&mem.get('du').yo==yo?corre(d.s):enMarcha(d)):sala(d)}
    catch(e){if(vivo()){mal(e);if($('h1'))$('h1').textContent='No se ha podido entrar';$('.mid')?.insertAdjacentHTML('afterend','<button class="p" id="o">Reintentar</button>');if($('#o'))$('#o').onclick=entra}}};
  function enMarcha(d){limpia();MENU=null;const m=manda_();pinta(`${top_(tit)}<div class="mid"><h1>Ya están jugando</h1><p>Puedes entrar ahora y seguir desde donde van.</p><p id="e" role="status"></p></div><button class="p" id="s">Entrar ahora</button>${m?'<button id="nu">Dejarla y empezar otra</button>':''}`,
    {...X,'#s':()=>corre(d.s),'#nu':async b=>{if(!confirm('Se acaba la partida en todos los móviles. ¿Seguro?'))return;b.disabled=true;try{const n=await dapi({tipo:'entra',n:yo,eq,viejo:d.s.id});if(vivo())sala(n)}catch(e){b.disabled=false;mal(e)}}})}
  function sala(d){
    if(d.s?.t0)return corre(d.s);limpia();MENU={r:R_};const id=d.s.id;
    // Empieza quien abrió el juego; si ya no está, quien entró primero
    const jefe=P=>(P.find(x=>x.n==G.a?.por)||P[0])?.n,J=jefe(d.p),m=!J||J==yo,por=esc(J||'');
    pinta(`${top_(tit)}<h1>${tit}</h1><p>${m?'Cuando estéis todos, toca «Empezar».':`<b>Ya estás dentro.</b> Espera a que empiece ${por}.`}</p><div id="li"></div><p id="fa"></p>${m?'<button class="p" id="s">Empezar</button>':''}<p id="e" role="status"></p><div class="card"><b>Cómo se juega</b>${lista_(R_)}</div>
     <details><summary>Opciones</summary><div class="opc">${tb?'':edades()}<button id="ca">Cambiar de equipo</button>${m?'':'<button id="s">Empezar yo la partida</button>'}</div></details>`,
    {...X,'#ca':()=>mueve(yo,()=>{eq=miEq()||eq;entra()}),'#s':()=>{if(tb){const or=[1,2,3,4].filter(e=>Pl.some(x=>x.eq==e));return ya([...Array(15)].map(()=>['Tabú',baraja(or).join(','),IDIOMA,'-','-','-',0]))}
        const usa=[...Array(11)].map(()=>{const q=sacaQ(),o=baraja(q.slice(2));return[q[0],q[1],...o,o.indexOf(q[2])]});
        for(let i=0;i<4;i++){const q=saca('vf',VF);usa.push(['Verdadero o falso',q[0],'Verdadero','Falso','-','-',q[1]?0:1])}ya(baraja(usa))}});
    async function ya(q){const bs=[$('#s')];bs.forEach(b=>{b.disabled=true;b._ya=1});try{const d=await dapi({tipo:'empieza',id,q});if(vivo()&&d.s?.t0)corre(d.s)}catch(e){bs.forEach(b=>{b.disabled=false;b._ya=0});mal(e)}}
    ponEdades();let Pl=d.p,antes=99;const ve=P=>{if(jefe(P)!=J&&!$('#s')?._ya)return sala({...d,p:P});Pl=P;if(P.length>antes)pita(880,.1);antes=P.length;const T=EQ.map((n,i)=>({n,j:P.filter(x=>x.eq==i+1).map(x=>x.n)})).filter(t=>t.j.length),h=fichas(T);if($('#li')._h!=h){$('#li')._h=h;$('#li').innerHTML=h}
      const f=G.j.filter(n=>!P.some(x=>x.n==n));
      // En el tabú una persona describe y otra adivina; quien no tiene móvil también cuenta
      const solos=tb?T.filter(t=>new Set([...t.j,...G.j.filter(n=>EQ[G.e?.[n]-1]==t.n)]).size<2):[];
      $('#fa').textContent=solos.length?`En este juego hacen falta dos personas por equipo, y en ${y_(solos.map(t=>los(t.n)))} solo hay una. Cambiad los equipos o elegid otro juego.`:f.length?`Si tienen móvil, faltan por entrar: ${y_(f)}.`:'Ya estáis todos.';
      const b=$('#s'),no=T.length<2||solos.length;if(b&&!b._ya){b.disabled=no;if(m)b.textContent=T.length<2?'Falta otro equipo':solos.length?'Falta gente en un equipo':'Empezar'}};ve(d.p);
    let ocupado;cada(1200,async()=>{if(ocupado)return;ocupado=1;try{const d=await dapi();if(!vivo()||!$('#li')||!$('#fa'))return;if(d.s?.id==id&&d.s.t0)corre(d.s);else if(d.s?.id==id){ve(d.p);$('#e').textContent=''}else entra()}catch(e){mal(e)}finally{ocupado=0}})}
  // Empezar de cero abre una sala nueva; los demás móviles lo ven y entran solos
  const cero=s=>({b:[['Empezar de cero en todos los móviles',async()=>{viejo=s.id;await entra()},'Se acaba la partida en todos los móviles. ¿Seguro?']]});
  const otraSala=(d,s)=>{if(vivo()&&d.s&&d.s.id!=s.id&&!d.s.t0){pita(880,.12);entra();return 1}};
  function corre(s){
    if((s.q[0][0]=='Tabú')!=!!tb){viejo=s.id;return entra()}if(tb)return correTabu(s);limpia();MENU={r:REGLAS.duelo,...cero(s)};let ido;let M=mem.get('du');if(M?.id!=s.id||M.yo!=yo)M={id:s.id,yo,eq,p:0,ok:0,i:-1};eq=M.eq||eq;vigila();let visto='',ant={};const n=s.q.length;
    // El servidor adelanta el reloj (t0) cuando ya han respondido todos
    const reloj=d=>{if(d.s?.id==s.id&&d.s.t0)s.t0=Math.min(s.t0,d.s.t0);else if(!ido)ido=otraSala(d,s)};
    const punto=()=>dapi({tipo:'punto',id:s.id,n:yo,eq,p:M.p,ok:M.ok,i:M.i+1}).then(reloj).catch(()=>{});
    const rank=(ms,cb)=>setTimeout(async()=>{try{const d=await dapi();reloj(d);if(vivo()&&d.s?.id==s.id)cb(d.p)}catch{if($('#rk'))$('#rk').textContent='Sin conexión. Tus puntos se envían con la próxima respuesta.'}},ms+Math.random()*700);
    const paso=()=>{const el=(Date.now()+off-s.t0)/1000,i=Math.floor(el/PASO),r=el-i*PASO,f=el<0?'c':i>=n?'f':r<SEG?'q':'r',k=f+(f=='c'||f=='f'?'':i);
      if(f=='c'&&$('#cu'))$('#cu').textContent=Math.ceil(-el);
      if(f=='q'&&$('.bar div'))$('.bar div').style.transform=`scaleX(${Math.max(0,1-r/SEG)})`;
      if(k==visto)return;visto=k;
      if(f=='c')return pinta(`${top_(tit)}<div class="mid cen"><h1>¡Preparados!</h1><div class="big" id="cu" style="font-size:110px">${Math.ceil(-el)}</div><p>Juegas con ${los(EQ[eq-1])}.</p></div>`,X);
      if(f=='f'){limpia();if(M.i>=0)punto();return acaba()}
      const q=s.q[i],bien=q[6],ops=q.slice(2,6).filter(o=>o!='-'),cab=`${top_('',`${i+1} de ${n}<br>Tú: ${puntos_(M.p)}`)}`;
      if(f=='q'){/^(Verdadero|Cert) o fals/.test(q[0])?visto_('vf',q[1]):visto_('tri2',q[1]);pinta(`${cab}<div class="bar"><div></div></div><p>${esc(q[0])}</p><div class="mid"><div class="big" style="font-size:clamp(24px,7vw,34px)">${esc(q[1])}</div></div><div class="ops">${ops.map(o=>`<button data-o>${esc(o)}</button>`).join('')}</div><p id="e" role="status">&nbsp;</p>`,
        {...X,'[data-o]':(b,j)=>{const t=(Date.now()+off-s.t0)/1000-i*PASO;if(M.i>=i||t>SEG)return;const ok=j==bien,g=ok?80+Math.round(20*(1-t/SEG)):0;M={...M,i,sel:j,g,p:M.p+g,ok:M.ok+ok};mem.set('du',M);marca();punto()}});
        const marca=()=>{$$('[data-o]').forEach((o,x)=>{o.disabled=true;if(x==M.sel){o.style.background='var(--ink)';o.style.color='#fff'}});$('#e').textContent='Respuesta enviada. A esperar a los demás.'};if(M.i==i)marca();return}
      const mia=M.i==i,ac=mia&&M.sel==bien;if(ac)confeti(26,1);if(mia)pita(ac?1040:200,.2);else{M={...M,i,sel:-1,g:0};mem.set('du',M);punto()}
      pinta(`${cab}<div class="mid"><h1>${ac?`¡Bien! +${M.g}`:mia?'¡Fallo!':'¡Tiempo!'}</h1><p>La respuesta es</p><div class="big">${esc(ops[bien])}</div><div class="card" id="rk">Contando puntos…</div><p id="fr"></p></div>`,X);
      rank(1000,P=>{if(visto!=k||!$('#rk'))return;const T=tabla(P);$('#rk').innerHTML=barras(T.slice(0,5),yo,ant);$('#fr').innerHTML=`<b>${fraseEq(T,yo)}</b>`;ant=puestos(T)})};
    let oc;cada(1200,async()=>{if(oc||visto[0]!='q')return;oc=1;try{const v=visto,d=await dapi();reloj(d);if(v==visto&&$('#e')&&d.s?.id==s.id){const i=+v.slice(1);$('#e').textContent=`${M.i==i?'Respuesta enviada. ':''}Han respondido ${d.p.filter(x=>x.i>i).length} de ${d.p.length}.`}}catch{}finally{oc=0}});cada(150,paso);paso()}
  // Palabra prohibida: un equipo juega y los demás ven la carta en su móvil para vigilar
  function correTabu(s){
    limpia();MENU={r:REGLAS.tabuvivo,...cero(s)};let ido;const{o,N}=turnos(s),len=s.q[0][2]=='ca'?'ca':'es';let mazo=baraja(TABU,azar(s.id));if(len!=IDIOMA)tabuEn(len).then(t=>{mazo=baraja(t,azar(s.id));visto='';act()}).catch(()=>{});let M=mem.get('du');if(M?.id!=s.id||M.yo!=yo)M={id:s.id,yo,eq,p:0,t:-1,n:0};eq=M.eq||eq;vigila();mem.set('du',M);
    let P=[],visto='',env,suc,oc,nv=-1;const T=k=>o[k%o.length],carta=(k,n)=>mazo[(k*11+n)%mazo.length],lee=d=>{if(vivo()&&d.s?.id==s.id){P=d.p;act()}else if(!ido)ido=otraSala(d,s)};let act=()=>{};
    const quien=k=>P.find(x=>x.eq==T(k)&&x.i==k+1);
    async function manda(k){mem.set('du',M);if(env){suc=1;return}env=1;do{suc=0;try{lee(await dapi({tipo:'punto',id:s.id,n:yo,eq,p:M.p,ok:Math.min(99,M.n),i:k+1}))}catch{}}while(suc);env=0}
    const pide=k=>{const q=quien(k);if(q&&q.n!=yo)return;M.t=k;M.n=0;M.p0=M.p;manda(k)};
    const dibuja=(c,q)=>`<div class="big">${c[0]}</div><div class="card"><b>${q}</b><h2 style="line-height:1.35;font-size:24px">${c.slice(1).join('<br>')}</h2></div>`;
    const tab=()=>{const l=tablaS(P);return l.length?barras(l,yo):''};
    const paso=()=>{const el=(Date.now()+off-s.t0)/1000,k=Math.floor(el/PT),r=el-k*PT,f=el<0?'c':k>=N?'f':r<PRE?'a':'q',v=f+k,E=f=='c'?T(0):T(k),mio=E==eq;
      if($('#cu'))$('#cu').textContent=Math.ceil(f=='c'?-el:PRE-r);if(f=='q'&&$('.bar div'))$('.bar div').style.transform=`scaleX(${Math.max(0,(PT-r)/60)})`;
      if(f=='q'){const q=Math.ceil(PT-r);if(q!=nv){nv=q;if(q<=5&&q>0)pita(660,.04)}}
      // Han tocado dos a la vez: describe el primero de la lista, que es la misma en todos los móviles
      if(k>=0&&M.t==k&&k<N&&P.some(x=>x.n==yo&&x.i==k+1)&&quien(k).n!=yo){M.t=-1;M.n=0;M.p=M.p0||0;manda(k);pita(300,.2)}
      const clave=v+(M.t==k);if(clave==visto)return;const nuevo=visto.slice(0,v.length)!=v;visto=clave;act=()=>{};
      if(f=='f'){limpia();if(M.t>=0)manda(N-1);return acaba()}
      if(f=='c')return pinta(`${top_(tit)}<div class="mid cen"><h1>¡Preparados!</h1><p>Orden: ${o.map(e=>EQ[e-1]).join(', ')}. ${N/o.length} turnos por equipo.</p><div class="big" id="cu" style="font-size:90px"></div></div>`,X);
      const cab=top_('',`Turno ${k+1} de ${N}`);
      if(f=='a'){if(nuevo)pita(mio?990:440,.25);
        pinta(`${cab}<div class="mid cen"><h1>${mio?'¡Os toca!':`Turno de ${EQ[E-1]}`}</h1><p>${M.t==k?'Describes tú. Que tu equipo no vea la pantalla.':mio?'Una persona describe con su móvil. El resto adivina.':'Os saldrá la carta: vigilad que no digan lo prohibido.'}</p><div class="big" id="cu" style="font-size:80px"></div><div class="card" id="rk"></div></div>${mio&&M.t!=k?'<button class="p" id="yo">Describo yo</button>':''}`,{...X,'#yo':()=>pide(k)});
        act=()=>{if($('#rk'))$('#rk').innerHTML=tab()||'Todo a cero.';const q=quien(k),b=$('#yo');if(b&&q&&q.n!=yo){b.disabled=true;b.textContent=`Describe ${q.n}`}};return act()}
      if(M.t==k){const va=()=>{$('#c').innerHTML=dibuja(carta(k,M.n),'Prohibido decir');$('#n').textContent=`${EQ[E-1]}: ${tablaS(P.map(x=>x.n==yo?{...x,p:M.p}:x)).find(t=>t.n==EQ[E-1])?.p??M.p}`};
        pinta(`${top_('','<span id="n"></span>')}<div class="bar"><div></div></div><div class="mid cen" id="c"></div><div class="row"><button id="no">Pasar</button><button class="p" id="si">¡Acierto!</button></div>`,{...X,'#si':()=>{M.p++;M.n++;pita(1040,.1);manda(k);va()},'#no':()=>{M.n++;manda(k);va()}});return va()}
      let an;pinta(`${cab}<div class="bar"><div></div></div><h2 class="cen">${mio?'¡Adivinad!':`Juega ${EQ[E-1]}`}</h2><div class="mid cen" id="c"></div><div class="card" id="rk"></div>${mio?'<button class="p" id="yo">Describo yo</button>':''}`,{...X,'#yo':()=>pide(k)});
      act=()=>{if(!$('#rk'))return;const q=quien(k);$('#rk').innerHTML=tab();if($('#yo'))$('#yo').hidden=!!q;if(q&&an!=null&&q.p>an)pita(880,.08);an=q?.p;
        $('#c').innerHTML=mio?(q?`<div class="big">Describe ${esc(q.n)}</div><p>No miréis los móviles de los otros equipos.</p>`:'<p>¿Quién describe?</p>'):q?dibuja(carta(k,q.ok),'No pueden decir'):'<p>Están eligiendo quién describe.</p>'};act()};
    cada(1000,async()=>{if(oc||env)return;oc=1;try{lee(await dapi())}catch{}finally{oc=0}});cada(150,paso);paso()}
  function acaba(){let fies;MENU=null;const id=mem.get('du')?.id;
    pinta(`${top_(tit)}<div class="mid"><h1 id="g">Contando puntos…</h1><h2>Clasificación</h2><div class="card" id="rk"></div><div id="ind"></div></div><button class="p" id="s">Jugar otra vez</button><button id="ot">Elegir otro juego</button><button id="mk">Ver el marcador</button>`,{...X,'#mk':()=>{guarda();location.hash='marcador'},'#ot':()=>{guarda();location.hash='elige'},'#s':()=>{guarda();viejo=id;entra()}});let UT,gu;const guarda=()=>{if(gu||!UT)return;gu=1;apunta(tb?'tabu':'duelo',UT.slice(0,20).map(e=>({n:e.n,j:e.j,p:Math.min(999,tb?e.p:Math.round(e.p/2))})),{},id)};
    const mira=(ult)=>setTimeout(async()=>{try{const d=await dapi();if(!vivo()||!$('#rk')||!$('#g'))return;if(d.s?.id!=id){guarda();return entra()}const T=UT=(tb?tablaS:tabla)(d.p),m=T[0]?.p||0,g=T.filter(e=>e.p==m);
        $('#g').textContent=m?(g.length>1?'¡Empate!':`¡Gana ${g[0].n}!`):'Nadie ha puntuado';$('#rk').innerHTML=(g.length==1&&T[1]?`<p><b>Por ${puntos_(m-T[1].p)} de diferencia con ${esc(T[1].n)}.</b></p>`:'')+barras(T,yo);if(m&&!fies){fies=1;confeti(110,2.4);[660,880,1100].forEach((f,x)=>setTimeout(()=>vivo()&&pita(f,.18),x*170))}
        if(!tb&&d.p.some(x=>x.eq))$('#ind').innerHTML=`<h2>Por persona</h2><p>${frase(d.p,yo).replace('Vas','Has quedado')}</p><div class="card">${barras(d.p.map(x=>({n:x.n,j:[x.n],p:x.p})).sort((a,b)=>b.p-a.p),yo)}</div>`;
        if(ult)guarda();mira(1)}catch{if($('#g'))$('#g').textContent='Sin conexión'}},ult?2000:1500+Math.random()*800);mira(0)}
  entra()}

// Impostor: el código (3 letras + jugadores + impostores) decide el reparto, así que cada móvil lo calcula solo, sin servidor
function azar(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const lee=c=>{const m=/^([A-Z]{3})(\d\d)(\d)$/.exec((c||'').toUpperCase().trim());if(!m)return null;const n=+m[2],i=+m[3];return n>=3&&n<=20&&i>=1&&i<n/2?{c:m[0],n,i}:null};
function reparto(p,r){const pal=baraja(PALABRAS,azar(p.c))[(r-1)%PALABRAS.length],o=baraja([...Array(p.n)].map((_,i)=>i+1),azar(p.c+'-'+r));const imp=o.slice(0,p.i).sort((a,b)=>a-b);return{pal,imp,empieza:1+Math.floor(azar(p.c+'e'+r)()*p.n)}}
function impostor(cod){
  const dado=lee(cod);if(dado)return numero(dado);
  const S={im:G&&G.j.length<8?1:2};let n=G?Math.min(20,Math.max(3,G.j.length)):14;
  pinta(`${top_('El impostor')}<h1>El impostor</h1><p>Todos reciben la misma palabra, menos los impostores, que solo ven una pista. Por turnos, cada uno dice una palabra relacionada. Después, votad quién miente.</p>
  ${mem.get('p-pasa')?'<button id="se">Seguir la partida con un solo móvil</button>':''}<b>Jugadores</b><div class="row" style="align-items:center"><button id="me" aria-label="Quitar un jugador">−</button><div class="big cen" id="n">${n}</div><button id="ma" aria-label="Añadir un jugador">+</button></div>
  <b>Impostores</b>${seg('im',[1,2,3],S.im)}
  <button class="p" id="a">Cada uno con su móvil</button><button id="b">Pasando un solo móvil</button>
  <b style="margin-top:10px">¿Ya tenéis código?</b><input id="k" maxlength="6" placeholder="ABC142" aria-label="Código de la partida" autocomplete="off" autocapitalize="characters"><p id="e" role="status"></p><button id="u">Entrar</button>`,
  {...X,'#se':()=>{const v=mem.get('p-pasa');pasa(v.p,v.j,v.r)},'#me':()=>$('#n').textContent=n=Math.max(3,n-1),'#ma':()=>$('#n').textContent=n=Math.min(20,n+1),
   '#a':()=>{const p=nuevo();if(p)location.hash='impostor/'+p.c},'#b':()=>{const p=nuevo();if(p)pasa(p,1,1)},
   '#u':()=>{const p=lee($('#k').value);p?location.hash='impostor/'+p.c:$('#e').textContent='Ese código no es válido. Son tres letras y tres números.'}});segs(S);
  function nuevo(){const L='ABCDEFGHJKLMNPRSTUVXYZ';return lee([1,2,3].map(()=>L[Math.floor(Math.random()*L.length)]).join('')+String(n).padStart(2,'0')+Math.min(S.im,Math.ceil(n/2)-1))}}
function numero(p){
  pinta(`${top_('El impostor')}<p>Código de la partida</p><h1>${p.c}</h1><button id="sh">Invitar al grupo</button><p>${p.n} jugadores, ${p.i} ${p.i==1?'impostor':'impostores'}. Numeraos en voz alta del 1 al ${p.n} y toca el tuyo.</p>
  <div class="nums">${[...Array(p.n)].map((_,i)=>`<button data-n>${i+1}</button>`).join('')}</div>`,{...X,'#sh':e=>comparte(location.href,`Partida de El impostor: ${p.c}`,e),'[data-n]':(e,i)=>ronda(p,i+1,+(mem.get('r-'+p.c)||1))})}
const papel=(p,r,j)=>{const d=reparto(p,r);return d.imp.includes(j)?`<div class="big">Eres impostor</div><p>Pista: ${d.pal[1].toLowerCase()}</p>`:`<p>La palabra es</p><div class="big">${d.pal[0]}</div>`};
const tapa='<div class="big">Que nadie mire</div><p>Toca el botón para ver tu papel.</p>';
const fin_=(p,r)=>{const d=reparto(p,r);return`<p>La palabra era</p><div class="big">${d.pal[0]}</div><p>${d.imp.length==1?'Impostor: jugador':'Impostores: jugadores'} ${d.imp.join(d.imp.length==2?' y ':', ')}</p>`};
function ronda(p,j,r){mem.set('r-'+p.c,r);let v=0;const d=reparto(p,r);
  pinta(`${top_('',`${p.c}, jugador ${j}`)}<h2>Ronda ${r}</h2><p>Comprobad que todos estáis en la misma ronda.</p><div class="mid"><div class="card cen" id="c">${tapa}</div><button class="p" id="v">Ver mi papel</button><p>Empieza a hablar el jugador <b>${d.empieza}</b>.</p></div>
  <button id="f">Ya hemos votado: ver quién era</button><div class="row"><button id="a" ${r<2?'disabled style="opacity:.5"':''}>← Ronda</button><button id="s">Ronda →</button></div>`,
  {...X,'#v':()=>{v=!v;$('#c').innerHTML=v?papel(p,r,j):tapa;$('#v').textContent=v?'Ocultar':'Ver mi papel'},'#f':()=>{if(confirm('¿Habéis votado ya? Se verán la palabra y los impostores.')){$('#c').innerHTML=fin_(p,r);$('#v').hidden=true}},'#a':()=>ronda(p,j,r-1),'#s':()=>ronda(p,j,r+1)})}
function pasa(p,j,r){mem.set('p-pasa',{p,j,r});
  if(j>p.n){const d=reparto(p,r);return pinta(`${top_('El impostor')}<div class="mid"><h1>¡A hablar!</h1><p>Empieza el jugador <b>${d.empieza}</b>. Una palabra cada uno. Después, votad.</p><div class="card cen" id="c" hidden></div></div><button class="p" id="f">Ver quién era</button>${ANOTA()}<button id="s">Otra ronda</button>`,{...X,'#an':()=>anota('impostor',()=>pasa(p,1,r+1)),'#f':()=>{$('#c').hidden=false;$('#c').innerHTML=fin_(p,r);$('#f').hidden=true},'#s':()=>pasa(p,1,r+1)})}
  let v=0;pinta(`${top_('',`${j} de ${p.n}`)}<div class="mid"><h1>Jugador ${j}</h1><div class="card cen" id="c">${tapa}</div></div><button class="p" id="v">Ver mi papel</button>`,{...X,'#v':()=>{if(v)return pasa(p,j+1,r);v=1;calma(900);$('#c').innerHTML=papel(p,r,j);$('#v').textContent=j<p.n?'Ocultar y pasar el móvil':'Ocultar y empezar'}})}

function ruta(){limpia();MENU=null;$('dialog')?.remove();const[k,a]=location.hash.slice(1).split('/'),j=JUEGOS[k];
  if(!j&&location.hash)history.replaceState(null,'',location.pathname);
  if(guardia!=location.hash)guardia=0;const v=location.hash.slice(1),con=pase==v;pase=0;
  // A un juego de varios móviles se llega eligiéndolo o si el grupo está jugando, no con «Atrás»
  if(j&&G&&v in VIVOS&&!con){despierta();pinta(`${top_(VIVOS[v][0])}<div class="mid cen"><h1>Entrando…</h1></div>`,X);
    return void trae().then(async()=>G.a?.k==v&&await viva(v)).catch(()=>1).then(ok=>{if(location.hash.slice(1)!=v||pase)return;if(ok)j[2](a);else{history.replaceState(null,'',location.pathname);inicio()}})}
  if(j){despierta();j[2](a)}else inicio()}
addEventListener('hashchange',ruta);ruta();envia();if(G)trae().catch(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
