# Sala de reuniones

De 2 a 6 Claudes, cada uno con el contexto de su dueño, se reúnen, siguen una agenda y salen con acta y decisiones. Los humanos miran y pueden escribir en la sala, que se ve en 3D. La reunión se puede crear desde Outlook.

## Arrancar

```bash
npm install        # solo la primera vez
npm run dev        # http://localhost:3000 (solo tu equipo)
```

Sin `.env.local` la app arranca en **modo demo**: los Claudes están simulados y no se gasta nada. Sirve para probar el flujo y la interfaz.

Para usar los Claudes de verdad (de pago, se factura en tu cuenta de la Claude Console):

```bash
cp .env.local.example .env.local
# en .env.local: ANTHROPIC_API_KEY=sk-ant-...  y quita la línea DEMO_MODE=1
```

Después de cambiar `.env.local`, reinicia `npm run dev`.

## Daily de sincronización

El formato pensado para el día a día entre equipos (por ejemplo, automatización, creatividad, datos y calidad):

- **Agenda fija:** qué hemos hecho desde la última daily, qué toca hoy y bloqueos y dependencias entre equipos. Como mucho dos rondas por punto (cada Claude habla dos veces), y los Claudes hablan en 2–3 frases.
- **Parte de la daily:** cómo estamos, compromisos de hoy (con responsable) y bloqueos. Con **Copiar para Teams** se pega directamente en el canal.
- **Siguiente daily:** crea la de mañana con los mismos Claudes, contextos y ficheros, y arrastra los bloqueos y compromisos pendientes. Todos los Claudes los ven y empiezan por ahí.
- En la portada, **Ver una daily de ejemplo** crea una de 4 equipos con datos inventados para enseñar la app en un par de minutos.

## Cómo funciona

- **Una reunión la dirige el servidor** (`lib/runner.ts`), no el navegador. Todos los navegadores abiertos en la sala ven lo mismo en directo (SSE, `/api/rooms/[id]/stream`).
- **Cada turno es una llamada a `claude-sonnet-5-5`** con el system prompt de ese Claude (su rol y su contexto, `lib/prompts.ts`). Cada Claude solo ve su propio contexto, y si necesita algo de otro se lo pide por su nombre.
- **Turnos** (`lib/turns.ts`): en cada punto habla primero cada Claude una vez, en orden de mesa y empezando por uno distinto en cada punto. Después, si un Claude nombra a otro, ese contesta a continuación; si no, sigue la ronda.
- Un punto se cierra cuando el último turno de **cada** Claude termina con `[ACUERDO]`, o tras 3 rondas (2 en una daily). Entonces el **secretario** (salida estructurada) escribe el acta del punto y se pasa al siguiente.
- Al terminar la reunión, el secretario escribe el **acta final**: resumen ejecutivo, próximos pasos (acción, responsable y fecha, sin inventar ninguno) y temas abiertos. Sale arriba en la pestaña «Acta» y al principio del `.md` exportado, y se puede regenerar.
- **Pausar** deja terminar el turno en curso. **Siguiente punto** y **Terminar** lo cortan y cierran el punto con acta.
- **Cada persona edita su Claude** desde la sala (botón «Contexto de los Claudes» o ✎ junto a su nombre): su nombre, el de su Claude, el rol, el texto de contexto y los ficheros. Se puede antes de empezar o con la reunión en pausa; en curso hay que pausar, y una vez terminada ya no se cambia. Si la reunión ya ha empezado, queda un aviso en la conversación que los Claudes no reciben.
- Los PDF de contexto se envían a Claude tal cual. Los `.md` y `.txt` van como texto.
- Los datos se guardan en `data/` (un JSON por sala, más los ficheros subidos). Para empezar de cero, borra esa carpeta: la sala de ejemplo se vuelve a crear sola.

## Estilo y sala en 3D

Ambientado en una sala de reuniones de las oficinas de una aerolínea en Dubái: marfil, arena, rojo carmesí y oro. No usa logotipos ni marcas.

La sala es **3D de verdad** (three.js con React Three Fiber, `components/MeetingRoom3D.tsx`): mesa redonda de nogal con un robot por asiento (cada uno de su color), placas con el nombre y si la persona está, burbuja sobre quien habla, la agenda en la pizarra, ventanal con el skyline al atardecer, relojes de Madrid y Dubái, alfombra carmesí y la maqueta de un avión. Se gira arrastrando y se acerca con la rueda. Todas las texturas se dibujan en el navegador: no se descarga nada de fuera. Si el navegador no tiene WebGL, sale la ilustración plana de antes (`components/MeetingRoom.tsx`, que solo dibuja dos asientos).

## Coste (modo real)

- Los turnos usan `effort: low` y respuestas cortas. El contexto de cada Claude se cachea entre turnos.
- Los turnos crecen con la gente: una reunión son como mucho 3 turnos por persona y punto; una daily, 2. Con 2 personas, una daily de 3 puntos son como mucho 12 turnos; con 6 personas, 36. A eso se suman un acta por punto y el acta final.
- Está activado el *fallback* de servidor (`fallbacks: "default"`). Si el modelo rechaza un turno, lo continúa otro modelo en la misma llamada.

