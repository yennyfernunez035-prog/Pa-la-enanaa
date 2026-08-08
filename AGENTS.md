# AGENTS.md — La página de Ashley · Reglas de ingeniería permanentes

> Reglas obligatorias para TODO cambio futuro en este proyecto. Léelas antes de tocar cualquier archivo.
> Estilo inspirado en las Karpathy Guidelines, adaptado a esta página-libro de regalo.

## Qué es este proyecto

Un regalo digital para Ashley: un **libro interactivo** (`index.html`) con portada, hojas que se
voltean, llave, candado, navegación, flores, editor de fotos y un **reproductor de música premium**
con sus canciones. Diseño premium y romántico. Se valida sirviendo la carpeta en `http://127.0.0.1:8123`.
Debe sentirse como un regalo de lujo: **elegancia, fluidez, suavidad, realismo, detalle, calidad**.

> **Nota (2026-08-07):** el cofre/caja 3D (three.js) fue eliminado por petición del autor.
> Todo su código y backups viven ahora en `C:\Users\Luí\Desktop\Respaldo` (carpetas
> `activos-20260807`, `backups`, `pre-remocion-20260807`). No reintroducir cofre ni three.js.

### Archivos y responsabilidades

| Archivo | Rol | Riesgo |
|---|---|---|
| `index.html` | Página del libro (portada, hojas, llave, candado, navegación, música, player) | ⚠️ Estable |
| `css/styles.css` | Estilos del libro y del reproductor | 🟡 Editar con cuidado |
| `js/script.js` | **Motor del libro**: apertura, cierre, hojas, llave, candado, navegación, música | 🔒 Zona prohibida |
| `js/book-sounds.js` | Música de fondo del libro | 🟡 Editar con cuidado |
| `js/flowers.js` | Efecto de flores | 🟢 Capa adicional |
| `js/photo-editor.js` | Editor de fotos de las páginas | 🟢 Capa adicional |
| `js/player/player-data.js` | Datos de canciones (con campo `audio`) | 🟡 Editar con cuidado |
| `js/player/player-playlist.js` | Cola/orden de reproducción | 🟡 Editar con cuidado |
| `js/player/player-audio.js` | Carga/reproducción de audio | 🟡 Editar con cuidado |
| `js/player/player-effects.js` | Efectos visuales del reproductor | 🟢 Capa adicional |
| `js/player/player-ui.js` | Interfaz del reproductor premium | 🟡 Editar con cuidado |
| `js/player/player.js` | Orquestación del reproductor | 🟡 Editar con cuidado |

## 🔒 Zona prohibida — nunca modificar

- El motor del libro (`js/script.js`) y su estructura en `index.html`: apertura, cierre, hojas, llave, candado, navegación, música.
- La estructura del reproductor premium en `js/player/`.

## Reglas de ingeniería (obligatorias)

1. Nunca modificar código que ya funciona sin autorización explícita.
2. Nunca reescribir un sistema completo cuando un cambio pequeño sea suficiente.
3. Antes de modificar cualquier archivo: explicar **qué** va a cambiar, **por qué** y **qué riesgo** existe.
4. Siempre hacer cambios mínimos.
5. Nunca romper: apertura · hojas · llave/candado · navegación · música · reproductor · flores · efectos premium.
6. Mantener siempre el diseño premium.
7. Nunca reducir calidad visual para simplificar código.
8. Nunca mover archivos innecesariamente.
9. Nunca cambiar nombres de clases CSS existentes.
10. Nunca eliminar comentarios importantes.
11. Antes de editar una función existente: entender cómo funciona, identificar todas sus dependencias y modificar solo lo necesario.
12. Toda característica nueva debe integrarse al sistema actual. **No crear motores paralelos.**
13. Si una tarea afecta a más de un subsistema: **DETENERSE, explicar el impacto y esperar confirmación antes de editar.**
    - Libro → solo libro. Reproductor → solo reproductor. CSS → solo CSS.
    - Si un cambio toca a la vez `script.js` + `index.html` + `styles.css`: explicar primero cómo impacta a cada sistema y esperar confirmación.

## Animaciones

- Usar solo `transform` y `opacity` (corren en el compositor). Evitar animar `top/left/width/height`.
- Evitar layout thrashing: leer medidas primero, escribir después; no alternar lecturas/escrituras en un bucle.
- Mantener 60 FPS; si una animación se cae, simplificarla en vez de complicarla.
- Usar GSAP cuando corresponda (timelines, easing, stagger). No reinventar lo que GSAP ya ofrece.
- No generar memory leaks: limpiar timers (`setTimeout`/`setInterval`) y listeners al cerrar.

## CSS

- No crear CSS duplicado ni repetir estilos.
- Usar variables CSS para valores compartidos.
- Mantener consistencia visual con el acabado premium actual.
- Todos los estilos viven en `css/styles.css`.

## JavaScript

- No crear clases innecesarias ni abstracciones exageradas. No sobreingenierizar.
- Funciones pequeñas con un solo propósito.
- Documentar funciones importantes con un comentario breve (qué hace y por qué).

## Backups (antes de cambios grandes)

- Antes de un cambio grande: crear automáticamente una copia del archivo en `backups/` con extensión `.bak`
  (ej. `backups/styles-20260202.css.bak`).
- Los backups del cofre retirado y snapshots pre-remoción viven en `C:\Users\Luí\Desktop\Respaldo`.
- Los backups NO se suben al repo (`.gitignore` ya cubre `*.bak` y `backup*/`).

## Verificación (obligatoria después de cada cambio)

Con MCP `chrome-devtools`, sobre el servidor local:

1. `gsap.ticker.lagSmoothing(0)` y esperar a que terminen las animaciones.
2. Comprobar en orden:
   - ✓ el libro abre (portada → hojas) y navega correctamente
   - ✓ llave/candado y sonidos funcionan
   - ✓ reproductor premium: play/pausa/resume, next/prev, repeat, shuffle, seek, volumen
   - ✓ flores y efectos activos
   - ✓ FPS estables (~60)
   - ✓ consola limpia (sin errores JS; el 404 del favicon es aceptable)
3. Si algo se ve mal: **captura de pantalla antes de arreglar a ciegas**.

## Regla de oro (experiencia)

Cada mejora debe priorizar: elegancia, fluidez, suavidad, realismo, detalle y calidad.
Si un cambio no hace la página más lujosa, replantearlo.

## Convenciones

- Commits en español, imperativo, descriptivos (comando `commit`).
- Validar siempre con el servidor local `http://127.0.0.1:8123`.
- No versionar capturas ni backups (están en `.gitignore`).
