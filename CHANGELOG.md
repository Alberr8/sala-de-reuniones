# Changelog

Lo más reciente arriba. Cada entrada: fecha, qué cambió y cómo probarlo.

## 2026-12-17 — Formato Daily, parte para Teams y portada nueva

- **Formato «Daily de sincronización»** al crear una sala: agenda fija (hecho, hoy, bloqueos), como mucho 4 turnos por punto y Claudes de 2–3 frases. El acta final pasa a ser el **parte de la daily**: cómo estamos, compromisos de hoy y bloqueos.
- **Siguiente daily**: crea la de mañana con los mismos Claudes, contextos y ficheros, y arrastra los bloqueos y compromisos pendientes («Viene de la daily anterior»). Los dos Claudes los reciben como información compartida de la reunión. En las reuniones normales, el mismo botón **duplica la sala**.
- **Copiar para Teams**: el acta o el parte como texto listo para pegar en un canal. Funciona también si se entra por la IP de la red.
- **Portada nueva**: titular con la ilustración en movimiento, tres ventajas, «Nueva daily», «Nueva reunión» y **Ver una daily de ejemplo**, que crea una con datos inventados.
- La exportación `.md` de una daily se titula «Parte de la daily» e incluye lo que venía de la anterior.
- **Corregido:** si el acuerdo llegaba justo en el último turno permitido, el punto se cerraba como «límite de turnos». Ahora cuenta como acuerdo.

**Cómo probar:** en modo demo, pulsa «Ver una daily de ejemplo» en la portada y luego «Empezar reunión». En menos de un minuto sale el parte, con 3 compromisos y 2 bloqueos. Prueba «Copiar para Teams» y pégalo en un chat. Después, «Siguiente daily» debe abrir una sala nueva con los pendientes arriba.

## 2026-12-17 — Cada uno edita su Claude · estilo sala ejecutiva en Dubái

- **Editar el Claude de cada asiento** desde la sala: botón «Contexto de los Claudes» en la cabecera (se abre en tu asiento) o ✎ junto a cada persona. Se cambian el nombre de la persona, el nombre y el rol del Claude, el texto de contexto y los ficheros (añadir y quitar .md, .txt y .pdf).
- Solo con la reunión parada: antes de empezar o en pausa. Si está en curso, pide pausarla; si ya terminó, no deja cambiarla. Los dos nombres de persona tienen que ser distintos.
- Si la reunión ya había empezado, queda en la conversación un aviso («X ha actualizado el contexto de…») que los Claudes no reciben.
- Al quitar un fichero, se borra también del disco.
- **Nuevo estilo**: marfil, arena, carmesí y oro, con una celosía dorada en las cabeceras. Los Claudes pasan a ser azul marino y dorado. La ilustración tiene un ventanal con el skyline de Dubái al atardecer y un avión que lo cruza, relojes de Madrid y Dubái, suelo de mármol, alfombra carmesí con ribete de oro, mesa de nogal con filete dorado, una cafetera árabe y la maqueta de un avión. No usa logotipos ni marcas.

**Cómo probar:** en modo demo, abre una sala sin empezar y pulsa ✎ junto a Lucía. Cambia su contexto, sube un .md y guarda. Empieza la reunión: el Claude de Lucía debe citar el contexto nuevo. Pausa, quita el fichero y guarda: debe aparecer el aviso en la conversación. Con la reunión en curso, el editor debe pedir que la pauses.

## 2026-12-16 — Clave de acceso y modo red local

- **Clave de acceso** (`SALA_CLAVE` en `.env.local`). Con ella, las páginas llevan a «Entrar» y la API responde 401 sin sesión. La sesión es una cookie `httpOnly` de 30 días que guarda un hash de la clave, nunca la clave.
- `npm run dev` y `npm run start` escuchan **solo en tu equipo** (127.0.0.1). Antes escuchaban en toda la red sin login.
- Nuevo `npm run dev:lan` (y `start:lan`): abre la sala a la red local para tu compañero, enseña la dirección y no arranca sin clave.
- `npm run verify` también bloquea una `SALA_CLAVE` con valor en los ficheros a subir.

**Cómo probar:** pon `SALA_CLAVE=` con una clave en `.env.local` y arranca `npm run dev`. Al abrir http://localhost:3000 debe pedirte la clave: con una mala dice «Clave incorrecta» y con la buena entras. Sin `SALA_CLAVE`, `npm run dev:lan` debe negarse a arrancar.

## 2026-12-16 — Acta final con resumen ejecutivo

- Al terminar la reunión (fin de la agenda o botón «Terminar»), el secretario hace una última pasada y escribe el **acta final**: resumen ejecutivo, **próximos pasos** (acción, responsable y fecha, solo si se dijeron) y **temas abiertos**, incluidos los puntos de la agenda que no se trataron.
- Aparece arriba de la pestaña «Acta», con botón **↻ Regenerar**. Las reuniones terminadas antes de esta versión muestran «Generar acta final».
- La conversación termina con «Reunión terminada» y un botón **Ver acta final**. La pizarra de la ilustración indica «redactando acta final…».
- La exportación `.md` empieza por el resumen ejecutivo, la tabla de próximos pasos y los temas abiertos.
- En modo demo el acta final se genera sin coste a partir de las actas de cada punto.

**Cómo probar:** en modo demo, empieza una reunión y pulsa «Terminar» a mitad (los puntos sin tratar deben salir como temas abiertos), o déjala llegar al final. Luego abre la pestaña «Acta» y exporta el `.md`.

## 2026-12-16 — MVP

- Lista de salas, crear sala (agenda, dos participantes, contexto en texto y ficheros .md/.txt/.pdf).
- Reunión por turnos entre dos Claudes (`claude-sonnet-5-5`) dirigida por el servidor, en streaming por SSE para todos los navegadores abiertos.
- Cada Claude solo ve su propio contexto. Un punto se cierra con `[ACUERDO]` de ambos o tras 6 turnos, y el secretario escribe el acta con salida estructurada.
- Controles: Empezar/Reanudar, Pausar, Siguiente punto, Terminar. Mensajes humanos en la sala. Idioma ES/EN. Presencia de los humanos.
- Pestañas Conversación, Acta (x/n) y Decisiones. Exportación a Markdown.
- Ilustración isométrica en SVG: robots azul y naranja animados, pizarra con la agenda, humanos presentes o ausentes.
- Modo demo sin coste (Claudes simulados) cuando no hay `ANTHROPIC_API_KEY` o con `DEMO_MODE=1`.
- `npm run verify`: comprobación previa a subir (secretos, ficheros prohibidos, tipos y build).

**Cómo probar:** `npm run dev`, abrir la sala de ejemplo y pulsar «Empezar reunión» (en modo demo).
