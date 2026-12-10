# Plan - Modo fiesta

## Volumen catapulta (2026-12-10)

RF-17/20: PlaybackProvider monta PartyPlayerControls únicamente en fiesta con vídeo y sin interludio, conserva el elemento y restaura controles nativos al salir. Play/pausa, seek con duración válida y fullscreen del shell, también en mini. Sin API/dependencias.

RF-18/19: PartyVolumeControl recibe ref del medio. Un requestAnimationFrame actualiza carga, volumen real y ángulo hasta 5s/75°. Soltar calcula tiempo exacto y dibuja vuelo parabólico de 650ms hasta marca 0–100; nueva carga cancela frame anterior. SVG/CSS propios, botón 48px, puntero capturado y teclado Espacio/Enter sin cargas simultáneas.

RF-20: Escape/blur/visibilitychange/pointercancel/lostpointercapture/desmontaje cancelan; listeners de medio reflejan volumen/mute externo. Movimiento reducido evita vuelo y se respeta si cambia. Flechas/Home/End ajustan sin espera. Mensajes tipados por idioma en utilidad propia siguiendo partyMessages. Pruebas React con medios/API simulados, timers para carga/cap/release/cancelación e integración normal/fiesta/interludio/cambio de vídeo, transporte/fullscreen. Build, Jest completo con cobertura, lint y navegador escritorio/móvil/movimiento reducido.

Coordinación: árbol limpio sobre 477c76f, feature/catapulta creada por usuario. GitHub devuelve cero issues/PR abiertas. Codex ejecuta por petición; revisor sin asignar. Sin reserva remota ni garantía sobre cambios no publicados.

Refinamiento visual autorizado: SVG blanco con chasis, ruedas, soporte, eje y cazoleta; bola con sombreado blanco y trayectoria alineada a la cazoleta. Retorno del brazo durante los primeros 117ms del vuelo. Eliminar indicadores técnicos y texto extenso, dejando porcentaje y una frase traducida corta. Botones auxiliares con iconos y nombres accesibles; atajos declarados mediante aria-keyshortcuts.

Spec: [spec.md](spec.md). Plan funcional aprobado en el chat.

## Diseño

- RF-1/5: estado de sesión en AppRoutes, activación desde AppearanceControls y navegación al catálogo. Propiedad partyMode opcional para SearchBar. Reutilización del catálogo y de sus filtros URL. La búsqueda de fiesta usa estado local síncrono para admitir escritura rápida. Cada cambio de modo vacía la búsqueda y reinicia la página.
- RF-2/3: PartyEffects montado únicamente durante fiesta; portal para fondo y partículas, tokens CSS acotados por data-party, cancelación de listeners, timers y animaciones. Animaciones nativas y CSS, sin dependencia adicional.
- RF-4: presentación bidi invertida en el input solo en fiesta. El navegador conserva edición nativa y valor lógico para API y tecnologías de asistencia. Confirmar representación real mediante Chromium.
- RF-5: restauración por desmontaje de efectos y retirada de data-party. Apariencia normal permanece montada para conservar preferencias.

## Verificación

Jest de controles, entrada/salida, consultas y cleanup. Inspección Chromium con API simulada, escritorio y móvil, clics, entrada secuencial y pegado, reproducción/navegación y reduced-motion. Ejecutar npm run build, npm run test -- --coverage --watchAll=false --ci y npm run lint desde frontend. Corregir la importación duplicada de useTheme existente en AppearanceControls que impediría compilar.

## Ampliación aprobada

Separar la preferencia normal es/ca/en de la selección efímera de fiesta. Resolver traducciones según modo y restaurar catalán al salir. Colecciones por idioma reutilizan tarjetas y reproductor. La fuente de cada destacado será el ID de vídeo devuelto por la subida autenticada. Verificar sincronización de idioma y colección, normal aislado, cambio aleatorio y fallback de colección vacía. El primer archivo aportado es un MP4 de 567116 bytes; la instancia local en 8080 usa la configuración compartida Supabase.


### Implementación de la ampliación

- `NormalLocale` limita perfiles y registro a es/ca/en. `PartyLocale` añade ocho opciones de fiesta. La selección normal se guarda por identidad; fiesta es temporal y no escribe preferencias de otros idiomas en el perfil. `setAccountLocale` conserva fiesta al refrescar sesión. Salir guarda ca como preferencia normal actual.
- Catálogos estáticos completos en `partyCatalogues.ts`, sin traducción en tiempo de ejecución. Se usó traducción automática para la primera versión de ru/eu/gl/pt y nuevas etiquetas ca/en, comprobando cobertura de claves y parámetros, con correcciones manuales de etiquetas principales. Andaluz y argentino comparten castellano técnico y adaptan expresiones. Revisión por hablantes nativos pendiente.
- `partyText` y `partyMessage` traducen las superficies antiguas solo en fiesta; las etiquetas del modo normal se conservan.
- `partyVideos.ts` contiene IDs de vídeos por idioma. `usePartyVideos` usa el API de detalle existente y cancelación al cambiar idioma. Máximo tres por fila, orden configurado, 404 ocultos, errores de red con reintento. No aplica el filtro de búsqueda a destacados. No se inventan registros para las colecciones vacías.
- Incorporación posterior del MP4: iniciar sesión admin, subirlo en `/upload` con título original, categoría Entertainment y descripción elegida; comprobar reproducción y usar el ID devuelto en `partyVideoIds.gl`. El archivo vive en el almacén gestionado por el backend, fuera del código fuente. La subida aún no se realizó: no se dispone de una sesión admin accesible; el usuario autorizó continuar sin ella.

