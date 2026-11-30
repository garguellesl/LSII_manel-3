# Plan - Modo fiesta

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
