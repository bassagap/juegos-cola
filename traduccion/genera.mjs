// Genera la versión catalana de app.js, partida.js y red.js cambiando solo los textos.
//   node traduccion/genera.mjs lista   → textos sin traducir
//   node traduccion/genera.mjs         → escribe ca/*.js (falla si falta alguno)
// La tabla traduccion/ui.ca.json va de cada trozo de texto en español a su traducción. Si es igual en los dos, o es una clave interna, se repite.
import { parse } from 'acorn'; import { full } from 'acorn-walk';
import { readFileSync as lee, writeFileSync as pon, existsSync, mkdirSync } from 'node:fs';
const R = new URL('..', import.meta.url).pathname, T = R + 'traduccion/ui.ca.json';
const tabla = existsSync(T) ? JSON.parse(lee(T, 'utf8')) : {}, falta = new Map(), usadas = new Set();
// Quita etiquetas, atributos y código: si no quedan letras, no hay nada que traducir
const texto = s => s.replace(/(aria-label|placeholder|title)="([^"]*)"?/g, '>$2<').replace(/<[^>]*>?/g, ' ').replace(/^[^<>]*>/, m => /="|^["\s\w:;%.()#-]*>$/.test(m) ? ' ' : m).replace(/&\w+;/g, ' ');
const hay = s => / y (\$1)?$|^ y |[¿¡]/.test(s) || /\p{L}{2}/u.test(texto(s)) && !/^[#.\w\-:/[\]="']*$/.test(s) || /^[A-ZÁÉÍÓÚÑ¿¡][\p{L}]+[.:…]?$/u.test(s);
for (const f of ['app.js', 'partida.js', 'red.js']) {
  const src = lee(R + f, 'utf8'), cam = [];
  full(parse(src, { ecmaVersion: 'latest' }), n => {
    const q = n.type === 'TemplateElement', s = q ? n.value.raw : n.type === 'Literal' && typeof n.value === 'string' ? n.value : null;
    if (s === null || !(s in tabla) && !hay(s)) return;
    if (!(s in tabla)) return falta.set(s, f);
    usadas.add(s); if (tabla[s] === s) return;
    cam.push([n.start, n.end, q ? tabla[s] : JSON.stringify(tabla[s])]);
  });
  let o = src; for (const [a, b, t] of cam.sort((x, y) => y[0] - x[0])) o = o.slice(0, a) + t + o.slice(b);
  if (!falta.size && process.argv[2] !== 'lista') { mkdirSync(R + 'ca', { recursive: true }); parse(o, { ecmaVersion: 'latest' }); pon(R + 'ca/' + f, o); }
}
if (process.argv[2] === 'lista') console.log(JSON.stringify([...falta.keys()], null, 0).replaceAll('","', '",\n"'));
else if (falta.size) { console.error('Faltan', falta.size, 'textos:\n' + [...falta.keys()].slice(0, 40).join('\n')); process.exit(1); }
// La traducción tiene que llevar las mismas etiquetas que el original
const marcas = s => (s.replace(/→|=>/g, '').match(/<\/?[a-z0-9]+|>|(?:id|class|style)="[^"]*"/g) || []).join('');
const rotas = [...usadas].filter(k => marcas(k) !== marcas(tabla[k])); if (rotas.length) { console.error('Etiquetas distintas en:\n' + rotas.join('\n')); process.exit(1); }
const sobran = Object.keys(tabla).filter(k => !usadas.has(k)); if (sobran.length && process.argv[2] === 'limpia') { sobran.forEach(k => delete tabla[k]); pon(T, JSON.stringify(tabla, null, 1) + '\n'); } else if (sobran.length) console.error('Ya no se usan (quítalos con «limpia»):', sobran.length);