## Fase 2 - Diseño del interludio

Los RF identificados dentro de esta fase son independientes de los RF de la ampliación anterior.

- RF-6/9: PartyProvider dentro de AuthProvider conserva modo, generación y contador efímeros. AppRoutes reutiliza ese estado. VideoPlayer comunica ended una sola vez por apertura; se excluye el título/recurso de broma. Cambios confirmados de identidad invalidan la sesión fiesta; loading/error transitorios conservan la última identidad.
- RF-7: PartyVideoGate decide una sola vez por apertura (location.key y generación), antes de montar el reproductor normal. Consume la inserción al comenzar; al acabar, saltar o fallar monta el destino original. El segundo ended no modifica la decisión de una apertura ya montada. Se puede abandonar el interludio por navegación ordinaria.
- RF-8: componente de vídeo independiente, controles nativos, botón de salto y fallback a reproducción explícita. Pausa y desmonta al salir. Nunca utiliza videoClient.recordPlay ni componentes con escrituras de actividad. Textos es/ca/en en partyMessages, siguiendo subscriptionMessages.
- RF-10: partyVideoClient usa GET /api/videos con q del título completo y size 100; solo acepta un resultado exacto y una ruta bajo /media/ sin segmentos de recorrido. AbortController cancela la búsqueda al desactivar/cambiar sesión. Ausencia, ambigüedad y error no bloquean el reproductor. No hay dependencia de id 16 ni de rutas absolutas.
- Coordinación: PR #50 abierta inspeccionada. Su App cambia layout/etiquetas de búsqueda; su VideoPlayerPage modifica clasificación en metadatos. Esta fase se limita al proveedor/estado fiesta de App y al gate/evento ended del reproductor; sin editar esas secciones, App.css, catálogos compartidos ni pruebas existentes. Nuevos componentes/clientes/pruebas propios. Revisar integración final con #50 antes de publicar.

Verificación: pruebas React con API simulada para pares sucesivos, duplicados/replay, abandono, navegación, recurso vacío/ambiguo/error, autoplay, cancelación/identidad y ausencia de escrituras. Prueba Chromium independiente con API simulada y el MP4 existente; build, suite Jest/cobertura y lint del frontend.

## Revisión - Inicio de reproducción

- Sustituir completed/complete por started/start. El hook cuenta el primer play por apertura y generación, sin filtrar títulos. VideoPlayer utiliza onPlay; la actividad existente conserva onPlaying.
- PartyVideoGate responde al contador actual (dos inicios) y al recurso, sin capturar la decisión al abrir ni exigir un tercer vídeo. Conserva los hijos montados, ocultos e inertes durante el interludio para no perder posición ni el indicador de inicio contado.
- VideoPlayer pausa su medio durante el interludio y reanuda únicamente si estaba reproduciendo. Suprime autoplay y pausa cualquier play del normal mientras está interrumpido. Saltar/ended/error consume el par; el interludio sigue independiente de las escrituras de actividad. Un recurso tardío activa la misma regla inmediatamente.
- Coordinación remota consultada: ninguna issue abierta; PR #50 modifica exclusivamente VideoMetaRow/audience en VideoPlayerPage. Esta tarea cambia imports, hook/evento y pausa/reanudación del reproductor; no toca VideoMetaRow ni clasificación. Sin reserva remota publicada ni garantía sobre trabajo no publicado.
- Reconstruir en feature/party-play-starts desde main ab669ac y conservar en un commit local verificable. No publicar, fusionar ni cambiar base de datos/configuración.
- Verificar con React StrictMode: dos play sin ended ni tercera navegación, conservación del elemento/posición al continuar, pares repetidos, pausa/reanudación sin doble cuenta, mismo vídeo reabierto, Rick del catálogo, modo normal, cancelaciones, recurso tardío/ausente/error, controles y ausencia de escrituras del interludio. Ejecutar build, Jest con cobertura y lint; comprobar navegador si el entorno local está disponible.


### Mejora visual y código secreto

Rama existente feature/upgrade-modo-fiesta, árbol limpio al comenzar. PartyEffects conserva el estado temporal turbo y listener de teclado con limpieza; atributos raíz limitados a la vida del componente. Lava pasa a trayectorias de 300–600 ms en turbo para una sensación frenética continua, evitando convertir el fondo en destellos de fotograma. Seis explosiones CSS de doce partículas, posiciones y tiempos aleatorios al repetir, sin temporizadores JS adicionales. CSS de fiesta aumenta saturación y define anillos cromáticos sin alterar vídeos o colores de texto. Esc y repetición permiten volver al estado anterior. Pruebas de teclado, aislamiento de campos, limpieza y movimiento reducido, más build/Jest/lint y navegador aislado.


