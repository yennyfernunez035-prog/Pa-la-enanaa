    (function () {
      "use strict";

      var scene = document.querySelector(".gb-scene");
      if (!scene) return;

      var boxWrap = scene.querySelector(".gb-box-wrap");
      var boxPos = scene.querySelector(".gb-box-position");
      var lidRig = scene.querySelector(".gb-lid-rig");
      var bow = scene.querySelector(".gb-bow");
      var innerGlow = scene.querySelector(".gb-inner-glow");
      var shadow = scene.querySelector(".gb-contact-shadow");
      var hit = scene.querySelector(".gb-hit");
      var cards = Array.from(scene.querySelectorAll(".gb-card"));
      var cardView = scene.querySelector(".gb-card-view");
      var viewIcon = scene.querySelector(".gb-card-view__icon");
      var viewText = scene.querySelector(".gb-card-view__text");
      var viewSig = scene.querySelector(".gb-card-view__sig");
      var viewClose = scene.querySelector(".gb-card-view__close");
      var wash = scene.querySelector(".gb-card-view__wash");
      var btnReclose = scene.querySelector(".gb-reclose");

      var CARD_DATA = [
        { icon: "✿", text: "Eres la clase de persona que hace que todo se sienta más bonito.", sig: "— para ti" },
        { icon: "☾", text: "Gracias por existir de la forma en que existes: sin pedir permiso y sin darte cuenta de cuánto iluminas.", sig: "— con cariño" },
        { icon: "✦", text: "Si algún día dudas de ti, recuerda: hay alguien que te piensa con una sonrisa.", sig: "— siempre" },
        { icon: "❋", text: "Tu presencia vale más de lo que imaginas. No lo olvides.", sig: "— yo" }
      ];

      var RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var DUR = RM ? 0.001 : 1;

      var STATE = {
        REST: "REST",
        OPENING: "OPENING",
        READY: "READY",
        CLOSING: "CLOSING"
      };

      var currentState = STATE.REST;
      var isRunning = false;
      var isCardOpen = false;
      var activeTimeline = null;

      function setState(s) {
        currentState = s;
        scene.setAttribute("data-state", s);
      }

      function playSound(type) {
        if (window.AudioManager && typeof window.AudioManager.play === "function") {
          window.AudioManager.play(type);
        }
      }

      function getAnchors() {
        var isMobile = window.innerWidth <= 600;
        if (isMobile) {
          return [
            { x: -115, y: -135, z: 120, rot: -5, scale: 0.85 },
            { x: 115, y: -125, z: 120, rot: 4, scale: 0.85 },
            { x: -120, y: 115, z: 130, rot: -3, scale: 0.85 },
            { x: 120, y: 120, z: 130, rot: 4, scale: 0.85 }
          ];
        }
        return [
          { x: -195, y: -115, z: 120, rot: -4.5, scale: 0.95 },
          { x: 195, y: -105, z: 120, rot: 3.8, scale: 0.95 },
          { x: -200, y: 95, z: 130, rot: -2.8, scale: 0.95 },
          { x: 195, y: 100, z: 130, rot: 3.5, scale: 0.95 }
        ];
      }

      function resetState() {
        if (activeTimeline) activeTimeline.kill();
        isRunning = false;
        isCardOpen = false;
        setState(STATE.REST);
        hit.setAttribute("aria-expanded", "false");

        gsap.set(boxPos, { y: 0, scale: 1, opacity: 1, clearProps: "all" });
        gsap.set(lidRig, { rotationX: 0 });
        gsap.set(bow, { x: 0, y: 0, z: 0, rotation: 0, scale: 1, opacity: 1 });
        gsap.set(innerGlow, { opacity: 0 });
        gsap.set(shadow, { scale: 1, opacity: 0.8 });

        cards.forEach(function (card) {
          gsap.set(card, {
            x: 0,
            y: 0,
            z: -10,
            rotationX: 0,
            rotationY: 0,
            rotationZ: 0,
            scale: 0.35,
            opacity: 0
          });
          card.classList.remove("is-live");
          card.tabIndex = -1;
          card.setAttribute("aria-hidden", "true");
        });
      }

      function openGiftBox() {
        if (isRunning || currentState === STATE.READY || currentState === STATE.OPENING) return;
        isRunning = true;
        setState(STATE.OPENING);
        hit.setAttribute("aria-expanded", "true");

        playSound("bloom");

        var anchors = getAnchors();
        var tl = gsap.timeline({
          onComplete: function () {
            isRunning = false;
            setState(STATE.READY);
          }
        });
        activeTimeline = tl;

        // 1. Anticipación
        tl.to(boxPos, {
          scaleY: 0.96,
          scaleX: 1.02,
          y: 4,
          duration: 0.18 * DUR,
          ease: "power2.inOut"
        }, 0);

        // 2. Liberación del lazo: se tensa, salta y cae con peso a la "mesa"
        tl.to(bow, {
          y: -25,
          z: 30,
          scale: 1.08,
          rotation: -6,
          duration: 0.22 * DUR,
          ease: "back.out(1.5)"
        }, 0.12 * DUR);

        tl.to(bow, {
          x: -165,
          y: 158,
          z: 150,
          rotation: 74,
          scale: 0.94,
          duration: 0.8 * DUR,
          ease: "power2.in"
        }, 0.34 * DUR);

        // Asentamiento suave al tocar la superficie
        tl.to(bow, {
          y: 148,
          rotation: 66,
          duration: 0.22 * DUR,
          ease: "power1.out"
        }, 1.12 * DUR);

        tl.call(function () { playSound("fold"); }, [], 1.1 * DUR);

        // 3. Apertura de tapa con bisagra
        tl.to(boxPos, {
          scaleY: 1,
          scaleX: 1,
          y: -2,
          duration: 0.5 * DUR,
          ease: "power2.out"
        }, 0.25 * DUR);

        tl.to(lidRig, {
          rotationX: -114,
          duration: 0.75 * DUR,
          ease: "power3.out"
        }, 0.3 * DUR);

        tl.to(lidRig, {
          rotationX: -108,
          duration: 0.3 * DUR,
          ease: "power1.inOut"
        }, 1.05 * DUR);

        // 4. Luz interior
        tl.to(innerGlow, {
          opacity: 0.85,
          duration: 0.5 * DUR,
          ease: "power1.out"
        }, 0.6 * DUR);

        // 5. Cartas emergen desde la cavidad
        var cardStartDelay = 0.85 * DUR;
        var staggerTime = 0.12 * DUR;

        cards.forEach(function (card, i) {
          var a = anchors[i];
          var cardTime = cardStartDelay + (i * staggerTime);

          gsap.set(card, {
            x: 0,
            y: 0,
            z: 0,
            scale: 0.4,
            rotationZ: (i % 2 === 0 ? -3 : 3),
            opacity: 0
          });

          if (i === 0) {
            tl.call(function () { playSound("letterOpen"); }, [], cardTime);
          }

          tl.to(card, {
            y: -85,
            z: 40,
            scale: 0.75,
            opacity: 1,
            duration: 0.45 * DUR,
            ease: "power2.out"
          }, cardTime);

          tl.to(card, {
            x: a.x,
            y: a.y,
            z: a.z,
            scale: a.scale,
            rotationZ: a.rot,
            duration: 0.65 * DUR,
            ease: "power3.out"
          }, cardTime + 0.35 * DUR);

          tl.to(card, {
            y: a.y - 4,
            duration: 0.18 * DUR,
            ease: "power1.out"
          }, cardTime + 0.95 * DUR);

          tl.to(card, {
            y: a.y,
            duration: 0.22 * DUR,
            ease: "power2.inOut",
            onComplete: function () {
              card.classList.add("is-live");
              card.tabIndex = 0;
              card.setAttribute("aria-hidden", "false");
            }
          }, cardTime + 1.13 * DUR);
        });
      }

      function closeGiftBox() {
        if (isRunning || currentState !== STATE.READY || isCardOpen) return;
        isRunning = true;
        setState(STATE.CLOSING);
        hit.setAttribute("aria-expanded", "false");

        playSound("fold");

        cards.forEach(function (c) {
          c.classList.remove("is-live");
          c.tabIndex = -1;
          c.setAttribute("aria-hidden", "true");
        });

        var tl = gsap.timeline({
          onComplete: function () {
            isRunning = false;
            setState(STATE.REST);
          }
        });
        activeTimeline = tl;

        cards.forEach(function (card, i) {
          tl.to(card, {
            x: 0,
            y: 0,
            z: 0,
            scale: 0.35,
            opacity: 0,
            rotationZ: 0,
            duration: 0.4 * DUR,
            ease: "power2.in"
          }, i * 0.05 * DUR);
        });

        tl.to(innerGlow, {
          opacity: 0,
          duration: 0.3 * DUR,
          ease: "power1.out"
        }, 0.25 * DUR);

        tl.to(lidRig, {
          rotationX: 0,
          duration: 0.55 * DUR,
          ease: "power3.inOut"
        }, 0.35 * DUR);

        tl.to(bow, {
          x: 0,
          y: 0,
          z: 0,
          rotation: 0,
          scale: 1,
          opacity: 1,
          duration: 0.45 * DUR,
          ease: "back.out(1.2)"
        }, 0.55 * DUR);

        tl.to(boxPos, {
          y: 2,
          duration: 0.12 * DUR,
          ease: "power1.out"
        }, 0.9 * DUR);

        tl.to(boxPos, {
          y: 0,
          duration: 0.2 * DUR,
          ease: "power1.inOut"
        }, 1.02 * DUR);
      }

      function openCardModal(idx) {
        if (isCardOpen || isRunning) return;
        isCardOpen = true;

        playSound("letterOpen");

        var data = CARD_DATA[idx] || CARD_DATA[0];
        viewIcon.textContent = data.icon;
        viewText.textContent = data.text;
        viewSig.textContent = data.sig;

        cardView.classList.add("is-open");
        cardView.setAttribute("aria-hidden", "false");
        try { viewClose.focus(); } catch (e) {}
      }

      function closeCardModal() {
        if (!isCardOpen) return;
        isCardOpen = false;

        playSound("letterClose");

        cardView.classList.remove("is-open");
        cardView.setAttribute("aria-hidden", "true");
      }

      function bindEvents() {
        /* Las caras 3D se pintan por encima del hit-area invisible, así que
           el clic real llega a .gb-box-wrap por bubbling. El botón .gb-hit
           queda solo para teclado/lectores de pantalla. */
        function onBoxActivate(e) {
          e.stopPropagation();
          if (currentState === STATE.REST) openGiftBox();
        }
        hit.addEventListener("click", onBoxActivate);
        if (boxWrap) boxWrap.addEventListener("click", onBoxActivate);

        if (boxWrap) {
          boxWrap.addEventListener("pointerover", function () {
            if (currentState === STATE.REST) playSound("hover");
          });
        }

        cards.forEach(function (card, idx) {
          card.addEventListener("click", function (e) {
            e.stopPropagation();
            if (card.classList.contains("is-live")) {
              openCardModal(idx);
            }
          });
          card.addEventListener("keydown", function (e) {
            if ((e.key === "Enter" || e.key === " ") && card.classList.contains("is-live")) {
              e.preventDefault();
              e.stopPropagation();
              openCardModal(idx);
            }
          });
        });

        viewClose.addEventListener("click", function (e) {
          e.stopPropagation();
          closeCardModal();
        });

        wash.addEventListener("click", function () {
          closeCardModal();
        });

        document.addEventListener("keydown", function (e) {
          if (e.key === "Escape") {
            if (isCardOpen) closeCardModal();
            else if (currentState === STATE.READY) closeGiftBox();
          }
        });

        if (btnReclose) {
          btnReclose.addEventListener("click", function () {
            if (currentState === STATE.READY) closeGiftBox();
          });
        }

        resetState();
      }

      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bindEvents);
      } else {
        bindEvents();
      }

      window.__giftBoxShowcase = {
        open: openGiftBox,
        close: closeGiftBox,
        reset: resetState
      };
    })();
