# Plan del sprint 5

[Especificación](spec.md) · [Tareas y evidencia](task.md)

## Almacenamiento y acceso

Production activa Supabase Storage. Spring obtiene el identificador de proyecto del usuario del Session pooler. Se añaden SUPABASE_PUBLISHABLE_KEY y SUPABASE_STORAGE_PASSWORD a .env. La cuenta técnica usa el correo protube-storage@protube.local y las reglas de Storage limitan su UUID y las rutas de vídeos en el espacio privado protube-media. La aplicación conserva su autenticación por sesión. Compose local mantiene el almacén en disco.

Las rutas PostgreSQL uploads/<uuid>/video.mp4 y uploads/<uuid>/thumbnail.<ext> siguen identificando los objetos. El servidor valida los archivos en su disco temporal, sube ambos sin sobrescribir y finalmente confirma el registro en PostgreSQL. El manifiesto de recuperación local se conserva mientras el resultado sea incierto. Tras un fallo se verifica si existe la fila antes de eliminar objetos. Cada instancia usa un volumen local separado para sus manifiestos.

Spring conserva /media/ para la lectura. Para rutas administradas de subidas comparte GET, HEAD y solicitudes Range con el espacio privado, después de comprobar que existe una referencia publicada. Los medios de muestra y de perfil conservan su servidor de archivos local. La API anuncia el tamaño en bytes al formulario y el servidor aplica la misma configuración.

El borrado de la fila registra en la misma transacción una entrada en deleted_media_paths para una ruta generada. El servidor reintenta limpiar esos objetos y retira la entrada al terminar. Las marcas de importación se conservan. Se coordina la actualización de las instancias antes de volver a aceptar escrituras.

## Recuperación y entrega

Exportar un CSV de las rutas publicadas y extraer una copia de uploads de cada volumen antiguo. Inventariar, copiar sin sobrescribir y verificar por SHA-256. Mantener los originales y resolver conflictos y archivos que superen 50 MB. Documentar la creación del espacio, la cuenta técnica y la preparación del .env del profesor. Para su copia usar un rol PostgreSQL con permisos de ejecución limitados y el esquema ya migrado.

## Verificación

Usar PostgreSQL aislado y un servidor HTTP de Storage de prueba con dos procesos Spring y dos discos. Verificar límites, catálogo, miniatura, rangos, fallos parciales, limpieza, reinicio y compatibilidad local. Contrastar la preparación del .env y el procedimiento de recuperación antes de la entrega. Registrar por separado la comprobación pendiente con el servicio alojado.
