const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],app=$('#app');
let timers=[],lock,ac;
const limpia=()=>{timers.forEach(clearInterval);timers=[]};
const cada=(ms,f)=>{const t=setInterval(f,ms);timers.push(t);return t};
const baraja=(a,r=Math.random)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const mem={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
// Saca una carta sin repetir hasta acabar el mazo (se acuerda aunque se cierre la web)
function saca(k,lista,filtro){
  let m=mem.get('m-'+k)||[];
  let i=m.findIndex(n=>lista[n]&&(!filtro||filtro(lista[n])));
  if(i<0){m=m.concat(baraja(lista.map((_,n)=>n).filter(n=>!m.includes(n)&&(!filtro||filtro(lista[n])))));i=m.findIndex(n=>lista[n]&&(!filtro||filtro(lista[n])))}
  const n=m.splice(i,1)[0];mem.set('m-'+k,m);return lista[n]}
function pita(f=880,d=.08,v=.15){try{ac=ac||new(window.AudioContext||webkitAudioContext)();ac.resume();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;o.type='square';g.gain.value=v;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch{}}
async function despierta(){try{lock=await navigator.wakeLock?.request('screen')}catch{}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&location.hash)despierta()});
function pinta(html,acc={},boom){app.innerHTML=html;document.body.className=boom?'boom':location.hash?'':'home';document.documentElement.style.setProperty('--bg',boom?'#a3142b':(JUEGOS[location.hash.slice(1).split('/')[0]]||[,,,'#17233f'])[3]);
  for(const k in acc)$$(k).forEach((e,i)=>e.onclick=()=>acc[k](e,i));scrollTo(0,0)}
const top_=(t,d='')=>`<div class="top"><button id="x">← Juegos</button><span>${d||t}</span></div>`;
const X={'#x':()=>location.hash=''};
const JUEGOS={
 trivial:['🧠','Trivial','Por equipos, contra el reloj','#ffd23f',trivial],
 impostor:['🕵️','El impostor','Cada persona con su móvil, o pasando uno','#ff8a7a',impostor],
 pie:['🙋','Último en pie','Verdadero o falso para todo el grupo','#8be0a4',pie],
 bomba:['💣','La bomba','Di una palabra y pasa el móvil','#ffb057',bomba],
 tabu:['🤐','Tabú','Descríbelo sin decir lo prohibido','#a9c7ff',tabu],
 probable:['👉','¿A quién le pega más?','A la de tres, señalad','#ffb3d9',()=>cartas('probable',PROBABLE,'Leed la frase. A la de tres, señalad todos a la vez.',c=>`¿A quién le pega más ${c}?`)],
 nunca:['🖐️','Yo nunca','Cinco dedos: quien se queda sin, pierde','#d3bcff',()=>cartas('nunca',NUNCA,'Empezad con cinco dedos en alto. Si lo has hecho, bajas uno.',c=>`Yo nunca ${c}.`)],
 prefieres:['⚖️','¿Qué prefieres?','Dividid el grupo en dos bandos','#7fdcec',()=>cartas('prefieres',PREFIERES,'Un bando a cada lado. La minoría defiende su elección.',c=>`${c[0]}<br><span style="font-size:22px">o bien…</span><br>${c[1]}`)]
};
function inicio(){
  pinta(`<h1>Que la cola se pase volando</h1><p>Ocho juegos para todo el grupo. Elegid uno.</p>
  <div class="g">${Object.entries(JUEGOS).map(([k,j])=>`<button data-k="${k}" style="--c:${j[3]}"><i aria-hidden="true">${j[0]}</i><span><b>${j[1]}</b><span>${j[2]}</span></span></button>`).join('')}</div>
  <h2 style="margin-top:14px">Pásala al grupo</h2><div class="qr"><img src="qr.svg" alt="Código QR para abrir esta web"></div>
  <button id="sh" style="color:var(--ink)">Compartir el enlace</button><p>Después de abrirla una vez, funciona también sin cobertura.</p>`,
  {'[data-k]':e=>location.hash=e.dataset.k,'#sh':e=>comparte(location.href.split('#')[0],'Juegos para la cola',e)})}
