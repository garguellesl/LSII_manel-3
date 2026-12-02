# Acceso con Google sin vincular cuentas actuales

**Approval status:** Pending team review
**Request authorization:** Usuario, 2026-12-02
**Approved on:** Pending
**Approved by:** Pending
**Used for:** Spec, integración Spring Security/OIDC, persistencia, interfaz y pruebas
**Provider:** Codex

## Prompt

> Vale, lo que haremos es mantener las cuentas actuales sin ligarlas con google, y crear el Oath para las siguientes?
> vale. empecemos. hazlo
> Continua ahora. he hecho un merge
> Sin auditoria

Acuerdo previo en la conversación: mantener el registro con contraseña; rechazar acceso Google si su email pertenece a una cuenta existente, sin vincular ni duplicar cuentas.

## Notes

Ejecución aislada desde main 833a5b3, conservando cambios previos. [Spec y verificación](../specs/005-google-login/tasks.md). No contiene credenciales. La autorización del usuario no equivale a aprobación del equipo, despliegue ni publicación.
