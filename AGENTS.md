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
>
> **Nota (2026-09-09 · caja ELIMINADA):** la caja sorpresa fue eliminada por petición
> del autor. El libro vuelve a ser la pieza central (estado estable V10, commit
> `278c456`), **sin caja**. Archivos de la caja movidos a `backups/`
> (`book-box-removed-*`, `book-restore-before-*`). El estado estable está documentado
> en `BOOK_STABLE_STATE.md`. **No reintroducir la caja.**
>
> **Nota (2026-11-06 · caja REINTRODUCIDA):** por petición expresa del autor se
> reintrodujo una **caja de regalo 3D en CSS puro** (namespace `gb-`, distinta de la
> antigua `bx-`): sección `.gift-section` entre el libro y el footer, estilos en
> `css/gift-box.css`, motor en `js/gift-box.js` (GSAP + `AudioManager`), 4 cartas
> con modal de lectura y botón `.gb-reclose`. OJO: las caras 3D se pintan por
> encima del hit-area por `preserve-3d`, así que el clic se gestiona por bubbling
> en `.gb-box-wrap` y `.gb-reclose` vive fuera de `.gb-stage`. Backups:
> `backups/*-20261106-gift-pre.*`, `backups/gift-box-*-20261106-pre.*`.
>
> **Nota (2026-11-06 · rediseño v2):** la caja pasó a ciruela profundo con tapa
> marfil + marco dorado, cinta de satén rosado con filetes dorados
> (`.gb-ribbon::before` + `--gb-ribbon-edge`), interior marfil con motas de pan
> de oro, lazo con pliegues/brillos/cuenta dorada y lazo que CAE a la mesa al
> abrir (translateZ 150, sonido `fold`). El lazo vive en `.gb-box-rig` (no en la
> tapa) para que su animación sea independiente de la bisagra.

### Archivos y responsabilidades

| Archivo | Rol | Riesgo |
|---|---|---|
| `index.html` | Página del libro (portada, hojas, llave, candado, navegación, música, player) | ⚠️ Estable |
| `css/styles.css` | Estilos del libro y del reproductor | 🟡 Editar con cuidado |
| `js/script.js` | **Motor del libro**: apertura, cierre, hojas, llave, candado, navegación, música | 🔒 Zona prohibida |
| `js/book-sounds.js` | Música de fondo del libro | 🟡 Editar con cuidado |
| `js/flowers.js` | Efecto de flores | 🟢 Capa adicional |
| `js/photo-editor.js` | Editor de fotos de las páginas | 🟢 Capa adicional |
| `css/gift-box.css` | Estilos de la caja de regalo 3D (`gb-`) | 🟢 Capa adicional |
| `js/gift-box.js` | Motor de la caja de regalo (apertura, cartas, modal) | 🟢 Capa adicional |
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

# REGLA GLOBAL — CONTINUIDAD VISUAL ENTRE ENTORNOS Y ATMÓSFERAS

Cuando una experiencia web tenga más de un entorno, escena, sección visual o atmósfera, TODA transición entre ellas debe tratarse como una transformación del MISMO UNIVERSO VISUAL.

El objetivo no es colocar un nuevo fondo encima del anterior.

El objetivo es hacer sentir que el espacio existente evoluciona naturalmente hacia una nueva atmósfera.

============================================================

1. PRINCIPIO FUNDAMENTAL
   ============================================================

NO construir:

ENTORNO A
↓
bloque nuevo
↓
fondo nuevo
↓
ENTORNO B

DEBE construirse:

ENTORNO A
↓
TRANSICIÓN
↓
EVOLUCIÓN DE LUZ/COLOR/PROFUNDIDAD
↓
ENTORNO B

La nueva escena debe sentirse como una evolución natural de la anterior.

El usuario no debería pensar:

"ahora apareció otra sección."

Debe pensar:

"el mismo mundo acaba de transformarse."

============================================================
2. PROHIBICIÓN DE "CAPAS PEGADAS"
=================================

Evitar explícitamente:

* fondos rectangulares independientes;
* paneles gigantes usados como escenario;
* tarjetas envolviendo escenas completas;
* imágenes de fondo pegadas detrás de un componente;
* overlays con límites visuales evidentes;
* cambios bruscos de color;
* bloques con bordes que delaten dónde empieza el nuevo entorno;
* una escena colocada encima de otra sin transición.

No utilizar una nueva sección visual como si fuera una tarjeta.

============================================================
3. CONTINUIDAD DEL UNIVERSO
===========================

Antes de crear un nuevo entorno, analizar el entorno anterior.

Comparar:

* temperatura de color;
* luminosidad;
* contraste;
* saturación;
* textura;
* materiales;
* dirección de luz;
* profundidad;
* ritmo visual;
* densidad de elementos;
* lenguaje tipográfico;
* escala de objetos;
* sensación emocional.

La nueva atmósfera debe HEREDAR algunos de esos atributos.

No crear una identidad completamente desconectada salvo que el usuario lo pida explícitamente.

============================================================
4. TRANSICIÓN DE COLOR
======================

Nunca cambiar de un color A a un color B de forma arbitraria.

