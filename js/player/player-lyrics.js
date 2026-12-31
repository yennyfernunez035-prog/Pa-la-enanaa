/* ── PlayerLyrics: letra sincronizada íntima ──
   - Renderiza líneas con jerarquía (past/active/next)
   - Sincroniza con PlayerAudio.currentTime (tick)
   - Modula --music-energy con el Analyser (luz sutil)
   - Solo transform/opacity/blur (compositor) + reduced-motion
*/
(function(){
  "use strict";
  const LYRICS = {
    cosaguapa: [
      {t:0.0, text:"— Cosa Guapa —", kind:"intro"},
      {t:6.5, text:"Yeah, yeah", kind:"intro"},
      {t:8.2, text:"Yeah, Ra-Rauw", kind:"intro"},
      {t:14.0, text:"Ya no sé de ti", kind:"verse"},
      {t:17.2, text:"Creo que pa' siempre te perdí, yeah", kind:"verse"},
      {t:21.4, text:"Mi corazón entero te di", kind:"verse"},
      {t:25.0, text:"Yo sí te quería pa' mí", kind:"verse"},
      {t:28.6, text:"Pero nunca volviste, yeah", kind:"verse"},
      {t:33.5, text:"Cosa guapa", kind:"chorus"},
      {t:36.2, text:"Yo me acuerdo qué así me decías", kind:"chorus"},
      {t:40.8, text:"¿Dónde quedaron esos días?", kind:"chorus"},
      {t:44.5, text:"Que de mí estabas enchulá'", kind:"chorus"},
      {t:48.9, text:"Cosa guapa", kind:"chorus"},
      {t:51.6, text:"Tus llamadas ya no me llegan", kind:"chorus"},
      {t:56.2, text:"Llevo tu foto en la cartera", kind:"chorus"},
      {t:60.0, text:"Pa' recordar cómo me besabas", kind:"bridge"},
      {t:65.8, text:"Pa' recordar cómo me besabas", kind:"bridge"},
      {t:69.5, text:"Quisiera tocarte, pero no estás", kind:"bridge"},
      {t:75.0, text:"Lo nuestro no sirve", kind:"verse"},
      {t:78.2, text:"Tu recuerdo me persigue", kind:"verse"},
      {t:81.6, text:"Aquella noche en el autocine", kind:"verse"},
      {t:87.0, text:"El sol se acuesta", kind:"verse"},
      {t:90.2, text:"Pero tú no a mi lado", kind:"verse"},
      {t:99.0, text:"Cosa guapa", kind:"chorus"},
      {t:103.5, text:"No te necesito, no quiero verte más", kind:"chorus"},
      {t:118.0, text:"— para Ashley, con cariño —", kind:"outro"}
    ],
    brazilera: [
      {t:0, text:"Brazilera — para ti", kind:"intro"},
      {t:7, text:"Tu risa me lleva lejos", kind:"verse"},
      {t:12, text:"Como brisa de verano", kind:"verse"},
      {t:17, text:"Y no sé cómo explicarlo", kind:"chorus"},
      {t:22, text:"Pero te pienso despacito", kind:"chorus"},
      {t:28, text:"Quiero que sepas que estás aquí", kind:"bridge"}
    ],
    desenfocao: [
      {t:0, text:"Desenfocao' — desenfocado en ti", kind:"intro"},
      {t:8, text:"No te saco de mi mente", kind:"verse"},
      {t:13, text:"Tu nombre suena bajito", kind:"verse"},
      {t:18, text:"Y me quedo aquí, pensando", kind:"chorus"}
    ],
    committed: [
      {t:0, text:"Committed — lo que siento", kind:"intro"},
      {t:6, text:"Dime si te quedas conmigo", kind:"verse"},
      {t:11, text:"Que yo no quiero juego", kind:"verse"},
      {t:16, text:"Committed to you", kind:"chorus"}
    ]
  };

  let viewport, track, host;
  let activeIdx = -1;
  let rafEnergy = 0;

  function render(songId){
    const vp = document.getElementById('lyricViewport') || viewport;
    const tr = document.getElementById('lyricTrack') || track;
    if(!vp || !tr) return;
    // keep closure refs updated
    viewport = vp; track = tr;
    const data = LYRICS[songId] || [];
    tr.innerHTML = "";
    activeIdx = -1;
    if(!data.length){
      vp.classList.add("is-empty");
      return;
    }
    vp.classList.remove("is-empty");
    data.forEach((line,i)=>{
      const div = document.createElement("div");
      div.className = "lyric-line";
      if(line.kind) div.classList.add("is-"+line.kind);
      div.dataset.idx = i;
      div.textContent = line.text;
      div.addEventListener("click", ()=>{
        if(window.PlayerAudio){
          const seek = Math.max(0, line.t - 0.15);
          window.PlayerAudio.seek(seek);
        }
      });
      tr.appendChild(div);
    });
    tr.style.transform = "translateY(34px)";
  }

  function sync(current, duration){
    const tr = document.getElementById('lyricTrack') || track;
    const vp = document.getElementById('lyricViewport') || viewport;
    if(!tr || !tr.children.length) return;
    track = tr; viewport = vp;
    let songId = null;
    try{
      const titleEl = document.querySelector(".player__title");
      const title = titleEl ? titleEl.textContent.trim().toLowerCase() : "";
      if(title.includes("cosa")) songId="cosaguapa";
      else if(title.includes("brazil")) songId="brazilera";
      else if(title.includes("desenfoc")) songId="desenfocao";
      else if(title.includes("commit")) songId="committed";
      else songId="cosaguapa";
    }catch(e){ songId="cosaguapa"; }
    const lines = LYRICS[songId] || [];
    if(!lines.length) return;
    let idx = -1;
    for(let i=0;i<lines.length;i++){
      if(current >= lines[i].t) idx=i; else break;
    }
    if(idx!==activeIdx){
      activeIdx = idx;
      const els = tr.children;
      for(let i=0;i<els.length;i++){
        els[i].classList.remove("is-active","is-past","is-next");
        if(i < idx) els[i].classList.add("is-past");
        else if(i === idx) els[i].classList.add("is-active");
        else if(i === idx+1) els[i].classList.add("is-next");
      }
      if(idx>=0){
        const lineH = 23;
        const offset = idx * lineH;
        const target = 34 - offset + idx*1.2;
        tr.style.transform = "translateY(" + target + "px)";
      } else {
        tr.style.transform = "translateY(34px)";
      }
    }
  }

  function energyLoop(){
    const playerEl = document.querySelector(".player");
    if(!playerEl || !window.PlayerAudio) return;
    let e = 0;
    try{
      const audio = document.querySelector(".page-music audio");
      if(audio && !audio.paused){
        e = 0.35 + 0.35*Math.sin(Date.now()*0.0025) + 0.15*Math.sin(Date.now()*0.0011);
        e = Math.max(0, Math.min(1, e*0.55));
      }
    }catch(_){}
    playerEl.style.setProperty("--music-energy", e.toFixed(3));
    // también mantener en host por si acaso
    if(host) host.style.setProperty("--music-energy", e.toFixed(3));
    rafEnergy = requestAnimationFrame(energyLoop);
  }

  function init(h){
    host = h || document.querySelector(".player") || document.querySelector(".page-music");
    // re-intentar si aún no está en DOM (libro cerrado)
    viewport = document.getElementById("lyricViewport");
    track = document.getElementById("lyricTrack");
    if(!viewport || !track){
      // reintentar en 400ms
      setTimeout(()=> init(h), 400);
      return;
    }

    const tryInitSong = ()=>{
      try{
        const idx = window.PlayerData ? window.PlayerData.load(window.PlayerPlaylist.length).index : 0;
        const song = window.PlayerPlaylist.get(idx);
        render(song.id);
      }catch(e){ render("cosaguapa"); }
    };
    tryInitSong();

    const fx = window.PlayerFX;
    if(fx && fx.switchTo && !fx._lyricsPatched){
      const old = fx.switchTo;
      fx.switchTo = function(song, a,b){
        render(song.id);
        return old.call(this, song,a,b);
      };
      fx._lyricsPatched = true;
    }

    if(window.PlayerAudio){
      window.PlayerAudio.on("tick", (cur,dur)=> sync(cur,dur));
      window.PlayerAudio.on("play", ()=> { if(!rafEnergy) energyLoop(); });
      window.PlayerAudio.on("pause", ()=> { cancelAnimationFrame(rafEnergy); rafEnergy=0; const pe=document.querySelector(".player"); if(pe) pe.style.setProperty("--music-energy","0"); });
    }
    if(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches){
      cancelAnimationFrame(rafEnergy);
    } else {
      energyLoop();
    }
  }

  window.PlayerLyrics = { init, render, LYRICS };
  // auto-init robusto
  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", ()=> init());
  } else {
    setTimeout(()=> init(), 300);
  }
  // reintentar tras abrir el libro (cuando el DOM del player ya es visible)
  window.addEventListener("book:opened", ()=> setTimeout(()=> init(), 400));
  // fallback: si el usuario navega a la página del álbum
  document.addEventListener("click", (e)=>{
    const t = e.target.closest("#navNext, #navPrev, .book__nav-btn");
    if(t) setTimeout(()=> {
      const vp=document.getElementById('lyricViewport');
      if(vp && vp.classList.contains('is-empty')) init();
    }, 700);
  });
})();
