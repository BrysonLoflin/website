/* bat-stage.js: NIGHT FLIGHT P3b (2026-09-02) + P4 cow board: the silhouette stage.
   The approved look (anim_prototypes/style-2-svg-silhouette.html, brightened grade) as a
   mountable component. Three layers inside one .wyd-stage host:
     svg.wst-back    sky gradient, stars, moon + halo + craters, clouds, the two hills, ground
     canvas.wst-atmo ground fog, fireflies (calm nights), rain (storm/squall), light grain,
                     the dusk / night / dawn tint (one rAF loop, paused on document.hidden)
     svg.wst-front   roost tree, grass, the cows (traced Cow A poses at .62/.85/1.08, one per board
                     slot), each cow's resident (the prototype #rivalBat rig tucked on the
                     back + a crimson feeding bead at the wound; hidden unless occupied), the
                     player bat rig, blood, dust, pulse rings, the vignette
   P36 (2026-10-10, Bryson picked look A, "Paper Moon"): the same stage and the same API, redrawn
   as a lit paper diorama. Bryson lifted the trace-only rule for this job, so the cow, the bat,
   the tree and the hills are drawn here: cut-paper planes with deckled edges and a soft shadow
   between them, a moon that shows its phase, paper clouds, a fibre grain. Every coordinate the
   choreography uses (perch, neck, halo, hover, look targets) is derived from the drawing.
   API (actor-agnostic; scenes only call these):
     const st = WydStage.mount(hostEl, {moon, storm, far, phase, look, cover,
                                        cows:[{id, tier, occupied, occupant}], slots:[x…]})
     st.setPhase(p) st.pose(p) st.batTo(x,y,ms,ease,lead) st.arcTo(x,y,ms) st.perch(cowId)
     st.blood(cowId) st.kick(cowId) st.leave(cowId) st.flung(x,y,delayMs) st.rival(cowId, state) st.pulse(cowId)
     st.shake() st.caption(text, aria) st.home(ms, heavy) st.look("roost"|"herd"|x, ms)
     st.settle() st.still(cowId, fed) st.destroy()
     P4 board: st.choice(on) st.onCow(fn) st.label(cowId, aria, tag) st.select(cowId|null) st.cut()
      (choice on: root role=group + the front svg exposed, so the cow buttons reach the a11y tree)
     st.commit(cowId) st.approach(cowId) st.confront(cowId) st.rebuff(cowId) st.yield(cowId)
     st.shuffle(cowId) st.slowDrips(cowId) st.visibleX() → [x0, x1]
     P37 the wing-off: st.faceoff(cowId) st.lunge(cowId, "in"|"out")
     P38 effects + camera: st.hit(x, y, "small"|"medium"|"big", o) st.zoomTo(x, y, z, ms) st.zoomOut(ms)
      st.trail(ms) st.zoomed; st.shake(amp, ms) is now a noise shake. faceoff() punches the camera in,
      yield() / rebuff() after a wing-off are the big beats and release it (see the P38 block in mount)
     REVAMP 12/8 stage moments: st.fall({head, num, line}) (death), st.rescue({aria}), st.barEnd(ms) (the
      wing-off's bar is over: a phone eases back from PHONE_Z.bar to PHONE_Z.result before the result)
   batTo's `lead` (ms) resolves the promise that many ms BEFORE the move ends, so a chained
   leg starts while this one is still easing out (no stop at the seam; the CSS transition
   re-targets from the current position). Without a lead it resolves 40 ms after the move.
   Stage units are the prototype's coordinates (960 wide, land plane at prototype y).
   Camera: on narrow (slice) hosts the 960-unit composition is wider than the frame, so
   st.look() pans the scene per beat (front layer + fog at full rate, the back layer at
   PARALLAX) with the drift token; on meet hosts the whole composition is visible and
   look() is a no-op. Debug: ?debug=stage exposes window.__wstFrames (+1 per canvas frame). */