async function comparte(url,text,b){
  if(navigator.share){try{await navigator.share({title:text,text,url})}catch{}return}
  try{await navigator.clipboard.writeText(url);b.textContent='Enlace copiado'}catch{prompt('Copia el enlace:',url)}}
const seg=(id,l,v)=>`<div class="row seg" id="${id}">${l.map(x=>`<button data-v="${x}" aria-pressed="${x==v}">${x}</button>`).join('')}</div>`;
const segs=(S,fn)=>$$('.seg').forEach(s=>s.querySelectorAll('button').forEach(b=>b.onclick=()=>{S[s.id]=isNaN(b.dataset.v)?b.dataset.v:+b.dataset.v;s.querySelectorAll('button').forEach(o=>o.setAttribute('aria-pressed',o==b));fn&&fn()}));
function cuenta(s,cb){const b=$('.bar div'),f=Date.now()+s*1000;let u=s;return cada(100,()=>{const r=(f-Date.now())/1000;if(b)b.style.transform=`scaleX(${Math.max(0,r/s)})`;const q=Math.ceil(r);if(q<u){u=q;if(q<=5&&q>0)pita(660,.05)}if(r<=0){limpia();pita(200,.5);cb()}})}

function cartas(k,l,regla,f){const sig=()=>pinta(`${top_(JUEGOS[k][1])}<p>${regla}</p><div class="mid"><div class="big">${f(saca(k,l))}</div></div><button class="p" id="s">Siguiente</button>`,{...X,'#s':sig});sig()}

const EQ=['Dragones','Cóndores','Pirañas','Búfalos'];
function trivial(){
  const S={eq:2,np:7,cat:'Todo'},cats=['Todo',...new Set(TRIVIAL.map(q=>q[0]))];
  pinta(`${top_('Trivial')}<h1>Trivial</h1><p>Haced equipos. Una persona lee la pregunta en voz alta y el equipo que tiene el turno responde.</p>
  <b>Equipos</b>${seg('eq',[2,3,4],2)}<b>Preguntas por equipo</b>${seg('np',[5,7,10],7)}
  <b>Tema</b><div class="seg" id="cat" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${cats.map(c=>`<button data-v="${c}" aria-pressed="${c=='Todo'}">${c}</button>`).join('')}</div>
  <div class="mid"></div><button class="p" id="s">Empezar</button>`,{...X,'#s':()=>juega()});segs(S);
  function juega(){const pts=Array(S.eq).fill(0);let n=0;const tot=S.eq*S.np;
    const marc=t=>`<div class="pts">${pts.map((p,i)=>`<span class="${i==t?'on':''}">${EQ[i]} ${p}</span>`).join('')}</div>`;
    const turno=()=>{if(n>=tot)return fin();const t=n%S.eq,q=saca('trivial',TRIVIAL,S.cat=='Todo'?null:x=>x[0]==S.cat),ops=baraja(q.slice(2));
      pinta(`${top_('',`${n+1} de ${tot}`)}${marc(t)}<div class="bar"><div></div></div><p><b>Responden: ${EQ[t]}</b>, ${q[0].toLowerCase()}</p><div class="mid"><div class="big" style="font-size:clamp(26px,7.5vw,36px)">${q[1]}</div></div>
      <div class="ops">${ops.map(o=>`<button data-o>${o}</button>`).join('')}</div><button class="p" id="s" hidden>Siguiente</button>`,
      {...X,'[data-o]':(e,i)=>res(i),'#s':()=>{n++;turno()}});
      const res=i=>{limpia();const ok=ops[i]==q[2];if(ok){pts[t]++;pita(1040,.15)}else if(i>=0)pita(200,.3);
        $$('[data-o]').forEach((b,j)=>{b.disabled=true;if(ops[j]==q[2]){b.className='ok';b.textContent='✓ '+ops[j]}else if(j==i){b.className='no';b.textContent='✗ '+ops[j]}});
        $('.pts').outerHTML=marc(t);$('#s').hidden=false;$('#s').scrollIntoView({block:'end'})};
      cuenta(25,()=>res(-1))};
    const fin=()=>{const m=Math.max(...pts),g=EQ.filter((_,i)=>pts[i]==m);pinta(`${top_('Trivial')}<div class="mid"><h1>${g.length>1?'¡Empate!':`¡Ganan los ${g[0]}!`}</h1>${pts.map((p,i)=>`<div class="card row"><b>${EQ[i]}</b><b style="text-align:right">${p}</b></div>`).join('')}</div><button class="p" id="s">Otra partida</button>`,{...X,'#s':trivial})};
    turno()}}

