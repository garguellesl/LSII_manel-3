# Especificación del sprint 5

[Plan](plan.md) · [Tareas y evidencia](task.md) · [Constitución](../../.agents/constitution.md) · [Requisitos](../../REQUIREMENT.md)

## Objetivo

En Production, todos los equipos usan el mismo catálogo de PostgreSQL. Actualmente el catálogo puede mostrar un vídeo subido desde otro equipo mientras su MP4 y miniatura solo existen en el ordenador de origen. El profesor debe poder arrancar Production con el proyecto y un único archivo .env preparado. Este sprint completa US-05, US-06 y NFR-01 en lo referente a las subidas compartidas.

| Requisito | Criterios de aceptación |
| --- | --- |
| RF-01 Publicación compartida | Cuando un usuario autenticado suba un MP4, la ficha estará disponible después de guardar el vídeo y, si se adjuntó, su miniatura. Ante un fallo de almacenamiento, el usuario recibirá un error y el catálogo conservará su estado anterior. |
| RF-02 Reproducción desde otro equipo | Cuando otro equipo abra la misma ficha, podrá ver la miniatura, reproducir el archivo y saltar a otra posición con HTTP 206. El primer equipo puede estar apagado. Para el contenido borrado o inexistente, se devuelve 404. |
| RF-03 Límites | Production acepta hasta 50.000.000 bytes por MP4 y el entorno local hasta 100 MiB. La miniatura admite 5 MiB. El formulario informa del límite activo y el servidor lo exige. |
| RF-04 Borrado | Cuando el propietario borre un vídeo subido, el vídeo deja de ser visible. Los objetos compartidos se eliminan y un fallo temporal permite reintentar el borrado. |
| RF-05 Recuperación | El equipo puede comprobar y copiar las subidas anteriores desde los ordenadores que conserven sus archivos. Se mantiene la identidad del vídeo y se informa de archivos ausentes, grandes o en conflicto. Una segunda ejecución conserva los objetos verificados. |
| RF-06 Entrega y desarrollo | Production usa el arranque existente y dos variables nuevas en .env. Desarrollo y pruebas locales siguen usando PostgreSQL y un almacén de archivos local. Las muestras incluidas, los avatares y los banners conservan su almacenamiento local. |

La prueba de entrega verifica la lectura y una segunda subida en el equipo que representa al profesor. El aprovisionamiento y la copia de datos reales requieren acceso del equipo a Supabase.
