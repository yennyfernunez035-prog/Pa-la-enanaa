/* ── Memory Chest · chest-cards.js ─────────────────────────────────
   El abanico de recuerdos: cada elemento del cofre se despliega desde
   la boca hasta su sitio en un arco. Cada recuerdo tiene su propio
   diseño y sonido al abrirlo. Es la puerta hacia messages/photos. */
(function (global) {
  "use strict";

  var U = global.Chest && global.Chest.utils;
  var AUD = global.Chest && global.Chest.audio;
  var FX = global.Chest && global.Chest.effects;
  var DATA = global.Chest && global.Chest.data;
  var MSG = global.Chest && global.Chest.messages;
  var PH = global.Chest && global.Chest.photos;

  var C = {
    _fan: null,
    _items: [],
    _visible: false,
    _hoverGate: 0
  };

  C.setFan = function (fan) {
    C._fan = fan;
  };

  /* ── Miniaturas por tipo (el "objeto" físico en el abanico) ── */
  function buildThumb(mem) {
    switch (mem.type) {
      case "letter":
        return U.el("div", "memory-chest__thumb memory-chest__thumb--letter", null, [
          U.el("span", "memory-chest__thumb-fold memory-chest__thumb-fold--1", { "aria-hidden": "true" }),
          U.el("span", "memory-chest__thumb-fold memory-chest__thumb-fold--2", { "aria-hidden": "true" }),
          U.el("span", "memory-chest__thumb-seal", { text: (mem.monogram || "A").charAt(0) })
        ]);
      case "photo":
        return U.el("div", "memory-chest__thumb memory-chest__thumb--photo", null, [
          U.el("img", "memory-chest__thumb-img", {
            src: mem.image,
            alt: mem.title,
            loading: "lazy"
          })
        ]);
      case "envelope":
        return U.el("div", "memory-chest__thumb memory-chest__thumb--envelope", null, [
          U.el("span", "memory-chest__thumb-env-flap", { "aria-hidden": "true" }),
          U.el("span", "memory-chest__thumb-env-stamp", { "aria-hidden": "true" })
        ]);
      case "note":
        return U.el("div", "memory-chest__thumb memory-chest__thumb--note", null, [
          U.el("span", "memory-chest__thumb-note-line", { "aria-hidden": "true" }),
          U.el("span", "memory-chest__thumb-note-line", { "aria-hidden": "true" }),
          U.el("span", "memory-chest__thumb-note-line memory-chest__thumb-note-line--short", { "aria-hidden": "true" })
        ]);
      case "flower":
        return U.el("div", "memory-chest__thumb memory-chest__thumb--flower", null, [
          U.el("span", "memory-chest__thumb-flower memory-chest__thumb-flower--1", { "aria-hidden": "true" }),
          U.el("span", "memory-chest__thumb-flower memory-chest__thumb-flower--2", { "aria-hidden": "true" }),
          U.el("span", "memory-chest__thumb-flower memory-chest__thumb-flower--3", { "aria-hidden": "true" })
        ]);
      case "object":
        return U.el("div", "memory-chest__thumb memory-chest__thumb--object", null, [
          U.el("span", "memory-chest__thumb-heart", { "aria-hidden": "true" })
        ]);
      default:
        return U.el("div", "memory-chest__thumb");
    }
  }

  C.buildFan = function () {
    if (!C._fan || !DATA) return;
    U.clear(C._fan);
    C._items = [];
    var list = DATA.MEMORIES;
    var arc = U.arcPosition(0, list.length, 0, 0);
    list.forEach(function (mem, i) {
      var pos = U.arcPosition(i, list.length, DATA.CHEST.fan.cx, DATA.CHEST.fan.cy);
      var btn = U.el("button", "memory-chest__item memory-chest__item--" + mem.type, {
        type: "button",
        role: "button",
        tabindex: "-1",
        "aria-label": mem.title,
        title: mem.title,
        "data-mc-id": mem.id
      }, [buildThumb(mem), U.el("span", "memory-chest__item-glint", { "aria-hidden": "true" }), U.el("span", "memory-chest__item-label", { text: mem.title })]);

      btn.style.left = pos.x + "px";
      btn.style.top = pos.y + "px";
      btn.style.zIndex = String(i);
      /* Rotación propia: cada recuerdo asienta con una inclinación única */
      pos.rotate = pos.rotate + (i % 2 === 0 ? 1.8 : -1.8);
      FX.set(btn, { x: 0, y: 0, rotation: pos.rotate, scale: 1, opacity: 0 });

      btn.addEventListener("click", function () { if (C._visible) C.openItem(mem.id); });
      btn.addEventListener("keydown", function (e) {
        if ((e.key === "Enter" || e.key === " ") && C._visible) {
          e.preventDefault();
          C.openItem(mem.id);
        }
      });
      btn.addEventListener("pointerenter", function () {
        var now = U.now();
        if (now - C._hoverGate > 500) {
          C._hoverGate = now;
          if (AUD) AUD.playLeather();
        }
        if (C._visible) {
          btn.classList.add("is-hovered");
          FX.killTargets(btn);
          FX.to(btn, { y: -8, scale: 1.07, rotation: 0 }, 420, "power3.out");
        }
      });
      btn.addEventListener("pointerdown", function () {
        if (!C._visible) return;
        btn.classList.add("is-pressed");
        if (AUD && AUD.playButton) AUD.playButton();
        FX.killTargets(btn);
        FX.to(btn, { y: 2, scale: 0.95, rotation: 0 }, 110, "power2.in");
      });
      btn.addEventListener("pointerup", function () {
        if (!C._visible) return;
        btn.classList.remove("is-pressed");
        FX.killTargets(btn);
        FX.to(btn, { y: -8, scale: 1.07, rotation: 0 }, 560, "back.out(2)");
      });
      btn.addEventListener("pointerleave", function () {
        btn.classList.remove("is-pressed");
        if (C._visible) {
          btn.classList.remove("is-hovered");
          FX.killTargets(btn);
          FX.to(btn, { y: 0, scale: 1, rotation: pos.rotate }, 460, "power2.out");
        }
      });

      C._fan.appendChild(btn);
      C._items.push({ el: btn, mem: mem, pos: pos, spawn: i });
    });
    return C._items;
  };

  /* Despliegue del abanico desde la boca del cofre.
     Cada recuerdo rompe la pila, sale con impulso, gira apenas y se
     estabiliza con un pequeño asentamiento (como un objeto físico). */
  C.spawn = function () {
    if (!C._items.length) return;
    C._visible = true;
    C._fan.classList.add("is-active");
    var mouth = { x: DATA.CHEST.fan.cx, y: DATA.CHEST.dims.base + DATA.CHEST.dims.lid - 26 };
    C._items.forEach(function (it, i) {
      var el = it.el;
      el.setAttribute("tabindex", "0");
      FX.killTargets(el);
      var dx = mouth.x - it.pos.x;
      var dy = mouth.y - it.pos.y;
      var t0 = 760 + i * 120;
      /* 1. Sale de la boca con impulso (back.out sobreexpulsa el arco) */
      FX.fromTo(el,
        { opacity: 0, scale: 0.1, rotation: 0, x: dx, y: dy },
        { opacity: 1, scale: 1, rotation: it.pos.rotate, x: 0, y: 0 },
        t0, "back.out(2.4)");
      /* 2. Asienta: pequeño rebote y estabilización */
      FX.delayed(function () {
        FX.killTargets(el);
        FX.to(el, { y: -3, scale: 1.03 }, 150, "back.out(3)");
      }, t0 + 90);
      FX.delayed(function () {
        FX.killTargets(el);
        FX.to(el, { y: 0, scale: 1 }, 320, "power1.out");
      }, t0 + 240);
    });
    FX.delayed(function () { if (AUD) AUD.playPaper(); }, 260);
    FX.delayed(function () { if (AUD) AUD.playPaper(); }, 700);
  };

  /* Recogida del abanico antes de cerrar el cofre */
  C.hide = function (onDone) {
    if (!C._items.length) {
      if (onDone) onDone();
      return;
    }
    C._visible = false;
    C._fan.classList.remove("is-active");
    var mouth = { x: DATA.CHEST.fan.cx, y: DATA.CHEST.dims.base + DATA.CHEST.dims.lid - 26 };
    var n = C._items.length;
    var done = 0;
    C._items.forEach(function (it) {
      var el = it.el;
      el.setAttribute("tabindex", "-1");
      FX.killTargets(el);
      FX.to(el,
        { opacity: 0, scale: 0.24, rotation: 0, x: mouth.x - it.pos.x, y: mouth.y - it.pos.y },
        620, "power3.in", function () {
          done++;
          if (done === n && onDone) onDone();
        });
    });
  };

  /* Abre un recuerdo según su tipo */
  C.openItem = function (id) {
    var mem = DATA.get(id);
    if (!mem) return;
    if (AUD) AUD.unlock();
    switch (mem.type) {
      case "photo":
        PH.showPhoto(mem);
        break;
      case "letter":
        MSG.showLetter(mem);
        break;
      case "envelope":
        MSG.showEnvelope(mem);
        break;
      case "note":
        MSG.showNote(mem);
        break;
      case "flower":
        MSG.showFlower(mem);
        break;
      case "object":
        MSG.showObject(mem);
        break;
    }
  };

  C.closeAll = function () {
    if (PH && PH.isOpen()) PH.closePhoto();
    if (MSG && MSG.isOpen()) MSG.close();
  };

  /* Galería de cartas: navegar entre los recuerdos de tipo 'letter' */
  function letterIndexes() {
    return DATA.MEMORIES.map(function (m, i) { return m.type === "letter" ? i : -1; })
      .filter(function (i) { return i >= 0; });
  }

  C.nextLetter = function () {
    var idx = letterIndexes();
    if (!idx.length) return;
    var cur = C._items.findIndex(function (it) { return it.mem.type === "letter" && MSG.isOpen(); });
    var i = idx[(idx.indexOf(cur) + 1) % idx.length];
    if (i >= 0) C.openItem(DATA.MEMORIES[i].id);
  };

  C.previousLetter = function () {
    var idx = letterIndexes();
    if (!idx.length) return;
    var cur = C._items.findIndex(function (it) { return it.mem.type === "letter" && MSG.isOpen(); });
    var pos = idx.indexOf(cur) - 1;
    if (pos < 0) pos = idx.length - 1;
    if (idx[pos] >= 0) C.openItem(DATA.MEMORIES[idx[pos]].id);
  };

  /* Reordena suavemente el abanico (barajar posiciones) */
  C.shuffleLetters = function () {
    if (!C._visible) return;
    var poses = C._items.map(function (it) { return it.pos; });
    poses.reverse();
    C._items.forEach(function (it, i) {
      FX.to(it.el, { rotation: poses[i].rotate, x: 0, y: 0 }, 700, "power3.out");
      it.pos = poses[i];
    });
    if (AUD) AUD.playPaper();
  };

  C.isVisible = function () {
    return C._visible;
  };

  global.Chest = global.Chest || {};
  global.Chest.cards = C;
})(window);