function pie(){
  const sig=()=>{const q=saca('vf',VF);pinta(`${top_('Último en pie')}<p>A la de tres: <b>mano arriba</b> si es verdad, <b>mano en la cabeza</b> si es falso.</p><div class="mid"><div class="big">${q[0]}</div><div id="r"></div></div><button class="p" id="s">Ver la respuesta</button>`,
    {...X,'#s':()=>{$('#r').innerHTML=`<div class="card"><h2>${q[1]?'Verdadero 🙋':'Falso 🙆'}</h2><p>${q[2]}</p></div>`;$('#s').textContent='Siguiente frase';$('#s').onclick=sig}})};
  pinta(`${top_('Último en pie')}<div class="mid"><h1>Último en pie</h1><ul><li>Una persona lee la frase y cuenta hasta tres.</li><li>Los demás responden a la vez con la mano.</li><li>Quien falla queda fuera. Si fallan todos, siguen todos.</li><li>Gana la última persona que quede.</li></ul></div><button class="p" id="s">Empezar</button>`,{...X,'#s':sig})}

function bomba(){
  const juega=()=>{const c=saca('bomba',BOMBA),f=Date.now()+(20+Math.random()*35)*1000;let prox=0;
    pinta(`${top_('La bomba')}<div class="mid cen"><div style="font-size:90px;line-height:1" aria-hidden="true">💣</div><div class="big">${c}</div><p>Di una y pasa el móvil. No vale repetir.</p></div>`,X);
    cada(100,()=>{const r=f-Date.now();if(r<=0){limpia();[180,120,80].forEach((x,i)=>setTimeout(()=>pita(x,.4,.3),i*150));navigator.vibrate?.([300,100,500]);
      pinta(`${top_('La bomba')}<div class="mid cen"><div style="font-size:110px;line-height:1" aria-hidden="true">💥</div><h1>¡Bum!</h1><p>Quien tiene el móvil pierde una vida. Con tres, fuera.</p></div><button id="s" style="color:var(--ink)">Otra bomba</button>`,{...X,'#s':juega},1);return}
      if(Date.now()>prox){pita(500,.03,.08);prox=Date.now()+(r<8000?300:r<18000?600:1000)}})};
  pinta(`${top_('La bomba')}<div class="mid"><h1>La bomba</h1><ul><li>Poneos en círculo, o en el orden de la cola.</li><li>Sale un tema: di algo que encaje y pasa el móvil.</li><li>La bomba explota sin avisar. Quien la tenga pierde una vida.</li></ul><p>Subid el volumen para oír el tictac.</p></div><button class="p" id="s">Encender la mecha</button>`,{...X,'#s':juega})}

