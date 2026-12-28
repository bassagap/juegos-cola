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
const top_=(t,d='')=>`<div class="top"><button id="x">${MENU?"Surt":"← Enrere"}</button><span>${d||t}</span>${MENU?'<button id="mn">Menú</button>':''}</div>`;
const lista_=l=>`<ul>${l.map(x=>`<li>${x}</li>`).join('')}</ul>`;
function abreMenu(){const d=document.createElement('dialog');d.className='menu';const b=MENU.b||[];
  d.innerHTML=`<h2>Com es juga</h2>${lista_(MENU.r)}<button class="p" data-c>Continua jugant</button>${b.map(x=>`<button data-a>${x[0]}</button>`).join('')}<button data-f>Surt de la partida</button>`;
  document.body.append(d);const c=()=>{d.close();d.remove()};d.oncancel=()=>setTimeout(()=>d.remove());
  d.querySelector('[data-c]').onclick=c;d.querySelector('[data-f]').onclick=()=>{c();location.hash=''};
  d.querySelectorAll('[data-a]').forEach((e,i)=>e.onclick=()=>{if(!b[i][2]||confirm(b[i][2])){c();b[i][1]()}});d.showModal()}
document.addEventListener('click',e=>{if(e.target.closest?.('#mn')&&MENU)abreMenu()});
const REGLAS={
 trivial:["El torn va rotant: respon un equip cada vegada.","Qui té el mòbil llegeix en veu alta la pregunta i les opcions.","Hi ha 30 segons. Cada encert val un punt.","En acabar, el mòbil passa a l'equip següent."],
 dibuja:["Juga un equip cada vegada. Una persona agafa el mòbil i veu la paraula secreta.","Toca «Dibuixa» i dibuixa, sense lletres ni números. El seu equip ho diu en veu alta.","Si ho encerten, surt una altra paraula. Hi ha 60 segons i cada encert val un punt.","En acabar, el mòbil passa a l'equip següent."],
 tabu:["Juga un equip cada vegada. Una persona agafa el mòbil i descriu la paraula al seu equip.","No pot dir la paraula ni les prohibides. Algú d'un altre equip mira i vigila.","Surten paraules durant 60 segons i cada encert val un punt.","En acabar, el mòbil passa a l'equip següent."],
 mix:["Cada ronda porta una prova diferent i la fan tots els equips, un darrere l'altre.","La pantalla diu sempre quin equip juga i qui agafa el mòbil.","En acabar cada torn, el mòbil passa a l'equip següent."],
 duelo:["Responeu tots alhora, cadascú amb el seu mòbil. No hi ha torns.","Són 15 preguntes de 20 segons. Encertar val 80 punts i la rapidesa en suma fins a 20 més.","Quan heu respost tots, surt la següent.","Cada equip puntua amb la mitjana dels seus."],
 tabuvivo:["Juga un equip cada vegada, durant 60 segons. L'ordre se sorteja.","Una persona de l'equip toca «Descric jo» i descriu la paraula sense dir les prohibides.","Els altres equips veuen la carta al seu mòbil i vigilen."],
 mixvivo:["Un mòbil per equip. La pantalla diu a cada prova qui juga.","A les preguntes responeu tots alhora. A la paraula prohibida i la mímica va un equip darrere l'altre.","Al dibuix, un equip dibuixa i els altres escriuen què és.","A les cançons, un equip taral·leja i els altres premen el botó per respondre."],
 dibujavivo:["Un mòbil per equip. L'ordre dels equips se sorteja.","Un equip dibuixa paraules secretes durant 60 segons i els altres escriuen què són.","Cada paraula és per a qui l'encerta primer. Qui dibuixa també puntua."]};
const X={'#x':()=>location.hash=''};
const JUEGOS={
 duelo:["Preguntes alhora","Un mòbil per persona, uns 5 minuts",()=>duelo()],
 tabuvivo:["Paraula prohibida","Un mòbil per persona, uns 8 minuts",()=>duelo('tabu')],
 mix:["La gran barreja","Dibuix, mímica, preguntes i cançons, per equips",a=>a=='vivo'?mezclaViva():prepara('mix')],
 trivial:["Preguntes","Per equips, contra rellotge",()=>prepara('trivial')],
 dibuja:["Dibuixa-ho","Dibuixa amb el dit i que ho endevinin",a=>a=='vivo'?mezclaViva('dibuja'):prepara('dibuja')],
 parejas:["Telepatia","Per parelles: digueu el mateix alhora",parejas],
 impostor:["L'impostor","Cadascú amb el seu mòbil, o passant-ne un",impostor],
 tabu:["Paraula prohibida","Descriu-ho sense dir les prohibides",()=>prepara('tabu')],
 pie:["L'últim dret","Cert o fals per a tot el grup",pie],
 bomba:['La bomba',"Digues una paraula i passa el mòbil",bomba],
 probable:["A qui li escau més?","A la de tres, assenyaleu",()=>cartas('probable',PROBABLE,"Llegiu la frase. A la de tres, assenyaleu tots alhora.",c=>`A qui li escau més ${c}?`)],
 nunca:["Jo mai no…","Cinc dits: qui es queda sense, perd",()=>cartas('nunca',NUNCA,"Comenceu amb cinc dits enlaire. Si ho has fet, n'abaixes un.",c=>`Jo mai ${c}.`)],
 prefieres:["Què prefereixes?","Dividiu el grup en dos bàndols",()=>cartas('prefieres',PREFIERES,"Un bàndol a cada costat. La minoria defensa la seva tria.",c=>`${c[0]}<br><span style="font-size:22px">o bé…</span><br>${c[1]}`)],
 grupo:["El vostre grup",'',grupo],
 unirse:["Unir-se",'',unirse],
 equipos:["Equips",'',()=>G?equipos():location.hash=''],
 elige:["Tria un joc",'',()=>G?eligeJuego():location.hash=''],
 uno:["Un sol mòbil",'',eligeJuego],
 marcador:['Marcador','',()=>G?(marcador(),refresca(marcador)):location.hash='']
};
const boton=(k,cl='')=>`<button data-k="${k}" class="${cl}" style="--c:var(--c-${k})"><i aria-hidden="true">${ICONOS[k]}</i><span><b>${JUEGOS[k][0]}</b><span>${JUEGOS[k][1]}</span></span></button>`;
// Los juegos con varios móviles se abren a la vez para todo el grupo
const VIVOS={duelo:["Preguntes alhora","Un mòbil per persona, uns 5 minuts",'duelo'],tabuvivo:["Paraula prohibida","Un mòbil per persona, uns 8 minuts",'tabu'],'mix/vivo':["La gran barreja","Un mòbil per equip, uns 10 minuts",'mix'],'dibuja/vivo':["Dibuixa-ho","Un mòbil per equip, uns 6 minuts",'dibuja']};
const botonV=k=>`<button data-v="${k}" style="--c:var(--c-${VIVOS[k][2]})"><i aria-hidden="true">${ICONOS[VIVOS[k][2]]}</i><span><b>${VIVOS[k][0]}</b><span>${VIVOS[k][1]}</span></span></button>`;
const miEq=()=>G?.e?.[mem.get('yo')]||0,soy=()=>{const y=mem.get('yo');return G?.j.includes(y)?y:null};
const los=n=>(n=="Piranyes"?"les ":"els ")+n,puntos_=n=>n+(n==1?" punt":" punts"),del_=n=>('de '+los(n)).replace(/^de els /,'dels '),y_=l=>l.join(', ').replace(/, ([^,]*)$/," i $1");
const organiza=()=>mem.get('org')==G?.c;
function inicio(){
  if(!G)return pinta(`<div class="cabecera"><h1>PartyCola</h1>${PORTADA}</div><p class="cen">Jocs per equips perquè la cua passi volant.</p>
   <button class="p" id="cr">Crea un grup</button><button id="un">Uneix-me a un grup</button><p id="e" role="status">${navigator.onLine?'':"Ara no hi ha cobertura. Podeu jugar amb un sol mòbil."}</p><button id="so">Juga amb un sol mòbil</button><p class="cen"><a href="privacidad.html">Privacitat</a></p>${OTRO_IDIOMA()}`,
   {'#idi':cambiaIdioma,'#cr':creaGrupo,'#un':()=>location.hash='unirse','#so':()=>location.hash='uno'});
  if(!soy())return quienSoy(inicio);
  const q=miEq(),con=G.j.filter(n=>n!=soy()&&G.e?.[n]==q);
  pinta(`<div class="top"><span style="text-align:left">Hola, ${esc(soy())}</span><span>Grup ${G.c}</span></div>
   <div class="mid"><h1>${q?`Vas amb ${los(EQ[q-1])}!`:"Ja ets al grup"}</h1><p>${con.length?`Al teu equip: ${y_(con.map(esc))}.`:"De moment no hi ha ningú més al teu equip."}</p><div id="viv"></div><p id="esp">${organiza()?"Quan triïs un joc, s'obrirà a tots els mòbils.":"Espera aquí. Quan algú triï un joc, s'obrirà sol al teu mòbil."}</p></div>
   <button class="${organiza()?'p':''}" id="ju">Tria un joc</button>
   <div class="row"><button id="gr">Convida algú</button><button id="eqs">Equips</button></div><div class="row"><button id="mr">Marcador</button><button id="ca">Canvia d'equip</button></div><button id="sal">Surt del grup</button>${OTRO_IDIOMA()}`,
   {'#idi':cambiaIdioma,'#ju':()=>location.hash='elige','#gr':()=>location.hash='grupo','#eqs':()=>location.hash='equipos','#mr':()=>location.hash='marcador','#ca':()=>mueve(soy(),inicio),
    '#sal':()=>{if(confirm(`Vols sortir del grup ${G.c}? Hi pots tornar amb el codi.`)){G=null;guardaG();mem.set('yo',null);inicio()}}});
  if(q)document.documentElement.style.setProperty('--bg',`var(--e${q})`);
  refresca(inicio)}
function eligeJuego(){
  const con=G&&location.hash!='#uno',unos=['trivial','dibuja','tabu','mix','parejas','impostor','pie','bomba','probable','nunca','prefieres'];
  pinta(`${top_(con?"Grup "+G.c:"Un sol mòbil")}<h1>A què juguem?</h1>
   ${con?`<p>S'obre alhora a tots els mòbils.</p><p id="e" role="status"></p><div class="g">${Object.keys(VIVOS).map(botonV).join('')}</div><details><summary>Més jocs, amb un sol mòbil</summary><div class="opc">`:''}<p>Es passa de mà en mà. Funciona sense cobertura.</p><div class="g">${unos.map(k=>boton(k)).join('')}</div>${con?'</div></details>':''}`,
   {...X,'[data-k]':b=>location.hash=b.dataset.k,'[data-v]':async b=>{const k=b.dataset.v;$('#e').textContent="S'està obrint a tots els mòbils…";
     try{await trae();const a=G.a?.k;if(a&&a!=k&&(await viva(a))?.s?.t0&&!confirm(`El teu grup està jugant a ${VIVOS[a][0]}. Ho deixeu tots i obriu ${VIVOS[k][0]}?`)){$('#e').textContent='';return}
      const j=await api(G.c,{tipo:'juego',k,por:soy()||''});await trae();mem.set('va',G.a?.t||0);irA(G.a?.k||k)}catch{if($('#e')){$('#e').textContent="No hi ha connexió. Prova amb un joc d'un sol mòbil.";scrollTo(0,0)}}}})}
