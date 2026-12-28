# Cómo se traduce al catalán

Juegos de grupo para gente de 20 a 67 años. Se leen en voz alta, así que cada frase tiene que sonar a catalán hablado de Cataluña, correcto y natural, no a calco del español.

- Trabaja de `traduccion/es/<trozo>.json` a `traduccion/ca/<trozo>.json`: **mismo número de entradas y mismo orden**, una por línea. Dos móviles calculan la misma baraja por posición.
- Catalán central, normativa del IEC, tuteo. Solo «?» y «!» de cierre. Comillas «». Los apóstrofos rectos ('). L·l con punto volado. Nada de barbarismos (bueno, vale, tonteria…).
- Títulos de películas, series y libros: el título catalán cuando es de uso corriente (La guerra de les galàxies, El rei lleó); si no, el español o el original que la gente conoce. Canciones y artistas, sin traducir. Topónimos y nombres históricos, en su forma catalana (Terol, Saragossa, Londres, Lleonard da Vinci, Felip II).
- No cambies los hechos. Si una pregunta en español está mal o es ambigua, tradúcela bien y apúntalo en el informe.
- Lo que depende del idioma **se adapta, no se traduce**: refranes, juegos de palabras, sinónimos, anagramas, letras que faltan, número de letras, rimas. Si no tiene equivalente, pon otra entrada catalana de la misma dificultad y categoría, de la que estés seguro al cien por cien.
- Las cuatro opciones (correcta en la primera posición) tienen que ser distintas, plausibles y del mismo estilo, y solo una puede ser cierta. Al traducir, que ninguna opción falsa se vuelva correcta.

## Formatos

- `trivial-N`: `[categoría, pregunta, correcta, falsa, falsa, falsa, generación]`. La generación (T, M, J, N) no se toca. Categorías: Parque→Parc, Navidad→Nadal, Historia→Història, Geografía→Geografia, Arte y cultura→Art i cultura, Cultura general→Cultura general, Ciencia→Ciència, Cine y tele→Cinema i tele, Música→Música, Deporte→Esport, Comida→Menjar, Refranes→Refranys, Emojis→Emojis, ¿Qué fue antes?→Què va ser abans?, El intruso→L'intrús, Palabras→Paraules.
- `vf`: `[frase, 1 verdad / 0 mentira, explicación]`.
- `palabras` (impostor): `[palabra, pista]`. La pista es una palabra o dos, relacionada pero que no delate.
- `tabu`: `[palabra, prohibida×4]`. Las prohibidas son las primeras que diría un catalanohablante, sin repetir la palabra ni entre sí.
- `probable`: completa «A qui li escau més …?» (p. ej. "perdre el mòbil"). Empieza en minúscula y sin signos.
- `nunca`: completa «Jo mai …». Escribe la frase desde el «no»: "no he copiat en un examen", "no m'he adormit al cinema". Minúscula y sin punto.
- `prefieres`: `[a, b]`. `bomba` y `telepatia`: categoría o pista corta («Una cosa que…», mejor que «Algo que»).
- `dibuja`: palabras para dibujar y adivinar **escribiéndolas**: una sola forma clara, sin artículo, y sin que sea idéntica a otra entrada. `mimica`: lo mismo para hacer mímica.
- `tararea`: `[canción, artista]`. Títulos y artistas reales se dejan igual; solo se traducen descripciones o canciones populares con versión catalana conocida.

Comprueba con `node traduccion/trozos.mjs valida <trozo>`. Los avisos se revisan uno a uno; una «ñ» en un nombre propio es correcta.
