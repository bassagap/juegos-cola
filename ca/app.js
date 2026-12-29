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
 jugar:["Tothom juga alhora, cadascú amb el seu mòbil. Qui no tingui mòbil juga amb el seu equip.","Comença amb preguntes i després van sortint rondes diferents.","Abans de cada ronda, el teu mòbil et diu què has de fer.","Si una ronda no us agrada, se salta i la partida continua."]};
const X={'#x':()=>location.hash=''};
const JUEGOS={
 jugar:['La partida','',()=>jugar()],
 mix:["La gran barreja","Dibuix, mímica, preguntes i cançons, per equips",()=>prepara('mix')],
 trivial:["Preguntes","Per equips, contra rellotge",()=>prepara('trivial')],
 dibuja:["Dibuixa-ho","Dibuixa amb el dit i que ho endevinin",()=>prepara('dibuja')],
 parejas:["Telepatia","Per parelles: digueu el mateix alhora",parejas],
 impostor:["L'impostor","Cadascú amb el seu mòbil, o passant-ne un",impostor],
 frente:["Al front","Endevina la paraula que portes posada",frente],
 tabu:["Paraula prohibida","Descriu-ho sense dir les prohibides",()=>prepara('tabu')],
 pie:["L'últim dret","Cert o fals per a tot el grup",pie],
 bomba:['La bomba',"Digues una paraula i passa el mòbil",bomba],
 probable:["A qui li escau més?","A la de tres, assenyaleu",()=>cartas('probable',PROBABLE,"Llegiu la frase. A la de tres, assenyaleu tots alhora.",c=>`A qui li escau més ${c}?`)],
 nunca:["Jo mai no…","Cinc dits: qui es queda sense, perd",()=>cartas('nunca',NUNCA,"Comenceu amb cinc dits enlaire. Si ho has fet, n'abaixes un.",c=>`Jo mai ${c}.`)],
 prefieres:["Què prefereixes?","Dividiu el grup en dos bàndols",()=>cartas('prefieres',PREFIERES,"Un bàndol a cada costat. La minoria defensa la seva tria.",c=>`${c[0]}<br><span style="font-size:22px">o bé…</span><br>${c[1]}`)],
 grupo:["El vostre grup",'',grupo],
 unirse:["Unir-se",'',unirse],
 equipos:["Equips",'',()=>G?equipos():location.hash=''],
 elige:["Altres jocs",'',()=>G?eligeJuego():location.hash=''],
 uno:["Un sol mòbil",'',eligeJuego],
 marcador:['Marcador','',()=>G?(marcador(),refresca(marcador)):location.hash='']
};
const boton=(k,cl='')=>`<button data-k="${k}" class="${cl}" style="--c:var(--c-${k})"><i aria-hidden="true">${ICONOS[k]}</i><span><b>${JUEGOS[k][0]}</b><span>${JUEGOS[k][1]}</span></span></button>`;
// La partida con varios móviles se abre a la vez para todo el grupo
const VIVOS={jugar:1},ANTIGUOS={duelo:"Preguntes alhora",tabuvivo:"Paraula prohibida"};
const miEq=()=>G?.e?.[mem.get('yo')]||0,soy=()=>{const y=mem.get('yo');return G?.j.includes(y)?y:null};
const los=n=>(n=="Piranyes"?"les ":"els ")+n,puntos_=n=>n+(n==1?" punt":" punts"),del_=n=>('de '+los(n)).replace(/^de els /,'dels '),y_=l=>l.join(', ').replace(/, ([^,]*)$/," i $1");
function inicio(){
  if(!G)return pinta(`<div class="cabecera"><h1>PartyCola</h1>${PORTADA}</div><p class="cen">Jocs per equips perquè la cua passi volant.</p>
   <button class="p" id="cr">Crea un grup</button><button id="un">Uneix-me a un grup</button><p id="e" role="status">${navigator.onLine?'':"Ara no hi ha cobertura. Podeu jugar amb un sol mòbil."}</p><button id="so">Juga amb un sol mòbil</button><p class="cen"><a href="jocs-per-a-la-cua.html">Com funciona</a> · <a href="privacidad.html">Privacitat</a></p>${OTRO_IDIOMA()}`,
   {'#idi':cambiaIdioma,'#cr':creaGrupo,'#un':()=>location.hash='unirse','#so':()=>location.hash='uno'});
  if(!soy())return quienSoy(inicio);
  const q=miEq(),con=G.j.filter(n=>n!=soy()&&G.e?.[n]==q);
  pinta(`<div class="top"><span style="text-align:left">Hola, ${esc(soy())}</span><span>Grup ${G.c}</span></div>
   <div class="mid"><h1>${q?`Vas amb ${los(EQ[q-1])}!`:"Ja ets al grup"}</h1><p>${con.length?`Al teu equip: ${y_(con.map(esc))}.`:"De moment no hi ha ningú més al teu equip."}</p><p id="esp">${G.j.length<2?"Convida algú per poder jugar.":"Toca «Juga» i s'obrirà a tots els mòbils."}</p><p id="e" role="status"></p></div>
   <div id="viv"></div><button class="p jugar" id="ju" ${G.j.length<2?'disabled':''}>Juga</button>
   <div class="row"><button id="gr">Convida algú</button><button id="eqs">Equips</button></div><div class="row"><button id="mr">Marcador</button><button id="ot">Altres jocs</button></div><button id="sal">Surt del grup</button>${OTRO_IDIOMA()}`,
   {'#idi':cambiaIdioma,'#ju':abreJuego,'#gr':()=>location.hash='grupo','#eqs':()=>location.hash='equipos','#mr':()=>location.hash='marcador','#ot':()=>location.hash='elige',
    '#sal':()=>{if(confirm(`Vols sortir del grup ${G.c}? Hi pots tornar amb el codi.`)){G=null;guardaG();mem.set('yo',null);inicio()}}});
  if(q)document.documentElement.style.setProperty('--bg',`var(--e${q})`);
  refresca(inicio)}