// La partida de este juego que está abierta ahora mismo, si hay
async function viva(k){const d=k=='duelo'||k=='tabuvivo'?await dapi():await mzApi();
  return(d.p?d.p.length&&(!d.s?.t0||d.ahora<+d.s.t0+dura(d.s)*1000):d.s&&(d.e||[]).some(e=>e.d?.h&&d.ahora-e.d.h<20000)&&(!d.s.t0||!d.s.plan||d.ahora-d.s.t0<mzTotal(d.s.plan)*1000))?d:null}
// Entrar en un juego de varios móviles. Un juego no deja otro detrás en el historial
let pase;const irA=k=>{pase=k;const h=location.hash.slice(1);h&&h!='grupo'?location.replace('#'+k):location.hash=k};
// «Atrás» del teléfono en plena partida pregunta antes de salir
let guardia;const vigila=()=>{enPartida=1;if(history.state!='g'){history.pushState('g','');guardia=location.hash}};
addEventListener('popstate',()=>{if(!guardia||location.hash!=guardia||history.state=='g')return;
  if(enPartida&&!confirm("Vols sortir de la partida? El teu equip continua jugant."))return history.pushState('g','');guardia=0;location.hash=''});
// Vuelve a pintar la pantalla cuando cambia el grupo, y enseña la partida que haya en marcha
function refresca(vuelve){
  const firma=()=>JSON.stringify([[...G.j].sort(),G.h.length,G.j.map(n=>n+(G.e?.[n]||0)).sort()]),f0=firma(),c=G.c,h0=location.hash;let oc,ult='';
  const mira=async()=>{if(oc||document.hidden)return;oc=1;try{const k=G.a?.k;let h='';
      if(k&&$('#viv')){const d=await viva(k);
        if(d)h=`<button class="p aviso" id="ir">${d.s?.t0?"Estan jugant a":"Jugareu a"} ${VIVOS[k][0]}<small>Toca per entrar</small></button>`}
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
let mal_=0;const red_=x=>{mal_=x?mal_+1:0;const h=location.hash.slice(1),v=G&&mal_>2&&(!h||h in VIVOS||SINC.includes(h.split('/')[0]));let e=$('#sinred');if(v&&!e){e=document.createElement('p');e.id='sinred';e.className='mz-net';e.setAttribute('role','status');e.textContent="Sense connexió. Tornant-ho a provar…";document.body.append(e)}else if(!v)e?.remove()};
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
const GUARDADO=()=>G?`<p>Resultat desat al grup ${G.c}.</p>`:"<p>Per desar els resultats, creeu un grup des de la portada.</p>";
function grupo(cod){
  cod=(cod||'').toUpperCase();
  if(/^[A-HJ-NP-Z2-9]{6}$/.test(cod)&&G?.c!=cod){
    pinta(`${top_("Grup")}<div class="mid"><h1>Entrant…</h1><p id="e" role="status"></p></div>`,X);entrando=cod;
    return api(cod).then(d=>{if(G)mem.set('yo',null);G={c:cod,j:d.jugadores,h:d.partidas,e:d.eq||{},a:d.a,nube:1};guardaG();mem.set('va',0);if(location.hash.startsWith('#grupo'))soy()?location.hash='':quienSoy(()=>location.hash='')}).catch(e=>{const p=$('#e');if(p){$('h1').textContent="No s'hi ha pogut entrar";p.innerHTML=e.st==404?"Aquest grup no existeix. Revisa el codi.":"Sembla que no hi ha cobertura. Torna-ho a provar.";p.insertAdjacentHTML('afterend','<button class="p" id="o">'+(e.st==404?"Escriu un altre codi":"Torna-ho a provar")+'</button>');$('#o').onclick=()=>e.st==404?location.hash='grupo':grupo(cod)}}).finally(()=>entrando=0)}
  if(G){envia();return cod?location.hash='':casa()}
  return unirse()}
async function creaGrupo(b){const t=b.textContent;b.disabled=true;b.textContent="Creant…";try{const L='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',c=[...crypto.getRandomValues(new Uint8Array(6))].map(n=>L[n%32]).join('');await api(c,{tipo:'grupo'});G={c,j:[],h:[],e:{},nube:1};guardaG();mem.set('org',c);mem.set('yo',null);quienSoy(()=>location.hash=='#grupo'?casa():location.hash='grupo')}
  catch{b.disabled=false;b.textContent=t;$('#e').textContent="No s'ha pogut crear. Mira si tens cobertura."}}
function unirse(){
  pinta(`${top_("Unir-se")}<h1>Escriu el codi</h1><p>Són sis lletres i números. El trobaràs al mòbil de qui ha creat el grup. També pots escanejar el seu QR amb la càmera.</p>
  <input id="k" placeholder="ABC234" aria-label="Codi del grup" autocomplete="off" autocapitalize="characters"><p id="e" role="status"></p><button class="p" id="u">Entra</button>`,
  {...X,'#u':()=>{const v=$('#k').value,c=(/grupo\/(\w{6})/.exec(v)?.[1]||v.replace(/[^a-z0-9]/gi,'')).toUpperCase();/^[A-HJ-NP-Z2-9]{6}$/.test(c)?location.hash='grupo/'+c:$('#e').textContent=c.length==6?"Els codis no porten 0, 1, I ni O. Revisa'l.":"El codi té sis lletres o números."}});
  $('#k').onkeydown=e=>{if(e.key=='Enter')$('#u').click()}}
const limpiaN=v=>v.replace(/[^\p{L}\p{N}_ .'-]/gu,'').trim();
// El equipo con menos gente, para que nadie se quede sin equipo al entrar
const hueco=()=>{const n=Math.max(2,...Object.values(G.e||{})),c=i=>G.j.filter(x=>G.e?.[x]==i).length;return[...Array(n)].map((_,i)=>i+1).sort((a,b)=>c(a)-c(b)||a-b)[0]};
async function mete_(n){const e=hueco();await api(G.c,{tipo:'jugador',nombre:n,e});if(!G.j.includes(n))G.j.push(n);G.e={...G.e,[n]:e};guardaG()}
// Cada móvil dice de quién es. El equipo se asigna solo y se puede cambiar
function quienSoy(sig){limpia();
  const ya=n=>{mem.set('yo',n);sig()};
  pinta(`${top_("Grup "+G.c)}<h1>Com et dius?</h1><input id="nom" maxlength="16" placeholder="El teu nom" aria-label="El teu nom" autocomplete="off" style="text-transform:none"><p id="e" role="status"></p><button class="p" id="s">Entra</button>
   ${G.j.length?`<b>Ja ets a la llista? Toca el teu nom</b><div class="ops" style="grid-template-columns:1fr 1fr">${G.j.map(n=>`<button data-n>${esc(n)}</button>`).join('')}</div>`:''}<p>Qui tingui el codi del grup veu els noms i els resultats. S'esborren sols al cap de 90 dies.</p>`,
  {...X,'[data-n]':async(b,i)=>{const n=G.j[i];if(!confirm(`${n} ja és al grup. Ets tu? Si us dieu igual, toca Cancel·la i escriu el teu nom amb la inicial del cognom.`))return;if(!G.e?.[n])try{await mete_(n)}catch{}ya(n)},
   '#s':async b=>{const n=limpiaN($('#nom').value);if(!n)return $('#e').textContent="Escriu un nom amb lletres.";b.disabled=true;
     try{await trae();if(G.j.some(x=>llano(x)==llano(n))){b.disabled=false;return $('#e').textContent="Aquest nom ja hi és. Si ets tu, toca'l a la llista. Si no, afegeix-hi la inicial del cognom."}await mete_(n);ya(n)}catch{b.disabled=false;$('#e').textContent="No s'ha pogut desar. Mira si tens cobertura."}}});
  $('#nom').onkeydown=e=>{if(e.key=='Enter')$('#s').click()}}
const qr_=t=>{const q=qrcode(0,'M');q.addData(t);q.make();return q.createSvgTag({cellSize:4,margin:0,scalable:true})};
const ponEq=async(n,e)=>{const antes=G.e?.[n]||0;G.e={...G.e,[n]:e};try{await api(G.c,{tipo:'jugador',nombre:n,e});guardaG()}catch(x){G.e[n]=antes;throw x}};
// Que entren los demás
function casa(){limpia();if(!soy())return quienSoy(casa);const y=soy();
  pinta(`${top_("Grup "+G.c)}<h1>Que entrin els altres</h1><div class="card cen"><p>Escanejant això amb la càmera</p><div class="qr_">${qr_(enlace())}</div><p>o tocant «Uneix-me a un grup» i escrivint</p><div class="big cod">${G.c}</div></div>
  <div class="card"><b>${G.j.length==1?"De moment només hi ets tu":`Ja sou ${G.j.length}`}</b><p>${y_(G.j.map(n=>n==y?esc(n)+" (tu)":esc(n)))}</p></div><p id="e" role="status"></p>
  <button class="p" id="s" ${G.j.length<2?'disabled':''}>${G.j.length<2?"Esperant els altres":"Ja hi som tots"}</button>
  <button id="sh">Envia l'enllaç</button><button id="sm">Afegeix algú sense mòbil</button><div id="ad" hidden><input id="nom" maxlength="16" placeholder="Nom" aria-label="Nom" autocomplete="off" style="text-transform:none"><button class="p" id="mas">Afegeix</button></div>`,
  {...X,'#s':()=>location.hash='equipos','#sh':e=>comparte(enlace(),`Entra al nostre grup de jocs: ${G.c}`,e),'#sm':b=>{b.hidden=true;$('#ad').hidden=false;$('#nom').focus();$('#ad').scrollIntoView({block:'end'})},
   '#mas':async b=>{const n=limpiaN($('#nom').value),di=t=>{$('#e').textContent=t;$('#nom').placeholder=t};if(!n)return di("Escriu un nom");if(G.j.some(x=>llano(x)==llano(n))){$('#nom').value='';return di("Aquest nom ja hi és")}b.disabled=true;
     try{await mete_(n);casa();$('#e').textContent=`${n} va amb ${los(EQ[G.e[n]-1])}.`;$('#sm').textContent="Afegeix una altra persona sense mòbil"}catch{b.disabled=false;di("No hi ha connexió")}}});
  $('#nom').onkeydown=e=>{if(e.key=='Enter')$('#mas').click()};refresca(casa)}
const fichas=T=>`<div class="mz-t">${T.map(t=>`<div class="mz${EQ.indexOf(t.n)+1} eqp"><span><b>${t.n}</b><small>${t.j.map(n=>n==soy()?`${esc(n)} (tu)`:esc(n)).join(', ')}</small></span></div>`).join('')}</div>`;
function equipos(aviso=''){limpia();if(!soy())return quienSoy(equipos);const T=fijos(),sin=G.j.filter(n=>!G.e?.[n]),S={n:Math.min(4,Math.max(2,T.length))};
  pinta(`${top_("Grup "+G.c)}<h1>${T.length>1?"Aquests són els equips":"Els equips"}</h1><p id="e" role="status"><b>${aviso}</b></p>${fichas(T)}${sin.length?`<p>Sense equip: ${y_(sin.map(esc))}.</p>`:''}
   <button class="p" id="s" ${T.length<2?'disabled':''}>${T.length<2?"Falta un altre equip":"Ens agraden així"}</button><button id="ca">Canvia algú</button><button id="al">Barreja a l'atzar</button>
   ${G.j.length>2?`<b>Quants equips?</b>${seg('n',[2,3,4].filter(n=>n<=G.j.length),S.n)}`:''}`,
  {...X,'#s':()=>location.hash='elige','#al':()=>mezcla(),'#ca':()=>{limpia();pinta(`${top_("Equips")}<h1>A qui canviem?</h1><div class="ops">${G.j.map(n=>`<button data-n>${esc(n)}${G.e?.[n]?` <span class="mz-ch mz${G.e[n]}">${EQ[G.e[n]-1]}</span>`:" (sense equip)"}</button>`).join('')}</div>`,{'#x':()=>equipos(),'[data-n]':(b,i)=>mueve(G.j[i],equipos)})}});
  let oc;const mezcla=async()=>{if(oc)return;oc=1;$('#e').textContent="Barrejant…";const l=baraja(G.j).map((n,i)=>[n,i%S.n+1]);try{await Promise.all(l.map(([n,e])=>api(G.c,{tipo:'jugador',nombre:n,e})));G.e=Object.fromEntries(l);guardaG();equipos("Equips nous, repartits a l'atzar.")}catch{oc=0;if($('#e'))$('#e').textContent="No hi ha connexió. Torna-ho a provar."}};
  segs(S,()=>mezcla());refresca(equipos)}
function mueve(n,sig){limpia();const yo=n==soy(),q=G.e?.[n]||0;
  pinta(`${top_("Equips")}<h1>${yo?"Amb qui vols anar?":`Amb qui va ${esc(n)}?`}</h1><p id="e" role="status"></p><div class="mz-eq">${EQ.map((x,i)=>{const j=G.j.filter(m=>G.e?.[m]==i+1);return`<button data-e class="mz${i+1}"><b>${x}${i+1==q?" (ara)":''}</b>${y_(j.map(esc))||"Equip nou"}</button>`}).join('')}</div>${yo?'':`<div class="mid"></div><button id="qu">Treu ${esc(n)} del grup</button>`}`,
  {'#x':()=>sig(),'[data-e]':async(b,i)=>{$('#e').textContent="Canviant…";try{await ponEq(n,i+1);limpia();sig()}catch{if($('#e'))$('#e').textContent="No hi ha connexió. Torna-ho a provar."}},
   '#qu':async()=>{if(!confirm(`Vols treure ${n} del grup?`))return;try{await api(G.c,{tipo:'quitar',nombre:n});G.j=G.j.filter(x=>x!=n);guardaG();sig()}catch{$('#e').textContent="No hi ha connexió. Torna-ho a provar."}}})}
function marcador(){
  limpia();const v={},duo={},cat={},ve={};fijos().forEach(t=>ve[t.n]=0);G.j.forEach(n=>v[n]=0);
  const H=IDIOMA=='es'?G.h:G.h.map(p=>pasaP(IDIOMA,p));for(const p of H){const m=Math.max(...p.equipos.map(e=>e.p));
    for(const e of p.equipos){if(m>0&&e.p==m&&e.n in ve)ve[e.n]++;if(m>0&&e.p==m)e.j.forEach(n=>v[n]=(v[n]||0)+1)}
    if(p.juego=='parejas')for(const e of p.equipos)if(e.j.length>1){const k=[...e.j].sort().join(" i ");duo[k]=(duo[k]||0)+e.p}
    for(const k in p.cat||{}){cat[k]=cat[k]||[0,0];cat[k][0]+=p.cat[k][0];cat[k][1]+=p.cat[k][1]}}
  const r=Object.entries(v).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])),d=Object.entries(duo).sort((a,b)=>b[1]-a[1])[0],cs=Object.entries(cat).sort((a,b)=>b[1][0]/b[1][1]-a[1][0]/a[1][1]);
  const fila=(a,b)=>`<div style="display:flex;justify-content:space-between;gap:12px;padding:7px 0"><b>${a}</b><span>${b}</span></div>`;
  pinta(`${top_("Grup "+G.c)}<h1>Marcador</h1>${G.h.length?"<p>Partides guanyades avui i aquests dies.</p>":"<p><b>Encara no heu acabat cap partida.</b> El resultat sortirà aquí.</p>"}${Object.keys(JUEGOS).map(k=>[k,mem.get('p-'+k)]).filter(([,p])=>p?.pts&&p.T).map(([k,p])=>`<div class="card"><b>${JUEGOS[k][0]}, a mitges en aquest mòbil</b>${p.T.map((e,i)=>fila(e.n,puntos_(p.pts[i]))).join('')}</div>`).join('')}<div id="viv"></div>
  ${fijos().length>1?`<h2>Per equips</h2><div class="card">${Object.entries(ve).sort((a,b)=>b[1]-a[1]).map(([n,x])=>fila(n,x+(x==1?" victòria":" victòries"))+`<p style="font-size:16px">${fijos().find(t=>t.n==n).j.map(esc).join(', ')}</p>`).join('')}</div>`:''}
  <h2>Per persona</h2><div class="card">${r.length?r.map(([n,x])=>fila(esc(n),x+(x==1?" victòria":" victòries"))).join(''):"Encara no hi ha ningú al grup."}</div>
  ${G.h.length?`<h2>Estadístiques</h2><div class="card">${fila("Partides jugades",G.h.length)}${d&&d[1]?fila("La parella més compenetrada",`${esc(d[0])} (${d[1]})`):''}${cs.map(([k,x])=>fila(esc(k),`${x[0]} de ${x[1]} encerts`)).join('')}</div>
  <h2>Últimes partides</h2><div class="card">${[...H].sort((a,b)=>b.t-a.t).slice(0,8).map(p=>{const m=Math.max(...p.equipos.map(e=>e.p));return fila(JUEGOS[p.juego]?.[0]||'',m>0?p.equipos.filter(e=>e.p==m).map(e=>esc(e.n)).join(', '):"Sense punts")}).join('')}</div>`:''}
  <button class="p" id="ju">Tria un joc</button>`,{...X,'#ju':()=>location.hash='elige'})}
// Apunta quién ha ganado en los juegos sin equipos
const ANOTA=()=>G?.j.length?"<button id=\"an\">Apunta qui ha guanyat</button>":'';
function anota(k,sig){limpia();pinta(`${top_(JUEGOS[k][0])}<h1>Qui ha guanyat?</h1><p>Pots marcar més d'una persona.</p><div class="ops seg" style="grid-template-columns:1fr 1fr">${G.j.map(n=>`<button data-n aria-pressed="false">${esc(n)}</button>`).join('')}</div><div class="mid"></div><button class="p" id="s">Desa</button>`,
  {...X,'[data-n]':b=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!='true'),'#s':()=>{const g=G.j.filter((_,i)=>$$('[data-n]')[i].getAttribute('aria-pressed')=='true');if(!g.length)return sig();apunta(k,g.map(n=>({n,j:[n],p:1})));pinta(`${top_(JUEGOS[k][0])}<div class="mid"><h1>Desat</h1><p class="big">${g.map(esc).join(', ')}</p>${navigator.onLine?'':"<p>S'enviarà quan torni la cobertura.</p>"}</div><button class="p" id="s">Continua jugant</button>`,{...X,'#s':sig})}})}

async function comparte(url,text,b){
  if(navigator.share){try{await navigator.share({title:text,text,url})}catch{}return}
  try{await navigator.clipboard.writeText(url);b.textContent="Enllaç copiat"}catch{prompt("Copia l'enllaç:",url)}}
const seg=(id,l,v)=>`<div class="row seg" id="${id}">${l.map(x=>`<button data-v="${x}" aria-pressed="${x==v}">${x}</button>`).join('')}</div>`;
const segs=(S,fn)=>$$('.seg').forEach(s=>s.querySelectorAll('button').forEach(b=>b.onclick=()=>{S[s.id]=isNaN(b.dataset.v)?b.dataset.v:+b.dataset.v;s.querySelectorAll('button').forEach(o=>o.setAttribute('aria-pressed',o==b));fn&&fn()}));
function cuenta(s,cb){const b=$('.bar div'),f=Date.now()+s*1000;let u=s;return cada(100,()=>{const r=(f-Date.now())/1000;if(b)b.style.transform=`scaleX(${Math.max(0,r/s)})`;const q=Math.ceil(r);if(q<u){u=q;if(q<=5&&q>0)pita(660,.05)}if(r<=0){limpia();pita(200,.5);cb()}})}
function cartas(k,l,regla,f){const sig=()=>pinta(`${top_(JUEGOS[k][0])}<p>${regla}</p><div class="mid"><div class="big">${f(saca(k,l))}</div></div><button class="p" id="s">Següent</button>`,{...X,'#s':sig});sig()}

// ---- Juegos por equipos: preparar, turnos, pruebas y final
// Edades del grupo: deciden cuántas preguntas salen de cada generación, a partes iguales entre mayores y jóvenes
const edad=()=>mem.get('edad')||[20,67];let bolsa=[],bolsaE='';
function sacaQ(cat){const[a,b]=edad();if(bolsaE!=a+'-'+b){bolsaE=a+'-'+b;bolsa=[]}
  if(!bolsa.length){const p=b<14?{N:1}:{T:5,M:b<45?0:a>=45?6:3,J:a>35?0:b<=35?6:3,N:a<14?6:0};bolsa=baraja(Object.keys(p).flatMap(k=>Array(p[k]).fill(k)))}
  const g=bolsa.pop(),c=x=>!cat||cat=="Tot"||x[0]==cat;
  return[x=>c(x)&&x[6]==g,x=>c(x)&&(x[6]=='T'||x[6]=='N'),c].map(f=>TRIVIAL.some(f)&&f).filter(Boolean).slice(0,1).map(f=>saca('tri2',TRIVIAL,f))[0].slice(0,6)}
const visto_=(k,t)=>visto(k,{tri2:TRIVIAL,vf:VF,tabu:TABU,dibuja:DIBUJA,mimica:MIMICA,tararea:TARAREA}[k],t);
const ops_=(v)=>[...Array(85)].map((_,i)=>`<option ${i+6==v?'selected':''}>${i+6}</option>`).join('');
const edades=()=>`<b>Edats del grup</b><div class="row edad"><label>De <select id="ea">${ops_(edad()[0])}</select></label><label>a <select id="eb">${ops_(edad()[1])}</select></label></div><p>Les preguntes es reparteixen perquè ningú jugui amb avantatge.</p>`;
const ponEdades=()=>['#ea','#eb'].forEach(q=>{if($(q))$(q).onchange=()=>{const v=[+$('#ea').value,+$('#eb').value].sort((a,b)=>a-b);mem.set('edad',v);$('#ea').value=v[0];$('#eb').value=v[1]}});
const EQ=["Dracs","Còndors","Piranyes","Búfals"];
const TIPOS={trivial:"Preguntes",dibuja:"Dibuix",mimica:'Mímica',tabu:"Paraula prohibida",tararea:"Taral·leja",vf:"Cert o fals"};
const TXT={
 mix:"Cada ronda porta una prova diferent: preguntes, dibuix, mímica, paraules prohibides i cançons.",
 trivial:"Una persona llegeix la pregunta en veu alta i respon l'equip que té el torn.",
 dibuja:"Una persona dibuixa al mòbil i el seu equip endevina. Van sortint paraules durant 60 segons.",
 tabu:"Una persona descriu paraules al seu equip durant 60 segons, sense dir les prohibides."};
// Equipos fijos: los que el grupo ha elegido y guardado
const fijos=()=>G?EQ.map((n,i)=>({n,j:G.j.filter(x=>G.e?.[x]==i+1)})).filter(t=>t.j.length):[];
function reparte(n,pref){const T=[...Array(n)].map((_,i)=>({n:pref?pref+' '+(i+1):EQ[i],j:[]}));if(G)baraja(G.j).forEach((x,i)=>T[i%n].j.push(x));return T}
const listas=T=>T.map(t=>`<div><b>${t.n}</b>: ${t.j.map(esc).join(', ')}</div>`).join('');
function prepara(k){MENU=null;
  const S={eq:2,np:k=='tabu'?3:6,cat:"Tot"},cats=["Tot",...new Set(TRIVIAL.map(q=>q[0]))],hay=()=>G&&G.j.length>=S.eq*2;let T,azar=fijos().length<2;
  const viejo=mem.get('p-'+k);if(!azar)S.eq=fijos().length;
  const mezcla=()=>{if(!azar){T=fijos();$('#li').innerHTML=listas(T);$('#rb').hidden=false;$('#rb').textContent="Reparteix a l'atzar";return}T=hay()?reparte(S.eq):EQ.slice(0,S.eq).map(n=>({n,j:[]}));$('#li').innerHTML=hay()?listas(T):(G?`Per fer ${S.eq} equips a l'atzar calen ${S.eq*2} noms i en teniu ${G.j.length}. Afegiu-los al grup o repartiu-vos: `:"Repartiu-vos com vulgueu: ")+`decidiu qui sou ${T.map(e=>e.n).join(', ').replace(/, ([^,]*)$/," i $1")}.`;$('#rb').hidden=!hay();$('#rb').textContent="Torna a repartir"};
  pinta(`${top_(JUEGOS[k][0])}<h1>${JUEGOS[k][0]}</h1><p>${TXT[k]}</p>${viejo?"<button class=\"p\" id=\"se\">Continua la partida a mitges</button>":''}
  <div class="card" id="li"></div><div class="mid"></div><button class="${viejo?'':'p'}" id="s">${viejo?"Comença'n una altra":"Comença"}</button><details><summary>Canvia equips, rondes o temes</summary><div class="opc"><b>Equips</b>${seg('eq',[2,3,4],S.eq)}<button id="rb">Torna a repartir</button>
  <b>Rondes</b><p>Cada ronda, un torn per equip.</p>${seg('np',k=='tabu'?[2,3,4]:[3,6,9],S.np)}
  ${k=='trivial'||k=='mix'?edades():''}${k=='trivial'?`<b>Tema</b><div class="seg" id="cat" style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">${cats.map(c=>`<button data-v="${c}" aria-pressed="${c=="Tot"}">${c}</button>`).join('')}</div>`:''}
  </div></details>`,
  {...X,'#rb':()=>{azar=true;mezcla()},'#se':()=>{llegan(viejo.T);juega(viejo)},'#s':()=>(!viejo||confirm("Es perdrà la partida a mitges. En vols començar una altra?"))&&juega(nuevaP(k,T,S.np,S.cat))});ponEdades();let ult=S.eq;segs(S,()=>{if(S.eq!=ult){ult=S.eq;azar=true;mezcla()}});mezcla()}
const nuevaP=(k,T,np,cat)=>{T=baraja(T);return{k,T,np,cat,n:0,ini:1,pts:T.map(()=>0),st:{},ord:k=='mix'?baraja(Object.keys(TIPOS)):[k]}};
// Quien se ha unido al equipo con la partida empezada entra en los turnos siguientes
const llegan=T=>{const f=fijos();if(f.length>1&&T.every(e=>EQ.includes(e.n)))T.forEach(e=>f.find(x=>x.n==e.n)?.j.forEach(n=>{if(!T.some(o=>o.j.includes(n)))e.j.push(n)}))};
function juega(P){
  MENU={r:REGLAS[P.k],b:[["Comença de zero, amb els mateixos equips",()=>{limpia();juega(nuevaP(P.k,P.T,P.np,P.cat))},"Es perdran els punts d'aquesta partida. Vols començar de zero?"],["Canvia equips o rondes",()=>{limpia();prepara(P.k)}]]};
  const{k,T,ord}=P,tot=T.length*P.np;
  const marc=t=>`<div class="pts">${T.map((e,i)=>`<span class="${i==t?'on':''}">${e.n} ${P.pts[i]}</span>`).join('')}</div>`;
  const turno=()=>{limpia();if(P.n>=tot)return fin();if(P.ini)return empieza();mem.set('p-'+k,P);
    llegan(T);const t=P.n%T.length,r=Math.floor(P.n/T.length),tipo=ord[r%ord.length];
    if(tipo=='trivial')return pregunta(t);if(tipo=='vf')return verdad(t);if(tipo=='tabu')return rafaga(t,r);if(tipo=='dibuja')return dibujos(t,r);return prueba(t,r,tipo)};
  // Antes del primer turno: quién empieza, en qué orden y cómo se juega
  const empieza=()=>pinta(`${top_(JUEGOS[k][0])}<div class="mid"><p>Ho ha decidit el sorteig</p><h1>Comencen: ${T[0].n}</h1><p>${T[0].j.length?`<b>${esc(T[0].j[0])}</b> agafa el mòbil. `:''}Després ${T.length>2?'van':'va'} ${T.slice(1).map(e=>e.n).join(', ').replace(/, ([^,]*)$/," i $1")}.</p><div class="card"><b>Com es juga</b>${lista_(REGLAS[k])}</div></div><button class="p" id="s">Comença</button>`,{...X,'#s':()=>{delete P.ini;turno()}});
  const salva=()=>mem.set('p-'+k,{...P,n:P.n+1});
  const sigue=()=>{P.n++;turno()};
  const cab=t=>`${top_('',`Torn ${P.n+1} de ${tot}`)}${marc(t)}`;
  const quien=(t,r)=>T[t].j.length?esc(T[t].j[r%T[t].j.length]):"Una persona de l'equip";
  function pregunta(t){const q=sacaQ(P.cat),ops=baraja(q.slice(2));
    pinta(`${cab(t)}<div class="bar"><div></div></div><h2>Responen: ${T[t].n}</h2><p>${q[0]}</p><div class="mid"><div class="big" style="font-size:clamp(24px,7vw,34px)">${q[1]}</div></div>
      <div class="ops">${ops.map(o=>`<button data-o>${o}</button>`).join('')}</div><button class="p" id="s" hidden>Següent</button>`,{...X,'[data-o]':(e,i)=>res(i),'#s':sigue});
    const res=i=>{limpia();const ok=ops[i]==q[2],c=P.st[q[0]]=P.st[q[0]]||[0,0];c[1]++;if(ok){c[0]++;P.pts[t]++;pita(1040,.15)}else if(i>=0)pita(200,.3);
      $$('[data-o]').forEach((b,j)=>{b.disabled=true;if(ops[j]==q[2]){b.className='ok';b.textContent='✓ '+ops[j]}else if(j==i){b.className='no';b.textContent='✗ '+ops[j]}});
      calma();salva();$('.pts').outerHTML=marc(t);$('#s').hidden=false;$('#s').scrollIntoView({block:'end'})};
    cuenta(30,()=>res(-1))}
  function verdad(t){const q=saca('vf',VF);
    pinta(`${cab(t)}<span class="sello">Cert o fals</span><h2>Responen: ${T[t].n}</h2><div class="mid"><div class="big">${q[0]}</div><div id="r"></div></div><div class="row" id="vf"><button data-v>Cert</button><button data-v>Fals</button></div><button class="p" id="s" hidden>Següent</button>`,
    {...X,'#s':sigue,'[data-v]':(b,i)=>{const ok=(i==0)==!!q[1];if(ok){P.pts[t]++;pita(1040,.15)}else pita(200,.3);calma();salva();$('.pts').outerHTML=marc(t);$('#vf').hidden=true;$('#s').hidden=false;$('#r').innerHTML=`<div class="card"><h2>${ok?"Encert!":"Error!"} És ${q[1]?"cert":"fals"}</h2><p>${q[2]}</p></div>`}})}
  // Dibujo, mímica, tabú y tararea: una persona mira la carta y tiene 60 segundos
  function prueba(t,r,tipo){let c;
    const todos=tipo=='tararea',regla={mimica:"fa mímica. Sense parlar ni fer sorolls.",tabu:"descriu la paraula sense dir les prohibides.",tararea:"taral·leja la cançó sense dir la lletra. Endevinen tots els equips."}[tipo];
    const nueva=()=>{c=tipo=='mimica'?[saca('mimica',MIMICA)]:tipo=='tabu'?saca('tabu',TABU):saca('tararea',TARAREA)};
    const carta=()=>`<div class="big">${c[0]}</div>${tipo=='tararea'?`<p>${c[1]}</p>`:tipo=='tabu'?`<div class="card"><b>Prohibit dir</b><p>${c.slice(1).join(', ')}</p></div>`:''}`;
    pinta(`${cab(t)}<span class="sello">${TIPOS[tipo]}</span><div class="mid"><h1>Torn de ${T[t].n}</h1><p><b>${quien(t,r)}</b> agafa el mòbil i ${regla}</p><div id="c" class="cen"></div></div><button id="ot" hidden>Canvia la carta</button><button class="p" id="s">Mira la carta en secret</button>`,
    {...X,'#ot':()=>{nueva();$('#c').innerHTML=carta();$('#ot').hidden=true},'#s':()=>{nueva();$('#c').innerHTML=carta();$('#ot').hidden=false;calma();$('#s').textContent="Comença: 60 segons";$('#s').onclick=va}});
    function va(){
      pinta(`${top_('',`${TIPOS[tipo]}: ${T[t].n}`)}<div class="bar"><div></div></div><div class="mid cen">${carta()}</div><button class="p" id="s">Fet!</button>`,{...X,'#s':()=>fallo()});
      cuenta(60,fallo)}
    function fallo(){limpia();const gana=i=>{if(i>=0){P.pts[i]++;pita(1040,.15)}sigue()};
      pinta(`${cab(t)}<div class="mid cen"><p>La resposta era</p><div class="big">${c[0]}</div><h2>${todos?"Qui l'ha endevinada?":"L'han endevinada a temps?"}</h2></div><div class="ops">${todos?T.map(e=>`<button data-g>${e.n}</button>`).join(''):"<button class=\"ok\" data-g>Sí, un punt</button>"}<button id="na">${todos?"Ningú":'No'}</button></div>`,{...X,'[data-g]':(b,i)=>gana(todos?i:t),'#na':()=>gana(-1)})}}
  // Pictionary: palabras secretas seguidas durante 60 segundos. La palabra se tapa al empezar a dibujar
  function dibujos(t,r){let n=0,w;const col=['#111111','#d9001b','#0b5bd3','#0a8a3a','#ff9500'];
    pinta(`${cab(t)}<span class="sello">Dibuix</span><div class="mid"><h1>Torn de ${T[t].n}</h1><p><b>${quien(t,r)}</b> agafa el mòbil i dibuixa totes les paraules que pugui en 60 segons, sense lletres ni números. El seu equip endevina.</p><p>Quan toqueu «Dibuixa», la paraula s'amaga i ja podeu mirar tots.</p></div><button class="p" id="s">Comença: 60 segons</button>`,{...X,'#s':()=>{
      pinta(`${top_('','<span id="n"></span>')}<div class="bar"><div></div></div><div id="z" style="display:contents"></div>`,X);
      const otra=()=>{$('#n').textContent="Encerts: "+n;$('#z').innerHTML=`<div class="mid cen"><h1>Paraula següent</h1><p>Que només miri qui dibuixa.</p></div><button class="p" id="vp">Mira la paraula</button>`;$('#vp').onclick=ve;calma(300)};
      const ve=()=>{w=saca('dibuja',DIBUJA);$('#n').textContent="Encerts: "+n;$('#z').innerHTML=`<div class="mid cen"><p>Paraula secreta, només per a qui dibuixa</p><div class="big">${w}</div></div><div class="row"><button id="no">Una altra paraula</button><button class="p" id="di">Dibuixa</button></div>`;$('#no').onclick=ve;$('#di').onclick=lienzo;calma(350)};
      const lienzo=()=>{calma(350);$('#z').innerHTML=`<canvas class="lienzo" aria-label="Llenç per dibuixar"></canvas><div class="tinta">${col.map((x,i)=>`<button style="background:${x}" aria-pressed="${!i}" aria-label="${["Negre","Vermell","Blau","Verd","Taronja"][i]}"></button>`).join('')}</div><div class="row"><button id="bo">Esborra</button><button id="no">Passa</button></div><button class="p" id="si">Encert!</button>`;
        const cv=$('.lienzo'),d=devicePixelRatio||1;cv.width=cv.clientWidth*d;cv.height=cv.clientHeight*d;const ctx=cv.getContext('2d');ctx.scale(d,d);ctx.lineWidth=5;ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle=ctx.fillStyle=col[0];
        $$('.tinta button').forEach((b,i)=>b.onclick=()=>{ctx.strokeStyle=ctx.fillStyle=col[i];$$('.tinta button').forEach(o=>o.setAttribute('aria-pressed',o==b))});
        $('#bo').onclick=()=>ctx.clearRect(0,0,cv.width,cv.height);$('#no').onclick=otra;$('#si').onclick=()=>{n++;pita(1040,.1);confeti(16,.8);otra()};
        let id=null,p;const pos=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left-cv.clientLeft,e.clientY-b.top-cv.clientTop]};
        cv.onpointerdown=e=>{if(id!==null)return;id=e.pointerId;cv.setPointerCapture(id);p=pos(e);ctx.beginPath();ctx.arc(...p,2.5,0,7);ctx.fill()};
        cv.onpointermove=e=>{if(e.pointerId!==id)return;for(const x of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const q=pos(x);ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.stroke();p=q}};
        cv.onpointerup=cv.onpointercancel=e=>{if(e.pointerId===id)id=null}};
      ve();cuenta(60,()=>{P.pts[t]+=n;salva();pinta(`${cab(t)}<div class="mid cen"><h1>Temps!</h1><div class="big">${n} ${n==1?"encert":"encerts"}</div><p>L'última era «${w}».</p></div><button class="p" id="s">Equip següent</button>`,{...X,'#s':sigue});calma(1200)})}})}
  function rafaga(t,r){let n=0;
    pinta(`${cab(t)}<div class="mid"><h1>Torn de ${T[t].n}</h1><p><b>${quien(t,r)}</b> agafa el mòbil i descriu les paraules. Algú d'un altre equip mira la pantalla i vigila.</p></div><button class="p" id="s">Comença: 60 segons</button>`,{...X,'#s':()=>{
      const carta=()=>{const c=saca('tabu',TABU);$('#c').innerHTML=`<div class="big">${c[0]}</div><div class="card"><b>Prohibit dir</b><h2 style="line-height:1.4;font-size:24px">${c.slice(1).join('<br>')}</h2></div>`;$('#n').textContent="Encerts: "+n};
      pinta(`${top_('','<span id="n"></span>')}<div class="bar"><div></div></div><div class="mid cen" id="c"></div><div class="row"><button id="no">Passa</button><button class="p" id="si">Encert!</button></div>`,{...X,'#si':()=>{n++;pita(1040,.1);carta()},'#no':carta});carta();
      cuenta(60,()=>{P.pts[t]+=n;salva();pinta(`${cab(t)}<div class="mid cen"><h1>Temps!</h1><div class="big">${n} ${n==1?"encert":"encerts"}</div></div><button class="p" id="s">Equip següent</button>`,{...X,'#s':sigue});calma(1200)})}})}
  function fin(){MENU=null;mem.set('p-'+k,null);apunta(k,T.map((e,i)=>({n:e.n,j:e.j,p:P.pts[i]})),P.st);final(k,T,P.pts,()=>JUEGOS[k][2]())}
  turno()}