## Llave ProTube (2026-12-01)

Nivel extremo dentro de PartyEffects, sin alterar API/idiomas/búsqueda. Confeti usa ref del nivel vigente sin cancelar expiraciones anteriores; límite de ocho ráfagas. Sesenta fuegos con fases independientes, 1,8s por ciclo (10× la frecuencia agregada del turbo). Animaciones WAAPI por tarjeta descubiertas mediante MutationObserver, colores nuevos en cada ciclo, cancelación de tarjetas retiradas y al salir. Títulos/contadores sobre una superficie clara. Interpretación visual de x500: saturación reforzada y lava 120–240ms, no un factor físico de 500 sobre tiempos/colores.


### Confeti Tecnocampus ×5

El listener de clic lee particleCount de una ref actualizada junto al nivel (20/100/200), conservando los temporizadores de las ráfagas existentes al cambiar de llave.


## Navidad (2026-12-02)

PartyChristmas renderiza SVG propios para gnomos/árbol y 80 copos CSS con fases, tamaños y velocidades diferentes, ciclos infinitos sin generar nodos/timers por fotograma. Árbol detrás del contenido; gnomos y nieve en capas transparentes sin pointer events, aria-hidden. Boolean christmas independiente del nivel turbo en PartyEffects; mismo detector de teclado y limpieza por desmontaje. CSS responsive para laterales móviles. Sin dependencias ni medios externos.


### Más nieve, gnomos correteando y dos árboles

ChristmasTree recibe side left/right. Nieve mantiene un conjunto fijo de 240 nodos CSS. Recorridos de gnomos mediante transform translate3d en bucle, diferentes duraciones/fases/direcciones; dimensiones de viewport adaptan el trayecto. Árboles detrás del contenido en ambos bordes. Sin timers ni dependencias nuevos.


## Corrección Rick Roll e idiomas (2026-12-02)

Fallo reproducido con prueba en ruso: partyMessages solo contenía es/ca/en; Interlude accedía a messages.title sobre undefined. Completar seis idiomas ausentes y tipar el diccionario como Record<Locale, InterludeMessages> para exigir cobertura al añadir idiomas. Prueba parametrizada de dos pares en todos los idiomas. No cambios de contador, recursos, API o efectos.

## Jordi bailando (2026-12-04)

PartyDancers usa cuatro figuras SVG con camiseta, extremidades articuladas y las tres imágenes originales como assets locales de UI. Recorte visual de la foto mediante clip-path SVG/CSS, sin generar otra identidad. PartyEffects conserva un boolean independiente y amplía el detector existente. Trayectorias WAAPI con destinos aleatorios dentro del viewport, nuevo destino al terminar y cancelación al desmontar/cambiar movimiento reducido/redimensionar. CSS anima baile; dos muñecos en móvil. No dependencias, APIs, subida de vídeos ni cambios al modo normal. Pruebas de clave, exclusiones, coexistencia y limpieza; build, Jest, lint y navegador aislado con comprobación visual.

### RF-16: portátil interactivo
PartyDancers convierte figuras en botones, estado active/celebrating con bloqueo síncrono ref. Pausa WAAPI del seleccionado; dos timers con limpieza para cambio de paleta a 2500ms y reanudación a 3500ms. Portátil SVG, manos y líneas de código CSS; explosión decorativa acotada al muñeco. Callback estable PartyEffects cambia los cuatro colores entre paletas contrastadas sin remontar blobs ni modificar superficies de contenido. El resto de la capa sigue pointer-events none. Pruebas de exclusión mutua, cancelación, cambio de fondo/reinicio y teclado; navegador con clic real, movimiento/reanudación y reduced motion.

RF-16 ampliado: pausar/reanudar el mapa completo de trayectorias; active indica secuencia global y origen de burbuja. Timers 1500/2500/3500ms con limpieza. Todos muestran portátil/enfado SVG. Burbuja fixed de diámetro 300vmax con centro en coordenadas del botón, escala hasta cubrir esquinas y fade al cambiar paleta. Paletas de baja luminosidad y base oscura; clase temporal data-party-hacked para texto sobre fondo expuesto, conservando superficies. Pruebas actualizadas para cuatro portátiles, pausa global, burbuja única, geometría viewport, paleta y reset.

Alternancia palette -1/0 con callback estable; capturar intención de burbuja clara al comenzar para conservarla tras cambiar paleta. CSS cabecera limitado a .App--party y dimensiones clamp del muñeco multiplicadas por 1,30, manteniendo cálculo de límites. Verificar dos ciclos, posición de cabecera y tamaños en navegador.

LanguageSelector party solo ofrece ru/gl/ca/pt/es-AR/en; partyLocales y catálogos permanecen completos internamente para no alterar mensajes de interludio aún en ruso/eu/andaluz; navegación de fiesta deja de listarlos.

Corrección del sorteo: exportar availablePartyLocales con los seis idiomas visibles y usarla para el inicio aleatorio. Mantener PartyLocale para compatibilidad de traducciones. Verificar cada intervalo del sorteo y sus límites.
