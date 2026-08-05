/* ── Memory Chest · chest.js ───────────────────────────────────────
   Única API pública del sistema: window.MemoryChestSystem.
   Todo lo demás vive en módulos internos (Chest.*) y no se expone.
   El cofre es un protagonista independiente: nunca interactúa con
   el libro, nunca lo entrega y nunca depende de su motor. */
(function (global) {
  "use strict";

  var ENGINE = global.Chest && global.Chest.engine;
  var ROOT_SELECTOR = "#memory-chest-root";
  var _inited = false;

  function resolveRoot() {
    return global.document.querySelector(ROOT_SELECTOR);
  }

  var API = {
    init: function () {
      if (_inited || !ENGINE) return;
      var root = resolveRoot();
      if (!root) return;
      ENGINE.init(root);
      _inited = true;
    },

    open: function () {
      if (ENGINE) ENGINE.open();
    },

    close: function () {
      if (ENGINE) ENGINE.close();
    },

    lock: function () {
      if (ENGINE) ENGINE.lock();
    },

    unlock: function () {
      if (ENGINE) ENGINE.unlock();
    },

    destroy: function () {
      if (ENGINE) ENGINE.destroy();
      _inited = false;
    }
  };

  global.MemoryChestSystem = API;

  function boot() {
    API.init();
    if (ENGINE) {
      global.MemoryChestSystem.stats = function () {
        return {
          state: ENGINE.state(),
          locked: ENGINE.isLocked()
        };
      };
    }
  }

  if (global.document.readyState === "loading") {
    global.document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
