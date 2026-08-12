/* ── Reproductor de álbum (página 10) ──
   Orquesta los módulos de js/player/:
     player-data     → estado persistente (volumen, canción, repetir, posición)
     player-playlist → canciones del álbum
     player-audio    → <audio> + AnalyserNode + visualizador
     player-ui       → actualizaciones del DOM
     player-fx       → vinilo físico y transiciones entre canciones
   Mientras suena añade .is-playing a .page-music (reacción de la flor).
   Sin reproducción automática: el audio solo suena tras un gesto. */

(function () {
  "use strict";

  var host = document.querySelector(".page-music");
  if (!host) return;

  var P = window.PlayerPlaylist;
  var Data = window.PlayerData;
  var Audio = window.PlayerAudio;
  var UI = window.PlayerUI;
  var FX = window.PlayerFX;
  if (!P || !Data || !Audio || !UI || !FX) return;

  var els = UI.init(host, Data);
  if (!P.length) {
    host.classList.add("is-empty");
    if (els.title) els.title.textContent = "Sin canciones";
    if (els.artist) els.artist.textContent = "Agrega tus propios archivos cuando quieras";
    [els.play, els.prev, els.next, els.repeat].forEach(function (button) {
      if (button) button.disabled = true;
    });
    if (els.timeCur) els.timeCur.textContent = "0:00";
    if (els.timeDur) els.timeDur.textContent = "0:00";
    if (els.timeLeft) els.timeLeft.textContent = "—";
    return;
  }

  if (!els.play || !els.bar || !els.prev || !els.next || !els.repeat) return;

  Audio.init(host);
  FX.init(host);

  var state = Data.load(P.length);
  var index = state.index;
  var saveTimer = null;
  var restoredOnce = false;

  /* ── Persistencia (auto-guardado con debounce) ── */
  function flush() {
    Data.save(state, Audio.currentTime);
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 800);
  }

  /* ── Cambio de canción ── */
  function loadSong(i, autoplay) {
    index = P.normalize(i);
    state.index = index;
    var song = P.get(index);
    var wasPlaying = autoplay;
    FX.switchTo(song, function () {
      UI.setSong(song);
      Audio.setSource(song.audio);
      UI.setTime(Audio.currentTime, Audio.duration);
    }, function () {
      if (wasPlaying) {
        Audio.ensureAnalyser();
        Audio.play().catch(function () { /* gesto bloqueado: se ignora */ });
      }
    });
    scheduleSave();
  }

  /* ── UI: estado de reproducción ── */
  function syncPlaying(playing) {
    UI.setPlaying(playing);
    FX.setPlaying(playing);
    if (window.AudioManager) {
      window.AudioManager.play(playing ? "bloom" : "fold");
    }
  }

  function applyVolume() {
    Audio.setVolume(state.volume);
    Audio.setMuted(state.muted);
    UI.setVolume(state.volume, state.muted);
    scheduleSave();
  }

  /* ── Progreso: barra + scrubbing con pointer capture ── */
  /* El rect de la barra se cachea al pulsar y se invalida con resize:
     evita un getBoundingClientRect() (lectura de layout) en cada pointermove. */
  var barRect = null;
  function refreshBarRect() {
    barRect = els.bar.getBoundingClientRect();
  }
  window.addEventListener("resize", function () { barRect = null; });

  function ratioFromEvent(e) {
    if (!barRect) refreshBarRect();
    return Data.clamp((e.clientX - barRect.left) / barRect.width, 0, 1);
  }

  /* Preview visual mientras se arrastra; el seek real se aplica al soltar. */
  var scrubRatio = 0;
  var scrubRaf = 0;

  function previewSeek(p) {
    UI.setProgress(p);
    UI.setTime(isFinite(Audio.duration) ? p * Audio.duration : 0, Audio.duration);
  }

  function applyScrub() {
    scrubRaf = 0;
    if (isFinite(Audio.duration)) {
      Audio.seek(scrubRatio * Audio.duration);
    }
    UI.setProgress(scrubRatio);
    UI.setTime(Audio.currentTime, Audio.duration);
  }

  els.bar.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) return;
    Audio.scrubbing = true;
    els.bar.classList.add("is-scrubbing");
    try { els.bar.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
    refreshBarRect();
    scrubRatio = ratioFromEvent(e);
    previewSeek(scrubRatio);
  });

  els.bar.addEventListener("pointermove", function (e) {
    if (!Audio.scrubbing) return;
    scrubRatio = ratioFromEvent(e);
    /* Un solo repintado por frame del preview (throttle con rAF). */
    if (!scrubRaf) {
      scrubRaf = requestAnimationFrame(function () { previewSeek(scrubRatio); });
    }
  });

  function endScrub() {
    if (!Audio.scrubbing) return;
    Audio.scrubbing = false;
    els.bar.classList.remove("is-scrubbing");
    if (scrubRaf) { cancelAnimationFrame(scrubRaf); scrubRaf = 0; }
    applyScrub();
    flush();
    barRect = null;
  }
  els.bar.addEventListener("pointerup", endScrub);
  els.bar.addEventListener("pointercancel", endScrub);

  /* ── Eventos de audio ── */
  Audio.on("tick", function (cur, dur) {
    UI.setTick(cur, dur);
  });

  Audio.on("play", function () { syncPlaying(true); });

  Audio.on("pause", function () {
    syncPlaying(false);
    flush();
  });

  Audio.on("ended", function () {
    if (state.repeatMode === 2) {
      Audio.seek(0);
      UI.setProgress(0);
      UI.setTime(0, Audio.duration);
      scheduleSave();
      Audio.ensureAnalyser();
      Audio.play().catch(function () { /* gesto bloqueado */ });
    } else if (state.repeatMode === 1 || index < P.length - 1) {
      loadSong(index + 1, true);
    } else {
      Audio.seek(0);
      UI.setProgress(0);
      UI.setTime(0, Audio.duration);
      scheduleSave();
    }
  });

  Audio.on("timeupdate", scheduleSave);

  Audio.on("loadedmetadata", function () {
    var dur = Audio.duration;
    UI.setTime(Audio.currentTime || 0, dur);
    UI.setProgress(dur ? (Audio.currentTime || 0) / dur : 0);
    if (!restoredOnce && state.position > 0 && isFinite(dur) && state.position < dur) {
      Audio.seek(state.position);
      UI.setProgress(state.position / dur);
      UI.setTime(state.position, dur);
    }
    restoredOnce = true;
    state.position = 0;
  });

  Audio.on("error", function () {
    if (els.timeDur) els.timeDur.textContent = "—";
  });

  /* ── Controles ── */
  els.play.addEventListener("click", function () {
    Audio.ensureAnalyser();
    Audio.toggle().catch(function () { /* gesto bloqueado: se ignora */ });
  });

  /* La portada también alterna play/pausa (y se hunde al pulsar) */
  if (els.coverEl) {
    els.coverEl.addEventListener("click", function () {
      Audio.ensureAnalyser();
      Audio.toggle().catch(function () { /* gesto bloqueado */ });
    });
  }

  els.prev.addEventListener("click", function () {
    var wasPlaying = !Audio.paused;
    /* Al inicio de la canción actual, retrocede a la anterior (o reinicia). */
    if (Audio.currentTime > 3) {
      Audio.seek(0);
      UI.setProgress(0);
      UI.setTime(0, Audio.duration);
      scheduleSave();
      return;
    }
    loadSong(index - 1, wasPlaying);
  });

  els.next.addEventListener("click", function () {
    loadSong(index + 1, !Audio.paused);
  });

  els.repeat.addEventListener("click", function () {
    state.repeatMode = (state.repeatMode + 1) % Data.REPEAT_MODES;
    UI.setRepeat(state.repeatMode);
    scheduleSave();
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
      if (!Audio.paused) Audio.pause();
    });
  }

  window.addEventListener("pagehide", function () {
    if (saveTimer) clearTimeout(saveTimer);
    if (!Audio.paused) Audio.pause();
    flush();
  });

  /* ── Init ── */
  UI.setSong(P.get(index));
  UI.setRepeat(state.repeatMode);
  Audio.setSource(P.get(index).audio);
  applyVolume();
})();
