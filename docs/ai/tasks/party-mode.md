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


## Mejora visual y Tecnocampus (2026-12-01, Europe/Madrid)

- Rama ya existente feature/upgrade-modo-fiesta, base cd45330; árbol limpio al comenzar. Codex implementa el alcance autorizado por el usuario; estado review local, revisión del equipo pendiente.
- Cambios acotados a PartyEffects, party.css, sus pruebas, spec 004 y documentación. Sin nuevos contratos ni dependencias. PR abiertas 50/54/55 consultadas por API: ninguna modifica esos tres archivos; esto no acredita ausencia de trabajo no publicado.
- Fondo más visible y seis explosiones decorativas detrás del contenido. Código Tecnocampus, insensible a mayúsculas, fuera de campos editables, activa turbo temporal con lava 300–600ms y contornos cromáticos; Esc/repetir lo desactiva. Limpieza al salir y movimiento reducido. No se altera Rick Roll.
- Build y lint correctos; 396 pruebas pasan con concurrencia limitada tras timeout de una prueba de perfil. Chromium desktop/móvil y capturas revisadas. Evidencia completa en specs/004-party-mode/tasks.md.
- Trazabilidad: prompts/45-party-visual-turbo.md. Siguiente paso: revisión visual del usuario y revisión de equipo; sin commit/push.


## Llave ProTube (2026-12-01)

- Ampliación autorizada en la misma rama, limpia al iniciar y un commit por delante de origin; se conserva ese commit. Estado review local, responsable Codex, equipo pendiente.
- Alcance: PartyEffects, party.css, sus pruebas y spec 004. ProTube activa nivel extremo: partículas 20→200 y emisores 6→60 al ritmo turbo; toda la tarjeta cambia con colores independientes. Esc/repetición/salida limpian el estado; Tecnocampus permite bajar a turbo. Movimiento reducido respetado, sin cambios de backend, medios o búsqueda.
- 400 pruebas correctas, build/lint y navegador aislado desktop/móvil. Evidencia y límites en specs/004-party-mode/tasks.md. Prompt 46 pendiente de revisión de equipo.
- Siguiente paso: revisión visual del usuario. No commit/push.

Ajuste autorizado Tecnocampus x5: 100 partículas por clic, fiesta básica 20 y ProTube 200. Ref de conteo conserva expiraciones al cambiar de nivel. Build/lint correctos y 401 pruebas pasan. Prompt 47, revisión de equipo pendiente. Misma rama y cambios anteriores conservados.


## Navidad (2026-12-02, Europe/Madrid)

- Rama feature/modo-fiesta-xmas, ya activa. Responsable local Codex; estado review. DELIVERY.txt modificado previamente por el usuario, conservado intacto.
- PartyEffects incorpora llave navidad y estado independiente; nuevo PartyChristmas.tsx/partyChristmas.css con árbol SVG iluminado, gnomos animados y 80 copos continuos. Esc/repetición/salida limpian decoración. Compatible con las otras llaves; movimiento reducido estático. Sin backend, búsqueda, traducciones o medios nuevos.
- Pruebas añadidas a PartyEffects; build/lint correctos, 461 pruebas y verificación Chromium desktop/móvil. Evidencia en specs/004-party-mode/tasks.md. PR abiertas 58/57/50 sin solapamiento publicado en estos archivos, sin garantía sobre trabajo no publicado.
- Prompt 48 pendiente de revisión de equipo. Siguiente paso: revisión visual del usuario. No commit/push.


Ampliación autorizada posterior: triple nieve (240), árbol a cada lado y gnomos correteando en bucles independientes, manteniendo baile de extremidades. Rama feature/modo-fiesta-xmas; DELIVERY.txt previo conservado. Build/lint, 461 pruebas y Chromium desktop/móvil correctos; detalle en spec 004. Prompt 49 pendiente de revisión de equipo. Sin commit/push.
