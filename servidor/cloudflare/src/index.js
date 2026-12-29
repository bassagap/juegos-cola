// Servidor de los juegos: un objeto por grupo guarda jugadores, resultados y la partida en marcha (x).
// Las rutas d y m son de las versiones cola-15 y anteriores.
// Los móviles mantienen un WebSocket: mandan cambios y reciben los de los demás. Las mismas rutas valen por HTTP.
import { DurableObject } from "cloudflare:workers";

const ORIGEN = "https://bassagap.github.io", DIA = 86400000;
const JUEGOS = new Set(["jugar", "mix", "duelo", "trivial", "dibuja", "parejas", "tabu", "pie", "bomba", "impostor", "frente"]);
const mal = () => { throw new Error("datos"); };
const num = (x, a, b) => { x = Math.trunc(Number(x)); return x >= a && x <= b ? x : mal(); };
const txt = (s, m) => String(s ?? "").trim().slice(0, m) || mal();
const nombre = s => String(s ?? "").replace(/[^\p{L}\p{N}_ .'-]/gu, "").trim().slice(0, 16) || mal();
const nuevo = () => crypto.randomUUID().replaceAll("-", "").slice(0, 12);
const VIVOS = new Set(["", "jugar", "duelo", "tabuvivo", "mix/vivo", "dibuja/vivo"]);
const permitido = (o, env) => o === ORIGEN || (env.LOCAL && /^http:\/\/127\.0\.0\.1:\d+$/.test(o || ""));

export default {
  async fetch(req, env) {
    const o = req.headers.get("origin"), m = /^\/(ws|g|d|m|x)\/([A-HJ-NP-Z2-9]{6})$/.exec(new URL(req.url).pathname);
    if (!permitido(o, env)) return new Response("no", { status: 403 });
    const cors = { "access-control-allow-origin": o, "access-control-allow-headers": "content-type", "access-control-allow-methods": "GET,POST", "access-control-max-age": "86400", "cache-control": "no-store" };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (!m) return Response.json({ error: "no existe" }, { status: 404, headers: cors });
    const g = env.GRUPO.get(env.GRUPO.idFromName(m[2]));
    if (m[1] === "ws") return req.headers.get("upgrade") === "websocket" ? g.fetch(req) : new Response("ws", { status: 426 });
    const cu = req.method === "POST" ? await req.text() : null;
    const r = await g.pide(m[1], cu);
    return Response.json(r.j, { status: r.st, headers: cors });
  },
};

export class Grupo extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.guardado = {};
    ctx.blockConcurrencyWhile(async () => {
      const a = await ctx.storage.list();
      this.g = a.get("g") || null; // {j:{minúsculas:{n,e}}}
      this.p = [...a].filter(([k]) => k.startsWith("p#")).map(([, v]) => v);
      this.d = a.get("d") || null; this.dp = a.get("dp") || {};
      this.m = a.get("m") || null; this.md = {};
      for (const [k, v] of a) if (k.startsWith("m#")) this.md[k.slice(2)] = v;
      this.x = a.get("x") || null; this.xd = {}; this.xg = {};
      for (const [k, v] of a) if (k.startsWith("x#")) this.xd[k.slice(2)] = v;
      this.fin = a.get("fin") || 0;
      // Los puntos del duelo viajan pegados a cada WebSocket: sobreviven a la hibernación sin escribir en disco
      for (const w of ctx.getWebSockets()) { const x = w.deserializeAttachment(); if (x && x.id === this.d?.id && !(this.dp[x.k]?.i > x.v.i)) this.dp[x.k] = x.v; }
      ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    });
  }
  async alarm() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); this.g = this.d = this.m = null; this.p = []; this.dp = {}; this.md = {}; this.x = null; this.xd = {}; this.fin = 0; }
  // El grupo se borra solo a los 90 días de la última partida; la fecha se mueve como mucho una vez al día
  caduca() { const f = Date.now() + 90 * DIA; if (f - this.fin > DIA) { this.fin = f; this.ctx.storage.put("fin", f); this.ctx.storage.setAlarm(f); } }

  estado(t) {
    const ahora = Date.now();
    if (t === "g") { const j = Object.values(this.g.j); return { ahora, jugadores: j.map(x => x.n), eq: Object.fromEntries(j.map(x => [x.n, x.e])), partidas: this.p, a: this.g.a || null, aj: this.g.aj || null }; }
    if (t === "d") return { ahora, s: this.d && { id: this.d.id, t0: this.d.t0 ?? null, q: this.d.q || [] }, p: Object.values(this.dp) };
    if (t === "x") return { ahora, s: this.x && { id: this.x.id, t0: this.x.t0 ?? null, plan: this.x.plan || null }, e: this.xd };
    return { ahora, s: this.m && { id: this.m.id, t0: this.m.t0 ?? null, plan: this.m.plan || null }, e: Object.values(this.md) };
  }
  pide(t, cu) { // devuelve {st, j}; el cambio se manda a los demás móviles
    try {
      if (!"gdmx".includes(t)) mal();
      const b = cu ? (cu.length > 30000 ? mal() : JSON.parse(cu)) : null;
      if (!this.g && !(t === "g" && b?.tipo === "grupo")) return { st: 404, j: { error: "no existe" } };
      if (!b) return { st: 200, j: this.estado(t) };
      const r = t === "g" ? this.grupo(b) : t === "d" ? this.duelo(b) : t === "x" ? this.partida(b) : this.mezcla(b);
      if (r.parche) { this.caduca(); this.avisa({ t: "xe", id: this.x.id, ...r.parche }); return { st: 200, j: this.quien ? { ahora: Date.now(), ok: 1 } : this.estado(t) }; }
      if (r.cambia) { this.caduca(); this.avisa(r.solo ? { t: "me", e: this.md[r.solo] , id: this.m.id } : { t, j: this.estado(t) }, this.quien); }
      return { st: r.st || 200, j: r.j || this.estado(t) };
    } catch { return { st: 400, j: { error: "datos" } }; }
  }
  avisa(x, menos) { const s = JSON.stringify(x); for (const w of this.ctx.getWebSockets()) if (w !== menos) try { w.send(s); } catch {} }

  grupo(b) {
    const S = this.ctx.storage;
    if (b.tipo === "grupo") { if (this.g) return { st: 409, j: { error: "ya existe" } }; this.g = { j: {} }; S.put("g", this.g); return { cambia: 1, j: { ok: 1 } }; }
    if (b.tipo === "quitar") { delete this.g.j[nombre(b.nombre).toLowerCase()]; S.put("g", this.g); return { cambia: 1, j: { ok: 1 } }; }
    if (b.tipo === "jugador") {
      const n = nombre(b.nombre), k = n.toLowerCase(); if (!this.g.j[k] && Object.keys(this.g.j).length >= 40) mal();
      this.g.j[k] = { n, e: num(b.e || 0, 0, 4) }; S.put("g", this.g); return { cambia: 1, j: { ok: 1 } };
    }
    // Alguien abre un juego: los demás móviles van detrás
    if (b.tipo === "juego") { if (!VIVOS.has(b.k)) mal();
      // Trivial y tabú comparten sitio, y la mezcla y el dibujo también: al cambiar de juego se empieza de cero
      if (b.k && b.k !== this.g.a?.k) {
        if (b.k === "duelo" || b.k === "tabuvivo") { this.d = null; this.dp = {}; S.delete(["d", "dp"]); this.avisa({ t: "d", j: this.estado("d") }); }
        else if (b.k !== "jugar") { S.delete(["m", ...Object.keys(this.md).map(k => "m#" + k)]); this.m = null; this.md = {}; this.avisa({ t: "m", j: this.estado("m") }); }
      }
      this.g.a = { k: b.k, por: b.por ? nombre(b.por) : "", t: Date.now() }; S.put("g", this.g); return { cambia: 1, j: { ok: 1 } }; }
    // Rondas y duración que quiere el grupo
    if (b.tipo === "ajustes") { this.g.aj = { r: String(b.r).replace(/[^qvdtmsip]/g, "").slice(0, 8), l: num(b.l, 0, 2) }; S.put("g", this.g); return { cambia: 1, j: { ok: 1 } }; }
    if (b.tipo !== "partida" || !JUEGOS.has(b.juego) || !/^[a-z0-9]{8,20}$/.test(b.id)) mal();
    if (this.p.some(p => p.id === b.id)) return { j: { ok: 1 } };
    if (this.p.length >= 500) return { st: 429, j: { error: "lleno" } };
    const equipos = b.equipos.slice(0, 20).map(q => ({ n: nombre(q.n), j: q.j.slice(0, 20).map(nombre), p: num(q.p, 0, 9999) })); if (!equipos.length) mal();
    const cat = Object.fromEntries(Object.entries(b.cat || {}).slice(0, 20).map(([k, v]) => [String(k).slice(0, 24), [num(v[0], 0, 999), num(v[1], 0, 999)]]));
    const ya = Math.trunc(Date.now() / 1000), t = b.t ? num(b.t, ya - 90 * 86400, ya + 60) : ya;
    const p = { id: b.id, t, juego: b.juego, equipos, cat }; this.p.push(p); S.put("p#" + b.id, p); return { cambia: 1, j: { ok: 1 } };
  }

  // Duelo: mismas reglas que servidor/directo.py
  duelo(b) {
    const S = this.ctx.storage, ya = Date.now(); let s = this.d;
    if (b.tipo === "empieza") {
      const q = b.q.slice(0, 15).map(f => [...f.slice(0, 6).map(x => txt(x, 200)), num(f[6], 0, 3)]);
      if (!q.length || s?.id !== b.id || s.t0) return {};
      this.d = { ...s, t0: ya + 9000, q }; S.put("d", this.d); return { cambia: 1 };
    }
    const n = txt(b.n, 16), eq = num(b.eq, 0, 4); let i = 0, p = 0, ok = 0;
    if (b.tipo === "entra") {
      if (num(b.v || 0, 0, 9) < 3) mal();
      if (!s || s.id === b.viejo || ya > (s.t0 ? s.t0 + (s.q.length * 40 + 90) * 1000 : s.c + 3600000)) { this.d = s = { id: nuevo(), c: ya }; this.dp = {}; S.put("d", s); }
    } else if (b.tipo === "punto" && s?.id === b.id) { i = num(b.i, 0, 15); p = num(b.p, 0, 15000); ok = num(b.ok, 0, 99); } else return {};
    const k = n.toLowerCase(), a = this.dp[k];
    if ((a || Object.keys(this.dp).length < 60) && (!a || a.i <= i)) {
      this.dp[k] = { n, eq, p, ok, i, v: 3 };
      this.quien?.serializeAttachment({ id: s.id, k, v: this.dp[k] });
      if (b.tipo === "entra" || !this.quien || i >= s.q?.length) { S.put("dp", this.dp); this.sucio = 0; } else this.sucio = 1;
    }
    // Si ya han respondido todos los que siguen jugando, la pregunta acaba ahora
    if (b.tipo === "punto" && i && s.t0 && s.q[0][0] !== "Tabú") {
      const f = s.t0 + ((i - 1) * 26 + 20) * 1000;
      if (ya + 800 < f && Object.values(this.dp).every(x => x.i >= i || x.i < i - 1)) { this.d = { ...s, t0: s.t0 - (f - ya - 800) }; S.put("d", this.d); }
    }
    return { cambia: 1 };
  }

  // Mezcla: mismas reglas que servidor/mezcla.py
  mezcla(b) {
    const S = this.ctx.storage, ya = Date.now(); let s = this.m;
    if (b.tipo === "entra") {
      if (!s || s.id === b.viejo || ya > s.c + 3600000) { S.delete(Object.keys(this.md).map(k => "m#" + k)); this.m = s = { id: nuevo(), c: ya }; this.md = {}; S.put("m", s); }
    } else if (s?.id !== b.id) return {};
    if (b.tipo === "empieza") { if (s.t0) return {}; this.m = { ...s, t0: ya + 8000, plan: b.plan }; S.put("m", this.m); return { cambia: 1 }; }
    if (b.tipo === "corta") { if (s.t0 !== num(b.t0, 0, 9e12)) return {}; this.m = { ...s, t0: s.t0 - num(b.ms, 1, 600000) }; S.put("m", this.m); return { cambia: 1 }; }
    const eq = num(b.eq, 1, 4);
    if (b.tipo === "suelta") { delete this.md[eq]; S.delete("m#" + eq); return { cambia: 1 }; }
    if (b.tipo !== "entra" && b.tipo !== "doc") mal();
    const n = num(b.n || 0, 0, 1e14), a = this.md[eq];
    if (a && (b.tipo === "entra" || a.n >= n)) return { cambia: b.tipo === "entra" };
    this.md[eq] = { eq, tel: String(b.tel).slice(0, 20), n, d: b.d || {} };
    // Los móviles repiten su documento entero cada pocos segundos: basta con guardarlo de vez en cuando
    if (b.tipo === "entra" || ya - (this.guardado[eq] || 0) > 30000) { this.guardado[eq] = ya; S.put("m#" + eq, this.md[eq]); }
    return { cambia: 1, solo: b.tipo === "doc" && eq };
  }

  // Partida: un documento por persona. Cada móvil manda solo lo que cambia y el servidor lo junta y lo reparte
  partida(b) {
    const S = this.ctx.storage, ya = Date.now(); let s = this.x;
    if (b.tipo === "entra") {
      const n = nombre(b.n), k = n.toLowerCase(), eq = num(b.eq, 1, 4), tel = String(b.tel).slice(0, 20);
      if (!s || s.id === b.viejo) { S.delete(Object.keys(this.xd).map(k => "x#" + k)); this.x = s = { id: nuevo(), c: ya }; this.xd = {}; S.put("x", s); }
      if (!this.xd[k] && Object.keys(this.xd).length >= 40) mal();
      this.xd[k] = { a: {}, ...this.xd[k], n, eq, tel, h: ya }; S.put("x#" + k, this.xd[k]); return { cambia: 1 };
    }
    if (!s || s.id !== b.id) return {};
    if (b.tipo === "empieza") { if (s.t0) return {}; this.x = { ...s, t0: ya + 6000, plan: b.plan }; S.put("x", this.x); return { cambia: 1 }; }
    if (b.tipo === "corta") { if (s.t0 !== num(b.t0, 0, 9e12)) return {}; this.x = { ...s, t0: s.t0 - num(b.ms, 1, 900000) }; S.put("x", this.x); return { cambia: 1 }; }
    if (b.tipo !== "doc") mal();
    const k = nombre(b.n).toLowerCase(), d = this.xd[k]; if (!d || d.tel !== b.tel) return {};
    const p = { h: ya, eq: num(b.eq, 1, 4), ...(b.a ? { a: b.a } : {}), ...(b.z !== undefined ? { z: b.z } : {}) };
    this.xd[k] = { ...d, ...p, a: { ...d.a, ...b.a } };
    if (ya - (this.xg[k] || 0) > 15000) { this.xg[k] = ya; S.put("x#" + k, this.xd[k]); }
    return { parche: { k, e: p } };
  }

  async fetch() {
    if (this.ctx.getWebSockets().length >= 80) return new Response("lleno", { status: 429 });
    const [c, s] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(s);
    return new Response(null, { status: 101, webSocket: c });
  }
  webSocketMessage(w, x) {
    let a; try { a = typeof x === "string" && x.length < 40000 && JSON.parse(x); } catch {} if (!a) return w.close(1003);
    if (a.t === "hora") return w.send(JSON.stringify({ r: a.r, st: 200, j: { ahora: Date.now() } }));
    if (a.t === "todo") return w.send(JSON.stringify({ r: a.r, st: this.g ? 200 : 404, j: this.g ? { ahora: Date.now(), g: this.estado("g"), d: this.estado("d"), m: this.estado("m"), x: this.estado("x") } : {} }));
    this.quien = w; const r = this.pide(String(a.t), a.b ? JSON.stringify(a.b) : null); this.quien = null;
    w.send(JSON.stringify({ r: a.r, ...r }));
  }
  webSocketClose(w, c) { if (this.sucio) { this.sucio = 0; this.ctx.storage.put("dp", this.dp); } try { w.close(c === 1006 ? 1000 : c); } catch {} }
  webSocketError() {}
}