function tabu(){
  const pts=[0,0];let t=0;
  const previo=()=>pinta(`${top_('Tabú')}<div class="mid"><h1>Turno de ${EQ[t]}</h1><div class="pts"><span>${EQ[0]} ${pts[0]}</span><span>${EQ[1]} ${pts[1]}</span></div><ul><li>Una persona coge el móvil y describe la palabra a su equipo.</li><li>No puede decir las palabras prohibidas ni hacer gestos.</li><li>Alguien del otro equipo mira la pantalla y vigila.</li><li>Tenéis 60 segundos.</li></ul></div><button class="p" id="s">Empezar</button>`,{...X,'#s':ronda});
  const ronda=()=>{let n=0;const carta=()=>{const c=saca('tabu',TABU);$('#c').innerHTML=`<div class="big">${c[0]}</div><div class="card"><b>Prohibido decir</b><h2 style="line-height:1.4;font-size:26px">${c.slice(1).join('<br>')}</h2></div>`;$('#n').textContent='Aciertos: '+n};
    pinta(`${top_('','<span id="n"></span>')}<div class="bar"><div></div></div><div class="mid cen" id="c"></div><div class="row"><button id="no">Pasar</button><button class="p" id="si">¡Acierto!</button></div>`,{...X,'#si':()=>{n++;pita(1040,.1);carta()},'#no':carta});carta();
    cuenta(60,()=>{pts[t]+=n;const e=EQ[t];t=1-t;pinta(`${top_('Tabú')}<div class="mid"><h1>¡Tiempo!</h1><p class="big">${e}: ${n} ${n==1?'acierto':'aciertos'}</p></div><button class="p" id="s">Pasa el móvil al otro equipo</button>`,{...X,'#s':previo})})};
  previo()}

