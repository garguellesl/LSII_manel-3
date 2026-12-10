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

## Ampliación aprobada el 2026-11-30

Los identificadores RF-6 a RF-9 de esta ampliación son locales a ella; los requisitos de fase 2 se identifican por separado.

- RF-6. Fondo con movimientos aleatorios de 1,5 a 3 segundos, respetando movimiento reducido.
- RF-7. Fiesta ofrece ruso, euskera, gallego, andaluz, catalán, portugués, argentino e inglés, con idioma aleatorio al entrar y traducción de todas las pantallas. Al salir, idioma normal catalán. Modo normal ofrece es/ca/en.
- RF-8. Primera fila de destacados traducida según idioma y catálogo recomendado debajo. Colecciones de 2-3 vídeos aportados por el usuario, ocultas mientras estén vacías. Buscar afecta al catálogo recomendado.
- RF-9. Incorporar el MP4 aportado de Rajoy y los alcaldes y los vecinos como primer destacado gallego mediante el flujo autenticado de subida. Autor indicado por el usuario: admin. El usuario permite dejar esta subida pendiente si no es posible acceder a su sesión. La petición actual autoriza incorporar el medio y su registro a la base del proyecto.

## Fase 2 - Rick Roll (2026-11-30)

Los requisitos RF-6 a RF-10 de esta fase son locales a ella; la ampliación anterior conserva sus propios identificadores.

Petición: «implementalo», tras describir el interludio pendiente. El usuario confirma que el vídeo ya existe en la base de datos. Esta ampliación sustituye la exclusión de interludios para esta fase; RF-1 a RF-5 conservan su alcance.

- RF-6. Mientras fiesta esté activa, el primer ended de cada apertura normal contará una finalización. Visitar, pausar, buscar una posición, reintentar o repetir ended en esa apertura no añadirá cuentas. El recurso Rick Roll se excluye incluso cuando se abre desde el catálogo.
- RF-7. Después de dos finalizaciones válidas, al abrir el siguiente vídeo normal el sistema deberá mostrar exactamente un interludio antes de montar su reproductor. La URL elegida se conserva. Acabar o saltar la broma continúa allí y comienza el siguiente par. Navegar fuera durante la broma la consume sin bloquear navegación. Nunca se interrumpe un vídeo ya montado.
- RF-8. El interludio deberá ofrecer controles nativos, reproducción explícita si autoplay falla y un botón Saltar broma siempre disponible. Un error del medio continúa al vídeo solicitado sin reintentos de broma. La broma no genera escrituras de reproducciones, historial ni reacciones.
- RF-9. Desactivar fiesta, recargar o cambiar de identidad/cerrar sesión deberá cancelar la broma y reiniciar el contador. Una comprobación transitoria de sesión no cambia la identidad por sí sola. La apariencia normal se restaura como en RF-5.
- RF-10. El sistema deberá resolver el recurso existente a través de la búsqueda pública por su título exacto verificado. Si está ausente, es ambiguo, la consulta falla o no contiene una ruta multimedia válida, la reproducción normal continúa. No se descargan ni añaden medios, dependencias, endpoints ni migraciones.

Recurso seleccionado: Rick Astley - Never Gonna Give You Up (Official Video) (4K Remaster). Consulta de solo lectura en la base compartida: id 16, media_path 23.mp4. JSON y MP4 locales coinciden; Chromium reproduce 2560x1440, duración real 29,466 s frente a 28 s del metadato importado. Se reutiliza el recurso existente indicado por el usuario, sin distribución adicional ni nuevas afirmaciones de licencia.

Finalización de fase 2: pruebas de la secuencia y sus cancelaciones/errores, build, Jest con cobertura, lint y comprobación Chromium con el medio real y API simulada. No implica publicación, merge, despliegue ni E2E completo con backend.

## Revisión - Rick Roll por inicio (2026-11-30)

Petición del usuario: simplificar a un Rick Roll cada dos vídeos reproducidos/iniciados, sin esperar al final; reconstrucción solicitada tras perder la rama local. Esta revisión sustituye RF-6/7 y la inserción diferida de fase 2; la evidencia anterior es histórica.

