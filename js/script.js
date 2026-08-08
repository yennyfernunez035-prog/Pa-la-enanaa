
    const surpriseBtn = document.querySelector("#surpriseBtn");
    const letterBtn = document.querySelector("#letterBtn");
    const hiddenMessage = document.querySelector("#hiddenMessage");

    function makeBurst() {
      for (let i = 0; i < 18; i += 1) {
        const heart = document.createElement("span");
        heart.className = "heart";
        heart.style.setProperty("--left", `${Math.random() * 100}%`);
        heart.style.setProperty("--duration", `${7 + Math.random() * 4}s`);
        heart.style.bottom = `${Math.random() * 18}px`;
        heart.style.background = i % 2 === 0 ? "rgba(232, 93, 140, 0.72)" : "rgba(255, 138, 122, 0.72)";
        document.querySelector(".hearts").appendChild(heart);
        window.setTimeout(() => heart.remove(), 9000);
      }
    }

    surpriseBtn.addEventListener("click", () => {
      makeBurst();
      surpriseBtn.textContent = "Ashley Nicolle es muy especial ♥";
    });

    letterBtn.addEventListener("click", () => {
      hiddenMessage.classList.toggle("open");
      letterBtn.textContent = hiddenMessage.classList.contains("open")
        ? "Cerrar mensajito"
        : "Abrir un mensajito más";
    });

/* ── Libro 3D: interacción optimizada (rAF + lerp, solo activa al moverse) ── */
const book = document.querySelector("#magicBook");
const bookShine = document.querySelector(".book__shine");
const bookBack = document.querySelector(".book__back");
const bookPages = Array.from(document.querySelectorAll(".book__page"));
const bookSheets = Array.from(document.querySelectorAll(".book__sheet"));
const bookPagesBlock = document.querySelector(".book__pages");

/* Virtualización: 0 = portada cerrada; 1-10 = hoja actual.
   Solo se renderizan las hojas visibles o cercanas a la actual. */
let currentPage = 0;

function setActivePage(index) {
    currentPage = index;
    const atEnd = currentPage >= bookPages.length;
    if (bookBack) {
        bookBack.classList.toggle("is-hidden", currentPage < bookPages.length);
    }
    if (bookPagesBlock) {
        bookPagesBlock.classList.toggle("is-away", atEnd && viewingBack);
    }
    bookPages.forEach((page, i) => {
        const num = i + 1;
        const flipped = num <= currentPage - 1 || (atEnd && viewingBack && num === currentPage);
        const near = currentPage > 0 && num >= currentPage - 1 && num <= currentPage + 1;
        page.classList.toggle("is-hidden", !near && !flipped);
        page.classList.toggle("is-open", flipped);
    });
}
setActivePage(0);

/* La inclinación 3D y el brillo solo se aplican en dispositivos con puntero fino. */
const coarse = window.matchMedia && window.matchMedia("(pointer: coarse)");
if (!(coarse && coarse.matches)) {
    const target = { rx: 0, ry: 0, rz: 0, s: 1, ty: 0, shineX: -120 };
    const current = { rx: 0, ry: 0, rz: 0, s: 1, ty: 0, shineX: -120 };
    let rafId = null;
    let rect = null;

    function applyFrame() {
        let moving = false;
        Object.keys(current).forEach((k) => {
            current[k] += (target[k] - current[k]) * 0.14;
            if (Math.abs(target[k] - current[k]) > 0.01) moving = true;
        });
        book.style.transform =
            `translateY(${current.ty}px) rotateX(${current.rx}deg) rotateY(${current.ry}deg) rotate(${current.rz}deg) scale(${current.s})`;
        if (bookShine) {
            bookShine.style.transform = `translateX(${current.shineX}px)`;
        }
        if (moving) {
            rafId = requestAnimationFrame(applyFrame);
        } else {
            rafId = null;
        }
    }

    function schedule() {
        if (rafId === null) rafId = requestAnimationFrame(applyFrame);
    }

    book.addEventListener("mousemove", (e) => {
        if (!rect) rect = book.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const cx = rect.width / 2;
        const cy = rect.height / 2;
        target.ry = (x - cx) / 12;
        target.rx = -(y - cy) / 12;
        target.s = 1.04;
        target.rz = 0;
        target.ty = 0;
        if (bookShine) target.shineX = x - 50;
        schedule();
    });

    book.addEventListener("mouseenter", () => {
        target.ty = -10;
        target.rz = -4;
        target.s = 1.03;
        if (bookShine) bookShine.classList.add("is-active");
        schedule();
    });

    book.addEventListener("mouseleave", () => {
        target.rx = 0;
        target.ry = 0;
        target.rz = 0;
        target.s = 1;
        target.ty = 0;
        if (bookShine) {
            bookShine.classList.remove("is-active");
            target.shineX = -120;
        }
        schedule();
    });

    window.addEventListener("resize", () => {
        rect = null;
    });
}