function final(k,T,pts,otra){const m=Math.max(...pts),g=T.filter((_,i)=>pts[i]==m);
  pinta(`${top_(JUEGOS[k][0])}<div class="mid"><h1>${g.length>1?"Empat!":`Guanyen: ${g[0].n}!`}</h1><div class="card">${T.map((e,i)=>[e,pts[i]]).sort((a,b)=>b[1]-a[1]).map(([e,p])=>`<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0"><span><b>${e.n}</b>${e.j.length?`<br>${e.j.map(esc).join(', ')}`:''}</span><b>${p}</b></div>`).join('')}</div>${GUARDADO()}</div><button class="p" id="s">Torna a jugar</button><button id="ot">Tria un altre joc</button>${G?"<button id=\"mk\">Mira el marcador</button>":''}`,{...X,'#s':otra,'#ot':()=>location.hash=G?'elige':'uno','#mk':()=>location.hash='marcador'})}

function parejas(){
  const viejo=mem.get('p-parejas');let n=G?Math.max(2,Math.floor(G.j.length/2)):7,T;const con=G&&G.j.length>=4;
  const mezcla=()=>{if(con){n=Math.floor(G.j.length/2);T=reparte(n,"Parella")}else T=[...Array(n)].map((_,i)=>({n:"Parella "+(i+1),j:[]}));$('#li').innerHTML=con?listas(T):`${n} parelles. Numereu-vos i recordeu el vostre número.`};
  pinta(`${top_("Telepatia")}<h1>Telepatia</h1><p>Juguen totes les parelles alhora. Es llegeix una pista i, a la de tres, cada parella diu la seva resposta en veu alta. Si coincideix, un punt. Són 8 pistes.</p>${viejo?"<button class=\"p\" id=\"se\">Continua la partida a mitges</button>":''}<div class="card" id="li"></div>
  ${con?"<button id=\"rb\">Canvia les parelles</button>":"<div class=\"row\"><button id=\"pm\">Una menys</button><button id=\"mm\">Una més</button></div>"}<div class="mid"></div><button class="${viejo?'':'p'}" id="s">${viejo?"Comença'n una altra":"Comença"}</button>`,
  {...X,'#se':()=>va(viejo.T,viejo.pts,viejo.r),'#rb':mezcla,'#pm':()=>{n=Math.max(2,n-1);mezcla()},'#mm':()=>{n=Math.min(10,n+1);mezcla()},'#s':()=>{va(T,T.map(()=>0),0)}});mezcla();
  function va(T,pts,r){
    const sig=()=>{if(r>=8){mem.set('p-parejas',null);apunta('parejas',T.map((e,i)=>({n:e.n,j:e.j,p:pts[i]})));return final('parejas',T,pts,parejas)}mem.set('p-parejas',{T,pts,r});r++;
      pinta(`${top_('',`Pista ${r} de 8`)}<div class="mid"><div class="big">${saca('telepatia',TELEPATIA)}</div><p>Penseu-ho sense parlar. Un, dos i tres: tots alhora!</p></div><b>Marqueu les parelles que han coincidit</b><div class="ops" style="grid-template-columns:1fr 1fr">${T.map((e,i)=>`<button data-t aria-pressed="false">${e.j.length?e.j.map(esc).join(" i "):e.n} <span>(${pts[i]})</span></button>`).join('')}</div><button class="p" id="s">Següent</button>`,
      {...X,'[data-t]':(b,i)=>{const on=b.getAttribute('aria-pressed')!='true';b.setAttribute('aria-pressed',on);b.className=on?'ok':'';pts[i]+=on?1:-1;b.querySelector('span').textContent=`(${pts[i]})`},'#s':sig})};sig()}}

function pie(){
  const sig=()=>{const q=saca('vf',VF);pinta(`${top_("L'últim dret")}<p>A la de tres: <b>mà enlaire</b> si és veritat, <b>mà al cap</b> si és fals.</p><div class="mid"><div class="big">${q[0]}</div><div id="r"></div></div>${ANOTA()}<button class="p" id="s">Mira la resposta</button>`,
    {...X,'#an':()=>anota('pie',pie),'#s':()=>{$('#r').innerHTML=`<div class="card"><h2>${q[1]?"Cert":"Fals"}</h2><p>${q[2]}</p></div>`;calma();$('#s').textContent="Frase següent";$('#s').onclick=sig}})};
  pinta(`${top_("L'últim dret")}<div class="mid"><h1>L'últim dret</h1><ul><li>Una persona llegeix la frase i compta fins a tres.</li><li>Els altres responen alhora amb la mà.</li><li>Qui falla queda fora. Si fallen tots, continuen tots.</li><li>Guanya l'última persona que quedi.</li></ul></div><button class="p" id="s">Comença</button>`,{...X,'#s':sig})}

function bomba(){
  const juega=()=>{const c=saca('bomba',BOMBA),f=Date.now()+(20+Math.random()*35)*1000;let prox=0;
    pinta(`${top_('La bomba')}<div class="mid cen"><div style="width:110px;margin:auto">${ICONOS.bomba}</div><div class="big">${c}</div><p>Digues-ne una i passa el mòbil. No s'hi val a repetir.</p></div>`,X);
    cada(100,()=>{const r=f-Date.now();if(r<=0){limpia();[180,120,80].forEach((x,i)=>setTimeout(()=>pita(x,.4,.3),i*150));navigator.vibrate?.([300,100,500]);
      pinta(`${top_('La bomba')}<div class="mid cen"><div style="width:120px;margin:auto">${ICONOS.bomba}</div><h1>Bum!</h1><p>Qui té el mòbil perd una vida. Porteu el compte amb els dits: amb tres, fora.</p></div>${ANOTA()}<button id="s">Una altra bomba</button>`,{...X,'#an':()=>anota('bomba',bomba),'#s':juega},1);return}
      if(Date.now()>prox){pita(500,.03,.08);prox=Date.now()+(r<8000?300:r<18000?600:1000)}})};
  pinta(`${top_('La bomba')}<div class="mid"><h1>La bomba</h1><ul><li>Poseu-vos en rotllana, o en l'ordre de la cua.</li><li>Surt un tema: digues alguna cosa que hi encaixi i passa el mòbil.</li><li>La bomba explota sense avisar. Qui la tingui perd una vida.</li></ul><p>Apugeu el volum per sentir el tic-tac.</p></div><button class="p" id="s">Encén la metxa</button>`,{...X,'#s':juega})}

