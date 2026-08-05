/* ── Memory Chest · chest-effects.js ───────────────────────────────
   Capa de animación cinematográfica del cofre. Usa GSAP si está
   disponible (mismo global que el libro, pero sin tocarlo) y cae a
   estilos directos cuando no. Solo transform/opacity para 60 FPS.

   Es el único módulo que conoce las duraciones y curvas: el engine
   orquesta, los efectos animan. */
(function (global) {
  "use strict";

  var GS = global.gsap;
  var REDUCED = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var E = {};

  /* GSAP trabaja en segundos; las configs del cofre están en ms */
  function s(ms) {
    return ms / 1000;
  }

  E.fast = function () {
    return !GS || REDUCED;
  };

  E.set = function (el, props) {
    if (!el) return;
    if (GS) GS.set(el, props);
    else applyPlain(el, props, 0);
  };

  E.to = function (el, props, dur, ease, onDone) {
    if (!el) return null;
    if (!GS) return applyPlain(el, props, dur, onDone);
    if (REDUCED) {
      GS.set(el, props);
      if (onDone) onDone();
      return null;
    }
    return GS.to(el, Object.assign({}, props, {
      duration: s(dur),
      ease: ease || "power2.out",
      onComplete: onDone
    }));
  };

  E.fromTo = function (el, from, to, dur, ease, onDone) {
    if (!el) return null;
    if (!GS) {
      applyPlain(el, to, dur, onDone);
      return null;
    }
    if (REDUCED) {
      GS.set(el, to);
      if (onDone) onDone();
      return null;
    }
    return GS.fromTo(el, from, Object.assign({}, to, {
      duration: s(dur),
      ease: ease || "power2.out",
      onComplete: onDone
    }));
  };

  E.delayed = function (fn, ms) {
    return global.setTimeout(fn, ms);
  };

  E.killTargets = function (el) {
    if (GS && el) GS.killTweensOf(el);
  };

  /* ── Secuencias del cofre ── */

  /* El broche gira y se suelta (desbloqueo) */
  E.lockOff = function (clasp, dur, onDone) {
    E.killTargets(clasp);
    if (E.fast()) {
      E.set(clasp, { rotationX: -78, y: 6, z: -8 });
      if (onDone) onDone();
      return;
    }
    var tl = GS.timeline({ onComplete: onDone });
    tl.to(clasp, { rotationX: -78, y: 6, z: -8, duration: s(dur * 0.55), ease: "power2.in" }, 0)
      .to(clasp, { rotationX: -40, y: 2, z: -8, duration: s(dur * 0.45), ease: "power2.out" });
    return tl;
  };

  /* El broche vuelve a su sitio (bloqueo) */
  E.lockOn = function (clasp, dur, onDone) {
    E.killTargets(clasp);
    E.to(clasp, { rotationX: 0, y: 0, z: 0 }, dur, "power3.out", onDone);
  };

  /* El broche tiembla un instante antes de soltarse (expectativa) */
  E.claspShudder = function (clasp, onDone) {
    E.killTargets(clasp);
    if (E.fast()) {
      if (onDone) onDone();
      return;
    }
    var tl = GS.timeline({ onComplete: onDone });
    tl.to(clasp, { rotationX: -5, duration: 0.05, ease: "power1.inOut" }, 0)
      .to(clasp, { rotationX: 4, duration: 0.06, ease: "power1.inOut" })
      .to(clasp, { rotationX: -6, duration: 0.06, ease: "power1.inOut" })
      .to(clasp, { rotationX: 3, duration: 0.06, ease: "power1.inOut" })
      .to(clasp, { rotationX: 0, duration: 0.05, ease: "power1.out" });
    return tl;
  };

  /* La tapa tensa intentando abrir contra la cerradura, luego se libera */
  E.lidStrain = function (lid, onDone) {
    E.killTargets(lid);
    if (E.fast()) {
      E.set(lid, { rotationX: 0 });
      if (onDone) onDone();
      return;
    }
    var tl = GS.timeline({ onComplete: onDone });
    tl.to(lid, { rotationX: -3, duration: 0.22, ease: "power2.inOut" }, 0)
      .to(lid, { rotationX: -1.5, duration: 0.1, ease: "power1.in" })
      .to(lid, { rotationX: -4, duration: 0.13, ease: "power1.out" });
    return tl;
  };

  /* Tapa: abre desde las bisagras traseras, pesada y con asentamiento */
  E.lidOpen = function (lid, angle, dur, onMid, onDone) {
    E.killTargets(lid);
    if (E.fast()) {
      E.set(lid, { rotationX: angle });
      if (onMid) onMid();
      if (onDone) onDone();
      return;
    }
    var tl = GS.timeline({ onComplete: onDone });
    tl.to(lid, { rotationX: angle, duration: s(dur), ease: "power3.inOut" }, 0)
      .call(function () { if (onMid) onMid(); }, [], s(dur * 0.45))
      .to(lid, { rotationX: angle - 1.6, duration: 0.2, ease: "sine.inOut" })
      .to(lid, { rotationX: angle, duration: 0.26, ease: "sine.inOut" });
    return tl;
  };

  E.lidClose = function (lid, angle, dur, onMid, onDone) {
    E.killTargets(lid);
    if (E.fast()) {
      E.set(lid, { rotationX: 0 });
      if (onMid) onMid();
      if (onDone) onDone();
      return;
    }
    var tl = GS.timeline({ onComplete: onDone });
    tl.to(lid, { rotationX: 0, duration: s(dur), ease: "power2.inOut" }, 0)
      .call(function () { if (onMid) onMid(); }, [], s(dur * 0.55));
    return tl;
  };

  /* Luz interior */
  E.glowIn = function (glow, dur, onDone) {
    E.to(glow, { opacity: 1 }, dur, "power1.out", onDone);
  };
  E.glowOut = function (glow, dur, onDone) {
    E.to(glow, { opacity: 0 }, dur, "power1.in", onDone);
  };

  /* Haz de luz cálido: entra y sale con el cofre */
  E.lightIn = function (el, dur, onDone) {
    E.fromTo(el, { opacity: 0 }, { opacity: 1 }, dur, "power1.out", onDone);
  };
  E.lightOut = function (el, dur, onDone) {
    E.to(el, { opacity: 0 }, dur, "power1.in", onDone);
  };

  /* Bloom: pulso dorado al abrir, luego se asienta */
  E.bloomIn = function (el, dur, onDone) {
    E.fromTo(el, { opacity: 0, scale: 0.6 }, { opacity: 0.75, scale: 1.12 }, dur, "power2.out", function () {
      if (onDone) onDone();
    });
  };
  E.bloomSettle = function (el, dur) {
    E.to(el, { opacity: 0.4, scale: 1 }, dur, "power1.inOut");
  };
  E.bloomOut = function (el, dur, onDone) {
    E.to(el, { opacity: 0, scale: 0.8 }, dur, "power2.in", onDone);
  };

  /* Destello de cámara: sube y se funde al encender la luz interior */
  E.flash = function (el, dur, onDone) {
    if (!el) return;
    E.killTargets(el);
    if (E.fast()) {
      E.set(el, { opacity: 0 });
      if (onDone) onDone();
      return;
    }
    var tl = GS.timeline({ onComplete: onDone });
    tl.fromTo(el, { opacity: 0 }, { opacity: 0.55, duration: s(dur * 0.4), ease: "power2.in" }, 0)
      .to(el, { opacity: 0, duration: s(dur * 0.6), ease: "power1.out" });
    return tl;
  };

  /* Dolly de cámara: zoom suave del escenario (abre y cierra) */
  E.stageDolly = function (stage, scale, dur, ease, onDone) {
    if (!stage) return;
    E.killTargets(stage);
    E.to(stage, { scale: scale }, dur, ease || "power2.out", onDone);
  };

  /* Sombra del cofre: se ensancha y suaviza al abrir */
  E.shadowOpen = function (shadow, dur) {
    E.to(shadow, { scaleX: 1.22, opacity: 0.42 }, dur, "power1.inOut");
  };
  E.shadowClose = function (shadow, dur) {
    E.to(shadow, { scaleX: 1, opacity: 1 }, dur, "power1.inOut");
  };

  /* Brillo del cuero que sigue al cursor (solo vars CSS, barato) */
  E.setSheen = function (stage, x, y) {
    if (!stage) return;
    stage.style.setProperty("--mc-mx", x.toFixed(2) + "%");
    stage.style.setProperty("--mc-my", y.toFixed(2) + "%");
  };

  /* Parallax de tapa cerrada: se inclina apenas hacia el cursor.
     Solo se usa con el cofre en reposo; open/close matan el tween
     (killTargets) antes de tomar el control de la tapa. */
  E.lidParallax = function (lid, nx, ny) {
    if (!lid) return;
    E.killTargets(lid);
    E.to(lid, { rotationY: nx * 2.6, rotationX: ny * -1.8 }, 480, "power1.out");
  };
  E.lidReset = function (lid) {
    if (!lid) return;
    E.killTargets(lid);
    E.to(lid, { rotationX: 0, rotationY: 0 }, 600, "power2.out");
  };

  /* Aparición/desaparición genérica */
  E.fadeIn = function (el, dur, onDone) {
    E.to(el, { opacity: 1 }, dur, "power1.out", onDone);
  };
  E.fadeOut = function (el, dur, onDone) {
    E.to(el, { opacity: 0 }, dur, "power1.in", onDone);
  };

  function applyPlain(el, props, dur, onDone) {
    var tr = [], others = [];
    Object.keys(props).forEach(function (k) {
      if (k === "x" || k === "y" || k === "z" ||
          k === "rotationX" || k === "rotationY" || k === "rotation" ||
          k === "scale" || k === "scaleX" || k === "scaleY" || k === "opacity") {
        if (k === "x") tr.push("translate3d(" + props[k] + "px,0,0)");
        else if (k === "y") tr.push("translate3d(0," + props[k] + "px,0)");
        else if (k === "z") tr.push("translateZ(" + props[k] + "px)");
        else if (k === "opacity") others.push("opacity:" + props[k]);
        else if (k === "rotation") tr.push("rotate(" + props[k] + "deg)");
        else if (k === "rotationX") tr.push("rotateX(" + props[k] + "deg)");
        else if (k === "rotationY") tr.push("rotateY(" + props[k] + "deg)");
        else if (k === "scale") tr.push("scale(" + props[k] + ")");
        else if (k === "scaleX") tr.push("scaleX(" + props[k] + ")");
        else if (k === "scaleY") tr.push("scaleY(" + props[k] + ")");
      } else {
        others.push(k + ":" + props[k]);
      }
    });
    el.style.transition = dur ? "transform " + dur + "ms cubic-bezier(.65,0,.35,1), opacity " + dur + "ms ease" : "none";
    el.style.transform = tr.join(" ");
    if (others.length) el.style.cssText += ";" + others.join(";");
    if (dur && onDone) global.setTimeout(onDone, dur);
  }

  global.Chest = global.Chest || {};
  global.Chest.effects = E;
})(window);