- RF-6. Mientras fiesta esté activa, el primer evento play de cada apertura contará un vídeo iniciado, tanto por autoplay como por controles. No se requiere ended, duración mínima ni título específico; también cuenta el Rick Roll abierto como vídeo del catálogo. Pausar/reanudar la misma apertura no cuenta otro vídeo.
- RF-7. Cuando se inicie el segundo vídeo, el sistema deberá mostrar el interludio inmediatamente en esa misma página, pausando el vídeo elegido y conservando su posición. Saltar, terminar o un error del interludio deberá reanudarlo y comenzar el siguiente par sin volver a contar ese vídeo. Si el recurso llega tarde, el interludio pendiente aparecerá al resolverse, sin exigir otra navegación.
- RF-8/9/10 conservan salto, controles, reproducción explícita, ausencia de escrituras del interludio, reinicios de modo/identidad y validación del recurso. Navegar fuera pausa/desmonta el interludio; la pareja pendiente sigue disponible al abrir un reproductor hasta saltarla/terminarla.

Supuesto: «cada dos vídeos» cuenta una vez por apertura; sucesivos clics de pausa/reanudación no son nuevos vídeos. No se modifica backend, recurso multimedia ni configuración.


## Mejora visual y código secreto (2026-12-01)

- RF-10: fondo más visible con explosiones decorativas aleatorias detrás del contenido. Tarjetas y formularios conservan superficies legibles; ningún efecto intercepta clics.
- RF-11: escribir Tecnocampus sin distinguir mayúsculas, fuera de inputs/selects/textarea/contenteditable, activa un turbo visual solo en fiesta. Una pausa de más de 2 segundos entre teclas reinicia la secuencia; atajos y composición no cuentan. Colores intensos, lava acelerada y contornos de tarjetas animados. Esc o repetir el código desactiva turbo; salir de fiesta lo elimina.
- RF-12: movimiento reducido desactiva explosiones y animaciones de contornos/lava, dejando colores estáticos. Sin modificar búsqueda, idiomas, reproductor o Rick Roll.


## Llave ProTube (2026-12-01)

RF-13: ProTube activa un nivel extremo solo en fiesta y fuera de campos editables. 200 partículas por clic (20 ×10), 60 explosiones ambientales (6 ×10) al ritmo turbo; marcos completos de tarjetas con colores aleatorios independientes. Esc apaga ambos niveles; repetir ProTube apaga extremo; Tecnocampus permite pasar a turbo. Mantener legibilidad y movimiento reducido.


### Confeti Tecnocampus ×5

Ajuste autorizado: Tecnocampus genera 100 partículas por clic (×5 sobre fiesta básica: 20). ProTube mantiene 200 (×10 sobre básica, ahora ×2 sobre Tecnocampus). Esc restaura 20. No cambia el confeti del modo normal, que no tiene este efecto.


## Navidad (2026-12-02)

RF-14: escribir navidad en fiesta, fuera de campos editables y sin distinguir mayúsculas, alterna decoración navideña. Nieve blanca continua de arriba abajo, gnomos laterales bailando continuamente y árbol gigante iluminado. Compatible con las otras llaves. Esc y salir de fiesta retiran todo. Adornos no interceptan clics ni bloquean lectura. Movimiento reducido ofrece decoración estática.


### Más nieve, gnomos correteando y dos árboles

Ampliación autorizada: triple nieve (240 copos), un árbol iluminado a cada lado y gnomos recorriendo continuamente la pantalla, manteniendo animación de brazos/pies. Dos gnomos en móvil para reducir oclusión, cuatro en escritorio. Decoración no interactiva y movimiento reducido estático.


## Corrección Rick Roll e idiomas (2026-12-02)

Corrección de integración: el interludio de cada dos inicios debe funcionar en los ocho idiomas de fiesta, también al cambiar idioma durante la broma. Saltar o terminar continúa el mismo vídeo y permite el siguiente par. No se altera la regla de contar primer play por apertura.

## Jordi bailando (2026-12-04)

RF-15: en fiesta, escribir Jordi fuera de campos editables alterna muñecos con la foto de perfil proporcionada y ambos logos originales en su camiseta. Ignora mayúsculas, atajos y composición; pausa de más de dos segundos reinicia la clave. Los muñecos bailan y recorren posiciones aleatorias continuamente, sin interceptar controles. Repetir, Escape o salir de fiesta los elimina. Compatible con las otras claves; movimiento reducido estático y menos muñecos en móvil. El modo normal no cambia.

