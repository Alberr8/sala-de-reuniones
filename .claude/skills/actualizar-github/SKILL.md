---
name: actualizar-github
description: >
  Sube las novedades de Sala de reuniones a GitHub (Alberr8/sala-de-reuniones) después de
  revisarlas como ingeniero y como project manager: revisa el diff, pasa npm run verify,
  actualiza CHANGELOG.md y README, y hace commit y push a main. Usar SIEMPRE que Alberto diga
  "sube a GitHub", "actualiza GitHub", "publica los cambios", "commit y push", "guarda esto en el
  repo", y ofrecerla al terminar cada mejora de este proyecto. Nunca llama a la API de Claude ni
  despliega nada.
---

# Actualizar GitHub — Sala de reuniones

Dos papeles, en este orden. El **ingeniero** demuestra que el cambio funciona y no filtra nada; el
**project manager** decide si está completo y bien contado. Si cualquiera encuentra un bloqueo,
**se para y se informa**: no se sube "casi bien".

Todo desde la raíz del proyecto (`C:\Users\ariesg02\sala-de-reuniones`).

**Reglas fijas** (portátil corporativo de dentsu):
- No gastar: nada de llamadas reales a la API de Claude para "probar". Se prueba en modo demo (`DEMO_MODE=1`).
- Nada que pida permisos de administrador, instalaciones globales o cambios de firewall.
- Repo privado. No cambiar la visibilidad, no invitar a nadie y no crear ramas remotas si Alberto no lo pide.

---

## 0. Pre-vuelo

```bash
git rev-parse --show-toplevel        # → .../sala-de-reuniones
git remote get-url origin            # → https://github.com/Alberr8/sala-de-reuniones.git
git branch --show-current            # → main
```

Si el remoto no es ese, parar y preguntar.

## 1. Sincronizar

```bash
git fetch origin
git status -sb                       # ¿behind?
```

Si hay commits remotos (por ejemplo, de un compañero) y cambios locales: `git stash`, luego
`git pull --rebase origin main` y `git stash pop`. Si hay conflicto, **parar** y enseñar qué trae
cada lado. Mencionar en el informe los commits que han llegado.

## 2. Ingeniero: revisar el diff

```bash
git status --porcelain
git diff                             # y git diff --cached si ya había algo en staging
```

Leer **todo** el diff, no solo la lista de ficheros. Buscar:

- Restos de depuración: `console.log` nuevos fuera del manejo de errores, `debugger`, textos de prueba.
- **Modelo**: sigue siendo `claude-sonnet-5-5` en `lib/claude.ts`, salvo que Alberto pidiera otro.
- **Modo demo**: `isDemo()` sigue activándose sin clave o con `DEMO_MODE=1`. Si se tocó
  `lib/claude.ts`, la nueva ruta real tiene su equivalente en `lib/demo.ts`.
- **Aislamiento de contexto**: ningún cambio en `lib/prompts.ts` ni en `lib/claude.ts` mete el
  contexto de un Claude en el prompt del otro.
- Ficheros que no deben subirse: `data/`, `.env.local`, capturas con datos reales, `.zip`, PDFs de contexto.

## 3. Ingeniero: verificar

```bash
npm run verify
```

Comprueba ficheros prohibidos, secretos, TypeScript y build. Debe terminar en `✓ All checks passed`.
Cualquier `✗` bloquea la subida.

Si el cambio es visible en la interfaz, probarlo en modo demo con `npm run dev`. Si es la
sala (`components/MeetingRoom3D.tsx` o `MeetingRoom.tsx`), hacer una captura con Edge headless
(playwright-core, `channel: "msedge"`, `waitUntil: "load"` porque el SSE no deja la red en reposo)
y mirarla. Decir en el informe qué se probó y qué no.

## 4. Project manager: ¿está completo?

- [ ] **Alcance**: el diff contiene solo lo que se pidió. Lo ajeno va en otro commit o se queda fuera.
- [ ] **CHANGELOG.md**: entrada nueva arriba, con la fecha de hoy (AAAA-MM-DD), qué cambió en
      lenguaje de usuario y **Cómo probar**.
- [ ] **README.md**: refleja el nuevo estado (arranque, `.env.local`, funcionamiento y coste).
- [ ] **CLAUDE.md**: si cambia una regla del proyecto, se actualiza.
- [ ] **Nada sensible**: sin claves, sin datos reales de clientes ni de campañas.

## 5. Commit

Añadir rutas explícitas, nunca `git add -A` a ciegas:

```bash
git add <rutas revisadas> CHANGELOG.md
git diff --cached --stat             # última mirada
```

Mensaje: `<área>: <resumen en imperativo>`, con área ∈ `sala`, `reunion`, `ilustracion`, `api`,
`demo`, `docs`, `tools`, `repo`. En el cuerpo, el porqué. Usar heredoc para el mensaje multilínea
y terminar con la línea de atribución que indique el sistema (Co-Authored-By).

Si algo falla después del commit, arreglarlo y hacer **un commit nuevo**: nunca `--amend` de algo
ya subido, nunca `--no-verify`, nunca `push --force`.

## 6. Push e informe

```bash
git push origin main
git log -1 --oneline
```

Informe final, breve y en español:
- Qué se ha subido (commit y enlace `https://github.com/Alberr8/sala-de-reuniones/commit/<sha>`).
- Resultado de `npm run verify` y qué se probó a mano (o qué no se pudo probar).
- Commits que llegaron del remoto, si los hubo.
- Siguiente paso sugerido.
