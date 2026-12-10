# Tareas - Modo fiesta

## Volumen catapulta (2026-12-10)

- [x] T-C1 / RF-17/20: inspeccionar fuentes, aclarar interacción, preparar alcance, requisitos, plan y trazabilidad. Rama feature/catapulta limpia sobre 477c76f; consulta GitHub sin issues/PR abiertas.
- [x] T-C2 / RF-17/19: pruebas de carga 0–5s, volumen en directo, límite, lanzamiento, recarga y controles fiesta/normal/transporte.
- [x] T-C3 / RF-20: cancelaciones, teclado/toque, cambios de medio/modo/interludio, movimiento reducido y limpieza; mensajes tipados para todos los locales.
- [x] T-C4 / RF-17/20: build, Jest completo con cobertura, lint, comprobación visual escritorio/móvil y documentación/evidencia.

Evidencia catapulta (feature/catapulta, 2026-12-10):

| RF | Evidencia | Resultado |
| --- | --- | --- |
| 17 | PartyPlaybackControls: control nativo normal, propio fiesta, mismo vídeo/posición/volumen al volver; PartyPlayerControls: play/seek/metadatos y fullscreen/error | Pasa |
| 18/19 | PartyVolumeControl: cero inicial, audio real en directo sin mute, 2,5s = 50%, límite 5s/75°, vuelo y aterrizaje, nueva carga para bajar, reinicio durante vuelo, botón secundario ignorado | Pasa |
| 20 | PartyVolumeControl: Espacio/Enter/repetición/flechas/Home/End/silencio/cambio externo, pointercancel/capture/blur/Escape/hidden/window blur, reduced-motion y unmount; integración cambio vídeo/modo/interludio | Pasa |
| 17/20 visual | Chrome real, frontend Vite + backend local existente: dibujo blanco y frase corta revisados a 1920px y emulación 400×832; panel abierto completo, controles utilizables. Vista restituida a escritorio | Pasa para apariencia; no equivale a QA móvil físico |

Comandos desde frontend:

- `npm run test -- --runInBand --watchAll=false --ci --coverage=false --runTestsByPath src/components/__tests__/PartyVolumeControl.test.tsx src/components/__tests__/PartyPlayerControls.test.tsx src/components/__tests__/PartyPlaybackControls.test.tsx`: 3 suites/19 tests pasan, sin avisos act en los nuevos tests.
- `npm run test -- --coverage --watchAll=false --ci --maxWorkers=2`: 64 suites/542 tests/1 snapshot pasan, exit 0 y umbrales globales de cobertura superados. Salen avisos ts-jest/Babel y avisos React act/key en pruebas existentes fuera del cambio; no se han corregido ni establecido mediante ejecución de baseline separada.
- `npm run build`: TypeScript/Vite correcto; conserva aviso bundle >500kB (también documentado en verificaciones anteriores).
- `npm run lint`: exit 0.
- `git diff --check`: correcto.

Límites: captura visual no certifica el nivel acústico del dispositivo ni la fidelidad al vídeo Reddit (primer frame inaccesible). Movimiento reducido/cancelaciones verificados con medios simulados en Jest, sin QA de movimiento reducido en navegador. La consola del entorno local muestra 401 de sesión anónima y 403 en `/plays`; no errores JS de catapulta observados, ni se afirma validar escrituras de actividad en ese entorno. Sin backend cambiado, pruebas Maven, Docker/redeploy, commit, push o PR. Servidor de desarrollo iniciado en 127.0.0.1:5174 para revisión del usuario. Prompt 58 pendiente de revisión de equipo.

Spec: [spec.md](spec.md) | Plan: [plan.md](plan.md)
Alcance autorizado: implementación local del plan y reinicio de búsqueda al cambiar de modo, solicitado posteriormente.

