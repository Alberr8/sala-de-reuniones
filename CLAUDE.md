@AGENTS.md

# Sala de reuniones

Web app (Next.js App Router + TypeScript + Tailwind v4) donde dos Claudes se reúnen sobre una
agenda y salen con acta y decisiones. Ver `README.md` para el funcionamiento.

## Reglas del proyecto

- **Coste cero al probar.** Se prueba siempre en modo demo (`DEMO_MODE=1`, Claudes simulados en
  `lib/demo.ts`). Nunca llamar a la API real de Claude salvo que Alberto lo pida explícitamente.
- **Portátil corporativo (dentsu).** Nada de permisos de administrador, instalaciones globales ni
  cambios de firewall. Edge headless no funciona: para ver la ilustración se renderiza el SVG a PNG.
- **Modelo:** `claude-sonnet-5-5` (elegido por Alberto), definido en `lib/claude.ts`.
- **Aislamiento:** cada Claude solo recibe su propio contexto (`lib/prompts.ts`). No romperlo.
- **Toda función real tiene su versión demo**, para que la app siga siendo usable sin clave.
- **Subir a GitHub** solo con la skill `actualizar-github` (`npm run verify` + CHANGELOG + push).

## Mapa

- `lib/runner.ts`: bucle de la reunión en el servidor (estados, turnos, secretario).
- `lib/claude.ts`: llamadas al SDK (turno en streaming, acta estructurada) y el interruptor del modo demo.
- `lib/store.ts`: un JSON por sala en `data/rooms/`, ficheros en `data/uploads/`, bus de eventos.
- `app/api/rooms/**`: crear, control, mensaje, SSE (`stream`) y exportación.
- `components/RoomView.tsx` (sala) y `components/MeetingRoom.tsx` (ilustración SVG isométrica).
