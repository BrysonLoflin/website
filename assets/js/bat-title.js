/* bat-title.js: the NIGHT FLIGHT title picture in the approved "Cut Moon" look (revamp 2026-12-08).
   A cut-paper moon (moon cream) with the bat in flight across it and, on a ground line inside the moon's
   lower edge, cattle and a bare tree as ink silhouettes. It draws nothing new: the cattle are the stage's
   traced shapes (WydStage.COW_POSES: a steer, the humped prime cow, the calf), the tree is the stage's
   baked tree_outpost.webp and the bat is the stage's baked flight sheet (bat_sil_fly.webp), both
   filled with night ink by one SVG filter. Composition after the mockup revamp12/mockups/1_cut_moon.html.
   Visual only: it reads no game state and never touches the dice. One static SVG; the only motion is
   the bat's wingbeat (the sheet's 16 frames, CSS steps) and a slow bob, both stopped for reduced motion
   (frame 0 then stands as a still frame) and not painted while a run hides the title.
   Replaces the P36 attract scene (a live WydStage mount) in #wyd-diorama. */
(function(){
  "use strict";
  var host = document.getElementById("wyd-diorama");
  if(!host || !window.WydStage || !WydStage.COW_POSES) return;
  var INK = "#0b1221", CREAM = "#ece6d6";
  var COW = WydStage.COW_POSES;
  /* the image folder and cache version, read off this script's own URL (as bat-stage.js does) */
  var src = (document.currentScript && document.currentScript.src) || "";
  var vm = /[?&]v=([\w.]+)/.exec(src), V = vm ? "?v=" + vm[1] : "";
  var IMG = src ? src.replace(/js\/bat-title\.js.*$/, "img/") : "assets/img/";

  /* 1. The frame: a 600 x 540 box, the moon in the middle (its foot below the ground line is ink, so it is cut off) ---- */
  var CX = 300, CY = 300, R = 270;
  var GROUND = CY + 0.72 * R;                 // the ground line, inside the moon's lower edge (mockup: 0.77 r)
  /* a seeded jitter (visual only), so the cut edge is the same on every load */
  function seeded(seed){ var s = seed; return function(){ s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  /* a circle with a slightly uneven edge, as if cut with scissors (the mockup's cutCircle) */
  function cutCircle(cx, cy, r, n, amp, seed){
    var rnd = seeded(seed), pts = [];
    for(var i = 0; i < n; i++){
      var a = i / n * Math.PI * 2, rr = r + (rnd() - 0.5) * 2 * amp;
      pts.push((cx + rr * Math.cos(a)).toFixed(1) + " " + (cy + rr * Math.sin(a)).toFixed(1));
    }
    return "M" + pts.join(" L") + " Z";
  }
  function groundAt(x){ return GROUND + Math.sin(x / 95 + 1.2) * 5 + Math.sin(x / 41) * 1.6; }

  /* 2. The cattle: [pose, x of the shoulder, scale, facing (1 = head left, as traced; -1 = mirrored)] ---- */
  var HERD = [["graze", 160, 0.6, -1], ["prime", 276, 0.66, -1], ["calf", 378, 0.46, 1]];
  /* the tree: tree_outpost.webp (262 x 428 px, the stage draws it 131 x 214 units), trunk near its middle */
  var TREE = {file:"stage/tree_outpost.webp", w:131, h:214, k:0.86, x:452};
  /* the bat: one cell of bat_sil_fly.webp is 415 x 346 px, 8 columns x 2 rows, body at (0.5, 0.54) of the cell */
  var BAT = {file:"bat/bat_sil_fly.webp", cw:415, ch:346, cols:8, rows:2, span:1.32 * R, ax:0.5, ay:0.54};
  var batW = BAT.span * BAT.cw / 342, batH = batW * BAT.ch / BAT.cw;   // 342 = the wings' width inside a cell
  var batX = CX - batW * BAT.ax, batY = CY - 0.3 * R - batH * BAT.ay;

  /* 3. Build the SVG ---- */
  var s = '<svg class="nf-title-art" viewBox="0 0 600 540" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" focusable="false">';
  s += '<defs><filter id="nf-ink" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">' +
       '<feFlood flood-color="' + INK + '"/><feComposite in2="SourceAlpha" operator="in"/></filter>' +
       /* the moon stops just under the ground line, so no cream seam shows at the picture's bottom edge */
       '<clipPath id="nf-sky"><rect width="600" height="' + (GROUND + 24) + '"/></clipPath></defs>';
  /* stars: small cut flecks in the corners, outside the moon */
  [[38, 44, 2.4], [560, 30, 1.8], [584, 214, 2.2], [20, 300, 1.6], [96, 12, 1.6], [548, 330, 1.6], [40, 470, 2]].forEach(function(p, i){
    s += '<path d="' + cutCircle(p[0], p[1], p[2], 8, 0.3, i + 2) + '" fill="' + CREAM + '"/>';
  });
  s += '<path class="nf-moon" clip-path="url(#nf-sky)" d="' + cutCircle(CX, CY, R, 150, 0.9, 11) + '" fill="' + CREAM + '"/>';
  /* the ground: an ink ridge across the moon's lower edge (outside the moon it meets the ink sky) */
  var g = "M0 600 L0 " + groundAt(0).toFixed(1);
  for(var x = 4; x <= 600; x += 4) g += " L" + x + " " + groundAt(x).toFixed(1);
  s += '<path d="' + g + ' L600 600 Z" fill="' + INK + '"/>';
  /* the tree, its trunk on the ground */
  var tw = TREE.w * TREE.k, th = TREE.h * TREE.k;
  s += '<image class="nf-title-tree" href="' + IMG + TREE.file + V + '" x="' + (TREE.x - tw / 2).toFixed(1) + '" y="' + (groundAt(TREE.x) + 4 - th).toFixed(1) +
       '" width="' + tw.toFixed(1) + '" height="' + th.toFixed(1) + '" filter="url(#nf-ink)"/>';
  /* the cattle, feet on the ground (each pose has its feet on y 0) */
  HERD.forEach(function(c){
    var P = COW[c[0]]; if(!P) return;
    var y = groundAt(c[1]) + 2;
    s += '<path class="nf-title-cow" data-pose="' + c[0] + '" d="' + P.d + '" fill="' + INK + '" transform="translate(' + c[1] + ' ' + y.toFixed(1) + ') scale(' + (c[2] * c[3]) + ' ' + c[2] + ')"/>';
  });
  /* the bat: a window one cell wide on the whole sheet; CSS steps the sheet through its 16 frames */
  s += '<g class="nf-title-bob"><g filter="url(#nf-ink)"><svg class="nf-title-bat" x="' + batX.toFixed(1) + '" y="' + batY.toFixed(1) + '" width="' + batW.toFixed(1) + '" height="' + batH.toFixed(1) +
       '" viewBox="0 0 ' + BAT.cw + ' ' + BAT.ch + '" overflow="hidden"><g class="nf-title-fx"><g class="nf-title-fy">' +
       '<image href="' + IMG + BAT.file + V + '" width="' + (BAT.cw * BAT.cols) + '" height="' + (BAT.ch * BAT.rows) + '"/></g></g></svg></g></g>';
  s += '</svg>';
  host.innerHTML = s;
})();