function eligeJuego(){
  const con=G&&location.hash!='#uno',unos=['frente','trivial','dibuja','tabu','mix','parejas','impostor','pie','bomba','probable','nunca','prefieres'];
  pinta(`${top_(con?"Grup "+G.c:"Un sol mòbil")}<h1>${con?"Altres jocs":"A què juguem?"}</h1><p>Es juguen amb un sol mòbil, que passa de mà en mà. Funcionen sense cobertura.</p><div class="g">${unos.map(k=>boton(k)).join('')}</div>`,
   {...X,'[data-k]':b=>location.hash=b.dataset.k})}
// Abre la partida en todos los móviles del grupo
async function abreJuego(b){const t=b.textContent;b.disabled=true;b.textContent="S'està obrint a tots els mòbils…";
  try{await trae();if(!(G.a?.k=='jugar'&&await viva('jugar')))await api(G.c,{tipo:'juego',k:'jugar',por:soy()||''});await trae();mem.set('va',G.a?.t||0);irA('jugar')}
  catch{if(b.isConnected){b.disabled=false;b.textContent=t;if($('#e'))$('#e').textContent="No hi ha connexió. Mentrestant, prova «Altres jocs», que funcionen sense cobertura."}}}
// La partida que está abierta ahora mismo, si hay
async function viva(k){if(!(k in VIVOS))return null;const d=await xApi();return d.s&&(d.s.t0?xViva(d):Object.values(d.e).some(e=>xOjo(e,20)))?d:null}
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
        if(d)h=`<button class="p aviso" id="ir">${d.s?.t0?"Ja estan jugant":"La partida està a punt de començar"}<small>Toca per entrar</small></button>`}
      if(location.hash!=h0||G?.c!=c)return;
      if(h!=ult&&$('#viv')){ult=h;$('#viv').innerHTML=h;if($('#esp'))$('#esp').hidden=!!h;if($('#ju'))$('#ju').hidden=!!h;if($('#ir'))$('#ir').onclick=()=>irA(k)}
      if(!$('#nom')?.value&&document.activeElement!=$('#nom')&&!$('dialog')&&firma()!=f0){const y=scrollY;const q=quieto;limpia();vuelve();quieto=q;scrollTo(0,y)}
    }catch{}finally{oc=0}};
  cada(1500,mira);mira()}
