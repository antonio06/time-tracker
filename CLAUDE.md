# time-tracker

Timesheet mensual: tareas por mes, horas por día, totales por semana/mes y exportación a Excel (exceljs).
React 19 + TypeScript 6 + Vite 8 + React Router 7 + CSS Modules + Vitest. Mock API con Hono en `server-mock/`.

La documentación completa (estructura, modelo de datos, endpoints, contextos) está en el README:
@README.md

## Idioma
- Respóndeme en español. El código, los nombres, los comentarios y los mensajes de commit van en inglés.

## Comandos
- `npm run dev:all`: arranca frontend y mock API a la vez (con `concurrently`). Lo arranca Antonio, no Claude (ver la regla de servidores).
- `npm run dev`: frontend en http://localhost:5173
- `npm run start:api-server`: mock API en http://localhost:3001 (datos en memoria)
- Simulación opcional en el mock, apagada por defecto, con variables de entorno en la terminal que lo arranca (`server-mock/src/simulation.ts`): `MOCK_MAX_DELAY_MS` (cada petición a `/api/*` espera de 0 a ese valor en ms), `MOCK_FAIL_RATE` (0–1, probabilidad de que `GET /api/dashboard` falle con un 500 y `{ error }` en JSON) y `MOCK_SAVE_DELAY_MS` (el `PUT /api/dashboard`, y solo él, espera exactamente ese valor en ms antes de procesarse). Sirven para reproducir respuestas desordenadas y un guardado que sigue pendiente. En PowerShell: `$env:MOCK_MAX_DELAY_MS = "3000"; npm run dev:all`, y `Remove-Item Env:MOCK_MAX_DELAY_MS` al terminar.
- `npm run test:run`: tests una sola vez. **No uses `npm run test`**, que se queda en modo watch. Úsalo en vez de `npx vitest run`: en Windows, con la letra de unidad en minúscula (`d:`), Vitest falla con «Cannot read properties of undefined (reading 'config')», y el script la normaliza a mayúscula.
- `npm run test:e2e`: tests end-to-end con Playwright (`e2e/*.e2e.ts`, solo Chromium; la primera vez, `npx playwright install chromium`). Playwright compila la app (en `dist-e2e`), arranca su propio mock (`MOCK_PORT=3101`, `MOCK_ENABLE_RESET=true`) y la sirve en el 4173, y cierra los dos al terminar, sin tocar `dev:all`. **Claude no lo ejecuta**: arranca servidores, así que se lo pide a Antonio (ver la regla de servidores). Solo se ejecutó durante el issue #12, con permiso de Antonio cada vez (está en el Work log del README).
- `npm run lint`: ESLint
- `npm run build`: `tsc -b` + build de Vite. Es el typecheck real del frontend.
- `npm run typecheck:api-server`: typecheck de `server-mock/` (`server-mock/tsconfig.json`), que `npm run build` no cubre. Necesita las dependencias de `server-mock/` instaladas.

## Antes de dar una tarea por terminada
1. `npm run lint` sin errores
2. `npm run test:run` en verde
3. `npm run build` sin errores
4. Si has cambiado algo en `server-mock/`, `npm run typecheck:api-server` sin errores
5. Si has cambiado el comportamiento visible de la UI, pide a Antonio que ejecute `npm run test:e2e`
Si cambias lógica de `*.business.ts`, `*.excel.ts`, `*.mapper.ts`, `*.validations.ts` o `common/helpers`, añade o actualiza su `*.spec.ts`.

