/* ── Memory Chest · chest-audio.js ─────────────────────────────────
   Sonidos del cofre, 100% sintetizados con Web Audio (sin archivos).
   Sistema propio: contexto, buffer de ruido y volumen independientes
   del AudioManager del libro. El contexto se crea en el primer gesto
   del usuario y se reanuda si el navegador lo suspende.

   Sonidos: broche, cuero, bisagras, papel, sello, terciopelo,
            sparkle, cristal y cierre. Todos suaves y elegantes. */
(function (global) {
  "use strict";

  var AC = global.AudioContext || global.webkitAudioContext;
  if (!AC) { global.Chest = global.Chest || {}; global.Chest.audio = null; return; }

  var A = {
    _ctx: null,
    _master: null,
    _noise: null,
    _gates: {},
    _vol: 0.9,
    _muted: false
  };

  function ctx() {
    if (A._ctx) return A._ctx;
    try {
      var c = new AC();
      var m = c.createGain();
      m.gain.value = A._muted ? 0 : A._vol;
      m.connect(c.destination);
      A._ctx = c;
      A._master = m;
    } catch (e) {
      A._ctx = null;
    }
    return A._ctx;
  }

  function t0() {
    return A._ctx ? A._ctx.currentTime : 0;
  }

  function unlock() {
    var c = ctx();
    if (c && c.state === "suspended" && c.resume) {
      try { c.resume(); } catch (e) {}
    }
    return c;
  }

  /* Buffer de ruido blanco compartido (2 s) */
  function noiseBuf() {
    var c = ctx();
    if (!c) return null;
    if (A._noise) return A._noise;
    var len = Math.floor(c.sampleRate * 2);
    var b = c.createBuffer(1, len, c.sampleRate);
    var d = b.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    A._noise = b;
    return b;
  }

  /* Evita que un mismo sonido se dispare a ráfagas */
  function gate(type, minGap) {
    var now = (typeof performance !== "undefined" ? performance.now() : Date.now());
    if (A._gates[type] && now - A._gates[type] < minGap) return true;
    A._gates[type] = now;
    return false;
  }

  function tone(o) {
    var c = ctx();
    if (!c) return;
    var tt = t0() + (o.delay || 0);
    var dur = o.dur;
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(Math.max(1, o.freq), tt);
    if (o.freqEnd && o.freqEnd !== o.freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.freqEnd), tt + dur);
    }
    var atk = o.attack || 0.008;
    var rel = o.release != null ? o.release : dur * 0.5;
    g.gain.setValueAtTime(0.0001, tt);
    g.gain.linearRampToValueAtTime(o.vol, tt + atk);
    g.gain.setValueAtTime(o.vol, tt + Math.max(atk, dur - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, tt + dur);
    osc.connect(g);
    g.connect(A._master);
    osc.start(tt);
    osc.stop(tt + dur + 0.08);
    osc.onended = function () {
      try { osc.disconnect(); g.disconnect(); } catch (e) {}
    };
  }

  function noise(o) {
    var c = ctx();
    if (!c) return;
    var tt = t0() + (o.delay || 0);
    var dur = o.dur;
    var src = c.createBufferSource();
    src.buffer = noiseBuf();
    src.loop = true;
    var f = c.createBiquadFilter();
    f.type = o.filter || "bandpass";
    f.frequency.setValueAtTime(o.freq || 1200, tt);
    if (o.freqEnd) f.frequency.exponentialRampToValueAtTime(o.freqEnd, tt + dur);
    f.Q.value = o.q || 1.2;
    var g = c.createGain();
    var atk = o.attack || 0.02;
    g.gain.setValueAtTime(0.0001, tt);
    g.gain.linearRampToValueAtTime(o.vol, tt + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, tt + dur);
    src.connect(f);
    f.connect(g);
    g.connect(A._master);
    src.start(tt);
    src.stop(tt + dur + 0.08);
    src.onended = function () {
      try { src.disconnect(); f.disconnect(); g.disconnect(); } catch (e) {}
    };
  }

  /* ── Sonidos del cofre ── */

  /* Broche: golpe metálico de latón (dos tiempos) */
  function playLock() {
    if (gate("lock", 300)) return;
    unlock();
    noise({ filter: "highpass", freq: 2400, dur: 0.07, vol: 0.14, attack: 0.004, q: 2 });
    tone({ freq: 2400, freqEnd: 1700, dur: 0.05, type: "square", vol: 0.035, attack: 0.003 });
    tone({ freq: 640, freqEnd: 420, dur: 0.06, type: "triangle", vol: 0.09, attack: 0.004, delay: 0.045 });
  }

  /* Cuero: roce suave (hover) */
  function playLeather() {
    if (gate("leather", 420)) return;
    unlock();
    noise({ filter: "lowpass", freq: 500, freqEnd: 190, dur: 0.28, vol: 0.05, attack: 0.03 });
  }

  /* Bisagras: chirrido grave y lento */
  function playHinge() {
    if (gate("hinge", 700)) return;
    unlock();
    tone({ freq: 130, freqEnd: 82, dur: 1.15, type: "sawtooth", vol: 0.05, attack: 0.05 });
    tone({ freq: 96, freqEnd: 66, dur: 1.3, type: "sawtooth", vol: 0.04, attack: 0.1, delay: 0.35 });
    noise({ filter: "bandpass", freq: 520, freqEnd: 360, q: 3, dur: 1.0, vol: 0.05, attack: 0.08, delay: 0.15 });
  }

  /* Papel: crujido de carta o nota */
  function playPaper() {
    if (gate("paper", 240)) return;
    unlock();
    noise({ filter: "bandpass", freq: 950, freqEnd: 1550, q: 1.6, dur: 0.3, vol: 0.09, attack: 0.012 });
    noise({ filter: "highpass", freq: 2400, dur: 0.16, vol: 0.035, attack: 0.006, delay: 0.06 });
  }

  /* Sello de cera: golpe blando + pequeño crujido */
  function playSeal() {
    if (gate("seal", 500)) return;
    unlock();
    tone({ freq: 170, freqEnd: 110, dur: 0.1, type: "sine", vol: 0.11, attack: 0.006 });
    noise({ filter: "bandpass", freq: 1400, q: 5, dur: 0.09, vol: 0.07, attack: 0.004, delay: 0.02 });
    noise({ filter: "lowpass", freq: 900, freqEnd: 380, dur: 0.24, vol: 0.05, attack: 0.02, delay: 0.03 });
  }

  /* Terciopelo: luz interior y roce de interior */
  function playVelvet() {
    if (gate("velvet", 500)) return;
    unlock();
    noise({ filter: "lowpass", freq: 620, freqEnd: 240, dur: 0.7, vol: 0.045, attack: 0.06 });
    tone({ freq: 200, freqEnd: 150, dur: 0.7, type: "sine", vol: 0.035, attack: 0.05 });
  }

  /* Sparkle: cascada cristalina dorada (recuerdo al abrir) */
  function playSparkle() {
    if (gate("sparkle", 500)) return;
    unlock();
    var base = 880;
    var freqs = [base, base * 1.25, base * 1.5, base * 2];
    freqs.forEach(function (fq, i) {
      tone({ freq: fq, dur: 0.5, type: "sine", vol: 0.055, attack: 0.004, release: 0.42, delay: i * 0.09 });
      tone({ freq: fq * 2.01, dur: 0.3, type: "triangle", vol: 0.03, attack: 0.004, release: 0.24, delay: i * 0.09 + 0.03 });
    });
  }

  /* Cristal: ping delicado (marco de la flor) */
  function playGlass() {
    if (gate("glass", 400)) return;
    unlock();
    tone({ freq: 3150, dur: 0.28, type: "sine", vol: 0.04, attack: 0.004, release: 0.24 });
    tone({ freq: 4750, dur: 0.22, type: "sine", vol: 0.025, attack: 0.004, release: 0.18, delay: 0.03 });
  }

  /* Cierre: golpe de tapa + terciopelo */
  function playClose() {
    if (gate("close", 400)) return;
    unlock();
    tone({ freq: 150, freqEnd: 90, dur: 0.22, type: "sine", vol: 0.1, attack: 0.006 });
    noise({ filter: "lowpass", freq: 700, freqEnd: 240, dur: 0.4, vol: 0.05, attack: 0.02 });
    tone({ freq: 520, freqEnd: 300, dur: 0.1, type: "triangle", vol: 0.045, attack: 0.004, delay: 0.12 });
  }

  function stopAll() {
    if (A._ctx) {
      try { A._ctx.suspend(); } catch (e) {}
    }
  }

  var Audio = {
    unlock: unlock,
    playLock: playLock,
    playLeather: playLeather,
    playHinge: playHinge,
    playPaper: playPaper,
    playSeal: playSeal,
    playVelvet: playVelvet,
    playSparkle: playSparkle,
    playGlass: playGlass,
    playClose: playClose,
    stopAll: stopAll,

    setVolume: function (v) {
      A._vol = Math.max(0, Math.min(1, v));
      if (A._master) A._master.gain.value = A._muted ? 0 : A._vol;
    },

    toggleMute: function () {
      A._muted = !A._muted;
      if (A._master) A._master.gain.value = A._muted ? 0 : A._vol;
      return A._muted;
    },

    destroy: function () {
      if (A._ctx) {
        try { A._ctx.close(); } catch (e) {}
      }
      A._ctx = null;
      A._master = null;
      A._noise = null;
      A._gates = {};
    }
  };

  global.Chest = global.Chest || {};
  global.Chest.audio = Audio;
})(window);
