# Tareas - Modo fiesta

Spec: [spec.md](spec.md) | Plan: [plan.md](plan.md)
Alcance autorizado: implementación local del plan y reinicio de búsqueda al cambiar de modo, solicitado posteriormente.

- [x] T1 - Revisar fuentes, rama y coordinación. Rama feat/modo-fiesta-on limpia en 0f3b081. GitHub API devolvió cero issues/PR abiertas el 2026-11-30.
- [x] T2 - Implementar conmutación, fondo, confeti y búsqueda invertida con estado local inmediato. Al cambiar de modo se vacían texto y página, conservando filtros. Pruebas de App, AppearanceControls y PartyEffects.
- [x] T3 - Validar comportamiento, build, pruebas y lint del frontend.

## Evidencia local, 2026-11-30 Europe/Madrid

| RF | Comprobación | Resultado |
| --- | --- | --- |
| RF-1 | App/AppearanceControls; Chromium entra desde catálogo y reproductor, sale al catálogo inicial, preserva filtros y reinicia página/texto | Conforme |
| RF-2 | Chromium 1365x900 y 320x780, capturas revisadas; transformaciones cambian y se cancelan al activar movimiento reducido | Conforme |
| RF-3 | PartyEffects tests en StrictMode: coordenadas, botón original ejecutado, máximo 8 ráfagas, expiración y limpieza. Chromium muestra partículas en el clic | Conforme |
| RF-4 | App tests y Chromium con escritura sin pausas, borrar, seleccionar, pegar y limpiar. Capturas h/oh/loh/aloh revisadas, consulta API hola | Conforme |
| RF-5 | Entrada y salida desde claro/oscuro con contraste alto guardado, navegación al reproductor, recarga en normal, portales retirados al salir | Conforme |

Desde frontend se ejecutaron npm run build, npm run test -- --coverage --watchAll=false --ci y npm run lint. Build correcto; 46 suites, 335 pruebas y 1 snapshot pasan, cobertura supera los umbrales globales del 75%. Lint sin errores, con el aviso previo de react-refresh/only-export-components en HistoryPage.tsx. Jest mantiene advertencias de act en componentes de cuenta y de ts-jest esModuleInterop.

La inspección Chromium usó API simulada y comprobó montaje/navegación del reproductor, no reproducción de medios reales ni backend. Los datos simulados solo pertenecen a la verificación. No se añadieron dependencias. Se adaptó e2e/tests/appearance.spec.ts al nombre, estado habilitado y tabulación del botón. La suite E2E completa con backend queda fuera de esta verificación local de frontend.

Se corrigió la importación useTheme duplicada preexistente. Cuatro pruebas de Authentication capturaban un menú transitorio antes de la redirección; el fallo se reprodujo en copia del App/AppearanceControls de HEAD (retirando solo la importación duplicada para poder ejecutar). Ahora esperan tanto el menú final como la desaparición del formulario. Sus comprobaciones funcionales se conservan.

Veredicto: alcance funcional local validado. Publicación y revisión de equipo pendientes.

## Comprobación adicional del archivo E2E existente

playwright test appearance.spec.ts --list carga correctamente sus 5 pruebas. El chequeo opcional de tipos de toda la carpeta E2E requiere las definiciones Node instaladas en frontend; usando ambos typeRoots alcanza dos errores en código ajeno al cambio: fixtures/api.ts:144 (tipo del multipart) y el spread de NodeList en appearance.spec.ts:434 (DOM.Iterable ausente del tsconfig). No se declara que la suite E2E completa o su chequeo global de tipos hayan pasado. La validación funcional Chromium del modo fiesta y las comprobaciones obligatorias del frontend sí pasan.