## Arquitectura (respétala)
- `pages/<page>/` sigue siempre la misma anatomía: `api/` (api.ts, api-mock.ts, api-real.ts, api-model.ts), `components/`, `*.page.tsx`, `*.vm.ts`, `*.mapper.ts`, `*.business.ts`, `*.excel.ts` (solo en time-tracker: construye el Excel y lo descarga; `exceljs` se carga con `import()` dinámico, nunca con import estático), `*.validations.ts`, `*.spec.ts`, `index.ts`.
- La UI **nunca** usa modelos de API directamente: siempre pasa por un mapper (model ⇄ vm).
- Ninguna página importa de otra. Los modelos de API que comparten varias páginas viven en `src/common/api/api-model.ts` (separados de los view models de `src/common/model/`, y fuera del barrel `src/common/index.ts`). El `api/api-model.ts` de cada página los reexporta con `export type { ... } from '@/common/api'`, así que los mappers y los `api*.ts` siguen importando `./api-model`. `UserCredentials` se queda en login y create-account a propósito.
- `api/api.ts` elige mock o real con `import.meta.env.VITE_IS_MOCK === 'true'`. `api-real.ts` lanza "Not implemented" de momento.
- Cada ruta renderiza una **scene** (`src/scenes/*.scene.tsx`) que monta layout + providers + page. Rutas en `src/core/router/routes.ts` (`switchRoutes`). Las rutas privadas se envuelven en `ProtectedRoute` (`protected-router.component.tsx`).
- Contextos: `*-context.ts` (contexto + hook) y `*-provider.tsx` (provider) en archivos separados, por Fast Refresh.
- Los mensajes de éxito, error y aviso usan `Alert` + `useHideMessage` (`common/components/alert`). Renderiza `<Alert>` siempre, nunca `{isVisible && <Alert />}`, y pásale `alertId` y `onClose={closeAlert}`: sus regiones vivas (`role="status"` para éxitos, `role="alert"` para el resto) tienen que estar ya en el DOM para que el lector de pantalla anuncie el mensaje, y `alertId` hace que uno repetido se vuelva a anunciar. No les añadas estilos ni `aria-live`. La alerta no se ve donde pongas `<Alert>`: con un portal sale en la franja de `AlertSlotProvider`, que `AppLayout` coloca entre la cabecera y `main` (fuera de lo que hace scroll y antes del contenido en el orden de Tab). No la devuelvas dentro de `main` ni le pongas `sticky` o `fixed`. Las alertas no se ocultan solas (WCAG 2.2.1): no les pongas un temporizador, y llama a `closeAlert` cuando el mensaje deje de ser cierto (cambio de mes o año, **Retry**, un nuevo intento de guardar o de entrar), no ante cualquier acción: exportar no cierra un error de guardado.
- Si añades o cambias un endpoint, cámbialo también en `server-mock/src/` (index.ts, routes.ts, api-model.ts). Las comprobaciones del body van en `server-mock/src/validations.ts`, con su spec: el `PUT /api/dashboard` responde 400, sin tocar nada, si alguna tarea es de otro mes o año que la query.
- `fetch` no falla con un error HTTP: no llames a `res.json()` sin comprobar `res.ok`. Usa `readJsonResponse` (`common/helpers/request-helpers.ts`), que rechaza con el `error` del body o con `Status <código>`.
- La página time-tracker funciona como un documento: todo cambio es local y llama a `markAsDirty`, que marca `setIsDirty(true)` y cierra el mensaje de éxito. **Save** envía el mes entero con un único `PUT`.
- Como **Save** reemplaza el mes entero, solo se puede editar, añadir, borrar, guardar o exportar con `status === 'ready'` (`SheetStatus`, `time-tracker.business.ts`): toda acción nueva sobre las tareas tiene que comprobarlo. No lo cambies por un booleano `isLoading`: tras una carga fallida volvería a dejar guardar, y con la tabla vacía el body `[]` es válido y borra el mes. Al cambiar mes, año o usuario la tabla se vacía durante el render, no en un efecto; mientras se guarda no se puede cambiar de mes ni de año ni salir de la página. Toda navegación a otra ruta (enlaces, `navigate`, Atrás y Adelante) pasa por el `useBlocker` de la página, que además pide confirmación con cambios sin guardar (`isLeaveBlocked`): un enlace nuevo no necesita su propio `onClick`. `useBlocker` exige un data router (`createBrowserRouter`) y solo admite uno activo a la vez. Cerrar la pestaña lo cubre `UnsavedChangesProvider`. El logout lo decide `Header`, porque borra el usuario antes de navegar: la página publica `isSaving` en `UnsavedChangesContext`, y `Header` confirma y llama a `setIsDirty(false)`, que el blocker ve al instante (`hasUnsavedChanges`). Cualquier otra salida que haga algo antes de navegar tiene que hacer lo mismo. El `PUT` se rinde a los 15 s (`AbortSignal.timeout`): un timeout no dice si el servidor guardó, así que se trata como «puede que sí o que no» (`getSaveErrorMessage`), con los cambios aún en pantalla, y no como un fallo normal. Los controles no disponibles usan `aria-disabled` y `readOnly`, no `disabled`, y el motivo está en la región viva de `LoadStatusLine` (`common/components/load-status`, compartida con yearly-summary), que se renderiza siempre.
- Toda carga de datos cuyos parámetros pueden cambiar mientras hay una petición en vuelo (hoy, en time-tracker: `loadedTrackerList`, por mes, año o usuario y la recarga tras **Save**; y los años del selector, por usuario) usa `createLatestRequestTracker` (`common/helpers/request-helpers.ts`), guardado con `React.useState(createLatestRequestTracker)`: `start()` devuelve `isLatest`, que se comprueba al principio del `then` **y** del `catch` (una antigua que falla no muestra alerta); el efecto llama a `invalidate()` en su cleanup. Las alertas del propio guardado no se filtran. yearly-summary no lo necesita porque su año no cambia mientras está montada; si algún día tiene selector de año, úsalo.
- Los totales (horas de una tarea en un día, total por día, por tarea y del mes) viven en `common/helpers/totals-helpers.ts` y los usan la tabla y el Excel: no los vuelvas a calcular en otro sitio. Devuelven números; el redondeo a dos decimales se hace al mostrarlos, con `formatHours` (`common/helpers/common-helpers.ts`), que usan la tabla y el resumen anual. `formatHours` usa el locale por defecto del navegador, para que el separador decimal coincida con el de los inputs de horas (`0.50` o `0,50`): no le fijes un locale. Su `Intl.NumberFormat` (sin separador de miles) se crea una sola vez y redondea half away from zero sobre el valor decimal (`1.005` → `1.01`, `-0.001` → `0.00`): no uses `toFixed` para mostrar horas, porque redondea el valor binario. Como su salida depende de la máquina, los tests no la comparan con un texto fijo: usan `createHoursFormatter('en-US')` o `('es-ES')`. El total de un día suma todas sus entradas; el de una tarea, solo los días del mes. Lo que se teclea en una celda se redondea a dos decimales al salir de ella o con Enter, con `roundHours` (`common-helpers.ts`): misma regla que `formatHours`, con el locale `en-US` fijo para poder leer el texto con `Number`. No lo redondees en cada tecla, o no se podría teclear `1.005`, y no uses `toFixed`. Las horas negativas se ignoran en el handler de la página con `isValidHours` (`time-tracker.business.ts`).
- Las etiquetas de día («1 Sun», «Monday, November 2») y los fines de semana (`isWeekend`, con `getDay()`) viven en `common/helpers/time-helpers.ts`, con formateadores `Intl.DateTimeFormat` creados una sola vez. No uses `toLocaleDateString` con opciones: crea un formateador ICU nuevo en cada llamada.

