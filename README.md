# PartyCola: juegos para la cola

Juegos de grupo para el móvil. La web es estática (GitHub Pages). Los grupos, los resultados y las partidas en directo van por un Worker de Cloudflare con un Durable Object por grupo (`servidor/cloudflare/`, plan gratis); `red.js` es su cliente. `servidor/*.py` es el servidor antiguo en AWS (pila `juegos-cola`, eu-central-1), que ya no usa la web. Las preguntas están en `datos.js`.
