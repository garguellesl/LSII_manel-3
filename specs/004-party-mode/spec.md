# 004 - Modo fiesta

Estado: validada localmente. Petición y plan aprobados por el usuario en el chat, 2026-11-30.
Origen: experiencia solicitada por el usuario; US-08 búsqueda, NFR-04 validación y NFR-07 trazabilidad.

## Objetivo y aceptación

- RF-1. Cuando se pulse Modo fiesta, se activará el catálogo festivo, reiniciando el texto de búsqueda y la página al cambiar de modo, conservando los filtros. El botón del mismo lugar dirá Modo normal. La sesión local conservará el modo durante la navegación, con inicio normal tras recargar.
- RF-2. Mientras fiesta esté activa, habrá un único fondo pastel de rojo, azul, amarillo y verde con manchas difuminadas y trayectorias aleatorias suaves. Los controles de apariencia normal se recuperarán al salir con sus preferencias anteriores.
- RF-3. Cada clic/toque generará confeti en sus coordenadas sin bloquear la acción original. Los efectos tendrán duración y cantidad acotadas y se cancelarán al salir.
- RF-4. Mientras fiesta esté activa, escribir ho mostrará oh y escribir hola mostrará aloh. La consulta conservará el texto lógico hola. Edición, pegado, selección, borrado y limpieza seguirán funcionando. Al entrar o salir se vaciará el buscador y se volverá a la primera página del catálogo, según simplificación solicitada después de aprobar el plan.
- RF-5. El modo normal mantendrá sus temas, búsqueda y navegación. Se comprobará entrada/salida desde claro, oscuro y alto contraste, navegación al reproductor y regreso, móvil y movimiento reducido.

## Decisiones y límites

La aprobación actual define esta fase y sustituye las propuestas futuras de 002 para este alcance. Solo se implementan fondo, confeti, buscador y conmutación. Sin interludios, contadores, backend o medios nuevos. Preferencias normales conservadas. Movimiento reducido usa fondo quieto y respuesta de clic breve sin desplazamiento.

## Finalización

RF verificados en tasks.md, build, Jest con cobertura y lint del frontend, más inspección visual en navegador.