Preferir:

* gradientes continuos;
* mezcla de tonalidades;
* variación gradual de saturación;
* variación gradual de luminosidad;
* transición de temperatura;
* luces ambientales que crucen la frontera;
* color bleeding;
* pseudo-elementos difusos.

La transición debe evitar una línea visual que marque:

"AQUÍ TERMINA EL FONDO ANTERIOR."

============================================================
5. TRANSICIÓN DE LUZ
====================

La iluminación es una de las herramientas principales para unir dos ambientes.

En lugar de cambiar repentinamente toda la iluminación:

* modificar gradualmente la intensidad;
* modificar progresivamente la temperatura;
* desplazar suavemente el foco;
* introducir nuevas luces mientras las antiguas pierden presencia;
* mantener continuidad en sombras y highlights.

La iluminación debe parecer evolucionar físicamente dentro del espacio.

============================================================
6. TRANSICIÓN DE PROFUNDIDAD
============================

La profundidad también debe continuar entre entornos.

Evitar:

fondo plano A
→
fondo plano B.

Preferir:

foreground
→
midground
→
background

con elementos que ayuden a conectar ambos espacios.

Puede utilizarse:

* niebla sutil;
* partículas;
* sombras ambientales;
* gradientes;
* luz difusa;
* elementos que atraviesen la zona de transición.

============================================================
7. TRANSICIÓN DE MATERIALES Y TEXTURAS
======================================

Cuando exista un cambio de materiales:

NO saltar directamente de uno a otro si la experiencia no lo requiere.

Buscar una transición visual.

Ejemplo conceptual:

madera clara
→
madera más cálida
→
superficie más refinada

No:

madera
→
rectángulo completamente distinto.

============================================================
8. ELEMENTOS PUENTE
===================

Cuando sea apropiado, utilizar elementos que conecten ambas atmósferas.

Ejemplos:

* luz;
* sombras;
* pétalos;
* partículas;
* reflejos;
* vegetación;
* pequeños objetos;
* texturas.

Estos elementos pueden aparecer en ambos espacios y cambiar progresivamente.

Esto ayuda a crear continuidad.

============================================================
9. TRANSICIÓN ESPACIAL
======================

No tratar cada sección como una isla.

Preguntarse:

"¿Desde dónde viene el espacio?"

"¿Hacia dónde continúa?"

"¿Dónde está la luz?"

"¿Qué elementos podrían existir en ambos lugares?"

La respuesta debe influir en la composición.

============================================================
10. TRANSICIÓN EMOCIONAL
========================

No solamente debe cambiar la apariencia.

Debe cambiar también la ATMÓSFERA EMOCIONAL de manera progresiva.

Ejemplos:

tranquilo
→
íntimo
→
cálido
→
especial

o:

luminoso
→
sereno
→
misterioso

La transición debe tener una narrativa.

Evitar cambios emocionales bruscos sin una razón.

============================================================
11. EL NUEVO ENTORNO NO DEBE COMPETIR CON EL OBJETO PRINCIPAL
=============================================================

Cuando exista un protagonista visual:

* producto;
* caja;
* carta;
* fotografía;
* ilustración;
* componente 3D;

el entorno debe reforzarlo.

No aumentar la cantidad de elementos simplemente porque se está creando una nueva atmósfera.

La prioridad es:

PROTAGONISTA

>

LUZ

>

ENTORNO

>

DECORACIÓN.

============================================================
12. PROHIBIDO USAR UNA IMAGEN COMO SOLUCIÓN AUTOMÁTICA
======================================================

No asumir:

"Necesitamos otro ambiente → busquemos una imagen de fondo."

Una imagen puede ser apropiada, pero NO debe ser la solución predeterminada.

Primero considerar:

* color;
* gradientes;
* luz;
* profundidad;
* textura;
* composición;
* partículas;
* sombras;
* capas atmosféricas.

============================================================
13. TRANSICIONES INVISIBLES
===========================

Una transición de alta calidad debe ser difícil de señalar.

Ideal:

"¿Dónde exactamente cambió el entorno?"

Si el usuario puede señalar claramente un borde, panel o bloque:

la transición probablemente necesita más trabajo.

============================================================
14. USAR LAS SKILLS DE DISEÑO
=============================

Cuando estén disponibles, considerar:

TASTE
→ continuidad estética, composición, calidad visual.

IMPECCABLE
→ spacing, jerarquía, consistencia, estructura, problemas visuales.

EMIL KOWALSKI
→ motion, easing, microinteracciones y transiciones.

Estas skills deben usarse como herramientas de criterio.

NO deben utilizarse como justificación para rediseñar arbitrariamente toda la página.

============================================================
15. INVESTIGACIÓN CUANDO SEA ÚTIL
=================================

Si una transición de entorno es especialmente compleja, se permite investigar referencias profesionales sobre:

* cinematic transitions;
* atmospheric transitions;
* environmental storytelling;
* premium product scenes;
* art direction;
* interactive storytelling;
* seamless section transitions.

No copiar diseños ni código.

Extraer principios.

