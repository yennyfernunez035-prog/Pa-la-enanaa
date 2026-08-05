/* ── Memory Chest · chest-renderer.js ─────────────────────────────
   Crea todo el DOM del cofre dentro de #memory-chest-root. Nada de
   lógica aquí: solo construcción de elementos y materiales (clases
   que chest.css convierte en cuero, latón, terciopelo y madera). */
(function (global) {
  "use strict";

  var U = global.Chest && global.Chest.utils;
  var CHEST = (global.Chest && global.Chest.data) ? global.Chest.data.CHEST : null;

  var R = {};

  function corner(cls) {
    return U.el("span", cls, { "aria-hidden": "true" });
  }

  function buildChestFaceLid() {
    var face = U.el("div", "memory-chest__lid-face memory-chest__lid-face--front");
    U.mount(face, [
      U.el("div", "memory-chest__lid-rim", { "aria-hidden": "true" }),
      U.el("div", "memory-chest__sheen", { "aria-hidden": "true" }),
      U.el("div", "memory-chest__glint", { "aria-hidden": "true" }),
      U.el("div", "memory-chest__monogram", null, [
        U.el("span", "memory-chest__monogram-line", { "aria-hidden": "true" }),
        U.el("span", "memory-chest__monogram-initials", { text: "A·N" }),
        U.el("span", "memory-chest__monogram-line", { "aria-hidden": "true" })
      ]),
      corner("memory-chest__corner memory-chest__corner--tl"),
      corner("memory-chest__corner memory-chest__corner--tr"),
      corner("memory-chest__corner memory-chest__corner--bl"),
      corner("memory-chest__corner memory-chest__corner--br")
    ]);
    return face;
  }

  function buildClasp() {
    var clasp = U.el("div", "memory-chest__clasp", { "aria-hidden": "true" });
    U.mount(clasp, [
      U.el("div", "memory-chest__clasp-plate"),
      U.el("div", "memory-chest__clasp-tongue")
    ]);
    return clasp;
  }

  function buildLid() {
    var lid = U.el("div", "memory-chest__lid");
    U.mount(lid, [buildChestFaceLid(), buildClasp()]);
    return lid;
  }

  function buildBase() {
    var front = U.el("div", "memory-chest__base-front");
    var lock = U.el("div", "memory-chest__lock-plate", { "aria-hidden": "true" });
    U.mount(lock, [
      U.el("span", "memory-chest__keyhole", { "aria-hidden": "true" }),
      U.el("span", "memory-chest__keyhole-ring", { "aria-hidden": "true" })
    ]);
    U.mount(front, [
      U.el("div", "memory-chest__base-sheen", { "aria-hidden": "true" }),
      U.el("div", "memory-chest__base-trim", { "aria-hidden": "true" }),
      lock,
      corner("memory-chest__corner memory-chest__corner--tl"),
      corner("memory-chest__corner memory-chest__corner--tr"),
      corner("memory-chest__corner memory-chest__corner--bl"),
      corner("memory-chest__corner memory-chest__corner--br")
    ]);

    var base = U.el("div", "memory-chest__base");
    U.mount(base, [
      U.el("div", "memory-chest__mouth", { "aria-hidden": "true" }),
      U.el("div", "memory-chest__inner-light", { "aria-hidden": "true" }),
      front,
      U.el("span", "memory-chest__hinge memory-chest__hinge--left", { "aria-hidden": "true" }),
      U.el("span", "memory-chest__hinge memory-chest__hinge--right", { "aria-hidden": "true" })
    ]);
    return base;
  }

  /* Construye la escena completa y devuelve referencias para el engine */
  R.build = function (root) {
    var stage = U.el("div", "memory-chest__stage");
    var chest = U.el("div", "memory-chest__chest");

    var lid = buildLid();
    var base = buildBase();
    U.mount(chest, [lid, base]);

    var env = U.el("div", "memory-chest__env", { "aria-hidden": "true" });
    var pedestal = U.el("div", "memory-chest__pedestal", { "aria-hidden": "true" });
    U.mount(pedestal, [U.el("div", "memory-chest__pedestal-light", { "aria-hidden": "true" })]);

    var shadow = U.el("div", "memory-chest__shadow", { "aria-hidden": "true" });
    var reflection = U.el("div", "memory-chest__reflection", { "aria-hidden": "true" });
    var light = U.el("div", "memory-chest__light", { "aria-hidden": "true" });
    var glow = U.el("div", "memory-chest__glow", { "aria-hidden": "true" });
    var bloom = U.el("div", "memory-chest__bloom", { "aria-hidden": "true" });
    var flash = U.el("div", "memory-chest__flash", { "aria-hidden": "true" });
    var dustMotes = [0, 1, 2].map(function () {
      return U.el("span", "memory-chest__dust-mote", { "aria-hidden": "true" });
    });
    var vignette = U.el("div", "memory-chest__vignette", { "aria-hidden": "true" });
    var particles = U.el("div", "memory-chest__particles", { "aria-hidden": "true" });
    var fan = U.el("div", "memory-chest__fan", { "aria-hidden": "false" });
    var modals = U.el("div", "memory-chest__modals", { "aria-hidden": "true" });

    U.mount(stage, [env, pedestal, shadow, reflection, light, chest, glow, bloom, flash]
      .concat(dustMotes, [particles, fan, vignette, modals]));

    var intro = U.el("div", "memory-chest__intro", null, [
      U.el("p", "memory-chest__eyebrow", { text: "— Un cofre de recuerdos —" }),
      U.el("h2", "memory-chest__title", { text: "Lo que guardé dentro" }),
      U.el("p", "memory-chest__hint", { text: "Toca el cofre para abrirlo" })
    ]);

    U.clear(root);
    U.mount(root, [intro, stage]);

    chest.setAttribute("role", "button");
    chest.setAttribute("tabindex", "0");
    chest.setAttribute("aria-label", "Abrir el cofre de recuerdos");
    chest.setAttribute("aria-expanded", "false");

    return {
      root: root,
      stage: stage,
      chest: chest,
      lid: lid,
      base: base,
      clasp: chest.querySelector(".memory-chest__clasp"),
      glow: glow,
      shadow: shadow,
      light: light,
      bloom: bloom,
      env: env,
      pedestal: pedestal,
      flash: flash,
      sheens: [].slice.call(stage.querySelectorAll(".memory-chest__sheen")),
      particles: particles,
      fan: fan,
      modals: modals,
      dims: CHEST ? CHEST.dims : { w: 300, h: 214 }
    };
  };

  R.remove = function (root) {
    if (root) U.clear(root);
  };

  global.Chest = global.Chest || {};
  global.Chest.renderer = R;
})(window);
