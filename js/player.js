/* ── Reproductor de "nuestra canción" (página 10) ──
   Módulo independiente: no toca js/script.js, ni flores, ni sonidos.
   Usa el audio real (HTML5) + Web Audio (AnalyserNode) para el
   visualizador de barras estilo B&O. Sin reproducción automática:
   la canción solo suena cuando el usuario pulsa Play.

   Arquitectura modular (un solo archivo, patrón IIFE del proyecto):
   ── Playlist / Config
   ── Estado   (persistencia en localStorage: volumen, silencio,
                posición, canción activa y repetir)
   ── AudioCore (elemento audio + AnalyserNode, creado en el 1er Play)
   ── UI       (iconos, portada, estados de reproducción)
   ── Progreso (barra de progreso + scrubbing con pointer capture)
   ── Visualizer (barras reactivas en canvas; idle con CSS)
   ── Ticker    (un solo bucle rAF mientras suena: progreso + barras)

   Mientras suena añade .is-playing a .page-music, lo que mantiene
   viva la reacción de la flor de la página (efecto existente en CSS
   y flores). */

(function () {
  "use strict";

  var STORAGE_KEY = "libro-enana.song-player";
  var VIZ_BARS = 28;

  /* Playlist: añade canciones aquí (src, portada, título y artista).
     Anterior/Siguiente avanzan por la lista automáticamente. */
  var SONGS = [
    {
      src: "audio/nuestra-cancion.mp3",
      cover: "img/nuestra-foto.jpg",
      title: "Committed",
      artist: "Rauw Alejandro · Pharrell Williams"
    }
  ];

  var host = document.querySelector(".page-music");
  if (!host) return;

  var els = {
    play: host.querySelector("[data-action='toggle']"),
    prev: host.querySelector("[data-action='prev']"),
    next: host.querySelector("[data-action='next']"),
    repeat: host.querySelector("[data-action='repeat']"),
    volBtn: host.querySelector("[data-action='volume']"),
    volRange: host.querySelector(".player__volume"),
    bar: host.querySelector(".player__bar"),
    fill: host.querySelector(".player__bar-fill"),
    thumb: host.querySelector(".player__bar-thumb"),
    timeCur: host.querySelector(".player__time-cur"),
    timeTotal: host.querySelector(".player__time-total"),
    title: host.querySelector(".player__title"),
    artist: host.querySelector(".player__artist"),
    cover: host.querySelector(".player__cover img"),
    vizCanvas: host.querySelector(".player__viz-canvas")
  };
  if (!els.play || !els.bar || !els.fill || !els.prev || !els.next || !els.repeat) return;

  var audio = document.createElement("audio");
  /* auto: descarga el archivo para permitir el seek en cualquier momento
     (con metadata el navegador podría no poder saltar dentro de la canción) */
  audio.preload = "auto";
  host.appendChild(audio);

  var index = 0;
  var scrubbing = false;
  var isPlaying = false;
  var saveTimer = null;
  var lastTimeSec = -1;

  /* ── Helpers ── */
  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function fmt(s) {
    s = Math.max(0, Math.floor(s || 0));
    return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60);
  }

  /* ── Estado (persistencia) ── */
  function loadState() {
    var d = null;
    try {
      d = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    } catch (e) { /* sin valores previos */ }
    return {
      volume: d && isFinite(d.volume) ? clamp(Number(d.volume), 0, 1) : 0.8,
      muted: !!(d && d.muted),
      position: d && isFinite(d.position) ? Math.max(0, Number(d.position)) : 0,
      index: d && isFinite(d.index) ? clamp(Math.round(d.index), 0, SONGS.length - 1) : 0,
      repeat: !!(d && d.repeat)
    };
  }

  var state = loadState();

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        volume: Math.round(state.volume * 100) / 100,
        muted: state.muted,
        position: audio.currentTime || 0,
        index: index,
        repeat: state.repeat
      }));
    } catch (e) { /* almacenamiento no disponible */ }
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 800);
  }

  /* ── AudioCore: AnalyserNode en el primer Play ──
     Se crea dentro del gesto del usuario para no violar la política de
     autoplay. El elemento de medios solo admite UNA fuente Web Audio,
     por eso se crea una única vez. IMPORTANTE: debe llamarse ANTES de
     audio.play(), porque adjuntar la MediaElementSource a un elemento ya
     en reproducción rompe los seeks posteriores (los reinicia a 0). */
  var audioCtx = null, analyser = null, srcNode = null, freqData = null;

  function ensureAnalyser() {
    if (analyser) return true;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx || !els.vizCanvas) return false;
      audioCtx = new Ctx();
      /* En algunos navegadores/móviles el contexto arranca suspendido
         (modo ahorro de energía). Reanudarlo garantiza que el analizador
         y el seek del elemento conectado funcionen bien. */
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

  /* Cambia a la canción i (con giro de lista) y opcionalmente la reproduce.
     Con una sola canción, el src no cambia: solo se reinicia si se pide. */
  function loadSong(i, autoPlay) {
    index = ((i % SONGS.length) + SONGS.length) % SONGS.length;
    var song = SONGS[index];
    if (audio.getAttribute("src") !== song.src) {
      audio.src = song.src;
      audio.load();
    }
    if (els.cover && els.cover.getAttribute("src") !== song.cover) {
      els.cover.setAttribute("src", song.cover);
    }
    if (els.title) els.title.textContent = song.title;
    if (els.artist) els.artist.textContent = song.artist;
    els.timeTotal.textContent = fmt(audio.duration);
    if (autoPlay) {
      ensureAnalyser();
      audio.play().catch(function () { /* gesto bloqueado: se ignora */ });
    }
  }

  /* ── UI ── */
  function volIcon() {
    if (state.muted || state.volume === 0) return "fa-volume-xmark";
    if (state.volume < 0.5) return "fa-volume-low";
    return "fa-volume-high";
  }

  function applyVolume() {
    audio.volume = state.volume;
    audio.muted = state.muted;
    els.volRange.value = Math.round(state.volume * 100);
    els.volRange.style.setProperty("--vol", (state.muted ? 0 : state.volume) * 100 + "%");
    els.volBtn.innerHTML = '<i class="fa-solid ' + volIcon() + '" aria-hidden="true"></i>';
    scheduleSave();
  }

  /* La flor de la página reacciona solo mientras suena: la clase
     .is-playing la activa (efecto existente en CSS y flowers.js).
     El ticker (progreso + visualizador) vive mientras suena. */
  function syncPlaying(playing) {
    isPlaying = playing;
    host.classList.toggle("is-playing", playing);
    els.play.setAttribute("aria-label", playing ? "Pausar" : "Reproducir");
    if (playing) {
      startTicker();
    } else {
      stopTicker();
    }
    if (window.AudioManager) {
      window.AudioManager.play(playing ? "bloom" : "fold");
    }
  }

  /* El texto de tiempo solo se reescribe cuando cambia el segundo:
     evita trabajo de DOM innecesario en el bucle de 60 FPS. */
  function updateProgress(p) {
    var pct = clamp(p, 0, 1) * 100;
    els.fill.style.width = pct + "%";
    els.thumb.style.left = pct + "%";
    var t = Math.floor(audio.currentTime || 0);
    if (t !== lastTimeSec) {
      lastTimeSec = t;
      els.timeCur.textContent = fmt(t);
    }
  }

  /* ── Progreso: barra + scrubbing ── */
  function ratioFromEvent(e) {
    var r = els.bar.getBoundingClientRect();
    return clamp((e.clientX - r.left) / r.width, 0, 1);
  }

  function seekFromRatio(p) {
    if (isFinite(audio.duration)) {
      audio.currentTime = p * audio.duration;
    }
    updateProgress(p);
  }

  els.bar.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) return;
    scrubbing = true;
    els.bar.classList.add("is-scrubbing");
    try { els.bar.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
    seekFromRatio(ratioFromEvent(e));
  });

  els.bar.addEventListener("pointermove", function (e) {
    if (!scrubbing) return;
    seekFromRatio(ratioFromEvent(e));
  });

  function endScrub() {
    if (!scrubbing) return;
    scrubbing = false;
    els.bar.classList.remove("is-scrubbing");
    save();
  }
  els.bar.addEventListener("pointerup", endScrub);
  els.bar.addEventListener("pointercancel", endScrub);

  /* ── Visualizer: barras reactivas estilo B&O (canvas) ── */
  var vizCtx = null, vizW = 0, vizH = 0, vizGrad = null;
  var barHeights = [], barEnvelope = [];

  function initViz() {
    if (!els.vizCanvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = els.vizCanvas.getBoundingClientRect();
    vizW = Math.max(1, Math.round(rect.width));
    vizH = Math.max(1, Math.round(rect.height));
    els.vizCanvas.width = Math.round(vizW * dpr);
    els.vizCanvas.height = Math.round(vizH * dpr);
    vizCtx = els.vizCanvas.getContext("2d");
    if (!vizCtx) return;
    vizCtx.scale(dpr, dpr);
    vizGrad = vizCtx.createLinearGradient(0, vizH, 0, 0);
    vizGrad.addColorStop(0, "#ff8a7a");
    vizGrad.addColorStop(1, "#e85d8c");
    /* Envoltura en campana: barras más bajas en los extremos, más altas al
       centro. Alturas suavizadas (persistencia) para un baile fluido. */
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

  /* Redimensiona el canvas cuando cambia el contenedor (dpi + tamaño) */
  var vizResize = null;
  if (els.vizCanvas && window.ResizeObserver) {
    vizResize = new ResizeObserver(function () { initViz(); });
    vizResize.observe(els.vizCanvas);
  }

  /* ── Ticker: un solo bucle rAF mientras suena ── */
  var rafId = 0;

  function tick() {
    if (!scrubbing && isFinite(audio.duration)) {
      updateProgress(audio.currentTime / audio.duration);
    }
    if (isPlaying) drawViz();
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

  /* ── Eventos de audio ── */
  audio.addEventListener("play", function () {
    ensureAnalyser();
    syncPlaying(true);
  });

  audio.addEventListener("pause", function () {
    syncPlaying(false);
    save();
  });

  audio.addEventListener("ended", function () {
    if (state.repeat) {
      audio.currentTime = 0;
      updateProgress(0);
      save();
      ensureAnalyser();
      audio.play().catch(function () { /* gesto bloqueado */ });
    } else if (SONGS.length > 1) {
      loadSong(index + 1, true);
    } else {
      audio.currentTime = 0;
      updateProgress(0);
      save();
    }
  });

  audio.addEventListener("timeupdate", function () {
    scheduleSave();
  });

  audio.addEventListener("loadedmetadata", function () {
    els.timeTotal.textContent = fmt(audio.duration);
    if (state.position > 0 && state.position < audio.duration) {
      audio.currentTime = state.position;
    }
    updateProgress(audio.duration ? audio.currentTime / audio.duration : 0);
  });

  audio.addEventListener("error", function () {
    els.timeTotal.textContent = "—";
  });

  /* ── Controles ── */
  els.play.addEventListener("click", function () {
    if (audio.paused) {
      ensureAnalyser();
      audio.play().catch(function () { /* gesto bloqueado: se ignora */ });
    } else {
      audio.pause();
    }
  });

  els.prev.addEventListener("click", function () {
    var wasPlaying = !audio.paused;
    /* Al inicio de la canción actual, retrocede a la anterior (o reinicia). */
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      updateProgress(0);
      save();
      return;
    }
    if (SONGS.length > 1) {
      loadSong(index - 1, wasPlaying);
    } else {
      audio.currentTime = 0;
      updateProgress(0);
      save();
    }
  });

  els.next.addEventListener("click", function () {
    var wasPlaying = !audio.paused;
    if (SONGS.length > 1) {
      loadSong(index + 1, wasPlaying);
    } else {
      audio.currentTime = 0;
      updateProgress(0);
      if (wasPlaying) { ensureAnalyser(); audio.play().catch(function () { /* gesto bloqueado */ }); }
    }
  });

  els.repeat.addEventListener("click", function () {
    state.repeat = !state.repeat;
    els.repeat.classList.toggle("is-active", state.repeat);
    els.repeat.setAttribute("aria-pressed", String(state.repeat));
    save();
  });

  els.volBtn.addEventListener("click", function () {
    state.muted = !state.muted;
    applyVolume();
  });

  els.volRange.addEventListener("input", function () {
    state.volume = Number(els.volRange.value) / 100;
    if (state.volume > 0 && state.muted) state.muted = false;
    applyVolume();
  });

  /* Al cerrar el libro la música se detiene (comportamiento premium) */
  var navClose = document.querySelector("#navClose");
  if (navClose) {
    navClose.addEventListener("click", function () {
      if (!audio.paused) audio.pause();
    });
  }

  window.addEventListener("pagehide", function () {
    if (saveTimer) clearTimeout(saveTimer);
    if (!audio.paused) audio.pause();
    if (vizResize) vizResize.disconnect();
    save();
  });

  /* ── Init ── */
  loadSong(state.index, false);
  els.repeat.classList.toggle("is-active", state.repeat);
  els.repeat.setAttribute("aria-pressed", String(state.repeat));
  applyVolume();
  initViz();
})();
