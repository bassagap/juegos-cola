// Idioma de este móvil: el elegido en la portada o, si no, el del móvil. Los textos catalanes están en ca/ y datos.ca.js (ver traduccion/)
const NOMBRES_CA={Dragones:'Dracs','Cóndores':'Còndors','Pirañas':'Piranyes','Búfalos':'Búfals',Todo:'Tot',Parque:'Parc',Navidad:'Nadal',Historia:'Història','Geografía':'Geografia','Arte y cultura':'Art i cultura',Ciencia:'Ciència','Cine y tele':'Cinema i tele',Deporte:'Esport',Comida:'Menjar',Refranes:'Refranys','¿Qué fue antes?':'Què va ser abans?','El intruso':"L'intrús",Palabras:'Paraules'},NOMBRES_ES=Object.fromEntries(Object.entries(NOMBRES_CA).map(x=>x.reverse()));
const IDIOMA=(()=>{let l;try{l=JSON.parse(localStorage.getItem('idioma'))}catch{}return l=='ca'||l=='es'?l:/^ca\b/i.test(navigator.language)?'ca':'es'})();
// Nombres de equipos y temas: en el grupo se guardan siempre en español, para que cuenten igual los móviles en los dos idiomas
const pasaA=(l,n)=>l=='ca'?NOMBRES_CA[n]||n.replace(/^Pareja (?=\d+$)/,'Parella '):NOMBRES_ES[n]||n.replace(/^Parella (?=\d+$)/,'Pareja ');
const pasaP=(l,p)=>({...p,equipos:p.equipos.map(e=>({...e,n:pasaA(l,e.n)})),cat:Object.fromEntries(Object.entries(p.cat||{}).map(([k,v])=>[pasaA(l,k),v]))});
// Las palabras prohibidas en directo salen en el idioma de quien empieza la partida
const tabuEn=async l=>new Function(await(await fetch(l=='ca'?'datos.ca.js':'datos.js')).text()+';return TABU')();
function cambiaIdioma(){const l=IDIOMA=='ca'?'es':'ca';try{localStorage.setItem('idioma',JSON.stringify(l));
  // Las partidas a medias de este móvil siguen, con los nombres en el otro idioma
  for(const k of Object.keys(localStorage).filter(k=>k.startsWith('p-'))){const p=JSON.parse(localStorage.getItem(k));if(!p?.T)continue;p.T.forEach(e=>e.n=pasaA(l,e.n));if(p.cat)p.cat=pasaA(l,p.cat);if(p.st)p.st=Object.fromEntries(Object.entries(p.st).map(([a,b])=>[pasaA(l,a),b]));localStorage.setItem(k,JSON.stringify(p))}}catch{}
  location.reload()}
const OTRO_IDIOMA=()=>`<button class="idi" id="idi" lang="${IDIOMA=='ca'?'es':'ca'}">${IDIOMA=='ca'?'Castellano':'Català'}</button>`;
document.documentElement.lang=IDIOMA;if(IDIOMA=='ca')document.title='PartyCola: jocs per a la cua';
for(const s of['qrcode.js','iconos.js',...(IDIOMA=='ca'?['datos.ca.js','ca/red.js','ca/mezcla.js','ca/app.js']:['datos.js','red.js','mezcla.js','app.js'])]){const e=document.createElement('script');e.src=s;e.async=false;document.head.append(e)}