- [x] T1 - Revisar fuentes, rama y coordinación. Rama feat/modo-fiesta-on limpia en 0f3b081. GitHub API devolvió cero issues/PR abiertas el 2026-11-30.
- [x] T2 - Implementar conmutación, fondo, confeti y búsqueda invertida con estado local inmediato. Al cambiar de modo se vacían texto y página, conservando filtros. Pruebas de App, AppearanceControls y PartyEffects.
- [x] T3 - Validar comportamiento, build, pruebas y lint del frontend.

## Evidencia local, 2026-11-30 Europe/Madrid

| RF | Comprobación | Resultado |
| --- | --- | --- |
| RF-1 | App/AppearanceControls; Chromium entra desde catálogo y reproductor, sale al catálogo inicial, preserva filtros y reinicia página/texto | Conforme |
| RF-2 | Chromium 1365x900 y 320x780, capturas revisadas; transformaciones cambian y se cancelan al activar movimiento reducido | Conforme |
| RF-3 | PartyEffects tests en StrictMode: coordenadas, botón original ejecutado, máximo 8 ráfagas, expiración y limpieza. Chromium muestra partículas en el clic | Conforme |
| RF-4 | App tests y Chromium con escritura sin pausas, borrar, seleccionar, pegar y limpiar. Capturas h/oh/loh/aloh revisadas, consulta API hola | Conforme |
| RF-5 | Entrada y salida desde claro/oscuro con contraste alto guardado, navegación al reproductor, recarga en normal, portales retirados al salir | Conforme |

Desde frontend se ejecutaron npm run build, npm run test -- --coverage --watchAll=false --ci y npm run lint. Build correcto; 46 suites, 335 pruebas y 1 snapshot pasan, cobertura supera los umbrales globales del 75%. Lint sin errores, con el aviso previo de react-refresh/only-export-components en HistoryPage.tsx. Jest mantiene advertencias de act en componentes de cuenta y de ts-jest esModuleInterop.

La inspección Chromium usó API simulada y comprobó montaje/navegación del reproductor, no reproducción de medios reales ni backend. Los datos simulados solo pertenecen a la verificación. No se añadieron dependencias. Se adaptó e2e/tests/appearance.spec.ts al nombre, estado habilitado y tabulación del botón. La suite E2E completa con backend queda fuera de esta verificación local de frontend.

Se corrigió la importación useTheme duplicada preexistente. Cuatro pruebas de Authentication capturaban un menú transitorio antes de la redirección; el fallo se reprodujo en copia del App/AppearanceControls de HEAD (retirando solo la importación duplicada para poder ejecutar). Ahora esperan tanto el menú final como la desaparición del formulario. Sus comprobaciones funcionales se conservan.

Veredicto: alcance funcional local validado. Publicación y revisión de equipo pendientes.

## Comprobación adicional del archivo E2E existente

playwright test appearance.spec.ts --list carga correctamente sus 5 pruebas. El chequeo opcional de tipos de toda la carpeta E2E requiere las definiciones Node instaladas en frontend; usando ambos typeRoots alcanza dos errores en código ajeno al cambio: fixtures/api.ts:144 (tipo del multipart) y el spread de NodeList en appearance.spec.ts:434 (DOM.Iterable ausente del tsconfig). No se declara que la suite E2E completa o su chequeo global de tipos hayan pasado. La validación funcional Chromium del modo fiesta y las comprobaciones obligatorias del frontend sí pasan.

## Ampliación: idiomas y destacados (2026-11-30)

