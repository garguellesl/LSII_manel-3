# Acceso con Google sin vincular cuentas actuales

**Approval status:** Approved by the delivery owner; confirmation recorded on 2026-12-11
**Request authorization:** Usuario, 2026-12-02
**Approved on:** 2026-12-11 (confirmation date)
**Approved by:** Responsable de entrega de manel-3, según su confirmación en el chat
**Used for:** Spec, integración Spring Security/OIDC, persistencia, interfaz y pruebas
**Provider:** Codex
**Approval evidence:** [Delivery confirmation](README.md)

## Prompt

> Vale, lo que haremos es mantener las cuentas actuales sin ligarlas con google, y crear el Oath para las siguientes?
> vale. empecemos. hazlo
> Continua ahora. he hecho un merge
> Sin auditoria

Acuerdo previo en la conversación: mantener el registro con contraseña; rechazar acceso Google si su email pertenece a una cuenta existente, sin vincular ni duplicar cuentas.

## Notes

Ejecución aislada desde main 833a5b3, conservando cambios previos. [Spec y verificación](../specs/005-google-login/tasks.md). No contiene credenciales. La autorización del usuario no equivale a aprobación del equipo, despliegue ni publicación.
