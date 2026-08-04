/* ── Reproductor de "nuestra canción" (página 10) ──
   Módulo independiente: no toca js/script.js, ni flores, ni sonidos.
   Usa el audio real (HTML5), sin reproducción automática: la canción
   solo suena cuando el usuario pulsa Play.
   Lógica preparada para varias canciones (SONGS + Anterior/Siguiente):
   con una sola canción, Anterior y Siguiente reinician; Repetir (loop)
   reproduce en bucle. Persiste en localStorage: volumen, silencio,
   posición, canción activa y estado de repetir.
   Mientras suena añade .is-playing a .page-music, lo que mantiene viva
   la reacción de la flor de la página (efecto existente en CSS + flores). */

(function () {
  "use strict";

  var STORAGE_KEY = "libro-enana.song-player";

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
    cover: host.querySelector(".player__cover img")
  };
  if (!els.play || !els.bar || !els.fill || !els.prev || !els.next || !els.repeat) return;

  var audio = document.createElement("audio");
  /* auto: descarga el archivo para permitir el seek en cualquier momento
     (con metadata el navegador podría no poder saltar dentro de la canción) */
  audio.preload = "auto";
  host.appendChild(audio);

  var index = 0;
  var scrubbing = false;
  var saveTimer = null;

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function fmt(s) {
    s = Math.max(0, Math.floor(s || 0));
    return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60);
  }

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
      audio.play().catch(function () { /* gesto bloqueado: se ignora */ });
    }
  }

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

  function setPlayIcon(playing) {
    els.play.classList.toggle("is-playing", playing);
    els.play.setAttribute("aria-label", playing ? "Pausar" : "Reproducir");
    els.play.innerHTML = playing
      ? '<i class="fa-solid fa-pause" aria-hidden="true"></i>'
      : '<i class="fa-solid fa-play" aria-hidden="true"></i>';
  }

  /* La flor de la página reacciona solo mientras suena: la clase
     .is-playing la activa (efecto existente en CSS y flowers.js). */
  function syncPlaying(playing) {
    host.classList.toggle("is-playing", playing);
    setPlayIcon(playing);
    if (window.AudioManager) {
      window.AudioManager.play(playing ? "bloom" : "fold");
    }
  }

  function updateProgress(p) {
    var pct = clamp(p, 0, 1) * 100;
    els.fill.style.width = pct + "%";
    els.thumb.style.left = pct + "%";
    els.timeCur.textContent = fmt(audio.currentTime);
  }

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

  audio.addEventListener("play", function () {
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
    if (scrubbing) return;
    updateProgress(audio.duration ? audio.currentTime / audio.duration : 0);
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

  els.play.addEventListener("click", function () {
    if (audio.paused) {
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
      if (wasPlaying) audio.play().catch(function () { /* gesto bloqueado */ });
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

  els.bar.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) return;
    scrubbing = true;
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
    save();
  }
  els.bar.addEventListener("pointerup", endScrub);
  els.bar.addEventListener("pointercancel", endScrub);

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
    save();
  });

  loadSong(state.index, false);
  els.repeat.classList.toggle("is-active", state.repeat);
  els.repeat.setAttribute("aria-pressed", String(state.repeat));
  applyVolume();
})();
