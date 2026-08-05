/* ── Memory Chest · chest-photos.js ────────────────────────────────
   Fotografías tipo polaroid: se abren como una foto física, con zoom,
   rotación y cierre. Cada foto llega con una pequeña inclinación,
   como si la hubieran dejado dentro del cofre. */
(function (global) {
  "use strict";

  var U = global.Chest && global.Chest.utils;
  var AUD = global.Chest && global.Chest.audio;
  var FX = global.Chest && global.Chest.effects;
  var MSG = global.Chest && global.Chest.messages;

  var P = {
    _layer: null,
    _open: false,
    _zoom: 1,
    _rot: -2,
    _img: null
  };

  P.setLayer = function (layer) {
    P._layer = layer;
  };

  function button(label, icon, onClick) {
    return U.el("button", "memory-chest__photo-btn", {
      type: "button",
      "aria-label": label,
      title: label,
      on: { click: onClick }
    }, [U.el("i", icon, { "aria-hidden": "true" })]);
  }

  P.showPhoto = function (mem) {
    if (MSG) MSG.close();
    if (P._open) P.closePhoto();
    var wrap = U.el("div", "memory-chest__modal-wrap");
    var card = U.el("div", "memory-chest__modal memory-chest__modal--photo");
    var close = U.el("button", "memory-chest__modal-close", {
      type: "button",
      "aria-label": "Cerrar fotografía",
      title: "Cerrar"
    }, [U.el("i", "fa-solid fa-xmark", { "aria-hidden": "true" })]);

    var pol = U.el("div", "memory-chest__polaroid");
    P._img = U.el("img", "memory-chest__polaroid-img", {
      src: mem.image,
      alt: mem.caption || mem.title,
      loading: "lazy"
    });
    U.mount(pol, [
      P._img,
      U.el("div", "memory-chest__polaroid-caption", { text: mem.caption || "" })
    ]);

    var tools = U.el("div", "memory-chest__photo-tools", null, [
      button("Acercar", "fa-solid fa-plus", function () { P.zoomPhoto(P._zoom + 0.4); }),
      button("Alejar", "fa-solid fa-minus", function () { P.zoomPhoto(P._zoom - 0.4); }),
      button("Rotar", "fa-solid fa-rotate-right", function () { P.rotatePhoto(P._rot + 12); }),
      button("Cerrar", "fa-solid fa-xmark", function () { P.closePhoto(); })
    ]);

    U.mount(card, [close, pol, tools]);
    U.mount(wrap, [U.el("div", "memory-chest__modal-backdrop", { "aria-hidden": "true" }), card]);
    P._layer.appendChild(wrap);

    P._open = true;
    P._zoom = 1;
    P._rot = -2 + Math.random() * 4 - 2;
    applyTransform();
    close.addEventListener("click", function (e) {
      e.stopPropagation();
      P.closePhoto();
    });
    wrap.addEventListener("click", function (e) {
      if (e.target === wrap || e.target.classList.contains("memory-chest__modal-backdrop")) P.closePhoto();
    });

    wrap.classList.add("is-open");
    /* Como si alguien la sacara del cofre: sale desde abajo, se levanta
       y se estabiliza en su inclinación natural */
    FX.fromTo(card, { opacity: 0, scale: 0.92, y: 30 }, { opacity: 1, scale: 1, y: 0 }, 420, "power3.out", function () {
      FX.delayed(function () { if (close && close.focus) close.focus(); }, 60);
    });
    FX.fromTo(pol,
      { opacity: 0, y: 64, rotationX: 55, rotation: -9, scale: 0.94 },
      { opacity: 1, y: 0, rotationX: 0, rotation: P._rot, scale: 1 },
      620, "power3.out", function () {
        /* Se balancea apenas y se asienta */
        FX.to(pol, { rotation: P._rot - 1.6, y: -2 }, 520, "back.out(2.4)");
      });
    FX.delayed(function () {
      FX.to(pol, { rotation: P._rot, y: 0 }, 340, "power1.out");
    }, 620 + 500);
    if (AUD) AUD.playPaper();
    FX.delayed(function () { if (AUD && AUD.playGlass) AUD.playGlass(); }, 260);
  };

  function applyTransform() {
    if (!P._img) return;
    var pol = P._img.parentElement;
    pol.style.transform = "rotate(" + P._rot.toFixed(1) + "deg) scale(" + P._zoom.toFixed(2) + ")";
  }

  P.zoomPhoto = function (scale) {
    P._zoom = U.clamp(scale, 1, 2.6);
    applyTransform();
    if (AUD) AUD.playLeather();
  };

  P.rotatePhoto = function (deg) {
    P._rot = deg;
    applyTransform();
    if (AUD) AUD.playPaper();
  };

  P.closePhoto = function () {
    if (!P._open || !P._layer) return;
    var wraps = P._layer.querySelectorAll(".memory-chest__modal-wrap.is-open");
    var last = wraps[wraps.length - 1];
    if (last) {
      last.classList.remove("is-open");
      var card = last.querySelector(".memory-chest__modal");
      FX.killTargets(card);
      FX.to(card, { opacity: 0, scale: 0.94, y: 8 }, 240, "power2.in", function () {
        if (last.parentNode) last.parentNode.removeChild(last);
      });
    }
    P._open = false;
    if (AUD) AUD.playPaper();
    if (P.onClose) P.onClose();
  };

  P.isOpen = function () {
    return P._open;
  };

  global.Chest = global.Chest || {};
  global.Chest.photos = P;
})(window);