## Convenciones de código
- Componentes: `React.FC<Props>` con `interface Props`, export nombrado (sin default, salvo `App`).
- Archivos en kebab-case: `xxx.component.tsx`, `xxx.page.tsx`, `xxx.scene.tsx`, `xxx.module.css`; cada carpeta tiene un `index.ts` barrel.
- Imports con el alias `@/` (apunta a `src/`), no rutas relativas largas.
- Estilos: CSS Modules importados como `classes`. Nada de estilos inline ni librerías de CSS nuevas. En un `*.module.css`, todo selector parte de una clase del módulo (`.cell input`, no `input`): CSS Modules solo aísla las clases, así que un selector de elemento se aplica a toda la app. Los estilos globales van en `src/index.css`.
- Hooks con el prefijo `React.` (`React.useState`, `React.useEffect`).
- Tests: Vitest con `describe`/`it('Should ...')` y comentarios `// Arrange // Act // Assert`. `describe`, `it`, `expect`, `vi`, `beforeEach`, `afterEach`… son globals (`test.globals: true` en `vite.config.ts`, `vitest/globals` en `tsconfig.test.json`, que solo incluye los `*.spec.ts`; `tsconfig.app.json` los excluye, así que en el código de la app no existen): no los importes de `'vitest'`.
- Tests e2e: `e2e/*.e2e.ts` (no `.spec.ts`, que recoge Vitest), con `// Arrange // Act // Assert` y `it` como `test('Should ...')`. Importan `test` y `expect` de `e2e/support/test.ts`, que reinicia el mock antes de cada test (un solo worker), y los helpers de `e2e/support/helpers.ts`. Selectores `getByRole`/`getByLabel`/`getByText` (`getByPlaceholder` solo en los formularios de login y crear cuenta, que no tienen etiqueta). CSS solo donde un rol no da nombre, y hoy son dos casos: las tarjetas `<dl>` del resumen anual (el rol `term` de un `<dt>` no toma su nombre del contenido, así que se busca la etiqueta por su texto y se lee su `<dd>`: `locator('dl > div')` y `locator('dd')`) y la lista de `<option>` del selector de año, que se lee entera con `locator('option')` para compararla de una vez. No añadas más. El navegador va en `en-US`: las cifras esperadas se calculan desde `server-mock/src/mock-data.ts`, no se copian del README. `playwright.config.ts` y `e2e/` tienen su `tsconfig.e2e.json` y su bloque en `eslint.config.js`.
- Parámetros sin usar con prefijo `_` (regla de ESLint).
- Los archivos nuevos van con finales de línea LF y salto de línea al final. No conviertas los CRLF de un archivo existente salvo que te lo pida.

