/* ── PlayerFX: vinilo y transiciones ──
   El disco de vinilo físico asoma 24px por detrás de la portada, gira
   mientras suena, desacelera al pausar y se desliza al cambiar de
   canción. El cambio de canción sigue la secuencia: portada se desvanece
   → se reduce → asoma la nueva → cambia título → cambia artista → suena.
   Todo con transform/opacity sobre el DOM reutilizado (sin reflow). */

(function () {
  "use strict";

  var coverStage = null, cover = null, meta = null, vinyl = null, disc = null;
  var spinAngle = 0, spinSpeed = 0, spinId = 0, spinPlaying = false;
  var lastSpin = 0;
  var pending = { swap: 0, done: 0 };
  var PLAY_SPEED = 14;   /* grados por segundo, como un LP real */

  function init(host) {
    coverStage = host.querySelector(".player__coverstage");
    cover = host.querySelector(".player__cover");
    meta = host.querySelector(".player__meta");
    vinyl = host.querySelector(".player__vinyl");
    disc = host.querySelector(".player__vinyl-disc");
  }

  /* ── Giro del vinilo con aceleración/desaceleración natural ── */
  function spinTick(now) {
    var dt = lastSpin ? Math.min(0.05, (now - lastSpin) / 1000) : 0;
    lastSpin = now;
    var target = spinPlaying ? PLAY_SPEED : 0;
    var k = spinPlaying ? 0.9 : 0.28;
    spinSpeed += (target - spinSpeed) * (1 - Math.exp(-k * dt * 2.4));
    if (!spinPlaying && Math.abs(spinSpeed) < 0.04) {
      spinSpeed = 0;
      if (disc) disc.style.transform = "rotate(" + spinAngle + "deg)";
      spinId = 0;
      return;
    }
    spinAngle = (spinAngle + spinSpeed * dt) % 360;
    if (disc) disc.style.transform = "rotate(" + spinAngle + "deg)";
    spinId = requestAnimationFrame(spinTick);
  }

  function setPlaying(playing) {
    spinPlaying = playing;
    if (playing && !spinId) {
      lastSpin = 0;
      spinId = requestAnimationFrame(spinTick);
    }
  }

  /* ── Cambio de canción (secuencia de fade + escala) ── */
  function cancelPending() {
    if (pending.swap) { clearTimeout(pending.swap); pending.swap = 0; }
    if (pending.done) { clearTimeout(pending.done); pending.done = 0; }
  }

  function switchTo(song, onHidden, onDone) {
    cancelPending();
    coverStage.classList.add("is-switching");
    if (meta) meta.classList.add("is-switching");
    if (vinyl) vinyl.classList.add("is-switching");
    pending.swap = setTimeout(function () {
      pending.swap = 0;
      try { onHidden(); } catch (e) { /* el swap no debe romper el player */ }
      coverStage.classList.remove("is-switching");
      if (meta) meta.classList.remove("is-switching");
      if (vinyl) vinyl.classList.remove("is-switching");
      pending.done = setTimeout(function () {
        pending.done = 0;
        try { onDone(); } catch (e) { /* sin efectos secundarios */ }
      }, 420);
    }, 300);
  }

  window.PlayerFX = {
    init: init,
    setPlaying: setPlaying,
    switchTo: switchTo
  };
})();
