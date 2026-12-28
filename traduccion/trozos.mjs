// node traduccion/trozos.mjs parte        → traduccion/es/*.json, por trozos (para traducir)
// node traduccion/trozos.mjs valida [id]  → comprueba traduccion/ca/*.json contra traduccion/es
// node traduccion/trozos.mjs junta        → escribe datos.ca.js, en el mismo orden que datos.js
import { readFileSync as lee, writeFileSync as pon, existsSync, mkdirSync, readdirSync } from 'node:fs';
const R = new URL('..', import.meta.url).pathname, D = R + 'traduccion/', N = ['TRIVIAL','VF','PALABRAS','TABU','PROBABLE','NUNCA','PREFIERES','BOMBA','DIBUJA','MIMICA','TARAREA','TELEPATIA'];
const J = f => JSON.parse(lee(f, 'utf8')), datos = () => new Function(lee(R + 'datos.js', 'utf8') + `;return{${N}}`)();
const llano = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const linea = a => '[\n' + a.map(x => JSON.stringify(x)).join(',\n') + '\n]\n';
function trozos() { const d = datos(), o = {};
  for (const n of N) { const L = n == 'TRIVIAL' ? 110 : 1e4; for (let i = 0; i * L < d[n].length; i++) o[n.toLowerCase() + (n == 'TRIVIAL' ? '-' + (i + 1) : '')] = d[n].slice(i * L, i * L + L); } return o; }
function mira(id, es, ca) { const m = [], n = id.split('-')[0], di = (i, t) => m.push(`${id}[${i}] ${t}: ${JSON.stringify(ca[i])}`);
  if (ca.length != es.length) m.push(`${id}: ${ca.length} entradas en vez de ${es.length}`);
  es.forEach((e, i) => { const c = ca[i]; if (c === undefined) return;
    if (Array.isArray(e) != Array.isArray(c) || Array.isArray(e) && e.length != c.length) return di(i, 'forma distinta');
    const l = [c].flat(); if (l.some((x, k) => typeof x != typeof [e].flat()[k] || typeof x == 'string' && !x.trim())) di(i, 'tipo distinto o vacío');
    if (l.some(x => /ñ|[¿¡]|\bcion\b|ción\b/.test(x)) && n != 'tararea') di(i, 'ojo, parece español (ñ, ¿, ¡, -ción)');
    if (n == 'trivial') { if (new Set(c.slice(2, 6).map(llano)).size < 4) di(i, 'opciones repetidas'); if (c[6] != e[6]) di(i, 'cambia la generación'); }
    if (n == 'vf' && c[1] != e[1]) di(i, 'cambia la respuesta (¿a propósito?)');
    if (n == 'tabu') { const p = c.map(llano); if (new Set(p).size < p.length) di(i, 'prohibidas repetidas'); if (p.slice(1).some(x => p[0] == x)) di(i, 'la palabra está prohibida'); } });
  const v = new Map(); ca.forEach((c, i) => { const k = llano(String([c].flat()[n == 'trivial' ? 1 : 0])); if (v.has(k)) di(i, 'repetida con ' + v.get(k)); v.set(k, i); }); return m; }
const [q, id] = process.argv.slice(2), es = trozos();
if (q == 'parte') { mkdirSync(D + 'es', { recursive: true }); for (const k in es) pon(D + 'es/' + k + '.json', linea(es[k])); console.log(Object.entries(es).map(([k, v]) => k + ' ' + v.length).join('\n')); }
else { let mal = 0; const ca = {}; for (const k in es) { if (id && k != id) continue; const f = D + 'ca/' + k + '.json'; if (!existsSync(f)) { console.log('FALTA', k); mal++; continue; } ca[k] = J(f); const m = mira(k, es[k], ca[k]); mal += m.length; m.forEach(x => console.log(x)); }
  if (q == 'junta') { const falta = Object.keys(es).filter(k => !ca[k] || ca[k].length != es[k].length); if (falta.length) { console.error('No se puede juntar:', falta); process.exit(1); }
    pon(R + 'datos.ca.js', '// Generado con traduccion/trozos.mjs junta. Cámbialo en traduccion/ca/*.json\n' + N.map(n => `const ${n}=` + linea(Object.keys(ca).filter(k => k.split('-')[0] == n.toLowerCase()).flatMap(k => ca[k])).trimEnd() + ';').join('\n') + '\n'); }
  console.log(mal ? mal + ' avisos' : 'Todo bien'); }
