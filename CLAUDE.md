@AGENTS.md

# Sala de reuniones

Web app (Next.js App Router + TypeScript + Tailwind v4) donde de 2 a 6 Claudes se reúnen sobre una
agenda y salen con acta y decisiones. Ver `README.md` para el funcionamiento.

## Reglas del proyecto

- **Coste cero al probar.** Se prueba siempre en modo demo (`DEMO_MODE=1`, Claudes simulados en
  `lib/demo.ts`). Nunca llamar a la API real de Claude salvo que Alberto lo pida explícitamente.
- **Portátil corporativo (dentsu).** Nada de permisos de administrador, instalaciones globales ni
  cambios de firewall. Para capturas, Edge headless vía playwright-core (sin instalar navegadores).
- **Outlook:** `app/outlook/*` y `public/outlook/` quedan fuera del proxy y nunca devuelven datos de salas; todo lo que crea o lee salas va por `/api` con `denied()`.
- **Modelo:** `claude-sonnet-5-5` (elegido por Alberto), definido en `lib/claude.ts`.
- **Aislamiento:** cada Claude solo recibe su propio contexto (`lib/prompts.ts`). No romperlo.
- **Toda función real tiene su versión demo**, para que la app siga siendo usable sin clave.
- **Acceso:** nunca exponer la sala en la red sin `SALA_CLAVE` (`npm run dev` escucha en 127.0.0.1). Toda ruta nueva de API empieza con `denied()`.
- **Subir a GitHub** solo con la skill `actualizar-github` (`npm run verify` + CHANGELOG + push).

## Mapa

- `lib/runner.ts`: bucle de la reunión en el servidor (estados, secretario); `lib/turns.ts`: quién habla y cuándo se cierra un punto (sin imports de servidor, se puede probar con tsx).
- `lib/claude.ts`: llamadas al SDK (turno en streaming, acta estructurada) y el interruptor del modo demo.
- `lib/store.ts`: un JSON por sala en `data/rooms/`, ficheros en `data/uploads/`, bus de eventos.
- `app/api/rooms/**`: crear, control, mensaje, SSE (`stream`) y exportación.
- `proxy.ts` + `lib/auth.ts` / `lib/auth-core.ts`: clave de acceso (`SALA_CLAVE`); cada ruta de API la vuelve a comprobar con `denied()`.
- `app/api/rooms/[id]/participants/[seat]` + `components/SeatEditor.tsx`: editar el Claude de un asiento (solo con la reunión parada). `lib/uploads.ts` valida los ficheros.
- `lib/daily.ts`: formato Daily (agenda fija, título con fecha, pendientes para la siguiente); `lib/teams.ts`: texto para Teams; `app/api/rooms/[id]/duplicate` y `app/api/rooms/sample`.
- `tools/lan.mjs`: `npm run dev:lan`, abre la sala a la red solo si hay clave.
- `components/RoomView.tsx` (sala); `components/RoomStage.tsx` elige `MeetingRoom3D.tsx` (three.js, de 2 a 6 asientos) o, sin WebGL, `MeetingRoom.tsx` (SVG plano, solo 2 asientos). Colores por asiento en `lib/seats.ts`.
- Outlook: `lib/ics.ts` (crear y leer .ics), `app/api/rooms/[id]/ics`, `app/api/outlook/room`, `app/outlook/*` (manifiesto y estado, fuera del proxy) y `public/outlook/` (panel del complemento). `tools/outlook.mjs`: puente https en localhost:3443.
- Paleta en `app/globals.css`: `crimson` (acciones), `gold` y un color `robo-*` por asiento (navy, gold, teal, plum, moss, copper). Sin logotipos ni marcas de terceros.
