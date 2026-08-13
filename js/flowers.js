/* ── Sistema de escenas vivas del libro (capa adicional) ─────────────
   Cada hoja es una composición artística (no flores sueltas): una rama,
   hojas, flores, pétalos sueltos y una carta integrada. Las flores
   parecen parte del papel y nunca cubren el texto.

     TYPES / PALETTES / GREEN        → catálogos (especies y colores)
     SCENES                         → identidad de cada hoja (10 escenas)
     ORN                             → ramas, hojas, filigranas, flores
     Flower                        → componente vivo: reposo, hover, apertura
     Life                          → la vida del libro abierto (partículas suaves)
     FX (ParticleSystem)           → pétalos/corazones/notas con pool
     Letter                        → carta única por página, colocación automática

   Dependencias: window.AudioManager (js/book-sounds.js).
   No toca el motor del libro. Las flores nunca cubren el texto y la
   carta nunca sale de la hoja. */
(function (global) {
  "use strict";

  var AM = global.AudioManager;
  var FINE = global.matchMedia ? global.matchMedia("(hover: hover)").matches : false;
  var REDUCED = global.matchMedia ? global.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var GS = global.gsap; /* ya cargado por el libro antes de flowers.js */

  /* ── Catálogos ──────────────────────────────────────────────────── */

  /* Cada pétalo se ilustra con 4 capas: silueta (d), sombra en la base (s),
     nervadura central (v) y brillo (g). Todos comparten el mismo 0-40 viewBox. */
  var PATHS = {
    rose: {
      d: "M20 38 C15 34 10 28 10 20 C10 14 13 8 16 6 C17 4 19 3 20 3 C21 3 23 4 24 6 C27 8 30 14 30 20 C30 28 25 34 20 38 Z",
      v: "M20 3 C17 13 16 27 20 38",
      g: "M15 9 C12 12 11 16 12 19 C14 13 17 10 15 9 Z",
      s: "M20 37 C15 32 11 26 11 21 C14 24 17 27 20 27 C23 27 26 24 29 21 C29 26 25 32 20 37 Z"
    },
    daisy: {
      d: "M20 38 C15 33 10 26 11 17 C11 12 13 7 16 4 C18 3 19 2 20 2 C21 2 22 3 24 4 C27 7 29 12 29 17 C30 26 25 33 20 38 Z",
      v: "M20 2 C17 12 16 27 20 38",
      g: "M16 6 C14 9 13 13 13 16 C15 11 18 8 16 6 Z",
      s: "M20 37 C15 32 11 26 11 21 C14 24 17 27 20 27 C23 27 26 24 29 21 C29 26 25 32 20 37 Z"
    },
    sakura: {
      d: "M20 38 C14 32 9 25 10 17 C10 12 13 7 17 5 L20 11 L23 5 C27 7 30 12 30 17 C31 25 26 32 20 38 Z",
      v: "M20 11 C17 18 16 28 20 38",
      g: "M14 9 C12 12 12 15 13 18 C15 13 17 10 14 9 Z",
      s: "M20 37 C15 32 11 26 11 21 C14 24 17 27 20 27 C23 27 26 24 29 21 C29 26 25 32 20 37 Z"
    },
    tulip: {
      d: "M20 40 C14 35 9 27 10 18 C10 13 12 9 14 7 C16 4 18 2 20 2 C22 2 24 4 26 7 C28 9 30 13 30 18 C31 27 26 35 20 40 Z",
      v: "M20 2 C17 14 17 28 20 40",
      g: "M20 3 C18 12 18 24 20 34 C22 24 22 12 20 3 Z",
      s: "M20 39 C15 34 11 28 11 23 C14 26 17 29 20 29 C23 29 26 26 29 23 C29 28 25 34 20 39 Z"
    },
    peony: {
      d: "M20 38 C13 34 8 28 9 20 C9 13 12 8 15 6 C16 5 18 3 20 3 C22 3 24 5 25 6 C28 8 31 13 31 20 C32 28 27 34 20 38 Z",
      v: "M20 3 C17 13 16 27 20 38",
      g: "M14 8 C12 12 12 16 14 19 C16 13 18 9 14 8 Z",
      s: "M20 37 C15 32 11 26 11 21 C14 24 17 27 20 27 C23 27 26 24 29 21 C29 26 25 32 20 37 Z"
    }
  };

  /* Carácter vivo de cada especie: tiempos y amplitudes del respiro,
     balanceo, temblor de pétalos y halo. Los multiplicadores por hoja
     (en SCENES) los ajustan para que cada página se sienta distinta. */
  var TYPES = {
    rose:   { name: "Rosa prensada",      rings: [{ n: 5, r: 0.34, s: 0.62 }, { n: 6, r: 0.52, s: 1 }],  core: { size: 0.22, dots: 0,    dot: "#c96f3a" },
               pitch: 0.9, life: { breathDur: 8.5, breathAmp: 0.1,  swayDur: 9,   swayAmp: 3,   flutterDur: 6.5, flutterAmp: 2.4, glowAmp: 0.6 } },
    daisy:  { name: "Margarita",          rings: [{ n: 12, r: 0.54, s: 1 }],                             core: { size: 0.3,  dots: 0,    dot: "#b8842c" },
               pitch: 1.25, life: { breathDur: 7,   breathAmp: 0.11, swayDur: 8,   swayAmp: 3.6, flutterDur: 5.5, flutterAmp: 3,   glowAmp: 0.55 } },
    sakura: { name: "Flor de cerezo",     rings: [{ n: 5, r: 0.52, s: 1 }],                              core: { size: 0.16, dots: 0.65, dot: "#e293ab" },
               pitch: 1.1, life: { breathDur: 9,   breathAmp: 0.09, swayDur: 10,  swayAmp: 2.6, flutterDur: 7,   flutterAmp: 2.2, glowAmp: 0.5 } },
    tulip:  { name: "Tulipán estilizado", rings: [{ n: 6, r: 0.5, s: 1 }],                               core: { size: 0.2,  dots: 0.35, dot: "#e0a06a" },
               pitch: 0.95, life: { breathDur: 8,   breathAmp: 0.08, swayDur: 9,   swayAmp: 2.4, flutterDur: 6,   flutterAmp: 1.8, glowAmp: 0.5 } },
    peony:  { name: "Peonía",             rings: [{ n: 6, r: 0.48, s: 1 }, { n: 6, r: 0.34, s: 0.62 }], core: { size: 0.2,  dots: 0.6,  dot: "#d98f5a" },
               pitch: 1.05, life: { breathDur: 9,   breathAmp: 0.12, swayDur: 9.5, swayAmp: 2.8, flutterDur: 7,   flutterAmp: 2,   glowAmp: 0.65 } }
  };

  var PALETTES = {
    rose: [
      { petal: "#d17a92", petalLight: "#f3d3dd", core: "#8f3f5e" },
      { petal: "#b7657f", petalLight: "#eec2d0", core: "#7a3350" }
    ],
    daisy: [
      { petal: "#fdf8ec", petalLight: "#ffffff", core: "#e8b74d" },
      { petal: "#fbf2d9", petalLight: "#fffbe9", core: "#dd9f36" }
    ],
    sakura: [
      { petal: "#f4c7d6", petalLight: "#fbe7ee", core: "#e293ab" },
      { petal: "#eeb7cc", petalLight: "#f9dee9", core: "#d47e9d" }
    ],
    tulip: [
      { petal: "#e99a86", petalLight: "#fbd6c9", core: "#b65d4a" },
      { petal: "#e08270", petalLight: "#f8c8bb", core: "#a34b3b" }
    ],
    peony: [
      { petal: "#f0b7c4", petalLight: "#fbdfe6", core: "#c96f8d" },
      { petal: "#e8a3b5", petalLight: "#f9d3dc", core: "#b85a78" }
    ]
  };

  /* Verdes suaves por especie, para ramas y hojas prensadas */
  var GREEN = {
    sakura: ["#9db27c", "#7d9a68"],
    rose:   ["#8a9a68", "#6f8356"],
    daisy:  ["#a8b98a", "#8ea073"],
    peony:  ["#9db27c", "#829c70"],
    tulip:  ["#7d9671", "#5f7f5a"]
  };

  /* Las 27 cartas definitivas. Cada carta es un objeto con `id`, su mensaje
     inmutable y la ubicación exacta de la flor que la abre (`page`, `face`,
     `flower`). Las flores sin carta asignada son decorativas: no abren
     ninguna carta ni reutilizan contenido. El texto es definitivo: no se
     corrige, resume ni reordena. */
  var CARDS = [
    { id: 1, page: 0, face: "front", flower: 0, message: "A veces no sé cómo explicarte lo importante que eres para mí.\nSolo sé que me alegra muchísimo haberte conocido.\nGracias por formar parte de tantos momentos que hoy guardo con cariño." },
    { id: 2, page: 0, face: "front", flower: 1, message: "Aunque vivamos tirándonos hate y diciéndonos cualquier cosa 😂,\nsé que detrás de todo eso existe un cariño enorme.\nY sinceramente, no cambiaría nuestra forma de ser por nada." },
    { id: 3, page: 0, face: "front", flower: 2, message: "Quizás tú no lo notes siempre, pero me importa mucho cómo estás.\nCuando te veo diferente, algo dentro de mí me dice que pregunte.\nPorque eres mi amiga y tu bienestar también me importa." },
    { id: 4, page: 0, face: "front", flower: 3, message: "Hay personas que llegan a nuestra vida sin avisar\ny terminan ocupando un lugar que jamás imaginamos.\nTú eres una de esas personas para mí." },
    { id: 5, page: 0, face: "front", flower: 4, message: "Gracias por cada conversación, cada relajo y cada momento.\nIncluso los días más simples terminan teniendo valor cuando los comparto contigo.\nY esos recuerdos son de los que quiero conservar." },
    { id: 6, page: 1, face: "front", flower: 0, message: "Nunca olvides que no tienes que ser fuerte todo el tiempo.\nTambién tienes derecho a sentirte mal, cansarte y necesitar a alguien.\nY cuando lo necesites, aquí tienes a tu loco. 🫂" },
    { id: 7, page: 2, face: "front", flower: 0, message: "Me gusta nuestra amistad porque nunca ha necesitado ser perfecta.\nPodemos discutir, molestarnos y al rato estar riéndonos otra vez.\nEso también es parte de lo bonito que tenemos." },
    { id: 8, page: 2, face: "front", flower: 1, message: "Si algún día dudas de lo mucho que vales,\nespero que recuerdes que hay personas que agradecen muchísimo tenerte cerca.\nYo soy una de ellas." },
    { id: 9, page: 2, face: "front", flower: 2, message: "Hay recuerdos que probablemente tú ya olvidaste,\npero que yo todavía puedo recordar perfectamente.\nSupongo que así sé cuánto valoro los momentos contigo." },
    { id: 10, page: 3, face: "front", flower: 0, message: "Gracias por confiar en mí incluso siendo una persona tan reservada.\nSé que abrirse con alguien no siempre es fácil.\nPor eso valoro muchísimo cada vez que lo haces." },
    { id: 11, page: 4, face: "front", flower: 0, message: "No quiero que cambies para agradarle a nadie.\nQuiero que sigas siendo tú, con tus locuras, tus defectos y tu forma única de ser.\nPorque precisamente esa es la persona que aprendí a querer como amiga." },
    { id: 12, page: 4, face: "front", flower: 1, message: "Si alguna vez necesitas hablar, puedes hacerlo conmigo.\nSi necesitas reírte, también estoy disponible.\nY si necesitas simplemente compañía, tampoco tienes que pedirla dos veces." },
    { id: 13, page: 4, face: "front", flower: 2, message: "Nuestra amistad tiene una cantidad absurda de momentos que probablemente nadie entendería.\nPero nosotros sí.\nY creo que eso es una de las cosas que más valoro de nosotros." },
    { id: 14, page: 5, face: "front", flower: 0, message: "Gracias por cada vez que me escuchaste.\nQuizás para ti fueron conversaciones normales,\npero para mí significaron mucho más de lo que probablemente imaginaste." },
    { id: 15, page: 5, face: "front", flower: 1, message: "Espero que la vida te dé muchísimas razones para sonreír.\nY cuando lleguen los días difíciles, espero que nunca olvides que también pasarán.\nMientras tanto, vive, ríe y sé tú." },
    { id: 16, page: 6, face: "front", flower: 0, message: "Me alegra poder decir que te conozco.\nNo solamente la versión que todos ven,\nsino también esa parte de ti que aparece cuando bajas un poquito la guardia." },
    { id: 17, page: 6, face: "front", flower: 1, message: "Quizás nunca te diga todas estas cosas en persona porque probablemente terminaríamos relajando 😂.\nPero hoy quiero que quede escrito:\neres una persona demasiado especial para mí." },
    { id: 18, page: 7, face: "front", flower: 0, message: "No importa cuántos años pasen,\nsi algún día volvemos a mirar atrás, espero que recordemos todas estas locuras y nos riamos.\nPorque esos pequeños momentos terminan siendo los grandes recuerdos." },
    { id: 19, page: 7, face: "front", flower: 1, message: "Gracias por dejarme formar parte de tu vida.\nPuede sonar como algo pequeño, pero para mí no lo es.\nHay personas cuya presencia simplemente hace que todo se sienta diferente." },
    { id: 20, page: 8, face: "front", flower: 0, message: "Nunca pienses que tienes que enfrentar todo sola.\nNo puedo solucionar todos tus problemas,\npero sí puedo escucharte y acompañarte cuando lo necesites." },
    { id: 21, page: 8, face: "front", flower: 1, message: "Me encanta que podamos pasar de una conversación seria\na estar insultándonos cinco minutos después 😂.\nSupongo que esa mezcla tan rara también es parte de nuestra amistad." },
    { id: 22, page: 9, face: "front", flower: 0, message: "Si pudiera guardar algunos momentos para siempre,\nmuchos tendrían tu presencia en ellos.\nNo porque hayan sido perfectos, sino porque fueron reales." },
    { id: 23, page: 9, face: "front", flower: 1, message: "Espero que nunca olvides lo mucho que has crecido.\nHas pasado por cosas que quizá no fueron fáciles,\ny aun así sigues aquí, siendo tú." },
    { id: 24, page: 9, face: "front", flower: 2, message: "A veces una persona no necesita grandes cosas para cambiarte un poquito la vida.\nA veces solamente necesita estar presente.\nY tú has sido eso para mí muchas veces." },
    { id: 25, page: 9, face: "front", flower: 3, message: "Gracias por ser mi loca, mi enana, mi compañera de relajo y, sobre todo, mi amiga.\nPuede que nunca nos tomemos demasiado en serio 😂,\npero el cariño que te tengo sí es completamente serio." },
    { id: 26, page: 0, face: "back", flower: 0, message: "Ojalá este pequeño libro te recuerde algo:\neres querida, eres importante y eres apreciada.\nY espero que nunca tengas que dudar de eso." },
    { id: 27, page: 9, face: "back", flower: 0, message: "Y si después de leer todo esto sigues pensando que eres insoportable,\npues... probablemente tengas razón. 😂\nPero aun así, te quiero muchísimo, enana. Gracias por existir y por ser parte de mi vida. 💙" },
    { id: 28, page: 1, face: "back", flower: 0, message: "Nunca pienses que tienes que enfrentar todo sola.\nNo puedo solucionar todos tus problemas,\npero sí puedo escucharte y acompañarte cuando lo necesites." },
    { id: 29, page: 2, face: "back", flower: 0, message: "No importa cuántos años pasen,\nsi algún día volvemos a mirar atrás, espero que recordemos todas estas locuras y nos riamos.\nPorque esos pequeños momentos terminan siendo los grandes recuerdos." },
    { id: 30, page: 3, face: "back", flower: 0, message: "Me alegra poder decir que te conozco.\nNo solamente la versión que todos ven,\nsino también esa parte de ti que aparece cuando bajas un poquito la guardia." },
    { id: 31, page: 4, face: "back", flower: 0, message: "Gracias por cada vez que me escuchaste.\nQuizás para ti fueron conversaciones normales,\npero para mí significaron mucho más de lo que probablemente imaginaste." },
    { id: 32, page: 5, face: "back", flower: 0, message: "No quiero que cambies para agradarle a nadie.\nQuiero que sigas siendo tú, con tus locuras, tus defectos y tu forma única de ser.\nPorque precisamente esa es la persona que aprendí a querer como amiga." },
    { id: 33, page: 6, face: "back", flower: 0, message: "Gracias por confiar en mí incluso siendo una persona tan reservada.\nSé que abrirse con alguien no siempre es fácil.\nPor eso valoro muchísimo cada vez que lo haces." },
    { id: 34, page: 7, face: "back", flower: 0, message: "Me gusta nuestra amistad porque nunca ha necesitado ser perfecta.\nPodemos discutir, molestarnos y al rato estar riéndonos otra vez.\nEso también es parte de lo bonito que tenemos." },
    { id: 35, page: 8, face: "back", flower: 0, message: "Nunca olvides que no tienes que ser fuerte todo el tiempo.\nTambién tienes derecho a sentirte mal, cansarte y necesitar a alguien.\nY cuando lo necesites, aquí tienes a tu loco. 🫂" }
  ];

  /* Índice por ubicación (page:face:flower): cada flor consulta si tiene
     carta; las que no, son decorativas. Nunca hay mensajes reutilizados. */
  var CARD_MAP = {};
  for (var ck = 0; ck < CARDS.length; ck += 1) {
    var cd = CARDS[ck];
    CARD_MAP[cd.page + ":" + cd.face + ":" + cd.flower] = cd;
  }

  var SIGS = ["siempre", "tu enano favorito", "el que te cuida", "con todo mi cariño", "para Ashley", "el que te piensa"];
  var DATE = "Agosto de 2026";

  /* Etiqueta de cada hoja: la carta siempre parece escrita para esa página */
  var PAGE_TAGS = [
    "Para empezar", "Para ti", "Entre líneas", "Con amor", "Para reír",
    "Guardado entre hojas", "Un recuerdo", "De las fotos", "Guardado para ti",
    "Nuestra canción"
  ];

  /* ── Identidad de cada hoja (10 escenas únicas) ──────────────────
     Cada página es una composición: rama, flores, hojas, pétalos sueltos
     y una carta con su propio papel. `front` y `back` dibujan la escena
     de cada cara. Las coordenadas son % del área de contenido.

       stem     → rama principal (desde un borde/corner) que une las flores
       flowers  → flores interactivas {x, y, size, tilt?}
       leaves   → hojas prensadas   {x, y, size, rot?}
       petals   → pétalos sueltos   {x, y, size, rot?}
       orn      → filigranas / ramitas decorativas (z-index 1)
       album    → abraza el marco de la foto con ramas + flores + pétalos
       letter   → variante de papel y preferencia de posición de la carta */

  var SCENES = [
    { /* 1 · Apertura — rama de cerezo desde la esquina superior izquierda */
      mood: "intro", species: "sakura",
      life: { swayM: 0.6, breathM: 0.5, flutterM: 0.8, glowM: 0.55, sparkle: 2400 },
      front: {
        stem: { from: "TL", width: 2.4 },
        flowers: [
          { x: 14, y: 14, size: 28 },
          { x: 38, y: 18, size: 20 },
          { x: 62, y: 14, size: 17 },
          { x: 84, y: 18, size: 16 },
          { x: 6, y: 26, size: 15 }
        ],
        leaves: [
          { x: 22, y: 12, size: 15, rot: -30 },
          { x: 50, y: 18, size: 14, rot: 25 },
          { x: 72, y: 12, size: 14, rot: -20 },
          { x: 12, y: 22, size: 13, rot: 60 },
          { x: 90, y: 14, size: 13, rot: 15 }
        ],
        petals: [
          { x: 92, y: 44, size: 14, rot: 30 },
          { x: 90, y: 62, size: 13, rot: -40 },
          { x: 8, y: 54, size: 13, rot: 80 },
          { x: 10, y: 74, size: 12, rot: -20 },
          { x: 90, y: 80, size: 12, rot: 100 },
          { x: 88, y: 92, size: 13, rot: 40 }
        ],
        letter: { variant: "delicate", bias: [4, 5, 6] }
      },
      back: {
        flowers: [{ x: 88, y: 84, size: 22 }],
        leaves: [{ x: 78, y: 70, size: 15, rot: -35 }],
        petals: [{ x: 10, y: 86, size: 12, rot: 45 }],
        letter: { variant: "delicate", bias: [0, 2] }
      }
    },
    { /* 2 · Carta I — rosa principal, ramita, dos hojas y un pétalo caído */
      mood: "romantic", species: "rose",
      life: { swayM: 0.9, breathM: 1.15, flutterM: 1.0, glowM: 1.2, sparkle: 4600 },
      front: {
        flowers: [{ x: 84, y: 38, size: 32 }],
        leaves: [
          { x: 90, y: 62, size: 18, rot: -30 },
          { x: 68, y: 58, size: 16, rot: 130 }
        ],
        petals: [{ x: 40, y: 84, size: 16, rot: 60 }],
        orn: [
          { type: "sprig", at: "TR", rot: -35, scale: 0.9 }
        ],
        letter: { variant: "warm", bias: [4, 5] }
      },
      back: {
        flowers: [{ x: 88, y: 84, size: 24 }],
        leaves: [{ x: 76, y: 70, size: 16, rot: -30 }],
        petals: [{ x: 8, y: 86, size: 13, rot: 70 }],
        letter: { variant: "warm", bias: [0, 2] }
      }
    },
    { /* 3 · Carta II — tres margaritas; la carta sale de la flor del centro */
      mood: "letters", species: "daisy",
      life: { swayM: 1.15, breathM: 0.95, flutterM: 1.1, glowM: 0.85, sparkle: 3400 },
      front: {
        flowers: [
          { x: 20, y: 78, size: 24 },
          { x: 50, y: 72, size: 26 },
          { x: 80, y: 78, size: 24 }
        ],
        leaves: [
          { x: 34, y: 90, size: 18, rot: 10 },
          { x: 66, y: 90, size: 18, rot: -10 }
        ],
        petals: [{ x: 30, y: 90, size: 13, rot: 30 }],
        letter: { variant: "bright", bias: [4, 5, 6] }
      },
      back: {
        flowers: [{ x: 88, y: 84, size: 24 }],
        leaves: [{ x: 76, y: 70, size: 16, rot: -30 }],
        petals: [{ x: 8, y: 86, size: 13, rot: 70 }],
        letter: { variant: "bright", bias: [0, 2] }
      }
    },
    { /* 4 · Carta III — una peonía grande con hojas alrededor */
      mood: "romantic", species: "peony",
      life: { swayM: 0.8, breathM: 1.25, flutterM: 0.9, glowM: 1.3, sparkle: 4600 },
      front: {
        flowers: [{ x: 82, y: 55, size: 34 }],
        leaves: [
          { x: 66, y: 42, size: 20, rot: -40 },
          { x: 92, y: 36, size: 18, rot: 20 },
          { x: 92, y: 76, size: 18, rot: -20 },
          { x: 68, y: 72, size: 18, rot: 140 }
        ],
        petals: [{ x: 54, y: 86, size: 15, rot: 40 }],
        letter: { variant: "keepsake", bias: [4, 5] }
      },
      back: {
        flowers: [{ x: 88, y: 84, size: 26 }],
        leaves: [{ x: 74, y: 68, size: 17, rot: -35 }],
        petals: [{ x: 8, y: 86, size: 14, rot: 60 }],
        letter: { variant: "keepsake", bias: [0, 2] }
      }
    },
    { /* 5 · Carta IV — tulipanes inclinados hacia la lectura (abrazan el texto) */
      mood: "letters", species: "tulip",
      life: { swayM: 0.7, breathM: 1.0, flutterM: 0.6, glowM: 0.9, sparkle: 3400 },
      front: {
        flowers: [
          { x: 86, y: 22, size: 24, tilt: -18 },
          { x: 88, y: 50, size: 26, tilt: -14 },
          { x: 84, y: 76, size: 22, tilt: -22 }
        ],
        leaves: [
          { x: 74, y: 34, size: 18, rot: 140 },
          { x: 78, y: 62, size: 18, rot: 150 },
          { x: 68, y: 88, size: 16, rot: 120 }
        ],
        petals: [{ x: 60, y: 90, size: 14, rot: 30 }],
        letter: { variant: "grand", bias: [4, 5] }
      },
      back: {
        flowers: [{ x: 88, y: 84, size: 24 }],
        leaves: [{ x: 76, y: 70, size: 16, rot: -30 }],
        petals: [{ x: 8, y: 86, size: 13, rot: 70 }],
        letter: { variant: "grand", bias: [0, 2] }
      }
    },
    { /* 6 · Álbum — cerezo prensado abrazando la fotografía */
      mood: "memories", species: "sakura",
      life: { swayM: 0.4, breathM: 0.35, flutterM: 0.5, glowM: 0.28, sparkle: 5600 },
      album: { scale: 0.9 },
      front: {
        flowers: [
          { x: 6, y: 6, size: 18 },
          { x: 94, y: 94, size: 18 }
        ],
        letter: { variant: "keepsake", bias: [0, 3] }
      },
      back: {
        flowers: [{ x: 88, y: 84, size: 22 }],
        leaves: [{ x: 76, y: 70, size: 16, rot: -30 }],
        petals: [{ x: 8, y: 86, size: 13, rot: 70 }],
        letter: { variant: "keepsake", bias: [0, 2] }
      }
    },
    { /* 7 · Álbum — rosa prensada */
      mood: "memories", species: "rose",
      life: { swayM: 0.42, breathM: 0.38, flutterM: 0.5, glowM: 0.3, sparkle: 5800 },
      album: { scale: 1 },
      front: {
        flowers: [
          { x: 6, y: 6, size: 18 },
          { x: 94, y: 94, size: 18 }
        ],
        letter: { variant: "keepsake", bias: [0, 3] }
      },
      back: {
        flowers: [{ x: 88, y: 84, size: 22 }],
        leaves: [{ x: 76, y: 70, size: 16, rot: -30 }],
        petals: [{ x: 8, y: 86, size: 13, rot: 70 }],
        letter: { variant: "keepsake", bias: [0, 2] }
      }
    },
    { /* 8 · Álbum — margarita prensada */
      mood: "memories", species: "daisy",
      life: { swayM: 0.45, breathM: 0.4, flutterM: 0.6, glowM: 0.3, sparkle: 5400 },
      album: { scale: 0.95 },
      front: {
        flowers: [
          { x: 6, y: 6, size: 18 },
          { x: 94, y: 94, size: 18 }
        ],
        letter: { variant: "keepsake", bias: [0, 3] }
      },
      back: {
        flowers: [{ x: 88, y: 84, size: 22 }],
        leaves: [{ x: 76, y: 70, size: 16, rot: -30 }],
        petals: [{ x: 8, y: 86, size: 13, rot: 70 }],
        letter: { variant: "keepsake", bias: [0, 2] }
      }
    },
    { /* 9 · Álbum — peonía prensada */
      mood: "memories", species: "peony",
      life: { swayM: 0.4, breathM: 0.4, flutterM: 0.5, glowM: 0.32, sparkle: 5600 },
      album: { scale: 1 },
      front: {
        flowers: [
          { x: 6, y: 6, size: 18 },
          { x: 94, y: 94, size: 18 }
        ],
        letter: { variant: "keepsake", bias: [0, 3] }
      },
      back: {
        flowers: [{ x: 88, y: 84, size: 22 }],
        leaves: [{ x: 76, y: 70, size: 16, rot: -30 }],
        petals: [{ x: 8, y: 86, size: 13, rot: 70 }],
        letter: { variant: "keepsake", bias: [0, 2] }
      }
    },
    { /* 10 · Canción — altar musical; las flores solo despiertan al reproducir */
      mood: "song", species: "tulip",
      life: { swayM: 0.85, breathM: 1.1, flutterM: 1.35, glowM: 1.1, sparkle: 0 },
      front: {
        altar: true,
        flowers: [
          { x: 16, y: 12, size: 15 },
          { x: 84, y: 12, size: 15 },
          { x: 12, y: 84, size: 24 },
          { x: 88, y: 84, size: 24 }
        ],
        leaves: [
          { x: 6, y: 70, size: 18, rot: 30 },
          { x: 94, y: 70, size: 18, rot: -30 },
          { x: 50, y: 90, size: 16, rot: 0 }
        ],
        petals: [
          { x: 30, y: 28, size: 13, rot: 20 },
          { x: 70, y: 32, size: 13, rot: -30 },
          { x: 18, y: 56, size: 12, rot: 60 },
          { x: 82, y: 54, size: 12, rot: 100 }
        ],
        letter: { variant: "grand", bias: [4, 5] }
      },
      back: {
        flowers: [{ x: 88, y: 84, size: 24 }],
        leaves: [{ x: 76, y: 70, size: 16, rot: -30 }],
        petals: [{ x: 8, y: 86, size: 13, rot: 70 }],
        letter: { variant: "grand", bias: [0, 2] }
      }
    }
  ];

  /* Estados de ánimo: personalidad de la flor (cambia su apertura,
     sus partículas y cómo respira) */
  var MOODS = {
    intro: {
      bloom: { count: 12, shapes: ["sparkle", "petal", "dust"], colors: ["#fbd6e3", "#fff3d0"], speedMin: 26, speedMax: 80, sizeMin: 4, sizeMax: 9, gravity: 22, lifeMin: 0.7, lifeMax: 1.4 },
      sparkleColors: ["#fbd6e3", "#fff3d0"]
    },
    romantic: {
      bloom: { count: 16, shapes: ["petal", "heart", "leaf", "dust"], colors: ["#f2b8a8", "#e8b74d", "#8a9a68"], speedMin: 34, speedMax: 100, sizeMin: 5, sizeMax: 11, gravity: 26, lifeMin: 0.8, lifeMax: 1.7 },
      sparkleColors: ["#f2b8a8", "#e8b74d"]
    },
    letters: {
      bloom: { count: 14, shapes: ["petal", "sparkle", "dust"], colors: ["#fff3d0", "#e8d9a0"], speedMin: 30, speedMax: 95, sizeMin: 5, sizeMax: 10, gravity: 24, lifeMin: 0.7, lifeMax: 1.5 },
      sparkleColors: ["#fff3d0", "#e8d9a0"]
    },
    memories: {
      bloom: { count: 10, shapes: ["dust", "petal", "leaf"], colors: ["#d8c6a2", "#c9b08a", "#8ea073"], speedMin: 22, speedMax: 70, sizeMin: 4, sizeMax: 8, gravity: 20, lifeMin: 0.7, lifeMax: 1.4 },
      sparkleColors: ["#d8c6a2", "#c9b08a"]
    },
    song: {
      bloom: { count: 16, shapes: ["note", "petal", "sparkle"], colors: ["#cfe3c0", "#fff3d0", "#e9b98c"], speedMin: 30, speedMax: 90, sizeMin: 5, sizeMax: 10, gravity: 22, lifeMin: 0.8, lifeMax: 1.6 },
      sparkleColors: ["#cfe3c0", "#fff3d0"]
    },
    finale: {
      bloom: { count: 16, shapes: ["petal", "sparkle", "dust"], colors: ["#ecd9a8", "#f7e7c8", "#b5a14e"], speedMin: 32, speedMax: 95, sizeMin: 5, sizeMax: 10, gravity: 22, lifeMin: 0.8, lifeMax: 1.6 },
      sparkleColors: ["#ecd9a8", "#f7e7c8"]
    }
  };

  /* Variantes de carta: una por especie, porque cada flor escribe la suya.
     Cada papel tiene su acento, sello, pestaña y decoración propia
     (cerezo flotante / cinta de rosa / margarita luminosa / peonía
     prensada / marco dorado de tulipán). El ancho deja respirar al texto. */
  var LETTER_DESIGNS = {
    delicate: { cls: "delicate", species: "sakura", width: 196, accent: "#c98fa0", seal: "#d08aa0", tab: "Leer",
      paper: "radial-gradient(120% 100% at 22% 0%, rgba(255,255,255,.85), transparent 52%), linear-gradient(160deg,#fff7f4 0%,#fcebe7 58%,#f5d9d4 100%)" },
    warm: { cls: "warm", species: "rose", width: 196, accent: "#b5646e", seal: "#9c3f4c", tab: "Abrir carta",
      paper: "radial-gradient(120% 100% at 22% 0%, rgba(255,255,255,.8), transparent 52%), linear-gradient(160deg,#fdf6e7 0%,#f7e7cd 58%,#edcfae 100%)" },
    bright: { cls: "bright", species: "daisy", width: 192, accent: "#b59a3f", seal: "#d8ae4e", tab: "Leer",
      paper: "radial-gradient(120% 100% at 22% 0%, rgba(255,255,255,.85), transparent 52%), linear-gradient(160deg,#fffdf3 0%,#faf3dd 58%,#f0e4c2 100%)" },
    keepsake: { cls: "keepsake", species: "peony", width: 198, accent: "#9a7f57", seal: "#b98a5a", tab: "Leer",
      paper: "radial-gradient(120% 100% at 22% 0%, rgba(255,255,255,.7), transparent 52%), linear-gradient(160deg,#f6efdd 0%,#e9dcc0 58%,#d8c6a2 100%)" },
    grand: { cls: "grand", species: "tulip", width: 210, accent: "#c49a3f", seal: "#a8842f", tab: "Abrir carta",
      paper: "radial-gradient(120% 100% at 22% 0%, rgba(255,255,255,.85), transparent 52%), linear-gradient(160deg,#fffaf0 0%,#f7ecd6 58%,#ead8b5 100%)" }
  };

  /* ── Utilidades pequeñas ────────────────────────────────────────── */

  function hexRgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function darken(hex, f) {
    var c = hexRgb(hex);
    return "rgb(" + Math.round(c.r * (1 - f)) + "," + Math.round(c.g * (1 - f)) + "," + Math.round(c.b * (1 - f)) + ")";
  }

  function rgbaOf(hex, a) {
    var c = hexRgb(hex);
    return "rgba(" + c.r + "," + c.g + "," + c.b + "," + a + ")";
  }

  function rectsIn(host, exclude) {
    var base = host.getBoundingClientRect();
    var out = [];
    Array.prototype.forEach.call(
      host.querySelectorAll(".page-kicker, .page-title, .page-body, .photo-frame, .page-photo-frame, .player, .flower"),
      function (el) {
        if (el === exclude) return;
        var r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          out.push({ l: r.left - base.left, t: r.top - base.top, r: r.right - base.left, b: r.bottom - base.top });
        }
      }
    );
    return out;
  }

  function overlapArea(a, b) {
    var w = Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l));
    var h = Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
    return w * h;
  }

  /* Rectángulos que la carta no debe tapar (marcos de foto y bloques de
     texto), en coordenadas de viewport, igual que la flor. */
  function letterAvoidRects(host) {
    var out = [];
    Array.prototype.forEach.call(
      host.querySelectorAll(".page-photo-frame, .photo-frame, .page-kicker, .page-title, .page-body"),
      function (el) {
        var r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          out.push({ l: r.left, t: r.top, r: r.right, b: r.bottom });
        }
      }
    );
    return out;
  }

  /* Elige dónde abrir la ventana de la carta: abajo, arriba, izquierda o
     derecha de la flor según el espacio libre de la ventana. Puntúa cada
     candidata y penaliza los recortes fuera del viewport y el solape con
     la flor y con los rectángulos a evitar (marcos de foto, texto), así
     una flor en una esquina siempre busca la mejor dirección. */
  function placeLetter(fb, w, h, vw, vh, avoid) {
    var gap = 12, pad = 10;
    var cx = (fb.left + fb.right) / 2;
    var cy = (fb.top + fb.bottom) / 2;
    var best = null;
    function push(x, y) {
      var l = Math.max(pad, Math.min(vw - w - pad, x));
      var t = Math.max(pad, Math.min(vh - h - pad, y));
      var clip =
        Math.max(0, pad - x) + Math.max(0, x + w - (vw - pad)) +
        Math.max(0, pad - y) + Math.max(0, y + h - (vh - pad));
      var ov = overlapArea({ l: l, t: t, r: l + w, b: t + h },
        { l: fb.left, t: fb.top, r: fb.right, b: fb.bottom });
      var score = clip * 10 + ov * 4;
      if (avoid) {
        for (var i = 0; i < avoid.length; i += 1) {
          var a = avoid[i];
          var av = overlapArea({ l: l, t: t, r: l + w, b: t + h }, a);
          if (av > 0) score += av * 6 + 40;
        }
      }
      if (!best || score < best.score) best = { l: l, t: t, score: score };
    }
    push(cx - w / 2, fb.bottom + gap);   /* abajo (preferido: lee como diario) */
    push(cx - w / 2, fb.top - h - gap);  /* arriba */
    push(fb.right + gap, cy - h / 2);    /* derecha */
    push(fb.left - w - gap, cy - h / 2); /* izquierda */
    return best;
  }

  /* ── Partículas (object pool + un solo rAF) ─────────────────────── */

  var SHAPES = {
    petal: '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M10 19 C5 16 2 11 3 7 C4 3 7 1 10 1 C13 1 16 3 17 7 C18 11 15 16 10 19 Z"/></svg>',
    heart: '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M10 17 L3 10 C1 7.5 2.5 4 5.5 4 C7 4 9 5 10 7 C11 5 13 4 14.5 4 C17.5 4 19 7.5 17 10 Z"/></svg>',
    sparkle: '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M10 1 C11 6 14 9 19 10 C14 11 11 14 10 19 C9 14 6 11 1 10 C6 9 9 6 10 1 Z"/></svg>',
    dust: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="currentColor" opacity=".85"/></svg>',
    leaf: '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M10 2 C6 7 6 13 10 18 C14 13 14 7 10 2 Z" opacity=".9"/><path d="M10 3 C9 7 9 12 10 17" fill="none" stroke="rgba(255,255,255,.5)" stroke-width=".8"/></svg>',
    note: '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" d="M6.5 15.5 V4 L14 2.5 V13"/><ellipse cx="5" cy="15.5" rx="2.4" ry="1.7" fill="currentColor"/><ellipse cx="12.6" cy="13" rx="2.4" ry="1.7" fill="currentColor"/></svg>'
  };

  var FX = (function () {
    var pool = [];
    var active = [];
    var raf = null;
    var last = 0;
    var MAX_ACTIVE = 90;

    function acquire(host, shape) {
      var el = pool.pop();
      if (!el) {
        el = document.createElement("span");
        el.className = "fx";
      }
      el.className = "fx fx--" + shape;
      el.innerHTML = SHAPES[shape];
      el.style.opacity = "";
      host.appendChild(el);
      return el;
    }

    function release(p) {
      if (!p.el.parentNode) return;
      p.el.parentNode.removeChild(p.el);
      if (pool.length < 140) pool.push(p.el);
    }

    function tick(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      for (var i = active.length - 1; i >= 0; i -= 1) {
        var p = active[i];
        p.t += dt;
        if (p.t >= p.life) {
          active.splice(i, 1);
          release(p);
          continue;
        }
        var fade = 1 - p.t / p.life;
        p.vx += p.ax * dt;
        p.vy += p.ay * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.spin * dt;
        var s = p.size * (p.scaleUp ? 1 + 0.6 * (p.t / p.life) : 1);
        p.el.style.transform = "translate(" + (p.x - s / 2) + "px," + (p.y - s / 2) + "px) rotate(" + p.rot + "deg) scale(" + (s / p.size) + ")";
        p.el.style.opacity = (fade * p.opacity).toFixed(3);
      }
      if (active.length) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = null;
      }
    }

    function ensure() {
      if (raf === null) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    }

    /* host: contenedor (page-content). x/y: centro en coords del host. */
    function emit(host, x, y, opts) {
      if (active.length + (opts.count || 1) > MAX_ACTIVE) return;
      var colors = opts.colors || ["#fff7e0"];
      var shapes = opts.shapes || ["sparkle"];
      var count = opts.count || 1;
      for (var i = 0; i < count; i += 1) {
        var a = opts.angleMin != null
          ? opts.angleMin + Math.random() * (opts.angleMax - opts.angleMin)
          : Math.random() * Math.PI * 2;
        var sp = (opts.speedMin || 20) + Math.random() * ((opts.speedMax || 40) - (opts.speedMin || 20));
        var size = (opts.sizeMin || 5) + Math.random() * ((opts.sizeMax || 9) - (opts.sizeMin || 5));
        var shape = shapes[Math.floor(Math.random() * shapes.length)];
        var p = {
          el: acquire(host, shape),
          shape: shape,
          x: x,
          y: y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp + (opts.rise || 0),
          ax: 0,
          ay: opts.gravity || 22,
          rot: Math.random() * 360,
          spin: (opts.spinMin || -140) + Math.random() * ((opts.spinMax || 140) - (opts.spinMin || -140)),
          size: size,
          scaleUp: !!opts.scaleUp,
          opacity: opts.opacity != null ? opts.opacity : 0.55 + Math.random() * 0.4,
          life: (opts.lifeMin || 0.7) + Math.random() * ((opts.lifeMax || 1.3) - (opts.lifeMin || 0.7)),
          t: 0
        };
        p.el.style.color = colors[Math.floor(Math.random() * colors.length)];
        p.el.style.width = size + "px";
        p.el.style.height = size + "px";
        active.push(p);
      }
      ensure();
    }

    function releaseAll(host) {
      for (var i = active.length - 1; i >= 0; i -= 1) {
        var p = active[i];
        if (p.el.parentNode === host) {
          active.splice(i, 1);
          release(p);
        }
      }
    }

    return {
      emit: emit,
      releaseAll: releaseAll,
      poolSize: function () { return pool.length; },
      activeCount: function () { return active.length; }
    };
  })();

  /* ── Ornamentos (ramas, hojas, filigranas, flores prensadas) ──────
     Viven detrás de las flores (`z-index:1`), son decorativos y nunca
     capturan el puntero. Se integran con el papel de cada hoja. */

  var ORN_ID = 0;

  function sprigSVG(c1, c2) {
    return '<svg viewBox="0 0 60 60" aria-hidden="true">' +
      '<path d="M12 54 C 18 42 30 30 48 10" fill="none" stroke="' + c1 + '" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>' +
      '<path d="M20 40 C 30 40 36 36 40 30 C 32 29 26 31 20 40 Z" fill="' + c2 + '" opacity=".8"/>' +
      '<path d="M30 28 C 38 24 44 18 48 10 C 40 12 34 17 30 28 Z" fill="' + c1 + '" opacity=".75"/>' +
      '<circle cx="48" cy="10" r="3" fill="' + c2 + '" opacity=".6"/>' +
      '<circle cx="51" cy="12" r="3" fill="' + c2 + '" opacity=".6"/>' +
      '<circle cx="49" cy="8" r="3" fill="' + c2 + '" opacity=".6"/>' +
      '<circle cx="49.5" cy="10" r="1.1" fill="rgba(255,255,255,.6)"/>' +
      '</svg>';
  }

  function branchSVG(c1, c2) {
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<path d="M10 56 C 18 44 32 32 54 10" fill="none" stroke="' + c1 + '" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>' +
      '<path d="M16 46 C 26 46 32 42 36 35 C 28 35 21 38 16 46 Z" fill="' + c2 + '" opacity=".8"/>' +
      '<path d="M28 34 C 37 29 43 21 45 14 C 37 17 31 23 28 34 Z" fill="' + c1 + '" opacity=".8"/>' +
      '<path d="M40 22 C 48 21 54 16 57 10 C 49 12 43 16 40 22 Z" fill="' + c2 + '" opacity=".7"/>' +
      '<path d="M10 56 C 14 48 24 38 40 26" fill="none" stroke="' + c1 + '" stroke-width="1" opacity=".5"/>' +
      '</svg>';
  }

  function filigreeSVG(accent) {
    return '<svg viewBox="0 0 56 56" aria-hidden="true">' +
      '<path d="M6 50 C 14 44 22 36 28 24 C 33 14 36 10 42 6" fill="none" stroke="' + accent + '" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>' +
      '<path d="M28 24 C 22 22 16 22 12 24" fill="none" stroke="' + accent + '" stroke-width=".9" opacity=".45"/>' +
      '<path d="M28 24 C 30 18 30 13 28 9" fill="none" stroke="' + accent + '" stroke-width=".9" opacity=".45"/>' +
      '<circle cx="42" cy="6" r="2.6" fill="' + accent + '" opacity=".55"/>' +
      '<circle cx="6" cy="50" r="2" fill="' + accent + '" opacity=".4"/>' +
      '</svg>';
  }

  function blossomSVG(pal) {
    return '<svg viewBox="0 0 26 26" aria-hidden="true">' +
      '<g fill="' + pal.petal + '" opacity=".85">' +
      '<ellipse cx="13" cy="9" rx="3.4" ry="6"/><ellipse cx="13" cy="9" rx="3.4" ry="6" transform="rotate(72 13 13)"/>' +
      '<ellipse cx="13" cy="9" rx="3.4" ry="6" transform="rotate(144 13 13)"/>' +
      '<ellipse cx="13" cy="9" rx="3.4" ry="6" transform="rotate(216 13 13)"/>' +
      '<ellipse cx="13" cy="9" rx="3.4" ry="6" transform="rotate(288 13 13)"/>' +
      '</g>' +
      '<circle cx="13" cy="13" r="3.2" fill="' + pal.core + '" opacity=".9"/>' +
      '</svg>';
  }

  /* Hoja prensada suelta (escenas) */
  function leafSVG(c1, c2) {
    return '<svg viewBox="0 0 40 40" aria-hidden="true">' +
      '<path d="M20 2 C 31 6 37 19 34 30 C 31 37 9 37 6 29 C 3 20 9 6 20 2 Z" fill="' + c2 + '" opacity=".9"/>' +
      '<path d="M20 3 C 19 15 18 28 16 36" fill="none" stroke="' + c1 + '" stroke-width="1.2" opacity=".7"/>' +
      '<path d="M20 4 C 15 10 12 16 11 23" fill="none" stroke="' + c1 + '" stroke-width=".7" opacity=".5"/>' +
      '</svg>';
  }

  /* Pétalo suelto caído (escenas) */
  function loosePetalSVG(type, pal) {
    var P = PATHS[type];
    return '<svg viewBox="0 0 40 40" aria-hidden="true">' +
      '<path d="' + P.d + '" fill="' + pal.petal + '" opacity=".85"/>' +
      '<path d="' + P.v + '" fill="none" stroke="rgba(120,40,60,.15)" stroke-width="1"/>' +
      '</svg>';
  }

  function ornEl(type, page, pal, greens) {
    var w, h, svg;
    if (type === "sprig") { w = 42; h = 42; svg = sprigSVG(greens[0], greens[1]); }
    else if (type === "branch") { w = 50; h = 50; svg = branchSVG(greens[0], greens[1]); }
    else if (type === "filigree") { w = 40; h = 40; svg = filigreeSVG(pal.petal); }
    else if (type === "blossom") { w = 20; h = 20; svg = blossomSVG(pal); }
    else return null;
    var el = document.createElement("span");
    el.className = "orn orn--" + type;
    el.style.width = w + "px";
    el.style.height = h + "px";
    el.innerHTML = svg;
    return el;
  }

  /* Posición de un ornamento según el punto de anclaje de la hoja */
  function ornAt(el, at, w, h) {
    if (at === "TL") { el.style.left = "5px"; el.style.top = "5px"; }
    else if (at === "TR") { el.style.left = "calc(100% - " + (w + 5) + "px)"; el.style.top = "5px"; }
    else if (at === "BL") { el.style.left = "5px"; el.style.top = "calc(100% - " + (h + 5) + "px)"; }
    else if (at === "BR") { el.style.left = "calc(100% - " + (w + 5) + "px)"; el.style.top = "calc(100% - " + (h + 5) + "px)"; }
    else if (at === "TC") { el.style.left = "calc(50% - " + Math.round(w / 2) + "px)"; el.style.top = "5px"; }
    else if (at === "BC") { el.style.left = "calc(50% - " + Math.round(w / 2) + "px)"; el.style.top = "calc(100% - " + (h + 5) + "px)"; }
    else if (at === "L") { el.style.left = "5px"; el.style.top = "calc(50% - " + Math.round(h / 2) + "px)"; }
    else if (at === "R") { el.style.left = "calc(100% - " + (w + 5) + "px)"; el.style.top = "calc(50% - " + Math.round(h / 2) + "px)"; }
  }

  /* ── Punto sobre una curva cuadrática (para hojas sobre la rama) ── */

  function quadPoint(p0, p1, p2, t) {
    var u = 1 - t;
    return [
      u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
      u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]
    ];
  }

  function quadTangent(p0, p1, p2, t) {
    return Math.atan2(
      2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]),
      2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0])
    ) * 180 / Math.PI;
  }

  function leafShape(x, y, rot, s, greens) {
    return '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + rot.toFixed(1) + ') scale(' + s + ')">' +
      '<path d="M0 0 C 10 -5 20 -6 26 0 C 20 6 10 5 0 0 Z" fill="' + greens[1] + '" opacity=".8"/>' +
      '<path d="M0 0 C 9 -2 18 -3 25 0" fill="none" stroke="' + greens[0] + '" stroke-width=".9" opacity=".6"/>' +
      '</g>';
  }

  /* Rama principal de una escena: trazo suave desde un borde/corner que
     pasa por las flores, con hojas en los tramos. */
  function sceneBranchSVG(scene, W, H) {
    var sp = scene.species;
    var greens = GREEN[sp] || GREEN.tulip;
    var flowers = scene.flowers || [];
    var pts = flowers.map(function (f) { return [(f.x / 100) * W, (f.y / 100) * H]; });
    pts.sort(function (a, b) { return (a[0] + a[1]) - (b[0] + b[1]); });
    var anchor = [-5, -5];
    var all = [anchor].concat(pts);
    var path = "M" + all[0][0].toFixed(1) + " " + all[0][1].toFixed(1);
    for (var i = 0; i < all.length - 1; i += 1) {
      var p0 = all[i];
      var p1 = all[i + 1];
      var mx = (p0[0] + p1[0]) / 2;
      var my = (p0[1] + p1[1]) / 2;
      path += " Q" + p0[0].toFixed(1) + " " + p0[1].toFixed(1) + " " + mx.toFixed(1) + " " + my.toFixed(1);
    }
    path += " L" + all[all.length - 1][0].toFixed(1) + " " + all[all.length - 1][1].toFixed(1);
    var leaves = "";
    for (var j = 0; j < all.length - 1; j += 1) {
      var a0 = all[j];
      var a1 = all[j + 1];
      var lmx = (a0[0] + a1[0]) / 2;
      var lmy = (a0[1] + a1[1]) / 2;
      var ang = Math.atan2(a1[1] - a0[1], a1[0] - a0[0]) * 180 / Math.PI;
      leaves += leafShape(lmx, lmy, ang + 60, 0.9, greens);
      leaves += leafShape(lmx, lmy, ang - 60, 0.8, greens);
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="' + path + '" fill="none" stroke="' + greens[0] + '" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>' +
      '<path d="' + path + '" fill="none" stroke="' + greens[1] + '" stroke-width="1.1" stroke-linecap="round" opacity=".6"/>' +
      leaves +
      '</svg>';
  }

  /* Rama vertical con arco (para abrazar el marco de la foto) */
  function branchBetweenSVG(p0, p2, greens, bow, W, H) {
    var dx = p2[0] - p0[0];
    var dy = p2[1] - p0[1];
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var mx = (p0[0] + p2[0]) / 2;
    var my = (p0[1] + p2[1]) / 2;
    var cx = mx - (dy / len) * bow;
    var cy = my + (dx / len) * bow;
    var c = [cx, cy];
    var d = "M" + p0[0].toFixed(1) + " " + p0[1].toFixed(1) +
      " Q" + c[0].toFixed(1) + " " + c[1].toFixed(1) + " " + p2[0].toFixed(1) + " " + p2[1].toFixed(1);
    var leaves = "";
    for (var t = 0.22; t <= 0.78; t += 0.22) {
      var pt = quadPoint(p0, c, p2, t);
      var ang = quadTangent(p0, c, p2, t);
      leaves += leafShape(pt[0], pt[1], ang + 70, 0.9, greens);
      leaves += leafShape(pt[0], pt[1], ang - 70, 0.9, greens);
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="' + d + '" fill="none" stroke="' + greens[0] + '" stroke-width="2.4" stroke-linecap="round" opacity=".65"/>' +
      '<path d="' + d + '" fill="none" stroke="' + greens[1] + '" stroke-width="1" stroke-linecap="round" opacity=".55"/>' +
      leaves +
      '</svg>';
  }

  /* La fotografía abrazada por la naturaleza: ramas laterales, hojas,
     flores prensadas en las esquinas del marco y pétalos sueltos. */
  function renderAlbum(host, scene, scale) {
    var frame = host.querySelector(".page-photo-frame");
    if (!frame) return;
    var sp = scene.species;
    var pal = PALETTES[sp][0];
    var greens = GREEN[sp];
    var hb = host.getBoundingClientRect();
    var fb = frame.getBoundingClientRect();
    var L = fb.left - hb.left;
    var T = fb.top - hb.top;
    var R = fb.right - hb.left;
    var B = fb.bottom - hb.top;
    var W = hb.width || 260;
    var H = hb.height || 340;

    var leftBranch = document.createElement("span");
    leftBranch.className = "orn scene__branch";
    leftBranch.innerHTML = branchBetweenSVG([L + 3, T - 10], [L + 5, B + 10], greens, 8, W, H);
    host.appendChild(leftBranch);

    var rightBranch = document.createElement("span");
    rightBranch.className = "orn scene__branch";
    rightBranch.innerHTML = branchBetweenSVG([R - 3, T - 10], [R - 5, B + 10], greens, -8, W, H);
    host.appendChild(rightBranch);

    var pts = [
      { x: L - 6, y: T - 6, rot: 35, s: 0.85 },
      { x: R + 2, y: T - 4, rot: -40, s: 0.8 },
      { x: L - 4, y: B + 2, rot: -25, s: 0.9 },
      { x: R + 2, y: B + 2, rot: 30, s: 0.85 },
      { x: (L + R) / 2 - 3, y: B + 6, rot: 10, s: 0.7 }
    ];
    pts.forEach(function (pt) {
      var el = ornEl("blossom", scene, pal, greens);
      if (!el) return;
      el.style.left = pt.x + "px";
      el.style.top = pt.y + "px";
      el.style.transform = "rotate(" + pt.rot + "deg) scale(" + (pt.s * scale) + ")";
      host.appendChild(el);
    });

    var sprigEl = ornEl("sprig", scene, pal, greens);
    if (sprigEl) {
      sprigEl.style.left = (R - 30) + "px";
      sprigEl.style.top = (T + 10) + "px";
      sprigEl.style.transform = "rotate(140deg) scale(" + (0.6 * scale) + ")";
      host.appendChild(sprigEl);
    }

    var petals = [
      { x: L + 18, y: B + 10, size: 14, rot: 15 },
      { x: R - 18, y: B + 8, size: 12, rot: -25 },
      { x: (L + R) / 2 - 30, y: T - 14, size: 12, rot: 50 }
    ];
    petals.forEach(function (pt) {
      var el = document.createElement("span");
      el.className = "orn scene__petal";
      el.style.width = pt.size + "px";
      el.style.height = pt.size + "px";
      el.style.left = pt.x + "px";
      el.style.top = pt.y + "px";
      el.style.setProperty("--rot", pt.rot + "deg");
      el.innerHTML = loosePetalSVG(sp, pal);
      host.appendChild(el);
    });
  }

  /* ── Vida del libro abierto ───────────────────────────────────────
     Un solo rAF: emite partículas ocasionales y muy suaves según el
     estado de ánimo de cada hoja, hace caer algún pétalo de vez en
     cuando y deja que el tulipán de la canción reaccione a la música.
     El movimiento continuo vive en CSS (solo transform/opacity). */

  var LIFE = (function () {
    var raf = null;
    var last = 0;
    var open = false;
    var flowers = [];
    var ambientAcc = 0;

    function register(f) { flowers.push(f); }

    function visible(f) {
      return f.host.getBoundingClientRect().width > 1;
    }

    function idleSparkle(f, delta) {
      var d = f.spec.design;
      if (!d.life.sparkle || d.life.sparkle <= 0) return;
      if (REDUCED && REDUCED.matches) return;
      f._acc = (f._acc || Math.random() * d.life.sparkle) + delta;
      if (f._acc < d.life.sparkle) return;
      f._acc = 0;
      var c = f.box();
      var mood = MOODS[d.mood];
      FX.emit(f.host, (c.l + c.r) / 2, (c.t + c.b) / 2, {
        count: 1,
        shapes: ["sparkle", "dust"],
        colors: mood.sparkleColors,
        speedMin: 4, speedMax: 13,
        sizeMin: 2, sizeMax: 5,
        spinMin: -30, spinMax: 30,
        gravity: 0, rise: -12,
        lifeMin: 1.1, lifeMax: 2.2
      });
    }

    /* Pétalo que cae despacio cada varios segundos (vida casi imperceptible) */
    function ambientPetal(f, delta) {
      if (REDUCED && REDUCED.matches) return;
      if (f.spec.design.mood === "song") return;
      ambientAcc += delta;
      if (ambientAcc < 5) return;
      ambientAcc = 0;
      var c = f.box();
      var mood = MOODS[f.spec.design.mood];
      FX.emit(f.host, (c.l + c.r) / 2, (c.t + c.b) / 2, {
        count: 1,
        shapes: ["petal", "dust"],
        colors: mood.sparkleColors,
        angleMin: 0.9, angleMax: 2.4,
        speedMin: 8, speedMax: 24,
        sizeMin: 3, sizeMax: 7,
        spinMin: -60, spinMax: 60,
        gravity: 16,
        opacity: 0.35,
        lifeMin: 1.3, lifeMax: 2.6
      });
    }

    function songPulse(f, delta) {
      f._pulse = (f._pulse || 0) + delta;
      if (f._pulse < 1.25) return;
      f._pulse = 0;
      var c = f.box();
      var mood = MOODS.song;
      FX.emit(f.host, (c.l + c.r) / 2, (c.t + c.b) / 2, {
        count: 2,
        shapes: ["note", "sparkle"],
        colors: mood.sparkleColors,
        speedMin: 6, speedMax: 22,
        sizeMin: 3, sizeMax: 6,
        spinMin: -40, spinMax: 40,
        gravity: 0, rise: -22,
        lifeMin: 0.9, lifeMax: 1.6
      });
    }

    function tick(now) {
      var delta = Math.min(0.1, (now - last) / 1000);
      last = now;
      var playing = document.querySelector(".page-music.is-playing");
      for (var i = 0; i < flowers.length; i += 1) {
        var f = flowers[i];
        if (!open) continue;
        if (!visible(f)) continue;
        if (playing && f.spec.design.mood === "song") {
          songPulse(f, delta);
          continue;
        }
        idleSparkle(f, delta);
        ambientPetal(f, delta);
      }
      raf = requestAnimationFrame(tick);
    }

    function start() {
      if (raf === null) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    }
    return {
      register: register,
      start: start,
      setOpen: function (v) { open = v; }
    };
  })();

  /* ── Carta (componente compartido, única por página) ────────────── */

  var Letter = (function () {
    var el = null;
    var backdrop = null;
    var open = false;
    var timer = null;   /* máquina de escribir */
    var tl = null;      /* timeline de despliegue */
    var ct = null;      /* tween de repliegue */
    var current = null; /* flor que abrió la carta */
    var near = [];      /* flores vecinas encendidas */
    var finale = null;  /* overlay del final del libro */

    /* La carta es una ventana fija sobre el libro (nunca recortada por la
       hoja), con un telón de desenfoque muy ligero detrás. Un solo par de
       elementos se recicla en cada apertura. */
    function ensure() {
      if (el) return el;
      backdrop = document.createElement("div");
      backdrop.className = "book-letter__backdrop";
      backdrop.setAttribute("aria-hidden", "true");
      el = document.createElement("div");
      el.className = "book-letter";
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-label", "Carta secreta");
      el.innerHTML =
        '<span class="book-letter__corner book-letter__corner--tl"></span>' +
        '<span class="book-letter__corner book-letter__corner--tr"></span>' +
        '<span class="book-letter__corner book-letter__corner--bl"></span>' +
        '<span class="book-letter__corner book-letter__corner--br"></span>' +
        '<button type="button" class="book-letter__close" aria-label="Cerrar carta"></button>' +
        '<div class="book-letter__head">' +
          '<span class="book-letter__flower"></span>' +
          '<span class="book-letter__tag"></span>' +
        '</div>' +
        '<span class="book-letter__line"></span>' +
        '<p class="book-letter__message">' +
          '<span class="book-letter__text"></span>' +
          '<span class="book-letter__caret" aria-hidden="true"></span>' +
        '</p>' +
        '<div class="book-letter__foot">' +
          '<span class="book-letter__signature"></span>' +
          '<span class="book-letter__date"></span>' +
        '</div>' +
        '<span class="book-letter__seal"></span>' +
        '<span class="book-letter__sprig"></span>' +
        '<span class="book-letter__drawn"></span>' +
        '<span class="book-letter__ribbon"></span>' +
        '<span class="book-letter__petals"></span>';
      el.querySelector(".book-letter__close").addEventListener("click", function (ev) {
        ev.stopPropagation();
        closeNow();
      });
      return el;
    }

    function miniFlower(type, pal, variant) {
      var n = 6;
      var petals = "";
      var leaves = variant === "grand" || variant === "keepsake"
        ? '<path d="M20 4 C 14 8 12 13 13 17 C 17 12 19 8 20 4 Z" fill="#8a9a68" opacity=".5" transform="translate(-6 2) rotate(-30 20 14)"/>' +
          '<path d="M20 4 C 26 8 28 13 27 17 C 23 12 21 8 20 4 Z" fill="#7d9671" opacity=".5" transform="translate(6 2) rotate(30 20 14)"/>'
        : "";
      for (var i = 0; i < n; i += 1) {
        petals += '<path d="' + PATHS[type].d + '" fill="currentColor" opacity=".92" transform="rotate(' + (i * (360 / n)) + ' 20 20)"/>';
      }
      var w = variant === "grand" ? 34 : (variant === "delicate" ? 26 : 30);
      return '<svg viewBox="0 0 40 40" width="' + w + '" height="' + w + '" aria-hidden="true" style="color:' + pal.petal + '">' +
        leaves +
        '<g transform="translate(20 14)">' + petals + '</g>' +
        '<circle cx="20" cy="20" r="6.5" fill="' + pal.core + '"/>' +
        '<circle cx="20" cy="20" r="3" fill="#fff6dd" opacity=".85"/>' +
      '</svg>';
    }

    /* Pétalos sueltos de cerezo que flotan dentro de la carta delicada */
    function petalsHTML(pal) {
      var p = loosePetalSVG("sakura", pal);
      return '<span class="book-letter__petal" style="left:6%;top:30%">' + p + '</span>' +
        '<span class="book-letter__petal" style="left:72%;top:16%;animation-delay:1.2s">' + p + '</span>' +
        '<span class="book-letter__petal" style="left:62%;top:84%;animation-delay:2.1s">' + p + '</span>';
    }

    function lightNear(host, flower) {
      near.forEach(function (f) { f.classList.remove("is-near"); });
      near = [];
      var others = host.querySelectorAll(".flower");
      for (var i = 0; i < others.length; i += 1) {
        if (others[i] !== flower) {
          others[i].classList.add("is-near");
          near.push(others[i]);
        }
      }
    }

    /* La carta nace doblada bajo la flor y se despliega como un diario:
       crece desde la flor hacia el espacio libre de la hoja. */
    function openWith(flower) {
      var spec = flower.spec;
      var host = flower.host;
      var ld = LETTER_DESIGNS[spec.letter.variant] || LETTER_DESIGNS.delicate;
      if (open) closeNow(true);
      if (ct) { ct.kill(); ct = null; }
      ensure();
      open = true;
      current = flower;

      el.className = "book-letter book-letter--" + ld.cls;
      el.style.setProperty("--letter-accent", ld.accent);
      el.style.setProperty("--letter-seal", ld.seal);
      el.style.background = ld.paper;
      el.style.color = spec.pal.petal;

      var greens = GREEN[spec.type] || GREEN.tulip;
      el.querySelector(".book-letter__flower").innerHTML = miniFlower(spec.type, spec.pal, spec.letter.variant);
      el.querySelector(".book-letter__sprig").innerHTML = sprigSVG(greens[0], greens[1]);
      el.querySelector(".book-letter__sprig").style.color = greens[0];
      el.querySelector(".book-letter__ribbon").innerHTML = "";
      el.querySelector(".book-letter__drawn").innerHTML = blossomSVG(spec.pal);
      el.querySelector(".book-letter__petals").innerHTML = spec.type === "sakura" ? petalsHTML(spec.pal) : "";
      el.querySelector(".book-letter__tag").textContent = PAGE_TAGS[spec.pageIdx] || "";
      el.querySelector(".book-letter__text").textContent = "";
      el.querySelector(".book-letter__signature").textContent = "— " + spec.sig;
      el.querySelector(".book-letter__date").textContent = spec.date;
      el.querySelector(".book-letter__seal").style.background =
        "radial-gradient(circle at 34% 30%, " + ld.seal + " 0%, " + darken(ld.seal, 0.35) + " 62%, " + darken(ld.seal, 0.5) + " 100%)";

      el.classList.add("is-open");
      lightNear(host, flower);

      /* La carta es una ventana fija sobre el libro. Se posiciona sola en
         el hueco libre (abajo/arriba/izquierda/derecha de la flor), nunca
         se sale de la ventana y no tapa por completo a su flor. */
      document.body.appendChild(backdrop);
      document.body.appendChild(el);
      var vw = window.innerWidth;
      var vh = window.innerHeight;
      var fb = flower.getBoundingClientRect();
      var lw = Math.min(ld.width || 196, vw - 24);
      var margin = 16; /* aire para sello, cinta, ramita y botón */
      el.style.width = lw + "px";
      /* Se mide con el mensaje completo para reservar la altura final: la
         máquina de escribir solo revela texto, nunca redimensiona la carta. */
      var full = flower.spec.msg || "";
      var textEl = el.querySelector(".book-letter__text");
      textEl.textContent = full;
      var lh = el.offsetHeight + margin;
      textEl.textContent = "";
      var place = placeLetter(fb, lw + margin, lh, vw, vh, letterAvoidRects(host));
      el.style.left = place.l + "px";
      el.style.top = place.t + "px";
      /* Origen bajo la carta: al plegarse/desplegarse lo hace desde la
         flor, como un papel que se levanta y se asienta sobre el libro. */
      el.style.transformOrigin = "50% 100%";

      /* Desplazamiento de la flor a la posición final: la carta nace como
         una pestaña en la flor y se desliza creciendo hasta su hueco. */
      var fcx = (fb.left + fb.right) / 2;
      var fcy = (fb.top + fb.bottom) / 2;
      var ccx = place.l + lw / 2;
      var ccy = place.t + (lh - margin) / 2;
      el._dx = fcx - ccx;
      el._dy = fcy - ccy;

      /* El texto deja de estar fundido por un cierre anterior */
      var msgEl = el.querySelector(".book-letter__message");
      msgEl.style.opacity = "1";

      backdrop.classList.add("is-on");

      if (GS && !(REDUCED && REDUCED.matches)) {
        if (tl) tl.kill();
        tl = GS.timeline();
        /* Una sola coreografía: la carta emerge como un pliegue desde la
           flor, se despega, viaja a su hueco desplegándose con ligera
           profundidad y se asienta; recién entonces aparece el texto. */
        tl.fromTo(el,
          { x: el._dx, y: el._dy, scaleX: 0.5, scaleY: 0.08, opacity: 0, rotateZ: -3, rotateX: 14 },
          { x: el._dx, y: el._dy, scaleX: 0.5, scaleY: 1, opacity: 1, rotateZ: -3, rotateX: 8,
            duration: 0.16, ease: "power2.out", transformPerspective: 600 })
          .to(el,
            { x: el._dx * 0.7, y: el._dy * 0.7, scaleX: 0.7, scaleY: 1,
              rotateZ: -2, rotateX: 5, duration: 0.22, ease: "power1.out" })
          .to(el,
            { x: 0, y: 0, scaleX: 1, scaleY: 1, rotateZ: 0, rotateX: 0,
              duration: 0.4, ease: "back.out(1.2)", transformPerspective: 600 })
          .call(function () { typeStart(flower); }, null, "+=0.12");
      } else {
        el.style.transform = "none";
        el.style.opacity = "1";
        typeStart(flower);
      }

      if (AM) AM.play("letterOpen");
      if (spec.pageIdx === 9) finaleOn(); /* la última carta del libro */
    }

    /* La frase se escribe despacio, con un caret que parpadea */
    function typeStart(flower) {
      var textEl = el.querySelector(".book-letter__text");
      var caret = el.querySelector(".book-letter__caret");
      var full = flower.spec.msg;
      if (REDUCED && REDUCED.matches) {
        textEl.textContent = full;
        return;
      }
      caret.style.animation = "";
      var i = 0;
      timer = setInterval(function () {
        i += 1;
        textEl.textContent = full.slice(0, i);
        if (i >= full.length) stopTyping();
      }, 30);
    }

    function stopTyping() {
      if (timer) { clearInterval(timer); timer = null; }
      var caret = el && el.querySelector(".book-letter__caret");
      if (caret) caret.style.animation = "none";
    }

    function closeNow(silent) {
      if (!open) return;
      open = false;
      stopTyping();
      if (tl) { tl.kill(); tl = null; }
      near.forEach(function (f) { f.classList.remove("is-near"); });
      near = [];
      el.classList.remove("is-open");
      if (backdrop) backdrop.classList.remove("is-on");
      if (AM && !silent) AM.play("letterClose");
      var from = current;
      if (finale) finaleOff();
      /* El repliegue silencioso (cambiar de flor o girar la hoja) es
         instantáneo: no convive con la apertura de la siguiente carta. */
      if (silent || (REDUCED && REDUCED.matches)) {
        if (from) { from.close(); current = null; }
        removeEl();
      } else if (GS) {
        var msgEl = el.querySelector(".book-letter__message");
        ct = GS.timeline();
        /* Cierre en una sola coreografía, un poco más rápida que la
           apertura: el texto se apaga, la carta se repliega y regresa
           hacia la flor, que recupera su estado al llegar. */
        ct.to(msgEl, { opacity: 0, duration: 0.14, ease: "power1.in" }, 0)
          .to(el, {
            x: el._dx || 0, y: el._dy || 0,
            scaleX: 0.7, scaleY: 0.55, rotateZ: 2,
            duration: 0.2, ease: "power1.in"
          }, "-=0.06")
          .to(el, {
            scaleX: 0.5, scaleY: 0.08, rotateZ: -2, opacity: 0,
            duration: 0.18, ease: "power2.in"
          }, "-=0.08")
          .call(function () {
            ct = null;
            if (from) { from.close(); current = null; }
            if (!open) removeEl();
          });
      } else {
        if (from) { from.close(); current = null; }
        removeEl();
      }
    }

    function removeEl() {
      if (el && el.parentNode) el.parentNode.removeChild(el);
      if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    }

    function isOpen() {
      return open;
    }

    /* ── Final del libro: al abrir la última carta (página 10) caen
       pétalos sobre toda la pantalla y aparece la frase de cierre. ── */
    function finaleOn() {
      if (finale) return;
      var ov = document.createElement("div");
      ov.className = "book-finale";
      ov.innerHTML =
        '<div class="book-finale__line">' +
          '<span>Lo más bonito de esta historia…</span>' +
          '<em>es que aún continúa.❤️</em>' +
        '</div>';
      document.body.appendChild(ov);
      finale = {
        ov: ov,
        timer: setInterval(function () {
          if (!finale) return;
          var m = MOODS.finale;
          FX.emit(ov, Math.random() * window.innerWidth, -12, {
            count: 2,
            shapes: ["petal", "sparkle", "dust"],
            colors: m.bloom.colors,
            speedMin: 6, speedMax: 18,
            sizeMin: 5, sizeMax: 11,
            spinMin: -90, spinMax: 90,
            gravity: 8,
            opacity: 0.55,
            lifeMin: 3.5, lifeMax: 6.5
          });
        }, 320)
      };
      setTimeout(function () {
        if (finale) ov.querySelector(".book-finale__line").classList.add("is-on");
      }, 900);
    }

    function finaleOff() {
      if (!finale) return;
      clearInterval(finale.timer);
      var ov = finale.ov;
      finale = null;
      FX.releaseAll(ov);
      ov.classList.add("is-out");
      setTimeout(function () {
        if (ov.parentNode) ov.parentNode.removeChild(ov);
      }, 1400);
    }

    return { openWith: openWith, closeNow: closeNow, isOpen: isOpen };
  })();

  /* ── Flor: componente vivo ──────────────────────────────────────── */

  /* Pétalo ilustrado: gradiente de luz→base, sombra en la base, nervadura
     central y brillo. El id del gradiente es único por pétalo para que cada
     flor conserve su paleta aunque haya muchas flores en el documento. */
  function petalSVG(type, pal, uid) {
    var P = PATHS[type];
    var gid = "pg" + uid;
    return '<svg viewBox="0 0 40 40" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="' + gid + '" x1=".5" y1="0" x2=".5" y2="1">' +
      '<stop offset="0" stop-color="' + pal.petalLight + '"/>' +
      '<stop offset="1" stop-color="' + pal.petal + '"/>' +
      '</linearGradient></defs>' +
      '<path d="' + P.d + '" fill="url(#' + gid + ')"/>' +
      '<path d="' + P.s + '" fill="rgba(120,40,60,.10)"/>' +
      '<path d="' + P.v + '" fill="none" stroke="rgba(120,40,60,.18)" stroke-width="1.1"/>' +
      '<path d="' + P.g + '" fill="rgba(255,255,255,.30)"/>' +
      '</svg>';
  }

  var FLOWER_ID = 0;

  function makeFlower(pageIdx, face, host, cfg, counter) {
    var d = SCENES[pageIdx];
    var isBack = face === "back";
    var type = d.species;
    var scene = d[face];
    var idx = pageIdx * 4 + (isBack ? 2 : 0) + counter;
    var pal = PALETTES[type][(pageIdx + (isBack ? 2 : 0) + counter) % PALETTES[type].length];
    var size = cfg.size;
    var id = FLOWER_ID++;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "flower flower--" + d.mood;
    btn.setAttribute("aria-label", "Flor del libro");
    btn.setAttribute("data-page", String(pageIdx + 1));
    btn._altarFlower = !isBack && scene.altar === true;

    var life = TYPES[type].life;
    var lm = d.life;
    var pageJit = 0.9 + (((pageIdx * 37) % 13) / 60);
    var breathDur = life.breathDur * lm.breathM * pageJit;
    var breathAmp = 1 + life.breathAmp * lm.breathM;
    var swayDur = life.swayDur * (1 + ((idx % 3) - 1) * 0.15);
    var swayAmp = life.swayAmp * lm.swayM;
    var flutterDur = life.flutterDur * (0.9 + (idx % 3) * 0.2);
    var flutterAmp = Math.max(0.4, life.flutterAmp * lm.flutterM) / 140;
    var glowAmp = Math.min(0.95, life.glowAmp * lm.glowM * (0.85 + ((pageIdx * 17) % 21) / 100));

    /* Flotación ambiental: duración, retraso y amplitud propias por flor
       (brisa ligeramente desfasada entre flores, nunca sincronizada).
       `--float-delay` negativo arranca cada flor a mitad de ciclo, así
       el desfase es inmediato y armónico. */
    var floatDur = life.swayDur * (0.95 + ((idx * 13) % 9) / 100);
    var floatAmp = (2.6 + ((idx * 7) % 10) / 10);
    var floatDelay = -((idx * 29) % 200) / 20;

    btn.style.width = size + "px";
    btn.style.height = size + "px";
    btn.style.left = cfg.x + "%";
    btn.style.top = cfg.y + "%";
    btn._baseTilt = cfg.tilt || 0;

    btn.style.setProperty("--breath-dur", breathDur.toFixed(1) + "s");
    btn.style.setProperty("--breath-amp", breathAmp.toFixed(3));
    btn.style.setProperty("--sway-dur", swayDur.toFixed(1) + "s");
    btn.style.setProperty("--sway", swayAmp.toFixed(2) + "deg");
    btn.style.setProperty("--flutter-dur", flutterDur.toFixed(1) + "s");
    btn.style.setProperty("--flutter-amp", flutterAmp.toFixed(3));
    btn.style.setProperty("--glow-dur", (breathDur * 1.6).toFixed(1) + "s");
    btn.style.setProperty("--glow-op", glowAmp.toFixed(2));
    btn.style.setProperty("--breath", breathDur.toFixed(1) + "s");
    btn.style.setProperty("--tilt", btn._baseTilt + "deg");
    btn.style.setProperty("--float-dur", floatDur.toFixed(1) + "s");
    btn.style.setProperty("--float-amp", floatAmp.toFixed(2) + "px");
    btn.style.setProperty("--float-delay", floatDelay.toFixed(2) + "s");

    /* Capa de brisa: envuelve el balanceo. La flotación vertical vive
       aquí (`.flower__float`), separada del sway para no pisarlo. */
    var float = document.createElement("span");
    float.className = "flower__float";

    /* Cuerpo de la flor: balanceo + respiración en `.flower__motion` */
    var motion = document.createElement("span");
    motion.className = "flower__motion";

    var petals = document.createElement("span");
    petals.className = "flower__petals";
    petals.style.setProperty("--petal-shade", darken(pal.petal, 0.28));

    var pi = 0;
    var rings = TYPES[type].rings;
    for (var ri = 0; ri < rings.length; ri += 1) {
      var ring = rings[ri];
      var offset = (ri % 2) * (360 / (ring.n * 2));
      for (var k = 0; k < ring.n; k += 1, pi += 1) {
        var ang = (360 / ring.n) * k + offset;
        var jit = (((idx + pi) % 3) - 1) * 0.05;
        var dist = size * ring.r * (1 + jit);
        var pw = size * 0.52 * ring.s;
        var ph = size * 0.68 * ring.s;
        var petal = document.createElement("span");
        petal.className = "flower__petal";
        petal.style.width = pw + "px";
        petal.style.height = ph + "px";
        petal.style.marginLeft = (-pw / 2) + "px";
        petal.style.marginTop = (-ph / 2) + "px";
        petal.style.transform = "rotate(" + ang + "deg) translateY(-" + dist + "px)";
        petal.style.color = pal.petal;
        petal.style.setProperty("--i", pi);
        petal.style.setProperty("--drift", (life.swayAmp * 0.6 * (0.6 + ((pi * 37) % 10) / 10)).toFixed(2) + "deg");
        petal.style.setProperty("--drift-dur", (5 + ((pi * 13) % 40) / 10) + "s");
        petal.innerHTML = petalSVG(type, pal, id + "-" + pi);
        petals.appendChild(petal);
      }
    }

    var core = document.createElement("span");
    core.className = "flower__core";
    var c = TYPES[type].core;
    var coreSize = Math.round(size * c.size);
    core.style.width = coreSize + "px";
    core.style.height = coreSize + "px";
    core.style.marginLeft = (-coreSize / 2) + "px";
    core.style.marginTop = (-coreSize / 2) + "px";
    core.style.setProperty("--c", pal.core);
    core.style.setProperty("--c2", darken(pal.core, 0.35));
    core.style.setProperty("--c3", darken(pal.core, 0.55));
    core.style.setProperty("--dot", c.dot);
    core.style.setProperty("--dots", c.dots);
    core.style.setProperty("--core-size", coreSize + "px");

    var glow = document.createElement("span");
    glow.className = "flower__glow";
    glow.style.setProperty("--glow", rgbaOf(pal.petal, 0.55));

    var flash = document.createElement("span");
    flash.className = "flower__flash";

    motion.appendChild(petals);
    motion.appendChild(core);
    motion.appendChild(glow);
    motion.appendChild(flash);
    float.appendChild(motion);
    btn.appendChild(float);

    /* Cada flor consulta su carta por ubicación (page:face:flower).
       Las flores sin carta asignada son decorativas: no abren nada. */
    var card = CARD_MAP[pageIdx + ":" + face + ":" + counter] || null;

    /* Pestaña integrada bajo la flor: anuncia la carta sin ser un popup.
       El click lo gestiona la propia flor (la pestaña es decorativa).
       Solo las flores con carta asignada llevan pestaña "Leer/Abrir". */
    if (card) {
      var ld = LETTER_DESIGNS[scene.letter ? scene.letter.variant : "delicate"] || LETTER_DESIGNS.delicate;
      var tab = document.createElement("span");
      tab.className = "flower__tab";
      tab.setAttribute("aria-hidden", "true");
      tab.innerHTML =
        '<span class="flower__tab-blossom">' + blossomSVG(pal) + '</span>' +
        '<span class="flower__tab-label">' + ld.tab + '</span>';
      btn.appendChild(tab);
    }

    var spec = {
      type: type,
      pal: pal,
      design: d,
      pageIdx: pageIdx,
      letter: scene.letter,
      card: card,
      msg: card ? card.message : "",
      sig: SIGS[(idx + pageIdx) % SIGS.length],
      date: DATE,
      pitch: TYPES[type].pitch * (1 + (((idx % 3) - 1) * 0.04))
    };

    var state = "idle";
    var hoverTimer = null;
    var bloomOnly = !card; /* flor decorativa: florece sin carta */

    btn.box = function () {
      var r = btn.getBoundingClientRect();
      var b = host.getBoundingClientRect();
      return { l: r.left - b.left, t: r.top - b.top, r: r.right - b.left, b: r.bottom - b.top };
    };
    btn.host = host;
    btn.spec = spec;

    btn.close = function () {
      state = "idle";
      btn.classList.remove("is-open");
      if (AM) AM.play("fold");
      FX.releaseAll(host);
    };

    function open() {
      state = "open";
      btn.classList.add("is-open");
      if (AM) AM.play("bloom", { pitch: spec.pitch });
      var c = btn.box();
      var cx = c.l + c.r / 2;
      var cy = c.t + c.b / 2;
      var mood = MOODS[d.mood];
      FX.emit(host, cx, cy, {
        count: mood.bloom.count,
        shapes: mood.bloom.shapes,
        colors: mood.bloom.colors,
        speedMin: mood.bloom.speedMin, speedMax: mood.bloom.speedMax,
        sizeMin: mood.bloom.sizeMin, sizeMax: mood.bloom.sizeMax,
        spinMin: -160, spinMax: 160,
        gravity: mood.bloom.gravity,
        lifeMin: mood.bloom.lifeMin, lifeMax: mood.bloom.lifeMax,
        scaleUp: true
      });
      setTimeout(function () {
        /* Flor decorativa: la apertura termina aquí, solo florece. */
        if (bloomOnly) return;
        Letter.openWith(btn);
      }, 160);
    }

    btn.addEventListener("click", function () {
      if (state === "open") {
        /* Flor decorativa: se repliega sola, sin pasar por la carta. */
        if (bloomOnly) { btn.close(); return; }
        Letter.closeNow();
        return;
      }
      if (state !== "idle") return;
      state = "opening";
      if (AM) AM.play("click");
      btn.classList.add("is-pressed");
      setTimeout(function () {
        btn.classList.remove("is-pressed");
        open();
      }, 130);
    });

    if (FINE) {
      btn.addEventListener("pointermove", function (ev) {
        var r = btn.getBoundingClientRect();
        var cx = r.left + r.width / 2;
        var cy = r.top + r.height / 2;
        var dx = ev.clientX - cx;
        var dy = ev.clientY - cy;
        var dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        var ang = Math.atan2(dx, dy) * 180 / Math.PI;
        var t = Math.min(1, dist / 70);
        btn.style.setProperty("--tilt", (ang * t * 0.4).toFixed(2) + "deg");
      });
      btn.addEventListener("pointerleave", function () {
        btn.style.setProperty("--tilt", btn._baseTilt + "deg");
        if (hoverTimer) { clearInterval(hoverTimer); hoverTimer = null; }
      });
      btn.addEventListener("pointerenter", function () {
        if (AM) AM.play("hover");
        if (state !== "idle") return;
        var mood = MOODS[d.mood];
        hoverTimer = setInterval(function () {
          var c = btn.box();
          FX.emit(host, (c.l + c.r) / 2, (c.t + c.b) / 2, {
            count: 1,
            shapes: ["sparkle"],
            colors: mood.sparkleColors,
            speedMin: 6, speedMax: 20,
            sizeMin: 3, sizeMax: 6,
            gravity: 0, rise: -26,
            spinMin: -40, spinMax: 40,
            lifeMin: 0.5, lifeMax: 0.9
          });
        }, 170);
      });
    }

    LIFE.register(btn);
    return btn;
  }

  /* ── Escena: rama + flores + hojas + pétalos + carta ────────────── */

  function renderScene(pageIdx, face, host) {
    var sc = SCENES[pageIdx];
    var scene = sc[face];
    if (!scene) return;

    var counter = 0;
    (scene.flowers || []).forEach(function (cfg) {
      host.appendChild(makeFlower(pageIdx, face, host, cfg, counter++));
    });

    if (face === "front" && scene.stem) {
      var hb = host.getBoundingClientRect();
      var W = hb.width || 260;
      var H = hb.height || 340;
      var br = document.createElement("span");
      br.className = "orn scene__branch";
      br.innerHTML = sceneBranchSVG(sc, W, H);
      host.appendChild(br);
    }

    (scene.leaves || []).forEach(function (o) {
      var el = document.createElement("span");
      el.className = "orn scene__leaf";
      el.style.width = (o.size || 20) + "px";
      el.style.height = (o.size || 20) + "px";
      el.style.left = o.x + "%";
      el.style.top = o.y + "%";
      el.style.setProperty("--rot", (o.rot || 0) + "deg");
      el.innerHTML = leafSVG(GREEN[sc.species][0], GREEN[sc.species][1]);
      host.appendChild(el);
    });

    (scene.petals || []).forEach(function (o) {
      var el = document.createElement("span");
      el.className = "orn scene__petal";
      el.style.width = (o.size || 14) + "px";
      el.style.height = (o.size || 14) + "px";
      el.style.left = o.x + "%";
      el.style.top = o.y + "%";
      el.style.setProperty("--rot", (o.rot || 0) + "deg");
      el.style.setProperty("--petal-dur", (6 + ((o.x || 0) % 5)) + "s");
      el.innerHTML = loosePetalSVG(sc.species, PALETTES[sc.species][0]);
      host.appendChild(el);
    });

    (scene.orn || []).forEach(function (o) {
      var el = ornEl(o.type, sc, PALETTES[sc.species][pageIdx % 2], GREEN[sc.species]);
      if (!el) return;
      var w = parseInt(el.style.width, 10) || 40;
      var h = parseInt(el.style.height, 10) || 40;
      ornAt(el, o.at, w, h);
      el.style.transform = "rotate(" + (o.rot || 0) + "deg) scale(" + (o.scale || 1) + ")";
      host.appendChild(el);
    });

    if (face === "front" && sc.album) {
      renderAlbum(host, sc, sc.album.scale || 1);
    }
  }

  /* ── Guardia contra el texto ────────────────────────────────────── */

  function overlapsText(btn, host) {
    var r = btn.getBoundingClientRect();
    var hostRect = host.getBoundingClientRect();
    var avoid = rectsIn(host, btn);
    /* Zona protegida del reproductor (solo página de la música): estricta,
       sin tolerancia, ninguna flor puede entrar ni tocar el aire del player.
       Las flores decorativas del altar (sin carta) solo respetan el rect
       real del reproductor (margen 0): están plantadas para enmarcar el
       panel sin cubrirlo, y no necesitan el aire extra de 45px. */
    var zone = playerZoneRect(host, btn._altarFlower ? 2 : null);
    if (zone && r.left < zone.r + hostRect.left && r.right > zone.l + hostRect.left &&
        r.top < zone.b + hostRect.top && r.bottom > zone.t + hostRect.top) {
      return true;
    }
    /* Tolerancia de 3px: una flor prensada puede rozar el borde del bloque
       de texto sin taparlo. Solo relaja, nunca oculta. */
    for (var i = 0; i < avoid.length; i += 1) {
      var a = avoid[i];
      if (r.left < a.r + hostRect.left - 3 && r.right > a.l + hostRect.left + 3 &&
          r.top < a.b + hostRect.top - 3 && r.bottom > a.t + hostRect.top + 3) {
        return true;
      }
    }
    return false;
  }

  /* Empuja la flor suavemente hacia el borde de la hoja (lejos del centro),
     sin romper la composición de la escena. */
  function nudgeOutward(btn, px) {
    var host = btn.host;
    var hb = host.getBoundingClientRect();
    var r = btn.getBoundingClientRect();
    var cx = hb.left + hb.width / 2;
    var cy = hb.top + hb.height / 2;
    var fx = r.left + r.width / 2;
    var fy = r.top + r.height / 2;
    var dx = fx - cx;
    var dy = fy - cy;
    var len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    var nx = dx / len;
    var ny = dy / len;
    var x = parseFloat(btn.style.left) || 0;
    var y = parseFloat(btn.style.top) || 0;
    x += nx * px * (100 / hb.width);
    y += ny * px * (100 / hb.height);
    x = Math.max(2, Math.min(98, x));
    y = Math.max(2, Math.min(98, y));
    btn.style.left = x + "%";
    btn.style.top = y + "%";
  }

  function guardFlower(btn) {
    var host = btn.host;
    var prevTransition = btn.style.transition;
    btn.style.display = "";
    btn.style.transition = "none";
    btn.style.removeProperty("--guard-scale");
    /* Flores del altar: más nudges antes de rendirse, sin escalar ni
       ocultar (su zona es solo el rect real del player con 2px de aire). */
    var tries = 0;
    var manyTries = btn._altarFlower ? 14 : 6;
    while (overlapsText(btn, host) && tries < manyTries) {
      nudgeOutward(btn, 4);
      tries += 1;
    }
    if (overlapsText(btn, host) && !btn._altarFlower) {
      var scales = [0.92, 0.85, 0.78];
      var s = 0;
      while (overlapsText(btn, host) && s < scales.length) {
        btn.style.setProperty("--guard-scale", String(scales[s]));
        tries = 0;
        while (overlapsText(btn, host) && tries < 6) {
          nudgeOutward(btn, 3);
          tries += 1;
        }
        s += 1;
      }
    }
    /* Las flores del altar no se ocultan jamás: el nudge ya las saca al borde
     de la hoja y su zona es solo el rect real del player (margen 2px). */
    if (overlapsText(btn, host) && !btn._altarFlower) btn.style.display = "none";
    btn.style.transition = prevTransition;
  }

  /* Zona protegida del reproductor: margen de aire alrededor del panel.
     Solo existe en la hoja con .player (la página de la música); el resto
     del libro no se ve afectado. */
  var PLAYER_ZONE_MARGIN = 45;

  function playerZoneRect(host, marginOverride) {
    var player = host.querySelector(".player");
    if (!player) return null;
    var base = host.getBoundingClientRect();
    var pr = player.getBoundingClientRect();
    if (pr.width <= 0 || pr.height <= 0) return null;
    var m = marginOverride !== null && marginOverride !== undefined ? marginOverride : PLAYER_ZONE_MARGIN;
    return {
      l: pr.left - base.left - m,
      t: pr.top - base.top - m,
      r: pr.right - base.left + m,
      b: pr.bottom - base.top + m
    };
  }

  /* La decoración floral suelta (pétalos, hojas, ramas) también respeta la
     zona protegida: si entra, se oculta solo en esa hoja. Las flores se
     reubican en guardFlower; aquí solo se esconde lo que no tiene sitio. */
  function guardMusicDecor(host) {
    var zone = playerZoneRect(host);
    if (!zone) return;
    var base = host.getBoundingClientRect();
    Array.prototype.forEach.call(
      host.querySelectorAll(".scene__leaf, .scene__petal, .scene__branch, .scene__stem"),
      function (el) {
        var r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;
        if (r.left < zone.r + base.left && r.right > zone.l + base.left &&
            r.top < zone.b + base.top && r.bottom > zone.t + base.top) {
          el.style.display = "none";
        }
      }
    );
  }

  function guardContent(host) {
    Array.prototype.forEach.call(host.querySelectorAll(".flower"), guardFlower);
    guardMusicDecor(host);
  }

  function guardPages(pages) {
    Array.prototype.forEach.call(pages, guardPage);
  }

  function guardPage(pageEl) {
    var front = pageEl.querySelector(".page-front .page-content");
    var back = pageEl.querySelector(".page-back .page-content");
    if (front) guardContent(front);
    if (back) guardContent(back);
  }

  /* Re-coloca las flores cuando el motor cambia el estado de las hojas
     (apertura, giros, cierre): el guardia solo funciona con geometría
     asentada, así que espera 200ms tras el último cambio de clase. */
  function watchPages() {
    var mo = new MutationObserver(function (mutations) {
      var pages = [];
      mutations.forEach(function (m) {
        var page = m.target.classList && m.target.classList.contains("book__page") ? m.target : null;
        if (page && pages.indexOf(page) === -1) pages.push(page);
      });
      pages.forEach(function (page) {
        window.setTimeout(function () { guardPage(page); }, 200);
      });
    });
    mo.observe(document.querySelector(".book__leaves"), {
      subtree: true,
      attributes: true,
      attributeFilter: ["class"]
    });
  }

  /* ── Sistema: inyección, observadores y limpieza ────────────────── */

  var navObserver = null;
  var resizeTimer = null;

  function closeOnNavigation() {
    var leaves = document.querySelector(".book__leaves");
    if (!leaves) return;
    navObserver = new MutationObserver(function () {
      var flying = false;
      if (Letter.isOpen()) {
        Array.prototype.forEach.call(document.querySelectorAll(".book__page.is-flying"), function () {
          flying = true;
        });
        if (flying) Letter.closeNow();
      }
    });
    navObserver.observe(leaves, { subtree: true, attributes: true, attributeFilter: ["class"] });
  }

  /* La página de la canción: el botón del reproductor alterna el estado
     de reproducción y la escena reacciona (CSS + partículas). Aditivo:
     no toca el motor ni el reproductor existentes. */
  function wireSongPlayer() {
    var songHost = document.querySelector(".page-music");
    if (!songHost) return;
    var btn = songHost.querySelector(".player__btn");
    if (!btn) return;
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", function () {
      var playing = songHost.classList.toggle("is-playing");
      btn.setAttribute("aria-pressed", playing ? "true" : "false");
      btn.textContent = playing ? "❚❚" : "▶";
      if (AM) AM.play(playing ? "bloom" : "fold");
    });
  }

  function run() {
    var pages = document.querySelectorAll(".book__page");
    Array.prototype.forEach.call(pages, function (page, pIdx) {
      var front = page.querySelector(".page-front .page-content");
      var back = page.querySelector(".page-back .page-content");
      if (front) renderScene(pIdx, "front", front);
      if (back) renderScene(pIdx, "back", back);
    });
    LIFE.start();
    wireSongPlayer();
    watchPages();
    closeOnNavigation();
    var bookKey = document.querySelector("#bookKey");
    if (bookKey) {
      bookKey.addEventListener("click", function () {
        LIFE.setOpen(true);
        [1200, 2800, 4600, 7400].forEach(function (t) {
          window.setTimeout(function () { guardPages(document.querySelectorAll(".book__page")); }, t);
        });
      });
    }
    var navClose = document.querySelector("#navClose");
    if (navClose) {
      navClose.addEventListener("click", function () {
        LIFE.setOpen(false);
      });
    }
    window.addEventListener("resize", function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (Letter.isOpen()) Letter.closeNow(true);
        guardPages(document.querySelectorAll(".book__page"));
      }, 200);
    });
    window.addEventListener("pagehide", function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      if (navObserver) navObserver.disconnect();
      if (AM && AM.destroy) AM.destroy();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }

  /* Diagnóstico para verificación (pool, activas, flores) */
  global.FlowerSystem = {
    stats: function () {
      return {
        flowers: document.querySelectorAll(".flower").length,
        pool: FX.poolSize(),
        activeFx: FX.activeCount()
      };
    },
    pages: function () {
      return SCENES.map(function (d) {
        var f = d.front || {};
        var b = d.back || {};
        return {
          mood: d.mood,
          species: d.species,
          flowers: (f.flowers || []).length,
          back: (b.flowers || []).length,
          letter: (f.letter || {}).variant,
          album: !!d.album,
          altar: !!d.front.altar
        };
      });
    }
  };
})(window);