/* ── Lenis (smooth scroll) ── */
if (typeof Lenis !== "undefined") {
    const lenis = new Lenis({ smoothWheel: true });
    function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener("click", (e) => {
            const id = anchor.getAttribute("href");
            if (id.length > 1) {
                const el = document.querySelector(id);
                if (el) {
                    e.preventDefault();
                    lenis.scrollTo(el);
                }
            }
        });
    });
}

/* ── AOS (scroll reveal) — solo si hay elementos [data-aos] ── */
if (typeof AOS !== "undefined" && document.querySelector("[data-aos]")) {
    AOS.init({ duration: 800, once: true });
}

/* ── GSAP, Howler, tsParticles, Lottie — listas para usar ── */

/* ── Llave y apertura del libro (un único timeline GSAP) ── */
const bookKey = document.querySelector("#bookKey");
const bookLockEl = document.querySelector("#bookLock");
const bookCover = document.querySelector(".book__cover");

let bookOpened = false;
let soundCtx = null;

/* Sonido sintetizado con Web Audio (sin archivos externos) */
function playSound(type) {
    try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!soundCtx) soundCtx = new AC();
        const ctx = soundCtx;
        if (ctx.state === "suspended") ctx.resume();
        const t0 = ctx.currentTime;
        const tone = (freq, dur, start, wave, vol) => {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = wave;
            o.frequency.value = freq;
            g.gain.setValueAtTime(0, start);
            g.gain.linearRampToValueAtTime(vol, start + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
            o.connect(g);
            g.connect(ctx.destination);
            o.start(start);
            o.stop(start + dur + 0.02);
        };
        if (type === "insert") {
            tone(280, 0.09, t0, "square", 0.1);
            tone(180, 0.08, t0 + 0.06, "square", 0.07);
        } else if (type === "turn") {
            tone(160, 0.12, t0, "triangle", 0.16);
            tone(220, 0.1, t0 + 0.09, "triangle", 0.1);
        } else if (type === "unlock") {
            tone(660, 0.14, t0, "triangle", 0.16);
            tone(880, 0.2, t0 + 0.12, "triangle", 0.16);
            tone(1320, 0.28, t0 + 0.24, "sine", 0.12);
        }
    } catch (err) {
        /* Sin sonido si el navegador lo bloquea */
    }
}

if (bookKey && bookLockEl && bookCover && bookPagesBlock && typeof gsap !== "undefined") {
    bookKey.addEventListener("click", () => {
        if (bookOpened) return;
        bookOpened = true;

        bookKey.classList.add("no-float");
        bookKey.getBoundingClientRect(); /* reflow para medir sin la animación de flote */

        const keyRect = bookKey.getBoundingClientRect();
        const lockRect = bookLockEl.getBoundingClientRect();
        const dx = (lockRect.left + lockRect.width / 2) - (keyRect.left + keyRect.width / 2);
        const dy = (lockRect.top + lockRect.height / 2) - (keyRect.top + keyRect.height / 2);

        const tl = gsap.timeline();
        tl.set(bookKey, { rotation: 32 })
            .to(bookKey, {
                x: dx, y: dy, rotation: 8,
                duration: 0.9, ease: "power2.inOut"
            })
            .to(bookKey, {
                scale: 0.35, rotation: 8,
                duration: 0.3, ease: "power2.in",
                onStart: () => playSound("insert")
            })
            .to(bookKey, {
                rotation: 70, scale: 0.35,
                duration: 0.55, ease: "power2.inOut",
                onStart: () => playSound("turn")
            })
            .to(bookKey, {
                opacity: 0, scale: 0.05,
                duration: 0.9, ease: "power1.inOut"
            })
            .call(() => {
                bookLockEl.classList.add("is-unlocked");
                bookLockEl.innerHTML = '<i class="fa-solid fa-lock-open"></i>';
                playSound("unlock");
            }, [], "-=0.6")
            .to(bookCover, {
                rotationY: -160,
                transformOrigin: "left center",
                duration: 1.5,
                ease: "power2.inOut"
            }, "-=0.05")
            .to(bookPagesBlock, {
                z: -21,
                duration: 1.5,
                ease: "power2.inOut"
            }, "<")
            .call(setActivePage, [1], "<0.5")
            .call(showBookNav, [], "+=0.2");
    });
}

