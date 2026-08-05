/* ── PlayerAudio: audio real + visualizador ──
   Crea el <audio> una sola vez, conecta el AnalyserNode en el primer
   Play (gesto de usuario) y mantiene un único bucle rAF mientras suena:
   publica "tick" (currentTime, duration) para la barra de progreso y
   dibuja las barras estilo B&O en el canvas de la página.
   Mientras se arrastra la barra, scrubbing=true detiene el avance. */

(function () {
  "use strict";

  var VIZ_BARS = 28;
  var audio = null;
  var listeners = {};
  var audioCtx = null, analyser = null, srcNode = null, freqData = null;
  var vizCtx = null, vizW = 0, vizH = 0, vizGrad = null;
  var barHeights = [], barEnvelope = [];
  var rafId = 0;
  var scrubbing = false;

  function on(name, cb) {
    (listeners[name] = listeners[name] || []).push(cb);
  }

  function emit(name) {
    var cbs = listeners[name] || [];
    var args = Array.prototype.slice.call(arguments, 1);
    for (var i = 0; i < cbs.length; i++) {
      try { cbs[i].apply(null, args); } catch (e) { /* un listener roto no detiene el player */ }
    }
  }

  /* AnalyserNode: se crea dentro del primer gesto (política de autoplay).
     Debe llamarse ANTES de audio.play(): adjuntar la MediaElementSource a
     un elemento ya en reproducción rompe los seeks posteriores. */
  function ensureAnalyser() {
    if (analyser) return true;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx || !vizEl()) return false;
      audioCtx = new Ctx();
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(function () { /* sin reanudación */ });
      }
      srcNode = audioCtx.createMediaElementSource(audio);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.75;
      srcNode.connect(analyser);
      analyser.connect(audioCtx.destination);
      freqData = new Uint8Array(analyser.frequencyBinCount);
      return true;
    } catch (e) { /* sin visualizador, el audio sigue funcionando */ }
    return false;
  }

  function vizEl() {
    return audio && audio.parentNode && audio.parentNode.querySelector(".player__viz-canvas");
  }

  /* ── Visualizador de barras (canvas) ── */
  function initViz() {
    var canvas = vizEl();
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    vizW = Math.max(1, Math.round(rect.width));
    vizH = Math.max(1, Math.round(rect.height));
    canvas.width = Math.round(vizW * dpr);
    canvas.height = Math.round(vizH * dpr);
    vizCtx = canvas.getContext("2d");
    if (!vizCtx) return;
    vizCtx.scale(dpr, dpr);
    vizGrad = vizCtx.createLinearGradient(0, vizH, 0, 0);
    vizGrad.addColorStop(0, "#ff8a7a");
    vizGrad.addColorStop(1, "#e85d8c");
    /* Envoltura en campana: barras más bajas en los extremos. Alturas
       suavizadas (persistencia) para un baile fluido. */
    barHeights = [];
    barEnvelope = [];
    for (var i = 0; i < VIZ_BARS; i++) {
      barHeights.push(2);
      barEnvelope.push(0.55 + 0.45 * Math.sin(Math.PI * (i / (VIZ_BARS - 1))));
    }
  }

  function roundRect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    vizCtx.beginPath();
    vizCtx.moveTo(x + r, y);
    vizCtx.arcTo(x + w, y, x + w, y + h, r);
    vizCtx.arcTo(x + w, y + h, x, y + h, r);
    vizCtx.arcTo(x, y + h, x, y, r);
    vizCtx.arcTo(x, y, x + w, y, r);
    vizCtx.closePath();
  }

  /* Concentra más barras en los graves (curva logarítmica) y evita los
     primeros bins casi nulos del espectro. */
  function binFor(i) {
    var t = i / (VIZ_BARS - 1);
    var bins = analyser.frequencyBinCount;
    return Math.round(2 + Math.pow(t, 1.35) * (bins - 5));
  }

  function drawViz() {
    if (!vizCtx || !analyser || !freqData || vizH < 2) return;
    analyser.getByteFrequencyData(freqData);
    vizCtx.clearRect(0, 0, vizW, vizH);
    vizCtx.fillStyle = vizGrad;
    var gap = 2;
    var bw = (vizW - gap * (VIZ_BARS - 1)) / VIZ_BARS;
    for (var i = 0; i < VIZ_BARS; i++) {
      var b = binFor(i);
      var v = (freqData[b - 1] + freqData[b] + freqData[b + 1]) / 3;
      var target = (v / 255) * barEnvelope[i] * (vizH - 2);
      barHeights[i] += (target - barHeights[i]) * 0.42;
      var h = barHeights[i];
      vizCtx.globalAlpha = 0.3 + 0.7 * barEnvelope[i];
      roundRect(i * (bw + gap), vizH - h - 1, bw, h, bw / 2);
      vizCtx.fill();
    }
    vizCtx.globalAlpha = 1;
  }

  function clearViz() {
    if (!vizCtx) return;
    vizCtx.clearRect(0, 0, vizW, vizH);
  }

  /* ── Ticker: un solo bucle rAF mientras suena ── */
  function tick() {
    if (!scrubbing && isFinite(audio.duration)) {
      emit("tick", audio.currentTime, audio.duration);
    }
    if (!audio.paused) drawViz();
    rafId = requestAnimationFrame(tick);
  }

  function startTicker() {
    if (rafId) return;
    rafId = requestAnimationFrame(tick);
  }

  function stopTicker() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    clearViz();
  }

  function setSource(src) {
    if (audio.getAttribute("src") !== src) {
      audio.src = src;
      audio.load();
    }
  }

  function play() {
    ensureAnalyser();
    return audio.play();
  }

  function pause() {
    if (!audio.paused) audio.pause();
  }

  function toggle() {
    if (audio.paused) return play();
    pause();
    return Promise.resolve();
  }

  function seek(sec) {
    if (isFinite(audio.duration)) audio.currentTime = sec;
  }

  function init(host) {
    if (audio) return;
    audio = document.createElement("audio");
    /* auto: descarga el archivo para permitir el seek en cualquier momento */
    audio.preload = "auto";
    host.appendChild(audio);

    audio.addEventListener("play", function () {
      ensureAnalyser();
      startTicker();
      emit("play");
    });
    audio.addEventListener("pause", function () {
      stopTicker();
      emit("pause");
    });
    audio.addEventListener("ended", function () { emit("ended"); });
    audio.addEventListener("timeupdate", function () { emit("timeupdate"); });
    audio.addEventListener("loadedmetadata", function () { emit("loadedmetadata"); });
    audio.addEventListener("error", function () { emit("error"); });

    if (window.ResizeObserver) {
      new ResizeObserver(function () { initViz(); }).observe(vizEl());
    }
    initViz();
  }

  window.PlayerAudio = {
    init: init,
    on: on,
    play: play,
    pause: pause,
    toggle: toggle,
    seek: seek,
    setSource: setSource,
    setVolume: function (v) { audio.volume = v; },
    setMuted: function (m) { audio.muted = m; },
    ensureAnalyser: ensureAnalyser,
    get paused() { return audio ? audio.paused : true; },
    get currentTime() { return audio ? audio.currentTime : 0; },
    get duration() { return audio ? audio.duration : 0; },
    set scrubbing(v) { scrubbing = v; },
    get scrubbing() { return scrubbing; }
  };
})();
