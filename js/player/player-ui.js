/* ── PlayerUI: DOM del reproductor ──
   Centraliza el acceso a los elementos y las actualizaciones visuales:
   portada, título/artista, tiempos (actual · duración · restante), barra
   de progreso, volumen y estados (repetir, reproduciendo). Nada de
   animación aquí: solo escribir el DOM; los efectos viven en player-fx. */

(function () {
  "use strict";

  var els = {};
  var data = null;
  var lastSec = -1;

  function init(host, PlayerData) {
    data = PlayerData;
    els.host = host;
    els.play = host.querySelector("[data-action='toggle']");
    els.prev = host.querySelector("[data-action='prev']");
    els.next = host.querySelector("[data-action='next']");
    els.repeat = host.querySelector("[data-action='repeat']");
    els.volBtn = host.querySelector("[data-action='volume']");
    els.volRange = host.querySelector(".player__volume");
    els.bar = host.querySelector(".player__bar");
    els.fill = host.querySelector(".player__bar-fill");
    els.thumb = host.querySelector(".player__bar-thumb");
    els.timeCur = host.querySelector(".player__time-cur");
    els.timeDur = host.querySelector(".player__time-dur");
    els.timeLeft = host.querySelector(".player__time-left");
    els.title = host.querySelector(".player__title");
    els.artist = host.querySelector(".player__artist");
    els.cover = host.querySelector(".player__cover img");
    els.coverEl = host.querySelector(".player__cover");
    els.meta = host.querySelector(".player__meta");
    return els;
  }

  function setSong(song) {
    if (els.cover && els.cover.getAttribute("src") !== song.cover) {
      els.cover.setAttribute("src", song.cover);
    }
    if (els.title) els.title.textContent = song.title;
    if (els.artist) els.artist.textContent = song.artist || "";
  }

  function setProgress(p) {
    var pct = data.clamp(p, 0, 1) * 100;
    if (els.fill) els.fill.style.width = pct + "%";
    if (els.thumb) els.thumb.style.left = pct + "%";
  }

  /* El texto de tiempo solo se reescribe cuando cambia el segundo:
     evita trabajo de DOM innecesario en el bucle de 60 FPS. */
  function setTime(cur, dur) {
    var total = isFinite(dur) ? dur : 0;
    if (els.timeDur) els.timeDur.textContent = data.fmt(total);
    if (els.timeLeft) els.timeLeft.textContent = "-" + data.fmt(Math.max(0, total - cur));
    var s = Math.floor(cur || 0);
    if (s !== lastSec) {
      lastSec = s;
      if (els.timeCur) els.timeCur.textContent = data.fmt(s);
    }
  }

  function setTick(cur, dur) {
    setProgress(dur ? cur / dur : 0);
    setTime(cur, dur);
  }

  function volIcon(v, muted) {
    if (muted || v === 0) return "fa-volume-xmark";
    if (v < 0.5) return "fa-volume-low";
    return "fa-volume-high";
  }

  function setVolume(v, muted) {
    if (els.volRange) {
      els.volRange.value = Math.round(v * 100);
      els.volRange.style.setProperty("--vol", (muted ? 0 : v) * 100 + "%");
    }
    if (els.volBtn) {
      els.volBtn.innerHTML = '<i class="fa-solid ' + volIcon(v, muted) + '" aria-hidden="true"></i>';
      els.volBtn.setAttribute("aria-label", muted ? "Desmutear" : "Silenciar");
    }
  }

  var REPEAT_LABELS = ["Repetir apagado", "Repetir álbum", "Repetir una canción"];

  function setRepeat(mode) {
    if (!els.repeat) return;
    var active = mode > 0;
    els.repeat.classList.toggle("is-active", active);
    els.repeat.classList.toggle("is-one", mode === 2);
    els.repeat.setAttribute("aria-pressed", String(active));
    els.repeat.setAttribute("aria-label", REPEAT_LABELS[mode]);
    els.repeat.setAttribute("title", REPEAT_LABELS[mode]);
  }

  function setPlaying(playing) {
    if (!els.host) return;
    els.host.classList.toggle("is-playing", playing);
    if (els.play) els.play.setAttribute("aria-label", playing ? "Pausar" : "Reproducir");
  }

  window.PlayerUI = {
    init: init,
    setSong: setSong,
    setProgress: setProgress,
    setTime: setTime,
    setTick: setTick,
    setVolume: setVolume,
    setRepeat: setRepeat,
    setPlaying: setPlaying
  };
})();
