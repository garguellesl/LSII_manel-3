# Volumen catapulta

- Shared task: petición en chat; sin issue/PR publicada.
- Owner / reviewer: Codex, ejecución local solicitada por usuario / sin asignar.
- State: review (local).
- Branch: feature/catapulta, creada por usuario.
- Last update: 2026-12-10, Europe/Madrid.
- Baseline: 477c76f; árbol limpio al comenzar.
- Coordination: GitHub search repo is:open devuelve cero issues/PR; sin garantía sobre trabajo no publicado.

## Scope and acceptance

RF-17/20 de [spec 004](../../../specs/004-party-mode/spec.md). Paths: PlaybackProvider, nuevos PartyPlayerControls/PartyVolumeControl, CSS/mensajes y pruebas propias, README, spec 004, CONTEXT y prompt 58. Sin backend, medios, dependencias, contratos API ni interludio.

## Handoff

Implementados PartyVolumeControl/PartyPlayerControls, integración mínima con PlaybackProvider y pruebas nuevas. Solo fiesta: controles propios con botón de volumen 48px, carga 0–5s/0–75°, volumen en directo, vuelo de bola 650ms, teclado, cancelaciones y movimiento reducido. Normal recupera controles nativos sin sustituir el medio. Interludio oculta/desactiva shell y desmonta catapulta. Refinamiento solicitado: mecanismo y bola blancos, frase corta, sin tiempo/ángulo visibles. README y contexto actualizados.

Evidencia y límites: [catapulta en spec 004/tasks.md](../../../specs/004-party-mode/tasks.md): build/lint pasan; 64 suites, 542 tests, 1 snapshot y cobertura pasan; 19 tests nuevos; Chrome escritorio y 400×832 revisados. Consola local con 401 de sesión y 403 de plays, sin errores JS de catapulta observados. Movimiento reducido probado en Jest, no navegador.

Siguiente paso: revisión del usuario/equipo de cambios locales en feature/catapulta. Servidor Vite disponible en 127.0.0.1:5174, sin actualizar Docker. Sin commit/push/PR. Prompt 58 pendiente de revisión de equipo; sin liberación o transferencia de propiedad.