- [x] RF-6: lava aleatoria de 1,5–3 segundos. Chromium comprueba las duraciones reales; se conserva el tratamiento de movimiento reducido ya cubierto por PartyEffects.
- [x] RF-7: ocho idiomas de fiesta, elección aleatoria en cada entrada, selección estable al navegar/refrescar identidad y vuelta a catalán al salir. `partyLocale.test.tsx` recorre las ocho selecciones aleatorias y valida las 406 claves y parámetros de cada catálogo. Selectores normales mantienen es/ca/en.
- [x] RF-8: fila de destacados por IDs reales configurable en `partyVideos.ts`, seguida de catálogo recomendado; colecciones vacías ocultas. Pruebas de tarjetas, orden, carga, colección vacía, cambio de idioma, respuesta obsoleta, 404 y reintento de red. Las pruebas usan IDs simulados; los arrays de producción están vacíos.
- [ ] RF-9: subir el MP4 como admin y añadir el ID devuelto a gl. No se ha subido ni escrito ningún registro en la base de datos. El usuario autoriza omitirlo y terminar lo demás si no es posible. El acceso UI a la ventana de Chrome fue rechazado por revisión automática al mostrar una página ajena a ProTube; no se intentó eludir ese bloqueo ni recuperar credenciales.
- [x] Textos anteriores sin i18n en historial, Me gusta, cuenta, perfil y formularios se traducen solo en fiesta. Contenido de los usuarios conservado. Cadenas técnicas regionales comparten castellano legible; revisión lingüística nativa pendiente.

### Verificación final

- `npm run build`: correcto. Vite avisa del bundle principal de 583,53 kB (149,83 kB gzip), sin error.
- `npm run test -- --coverage --watchAll=false --ci`: 48 suites, 358 pruebas y 1 snapshot correctos; umbrales globales del 75% superados. Persisten avisos de act/ts-jest.
- `npm run lint`: cero errores, un aviso previo react-refresh en HistoryPage.
- Chromium aislado con API simulada, escritorios de 1365 px y móvil de 390 px: ocho idiomas, encabezados traducidos, títulos originales, navegación al reproductor conservando idioma, consulta lógica hola con presentación invertida, duraciones rápidas, búsqueda vacía y catalán al volver a normal, sin desbordamiento horizontal ni errores JS. No prueba la reproducción del MP4 real ni una sesión admin.
- Chequeo amplio opcional `tsc --project tsconfig.app.json --noEmit`: no pasa por fixtures de pruebas anteriores (entre otros, bannerUrl ausente y opción exact en consultas) y variable unused de useComments.ts:102. No hay diagnósticos en los módulos nuevos. Este chequeo es más amplio que el script build del repositorio; no se declara una limpieza global de tipos.
- `git diff --check`: correcto. Rama feat/modo-fiesta-on, sin commit/push de esta ampliación.

Alcance independiente completado. Único paso funcional pendiente autorizado como excepción: subida admin del vídeo de gallego y configuración de su ID; para otros idiomas aún faltan los vídeos del usuario. Revisión de equipo y de traducciones pendiente.

## Fase 2 - Rick Roll

Las tareas y RF de esta fase son independientes de la ampliación de idiomas y destacados.

- [x] T4 - Revisar coordinación, especificar RF-6 a RF-10 y verificar el recurso existente. Base main 0613a0b limpia; rama feature/party-rick-roll. PR #50 inspeccionada y alcance separado por símbolos/secciones en plan.md. Consulta SQL solo lectura confirma título/id/ruta; Chromium carga y reproduce el MP4 real.
- [x] T5 - Implementar sesión, política de finalizaciones y gate de reproducción con pruebas enfocadas (RF-6/7/9/10).
- [x] T6 - Implementar salto, autoplay/errores y limpieza sin escrituras de actividad; pruebas e idiomas (RF-8).
- [x] T7 - Ejecutar build, Jest/cobertura, lint e inspección Chromium; registrar evidencia por RF y actualizar traspaso.

### Evidencia de fase 2 (2026-11-30, Europe/Madrid)