// ---- Duelo en directo: cada móvil calcula por qué pregunta va con la hora del servidor, sin que nadie dirija
const SEG=20,PASO=26;let off=0,rtt=1e9,duN=0;
async function dapi(b){
  for(let i=0;;i++){try{const a=Date.now(),j=await red.pide('d',G.c,b&&{...b,v:3}),z=Date.now();if(z-a<=rtt+50){rtt=z-a;off=j.ahora-(a+z)/2}return j}
    catch(e){if(i>4||(e.st&&e.st<429))throw e;await new Promise(o=>setTimeout(o,300+Math.random()*600*(i+1)))}}}
// Palabra prohibida: 12 segundos para prepararse y 60 de juego por equipo
const PRE=12,PT=72,turnos=s=>{const o=s.q[0][1].split(',').map(Number);return{o,N:o.length*(o.length==2?3:2)}},dura=s=>s.q[0][0]=='Tabú'?turnos(s).N*PT+6:s.q.length*PASO;
const tablaS=P=>EQ.map((n,i)=>{const j=P.filter(x=>x.eq==i+1);return j.length&&{n,j:j.map(x=>x.n),p:j.reduce((a,x)=>a+x.p,0)}}).filter(Boolean).sort((a,b)=>b.p-a.p);
const LIBRE="Sense equip",EQD=[LIBRE,...EQ];
function tabla(P){const T=EQ.map((n,i)=>{const j=P.filter(x=>x.eq==i+1);return j.length&&{n,j:j.map(x=>x.n),p:Math.round(j.reduce((a,x)=>a+x.p,0)/j.length)}}).filter(Boolean);
  return[...T,...P.filter(x=>!x.eq).map(x=>({n:x.n,j:[x.n],p:x.p}))].sort((a,b)=>b.p-a.p)}