## Gotchas
- Los meses son **1-based** (1 = enero) en toda la app y en la API. `Date.getMonth()` es 0-based.
- `dateId` es **0-based** (0 = día 1 del mes).
- Las tareas nuevas se crean con una entrada de `workedHours` por día: `createEmptyTrack(getDaysInMonth(month, year).length, month, year)`. La tabla no depende de ello: pinta una celda por día con `getTaskHoursByDay`. Para editar las horas de un día usa `updateTaskHoursByDay` (`time-tracker.business.ts`), que funciona aunque el día falte o esté repetido.
- El usuario solo vive en memoria: recargar la página cierra la sesión.
- Con `VITE_IS_MOCK=true` el mes por defecto es noviembre de 2026 (para cuadrar con los datos mock).
- Los años del selector los da `GET /api/years` (`server-mock/src/years.ts`: hasta el año actual del reloj del servidor, desde el primer año con tareas y como mínimo desde el anterior). La página les añade el año en pantalla con `getSelectableYears` (`time-tracker.business.ts`), así que mientras cargan, o si fallan, solo está ese. No los hardcodees ni los generes en el cliente.
- Para buscar en el código usa la herramienta Grep, no `rg` desde Bash. En Git Bash, `rg` es un `.exe` nativo y MSYS convierte en rutas de Windows los argumentos que empiezan por `/` o por `@/`: `rg "@/common/api" src` busca `@C:/Program Files/Git/common/api` y no encuentra nada, sin dar ningún error. Si necesitas `rg` desde Bash, antepón `MSYS_NO_PATHCONV=1`.

## Ramas
- Al empezar una tarea nueva, crea una rama desde `main` con `git switch -c <tipo>/<descripcion-corta>`.
  Tipos: `feat/`, `fix/`, `chore/`, `docs/`, `refactor/` (los mismos prefijos que los commits).
  Ejemplo: `fix/save-while-loading`.
- Antes de crearla, comprueba con `git status` que estás en `main` y sin cambios pendientes.
  Si no, para y avísame. No hagas `git pull`: lo hago yo antes de empezar.
- Nunca hagas commit, push ni merge: los hago yo. A `main` solo llega lo que ha pasado el CI en un pull request.
- El Backlog vive en los issues de GitHub, que son la fuente principal: en el `## Backlog` del README solo hay una línea por issue abierto, con su `#N` enlazado. Para añadir uno usa la skill `backlog-item`. Los issues van en inglés.
- Si la tarea resuelve un issue, quita su línea del Backlog del README en la misma rama y dame `Closes #N` para la descripción del PR (con varios, la palabra va antes de cada número: `Closes #4, closes #7`). GitHub cierra el issue al hacer merge a `main`.
- Si solo lo resuelve en parte, no pongas `Closes` ni quites la línea: dime qué queda pendiente para actualizar el issue.
- Si durante una tarea encuentras un problema o una mejora fuera de su alcance, no lo arregles ni lo añadas al README a mano: propónmelo y, si te digo que sí, usa la skill `backlog-item`.
- Al terminar cualquier tarea que haya cambiado archivos, salvo las que solo cambian archivos `.md` fuera de `.claude/` (el README, `docs/`...; los `.md` de `.claude/`, como agentes y skills, sí lo lanzan), antes de darme el resumen, lanza el subagente `code-reviewer` (`.claude/agents/code-reviewer.md`) y espera a que termine. Hazlo después de lint, tests, build y la línea del Work log, para que revise el estado final. Pásale solo el enunciado de la tarea (y el número del issue, si lo hay), sin tu explicación de los cambios. Enséñame sus hallazgos sin aplicarlos: yo decido cuáles se arreglan.

## Reglas
- No instales dependencias nuevas sin preguntarme antes.
- No cambies la arquitectura de carpetas sin proponérmelo primero en plan mode.
- Al terminar una tarea relevante, añade una línea al "Work log" del README.
- No arranques servidores en segundo plano (`npm run dev`, `vite`, `preview`...) ni pares procesos. Para comprobar algo en el navegador, dime qué probar y lo hago yo.