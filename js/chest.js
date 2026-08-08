/* Fase 2: interacción cinematográfica del cofre. La música no participa aquí;
   estos efectos se sintetizan después de un gesto del usuario y nunca hacen autoplay. */
(function () {
  "use strict";

  var room = document.querySelector("[data-cof-room]");
  var chest = document.querySelector("[data-cof-chest]");
  if (!room || !chest) return;

  var key = room.querySelector("[data-cof-key]");
  var closeChest = room.querySelector("[data-cof-close]");
  var cards = Array.prototype.slice.call(room.querySelectorAll("[data-card]"));
  var modal = room.querySelector(".cof-card-modal");
  var closeCard = room.querySelector("[data-card-close]");
  var message = room.querySelector("[data-card-message]");
  var title = room.querySelector("#cof-card-title");
  var state = "CLOSED";
  var timers = [];
  var audioContext = null;
  var activeSound = null;
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var copy = {
    1: ["Un instante para volver", "Hay momentos sencillos que terminan significándolo todo.", "Para Ashley · siempre"],
    2: ["Tu forma de alegrar", "Tu sonrisa tiene esa costumbre bonita de hacer que el día se sienta más ligero.", "Un recuerdo que abriga"],
    3: ["Lo que guardo de nosotros", "Entre bromas, miradas y momentos inesperados, también se construyen los recuerdos más sinceros.", "Con cariño · para ti"],
    4: ["Para cuando lo necesites", "Si alguna vez dudas de lo especial que eres, vuelve aquí: hay cariño que no se va.", "Siempre en este pequeño lugar"]
  };

  function effect(kind) {
    if (reducedMotion) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioContext = audioContext || new Ctx();
      if (audioContext.state === "suspended") audioContext.resume();
      if (activeSound) {
        try { activeSound.stop(); } catch (stopError) { /* ya terminó */ }
        activeSound = null;
      }
      var osc = audioContext.createOscillator();
      var gain = audioContext.createGain();
      var now = audioContext.currentTime;
      var freq = kind === "key" ? 170 : kind === "hinge" ? 118 : kind === "card" ? 420 : 250;
      osc.type = kind === "card" ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + .16);
      gain.gain.setValueAtTime(.0001, now);
      gain.gain.exponentialRampToValueAtTime(kind === "key" ? .035 : .022, now + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, now + (kind === "hinge" ? .42 : .2));
      osc.connect(gain).connect(audioContext.destination);
      osc.start(now);
      activeSound = osc;
      osc.stop(now + .45);
      osc.addEventListener("ended", function () {
        if (activeSound === osc) activeSound = null;
      }, { once: true });
    } catch (e) { /* el efecto es opcional y no debe bloquear la escena */ }
  }

  function setState(next) {
    state = next;
    chest.dataset.state = next;
    chest.setAttribute("aria-busy", next === "OPENING" || next === "CLOSING" ? "true" : "false");
  }

  function later(callback, delay) {
    var id = window.setTimeout(function () {
      timers = timers.filter(function (timerId) { return timerId !== id; });
      callback();
    }, delay);
    timers.push(id);
  }

  function clearTimers() {
    timers.forEach(function (timerId) { window.clearTimeout(timerId); });
    timers = [];
  }

  function openChest() {
    if (state !== "CLOSED") return;
    setState("OPENING");
    key.classList.add("is-turning");
    effect("key");
    later(function () {
      effect("hinge");
    }, reducedMotion ? 20 : 360);
    later(function () {
      setState("OPEN");
      key.classList.remove("is-turning");
    }, reducedMotion ? 40 : 1350);
  }

  function closeModal() {
    if (!modal || modal.getAttribute("aria-hidden") === "true") return;
    modal.classList.remove("is-visible");
    modal.setAttribute("aria-hidden", "true");
    if (state === "CARD_OPEN") setState("OPEN");
    effect("close");
  }

  function closeChestNow() {
    if (state === "CLOSED" || state === "OPENING" || state === "CLOSING") return;
    closeModal();
    setState("CLOSING");
    effect("hinge");
    later(function () { setState("CLOSED"); }, reducedMotion ? 20 : 1050);
  }

  function openCard(card) {
    if (state !== "OPEN" && chest.getAttribute("data-state") !== "OPEN") return;
    var data = copy[card.dataset.card] || copy[1];
    title.textContent = data[0];
    message.textContent = data[1];
    modal.querySelector("[data-card-date]").textContent = data[2];
    modal.classList.add("is-visible");
    modal.setAttribute("aria-hidden", "false");
    setState("CARD_OPEN");
    effect("card");
    if (!reducedMotion) window.setTimeout(function () { closeCard.focus(); }, 30);
  }

  key.addEventListener("click", openChest);
  closeChest.addEventListener("click", closeChestNow);
  /* Una sola ruta de eventos conserva mouse, touch y teclado sin duplicar
     acciones cuando el gesto llega desde la imagen interna. */
  room.addEventListener("click", function (event) {
    var card = event.target.closest ? event.target.closest("[data-card]") : null;
    if (card && room.contains(card)) openCard(card);
  }, true);
  closeCard.addEventListener("click", closeModal);
  modal.addEventListener("click", function (event) { if (event.target === modal) closeModal(); });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && modal.getAttribute("aria-hidden") === "false") closeModal();
  });
  room.addEventListener("pointermove", function (event) {
    if (reducedMotion || state === "OPENING" || state === "CLOSING") return;
    var rect = room.getBoundingClientRect();
    var x = (event.clientX - rect.left) / rect.width - .5;
    var y = (event.clientY - rect.top) / rect.height - .5;
    window.requestAnimationFrame(function () {
      chest.style.transform = "translate(-50%, -50%) rotateX(" + (2 - y * 2) + "deg) rotateY(" + (-8 + x * 5) + "deg)";
    });
  }, { passive: true });
  room.addEventListener("pointerleave", function () { chest.style.transform = ""; }, { passive: true });
  window.addEventListener("pagehide", function () {
    clearTimers();
    if (activeSound) {
      try { activeSound.stop(); } catch (stopError) { /* ya terminó */ }
      activeSound = null;
    }
  });
})();
