/* ── PlayerData: estado y persistencia ──
   Lee/escribe el estado del reproductor en localStorage y ofrece
   utilidades (clamp, formato de tiempo) compartidas por los módulos.
   Estado persistido: volumen, silencio, posición, canción activa y
   modo de repetición (0 normal · 1 loop playlist · 2 loop canción). */

(function () {
  "use strict";

  var STORAGE_KEY = "libro-enana.album-player";
  var REPEAT_MODES = 3;

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function fmt(s) {
    s = Math.max(0, Math.floor(s || 0));
    return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60);
  }

  function load(listLength) {
    var d = null;
    try {
      d = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    } catch (e) { /* sin valores previos */ }
    return {
      volume: d && isFinite(d.volume) ? clamp(Number(d.volume), 0, 1) : 0.8,
      muted: !!(d && d.muted),
      position: d && isFinite(d.position) ? Math.max(0, Number(d.position)) : 0,
      index: d && isFinite(d.index) ? clamp(Math.round(d.index), 0, listLength - 1) : 0,
      repeatMode: d && isFinite(d.repeatMode) ? clamp(Math.round(d.repeatMode), 0, REPEAT_MODES - 1) : 0
    };
  }

  function save(state, position) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        volume: Math.round(state.volume * 100) / 100,
        muted: state.muted,
        position: position || 0,
        index: state.index,
        repeatMode: state.repeatMode
      }));
    } catch (e) { /* almacenamiento no disponible */ }
  }

  window.PlayerData = {
    clamp: clamp,
    fmt: fmt,
    REPEAT_MODES: REPEAT_MODES,
    load: load,
    save: save
  };
})();
