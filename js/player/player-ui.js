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
  var lastDurStr = "";
  var lastLeftStr = "";
  var lastVolIcon = null;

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
    els.glowImg = host.querySelector(".player__glow img");
    els.coverEl = host.querySelector(".player__cover");
    els.meta = host.querySelector(".player__meta");
    return els;
  }

  function setSong(song) {
    if (els.cover && els.cover.getAttribute("src") !== song.cover) {
      els.cover.setAttribute("src", song.cover);
    }
    if (els.glowImg && els.glowImg.getAttribute("src") !== song.cover) {
      els.glowImg.setAttribute("src", song.cover);
    }
    if (els.title) els.title.textContent = song.title;
    if (els.artist) els.artist.textContent = song.artist || "";
  }

  /* Progreso vía transform (scaleX) para correr solo en el compositor:
     un solo estilo por frame, sin layout ni repaint del relleno. */
  function setProgress(p) {
    var val = data.clamp(p, 0, 1);
    if (els.fill) els.fill.style.transform = "scaleX(" + val + ")";
    if (els.thumb) els.thumb.style.left = val * 100 + "%";
  }

  /* El texto de tiempo solo se reescribe cuando cambia el segundo o la
     cadena mostrada: evita trabajo de DOM innecesario en el bucle de 60 FPS. */
  function setTime(cur, dur) {
    var total = isFinite(dur) ? dur : 0;
    var durStr = data.fmt(total);
    if (durStr !== lastDurStr) {
      lastDurStr = durStr;
      if (els.timeDur) els.timeDur.textContent = durStr;
    }
    var s = Math.floor(cur || 0);
    var leftStr = "-" + data.fmt(Math.max(0, total - s));
    if (leftStr !== lastLeftStr) {
      lastLeftStr = leftStr;
      if (els.timeLeft) els.timeLeft.textContent = leftStr;
    }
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
      var pct = Math.round(v * 100);
      /* El input del slider ya se actualiza solo al arrastrar; solo se reescribe
         desde JS cuando el valor difiere (estado inicial / desmuteo). */
      if (String(els.volRange.value) !== String(pct)) {
        els.volRange.value = pct;
      }
      els.volRange.style.setProperty("--vol", (muted ? 0 : v) * 100 + "%");
    }
    var icon = volIcon(v, muted);
    /* El icono solo se reescribe cuando cambia: evita innerHTML en cada
       input del slider (decenas de eventos/segundo al arrastrar). */
    if (icon !== lastVolIcon) {
      lastVolIcon = icon;
      if (els.volBtn) {
        els.volBtn.innerHTML = '<i class="fa-solid ' + icon + '" aria-hidden="true"></i>';
        els.volBtn.setAttribute("aria-label", muted ? "Desmutear" : "Silenciar");
      }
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
