# Acceso con Google

Google es un método adicional de acceso mediante Spring Security/OIDC. Las cuentas actuales conservan contraseña, ID y contenido; no se vinculan ni convierten. Si el correo ya pertenece a otra cuenta, se indica usar su método original. Una cuenta Google se reconoce por su identidad estable del proveedor, incluso si cambia de correo. El registro con contraseña sigue disponible.

## Configuración

Desactivado por defecto: la app arranca sin credenciales de Google y los formularios mantienen el acceso con contraseña. Para activarlo, crear un cliente OAuth de tipo aplicación web en Google Cloud, configurar el consentimiento y registrar la URI exacta de retorno:

- Compose en el puerto publicado por defecto: `http://localhost:8080/login/oauth2/code/google`.
- Vite DEV: `http://localhost:5174/login/oauth2/code/google`. Vite reenvía inicio y callback al backend conservando el host del navegador.
- Otro puerto/dominio: registrar su origen real más `/login/oauth2/code/google`. En producción pública usar HTTPS y cookie Secure; la URI debe coincidir exactamente con Google.

Variables del proceso backend o `.env` local ignorado de Compose:

```dotenv
ENV_PROTUBE_GOOGLE_ENABLED=true
ENV_PROTUBE_GOOGLE_CLIENT_ID=
ENV_PROTUBE_GOOGLE_CLIENT_SECRET=
# Opcional: URI absoluta registrada. Si se omite, usa el origen de la petición.
ENV_PROTUBE_GOOGLE_REDIRECT_URI=
```

Completar los dos valores vacíos de credenciales localmente; no publicarlos ni enviarlos por chat. Un cliente en modo de prueba puede requerir añadir las cuentas de prueba en Google. Con Maven/IntelliJ, las variables pertenecen al proceso backend: el `.env` de Compose no se carga automáticamente en Java.

Recrear el servicio con `docker compose up -d --build --wait app` después de configurar; Start/Stop del contenedor no incorpora variables nuevas. Esto aplica Flyway V15 al arrancar: hacer la copia de seguridad habitual antes de desplegar. La implementación no migra ni ejecuta pruebas sobre la base compartida durante desarrollo.

## Comprobación manual

1. Abrir `/login` o `/register`: aparece «Continuar con Google» al consultar `GET /api/auth/providers` con `google=true`.
2. Entrar con un correo nuevo y ver el catálogo con sesión iniciada; comprobar perfil, subida y logout. Volver a entrar: mismo usuario y contenido.
3. Intentar Google con el correo de una cuenta existente: mensaje de conflicto, sin vinculación. Su contraseña anterior debe seguir funcionando.
4. Cancelar Google: mensaje recuperable en login. Los tokens permanecen en el servidor; ninguna URL de retorno contiene tokens ni datos de cuenta.
5. Desactivar Google y recrear: login/registro locales siguen funcionando y no se ofrece Google.

Las pruebas automatizadas usan PostgreSQL aislado, identidades sintéticas y fronteras mockeadas. No sustituyen esta comprobación con un cliente real. Fuentes: [Spring Security](https://docs.spring.io/spring-security/reference/servlet/oauth2/login/core.html), [Google OIDC](https://developers.google.com/identity/openid-connect/openid-connect). Evidencia ejecutada en [tasks](../specs/005-google-login/tasks.md).

El responsable de entrega de manel-3 confirmó el 2026-12-11 que realizó el acceso con Google real. La [evidencia de entrega](../specs/005-google-login/tasks.md#confirmación-de-entrega-2026-12-11) distingue esta comprobación manual de las pruebas automatizadas y del estado histórico de la implementación.
