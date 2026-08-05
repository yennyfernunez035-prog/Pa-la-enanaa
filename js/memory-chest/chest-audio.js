/* ── Memory Chest · chest-audio.js ─────────────────────────────────
   Audio 100% sintetizado con Web Audio (sin archivos). Cada acción
   suena como un objeto físico: golpe seco, roce, resonancia y cola en
   la sala. Capas + reverb espacial sintetizado + pad ambiental.

   Escenas orquestadas:
     playOpen       → broche → metal → madera → aire → bisagras → cuero
                      → terciopelo → brillo → pad ambiental.
     playCloseScene → tapa → terciopelo → bisagra → cuero → aire
                      → broche (re-bloqueo) → pad se apaga.
   Sonidos individuales para ventanas y cards: papel, sello, cristal,
   brillo, fotografía, polaroid, flor seca, sobre, campanillas, botón.
   Sistema independiente del AudioManager del libro. El contexto se
   crea en el primer gesto del usuario y se reanuda si se suspende. */
(function (global) {
  "use strict";

  var AC = global.AudioContext || global.webkitAudioContext;
  if (!AC) { global.Chest = global.Chest || {}; global.Chest.audio = null; return; }

  var A = {
    _ctx: null,
    _master: null,
    _send: null,
    _rev: null,
    _wet: null,
    _noise: null,
    _gates: {},
    _vol: 0.9,
    _muted: false,
    _ambientOn: false,
    _padGain: null,
    _padSrcs: []
  };

  /* Config del cofre (duraciones) para sincronizar la escena con el engine */
  function cfg() {
    return (global.Chest && global.Chest.data && global.Chest.data.CHEST) || null;
  }

  function ctx() {
    if (A._ctx) return A._ctx;
    try {
      var c = new AC();
      var m = c.createGain();
      m.gain.value = A._muted ? 0 : A._vol;
      m.connect(c.destination);

      /* Sala: convolución con impulso sintetizado (reverb suave) */
      var rev = c.createConvolver();
      rev.normalize = true;
      rev.buffer = reverbIR(c, 2.6, 3.4);
      var wet = c.createGain();
      wet.gain.value = 0.2;
      var send = c.createGain();
      send.gain.value = 1;
      send.connect(rev);
      rev.connect(wet);
      wet.connect(m);

      A._ctx = c;
      A._master = m;
      A._send = send;
      A._rev = rev;
      A._wet = wet;
    } catch (e) {
      A._ctx = null;
    }
    return A._ctx;
  }

  /* Impulso de sala: ruido con caída exponencial suavizada */
  function reverbIR(c, seconds, decay) {
    var len = Math.floor(c.sampleRate * seconds);
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    var lp = 0;
    for (var i = 0; i < len; i++) {
      var t = i / len;
      var env = Math.pow(1 - t, decay);
      var s = (Math.random() * 2 - 1) * env;
      lp = lp * 0.9 + s * 0.1;
      d[i] = s * 0.5 + lp * 0.5;
    }
    return buf;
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

  /* Envía una voz al reverb (cola en la sala) y devuelve su gain */
  function send(g, o) {
    var wet = o.wet != null ? o.wet : 0.2;
    if (!A._send || wet <= 0) return null;
    var sg = A._ctx.createGain();
    sg.gain.value = wet * 3;
    g.connect(sg);
    sg.connect(A._send);
    return sg;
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
    var sg = send(g, o);
    osc.start(tt);
    osc.stop(tt + dur + 0.08);
    osc.onended = function () {
      try { osc.disconnect(); g.disconnect(); } catch (e) {}
      if (sg) { try { sg.disconnect(); } catch (e) {} }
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
    var sg = send(g, o);
    src.start(tt);
    src.stop(tt + dur + 0.08);
    src.onended = function () {
      try { src.disconnect(); f.disconnect(); g.disconnect(); } catch (e) {}
      if (sg) { try { sg.disconnect(); } catch (e) {} }
    };
  }

  /* ── Pad ambiental: drone cálido que "respira" ── */
  function ambientStart(fadeInSec) {
    var c = ctx();
    if (!c || A._ambientOn) return;
    var tt = t0();
    var padGain = c.createGain();
    padGain.gain.setValueAtTime(0.0001, tt);
    padGain.gain.exponentialRampToValueAtTime(0.032, tt + (fadeInSec || 2.4));
    padGain.connect(A._master);
    var wetSg = c.createGain();
    wetSg.gain.value = 0.5;
    padGain.connect(wetSg);
    wetSg.connect(A._send);

    var srcs = [];
    [110, 164.81, 220].forEach(function (f) {
      var o = c.createOscillator();
      o.type = "sine";
      o.frequency.value = f * (0.998 + Math.random() * 0.004);
      var g = c.createGain();
      g.gain.value = 1 / 3;
      o.connect(g);
      g.connect(padGain);
      o.start();
      srcs.push(o);
    });

    var src = c.createBufferSource();
    src.buffer = noiseBuf();
    src.loop = true;
    var lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 320;
    var g2 = c.createGain();
    g2.gain.value = 0.35;
    src.connect(lp);
    lp.connect(g2);
    g2.connect(padGain);
    src.start();
    srcs.push(src);

    var lfo = c.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.05;
    var lg = c.createGain();
    lg.gain.value = 0.014;
    lfo.connect(lg);
    lg.connect(padGain.gain);
    lfo.start();
    srcs.push(lfo);

    A._ambientOn = true;
    A._padGain = padGain;
    A._padSrcs = srcs;
  }

  function ambientStop(fadeOutSec) {
    if (!A._ambientOn || !A._padGain) return;
    var c = ctx();
    if (!c) return;
    var pg = A._padGain;
    var dur = fadeOutSec || 2.2;
    var tt = t0();
    try { pg.gain.cancelScheduledValues(tt); } catch (e) {}
    pg.gain.setValueAtTime(0.032, tt);
    pg.gain.exponentialRampToValueAtTime(0.0001, tt + dur);
    var srcs = A._padSrcs;
    global.setTimeout(function () {
      srcs.forEach(function (n) { try { n.stop(); } catch (e) {} });
      try { pg.disconnect(); } catch (e) {}
      A._ambientOn = false;
      A._padGain = null;
      A._padSrcs = [];
    }, (dur + 0.2) * 1000);
  }

  /* ── Sonidos del cofre ── */

  /* Broche: golpe metálico de latón (dos tiempos) + raspado */
  function playLock() {
    if (gate("lock", 350)) return;
    unlock();
    noise({ filter: "highpass", freq: 2700, dur: 0.06, vol: 0.13, attack: 0.003, q: 1.6, wet: 0.08 });
    tone({ freq: 2350, freqEnd: 1650, dur: 0.05, type: "square", vol: 0.03, attack: 0.002, wet: 0.06 });
    tone({ freq: 640, freqEnd: 400, dur: 0.08, type: "triangle", vol: 0.1, attack: 0.004, delay: 0.05, wet: 0.12 });
    noise({ filter: "bandpass", freq: 1800, freqEnd: 850, q: 3.5, dur: 0.16, vol: 0.045, attack: 0.01, delay: 0.08, wet: 0.14 });
  }

  /* Metal rozando (corto) */
  function playMetal() {
    if (gate("metal", 300)) return;
    unlock();
    noise({ filter: "bandpass", freq: 1900, freqEnd: 900, q: 3.5, dur: 0.16, vol: 0.05, attack: 0.01, wet: 0.15 });
    tone({ freq: 1450, freqEnd: 900, dur: 0.09, type: "triangle", vol: 0.03, attack: 0.005, delay: 0.03, wet: 0.15 });
  }

  /* Madera: golpe con cuerpo */
  function playWood() {
    if (gate("wood", 250)) return;
    unlock();
    tone({ freq: 190, freqEnd: 120, dur: 0.12, type: "sine", vol: 0.16, attack: 0.003, wet: 0.2 });
    tone({ freq: 410, freqEnd: 250, dur: 0.06, type: "triangle", vol: 0.05, attack: 0.003, delay: 0.008, wet: 0.12 });
    noise({ filter: "highpass", freq: 1800, dur: 0.03, vol: 0.04, attack: 0.002, wet: 0.06 });
  }

  /* Aire: sello roto, el aire sale */
  function playAir() {
    if (gate("air", 600)) return;
    unlock();
    noise({ filter: "bandpass", freq: 900, freqEnd: 500, q: 0.8, dur: 0.9, vol: 0.04, attack: 0.1, wet: 0.1 });
  }

  /* Bisagras: chirrido grave y lento (dos gemidos + creak fino) */
  function playHinge() {
    if (gate("hinge", 800)) return;
    unlock();
    tone({ freq: 132, freqEnd: 80, dur: 1.25, type: "sawtooth", vol: 0.05, attack: 0.06, wet: 0.2 });
    tone({ freq: 92, freqEnd: 60, dur: 1.4, type: "sawtooth", vol: 0.045, attack: 0.12, delay: 0.4, wet: 0.2 });
    noise({ filter: "bandpass", freq: 540, freqEnd: 340, q: 3, dur: 1.1, vol: 0.05, attack: 0.09, delay: 0.18, wet: 0.15 });
    noise({ filter: "highpass", freq: 2000, dur: 0.35, vol: 0.025, attack: 0.15, delay: 0.5, wet: 0.1 });
  }

  /* Cuero: roce suave (hover y apertura) */
  function playLeather() {
    if (gate("leather", 500)) return;
    unlock();
    noise({ filter: "lowpass", freq: 520, freqEnd: 170, dur: 0.34, vol: 0.055, attack: 0.03, wet: 0.12 });
    noise({ filter: "bandpass", freq: 300, freqEnd: 140, q: 1.2, dur: 0.5, vol: 0.03, attack: 0.06, delay: 0.1, wet: 0.12 });
  }

  /* Terciopelo: luz interior y roce del interior */
  function playVelvet() {
    if (gate("velvet", 600)) return;
    unlock();
    noise({ filter: "lowpass", freq: 640, freqEnd: 220, dur: 0.85, vol: 0.05, attack: 0.07, wet: 0.16 });
    tone({ freq: 205, freqEnd: 150, dur: 0.85, type: "sine", vol: 0.04, attack: 0.06, wet: 0.2 });
  }

  /* Papel: crujido de carta o nota */
  function playPaper() {
    if (gate("paper", 260)) return;
    unlock();
    noise({ filter: "bandpass", freq: 950, freqEnd: 1600, q: 1.5, dur: 0.32, vol: 0.1, attack: 0.01, wet: 0.12 });
    noise({ filter: "highpass", freq: 2400, dur: 0.18, vol: 0.04, attack: 0.006, delay: 0.06, wet: 0.1 });
    noise({ filter: "lowpass", freq: 700, freqEnd: 320, dur: 0.3, vol: 0.035, attack: 0.02, delay: 0.09, wet: 0.08 });
  }

  /* Sello de cera: golpe blando + crujido + giro */
  function playSeal() {
    if (gate("seal", 500)) return;
    unlock();
    tone({ freq: 165, freqEnd: 108, dur: 0.1, type: "sine", vol: 0.12, attack: 0.006, wet: 0.18 });
    noise({ filter: "bandpass", freq: 1400, q: 5, dur: 0.09, vol: 0.07, attack: 0.004, delay: 0.02, wet: 0.08 });
    noise({ filter: "lowpass", freq: 900, freqEnd: 380, dur: 0.26, vol: 0.05, attack: 0.02, delay: 0.04, wet: 0.1 });
    tone({ freq: 440, freqEnd: 620, dur: 0.07, type: "triangle", vol: 0.03, attack: 0.005, delay: 0.1, wet: 0.15 });
  }

  /* Brillos dorados (núcleo sin gate, reutilizable en escenas) */
  function sparkleCore(off) {
    var base = 880;
    var freqs = [base, base * 1.25, base * 1.5, base * 2, base * 2.5];
    freqs.forEach(function (fq, i) {
      tone({ freq: fq, dur: 0.55, type: "sine", vol: 0.055, attack: 0.004, release: 0.45, delay: off + i * 0.09, wet: 0.35 });
      tone({ freq: fq * 2.01, dur: 0.32, type: "triangle", vol: 0.028, attack: 0.004, release: 0.26, delay: off + i * 0.09 + 0.03, wet: 0.35 });
    });
  }

  /* Sparkle: cascada cristalina dorada */
  function playSparkle() {
    if (gate("sparkle", 600)) return;
    unlock();
    sparkleCore(0);
  }

  /* Campanillas: campana fina y larga */
  function playBells() {
    if (gate("bells", 700)) return;
    unlock();
    var freqs = [1318.5, 1567.9, 1975.5, 2637];
    freqs.forEach(function (fq, i) {
      tone({ freq: fq, dur: 1.1, type: "sine", vol: 0.04, attack: 0.006, release: 0.95, delay: i * 0.22, wet: 0.45 });
      tone({ freq: fq * 2.76, dur: 0.5, type: "sine", vol: 0.012, attack: 0.004, release: 0.4, delay: i * 0.22 + 0.01, wet: 0.4 });
      tone({ freq: fq * 1.002, dur: 0.9, type: "sine", vol: 0.02, attack: 0.006, release: 0.8, delay: i * 0.22 + 0.012, wet: 0.4 });
    });
  }

  /* Cristal: ping delicado (marco de la flor) */
  function playGlass() {
    if (gate("glass", 400)) return;
    unlock();
    tone({ freq: 3150, dur: 0.32, type: "sine", vol: 0.045, attack: 0.004, release: 0.28, wet: 0.4 });
    tone({ freq: 4750, dur: 0.26, type: "sine", vol: 0.028, attack: 0.004, release: 0.22, delay: 0.03, wet: 0.4 });
    tone({ freq: 6300, dur: 0.18, type: "triangle", vol: 0.015, attack: 0.004, release: 0.15, delay: 0.05, wet: 0.35 });
  }

  /* Fotografía: deslizar brillante de papel glossy */
  function playPhoto() {
    if (gate("photo", 300)) return;
    unlock();
    noise({ filter: "bandpass", freq: 1200, freqEnd: 1800, q: 1.4, dur: 0.22, vol: 0.08, attack: 0.008, wet: 0.1 });
    noise({ filter: "highpass", freq: 2600, dur: 0.12, vol: 0.03, attack: 0.004, delay: 0.05, wet: 0.08 });
  }

  /* Polaroid: deslizar + click de guía */
  function playPolaroid() {
    if (gate("polaroid", 400)) return;
    unlock();
    noise({ filter: "bandpass", freq: 900, freqEnd: 600, q: 2, dur: 0.3, vol: 0.07, attack: 0.02, wet: 0.12 });
    tone({ freq: 700, freqEnd: 520, dur: 0.07, type: "triangle", vol: 0.06, attack: 0.004, delay: 0.28, wet: 0.15 });
    noise({ filter: "highpass", freq: 3000, dur: 0.06, vol: 0.035, attack: 0.004, delay: 0.28, wet: 0.08 });
  }

  /* Flor seca: crujidos finos y cortos */
  function playFlower() {
    if (gate("flower", 500)) return;
    unlock();
    var times = [0, 0.07, 0.14, 0.22, 0.31];
    times.forEach(function (d) {
      noise({ filter: "highpass", freq: 2200, dur: 0.05, vol: 0.05, attack: 0.003, delay: d, wet: 0.08 });
    });
    noise({ filter: "bandpass", freq: 1400, freqEnd: 900, q: 2, dur: 0.4, vol: 0.04, attack: 0.02, delay: 0.05, wet: 0.1 });
  }

  /* Sobre: doble crujido de papel + solapa */
  function playEnvelope() {
    if (gate("envelope", 400)) return;
    unlock();
    noise({ filter: "bandpass", freq: 900, freqEnd: 1400, q: 1.5, dur: 0.26, vol: 0.09, attack: 0.01, wet: 0.1 });
    noise({ filter: "highpass", freq: 2300, dur: 0.16, vol: 0.035, attack: 0.006, delay: 0.07, wet: 0.08 });
    noise({ filter: "bandpass", freq: 1100, freqEnd: 700, q: 2, dur: 0.2, vol: 0.05, attack: 0.012, delay: 0.24, wet: 0.1 });
  }

  /* Botón: pieza física que se hunde (items del abanico) */
  function playButton() {
    if (gate("button", 200)) return;
    unlock();
    noise({ filter: "highpass", freq: 1800, dur: 0.04, vol: 0.06, attack: 0.002, wet: 0.08 });
    tone({ freq: 380, freqEnd: 260, dur: 0.06, type: "sine", vol: 0.09, attack: 0.003, wet: 0.12 });
  }

  /* Hover: tick apenas perceptible */
  function playHover() {
    if (gate("hover", 120)) return;
    unlock();
    noise({ filter: "highpass", freq: 2600, dur: 0.04, vol: 0.03, attack: 0.002, wet: 0.06 });
  }

  /* Cierre simple (bloquear sin escena) */
  function playClose() {
    if (gate("close", 400)) return;
    unlock();
    tone({ freq: 150, freqEnd: 90, dur: 0.22, type: "sine", vol: 0.1, attack: 0.006, wet: 0.2 });
    noise({ filter: "lowpass", freq: 700, freqEnd: 240, dur: 0.4, vol: 0.05, attack: 0.02, wet: 0.1 });
    tone({ freq: 520, freqEnd: 300, dur: 0.1, type: "triangle", vol: 0.045, attack: 0.004, delay: 0.12, wet: 0.12 });
    tone({ freq: 2400, freqEnd: 1700, dur: 0.05, type: "square", vol: 0.02, attack: 0.002, delay: 0.2, wet: 0.06 });
  }

  /* ── Escenas orquestadas ── */

  /* Apertura completa: capas físicas sincronizadas con el engine */
  function playOpen() {
    if (gate("open", 1000)) return;
    unlock();
    var c = cfg();
    var hg = (c && c.hingeSpeed) ? c.hingeSpeed : 2200;
    var glowT = (hg / 1000) * 0.42;
    var fadeT = Math.min(2.6, glowT + 1.6);

    /* 1. Broche: golpe metálico seco */
    tone({ freq: 2350, freqEnd: 1650, dur: 0.05, type: "square", vol: 0.03, attack: 0.002, wet: 0.06 });
    noise({ filter: "highpass", freq: 2700, dur: 0.06, vol: 0.13, attack: 0.003, q: 1.6, wet: 0.08 });
    tone({ freq: 640, freqEnd: 400, dur: 0.08, type: "triangle", vol: 0.1, attack: 0.004, delay: 0.05, wet: 0.12 });
    /* 2. Metal rozando */
    noise({ filter: "bandpass", freq: 1800, freqEnd: 850, q: 3.5, dur: 0.18, vol: 0.05, attack: 0.012, delay: 0.09, wet: 0.14 });
    /* 3. Resonancia de madera */
    tone({ freq: 175, freqEnd: 118, dur: 0.14, type: "sine", vol: 0.14, attack: 0.004, delay: 0.14, wet: 0.22 });
    tone({ freq: 390, freqEnd: 250, dur: 0.08, type: "triangle", vol: 0.05, attack: 0.004, delay: 0.15, wet: 0.14 });
    /* 4. Aire saliendo */
    noise({ filter: "bandpass", freq: 850, freqEnd: 480, q: 0.8, dur: 0.9, vol: 0.04, attack: 0.12, delay: 0.24, wet: 0.1 });
    /* 5. Bisagras antiguas */
    tone({ freq: 128, freqEnd: 78, dur: (hg / 1000) * 0.55, type: "sawtooth", vol: 0.045, attack: (hg / 1000) * 0.06, delay: 0.34, wet: 0.2 });
    tone({ freq: 90, freqEnd: 58, dur: (hg / 1000) * 0.6, type: "sawtooth", vol: 0.04, attack: (hg / 1000) * 0.1, delay: 0.34 + (hg / 1000) * 0.22, wet: 0.2 });
    noise({ filter: "bandpass", freq: 540, freqEnd: 330, q: 3, dur: (hg / 1000) * 0.5, vol: 0.05, attack: (hg / 1000) * 0.08, delay: 0.34 + (hg / 1000) * 0.08, wet: 0.15 });
    /* 6. Cuero estirándose */
    noise({ filter: "lowpass", freq: 520, freqEnd: 170, dur: 0.5, vol: 0.05, attack: 0.05, delay: 0.34 + (hg / 1000) * 0.16, wet: 0.12 });
    /* 7. Terciopelo + luz */
    noise({ filter: "lowpass", freq: 640, freqEnd: 230, dur: 1.0, vol: 0.05, attack: 0.08, delay: glowT, wet: 0.18 });
    tone({ freq: 200, freqEnd: 148, dur: 1.0, type: "sine", vol: 0.04, attack: 0.07, delay: glowT, wet: 0.2 });
    /* 8. Brillo final (abanico) */
    sparkleCore(glowT + 1.2);
    /* 9. Pad ambiental */
    ambientStart(fadeT);
  }

  /* Cierre completo: el cofre se asienta y se bloquea */
  function playCloseScene() {
    if (gate("closeScene", 900)) return;
    unlock();
    var c = cfg();
    var hg = (c && c.hingeSpeed) ? c.hingeSpeed : 2200;
    var durS = hg / 1000;

    /* 1. Tapa asentándose + madera */
    tone({ freq: 150, freqEnd: 95, dur: 0.2, type: "sine", vol: 0.13, attack: 0.004, wet: 0.2 });
    tone({ freq: 330, freqEnd: 210, dur: 0.12, type: "triangle", vol: 0.06, attack: 0.004, delay: 0.03, wet: 0.15 });
    /* 2. Terciopelo acallándose */
    noise({ filter: "lowpass", freq: 640, freqEnd: 220, dur: 0.9, vol: 0.05, attack: 0.07, delay: 0.12, wet: 0.16 });
    /* 3. Bisagra cerrando */
    tone({ freq: 96, freqEnd: 60, dur: durS * 0.45, type: "sawtooth", vol: 0.04, attack: durS * 0.08, delay: 0.2, wet: 0.2 });
    /* 4. Cuero */
    noise({ filter: "lowpass", freq: 500, freqEnd: 180, dur: 0.5, vol: 0.045, attack: 0.05, delay: durS * 0.4, wet: 0.12 });
    /* 5. Aire expulsado */
    noise({ filter: "bandpass", freq: 800, freqEnd: 460, q: 0.8, dur: 0.8, vol: 0.035, attack: 0.1, delay: durS * 0.55, wet: 0.1 });
    /* 6. Broche cerrando (dos tiempos) */
    tone({ freq: 620, freqEnd: 400, dur: 0.07, type: "triangle", vol: 0.09, attack: 0.004, delay: durS * 0.78, wet: 0.12 });
    tone({ freq: 2350, freqEnd: 1600, dur: 0.05, type: "square", vol: 0.025, attack: 0.002, delay: durS * 0.84, wet: 0.06 });
    noise({ filter: "highpass", freq: 2600, dur: 0.05, vol: 0.1, attack: 0.003, delay: durS * 0.84, wet: 0.08 });
    /* 7. Pad se apaga */
    ambientStop(Math.min(2.2, durS * 0.6 + 0.8));
  }

  function stopAll() {
    if (A._ambientOn) ambientStop(0.3);
    if (A._ctx) {
      try { A._ctx.suspend(); } catch (e) {}
    }
  }

  var Audio = {
    unlock: unlock,
    playOpen: playOpen,
    playCloseScene: playCloseScene,
    playLock: playLock,
    playMetal: playMetal,
    playWood: playWood,
    playAir: playAir,
    playLeather: playLeather,
    playHinge: playHinge,
    playPaper: playPaper,
    playSeal: playSeal,
    playVelvet: playVelvet,
    playSparkle: playSparkle,
    playBells: playBells,
    playGlass: playGlass,
    playPhoto: playPhoto,
    playPolaroid: playPolaroid,
    playFlower: playFlower,
    playEnvelope: playEnvelope,
    playButton: playButton,
    playHover: playHover,
    playClose: playClose,
    ambientStart: ambientStart,
    ambientStop: ambientStop,
    stopAll: stopAll,

    isAmbientOn: function () {
      return A._ambientOn;
    },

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
      if (A._ambientOn) ambientStop(0.2);
      if (A._ctx) {
        try { A._ctx.close(); } catch (e) {}
      }
      A._ctx = null;
      A._master = null;
      A._send = null;
      A._rev = null;
      A._wet = null;
      A._noise = null;
      A._gates = {};
      A._padGain = null;
      A._padSrcs = [];
      A._ambientOn = false;
    }
  };

  global.Chest = global.Chest || {};
  global.Chest.audio = Audio;
})(window);
