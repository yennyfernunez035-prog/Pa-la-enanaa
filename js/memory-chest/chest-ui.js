/* ── Memory Chest · chest-ui.js ────────────────────────────────────
   Interfaz: eventos del cofre (clic, teclado, hover, resize),
   accesibilidad (foco, aria) y el brillo del cuero que sigue al
   cursor. No contiene lógica de secuencia: solo enlaza al engine. */
(function (global) {
  "use strict";

  var U = global.Chest && global.Chest.utils;
  var FX = global.Chest && global.Chest.effects;
  var AUD = global.Chest && global.Chest.audio;
  var MSG = global.Chest && global.Chest.messages;
  var PH = global.Chest && global.Chest.photos;

  var UI = {
    _refs: null,
    _engine: null,
    _hoverGate: 0,
    _sheenPending: false,
    _io: null,
    _listeners: []
  };

  function bind(el, type, fn) {
    if (!el) return;
    el.addEventListener(type, fn);
    UI._listeners.push({ el: el, type: type, fn: fn });
  }

  UI.init = function (refs, engine) {
    UI._refs = refs;
    UI._engine = engine;
    if (!refs) return;

    /* Click y teclado sobre el cofre */
    bind(refs.chest, "click", function () {
      engine.toggle();
    });
    bind(refs.chest, "keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        engine.toggle();
      }
    });

    /* Pulsación del cofre: se hunde apenas y su sombra se cierra */
    bind(refs.chest, "pointerdown", function () {
      if (engine.state && engine.state() === "closed") {
        refs.root.classList.add("is-pressing");
      }
    });
    bind(refs.chest, "pointerup", function () {
      refs.root.classList.remove("is-pressing");
    });
    bind(refs.chest, "pointerleave", function () {
      refs.root.classList.remove("is-pressing");
    });

    /* Sonido físico en los botones de las ventanas (latón) */
    bind(global.document, "pointerdown", function (e) {
      if (!e.target || !e.target.closest) return;
      if (e.target.closest(".memory-chest__modal-close, .memory-chest__photo-btn")) {
        if (AUD && AUD.playButton) AUD.playButton();
      }
    });

    /* Hover: cuero brillante + metal; un sonido muy suave */
    bind(refs.stage, "pointerenter", function () {
      refs.root.classList.add("is-hover");
      if (AUD) AUD.playLeather();
    });
    bind(refs.stage, "pointerleave", function () {
      refs.root.classList.remove("is-hover");
      UI._sheenPending = false;
      if (refs.lid && FX.lidReset) FX.lidReset(refs.lid);
    });
    bind(refs.stage, "pointermove", function (e) {
      if (UI._sheenPending) return;
      UI._sheenPending = true;
      global.requestAnimationFrame(function () {
        UI._sheenPending = false;
        var r = refs.stage.getBoundingClientRect();
        var x = ((e.clientX - r.left) / r.width) * 100;
        var y = ((e.clientY - r.top) / r.height) * 100;
        FX.setSheen(refs.stage, x, y);
        /* Tapa cerrada: parallax sutil hacia el cursor */
        if (refs.lid && FX.lidParallax &&
            engine.state && engine.state() === "closed") {
          FX.lidParallax(refs.lid, (x - 50) / 50, (y - 50) / 50);
        }
      });
    });

    /* Esc cierra cualquier ventana y luego el cofre */
    bind(global.document, "keydown", function (e) {
      if (e.key === "Escape" && engine.handleEscape) engine.handleEscape();
    });

    /* Al cerrar una ventana, el foco vuelve al cofre */
    if (MSG) MSG.onClose = function () { UI.focusChest(); };
    if (PH) PH.onClose = function () { UI.focusChest(); };

    UI.registerResize();
    UI.updateCursor();
    UI.updateFocus();
    UI._reveal();
  };

  /* Entrada por scroll: revela el cofre (fade + subida) la primera vez
     que entra en la vista. Con fallback temporal por si el observador
     no dispara. */
  UI._reveal = function () {
    var root = UI._refs && UI._refs.root;
    if (!root || root.classList.contains("is-in-view")) return;
    var show = function () { root.classList.add("is-in-view"); };
    if (typeof global.IntersectionObserver === "function") {
      UI._io = new global.IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            show();
            if (UI._io) UI._io.disconnect();
          }
        });
      }, { threshold: 0.2 });
      UI._io.observe(root);
    } else {
      show();
    }
    global.setTimeout(function () {
      if (!root.classList.contains("is-in-view")) show();
    }, 3200);
  };

  UI.focusChest = function () {
    if (UI._refs && UI._refs.chest && UI._refs.chest.focus) {
      UI._refs.chest.focus({ preventScroll: true });
    }
  };

  UI.registerResize = function () {
    bind(global, "resize", U.debounce(function () {
      /* Las ventanas se centran con flex; solo se re-sitúa el foco */
      if (MSG && MSG.isOpen()) MSG.focusClose();
    }, 150));
  };

  UI.registerAccessibility = function () {
    UI.updateFocus();
  };

  UI.updateCursor = function () {
    if (UI._refs && UI._refs.root) {
      UI._refs.root.classList.add("has-chest");
    }
  };

  UI.updateFocus = function () {
    /* Los estilos de :focus-visible viven en chest.css */
  };

  UI.disconnect = function () {
    if (UI._io) UI._io.disconnect();
    UI._io = null;
    UI._listeners.forEach(function (l) {
      l.el.removeEventListener(l.type, l.fn);
    });
    UI._listeners = [];
    if (MSG) MSG.onClose = null;
    if (PH) PH.onClose = null;
    UI._refs = null;
    UI._engine = null;
  };

  global.Chest = global.Chest || {};
  global.Chest.ui = UI;
})(window);
