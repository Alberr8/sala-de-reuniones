# Changelog

Lo más reciente arriba. Cada entrada: fecha, qué cambió y cómo probarlo.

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
