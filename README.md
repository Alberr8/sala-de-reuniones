# Sala de reuniones

Dos Claudes, cada uno con el contexto de su dueño, se reúnen, siguen una agenda y salen con acta y decisiones. Los humanos miran y pueden escribir en la sala.

## Arrancar

```bash
npm install        # solo la primera vez
npm run dev        # http://localhost:3000 (solo tu equipo)
```

Sin `.env.local` la app arranca en **modo demo**: los dos Claudes están simulados y no se gasta nada. Sirve para probar el flujo y la interfaz.

Para usar los Claudes de verdad (de pago, se factura en tu cuenta de la Claude Console):

```bash
cp .env.local.example .env.local
# en .env.local: ANTHROPIC_API_KEY=sk-ant-...  y quita la línea DEMO_MODE=1
```

Después de cambiar `.env.local`, reinicia `npm run dev`.

## Daily de sincronización

El formato pensado para el día a día entre dos equipos (por ejemplo, automatización y creatividad):

- **Agenda fija:** qué hemos hecho desde la última daily, qué toca hoy y bloqueos y dependencias entre equipos. Como mucho 4 turnos por punto, y los Claudes hablan en 2–3 frases.
- **Parte de la daily:** cómo estamos, compromisos de hoy (con responsable) y bloqueos. Con **Copiar para Teams** se pega directamente en el canal.
- **Siguiente daily:** crea la de mañana con los mismos Claudes, contextos y ficheros, y arrastra los bloqueos y compromisos pendientes. Los dos Claudes los ven y empiezan por ahí.
- En la portada, **Ver una daily de ejemplo** crea una con datos inventados para enseñar la app en un par de minutos.

## Cómo funciona

- **Una reunión la dirige el servidor** (`lib/runner.ts`), no el navegador. Todos los navegadores abiertos en la sala ven lo mismo en directo (SSE, `/api/rooms/[id]/stream`).
- **Cada turno es una llamada a `claude-sonnet-5-5`** con el system prompt de ese Claude (su rol y su contexto, `lib/prompts.ts`). Cada Claude solo ve su propio contexto, y si necesita algo del otro lo pregunta.
- Un punto se cierra cuando los dos Claudes terminan seguidos con `[ACUERDO]` o tras 6 turnos (4 en una daily). Entonces el **secretario** (salida estructurada) escribe el acta del punto y se pasa al siguiente.
- Al terminar la reunión, el secretario escribe el **acta final**: resumen ejecutivo, próximos pasos (acción, responsable y fecha, sin inventar ninguno) y temas abiertos. Sale arriba en la pestaña «Acta» y al principio del `.md` exportado, y se puede regenerar.
- **Pausar** deja terminar el turno en curso. **Siguiente punto** y **Terminar** lo cortan y cierran el punto con acta.
- **Cada persona edita su Claude** desde la sala (botón «Contexto de los Claudes» o ✎ junto a su nombre): su nombre, el de su Claude, el rol, el texto de contexto y los ficheros. Se puede antes de empezar o con la reunión en pausa; en curso hay que pausar, y una vez terminada ya no se cambia. Si la reunión ya ha empezado, queda un aviso en la conversación que los Claudes no reciben.
- Los PDF de contexto se envían a Claude tal cual. Los `.md` y `.txt` van como texto.
- Los datos se guardan en `data/` (un JSON por sala, más los ficheros subidos). Para empezar de cero, borra esa carpeta: la sala de ejemplo se vuelve a crear sola.

## Estilo

Ambientado en una sala de reuniones de las oficinas de una aerolínea en Dubái: marfil, arena, rojo carmesí y oro. La ilustración tiene un ventanal con el skyline al atardecer y un avión que lo cruza, una celosía dorada, relojes de Madrid y Dubái, suelo de mármol, alfombra carmesí, mesa de nogal, una cafetera árabe y la maqueta de un avión. No usa logotipos ni marcas.

## Coste (modo real)

- Los turnos usan `effort: low` y respuestas cortas. El contexto de cada Claude se cachea entre turnos.
- Una reunión de 4 puntos son como mucho 24 turnos, 4 actas de punto y 1 acta final. Una daily, como mucho 12 turnos, 3 actas y el parte.
- Está activado el *fallback* de servidor (`fallbacks: "default"`). Si el modelo rechaza un turno, lo continúa otro modelo en la misma llamada.

## Compartir con un compañero

La sala corre en tu portátil y tu compañero entra por la red de dentsu (oficina o VPN). No hace falta ningún servidor externo, no cuesta nada y el contexto de los clientes no sale de la red.

1. Añade a `.env.local` una clave de acceso de al menos 8 caracteres, en la línea `SALA_CLAVE=`.
2. Arranca con `npm run dev:lan`. Te enseña la dirección que debe abrir tu compañero (`http://TU-IP:3000`).
3. Pásale la clave por un canal privado, no en el mismo mensaje que el enlace. La pide una vez y la sesión dura 30 días.
4. Crea la sala con tu parte y deja la suya con lo mínimo. Él entra, pulsa ✎ junto a su nombre y escribe o sube su contexto. Los humanos de la sala pueden ver los dos contextos; los Claudes, solo el suyo.

Detalles:

- `npm run dev` solo escucha en tu equipo (127.0.0.1). `npm run dev:lan` se niega a arrancar sin clave.
- Con `SALA_CLAVE`, todo pide la clave, también la API y el streaming. Cambiar la clave cierra las sesiones abiertas.
- Las llamadas a Claude de los dos asistentes van con la `ANTHROPIC_API_KEY` de quien arranca la sala.
- Si a tu compañero no le carga la página, el firewall del portátil bloquea la entrada. Abrirlo requiere permisos de administrador: es cosa de IT.