// Clasificación con barras, distancia a la cabeza y cambios de puesto
const barras=(l,yo,ant={})=>{const m=Math.max(1,l[0]?.p||0);return l.map((e,i)=>{const d=e.n in ant?ant[e.n]-i:0;return`<div class="bf ${e.j.includes(yo)?'yo':''}"><div><span>${i+1}. ${esc(e.n)}${d?` <small class="${d>0?'sube':'baja'}">${d>0?'▲':'▼'}${Math.abs(d)}</small>`:''}</span><span>${i&&l[0].p>e.p?`<small>a ${l[0].p-e.p}</small>&ensp;`:''}<b>${e.p}</b></span></div><div class="bb"><i style="width:${Math.round(e.p/m*100)}%"></i></div></div>`}).join('')};
const puestos=l=>Object.fromEntries(l.map((e,i)=>[e.n,i]));
function fraseEq(T,yo){const i=T.findIndex(e=>e.j.includes(yo));if(i<0||T.length<2)return'';const y=T[i];
  if(!i)return T[1].p==y.p?`El teu equip va empatat amb ${los(T[1].n)}.`:`El teu equip va al capdavant, amb ${puntos_(y.p-T[1].p)} d'avantatge.`;
  return T[0].p==y.p?"El teu equip va empatat al capdavant.":`El teu equip va en posició ${i+1}.º, a ${puntos_(T[0].p-y.p)} ${del_(T[0].n)}.`}
