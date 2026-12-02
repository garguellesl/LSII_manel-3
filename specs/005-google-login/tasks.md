# Tareas - Acceso con Google

Spec: [spec.md](spec.md) | Plan: [plan.md](plan.md). Alcance: implementación local completa autorizada.

- [x] T1 - Identidad, migración y separación de cuentas (RF-1/2). GoogleAccountServiceTest: 6 pruebas; PostgreSqlPersistenceTest incluye migración y reinicio dev/prod con V15. Ver ejecución conjunta inferior.
- [x] T2 - OIDC, sesión local y configuración opcional (RF-3/4). GoogleOidcFlowTest: 3 pruebas con servidor local, JWT RSA firmado y endpoints de token/JWK/userinfo; GoogleLoginSecurityTest: 4; configuración/OIDC: 6; opciones: 1. Ver ejecución conjunta inferior.
- [x] T3 - Interfaz e idiomas, pruebas mockeadas (RF-5). GoogleSignIn/client y regresión de Authentication en Jest; traducciones de todos los catálogos existentes y enlaces OAuth por el proxy DEV. Build/Jest/lint satisfactorios. Sin auditoría visual adicional por petición «Sin auditoria».
- [x] T4 - Verificación conjunta y documentación/handoff (RF-1 a RF-5). Comandos/resultados siguientes; preparación local completa, activación real y entrega externa pendientes.

## Validación

| RF | Evidencia | Resultado |
| --- | --- | --- |
| RF-1/2 | GoogleAccountServiceTest; persistencia/migraciones; login local existente | Maven prod clean verify satisfactorio. Alta/repetición/colisiones/concurrencia, datos ausentes, cuenta sin contraseña y preservación de cuentas actuales |
| RF-3/4 | GoogleOidcFlowTest, GoogleLoginSecurityTest, GoogleOAuthConfigurationTest, GoogleOidcUserServiceTest, AuthProvidersControllerTest | Satisfactorio: flujo firmado completo simulado, state/nonce inválidos, correo no verificado, sesión/CSRF/logout; desactivado sin credenciales y activado sin secretos falla al arrancar |
| RF-5 | GoogleSignIn.test.tsx, googleAuthClient.test.ts, Authentication.test.tsx | Build, 61 suites/509 tests/1 snapshot y lint satisfactorios; API mockeada, carga/disponible/desactivado/error/reintento/idiomas/conflictos y formulario de contraseña conservado |

## Comandos ejecutados (2026-12-02)

- Backend, Java 21.0.12.1: `mvn -B -ntp -Pprod clean verify` (Maven de IntelliJ, sin wrapper local): BUILD SUCCESS, 289 tests, 0 fallos/errores, 1 omitido en MediaStorageServiceTest. JaCoCo satisface todas las puertas de clase y bundle: instrucciones 93.00%, líneas 93.95%, métodos 93.70%. Incluye npm ci/build:prod y jar ejecutable. PostgreSQL de Testcontainers, sin acceso a Supabase.
- Frontend: `npm ci --cache <cache temporal> --no-audit --no-fund`, `npm run build`, `npm run test -- --coverage --watchAll=false --ci --runInBand`: 61 suites, 509 tests y 1 snapshot correctos; cobertura de statements 92.86%, funciones 88.79%, ramas 87.48%; umbrales satisfechos. `npm run lint`: correcto.
- Configuración: con JDK 21 en PATH, `python -m unittest discover -s tooling/database -p 'test_*.py'`: 19 pruebas correctas.
- `git diff --check`: correcto antes del cierre; se repite tras documentación. No se repiten suites completas después de cambios solo documentales.

## Fallos corregidos y límites

- La primera prueba de concurrencia detectó una cuenta ya confirmada entre consultas de subject/email; se añadió la segunda consulta del subject antes de rechazar el email. Los conflictos de inserción se resuelven tras rollback con transacción nueva. Repetición enfocada y suite completa correctas.
- Se corrigió el restub de Mockito de una excepción ya configurada y una aserción de DOM transitorio al volver a perfil durante su revalidación; conserva el mismo resultado esperado. Lint inicial falló por formato de líneas nuevas, corregido con Prettier.
- Los primeros comandos de compilación/descarga fallaron por permisos del sandbox y se repitieron con permisos ampliados; no se modificó código para evitarlos. Una ejecución inicial de Maven interpretó mal una propiedad sin comillas en PowerShell; corregida antes de probar.
- Jest informa de advertencias act de actualizaciones asíncronas, incluida disponibilidad Google; las pruebas pasan. Vite avisa del tamaño de bundle; npm informa de dependencias vulnerables existentes, sin cambiar versiones ajenas al alcance. No se afirma auditoría de seguridad de dependencias.

## Cierre

Implementación y validación automatizada locales completadas. Google queda desactivado por defecto. Pendiente: credenciales/consentimiento/URI en Google Cloud, prueba real según docs/GOOGLE_LOGIN.md, revisión del equipo, CI remota y despliegue. DELIVERY usa ⚠️ para distinguir código implementado de disponibilidad real. No se aplicó V15 a la base compartida ni se sustituyó el contenedor existente. No hay commit/push/PR.