| RF | Comprobación | Resultado |
| --- | --- | --- |
| RF-6 | PartyFlow: primer ended, duplicados/replay, pausa, saltos, error/reintento, abandono, nueva apertura del mismo vídeo y exclusión del Rick Roll abierto desde catálogo | Conforme |
| RF-7 | PartyFlow en StrictMode y Chromium: 1 → 2 → Rick → 3 → 4 → Rick → 5; no interrumpe el segundo vídeo, conserva URL de destino, consumo al navegar fuera | Conforme |
| RF-8 | PartyFlow: autoplay rechazado, reproducción explícita, salto, ended, error de medio, pausa al desmontar, textos es/ca/en y sin recordPlay de broma. Chromium: MP4 real reproduce, salto y final automático continúan, ninguna escritura durante la broma | Conforme |
| RF-9 | PartyFlow: salir/reentrar, logout y cambio de cuenta reinician; loading/error transitorios conservan identidad. Chromium: salida al catálogo restaura apariencia, recarga comienza en normal | Conforme |
| RF-10 | partyVideoClient: único resultado exacto, vacío/ambiguo/paginado/inválido, ruta externa/recorrido y error. PartyFlow: error/ausencia no bloquean, aborta consulta e ignora respuesta tardía; recurso tardío no interrumpe apertura activa | Conforme |

Comandos desde frontend:

- npm run test -- --runInBand --coverage=false --watchAll=false --ci --runTestsByPath src/components/__tests__/PartyFlow.test.tsx src/utils/__tests__/partyVideoClient.test.ts: 2 suites, 29 pruebas pasan.
- npm run build: correcto (TypeScript y Vite).
- npm run test -- --coverage --watchAll=false --ci: 48 suites, 364 pruebas, 1 snapshot pasan; cobertura global 92,22% statements, 89,20% functions y 87,07% branches, por encima del 75%. Advertencias de ts-jest esModuleInterop, act en AccountMenu y una petición simulada incompleta en LocalisationFlows (AggregateError de jsdom); no hay fallos de prueba. Las nuevas pruebas simulan axios y las escrituras de actividad.
- npm run lint: 0 errores; mantiene un aviso react-refresh/only-export-components en HistoryPage.tsx, archivo sin cambios.

Chromium ejecutado con Playwright contra Vite y API simulada, sirviendo el MP4 local existente con soporte Range: reproducción real, eventos ended reales tras buscar el final, secuencia de dos pares, URL preservada, cero escrituras del interludio, 1365x900 y 320x780 sin desbordamiento; capturas escritorio/móvil revisadas. Cero pageerror. Los scripts/capturas temporales no se incorporan al repositorio. No se ejecutó backend ni la suite E2E completa contra un backend real; esta comprobación no acredita despliegue ni entrega remota del medio.

Veredicto: fase 2 validada localmente. Publicación, revisión del equipo, integración con PR #50, CI remota y despliegue pendientes; no se han realizado commit/push/merge.

## Revisión - Inicio de reproducción y recuperación (2026-11-30)

La evidencia de fase 2 valida la regla anterior; no acredita esta revisión de RF-6/7.

- [x] T8 - Reconstruir spec/plan y comprobar coordinación. Checkout limpio, solo main ab669ac y reflog de clonación; no quedan cambios ni rama local de la simplificación. Nueva feature/party-play-starts. PR #51 integrada; sin issues abiertas. PR #50 cambia solo VideoMetaRow dentro del reproductor, fuera de este alcance.
- [x] T9 - Recuperar contador a play y mostrar interludio en segundo inicio conservando/pausando/reanudando el vídeo; actualizar pruebas (RF-6/7/8/9/10). Las 29 pruebas enfocadas pasan sobre el código reconstruido.
- [x] T10 - Ejecutar pruebas enfocadas, build, Jest/cobertura y lint; registrar evidencia y handoff. Resultados en la matriz y comandos siguientes.

### Evidencia de recuperación

