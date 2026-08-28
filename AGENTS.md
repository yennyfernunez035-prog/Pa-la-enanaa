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
>
> **Nota (2026-08-22):** los restos del antiguo "cofre" DOM (namespace `cof-`) fueron
> eliminados y reemplazados por la **caja sorpresa** (`bx-scene`, namespace `bx-`,
> motor en `js/gift-box.js`, sonidos `box*` en `book-sounds.js`). No renacer el cofre:
> la caja es un concepto nuevo y distinto. Backups de la remoción: `backups/*-20260822-*`.
>
> **Nota (2026-08-25):** la caja sorpresa fue rediseñada a **versión pastel desarmable**
> (v2). Concepto: atardecer suave, mesa de madera clara, velas y pétalos; caja rosa con
> cinta lavanda que se DESARMA al abrirla (lazo cae al suelo, tapa se eleva y cae, las
> 4 paredes se sueltan) revelando 6 recuerdos (3 fotos + 3 palabras) que saltan con
> arcos propios. Las piezas nunca aparecen/desaparecen con opacity: solo movimiento.
> Sonidos añadidos: `boxPaper`, `boxWall`. Backups: `backups/*-20260825-pastel.*`.
>
> **Nota (2026-08-25 · refinamiento):** la caja pasó a **v3 cinematográfica**. Apertura
> por capas con pausas narrativas (~16s): respuesta → anticipación → lazo (con golpe y
> deformación de la caja) → tapa (grieta lenta + rebote propio) → paredes rítmicas →
> silencio → revelación de luz (`data-phase="warm|revealed"` calienta velas/polvo).
> Las cartas NO salen disparadas: descansan visibles en abanico dentro de la caja
> (ocultas tras las paredes hasta el desarme) y emergen una a una: asoman → se elevan →
> caen con giro propio y rebote. La vista de recuerdo ahora es FLIP: la MISMA carta se
> eleva y se convierte en la vista; el cierre regresa el papel a su origen (GSAP controla
> el transform de `.bx-view__paper`; sin transiciones CSS de transform ahí). Fix incluido:
> `is-live` ahora SÍ se añade al terminar (en v2 las cartas quedaban sin pointer-events).
> Microcopy íntima ("Antes de cerrar el libro", "Ábrela despacio", "Hay recuerdos
> esperando") + sello dorado ♥ en cartas foto. Backups: `backups/*-20260825-refine.*`.
>
> **Nota (2026-08-25 · v4 reconstrucción):** la caja ya **NO se desarma** — se ABRE.
> Lazo de tela que se tensa, resbala, se desata y se posa (escritorio: charco adelante-
> izquierda del room; teléfono: apoyado contra el frente de la caja). Tapa con bisagra
> real (`transform-origin:50% 2%`, rotX →95° + asiento y+H*.012, `.bx-lid-shade`) que
> queda ABIERTA apoyada atrás. Paneles que SE PLIEGAN desde sus bases (frontal rotX−84;
> laterales rotX−81 + desplazamiento + torsión rotY/rotZ, clase `.is-rest` enciende su
> sombra `::after`) y descansan alrededor. Pausa de silencio → revelación de luz +
> micro-cámara (room scale 1.028/y−7, overflow:hidden nuevo). Cartas con SAFE ZONE:
> anclas por fracciones (`ANCHORS_D` sobre el room ≥600px / `ANCHORS_C` en teléfonos,
> donde el escenario se ancla arriba `top:14px; bottom:auto` y las cartas 4-6 descansan
> en banda inferior, room 660px). Primera carta con viaje especial largo y aterrizaje
> suave; resto con arcos propios. FLIP v4 añade rotationX −8→0 (sensación de carta) y
> press `:active{scale:.97}`. Validado numéricamente (intersecciones rect, gaps ≥12px,
> tapa sentada, consola limpia) en desktop y móvil emulado. Backups:
> `backups/*-20260825-v4.*`.
>
> **Nota (2026-08-26 · v5 refinamiento profundo):** la caja pasó de v4 a v5 con
> mejoras de refinamiento: anticipación enriquecida (box tilt rotX 10→14 + sombra
> shift + HOLD beat 0.3s), tapa con pre-lift de vacío (y−4 antes de rotar, swing a
> 98°, overshoot 101° → settle 97°), halos cálidos por carta al asentar (`.is-settled`
> con box-shadow card-tinted: p1=rosa, p2=azul, p3=lila; notas=dorado), rotación
> activa durante el vuelo (flightRot en todas las cartas), eased horizontal en vez de
> `none`, glow interior con gradiente más cálido y radiante. El libro y reproductor
> permanecen intactos. Validado numéricamente en desktop (697×540, 0 intersecciones,
> lid=97°, 6/6 landed+settled, consola limpia) y móvil (343×660, inter-card gaps≥18px,
> 0 intersecciones, 6/6 landed+settled). Performance: LCP=455ms, CLS=0.00. Backups:
> `backups/*-20260826-pre-v5.*`.

### Archivos y responsabilidades

| Archivo | Rol | Riesgo |
|---|---|---|
| `index.html` | Página del libro (portada, hojas, llave, candado, navegación, música, player) | ⚠️ Estable |
| `css/styles.css` | Estilos del libro y del reproductor | 🟡 Editar con cuidado |
| `js/script.js` | **Motor del libro**: apertura, cierre, hojas, llave, candado, navegación, música | 🔒 Zona prohibida |
| `js/book-sounds.js` | Música de fondo del libro | 🟡 Editar con cuidado |
| `js/flowers.js` | Efecto de flores | 🟢 Capa adicional |
| `js/gift-box.js` | Caja sorpresa (`bx-`): estados, apertura GSAP, cartas | 🟢 Capa adicional |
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
