/* ════════════════════════════════════════════════════════════
   CAJA SORPRESA · v9 — caja real de dos piezas telescópica
   Física diferenciada + revelación narrativa + entorno continuo
   Mantiene los textos exactos. Solo transform/opacity.
   Requiere GSAP + AudioManager.
   ════════════════════════════════════════════════════════════ */
(() => {
  "use strict";
  const scene = document.querySelector(".bx-scene");
  if (!scene || typeof gsap === "undefined") return;

  const room = scene.querySelector(".bx-room");
  const stage = scene.querySelector(".bx-stage");
  const hit = document.getElementById("boxHit");
  const content = document.getElementById("bxCards");
  if (!room || !stage || !hit || !content) return;
  const cards = Array.from(content.children);
  const box = hit.querySelector(".bx-box");
  const rig = box ? box.querySelector(".fx-rig") : null;
  const lid = rig ? rig.querySelector(".fx-lid") : null;
  const bow = rig ? rig.querySelector(".bx-bow") : null;
  const bowLoops = bow ? [bow.querySelector(".bx-bow__loop--l"), bow.querySelector(".bx-bow__loop--r")] : [];
  const bowTails = bow ? [bow.querySelector(".bx-bow__tail--l"), bow.querySelector(".bx-bow__tail--r")] : [];
  const bowTag = bow ? bow.querySelector(".bx-tag") : null;
  const floor = rig ? rig.querySelector(".fx-base__floor") : null;
  const glow = floor ? floor.querySelector(".bx-glow") : null;
  const spill = floor ? floor.querySelector(".bx-spill") : null;
  const shadow = stage.querySelector(".bx-shadow");
  const lidShadow = hit.querySelector(".fx-lid-shadow");
  const puffs = Array.from(stage.querySelectorAll(".bx-puff"));
  const view = document.getElementById("boxView");
  const viewPaper = view ? view.querySelector(".bx-view__paper") : null;
  const viewContent = viewPaper ? Array.from(viewPaper.children) : [];
  const viewImg = document.getElementById("viewImg");
  const viewTitle = document.getElementById("viewTitle");
  const viewText = document.getElementById("viewText");
  const closeBtn = view ? view.querySelector("button[data-bx-view-close]") : null;

  const sounds = window.AudioManager;
  const play = (name) => { if (sounds && typeof sounds.play === "function") sounds.play(name); };

  const RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DUR = RM ? 0.001 : 1;
  const COMPACT = window.matchMedia("(max-width:599px)").matches;

  const ITEMS = [
    { type: "photo", src: "img/album-2.jpg", title: "Un instante", text: "De esas fotos que no se posan: nos tomó desprevenidos y salimos tal como somos." },
    { type: "text", title: "Lo que pienso", text: "Si supieras la cantidad de veces al día en que mi cabeza se escapa… y siempre aparece tú." },
    { type: "photo", src: "img/album-4.jpg", title: "Contigo", text: "No recuerdo qué estábamos haciendo; solo recuerdo que estabas tú, y eso alcanzaba." },
    { type: "text", title: "Mi lugar favorito", text: "Cualquier rincón del mundo se vuelve mi lugar favorito si estás tú en él." },
    { type: "photo", src: "img/nuestra-foto.jpg", title: "Para siempre", text: "La guardo como quien guarda un boleto: para probar que existimos, hoy y todas las veces." },
    { type: "text", title: "Promesa", text: "Voy a seguir eligiéndote entre risas, silencios y mañanas grises. Siempre." },
  ];

  let state = "IDLE";
  const setState = (next) => { state = next; scene.setAttribute("data-state", next); };
  setState("IDLE");

  let naturals = [];
  const ANCHORS_D = [[0.128,0.175],[0.815,0.175],[0.122,0.5],[0.866,0.53],[0.866,0.86],[0.079,0.8]];
  const ANCHORS_C = [[0.18,0.13],[0.5,0.095],[0.82,0.13],[0.17,0],[0.5,0],[0.83,0]];

  function measureNaturals(){
    cards.forEach((c)=>gsap.set(c,{clearProps:"all"}));
    const sr = stage.getBoundingClientRect();
    naturals = cards.map((c)=>{
      const r=c.getBoundingClientRect();
      return {x: r.left + r.width/2 - sr.left, y: r.top + r.height/2 - sr.top};
    });
  }
  function anchorPoint(i){
    const R = room.getBoundingClientRect();
    if(COMPACT && i>=3){
      const sR = stage.getBoundingClientRect();
      return {x: R.left + R.width*ANCHORS_C[i][0], y: sR.bottom + 18 + sR.height*0.14};
    }
    const T = COMPACT ? ANCHORS_C : ANCHORS_D;
    const F = COMPACT ? stage.getBoundingClientRect() : R;
    return {x: F.left + F.width*T[i][0], y: F.top + F.height*T[i][1]};
  }
  function deltaToAnchor(i){
    const p=anchorPoint(i);
    const sr=stage.getBoundingClientRect();
    return {x: p.x - sr.left - naturals[i].x, y: p.y - sr.top - naturals[i].y};
  }
  function positionFan(){
    const br = box.getBoundingClientRect();
    const bw = br.width;
    const sRect = stage.getBoundingClientRect();
    const boxCx = br.left - sRect.left + br.width/2;
    const boxCy = br.top - sRect.top + br.height*0.58;
    cards.forEach((card,i)=>{
      const nat=naturals[i];
      gsap.set(card,{x: boxCx - nat.x + (i-2.5)*bw*0.11, y: boxCy - nat.y + (i%2?4:-3), scale:0.44, rotation:(i-2.5)*3.2});
    });
  }
  let entered=false;
  function enterScene(){
    if(entered) return;
    entered=true;
    scene.setAttribute("data-entered","");
    measureNaturals();
    positionFan();
    content.classList.add("is-placed");
    if(sounds && typeof sounds.unlock==="function") sounds.unlock();
  }
  function puff(el,dir){
    if(!el) return;
    gsap.fromTo(el,{opacity:0,scale:0.4,x:0,y:0},{opacity:0.95,scale:1,x:dir*26,y:-14,duration:0.5*DUR,ease:"sine.out",onComplete(){gsap.to(el,{opacity:0,scale:1.5,duration:0.45*DUR});}});
  }
  const AURA_COLORS=[[238,183,200],[200,180,160],[188,215,232],[210,190,160],[202,188,236],[195,205,175]];
  function auraShadow(i,intensity){
    const c=AURA_COLORS[i]||[255,214,158];
    const o1=(0.32*intensity).toFixed(2), o2=(0.10*intensity).toFixed(2);
    return `0 0 ${Math.round(14+7*intensity)}px rgba(${c[0]},${c[1]},${c[2]},${o1}), 0 0 ${Math.round(30+14*intensity)}px rgba(${c[0]},${c[1]},${c[2]},${o2})`;
  }
  function baseShadow(){ return "0 1px 0 rgba(255,255,255,.8) inset, 0 12px 24px rgba(110,58,82,.22), 0 3px 7px rgba(110,58,82,.15)"; }

  let running=false;
  function runSequence(){
    if(running || state!=="IDLE") return;
    if(!entered) enterScene();
    if(!naturals.length){ try{ measureNaturals(); positionFan(); content.classList.add("is-placed"); }catch(e){} }
    running=true;
    setState("OPENING");
    scene.setAttribute("data-phase","warm");
    hit.setAttribute("aria-expanded","true");
    stage.classList.add("is-open");

    if(rig) gsap.set(rig,{transformOrigin:"50% 100%"});
    if(bowLoops[0]) gsap.set(bowLoops[0],{transformOrigin:"50% 85%"});
    if(bowLoops[1]) gsap.set(bowLoops[1],{transformOrigin:"50% 85%"});
    if(bowTails[0]) gsap.set(bowTails[0],{transformOrigin:"50% 6%"});
    if(bowTails[1]) gsap.set(bowTails[1],{transformOrigin:"50% 6%"});
    if(bowTag) gsap.set(bowTag,{transformOrigin:"50% 0%"});
    if(lid) gsap.set(lid,{transformOrigin:"50% 2%"});
    if(glow) gsap.set(glow,{opacity:0, scale:.7});
    if(spill) gsap.set(spill,{opacity:0});
    if(lidShadow) gsap.set(lidShadow,{opacity:0});

    const W = box ? box.offsetWidth : 300;
    const H = box ? box.offsetHeight : 120;
    const SH = stage.offsetHeight;
    const D = (s)=>s*DUR;
    const anchorDx=(i)=>deltaToAnchor(i).x;
    const anchorDy=(i)=>deltaToAnchor(i).y;

    const tl=gsap.timeline({defaults:{overwrite:"auto"}, onComplete(){ setState("READY"); running=false; }}); window._bxTL=tl;

    // PHASE 1 · anticipación (0 -> 0.85s) caja estructural pesada
    tl.call(()=>play("boxTension"),null,0);
    if(rig){
      tl.to(rig,{y:3, scaleY:0.985, rotationX:2, duration:D(0.32), ease:"power2.out"},0);
      if(shadow) tl.to(shadow,{scaleX:0.96, y:2, duration:D(0.32), ease:"power2.out"},0);
      if(glow) tl.to(glow,{opacity:0.06, duration:D(0.32), ease:"sine.out"},0);
      if(bow) tl.to(bow,{scaleY:1.06, rotation:2, duration:D(0.30), ease:"sine.out"},0);
      tl.to(rig,{y:0, scaleY:1, rotationX:0, duration:D(0.45), ease:"power3.out"},D(0.62))
        .to(shadow,{scaleX:1, y:0, duration:D(0.45), ease:"power3.out"},D(0.62));
      if(bow) tl.to(bow,{scaleY:1, rotation:0, duration:D(0.38), ease:"sine.out"},D(0.62));
    }

    // PHASE 2 · lazo (0.95 -> 2.85s) cinta flexible ligera
    const TR=D(0.95);
    if(bow){
      tl.to(bowLoops[0],{rotation:-20, x:2, duration:D(0.30), ease:"sine.inOut"},TR);
      if(bowLoops[1]) tl.to(bowLoops[1],{rotation:22, x:-2, duration:D(0.32), ease:"sine.inOut"},TR+D(0.04));
      tl.call(()=>play("boxPaper"),null,TR+D(0.10));
      tl.to(bow,{x:W*0.025, y:H*0.015, rotation:1.5, duration:D(0.36), ease:"sine.inOut"},TR+D(0.08));
      tl.to(bowLoops[0],{rotation:-34, x:W*0.022, duration:D(0.48), ease:"sine.out"},TR+D(0.50));
      if(bowLoops[1]) tl.to(bowLoops[1],{rotation:36, x:-W*0.022, duration:D(0.52), ease:"sine.out"},TR+D(0.54));
      tl.to(bowTails[0],{keyframes:[{rotation:10,duration:D(0.18),ease:"power2.out"},{rotation:24,duration:D(0.26),ease:"sine.out"},{rotation:20,duration:D(0.16),ease:"sine.inOut"}]},TR+D(0.56));
      tl.to(bowTails[1],{keyframes:[{rotation:-9,duration:D(0.20),ease:"power2.out"},{rotation:-22,duration:D(0.28),ease:"sine.out"},{rotation:-18,duration:D(0.18),ease:"sine.inOut"}]},TR+D(0.60));
      if(bowTag) tl.to(bowTag,{rotation:-9, duration:D(0.26),ease:"power1.in"},TR+D(0.58)).to(bowTag,{rotation:4,duration:D(0.36),ease:"sine.out"},">");
      tl.call(()=>play("boxRibbon"),null,TR+D(1.08));
      tl.to(bow,{x:W*0.025 - W*0.06, y:H*0.015 - H*0.04, rotation:-1, duration:D(0.28),ease:"sine.out"},TR+D(1.08));
      tl.to(bowTails[0],{keyframes:[{rotation:28,duration:D(0.20),ease:"sine.out"},{rotation:38,duration:D(0.26),ease:"power2.in"}]},TR+D(1.10));
      tl.to(bowTails[1],{keyframes:[{rotation:-24,duration:D(0.20),ease:"sine.out"},{rotation:-32,duration:D(0.26),ease:"power2.in"}]},TR+D(1.14));
      if(bowTag) tl.to(bowTag,{rotation:16, duration:D(0.42),ease:"power1.in"},TR+D(1.12));
    }
    // caída del lazo a la mesa con arco y peso
    (()=> {
      if(!bow) return;
      const F=(COMPACT?stage:room).getBoundingClientRect();
      const bRect=bow.getBoundingClientRect();
      const bcx=bRect.left + bRect.width/2 - F.left;
      const bcy=bRect.top + bRect.height/2 - F.top;
      const fx= COMPACT?0.5:0.30, fy= COMPACT?0.87:0.84;
      const gx=Math.round(F.width*fx) - Math.round(bcx);
      const gy=Math.round(F.height*fy) - Math.round(bcy);
      const FALL_AT=TR+D(1.38);
      tl.to(bow,{x:gx, y:gy, rotation:-9, duration:D(0.68), ease:"power3.out"},FALL_AT)
        .to(bow,{scaleX:1.04, scaleY:0.94, duration:D(0.07), ease:"power2.out"},">")
        .call(()=>{puff(puffs[0],-1);},null,">")
        .to(bow,{scaleX:1, scaleY:1, rotation:-7, duration:D(0.44), ease:"sine.out"},">")
        .to(bowTails[0],{rotation:38, duration:D(0.30),ease:"sine.inOut", yoyo:true, repeat:1},">")
        .to(bowTails[1],{rotation:-32, duration:D(0.34),ease:"sine.inOut", yoyo:true, repeat:1},"<");
      if(rig) tl.fromTo(rig,{x:-0.6},{x:0.6,duration:D(0.06),ease:"sine.inOut",repeat:2,yoyo:true},FALL_AT+D(0.52)).set(rig,{x:0},">").call(()=>play("boxPaper"),null,FALL_AT+D(0.52));
    })();

    // PHASE 3 · tapa se ELEVA (2.85 -> 5.0s) pesada, con fricción
    const TLID=D(2.85);
    tl.call(()=>setState("REVEALING"),null,TLID+D(0.02))
      .call(()=>play("boxLid"),null,TLID);
    if(lid){
      tl.to(lid,{y:-4, duration:D(0.18), ease:"power1.out"},TLID)
        .to(lid,{y:-H*1.55, duration:D(1.15), ease:"power2.inOut"},TLID+D(0.20))
        .to(lid,{y:-H*1.62, duration:D(0.14), ease:"power1.out"},">")
        .to(lid,{y:-H*1.58, duration:D(0.32), ease:"sine.out"},">")
        .call(()=>play("boxLidSettle"),null,TLID+D(1.55));
    }
    if(spill) tl.to(spill,{opacity:0.20, duration:D(0.5), ease:"sine.out"},TLID+D(0.55));
    if(glow) tl.to(glow,{opacity:0.32, scale:1, duration:D(0.55), ease:"sine.out"},TLID+D(0.65));
    if(lidShadow) tl.to(lidShadow,{opacity:0.42, duration:D(0.75), ease:"sine.out"},TLID+D(0.75));
    if(glow) tl.to(glow,{opacity:0.48, duration:D(0.50), ease:"sine.out"},TLID+D(1.25));
    if(spill) tl.to(spill,{opacity:0.38, duration:D(0.50), ease:"sine.out"},TLID+D(1.30));

    // sombra de contacto
    if(shadow){
      tl.to(shadow,{scaleX:0.92, opacity:0.65, duration:D(0.60),ease:"power2.out"},TLID)
        .to(shadow,{scaleX:0.86, opacity:0.52, duration:D(0.60),ease:"power2.out"},TLID+D(0.70));
    }

    // PHASE 4 · pausa luz (5.2 -> 6.8s)
    if(glow) tl.to(glow,{scale:1.03, duration:D(0.55),ease:"sine.inOut",yoyo:true,repeat:1},TLID+D(1.9));

    const TGLOW=TLID+D(2.45);
    tl.call(()=>{ scene.setAttribute("data-phase","revealed"); play("boxGlow"); },null,TGLOW);
    if(glow) tl.to(glow,{opacity:0.92, scale:1.06, duration:D(1.05),ease:"sine.out"},TGLOW);
    if(spill) tl.to(spill,{opacity:0.74, duration:D(1.0),ease:"sine.out"},TGLOW+D(0.08));
    tl.fromTo(room,{scale:1},{scale:1.015, y:-4, duration:D(1.2),ease:"power2.inOut"},TGLOW);

    // PHASE 5 · cartas emergen (7.2 -> 14.5s) ligeras, con arcos propios
    const TC=TGLOW+D(1.9);
    const srNow=stage.getBoundingClientRect();
    const brNow=box.getBoundingClientRect();
    const n0 = naturals[0] || {x:0,y:0};
    const HANG={x: brNow.left+brNow.width/2 - srNow.left - n0.x, y: brNow.top - srNow.top - SH*0.20 - n0.y};
    const FINAL_ROT=[-3.5,2.8,-1.8,3.2,1.5,-2.6];
    const cardLand=(card,i,groundAt)=>{
      tl.to(card,{y:"-=" + SH*0.012, duration:D(0.10),ease:"power1.out"},groundAt)
        .to(card,{y:anchorDy(i), duration:D(0.20),ease:"power3.out"},">")
        .to(card,{rotation:FINAL_ROT[i], duration:D(0.34),ease:"sine.out"},">")
        .call(()=>{
          card.classList.add("is-landed");
          play("boxCardLand");
          gsap.set(card,{});
          setTimeout(()=>card.classList.add("is-settled"),300);
        },null,groundAt);
    };
    // carta 1 protagonista
    {
      const t=TC, i=0;
      tl.call(()=>{ content.classList.add("is-live"); play("boxCard"); },null,t)
        .to(cards[i],{y:"-=" + SH*0.06, rotation:-4, duration:D(0.45),ease:"power2.out"},t)
        .to(cards[i],{y:HANG.y, x:HANG.x, duration:D(0.85),ease:"power1.inOut"},t+D(0.60))
        .to(cards[i],{scale:1, duration:D(0.55),ease:"sine.out"},t+D(0.65))
        .to(cards[i],{rotation:-8, duration:D(0.35),ease:"sine.inOut"},t+D(0.70))
        .to(cards[i],{x:anchorDx(i), rotation:3.5, duration:D(1.05),ease:"sine.inOut"},t+D(2.15))
        .to(cards[i],{y:anchorDy(i)-SH*0.16, duration:D(0.45),ease:"power1.out"},t+D(2.15))
        .to(cards[i],{y:anchorDy(i), rotation:FINAL_ROT[i], duration:D(0.60),ease:"power2.in"},t+D(2.65));
      cardLand(cards[i],i,t+D(3.25));
    }
    [{i:1,t:TC+D(2.85),apex:0.19,spin:-6,tilt:3,flightRot:4},{i:2,t:TC+D(3.45),apex:0.22,spin:6,tilt:-3.5,flightRot:-5}].filter(c=>cards[c.i]).forEach(c=>{
      const ax=anchorDx(c.i), ay=anchorDy(c.i);
      tl.call(()=>play("boxCard"),null,c.t)
        .to(cards[c.i],{y:"-=" + SH*0.045, rotation:c.tilt, duration:D(0.40),ease:"power2.out"},c.t)
        .to(cards[c.i],{x:ax, rotation:c.flightRot, duration:D(0.95),ease:"sine.inOut"},c.t+D(0.55))
        .to(cards[c.i],{y:ay - SH*c.apex, duration:D(0.42),ease:"power1.out"},c.t+D(0.55))
        .to(cards[c.i],{scale:1, duration:D(0.50),ease:"sine.out"},c.t+D(0.60))
        .to(cards[c.i],{y:ay, rotation:FINAL_ROT[c.i]+c.spin, duration:D(0.54),ease:"power1.in"},c.t+D(1.02))
        .to(cards[c.i],{rotation:FINAL_ROT[c.i], duration:D(0.32),ease:"sine.out"},c.t+D(1.56));
      cardLand(cards[c.i],c.i,c.t+D(1.56));
    });
    [{i:3,t:TC+D(4.20),apex:0.16,spin:5,flightRot:-3.5},{i:4,t:TC+D(4.55),apex:0.20,spin:-6,flightRot:3},{i:5,t:TC+D(4.90),apex:0.14,spin:4,flightRot:-2}].filter(c=>cards[c.i]&&naturals[c.i]).forEach(c=>{
      const ax=anchorDx(c.i), ay=anchorDy(c.i);
      const initRot=(c.i%2?1:-1)*4;
      tl.call(()=>play("boxCard"),null,c.t)
        .to(cards[c.i],{y:"-=" + SH*0.038, rotation:initRot, duration:D(0.34),ease:"power2.out"},c.t)
        .to(cards[c.i],{x:ax, rotation:c.flightRot, duration:D(0.85),ease:"sine.inOut"},c.t+D(0.50))
        .to(cards[c.i],{y:ay - SH*c.apex, duration:D(0.36),ease:"power1.out"},c.t+D(0.50))
        .to(cards[c.i],{scale:1, duration:D(0.46),ease:"sine.out"},c.t+D(0.55))
        .to(cards[c.i],{y:ay, rotation:FINAL_ROT[c.i]+c.spin, duration:D(0.48),ease:"power1.in"},c.t+D(0.88))
        .to(cards[c.i],{rotation:FINAL_ROT[c.i], duration:D(0.28),ease:"sine.out"},c.t+D(1.36));
      cardLand(cards[c.i],c.i,c.t+D(1.36));
    });
    tl.to(room,{scale:1, y:0, duration:D(1.6),ease:"sine.inOut"},TC+D(2.6));
  }

  let lastFocus=null, viewOpen=false, viewClosing=false, viewOrigin=null;
  function openItem(index){
    if(viewOpen||viewClosing||state!=="READY") return;
    const card=cards[index], item=ITEMS[index];
    if(!item||!card) return;
    if(item.type==="photo") viewImg.src=item.src; else viewImg.removeAttribute("src");
    viewTitle.textContent=item.title;
    viewText.textContent=item.text;
    view.classList.toggle("bx-view--text", item.type!=="photo");
    lastFocus=document.activeElement;
    viewOpen=true;
    play("boxCard");
    if(RM){ view.setAttribute("aria-hidden","false"); gsap.set(viewPaper,{opacity:1}); closeBtn.focus({preventScroll:true}); return; }
    const cr=card.getBoundingClientRect();
    card.style.visibility="hidden";
    view.setAttribute("aria-hidden","false");
    gsap.set(viewPaper,{clearProps:"transform"});
    const pr=viewPaper.getBoundingClientRect();
    const dx=cr.left+cr.width/2-(pr.left+pr.width/2), dy=cr.top+cr.height/2-(pr.top+pr.height/2);
    const sc=Math.max(cr.width/pr.width,0.16), rot=index%2?-2.2:2.2;
    viewOrigin={x:dx,y:dy,scale:sc,rotation:rot,card};
    gsap.set(viewPaper,{transformPerspective:900,x:dx,y:dy,scale:sc,rotation:rot,rotationX:-7,opacity:1});
    gsap.to(viewPaper,{x:0,y:0,scale:1,rotation:0,rotationX:0,duration:0.55,ease:"power3.out",onComplete(){closeBtn.focus({preventScroll:true});}});
    gsap.fromTo(viewContent,{y:14,opacity:0},{y:0,opacity:1,duration:0.38,stagger:0.06,delay:0.26,ease:"power2.out"});
  }
  function finishClose(){
    viewClosing=false; viewOpen=false;
    view.setAttribute("aria-hidden","true");
    gsap.set(viewPaper,{clearProps:"transform,opacity"});
    viewContent.forEach(el=>gsap.set(el,{clearProps:"opacity,transform"}));
    if(viewOrigin&&viewOrigin.card) viewOrigin.card.style.visibility="";
    viewOrigin=null;
    if(lastFocus&&typeof lastFocus.focus==="function") lastFocus.focus({preventScroll:true});
  }
  function closeView(){
    if(!viewOpen||viewClosing) return;
    if(RM){ finishClose(); return; }
    viewClosing=true;
    gsap.to(viewContent,{opacity:0,y:8,duration:0.15,ease:"power1.in"});
    gsap.to(viewPaper,{x:viewOrigin.x,y:viewOrigin.y,scale:viewOrigin.scale,rotation:viewOrigin.rotation,rotationX:-7,duration:0.34,ease:"power2.in",onComplete:finishClose});
  }
  hit.addEventListener("click", runSequence);
  cards.forEach(card=>{ card.addEventListener("click", ()=> openItem(parseInt(card.dataset.item,10)) ); });
  if(view) view.querySelectorAll("[data-bx-view-close]").forEach(el=> el.addEventListener("click", closeView));
  document.addEventListener("keydown",(e)=>{
    if(!viewOpen) return;
    if(e.key==="Escape"){ e.preventDefault(); closeView(); }
    else if(e.key==="Tab"){ e.preventDefault(); closeBtn.focus(); }
  });
  if(window.matchMedia("(hover:hover)").matches){
    stage.addEventListener("mouseenter",()=>{ if(state==="IDLE") stage.classList.add("is-hover"); });
    stage.addEventListener("mouseleave",()=> stage.classList.remove("is-hover"));
  }
  const io=new IntersectionObserver((entries)=>{ entries.forEach(entry=>{ if(entry.isIntersecting){ enterScene(); io.disconnect(); } }); },{threshold:0.28});
  io.observe(scene);
  let rzTimer=0;
  window.addEventListener("resize",()=>{
    clearTimeout(rzTimer);
    rzTimer=setTimeout(()=>{ if(state==="IDLE"&&entered){ measureNaturals(); positionFan(); } },160);
  });
})();