function frase(P,yo){const y=P.find(x=>x.n==yo);if(!y||P.length<2)return'';const o=P.filter(x=>x!=y).sort((a,b)=>b.p-a.p),mas=o.filter(x=>x.p>y.p),pos=mas.length+1;
  if(pos==1)return o[0].p==y.p?`Vas al capdavant, empatant amb ${esc(o[0].n)}.`:`Vas al capdavant, amb ${y.p-o[0].p} punts d'avantatge sobre ${esc(o[0].n)}.`;
  const x=mas[mas.length-1];return`Vas en posició ${pos} de ${P.length}, a ${x.p-y.p} de ${esc(x.n)}.`}
// Confeti corto por encima de la pantalla: no bloquea ningún botón
function confeti(n=40,seg=1.3){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;$('#conf')?.remove();const cv=document.createElement('canvas');cv.id='conf';document.body.append(cv);
  const W=cv.width=innerWidth,H=cv.height=innerHeight,c=cv.getContext('2d'),t0=performance.now(),col=['#d3122f','#ffffff','#0b5bd3','#0a8a3a','#ff94d2','#ff9d5c'];
  const p=[...Array(n)].map((_,i)=>({x:W*(i%2?.05:.95),y:H*.65,vx:(i%2?1:-1)*(80+Math.random()*W*.9),vy:-(H*.5+Math.random()*H*.75),g:H*1.5,a:Math.random()*6,w:7+Math.random()*7,c:col[i%col.length]}));let u=t0;
  const f=t=>{const d=Math.min(.05,(t-u)/1000),e=(t-t0)/1000;u=t;if(e>seg||!cv.isConnected)return cv.remove();c.clearRect(0,0,W,H);c.globalAlpha=Math.min(1,(seg-e)*3);
    for(const q of p){q.vy+=q.g*d;q.vx*=1-d;q.x+=q.vx*d;q.y+=q.vy*d;q.a+=d*8;c.save();c.translate(q.x,q.y);c.rotate(q.a);c.fillStyle=q.c;c.fillRect(-q.w/2,-q.w/4,q.w,q.w/2);c.restore()}requestAnimationFrame(f)};requestAnimationFrame(f)}
