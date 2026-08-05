/* ── Memory Chest · chest-engine.js ─────────────────────────────────
   Motor del cofre: orquesta el orden exacto de cada secuencia
   (broche → bisagras → luz → partículas → abanico, y el cierre).
   No toca DOM directamente: habla con renderer, effects, audio,
   particles, cards y ui. Mantiene el estado de la máquina. */
(function (global) {
  "use strict";

  var DATA = global.Chest && global.Chest.data;
  var RENDER = global.Chest && global.Chest.renderer;
  var FX = global.Chest && global.Chest.effects;
  var AUD = global.Chest && global.Chest.audio;
  var PARTS = global.Chest && global.Chest.particles;
  var CARDS = global.Chest && global.Chest.cards;
  var MSG = global.Chest && global.Chest.messages;
  var PH = global.Chest && global.Chest.photos;
  var UI = global.Chest && global.Chest.ui;
  var UI_REF = function () {
    return global.Chest && global.Chest.ui || UI;
  };

  var E = {
    _root: null,
    _refs: null,
    _state: "closed",   /* closed | opening | open | closing */
    _locked: true
  };

  E.state = function () {
    return E._state;
  };

  E.isLocked = function () {
    return E._locked;
  };

  E.init = function (root) {
    E._root = root;
    if (!RENDER) return;
    E._refs = RENDER.build(root);

    if (PARTS) PARTS.setLayer(E._refs.particles);
    if (CARDS) CARDS.setFan(E._refs.fan);
    if (MSG) MSG.setLayer(E._refs.modals);
    if (PH) PH.setLayer(E._refs.modals);
    if (CARDS) CARDS.buildFan();

    if (UI_REF()) UI_REF().init(E._refs, E);
    if (AUD) AUD.setVolume(0.9);

    E._applyAria(false);
    return E._refs;
  };

  E.toggle = function () {
    if (E._state === "open") E.close();
    else if (E._state === "closed") E.open();
  };

  /* Secuencia completa de apertura */
  E.open = function () {
    if (E._state !== "closed" || !E._refs) return;
    if (AUD) AUD.unlock();
    E._state = "opening";
    E._applyAria(true);

    var c = DATA.CHEST;
    var fast = FX.fast();

    FX.shadowOpen(E._refs.shadow, c.glowIn);
    if (E._refs.light) FX.lightIn(E._refs.light, c.glowIn * 0.9);
    if (E._refs.bloom) {
      FX.bloomIn(E._refs.bloom, c.glowIn * 0.7, function () {
        if (E._refs.bloom) FX.bloomSettle(E._refs.bloom, 900);
      });
    }
    /* Cámara: dolly de entrada y destello al encender la luz interior */
    if (E._refs.stage) FX.stageDolly(E._refs.stage, 1.03, c.glowIn * 1.1, "power2.out");

    /* 1. Pausa de expectativa antes de tocar el broche */
    FX.delayed(function () {
      if (E._state !== "opening") return;
      /* 2. El broche tiembla y suena el chasquido metálico */
      if (AUD && AUD.playOpen) AUD.playOpen();
      FX.claspShudder(E._refs.clasp, function () {
        if (E._state !== "opening") return;
        FX.lockOff(E._refs.clasp, c.lockSpeed, function () {
          if (E._state !== "opening") return;
          /* 3. La tapa tensa contra la cerradura y se libera */
          FX.lidStrain(E._refs.lid, function () {
            if (E._state !== "opening") return;
            var cx = c.fan.cx, cy = c.dims.lid + c.dims.base - 30;
            if (PARTS) { PARTS.spawnDust(cx, cy, 10); PARTS.spawnSparkles(cx, cy, 6); }
            /* 4. Bisagras trabajan: la tapa abre lenta y pesada */
            FX.lidOpen(E._refs.lid, c.lidAngle, fast ? 1 : c.hingeSpeed * 1.12, function () {
              /* Mitad de la apertura: luz cálida + partículas */
              E._refs.root.classList.add("is-open");
              FX.glowIn(E._refs.glow, fast ? 1 : c.glowIn);
              if (E._refs.flash) FX.flash(E._refs.flash, fast ? 1 : c.glowIn * 0.9);
              if (PARTS) {
                PARTS.spawnGoldenLight(cx, cy, 9);
                PARTS.spawnDust(cx, cy, 12);
                PARTS.spawnSparkles(cx, cy, 8);
                FX.delayed(function () { PARTS.spawnPetals(cx, cy, 8); }, 500);
              }
            }, function () {
              /* 5. Se revelan los recuerdos */
              E._state = "open";
              if (CARDS) CARDS.spawn();
            });
          });
        });
      });
    }, fast ? 0 : 240);
  };

  /* Secuencia completa de cierre */
  E.close = function () {
    if (E._state !== "open" || !E._refs) return;
    E._state = "closing";
    E._applyAria(false);

    var c = DATA.CHEST;
    var fast = FX.fast();

    if (CARDS) CARDS.closeAll();
    if (AUD && AUD.playCloseScene) AUD.playCloseScene();

    if (CARDS) {
      CARDS.hide(function () {
        FX.lidClose(E._refs.lid, c.lidAngle, fast ? 1 : c.hingeSpeed, function () {
          /* Mitad del cierre: la luz se apaga */
          FX.glowOut(E._refs.glow, fast ? 1 : c.glowIn);
          if (E._refs.light) FX.lightOut(E._refs.light, fast ? 1 : c.glowIn);
          if (E._refs.bloom) FX.bloomOut(E._refs.bloom, fast ? 1 : c.glowIn);
        }, function () {
          E._refs.root.classList.remove("is-open");
          FX.shadowClose(E._refs.shadow, fast ? 1 : c.glowIn);
          FX.lockOn(E._refs.clasp, fast ? 1 : c.lockSpeed);
          if (E._refs.stage) FX.stageDolly(E._refs.stage, 1, c.glowIn * 1.1, "power2.inOut");
          E._state = "closed";
          E._locked = true;
          if (PARTS) PARTS.clearParticles();
        });
      });
    } else {
      E._refs.root.classList.remove("is-open");
      E._state = "closed";
    }
  };

  /* Bloquea/desbloquea solo el broche (sin abrir el cofre) */
  E.unlock = function () {
    if (!E._refs) return;
    E._locked = false;
    if (AUD) AUD.playLock();
    FX.lockOff(E._refs.clasp, DATA.CHEST.lockSpeed);
  };

  E.lock = function () {
    if (!E._refs) return;
    E._locked = true;
    if (AUD) AUD.playClose();
    FX.lockOn(E._refs.clasp, DATA.CHEST.lockSpeed);
  };

  /* Esc es la salida universal: primero ventanas, luego el cofre */
  E.handleEscape = function () {
    if (MSG && MSG.isOpen()) { MSG.close(); return; }
    if (PH && PH.isOpen()) { PH.closePhoto(); return; }
    if (E._state === "open") E.close();
  };

  E._applyAria = function (isOpen) {
    if (E._refs && E._refs.chest) {
      E._refs.chest.setAttribute("aria-expanded", isOpen ? "true" : "false");
    }
  };

  E.destroy = function () {
    if (CARDS) CARDS.closeAll();
    if (PARTS) PARTS.clearParticles();
    if (E._refs) {
      FX.killTargets(E._refs.lid);
      FX.killTargets(E._refs.clasp);
      FX.killTargets(E._refs.glow);
      FX.killTargets(E._refs.shadow);
    }
    if (AUD) AUD.destroy();
    if (UI_REF()) UI_REF().disconnect();
    if (RENDER) RENDER.remove(E._root);
    E._refs = null;
    E._state = "closed";
  };

  global.Chest = global.Chest || {};
  global.Chest.engine = E;
})(window);
