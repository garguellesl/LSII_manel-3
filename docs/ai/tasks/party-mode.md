# Modo fiesta

- Petición autorizada por Ruben en el chat el 2026-11-30, Europe/Madrid. Responsable de implementación local: Codex; revisión de equipo pendiente.
- Rama feat/modo-fiesta-on desde 0f3b081. Fase 1 fusionada mediante PR #49 en main 0613a0b, verificado en historial local el 2026-11-30.
- GitHub API consultada: sin issues ni PR abiertas. Registro remoto de esta tarea aún no publicado.
- Alcance: App.tsx, AppearanceControls, SearchBar, nuevos PartyEffects/party.css, catálogo i18n, e2e/tests/appearance.spec.ts (botón habilitado y tabulación), pruebas relacionadas (incluidas cuatro esperas de Authentication), specs/004-party-mode y trazabilidad.
- Contratos: estado UI local y props opcionales. Consulta/API existente conserva texto lógico.
- Fase 1 verificada con build, 335 pruebas, lint sin errores y Chromium con datos simulados. Evidencia: [tareas](../../../specs/004-party-mode/tasks.md).


## Ampliación autorizada: idiomas y destacados

- Base de esta ampliación: 24c644f, rama feat/modo-fiesta-on. Responsable local Codex; revisión de equipo pendiente.
- Estado: implementación y validación local completadas para RF-6/7/8; RF-9 aplazada con autorización explícita del usuario.
- Alcance adicional: i18n, selector, App, PartyEffects, superficies antiguas de cuenta/perfil/historial/Me gusta/reproductor/formularios, configuración/hook/componentes de destacados y sus pruebas. Sin cambios de contratos HTTP o base de datos. Registro/perfiles conservan idiomas backend es/ca/en.
- Evidencia final: [tasks.md](../../../specs/004-party-mode/tasks.md), 358 pruebas, build/lint correctos y Chromium desktop/móvil. El chequeo opcional amplio de tipos sigue detectando deuda previa fuera de los nuevos módulos; detalle en tasks.md.
- Siguiente paso: revisar traducciones con hablantes nativos; cuando se disponga de sesión admin, subir Rajoy y los alcaldes y los vecinos.mp4, verificar reproducción e incorporar su ID en partyVideoIds.gl. Las otras colecciones esperan vídeos del usuario. No se guardaron credenciales ni se publicó la rama.
- Trazabilidad: prompts/43-party-languages-featured.md (pendiente de revisión del equipo).
- La continuación autorizada del Rick Roll tiene [traspaso propio](party-rick-roll.md).

## Integración con fase 2 (2026-11-30)

- Se integró `main` en esta rama, conservando las ampliaciones de idiomas/destacados y el interludio Rick Roll. App mantiene la selección de idioma de fiesta junto al estado de sesión gestionado por PartyProvider.
- Verificación del árbol integrado: `npm run build` correcto; 50 suites, 387 pruebas y 1 snapshot pasan; lint sin errores (un aviso existente en HistoryPage); `git diff --cached --check` correcto.
- Siguiente paso: revisión del equipo; quedan pendientes la revisión lingüística nativa y, cuando haya sesión admin, la subida/configuración del destacado gallego.