const filas=(l,yo)=>l.map((e,i)=>`<div style="display:flex;justify-content:space-between;gap:12px;padding:5px 0;${e.j.includes(yo)?'font-weight:900;text-decoration:underline':''}"><span>${i+1}. ${esc(e.n)}</span><span>${e.p}</span></div>`).join('');
function duelo(tb){
  const my=++duN,k_=tb?'tabuvivo':'duelo',tit=JUEGOS[k_][0],R_=REGLAS[tb?'tabuvivo':'duelo'],vivo=()=>my==duN&&location.hash=='#'+k_,manda_=()=>!G.a?.por||G.a.por==yo||!G.j.includes(G.a.por);
  if(!G)return pinta(`${top_(tit)}<div class="mid"><h1>${tit}</h1>${lista_(R_)}<p>Per jugar amb diversos mòbils cal un grup.</p><p id="e" role="status"></p></div><button id="u">Uneix-me a un grup</button><button class="p" id="s">Crea un grup</button>`,{...X,'#s':creaGrupo,'#u':()=>location.hash='unirse'});
  if(!soy())return quienSoy(()=>duelo(tb));
  let yo=mem.get('yo'),eq=miEq()||1,viejo;
  const mal=e=>{if(vivo()){const p=$('#e');if(p)p.textContent=e?.st==400?"Hi ha una versió nova. Tanca la pàgina i torna-la a obrir.":"Ara mateix no hi ha connexió. Torna-ho a provar."}};
  // Se entra directamente en la sala con el nombre y el equipo de este móvil
  const entra=async()=>{limpia();MENU=null;eq=miEq()||1;pinta(`${top_(tit)}<div class="mid cen"><h1>Entrant…</h1><p id="e" role="status"></p></div>`,X);
    try{let d=await dapi({tipo:'entra',n:yo,eq,viejo});if(d.s.t0&&d.ahora>=+d.s.t0+(dura(d.s)-6)*1000)d=await dapi({tipo:'entra',n:yo,eq,viejo:d.s.id});if(vivo())d.s.t0?(mem.get('du')?.id==d.s.id&&mem.get('du').yo==yo?corre(d.s):enMarcha(d)):sala(d)}
    catch(e){if(vivo()){mal(e);if($('h1'))$('h1').textContent="No s'hi ha pogut entrar";$('.mid')?.insertAdjacentHTML('afterend',"<button class=\"p\" id=\"o\">Torna-ho a provar</button>");if($('#o'))$('#o').onclick=entra}}};
  function enMarcha(d){limpia();MENU=null;const m=manda_();pinta(`${top_(tit)}<div class="mid"><h1>Ja estan jugant</h1><p>Pots entrar ara i continuar des d'on van.</p><p id="e" role="status"></p></div><button class="p" id="s">Entra ara</button>${m?"<button id=\"nu\">Deixa-la i comença'n una altra</button>":''}`,
    {...X,'#s':()=>corre(d.s),'#nu':async b=>{if(!confirm("S'acaba la partida a tots els mòbils. Segur?"))return;b.disabled=true;try{const n=await dapi({tipo:'entra',n:yo,eq,viejo:d.s.id});if(vivo())sala(n)}catch(e){b.disabled=false;mal(e)}}})}
  function sala(d){
    if(d.s?.t0)return corre(d.s);limpia();MENU={r:R_};const id=d.s.id;
    // Empieza quien abrió el juego; si ya no está, quien entró primero
    const jefe=P=>(P.find(x=>x.n==G.a?.por)||P[0])?.n,J=jefe(d.p),m=!J||J==yo,por=esc(J||'');
    pinta(`${top_(tit)}<h1>${tit}</h1><p>${m?"Quan hi sigueu tots, toca «Comença».":`<b>Ja hi ets.</b> Espera que comenci ${por}.`}</p><div id="li"></div><p id="fa"></p>${m?"<button class=\"p\" id=\"s\">Comença</button>":''}<p id="e" role="status"></p><div class="card"><b>Com es juga</b>${lista_(R_)}</div>
     <details><summary>Opcions</summary><div class="opc">${tb?'':edades()}<button id="ca">Canvia d'equip</button>${m?'':"<button id=\"s\">Començo jo la partida</button>"}</div></details>`,
    {...X,'#ca':()=>mueve(yo,()=>{eq=miEq()||eq;entra()}),'#s':()=>{if(tb){const or=[1,2,3,4].filter(e=>Pl.some(x=>x.eq==e));return ya([...Array(15)].map(()=>['Tabú',baraja(or).join(','),IDIOMA,'-','-','-',0]))}
        const usa=[...Array(11)].map(()=>{const q=sacaQ(),o=baraja(q.slice(2));return[q[0],q[1],...o,o.indexOf(q[2])]});
        for(let i=0;i<4;i++){const q=saca('vf',VF);usa.push(["Cert o fals",q[0],"Cert","Fals",'-','-',q[1]?0:1])}ya(baraja(usa))}});
    async function ya(q){const bs=[$('#s')];bs.forEach(b=>{b.disabled=true;b._ya=1});try{const d=await dapi({tipo:'empieza',id,q});if(vivo()&&d.s?.t0)corre(d.s)}catch(e){bs.forEach(b=>{b.disabled=false;b._ya=0});mal(e)}}
    ponEdades();let Pl=d.p,antes=99;const ve=P=>{if(jefe(P)!=J&&!$('#s')?._ya)return sala({...d,p:P});Pl=P;if(P.length>antes)pita(880,.1);antes=P.length;const T=EQ.map((n,i)=>({n,j:P.filter(x=>x.eq==i+1).map(x=>x.n)})).filter(t=>t.j.length),h=fichas(T);if($('#li')._h!=h){$('#li')._h=h;$('#li').innerHTML=h}
      const f=G.j.filter(n=>!P.some(x=>x.n==n));
      // En el tabú una persona describe y otra adivina; quien no tiene móvil también cuenta
      const solos=tb?T.filter(t=>new Set([...t.j,...G.j.filter(n=>EQ[G.e?.[n]-1]==t.n)]).size<2):[];
      $('#fa').textContent=solos.length?`En aquest joc calen dues persones per equip, i en ${y_(solos.map(t=>los(t.n)))} només n'hi ha una. Canvieu els equips o trieu un altre joc.`:f.length?`Si tenen mòbil, falten per entrar: ${y_(f)}.`:"Ja hi sou tots.";
      const b=$('#s'),no=T.length<2||solos.length;if(b&&!b._ya){b.disabled=no;if(m)b.textContent=T.length<2?"Falta un altre equip":solos.length?"Falta gent en un equip":"Comença"}};ve(d.p);
    let ocupado;cada(1200,async()=>{if(ocupado)return;ocupado=1;try{const d=await dapi();if(!vivo()||!$('#li')||!$('#fa'))return;if(d.s?.id==id&&d.s.t0)corre(d.s);else if(d.s?.id==id){ve(d.p);$('#e').textContent=''}else entra()}catch(e){mal(e)}finally{ocupado=0}})}
  // Empezar de cero abre una sala nueva; los demás móviles lo ven y entran solos
  const cero=s=>({b:[["Comença de zero a tots els mòbils",async()=>{viejo=s.id;await entra()},"S'acaba la partida a tots els mòbils. Segur?"]]});
  const otraSala=(d,s)=>{if(vivo()&&d.s&&d.s.id!=s.id&&!d.s.t0){pita(880,.12);entra();return 1}};
  function corre(s){
    if((s.q[0][0]=='Tabú')!=!!tb){viejo=s.id;return entra()}if(tb)return correTabu(s);limpia();MENU={r:REGLAS.duelo,...cero(s)};let ido;let M=mem.get('du');if(M?.id!=s.id||M.yo!=yo)M={id:s.id,yo,eq,p:0,ok:0,i:-1};eq=M.eq||eq;vigila();let visto='',ant={};const n=s.q.length;
    // El servidor adelanta el reloj (t0) cuando ya han respondido todos
    const reloj=d=>{if(d.s?.id==s.id&&d.s.t0)s.t0=Math.min(s.t0,d.s.t0);else if(!ido)ido=otraSala(d,s)};
    const punto=()=>dapi({tipo:'punto',id:s.id,n:yo,eq,p:M.p,ok:M.ok,i:M.i+1}).then(reloj).catch(()=>{});
    const rank=(ms,cb)=>setTimeout(async()=>{try{const d=await dapi();reloj(d);if(vivo()&&d.s?.id==s.id)cb(d.p)}catch{if($('#rk'))$('#rk').textContent="Sense connexió. Els teus punts s'enviaran amb la resposta següent."}},ms+Math.random()*700);
    const paso=()=>{const el=(Date.now()+off-s.t0)/1000,i=Math.floor(el/PASO),r=el-i*PASO,f=el<0?'c':i>=n?'f':r<SEG?'q':'r',k=f+(f=='c'||f=='f'?'':i);
      if(f=='c'&&$('#cu'))$('#cu').textContent=Math.ceil(-el);
      if(f=='q'&&$('.bar div'))$('.bar div').style.transform=`scaleX(${Math.max(0,1-r/SEG)})`;
      if(k==visto)return;visto=k;
      if(f=='c')return pinta(`${top_(tit)}<div class="mid cen"><h1>Preparats!</h1><div class="big" id="cu" style="font-size:110px">${Math.ceil(-el)}</div><p>Jugues amb ${los(EQ[eq-1])}.</p></div>`,X);
      if(f=='f'){limpia();if(M.i>=0)punto();return acaba()}
      const q=s.q[i],bien=q[6],ops=q.slice(2,6).filter(o=>o!='-'),cab=`${top_('',`${i+1} de ${n}<br>Tu: ${puntos_(M.p)}`)}`;
      if(f=='q'){/^(Verdadero|Cert) o fals/.test(q[0])?visto_('vf',q[1]):visto_('tri2',q[1]);pinta(`${cab}<div class="bar"><div></div></div><p>${esc(q[0])}</p><div class="mid"><div class="big" style="font-size:clamp(24px,7vw,34px)">${esc(q[1])}</div></div><div class="ops">${ops.map(o=>`<button data-o>${esc(o)}</button>`).join('')}</div><p id="e" role="status">&nbsp;</p>`,
        {...X,'[data-o]':(b,j)=>{const t=(Date.now()+off-s.t0)/1000-i*PASO;if(M.i>=i||t>SEG)return;const ok=j==bien,g=ok?80+Math.round(20*(1-t/SEG)):0;M={...M,i,sel:j,g,p:M.p+g,ok:M.ok+ok};mem.set('du',M);marca();punto()}});
        const marca=()=>{$$('[data-o]').forEach((o,x)=>{o.disabled=true;if(x==M.sel){o.style.background='var(--ink)';o.style.color='#fff'}});$('#e').textContent="Resposta enviada. A esperar els altres."};if(M.i==i)marca();return}
      const mia=M.i==i,ac=mia&&M.sel==bien;if(ac)confeti(26,1);if(mia)pita(ac?1040:200,.2);else{M={...M,i,sel:-1,g:0};mem.set('du',M);punto()}
      pinta(`${cab}<div class="mid"><h1>${ac?`Molt bé! +${M.g}`:mia?"Error!":"Temps!"}</h1><p>La resposta és</p><div class="big">${esc(ops[bien])}</div><div class="card" id="rk">Comptant punts…</div><p id="fr"></p></div>`,X);
      rank(1000,P=>{if(visto!=k||!$('#rk'))return;const T=tabla(P);$('#rk').innerHTML=barras(T.slice(0,5),yo,ant);$('#fr').innerHTML=`<b>${fraseEq(T,yo)}</b>`;ant=puestos(T)})};
    let oc;cada(1200,async()=>{if(oc||visto[0]!='q')return;oc=1;try{const v=visto,d=await dapi();reloj(d);if(v==visto&&$('#e')&&d.s?.id==s.id){const i=+v.slice(1);$('#e').textContent=`${M.i==i?"Resposta enviada. ":''}Han respost ${d.p.filter(x=>x.i>i).length} de ${d.p.length}.`}}catch{}finally{oc=0}});cada(150,paso);paso()}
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
      if(f=='c')return pinta(`${top_(tit)}<div class="mid cen"><h1>Preparats!</h1><p>Ordre: ${o.map(e=>EQ[e-1]).join(', ')}. ${N/o.length} torns per equip.</p><div class="big" id="cu" style="font-size:90px"></div></div>`,X);
      const cab=top_('',`Torn ${k+1} de ${N}`);
      if(f=='a'){if(nuevo)pita(mio?990:440,.25);
        pinta(`${cab}<div class="mid cen"><h1>${mio?"Us toca!":`Torn de ${EQ[E-1]}`}</h1><p>${M.t==k?"Descrius tu. Que el teu equip no vegi la pantalla.":mio?"Una persona descriu amb el seu mòbil. La resta endevina.":"Us sortirà la carta: vigileu que no diguin les prohibides."}</p><div class="big" id="cu" style="font-size:80px"></div><div class="card" id="rk"></div></div>${mio&&M.t!=k?"<button class=\"p\" id=\"yo\">Descric jo</button>":''}`,{...X,'#yo':()=>pide(k)});
        act=()=>{if($('#rk'))$('#rk').innerHTML=tab()||"Tot a zero.";const q=quien(k),b=$('#yo');if(b&&q&&q.n!=yo){b.disabled=true;b.textContent=`Descriu ${q.n}`}};return act()}
      if(M.t==k){const va=()=>{$('#c').innerHTML=dibuja(carta(k,M.n),"Prohibit dir");$('#n').textContent=`${EQ[E-1]}: ${tablaS(P.map(x=>x.n==yo?{...x,p:M.p}:x)).find(t=>t.n==EQ[E-1])?.p??M.p}`};
        pinta(`${top_('','<span id="n"></span>')}<div class="bar"><div></div></div><div class="mid cen" id="c"></div><div class="row"><button id="no">Passa</button><button class="p" id="si">Encert!</button></div>`,{...X,'#si':()=>{M.p++;M.n++;pita(1040,.1);manda(k);va()},'#no':()=>{M.n++;manda(k);va()}});return va()}
      let an;pinta(`${cab}<div class="bar"><div></div></div><h2 class="cen">${mio?"Endevineu!":`Juguen: ${EQ[E-1]}`}</h2><div class="mid cen" id="c"></div><div class="card" id="rk"></div>${mio?"<button class=\"p\" id=\"yo\">Descric jo</button>":''}`,{...X,'#yo':()=>pide(k)});
      act=()=>{if(!$('#rk'))return;const q=quien(k);$('#rk').innerHTML=tab();if($('#yo'))$('#yo').hidden=!!q;if(q&&an!=null&&q.p>an)pita(880,.08);an=q?.p;
        $('#c').innerHTML=mio?(q?`<div class="big">Descriu ${esc(q.n)}</div><p>No mireu els mòbils dels altres equips.</p>`:"<p>Qui descriu?</p>"):q?dibuja(carta(k,q.ok),"No poden dir"):"<p>Estan triant qui descriu.</p>"};act()};
    cada(1000,async()=>{if(oc||env)return;oc=1;try{lee(await dapi())}catch{}finally{oc=0}});cada(150,paso);paso()}
  function acaba(){let fies;MENU=null;const id=mem.get('du')?.id;
    pinta(`${top_(tit)}<div class="mid"><h1 id="g">Comptant punts…</h1><h2>Classificació</h2><div class="card" id="rk"></div><div id="ind"></div></div><button class="p" id="s">Torna a jugar</button><button id="ot">Tria un altre joc</button><button id="mk">Mira el marcador</button>`,{...X,'#mk':()=>{guarda();location.hash='marcador'},'#ot':()=>{guarda();location.hash='elige'},'#s':()=>{guarda();viejo=id;entra()}});let UT,gu;const guarda=()=>{if(gu||!UT)return;gu=1;apunta(tb?'tabu':'duelo',UT.slice(0,20).map(e=>({n:e.n,j:e.j,p:Math.min(999,tb?e.p:Math.round(e.p/2))})),{},id)};
    const mira=(ult)=>setTimeout(async()=>{try{const d=await dapi();if(!vivo()||!$('#rk')||!$('#g'))return;if(d.s?.id!=id){guarda();return entra()}const T=UT=(tb?tablaS:tabla)(d.p),m=T[0]?.p||0,g=T.filter(e=>e.p==m);
        $('#g').textContent=m?(g.length>1?"Empat!":`Guanyen: ${g[0].n}!`):"Ningú no ha puntuat";$('#rk').innerHTML=(g.length==1&&T[1]?`<p><b>Per ${puntos_(m-T[1].p)} de diferència amb ${esc(T[1].n)}.</b></p>`:'')+barras(T,yo);if(m&&!fies){fies=1;confeti(110,2.4);[660,880,1100].forEach((f,x)=>setTimeout(()=>vivo()&&pita(f,.18),x*170))}
        if(!tb&&d.p.some(x=>x.eq))$('#ind').innerHTML=`<h2>Per persona</h2><p>${frase(d.p,yo).replace('Vas',"Has quedat")}</p><div class="card">${barras(d.p.map(x=>({n:x.n,j:[x.n],p:x.p})).sort((a,b)=>b.p-a.p),yo)}</div>`;
        if(ult)guarda();mira(1)}catch{if($('#g'))$('#g').textContent="Sense connexió"}},ult?2000:1500+Math.random()*800);mira(0)}
  entra()}