/* ── Navegación del libro (pasar página y cerrar, con GSAP) ── */
const bookNav = document.querySelector("#bookNav");
const navPrev = document.querySelector("#navPrev");
const navNext = document.querySelector("#navNext");
const navClose = document.querySelector("#navClose");
const navLabel = document.querySelector("#navLabel");

let flipping = false;
let closing = false;
let viewingBack = false;

function setNavDisabled(disabled) {
    if (!bookNav) return;
    [navPrev, navNext, navClose].forEach((btn) => {
        if (btn) btn.disabled = disabled;
    });
}

function updateNavLabel() {
    if (navLabel) navLabel.textContent = currentPage + " / " + bookPages.length;
}

function showBookNav() {
    if (!bookNav) return;
    updateNavLabel();
    gsap.to(bookNav, {
        autoAlpha: 1, y: 0,
        duration: 0.5,
        ease: "power2.out",
        onStart: () => { bookNav.style.pointerEvents = "auto"; }
    });
}

function hideBookNav() {
    if (!bookNav) return;
    gsap.to(bookNav, {
        autoAlpha: 0, y: 8,
        duration: 0.4,
        ease: "power2.in",
        onStart: () => { bookNav.style.pointerEvents = "none"; }
    });
}

/* La hoja volteada descansa ENCIMA de la pila izquierda, delante de la
   portada. El plano de la cara interior de la portada llega hasta z≈113,
   así que la hoja sube a FLY_Z mientras rota y aterriza en LEFT_STACK_Z
   (la pila) al terminar. .book__page solo lleva translateZ; GSAP anima
   el rotationY de .book__sheet. */
const LEFT_STACK_Z = 114;
const FLY_Z = 126;

function flipLeaf(sheetEl, forward, onDone) {
    const pageEl = sheetEl ? sheetEl.closest(".book__page") : null;
    const match = pageEl && pageEl.className.match(/book__page--(\d+)/);
    const n = match ? parseInt(match[1], 10) : 0;
    const restZ = -n;
    const landedZ = LEFT_STACK_Z + Math.max(0, n - 1);

    if (!pageEl) {
        if (onDone) onDone();
        return;
    }

    pageEl.classList.add("is-flying");

    const tl = gsap.timeline();

    /* Física de hoja de papel: resistencia al despegar (ease con arranque
       lento), impulso en el giro, flexión de la hoja en el punto medio,
       arrastre de la esquina, caída con gravedad y un micro rebote al
       asentar en la pila. La duración varía ligeramente por hoja. */
    const jitter = 0.92 + ((n * 37) % 9) * 0.02;
    const rotDur = 0.72 * jitter;
    const rotStart = 0.05;
    const bend = forward ? 1.5 : -1.5;
    const rest = forward ? landedZ : restZ;

    tl.to(pageEl, { z: FLY_Z, duration: 0.18, ease: "power2.out" }, 0)
        .to(sheetEl, {
            rotationY: forward ? -180 : 0,
            duration: rotDur,
            ease: "power3.inOut",
            transformOrigin: "left center"
        }, rotStart)
        /* Flexión del papel: la hoja se comba a mitad del giro y vuelve a plana */
        .to(sheetEl, { scaleY: 1.02, duration: rotDur * 0.3, ease: "sine.inOut" }, rotStart + rotDur * 0.25)
        .to(sheetEl, { scaleY: 1, duration: rotDur * 0.3, ease: "sine.inOut" }, rotStart + rotDur * 0.55)
        /* La esquina exterior se arrastra un instante (curva de la hoja) */
        .to(sheetEl, { rotationZ: bend, duration: rotDur * 0.28, ease: "sine.out" }, rotStart + rotDur * 0.18)
        .to(sheetEl, { rotationZ: 0, duration: rotDur * 0.28, ease: "sine.inOut" }, rotStart + rotDur * 0.46)
        /* La hoja cae al asentar en la pila (gravedad) mientras termina el giro */
        .to(pageEl, { z: rest, duration: 0.3, ease: "power2.in" }, rotStart + rotDur - 0.1)
        /* Micro rebote al asentar: sube 2px y se acomoda con un pequeño vaivén */
        .to(pageEl, { z: "+=" + 2, duration: 0.09, ease: "power2.out" }, rotStart + rotDur + 0.04)
        .to(pageEl, { z: rest, duration: 0.16, ease: "back.out(1.6)" }, rotStart + rotDur + 0.13)
        .call(() => {
            pageEl.classList.remove("is-flying");
            if (onDone) onDone();
        });
}

