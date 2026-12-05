# Vídeos compartidos en Production

[Especificación del sprint 5](../specs/sprint-5/spec.md) · [Configuración de PostgreSQL](SHARED_DATABASE.md)

ProTube guarda en el mismo Supabase los metadatos de PostgreSQL y los objetos de las nuevas subidas. Un equipo con Production puede servir esos objetos con independencia del ordenador que los subió. Conservad la carpeta de muestras `videos/` y las copias originales que uséis para recuperar subidas antiguas. Los avatares y los banners usan el disco local.

## Preparación única del equipo

1. En **Supabase → Storage**, crear el bucket privado `protube-media`. Configurar el límite compatible con Supabase Free. ProTube limita cada MP4 a 50.000.000 bytes y cada miniatura a 5 MiB. El límite global y el del bucket deben admitir esos tamaños.
2. En **Authentication → Users**, crear y confirmar `protube-storage@protube.local` con una contraseña aleatoria. Copiar el UUID de esa cuenta. Usad una cuenta dedicada y revisad si el proyecto tiene otras reglas de Storage amplias para el rol `authenticated`.
3. Aplicar las reglas de abajo desde el SQL Editor del proyecto. Sustituir `UUID_DE_LA_CUENTA` en los tres lugares. Mantener el acceso público del bucket desactivado.
4. Añadir a cada `.env` de Production los valores de `SUPABASE_PUBLISHABLE_KEY` y `SUPABASE_STORAGE_PASSWORD`. El usuario configurado en `SUPABASE_DB_USER` lleva el sufijo del proyecto, por ejemplo `rol.referencia-del-proyecto`. Production obtiene la URL HTTPS a partir de ese sufijo. Mantener el Session pooler.
5. Aplicar la recuperación de archivos existentes y actualizar las instancias del equipo antes de reabrir las escrituras. Desde IntelliJ ejecutar **Production**. El equivalente desde la raíz es `docker compose up --build -d --wait`. Si cambia el `.env`, volver a ejecutar el comando o la configuración para recrear el contenedor. Usar `docker compose config --quiet` para comprobar los valores requeridos.

```sql
create policy "ProTube shared read" on storage.objects
for select to authenticated using (
    bucket_id = 'protube-media'
    and (select auth.uid()) = 'UUID_DE_LA_CUENTA'::uuid
    and name ~ '^uploads/[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}/(video[.]mp4|thumbnail[.](jpg|png))$'
);
create policy "ProTube shared insert" on storage.objects
for insert to authenticated with check (
    bucket_id = 'protube-media'
    and (select auth.uid()) = 'UUID_DE_LA_CUENTA'::uuid
    and name ~ '^uploads/[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}/(video[.]mp4|thumbnail[.](jpg|png))$'
);
create policy "ProTube shared delete" on storage.objects
for delete to authenticated using (
    bucket_id = 'protube-media'
    and (select auth.uid()) = 'UUID_DE_LA_CUENTA'::uuid
    and name ~ '^uploads/[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}/(video[.]mp4|thumbnail[.](jpg|png))$'
);
```

La clave publicable identifica el proyecto. El servidor obtiene una sesión técnica de corta duración con la contraseña, y el navegador recibe los medios por `/media/`. El código usa peticiones HTTP con longitud conocida y sin sobrescritura. Una red que interrumpa una subida requerirá empezar de nuevo. Consultad el consumo de [almacenamiento](https://supabase.com/docs/guides/platform/manage-your-usage/storage-size) y [transferencia](https://supabase.com/docs/guides/platform/manage-your-usage/egress) del proyecto antes de copiar o reproducir muchas veces los vídeos. Cada backend necesita un volumen local propio para recuperar sus subidas pendientes.

## Recuperar las subidas antiguas

1. Pausar subidas y borrados durante el inventario y el traspaso. Guardar una copia de PostgreSQL y de los volúmenes de medios del equipo. En el ordenador que conserve el volumen, copiar `/media-store/uploads` a una carpeta de respaldo. Se puede usar `docker cp ID_DEL_CONTENEDOR:/media-store/uploads RUTA_DE_RESPALDO` con un directorio de respaldo ya existente. Pasar como `--store` esa carpeta, que debe contener `uploads/`. Si ya tenéis el almacén en disco, pasar su ruta directamente.
2. Exportar como CSV con cabecera desde el SQL Editor de Supabase la siguiente consulta. Reúne las rutas publicadas por el sistema de subidas.

```sql
select media_path, thumbnail_path
from protube.videos
where source = 'UPLOAD'
  and media_path ~ '^uploads/[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}/video[.]mp4$'
order by id;
```

3. Inventariar la copia con Python 3.11 o posterior. Se pueden repetir los argumentos `--store` si hay varias copias disponibles. La revisión inicial informa del espacio que podrían necesitar los archivos locales, antes de descontar los ya presentes en Storage.

```powershell
python tooling/database/copy_uploaded_media.py --inventory subidas.csv --store RUTA_DE_RESPALDO
```

4. Ejecutar el mismo comando con `--apply`. La herramienta obtiene la configuración a través de Compose, conserva originales, evita sobrescrituras y comprueba los objetos con SHA-256 cuando dispone del original. Se puede repetir desde cada ordenador. Resolver los conflictos antes de reabrir escrituras. Si un archivo supera los 50 MB, conservar su original y acordar una copia comprimida compatible antes de repetir. Si solo existe la fila de PostgreSQL y falta el original, el contenido de ese archivo sigue pendiente de recuperación.
5. Arrancar Production en una instalación limpia, comprobar una subida recuperada y subir un vídeo de prueba con miniatura. Abrirlo desde el segundo equipo, verificar la imagen y saltar a otra posición del vídeo. Apagar el primer equipo y repetir desde el segundo.

## Entrega al profesor

Entregar el proyecto con `videos/` y un único `.env` preparado por un canal privado. Incluir los dos valores de Storage. El profesor puede abrir IntelliJ y ejecutar **Production** con Docker Desktop en modo Linux.

Preparar para su `.env` un usuario PostgreSQL de la aplicación con acceso al esquema `protube`. Elegir una contraseña separada del administrador. En el Session pooler su usuario será `protube_delivery.<referencia_del_proyecto>`. El equipo aplica las migraciones con la cuenta propietaria antes de entregar cada versión. Una vez migrado el esquema, este es el patrón de permisos para la cuenta de ejecución.

```sql
create role protube_delivery login password 'SUSTITUIR_POR_UNA_CONTRASEÑA_ALEATORIA';
grant connect on database postgres to protube_delivery;
grant usage on schema protube to protube_delivery;
grant select, insert, update, delete on all tables in schema protube to protube_delivery;
revoke insert, update, delete on protube.flyway_schema_history from protube_delivery;
grant usage, select on all sequences in schema protube to protube_delivery;
```

Si el nombre de la base configurada difiere de `postgres`, ajustar el `grant connect`. Comprobar el arranque con esas credenciales antes de entregar el fichero. La cuenta de ejecución tiene acceso de lectura y escritura a los datos de ProTube en ese esquema, incluido acceso SQL directo a las cuentas de la aplicación. Usar un conjunto de datos de evaluación si el proyecto contiene información personal que el profesor no deba recibir.

Para volver a la versión que almacenaba en disco, preservar primero las subidas nuevas de Storage y restaurar copias en los volúmenes correspondientes. La versión anterior conoce las rutas de PostgreSQL y espera encontrar los archivos localmente.
