# PartyCola: juegos para la cola

Juegos de grupo para el móvil. La web es estática (GitHub Pages). Los grupos, los resultados y las partidas en directo van por un Worker de Cloudflare con un Durable Object por grupo (`servidor/cloudflare/`, plan gratis); `red.js` es su cliente. `servidor/*.py` es el servidor antiguo en AWS (pila `juegos-cola`, eu-central-1), que ya no usa la web. Las preguntas están en `datos.js`.

## Español y catalán

Cada móvil usa su idioma (el del teléfono o el elegido en la portada) y en un grupo se pueden mezclar. `app.js`, `mezcla.js`, `red.js` y `datos.js` están en español; `ca/` y `datos.ca.js` se generan y no se editan a mano. Tras cambiar textos o cartas:

1. `cd traduccion && npm i`
2. Textos de pantalla: `node genera.mjs lista` enseña lo que falta en `ui.ca.json`; `node genera.mjs` escribe `ca/`.
3. Cartas: `node trozos.mjs parte`, traducir en `ca/` según `GUIA.md` (mismo orden y número), `node trozos.mjs valida` y `node trozos.mjs junta`.
