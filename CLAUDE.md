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
- **Acceso:** nunca exponer la sala en la red sin `SALA_CLAVE` (`npm run dev` escucha en 127.0.0.1). Toda ruta nueva de API empieza con `denied()`.
- **Subir a GitHub** solo con la skill `actualizar-github` (`npm run verify` + CHANGELOG + push).

## Mapa

- `lib/runner.ts`: bucle de la reunión en el servidor (estados, turnos, secretario).
- `lib/claude.ts`: llamadas al SDK (turno en streaming, acta estructurada) y el interruptor del modo demo.
- `lib/store.ts`: un JSON por sala en `data/rooms/`, ficheros en `data/uploads/`, bus de eventos.
- `app/api/rooms/**`: crear, control, mensaje, SSE (`stream`) y exportación.
- `proxy.ts` + `lib/auth.ts` / `lib/auth-core.ts`: clave de acceso (`SALA_CLAVE`); cada ruta de API la vuelve a comprobar con `denied()`.
- `app/api/rooms/[id]/participants/[seat]` + `components/SeatEditor.tsx`: editar el Claude de un asiento (solo con la reunión parada). `lib/uploads.ts` valida los ficheros.
- `lib/daily.ts`: formato Daily (agenda fija, título con fecha, pendientes para la siguiente); `lib/teams.ts`: texto para Teams; `app/api/rooms/[id]/duplicate` y `app/api/rooms/sample`.
- `tools/lan.mjs`: `npm run dev:lan`, abre la sala a la red solo si hay clave.
- `components/RoomView.tsx` (sala) y `components/MeetingRoom.tsx` (ilustración SVG isométrica, sala ejecutiva en Dubái).
- Paleta en `app/globals.css`: `crimson` (acciones), `gold`, `robo-navy` (Claude A) y `robo-gold` (Claude B). Sin logotipos ni marcas de terceros.