| RF | Comprobación | Resultado |
| --- | --- | --- |
| RF-6 | PartyFlow en StrictMode: primer play, ended sin inicio no cuenta, pausa/reanudación sin doble cuenta, abandono, reapertura y Rick del catálogo | Conforme |
| RF-7 | Segundo play muestra interludio sin tercera navegación; mismo elemento/currentTime al reanudar; pares sucesivos y recurso tardío sin otra navegación | Conforme |
| RF-8 | Salto, final y error continúan; autoplay rechazado ofrece botón; normal oculto/inert, pausado y sin autoplay durante broma; interludio no llama recordPlay | Conforme |
| RF-9 | Modo/identidad reinician, loading/error transitorios conservan cuenta; navegación desmonta/pausa broma y mantiene par pendiente | Conforme |
| RF-10 | Cliente sin cambios: recurso único, vacío, ambiguo, inválido/error; cancelación y respuesta tardía cubiertos | Conforme |

Comandos ejecutados desde frontend:

- npm ci: correcto; manifiesto y lockfile sin cambios.
- npm run test -- --runInBand --coverage=false --watchAll=false --ci --runTestsByPath src/components/__tests__/PartyFlow.test.tsx src/utils/__tests__/partyVideoClient.test.ts: 2 suites, 29 pruebas pasan.
- npm run build: TypeScript/Vite correctos.
- npm run test -- --coverage --watchAll=false --ci --runInBand: 48 suites, 364 pruebas y 1 snapshot pasan; umbrales de cobertura satisfechos. Avisos previos de ts-jest y act en AccountMenu/AccountChip; sin fallos.
- npm run lint: 0 errores, aviso existente de react-refresh en HistoryPage sin modificar.

No se repite Chromium ni E2E real en esta recuperación: las comprobaciones HTTP a 5174 y 8080 confirman que los servidores locales están detenidos. La evidencia de navegador anterior pertenece a su ejecución histórica. Sin reconstrucción de contenedores, cambios de base de datos, publicación o merge.

Entrega prevista en commit local de feature/party-play-starts, con referencia a esta tarea y prompts/44-party-play-starts.md. Verificar su hash y árbol limpio al terminar; la revisión remota sigue pendiente.


## Mejora visual (2026-12-01), validada

- [x] RF-10/11/12: implementar explosiones, turbo por teclado, limpieza y adaptación a movimiento reducido.
- [x] Validar build, pruebas, lint y navegador; resultados siguientes.


Build correcto (aviso de bundle >500 kB); lint sin errores, aviso anterior de HistoryPage. Suite completa: 50 suites, 396 pruebas y 1 snapshot pasan con --maxWorkers=2 y cobertura requerida. Primera ejecución con concurrencia por defecto: timeout de ProfilePage al esperar Tu canal; no se modificó esa prueba, la repetición completa pasa. Nuevas pruebas cubren activación/repetición/Esc, campos editables anidados, atajos, composición, tecla repetida, pausa, limpieza StrictMode, explosiones acotadas sin timers y aceleración/movimiento reducido.

Chromium aislado con API simulada: escritorio 1365px y móvil 390px, activación solo en fiesta y fuera del buscador, fondo sólido de tarjetas, anillos animados, trayectorias turbo 300–600ms, movimiento reducido, Esc, salida y ausencia de desbordamiento/errores JS. Capturas revisadas visualmente. Sin cambios en medios, búsqueda, traducciones ni interludio Rick Roll. La mejora produce un turbo visual; no se aplica literalmente un factor 100 a las trayectorias.

git diff --check correcto. No commit/push. Revisión de equipo pendiente.


## RF-13: llave ProTube (2026-12-01)

- [x] Llave independiente, alternancia con Tecnocampus, repetición y Esc; exclusión de campos editables y limpieza al salir.
- [x] 200 partículas por clic y 60 emisores ambientales a 1,8s: multiplicación por diez respecto a 20 partículas y 6 emisores del turbo. Límite de ocho ráfagas (1600 partículas de clic), expiración 900ms conservada aun al cambiar de nivel.
- [x] Colores aleatorios independientes de toda la superficie de tarjeta, nuevas secuencias por ciclo, detección de tarjetas añadidas/retiradas. Títulos y contadores sobre fondo claro; miniatura intacta. Movimiento reducido usa colores estáticos.
- [x] Chromium aislado con API simulada: escritorio 1365px y móvil 390px, colores distintos al arrancar, cambios reales de color, conteos 60/200, lava 120–240ms, exclusión de buscador, Esc/salida, movimiento reducido sin animaciones activas, sin errores JS ni desbordamiento. Capturas revisadas.
- [x] Suite completa: 50 suites, 400 pruebas y 1 snapshot correctos con cobertura (--maxWorkers=2). Build correcto y lint sin errores, con avisos previos de tamaño del bundle y react-refresh en HistoryPage. Tras ajustar el color inicial se repiten build/lint y pruebas enfocadas.

