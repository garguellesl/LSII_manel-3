# Tareas del sprint 5

[Especificación](spec.md) · [Plan](plan.md) · [Configuración y entrega](../../docs/SHARED_VIDEO_STORAGE.md)

- [x] T01 · RF-01, RF-02 y RF-06. Guardar y servir subidas de Production en un espacio privado compartido. Conservar el almacén local en desarrollo.
- [x] T02 · RF-03. Publicar el límite de subida en la API, mostrarlo en el formulario y comprobarlo en el backend.
- [x] T03 · RF-04. Ocultar las referencias borradas y verificar la eliminación de los objetos. Reintentar si Storage falla o los archivos siguen presentes.
- [x] T04 · RF-05 y RF-06. Preparar la recuperación con inventario de solo lectura y copia verificable por SHA-256. Documentar el .env y el usuario de entrega.
- [x] T05 · RF-01 a RF-06. Verificar la implementación en un entorno aislado.
- [x] T06 · RF-05 y RF-06. El equipo prepara el bucket, la cuenta técnica y la copia del .env. Después verifica la recuperación y la entrega con su proyecto Supabase. Completado según la confirmación del responsable de entrega del 2026-12-11; ver evidencia inferior.

## Evidencia del 4 de diciembre de 2026

Trabajo iniciado sobre `d5e0278` e integrado y verificado sobre `16cb941` de main, con las 15 migraciones existentes. La implementación reutiliza las rutas y la tabla de registros de borrado. El repositorio remoto no se pudo consultar para confirmar el estado de otros trabajos.

| Verificación | Resultado |
| --- | --- |
| `mvn -Pprod clean verify` y repetición final de la verificación Maven con los assets Production ya compilados | Paquete generado y umbrales de JaCoCo cumplidos. 290 pruebas contabilizadas, con 289 aprobadas y una omitida porque Windows no permitía crear enlaces simbólicos. |
| `SharedVideoProductionTest` con `PROTUBE_VERIFY_SHARED_BROWSER=1` | Instancia A publica y se apaga. Instancia B arranca con disco vacío y rol de PostgreSQL limitado, ve el catálogo y la miniatura, entrega el MP4 y admite las peticiones HTTP 206 y 416. Chromium decodifica el MP4 y verifica el salto de posición. B también publica otro vídeo. |
| Fallos y recuperación | La prueba de compartición comprueba el rechazo por tamaño, la respuesta 507 con fallo de miniatura y el catálogo sin ficha incompleta. Recupera un objeto pendiente al arrancar. Comprueba el borrado fallido, el borrado sin efecto y el reintento posterior. |
| `npm run build:prod`, `npm run test -- --coverage --watchAll=false --ci` y `npm run lint` | Compilación, ESLint y 521 pruebas de frontend aprobados. Se verifica el límite de 50 MB en el formulario y la validación del cliente. |
| `python -m unittest discover -s tooling/database -p 'test_*.py'` | 23 pruebas aprobadas. Comprueban Compose, la preparación de variables, la detección de conflictos y la copia idempotente. |
| Configuración real | La prueba usa PostgreSQL 16 en Testcontainers y un servidor aislado que simula la API de Supabase Storage. Queda por comprobar el bucket alojado y copiar los archivos reales bajo autorización del equipo. |

## Confirmación de entrega (2026-12-11)

El responsable de entrega de manel-3 confirmó en el chat que realizó la preparación y comprobación con Supabase real, incluida la recuperación de subidas y la reproducción/subida desde otro equipo. Esta confirmación cierra T06. La fecha corresponde al registro de la confirmación; no se facilitó la fecha original de ejecución. Es evidencia manual comunicada por el responsable, no una prueba realizada por el agente. La evidencia aislada del 4 de diciembre se conserva como registro histórico.
