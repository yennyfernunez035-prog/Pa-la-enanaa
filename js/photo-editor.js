/* ── Editor de la fotografía de la contraportada ──
   Módulo independiente (no toca js/script.js).
   Permite ajustar la foto de la contraportada: moverla, hacer zoom y
   centrarla, con persistencia en localStorage. Si COVER_PHOTO_EDITOR es
   false la interfaz desaparece por completo y solo se aplican los últimos
   valores guardados (así el usuario final nunca ve los controles). */

(function () {
  "use strict";

  /* Activa/desactiva la interfaz de edición (true = solo desarrollo) */
  const COVER_PHOTO_EDITOR = true;

  const STORAGE_KEY = "libro-enana.back-photo";
  const MIN_SCALE = 1;     /* nunca menos de 1: no pueden verse espacios en blanco */
  const MAX_SCALE = 5;
  const ZOOM_STEP = 1.15;  /* factor de zoom de los botones + / - */
  const MOVE_STEP = 16;    /* píxeles que avanza cada flecha */
  const POLL_MS = 400;     /* espera a que el marco sea visible para medir */
  const POLL_LIMIT = 50;
  const SAVE_DELAY = 150;

  var frame = document.querySelector(".book__back-photo-frame");
  if (!frame) return;
  var img = frame.querySelector("img");
  if (!img) return;

  var state = { scale: 1, tx: 0, ty: 0 };   /* ajuste actual en píxeles */
  var W = 0, H = 0;                          /* tamaño del marco (sin transform) */
  var appliedOnce = false;
  var dragging = false;
  var lastX = 0, lastY = 0;
  var saveTimer = null;

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  /* Lee los valores guardados como desplazamientos normalizados (-1..1)
     para que el ajuste no dependa del tamaño de la ventana. */
  function loadSaved() {
    try {
      var d = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (d && isFinite(d.scale) && isFinite(d.x) && isFinite(d.y)) {
        return {
          scale: clamp(Number(d.scale), MIN_SCALE, MAX_SCALE),
          x: clamp(Number(d.x), -1, 1),
          y: clamp(Number(d.y), -1, 1)
        };
      }
    } catch (e) { /* sin valores previos */ }
    return { scale: 1, x: 0, y: 0 };
  }

  var saved = loadSaved();

  /* offsetWidth/Height ignoran transform, así mido el tamaño real del marco */
  function measure() {
    var w = img.offsetWidth, h = img.offsetHeight;
    if (w > 0 && h > 0) {
      W = w; H = h;
      return true;
    }
    return false;
  }

  /* Desplazamiento máximo permitido para que la foto siempre cubra el marco */
  function bounds() {
    var s = state.scale;
    return { maxX: (W * (s - 1)) / 2, maxY: (H * (s - 1)) / 2 };
  }

  function apply() {
    if (!W || !H) return;
    var b = bounds();
    state.tx = clamp(state.tx, -b.maxX, b.maxX);
    state.ty = clamp(state.ty, -b.maxY, b.maxY);
    img.style.transform = "translate(" + state.tx + "px, " + state.ty + "px) scale(" + state.scale + ")";
    img.classList.toggle("is-cropped", state.scale > 1.001 || Math.abs(state.tx) > 0.5 || Math.abs(state.ty) > 0.5);
    scheduleSave();
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var b = bounds();
      var nx = b.maxX > 0 ? state.tx / b.maxX : 0;
      var ny = b.maxY > 0 ? state.ty / b.maxY : 0;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ x: nx, y: ny, scale: state.scale }));
      } catch (e) { /* almacenamiento no disponible */ }
    }, SAVE_DELAY);
  }

  /* Aplica los valores guardados la primera vez que el marco es medible */
  function applySaved() {
    if (!W || !H || appliedOnce) return;
    appliedOnce = true;
    state.scale = saved.scale;
    var b = bounds();
    state.tx = saved.x * b.maxX;
    state.ty = saved.y * b.maxY;
    apply();
  }

  /* Centro visual del marco (la imagen sin transformar queda centrada aquí) */
  function center() {
    var r = frame.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  /* Zoom manteniendo bajo el cursor el mismo punto de la foto */
  function zoomBy(factor, clientX, clientY) {
    var ns = clamp(state.scale * factor, MIN_SCALE, MAX_SCALE);
    if (ns === state.scale) return;
    var c = center();
    var r = 1 - ns / state.scale;
    if (isFinite(clientX)) {
      state.tx = state.tx + (clientX - c.x - state.tx) * r;
      state.ty = state.ty + (clientY - c.y - state.ty) * r;
    }
    state.scale = ns;
    apply();
  }

  /* Rueda del ratón = zoom (con suavidad), sin que scrollee la página */
  frame.addEventListener("wheel", function (e) {
    if (!COVER_PHOTO_EDITOR) return;
    if (!measure()) return;
    e.preventDefault();
    zoomBy(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY);
  }, { passive: false });

  /* Arrastrar = mover la fotografía */
  frame.addEventListener("pointerdown", function (e) {
    if (!COVER_PHOTO_EDITOR) return;
    if (e.target.closest(".book__back-photo-editor")) return;
    if (e.button !== 0) return;
    if (!measure()) return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    frame.classList.add("is-dragging");
    try { frame.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
    e.preventDefault();
  });

  frame.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    state.tx += e.clientX - lastX;
    state.ty += e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    apply();
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    frame.classList.remove("is-dragging");
  }
  frame.addEventListener("pointerup", endDrag);
  frame.addEventListener("pointercancel", endDrag);

  /* Botones de la barra de herramientas */
  var toolbar = frame.querySelector(".book__back-photo-editor");
  if (toolbar) {
    toolbar.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-action]");
      if (!btn) return;
      if (!measure()) return;
      var action = btn.getAttribute("data-action");
      if (action === "up") {
        state.ty -= MOVE_STEP;
      } else if (action === "down") {
        state.ty += MOVE_STEP;
      } else if (action === "left") {
        state.tx -= MOVE_STEP;
      } else if (action === "right") {
        state.tx += MOVE_STEP;
      } else if (action === "zoom-in") {
        zoomBy(ZOOM_STEP, NaN, NaN);
        return;
      } else if (action === "zoom-out") {
        zoomBy(1 / ZOOM_STEP, NaN, NaN);
        return;
      } else if (action === "center") {
        state.tx = 0;
        state.ty = 0;
      }
      apply();
    });
  }

  function init() {
    if (COVER_PHOTO_EDITOR) {
      frame.classList.add("is-editor");
    }
    if (measure()) {
      applySaved();
    } else {
      var tries = 0;
      var poll = setInterval(function () {
        if (measure() || ++tries >= POLL_LIMIT) {
          clearInterval(poll);
          applySaved();
        }
      }, POLL_MS);
    }
    window.addEventListener("resize", function () {
      if (measure()) apply();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
