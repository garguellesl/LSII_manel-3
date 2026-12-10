# Destacados por idioma
Responsable local Codex; rama feat/fiesta-mode-dance. Configuración de IDs y selector completados. Selección visible de fiesta: ruso, gallego, catalán, portugués, argentino e inglés; se ocultan euskera y andaluz. Mapa: gl [86,82,87], es-AR [98,99,100], ca [89,90,104], pt [97,96,105], ru [85,92,91], en [88,103,102]. Todos responden por API local. Build, lint y 524 pruebas pasan. Imagen protube:local reconstruida y servicio actualizado; saludable. Se comprobaron los 18 IDs y bundle servido sin Euskara/Andaluz. Los demás idiomas base siguen definidos internamente para no alterar mensajes de interludio. Sin commit/push. El usuario puede refrescar http://localhost:8080 con Ctrl+F5.

Idiomas retirados y Docker: selector visible de fiesta ru/gl/ca/pt/es-AR/en; construido contenedor y servicio saludable. Asset /assets/index-teqHcZ3h.js validado: etiquetas actuales presentes, Euskara/Andaluz ausentes, los 18 IDs incluidos. Endpoints GET de todos los IDs responden. Build frontend correcto. Despliegue Docker completado.

Corrección tras revisión: versiones anteriores no habían quitado las opciones porque el mapa partyLocales no gobierna la lista desplegada; las opciones provienen directamente de LanguageSelector. Corregido LanguageSelector, centrados destacados con party-featured-grid. Docker ahora sirve /assets/index-B5HSUCzl.js y /assets/index-vXi8-9fY.css; validado ausencias Euskara/Andaluz, IDs y centrado; health healthy, 18 IDs por API. Test partyLocale: 18 pasan. Usuario refrescar con Ctrl+F5.

Corrección de catálogo recomendado: al cambiar modo ahora se borran filtros normales junto con búsqueda. Docker rebuilt/restarted, healthy; 102 vídeos disponibles vía API. Captura/repro anterior mostró el catálogo, pero el caso de filtros heredados podía dejarlo vacío.

Sorteo corregido 2026-12-10 en feat/party-mode-video-language-reapply: excluye eu/andaluz; mantiene traducciones internas. README actualizado. Evidencia en specs/004-party-mode/tasks.md.