// Impostor: el código (3 letras + jugadores + impostores) decide el reparto, así que cada móvil lo calcula solo, sin servidor
function azar(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const lee=c=>{const m=/^([A-Z]{3})(\d\d)(\d)$/.exec((c||'').toUpperCase().trim());if(!m)return null;const n=+m[2],i=+m[3];return n>=3&&n<=20&&i>=1&&i<n/2?{c:m[0],n,i}:null};
function reparto(p,r){const pal=baraja(PALABRAS,azar(p.c))[(r-1)%PALABRAS.length],o=baraja([...Array(p.n)].map((_,i)=>i+1),azar(p.c+'-'+r));const imp=o.slice(0,p.i).sort((a,b)=>a-b);return{pal,imp,empieza:1+Math.floor(azar(p.c+'e'+r)()*p.n)}}
function impostor(cod){
  const dado=lee(cod);if(dado)return numero(dado);
  const S={im:G&&G.j.length<8?1:2};let n=G?Math.min(20,Math.max(3,G.j.length)):14;
  pinta(`${top_("L'impostor")}<h1>L'impostor</h1><p>Tothom rep la mateixa paraula, menys els impostors, que només veuen una pista. Per torns, cadascú diu una paraula relacionada. Després, voteu qui menteix.</p>
  ${mem.get('p-pasa')?"<button id=\"se\">Continua la partida amb un sol mòbil</button>":''}<b>Jugadors</b><div class="row" style="align-items:center"><button id="me" aria-label="Treu un jugador">−</button><div class="big cen" id="n">${n}</div><button id="ma" aria-label="Afegeix un jugador">+</button></div>
  <b>Impostors</b>${seg('im',[1,2,3],S.im)}
  <button class="p" id="a">Cadascú amb el seu mòbil</button><button id="b">Passant un sol mòbil</button>
  <b style="margin-top:10px">Ja teniu codi?</b><input id="k" maxlength="6" placeholder="ABC142" aria-label="Codi de la partida" autocomplete="off" autocapitalize="characters"><p id="e" role="status"></p><button id="u">Entra</button>`,
  {...X,'#se':()=>{const v=mem.get('p-pasa');pasa(v.p,v.j,v.r)},'#me':()=>$('#n').textContent=n=Math.max(3,n-1),'#ma':()=>$('#n').textContent=n=Math.min(20,n+1),
   '#a':()=>{const p=nuevo();if(p)location.hash='impostor/'+p.c},'#b':()=>{const p=nuevo();if(p)pasa(p,1,1)},
   '#u':()=>{const p=lee($('#k').value);p?location.hash='impostor/'+p.c:$('#e').textContent="Aquest codi no és vàlid. Són tres lletres i tres números."}});segs(S);
  function nuevo(){const L='ABCDEFGHJKLMNPRSTUVXYZ';return lee([1,2,3].map(()=>L[Math.floor(Math.random()*L.length)]).join('')+String(n).padStart(2,'0')+Math.min(S.im,Math.ceil(n/2)-1))}}
function numero(p){
  pinta(`${top_("L'impostor")}<p>Codi de la partida</p><h1>${p.c}</h1><button id="sh">Convida el grup</button><p>${p.n} jugadors, ${p.i} ${p.i==1?'impostor':'impostores'}. Numereu-vos en veu alta de l'1 al ${p.n} i toca el teu.</p>
  <div class="nums">${[...Array(p.n)].map((_,i)=>`<button data-n>${i+1}</button>`).join('')}</div>`,{...X,'#sh':e=>comparte(location.href,`Partida de L'impostor: ${p.c}`,e),'[data-n]':(e,i)=>ronda(p,i+1,+(mem.get('r-'+p.c)||1))})}
const papel=(p,r,j)=>{const d=reparto(p,r);return d.imp.includes(j)?`<div class="big">Ets impostor</div><p>Pista: ${d.pal[1].toLowerCase()}</p>`:`<p>La paraula és</p><div class="big">${d.pal[0]}</div>`};
const tapa="<div class=\"big\">Que no miri ningú</div><p>Toca el botó per veure el teu paper.</p>";
const fin_=(p,r)=>{const d=reparto(p,r);return`<p>La paraula era</p><div class="big">${d.pal[0]}</div><p>${d.imp.length==1?'Impostor: jugador':"Impostors: jugadors"} ${d.imp.join(d.imp.length==2?" i ":', ')}</p>`};
function ronda(p,j,r){mem.set('r-'+p.c,r);let v=0;const d=reparto(p,r);
  pinta(`${top_('',`${p.c}, jugador ${j}`)}<h2>Ronda ${r}</h2><p>Comproveu que tots sou a la mateixa ronda.</p><div class="mid"><div class="card cen" id="c">${tapa}</div><button class="p" id="v">Mira el meu paper</button><p>Comença a parlar el jugador <b>${d.empieza}</b>.</p></div>
  <button id="f">Ja hem votat: mira qui era</button><div class="row"><button id="a" ${r<2?'disabled style="opacity:.5"':''}>← Ronda</button><button id="s">Ronda →</button></div>`,
  {...X,'#v':()=>{v=!v;$('#c').innerHTML=v?papel(p,r,j):tapa;$('#v').textContent=v?"Amaga":"Mira el meu paper"},'#f':()=>{if(confirm("Ja heu votat? Es veuran la paraula i els impostors.")){$('#c').innerHTML=fin_(p,r);$('#v').hidden=true}},'#a':()=>ronda(p,j,r-1),'#s':()=>ronda(p,j,r+1)})}
function pasa(p,j,r){mem.set('p-pasa',{p,j,r});
  if(j>p.n){const d=reparto(p,r);return pinta(`${top_("L'impostor")}<div class="mid"><h1>A parlar!</h1><p>Comença el jugador <b>${d.empieza}</b>. Una paraula cadascú. Després, voteu.</p><div class="card cen" id="c" hidden></div></div><button class="p" id="f">Mira qui era</button>${ANOTA()}<button id="s">Una altra ronda</button>`,{...X,'#an':()=>anota('impostor',()=>pasa(p,1,r+1)),'#f':()=>{$('#c').hidden=false;$('#c').innerHTML=fin_(p,r);$('#f').hidden=true},'#s':()=>pasa(p,1,r+1)})}
  let v=0;pinta(`${top_('',`${j} de ${p.n}`)}<div class="mid"><h1>Jugador ${j}</h1><div class="card cen" id="c">${tapa}</div></div><button class="p" id="v">Mira el meu paper</button>`,{...X,'#v':()=>{if(v)return pasa(p,j+1,r);v=1;calma(900);$('#c').innerHTML=papel(p,r,j);$('#v').textContent=j<p.n?"Amaga i passa el mòbil":"Amaga i comença"}})}

function ruta(){limpia();MENU=null;$('dialog')?.remove();const[k,a]=location.hash.slice(1).split('/'),j=JUEGOS[k];
  if(!j&&location.hash)history.replaceState(null,'',location.pathname);
  if(guardia!=location.hash)guardia=0;const v=location.hash.slice(1),con=pase==v;pase=0;
  // A un juego de varios móviles se llega eligiéndolo o si el grupo está jugando, no con «Atrás»
  if(j&&G&&v in VIVOS&&!con){despierta();pinta(`${top_(VIVOS[v][0])}<div class="mid cen"><h1>Entrant…</h1></div>`,X);
    return void trae().then(async()=>G.a?.k==v&&await viva(v)).catch(()=>1).then(ok=>{if(location.hash.slice(1)!=v||pase)return;if(ok)j[2](a);else{history.replaceState(null,'',location.pathname);inicio()}})}
  if(j){despierta();j[2](a)}else inicio()}
addEventListener('hashchange',ruta);ruta();envia();if(G)trae().catch(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