Rama feature/upgrade-modo-fiesta conservada, con commit previo del usuario intacto. Sin commit/push de esta ampliación. x500 interpretado como intensidad visual extrema, no como multiplicador físico de saturación/tiempos. Revisión de equipo pendiente.

### Ajuste Tecnocampus x5

Implementado 20/100/200 por nivel, con prueba de transiciones y expiración. Build correcto; lint sin errores (aviso previo HistoryPage); 50 suites, 401 pruebas y 1 snapshot pasan con cobertura y --maxWorkers=2. ProTube conserva 200, ahora x2 respecto a Tecnocampus. Sin commit/push.


## RF-14: Navidad (2026-12-02)

- [x] Llave navidad insensible a mayúsculas solo en fiesta, excluyendo edición, atajos y pausas largas. Boolean independiente que puede combinarse con Tecnocampus/ProTube; repetición desactiva Navidad, Esc limpia todos los niveles.
- [x] PartyChristmas: árbol SVG gigante con estrella, guirnaldas, quince luces y regalos; cuatro gnomos laterales SVG que entran desde los bordes y bailan con brazos/pies articulados. Móvil usa dos gnomos pequeños. Ilustraciones propias en código, sin dependencias ni medios externos.
- [x] Ochenta copos blancos, fases negativas y duraciones variadas en ciclos CSS infinitos. Nodos fijos y cero temporizadores JS adicionales; desmontaje elimina toda la decoración. Árbol tras el contenido, gnomos/nieve sin interceptar clics; capas decorativas aria-hidden. Movimiento reducido usa decoración estática.
- [x] Build correcto (aviso de bundle >500kB), lint correcto y suite completa con cobertura: 55 suites, 461 pruebas y 1 snapshot correctos con --maxWorkers=2. Tests nuevos: activación/repetición, número acotado de copos tras dos minutos, limpieza, combinación con otras llaves y exclusión de campos/atajos/secuencia tardía.
- [x] Chromium aislado con API simulada en 1365px y 390px: no activa en normal/buscador, nieve en movimiento y animaciones infinitas, árbol >700px de alto, cuatro/dos gnomos visibles, pointer-events none, combinación ProTube, movimiento reducido, repetición/Esc/salida, sin desbordamiento ni errores JS. Capturas revisadas.

Rama feature/modo-fiesta-xmas ya activa al comenzar. Cambio previo de DELIVERY.txt conservado sin editar. PR 58/57/50 consultadas por API: ningún solapamiento en los cuatro archivos de implementación/pruebas. Sin commit/push; revisión visual del usuario y revisión de equipo pendientes.


### Ampliación navideña: nieve y recorridos

240 copos continuos (triple), dos árboles iluminados a ambos lados con 30 luces en total y cuatro gnomos recorriendo pantalla mediante translate3d (dos en móvil). Ciclos de 13/15/17/19s con fases y direcciones distintas; pasos acelerados. Movimiento reducido los deja quietos en los bordes. Encabezados sobre superficie clara para no perder contraste con los árboles.

Build y lint correctos; 55 suites, 461 pruebas y 1 snapshot correctos con cobertura y --maxWorkers=2. Chromium aislado desktop 1365px/móvil 390px comprueba 240 copos, dos árboles, desplazamiento horizontal de gnomos superior al 60% del viewport, loops, movimiento reducido, no captura de clics, limpieza y cero errores JS/desbordamiento. Capturas revisadas. DELIVERY.txt conservado; sin commit/push.


