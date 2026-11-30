# Modo fiesta

- Petición autorizada por Ruben en el chat el 2026-11-30, Europe/Madrid. Responsable de implementación local: Codex; revisión de equipo pendiente.
- Rama feat/modo-fiesta-on desde 0f3b081. Fase 1 fusionada mediante PR #49 en main 0613a0b, verificado en historial local el 2026-11-30.
- GitHub API consultada: sin issues ni PR abiertas. Registro remoto de esta tarea aún no publicado.
- Alcance: App.tsx, AppearanceControls, SearchBar, nuevos PartyEffects/party.css, catálogo i18n, e2e/tests/appearance.spec.ts (botón habilitado y tabulación), pruebas relacionadas (incluidas cuatro esperas de Authentication), specs/004-party-mode y trazabilidad.
- Contratos: estado UI local y props opcionales. Consulta/API existente conserva texto lógico.
- Verificado build, 335 pruebas, lint sin errores y Chromium con datos simulados en fase 1. Evidencia: [tareas](../../../specs/004-party-mode/tasks.md). La continuación autorizada del Rick Roll tiene [traspaso propio](party-rick-roll.md).
