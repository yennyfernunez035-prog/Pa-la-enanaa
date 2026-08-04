# AGENTS.md — Libro interactivo premium · Reglas de ingeniería permanentes

> Reglas obligatorias para TODO cambio futuro en este proyecto. Léelas antes de tocar cualquier archivo.
> Estilo inspirado en las Karpathy Guidelines, adaptado a este libro 3D.

## Qué es este proyecto

Libro 3D interactivo de regalo (HTML + CSS + JS + GSAP). Se valida sirviendo la carpeta en `http://127.0.0.1:8123`.
Debe sentirse como un regalo de lujo: **elegancia, fluidez, suavidad, realismo, detalle, calidad**.

### Archivos y responsabilidades

| Archivo | Rol | Riesgo |
|---|---|---|
| `js/script.js` | **Motor**: apertura, cierre, hojas (flip), GSAP, llave/candado, navegación, música | 🔒 Zona prohibida |
| `index.html` | Estructura del libro (10 páginas, capas 3D) | ⚠️ Estable |
| `css/styles.css` | Capa visual premium (variables, páginas, flores, scroll) | 🟡 Editar con cuidado |
| `js/flowers.js` | Flores mágicas, nota, partículas, scroll de páginas | 🟢 Capa adicional |
| `js/book-sounds.js` | Sonidos de pasar página (script aparte) | 🟢 Capa adicional |

## 🔒 Zona prohibida — nunca modificar

- `js/script.js` (lógica de navegación/GSAP: apertura, cierre, sistema de hojas, llave, candado, música).
- Clases del motor: `.book__cover`, `.book__cover-back`, `.book__back`, la llave `#bookKey` y el candado.
- La estructura de capas del libro en `index.html`.
- Los sonidos de página viven en `js/book-sounds.js` (script aparte). NUNCA inyectarlos en el motor.

## 🏗️ PROJECT ARCHITECTURE (DO NOT BREAK)

Sistemas principales del proyecto. Documentados para que cualquier cambio sepa exactamente qué toca y qué no.

```
BOOK ENGINE          (js/script.js — ZONA PROHIBIDA)
│
├── Apertura
├── Cierre
├── Navegación
├── Sistema de hojas
├── Render 3D
├── Sombras
├── Profundidad
├── GSAP
└── Eventos

FLOWER SYSTEM        (js/flowers.js — capa adicional)
│
├── Partículas
├── Mensajes
├── Audio
├── Pool
├── Scroll
└── Animaciones

PLAYER SYSTEM        (página 10 — capa visual premium)
│
├── Playlist
├── Audio
├── Controles
├── Barra
└── Estado

LOCK SYSTEM          (js/script.js — ZONA PROHIBIDA)
│
├── Llave
├── Candado
├── Sonido
├── Apertura
└── Eventos
```

### NEVER REWRITE THESE SYSTEMS

- Only extend them.
- Never replace them.
- Never redesign them.
- Always integrate with the existing implementation.

## Reglas de ingeniería (obligatorias)

1. Nunca modificar código que ya funciona sin autorización explícita.
2. Nunca reescribir un sistema completo cuando un cambio pequeño sea suficiente.
3. Antes de modificar cualquier archivo: explicar **qué** va a cambiar, **por qué** y **qué riesgo** existe.
4. Siempre hacer cambios mínimos.
5. Nunca romper: motor del libro · apertura · cierre · sistema de hojas · GSAP · llave · candado · navegación · música · flores · scroll · efectos premium.
6. Mantener siempre el diseño premium.
7. Nunca reducir calidad visual para simplificar código.
8. Nunca mover archivos innecesariamente.
9. Nunca cambiar nombres de clases CSS existentes.
10. Nunca eliminar comentarios importantes.
11. Antes de editar una función existente: entender cómo funciona, identificar todas sus dependencias y modificar solo lo necesario.
12. Toda característica nueva debe integrarse al sistema actual. **No crear motores paralelos.**
13. Si una tarea afecta a más de un subsistema: **DETENERSE, explicar el impacto y esperar confirmación antes de editar.**
    - Flores → solo flores. Música → solo música. Scroll → solo scroll.
    - Si un cambio toca a la vez flores + GSAP + páginas + motor del libro: explicar primero cómo impacta a cada sistema y esperar confirmación.

## Animaciones

- Usar solo `transform` y `opacity` (corren en el compositor). Evitar animar `top/left/width/height`.
- Evitar layout thrashing: leer medidas primero, escribir después; no alternar lecturas/escrituras en un bucle.
- Mantener 60 FPS; si una animación se cae, simplificarla en vez de complicarla.
- Usar GSAP cuando corresponda (timelines, easing, stagger). No reinventar lo que GSAP ya ofrece.
- Reutilizar partículas con un pool (patrón `_getParticle`/`_releaseParticle` de `flowers.js`).
- No generar memory leaks: limpiar timers (`setTimeout`/`setInterval`), listeners y tweens (`gsap.killTweensOf`) al cerrar.

## CSS

- No crear CSS duplicado ni repetir estilos.
- Usar variables (`--pg-*`, `--flower-*`, etc.) para valores compartidos.
- Mantener consistencia visual con el acabado premium actual.
- Los estilos del libro se cambian SOLO en `css/styles.css`.

## JavaScript

- No crear clases innecesarias ni abstracciones exageradas. No sobreingenierizar.
- Funciones pequeñas con un solo propósito.
- Documentar funciones importantes con un comentario breve (qué hace y por qué).

## Backups (antes de cambios grandes)

- Antes de un cambio grande: crear automáticamente una copia del archivo en `backups/` con extensión `.bak`
  (ej. `backups/styles-20260202.css.bak`).
- Los backups NO se suben al repo (`.gitignore` ya cubre `*.bak` y `backup*/`).

## Verificación (obligatoria después de cada cambio)

Con MCP `chrome-devtools`, sobre el servidor local:

1. `gsap.ticker.lagSmoothing(0)` y esperar a que terminen las animaciones.
2. Comprobar en orden:
   - ✓ el libro abre (llave → candado)
   - ✓ las hojas giran (adelante y atrás, 1→10)
   - ✓ el libro cierra
   - ✓ GSAP sin errores
   - ✓ consola limpia (sin errores JS/CSS; el 404 del favicon es aceptable)
   - ✓ scroll de páginas (el contenido se desplaza, la hoja no)
   - ✓ flores funcionan (hover y click; la nota aparece y cae)
   - ✓ música funciona
3. Si algo se ve mal: **captura de pantalla antes de arreglar a ciegas**.

## Regla de oro (experiencia)

Cada mejora debe priorizar: elegancia, fluidez, suavidad, realismo, detalle y calidad.
Si un cambio no hace el libro más lujoso, replantearlo.

## 🗺️ PROJECT PHASES

- **Phase 1** — Book Engine
- **Phase 2** — Premium Pages
- **Phase 3** — Flowers
- **Phase 4** — Music
- **Phase 5** — Photos
- **Phase 6** — Optimization
- **Phase 7** — Final Polish

## Convenciones

- Commits en español, imperativo, descriptivos (comando `commit`).
- Validar siempre con el servidor local `http://127.0.0.1:8123`.
- No versionar capturas ni backups (están en `.gitignore`).
