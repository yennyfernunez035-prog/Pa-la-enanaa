/* ── Memory Chest · chest-messages.js ──────────────────────────────
   Ventanas flotantes de los recuerdos "de papel": carta antigua con
   sello de cera, sobre, nota con efecto máquina de escribir, flor
   prensada en cristal y objeto dorado. Una sola ventana a la vez.
   Cada tipo tiene su propia animación, papel y sonido. */
(function (global) {
  "use strict";

  var U = global.Chest && global.Chest.utils;
  var AUD = global.Chest && global.Chest.audio;
  var FX = global.Chest && global.Chest.effects;

  var M = {
    _layer: null,
    _open: false,
    _type: null,
    _closeBtn: null,
    _typeTimer: 0
  };

  M.setLayer = function (layer) {
    M._layer = layer;
  };

  function buildShell(variant, title) {
    var wrap = U.el("div", "memory-chest__modal-wrap");
    var card = U.el("div", "memory-chest__modal memory-chest__modal--" + variant);
    var close = U.el("button",
      "memory-chest__modal-close",
      {
        type: "button",
        "aria-label": "Cerrar recuerdo",
        title: "Cerrar"
      },
      [U.el("i", "fa-solid fa-xmark", { "aria-hidden": "true" })]
    );
    var inner = U.el("div", "memory-chest__modal-inner");
    U.mount(card, [close, inner]);
    U.mount(wrap, [U.el("div", "memory-chest__modal-backdrop", { "aria-hidden": "true" }), card]);

    close.addEventListener("click", function (e) {
      e.stopPropagation();
      M.close();
    });

    M._layer.appendChild(wrap);
    return { wrap: wrap, card: card, inner: inner, close: close };
  }

  function openShell(shell) {
    M._open = true;
    M._closeBtn = shell.close;
    shell.wrap.classList.add("is-open");
    FX.fromTo(shell.card, { opacity: 0, scale: 0.94, y: 14 }, { opacity: 1, scale: 1, y: 0 }, 420, "power3.out");
    FX.delayed(function () { M.focusClose(); }, 80);
    return shell;
  }

  /* ── Carta antigua: papel, dobleces y sello de cera ── */
  function showLetter(mem) {
    if (M._open) M.close();
    var shell = buildShell("letter", mem.title);
    var seal = U.el("span", "memory-chest__seal", null, [U.text(mem.monogram || "A")]);

    var body = U.el("div", "memory-chest__letter-body");
    (mem.message || "").split("\n").forEach(function (line) {
      U.mount(body, [U.el("p", null, { text: line })]);
    });

    U.mount(shell.inner, [
      U.el("div", "memory-chest__letter-head", null, [
        U.el("span", "memory-chest__letter-kicker", { text: "Para Ashley" }),
        U.el("h3", "memory-chest__letter-title", { text: mem.title })
      ]),
      body,
      U.el("div", "memory-chest__letter-foot", null, [
        U.el("span", "memory-chest__letter-sign", { text: "— Siempre" })
      ]),
      seal
    ]);

    openShell(shell);
    if (AUD) AUD.playPaper();
    FX.delayed(function () { if (AUD && AUD.playSeal) AUD.playSeal(); }, 620);
  }

  /* ── Sobre antiguo: la solapa se abre y aparece el mensaje ── */
  function showEnvelope(mem) {
    if (M._open) M.close();
    var shell = buildShell("envelope", mem.title);
    var env = U.el("div", "memory-chest__env");
    U.mount(env, [
      U.el("div", "memory-chest__env-back"),
      U.el("div", "memory-chest__env-flap"),
      U.el("div", "memory-chest__env-stamp", { text: (mem.stamp || "Recuerdo") })
    ]);
    var msg = U.el("div", "memory-chest__env-message");
    U.mount(msg, [U.el("p", null, { text: mem.message || "" })]);
    U.mount(shell.inner, [env, msg]);

    openShell(shell);
    FX.delayed(function () {
      env.classList.add("is-open");
      msg.classList.add("is-visible");
    }, 460);
    if (AUD) AUD.playPaper();
    FX.delayed(function () { if (AUD && AUD.playPaper) AUD.playPaper(); }, 560);
  }

  /* ── Nota: papel rayado con efecto máquina de escribir ── */
  function showNote(mem) {
    if (M._open) M.close();
    var shell = buildShell("note", mem.title);
    var paper = U.el("div", "memory-chest__note-paper");
    var cursor = U.el("span", "memory-chest__note-cursor", { "aria-hidden": "true" });
    var textEl = U.el("p", "memory-chest__note-text");
    U.mount(paper, [textEl, cursor]);
    U.mount(shell.inner, [paper]);

    openShell(shell);
    if (AUD) AUD.playPaper();
    typeWriter(textEl, mem.text || "", 18);
    return shell;
  }

  /* ── Flor prensada en marco de cristal ── */
  function showFlower(mem) {
    if (M._open) M.close();
    var shell = buildShell("flower", mem.title);
    var frame = U.el("div", "memory-chest__flower-frame");
    U.mount(frame, [
      U.el("div", "memory-chest__flower-dried", null, [
        U.el("span", "memory-chest__flower-petal memory-chest__flower-petal--1"),
        U.el("span", "memory-chest__flower-petal memory-chest__flower-petal--2"),
        U.el("span", "memory-chest__flower-petal memory-chest__flower-petal--3"),
        U.el("span", "memory-chest__flower-petal memory-chest__flower-petal--4"),
        U.el("span", "memory-chest__flower-petal memory-chest__flower-petal--5"),
        U.el("span", "memory-chest__flower-core"),
        U.el("span", "memory-chest__flower-stem")
      ])
    ]);
    U.mount(shell.inner, [
      frame,
      U.el("p", "memory-chest__modal-caption", { text: mem.caption || "" }),
      U.el("p", "memory-chest__modal-caption memory-chest__modal-caption--soft", { text: mem.message || "" })
    ]);

    openShell(shell);
    if (AUD) { AUD.playGlass(); FX.delayed(function () { AUD.playSparkle(); }, 480); }
  }

  /* ── Objeto: corazón dorado ── */
  function showObject(mem) {
    if (M._open) M.close();
    var shell = buildShell("object", mem.title);
    var charm = U.el("div", "memory-chest__charm", null, [
      U.el("span", "memory-chest__charm-heart", { "aria-hidden": "true" })
    ]);
    U.mount(shell.inner, [
      charm,
      U.el("p", "memory-chest__modal-caption", { text: mem.caption || "" }),
      U.el("p", "memory-chest__modal-caption memory-chest__modal-caption--soft", { text: mem.message || "" })
    ]);

    openShell(shell);
    if (AUD) AUD.playSparkle();
  }

  /* Efecto máquina de escribir sobre un elemento */
  function typeWriter(el, text, speed) {
    M._clearType();
    var i = 0;
    el.textContent = "";
    function step() {
      if (i <= text.length) {
        el.textContent = text.slice(0, i);
        i++;
        M._typeTimer = global.setTimeout(step, speed);
      } else {
        M._typeTimer = 0;
      }
    }
    step();
  }

  M._clearType = function () {
    if (M._typeTimer) {
      global.clearTimeout(M._typeTimer);
      M._typeTimer = 0;
    }
  };

  M.close = function () {
    if (!M._open || !M._layer) return;
    M._clearType();
    var wraps = M._layer.querySelectorAll(".memory-chest__modal-wrap.is-open");
    var last = wraps[wraps.length - 1];
    if (last) {
      last.classList.remove("is-open");
      var card = last.querySelector(".memory-chest__modal");
      FX.killTargets(card);
      FX.to(card, { opacity: 0, scale: 0.96, y: 8 }, 260, "power2.in", function () {
        if (last.parentNode) last.parentNode.removeChild(last);
      });
    }
    M._open = false;
    M._type = null;
    M._closeBtn = null;
    if (AUD) AUD.playPaper();
    if (M.onClose) M.onClose();
  };

  M.isOpen = function () {
    return M._open;
  };

  M.focusClose = function () {
    if (M._closeBtn && M._closeBtn.focus) M._closeBtn.focus();
  };

  /* API pública: cada tipo de recuerdo abre su propia ventana */
  M.showLetter = showLetter;
  M.showEnvelope = showEnvelope;
  M.showNote = showNote;
  M.showFlower = showFlower;
  M.showObject = showObject;

  global.Chest = global.Chest || {};
  global.Chest.messages = M;
})(window);
