/* ── Memory Chest · chest-data.js ─────────────────────────────────
   Toda la configuración y el contenido editable del cofre.
   CHEST   → materiales, geometría y tiempos.
   MEMORIES→ los recuerdos guardados (cada uno con personalidad,
             animación y sonido propios).
   Sistema independiente: no toca el libro. */
(function (global) {
  "use strict";

  var DATA = {};

  /* ── Materiales y geometría del cofre ── */
  DATA.CHEST = {
    material: "italian-leather",
    color: "black",
    velvet: "wine-red",
    lidAngle: -112,     /* grados: la tapa abre hacia atrás */
    hingeSpeed: 2200,   /* ms de la apertura completa de la tapa */
    lockSpeed: 420,
    glowIn: 1400,
    shadow: { w: 300, h: 34 },
    dims: { w: 300, h: 214, lid: 96, base: 118 },
    fan: { cx: 150, cy: 64, count: 6 },
    breatheDur: 7        /* s del respiro sutil */
  };

  /* ── Los recuerdos del abanico ──
     type: 'letter' | 'envelope' | 'note' | 'photo' | 'flower' | 'object'
     Cada tipo se renderiza y suena distinto (cards/messages/photos). */
  DATA.MEMORIES = [
    {
      id: "letter-01",
      type: "letter",
      title: "Nuestra primera carta",
      monogram: "A·N",
      seal: "#9c2b2b",
      message:
        "Escribo esta carta para que quede guardada, como todo lo que siento por ti.\n" +
        "A veces las palabras dichas se van con el viento; las escritas se quedan, y quiero que esto se quede.\n" +
        "Gracias por ser la persona que llena los días sin necesidad de ruido, por tu risa y por tu forma de quedarte en la mente. Eres más especial de lo que imaginas."
    },
    {
      id: "photo-01",
      type: "photo",
      title: "Nuestra foto",
      image: "img/nuestra-foto.jpg",
      caption: "La foto que me hace sonreír cada vez que la veo."
    },
    {
      id: "envelope-01",
      type: "envelope",
      title: "Un sobre de los buenos",
      stamp: "Recuerdo",
      message:
        "No todo cabe en un sobre, pero lo más importante sí: que eres querida, que eres importante y que alguien piensa en ti todos los días."
    },
    {
      id: "note-01",
      type: "note",
      title: "Una nota guardada",
      text:
        "Si algún día dudas de ti, lee esto otra vez: eres suficiente, eres bonita a tu manera y mereces un cariño que te cuide bonito."
    },
    {
      id: "flower-01",
      type: "flower",
      title: "La flor que se quedó",
      caption: "Secada con cuidado para que no se marchite el recuerdo.",
      message:
        "Las flores se secan, pero los recuerdos que dejan se quedan para siempre."
    },
    {
      id: "object-01",
      type: "object",
      title: "Un detalle dorado",
      caption: "Lo que brilla dentro de este cofre eres tú.",
      message:
        "Un pequeño corazón dorado para recordarte que siempre llevas algo valioso dentro."
    }
  ];

  DATA.get = function (id) {
    for (var i = 0; i < DATA.MEMORIES.length; i++) {
      if (DATA.MEMORIES[i].id === id) return DATA.MEMORIES[i];
    }
    return null;
  };

  global.Chest = global.Chest || {};
  global.Chest.data = DATA;
})(window);