// Impostor: el código (3 letras + jugadores + impostores) decide el reparto, así que cada móvil lo calcula solo, sin servidor
function azar(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const lee=c=>{const m=/^([A-Z]{3})(\d\d)(\d)$/.exec((c||'').toUpperCase().trim());if(!m)return null;const n=+m[2],i=+m[3];return n>=3&&n<=20&&i>=1&&i<n/2?{c:m[0],n,i}:null};
function reparto(p,r){const pal=baraja(PALABRAS,azar(p.c))[(r-1)%PALABRAS.length],o=baraja([...Array(p.n)].map((_,i)=>i+1),azar(p.c+'-'+r));const imp=o.slice(0,p.i).sort((a,b)=>a-b);return{pal,imp,empieza:1+Math.floor(azar(p.c+'e'+r)()*p.n)}}
function impostor(cod){
  const dado=lee(cod);if(dado)return numero(dado);
  const S={im:2};let n=14;
  pinta(`${top_('El impostor')}<h1>El impostor</h1><p>Todos reciben la misma palabra, menos los impostores, que solo ven una pista. Por turnos, cada uno dice una palabra relacionada. Después, votad quién miente.</p>
  <b>Jugadores</b><div class="row" style="align-items:center"><button id="me" aria-label="Quitar un jugador">−</button><div class="big cen" id="n">14</div><button id="ma" aria-label="Añadir un jugador">+</button></div>
  <b>Impostores</b>${seg('im',[1,2,3],2)}
  <button class="p" id="a">Cada uno con su móvil</button><button id="b">Pasando un solo móvil</button>
  <b style="margin-top:10px">¿Ya tenéis código?</b><input id="k" maxlength="6" placeholder="ABC142" aria-label="Código de la partida" autocomplete="off" autocapitalize="characters"><p id="e" role="status"></p><button id="u">Entrar</button>`,
  {...X,'#me':()=>$('#n').textContent=n=Math.max(3,n-1),'#ma':()=>$('#n').textContent=n=Math.min(20,n+1),
   '#a':()=>{const p=nuevo();if(p)location.hash='impostor/'+p.c},'#b':()=>{const p=nuevo();if(p)pasa(p,1,1)},
   '#u':()=>{const p=lee($('#k').value);p?location.hash='impostor/'+p.c:$('#e').textContent='Ese código no es válido. Son tres letras y tres números.'}});segs(S);
  function nuevo(){const L='ABCDEFGHJKLMNPRSTUVXYZ';return lee([1,2,3].map(()=>L[Math.floor(Math.random()*L.length)]).join('')+String(n).padStart(2,'0')+Math.min(S.im,Math.ceil(n/2)-1))}}
function numero(p){
  pinta(`${top_('El impostor')}<p>Código de la partida</p><h1>${p.c}</h1><button id="sh">Invitar al grupo</button><p>${p.n} jugadores, ${p.i} ${p.i==1?'impostor':'impostores'}. Numeraos en voz alta del 1 al ${p.n} y toca el tuyo.</p>
  <div class="nums">${[...Array(p.n)].map((_,i)=>`<button data-n>${i+1}</button>`).join('')}</div>`,{...X,'#sh':e=>comparte(location.href,`Partida de El impostor: ${p.c}`,e),'[data-n]':(e,i)=>ronda(p,i+1,+(mem.get('r-'+p.c)||1))})}
const papel=(p,r,j)=>{const d=reparto(p,r);return d.imp.includes(j)?`<div class="big">Eres impostor 🕵️</div><p>Pista: ${d.pal[1].toLowerCase()}</p>`:`<p>La palabra es</p><div class="big">${d.pal[0]}</div>`};
const tapa='<div class="big">Que nadie mire</div><p>Toca el botón para ver tu papel.</p>';
const fin_=(p,r)=>{const d=reparto(p,r);return`<p>La palabra era</p><div class="big">${d.pal[0]}</div><p>${d.imp.length==1?'Impostor: jugador':'Impostores: jugadores'} ${d.imp.join(d.imp.length==2?' y ':', ')}</p>`};
function ronda(p,j,r){mem.set('r-'+p.c,r);let v=0;const d=reparto(p,r);
  pinta(`${top_('',`${p.c}, jugador ${j}`)}<h2>Ronda ${r}</h2><p>Comprobad que todos estáis en la misma ronda.</p><div class="mid"><div class="card cen" id="c">${tapa}</div><button class="p" id="v">Ver mi papel</button><p>Empieza a hablar el jugador <b>${d.empieza}</b>.</p></div>
  <button id="f">Ya hemos votado: ver quién era</button><div class="row"><button id="a" ${r<2?'disabled style="opacity:.5"':''}>← Ronda</button><button id="s">Ronda →</button></div>`,
  {...X,'#v':()=>{v=!v;$('#c').innerHTML=v?papel(p,r,j):tapa;$('#v').textContent=v?'Ocultar':'Ver mi papel'},'#f':()=>{if(confirm('¿Habéis votado ya? Se verán la palabra y los impostores.')){$('#c').innerHTML=fin_(p,r);$('#v').hidden=true}},'#a':()=>ronda(p,j,r-1),'#s':()=>ronda(p,j,r+1)})}
function pasa(p,j,r){
  if(j>p.n){const d=reparto(p,r);return pinta(`${top_('El impostor')}<div class="mid"><h1>¡A hablar!</h1><p>Empieza el jugador <b>${d.empieza}</b>. Una palabra cada uno. Después, votad.</p><div class="card cen" id="c" hidden></div></div><button class="p" id="f">Ver quién era</button><button id="s">Otra ronda</button>`,{...X,'#f':()=>{$('#c').hidden=false;$('#c').innerHTML=fin_(p,r);$('#f').hidden=true},'#s':()=>pasa(p,1,r+1)})}
  let v=0;pinta(`${top_('',`${j} de ${p.n}`)}<div class="mid"><h1>Jugador ${j}</h1><div class="card cen" id="c">${tapa}</div></div><button class="p" id="v">Ver mi papel</button>`,{...X,'#v':()=>{if(v)return pasa(p,j+1,r);v=1;$('#c').innerHTML=papel(p,r,j);$('#v').textContent=j<p.n?'Ocultar y pasar el móvil':'Ocultar y empezar'}})}

function ruta(){limpia();const[k,a]=location.hash.slice(1).split('/'),j=JUEGOS[k];
  if(!j&&location.hash)history.replaceState(null,'',location.pathname);
  if(j){despierta();j[4](a)}else inicio()}
addEventListener('hashchange',ruta);ruta();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