function flipTo(next, onDone) {
    flipping = true;
    setNavDisabled(true);
    const prev = currentPage;

    /* Avanzar desde la última página: voltear la última hoja para
       mostrar la contraportada (que queda detrás de las hojas). */
    if (prev === bookPages.length && next > prev) {
        if (viewingBack) {
            /* Ya estamos en la contraportada; no hay más páginas */
            finishFlip(prev, onDone);
            return;
        }
        const lastSheet = bookSheets[bookPages.length - 1];
        if (!lastSheet) {
            finishFlip(prev, onDone);
            return;
        }
        flipLeaf(lastSheet, true, () => {
            viewingBack = true;
            finishFlip(prev, onDone);
        });
        return;
    }

    /* Retroceder desde la contraportada: desplegar la última hoja */
    if (viewingBack && next < prev) {
        const lastSheet = bookSheets[bookPages.length - 1];
        if (!lastSheet) {
            finishFlip(next, onDone);
            return;
        }
        flipLeaf(lastSheet, false, () => {
            viewingBack = false;
            finishFlip(prev, onDone);
        });
        return;
    }

    const forward = next > prev;
    const sheetIndex = forward ? prev : next;
    const sheetEl = bookSheets[sheetIndex - 1];
    if (!sheetEl) {
        finishFlip(next, onDone);
        return;
    }
    flipLeaf(sheetEl, forward, () => finishFlip(next, onDone));
}

function finishFlip(next, onDone) {
    currentPage = next;
    setActivePage(currentPage);
    updateNavLabel();
    flipping = false;
    setNavDisabled(false);
    if (onDone) onDone();
}

function goToPage(target) {
    if (flipping || closing || currentPage < 1) return;
    /* En la contraportada no existe página siguiente: salir de inmediato
       (sin sonido, sin GSAP, sin flip, sin cambios de estado, sin eventos). */
    if (viewingBack && target > currentPage) return;
    if (viewingBack) {
        if (target < currentPage) {
            flipTo(0, () => {
                if (currentPage !== target) goToPage(target);
            });
        }
        return;
    }
    target = Math.max(1, Math.min(bookPages.length + 1, target));
    if (target === currentPage) return;
    const step = target > currentPage ? 1 : -1;
    flipTo(currentPage + step, () => {
        if (viewingBack && target > currentPage) return;
        if (currentPage !== target) goToPage(target);
    });
}

function closeBook() {
    if (!bookOpened || closing) return;
    closing = true;
    setNavDisabled(true);

    /* Revelar temporalmente las hojas para que se vea cómo se cierran */
    bookPages.forEach((pageEl) => pageEl.classList.remove("is-hidden"));

    const tl = gsap.timeline();

    /* 1. Cerrar la página actual (devolver las hojas volteadas) */
    bookSheets.forEach((sheet, i) => {
        if (i + 1 <= currentPage) {
            const pageEl = bookPages[i];
            tl.to(sheet, { rotationY: 0, duration: 0.45, ease: "power2.inOut" }, 0);
            if (pageEl) tl.to(pageEl, { z: -(i + 1), duration: 0.45, ease: "power2.inOut" }, 0);
        }
    });

    tl.call(() => {
        viewingBack = false;
        currentPage = 1;
        setActivePage(0);
        updateNavLabel();
    }, [], "+=0.05")
        /* 2. Cerrar la portada */
        .to(bookPagesBlock, {
            z: -8,
            duration: 1.0,
            ease: "power2.inOut"
        }, "<")
        .to(bookCover, {
            rotationY: 0,
            transformOrigin: "left center",
            duration: 1.1,
            ease: "power2.inOut"
        }, "<0.1")
        /* 3. Cerrar el candado */
        .call(() => {
            if (bookLockEl) {
                bookLockEl.classList.remove("is-unlocked");
                bookLockEl.innerHTML = '<i class="fa-solid fa-lock"></i>';
            }
        }, [], "-=0.4")
        /* 4. Reaparece la llave */
        .to(bookKey, {
            x: 0, y: 0, scale: 1, opacity: 1,
            duration: 0.7,
            ease: "power2.out",
            onComplete: () => {
                gsap.set(bookKey, { clearProps: "transform,opacity" });
                bookKey.classList.remove("no-float");
            }
        }, ">")
        /* 5. Ocultar navegación y reiniciar estado */
        .call(() => {
            hideBookNav();
            bookOpened = false;
            closing = false;
            setNavDisabled(false);
        }, [], "+=0.1");
}

if (bookNav && typeof gsap !== "undefined") {
    if (navPrev) navPrev.addEventListener("click", () => goToPage(currentPage - 1));
    if (navNext) navNext.addEventListener("click", () => goToPage(currentPage + 1));
    if (navClose) navClose.addEventListener("click", closeBook);
}
  