# Plan - Acceso con Google

Spec: [spec.md](spec.md). Baseline verificado: 833a5b3, Java 21/Spring Boot 3.3.3, React/TypeScript/Vite. Estado: listo para ejecución.

## Diseño

- RF-1/2: GoogleAccountService aplica las reglas mediante repositorio y transacciones; UserAccount incorpora googleSubject. V15 añade identidad única y permite password_hash nulo exclusivamente para cuentas Google; ninguna fila antigua se transforma. El login local rechaza cuentas sin contraseña con su error genérico habitual. Subject, no email, identifica accesos posteriores. El correo se normaliza al crear; nunca se reasigna automáticamente.
- RF-3: spring-boot-starter-oauth2-client, gestionado por el parent existente, aporta flujo Authorization Code/OIDC, validación de firma/issuer/audience/state/nonce. GoogleOidcUserService delega validación al proveedor estándar y transforma su identidad a ID Protube. Un handler reutiliza SessionAuthentication; fallos limpian contexto y sesión y redirigen únicamente a destinos constantes.
- RF-4: registro Google programático condicionado por pro_tube.google.enabled; sin descubrimiento de red al arrancar. Credenciales y URI de retorno desde entorno; se retiran propiedades OAuth antiguas sin implementación. Compose pasa solo variables opcionales. Vite proxy conserva el host para inicio/callback OAuth.
- RF-5: cliente pequeño consulta opciones públicas; control de navegación junto al formulario existente, sin rediseño ni recursos gráficos. Mensajes por códigos cerrados y traducciones normales existentes. Reutilizar clases y estados de autenticación; prueba de componente con frontera API mockeada.

## Contratos

- GET /api/auth/providers, público: 200 {"google": boolean}, sin credenciales ni datos de usuario.
- GET /oauth2/authorization/google: redirección al proveedor cuando está activado.
- GET /login/oauth2/code/google: callback de Spring Security. Éxito a /; fallo a /login?oauth=existing_account|invalid_identity|failed.
- Los DTO UserResponse, /api/users/me y las APIs privadas conservan contrato y principal local numérico.
- pro_tube.google.enabled=${ENV_PROTUBE_GOOGLE_ENABLED:false}; client-id/secret desde ENV_PROTUBE_GOOGLE_CLIENT_ID/SECRET; redirect-uri opcional ENV_PROTUBE_GOOGLE_REDIRECT_URI, por defecto {baseUrl}/login/oauth2/code/google.

## Verificación

- PostgreSQL Testcontainers: alta/repetición/concurrencia, conflicto email local y Google, migración compatible y exclusión mutua de métodos.
- Unitarias de OIDC y handlers: correo no verificado/ausente, identidad inválida, errores seguros, principal/sesión local. MockMvc: opciones, inicio con state/nonce y callback inválido; regresión de login/CSRF/logout existente.
- Jest: opciones disponibles/desactivadas/error, enlace real, mensajes de fallo y formularios conservados.
- Backend: Java 21 Maven clean verify. Frontend: npm ci, npm run build, npm run test -- --coverage --watchAll=false --ci, npm run lint. Sin pruebas contra Supabase ni credenciales reales.
- Riesgo operativo: registrar URI exacta en Google y recrear Compose con variables; no se hace automáticamente. V15 debe revalidarse ante futuras migraciones del equipo.
