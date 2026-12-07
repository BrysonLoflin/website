/* bat-stage.js: NIGHT FLIGHT P3b (2026-09-02) + P4 cow board: the silhouette stage.
   The approved look (anim_prototypes/style-2-svg-silhouette.html, brightened grade) as a
   mountable component. Three layers inside one .wyd-stage host:
     svg.wst-back    sky gradient, stars, moon + halo + craters, clouds, the two hills, ground
     canvas.wst-atmo ground fog, fireflies (calm nights), rain (storm/squall), light grain,
                     the dusk / night / dawn tint (one rAF loop, paused on document.hidden)
     svg.wst-front   roost snag, grass, the cows (#cowShape at .62/.85/1.08, one per board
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
/* P25 finding 2: the tag under an occupied animal used to read "· occupied", which players read
   as "taken". The sentence lives in bat-copy.js like every other line the player can read. */
const OCC_TAG = ()=> (typeof COPY !== "undefined" && COPY.occTag) || "";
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
function planes(storm){
  return PLANES.map(p=>{
    const d = deckle(p[0], p[1], p[2], p[3], p[4]);
    return `<g class="wst-plane">` +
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
/* the hollow tree (land units, base on y 470; the bat hangs under the right branch's tip) */
const SNAG = "M70,470 C78,420 84,370 82,320 C80,290 70,270 54,248 L62,244 C76,260 86,276 92,296 C96,270 104,248 118,230 L126,236 C112,258 104,280 102,306 C112,292 128,282 150,278 L152,286 C130,292 114,304 106,326 C104,370 108,420 118,470 Z";
const SNAG_HOLE = '<ellipse class="wst-hollow" cx="94" cy="382" rx="7" ry="13"/>';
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

/* the cow: one drawn shape facing left, hooves on y 0, about 176 x 86 at scale 1. The tail is a
   filled taper (so the <use> fill paints all of it); .wst-rim is the moonlit edge along the back. */
const COW_BODY = "M-100,-50 C-101,-42 -97,-35 -90,-34 C-84,-33 -78,-37 -72,-43 C-66,-46 -60,-44 -56,-40 " +
  "C-53,-38 -51,-36 -50,-33 L-50,0 L-42,0 L-41,-22 L-38,-22 L-36,0 L-28,0 L-27,-31 " +
  "C-10,-35 18,-35 34,-32 L36,0 L44,0 L46,-24 L50,-24 L55,0 L64,0 L65,-27 " +
  "C70,-38 75,-49 75,-61 C75,-72 68,-79 56,-81 C30,-85 -20,-83 -44,-77 " +
  "C-54,-75 -62,-71 -68,-65 C-74,-63 -80,-63 -86,-63 C-94,-62 -100,-57 -100,-50 Z";
const COW_SHAPE =
  `<path d="${COW_BODY}"/>` +
  '<path d="M-84,-62 C-80,-70 -74,-72 -70,-70 C-73,-66 -77,-63 -84,-62 Z"/>' +
  '<path d="M-88,-63 C-90,-70 -88,-75 -84,-77 C-85,-72 -84,-68 -82,-64 Z"/>' +
  '<path d="M72,-64 C79,-51 81,-35 79,-19 L81,-19 C83,-36 81,-53 75,-65 Z"/>' +
  '<path d="M80,-23 C85,-18 85,-10 81,-6 C77,-9 76,-16 80,-23 Z"/>' +
  '<path class="wst-rim" d="M-86,-63 C-80,-63 -74,-63 -68,-65 C-62,-71 -54,-75 -44,-77 C-20,-83 30,-85 56,-81 C68,-79 75,-72 75,-61"/>';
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
   the back, neck = the bite, the halo under the hooves, the tag above the back. */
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
const SNAG_PERCH = {x:150, y:300};    // where the player bat hangs at dusk (under the tree's right branch)
/* P5 roost silhouettes. The hollow is the tree; the outpost is the tree mirrored and shrunk about
   its base; the mango hollow is the tree widened plus a second, smaller mirrored trunk; the
   culvert and the barn are straight-edged cuts with an opening the bat hangs in front of. The
   outpost and mango perches are the snag's perch run through their transforms. The main shape
   keeps class wst-snag (run-p5 checks for it). */
const HOLE = "#22375a";
const ROOSTS = {
  snag:    { perch:{x:150, y:300},
             svg:`<path class="wst-snag" d="${SNAG}"/>${SNAG_HOLE}` },
  outpost: { perch:{x:65, y:317},    // (200 - .9x, 470 + .9(y - 470))
             svg:`<g transform="translate(200,470) scale(-0.9,0.9) translate(0,-470)"><path class="wst-snag" d="${SNAG}"/>${SNAG_HOLE}</g>` },
  mango:   { perch:{x:165, y:280},   // (100 + 1.3(x - 100), 470 + 1.12(y - 470))
             svg:`<g transform="translate(100,470) scale(1.3,1.12) translate(-100,-470)"><path class="wst-snag" d="${SNAG}"/>${SNAG_HOLE}</g>` +
                 `<path class="wst-sil" d="${SNAG}" transform="translate(262,470) scale(-0.6,0.7) translate(0,-470)"/>` },
  culvert: { perch:{x:128, y:428},
             svg:`<rect class="wst-snag" x="40" y="380" width="28" height="90"/>` +
                 `<rect fill="${HOLE}" x="68" y="411" width="104" height="35"/>` +
                 `<rect class="wst-sil" x="68" y="402" width="110" height="9"/><rect class="wst-sil" x="68" y="446" width="110" height="9"/>` +
                 `<rect class="wst-sil" x="172" y="396" width="8" height="20"/><rect class="wst-sil" x="172" y="440" width="8" height="20"/>` +
                 `<rect class="wst-sil" x="40" y="466" width="140" height="6"/>` },
  barn:    { perch:{x:111, y:414},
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
  const RO = ROOSTS[roostKey], PERCH = RO.perch;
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
     phone's herd compression (fitCows) can be recomputed from it on every layout. */
  cowsIn.forEach((c, i)=>{
    const t = COW_SLOTS[c.tier] || COW_SLOTS.steer;
    const x0 = (slots && typeof slots[i] === "number") ? slots[i] : t.x + shift;
    cows[c.id] = {id:c.id, tier:c.tier, x:x0, want:x0, y:t.y, s:t.s, halo:t.halo, tagY:t.tagY,
      perch:{x:x0 + (t.perch.x - t.x), y:t.perch.y}, neck:{x:x0 + (t.neck.x - t.x), y:t.neck.y}, tag:t.tag,
      occupied:!!c.occupied, occupant:c.occupant || null};
  });

  /* ── DOM ── */
  const root = document.createElement("div");
  root.className = "wyd-stage" + (reduced ? " wst-static" : "");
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
  const moonG = moon === "dark" ? "" :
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
  const back = document.createElementNS(NS, "svg");
  back.setAttribute("class", "wst-back");
  back.setAttribute("viewBox", `0 0 ${VW} ${VH}`);
  back.setAttribute("preserveAspectRatio", par);
  back.setAttribute("aria-hidden", "true");
  back.innerHTML = `
    <defs>
      <linearGradient id="wst-sky-${u}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${SKY_Y2}">
        <stop offset="0"   stop-color="${storm ? "#0c121d" : "#101a2e"}"/>
        <stop offset="${SKY_MID}" stop-color="${storm ? "#18243a" : "#22385a"}"/>
        <stop offset="1"   stop-color="${storm ? "#2b3c58" : "#4f6f99"}"/>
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
    ${moonG}
    ${clouds}
    <g class="wst-land" transform="translate(0,${DY})">
      ${planes(storm)}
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
    const rx = c.perch.x - c.x + RIVAL_OFFSET.x, ry = c.perch.y - c.y + RIVAL_OFFSET.y;
    const nx = c.neck.x - c.x, ny = c.neck.y - c.y;
    return `<g class="wst-cow${c.occupied ? " wst-occ" : ""}" data-cow="${c.id}" data-tier="${c.tier}" transform="translate(${c.x},${c.y})" aria-hidden="true">
      <ellipse class="wst-hit" cx="0" cy="${(-44*c.s).toFixed(1)}" rx="${c.halo.rx}" ry="${(50*c.s).toFixed(1)}" fill="transparent"/>
      <ellipse class="wst-halo-ring" cx="0" cy="2" rx="${c.halo.rx}" ry="${c.halo.ry}" fill="none" stroke="${haloStroke}" stroke-width="2"/>
      <g class="wst-breathe"><use class="wst-cowshadow" href="#wst-cow-${u}" transform="translate(3,2) scale(${c.s})"/><use class="wst-cowsil" href="#wst-cow-${u}" transform="scale(${c.s})"/></g>
      <g class="wst-res${c.occupied ? "" : " wst-hidden"}">
        <g class="wst-bat wst-rival wst-tuck" transform="translate(${rx},${ry}) scale(.75)">${RIG}</g>
        <circle class="wst-bead" cx="${nx}" cy="${ny}" r="4"/>
      </g>
      <circle class="wst-bead wst-bead-you" cx="${nx}" cy="${ny}" r="4"/>
      <text class="wst-tag" x="0" y="${c.tagY}">${c.tag}${c.occupied ? " " + OCC_TAG() : ""}</text>
      <circle class="wst-pulse" cx="0" cy="${py.toFixed(1)}" r="${pr.toFixed(1)}"/>
      <foreignObject class="wst-info" x="-185" y="${(c.tagY - 118).toFixed(0)}" width="370" height="104" style="display:none"><div xmlns="http://www.w3.org/1999/xhtml" class="wst-infobox"></div></foreignObject>
    </g>`;
  }).join("");
  const front = document.createElementNS(NS, "svg");
  front.setAttribute("class", "wst-front");
  front.setAttribute("viewBox", `0 0 ${VW} ${VH}`);
  front.setAttribute("preserveAspectRatio", par);
  front.setAttribute("aria-hidden", "true");
  front.innerHTML = `
    <defs>
      <g id="wst-cow-${u}">${COW_SHAPE}</g>
      <radialGradient id="wst-vig-${u}" cx=".5" cy=".45" r=".75">
        <stop offset=".55" stop-color="rgba(2,5,10,0)"/>
        <stop offset="1"  stop-color="rgba(2,5,10,.5)"/>
      </radialGradient>
    </defs>
    <g class="wst-zoom">
    <g class="wst-camera">
    <g class="wst-pan wst-pan-front">
      <g class="wst-land" transform="translate(0,${DY})">
        ${roostsIn ? "" : `<g class="wst-roost" aria-hidden="true">${RO.svg}</g>`}
        ${Object.values(roosts).map(r=> `<g class="wst-roostpick" data-roost="${r.id}" transform="translate(${r.x - RP.cx},0)" aria-hidden="true">
          <ellipse class="wst-hit" cx="${RP.cx}" cy="380" rx="118" ry="112" fill="transparent"/>
          <ellipse class="wst-halo-ring" cx="${RP.cx}" cy="${RP.base + 2}" rx="112" ry="14" fill="none" stroke="#67c09b" stroke-width="2"/>
          <g class="wst-roostsil">${ROOSTS[r.sil].svg}</g>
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
  /* where the player bat hangs at a picked roost (land units), following the roost's scale */
  function roostPerch(id){
    const r = roosts[id]; if(!r) return {x: PERCH.x, y: PERCH.y};
    const p = ROOSTS[r.sil].perch;
    return {x: r.x - RP.cx + p.x * r.k + (1 - r.k) * 0, y: RP.base + (p.y - RP.base) * r.k};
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
    el.querySelector(".wst-tag").textContent = c.tag + (c.occupied ? " " + OCC_TAG() : "");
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
    if(fightId !== null && zm.z1 > 1.001){ const z = faceoffZ(); if(zm.ms) zm.z1 = z; else { zm.z0 = zm.z1 = z; } }
    scale = meet ? Math.min(w/W, h/VH) : Math.max(w/W, h/VH);
    ox = (w - W*scale)/2 - vx*scale; oy = meet ? (h - VH*scale)/2 : h - VH*scale;
    vbX = vx; vbW = W;
    fitCows();
    fitRoosts();
    // rain covers the whole visible viewBox (the flanks too on wide hosts)
    if(rain.length && W !== rainW){ rainW = W; rain.forEach(r=>{ r.x = rnd(vx - 80, vx + W + 40); }); }
    // an in-flight camera pan keeps its remaining time instead of snapping to the target
    const left = (panT0 && panMs) ? Math.max(0, panMs - (performance.now() - panT0)) : 0;
    applyLook(left);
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
      gr.addColorStop(0, `rgba(150,175,205,${f.a})`); gr.addColorStop(1, "rgba(150,175,205,0)");
      ctx.fillStyle = gr;
      ctx.save(); ctx.translate(x, y); ctx.scale(1, f.ry/f.rx); ctx.beginPath();
      ctx.arc(0, 0, f.rx, 0, 6.2832); ctx.fill(); ctx.restore();
    }
    // fireflies: amber blinks, slow wander (calm nights only)
    for(const f of flies){
      const a = Math.max(0, Math.sin(t*f.w + f.ph));
      if(a < .05) continue;
      const x = f.x + Math.sin(t*0.23 + f.ph)*f.vx, y = f.y + Math.cos(t*0.19 + f.ph)*f.vy;
      ctx.fillStyle = `rgba(232,173,100,${(a*a*.85).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, f.r, 0, 6.2832); ctx.fill();
      ctx.fillStyle = `rgba(232,173,100,${(a*a*.18).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, f.r*3, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
    // rain: slanted streaks (storm / squall), screen space
    if(rain.length){
      ctx.lineWidth = 1; ctx.lineCap = "round";
      for(const r of rain){
        r.y += r.v*dt; r.x += r.v*dt*0.18;
        if(r.y > VH + 30){ r.y = rnd(-60, -10); r.x = rnd(vbX - 80, vbX + vbW + 40); }
        ctx.strokeStyle = `rgba(190,215,235,${r.a})`;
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
    if(lift > .002){ ctx.fillStyle = `rgba(200,210,230,${lift.toFixed(3)})`; ctx.fillRect(-VW, -VH, VW*3, VH*3); }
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
  const resAt = id=>{ const c = cows[id]; return c ? {x: c.perch.x + RIVAL_OFFSET.x, y: c.perch.y + RIVAL_OFFSET.y - 4} : {x: batX, y: batY}; };
  const between = id=>{ const r = resAt(id); return {x: (batX + r.x) / 2, y: (batY + r.y) / 2}; };
  /* how far the wing-off punches in: the visible band down to about 400 x 150 land units */
  function faceoffZ(){
    const F = frameBox();
    return Math.max(1, Math.min(2.4, F.hw * 2 / 400, F.hh * 2 / 150));
  }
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
    if(o.dust) addFx({kind:"dust", at:now, life:800, x, y: y + (o.dustDy || 0), n:12, speed:.12, size:9, alpha:.42, color:DUST, seed:seed()});
    if(L.flash) addFx({kind:"flash", at:now, life:220, peak:L.flash});
    const amp = o.shake || L.shake;
    if(amp) SHK.push({at:now, amp, dur:L.shakeMs + (o.shake ? 80 : 0), s:Math.random() * 100});
    if(L.punch){ punchAt = now; punchAmt = L.punch; }
    camNow = -1;
  }
  /* ?debug=stage: the live effect kinds and the camera, for the tests */
  if(DEBUG) window.__wstFx = ()=> ({fx: FXL.map(o=> o.kind), shakes: SHK.length, zoom: zm.z1, cam: CAM, fight: fightId,
    box: [cw, ch, root.clientWidth, root.clientHeight], vb: front.getAttribute("viewBox"), bat: [batX, batY],
    sprites: sprOn, poses: sprites.map(r=> r.pose)});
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
      const pose = cl.contains("wst-flare") ? "flare" : cl.contains("wst-tuck") ? ((!r.rival && atRoost()) ? "hang" : "crouch")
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
      el.style.transition = "opacity 700ms ease, transform 700ms ease";
      el.style.transformOrigin = "center";
      el.style.opacity = "0";
      el.style.transform = "translate(-26px, 4px)";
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
      hit(x, y + 6, "small", {dust:true, ring:DUST, squash:.35, shake:5});   // kicked off is a medium beat (PLAN restraint rule): one shake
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
    async hover(x, y, ms){ if(dead) return; st.pose("flap"); await st.arcTo(x, y, ms || 1200, EASE.drift); },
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
      });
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
      fightId = null;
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
      hit(gx, gy + 6, "small", {dust:true, ring:DUST, squash:.35});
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
      fightId = null;
      if(fight){
        const p = between(id), a = resAt(id);
        hit(p.x, p.y, "big", {color:GOLD, ring:PAPER});
        addFx({kind:"motes", at:performance.now() + 120, life:1400, x:a.x, y:a.y, n:9, color:GREEN, seed:seed()});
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
      zoomTo((fx0 + ra.x) / 2, (fy0 + ra.y) / 2 - 8, faceoffZ(), 620);
      await st.batTo(fx0, fy0, 260, EASE.act);
      if(dead) return;
      const p = between(id);
      hit(p.x, p.y, "small");
    },
    /* the tap: a quick dart at the resident and back. P38 (PLAN item 4): how = "in" (the tap landed in
       the green: gold flecks, a ring, a punch and a shake on the contact frame) or "out" (a soft puff
       of dust and a nudge). The crimson pulse ring stays the engine's. */
    async lunge(id, how){
      const c = cows[id]; if(dead || !c) return;
      const x0 = batX, y0 = batY;
      await st.batTo(x0 + 18, y0 + 6, 80, EASE.act);
      if(dead) return;
      const p = between(id);
      if(how === "in") hit(p.x, p.y, "medium", {color:GOLD, ring:GOLD});
      else hit(p.x, p.y, "small", {dust:true, ring:DUST});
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
      await st.batTo(PERCH.x + 40, PERCH.y - 60, Math.round(ms*0.45), EASE.drift, Math.min(100, ms*0.05));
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

window.WydStage = {mount, EASE, DY, COW_SLOTS, SNAG_PERCH, ROOSTS, LOOK_ROOST, PARALLAX, RIVAL_OFFSET, HOVER, HIT_PX};
})();