============================================================
16. MOVIMIENTO DURANTE EL CAMBIO
================================

Si el entorno cambia mediante animación:

NO hacer:

background A
→
fade
→
background B

como solución automática.

Preferir, cuando sea apropiado:

* movimiento progresivo de luz;
* cambios graduales de color;
* partículas que migran;
* profundidad que evoluciona;
* pequeñas variaciones de escala;
* transición atmosférica.

El objetivo es continuidad.

============================================================
17. RENDIMIENTO
===============

Las transiciones deben ser eficientes.

Preferir:

* transform;
* opacity;
* gradientes;
* capas ligeras;
* composición GPU cuando corresponda.

Evitar:

* filtros extremadamente pesados;
* blur excesivo;
* múltiples efectos permanentes;
* animaciones costosas innecesarias;
* loops infinitos sin propósito.

============================================================
18. RESPONSIVE
==============

La continuidad visual debe mantenerse en:

* desktop;
* tablet;
* móvil.

No asumir que una transición correcta en desktop funcionará automáticamente en 390×844.

En móvil:

* evitar cortes;
* evitar bandas;
* evitar paneles visibles;
* mantener continuidad de color y profundidad.

============================================================
19. VALIDACIÓN VISUAL
=====================

Cuando sea posible, validar con:

* Playwright;
* Chrome DevTools;
* screenshots.

Revisar:

1. antes de la transición;
2. mitad de la transición;
3. después de la transición;
4. desktop;
5. móvil.

La transición debe seguir pareciendo un mismo universo en todas las etapas.

============================================================
20. TEST DE CALIDAD
===================

Antes de considerar una transición terminada, preguntar:

¿Parece que apareció un fondo nuevo?

Si sí:
CORREGIR.

¿Se ve una frontera entre las dos escenas?

Si sí:
CORREGIR.

¿Los colores parecen pertenecer al mismo universo?

Si no:
CORREGIR.

¿La iluminación conecta ambos espacios?

Si no:
CORREGIR.

¿La nueva atmósfera parece pegada?

Si sí:
CORREGIR.

¿El protagonista sigue siendo el foco?

Si no:
CORREGIR.

¿El cambio tiene una narrativa emocional?

Si no:
CORREGIR.

============================================================
21. REGLA PARA CAMBIOS DE ATMÓSFERA
===================================

Un cambio de atmósfera NO significa:

"poner otro fondo."

Significa:

"transformar el espacio."

El espacio debe:

* cambiar;
* evolucionar;
* respirar;
* conservar continuidad;
* mantener su identidad.

============================================================
22. REGLA PARA FUTUROS AGENTS
=============================

Cualquier AGENT que trabaje en:

* diseño;
* frontend;
* UI;
* UX;
* motion;
* experiencias interactivas;

debe considerar estas reglas antes de crear una nueva escena o atmósfera.

No introducir fondos independientes por defecto.

No crear paneles visuales para separar ambientes sin una razón explícita.

No tratar cada sección como una página independiente cuando el objetivo sea una experiencia continua.

============================================================
23. CRITERIO DE DISEÑO FINAL
============================

Quiero que las transiciones hagan sentir:

"el mundo continúa"

y no:

"el mundo cambió de página."

La nueva atmósfera debe sentirse descubierta, no colocada.

La escena debe transformarse, no superponerse.

La luz debe conectar, no dividir.

El color debe evolucionar, no saltar.

La profundidad debe continuar, no reiniciarse.

============================================================
24. PRINCIPIO SUPREMO
=====================

DISEÑAR EL CAMBIO.

NO DISEÑAR DOS FONDOS.

Una transición excelente no se percibe como una transición.

Se percibe como una evolución natural del mismo universo.
# REGLA SUPREMA — OBLIGATORIA

NINGÚN CAMBIO VISUAL, FUNCIONAL O DE ARQUITECTURA SE CONSIDERA TERMINADO HASTA QUE EL RESULTADO REAL HAYA SIDO EJECUTADO Y VERIFICADO VISUALMENTE.

Código que compila ≠ trabajo terminado.
Código sin errores de consola ≠ trabajo terminado.

OBLIGATORIO:

1. Ejecutar la aplicación real.
2. Inspeccionar el resultado real.
3. Verificar visualmente los cambios.
4. Comprobar que el comportamiento corresponde exactamente con la intención solicitada.
5. Corregir cualquier problema encontrado.
6. Volver a ejecutar y verificar.
7. Solo entonces considerar la tarea TERMINADA.

Para tareas visuales, SIEMPRE que sea posible, utilizar screenshots, inspección visual, navegador, Playwright, DevTools o análisis de imágenes.

NO se permite declarar una tarea "terminada" basándose únicamente en:
- lectura del código;
- ausencia de errores;
- compilación exitosa;
- suposiciones;
- "debería verse bien".

LA FUENTE DE VERDAD ES EL RESULTADO REAL.

Si el resultado real contradice la intención del usuario, el trabajo NO está terminado.

Si una captura, imagen o referencia visual del usuario demuestra que algo está mal, esa evidencia visual tiene prioridad sobre la interpretación teórica del código.