## Corrección de Rick Roll en los idiomas de fiesta (2026-12-02)

- [x] Reproducción antes del fix: prueba focalizada de segundo inicio en ruso falla con TypeError: Cannot read properties of undefined (reading 'title'). partyMessages solo contenía es/ca/en.
- [x] Completados ru/eu/gl/es-x-andaluz/pt/es-AR; diccionario tipado Record<Locale, InterludeMessages> para exigir todas las claves y campos. Sin cambiar contador, resolución del recurso, reproducción normal o efectos.
- [x] Regresión parametrizada sobre los ocho idiomas: primer inicio sin broma, segundo con Rick Roll, salto/continuación, tercer inicio sin broma y cuarto con Rick Roll, final/continuación y contador reiniciado.
- [x] Build y lint correctos (build mantiene aviso de bundle >500kB); 55 suites, 469 pruebas y 1 snapshot correctos con cobertura y --maxWorkers=2.
- [x] Chromium aislado con API y eventos de medios simulados verifica inicios 2/4 en ocho idiomas, cambios de idioma durante interludio, saltar/terminar y regreso al vídeo seleccionado, sin errores JS. No equivale a verificar entrega o reproducción del MP4 real desde backend.

Rama feature/modo-fiesta-xmas; árbol limpio al comenzar. Consulta GitHub sin PR abiertas al verificar. Sin commit/push; revisión del equipo pendiente.

## Jordi bailando (2026-12-04)
- [x] T-Jordi / RF-15: assets originales, muñecos, detector y limpieza; verificar tests, build, lint y navegador.


Evidencia RF-15: npm run build correcto (aviso de bundle >500 kB); npm run test -- --coverage --watchAll=false --ci --maxWorkers=2: 61 suites, 522 pruebas y 1 snapshot pasan; npm run lint sin errores. Chromium aislado con build real y API simulada: modo normal sin muñecos, exclusión de buscador, clave mixta, desplazamiento real, assets HTTP 200, pointer-events none, movimiento reducido cancela todas las animaciones, dos figuras en móvil, repetición/Escape/salida limpian y sin errores JS. Capturas escritorio/móvil revisadas visualmente. git diff --check correcto. Backend real no verificado: proxy de previsualización devuelve HTTP 500 al consultar catálogo. No despliegue Docker, commit o push.

- [x] T-Jordi-portatil / RF-16: interacción, secuencia, paleta, exclusión mutua y limpieza; tests/build/lint y navegador.


Evidencia RF-16 (2026-12-04): npm run build pasa (aviso previo bundle >500kB); npm run test -- --coverage --watchAll=false --ci --maxWorkers=2 pasa: 61 suites/524 pruebas/1 snapshot; npm run lint pasa. Nuevas regresiones: un único portátil, transición a 2500ms, paletas diferentes entre ejecuciones, final a 3500ms, Escape restablece fondo, repetir clave/desmontar cancela timers. Chromium aislado con build real/API simulada verifica Enter/Space/clic, posición congelada y animación WAAPI pausada, segundo Jordi bloqueado, cambio de paleta y reanudación, movimiento reducido sin animaciones, control de idioma utilizable, Escape y salida durante secuencia, móvil. Capturas revisadas. git diff --check pasa. Sin pruebas de backend ni despliegue Docker.

- [x] T-Jordi-global / RF-16 ampliado: pausa global, enfado y burbuja de pantalla completa, fondo oscuro, pruebas y revisión visual.


