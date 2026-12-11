# Delivery: corregir incongruencias documentales

- Shared task: petición del usuario en el chat; sin issue ni PR publicados.
- Owner / reviewer: Codex por petición del usuario / responsable de entrega de manel-3 confirma pruebas reales y aprobación de prompts.
- State: review (corrección local y comprobaciones documentales completas).
- Branch / PR: cambios locales sin commit sobre main; sin cambio de rama ni publicación.
- Last update: 2026-12-11, Europe/Madrid.
- Baseline: `6fcdc50ca5be30e8585a2ad01602470e06e4f4b7`; árbol limpio al comenzar.
- Coordination: consulta GitHub del 2026-12-11 sin PR abiertas; no se afirma reserva entre clones.

## Scope and acceptance

Corregir los puntos 4–9 solicitados de la revisión: Storage, cobertura/CI, comprobaciones reales, arranque, grupo y aprobación de prompts. Paths: DELIVERY.md, README.md, docs/GOOGLE_LOGIN.md, evidencia de Google y sprint 5, sus handoffs y prompts. Sin cambios de comportamiento, API, migraciones o configuración. No se corrigen los puntos 1–3. Verificación documental y diff, sin repetir suites de código por estos cambios.

## Handoff

- Cambios: declaración de Supabase Storage y cobertura parcial, CI actual y porcentajes históricos diferenciados; grupo manel-3 sin integrantes ficticios; arranque coherente con PostgreSQL y Vite 5174; cierre de comprobaciones reales por confirmación del responsable; actualización de cabeceras de prompts conservando texto y aprobaciones históricas.
- Evidencia existente: [CI del 2026-12-10](https://github.com/garguellesl/LSII_manel-3/actions/runs/48630572943), commit baseline: 542 pruebas frontend, 290 backend sin omitidas, 62 E2E y seed/verify de persistencia satisfactorios. No son pruebas ejecutadas de nuevo para esta corrección.
- Verificación documental: `git diff --check` correcto. Comprobación con `python -`: los cuerpos y notas de los 64 prompts modificados coinciden exactamente con HEAD; los tres registros aprobados históricamente y TEMPLATE.md no cambian; los 131 destinos de enlaces locales comprobados existen; cabecera manel-3 correcta. Una primera comprobación detectó el campo Status antiguo en el registro de coordinación; se corrigió y la repetición pasó. No se repiten build, lint ni suites por este cambio documental.
- Prompt: [59-delivery-documentation](../../../prompts/59-delivery-documentation.md), aprobación comunicada por el responsable el 2026-12-11; límites en [registro](../../../prompts/README.md).
- Pendientes: revisión de los cambios locales; sin bloqueos documentales conocidos. Los porcentajes del 2026-12-02 se conservan expresamente como históricos; se enlazan los informes de la CI actual sin inventar porcentajes nuevos.
- Siguiente paso: revisar e integrar los cambios mediante el flujo de PR del equipo; no se ha creado commit ni push.
- Sin liberación o transferencia de propiedad inferida.