### RF-16: Jordi programa (2026-12-04)
Al pulsar/tocar un Jordi en fiesta, se detiene, saca un portátil y teclea con líneas de código decorativas durante 2,5 segundos. Después una explosión de color cambia por completo la paleta de lava; al segundo siguiente guarda el portátil y retoma su recorrido. Solo una secuencia simultánea. Solo las figuras capturan clics, con activación por teclado accesible. Repetir clave/Escape/salir cancela temporizadores y efectos; apagar Jordi restaura paleta base. Movimiento reducido conserva secuencia y cambio de paleta sin animación. Resto de modos y controles sin cambios.

### Ampliación RF-16: todos enfadados y burbuja global
Al pulsar cualquier Jordi, todos se detienen y programan juntos con marcas rojas de enfado sobre sus cabezas. Una sola secuencia global: a 1500ms nace una burbuja en el Jordi pulsado; crece hasta cubrir todo el viewport a 2500ms y explota, dejando paletas pastel oscuras y base oscura claramente diferentes. Todos reanudan a 3500ms. Mantener controles legibles, Escape/repetir/salir limpian; movimiento reducido sin expansión. Sustituye la secuencia individual y explosión pequeña anteriores.

RF-16 ajuste autorizado: clics sucesivos alternan fondo oscuro y paleta original clara; al volver, burbuja clara durante toda la secuencia. Cabecera de fiesta (logo/modo/idioma) arriba a la izquierda sin alterar modo normal. Jordis 1,30 veces su tamaño anterior en escritorio/móvil.

Idiomas de fiesta actualizados (2026-12-10): retirar euskera y andaluz del selector. Mantener ruso, gallego, catalán, portugués, argentino e inglés.

Al entrar en fiesta, el sorteo también debe excluir euskera y andaluz y elegir únicamente uno de esos seis idiomas.

## Volumen catapulta (2026-12-10)

Autorizado en chat y continuado en `feature/catapulta`, creada por usuario. US-05 y NFR-04/07 de REQUIREMENT.md. Referencia: primer fotograma de Reddit aportado, no visualizado; se usa el movimiento descrito y confirmado.

- RF-17. Mientras fiesta esté activa, el reproductor persistente y mini deberán ofrecer volumen ampliado (botón 48px frente al icono nativo aproximado de 24px) con catapulta, conservando play/pausa, avance y pantalla completa. Normal conserva controles nativos.
- RF-18. Al mantener pulsada la catapulta con ratón, toque, Espacio o Enter, cada carga deberá partir de 0%, alcanzar 100% en 5s e inclinar el brazo linealmente de 0° a 75°. Mantener más conserva el máximo. El volumen real cambia durante la carga y se quita el silencio.
- RF-19. Al soltar, una bola deberá volar en arco hasta el porcentaje elegido: 2,5s = 50%. Cada carga puede subir o bajar volumen, cancelando el vuelo previo. El valor se conserva al aterrizar, sin cambiar reproducción o posición del vídeo.
- RF-20. Cancelar puntero, perder foco/captura, ocultar pestaña, Escape, cambiar vídeo o salir de fiesta deberá detener carga/vuelo y limpiar frames/listeners. Cancelar conserva el último volumen aplicado sin lanzar. Movimiento reducido muestra directamente el destino. Flechas/Home/End y silencio permiten ajuste accesible sin espera. Instrucciones y porcentaje en idiomas de fiesta.

Volumen local al vídeo sin persistencia/API. El interludio Rick Roll conserva controles nativos, fuera de esta ampliación. Panel abierto con botón/foco/ratón, adaptable a móvil. Fullscreen solicita el contenedor para incluir catapulta; si falla, continúa en página.

Refinamiento solicitado durante implementación: catapulta y bola blancas, dibujo reconocible con base/ruedas/soporte/cazoleta. Solo porcentaje e instrucción breve «Lanza la bola para subir el volumen»; eliminar instrucciones largas y lecturas técnicas de tiempo/ángulo. Mantener nombres y atajos accesibles.