// Si alguien del grupo abre un juego, este móvil va detrás. Quien juega con un solo móvil no se mueve
let vigi;setInterval(async()=>{if(!G||!soy()||vigi||document.hidden)return;vigi=1;const c=G.c;
  try{await trae();const a=G?.a,h=location.hash.slice(1),k=h.split('/')[0];red_(0);
    if(G?.c==c&&a?.k in VIVOS&&a.t>(mem.get('va')||0)&&Date.now()-a.t<72e5&&(!h||SINC.includes(k)&&k!='uno'||h in VIVOS)&&!$('#nom')?.value&&!$('dialog')){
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
// ajG: guardando las rondas elegidas; ajN: cuántas veces se han tocado. Lo que llega del servidor no pisa un cambio más nuevo
let ajG=0,ajN=0;
let entrando;async function trae(){if(!G||entrando)return;const c=G.c,an=ajN;let d;try{d=await api(c)}catch(x){if(x.st!=404||G?.c!=c||G.nube)throw x;await copiaG();d=await api(c)}if(G?.c!=c)return;const ids=new Set(d.partidas.map(p=>p.id));G={c,j:d.jugadores,h:[...d.partidas,...pend.filter(x=>x[0]==c&&x[1].tipo=='partida'&&!ids.has(x[1].id)).map(x=>({t:Date.now()/1000,...x[1]}))],e:d.eq||{},a:d.a,aj:ajG||an!=ajN?G.aj:d.aj,nube:1};guardaG()}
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
  <button id="sh">Envia l'enllaç</button><p>Deseu-lo al vostre xat: el mateix grup us serveix la pròxima vegada.</p><button id="sm">Afegeix algú sense mòbil</button><div id="ad" hidden><input id="nom" maxlength="16" placeholder="Nom" aria-label="Nom" autocomplete="off" style="text-transform:none"><button class="p" id="mas">Afegeix</button></div>`,
  {...X,'#s':()=>location.hash='equipos','#sh':e=>comparte(enlace(),`Entra al nostre grup de jocs: ${G.c}`,e),'#sm':b=>{b.hidden=true;$('#ad').hidden=false;$('#nom').focus();$('#ad').scrollIntoView({block:'end'})},
   '#mas':async b=>{const n=limpiaN($('#nom').value),di=t=>{$('#e').textContent=t;$('#nom').placeholder=t};if(!n)return di("Escriu un nom");if(G.j.some(x=>llano(x)==llano(n))){$('#nom').value='';return di("Aquest nom ja hi és")}b.disabled=true;
     try{await mete_(n);casa();$('#e').textContent=`${n} va amb ${los(EQ[G.e[n]-1])}.`;$('#sm').textContent="Afegeix una altra persona sense mòbil"}catch{b.disabled=false;di("No hi ha connexió")}}});
  $('#nom').onkeydown=e=>{if(e.key=='Enter')$('#mas').click()};refresca(casa)}
const fichas=T=>`<div class="mz-t">${T.map(t=>`<div class="mz${EQ.indexOf(t.n)+1} eqp"><span><b>${t.n}</b><small>${t.j.map(n=>n==soy()?`${esc(n)} (tu)`:esc(n)).join(', ')}</small></span></div>`).join('')}</div>`;
function equipos(aviso=''){limpia();if(!soy())return quienSoy(equipos);const T=fijos(),sin=G.j.filter(n=>!G.e?.[n]),S={n:Math.min(4,Math.max(2,T.length))};
  pinta(`${top_("Grup "+G.c)}<h1>${T.length>1?"Aquests són els equips":"Els equips"}</h1><p id="e" role="status"><b>${aviso}</b></p>${fichas(T)}${sin.length?`<p>Sense equip: ${y_(sin.map(esc))}.</p>`:''}
   <button class="p" id="s" ${T.length<2?'disabled':''}>${T.length<2?"Falta un altre equip":"Juga amb aquests equips"}</button><button id="ca">Canvia algú</button><button id="al">Barreja a l'atzar</button>
   ${G.j.length>2?`<b>Quants equips?</b>${seg('n',[2,3,4].filter(n=>n<=G.j.length),S.n)}`:''}`,
  {...X,'#s':abreJuego,'#al':()=>mezcla(),'#ca':()=>{limpia();pinta(`${top_("Equips")}<h1>A qui canviem?</h1><div class="ops">${G.j.map(n=>`<button data-n>${esc(n)}${G.e?.[n]?` <span class="mz-ch mz${G.e[n]}">${EQ[G.e[n]-1]}</span>`:" (sense equip)"}</button>`).join('')}</div>`,{'#x':()=>equipos(),'[data-n]':(b,i)=>mueve(G.j[i],equipos)})}});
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
  <h2>Últimes partides</h2><div class="card">${[...H].sort((a,b)=>b.t-a.t).slice(0,8).map(p=>{const m=Math.max(...p.equipos.map(e=>e.p));return fila(JUEGOS[p.juego]?.[0]||ANTIGUOS[p.juego]||'',m>0?p.equipos.filter(e=>e.p==m).map(e=>esc(e.n)).join(', '):"Sense punts")}).join('')}</div>`:''}
  `,X)}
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
const visto_=(k,t)=>visto(k,{tri2:TRIVIAL,vf:VF,tabu:TABU,dibuja:DIBUJA,mimica:MIMICA,tararea:TARAREA,impostor:PALABRAS,probable:PROBABLE}[k],t);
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

// En la frente: el móvil tumbado, con la palabra hacia los demás. Se inclina (hacia el suelo, acierto; hacia el cielo, pasar) o se toca
function frente(){const S={d:60};limpia();
  pinta(`${top_("Al front")}<div class="mid"><h1>Al front</h1><ul><li>Posa't el mòbil al front, en horitzontal i amb la pantalla cap als altres.</li><li>Ells et donen pistes sense dir la paraula.</li><li>Si l'encertes, inclina el mòbil cap a terra. Per passar, inclina'l cap al cel.</li><li>També val que algú toqui els botons.</li></ul><b>Quants segons?</b>${seg('d',[60,90,120],S.d)}</div><button class="p" id="s">Comença</button>`,
    {...X,'#s':async()=>{try{await window.DeviceOrientationEvent?.requestPermission?.()}catch{}if(location.hash=='#frente')juega()}});segs(S);
  const L=[...new Set([...PALABRAS.map(x=>x[0]),...DIBUJA].map(x=>x[0].toUpperCase()+x.slice(1)))];
  function juega(){limpia();const fin=Date.now()+4000,H=[];let w='',ult,armado=false;
    pinta(`<div class="frente" id="fr"><button id="no">Passa</button><div><span id="cu">4</span><b id="w">Posa't el mòbil al front</b><button id="pa" class="flojo">Atura</button></div><button id="si">Encert!</button></div>`,{'#no':()=>va(0),'#si':()=>va(1),'#pa':()=>acaba()});
    const otra=()=>{w=saca('frente',L);const e=$('#w');e.textContent=w;e.className=/\S{11}/.test(w)?'lar':''},va=ok=>{if(!w)return;H.push([w,ok]);pita(ok?1040:300,.12);navigator.vibrate?.(ok?120:40);calma(500);$('#fr').dataset.r=ok?'si':'no';setTimeout(()=>{const e=$('#fr');if(e)delete e.dataset.r},350);otra()};
    // Cuánto mira la pantalla hacia arriba: 1, al cielo; 0, de pie; -1, al suelo. Hay que volver a ponerlo de pie entre palabra y palabra
    const gira=e=>{if(!$('#fr'))return removeEventListener('deviceorientation',gira);if(e.beta==null||!w)return;const g=Math.PI/180,u=Math.cos(e.beta*g)*Math.cos(e.gamma*g);if(Math.abs(u)<.4)armado=true;else if(armado&&Math.abs(u)>.7){armado=false;va(u<0?1:0)}};
    addEventListener('deviceorientation',gira);
    const acaba=()=>{limpia();removeEventListener('deviceorientation',gira);const n=H.filter(x=>x[1]).length;if(w){pita(200,.6);navigator.vibrate?.(400)}if(n)confeti(60,1.6);
      pinta(`${top_("Al front")}<div class="mid"><h1>${n==1?"1 encert":`${n} encerts`}</h1><div class="mz-op">${[...H.map(([x,ok])=>`<div class="${ok?'ok':''}"><span>${ok?'✓ ':''}${esc(x)}</span></div>`),w?`<div><span>${esc(w)}</span>Sense temps</div>`:''].join('')}</div></div><button class="p" id="s">Següent persona</button>${ANOTA()}`,{...X,'#s':juega,'#an':()=>anota('frente',frente)})};
    cada(100,()=>{const q=Math.ceil((fin-Date.now())/1000);if(!w){if(q>0){if(q!=ult){ult=q;$('#cu').textContent=q;pita(520,.06)}return}otra();pita(1040,.2)}const r=q+S.d;if(r<=0)return acaba();if(r!=ult){ult=r;$('#cu').textContent=r;if(r<=5)pita(660,.05)}})}}

// Confeti corto por encima de la pantalla: no bloquea ningún botón
function confeti(n=40,seg=1.3){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;$('#conf')?.remove();const cv=document.createElement('canvas');cv.id='conf';document.body.append(cv);
  const W=cv.width=innerWidth,H=cv.height=innerHeight,c=cv.getContext('2d'),t0=performance.now(),col=['#d3122f','#ffffff','#0b5bd3','#0a8a3a','#ff94d2','#ff9d5c'];
  const p=[...Array(n)].map((_,i)=>({x:W*(i%2?.05:.95),y:H*.65,vx:(i%2?1:-1)*(80+Math.random()*W*.9),vy:-(H*.5+Math.random()*H*.75),g:H*1.5,a:Math.random()*6,w:7+Math.random()*7,c:col[i%col.length]}));let u=t0;
  const f=t=>{const d=Math.min(.05,(t-u)/1000),e=(t-t0)/1000;u=t;if(e>seg||!cv.isConnected)return cv.remove();c.clearRect(0,0,W,H);c.globalAlpha=Math.min(1,(seg-e)*3);
    for(const q of p){q.vy+=q.g*d;q.vx*=1-d;q.x+=q.vx*d;q.y+=q.vy*d;q.a+=d*8;c.save();c.translate(q.x,q.y);c.rotate(q.a);c.fillStyle=q.c;c.fillRect(-q.w/2,-q.w/4,q.w,q.w/2);c.restore()}requestAnimationFrame(f)};requestAnimationFrame(f)}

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
  if(j&&G&&v in VIVOS&&!con){despierta();pinta(`${top_('La partida')}<div class="mid cen"><h1>Entrant…</h1></div>`,X);
    return void trae().then(async()=>G.a?.k==v&&await viva(v)).catch(()=>1).then(ok=>{if(location.hash.slice(1)!=v||pase)return;if(ok)j[2](a);else{history.replaceState(null,'',location.pathname);inicio()}})}
  if(j){despierta();j[2](a)}else inicio()}
addEventListener('hashchange',ruta);ruta();envia();if(G)trae().catch(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
