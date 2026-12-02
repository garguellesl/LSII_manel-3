# 005 - Acceso con Google para cuentas nuevas

Estado: implementación validada mediante pruebas automatizadas; activación real pendiente. Petición del usuario: 2026-12-02, «vale. empecemos. hazlo»; continuación después del merge 833a5b3.
Origen: mejora OAuth de README/DELIVERY; compatibilidad con US-01/02/03 y NFR de REQUIREMENT.md.

## Objetivo

Permitir crear cuentas con Google sin vincular ni modificar las cuentas actuales de email/contraseña.

## Requisitos y aceptación

### RF-1 - Identidad de Google
Cuando Google autentique una identidad válida con correo verificado, el sistema deberá crear una cuenta nueva o recuperar la cuenta previamente creada para esa misma identidad estable. Repetir el acceso conserva ID, perfil y contenido, aunque cambie el correo de Google. Los datos ausentes o inválidos se rechazan sin crear cuentas. Las altas simultáneas no duplican la identidad.

### RF-2 - Separación de cuentas
Si el correo ya pertenece a otra cuenta, el sistema deberá rechazar el acceso con Google e indicar que se use el método original. No se vinculan cuentas, no se cambian contraseñas y no se permiten contraseñas en cuentas creadas con Google. El registro y login actuales permanecen disponibles. Las cuentas antiguas y sus relaciones conservan sus IDs y hashes.

### RF-3 - Sesión y protección
Cuando el acceso termine correctamente, el sistema deberá iniciar una sesión Protube con el ID local, conservar CSRF, rotación de sesión y permisos existentes, y volver al catálogo. Cancelación, estado inválido y errores del proveedor deberán volver al login con un mensaje seguro, sin autenticar al usuario ni revelar tokens o mensajes internos.

### RF-4 - Configuración opcional
Mientras Google esté desactivado, la aplicación deberá arrancar y permitir autenticación local sin credenciales de Google ni conexiones al proveedor. Al activarlo, deberá exigir credenciales válidas por entorno. Dev y Compose deberán poder completar el mismo flujo mediante una URI de retorno registrada. La API solo expondrá si Google está disponible, nunca secretos.

### RF-5 - Interfaz
Cuando Google esté disponible, login y registro deberán ofrecer «Continuar con Google», compatible con teclado, temas e idiomas español/catalán/inglés. La carga, fallo de consulta y error del proveedor no deberán impedir usar el formulario existente. No se muestran controles de Google que no funcionen.

## Límites

Sin vinculación, conversión ni importación de cuentas actuales, Supabase Auth, cambios de medios, despliegue, commit/push o creación de credenciales. Configurar y probar Google real requiere un cliente del usuario; las pruebas automatizadas no usan cuentas reales. No se inicia la app contra la base compartida para verificar migraciones.

## Cierre

Evidencia por RF en tasks.md y comprobaciones de backend/frontend satisfactorias. Separar validación automatizada del recorrido real con Google y del despliegue pendiente.