(function(){
"use strict";
const NS = "http://www.w3.org/2000/svg";
/* ── STAGE B (picked by Bryson 12/10 from the 12/8 mock): the big moon backdrop. Flat ink sky and ground, a very
   large cream moon low behind the herd or the roost (as on the title card), ink cut-outs in front. The stage root
   gets the class nf-stage-b; its CSS is section 19 of nf-skin.css. Every paint the CSS cannot reach (the sky stops,
   the hill fills, the canvas fog, fireflies, rain, grain and tints, the effect colors) is read from STAGE_PAINT.
   ?stage=blue shows the old blue stage (for before and after pictures only). The A and C mock code is gone; the
   patches stay in build_nightflight/revamp_2026-12/stage_mock/. ── */
const STAGE_OPT = (()=>{
  try{ return (new URLSearchParams(location.search).get("stage") || "").toLowerCase() === "blue" ? "" : "b"; }
  catch(e){ return "b"; }
})();
const INK_RGB = [11, 18, 33], CREAM_RGB = [236, 230, 214];
/* t = the cream share in an ink and cream mix (0 = night ink, 1 = moon cream) */
const mixHex = t=> "#" + INK_RGB.map((v, i)=> Math.round(v + (CREAM_RGB[i] - v) * t).toString(16).padStart(2, "0")).join("");
const STAGE_PAINT = {
  /* B. sky and ground flat ink; the moon is drawn by bigMoon() in mount */
  b: {sky:[mixHex(0), mixHex(0), mixHex(0)], skyStorm:[mixHex(0), mixHex(0), mixHex(0)],
      planes:[mixHex(0), mixHex(0), mixHex(0)], planesStorm:[mixHex(0), mixHex(0), mixHex(0)],
      hole:mixHex(.08), fog:"236,230,214", fogK:.3, fly:"236,230,214", rain:"236,230,214", rainK:1,
      tint:{dusk:[236,230,214,.04], dawn:[236,230,214,.05]}, lift:"236,230,214", grain:null},
}[STAGE_OPT] || null;
/* P25 finding 2: the tag under an occupied animal used to read "· occupied", which players read
   as "taken". The sentence lives in bat-copy.js like every other line the player can read. */
const OCC_TAG = ()=> (typeof COPY !== "undefined" && COPY.occTag) || "";
/* 12/11 (Bryson: "this text clashes"): an animal's tag is just its name ("Prime cow"); the meal and "a bat is
   drinking" show only while it is hovered or picked (.wst-tag-x, nf-skin.css 29) */
function tagHtml(c){
  const t = String(c.tag || ""), i = t.indexOf(" · "), name = i < 0 ? t : t.slice(0, i), rest = (i < 0 ? "" : t.slice(i)) + (c.occupied ? " " + OCC_TAG() : "");
  const E = s=> s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return `<tspan class="wst-tag-s">${E(name.charAt(0).toUpperCase() + name.slice(1))}</tspan>${rest ? `<tspan class="wst-tag-x">${E(rest)}</tspan>` : ""}`;
}
const VW = 960, VH = 400;
/* RE-FRAME (the single shift constant). The prototype composed on 960×540. The stage keeps
   the sky exactly where it was (moon, stars, clouds at prototype y) and lifts the whole land
   plane (hills, ground, snag, grass, cows, bat perch points) by DY, so the back ridge sits
   about 60% down the 400px frame and the pasture fits above the bottom edge with a thin
   ground band under the hooves. The sky gradient's lower stops follow DY too (SKY_Y2 /
   SKY_MID below), so the horizon tone matches the prototype's brightened grade while the
   top of the frame stays #1b2a44.
   Wide hosts (desktop, wider than 2.4:1) widen the viewBox instead of letterboxing; the P36
   paper planes are cut from x -940 to 1900, so the flanks are simply more of the same hills. */
const DY = -90;
/* prototype sky: userSpaceOnUse 0..540 with the middle stop at .55 (y 297). Lifted with the
   land: y2 = 540 + DY, middle stop at (297 + DY) / (540 + DY). */
const SKY_Y2 = 540 + DY;
const SKY_MID = ((297 + DY) / SKY_Y2).toFixed(3);
/* camera (slice hosts only): the back layer pans at this fraction of the front layer.
   1 = the whole composition pans as one: with any parallax the moon (x 790) is cropped at
   the frame edge in the herd frame on a 375px phone. */
const PARALLAX = 1;
/* look targets in stage x: the roost frame holds the snag + the near cows; the herd frame
   is the herd's centre (moon and prime cow inside on a 375px phone) */
const LOOK_ROOST = 300;
/* motion tokens (mirrored as --e-* custom properties on .wyd-stage in wyd.css) */
const EASE = {
  act:"cubic-bezier(.2,.9,.3,1)",          // actions: snappy out
  anticipate:"cubic-bezier(.55,-.35,.6,1)",// wind-ups: pulls back, then goes
  soft:"cubic-bezier(.45,.05,.55,.95)",    // flaps, sways
  drift:"cubic-bezier(.37,.1,.63,.9)",     // ambience, long glides
};
/* the canvas grade lerps with the drift token; a tiny cubic-bezier solver keeps it honest */
function bezier(p1x, p1y, p2x, p2y){
  const cx = 3*p1x, bx = 3*(p2x-p1x)-cx, ax = 1-cx-bx;
  const cy = 3*p1y, by = 3*(p2y-p1y)-cy, ay = 1-cy-by;
  const sx = t=> ((ax*t+bx)*t+cx)*t, sy = t=> ((ay*t+by)*t+cy)*t, dx = t=> (3*ax*t+2*bx)*t+cx;
  return x=>{
    let t = x;
    for(let i=0;i<6;i++){ const d = dx(t); if(Math.abs(d) < 1e-6) break; t -= (sx(t)-x)/d; }
    return sy(Math.max(0, Math.min(1, t)));
  };
}
const easeDrift = bezier(.37,.1,.63,.9);
/* P38 (2026-11-09): the effects layer's maths (ported from build_nightflight/anim_proposal_1109/fxkit.js).
   Every effect is a pure function of the ms since its cue, so a dropped frame never stutters a burst. */
const outExpo = t=> t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
const ioCubic = t=> t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const outCubic = t=> 1 - Math.pow(1 - t, 3);
const clamp01 = v=> v < 0 ? 0 : v > 1 ? 1 : v;
function hash(i){
  let h = Math.imul((i | 0) ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
const rand = (seed, i, salt)=> hash(seed * 7919 + i * 104729 + (salt || 0) * 15485863);
function noise1(x, seed){                     // smooth value noise, -1..1
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return (hash(i + seed * 131) * (1 - u) + hash(i + 1 + seed * 131) * u) * 2 - 1;
}
/* a soft round dot, tinted once per colour (dust, motes) */
const DOTS = {};
function softDot(color){
  if(DOTS[color]) return DOTS[color];
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.5, "rgba(255,255,255,.45)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.globalCompositeOperation = "source-in"; g.fillStyle = color; g.fillRect(0, 0, 64, 64);
  return (DOTS[color] = c);
}
/* impact sizes (land units, ms). The restraint rule (PLAN.md): big = a won or lost shove only (the one
   flash a scene); medium = the tap in the green, kicked off; small = everything else. */
const HIT = {
  small:  {ring:16, ringLife:380, ringW:2,   n:0,  shake:2.4, shakeMs:260, punch:0},
  medium: {ring:30, ringLife:440, ringW:3,   n:16, life:540, speed:.20, w:.7, shake:4.5, shakeMs:340, punch:.035},
  big:    {ring:54, ringLife:560, ringW:4.5, n:28, life:720, speed:.28, w:.85, shake:8,  shakeMs:440, punch:.06, flash:.28},
};
const PAPER = "#ece6d6", GOLD = "#f2c46d", GREEN = "#67c09b", CRIMSON = "#c6303c", DUST = "#8ea0bf";
/* STAGE B: the effect colors in the inks (the gold flash and green motes become cream, the dust a cream mix;
   the blood drops stay blood red) */
const FX_GOLD = STAGE_PAINT ? PAPER : GOLD, FX_GREEN = STAGE_PAINT ? PAPER : GREEN;
const FX_DUST = STAGE_PAINT ? mixHex(.6) : DUST, FX_CRIMSON = CRIMSON;
/* REVAMP 12/8 (visual audit row 2): the wing-off on a phone (slice host). The bar runs closer in (bar), and
   the camera eases back (result) BEFORE the result plays, so the knock-back stays in the narrow frame (the
   reason P38 held about 1.25x there). Laptops keep the P38 punch-in (faceoffZ). */
const PHONE_Z = {bar:1.7, result:1.25};
/* REVAMP 12/8 (audit row 4): the rescue. Where the roost-mate who saves you hangs, beside your bat (land
   units), and the blood drops' stream between the two mouths (a hanging bat's mouth is below its anchor) */
const FRIEND_DX = 50, MOUTH_DY = 13;
/* REVAMP 12/8 (rescue polish): where she hangs at each home roost, {dx, dy} from your anchor, so her feet are on ink
   (revamp_2026-12/preview_build/ptest_updates/find_friend_perch.py scored the tree images by the ink above her feet and under
   her body). The hollow's island tree: the canopy edge just right of you, 10 units up. The bare dead tree ends at
   your branch, so she takes the low branch on the trunk's other side; the mango's canopy ends at you, so she hangs
   under its lower leaves on the trunk side. The culvert: its top bar, before the post. The barn: the wall under the
   eaves, as before. A negative dx is the trunk side, and she flies in from the open sky on that side. */
/* The leftover sweep (12/8): three roosts also get their own fly-in, each point {dx, dy} from her landing spot, dx on
   her side (mirrored when she lands on the trunk side): from = where she starts, via = where the glide ends, land =
   where her landing flare ends, before her wings fold and her feet take the perch. The flare's spread wings (126
   units wide, about 55 above her anchor) must stay clear of your hanging bat (52 wide, 22 above its anchor):
   the hollow: she flares ABOVE her spot, so her wings pass over your head, not into you;
   the outpost: she comes in low from the open side under the dead tree's branches, not through them, and flares a
   wingspan out from you;
   the barn: she hangs in the door's opening (its top edge is her perch), not on the dark wall, so her body shows
   against the opening as yours does against the window.
   The mango and the culvert keep the first fly-in (no path: from 320/-140, via 74/-40, the flare onto the spot). */
const FRIEND_AT = {snag:{dx:46, dy:-10, path:{from:[320, -150], via:[64, -74], land:[6, -36]}},
  outpost:{dx:-60, dy:12, path:{from:[300, 70], via:[118, 30], land:[44, 4]}},
  mango:{dx:-50, dy:18}, culvert:{dx:44, dy:0},
  barn:{dx:52, dy:38, path:{from:[300, -170], via:[104, -56], land:[48, -22]}}};
/* how far the camera comes in for the death beat (on your bat) and the rescue (on the pair); the camera keeps
   the view inside the frame the player already sees, so a close-up never shows the edge of the paper */
const BEAT_Z = {fall:1.6, rescue:2.2};

/* ── P38 (2026-11-10, Bryson: "make sure that you're using the full bat model"): the stage bats are the real
   3D bat, "Bat" by Dzimge (Sketchfab, CC BY 4.0), baked from the FULL model (not the thinned web copy) by
   build_nightflight/anim_proposal_1109/tools/stagebake.html into small sheets in assets/img/bat/.
   Recipe:
   1. Four poses, front view like the drawn rig they replace: fly (the model's own 16-frame flap cycle), flare (4
      frames of the wings rising: the wing display), crouch (wings folded by shortening the forearm and finger
      bones: on an animal, in the grass) and hang (the crouch upside down: at the roost).
   2. Every pose is baked at one scale (PPU sheet px per stage unit) and anchored on the torso bone, so a pose
      swap never jumps; the drawn rig's (0, 0) is its body, so the sprite sits where the rig did.
   3. Each bat's .wst-bob group holds two nested svgs (a moonlit rim copy nudged toward the moon, then the bat)
      whose viewBox picks the frame: a frame change is one attribute, no layout, no image decode.
   4. The pose is read off the rig's own classes (wst-flap / flare / tuck / wobble), so every choreography
      written for the drawn bat drives the real one unchanged; the existing bob and wobble CSS still apply.
   5. Silhouettes are tinted once at load (ink, rim, crimson rival). Until the sheets are in, or with
      ?bats=drawn (remembered on the device), the drawn rig shows. ?bats=ink = the 3D rim-lit look. */
const SPR = {"ppu":3,"poses":{"sil_fly":{"file":"bat_sil_fly.webp","n":16,"cols":8,"rows":2,"cw":415,"ch":346,"w":138.33,"h":115.33,"ax":69.07,"ay":62.12},"sil_flare":{"file":"bat_sil_flare.webp","n":4,"cols":4,"rows":1,"cw":378,"ch":190,"w":126,"h":63.33,"ax":62.85,"ay":55.66},"sil_crouch":{"file":"bat_sil_crouch.webp","n":1,"cols":1,"rows":1,"cw":105,"ch":66,"w":35,"h":22,"ax":17.43,"ay":6.5},"sil_hang":{"file":"bat_sil_hang.webp","n":1,"cols":1,"rows":1,"cw":104,"ch":81,"w":34.67,"h":27,"ax":17.26,"ay":14.94},"ink_fly":{"file":"bat_ink_fly.webp","n":16,"cols":8,"rows":2,"cw":415,"ch":346,"w":138.33,"h":115.33,"ax":69.07,"ay":62.12},"ink_flare":{"file":"bat_ink_flare.webp","n":4,"cols":4,"rows":1,"cw":378,"ch":190,"w":126,"h":63.33,"ax":62.85,"ay":55.66},"ink_crouch":{"file":"bat_ink_crouch.webp","n":1,"cols":1,"rows":1,"cw":105,"ch":66,"w":35,"h":22,"ax":17.43,"ay":6.5},"ink_hang":{"file":"bat_ink_hang.webp","n":1,"cols":1,"rows":1,"cw":104,"ch":81,"w":34.67,"h":27,"ax":17.26,"ay":14.94}},"clipSeconds":0.43333};
const SPR_POSES = ["fly", "flare", "crouch", "hang"];
/* the real bat's body is small next to its wings; the folded poses are drawn larger so they still read */
const SPR_SCALE = {fly:1, flare:1, crouch:1.5, hang:1.5};
/* the crouch's folded wings hang below the torso: lifted so it sits ON an animal's back, not in it */
const SPR_DY = {fly:0, flare:0, crouch:-10, hang:0};
const SPR_DY_YOU = {fly:0, flare:0, crouch:-3, hang:0};   // your bat's perch point already sits higher on the back
const SPR_CYCLE = 0.5;                       // seconds per wingbeat on the stage (the clip's own 0.43 s, eased)
const SPR_RIM = {dx:.9, dy:-1.1};            // the rim copy's nudge toward the moon (up and right), stage units
const SPR_SRC = (()=>{
  const s = (document.currentScript && document.currentScript.src) || "";
  const v = /[?&]v=([\w.]+)/.exec(s);
  return {base: s ? s.replace(/js\/bat-stage\.js.*$/, "img/bat/") : "assets/img/bat/", v: v ? "?v=" + v[1] : ""};
})();
const BAT_LOOK = (()=>{
  let v = null;
  try{
    v = new URLSearchParams(location.search).get("bats");
    if(v) localStorage.setItem("wyd-bats", v); else v = localStorage.getItem("wyd-bats");
  }catch(e){}
  return v === "ink" || v === "drawn" ? v : "sil";
})();
/* the tinted sheets, made once per page: {"fly:ink": objectURL, ...}; null until ready, false if it failed */
let SPR_URLS = null, SPR_LOADING = null;
function sprLoad(rimColor){
  if(BAT_LOOK === "drawn") return Promise.resolve(false);
  if(SPR_LOADING) return SPR_LOADING;
  const img = file=> new Promise((ok, bad)=>{ const i = new Image(); i.onload = ()=> ok(i); i.onerror = bad; i.src = SPR_SRC.base + file + SPR_SRC.v; });
  const tint = (im, color)=> new Promise(ok=>{
    const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const g = c.getContext("2d"); g.drawImage(im, 0, 0);
    if(color){ g.globalCompositeOperation = "source-in"; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); }
    c.toBlob(b=> ok(b ? URL.createObjectURL(b) : c.toDataURL()), "image/png");
  });
  SPR_LOADING = (async ()=>{
    const out = {};
    for(const p of SPR_POSES){
      const sil = await img(SPR.poses["sil_" + p].file);
      if(BAT_LOOK === "ink"){
        const ink = await img(SPR.poses["ink_" + p].file);
        out[p + ":ink"] = ink.src; out[p + ":rival"] = await tint(sil, "#2c0910");
      } else {
        out[p + ":ink"] = await tint(sil, SIL); out[p + ":rival"] = await tint(sil, "#2c0910");
        out[p + ":rim"] = await tint(sil, rimColor);
      }
      out[p + ":rimRival"] = await tint(sil, "#c2475a");
    }
    return (SPR_URLS = out);
  })().catch(()=> (SPR_URLS = false));
  return SPR_LOADING;
}
const SIL = "#070b13";      // the cut-paper ink: a hair lifted from black, so the moonlit rim reads

/* ── P36 paper assets ──
   A seeded generator (visual only, never the game's dice) cuts the deckled edges, so every
   mount of the stage cuts the same hills. */
function seeded(seed){ return ()=>{ seed |= 0; seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const r1 = n=> Math.round(n * 10) / 10;
/* a hand-cut ridge from x -940 to 1900 (covers the widest desktop viewBox, 2800 units): a slow swell with
   small jitter along it, closed down below the land plane */
function deckle(y0, amp, seed, phase, jag, bottom){
  const r = seeded(seed), pts = [];
  for(let x = -940; x <= 1900; x += 18){
    const swell = Math.sin(x / 210 + phase) * amp * .6 + Math.sin(x / 97 + phase * 2.3) * amp * .25;
    pts.push(r1(x) + "," + r1(y0 + swell + (r() - .5) * jag));
  }
  return {edge: "M" + pts.join(" L"), fill: "M" + pts.join(" L") + " L1900," + (bottom || 560) + " L-940," + (bottom || 560) + " Z"};
}
/* the paper planes, back to front: [base y, swell, seed, phase, jag, fill, storm fill]. Each
   casts a soft shadow onto the plane behind it: two stacked offset copies instead of an SVG
   filter, so a phone can pan the layer for free. .wst-edge is the moonlit cut edge. */
const PLANES = [
  [338, 26, 3, .4, 2.2, "#34507c", "#26364f"],
  [392, 16, 9, 2.1, 2.0, "#243b60", "#1b2a42"],
  [452, 7, 21, 1.2, 1.6, "#172a47", "#121f35"],
];
function planes(storm, only){
  return PLANES.map((p, i)=>{
    if(only && !only.includes(i)) return "";   // STAGE B: draws the far ridge behind the moon, the rest in front
    const d = deckle(p[0], p[1], p[2], p[3], p[4]);
    if(STAGE_PAINT) p = p.slice(0, 5).concat([STAGE_PAINT.planes[i], STAGE_PAINT.planesStorm[i]]);
    return `<g class="wst-plane wst-plane${i}">` +
      `<path d="${d.fill}" fill="#03060c" opacity=".22" transform="translate(0,-6)"/>` +
      `<path d="${d.fill}" fill="#03060c" opacity=".32" transform="translate(0,-2.5)"/>` +
      `<path d="${d.fill}" fill="${storm ? p[6] : p[5]}"/><path class="wst-edge" d="${d.edge}"/></g>`;
  }).join("");
}
/* the foreground lip: a strip of cut grass in front of the herd along the bottom of the frame */
function lip(){
  const r = seeded(5); let g = "";
  for(let i = 0; i < 66; i++){
    const x = r1(-920 + r() * 2800), h = r1(9 + r() * 15);
    g += `M${x},492 l3,-${h} l3,${h} l3,-${r1(h * .7)} l3,${r1(h * .7)} Z `;
  }
  const d = deckle(487, 3, 33, 0, 1.4, 600);
  return `<path d="${d.fill}" fill="#03060c" opacity=".35" transform="translate(0,-2.5)"/><path d="${d.fill}"/><path d="${g}"/>`;
}
/* paper cloud strips: a few soft bumps on a flat base */
const cloud = (x, y, w, k)=> `M${x},${y} q${r1(w*.12)},-${r1(14*k)} ${r1(w*.28)},-${r1(6*k)} q${r1(w*.1)},-${r1(12*k)} ${r1(w*.3)},-${r1(4*k)} ` +
  `q${r1(w*.16)},-${r1(8*k)} ${r1(w*.3)},${r1(4*k)} q${r1(w*.08)},${r1(6*k)} ${r1(w*.12)},${r1(6*k)} Z`;
const CLOUD1 = `<path d="${cloud(120, 156, 230, 1)}"/>`;
const CLOUD2 = `<path d="${cloud(560, 232, 280, .8)}"/><path d="${cloud(-300, 120, 200, .8)}"/><path d="${cloud(1080, 190, 180, .7)}"/>`;

/* the bat (front view; shoulders at +-5,-5). Wing pivots live in wyd.css (transform-origin). */
const WING_L = "M-5,-7 C-14,-17 -30,-23 -46,-21 C-55,-20 -63,-16 -69,-10 C-64,-8 -59,-6 -56,-2 Q-52,-8 -47,0 Q-42,-6 -36,3 Q-30,-3 -23,5 Q-16,0 -10,6 Q-7,2 -4,4 Z";
const WING_R = "M5,-7 C14,-17 30,-23 46,-21 C55,-20 63,-16 69,-10 C64,-8 59,-6 56,-2 Q52,-8 47,0 Q42,-6 36,3 Q30,-3 23,5 Q16,0 10,6 Q7,2 4,4 Z";
const EAR_L = "M-6,-17 L-9,-27 L-1.5,-19 Z";
const EAR_R = "M6,-17 L9,-27 L1.5,-19 Z";
/* REVAMP 2026-12 (Bryson 12/8: every outline comes from a 3D model): the roost trees are baked silhouettes,
   all CC0, so no credit line changes. Island Tree 02 (Poly Haven) is the hollow, the Jacaranda (Poly Haven,
   mirrored) the mango hollow, Dead Tree B (Quaternius, Poly Pizza) the valley outpost. Leafy canopies are too
   fine for a small path, so each tree is a lossless WebP in the stage's two inks (fill #070b13, the moonlit
   rim #46679a on the edges that face the moon), 2 image px a unit, in assets/img/stage/. Baked by
   revamp12/stage/gen_trees.py (scratch). TREES: size in land units, base = the trunk's x from the image's
   left. Every tree stands centred on x 120 (the roost pick's slot centre), its base on y 470. */
const TREES = {
  island: {file:"tree_island.webp", w:291.5, h:236, base:161.25},
  mango: {file:"tree_mango.webp", w:260.5, h:236, base:128.5},
  outpost: {file:"tree_outpost.webp", w:131, h:214, base:65.75},
};
const STAGE_IMG = SPR_SRC.base.replace(/img\/bat\/$/, "img/stage/");
const treeSvg = key=>{ const t = TREES[key];
  return `<image class="wst-snag wst-tree" data-tree="${key}" href="${STAGE_IMG + t.file + SPR_SRC.v}" x="${120 - t.w / 2}" y="${470 - t.h}" width="${t.w}" height="${t.h}"/>`; };
/* the hollow's cue: the hole in the island tree's trunk, 32 units up, with a thin moonlit lip */
const SNAG_HOLE = '<ellipse class="wst-hollow" cx="117.25" cy="438" rx="5.5" ry="9.5" stroke="#46679a" stroke-width=".8"/>';
const BLOOD = "M0,0 C4,6 5,11 3,15 C1,18 -3,18 -5,14 C-6,10 -4,5 0,0 Z";
/* [cx, cy, r, twinkle class 1..3] */
const STARS = [[90,60,1.6,1],[180,130,1.2,2],[300,50,1.8,3],[420,110,1.1,1],[520,40,1.5,2],
  [620,150,1.2,3],[700,70,1.7,1],[860,200,1.3,2],[930,90,1.5,3],[250,200,1.0,1],[560,210,1.0,2],[40,170,1.3,3],
  [140,24,.9,2],[380,182,.8,3],[470,78,.9,1],[650,28,.8,2],[740,170,.9,3],[905,40,.8,1],[60,110,.8,2],[330,140,.7,1]];
const STARS_FLANK = [[-400,80,1.4,1],[-300,150,1.1,2],[-180,40,1.6,3],[-90,120,1.0,2],[1040,60,1.3,1],[1140,140,1.1,3],[1260,30,1.5,2],[1380,110,1.2,1],
  [-450,180,.8,3],[-240,96,.9,1],[1090,200,.8,2],[1330,170,.9,3]];
/* dark nights: more of the same, no moon */
const STARS_DARK = [[130,30,1.1,2],[360,160,1.0,3],[470,20,1.3,1],[660,105,1.0,2],[760,40,1.2,3],
  [900,150,1.0,1],[210,90,1.2,3],[600,60,1.0,1],[800,120,1.4,2],[350,235,1.0,2],[790,96,1.6,1],[830,150,1.1,3]];

/* REVAMP 2026-12: the cows are traced from "Cow" by Quaternius (Poly Pizza, CC0, so no credit line), baked
   from the 3D model in four clips and traced by revamp12/stage/gen_cows.py (scratch). Recipe:
   1. each pose is one closed path, mirrored to face LEFT, hooves on y 0, one scale for every pose (the head-up
      back on y -83, where the old drawn cow's back was), x 0 between the legs; the poses line up on the hind
      legs, so a pose never shifts the body under a bat;
   2. back[] is the pose's top line (units, up is negative) every 2 units from x bx0: the bat's perch height and
      the resident's are read off it, so nothing floats above or sinks into a back in any pose;
   3. neck = the bite (in front of the shoulder, half way up the neck); rim = the moonlit edge along the back.
   Each board slot gets a fixed pose by its index (COW_PICK), so the same board always looks the same and no
   dice or Math.random are spent on it. The walk pose shows while an animal walks off (st.leave).
   12/8: the calf and the prime cow get their own animals, so the three tiers read apart at a glance (small
   calf, plain steer, big humped prime cow): calf = "calf(fbx)" by shikimika, one pose in every slot (the
   model has one frame); prime / primewalk = the humped zebu "Bull" by stealth86, head up and its walk (both
   CC BY 4.0, credited in COPY.creditCattle). Traced by revamp12/stage/gen_cattle.py with the same recipe: each
   animal's own back (behind the head and the hump) on y -83, so the perch heights and tier sizes stay; the
   hump is in back[], so a bat on it sits on it. top = the highest point (ears, horns): the tag clears it. */
const COW_POSES = {
  graze: {neck:[-52.1,-50.7], x0:-87.2, x1:50.6, bx0:-86, back:[-36.7,-36.7,-37.4,-38.8,-40.5,-42.3,-43.7,-44.7,-45.2,-46.1,-48.5,-52,-56.4,-61.6,-65.7,-69.1,-72,-74,-75.9,-77.5,-79.3,-80.3,-81.2,-81.8,-82.3,-82.5,-82.7,-82.7,-82.8,-82.8,-83,-83,-83,-83,-82.8,-82.8,-82.8,-82.8,-82.8,-82.8,-82.8,-82.8,-82.8,-83,-83.2,-83.2,-83.3,-83.7,-84,-84.3,-84.5,-84.7,-84.8,-84.8,-85,-85.2,-85.2,-84.8,-84.7,-84.5,-84.3,-84,-83.5,-82.3,-80.5,-78.9,-44.5,-34.9],
    rim:"M-54,-71.4 L-50,-75.3 L-46,-78.7 L-42,-80.6 L-38,-81.7 L-34,-82.1 L-30,-82.2 L-26,-82.4 L-22,-82.4 L-18,-82.2 L-14,-82.2 L-10,-82.2 L-6,-82.2 L-2,-82.2 L2,-82.6 L6,-82.7 L10,-83.4 L14,-83.9 L18,-84.2 L22,-84.4 L26,-84.6 L30,-84.1 L34,-83.7 L38,-82.9 L42,-79.9",
    d:"M18.6,-84.9Q22.9,-85.2 27.2,-84.9Q31.5,-84.7 35.4,-84Q39.2,-83.3 40.5,-81.9Q41.8,-80.5 43.2,-79.5Q44.5,-78.5 45.1,-77.1Q45.7,-75.7 45.8,-72.8Q46,-69.9 45.7,-66.7Q45.3,-63.6 45.6,-60.8Q45.8,-58.1 45.7,-55.7Q45.5,-53.3 45.7,-49.6Q45.8,-45.8 46.3,-42.3Q46.8,-38.8 47.9,-35Q49,-31.2 49.6,-30.3Q50.3,-29.4 50.5,-28.6Q50.6,-27.9 50,-26.1Q49.5,-24.2 48.1,-21.5Q46.8,-18.8 46.4,-17.3Q46,-15.8 45.6,-12.8Q45.2,-9.8 45.7,-8.5Q46.3,-7.1 45.3,-6.3Q44.3,-5.5 44.2,-4.2Q44.2,-2.8 43.7,-1.6Q43.2,-0.3 42.9,-0.2Q42.7,0 39.8,0Q37,0 36.7,-0.2Q36.4,-0.3 36.4,-0.9Q36.4,-1.5 37.3,-3.7Q38.2,-5.8 38.8,-8.3Q39.3,-10.8 40.3,-13.1Q41.2,-15.4 41.7,-17.9Q42.2,-20.4 42.2,-21.9Q42.2,-23.4 41.6,-23.2Q41,-22.9 39.8,-20.7Q38.7,-18.4 37.7,-14.8Q36.7,-11.1 36.7,-10.5Q36.7,-9.8 37.2,-8.5Q37.7,-7.1 36.7,-6.5Q35.7,-5.8 35.5,-4.5Q35.4,-3.2 34.9,-1.8Q34.4,-0.5 34,-0.2Q33.7,0 30.9,0Q28.1,0 27.6,-0.3Q27.1,-0.7 27.6,-2Q28.2,-3.3 29,-6.5Q29.7,-9.6 31,-12.5Q32.4,-15.4 32.9,-17.3Q33.4,-19.1 33.7,-21.6Q34,-24.1 32.9,-26.7Q31.7,-29.4 28.3,-32.8Q24.9,-36.2 22.3,-37.9Q19.8,-39.7 19.1,-39.6Q18.4,-39.5 17.8,-38.8Q17.3,-38.2 15.5,-37.3Q13.8,-36.4 9.2,-35.1Q4.6,-33.9 3.8,-34.1Q3,-34.4 1.9,-35.2Q0.8,-36 -4.6,-36.1Q-10,-36.2 -14.7,-37.2Q-19.4,-38.2 -20.5,-38.1Q-21.6,-38 -22.8,-36.3Q-24.1,-34.5 -24.4,-33.7Q-24.7,-32.9 -25.6,-27.5Q-26.6,-22.1 -26.4,-17.3Q-26.2,-12.5 -25.6,-11Q-25.1,-9.5 -25.1,-9Q-25.1,-8.5 -26.1,-7.7Q-27.2,-7 -27.6,-6.2Q-28.1,-5.5 -28.5,-3.7Q-28.9,-2 -29.3,-1.4Q-29.7,-0.8 -32.5,-0.7Q-35.2,-0.7 -35.7,-0.8Q-36.2,-1 -36.2,-1.6Q-36.2,-2.2 -35.7,-2.9Q-35.2,-3.7 -34.9,-4.6Q-34.7,-5.5 -34.2,-6.2Q-33.7,-7 -33.7,-7.7Q-33.7,-8.5 -33.3,-9.6Q-32.9,-10.8 -32.9,-14.5Q-32.9,-18.3 -33.4,-20.2Q-34,-22.1 -33.9,-25Q-33.7,-27.9 -34.1,-29.5Q-34.5,-31 -34.8,-31Q-35,-30.9 -35.2,-29.9Q-35.4,-28.9 -35.7,-23.5Q-36,-18.1 -35.7,-15Q-35.4,-12 -34.7,-10.2Q-34,-8.5 -35,-8.1Q-36,-7.6 -36.6,-7Q-37.2,-6.3 -37.4,-5.7Q-37.7,-5.1 -37.7,-4.2Q-37.7,-3.3 -38.2,-2.2Q-38.7,-1 -39.1,-0.8Q-39.5,-0.7 -42,-0.7Q-44.5,-0.7 -45,-0.9Q-45.5,-1.2 -45.5,-1.5Q-45.5,-1.8 -45,-2.6Q-44.5,-3.3 -43.7,-6.2Q-42.8,-9.1 -42.6,-12.2Q-42.3,-15.3 -42.3,-16.8Q-42.3,-18.4 -42.9,-20.4Q-43.5,-22.4 -43.3,-24.7Q-43.2,-27.1 -43.8,-30.8Q-44.5,-34.5 -44.9,-34.6Q-45.3,-34.7 -45.7,-34.4Q-46,-34 -46.4,-33.3Q-46.8,-32.5 -50,-29.5Q-53.3,-26.4 -54,-24.7Q-54.8,-22.9 -55.8,-22Q-56.8,-21.1 -57.7,-20.6Q-58.6,-20.1 -59.3,-19.3Q-60.1,-18.4 -61.2,-15.9Q-62.2,-13.3 -62.8,-12.5Q-63.4,-11.6 -64.1,-11.5Q-64.7,-11.3 -65.6,-10.7Q-66.4,-10.1 -67.7,-10.1Q-69.1,-10.1 -70.8,-10.8Q-72.5,-11.5 -73,-12Q-73.4,-12.5 -73.2,-15.4Q-73,-18.3 -73.3,-20.7Q-73.5,-23.1 -73.9,-24.3Q-74.2,-25.6 -75.7,-28.6Q-77.2,-31.5 -77.2,-33.6Q-77.2,-35.7 -77.8,-35.8Q-78.4,-35.9 -78.7,-35.5Q-79,-35.2 -79.9,-34.9Q-80.8,-34.5 -81.8,-34.5Q-82.7,-34.5 -84.3,-34.9Q-86,-35.4 -86.6,-35.7Q-87.2,-36 -87.2,-36.4Q-87.2,-36.7 -85.2,-36.7Q-83.2,-36.7 -82.3,-37.1Q-81.3,-37.5 -79.9,-38.7Q-78.5,-39.8 -77.6,-40.9Q-76.7,-42 -75.9,-42.3Q-75,-42.7 -74.4,-43.3Q-73.7,-44 -71.8,-44.6Q-69.9,-45.2 -68.4,-46.1Q-66.9,-47 -64.6,-51Q-62.2,-55.1 -61.5,-57.4Q-60.8,-59.6 -59.3,-62.9Q-57.8,-66.2 -56.4,-68.5Q-54.9,-70.7 -53.7,-72.2Q-52.5,-73.7 -49.7,-75.9Q-47,-78.2 -46.8,-78.5Q-46.6,-78.9 -45.5,-79.6Q-44.3,-80.3 -40.8,-81.4Q-37.2,-82.5 -32.2,-82.8Q-27.2,-83 -14,-82.9Q-0.8,-82.8 3,-83.1Q6.8,-83.3 10.5,-84Q14.3,-84.7 18.6,-84.9Z"},
  up: {neck:[-52.3,-65], x0:-88.3, x1:51, bx0:-88, back:[-59.6,-83.2,-81.8,-80.8,-80.8,-81.3,-81.7,-82.2,-82.8,-83.3,-83.3,-82.8,-82.3,-80.8,-80.8,-80.8,-81,-81,-81.3,-81.5,-81.8,-82.2,-82.3,-82.7,-83,-83.5,-84,-84.5,-84.8,-84.8,-84.7,-84.5,-84.2,-83.8,-83.2,-82.8,-82.7,-82.5,-82.3,-82.3,-82.3,-82.3,-82.5,-82.5,-82.7,-82.7,-82.8,-82.8,-83,-83.3,-83.7,-83.8,-84,-84,-84.2,-84.2,-84.3,-84.3,-84,-83.8,-83.5,-83.2,-83,-82.5,-81.7,-79.5,-77.9,-73.5,-35.2],
    rim:"M-66,-82.2 L-62,-80.2 L-58,-80.2 L-54,-80.4 L-50,-80.9 L-46,-81.6 L-42,-82.1 L-38,-82.9 L-34,-83.9 L-30,-84.2 L-26,-83.9 L-22,-83.2 L-18,-82.2 L-14,-81.9 L-10,-81.7 L-6,-81.7 L-2,-81.9 L2,-82.1 L6,-82.2 L10,-82.7 L14,-83.2 L18,-83.4 L22,-83.6 L26,-83.7 L30,-83.2 L34,-82.6 L38,-81.9 L42,-78.9",
    d:"M-32.6,-84.7Q-30.7,-85 -27.1,-84.6Q-23.6,-84.2 -21.2,-83.5Q-18.9,-82.8 -15.9,-82.6Q-12.9,-82.3 -3.3,-82.6Q6.3,-82.8 9.4,-83.3Q12.5,-83.8 19.5,-84.1Q26.6,-84.3 33,-83.3Q39.3,-82.3 40.6,-80.9Q41.8,-79.5 43.3,-78.4Q44.8,-77.2 45.2,-76.6Q45.5,-76 46.1,-73.8Q46.6,-71.5 46.9,-68.7Q47.1,-65.9 47.1,-56.4Q47,-47 47.3,-43.9Q47.6,-40.8 47.6,-38.7Q47.6,-36.5 48.4,-34.1Q49.1,-31.7 50,-30.5Q51,-29.2 51,-28.6Q51,-28.1 50.4,-26.1Q49.8,-24.2 48.6,-21.7Q47.3,-19.1 46.7,-17Q46.1,-14.9 45.8,-12.5Q45.5,-10 45.9,-9.2Q46.3,-8.5 46.4,-7.8Q46.5,-7.1 45.8,-6.8Q45.2,-6.5 44.7,-5.9Q44.3,-5.3 44.2,-3.8Q44,-2.3 43.6,-1.3Q43.2,-0.3 42.8,-0.2Q42.5,0 39.8,0Q37,0 36.6,-0.3Q36.2,-0.7 37.2,-3.3Q38.2,-6 38.2,-6.6Q38.2,-7.3 38.4,-7.6Q38.7,-7.8 40.1,-11.5Q41.5,-15.3 42,-17.5Q42.5,-19.8 42.6,-21.7Q42.7,-23.7 42.5,-23.9Q42.3,-24.1 41.7,-23.4Q41,-22.7 39.9,-20.5Q38.8,-18.3 37.8,-14.5Q36.9,-10.8 37.4,-8.9Q37.8,-7 36.9,-6.6Q36,-6.3 35.7,-5.6Q35.4,-5 35.3,-3.8Q35.2,-2.7 34.7,-1.5Q34.2,-0.3 33.9,-0.2Q33.5,0 30.8,0Q28.1,0 27.6,-0.2Q27.1,-0.5 27.1,-0.9Q27.1,-1.3 27.6,-2.3Q28.2,-3.3 28.8,-5.9Q29.4,-8.5 31,-12.1Q32.7,-15.8 33.5,-20Q34.4,-24.2 33.2,-26.6Q32,-29.1 28.9,-32Q25.7,-34.9 23.2,-36.6Q20.6,-38.3 19.5,-38.7Q18.4,-39 17.8,-38.3Q17.1,-37.7 15.8,-36.9Q14.4,-36.2 12.2,-35.4Q10,-34.7 7.3,-34.1Q4.6,-33.5 4,-33.5Q3.3,-33.5 1.7,-34.6Q0,-35.7 -5.5,-35.9Q-11,-36.2 -13.5,-36.8Q-16.1,-37.4 -18.7,-37.9Q-21.2,-38.5 -21.9,-37.8Q-22.6,-37 -23.2,-35.7Q-23.9,-34.4 -24.9,-25.2Q-25.9,-16.1 -25.9,-13.7Q-25.9,-11.3 -25.5,-9.7Q-25.1,-8.1 -25.8,-7.8Q-26.6,-7.5 -27.2,-6.7Q-27.9,-6 -28.6,-3.7Q-29.2,-1.3 -29.8,-1Q-30.4,-0.7 -32.8,-0.7Q-35.2,-0.7 -35.8,-0.9Q-36.4,-1.2 -36.3,-1.7Q-36.2,-2.3 -35.9,-2.5Q-35.7,-2.7 -35.3,-4Q-34.9,-5.3 -34.4,-5.9Q-34,-6.5 -33.9,-7.3Q-33.9,-8.1 -33.5,-8.5Q-33.2,-9 -32.7,-12.7Q-32.2,-16.4 -32.2,-18.1Q-32.2,-19.8 -32.5,-21Q-32.9,-22.2 -32.7,-24.7Q-32.5,-27.2 -33,-28.9Q-33.4,-30.5 -33.8,-31Q-34.2,-31.5 -34.4,-30.8Q-34.5,-30 -34.4,-26.8Q-34.4,-23.6 -34.8,-21.2Q-35.2,-18.8 -35.2,-15Q-35.2,-11.3 -34.7,-9.7Q-34.2,-8.1 -35.1,-7.8Q-36,-7.5 -36.6,-7Q-37.2,-6.5 -37.4,-6.1Q-37.7,-5.6 -37.8,-4.3Q-37.8,-3 -38.4,-1.9Q-39,-0.8 -42.1,-0.8Q-45.2,-0.8 -45.4,-1.3Q-45.7,-1.8 -45.1,-2.7Q-44.5,-3.5 -43.4,-7.6Q-42.3,-11.6 -42,-15.5Q-41.7,-19.4 -42,-20.8Q-42.3,-22.2 -42.2,-24.6Q-42.2,-26.9 -43,-30.6Q-43.8,-34.4 -44.7,-37.5Q-45.7,-40.7 -46.8,-43.2Q-48,-45.7 -51,-47.7Q-54,-49.8 -56,-51.5Q-58.1,-53.3 -59.5,-54Q-60.9,-54.6 -63.4,-55.3Q-65.9,-55.9 -68,-55.7Q-70.1,-55.4 -72.4,-55.6Q-74.7,-55.8 -77.4,-54.4Q-80,-53 -81.2,-52.9Q-82.3,-52.8 -83.6,-53.2Q-84.8,-53.6 -86.2,-55Q-87.5,-56.4 -87.9,-57.4Q-88.3,-58.4 -88.1,-59Q-88,-59.6 -87.3,-60.1Q-86.7,-60.6 -85.9,-61.6Q-85.2,-62.6 -83.7,-65.2Q-82.2,-67.9 -81.6,-71.1Q-81,-74.4 -80.3,-75.5Q-79.7,-76.7 -79.8,-77.1Q-80,-77.5 -81.5,-77.9Q-83,-78.4 -84,-79.3Q-85,-80.3 -85.5,-81.2Q-86,-82 -86,-82.6Q-86,-83.2 -85.6,-83.1Q-85.2,-83 -83.8,-81.9Q-82.5,-80.8 -80.6,-80.9Q-78.7,-81 -74.1,-82.3Q-69.6,-83.5 -68.8,-83.5Q-68.1,-83.5 -66,-82.9Q-63.9,-82.3 -62.9,-81.6Q-61.9,-80.8 -59.3,-80.8Q-56.6,-80.8 -48.8,-81.8Q-41,-82.7 -37.8,-83.6Q-34.5,-84.5 -32.6,-84.7Z"},
  low: {neck:[-42.5,-61.7], x0:-84, x1:53.6, bx0:-82, back:[-60.1,-59.4,-59.8,-60.6,-61.4,-62.1,-62.9,-63.4,-63.9,-63.9,-64.1,-65.4,-67.1,-68.7,-70.4,-72.4,-74.4,-75.9,-77.4,-78.7,-79.8,-81,-82,-82.8,-83.7,-84.2,-84.5,-84.7,-84.7,-84.5,-84.3,-84.2,-83.7,-83.2,-82.7,-82.5,-82.3,-82.2,-82,-82,-82,-82,-82,-82,-82,-82.2,-82.2,-82.3,-82.5,-82.8,-83.2,-83.3,-83.5,-83.5,-83.5,-83.7,-83.7,-83.7,-83.5,-83.2,-83,-82.7,-82.5,-82,-81.2,-78.9,-77.2,-72.7],
    rim:"M-52,-71.8 L-48,-75.3 L-44,-78.1 L-40,-80.4 L-36,-82.2 L-32,-83.6 L-28,-84.1 L-24,-83.9 L-20,-83.6 L-16,-82.6 L-12,-81.9 L-8,-81.6 L-4,-81.4 L0,-81.4 L4,-81.4 L8,-81.6 L12,-81.7 L16,-82.2 L20,-82.7 L24,-82.9 L28,-83.1 L32,-83.1 L36,-82.6 L40,-82.1 L44,-81.4",
    d:"M-31.9,-84.2Q-29.5,-84.7 -25.2,-84.5Q-20.9,-84.3 -17.7,-83.5Q-14.4,-82.7 -10.5,-82.3Q-6.5,-82 0.2,-82Q7,-82 10,-82.2Q12.9,-82.3 16.8,-82.9Q20.8,-83.5 26.3,-83.7Q31.9,-83.8 38.5,-82.8Q45.2,-81.8 48.1,-79.1Q51,-76.4 51.5,-75.1Q52,-73.9 52.2,-72.2Q52.5,-70.5 52.5,-66.8Q52.5,-63.1 52,-56.1Q51.5,-49.1 51.5,-41Q51.5,-32.9 51.7,-31.9Q52,-30.9 52.7,-29.7Q53.5,-28.6 53.5,-28Q53.6,-27.4 52.6,-25.1Q51.6,-22.7 50.4,-20.9Q49.1,-19.1 48.1,-16.7Q47,-14.3 46.4,-12.5Q45.8,-10.8 46.1,-8.9Q46.5,-7 45.5,-6.3Q44.5,-5.6 44.4,-4.2Q44.3,-2.7 43.7,-1.5Q43.2,-0.3 40.4,-0.2Q37.7,0 37.1,-0.2Q36.5,-0.5 37.3,-2.9Q38,-5.3 37.9,-5.8Q37.8,-6.3 37.2,-6.2Q36.5,-6.1 36.2,-5.7Q35.9,-5.3 35.7,-3.9Q35.5,-2.5 35.1,-1.5Q34.7,-0.5 34.4,-0.2Q34,0 31.2,0Q28.4,0 27.9,-0.2Q27.4,-0.5 27.4,-0.9Q27.4,-1.3 28,-2.3Q28.6,-3.3 29.1,-5.7Q29.7,-8.1 31.8,-11.6Q33.9,-15.1 34.7,-17.2Q35.5,-19.3 36,-21Q36.5,-22.7 36.5,-23.6Q36.5,-24.4 35.5,-26.8Q34.5,-29.2 30.9,-33Q27.2,-36.7 25.7,-37.8Q24.2,-38.8 23.5,-38.9Q22.7,-39 19.4,-36.9Q16.1,-34.9 13.3,-34Q10.5,-33.2 9.7,-33.2Q9,-33.2 8.2,-33.9Q7.5,-34.5 6.7,-34.9Q6,-35.2 0.7,-35.5Q-4.6,-35.9 -9.7,-37Q-14.8,-38.2 -15.3,-38.2Q-15.8,-38.2 -16.3,-37.8Q-16.8,-37.5 -18.5,-35.2Q-20.3,-32.9 -22,-26.2Q-23.7,-19.6 -23.5,-18.2Q-23.2,-16.8 -22.6,-14.9Q-21.9,-12.9 -20.9,-11.1Q-19.9,-9.3 -20.9,-8.5Q-21.9,-7.6 -22.4,-6.9Q-22.9,-6.1 -23.1,-4.6Q-23.2,-3.2 -23.7,-2.1Q-24.2,-1 -24.6,-0.8Q-24.9,-0.7 -29.9,-0.7Q-34.9,-0.7 -35.4,-0.8Q-35.9,-1 -35.9,-1.3Q-36,-1.7 -35.4,-2.6Q-34.9,-3.5 -34.7,-4.3Q-34.5,-5.1 -33.9,-6.1Q-33.4,-7 -32.8,-8.6Q-32.2,-10.3 -31.5,-13.4Q-30.7,-16.6 -30.7,-17.8Q-30.7,-19.1 -31.4,-20.2Q-32,-21.2 -32.3,-23.3Q-32.5,-25.4 -34.2,-29.5Q-35.9,-33.5 -37.1,-35.6Q-38.3,-37.7 -39.4,-40.2Q-40.5,-42.7 -40.8,-43Q-41.2,-43.3 -42.1,-43.4Q-43,-43.5 -46.1,-42.7Q-49.3,-42 -52,-40.9Q-54.6,-39.8 -56.4,-39.4Q-58.1,-39 -59.5,-38.2Q-60.9,-37.4 -62.2,-36.9Q-63.4,-36.5 -65.7,-36.4Q-68.1,-36.2 -69.1,-35.7Q-70.1,-35.2 -71.8,-33.9Q-73.5,-32.5 -74.1,-32.4Q-74.7,-32.2 -76.4,-32.4Q-78.2,-32.5 -80.1,-34.3Q-82,-36 -82.3,-36.9Q-82.5,-37.8 -81.4,-39.3Q-80.3,-40.7 -78.8,-44.2Q-77.2,-47.8 -77,-50.9Q-76.9,-54 -76.4,-55.3Q-76,-56.6 -78.1,-56.8Q-80.2,-56.9 -81.5,-57.9Q-82.8,-58.8 -83.4,-59.4Q-84,-60.1 -84,-60.4Q-84,-60.8 -83.3,-60.7Q-82.7,-60.6 -81.8,-60.1Q-80.8,-59.6 -79.8,-59.5Q-78.9,-59.4 -74,-61.3Q-69.2,-63.2 -67.7,-63.6Q-66.2,-63.9 -64.2,-63.9Q-62.1,-63.9 -60.7,-64.8Q-59.3,-65.7 -56.6,-68Q-54,-70.2 -51.9,-72.4Q-49.8,-74.5 -47.1,-76.5Q-44.5,-78.5 -42.8,-79.5Q-41.2,-80.5 -37.7,-82.1Q-34.2,-83.7 -31.9,-84.2ZM44.3,-22.5Q44.2,-22.6 42.8,-21Q41.5,-19.4 40.3,-17Q39.2,-14.6 38.4,-12.5Q37.7,-10.5 37.7,-9.8Q37.7,-9.1 37.9,-8.7Q38.2,-8.3 38.4,-8.2Q38.7,-8.1 38.8,-8.4Q39,-8.6 39.7,-10.3Q40.3,-12 41.3,-13.5Q42.3,-15.1 43.3,-17.9Q44.3,-20.8 44.4,-21.6Q44.5,-22.4 44.3,-22.5Z"},
  walk: {neck:[-65.4,-66.4], x0:-99.1, x1:51, bx0:-98, back:[-58.6,-61.6,-64.9,-68.7,-72.9,-82.5,-81,-81.2,-81.8,-82.2,-82,-81.5,-80.7,-80.2,-80,-80.3,-80.5,-80.7,-80.8,-81.3,-81.7,-82,-82.3,-82.7,-83,-83.3,-83.7,-84,-84.3,-84.7,-85,-85.3,-85.2,-84.8,-84.3,-83.5,-82.8,-82.2,-81.8,-81.3,-81.2,-80.7,-80.3,-80,-79.8,-79.8,-79.7,-79.7,-79.7,-79.7,-79.8,-79.8,-79.8,-80.2,-80.5,-80.7,-80.8,-81,-81,-81,-81.2,-81.2,-81.2,-81,-80.7,-80.5,-80.2,-80,-79.5,-78.7,-77.4,-75.9,-74.4,-69.9],
    rim:"M-74,-80.1 L-70,-79.4 L-66,-79.9 L-62,-80.2 L-58,-81.1 L-54,-81.7 L-50,-82.4 L-46,-83.1 L-42,-83.7 L-38,-84.4 L-34,-84.6 L-30,-83.7 L-26,-82.2 L-22,-81.2 L-18,-80.6 L-14,-79.7 L-10,-79.2 L-6,-79.1 L-2,-79.1 L2,-79.2 L6,-79.2 L10,-79.9 L14,-80.2 L18,-80.4 L22,-80.6 L26,-80.6 L30,-80.1 L34,-79.6 L38,-78.9",
    d:"M-48.7,-83.2Q-35.9,-85.5 -33.3,-85.1Q-30.7,-84.7 -27.6,-83.4Q-24.4,-82.2 -17.2,-81Q-10,-79.8 -1.9,-79.8Q6.1,-79.8 9.3,-80.3Q12.5,-80.8 18.5,-81.1Q24.6,-81.3 29.8,-80.8Q35,-80.2 36.2,-80Q37.4,-79.8 39.1,-79.1Q40.8,-78.4 43.8,-76Q46.8,-73.7 47.6,-71.3Q48.5,-68.9 48.8,-65.9Q49.1,-62.9 49,-53.5Q48.8,-44.2 49.1,-41.2Q49.5,-38.2 49.6,-34.9Q49.6,-31.5 50.3,-30.7Q51,-29.9 51,-29.2Q51,-28.6 50.5,-26.5Q50,-24.4 48.8,-21.7Q47.6,-19.1 47,-16.3Q46.3,-13.4 46.1,-12.1Q46,-10.8 46.6,-9.1Q47.3,-7.5 46.2,-6.6Q45.2,-5.8 44.7,-4Q44.3,-2.2 43.7,-1.2Q43.2,-0.2 40.3,-0.1Q37.5,0 36.8,-0.3Q36,-0.7 36.8,-2.1Q37.5,-3.5 38.3,-6.2Q39.2,-9 40.2,-11.3Q41.2,-13.6 41.9,-16.9Q42.7,-20.3 42.7,-22.2Q42.7,-24.2 41.7,-25.6Q40.8,-27.1 40.1,-27.8Q39.3,-28.6 37.8,-29.3Q36.2,-30 36.1,-29.1Q36,-28.2 35.2,-26.9Q34.4,-25.6 30.6,-22.6Q26.9,-19.6 24.2,-17.1Q21.6,-14.6 21.3,-13.9Q21.1,-13.3 21.2,-12.5Q21.2,-11.8 22.1,-10.9Q22.9,-10 23.2,-8.9Q23.4,-7.8 21.3,-5.7Q19.3,-3.7 18.7,-3.5Q18.1,-3.3 17.8,-3.6Q17.6,-3.8 17.3,-5.1Q17.1,-6.3 16.5,-7.1Q15.9,-8 15.4,-9.7Q14.8,-11.5 14.9,-13.4Q15.1,-15.4 15.9,-16.4Q16.6,-17.3 18.3,-18.5Q19.9,-19.8 21.5,-21.3Q23.1,-22.9 24.5,-24.7Q25.9,-26.4 25.7,-28Q25.6,-29.5 25,-30.8Q24.4,-32 22.3,-34.7Q20.3,-37.4 19.3,-38.1Q18.4,-38.8 17.8,-38.8Q17.3,-38.8 16.4,-38.5Q15.6,-38.2 15.1,-37.8Q14.6,-37.4 13.8,-35.9Q12.9,-34.4 9.8,-32.8Q6.6,-31.2 3.2,-30.8Q-0.2,-30.4 -1.8,-31.5Q-3.5,-32.5 -9.5,-33.4Q-15.6,-34.2 -20.8,-35.8Q-25.9,-37.4 -30.3,-37.4Q-34.7,-37.5 -35.5,-36.6Q-36.4,-35.7 -37,-34.4Q-37.7,-33.2 -38.1,-31.3Q-38.5,-29.4 -38.7,-27.1Q-38.8,-24.9 -37.6,-22Q-36.4,-19.1 -35.1,-17.3Q-33.9,-15.6 -33.9,-14.8Q-34,-13.9 -31.8,-13Q-29.5,-12.1 -29.4,-11.8Q-29.2,-11.5 -29.5,-8.5Q-29.7,-5.5 -30,-5.2Q-30.2,-5 -30.5,-5.1Q-30.9,-5.1 -31.9,-6.1Q-32.9,-7 -33.7,-7.1Q-34.5,-7.3 -36.1,-8.2Q-37.7,-9.1 -39.1,-10.9Q-40.5,-12.6 -41.4,-15.1Q-42.3,-17.6 -42.8,-18.1Q-43.3,-18.6 -43.8,-18Q-44.3,-17.4 -45.9,-14Q-47.5,-10.6 -47.6,-9Q-47.6,-7.5 -48.6,-7.1Q-49.5,-6.8 -50.2,-6.1Q-51,-5.5 -51.7,-3.2Q-52.5,-1 -52.9,-0.8Q-53.3,-0.7 -56.1,-0.7Q-58.9,-0.8 -59.2,-1Q-59.4,-1.2 -59.4,-1.5Q-59.4,-1.8 -58.5,-3.1Q-57.6,-4.3 -57.4,-5.2Q-57.3,-6.1 -56.9,-6.6Q-56.6,-7 -56.1,-8.5Q-55.6,-10 -53,-14.4Q-50.5,-18.9 -50,-21.3Q-49.6,-23.7 -49.1,-25.1Q-48.5,-26.6 -48.7,-31.3Q-49,-36 -49.3,-37.6Q-49.6,-39.2 -50.1,-40.2Q-50.6,-41.2 -51.7,-41.8Q-52.8,-42.5 -53.5,-43.9Q-54.3,-45.3 -54.9,-45.9Q-55.4,-46.5 -61.9,-50.1Q-68.4,-53.8 -71.8,-54.4Q-75.2,-55.1 -77.8,-54.7Q-80.3,-54.3 -82.4,-54.4Q-84.5,-54.6 -85.4,-54.4Q-86.3,-54.1 -88.9,-52.6Q-91.5,-51.1 -92.1,-51.1Q-92.8,-51.1 -94.3,-51.5Q-95.8,-51.8 -97,-53Q-98.3,-54.1 -98.7,-55Q-99.1,-55.9 -99.1,-56.5Q-99.1,-57.1 -97.2,-59.7Q-95.3,-62.2 -92.2,-68.4Q-89.1,-74.5 -88.6,-75.3Q-88,-76 -88.2,-76.9Q-88.5,-77.9 -88.8,-78.3Q-89.1,-78.7 -89,-79.8Q-88.8,-80.8 -89.2,-81.7Q-89.6,-82.5 -89.6,-83Q-89.5,-83.5 -89.1,-83.5Q-88.8,-83.5 -88.1,-82.6Q-87.3,-81.7 -86.5,-81.3Q-85.7,-80.8 -82.6,-81.5Q-79.5,-82.2 -78.4,-82.1Q-77.2,-82 -74.9,-81.1Q-72.7,-80.2 -71.3,-80.1Q-69.9,-80 -65.7,-80.4Q-61.6,-80.8 -48.7,-83.2ZM45.2,-66.7Q44.8,-67.4 44.6,-67.1Q44.3,-66.9 44.4,-63.7Q44.5,-60.4 44.2,-57.9Q44,-55.4 43.3,-52.6Q42.7,-49.8 42.7,-49Q42.7,-48.1 43.5,-44.7Q44.3,-41.3 44.9,-40.1Q45.5,-38.8 45.8,-38.4Q46.1,-38 46.3,-38.1Q46.5,-38.2 46.7,-42.8Q47,-47.5 46.6,-55Q46.3,-62.6 46,-64.3Q45.7,-66.1 45.2,-66.7Z"},
  calf: {neck:[-31.9,-60], x0:-76.6, x1:48.6, top:103.7, bx0:-76, back:[-73.9,-77.4,-80.4,-84.4,-89.4,-93,-95.5,-97.4,-98.5,-99.2,-99.7,-100.4,-102.8,-103.4,-101.5,-99.3,-98.8,-100.8,-102.2,-103.2,-103.6,-103.7,-103.7,-103.2,-84.9,-84.1,-83.5,-83.3,-83.3,-83.3,-83.3,-83.1,-83,-82.9,-82.7,-82.6,-82.7,-82.7,-82.9,-82.9,-83,-83,-83,-83,-83.1,-83.3,-83.5,-83.8,-84.1,-84.4,-84.6,-84.8,-84.8,-84.6,-84.2,-83.7,-82.9,-81.4,-79.4,-77.4,-73.9,-68.9],
    rim:"M-26,-83.5 L-22,-82.7 L-18,-82.7 L-14,-82.5 L-10,-82.3 L-6,-82 L-2,-82.1 L2,-82.3 L6,-82.4 L10,-82.4 L14,-82.7 L18,-83.2 L22,-83.8 L26,-84.2 L30,-84 L34,-83.1 L38,-80.8",
    d:"M-36.4,-103.5Q-35.3,-103.7 -33.5,-103.7Q-31.8,-103.7 -31,-103.5Q-30.2,-103.3 -29.6,-102.8Q-29.1,-102.3 -29,-101.8Q-28.9,-101.2 -29.5,-100.1Q-30,-98.9 -31.3,-97.6Q-32.5,-96.3 -34.8,-95.1Q-37.2,-93.8 -37.2,-93.4Q-37.3,-93 -34.2,-89.9Q-31,-86.8 -28.8,-85.5Q-26.6,-84.2 -24.3,-83.8Q-22,-83.3 -18.2,-83.3Q-14.5,-83.3 -12.1,-83Q-9.6,-82.7 -6.8,-82.7Q-4,-82.6 -0.8,-82.8Q2.5,-83 6.8,-83Q11.1,-83 17.4,-83.8Q23.7,-84.6 27,-84.6Q30.2,-84.6 31.3,-84.4Q32.5,-84.2 34.3,-83.5Q36.1,-82.9 37.7,-81.7Q39.2,-80.5 41,-78.5Q42.8,-76.4 43.8,-74.6Q44.7,-72.8 45.3,-71.3Q45.8,-69.8 46.6,-65.9Q47.3,-62 47.9,-60.2Q48.6,-58.4 48.6,-57.5Q48.6,-56.5 48.4,-55.7Q48.3,-54.9 48,-54.5Q47.7,-54.1 47.1,-55.1Q46.5,-56.1 46.3,-56.8Q46.1,-57.5 46.2,-59.9Q46.2,-62.3 45.8,-64.5Q45.3,-66.8 44.2,-69.8Q43.1,-72.7 42.8,-73Q42.5,-73.3 42.3,-73Q42.1,-72.7 42.1,-71.3Q42.1,-69.8 41.6,-65.6Q41.2,-61.3 40.7,-52.6Q40.3,-43.9 40.7,-42.1Q41,-40.3 41.9,-37.9Q42.8,-35.4 42.9,-34Q42.9,-32.7 41.8,-27Q40.7,-21.3 39.5,-16.6Q38.3,-11.9 38.2,-10.6Q38.1,-9.3 38.6,-8Q39.1,-6.6 39,-6.3Q38.8,-6 38,-5.8Q37.2,-5.5 36.1,-3.1Q35,-0.7 33.3,-0.4Q31.6,-0.1 30.9,-0.1Q30.2,-0.1 29.8,-0.4Q29.5,-0.7 29.7,-2.2Q29.9,-3.7 31.1,-5.7Q32.2,-7.7 33.2,-10.6Q34.2,-13.6 34.3,-18Q34.4,-22.5 34,-25.5Q33.5,-28.5 33.3,-28.5Q33.1,-28.5 32.9,-28.1Q32.7,-27.7 32,-24.9Q31.3,-22.1 29.6,-16.9Q28,-11.8 27.9,-10.3Q27.8,-8.8 28.1,-8.2Q28.3,-7.5 27.3,-6.4Q26.3,-5.2 25.4,-3.2Q24.6,-1.1 24.1,-0.6Q23.7,-0.1 23.5,-0.1Q23.2,0 21,0Q18.8,0 18.6,-0.3Q18.4,-0.5 18.7,-2.1Q18.9,-3.7 19.7,-4.8Q20.4,-5.9 21.3,-8Q22.2,-10 22.8,-12.2Q23.5,-14.4 23.7,-17.4Q23.9,-20.3 23.8,-23.3Q23.7,-26.2 23.4,-28.3Q23,-30.3 22.5,-31.7Q22,-33.1 20.5,-35Q19.1,-36.9 18,-38Q16.9,-39.1 15.3,-40.1Q13.7,-41 13,-41.8Q12.3,-42.5 12,-42.6Q11.7,-42.7 4.8,-40.4Q-2.1,-38.1 -4.5,-37.7Q-7,-37.2 -7.5,-36.8Q-8,-36.5 -9.1,-34.2Q-10.3,-32 -11.5,-28.9Q-12.8,-25.8 -15.2,-21.2Q-17.6,-16.6 -18.1,-14.7Q-18.7,-12.9 -19.2,-9.7Q-19.8,-6.6 -19.7,-5.1Q-19.6,-3.7 -19.8,-3.4Q-20,-3.2 -20.6,-3Q-21.3,-2.9 -22,-1.7Q-22.8,-0.5 -23.5,-0.3Q-24.3,-0.1 -25.9,-0.3Q-27.6,-0.4 -27.8,-0.8Q-28,-1.2 -28,-2.5Q-28,-3.8 -28.1,-4Q-28.3,-4.1 -28.9,-3.8Q-29.5,-3.4 -30.3,-2.1Q-31,-0.7 -31.4,-0.4Q-31.8,-0.1 -33.9,-0.1Q-35.9,0 -36.3,-0.3Q-36.6,-0.5 -36.6,-2.5Q-36.5,-4.5 -34.4,-7.6Q-32.2,-10.7 -31.6,-13.4Q-30.9,-16.2 -30.7,-19.3Q-30.5,-22.4 -30.7,-23.4Q-31,-24.4 -31,-25.2Q-31,-26.1 -30.1,-29.4Q-29.2,-32.7 -29.1,-35.9Q-28.9,-39.1 -29.6,-42.3Q-30.2,-45.5 -31.7,-47.5Q-33.2,-49.5 -33.8,-50.8Q-34.4,-52 -35.7,-56.2Q-37,-60.5 -39.2,-63.1Q-41.3,-65.7 -42.7,-66.7Q-44,-67.8 -45.3,-68.1Q-46.5,-68.5 -51.1,-68.5Q-55.7,-68.6 -57.1,-68.2Q-58.4,-67.8 -62.2,-66.2Q-66,-64.6 -67.1,-64.4Q-68.2,-64.2 -69.4,-64.3Q-70.7,-64.3 -71.6,-65Q-72.6,-65.6 -73.2,-65.6Q-73.8,-65.7 -74.4,-66.3Q-75,-66.8 -75.7,-68.4Q-76.4,-70 -76.5,-71.3Q-76.6,-72.6 -76,-73.7Q-75.5,-74.9 -73.4,-78.1Q-71.3,-81.2 -69.2,-86.3Q-67.1,-91.4 -65.9,-93.2Q-64.6,-94.9 -63.5,-96Q-62.4,-97.1 -60.8,-98Q-59.1,-98.9 -56.7,-99.5Q-54.2,-100.1 -53.4,-101.3Q-52.5,-102.5 -51.7,-102.9Q-50.8,-103.3 -50.3,-103.4Q-49.8,-103.4 -49.3,-103.2Q-48.8,-103 -47.9,-101.3Q-46.9,-99.6 -45.8,-99.2Q-44.7,-98.8 -44.2,-98.8Q-43.8,-98.8 -42.7,-99.9Q-41.7,-101.1 -41,-101.7Q-40.2,-102.2 -38.9,-102.8Q-37.6,-103.3 -36.4,-103.5ZM-23,-22.4Q-23.2,-22.5 -23.4,-22.4Q-23.6,-22.2 -24.6,-19.9Q-25.7,-17.6 -26.6,-14.7Q-27.6,-11.9 -28,-10.1Q-28.4,-8.2 -28.4,-7.2Q-28.4,-6.2 -28.1,-6Q-27.8,-5.8 -27.5,-5.9Q-27.2,-6 -26.3,-7.3Q-25.5,-8.5 -24.6,-10.6Q-23.7,-12.8 -23.2,-15.8Q-22.6,-18.8 -22.6,-20.3Q-22.6,-21.8 -22.7,-22.1Q-22.8,-22.4 -23,-22.4Z"},
  prime: {neck:[-44,-60], x0:-78.9, x1:46.3, top:108.1, bx0:-78, back:[-63.4,-67.1,-70.9,-77.7,-82,-98.5,-103.7,-107.7,-90.5,-92.7,-97.2,-102.4,-108.1,-85.5,-84.5,-83.5,-83.1,-82.9,-83.4,-85.3,-87.6,-89.7,-91.4,-92.7,-93.4,-93.9,-94.3,-94,-93.8,-92.8,-91.3,-81,-80.7,-80.7,-80.8,-81,-81.2,-81.4,-81.4,-81.5,-81.5,-81.8,-82.2,-82.6,-83.1,-83.5,-84.1,-84.6,-85,-85.3,-85.3,-84.9,-84.5,-84,-83.1,-82.2,-81.2,-80,-77.7,-75.8,-73.1,-69.2],
    rim:"M-48,-82.9 L-44,-82.3 L-40,-84.7 L-36,-89.1 L-32,-92.1 L-28,-93.3 L-24,-93.4 L-20,-92.2 L-16,-80.4 L-12,-80.1 L-8,-80.4 L-4,-80.8 L0,-80.9 L4,-81.2 L8,-82 L12,-82.9 L16,-84 L20,-84.7 L24,-84.3 L28,-83.4 L32,-81.6 L36,-79.4 L40,-75.2",
    d:"M-65.1,-105.2Q-63.6,-108.2 -63.4,-108.1Q-63.2,-108.1 -63.2,-107.3Q-63.2,-106.4 -63.9,-103.8Q-64.5,-101.1 -64.7,-98.9Q-65,-96.8 -64.9,-95.1Q-64.9,-93.5 -64.5,-92.2Q-64.1,-90.9 -63.7,-90.7Q-63.4,-90.5 -62.4,-90.4Q-61.5,-90.4 -61.1,-90.5Q-60.8,-90.6 -58.5,-95.9Q-56.3,-101.3 -55.3,-104.5Q-54.2,-107.7 -54,-107.9Q-53.7,-108.2 -53.5,-107.8Q-53.3,-107.4 -53.4,-105.4Q-53.4,-103.4 -54.7,-96.3Q-56,-89.1 -55.8,-88.7Q-55.6,-88.3 -54.4,-87.2Q-53.2,-86.1 -50.2,-84.7Q-47.3,-83.3 -45.9,-83.1Q-44.6,-82.9 -43.8,-82.9Q-43.1,-82.9 -42.5,-83.1Q-42,-83.3 -41.3,-83.7Q-40.6,-84.2 -38.6,-86.7Q-36.5,-89.3 -34.5,-90.9Q-32.4,-92.5 -29.5,-93.4Q-26.6,-94.3 -25.7,-94.3Q-24.8,-94.3 -23.1,-94Q-21.4,-93.6 -20.1,-92.9Q-18.8,-92.3 -18.2,-91.6Q-17.6,-90.9 -17.3,-90Q-17,-89.1 -17,-88.5Q-17,-87.9 -17.6,-85.4Q-18.1,-82.9 -17.8,-82.2Q-17.4,-81.5 -16.8,-81.2Q-16.1,-81 -13.3,-80.8Q-10.5,-80.7 -7.5,-81Q-4.5,-81.4 -0.7,-81.4Q3.1,-81.5 10.2,-83.3Q17.3,-85 19.8,-85.2Q22.4,-85.3 24.4,-84.9Q26.4,-84.5 28.1,-83.9Q29.8,-83.3 32.4,-82.1Q34.9,-81 35.8,-80.1Q36.8,-79.3 37,-78.9Q37.2,-78.5 39.3,-76.3Q41.4,-74.1 42.3,-72.6Q43.2,-71.1 44.1,-69.1Q45,-67.1 45.1,-66Q45.2,-64.9 45.2,-63Q45.1,-61.2 44.8,-59Q44.6,-56.8 44.2,-55.7Q43.9,-54.7 43.9,-52.7Q43.9,-50.8 44.1,-45Q44.3,-39.3 44.6,-38.3Q45,-37.3 45.5,-34.1Q46.1,-30.9 46.2,-25.2Q46.3,-19.5 45.9,-17.4Q45.4,-15.4 44.8,-14.7Q44.3,-14 44.3,-12.2Q44.3,-10.4 44.6,-8.9Q45,-7.4 44.2,-6.8Q43.3,-6.3 43.1,-4.6Q42.8,-3 42.3,-2.5Q41.8,-2 40.3,-1.3Q38.8,-0.5 38.2,-0.4Q37.6,-0.3 36,-0.3Q34.3,-0.4 34.1,-0.7Q33.8,-1 33.8,-1.4Q33.8,-1.8 35.5,-4Q37.2,-6.1 37.6,-7Q38,-7.8 38.2,-8.7Q38.3,-9.5 38.3,-12.2Q38.3,-14.9 37.9,-18.4Q37.5,-21.9 36.9,-24.1Q36.3,-26.3 36,-26.7Q35.7,-27.1 35.4,-27.1Q35.2,-27.1 34.6,-23Q34.1,-18.8 34.1,-15.3Q34.1,-11.9 34.4,-9.4Q34.8,-7 34.1,-6.6Q33.4,-6.3 33.1,-4.2Q32.7,-2.2 31.6,-1.4Q30.5,-0.5 28.2,-0.4Q25.9,-0.3 24.6,-1Q23.3,-1.6 23.4,-2.2Q23.4,-2.7 24.5,-4Q25.6,-5.2 26.3,-6.3Q27,-7.4 27.3,-8.5Q27.5,-9.7 27.5,-12.5Q27.4,-15.4 26.6,-19.1Q25.9,-22.9 25.3,-24.6Q24.7,-26.3 23.9,-27.6Q23,-28.9 18.1,-34.3Q13.2,-39.7 12.6,-39.7Q12,-39.8 10.5,-38.9Q9,-38 7.6,-36.7Q6.1,-35.4 5.4,-35.1Q4.6,-34.8 3.5,-34.8Q2.3,-34.8 -0.1,-35.3Q-2.5,-35.8 -5.7,-35.8Q-8.9,-35.7 -13,-35.2Q-17.2,-34.8 -17.5,-34.1Q-17.9,-33.4 -18.5,-30.9Q-19.2,-28.3 -19.7,-25.1Q-20.2,-21.8 -20.9,-20.1Q-21.5,-18.4 -22.4,-15.3Q-23.2,-12.1 -23.3,-11.1Q-23.4,-10.1 -23.3,-8.9Q-23.2,-7.8 -23.2,-5.6Q-23.3,-3.4 -23.5,-3.2Q-23.7,-3 -24.5,-2.8Q-25.3,-2.6 -26.8,-1.3Q-28.2,0 -31.1,-0.1Q-34.1,-0.1 -34.4,-0.5Q-34.8,-0.8 -34.4,-1.4Q-34.1,-1.9 -34.1,-2.2Q-34.2,-2.6 -34.8,-2.5Q-35.3,-2.3 -36.7,-1.2Q-38.2,0 -40.3,0Q-42.5,0 -43.5,-0.2Q-44.6,-0.4 -45,-0.7Q-45.4,-1 -45.2,-1.4Q-45.1,-1.9 -44.2,-2.7Q-43.3,-3.5 -41.8,-5.5Q-40.3,-7.5 -39.5,-9.4Q-38.7,-11.3 -38.3,-13.4Q-37.9,-15.4 -38,-19.4Q-38,-23.3 -37.8,-25.8Q-37.5,-28.3 -37.5,-29.7Q-37.6,-31.1 -38,-32.8Q-38.3,-34.6 -39.3,-37.7Q-40.3,-40.8 -41.8,-43.1Q-43.3,-45.4 -46.7,-49Q-50.2,-52.6 -52.3,-53.6Q-54.4,-54.7 -56.2,-56.4Q-58.1,-58.2 -59.8,-59.2Q-61.6,-60.2 -62.1,-60.4Q-62.6,-60.5 -63.4,-60.4Q-64.3,-60.4 -67.9,-58.2Q-71.4,-56 -72.2,-55.7Q-73.1,-55.5 -73.6,-55.5Q-74.1,-55.6 -74.6,-55.9Q-75,-56.3 -76.2,-56.5Q-77.4,-56.7 -77.9,-57.1Q-78.4,-57.5 -78.6,-58.2Q-78.9,-58.9 -78.9,-60Q-78.9,-61.2 -78.7,-61.8Q-78.5,-62.4 -76.3,-66.3Q-74.1,-70.2 -73.5,-72Q-72.8,-73.7 -72.4,-75.6Q-72.1,-77.5 -70,-81.8Q-67.9,-86.1 -67.9,-86.7Q-67.9,-87.2 -68.3,-88.3Q-68.8,-89.4 -69,-90.4Q-69.1,-91.4 -68.9,-93.7Q-68.7,-95.9 -67.7,-99.1Q-66.6,-102.2 -65.1,-105.2ZM-28.1,-33.1Q-28.3,-33.3 -28.6,-33Q-28.9,-32.7 -29.2,-31.6Q-29.6,-30.5 -30.1,-26.4Q-30.5,-22.4 -31.4,-19.4Q-32.3,-16.4 -32.8,-13.6Q-33.4,-10.8 -33.3,-7.6Q-33.1,-4.5 -33.1,-4.3Q-33,-4.1 -32.7,-4.1Q-32.4,-4.1 -31,-6.1Q-29.6,-8 -28.8,-10.8Q-28.1,-13.5 -27.8,-21.9Q-27.5,-30.4 -27.7,-31.7Q-27.9,-33 -28.1,-33.1Z"},
  primewalk: {neck:[-44,-58], x0:-76.6, x1:46.3, top:105.1, bx0:-76, back:[-58.6,-63.2,-68.6,-76.6,-95.7,-101.3,-105.1,-87.6,-87.9,-92.4,-97.7,-104.3,-83,-81.9,-81,-80.3,-80.1,-80.8,-82.2,-84.2,-86.1,-87.9,-89.1,-89.8,-90.4,-90.9,-90.9,-90.6,-90.1,-88.7,-78,-77.8,-77.8,-78,-78.1,-78.4,-78.5,-78.5,-78.5,-78.5,-78.8,-79.2,-79.7,-80.1,-80.7,-81.1,-81.6,-82,-82.5,-82.5,-82.3,-81.9,-81.4,-80.5,-79.7,-78.9,-78.1,-76.7,-74.6,-71.1,-67.7],
    rim:"M-46,-79.7 L-42,-80.2 L-38,-83.6 L-34,-87.3 L-30,-89.2 L-26,-90.3 L-22,-90 L-18,-88.1 L-14,-77.2 L-10,-77.4 L-6,-77.8 L-2,-77.9 L2,-77.9 L6,-78.6 L10,-79.5 L14,-80.5 L18,-81.4 L22,-81.9 L26,-81.3 L30,-79.9 L34,-78.3 L38,-76.1",
    d:"M-55.3,-99.7Q-53.4,-105.4 -53.2,-104.9Q-52.9,-104.5 -52.9,-102.5Q-52.9,-100.4 -54,-93.2Q-55.1,-86 -53.6,-84.5Q-52.1,-83 -49.3,-81.6Q-46.6,-80.3 -45,-80.2Q-43.3,-80.1 -42,-80.8Q-40.6,-81.4 -38.7,-83.5Q-36.8,-85.6 -36.1,-86Q-35.4,-86.4 -34.3,-87.4Q-33.3,-88.5 -32.4,-88.9Q-31.5,-89.4 -29.2,-90.1Q-26.8,-90.8 -25.4,-90.9Q-24,-91 -21.7,-90.5Q-19.5,-90 -18.9,-89.6Q-18.4,-89.3 -17.6,-88.3Q-16.8,-87.4 -16.6,-86.7Q-16.4,-86 -16.4,-85Q-16.4,-84.1 -17.3,-82Q-18.3,-79.9 -18.3,-79.4Q-18.3,-78.9 -17.9,-78.6Q-17.6,-78.2 -16.6,-78Q-15.5,-77.8 -13.1,-77.8Q-10.6,-77.8 -7.6,-78.2Q-4.5,-78.5 -1.1,-78.5Q2.3,-78.5 5.5,-79.1Q8.7,-79.7 13.4,-81Q18.1,-82.2 20.6,-82.3Q23.2,-82.5 26,-81.8Q28.9,-81.1 32.5,-79.6Q36.1,-78.1 37.1,-77.5Q38,-76.9 39.1,-75.6Q40.2,-74.4 43.3,-69.2Q46.3,-63.9 45.7,-51.2Q45.1,-38.6 45.7,-33.8Q46.2,-29 46.1,-25.1Q45.9,-21.1 45.7,-19.4Q45.5,-17.6 45.1,-16.2Q44.7,-14.7 44.4,-14Q44,-13.4 43.4,-12.8Q42.8,-12.3 43.3,-10Q43.9,-7.8 43.2,-7.2Q42.5,-6.7 42.3,-4.8Q42.1,-2.9 41.3,-2Q40.5,-1.2 39.3,-0.9Q38,-0.5 36.5,-0.5Q34.9,-0.5 33.7,-1.2Q32.6,-1.8 32.7,-2.5Q32.8,-3.1 33.9,-4.4Q35,-5.7 35.6,-6.9Q36.3,-8 36.3,-10.2Q36.3,-12.3 35.7,-14.8Q35.2,-17.3 34.3,-19.7Q33.5,-22.1 32.6,-23.9Q31.8,-25.6 30.7,-26.7Q29.7,-27.8 29.4,-27.8Q29.2,-27.8 29.2,-27.3Q29.2,-26.8 29.5,-26Q29.8,-25.2 29.8,-24.7Q29.8,-24.1 27.1,-21.1Q24.3,-18 22.7,-15.8Q21.1,-13.6 19.7,-11.3Q18.3,-9 17.9,-7.8Q17.6,-6.7 16.8,-6.3Q15.9,-5.9 15.9,-4.8Q15.8,-3.8 15.4,-3.1Q15,-2.5 13.6,-1.6Q12.1,-0.8 11.3,-0.6Q10.5,-0.4 9.2,-0.3Q7.9,-0.3 7.5,-0.4Q7.1,-0.5 6.9,-0.8Q6.7,-1.1 6.8,-1.6Q7,-2.2 8.1,-3.6Q9.3,-5 10.5,-7.6Q11.7,-10.2 12.3,-11.1Q12.9,-12 14.4,-14.1Q15.8,-16.2 17.2,-19.2Q18.7,-22.2 19.1,-23.7Q19.6,-25.2 19.5,-26.4Q19.4,-27.7 18.1,-30.3Q16.8,-33 15.8,-35.4Q14.9,-37.9 14.5,-38Q14.2,-38 13.6,-37.5Q12.9,-36.9 10.7,-35.9Q8.4,-34.9 7.4,-34Q6.3,-33.1 5.9,-32.5Q5.6,-31.9 5.2,-31.8Q4.9,-31.6 3.7,-31.7Q2.5,-31.8 0.6,-32.2Q-1.2,-32.7 -2.6,-32.8Q-4,-33 -8.3,-32.6Q-12.7,-32.3 -16.5,-32.4Q-20.3,-32.4 -21.2,-32Q-22.1,-31.5 -25.1,-29Q-28.1,-26.6 -28.4,-24.3Q-28.8,-21.9 -29.9,-17.8Q-31.1,-13.6 -30.8,-12.7Q-30.5,-11.9 -30.7,-11.4Q-30.9,-11 -30.9,-9.7Q-30.8,-8.4 -31.1,-7.6Q-31.3,-6.7 -31.4,-4.8Q-31.5,-3 -32.4,-2.7Q-33.4,-2.5 -35,-1.2Q-36.5,0 -39,-0.1Q-41.6,-0.1 -42.6,-0.5Q-43.6,-1 -43.5,-1.4Q-43.3,-1.9 -42.6,-2.6Q-41.8,-3.3 -40.5,-5Q-39.1,-6.7 -38.4,-8.1Q-37.6,-9.5 -37.6,-12.2Q-37.6,-14.9 -37.3,-16.4Q-36.9,-17.9 -36.5,-18.7Q-36.1,-19.6 -36.1,-21.8Q-36.1,-24 -35.8,-25.8Q-35.6,-27.5 -35.6,-29.6Q-35.7,-31.6 -36.2,-33.5Q-36.7,-35.4 -39,-37.3Q-41.4,-39.1 -42.6,-40.9Q-43.7,-42.7 -46.7,-46.3Q-49.7,-49.9 -51.9,-51.1Q-54.1,-52.3 -55.6,-54Q-57.1,-55.7 -58.4,-56.5Q-59.7,-57.2 -60.6,-57.3Q-61.5,-57.4 -61.8,-57.2Q-62.1,-57.1 -65.3,-54.7Q-68.4,-52.2 -69.4,-51.7Q-70.5,-51.2 -71,-51.3Q-71.6,-51.4 -71.9,-51.7Q-72.2,-51.9 -73.5,-52.1Q-74.8,-52.2 -75.5,-52.8Q-76.2,-53.4 -76.4,-54.1Q-76.6,-54.8 -76.6,-55.9Q-76.6,-57 -76.4,-57.7Q-76.2,-58.3 -74.5,-61.9Q-72.8,-65.6 -72.2,-67.3Q-71.7,-69 -71.5,-71.2Q-71.3,-73.5 -70.9,-74.2Q-70.5,-75 -69.7,-77.4Q-69,-79.9 -68.1,-81.6Q-67.3,-83.3 -67.3,-83.6Q-67.3,-84 -68,-85.5Q-68.7,-87.1 -68.8,-89.4Q-68.8,-91.7 -68.4,-93.7Q-68,-95.7 -66.8,-98.9Q-65.6,-102.2 -64.9,-103.6Q-64.2,-104.9 -63.9,-105Q-63.5,-105.1 -63.5,-104.3Q-63.5,-103.4 -64.2,-99.6Q-64.9,-95.8 -64.9,-93.6Q-64.9,-91.3 -64.6,-90.2Q-64.3,-89 -63.9,-88.3Q-63.4,-87.6 -61.8,-87.6Q-60.2,-87.5 -59.8,-88.1Q-59.4,-88.7 -58.3,-91.4Q-57.2,-94 -55.3,-99.7ZM43.8,-51.1Q43.6,-51.4 42,-48.7Q40.3,-46.1 38.4,-44.4Q36.5,-42.7 36.5,-41.2Q36.4,-39.8 37.1,-37.9Q37.8,-36 38.4,-35Q39,-33.9 39.9,-32.8Q40.9,-31.6 41.2,-31.6Q41.6,-31.6 42.2,-34Q42.9,-36.4 43.3,-37Q43.6,-37.6 43.8,-40.8Q44,-43.9 44,-47.4Q44,-50.8 43.8,-51.1Z"},
};
const COW_PICK = ["graze", "up", "low"];
const cowPose = i=> COW_PICK[i % COW_PICK.length];
/* 12/8: the tiers with their own animal: the standing shape in every slot, and the walk-off shape */
const TIER_SHAPE = {calf:{stand:"calf", walk:"calf"}, prime:{stand:"prime", walk:"primewalk"}};
const tierPose = (tier, i)=> TIER_SHAPE[tier] ? TIER_SHAPE[tier].stand : cowPose(i);
const tierWalk = tier=> TIER_SHAPE[tier] ? TIER_SHAPE[tier].walk : "walk";
/* the top of a pose's back at local x (units, negative = up), read off back[] */
function backAt(pose, x){
  const P = COW_POSES[pose] || COW_POSES.up, b = P.back, t = (x - P.bx0) / 2, i = Math.floor(t);
  if(i < 0) return b[0];
  if(i >= b.length - 1) return b[b.length - 1];
  return b[i] + (b[i + 1] - b[i]) * (t - i);
}
const cowShape = pose=> `<path d="${COW_POSES[pose].d}"/><path class="wst-rim" d="${COW_POSES[pose].rim}"/>`;
const RIG =
  '<g class="wst-bob">' +
    '<g class="wst-wing wst-wing-l"><path d="' + WING_L + '"/></g>' +
    '<g class="wst-wing wst-wing-r"><path d="' + WING_R + '"/></g>' +
    '<ellipse class="wst-body" cx="0" cy="0" rx="8" ry="12"/>' +
    '<circle class="wst-body wst-head" cx="0" cy="-13" r="6.6"/>' +
    '<path class="wst-ear" d="' + EAR_L + '"/>' +
    '<path class="wst-ear" d="' + EAR_R + '"/>' +
    '<circle class="wst-eye" cx="-2.4" cy="-14" r=".95"/><circle class="wst-eye" cx="2.4" cy="-14" r=".95"/>' +
    /* P38: the real bat (shown once the sheets are in; the drawn parts above then hide) */
    '<g class="wst-spr"><svg class="wst-cell wst-cell-rim" preserveAspectRatio="none"><image/></svg>' +
    '<svg class="wst-cell wst-cell-bat" preserveAspectRatio="none"><image/></svg></g>' +
  '</g>';
/* the three cow tiers. COW_K x the prototype's tier scale keeps the herd's spacing (five primes
   140 apart only touch at the nose). Every landmark is read off the drawing: perch = the bat on
   the back, neck = the bite, the halo under the hooves, the tag above the back. REVAMP 2026-12:
   perch and neck here are the old drawn cow's (still exported); mount() reads both off each cow's
   own pose (COW_POSES). The halo and the hit area keep their sizes. */
const COW_K = 0.78;
function cowSlot(x, y, s, tag){
  const k = s * COW_K;
  return {x, y, s:k, halo:{rx:Math.round(88*k + 6), ry:Math.round(9 + 6*k)}, tagY:Math.round(-86*k - 16),
    perch:{x:Math.round(x - 6*k), y:Math.round(y - 83*k - 15)}, neck:{x:Math.round(x - 62*k), y:Math.round(y - 46*k)}, tag};
}
const COW_SLOTS = {
  calf:  cowSlot(370, 462, 0.62, "small · quick meal"),
  steer: cowSlot(545, 468, 0.85, "medium · good blood"),
  prime: cowSlot(760, 474, 1.08, "large"),
};
const DEFAULT_COWS = [{id:"a", tier:"calf"}, {id:"b", tier:"steer"}, {id:"c", tier:"prime"}];
const FAR_SHIFT = 70;                 // far valley: the herd sits further right
const SNAG_PERCH = {x:215.25, y:388};   // where the player bat hangs at dusk (under the island tree's right canopy; the perch + its dx)
/* P5 roost silhouettes. REVAMP 2026-12: three real trees (TREES above): the hollow = the island tree
   with the hole in its trunk, the valley outpost = the bare dead tree, the mango hollow = the broad
   jacaranda. The culvert and the barn keep their straight-edged cuts with an opening the bat hangs in
   front of. Each tree's perch hangs the bat by its feet from the lower edge of its canopy (on the dead
   tree, from the long right branch), with its body against open sky, not against the leaves:
   revamp12/stage/find_perch2.py scored every anchor by the ink just above the feet (the grip) and the
   ink under the bat's own shape (the hang sprite, 52 x 40.5 units, the anchor 22.4 below its top). pick = the tree's
   scale on the roost pick, where a slot is 240 units wide; dx = the shift of the home roost alone on the stage; top and w = the silhouette's top y and
   width (the circling bat stays over them). The main shape keeps class wst-snag (run-p5
   checks for it). */
const HOLE = STAGE_PAINT ? STAGE_PAINT.hole : "#22375a";   // STAGE B: the openings in the culvert and the barn
const HANG_TOP = SPR.poses.sil_hang.ay * SPR_SCALE.hang;   // the hang sprite's top (the feet) above its anchor, 22.4
/* the roost pick on a phone scales the row down (k to .42): the player bat scales with it, but not below this,
   so it stays readable on a small screen (chosen from phone pictures) */
const ROOST_BAT_MIN = .5;
const ROOSTS = {
  snag:    { perch:{x:185.25, y:388}, dx:30, pick:.8, top:234, w:291.5,   // image (211, 154) from its top left (-25.75, 234)
             svg:`${treeSvg("island")}${SNAG_HOLE}` },
  outpost: { perch:{x:152.5, y:422}, dx:0, top:256, w:131,   // image (98, 166) from (54.5, 256)
             svg:treeSvg("outpost") },
  mango:   { perch:{x:213.75, y:418}, dx:30, pick:.85, top:234, w:260.5,   // image (224, 184) from (-10.25, 234)
             svg:treeSvg("mango") },
  culvert: { perch:{x:128, y:428}, top:380, w:140,
             svg:`<rect class="wst-snag" x="40" y="380" width="28" height="90"/>` +
                 `<rect fill="${HOLE}" x="68" y="411" width="104" height="35"/>` +
                 `<rect class="wst-sil" x="68" y="402" width="110" height="9"/><rect class="wst-sil" x="68" y="446" width="110" height="9"/>` +
                 `<rect class="wst-sil" x="172" y="396" width="8" height="20"/><rect class="wst-sil" x="172" y="440" width="8" height="20"/>` +
                 `<rect class="wst-sil" x="40" y="466" width="140" height="6"/>` },
  barn:    { perch:{x:111, y:414}, top:326, w:166,
             svg:`<rect class="wst-snag" x="36" y="384" width="150" height="86"/>` +
                 `<polygon class="wst-sil" points="28,384 111,326 194,384"/>` +
                 `<rect fill="${HOLE}" x="86" y="392" width="50" height="44"/>` +
                 `<rect fill="${HOLE}" x="150" y="430" width="26" height="40"/>` },
};
const RIVAL_OFFSET = {x:16, y:22};    // prototype: rival at (772,412) on the prime cow's perch (756,390)
/* P4 board geometry. HOVER: where the player waits beside a cow after approach(), relative
   to the neck (the wound side) and the perch height. HERD_PAD: half-width kept clear around
   the outer slots when a phone's visible band is narrower than the dealt herd. HIT_PX: the
   minimum tap target in css px (the invisible hit ellipse grows; silhouettes never change).
   SHUFFLE: the tolerated-join side-step (26 units in three bobs, bible #10). */
const HOVER = {dx:-58, dy:-34};
const HERD_PAD = 90;
const HIT_PX = 48;
const SHUFFLE = [[9,-5],[9,0],[18,-5],[18,0],[26,-5],[26,0]];

/* phase tints (canvas): night is the reference and paints nothing */
const TINT = {
  dusk:  {top:[168,104,62,.10], lift:0},
  night: {top:[168,104,62,0],   lift:0},
  dawn:  {top:[196,140,88,.12], lift:.06},
};
/* STAGE B: the dusk and dawn tints in the inks */
if(STAGE_PAINT){ TINT.dusk.top = STAGE_PAINT.tint.dusk; TINT.night.top = STAGE_PAINT.tint.dusk.slice(0, 3).concat([0]); TINT.dawn.top = STAGE_PAINT.tint.dawn; }

/* meet / slice follows the SAME media query as the CSS height rule (.wyd-stage at
   max-width:600px in wyd.css), so the JS framing and the CSS height never disagree */
const NARROW_MQ = matchMedia("(max-width:600px)");
let uid = 0;
/* ?debug=stage: window.__wstFrames counts canvas frames (headless tests); off in production */
const DEBUG = typeof location !== "undefined" && /[?&]debug=stage(?:&|$)/.test(location.search);
if(DEBUG) window.__wstFrames = 0;

function mount(host, opts){
  opts = opts || {};
  const u = ++uid;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const moon = opts.moon || "bright";
  const storm = !!opts.storm;
  const far = !!opts.far;
  const cowsIn = opts.cows || DEFAULT_COWS;
  const slots = Array.isArray(opts.slots) ? opts.slots : null;
  const shift = far ? FAR_SHIFT : 0;
  const roostKey = ROOSTS[opts.roost] ? opts.roost : "snag";
  /* REVAMP 2026-12: the home roost alone on the stage shifts by its dx (the two wide trees by 30, so their
     canopies stay inside the title's phone frame, which shows x -5 to 965); the perch moves with it */
  const RO = ROOSTS[roostKey], RDX = RO.dx || 0, PERCH = {x: RO.perch.x + RDX, y: RO.perch.y};
  /* P6b roost pick (Bryson 2026-09-03): opts.roosts = [{id, sil, tag}] draws the colony's roosts
     as tappable silhouettes across the stage instead of the single home roost, the way the cow
     board works: hit ellipse, halo ring, tag; choice(on) / onRoost(fn) / selectRoost(id) /
     roostPerch(id). Slots are evenly spaced across the composition; on a phone the whole row
     scales down to fit the visible band (fitRoosts), bases on the ground. opts.at names the
     roost the player bat hangs from at mount. */
  const roostsIn = Array.isArray(opts.roosts) && opts.roosts.length ? opts.roosts : null;
  const RP = {w:240, cx:120, base:470};   // a roost silhouette's footprint in land units, its centre x, its base y
  const roosts = {};
  if(roostsIn){
    const n = roostsIn.length, gap = Math.min(240, (VW - 160)/Math.max(1, n-1)), x0 = VW/2 - gap*(n-1)/2;
    roostsIn.forEach((r, i)=>{
      const sil = ROOSTS[r.sil] ? r.sil : "snag";
      roosts[r.id] = {id:r.id, sil, tag:r.tag || "", want: Math.round(x0 + gap*i), x: Math.round(x0 + gap*i), k:1};
    });
  }
  const cows = {};
  /* slot x comes from opts.slots (PASTURES[...].slots, already absolute) when given, else
     the prototype's per-tier x (+ the far shift, the P3b rule). Perch and neck ride along as
     the prototype's per-cow offsets from that cow's own origin, i.e. already scaled by tier
     (calf −4/−50, steer −4/−68, prime −4/−84 for the perch). `want` keeps the dealt x so a
     phone's herd compression (fitCows) can be recomputed from it on every layout.
     REVAMP 2026-12: the slot's pose (COW_PICK by board index) sets the perch height (the pose's
     back at the perch x, 15 above it, as on the drawn cow), the neck, and rdy, the resident's
     extra drop so it sits on the back at its own x (16 units behind the perch). */
  cowsIn.forEach((c, i)=>{
    const t = COW_SLOTS[c.tier] || COW_SLOTS.steer;
    const x0 = (slots && typeof slots[i] === "number") ? slots[i] : t.x + shift;
    const pose = tierPose(c.tier, i), P = COW_POSES[pose], k = t.s;
    const px = t.perch.x - t.x, back = backAt(pose, px / k);
    /* 12/8: the tag sits above the animal's highest point (the prime cow's horns), never lower than before */
    const tagY = P.top ? Math.min(t.tagY, Math.round(-P.top * k - 8)) : t.tagY;
    cows[c.id] = {id:c.id, tier:c.tier, pose, walk:tierWalk(c.tier), x:x0, want:x0, y:t.y, s:t.s, halo:t.halo, tagY,
      perch:{x:x0 + px, y:Math.round(t.y + back*k - 15)}, neck:{x:x0 + Math.round(P.neck[0]*k), y:Math.round(t.y + P.neck[1]*k)}, tag:t.tag,
      rdy:Math.round((backAt(pose, (px + RIVAL_OFFSET.x) / k) - back) * k),
      occupied:!!c.occupied, occupant:c.occupant || null};
  });

  /* ── DOM ── */
  const root = document.createElement("div");
  root.className = "wyd-stage" + (reduced ? " wst-static" : "") + (STAGE_OPT ? " nf-stage-" + STAGE_OPT : "");   // STAGE B switch
  root.setAttribute("role", "img");
  root.setAttribute("aria-label", "Night over the pasture");
  root.dataset.moon = moon; root.dataset.storm = storm ? "1" : "0"; root.dataset.far = far ? "1" : "0";
  root.dataset.roost = roostKey;
  const par = NARROW_MQ.matches ? "xMidYMax slice" : "xMidYMid meet";
  root.classList.add(NARROW_MQ.matches ? "wst-slice" : "wst-meet");

  const starList = STARS.concat(STARS_FLANK, moon === "dark" ? STARS_DARK : []);
  const stars = starList.map(s=> `<circle class="wst-star wst-tw${s[3]}" cx="${s[0]}" cy="${s[1]}" r="${s[2]}"/>`).join("");
  /* the moon shows its phase: bright = the full disc, dim = the lit half the HUD's "half moon"
     names, dark = no moon (more stars instead). A paper disc, so it casts a small shadow. */
  const moonR = moon === "bright" ? 44 : 40;
  const moonOp = storm ? .35 : 1;
  const haloOp = moon === "dark" ? 0 : (moon === "bright" ? 1 : .5) * moonOp;
  const moonShape = moon === "bright"
    ? `<circle cx="790" cy="120" r="${moonR}"/>`
    : `<path d="M790,${120 - moonR} A${moonR},${moonR} 0 0 1 790,${120 + moonR} A${moonR * .28},${moonR} 0 0 1 790,${120 - moonR} Z"/>`;
  /* STAGE B: the small moon is not drawn; bigMoon below takes its place */
  const moonG = STAGE_OPT === "b" ? "" :
    moon === "dark" ? "" :
    `<g class="wst-moon" opacity="${moonOp}">
      <g transform="translate(3,4)" class="wst-moonshadow">${moonShape}</g>
      <g class="wst-moondisc">${moonShape}</g>
      ${moon === "bright" ? `<circle class="wst-crater" cx="776" cy="108" r="7.5"/><circle class="wst-crater" cx="804" cy="136" r="5"/><circle class="wst-crater" cx="799" cy="104" r="3"/><circle class="wst-crater" cx="782" cy="134" r="2.4"/>`
                           : `<circle class="wst-crater" cx="806" cy="108" r="5"/><circle class="wst-crater" cx="812" cy="134" r="3.4"/>`}
    </g>`;
  /* paper cloud strips, each with its own cast shadow (an offset copy) */
  const cl = (cls, d)=> `<g class="wst-cloud ${cls}"><g class="wst-cloudshadow" transform="translate(3,4)">${d}</g>${d}</g>`;
  const clouds = cl("wst-drift1", CLOUD1) + cl("wst-drift2", CLOUD2) +
    (storm ? cl("wst-cloud-storm wst-drift2", `<g transform="translate(-60,-24) scale(1.15,1)">${CLOUD1}${CLOUD2}</g>`) +
             cl("wst-cloud-storm wst-drift1", `<g transform="translate(220,-60) scale(1.3,1.1)">${CLOUD1}</g>`) : "");
  /* STAGE B moon, v2 (12/10, Bryson: "the moon in that page is too big / unclear that its even a moon"). The 12/10
     big disc behind the herd read as an arch. The moon is now a small disc up in the sky (radius 56 of the 400-unit
     frame, so about 28% of the stage height, never cut by the ground), in the same place on every stage.
     1. Full moon: a cream disc with a soft glow and faint craters. Half moon: the lit part cream, the rest the faint
        lighter ink inside a faint cream ring, a weaker glow. No moon: only the faint dark disc and ring, no glow.
     2. Every phase keeps a faint cream haze along the horizon, so the animals (which carry a thin rim light) still
        read against the ground line without a disc behind them.
     3. Storm: the moon dims (opacity .45) and two ink cloud bands cross it; the rain is cream (canvas).
     The classes stay (wst-bigmoon, wst-bigring, wst-moondisc, wst-haze) so the tests and the CSS still find them. */
  let bigMoon = "", bigHaze = "", bigBands = "";
  if(STAGE_OPT === "b"){
    /* a phone shows only about x 230 to 730 of the frame (slice), and the picked animal's card covers the top right:
       there the moon sits left of center, below the card's band */
    const narrow = NARROW_MQ.matches, cs = Object.values(cows);
    const bx = cs.length ? cs.reduce((a, c)=> a + c.x, 0) / cs.length : (roostsIn ? VW / 2 : PERCH.x);
    const cx = narrow ? Math.round(Math.max(260, Math.min(700, bx - 170))) : 800, cy = roostsIn ? 78 : narrow ? 160 : 108, r = roostsIn ? (narrow ? 42 : 48) : narrow ? 46 : 56;   // a roost row's names sit higher: the moon goes up
    const lit = moon === "bright" ? `<circle cx="${cx}" cy="${cy}" r="${r}"/>`
      : `<path d="M${cx},${cy - r} A${r},${r} 0 0 1 ${cx},${cy + r} A${r * .28},${r} 0 0 1 ${cx},${cy - r} Z"/>`;
    /* moon v3 (12/11, Bryson: "the moon is a little boring now ... slightly more realistic"): the disc is a real
       picture of the near side (moon_lroc.webp: NASA SVS CGI Moon Kit, the LRO color mosaic, public domain; toned to
       cream by revamp_2026-12/stage_b_shots/moon_v3/tools/render_moon.py). Full: the whole picture. Half: the same
       picture behind a soft-edged mask (a blurred terminator), the dark part a faint earthshine copy. No moon: only
       the faint earthshine copy inside the ring. One image, drawn once per stage; nothing per frame. */
    const mImg = op=> `<image href="${STAGE_IMG}moon_lroc.webp${SPR_SRC.v}" x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" opacity="${op}"/>`;
    const glowOp = moon === "bright" ? 1 : moon === "dim" ? .5 : 0;
    const soft = moon === "dim" ? `<defs><filter id="wst-moonsoft-${u}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${(r * .07).toFixed(1)}"/></filter>` +
      `<mask id="wst-moonmask-${u}" maskUnits="userSpaceOnUse" x="${cx - r - 4}" y="${cy - r - 4}" width="${2 * r + 8}" height="${2 * r + 8}"><g filter="url(#wst-moonsoft-${u})">${lit.replace("<path ", '<path style="fill:#fff;stroke:none" ')}</g></mask></defs>` : "";
    bigMoon = `<g class="wst-moon wst-bigmoon" opacity="${storm ? .45 : 1}">` + soft +
      (glowOp ? `<circle class="wst-moonglow" cx="${cx}" cy="${cy}" r="${r * 2.6}" fill="url(#wst-moonglow-${u})" opacity="${glowOp}"/>` : "") +
      `<circle class="wst-bigring" cx="${cx}" cy="${cy}" r="${r}"/>` +
      (moon === "bright" ? "" : `<g class="wst-moonearth">${mImg(moon === "dark" ? .1 : .14)}</g>`) +
      (moon === "dark" ? "" : `<g class="wst-moondisc"${moon === "dim" ? ` mask="url(#wst-moonmask-${u})"` : ""}>${mImg(1)}</g>`) + `</g>`;
    bigHaze = `<rect class="wst-haze" x="-1400" y="182" width="3760" height="160" fill="url(#wst-haze-${u})" opacity="${moon === "dark" ? 1 : moon === "dim" ? .75 : .6}"/>`;
    if(storm) bigBands = cl("wst-cloud-storm wst-drift1", `<path d="${cloud(cx - 150, cy - 18, 300, 1.2)}"/><path d="${cloud(cx - 90, cy + 26, 230, 1)}"/>`);
  }
  const back = document.createElementNS(NS, "svg");
  back.setAttribute("class", "wst-back");
  back.setAttribute("viewBox", `0 0 ${VW} ${VH}`);
  back.setAttribute("preserveAspectRatio", par);
  back.setAttribute("aria-hidden", "true");
  back.innerHTML = `
    <defs>
      <linearGradient id="wst-sky-${u}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${SKY_Y2}">
        <stop offset="0"   stop-color="${STAGE_PAINT ? STAGE_PAINT[storm ? "skyStorm" : "sky"][0] : storm ? "#0c121d" : "#101a2e"}"/>
        <stop offset="${SKY_MID}" stop-color="${STAGE_PAINT ? STAGE_PAINT[storm ? "skyStorm" : "sky"][1] : storm ? "#18243a" : "#22385a"}"/>
        <stop offset="1"   stop-color="${STAGE_PAINT ? STAGE_PAINT[storm ? "skyStorm" : "sky"][2] : storm ? "#2b3c58" : "#4f6f99"}"/>
      </linearGradient>
      <linearGradient id="wst-haze-${u}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="rgba(236,230,214,0)"/>
        <stop offset="1" stop-color="rgba(236,230,214,.3)"/>
      </linearGradient>
      <radialGradient id="wst-moonglow-${u}" cx=".5" cy=".5" r=".5">
        <stop offset="0"  stop-color="rgba(240,235,215,.55)"/>
        <stop offset=".5" stop-color="rgba(240,235,215,.20)"/>
        <stop offset="1"  stop-color="rgba(240,235,215,0)"/>
      </radialGradient>
    </defs>
    <g class="wst-zoom">
    <rect x="-1400" y="-400" width="3760" height="${VH + 800}" fill="url(#wst-sky-${u})"/>
    <g class="wst-pan wst-pan-back">
    <g class="wst-stars">${stars}</g>
    <circle class="wst-halo" cx="790" cy="120" r="150" fill="url(#wst-moonglow-${u})" opacity="${haloOp}"/>
    ${STAGE_OPT === "b" ? `<g class="wst-land" transform="translate(0,${DY})">${planes(storm, [0])}</g>${bigMoon}${bigHaze}` : ""}
    ${moonG}
    ${clouds}${bigBands}
    <g class="wst-land" transform="translate(0,${DY})">
      ${STAGE_OPT === "b" ? planes(storm, [2]) : planes(storm)}
    </g>
    </g>
    </g>`;

  const atmo = document.createElement("canvas");
  atmo.className = "wst-atmo";
  atmo.setAttribute("aria-hidden", "true");

  /* each cow: an invisible hit ellipse (grown on phones, see fitCows), the halo ring, the
     silhouette, the resident group (the prototype #rivalBat rig at the prototype's offset
     from the perch, scale .75, tucked + a crimson bead at the wound; hidden unless the cow
     is occupied), the player's own bead (co-feeding after a tolerated join), the tag and
     the confrontation pulse ring. Occupant identity is NOT written to the DOM: every
     resident looks the same until the engine reveals it. */
  const cowsHtml = Object.values(cows).map(c=>{
    const haloStroke = c.occupied ? "#c6303c" : "#67c09b";
    const pr = 58 * c.s, py = -48 * c.s;
    const rx = c.perch.x - c.x + RIVAL_OFFSET.x, ry = c.perch.y - c.y + RIVAL_OFFSET.y + c.rdy;
    const nx = c.neck.x - c.x, ny = c.neck.y - c.y;
    /* REVAMP 2026-12: the halo and the hit area sit under the middle of the pose (head to tail), same sizes */
    const P = COW_POSES[c.pose], hx = Math.round((P.x0 + P.x1) / 2 * c.s);
    return `<g class="wst-cow${c.occupied ? " wst-occ" : ""}" data-cow="${c.id}" data-tier="${c.tier}" data-pose="${c.pose}" transform="translate(${c.x},${c.y})" aria-hidden="true">
      <ellipse class="wst-hit" cx="${hx}" cy="${(-44*c.s).toFixed(1)}" rx="${c.halo.rx}" ry="${(50*c.s).toFixed(1)}" fill="transparent"/>
      <ellipse class="wst-halo-ring" cx="${hx}" cy="2" rx="${c.halo.rx}" ry="${c.halo.ry}" fill="none" stroke="${haloStroke}" stroke-width="2"/>
      <g class="wst-breathe"><use class="wst-cowshadow" href="#wst-cow-${u}-${c.pose}" transform="translate(3,2) scale(${c.s})"/><use class="wst-cowsil" href="#wst-cow-${u}-${c.pose}" transform="scale(${c.s})"/></g>
      <g class="wst-res${c.occupied ? "" : " wst-hidden"}">
        <g class="wst-bat wst-rival wst-tuck" transform="translate(${rx},${ry}) scale(.75)">${RIG}</g>
        <circle class="wst-bead" cx="${nx}" cy="${ny}" r="4"/>
      </g>
      <circle class="wst-bead wst-bead-you" cx="${nx}" cy="${ny}" r="4"/>
      <text class="wst-tag" x="0" y="${c.tagY}">${tagHtml(c)}</text>
      <circle class="wst-pulse" cx="${hx}" cy="${py.toFixed(1)}" r="${pr.toFixed(1)}"/>
      <foreignObject class="wst-info" x="-198" y="${(c.tagY - 118).toFixed(0)}" width="396" height="104" style="display:none"><div xmlns="http://www.w3.org/1999/xhtml" class="wst-infobox"></div></foreignObject>
    </g>`;
  }).join("");
  const front = document.createElementNS(NS, "svg");
  front.setAttribute("class", "wst-front");
  front.setAttribute("viewBox", `0 0 ${VW} ${VH}`);
  front.setAttribute("preserveAspectRatio", par);
  front.setAttribute("aria-hidden", "true");
  front.innerHTML = `
    <defs>
      ${Object.keys(COW_POSES).map(p=> `<g id="wst-cow-${u}-${p}">${cowShape(p)}</g>`).join("")}
      <radialGradient id="wst-vig-${u}" cx=".5" cy=".45" r=".75">
        <stop offset=".55" stop-color="rgba(2,5,10,0)"/>
        <stop offset="1"  stop-color="rgba(2,5,10,.5)"/>
      </radialGradient>
    </defs>
    <g class="wst-zoom">
    <g class="wst-camera">
    <g class="wst-pan wst-pan-front">
      <g class="wst-land" transform="translate(0,${DY})">
        ${roostsIn ? "" : `<g class="wst-roost" aria-hidden="true"${RDX ? ` transform="translate(${RDX},0)"` : ""}>${RO.svg}</g>`}
        ${Object.values(roosts).map(r=> `<g class="wst-roostpick" data-roost="${r.id}" transform="translate(${r.x - RP.cx},0)" aria-hidden="true">
          <ellipse class="wst-hit" cx="${RP.cx}" cy="380" rx="118" ry="112" fill="transparent"/>
          <ellipse class="wst-halo-ring" cx="${RP.cx}" cy="${RP.base + 2}" rx="112" ry="14" fill="none" stroke="#67c09b" stroke-width="2"/>
          <g class="wst-roostsil"${ROOSTS[r.sil].pick ? ` transform="translate(${RP.cx},${RP.base}) scale(${ROOSTS[r.sil].pick}) translate(${-RP.cx},${-RP.base})"` : ""}>${ROOSTS[r.sil].svg}</g>
          <text class="wst-tag" x="${RP.cx}" y="252">${r.tag}</text>
        </g>`).join("")}
        ${cowsHtml}
        <g class="wst-bloodg" aria-hidden="true">
          <path class="wst-blood" fill="#c6303c" d="${BLOOD}"/>
          <circle class="wst-bloodpulse" cx="0" cy="6" r="18"/>
          <circle class="wst-drip wst-d1" cx="0" cy="12" r="2.2"/>
          <circle class="wst-drip wst-d2" cx="-2" cy="12" r="1.8"/>
          <circle class="wst-drip wst-d3" cx="2" cy="12" r="2"/>
        </g>
        <g class="wst-puff" aria-hidden="true"><circle cx="-10" cy="0" r="3"/><circle cx="4" cy="-6" r="2.5"/><circle cx="12" cy="2" r="3"/></g>
        <g class="wst-move" aria-hidden="true"><g class="wst-bat wst-tuck">${RIG}</g></g>
        <g class="wst-lip" aria-hidden="true">${lip()}</g>
      </g>
    </g>
    </g>
    </g>
    <rect class="wst-vig" x="0" y="0" width="${VW}" height="${VH}" fill="url(#wst-vig-${u})" pointer-events="none" aria-hidden="true"/>`;

  const cap = document.createElement("div");
  cap.className = "wst-cap";
  cap.setAttribute("aria-hidden", "true");   // the root's aria-label carries the same words
  /* P6d: the player's own bars in the stage corner (engine-owned HTML, mirrors the HUD) */
  const you = document.createElement("div");
  you.className = "wst-you"; you.hidden = true; you.setAttribute("aria-hidden", "true");
  /* P38: the effects layer, above the front layer; drawn only while an effect is alive */
  const fx = document.createElement("canvas");
  fx.className = "wst-fx";
  fx.setAttribute("aria-hidden", "true");
  root.appendChild(back); root.appendChild(atmo); root.appendChild(front); root.appendChild(fx); root.appendChild(cap); root.appendChild(you);
  host.appendChild(root);

  /* element handles, looked up once (never per frame) */
  const move = front.querySelector(".wst-move");
  const bat = move.querySelector(".wst-bat");
  const camera = front.querySelector(".wst-camera");
  const zoomF = front.querySelector(".wst-zoom"), zoomB = back.querySelector(".wst-zoom");
  const panFront = front.querySelector(".wst-pan-front");
  const panBack = back.querySelector(".wst-pan-back");
  const bloodG = front.querySelector(".wst-bloodg");
  const puff = front.querySelector(".wst-puff");
  const vig = front.querySelector(".wst-vig");
  const cowEls = {}, resEls = {}, rivalEls = {}, roostEls = {};
  front.querySelectorAll(".wst-cow").forEach(el=>{
    cowEls[el.dataset.cow] = el;
    resEls[el.dataset.cow] = el.querySelector(".wst-res");
    rivalEls[el.dataset.cow] = el.querySelector(".wst-res .wst-bat");
  });
  front.querySelectorAll(".wst-roostpick").forEach(el=>{ roostEls[el.dataset.roost] = el; });
  /* where the player bat hangs at a picked roost (land units), following the roost's scale.
     REVAMP 2026-12: the tree's own pick scale first (about the slot's base centre), then the row's
     phone scale k. The row's transform maps a local x to r.x + (x - RP.cx) k; the old formula
     (r.x - RP.cx + x k) put the bat 120 (1 - k) units left of its branch on a phone. */
  function roostPerch(id){
    const r = roosts[id]; if(!r) return {x: PERCH.x, y: PERCH.y};
    const R = ROOSTS[r.sil], ps = R.pick || 1;
    /* a tree scales, the bat does not: scale the branch point (HANG_TOP above the anchor), then hang the
       bat's full drop below it, so its feet stay on the branch at any row scale */
    const top = R.dx !== undefined ? HANG_TOP : 0;
    const lx = RP.cx + (R.perch.x - RP.cx) * ps, ly = RP.base + (R.perch.y - top - RP.base) * ps;
    return {x: r.x + (lx - RP.cx) * r.k, y: RP.base + (ly - RP.base) * r.k + top};
  }
  /* REVAMP 2026-12: the engine circles the bat at 90 units over each roost's perch (P18). The trees hang
     the bat low, under the canopy, so that point fell inside the leaves: keep a hover point 26 units
     clear of the top of any roost silhouette it is over (half its slot width either side), and
     36 units over that slot's name (its baseline at y 252), so the wings never cover the words */
  function skyOver(x, y){
    Object.values(roosts).forEach(r=>{
      const R = ROOSTS[r.sil], ps = R.pick || 1, hw = (R.w || 120) * ps * r.k / 2;
      if(Math.abs(x - r.x) < hw) y = Math.min(y, RP.base - (RP.base - R.top) * ps * r.k - 26, RP.base - (RP.base - 252) * r.k - 36);
    });
    return y;
  }

  /* ── state ── */
  let dead = false, raf = 0, paused = !!document.hidden, resizeRaf = 0;
  /* pending beat timers: {fn, due, left, h}; hidden tab = cleared and the remaining ms
     remembered, visible = re-armed (so a flight never lands unseen); destroy drops all */
  const timers = new Set();
  const listeners = [];
  let pose = "tuck";
  const AT = roostsIn && roosts[opts.at] ? roostPerch(opts.at) : PERCH;
  let batX = AT.x, batY = AT.y;
  let cowHandler = null, choiceOn = false, nearCow = null;   // nearCow: the cow last approached / perched
  let roostHandler = null, nearRoost = (roostsIn && roosts[opts.at]) ? opts.at : null;   // the roost the player bat hangs at
  let phase = opts.phase || "dusk";
  let tintFrom = TINT[phase], tintTo = TINT[phase], tintT0 = 0;
  const TINT_MS = 4000;
  let frames = 0;
  /* camera: lookX is the wanted centre (stage x); pan* mirror the CSS transition for the
     canvas (fog / fireflies pan with the front layer) */
  let lookX = VW/2, panFrom = 0, panTo = 0, panT0 = 0, panMs = 0;

  const arm = e=>{ e.h = setTimeout(()=>{ timers.delete(e); if(!dead) e.fn(); }, Math.max(0, e.due - Date.now())); };
  const later = (ms, fn)=>{ const e = {fn, due:Date.now()+ms, left:ms, h:0}; timers.add(e); if(!paused) arm(e); return e; };
  /* a destroyed stage clears its timers, so a pending sleep never resolves: the caller's
     async chain simply stops (every method is also a no-op once dead) */
  const sleep = ms=> new Promise(r=>{ if(dead || reduced){ r(); return; } later(ms, r); });
  const on = (target, type, fn)=>{ target.addEventListener(type, fn); listeners.push([target, type, fn]); };

  /* move the player rig: sequential moves each transition (prototype batTo) */
  function setMove(x, y, ms, ease){
    batX = x; batY = y;
    if(reduced || !ms){ move.style.transition = "none"; }
    else { move.style.transition = "transform " + ms + "ms " + (ease || EASE.act); }
    void move.getBoundingClientRect();   // force a frame so successive moves each transition
    move.style.transform = "translate(" + x + "px," + y + "px)";
  }
  setMove(AT.x, AT.y, 0);
  /* move a cow's resident group (the side-step of a tolerated join, the departure) */
  function setRes(id, x, y, ms, ease){
    const r = resEls[id]; if(!r) return;
    r.style.transition = (reduced || !ms) ? "none" : "transform " + ms + "ms " + (ease || EASE.act);
    void r.getBoundingClientRect();
    r.style.transform = "translate(" + x + "px," + y + "px)";
  }
  /* the resident rig's pose: "" = un-tucked (wings at rest, bobbing), tuck, flare, flap */
  function setRival(id, state){
    const r = rivalEls[id]; if(!r) return;
    ["wst-tuck", "wst-flare", "wst-flap"].forEach(k=> r.classList.remove(k));
    if(state) r.classList.add("wst-" + state);
    if(reduced) syncSprites(performance.now());   // no loop under reduced motion: the real bat follows here
  }
  function syncTag(id){
    const c = cows[id], el = cowEls[id]; if(!c || !el) return;
    el.querySelector(".wst-tag").innerHTML = tagHtml(c);
    declutter();
  }
  /* 12/11: no two animal tags overlap and none runs past the stage edge. Measured on screen (so the camera and
     the phone crop are counted), then each tag is nudged inside the frame and, left to right, lifted one line
     above any tag it would touch. Runs after a label, a pick, a hover and a re-fit. */
  let declT = 0;
  function declutter(){
    if(declT) return;
    declT = requestAnimationFrame(()=>{ declT = 0; if(dead) return;
      const rr = root.getBoundingClientRect(); if(!rr.width) return;
      const items = Object.keys(cowEls).map(id=>{ const t = cowEls[id].querySelector(".wst-tag"); t.setAttribute("x", 0); t.setAttribute("y", cows[id].tagY); return {t, id}; });
      items.forEach(o=>{ const r = o.t.getBoundingClientRect(), bb = o.t.getBBox(); o.k = bb.width ? r.width / bb.width : 1; o.l = r.left; o.r = r.right; o.top = r.top; o.h = r.height; });
      const pad = 6, M = [];
      items.filter(o=> o.r > o.l).sort((a, b)=> a.l - b.l).forEach(o=>{
        let dx = 0;
        if(o.l < rr.left + pad) dx = rr.left + pad - o.l; else if(o.r > rr.right - pad) dx = rr.right - pad - o.r;
        o.l += dx; o.r += dx;
        let dy = 0;
        for(let n = 0; n < 4; n++){ const hit = M.some(m=> o.l < m.r + 8 && o.r > m.l - 8 && o.top + dy < m.top + m.dy + m.h && o.top + dy + o.h > m.top + m.dy); if(!hit) break; dy -= o.h + 2; }
        o.dy = dy; M.push(o);
        if(dx) o.t.setAttribute("x", (dx / o.k).toFixed(1));
        if(dy) o.t.setAttribute("y", (cows[o.id].tagY + dy / o.k).toFixed(1));
      });
    });
  }

  /* ── canvas atmosphere ── */
  const ctx = atmo.getContext("2d");
  let cw = 0, ch = 0, dpr = 1, scale = 1, ox = 0, oy = 0, vbX = 0, vbW = VW, rainW = 0;
  /* desktop (viewport > 600px): "meet" on a viewBox widened to the host's aspect, so the
     frame fills edge to edge with no letterbox; phones: the 960 viewBox with "slice",
     anchored at the BOTTOM (xMidYMax) so a wide-but-short host crops sky, never hooves */
  function layout(){
    /* the canvas and the svgs fill the stage's padding box (1px border), so size from root;
       the meet / slice decision follows the CSS height breakpoint (NARROW_MQ) */
    const w = root.clientWidth || host.clientWidth, h = root.clientHeight || 1;
    /* P36 opts.cover (the intro's attract scene): fill any box. A box wider than the stage widens
       the view (meet, as on desktop); a taller box crops the sky (slice, bottom-anchored, as on a
       phone). The game's own stage keeps following the phone breakpoint. */
    const meet = opts.cover ? (w / h >= VW / VH) : !NARROW_MQ.matches;
    root.classList.toggle("wst-meet", meet); root.classList.toggle("wst-slice", !meet);
    const p = meet ? "xMidYMid meet" : "xMidYMax slice";
    const W = meet ? Math.max(VW, Math.min(2800, Math.round(VH * w / h))) : VW;   // P36: up to 2800 (a short encounter stage reached 2080)
    const vx = Math.round((VW - W)/2);
    const vb = vx + " 0 " + W + " " + VH;
    back.setAttribute("preserveAspectRatio", p); front.setAttribute("preserveAspectRatio", p);
    back.setAttribute("viewBox", vb); front.setAttribute("viewBox", vb);
    vig.setAttribute("x", vx); vig.setAttribute("width", W);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cw = w; ch = h;
    atmo.width = Math.round(w*dpr); atmo.height = Math.round(h*dpr);
    fx.width = atmo.width; fx.height = atmo.height; fxDirty = false;
    meetNow = meet; camNow = -1;
    /* the engine's fitStage() resizes the stage right after faceoff(): the punch-in re-sizes to the new box */
    if(fightId !== null && zm.z1 > 1.001){ const z = fightZ(); if(zm.ms) zm.z1 = z; else { zm.z0 = zm.z1 = z; } }
    scale = meet ? Math.min(w/W, h/VH) : Math.max(w/W, h/VH);
    ox = (w - W*scale)/2 - vx*scale; oy = meet ? (h - VH*scale)/2 : h - VH*scale;
    vbX = vx; vbW = W;
    fitCows();
    declutter();
    fitRoosts();
    // rain covers the whole visible viewBox (the flanks too on wide hosts)
    if(rain.length && W !== rainW){ rainW = W; rain.forEach(r=>{ r.x = rnd(vx - 80, vx + W + 40); }); }
    // an in-flight camera pan keeps its remaining time instead of snapping to the target
    const left = (panT0 && panMs) ? Math.max(0, panMs - (performance.now() - panT0)) : 0;
    applyLook(left);
    coverTree();
    if(reduced && rz) staticCam();   // 12/8: a reduced-motion close-up re-fits to the new box
  }
  /* REVAMP 2026-12: on the title's attract scene (opts.cover) the home tree shows only when the frame holds
     all of it: a wide laptop frame centred on the herd would cut its canopy at the edge, so it is left out
     there (as the drawn snag fell outside that frame); a phone's frame shows it whole */
  function coverTree(){
    const g = opts.cover && front.querySelector(".wst-roost"), T = g && RO.dx !== undefined && TREES[{snag:"island", mango:"mango", outpost:"outpost"}[roostKey]];
    if(!T) return;
    const visW = cw / scale, cx = Math.max(visW/2, Math.min(VW - visW/2, lookX));
    const band = visW < VW ? [cx - visW/2, cx + visW/2] : [vbX, vbX + vbW];
    const l = RDX + 120 - T.w / 2, r = RDX + 120 + T.w / 2;
    g.style.display = (l >= band[0] && r <= band[1]) ? "" : "none";
  }
  /* the board on the current frame: (1) phones: when the dealt herd (outer slots + HERD_PAD)
     is wider than the visible band (cw / scale units), compress the slot spread about the
     herd's centre so every cow, halo and hover point stays inside the crop (perch / neck /
     the transform follow); desktop and narrower herds keep the dealt x exactly; (2) the
     invisible hit ellipse grows to at least HIT_PX css px in both axes (the silhouette,
     halo and tag never change). Runs from layout(), so a rotation re-fits. */
  function fitCows(){
    const list = Object.values(cows); if(!list.length || !scale) return;
    const visW = cw / scale;
    const lo = Math.min.apply(null, list.map(c=> c.want)), hi = Math.max.apply(null, list.map(c=> c.want));
    // the pad stays fixed (it is the halo's room), only the slot spread compresses
    const k = (visW < VW && hi - lo + 2*HERD_PAD > visW && hi > lo) ? Math.max(0, visW - 2*HERD_PAD) / (hi - lo) : 1;
    const cx = (lo + hi) / 2;
    const minR = HIT_PX / 2 / scale;
    list.forEach(c=>{
      const x = k === 1 ? c.want : Math.round(cx + (c.want - cx) * k);
      const el = cowEls[c.id];
      if(x !== c.x){
        const d = x - c.x;
        c.x = x; c.perch.x += d; c.neck.x += d;
        el.setAttribute("transform", `translate(${c.x},${c.y})`);
      }
      const hit = el.querySelector(".wst-hit");
      hit.setAttribute("rx", Math.max(c.halo.rx, minR).toFixed(1));
      hit.setAttribute("ry", Math.max(50 * c.s, minR).toFixed(1));
    });
  }
  /* the roost row on the current frame: on a phone the row scales down (bases on the ground) and
     re-spaces so every roost sits inside the visible band; desktop keeps the dealt slots */
  function fitRoosts(){
    const list = Object.values(roosts); if(!list.length || !scale) return;
    const visW = cw / scale, n = list.length;
    const k = visW < VW ? Math.max(0.42, Math.min(1, (visW - 30) / (n * RP.w))) : 1;
    const gap = k === 1 ? null : Math.min(240, (visW - RP.w*k) / Math.max(1, n-1));
    const x0 = k === 1 ? null : VW/2 - gap*(n-1)/2;
    const minR = HIT_PX / 2 / scale;
    list.forEach((r, i)=>{
      const x = k === 1 ? r.want : Math.round(x0 + gap*i);
      r.x = x; r.k = k;
      const el = roostEls[r.id]; if(!el) return;
      el.setAttribute("transform", `translate(${(x - RP.cx*k).toFixed(1)},${(RP.base*(1-k)).toFixed(1)}) scale(${k})`);
      tagFit(el, r.tag, k < 1, i);
      const hit = el.querySelector(".wst-hit");
      hit.setAttribute("rx", Math.max(118, minR/k).toFixed(1)); hit.setAttribute("ry", Math.max(112, minR/k).toFixed(1));
    });
    /* the player bat shrinks with the row (never below ROOST_BAT_MIN, so it stays readable), about its
       feet (HANG_TOP above the anchor), so a hanging bat keeps its grip on the branch */
    const bs = Math.max(ROOST_BAT_MIN, k);
    if(bs < 1) bat.setAttribute("transform", `translate(0,${(-HANG_TOP).toFixed(2)}) scale(${bs.toFixed(3)}) translate(0,${HANG_TOP.toFixed(2)})`);
    else bat.removeAttribute("transform");
    // the player bat follows its roost when the row re-fits
    if(nearRoost !== null && roosts[nearRoost]){ const p = roostPerch(nearRoost); setMove(p.x, p.y, 0); }
  }
  /* P36: a roost's name on a phone. The row is scaled down there, so long names ran into each
     other (P35 baseline: "the valley outpost" over "the mango hollow"). Narrow rows set each
     name on two lines (split at the space nearest the middle) and lift every other name, so
     neighbours never share a line. The text content stays the whole name. */
  function tagFit(el, text, narrow, i){
    const t = el.querySelector(".wst-tag"); if(!t) return;
    const words = String(text || "").split(" ");
    if(!narrow || words.length < 2){ t.textContent = text || ""; t.setAttribute("y", 252); return; }
    let best = 1, bd = 1e9;
    for(let j = 1; j < words.length; j++){ const d = Math.abs(words.slice(0, j).join(" ").length - words.slice(j).join(" ").length); if(d < bd){ bd = d; best = j; } }
    const y = i % 2 ? 196 : 238;
    t.setAttribute("y", y);
    t.innerHTML = "";
    [words.slice(0, best).join(" ") + " ", words.slice(best).join(" ")].forEach((w, j)=>{
      const sp = document.createElementNS(NS, "tspan"); sp.setAttribute("x", RP.cx); sp.setAttribute("dy", j ? "1.1em" : "0"); sp.textContent = w; t.appendChild(sp);
    });
  }
  /* camera pan for the current lookX: 0 when the whole composition is visible (meet hosts
     and wide slice hosts); otherwise translate so lookX sits at the frame centre, clamped
     so the frame never leaves the 960-unit composition */
  function panFor(x){
    const visW = cw / scale;
    if(!(visW < VW)) return 0;
    const cx = Math.max(visW/2, Math.min(VW - visW/2, x));
    return -(cx - VW/2);
  }
  function applyLook(ms){
    const to = panFor(lookX);
    const now = performance.now();
    if(reduced || !ms){ panFrom = panTo = to; panT0 = 0; panMs = 0; }
    else { panFrom = currentPan(now); panTo = to; panT0 = now; panMs = ms; }
    const tr = (reduced || !ms) ? "none" : "transform " + ms + "ms " + EASE.drift;
    panFront.style.transition = tr; panBack.style.transition = tr;
    void panFront.getBoundingClientRect();
    panFront.style.transform = "translate(" + to + "px,0)";
    panBack.style.transform = "translate(" + (to*PARALLAX) + "px,0)";
  }
  function currentPan(now){
    if(!panT0 || !panMs) return panTo;
    const k = easeDrift(Math.min(1, (now - panT0)/panMs));
    return panFrom + (panTo - panFrom)*k;
  }
  /* seeded-random particle sets, built once */
  const rnd = (a, b)=> a + Math.random()*(b-a);
  const fog = Array.from({length:7}, (_, i)=>({
    x: rnd(-100, VW+100), y: 455 + DY + rnd(-14, 18), rx: rnd(130, 240), ry: rnd(16, 30),
    v: rnd(4, 9) * (i%2 ? 1 : -1), ph: rnd(0, 6.28), a: rnd(.07, .13)}));
  const flies = storm ? [] : Array.from({length:11}, ()=>({
    x: rnd(180, VW-40), y: 330 + DY + rnd(0, 110), r: rnd(1.2, 2.2), ph: rnd(0, 6.28),
    w: rnd(.9, 1.8), vx: rnd(-6, 6), vy: rnd(-4, 4)}));
  const rain = storm ? Array.from({length:90}, ()=>({
    x: rnd(-80, VW+40), y: rnd(-40, VH), l: rnd(14, 24), v: rnd(520, 760), a: rnd(.10, .22)})) : [];
  /* grain tile, pre-rendered once, jittered per frame */
  const grain = document.createElement("canvas"); grain.width = grain.height = 96;
  {
    const g = grain.getContext("2d"), img = g.createImageData(96, 96), d = img.data;
    for(let i=0;i<d.length;i+=4){ const v = 180 + Math.random()*75; d[i]=d[i+1]=d[i+2]=v; d[i+3]=Math.random()*22; }
    g.putImageData(img, 0, 0);
  }
  let grainPat = null;
  let last = 0;
  function draw(now, dt){
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0, 0, atmo.width, atmo.height);
    const C = cam(now);   // P38: the fog and fireflies ride the camera's zoom and shake with the paper
    ctx.setTransform(dpr*scale*C.a, 0, 0, dpr*scale*C.a, dpr*(ox + scale*C.e), dpr*(oy + scale*C.f));
    const t = now/1000;
    // the camera pan (slice hosts): fog and fireflies ride with the front layer
    ctx.save(); ctx.translate(currentPan(now), 0);
    // ground fog: soft ellipses drifting along the pasture, behind the cows
    for(const f of fog){
      const x = f.x + Math.sin(t*0.07 + f.ph)*40 + Math.sin(t*0.013*f.v)*60;
      const y = f.y + Math.sin(t*0.11 + f.ph)*4;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, f.rx);
      const fc = STAGE_PAINT ? STAGE_PAINT.fog : "150,175,205", fa = STAGE_PAINT ? f.a * STAGE_PAINT.fogK : f.a;   // STAGE B
      gr.addColorStop(0, `rgba(${fc},${fa})`); gr.addColorStop(1, `rgba(${fc},0)`);
      ctx.fillStyle = gr;
      ctx.save(); ctx.translate(x, y); ctx.scale(1, f.ry/f.rx); ctx.beginPath();
      ctx.arc(0, 0, f.rx, 0, 6.2832); ctx.fill(); ctx.restore();
    }
    // fireflies: amber blinks, slow wander (calm nights only)
    for(const f of flies){
      const a = Math.max(0, Math.sin(t*f.w + f.ph));
      if(a < .05) continue;
      const x = f.x + Math.sin(t*0.23 + f.ph)*f.vx, y = f.y + Math.cos(t*0.19 + f.ph)*f.vy;
      ctx.fillStyle = `rgba(${STAGE_PAINT ? STAGE_PAINT.fly : "232,173,100"},${(a*a*.85).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, f.r, 0, 6.2832); ctx.fill();
      ctx.fillStyle = `rgba(${STAGE_PAINT ? STAGE_PAINT.fly : "232,173,100"},${(a*a*.18).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, f.r*3, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
    // rain: slanted streaks (storm / squall), screen space
    if(rain.length){
      ctx.lineWidth = 1; ctx.lineCap = "round";
      for(const r of rain){
        r.y += r.v*dt; r.x += r.v*dt*0.18;
        if(r.y > VH + 30){ r.y = rnd(-60, -10); r.x = rnd(vbX - 80, vbX + vbW + 40); }
        ctx.strokeStyle = STAGE_PAINT ? `rgba(${STAGE_PAINT.rain},${Math.min(1, r.a * STAGE_PAINT.rainK)})` : `rgba(190,215,235,${r.a})`;
        ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - r.l*0.18, r.y - r.l); ctx.stroke();
      }
    }
    // phase tint: eased with the drift token over TINT_MS
    let k = tintT0 ? Math.min(1, (now - tintT0)/TINT_MS) : 1;
    k = easeDrift(k);
    const top = tintFrom.top.map((v, i)=> v + (tintTo.top[i]-v)*k);
    const lift = tintFrom.lift + (tintTo.lift - tintFrom.lift)*k;
    if(top[3] > .002){
      const g = ctx.createLinearGradient(0, 0, 0, VH*0.75);
      g.addColorStop(0, `rgba(${top[0]|0},${top[1]|0},${top[2]|0},${top[3].toFixed(3)})`);
      g.addColorStop(1, `rgba(${top[0]|0},${top[1]|0},${top[2]|0},0)`);
      ctx.fillStyle = g; ctx.fillRect(-VW, -VH, VW*3, VH*3);
    }
    if(lift > .002){ ctx.fillStyle = `rgba(${STAGE_PAINT ? STAGE_PAINT.lift : "200,210,230"},${lift.toFixed(3)})`; ctx.fillRect(-VW, -VH, VW*3, VH*3); }
    // grain, very light
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if(!grainPat) grainPat = ctx.createPattern(grain, "repeat");
    ctx.save(); ctx.globalAlpha = .35;
    ctx.translate((Math.random()*96)|0, (Math.random()*96)|0);
    ctx.fillStyle = grainPat; ctx.fillRect(-96, -96, cw+192, ch+192);
    ctx.restore();
  }
  function tick(now){
    raf = 0;
    if(dead || paused) return;
    const dt = last ? Math.min(.05, (now-last)/1000) : 0;
    last = now;
    const t0 = DEBUG ? performance.now() : 0;
    draw(now, dt);
    fxStep(now);
    syncSprites(now);
    frames++; if(DEBUG){ window.__wstFrames = frames; (window.__wstTickMs = window.__wstTickMs || []).push(performance.now() - t0); }
    raf = requestAnimationFrame(tick);
  }
  function start(){ if(dead || raf || reduced) return; last = 0; raf = requestAnimationFrame(tick); }
  function stop(){ if(raf){ cancelAnimationFrame(raf); raf = 0; } }

  /* ── P38 (2026-11-09): the effects layer and the camera ──
     The TV-intro tricks (build_nightflight/anim_proposal_1109/PLAN.md, items 1, 2, 4, 5) on the live stage.
     1. canvas.wst-fx above the front layer draws only while an effect is alive (idle cost: one length check).
     2. Every effect is a closed-form function of the ms since its cue (drag and gravity solved
        analytically): a dropped frame never stutters a burst, nothing is stored per particle.
     3. The camera is one matrix on a .wst-zoom group in each svg, and the same matrix on both canvases:
        the wing-off punch-in, the noise shake (each hit adds noise whose amplitude falls with the square of
        the time left) and the damped scale punch. A zoomed view is always a part of the frame the player
        already sees, so a zoom or a shake never shows the edge of the paper.
     4. It all runs inside the stage's own rAF loop, so it pauses with a hidden tab and does not exist
        under reduced motion (no loop): the existing static frames stand. */
  const fxc = fx.getContext("2d");
  const FXL = [];                        // live effects, land units: {kind, at, life, ...}
  const SHK = [];                        // shakes: {at, amp, dur, s}
  let punchAt = -1e9, punchAmt = 0, fxDirty = false, camKey = "", meetNow = true;
  /* zoom: from / to as (z, the land point to centre; null = the frame's own centre). Kept in land
     units so a stage that changes height mid-fight (the pasture card is taller) stays on the pair. */
  let zm = {z0:1, q0:null, z1:1, q1:null, t0:0, ms:0, out:false};
  /* the wing-off holds the camera in from faceoff() until its result (yield or rebuff) releases it;
     zoomHold is a time, so a fight that never resolves (an abandoned beat) still lets go */
  let zoomHold = 0, fightId = null;
  /* 12/8: barZoom = the wing-off's bar is running (a phone holds PHONE_Z.bar until barEnd()); rz = the
     reduced-motion close-up on a phone, {z, q}: a static frame, set and released without any motion */
  let barZoom = false, rz = null;
  let camNow = -1, CAM = {a:1, e:0, f:0};
  /* the visible frame in viewBox units: centre and half sizes (slice hosts are bottom-anchored) */
  function frameBox(){
    const visW = Math.min(vbW, cw / scale), visH = Math.min(VH, ch / scale);
    return {cx: vbX + vbW/2, cy: meetNow ? VH/2 : VH - visH/2, hw: visW/2, hh: visH/2};
  }
  /* a land point's offset from the frame centre (viewBox units) */
  const offOf = (q, F, now)=> q ? {x: q.x + currentPan(now) - F.cx, y: q.y + DY - F.cy} : {x:0, y:0};
  function zoomState(now, F){
    F = F || frameBox();
    const b = offOf(zm.q1, F, now);
    if(!zm.ms) return {z:zm.z1, x:b.x, y:b.y};
    let p = Math.min(1, (now - zm.t0) / zm.ms);
    if(p >= 1){ zm.ms = 0; return {z:zm.z1, x:b.x, y:b.y}; }
    p = zm.out ? ioCubic(p) : outExpo(p);
    const a = offOf(zm.q0, F, now);
    return {z: zm.z0 + (zm.z1 - zm.z0)*p, x: a.x + (b.x - a.x)*p, y: a.y + (b.y - a.y)*p};
  }
  const zoomed = ()=> zm.z1 > 1.001;
  function cam(now){
    if(now === camNow) return CAM;
    camNow = now;
    if(reduced && rz && scale){
      const F = frameBox(), o = offOf(rz.q, F, now), s = rz.z, mx = F.hw - F.hw / s, my = F.hh - F.hh / s;
      const ux = Math.max(-mx, Math.min(mx, o.x)), uy = Math.max(-my, Math.min(my, o.y));
      CAM = {a:s, e: F.cx - s * (F.cx + ux), f: F.cy - s * (F.cy + uy)};
      return CAM;
    }
    const live = zoomed() || zm.ms || SHK.length || now - punchAt < 900;
    if(!live || reduced || !scale){ CAM = {a:1, e:0, f:0}; return CAM; }
    const F = frameBox(), Z = zoomState(now, F);
    let sx = 0, sy = 0;
    for(let i = SHK.length - 1; i >= 0; i--){
      const h = SHK[i], d = now - h.at;
      if(d > h.dur){ SHK.splice(i, 1); continue; }
      if(d < 0) continue;
      const k = h.amp * Math.pow(1 - d / h.dur, 2);
      sx += noise1(d * 0.027 + h.s, 3) * k; sy += noise1(d * 0.027 + h.s, 11) * k;
    }
    const pd = now - punchAt;
    const punch = pd >= 0 && pd < 900 ? 1 + punchAmt * Math.exp(-pd / 110) * (0.5 + 0.5 * Math.cos(pd * 0.051)) : 1;
    let s = Z.z * punch;
    // a shake needs a hair of zoom to cover its own offset
    if(sx || sy) s = Math.max(s, 1 + Math.abs(sx) / F.hw + Math.abs(sy) / F.hh);
    // the view centre (zoom target minus the shake) stays inside the frame the player already sees
    const mx = F.hw - F.hw / s, my = F.hh - F.hh / s;
    const ux = Math.max(-mx, Math.min(mx, Z.x - sx / s)), uy = Math.max(-my, Math.min(my, Z.y - sy / s));
    CAM = {a:s, e: F.cx - s * (F.cx + ux), f: F.cy - s * (F.cy + uy)};
    return CAM;
  }
  function applyCam(now){
    /* a hold that runs out lets go by itself (a fight whose result never played: an abandoned beat), and a
       release asked for during the hold happens then */
    if(zoomHold && now >= zoomHold){
      zoomHold = 0; fightId = null;
      if(zoomed()) zoomOut(pendingOut !== null ? pendingOut : 700, true);
      pendingOut = null;
    } else if(pendingOut !== null && now >= zoomHold) zoomOut(pendingOut);
    const c = cam(now);
    const id = c.a === 1 && Math.abs(c.e) < 1e-3 && Math.abs(c.f) < 1e-3;
    const key = id ? "" : `matrix(${c.a.toFixed(4)},0,0,${c.a.toFixed(4)},${c.e.toFixed(2)},${c.f.toFixed(2)})`;
    if(key === camKey) return;
    camKey = key;
    [zoomF, zoomB].forEach(g=>{ if(key) g.setAttribute("transform", key); else g.removeAttribute("transform"); });
    // the cow tags would read huge in a close-up: they fade while the camera is in
    root.classList.toggle("wst-zoomed", c.a > 1.08);
  }
  /* the effect painters (land units; t = ms since the cue) */
  const PAINT = {
    ring(o, d){
      const p = outExpo(d / o.life), R = (o.r0 || 4) + p * o.maxR, a = 1 - d / o.life;
      fxc.save(); fxc.globalCompositeOperation = "lighter"; fxc.strokeStyle = o.color;
      if(o.squash){ fxc.translate(o.x, o.y); fxc.scale(1, o.squash); fxc.translate(-o.x, -o.y); }
      fxc.globalAlpha = a * .25; fxc.lineWidth = o.width * (1 - p) * 2.4 + 1.5;
      fxc.beginPath(); fxc.arc(o.x, o.y, R, 0, 6.2832); fxc.stroke();
      fxc.globalAlpha = a; fxc.lineWidth = o.width * (1 - p) + .6;
      fxc.beginPath(); fxc.arc(o.x, o.y, R, 0, 6.2832); fxc.stroke();
      fxc.restore();
    },
    /* flecks of moonlit paper: streaks with drag and gravity (fight sparks are never blood; the
       game's own line says nobody gets hurt) */
    sparks(o, d){
      const k = .0045, G = o.gravity, sp = o.spread || [0, 6.2832];
      fxc.save(); fxc.globalCompositeOperation = "lighter"; fxc.lineCap = "round";
      for(let pass = 0; pass < 2; pass++){
        for(let i = 0; i < o.n; i++){
          const r = s=> rand(o.seed, i, s);
          const myLife = o.life * (.5 + r(3) * .5); if(d > myLife) continue;
          const ang = sp[0] + r(1) * (sp[1] - sp[0]), v = o.speed * (.35 + r(2) * .9), e = Math.exp(-k * d);
          const dist = v * (1 - e) / k;
          const px = o.x + Math.cos(ang) * dist, py = o.y + Math.sin(ang) * dist + .5 * G * d * d;
          const vx = Math.cos(ang) * v * e, vy = Math.sin(ang) * v * e + G * d;
          const a = 1 - d / myLife, w = o.width * (.7 + r(4) * .9);
          fxc.globalAlpha = pass ? a : a * .28;
          fxc.strokeStyle = pass && i % 3 === 0 ? o.hot : o.color;
          fxc.lineWidth = pass ? w : w * 3.2;
          fxc.beginPath(); fxc.moveTo(px, py); fxc.lineTo(px - vx * 36, py - vy * 36); fxc.stroke();
        }
      }
      fxc.restore();
    },
    /* soft puffs that spread along the ground, rise a little and fade (a bat landing in the grass) */
    dust(o, d){
      const img = softDot(o.color), k = .006;
      fxc.save();
      for(let i = 0; i < o.n; i++){
        const r = s=> rand(o.seed, i, s);
        const ang = Math.PI + (r(1) - .5) * Math.PI * 1.1 + (r(6) < .5 ? 0 : Math.PI);
        const v = o.speed * (.4 + r(2) * .9), dist = v * (1 - Math.exp(-k * d)) / k;
        const px = o.x + Math.cos(ang) * dist * 1.6, py = o.y + Math.sin(ang) * dist * .35 - d * .01 * r(5);
        const sz = o.size * (.6 + r(3) * .8) * (.5 + outCubic(clamp01(d / o.life)) * 1.1);
        fxc.globalAlpha = o.alpha * Math.pow(1 - d / o.life, 1.4);
        fxc.drawImage(img, px - sz, py - sz, sz * 2, sz * 2);
      }
      fxc.restore();
    },
    /* motes: a few soft lights drifting up and out (a won shove: the wound is yours) */
    motes(o, d){
      const img = softDot(o.color);
      fxc.save(); fxc.globalCompositeOperation = "lighter";
      for(let i = 0; i < o.n; i++){
        const r = s=> rand(o.seed, i, s);
        const p = d / o.life, delay = r(1) * .3; if(p < delay) continue;
        const q = (p - delay) / (1 - delay);
        const x = o.x + (r(2) - .5) * 46 + Math.sin(d * .004 + r(3) * 6.28) * 5;
        const y = o.y - outCubic(q) * (30 + r(4) * 34);
        const sz = .8 + r(5) * 1.2, fl = .6 + .4 * Math.sin(d * .02 + r(6) * 18);
        fxc.globalAlpha = Math.sin(Math.PI * q) * fl * .9;
        fxc.drawImage(img, x - sz * 2.5, y - sz * 2.5, sz * 5, sz * 5);
      }
      fxc.restore();
    },
    /* a speed trail: the actual on-screen position of a moving group (read from its running CSS
       transition each frame), drawn as a tapering moonlit streak behind it */
    trail(o, d, now){
      if(o.on && now > o.until) o.on = false;
      if(o.on){
        const m = getComputedStyle(o.el).transform;
        let x = o.bx, y = o.by;
        if(m && m !== "none"){ const M = new DOMMatrixReadOnly(m); x += M.e; y += M.f; }
        const lp = o.pts[o.pts.length - 1];
        if(!lp || Math.abs(lp.x - x) + Math.abs(lp.y - y) > .5) o.pts.push({x, y, t:now});
      }
      while(o.pts.length && now - o.pts[0].t > 150) o.pts.shift();
      if(!o.on && !o.pts.length){ o.life = 0; return; }
      fxc.save(); fxc.globalCompositeOperation = "lighter"; fxc.lineCap = "round"; fxc.strokeStyle = o.color;
      for(let i = 1; i < o.pts.length; i++){
        const a = o.pts[i - 1], b = o.pts[i], f = 1 - (now - b.t) / 150;
        fxc.globalAlpha = .45 * f; fxc.lineWidth = o.width * f;
        fxc.beginPath(); fxc.moveTo(a.x, a.y); fxc.lineTo(b.x, b.y); fxc.stroke();
      }
      fxc.restore();
    },
    /* 12/8 (audit row 4, PLAN item 7): a short stream of blood drops along a curve from (x0, y0) to (x1, y1),
       sagging by o.sag: o.n drops, one every o.gap ms, each crossing in o.travel ms. Flat blood red, no glow. */
    drops(o, d){
      fxc.save(); fxc.fillStyle = FX_CRIMSON;
      for(let i = 0; i < o.n; i++){
        const t = (d - i * o.gap) / o.travel; if(t < 0 || t > 1) continue;
        const k = ioCubic(t), u = 1 - k;
        const cx = (o.x0 + o.x1) / 2, cy = Math.max(o.y0, o.y1) + o.sag;
        const px = u * u * o.x0 + 2 * u * k * cx + k * k * o.x1, py = u * u * o.y0 + 2 * u * k * cy + k * k * o.y1;
        fxc.globalAlpha = Math.min(1, t * 6, (1 - t) * 6);
        fxc.beginPath(); fxc.arc(px, py, o.r * (.75 + .25 * Math.sin(Math.PI * t)), 0, 6.2832); fxc.fill();
      }
      fxc.restore();
    },
    /* a two-frame moonlight flash over the whole frame (screen space), then a quick fade */
    flash(o, d){
      const a = d < 34 ? o.peak : o.peak * (1 - outCubic(clamp01((d - 34) / 160)));
      if(a <= .002) return;
      fxc.save(); fxc.setTransform(1, 0, 0, 1, 0, 0);
      fxc.globalAlpha = a; fxc.fillStyle = PAPER; fxc.fillRect(0, 0, fx.width, fx.height);
      fxc.restore();
    },
  };
  function fxStep(now){
    applyCam(now);
    if(!FXL.length){
      if(fxDirty){ fxc.setTransform(1, 0, 0, 1, 0, 0); fxc.clearRect(0, 0, fx.width, fx.height); fxDirty = false; }
      return;
    }
    fxc.setTransform(1, 0, 0, 1, 0, 0); fxc.clearRect(0, 0, fx.width, fx.height);
    const C = cam(now);
    fxc.setTransform(dpr*scale*C.a, 0, 0, dpr*scale*C.a, dpr*(ox + scale*C.e), dpr*(oy + scale*C.f));
    fxc.translate(currentPan(now), DY);
    let n = 0;
    for(let i = 0; i < FXL.length; i++){
      const o = FXL[i], d = now - o.at;
      if(d >= 0 && d <= o.life) PAINT[o.kind](o, d, now);
      if(d <= o.life) FXL[n++] = o;   // keep the live ones (a trail sets its own life to 0 when done)
    }
    FXL.length = n;
    fxDirty = true;
  }
  const fxOn = ()=> !dead && !reduced && !paused;
  const addFx = o=>{ if(fxOn() && FXL.length < 24) FXL.push(o); };
  const seed = ()=> (Math.random() * 1e6) | 0;
  /* where the resident's rig sits (land units) and the point between the two bats in a face-off */
  const resAt = id=>{ const c = cows[id]; return c ? {x: c.perch.x + RIVAL_OFFSET.x, y: c.perch.y + RIVAL_OFFSET.y + c.rdy - 4} : {x: batX, y: batY}; };
  const between = id=>{ const r = resAt(id); return {x: (batX + r.x) / 2, y: (batY + r.y) / 2}; };
  /* how far the wing-off punches in: the visible band down to about 400 x 150 land units */
  function faceoffZ(){
    const F = frameBox();
    return Math.max(1, Math.min(2.4, F.hw * 2 / 400, F.hh * 2 / 150));
  }
  /* 12/8: the fight's zoom right now. A laptop (meet) keeps faceoffZ; a phone (slice) runs the bar at
     PHONE_Z.bar and the result at PHONE_Z.result */
  const fightZ = ()=> meetNow ? faceoffZ() : barZoom ? PHONE_Z.bar : PHONE_Z.result;
  /* 12/8: reduced motion has no loop, so its static close-up is applied here (the svgs and the atmosphere) */
  function staticCam(){
    if(dead || !reduced) return;
    camNow = -1; applyCam(performance.now()); draw(performance.now(), 0);
  }
  function releaseStatic(){ if(rz){ rz = null; staticCam(); } }
  function zoomTo(x, y, z, ms){
    if(dead || reduced) return;
    const now = performance.now(), F = frameBox(), cur = zoomState(now, F);
    const tz = z && z > 1.001 ? z : 1, q1 = tz > 1 ? {x, y} : null;
    if(Math.abs(tz - cur.z) < 1e-3 && !zm.ms && (!q1 || (zm.q1 && Math.abs(zm.q1.x - x) + Math.abs(zm.q1.y - y) < .5))) return;
    // start from where the view centre is right now, as a land point
    const q0 = {x: F.cx + cur.x - currentPan(now), y: F.cy + cur.y - DY};
    zm = {z0:cur.z, q0, z1:tz, q1, t0:now, ms: ms || 0, out: tz < cur.z};
    camNow = -1;
  }
  /* a release asked for while a rebuff holds the camera waits for the hold to end (never lost, so a
     cut beat can not leave the camera stuck in) */
  let pendingOut = null;
  const zoomOut = (ms, force)=>{
    releaseStatic();
    if(!zoomed()) return;
    ms = ms === undefined ? 700 : ms;
    if(!force && performance.now() < zoomHold){ pendingOut = ms; return; }
    pendingOut = null; zoomTo(0, 0, 1, ms);
  };
  /* one impact at land (x, y): see HIT for the three sizes; o = {color, hot, ring, spread, dust} */
  function hit(x, y, level, o){
    if(!fxOn()) return;
    o = o || {};
    const L = HIT[level] || HIT.medium, now = performance.now();
    if(L.ring) addFx({kind:"ring", at:now, life:L.ringLife, x, y, maxR:L.ring, width:L.ringW, color:o.ring || PAPER, squash:o.squash});
    if(L.n) addFx({kind:"sparks", at:now, life:L.life, x, y, n:L.n, speed:L.speed, width:L.w, gravity:.00035,
                   color:o.color || PAPER, hot:o.hot || "#fff6dc", spread:o.spread, seed:seed()});
    if(o.dust) addFx({kind:"dust", at:now, life:800, x, y: y + (o.dustDy || 0), n:12, speed:.12, size:9, alpha:.42, color:FX_DUST, seed:seed()});
    if(L.flash) addFx({kind:"flash", at:now, life:220, peak:L.flash});
    const amp = o.shake || L.shake;
    if(amp) SHK.push({at:now, amp, dur:L.shakeMs + (o.shake ? 80 : 0), s:Math.random() * 100});
    if(L.punch){ punchAt = now; punchAmt = L.punch; }
    camNow = -1;
  }
  /* ?debug=stage: the live effect kinds and the camera, for the tests */
  if(DEBUG) window.__wstFx = ()=> ({fx: FXL.map(o=> o.kind), shakes: SHK.length, zoom: zm.z1, cam: CAM, fight: fightId,
    box: [cw, ch, root.clientWidth, root.clientHeight], vb: front.getAttribute("viewBox"), bat: [batX, batY],
    sprites: sprOn, poses: sprites.map(r=> r.pose), bar: barZoom, rz: rz ? rz.z : 0, perch: [PERCH.x, PERCH.y],
    friend: friend ? [friend.x, friend.y, friend.hung] : null});
  function trail(el, bx, by, ms, color, width){
    if(!fxOn() || !el) return;
    const now = performance.now();
    addFx({kind:"trail", at:now, life:1e9, el, bx, by, until: now + ms, on:true, pts:[], color: color || PAPER, width: width || 3.2});
  }

  /* ── P38 the real bat on the stage (SPR at the top of the file) ── */
  const sprites = [];
  const sprRec = (el, rival, resEl)=>{
    const c = el.querySelectorAll(".wst-cell");
    return {el, rival, resEl, rim:c[0], cb:c[1], ri:c[0].firstElementChild, bi:c[1].firstElementChild, pose:"", frame:-1, ph:Math.random()};
  };
  sprites.push(sprRec(bat, false, null));
  Object.keys(rivalEls).forEach(id=> sprites.push(sprRec(rivalEls[id], true, resEls[id])));
  let sprOn = false;
  /* 12/8 (audit row 4): the roost-mate who saves you, made on the first rescue() only (no cost before):
     a second ink bat beside yours, {g, el, x, y, hung} */
  let friend = null;
  function friendRig(){
    if(friend) return friend;
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "wst-friend"); g.setAttribute("aria-hidden", "true");
    g.innerHTML = `<g class="wst-bat wst-flap">${RIG}</g>`;
    move.parentNode.insertBefore(g, move);   // behind your bat
    const el = g.firstElementChild, rec = sprRec(el, false, null);
    rec.friend = true; sprites.push(rec);
    friend = {g, el, x:0, y:0, hung:false};
    return friend;
  }
  function setFriend(x, y, ms, ease){
    friend.x = x; friend.y = y;
    friend.g.style.transition = (reduced || !ms) ? "none" : "transform " + ms + "ms " + (ease || EASE.act);
    void friend.g.getBoundingClientRect();
    friend.g.style.transform = "translate(" + x + "px," + y + "px)";
  }
  function friendPose(p){
    ["wst-flap", "wst-tuck", "wst-flare"].forEach(c=> friend.el.classList.remove(c));
    friend.el.classList.add("wst-" + p);
    if(reduced) syncSprites(performance.now());
  }
  /* 12/8: the engine's words, large over the stage (aria-hidden: the card under the stage keeps the same
     words for screen readers). o = {head, num, line}; every word comes from the engine (bat-copy.js). */
  function beatWords(kind, o){
    let w = root.querySelector(".wst-words");
    if(!w){ w = document.createElement("div"); w.className = "wst-words"; w.setAttribute("aria-hidden", "true"); root.appendChild(w); }
    w.dataset.kind = kind; w.classList.remove("wst-on"); w.textContent = "";
    [["wst-w-head", o.head], ["wst-w-num", o.num], ["wst-w-line", o.line]].forEach(([c, t])=>{
      if(!t) return;
      const p = document.createElement("p"); p.className = c; p.textContent = t; w.appendChild(p);
    });
    return w;
  }
  /* 12/8: the drain: an ink sheet between the sky (back svg + atmosphere) and the front layer, so the sky and the
     moon go out while the tree and your bat's moonlit rim stay readable */
  function beatDrain(){
    let d = root.querySelector(".wst-drain");
    if(!d){ d = document.createElement("div"); d.className = "wst-drain"; d.setAttribute("aria-hidden", "true"); root.insertBefore(d, front); }
    return d;
  }
  /* the player hangs (upside down) only at its roost; tucked anywhere else it crouches */
  function atRoost(){
    const p = nearRoost !== null && roosts[nearRoost] ? roostPerch(nearRoost) : PERCH;
    return Math.abs(batX - p.x) < 4 && Math.abs(batY - p.y) < 4;
  }
  function syncSprites(now){
    if(!sprOn || dead) return;
    const t = now / 1000, look = BAT_LOOK === "ink" ? "ink_" : "sil_";
    for(const r of sprites){
      if(r.resEl && r.resEl.classList.contains("wst-hidden")) continue;
      const cl = r.el.classList;
      /* the wobble is a rock on top of a pose (the CSS rotates .wst-bob), never a pose of its own: a tucked
         bat that is knocked about stays folded (outside review, 11/10: wobble outranking tuck left the bat
         flapping on the grass, and for good when a cut beat dropped the wobble's removal timer) */
      const pose = cl.contains("wst-flare") ? "flare" : cl.contains("wst-tuck") ? ((r.friend ? friend.hung : (!r.rival && atRoost())) ? "hang" : "crouch")
        : (cl.contains("wst-flap") || cl.contains("wst-wobble")) ? "fly" : "crouch";
      const m = SPR.poses[look + pose];
      let f = 0;
      if(pose === "fly") f = reduced ? 5 : Math.floor((t / SPR_CYCLE + r.ph) * m.n) % m.n;
      else if(pose === "flare"){ if(reduced) f = 3; else { const k = Math.floor(t / .12 + r.ph * 6) % 6; f = k < 4 ? k : 6 - k; } }
      if(pose !== r.pose){
        r.pose = pose; r.frame = -1;
        const s = SPR_SCALE[pose], W = (m.w * s).toFixed(2), H = (m.h * s).toFixed(2), x = -m.ax * s, y = -m.ay * s + (r.rival ? SPR_DY : SPR_DY_YOU)[pose];
        const set = (svg, img, url, dx, dy)=>{
          if(!url){ svg.style.display = "none"; return; }
          svg.style.display = "";
          svg.setAttribute("x", (x + dx).toFixed(2)); svg.setAttribute("y", (y + dy).toFixed(2));
          svg.setAttribute("width", W); svg.setAttribute("height", H);
          img.setAttribute("width", m.cols * m.cw); img.setAttribute("height", m.rows * m.ch);
          img.setAttribute("href", url);
        };
        set(r.cb, r.bi, SPR_URLS[pose + (r.rival ? ":rival" : ":ink")], 0, 0);
        set(r.rim, r.ri, SPR_URLS[pose + (r.rival ? ":rimRival" : ":rim")], SPR_RIM.dx, SPR_RIM.dy);
      }
      if(f !== r.frame){
        r.frame = f;
        const vb = (f % m.cols) * m.cw + " " + Math.floor(f / m.cols) * m.ch + " " + m.cw + " " + m.ch;
        r.cb.setAttribute("viewBox", vb); r.rim.setAttribute("viewBox", vb);
      }
    }
  }
  sprLoad(getComputedStyle(root).getPropertyValue("--wst-rim").trim() || "#46679a").then(u=>{
    if(dead || !u) return;
    sprOn = true; root.classList.add("wst-sprites"); syncSprites(performance.now());
  });

  /* initial camera: opts.look ("roost" | "herd" | x); default = the herd frame, which on a
     375px phone holds all three cows and the moon (the hunt scene passes "roost") */
  lookX = lookTarget(opts.look !== undefined ? opts.look : "herd");
  layout();
  if(reduced){ draw(performance.now(), 0); }
  else start();
  /* resize: one layout per frame, and only when the stage box actually changed */
  const onResize = ()=>{
    if(resizeRaf) return;
    resizeRaf = requestAnimationFrame(()=>{
      resizeRaf = 0;
      if(dead) return;
      const w = root.clientWidth || host.clientWidth, h = root.clientHeight || 1;
      if(w === cw && h === ch) return;
      layout(); if(reduced) draw(performance.now(), 0);
    });
  };
  on(window, "resize", onResize);
  /* P38: the engine's fitStage() changes the stage's height with no window resize (the pasture card
     is taller than the wing-off's), which left both canvases mapped to the old box: watch the box */
  let ro = null;
  /* the observer runs after layout and before paint, so the viewBox and both canvases follow the new box
     in the same frame (a rAF here left the svg and the canvases one frame apart) */
  if(typeof ResizeObserver !== "undefined"){
    ro = new ResizeObserver(()=>{
      if(dead) return;
      const w = root.clientWidth || host.clientWidth, h = root.clientHeight || 1;
      if(w === cw && h === ch) return;
      layout(); draw(performance.now(), 0); if(!reduced) fxStep(performance.now());
    });
    ro.observe(root);
  }
  /* hidden tab: the canvas loop AND the pending beat timers pause; visible re-arms them
     with the time they had left (destroy still cancels everything) */
  on(document, "visibilitychange", ()=>{
    if(document.hidden){
      paused = true; stop();
      timers.forEach(e=>{ if(e.h){ clearTimeout(e.h); e.h = 0; } e.left = Math.max(0, e.due - Date.now()); });
    } else {
      paused = false;
      timers.forEach(e=>{ if(!e.h){ e.due = Date.now() + e.left; arm(e); } });
      start();
    }
  });

  /* ── cows ── */
  Object.values(cowEls).forEach(el=>{
    const fire = e=>{ if(cowHandler && !dead){ e.preventDefault(); cowHandler(el.dataset.cow); } };
    on(el, "click", fire);
    on(el, "keydown", e=>{ if(e.key === "Enter" || e.key === " ") fire(e); });
  });
  Object.values(roostEls).forEach(el=>{
    const fire = e=>{ if(roostHandler && !dead){ e.preventDefault(); roostHandler(el.dataset.roost); } };
    on(el, "click", fire);
    on(el, "keydown", e=>{ if(e.key === "Enter" || e.key === " ") fire(e); });
  });

  /* named look targets: "roost" = snag + near cows; "herd" = the herd's centre */
  function lookTarget(v){
    if(typeof v === "number") return v;
    if(v === "roost") return LOOK_ROOST;
    const xs = Object.values(cows).map(c=> c.x);
    return xs.length ? (Math.min.apply(null, xs) + Math.max.apply(null, xs))/2 : VW/2;
  }

  /* ── the API ── */
  const st = {
    get dead(){ return dead; },
    get reduced(){ return reduced; },
    get frames(){ return frames; },
    cows,
    /* camera: pan so x (or "roost" / "herd") sits at the frame centre; no-op when the
       whole composition already fits (meet hosts). ms follows the drift token. */
    look(target, ms){
      if(dead) return;
      lookX = lookTarget(target);
      applyLook(ms === undefined ? 1800 : ms);
    },
    setPhase(p){
      if(dead || !TINT[p]) return;
      const now = performance.now();
      // start from the currently displayed mix so a mid-fade change never jumps
      let k = tintT0 ? Math.min(1, (now - tintT0)/TINT_MS) : 1; k = easeDrift(k);
      tintFrom = {top: tintFrom.top.map((v, i)=> v + (tintTo.top[i]-v)*k), lift: tintFrom.lift + (tintTo.lift-tintFrom.lift)*k};
      tintTo = TINT[p]; tintT0 = reduced ? 0 : now; phase = p;
      if(reduced){ tintFrom = tintTo; draw(now, 0); }
      root.dataset.phase = p;
    },
    pose(p){
      if(dead) return;
      if(p === "wobble"){
        bat.classList.add("wst-wobble");
        later(1150, ()=> bat.classList.remove("wst-wobble"));
        if(reduced) syncSprites(performance.now());
        return;
      }
      ["wst-flap", "wst-tuck", "wst-flare"].forEach(c=> bat.classList.remove(c));
      bat.classList.add("wst-" + p);
      pose = p;
      if(reduced) syncSprites(performance.now());
    },
    /* lead (ms, optional; also accepted as ease = {ease, lead}): resolve that many ms before
       the move ends so the next leg overlaps this one's ease-out (no stop at the seam) */
    batTo(x, y, ms, ease, lead){
      if(dead) return Promise.resolve();
      if(ease && typeof ease === "object"){ lead = ease.lead; ease = ease.ease; }
      setMove(x, y, ms, ease);
      lead = Math.max(0, lead | 0);
      return sleep(lead ? Math.max(0, ms - lead) : ms + 40);
    },
    /* two-step arc: up and across first, then down onto the target; the crest leads into
       the descent so the bat never hangs at the waypoint */
    async arcTo(x, y, ms, ease){
      if(dead) return;
      const mx = batX + (x - batX)*0.55, my = Math.min(batY, y) - Math.max(60, Math.abs(x - batX)*0.22);
      await st.batTo(mx, my, ms*0.55, EASE.drift, Math.min(150, ms*0.12));
      await st.batTo(x, y, ms*0.45, ease || EASE.act);
    },
    async perch(id, ms){
      const c = cows[id]; if(dead || !c) return;
      ms = ms || 800;
      nearCow = id;
      zoomOut(600);   // P38: a camera still punched in from the wing-off eases out as you settle
      await st.batTo(c.perch.x, c.perch.y - 60, ms, EASE.soft, Math.min(120, ms*0.15));
      await st.batTo(c.perch.x, c.perch.y, Math.round(ms*0.56), EASE.act);
      st.pose("tuck");
    },
    blood(id){
      const c = cows[id]; if(dead || !c) return;
      bloodG.setAttribute("transform", `translate(${c.neck.x},${c.neck.y})`);
      bloodG.classList.add("wst-go");
    },
    /* P28 (Bryson: "if a cow is done with you it just leaves the scene"). An animal you have already
       tried wanders off and is removed: it drifts a little, fades, and its group is dropped from the
       DOM and from the maps, so no later beat can address it. Idempotent, because the pasture
       re-renders on every tap. */
    leave(id){
      const el = cowEls[id]; if(dead || !el || el.dataset.leaving) return;
      el.dataset.leaving = "1";
      /* REVAMP 2026-12: it walks off in the baked walk pose (forward: the cows face left); 12/8: its own
         animal's walk (the calf keeps its one shape) */
      const wk = (cows[id] && cows[id].walk) || "walk";
      el.querySelectorAll(".wst-breathe use").forEach(x=> x.setAttribute("href", "#wst-cow-" + u + "-" + wk));
      el.dataset.pose = wk;
      /* 12/8: a CSS transform on an SVG group replaces its transform attribute, so "translate(-26px, 4px)" alone
         sent the animal from its spot to the stage's top left corner while it faded (the walk pose flew across
         the sky). The CSS transform now starts at the group's own place and drifts 26 units forward from there. */
      const c0 = cows[id], gx = c0 ? c0.x : 0, gy = c0 ? c0.y : 0;
      el.style.transform = `translate(${gx}px, ${gy}px)`;
      void el.getBoundingClientRect();
      el.style.transition = "opacity 700ms ease, transform 700ms ease";
      el.style.opacity = "0";
      el.style.transform = `translate(${gx - 26}px, ${gy + 4}px)`;
      later(760, ()=>{
        if(el.parentNode) el.parentNode.removeChild(el);
        delete cowEls[id]; delete cows[id];
      });
    },
    kick(id){
      const c = cowEls[id]; if(dead || !c) return;
      const b = c.querySelector(".wst-breathe");
      b.classList.add("wst-kick");
      later(700, ()=> b.classList.remove("wst-kick"));
    },
    /* knocked off: after an optional delay (so the launch rides the kick's apex) a short
       hop up and away with the action ease, then the wobbling fall with drift, then dust */
    async flung(x, y, delay){
      if(dead) return;
      if(delay) await sleep(delay);
      if(dead) return;
      trail(move, 0, 0, 1080);   // P38: a tumble trail from the launch to the grass
      await st.batTo(batX - 70, batY - 95, 380, EASE.act);
      st.pose("wobble");
      await st.batTo(x, y, 700, EASE.drift);
      if(dead) return;
      puff.setAttribute("transform", `translate(${x},${y + 8})`);
      puff.classList.remove("wst-go"); void puff.getBoundingClientRect(); puff.classList.add("wst-go");
      /* P38 (PLAN item 5): the dust and the shake land ON the thud frame (the shake used to fire at the
         kick, before the bat had even left the cow) */
      hit(x, y + 6, "small", {dust:true, ring:FX_DUST, squash:.35, shake:5});   // kicked off is a medium beat (PLAN restraint rule): one shake
      st.pose("tuck");
    },
    /* the cow's resident rig: show it in a pose (tuck | flare | flap), or hide it */
    rival(id, state){
      const r = resEls[id]; if(dead || !r) return;
      if(state === "hide"){ r.classList.add("wst-hidden"); return; }
      r.classList.remove("wst-hidden");
      setRes(id, 0, 0, 0);
      setRival(id, state || "tuck");
    },
    pulse(id){
      const c = cowEls[id]; if(dead || !c) return;
      const p = c.querySelector(".wst-pulse");
      p.classList.remove("wst-go"); void p.getBoundingClientRect(); p.classList.add("wst-go");
    },
    /* P38: the noise shake (amplitude falls with the square of the time left) in place of the one fixed
       CSS keyframe. amp in viewBox units (default 4), ms (default 320). */
    shake(amp, ms){
      if(dead || reduced) return;
      SHK.push({at:performance.now(), amp: amp || 4, dur: ms || 320, s:Math.random() * 100}); camNow = -1;
    },
    /* P38 the effects layer: an impact ("small" | "medium" | "big") at land (x, y); the camera punch-in
       (z > 1) or release (z <= 1) over ms; a speed trail on the player bat for ms */
    hit(x, y, level, o){ hit(x, y, level, o); },
    zoomTo(x, y, z, ms){ zoomTo(x, y, z, ms); },
    zoomOut(ms){ zoomOut(ms); },
    trail(ms){ trail(move, 0, 0, ms || 900); },
    get zoomed(){ return zoomed(); },
    caption(text, aria){
      if(dead) return;
      cap.classList.remove("wst-on");
      if(aria || text) root.setAttribute("aria-label", aria || text);
      if(!text) return;
      later(60, ()=>{ cap.textContent = text; cap.classList.add("wst-on"); });
    },
    /* 12/10 (PLAN #3): the wing-off intro card over the stage. Letterbox bars close in, the title slams onto the
       hit frame, then all of it lifts away. full = the first wing-off of a run (1.5 s), else the quick one (0.65 s);
       reduced motion = a short fade. Pointer events pass through, so the bar under the stage is live at once.
       Words from bat-copy.js (woIntro, woIntroSub). */
    introCard(title, sub, full){
      if(dead || !title) return;
      const old = root.querySelector(".nf-woin"); if(old) old.remove();
      const c = document.createElement("div");
      c.className = "nf-woin " + (full ? "nf-woin-full" : "nf-woin-quick");
      c.setAttribute("aria-hidden", "true");
      c.innerHTML = `<i class="nf-wol nf-wol-t"></i><i class="nf-wol nf-wol-b"></i><div class="nf-woin-w"><p class="nf-woin-t"></p>${sub ? `<p class="nf-woin-s"></p>` : ""}</div>`;
      c.querySelector(".nf-woin-t").textContent = title;
      if(sub) c.querySelector(".nf-woin-s").textContent = sub;
      root.appendChild(c);
      later(full ? 1500 : 650, ()=> c.remove());
    },
    /* ── the cow board (P4) ── */
    /* choice mode: cows become buttons (role, tabindex, hover / focus halo, tags on desktop);
       off = decorative again. Turning it on clears any commit dimming. */
    choice(on){
      if(dead) return;
      choiceOn = !!on;
      if(choiceOn) zoomOut(500);   // P38: a board to choose from is always seen whole
      root.classList.toggle("wst-choice", choiceOn);
      /* role=img makes every descendant presentational and the front svg is aria-hidden as
         decoration, so a cow button would be focusable-but-hidden (axe aria-hidden-focus):
         in choice mode the root is a labelled group and the front layer is exposed; the decor
         groups carry their own aria-hidden, so only the cow buttons reach the tree */
      root.setAttribute("role", choiceOn ? "group" : "img");
      front.setAttribute("aria-hidden", choiceOn ? "false" : "true");
      Object.values(cowEls).concat(Object.values(roostEls)).forEach(el=>{
        if(choiceOn){ el.setAttribute("role", "button"); el.setAttribute("tabindex", "0"); el.removeAttribute("aria-hidden"); el.classList.remove("wst-dim"); }
        else { el.removeAttribute("role"); el.removeAttribute("tabindex"); el.setAttribute("aria-hidden", "true"); }
      });
    },
    /* click / Enter / Space on a cow → fn(id); the mode itself is st.choice(on) */
    onCow(fn){ cowHandler = fn; },
    /* ── P6d: bars on the stage ── */
    /* the cow's floating info box (HTML inside a foreignObject in the cow group, so it follows
       the cow through fits and pans); empty html hides it */
    info(id, html){
      const el = cowEls[id]; if(dead || !el) return;
      const fo = el.querySelector(".wst-info"), box = fo && fo.firstElementChild;
      if(!fo) return;
      if(!html){ fo.style.display = "none"; box.innerHTML = ""; return; }
      box.innerHTML = html; fo.style.display = "";
      /* P37: a third bar (an occupied animal's get-in chance) needs more than the 104 units the box
         was cut for: grow it upward from the same bottom edge, never shrink below the original */
      if(!fo.dataset.y0){ fo.dataset.y0 = fo.getAttribute("y"); fo.dataset.h0 = fo.getAttribute("height"); }
      const h0 = +fo.dataset.h0, need = Math.max(h0, Math.ceil(box.offsetHeight || 0));
      fo.setAttribute("height", need); fo.setAttribute("y", +fo.dataset.y0 - (need - h0));
    },
    /* your own bars in the stage corner; empty hides */
    you(html){ if(dead) return; you.innerHTML = html || ""; you.hidden = !html; },
    /* ── the roost pick (P6b) ── */
    onRoost(fn){ roostHandler = fn; },
    roostPerch(id){ return roostPerch(id); },
    labelRoost(id, text, tag){
      const el = roostEls[id], r = roosts[id]; if(dead || !el) return;
      if(text) el.setAttribute("aria-label", text);
      if(tag !== undefined){ r.tag = tag; tagFit(el, tag, r.k < 1, Object.keys(roosts).indexOf(String(id))); }
    },
    selectRoost(id){
      if(dead) return;
      Object.values(roostEls).forEach(el=> el.classList.toggle("wst-sel", el.dataset.roost === String(id)));
    },
    /* P18: circle in the sky between roosts while the player has not picked one */
    async hover(x, y, ms){ if(dead) return; st.pose("flap"); await st.arcTo(x, skyOver(x, y), ms || 1200, EASE.drift); },
    perchOf(id){ const r = roosts[id]; return r ? roostPerch(id) : null; },
    /* fly to a roost and hang there (the pick beat); instant under reduced motion */
    async goRoost(id, ms){
      const r = roosts[id]; if(dead || !r) return;
      nearRoost = id;
      const p = roostPerch(id);
      st.pose("flap");
      await st.arcTo(p.x, p.y, ms || 900, EASE.act);
      if(dead) return;
      st.pose("tuck");
    },
    /* cut: drop every pending beat timer (a sleep inside confront / yield / shuffle never
       resolves, so an abandoned choreography stops where it is); the stage itself lives on.
       The engine calls it on a tap-to-skip so the standoff's late pulse and shake never fire. */
    cut(){
      if(dead) return;
      timers.forEach(e=>{ if(e.h) clearTimeout(e.h); }); timers.clear();
      bat.classList.remove("wst-wobble");   // P38: its removal timer was one of those just dropped
    },
    /* accessible name (and, optionally, the desktop tag text) for a cow; the engine owns
       the words, so every number in them comes from bat-data.js */
    label(id, text, tag){
      const el = cowEls[id], c = cows[id]; if(dead || !el) return;
      if(text) el.setAttribute("aria-label", text);
      if(tag !== undefined){ c.tag = tag; syncTag(id); }
    },
    /* selection halo (amber pselHalo ring); a new selection undims a committed board */
    select(id){
      if(dead) return;
      Object.values(cowEls).forEach(el=>{
        el.classList.toggle("wst-sel", el.dataset.cow === id);
        el.classList.remove("wst-dim");
        if(!el.__declHover){ el.__declHover = 1; el.addEventListener("pointerenter", declutter); el.addEventListener("pointerleave", declutter); }
      });
      declutter();
    },
    /* commit: keep the selected cow lit, fade every other cow to .35 */
    commit(id){
      if(dead) return;
      st.select(id);
      Object.values(cowEls).forEach(el=> el.classList.toggle("wst-dim", el.dataset.cow !== id));
      /* P36: on a phone (slice host) the camera frames the committed animal and the hover point at
         its head, so a standoff at the end of the herd is not cut off at the frame's edge. A no-op
         where the whole composition is visible (desktop). */
      if(cows[id]) st.look(cows[id].x - 30, 700);
    },
    /* fly from wherever the bat is to the hover point beside the cow (the wound side), a low
       arc: a drift crest that leads into the act approach (≈ ms total, default 900) */
    async approach(id, ms){
      const c = cows[id]; if(dead || !c) return;
      ms = ms || 900;
      nearCow = id;
      zoomOut(500);
      const hx = c.neck.x + HOVER.dx, hy = c.perch.y + HOVER.dy;
      const mx = batX + (hx - batX)*0.5, my = Math.min(batY, hy) - Math.max(40, Math.abs(hx - batX)*0.18);
      st.pose("flap");
      await st.batTo(mx, my, Math.round(ms*0.5), EASE.drift, 140);
      await st.batTo(hx, hy, Math.round(ms*0.5) + 140, EASE.act);
    },
    /* the standoff: s-meet (0 ms) the resident un-tucks and lifts its head; s-rear (+700 ms)
       full flare + the crimson pulse ring + a camera shake; resolves at +1400 ms (at once
       under reduced motion, in the flared state) */
    async confront(id){
      const r = resEls[id]; if(dead || !r) return;
      r.classList.remove("wst-hidden");
      setRival(id, "");
      await sleep(700);
      if(dead) return;
      setRival(id, "flare"); st.pulse(id); st.shake();
      await sleep(700);
    },
    /* chased off: the player wobbles and is knocked back along a low, flat arc into the
       grass on the wound side (the flung variant), dust, tuck; the resident re-tucks.
       id defaults to the cow last approached. */
    async rebuff(id){
      if(dead) return;
      id = id || nearCow;
      const c = cows[id];
      /* P38: a lost shove (the camera is still punched in from the wing-off) is a big moment: she rears
         (crimson ring, flecks, the scene's one flash), you tumble out with a trail. A refused share is
         the small version. Dust and a thud shake on landing either way, then the camera eases out. */
      const fight = fightId !== null && zoomed();
      if(fight) zoomHold = performance.now() + 1100;
      fightId = null; barZoom = false; releaseStatic();
      // a phone's frame is narrow: the knock-back would leave it, so the camera eases out as you tumble
      if(fight && !meetNow){ zoomHold = 0; zoomOut(650, true); }
      /* the blow lands on your bat (on the pasture the animal you lost at walks off at the same moment) */
      if(c){ const r = resAt(id); hit(batX + (r.x - batX) * .3, batY + (r.y - batY) * .3, fight ? "big" : "small", {ring:CRIMSON, spread:[-2.6, -.2]}); }
      if(fight) setRival(id, "flare");
      trail(move, 0, 0, 980);
      st.pose("wobble");
      const gx = batX - 130, gy = c ? c.y - 4 : batY + 40;
      await st.batTo(batX - 45, batY - 28, 320, EASE.act, 60);
      await st.batTo(gx, gy, 640, EASE.drift);
      if(dead) return;
      puff.setAttribute("transform", `translate(${gx},${gy + 8})`);
      puff.classList.remove("wst-go"); void puff.getBoundingClientRect(); puff.classList.add("wst-go");
      hit(gx, gy + 6, "small", {dust:true, ring:FX_DUST, squash:.35});
      st.pose("tuck");
      if(c) setRival(id, "tuck");
      zoomHold = 0; zoomOut(900, true);
    },
    /* the resident departs (displacement win, or it leaves during a wait): flaps up and away
       off the top of the frame over 1.8 s, then hides; the cow reads as free (halo green) */
    async yield(id){
      const r = resEls[id], c = cows[id], el = cowEls[id]; if(dead || !r) return;
      r.classList.remove("wst-hidden");
      el.classList.remove("wst-occ", "wst-slow", "wst-cofeed");
      c.occupied = false; syncTag(id);
      /* P38: a won shove (the camera is still punched in from the wing-off) is a big moment: the hit
         lands between you, she lifts away with a speed trail, green motes rise off the wound, and the
         camera eases back out while she climbs. A resident that simply leaves (the wait) stays quiet. */
      const fight = fightId !== null && zoomed();
      fightId = null; barZoom = false; releaseStatic();
      if(fight){
        const p = between(id), a = resAt(id);
        hit(p.x, p.y, "big", {color:FX_GOLD, ring:PAPER});
        addFx({kind:"motes", at:performance.now() + 120, life:1400, x:a.x, y:a.y, n:9, color:FX_GREEN, seed:seed()});
        trail(r, a.x, a.y, 1500, PAPER, 2);
        zoomHold = performance.now() + 700;
        later(700, ()=> zoomOut(1100, true));
      }
      setRival(id, "flap");
      setRes(id, 240, -520, 1800, EASE.drift);
      await sleep(1800);
      if(dead) return;
      r.classList.add("wst-hidden");
      setRes(id, 0, 0, 0); setRival(id, "tuck");
    },
    /* tolerated join: the resident steps 26 units aside in three bobs and tucks again; the
       player's bead lights at the wound (two feeding beads) once the step is done */
    async shuffle(id){
      const el = cowEls[id]; if(dead || !el) return;
      setRival(id, "tuck");
      for(const s of SHUFFLE){
        setRes(id, s[0], s[1], 125, EASE.act);
        await sleep(130);
        if(dead) return;
      }
      el.classList.add("wst-cofeed");
    },
    /* P37 the wing-off: your bat closes in beside the resident and both flare, face to face (the
       existing rigs and poses only). Instant under reduced motion. */
    async faceoff(id){
      const c = cows[id], r = resEls[id]; if(dead || !c) return;
      if(r){ r.classList.remove("wst-hidden"); setRes(id, 0, 0, 0); }
      setRival(id, "flare");
      st.pose("flare");
      nearCow = id;
      /* P38 (PLAN item 1): the camera punches in on the pair (expo ease) and holds while the bar runs,
         so the most dramatic moment in the game is no longer the smallest thing on screen. The bats
         meet on a small hit. */
      const fx0 = c.neck.x + HOVER.dx * 0.55, fy0 = c.perch.y + HOVER.dy * 0.45, ra = resAt(id);
      if(!reduced){ fightId = id; zoomHold = performance.now() + 9000; }
      /* 12/8 (audit row 2): a phone runs the bar closer in (PHONE_Z.bar) until barEnd(); under reduced motion a
         phone gets the same close-up as one static frame (a laptop under reduced motion never zooms, as before) */
      barZoom = !meetNow;
      const qx = (fx0 + ra.x) / 2, qy = (fy0 + ra.y) / 2 - 8;
      if(reduced){ if(!meetNow){ rz = {z:PHONE_Z.bar, q:{x:qx, y:qy}}; staticCam(); } }
      else zoomTo(qx, qy, fightZ(), 620);
      await st.batTo(fx0, fy0, 260, EASE.act);
      if(dead) return;
      const p = between(id);
      hit(p.x, p.y, "small");
    },
    /* the tap: a quick dart at the resident and back. P38 (PLAN item 4): how = "in" (the tap landed in
       the green: gold flecks, a ring, a punch and a shake on the contact frame) or "out" (a soft puff
       of dust and a nudge). The crimson pulse ring stays the engine's. */
    /* 12/8 (audit row 2): the bar is over (a tap, or the window ran out). A phone eases the camera back from
       PHONE_Z.bar to PHONE_Z.result over ms (default 300), inside the engine's hold BEFORE the result plays,
       so the knock-back stays in frame. Reduced motion: the static close-up steps to the same zoom. */
    barEnd(ms){
      if(dead || !barZoom) return;
      barZoom = false;
      if(reduced){ if(rz){ rz.z = PHONE_Z.result; staticCam(); } return; }
      if(fightId !== null && zoomed() && zm.q1) zoomTo(zm.q1.x, zm.q1.y, fightZ(), ms || 300);
    },
    async lunge(id, how){
      const c = cows[id]; if(dead || !c) return;
      const x0 = batX, y0 = batY;
      await st.batTo(x0 + 18, y0 + 6, 80, EASE.act);
      if(dead) return;
      const p = between(id);
      if(how === "in") hit(p.x, p.y, "medium", {color:FX_GOLD, ring:FX_GOLD});
      else hit(p.x, p.y, "small", {dust:true, ring:FX_DUST});
      await st.batTo(x0, y0, 220, EASE.soft);
    },
    /* the wait beat: the resident's feeding bead pulses at half speed */
    slowDrips(id){
      const el = cowEls[id]; if(dead || !el) return;
      el.classList.add("wst-slow");
    },
    /* the stage x range visible in the frame right now: the whole (possibly widened) viewBox
       on meet hosts, else the band the camera is looking at (clamped to the composition) */
    visibleX(){
      const visW = cw / scale;
      if(!(visW < VW)) return [vbX, vbX + vbW];
      const cx = Math.max(visW/2, Math.min(VW - visW/2, lookX));
      return [cx - visW/2, cx + visW/2];
    },
    /* fly back to the snag and hang: a soft lift-off (heavy = anticipate: a sag, then the
       climb) that leads straight into the long drift glide (no crest hang), then the settle
       onto the snag with act */
    async home(ms, heavy){
      if(dead) return;
      ms = ms || 2300;
      zoomOut(800);
      st.pose("flap");
      await st.batTo(batX - 120, batY - 140, Math.round(ms*0.35), heavy ? EASE.anticipate : EASE.soft, Math.min(150, ms*0.08));
      /* REVAMP 2026-12: under a tree the last glide comes in low from the open side, not down through the leaves */
      const IN = RO.dx !== undefined ? [62, 4] : [40, -60];
      await st.batTo(PERCH.x + IN[0], PERCH.y + IN[1], Math.round(ms*0.45), EASE.drift, Math.min(100, ms*0.05));
      await st.batTo(PERCH.x, PERCH.y, Math.round(ms*0.20), EASE.act);
      st.pose("tuck");
    },
    /* into the dark: the perched bat fades */
    settle(){
      if(dead) return;
      st.pose("tuck");
      move.classList.add("wst-dark");
    },
    /* one composed static frame for reduced motion: bat on the target cow, blood if fed */
    still(id, fed){
      const c = cows[id]; if(dead || !c) return;
      zoomOut(0);
      st.look("herd", 0);
      nearCow = id;
      setMove(c.perch.x, c.perch.y, 0); st.pose("tuck");
      if(fed) st.blood(id);
    },
    /* REVAMP 12/8 (visual audit row 4): the death beat, on the roost stage under the death card.
       1. 0 ms: the sky drains toward ink (beatDrain, 900 ms, drift).
       2. 260 ms: your bat lets go of the branch (folded) and drops out of the frame (620 ms, a gravity ease-in).
       3. 820 ms: the engine's words come up large over the stage: o = {head, num, line} (the head, the one big
          number, its sentence; every word from bat-copy.js). The bat is gone from the branch (hidden) at 900 ms.
       About 1.2 s in all, presentation only (nothing waits on it; the card's own button leaves at any time).
       Reduced motion: the end frame at once. A second call shows the end frame (the bat already fell). */
    fall(o){
      if(dead) return;
      o = o || {};
      const again = /^fall/.test(root.dataset.moment || "");
      const words = beatWords("fall", o), drain = beatDrain();
      if(o.head) root.setAttribute("aria-label", [o.head, o.line].filter(Boolean).join(" "));
      const end = ()=>{ move.style.visibility = "hidden"; root.dataset.moment = "fall-end"; };
      root.dataset.moment = "fall";
      if(reduced || again){ drain.classList.add("wst-on"); words.classList.add("wst-on"); end(); return; }
      void drain.offsetWidth; drain.classList.add("wst-on");
      zoomTo(batX, batY - 30, BEAT_Z.fall, 520);   // a slow push in on your bat (a laptop frame shows it small)
      later(260, ()=>{
        st.pose("tuck");
        setMove(batX + 6, batY + 300, 620, "cubic-bezier(.55,0,.9,.45)");
      });
      later(820, ()=> words.classList.add("wst-on"));
      later(900, end);
    },
    /* REVAMP 12/8 (audit row 4): the rescue beat, on the roost stage over the rescue card.
       1. The roost-mate who saves you flies in wide, from high over the open sky on her side (a drift glide that
          ends a wingspan out from you, so the two shapes never touch), flares her wings to land (the act settle)
          and hangs beside your bat with her feet on the roost (FRIEND_AT), 1000 ms.
       2. A short stream of blood drops crosses from her mouth to yours (the drops painter: 8 drops, 1000 ms).
       About 1.9 s, presentation only. Reduced motion: the end frame (the two bats side by side), no drops.
       o.aria (optional) names the moment for screen readers (the engine's own words). */
    rescue(o){
      if(dead) return;
      o = o || {};
      const fa = (!roostsIn && FRIEND_AT[roostKey]) || {dx:FRIEND_DX, dy:0}, side = fa.dx < 0 ? -1 : 1;
      const f = friendRig(), hx = batX + fa.dx, hy = batY + fa.dy;
      if(o.aria) root.setAttribute("aria-label", o.aria);
      root.dataset.moment = "rescue";
      const end = ()=>{ f.hung = true; friendPose("tuck"); root.dataset.moment = "rescue-end"; };
      /* the camera comes in on the pair (a laptop frame shows two hanging bats at a few px); reduced motion: the
         same close-up as one static frame */
      const q = {x: (batX + hx) / 2, y: (batY + hy) / 2 - 6};
      if(reduced){ rz = {z:BEAT_Z.rescue, q}; staticCam(); }
      else zoomTo(q.x, q.y, BEAT_Z.rescue, 700);
      if(reduced || friend.hung){ setFriend(hx, hy, 0); end(); return; }
      f.hung = false; friendPose("flap");
      const fp = fa.path;   // the leftover sweep (12/8): this roost's own fly-in (FRIEND_AT), else the first one
      const at2 = (pt)=> [hx + side * pt[0], hy + pt[1]];
      const p0 = fp ? at2(fp.from) : [hx + side * 320, hy - 140], p1 = fp ? at2(fp.via) : [hx + side * 74, hy - 40];
      setFriend(p0[0], p0[1], 0);   // out over the open sky on her side
      void f.g.getBoundingClientRect();   // apply the start with no transition, so the glide starts there
      setFriend(p1[0], p1[1], 700, EASE.drift);   // a wingspan out from you: the spread wings stay clear
      if(fp){
        const p2 = at2(fp.land);
        later(700, ()=>{ friendPose("flare"); setFriend(p2[0], p2[1], 160, EASE.act); });   // the landing flare, clear of you
        later(860, ()=>{ f.hung = true; friendPose("tuck"); setFriend(hx, hy, 140, EASE.act); });   // wings folded, her feet take the perch
      } else {
        later(700, ()=>{ friendPose("flare"); setFriend(hx, hy, 300, EASE.act); });   // the landing flare, wings up
        later(860, ()=>{ f.hung = true; friendPose("tuck"); });   // the wings fold as her feet take hold, before they could reach you
      }
      later(1000, ()=>{
        end();
        addFx({kind:"drops", at:performance.now() + 60, life:1000, n:8, gap:65, travel:520, r:3.2, sag:18,
               x0:hx - side * 3, y0:hy + MOUTH_DY, x1:batX + side * 3, y1:batY + MOUTH_DY});
      });
    },
    destroy(){
      if(dead) return;
      dead = true;
      stop();
      if(resizeRaf){ cancelAnimationFrame(resizeRaf); resizeRaf = 0; }
      timers.forEach(e=> clearTimeout(e.h)); timers.clear();
      listeners.forEach(([t, k, f])=> t.removeEventListener(k, f)); listeners.length = 0;
      if(ro){ ro.disconnect(); ro = null; }
      FXL.length = 0; SHK.length = 0;
      cowHandler = null;
      if(root.parentNode) root.parentNode.removeChild(root);
    },
  };
  return st;
}

window.WydStage = {mount, EASE, DY, COW_SLOTS, SNAG_PERCH, ROOSTS, FRIEND_AT, LOOK_ROOST, PARALLAX, RIVAL_OFFSET, HOVER, HIT_PX, COW_POSES, COW_PICK, TIER_SHAPE, TREES, backAt};
})();
