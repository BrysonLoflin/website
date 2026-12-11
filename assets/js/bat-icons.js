/* bat-icons.js: NIGHT FLIGHT silhouette icons in place of the emoji (revamp 2026-12, "Cut Moon").
   Presentation only. Each known emoji in the game's text is wrapped in
     <span class="nf-ico" data-i="NAME">GLYPH</span>
   and nf-icons.css hides the glyph and paints the icon with a CSS mask. The glyph text stays in the
   DOM, so textContent, the tests and bat-copy.js are unchanged; without this script, or without the
   CSS, the glyph shows as before.
   How: one pass over the page root at load, then a MutationObserver on it. The observer looks only at
   the nodes that changed, skips text that has no known glyph (one regex test), skips text already
   inside an .nf-ico, SVG text and form controls, and drops the records of its own wrapping, so it never
   loops. Code that rewrites textContent or innerHTML just gets wrapped again on the next callback. */
(function(){
  "use strict";
  if(typeof document === "undefined" || !window.MutationObserver) return;
  /* glyph -> icon name; the name is also the accessible name when the text around it does not say it */
  var ICON = {
    "\u{1FA78}":"blood", "⚡":"stamina", "\u{1F577}":"mite", "☠":"skull", "\u{1F987}":"bat",
    "\u{1F620}":"bat-angry", "\u{1F4A2}":"bat-angry", "\u{1F404}":"cow", "\u{1F402}":"bull", "\u{1F9A0}":"virus",
    "\u{1F507}":"ear", "\u{1F50A}":"sound", "\u{1F912}":"fever", "\u{1FA79}":"wound", "\u{1F423}":"pup",
    "\u{1F4DC}":"scroll", "\u{1F32A}":"tornado", "⛈":"storm", "\u{1F327}":"rain", "\u{1F335}":"cactus",
    "❄":"snow", "\u{1F33E}":"wheat", "\u{1F32C}":"wind", "\u{1F3F9}":"hunters", "\u{1F305}":"dawn",
    "\u{1F315}":"moon-full", "\u{1F317}":"moon-half", "\u{1F318}":"moon-crescent", "\u{1F311}":"moon-new",
    "★":"star", "✨":"sparkle", "❔":"question", "♥":"heart", "✚":"plus", "✕":"close"
  };
  /* spoken names, used only where no aria-label or nearby word already says what the icon means */
  var SAY = { "blood":"blood", "stamina":"stamina", "mite":"mites", "skull":"dead", "bat":"bat", "bat-angry":"angry bat",
    "cow":"cow", "bull":"bull", "virus":"sickness", "ear":"deaf", "sound":"sound on", "mute":"sound off", "fever":"fever",
    "wound":"wound", "pup":"pup", "scroll":"log", "tornado":"storm", "storm":"storm", "rain":"rain", "cactus":"drought",
    "snow":"cold", "wheat":"plenty", "wind":"wind", "hunters":"hunters", "dawn":"dawn", "moon-full":"full moon",
    "moon-half":"half moon", "moon-crescent":"crescent moon", "moon-new":"dark night", "star":"star", "sparkle":"event",
    "question":"help", "heart":"fed you", "plus":"you saved her", "close":"close" };
  var keys = Object.keys(ICON).sort(function(a, b){ return b.length - a.length; });
  var RE = new RegExp("(" + keys.join("|") + ")️?", "u");
  var REG = new RegExp(RE.source, "gu");
  var SKIP = { SCRIPT:1, STYLE:1, TEXTAREA:1, INPUT:1, OPTION:1, SELECT:1, TITLE:1, NOSCRIPT:1 };
  var SVGNS = "http://www.w3.org/2000/svg";

  function skip(t){
    var p = t.parentNode;
    if(!p || p.nodeType !== 1) return true;
    if(p.namespaceURI === SVGNS || SKIP[p.nodeName]) return true;
    if(p.classList && p.classList.contains("nf-ico")) return true;
    return false;
  }
  function nameFor(glyph, host){
    var n = ICON[glyph.replace("️", "")];
    /* the speaker glyph means "muted" on the sound controls and "deaf" in the year's event */
    if(n === "ear" && host.closest && host.closest("#wyd-m-sound, #wyd-sound, .wyd-soundbtn, .wyd-sndpanel")) n = "mute";
    return n;
  }
  function label(span, n, host, rest){
    /* silent where an ancestor already names it, or the text beside it says the same word */
    var named = host.closest && host.closest("[aria-label], [aria-hidden='true']");
    var word = SAY[n] || n;
    if(named || (rest && rest.toLowerCase().indexOf(word.split(" ")[0]) >= 0)) span.setAttribute("aria-hidden", "true");
    else { span.setAttribute("role", "img"); span.setAttribute("aria-label", word); }
  }
  function wrapText(t){
    var s = t.nodeValue;
    if(!s || !RE.test(s) || skip(t)) return;
    /* the words around the glyphs, read once before the loop (a replace() on REG would reset its lastIndex) */
    var host = t.parentNode, frag = document.createDocumentFragment(), last = 0, m;
    var rest = s.replace(REG, " ") + " " + (host.textContent || "").replace(REG, " ");
    REG.lastIndex = 0;
    while((m = REG.exec(s))){
      if(m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
      var n = nameFor(m[0], host), sp = document.createElement("span");
      sp.className = "nf-ico"; sp.setAttribute("data-i", n); sp.textContent = m[0];
      label(sp, n, host, rest);
      frag.appendChild(sp);
      last = m.index + m[0].length;
    }
    if(last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    host.replaceChild(frag, t);
  }
  function walk(node){
    if(node.nodeType === 3){ wrapText(node); return; }
    if(node.nodeType !== 1 || node.namespaceURI === SVGNS || SKIP[node.nodeName]) return;
    if(!RE.test(node.textContent || "")) return;   // cheap: most changed subtrees have no glyph at all
    var tw = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, null), list = [], t;
    while((t = tw.nextNode())) if(RE.test(t.nodeValue)) list.push(t);
    for(var i = 0; i < list.length; i++) wrapText(list[i]);
  }
  function start(){
    var root = document.querySelector(".gpage") || document.body;
    if(!root) return;
    walk(root);
    var obs = new MutationObserver(function(recs){
      for(var i = 0; i < recs.length; i++){
        var r = recs[i];
        if(r.type === "characterData"){ if(r.target.isConnected) wrapText(r.target); continue; }
        for(var j = 0; j < r.addedNodes.length; j++){ var a = r.addedNodes[j]; if(a.isConnected) walk(a); }
      }
      obs.takeRecords();   // the records of our own wrapping: nothing left to do for them
    });
    obs.observe(root, { childList:true, subtree:true, characterData:true });
    window.NF_ICONS = { wrap: walk, stop: function(){ obs.disconnect(); } };
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
