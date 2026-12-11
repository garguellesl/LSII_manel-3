# google-oauth: acceso con Google para cuentas nuevas

- Owner: Codex por petición del usuario; reviewer humano pendiente. State: review (implementación y verificación local completas).
- Rama: feature/google-oauth-new-accounts, worktree aislado. Baseline: main 833a5b3 después del merge del usuario. Main y DELIVERY.txt modificado se preservan.
- Registro compartido: sin issue; consulta GitHub 2026-12-02 sin issues/PR abiertas. Pregunta sobre trabajo no publicado pendiente; no se afirma reserva entre clones.
- Cambios: configuración OAuth/SecurityConfig y handlers que reutilizan SessionAuthentication; UserAccount/repositorio, GoogleAccountService, AuthProvidersController/DTO, V15__google_accounts.sql y tests relacionados; googleAuthClient/GoogleSignIn, AuthPage, idiomas, Vite, Compose/.env.example y documentación/spec/prompt. SessionAuthentication y AuthController no necesitan cambios. Sin modificaciones de medios, APIs de contenido ni DTO de usuario.
- Contratos, aceptación y evidencia: [005-google-login](../../../specs/005-google-login/tasks.md).
- Migración prevista: V15, disponible en baseline; revalidar antes de merge.
- Excluido: vincular cuentas antiguas, Supabase Auth, credenciales reales, publicación y despliegue.
- Prompt: [48-google-login](../../../prompts/48-google-login.md), revisión del equipo pendiente.
- Checks: Maven prod clean verify (289 tests, 1 omitido, JaCoCo correcto, jar con React); frontend build/61 suites/509 tests/lint; 19 pruebas de configuración satisfactorias. Evidencia y fallos corregidos en tasks.md. Usuario solicita «Sin auditoria»; sin auditoría UI adicional. Flujo completo con proveedor simulado local correcto; no prueba real con Google.
- Pendientes: configurar cliente/consentimiento/credenciales/URI y completar comprobación real; revisión/CI remota e integración mediante PR. Sin despliegue ni cambios a Supabase. DELIVERY del worktree indica implementación pendiente de activación real; el DELIVERY.txt modificado de main se conserva intacto.
- Siguiente paso: configurar las variables privadas descritas en docs/GOOGLE_LOGIN.md, verificar acceso real y preparar revisión/integración cuando se autorice. Revalidar V15 y solapamientos antes de merge.
- No se libera ni transfiere propiedad; no se publican mensajes/issues sin autorización.

## Actualización de entrega (2026-12-11, Europe/Madrid)

Los apartados anteriores conservan el estado histórico del trabajo local. La implementación está en main `6fcdc50`, con [CI satisfactoria](https://github.com/garguellesl/LSII_manel-3/actions/runs/48630572943). El responsable de entrega de manel-3 confirmó que realizó el acceso con Google real y la aprobación de prompts. Ver [evidencia manual de entrega](../../../specs/005-google-login/tasks.md#confirmación-de-entrega-2026-12-11) y [registro de aprobación](../../../prompts/README.md). La configuración sigue siendo opcional y desactivada por defecto. No se repitió el flujo real desde el agente ni se publicaron cambios.
