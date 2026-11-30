# Plan - Modo fiesta

Spec: [spec.md](spec.md). Plan funcional aprobado en el chat.

## Diseño

- RF-1/5: estado de sesión en AppRoutes, activación desde AppearanceControls y navegación al catálogo. Propiedad partyMode opcional para SearchBar. Reutilización del catálogo y de sus filtros URL. La búsqueda de fiesta usa estado local síncrono para admitir escritura rápida. Cada cambio de modo vacía la búsqueda y reinicia la página.
- RF-2/3: PartyEffects montado únicamente durante fiesta; portal para fondo y partículas, tokens CSS acotados por data-party, cancelación de listeners, timers y animaciones. Animaciones nativas y CSS, sin dependencia adicional.
- RF-4: presentación bidi invertida en el input solo en fiesta. El navegador conserva edición nativa y valor lógico para API y tecnologías de asistencia. Confirmar representación real mediante Chromium.
- RF-5: restauración por desmontaje de efectos y retirada de data-party. Apariencia normal permanece montada para conservar preferencias.

## Verificación

Jest de controles, entrada/salida, consultas y cleanup. Inspección Chromium con API simulada, escritorio y móvil, clics, entrada secuencial y pegado, reproducción/navegación y reduced-motion. Ejecutar npm run build, npm run test -- --coverage --watchAll=false --ci y npm run lint desde frontend. Corregir la importación duplicada de useTheme existente en AppearanceControls que impediría compilar.

## Fase 2 - Diseño del interludio

- RF-6/9: PartyProvider dentro de AuthProvider conserva modo, generación y contador efímeros. AppRoutes reutiliza ese estado. VideoPlayer comunica ended una sola vez por apertura; se excluye el título/recurso de broma. Cambios confirmados de identidad invalidan la sesión fiesta; loading/error transitorios conservan la última identidad.
- RF-7: PartyVideoGate decide una sola vez por apertura (location.key y generación), antes de montar el reproductor normal. Consume la inserción al comenzar; al acabar, saltar o fallar monta el destino original. El segundo ended no modifica la decisión de una apertura ya montada. Se puede abandonar el interludio por navegación ordinaria.
- RF-8: componente de vídeo independiente, controles nativos, botón de salto y fallback a reproducción explícita. Pausa y desmonta al salir. Nunca utiliza videoClient.recordPlay ni componentes con escrituras de actividad. Textos es/ca/en en partyMessages, siguiendo subscriptionMessages.
- RF-10: partyVideoClient usa GET /api/videos con q del título completo y size 100; solo acepta un resultado exacto y una ruta bajo /media/ sin segmentos de recorrido. AbortController cancela la búsqueda al desactivar/cambiar sesión. Ausencia, ambigüedad y error no bloquean el reproductor. No hay dependencia de id 16 ni de rutas absolutas.
- Coordinación: PR #50 abierta inspeccionada. Su App cambia layout/etiquetas de búsqueda; su VideoPlayerPage modifica clasificación en metadatos. Esta fase se limita al proveedor/estado fiesta de App y al gate/evento ended del reproductor; sin editar esas secciones, App.css, catálogos compartidos ni pruebas existentes. Nuevos componentes/clientes/pruebas propios. Revisar integración final con #50 antes de publicar.

Verificación: pruebas React con API simulada para pares sucesivos, duplicados/replay, abandono, navegación, recurso vacío/ambiguo/error, autoplay, cancelación/identidad y ausencia de escrituras. Prueba Chromium independiente con API simulada y el MP4 existente; build, suite Jest/cobertura y lint del frontend.
