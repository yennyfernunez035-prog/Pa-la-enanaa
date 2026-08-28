/* ── AudioManager: audio premium del libro (Web Audio, sin archivos) ──
   Sistema profesional: un único AudioContext reutilizado, buffers de ruido
   precargados una sola vez, control de volumen y mute, anti-duplicados por
   tipo y limpieza de nodos al terminar. Capa adicional: no toca el motor.

   API:
      AudioManager.play(tipo, { pitch })  → 'turn' | 'bloom' | 'fold'
                                             | 'letterOpen' | 'letterClose'
                                             | 'hover' | 'click'
                                             | 'boxTension' | 'boxRibbon'
                                             | 'boxLid' | 'boxLidSettle'
                                              | 'boxGlow' | 'boxCard' | 'boxCardLand'
                                              | 'boxPaper' | 'boxWall'
     AudioManager.unlock()               → crea/reactiva el contexto (gesto)
     AudioManager.setVolume(v)           → 0..1
     AudioManager.toggleMute()           → devuelve el nuevo estado
     AudioManager.isMuted()
     AudioManager.destroy()              → cierra el contexto (limpieza) */
(function (global) {
  "use strict";

  var AC = global.AudioContext || global.webkitAudioContext;
  if (!AC) return;

  var M = {
    _ctx: null,
    _master: null,
    _noise: null,
    _volume: 1,
    _muted: false,
    _gates: {}
  };

  function ctx() {
    if (M._ctx) return M._ctx;
    try {
      var c = new AC();
      var master = c.createGain();
      master.gain.value = M._muted ? 0 : M._volume;
      master.connect(c.destination);
      M._ctx = c;
      M._master = master;
    } catch (e) {
      M._ctx = null;
    }
    return M._ctx;
  }

  function t() {
    return M._ctx ? M._ctx.currentTime : 0;
  }

  function unlock() {
    var c = ctx();
    if (c && c.state === "suspended" && c.resume) {
      c.resume().catch(function () {});
    }
    return c;
  }

  /* Ruido blanco precargado (2 s) — un solo buffer compartido */
  function noiseBuf() {
    var c = ctx();
    if (!c) return null;
    if (M._noise) return M._noise;
    var len = Math.floor(c.sampleRate * 2);
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i += 1) d[i] = Math.random() * 2 - 1;
    M._noise = buf;
    return buf;
  }

  function gate(type, minGap) {
    var nowMs = (typeof performance !== "undefined" ? performance.now() : Date.now());
    if (M._gates[type] && nowMs - M._gates[type] < minGap) return true;
    M._gates[type] = nowMs;
    return false;
  }

  /* Tono sintetizado con envolvente suave. Libera los nodos al terminar. */
  function tone(o) {
    var c = ctx();
    if (!c) return;
    var t0 = t() + (o.delay || 0);
    var dur = o.dur;
    var osc = c.createOscillator();
    var g = c.createGain();
    var endF = o.freqEnd || o.freq;
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(Math.max(1, o.freq), t0);
    if (endF !== o.freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endF), t0 + dur);
    var atk = o.attack || 0.006;
    var rel = o.release || dur * 0.55;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(o.vol, t0 + atk);
    g.gain.setValueAtTime(o.vol, t0 + Math.max(atk, dur - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(M._master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.06);
    osc.onended = function () {
      try { osc.disconnect(); g.disconnect(); } catch (e) {}
    };
  }

  /* Ruido filtrado (aire/papel) con envolvente. Libera los nodos al terminar. */
  function noise(o) {
    var c = ctx();
    if (!c) return;
    var t0 = t() + (o.delay || 0);
    var dur = o.dur;
    var src = c.createBufferSource();
    src.buffer = noiseBuf();
    src.loop = true;
    var f = c.createBiquadFilter();
    f.type = o.type || "bandpass";
    f.frequency.setValueAtTime(o.freq || 1200, t0);
    if (o.freqEnd) f.frequency.exponentialRampToValueAtTime(o.freqEnd, t0 + dur);
    f.Q.value = o.q || 1.2;
    var g = c.createGain();
    var atk = o.attack || 0.02;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(o.vol, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(M._master);
    src.start(t0);
    src.stop(t0 + dur + 0.06);
    src.onended = function () {
      try { src.disconnect(); f.disconnect(); g.disconnect(); } catch (e) {}
    };
  }

  /* ── Sonido de pasar hoja: mezcla multicapa de papel grueso (crujido del
        lomo + fricción + aire + golpe de aterrizaje), con variación sutil
        en cada hoja para que ninguna suene exactamente igual ── */
  function turn() {
    if (gate("turn", 90)) return;
    unlock();

    /* Cada hoja suena distinta: jitter de ±10 % en tono/duración y una
       acentuación aleatoria del golpe de aterrizaje. */
    var j = 0.9 + Math.random() * 0.2;
    var louderLand = Math.random() < 0.35;

    /* Crujido del lomo: el papel se despega de la costura */
    noise({ type: "lowpass", freq: 190 * j, freqEnd: 95, q: 0.8, dur: 0.14, vol: 0.11, delay: 0.02, attack: 0.008 });
    /* Fricción principal: la hoja se arrastra sobre la pila al despegar */
    noise({ type: "bandpass", freq: 620 * j, freqEnd: 1850 * j, q: 2.4, dur: 0.3, vol: 0.32, delay: 0.04, attack: 0.012 });
    /* Segunda pasada: el aire y el papel al descender hacia el otro lado */
    noise({ type: "bandpass", freq: 2300 * j, freqEnd: 980 * j, q: 1.8, dur: 0.34, vol: 0.2, delay: 0.2, attack: 0.03 });
    /* Aire: soplido suave que acompaña todo el giro */
    noise({ type: "highpass", freq: 3100, dur: 0.42, vol: 0.075, delay: 0.05, attack: 0.02 });
    /* Aterrizaje: la hoja se asienta sobre la pila (golpe + asentamiento) */
    noise({ type: "bandpass", freq: 420 * j, q: 1.4, dur: 0.075, vol: louderLand ? 0.2 : 0.14, delay: 0.68, attack: 0.004 });
    tone({ freq: 108 * j, freqEnd: 70, dur: 0.11, type: "sine", vol: louderLand ? 0.08 : 0.05, delay: 0.66 });
    noise({ type: "highpass", freq: 1600, dur: 0.09, vol: 0.05, delay: 0.76, attack: 0.006 });
  }

  /* ── Apertura de flor: campanilla cristalina, tono según la flor ── */
  function bloom(pitch) {
    if (gate("bloom", 140)) return;
    unlock();
    var p = pitch || 1;
    var base = 1318.51 * p; /* E6 */
    var t0 = t();
    tone({ freq: base, dur: 0.28, type: "sine", vol: 0.16, delay: 0, attack: 0.004, release: 0.22 });
    tone({ freq: base * 1.5, dur: 0.26, type: "sine", vol: 0.12, delay: 0.07, attack: 0.004, release: 0.2 });
    tone({ freq: base * 2, dur: 0.3, type: "sine", vol: 0.09, delay: 0.14, attack: 0.004, release: 0.24 });
    tone({ freq: base * 3, dur: 0.24, type: "sine", vol: 0.035, delay: 0.18, attack: 0.004, release: 0.2 });
    noise({ type: "highpass", freq: 5200, dur: 0.1, vol: 0.04, delay: 0.02, attack: 0.005 });
  }

  /* ── Cierre de flor: papel suave ── */
  function fold() {
    if (gate("fold", 160)) return;
    unlock();
    noise({ type: "lowpass", freq: 700, freqEnd: 220, dur: 0.3, vol: 0.2, attack: 0.03 });
    tone({ freq: 210, freqEnd: 120, dur: 0.26, type: "sine", vol: 0.06 });
  }

  /* ── La carta aparece: crujido de papel ── */
  function letterOpen() {
    if (gate("letterOpen", 180)) return;
    unlock();
    noise({ type: "bandpass", freq: 900, freqEnd: 1500, q: 1.4, dur: 0.28, vol: 0.2, attack: 0.01 });
    noise({ type: "highpass", freq: 2200, dur: 0.18, vol: 0.07, delay: 0.05 });
  }

  /* ── La carta desaparece: roce muy suave ── */
  function letterClose() {
    if (gate("letterClose", 180)) return;
    unlock();
    noise({ type: "lowpass", freq: 520, freqEnd: 240, dur: 0.24, vol: 0.13, attack: 0.02 });
  }

  /* ── Microsonido de hover: aire casi imperceptible ── */
  function hover() {
    if (gate("hover", 380)) return;
    unlock();
    tone({ freq: 1900, freqEnd: 2400, dur: 0.07, type: "sine", vol: 0.02, attack: 0.012 });
  }

  /* ── Click elegante ── */
  function click() {
    if (gate("click", 120)) return;
    unlock();
    noise({ type: "bandpass", freq: 3200, q: 3, dur: 0.035, vol: 0.07, attack: 0.004 });
    tone({ freq: 1350, dur: 0.05, type: "sine", vol: 0.045, attack: 0.004 });
  }

  /* ══ CAJA SORPRESA · sonidos de la secuencia de apertura (box*) ══ */

  /* Tensión: el lazo se aprieta un instante antes de soltarse */
  function boxTension() {
    if (gate("boxTension", 300)) return;
    unlock();
    var j = 0.94 + Math.random() * 0.12;
    noise({ type: "bandpass", freq: 480 * j, freqEnd: 720, q: 3, dur: 0.2, vol: 0.09, attack: 0.02 });
    tone({ freq: 140, freqEnd: 118, dur: 0.22, type: "sine", vol: 0.05 });
  }

  /* El lazo se desata: seda deslizándose con chasquido final */
  function boxRibbon() {
    if (gate("boxRibbon", 400)) return;
    unlock();
    noise({ type: "bandpass", freq: 1650, freqEnd: 520, q: 1.6, dur: 0.34, vol: 0.16, attack: 0.012 });
    noise({ type: "highpass", freq: 2800, dur: 0.1, vol: 0.05, delay: 0.26, attack: 0.005 });
  }

  /* La tapa se levanta: cartón rígido con peso */
  function boxLid() {
    if (gate("boxLid", 700)) return;
    unlock();
    var j = 0.92 + Math.random() * 0.16;
    noise({ type: "bandpass", freq: 300 * j, freqEnd: 560, q: 4, dur: 0.55, vol: 0.14, attack: 0.05 });
    tone({ freq: 96 * j, freqEnd: 132, dur: 0.5, type: "triangle", vol: 0.04 });
  }

  /* La tapa se asienta abierta: golpe grave */
  function boxLidSettle() {
    if (gate("boxLidSettle", 500)) return;
    unlock();
    noise({ type: "lowpass", freq: 500, freqEnd: 160, dur: 0.16, vol: 0.18, attack: 0.004 });
    tone({ freq: 124, freqEnd: 84, dur: 0.19, type: "sine", vol: 0.09 });
  }

  /* Luz interior: campana cálida, más grave que la de las flores */
  function boxGlow() {
    if (gate("boxGlow", 500)) return;
    unlock();
    tone({ freq: 1046.5, dur: 0.5, type: "sine", vol: 0.07, attack: 0.01, release: 0.42 });
    tone({ freq: 1567.98, dur: 0.44, type: "sine", vol: 0.05, delay: 0.09, attack: 0.01, release: 0.36 });
    tone({ freq: 2093, dur: 0.36, type: "sine", vol: 0.03, delay: 0.17, attack: 0.01, release: 0.28 });
  }

  /* Una carta sale disparada: chasquido de papel */
  function boxCard() {
    if (gate("boxCard", 260)) return;
    unlock();
    var j = 0.9 + Math.random() * 0.2;
    noise({ type: "bandpass", freq: 950 * j, freqEnd: 1550 * j, q: 2, dur: 0.16, vol: 0.12, attack: 0.008 });
  }

  /* La carta aterriza: toque seco sobre la superficie */
  function boxCardLand() {
    if (gate("boxCardLand", 240)) return;
    unlock();
    var j = 0.92 + Math.random() * 0.16;
    noise({ type: "bandpass", freq: 460 * j, q: 1.6, dur: 0.07, vol: 0.12, attack: 0.004 });
    tone({ freq: 148 * j, freqEnd: 96, dur: 0.09, type: "sine", vol: 0.05 });
  }

  /* Tela/cinta cayendo al suelo: flop suave con asentamiento */
  function boxPaper() {
    if (gate("boxPaper", 300)) return;
    unlock();
    var j = 0.9 + Math.random() * 0.2;
    noise({ type: "bandpass", freq: 780 * j, freqEnd: 300, q: 1.1, dur: 0.26, vol: 0.15, attack: 0.02 });
    noise({ type: "lowpass", freq: 420, freqEnd: 140, dur: 0.12, vol: 0.12, delay: 0.16, attack: 0.006 });
  }

  /* Golpe suave de cartón al caer una pared */
  function boxWall() {
    if (gate("boxWall", 260)) return;
    unlock();
    var j = 0.92 + Math.random() * 0.16;
    noise({ type: "lowpass", freq: 560 * j, freqEnd: 180, dur: 0.13, vol: 0.17, attack: 0.004 });
    tone({ freq: 112 * j, freqEnd: 78, dur: 0.16, type: "sine", vol: 0.08 });
    noise({ type: "bandpass", freq: 900 * j, q: 1.4, dur: 0.05, vol: 0.05, attack: 0.003 });
  }

  var AudioManager = {
    unlock: unlock,

    play: function (type, opts) {
      try {
        switch (type) {
          case "turn": turn(); break;
          case "bloom": bloom(opts && opts.pitch); break;
          case "fold": fold(); break;
          case "letterOpen": letterOpen(); break;
          case "letterClose": letterClose(); break;
          case "hover": hover(); break;
          case "click": click(); break;
          case "boxTension": boxTension(); break;
          case "boxRibbon": boxRibbon(); break;
          case "boxLid": boxLid(); break;
          case "boxLidSettle": boxLidSettle(); break;
          case "boxGlow": boxGlow(); break;
          case "boxCard": boxCard(); break;
          case "boxCardLand": boxCardLand(); break;
          case "boxPaper": boxPaper(); break;
          case "boxWall": boxWall(); break;
        }
      } catch (e) {
        /* nunca romper la experiencia si el audio falla */
      }
    },

    setVolume: function (v) {
      M._volume = Math.max(0, Math.min(1, v));
      if (M._master) M._master.gain.value = M._muted ? 0 : M._volume;
    },

    toggleMute: function () {
      M._muted = !M._muted;
      if (M._master) M._master.gain.value = M._muted ? 0 : M._volume;
      return M._muted;
    },

    isMuted: function () {
      return M._muted;
    },

    destroy: function () {
      if (M._ctx) {
        try { M._ctx.close(); } catch (e) {}
      }
      M._ctx = null;
      M._master = null;
      M._noise = null;
      M._gates = {};
    }
  };

  global.AudioManager = AudioManager;

  /* Sonido de pasar página sin tocar el motor: se observa la clase
     `is-flying` que el motor añade al iniciar cada giro de hoja.
     En la contraportada nunca se inicia un giro, así que ahí no suena. */
  function watchFlips() {
    var leaves = document.querySelector(".book__leaves");
    if (!leaves) return;
    var mo = new MutationObserver(function (mutations) {
      var played = false;
      mutations.forEach(function (m) {
        if (played) return;
        if (m.target.classList && m.target.classList.contains("book__page") && m.target.classList.contains("is-flying")) {
          AudioManager.play("turn");
          played = true;
        }
      });
    });
    mo.observe(leaves, { subtree: true, attributes: true, attributeFilter: ["class"] });
  }

  function boot() {
    watchFlips();
    document.addEventListener("visibilitychange", function () {
      if (document.hidden && M._ctx) {
        try { M._ctx.suspend(); } catch (e) {}
      } else if (!document.hidden && M._ctx && M._ctx.state === "suspended") {
        try { M._ctx.resume(); } catch (e) {}
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
