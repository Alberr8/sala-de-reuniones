# Changelog

Lo más reciente arriba. Cada entrada: fecha, qué cambió y cómo probarlo.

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
