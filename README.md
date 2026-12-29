# PartyCola: juegos para la cola

Juegos de grupo para el móvil. La web es estática (GitHub Pages). Los grupos, los resultados y las partidas en directo van por un Worker de Cloudflare con un Durable Object por grupo (`servidor/cloudflare/`, plan gratis); `red.js` es su cliente. `servidor/*.py` es el servidor antiguo en AWS (pila `juegos-cola`, eu-central-1), que ya no usa la web. Las preguntas están en `datos.js`.

## La partida

`partida.js` es el juego principal: un botón «Jugar» lo abre en todos los móviles del grupo y van saliendo rondas distintas (preguntas, verdadero o falso, dibujo, palabra prohibida, mímica, canciones, El impostor y ¿A quién le pega más?). Las dos últimas necesitan cuatro móviles; El impostor ocupa dos entradas del plan, hablar (`i`) y votar (`w`). Al final hay premios y una imagen para compartir que se dibuja en el móvil. Al empezar se guarda en el servidor un plan con todas las rondas; cada móvil calcula la fase con la hora del servidor y manda solo lo que hace su persona. Los puntos salen del plan y de esos datos, así que todos los móviles ven lo mismo. Los ajustes (rondas y duración) se guardan en el grupo. Los juegos de un solo móvil están en `app.js`, en «Otros juegos». «En la frente» usa el sensor de inclinación (en iPhone pide permiso) y también funciona con botones.

Si cambia `servidor/cloudflare/`, se despliega antes de publicar la web. En cada publicación sube `cola-N` en `sw.js`.

## Página de presentación

`juegos-para-la-cola.html` y `jocs-per-a-la-cua.html` explican el juego a quien llega desde un buscador. Se editan a mano, con `presenta.css` y las capturas de `img/`. Si cambia el dominio, hay que cambiar las direcciones completas de esas páginas, `index.html` y `sitemap.xml`.

## Español y catalán

Cada móvil usa su idioma (el del teléfono o el elegido en la portada) y en un grupo se pueden mezclar. `app.js`, `partida.js`, `red.js` y `datos.js` están en español; `ca/` y `datos.ca.js` se generan y no se editan a mano. Tras cambiar textos o cartas:

1. `cd traduccion && npm i`
2. Textos de pantalla: `node genera.mjs lista` enseña lo que falta en `ui.ca.json`; `node genera.mjs` escribe `ca/`.
3. Cartas: `node trozos.mjs parte`, traducir en `ca/` según `GUIA.md` (mismo orden y número), `node trozos.mjs valida` y `node trozos.mjs junta`.