Evidencia RF-16 ampliado: build y lint pasan; 61 suites/524 pruebas/1 snapshot con cobertura pasan. Regresión actualizada: cuatro portátiles/enfados, una sola burbuja, paleta intacta antes de 2500ms, cambio/restauración de data-party-hacked y cancelación de timers. Chromium aislado con build real/API simulada verifica todas las trayectorias pausadas, todos programando, exclusión de secuencia duplicada, burbuja cubriendo geométricamente todo el viewport cerca del final de inflación, paleta oscura, reanudación, teclado/clic, móvil, movimiento reducido y cancelación. Capturas de enfado/burbuja/paleta oscura revisadas. Build mantiene aviso previo de tamaño de bundle. Sin backend real ni despliegue Docker.

- [x] T-Jordi-alternancia: dos ciclos oscuro/claro, cabecera izquierda y tamaño x1,30; regresión y navegador.


Evidencia alternancia/cabecera/tamaño: build y lint pasan; 61 suites/524 pruebas/1 snapshot con cobertura pasan. Regresión verifica retorno exacto a colores originales, burbuja clara conservada al estallar, tercer ciclo oscuro y Escape. Chromium aislado con build real/API simulada verifica dos ciclos, retorno de paleta, cabecera x<65px escritorio y <=20px móvil, ancho de Jordi 166,4px a viewport 1280 y 117px móvil (x1,30), sin scroll horizontal. Capturas revisadas. Sin despliegue Docker ni backend real.

## Destacados configurados (2026-12-10)
Usuario aporta los IDs y orden: gl 86/82/87; es-AR 98/99/100; ca 89/90; pt 97/96; ru 85/92/91; en 88/103/102. eu y es-x-andaluz pendientes. Configuración de frontend/src/partyVideos.ts; fixtures del test PartyFeatured aislados de estos datos. Los 16 IDs responden correctamente desde GET público localhost:8080/api/videos/{id}; 82 corresponde a «Es el alcalde...». Esto configura destacados por idioma, no exclusión del catálogo normal. Verificaciones frontend en curso.

Verificación terminada: npm run build y npm run lint pasan; npm run test -- --coverage --watchAll=false --ci --maxWorkers=2: 61 suites/524 pruebas/1 snapshot pasan. git diff --check correcto. Configuración de datos contrastada con API real, sin despliegue Docker ni prueba visual del contenedor actualizado.

Ampliación 2026-12-10: catalán 89/90/104 y portugués 97/96/105. Ambos nuevos IDs verificados por API local.

Verificación posterior a 104/105: build, lint y Jest completo con cobertura correctos. Sin despliegue.

- [x] Retirar vasco/andaluz del selector de fiesta; conservar locales internos y verificar selector/compilación.

Idiomas retirados únicamente del selector visible; catálogos internos conservados. Seis idiomas disponibles: ru/gl/ca/pt/es-AR/en.

Docker actualizado 2026-12-10: imagen protube:local reconstruida y servicio 8080 healthy. Bundle servido index-teqHcZ3h.js omite etiquetas Euskara/Andaluz e incluye todos los IDs; endpoint público devuelve correctamente los 18 vídeos configurados.

Verificación final de idiomas/centrado (2026-12-10): test del selector 18 pruebas correctas; bundle Docker sin Euskara/Andaluz, contiene los 18 IDs y party-featured-grid en JS/CSS; 18 endpoints disponibles. Docker healthy. Build producción frontend correcto.

Corrección catálogo recomendado (2026-12-10): entrar/salir de fiesta vacía query, tags, audiencia, orden y página para cargar el catálogo general sin filtros heredados. Reproducción anterior confirmó endpoint con 102 vídeos y UI con fila Featured + Recommended catalogue/27 enlaces; filtros persistentes podían vaciar la segunda fila. Corrección desplegada en Docker; contenedor healthy y API devuelve 102/24. No se repitió Jest/build local por el cambio pequeño; Docker build:prod compiló TypeScript/Vite correctamente.

## Sorteo de idiomas (2026-12-10)

Implementado availablePartyLocales: ru/gl/ca/pt/es-AR/en. README actualizado. Build correcto; Jest: 61 suites, 523 pruebas y un snapshot pasan. Lint correcto tras ajustar formato.
