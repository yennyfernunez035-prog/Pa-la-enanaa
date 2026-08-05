/* ── Memory Chest · chest-utils.js ─────────────────────────────────
   Utilidades HTML y matemáticas del sistema de recuerdos.
   Sistema independiente: no toca el motor del libro ni flowers.js.
   Solo se expone el objeto `Chest` (interno); la API pública es
   `window.MemoryChestSystem` (chest.js). */
(function (global) {
  "use strict";

  var U = {};

  /* Crea un elemento. children puede ser: string (texto), nodo, o array. */
  U.el = function (tag, className, attrs, children) {
    var n = global.document.createElement(tag);
    if (className) n.className = className;
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
      if (v == null) return;
      if (k === "on") {
        Object.keys(v).forEach(function (ek) { n.addEventListener(ek, v[ek]); });
      } else if (k === "dataset") {
          Object.keys(v).forEach(function (dk) { n.dataset[dk] = v[dk]; });
        } else if (k === "text") {
          n.textContent = v;
        } else if (k.slice(0, 2) === "on") {
          n.addEventListener(k.slice(2), v);
        } else {
          n.setAttribute(k, v);
        }
      });
    }
    if (children != null) U.mount(n, children);
    return n;
  };

  /* Añade texto/nodos al final de un elemento */
  U.mount = function (parent, children) {
    if (!children) return parent;
    var list = Array.isArray(children) ? children : [children];
    list.forEach(function (ch) {
      if (ch == null) return;
      parent.appendChild(typeof ch === "string" ? U.text(ch) : ch);
    });
    return parent;
  };

  U.text = function (str) {
    return global.document.createTextNode(str);
  };

  U.clear = function (el) {
    while (el.firstChild) el.removeChild(el.firstChild);
    return el;
  };

  U.clamp = function (v, a, b) {
    return Math.max(a, Math.min(b, v));
  };

  U.rand = function (a, b) {
    return a + Math.random() * (b - a);
  };

  U.pick = function (arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  };

  U.deg2rad = function (d) {
    return d * Math.PI / 180;
  };

  U.now = function () {
    return typeof performance !== "undefined" ? performance.now() : Date.now();
  };

  U.prefersReduced = function () {
    return !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
  };

  U.on = function (el, type, fn) {
    if (el) el.addEventListener(type, fn);
  };

  U.off = function (el, type, fn) {
    if (el) el.removeEventListener(type, fn);
  };

  /* Debounce simple para resize/hover */
  U.debounce = function (fn, wait) {
    var t = 0;
    return function () {
      var self = this, args = arguments;
      global.clearTimeout(t);
      t = global.setTimeout(function () { fn.apply(self, args); }, wait);
    };
  };

  /* Traduce un índice (fan) a una posición/rotación fija dentro del arco */
  U.arcPosition = function (index, count, cx, cy) {
    var span = Math.min(200, (count - 1) * 40);
    var left = -span / 2 + (index / Math.max(1, count - 1)) * span;
    var t = (index - (count - 1) / 2) / Math.max(1, count - 1);
    var y = cy - Math.abs(t) * 44;
    var rot = -t * 44;
    return { x: cx + left, y: y, rotate: rot };
  };

  global.Chest = global.Chest || {};
  global.Chest.utils = U;
})(window);