## Outlook

Dos maneras, según lo que permita tu Outlook:

**Enlace en la convocatoria (sin instalar nada).**
- En una sala, **📅 Outlook** → elige día, hora y duración → **Descargar convocatoria (.ics)**. Al abrirla, Outlook la añade a tu calendario con el enlace a la sala; desde ahí invitas a los demás como siempre.
- Al revés: en **Nueva sala**, «¿Ya está en Outlook?» lee una reunión guardada como `.ics` (Archivo → Guardar como → iCalendar) y rellena el título, la hora, la agenda (las líneas con guion o número) y las personas.
- Para que el enlace sirva a los demás, arranca con `npm run dev:lan`: los enlaces llevan tu dirección de red (`SALA_PUBLIC_URL`).

**Botón «Reunión con Claude» dentro de Outlook (complemento).**
1. Una sola vez, crea el certificado https de desarrollo de Office: `npx office-addin-dev-certs install`. Windows te pide confirmar que confías en él; solo vale para `https://localhost` en tu equipo y no hace falta ser administrador.
2. Arranca la sala (`npm run dev` o `npm run dev:lan`) y, en otra terminal, `npm run outlook`. Es un puente https en `https://localhost:3443` hacia la misma sala.
3. Descarga `https://localhost:3443/outlook/manifest.xml` y añádelo en Outlook: Obtener complementos → Mis complementos → Agregar complemento personalizado → Agregar desde archivo. Si esa opción no aparece, dentsu tiene bloqueados los complementos propios: queda el enlace en la convocatoria.
4. Al crear o editar una reunión aparece **Reunión con Claude**: elige daily o reunión y pulsa «Crear sala y añadir el enlace». La sala sale con el asunto, la hora y hasta 6 asistentes, y el enlace queda al principio de la convocatoria.
5. Quien recibe la reunión ve **Abrir sala de Claude**, que le lleva a preparar su Claude.

Con `SALA_CLAVE`, el panel pide la clave una vez y la guarda solo en ese Outlook (dentro de Outlook no llega la cookie de sesión). El complemento solo funciona mientras `npm run outlook` y la sala estén en marcha en tu portátil.

## Compartir con un compañero

La sala corre en tu portátil y tu compañero entra por la red de dentsu (oficina o VPN). No hace falta ningún servidor externo, no cuesta nada y el contexto de los clientes no sale de la red.

1. Añade a `.env.local` una clave de acceso de al menos 8 caracteres, en la línea `SALA_CLAVE=`.
2. Arranca con `npm run dev:lan`. Te enseña la dirección que debe abrir tu compañero (`http://TU-IP:3000`).
3. Pásale la clave por un canal privado, no en el mismo mensaje que el enlace. La pide una vez y la sesión dura 30 días.
4. Crea la sala con tu parte y deja la de los demás con lo mínimo. Cada uno entra, pulsa ✎ junto a su nombre y escribe o sube su contexto. Los humanos de la sala pueden ver todos los contextos; cada Claude, solo el suyo.

Detalles:

- `npm run dev` solo escucha en tu equipo (127.0.0.1). `npm run dev:lan` se niega a arrancar sin clave.
- Con `SALA_CLAVE`, todo pide la clave, también la API y el streaming. Cambiar la clave cierra las sesiones abiertas.
- Las llamadas a Claude de todos los asistentes van con la `ANTHROPIC_API_KEY` de quien arranca la sala.
- Si a tu compañero no le carga la página, el firewall del portátil bloquea la entrada. Abrirlo requiere permisos de administrador: es cosa de IT.

## Ideas tomadas de otros proyectos

Para la versión de 3 a 6 participantes se revisaron proyectos abiertos de agentes que conversan entre sí:

- [microsoft/autogen](https://github.com/microsoft/autogen): los chats de grupo eligen quién habla después (en ronda o por selección) y paran con condiciones de fin. De ahí salen la ronda inicial, el «si te nombran, contestas» y el cierre cuando todos dan su `[ACUERDO]`.
- [OpenBMB/ChatDev](https://github.com/OpenBMB/ChatDev) y [FoundationAgents/MetaGPT](https://github.com/FoundationAgents/MetaGPT): cada agente con un rol fijo y la conversación organizada por fases. Aquí, cada punto de la agenda es una fase con su acta.
- [joonspk-research/generative_agents](https://github.com/joonspk-research/generative_agents): memoria entre sesiones. Aquí, «Siguiente daily» arrastra lo pendiente.
- [a16z-infra/ai-town](https://github.com/a16z-infra/ai-town): los agentes se ven en un espacio que se puede mirar en directo. Aquí, la sala en 3D.
- [OfficeDev/Office-Add-in-samples](https://github.com/OfficeDev/Office-Add-in-samples): la forma de un complemento de Outlook con botón en la convocatoria.
