/* ── Memory Chest · chest-particles.js ─────────────────────────────
   Partículas del cofre: polvo dorado, pétalos secos, brillos y luz
   cálida. Pool de elementos DOM reutilizados + un solo bucle rAF.
   Animación solo con transform/opacity (translate3d) para 60 FPS. */
(function (global) {
  "use strict";

  var U = global.Chest && global.Chest.utils;

  var P = {
    _pool: [],
    _active: [],
    _raf: 0,
    _layer: null
  };

  /* Parámetros de cada tipo de partícula */
  var KINDS = {
    dust:    { cls: "memory-chest__particle memory-chest__particle--dust",    size: 2.5, life: 2600, gravity: 12,  drift: 30 },
    petal:   { cls: "memory-chest__particle memory-chest__particle--petal",   size: 7,   life: 4200, gravity: 30,  drift: 60 },
    sparkle: { cls: "memory-chest__particle memory-chest__particle--sparkle", size: 4,   life: 1800, gravity: 4,   drift: 10 },
    light:   { cls: "memory-chest__particle memory-chest__particle--light",   size: 11,  life: 3400, gravity: -14, drift: 20 }
  };

  function obtain() {
    if (P._pool.length) return P._pool.pop();
    var el = U.el("span", "memory-chest__particle");
    P._layer && P._layer.appendChild(el);
    return el;
  }

  function release(el) {
    el.style.opacity = "0";
    el.style.transform = "";
    if (P._pool.length < 90) P._pool.push(el);
  }

  /* Emite n partículas desde (x, y) relativas a la capa */
  function emit(kind, x, y, n, spread) {
    var k = KINDS[kind];
    if (!k || !P._layer) return;
    if (U.prefersReduced()) return;
    var i;
    for (i = 0; i < n; i++) {
      var el = obtain();
      el.className = k.cls;
      var ang = Math.random() * Math.PI * 2;
      var sp = U.rand(0.4, 1) * (spread || 40);
      var size = k.size * U.rand(0.7, 1.35);
      el.style.width = size + "px";
      el.style.height = (kind === "petal" ? size * 0.55 : size) + "px";
      P._active.push({
        el: el,
        x: x,
        y: y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - (k.gravity < 0 ? 6 : 2),
        gravity: k.gravity,
        drift: k.drift * U.rand(-1, 1),
        rot: U.rand(-160, 160),
        vr: U.rand(-120, 120),
        born: U.now(),
        life: k.life * U.rand(0.8, 1.25),
        fade: 1
      });
    }
    if (!P._raf) P._raf = global.requestAnimationFrame(tick);
  }

  function tick() {
    var now = U.now();
    var alive = [];
    var i, p;
    for (i = 0; i < P._active.length; i++) {
      p = P._active[i];
      var age = now - p.born;
      if (age >= p.life) {
        release(p.el);
        continue;
      }
      var dt = 16 / 1000;
      p.vy += p.gravity * dt;
      p.vx += p.drift * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      var t = age / p.life;
      var o = t < 0.15 ? t / 0.15 : (1 - t) / 0.85;
      p.fade = Math.max(0, Math.min(1, o));
      p.el.style.opacity = String(p.fade);
      p.el.style.transform =
        "translate3d(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px,0) " +
        "rotate(" + p.rot.toFixed(1) + "deg) scale(" + (1 - t * 0.6).toFixed(3) + ")";
      alive.push(p);
    }
    P._active = alive;
    P._raf = P._active.length ? global.requestAnimationFrame(tick) : 0;
  }

  P.setLayer = function (layer) {
    P._layer = layer;
  };

  /* Área del cofre como punto de origen (centro de la boca) */
  P.spawnDust = function (x, y, n) {
    emit("dust", x, y, n || 14, 44);
  };
  P.spawnPetals = function (x, y, n) {
    emit("petal", x, y, n || 10, 52);
  };
  P.spawnSparkles = function (x, y, n) {
    emit("sparkle", x, y, n || 8, 34);
  };
  P.spawnGoldenLight = function (x, y, n) {
    emit("light", x, y, n || 9, 26);
  };

  P.clearParticles = function () {
    var i;
    for (i = 0; i < P._active.length; i++) {
      release(P._active[i].el);
    }
    P._active = [];
    if (P._raf) {
      global.cancelAnimationFrame(P._raf);
      P._raf = 0;
    }
  };

  P.poolSize = function () {
    return P._pool.length;
  };

  global.Chest = global.Chest || {};
  global.Chest.particles = P;
})(window);
