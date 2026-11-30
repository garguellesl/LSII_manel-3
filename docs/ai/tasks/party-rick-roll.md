# Modo fiesta - Rick Roll

- Petición: «implementalo», 2026-11-30 Europe/Madrid. Usuario confirma el recurso existente en BD. Responsable local Codex; revisión de equipo pendiente.
- Rama feature/party-rick-roll desde main 0613a0b (PR #49 ya fusionada). Estado review local; revisión del equipo pendiente. Árbol limpio antes de empezar.
- Coordinación remota: ninguna issue abierta; PR #50 abierta inspeccionada. Sus cambios de clasificación/layout se mantienen fuera de este alcance; integración limitada al estado fiesta de App y gate/ended en VideoPlayerPage, más archivos nuevos. Ver separación en el plan. Sin registro remoto publicado ni garantía sobre trabajo no publicado.
- Alcance: App.tsx, VideoPlayerPage.tsx solo puntos anteriores; nuevos PartyProvider, contexto/hook, PartyVideoGate/interludio/CSS, cliente/textos y pruebas; specs/004-party-mode, CONTEXT y prompt. Sin backend, migraciones, dependencias o medios nuevos.
- Contratos: reutiliza búsqueda pública /api/videos y URLs /media; estado efímero local. No modifica actividad/reacciones/historial.
- Implementado: cuenta el primer ended por apertura, excluye el Rick Roll, intercala antes del siguiente vídeo tras dos finales y conserva su URL. Saltar/terminar/error continúa; salir/cambiar identidad cancela. Resolución del recurso por título, ausencia/ambigüedad/error no bloquean. Reproductor de broma independiente, sin escrituras de actividad.
- Verificación: build correcto, 48 suites/364 pruebas/1 snapshot y cobertura pasan; lint sin errores (aviso existente de HistoryPage). Chromium con API simulada y MP4 real verifica dos pares, salto/final, móvil y restauración. [Evidencia RF-6 a RF-10](../../../specs/004-party-mode/tasks.md).
- Sin backend/E2E completo con backend, CI remota, commit/push/PR ni despliegue. Siguiente paso: revisión de cambios locales e integración final con PR #50 antes de publicar.
