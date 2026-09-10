# BOOK_STABLE_STATE.md — Estado estable del libro

> Documento de referencia. El **libro interactivo** de `index.html` tiene un estado
> estable verificado. Cualquier cambio futuro al libro debe partir de aquí y, si se
> altera, actualizar este documento.

## Estado estable (verificado 2026-09-09)

- **Commit estable:** `278c456` · "Proyecto estable - Libro V10 antes de la caja".
- **Caja sorpresa:** ELIMINADA por petición del autor (2026-09-09). El libro quedó
  como la pieza central del regalo, sin caja.
- **Estado actual del libro (commit de restauración):** el libro funciona completo:
  apertura con llave→candado, navegación de hojas (1-10), contraportada, cierre,
  reproductor premium dentro de la página 10, flores y editor de fotos. Consola limpia
  (solo el 404 del favicon, aceptable).

## Qué se eliminó (caja)

- `index.html`: `<section class="gift-scene" id="caja">` (sección "Caja sorpresa"),
  `<link>` de `css/gift-box-v2.css` y `<script>` de `js/gift-box-v2.js`.
- `css/styles.css`: bloque de la caja (selectores `.gift-*`, `.box-*`, `.atmo-*`,
  `.ground-*`, `.ensemble-*`, `.field-*`, `.cavity-*`, `.bow`, `.ribbon`) + sus `@media`.
- `js/book-sounds.js`: sonidos `box*` (API, funciones y casos del switch). El resto de
  sonidos del libro (turn/bloom/fold/letterOpen/letterClose/hover/click) intactos.
- Archivos orfanados (fuera del árbol vivo): `css/gift-box-v2.css`,
  `css/gift-box-v2.backup.css`, `js/gift-box-v2.js`, `js/gift-box-v2.backup.js`,
  `js/gift-box.js` → movidos a `backups/`.

## Backups relacionados

- `backups/book-restore-before-20260909-223230/`: snapshot PRE-restauración
  (index.html, styles.css, script.js, book-sounds.js).
- `backups/book-box-removed-*/`: archivos de la caja movidos fuera del árbol vivo.
- Backups históricos de la caja (v1-v9, etc.): `backups/*-20260822-*`, `*-2026082*-*`,
  `gift-rebuild-*`, `orphans-20260909`.

## Sistemas protegidos (NO modificar sin autorización explícita)

- `js/script.js` — **Zona prohibida** (motor del libro).
- `js/player/*` — reproductor premium (estructura y orquestación).
- Estructura del libro en `index.html` (libro y reproductor).
- `js/` de sistemas activos: flores, editor de fotos.

## Cómo validar el libro

1. Servir la carpeta: `python -m http.server 8123` → `http://127.0.0.1:8123`.
2. Con `chrome-devtools`: `gsap.ticker.lagSmoothing(0)`, esperar a que terminen las animaciones.
3. Checklist (en orden):
   - el libro abre (portada → hojas) y navega correctamente;
   - llave/candado y sonidos funcionan;
   - reproductor premium: play/pausa/resume, next/prev, repeat, shuffle, seek, volumen;
   - flores y efectos activos;
   - FPS estables (~60);
   - consola limpia (el 404 del favicon es aceptable).
4. Responsive: 1280×800, 768×1024, 390×844.

## Regla de oro

**NO reintroducir la caja.** Si se propone volver a añadirla, requiere autorización
explícita del autor y una revisión completa de este documento y de `AGENTS.md`.