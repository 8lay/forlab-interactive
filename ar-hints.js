/* ForLab AR Hints: a short Arabic meaning above English terms, and a card with the full meaning on hover or tap.
   Loaded by theme.js on every page of forlab.me and interactive.forlab.me (not the admin page). Keep this file
   identical in both repositories, like theme.js and dictionary.js.

   - The terms come from /dictionary.js (window.FORLAB_AR_DICT), loaded the first time the hints are switched on.
   - Off by default. The floating "AR Hints" switch sits 12px above the settings button, saves its state in
     localStorage ("forlab:ar-hints") and goes back to off with "Reset defaults" in the settings (theme.js sends
     "forlab:reset").
   - The hidden reader marks (lecture engine, 02-marks.js) and the trace tool count positions over an element's text
     nodes. So no text is rewritten: a matched word's own text node is split off (splitText) and moved, unchanged,
     into <ruby class="arh">; the Arabic is in an attribute of the <rt> and drawn by CSS (content: attr(data-ar)),
     so it adds no text to the page. Every character, wide space included, stays where it was, and copying,
     Find, notes and the voice reader see the same text as before.
   - The <rt> is placed above the word without taking space in the line, so the words' horizontal positions never
     move; a paragraph that holds hints gets evenly taller lines to make room for them.
   - New text is found by a MutationObserver and on page and section changes, so every lecture, page or card added
     later gets hints without any change here.
   - Colours come only from the theme's variables (the settings modal's surface, line, text and accent). Each hint
     looks at the background behind it: on a light one it is the accent; on a dark or blue one, a light tint of it. */
(function () {
  "use strict";
  if (window.ForlabARHints) return;
  var doc = document, root = doc.documentElement;
  var page = root.getAttribute("data-page");
  if (page === "admin" || page === "app-shell" || !window.MutationObserver || !doc.createTreeWalker) return;

  var KEY = "forlab:ar-hints";
  var me = doc.currentScript;
  var BASE = (me && me.src ? me.src : "/ar-hints.js").replace(/ar-hints\.js(\?.*)?$/, "");
  var QUERY = me && me.src && me.src.indexOf("?") !== -1 ? me.src.slice(me.src.indexOf("?")) : "";

  /* the theme's own tokens, with the same fall-backs as the settings panel in theme.js */
  var ACCENT = "var(--t-accent,var(--accent,var(--blue,#2878f0)))";
  var ACCENT_TEXT = "var(--t-accent-text,var(--accent-ink," + ACCENT + "))";
  var ON_DARK = "color-mix(in srgb," + ACCENT + " 30%,white)"; /* a light tint of the accent, for dark and blue backgrounds */
  var SURFACE = "var(--t-surface,var(--surface-strong,var(--surface,var(--card,#fff))))";
  var TEXT = "var(--t-text,var(--ink,var(--text,#122033)))";
  var MUTED = "var(--t-muted,var(--muted,#64748b))";
  var LINE = "var(--t-line,var(--line,rgba(18,32,51,.14)))";
  var SUNK = "var(--t-sunk,var(--sunk,#f1f4f9))";
  /* the Arabic font: Thmanyah Sans where the reader has it installed (its licence does not allow serving it from this
     site), otherwise IBM Plex Sans Arabic (SIL Open Font License, /fonts/), the Arabic partner of the site's own font */
  var ARFONT = "'ForLab Arabic','Thmanyah Sans','thmanyah sans','IBM Plex Sans Arabic','Noto Sans Arabic','Segoe UI','Geeza Pro',Tahoma,system-ui,sans-serif";
  var UIFONT = "'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";

  /* Arabic letters everywhere, the hints and also text boxes and other text: Thmanyah Sans where the reader has it
     installed (its licence forbids serving it from the site), else IBM Plex Sans Arabic from fonts/. The site's own
     fonts (IBM Plex Sans, JetBrains Mono) have no Arabic letters, so the same Arabic face is added to those families
     for the Arabic range only: English keeps its font, Arabic gets this one. Chrome mixes faces of one family only when
     their weight and style match exactly, so the face is declared once for each weight and style the site uses
     (fonts/fonts.css). This runs with AR Hints on or off. */
  (function arabicFont() {
    if (doc.getElementById("arh-font")) return;
    /* each weight has its own file (fonts/, 300 to 700), so bold Arabic is drawn bold and never thickened or left
       thin by the browser; an italic face uses the upright letters, because Arabic has no italic and a slanted copy
       distorts it. Thmanyah Sans first, in the same weight, where the reader has it installed. */
    var LOCAL = {
      300: "local('Thmanyah Sans Light'),local('thmanyahsans-Light'),",
      400: "local('thmanyah sans Regular'),local('thmanyahsans-Regular'),local('Thmanyah Sans'),",
      500: "local('Thmanyah Sans Medium'),local('thmanyahsans-Medium'),",
      600: "local('Thmanyah Sans Bold'),local('thmanyahsans-Bold'),",
      700: "local('Thmanyah Sans Bold'),local('thmanyahsans-Bold'),"
    };
    function src(w) {
      return "font-display:swap;src:" + LOCAL[w] + "url('" + BASE + "fonts/ibm-plex-sans-arabic-arabic-" + w + "-normal.woff2') format('woff2');" +
        "unicode-range:U+0600-06FF,U+0750-077F,U+08A0-08FF,U+200C-200F,U+FB50-FDFF,U+FE70-FEFF}";
    }
    var css = "";
    [300, 400, 500, 600, 700].forEach(function (w) { css += "@font-face{font-family:'ForLab Arabic';font-style:normal;font-weight:" + w + ";" + src(w); });
    [["IBM Plex Sans", ["normal 300", "normal 400", "normal 500", "normal 600", "normal 700", "italic 400"]],
     ["JetBrains Mono", ["normal 400", "normal 500", "normal 600", "normal 700"]]].forEach(function (f) {
      f[1].forEach(function (sw) {
        var p = sw.split(" ");
        css += "@font-face{font-family:'" + f[0] + "';font-style:" + p[0] + ";font-weight:" + p[1] + ";" + src(+p[1]);
      });
    });
    var s = doc.createElement("style");
    s.id = "arh-font";
    s.textContent = css;
    (doc.head || root).appendChild(s);
  })();

  /* A page written in Arabic (<html lang="ar">, an Arabic subject): it gets the Arabic font above, but no hints and
     no switch, since there are no English terms to explain and hints would only crowd the Arabic text. */
  if (/^ar(-|$)/i.test(root.getAttribute("lang") || "")) {
    var none = function () {};
    window.ForlabARHints = { arabicPage: true, on: function () { return false; }, set: none, scan: none, refresh: none };
    return;
  }

  /* where no hints go: controls, code, the site's own tools, decorations, and anything marked .no-ar */
  var SKIP = "script,style,noscript,template,textarea,input,select,option,button,a,label,code,pre,kbd,samp,var,svg,math,canvas,video,audio,iframe,object," +
    "ruby,rt,rp,[contenteditable],[contenteditable] *,[aria-hidden=true],[role=button],[role=tab],[role=switch],[role=slider],[role=menuitem]," +
    ".no-ar,.arh-host-ui,#forlab-theme,#forlab-mark,.forlab-mark-in,.ntool,.voice-ctl,.find,.toast-msg,.op,.vp,.bar,.side,.pager,.btn,.st-dot,.cl-tab,.bx-key,.opt,.qopt,.chip,.cl-chip,.tog,.mn";

  var on = false, dict = null, loading = null, matchers = null, mo = null, paused = false, queue = [], queued = false;
  try { on = localStorage.getItem(KEY) === "on"; } catch (e) { on = false; }

  /* ------------------------------------------------------------------ the dictionary and the matchers */
  function loadDict() {
    if (dict) return Promise.resolve(dict);
    if (loading) return loading;
    loading = new Promise(function (resolve, reject) {
      if (window.FORLAB_AR_DICT) { resolve(window.FORLAB_AR_DICT); return; }
      var s = doc.createElement("script");
      s.src = BASE + "dictionary.js" + QUERY;
      s.onload = function () { window.FORLAB_AR_DICT ? resolve(window.FORLAB_AR_DICT) : reject(new Error("no dictionary")); };
      s.onerror = function () { reject(new Error("dictionary not loaded")); };
      (doc.head || root).appendChild(s);
    }).then(function (d) { dict = d; matchers = build(d); return d; }, function (err) { loading = null; throw err; });
    return loading;
  }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  /* the forms a term is found in: plural and the usual verb endings, on its last word */
  function forms(term) {
    var i = term.lastIndexOf(" "), head = i === -1 ? "" : term.slice(0, i + 1), w = term.slice(i + 1), out = [w];
    if (/^[A-Z0-9]/.test(w) && w === w.toUpperCase()) out.push(w + "s"); /* CPUs, GPUs */
    else {
      out.push(w + "s", w + "es", w + "ed", w + "d", w + "ing");
      if (/[^aeiou]y$/.test(w)) out.push(w.slice(0, -1) + "ies", w.slice(0, -1) + "ied");
      if (/e$/.test(w)) out.push(w.slice(0, -1) + "ing");
    }
    return out.map(function (f) { return head + f; });
  }
  function isAbbr(term) { return /[A-Z]/.test(term) && term === term.toUpperCase(); }
  function build(d) {
    var ci = {}, cs = {};
    Object.keys(d).forEach(function (term) {
      forms(term).forEach(function (f) {
        if (isAbbr(term) || /[A-Z]/.test(term.charAt(0)) && /[A-Z].*[A-Z]|[a-z][A-Z]/.test(term)) { if (!cs[f]) cs[f] = term; }
        else { var k = f.toLowerCase(); if (!ci[k]) ci[k] = term; }
      });
    });
    function rx(map, flags) {
      var keys = Object.keys(map).sort(function (a, b) { return b.length - a.length; });
      if (!keys.length) return null;
      /* a space inside a phrase may be one of the reader marks (U+2004) or a no-break space */
      var body = keys.map(function (k) { return esc(k).replace(/ /g, "[ \\u00a0\\u2004]"); }).join("|");
      return new RegExp("(^|[^A-Za-z0-9\\-_])(" + body + ")(?=$|[^A-Za-z0-9\\-_])", flags);
    }
    return { ci: rx(ci, "gi"), cs: rx(cs, "g"), ciMap: ci, csMap: cs };
  }
  function termFor(text, sensitive) {
    var k = text.replace(/[  ]/g, " ");
    return sensitive ? matchers.csMap[k] : matchers.ciMap[k.toLowerCase()];
  }
  function findIn(text) {
    var hits = [];
    [[matchers.cs, true], [matchers.ci, false]].forEach(function (p) {
      var r = p[0], m;
      if (!r) return;
      r.lastIndex = 0;
      while ((m = r.exec(text))) {
        var start = m.index + m[1].length, word = m[2], term = termFor(word, p[1]);
        if (term) hits.push({ s: start, e: start + word.length, term: term });
        r.lastIndex = start + word.length;
      }
    });
    hits.sort(function (a, b) { return a.s - b.s || (b.e - b.s) - (a.e - a.s); });
    var out = [], end = -1;
    hits.forEach(function (h) { if (h.s >= end) { out.push(h); end = h.e; } });
    return out;
  }

  /* ------------------------------------------------------------------ wrapping and unwrapping */
  function skipped(el) { return !el || el.nodeType !== 1 || !!el.closest(SKIP); }
  var darkCache = null;
  function luminance(c) {
    var m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    var p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    if (p.length > 3 && p[3] < 0.5) return null;
    var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(p[0]) + 0.7152 * f(p[1]) + 0.0722 * f(p[2]);
  }
  /* is the background behind this element dark? (the nearest ancestor with a solid background colour) */
  function onDark(el) {
    var chain = [];
    for (var e = el; e && e.nodeType === 1; e = e.parentElement) {
      if (darkCache && darkCache.has(e)) { var known = darkCache.get(e); chain.forEach(function (c) { darkCache.set(c, known); }); return known; }
      chain.push(e);
      var cs = getComputedStyle(e), l = luminance(cs.backgroundColor);
      if (l === null && cs.backgroundImage && cs.backgroundImage !== "none" && e !== root && e !== doc.body) {
        /* a gradient or picture: judge by the text colour the page chose for it */
        var t = luminance(cs.color);
        if (t !== null) l = t > 0.5 ? 0.05 : 0.9;
      }
      if (l !== null) { var dark = l < 0.36; if (darkCache) chain.forEach(function (c) { darkCache.set(c, dark); }); return dark; }
    }
    var html = luminance(getComputedStyle(root).backgroundColor), d = html !== null ? html < 0.36 : root.style.colorScheme === "dark";
    if (darkCache) chain.forEach(function (c) { darkCache.set(c, d); });
    return d;
  }
  /* the room for the hints goes on the nearest block (a paragraph, a list item, a card's text box…): an inline
     element's line height does not make its lines taller in every layout */
  function blockOf(el) {
    for (var e = el; e && e !== doc.body && e !== root; e = e.parentElement) {
      var d = getComputedStyle(e).display;
      if (d !== "inline" && d !== "contents" && d.indexOf("ruby") !== 0) return e;
    }
    return el;
  }
  function wrapNode(node) {
    var text = node.nodeValue;
    if (!text || text.length < 2 || !/[A-Za-z]/.test(text)) return 0;
    var hits = findIn(text);
    if (!hits.length) return 0;
    var parent = node.parentNode, made = 0;
    /* from the last match to the first, so the earlier offsets in this node stay valid */
    for (var i = hits.length - 1; i >= 0; i--) {
      var h = hits[i], entry = dict[h.term];
      if (!entry) continue;
      if (h.e < node.nodeValue.length) node.splitText(h.e);
      var word = h.s > 0 ? node.splitText(h.s) : node;
      var ruby = doc.createElement("ruby");
      ruby.className = "arh";
      ruby.setAttribute("data-arh", h.term);
      parent.insertBefore(ruby, word);
      ruby.appendChild(word);
      var rt = doc.createElement("rt");
      rt.setAttribute("data-ar", entry[0]);
      rt.setAttribute("aria-hidden", "true");
      ruby.appendChild(rt);
      made++;
      if (h.s === 0) break;
    }
    if (made) {
      var host = parent.nodeType === 1 ? blockOf(parent) : null;
      if (host) host.classList.add("arh-host");
      var r = parent.querySelectorAll ? parent.querySelectorAll(":scope > ruby.arh") : [];
      var dark = parent.nodeType === 1 ? onDark(parent) : false;
      for (var j = 0; j < r.length; j++) r[j].classList.toggle("arh-dk", dark);
    }
    return made;
  }
  function textNodesIn(scope) {
    var out = [];
    if (scope.nodeType === 3) { if (!skipped(scope.parentElement)) out.push(scope); return out; }
    if (scope.nodeType !== 1 && scope.nodeType !== 9 && scope.nodeType !== 11) return out;
    if (scope.nodeType === 1 && skipped(scope)) return out;
    var w = doc.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || n.nodeValue.length < 2 || !/[A-Za-z]{2}/.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
        return skipped(n.parentElement) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    }), n;
    while ((n = w.nextNode())) out.push(n);
    return out;
  }
  /* our own changes must not wake the observer */
  function quiet(fn) {
    paused = true;
    try { fn(); } finally { if (mo) mo.takeRecords(); paused = false; }
  }
  function scan(scope) {
    if (!on || !dict || !scope) return;
    var nodes = textNodesIn(scope);
    if (!nodes.length) return;
    darkCache = new Map();
    /* in slices, so a long lecture never blocks the page */
    var i = 0;
    (function slice() {
      if (!on) return;
      var stop = Date.now() + 12;
      quiet(function () { while (i < nodes.length && Date.now() < stop) { var n = nodes[i++]; if (n.isConnected && !skipped(n.parentElement)) wrapNode(n); } });
      if (i < nodes.length) (window.requestIdleCallback || window.requestAnimationFrame || setTimeout)(slice);
      else { darkCache = null; declutterSoon(); }
    })();
  }
  function unwrapAll() {
    quiet(function () {
      var parents = new Set();
      Array.prototype.forEach.call(doc.querySelectorAll("ruby.arh"), function (r) {
        var p = r.parentNode;
        if (!p) return;
        Array.prototype.slice.call(r.childNodes).forEach(function (c) { if (c.nodeName !== "RT") p.insertBefore(c, r); });
        p.removeChild(r);
        parents.add(p);
      });
      /* rejoin the split text (characters unchanged, wide spaces included) */
      parents.forEach(function (p) { if (p.normalize) p.normalize(); });
      Array.prototype.forEach.call(doc.querySelectorAll(".arh-host"), function (e) { e.classList.remove("arh-host"); });
    });
    hideCard(true);
  }
  /* hints wider than their word (CPU, RAM…) can run into the next one on the same line: keep the first, leave the
     other out (its word keeps the underline and the card) */
  var dcT = 0;
  function declutterSoon() { clearTimeout(dcT); dcT = setTimeout(declutter, 80); }
  function declutter() {
    if (!on) return;
    var rs = Array.prototype.slice.call(doc.querySelectorAll("ruby.arh"));
    rs.forEach(function (r) { r.classList.remove("arh-x"); });
    var boxes = [];
    rs.forEach(function (r) {
      var rt = r.lastElementChild;
      if (!rt || rt.nodeName !== "RT") return;
      var b = rt.getBoundingClientRect();
      if (b.width) boxes.push({ r: r, l: b.left, rr: b.right, t: b.top, b: b.bottom });
    });
    boxes.sort(function (a, b) { return Math.abs(a.t - b.t) > 3 ? a.t - b.t : a.l - b.l; });
    var kept = [];
    boxes.forEach(function (x) {
      for (var k = kept.length - 1; k >= 0 && kept[k].t > x.t - 40; k--) {
        var y = kept[k];
        if (x.l < y.rr + 4 && x.rr > y.l - 4 && x.t < y.b && x.b > y.t) { x.r.classList.add("arh-x"); return; }
      }
      kept.push(x);
    });
  }

  /* the theme changed: decide again which hints sit on a dark background */
  function recolour() {
    darkCache = new Map();
    Array.prototype.forEach.call(doc.querySelectorAll("ruby.arh"), function (r) { if (r.parentElement) r.classList.toggle("arh-dk", onDark(r.parentElement)); });
    darkCache = null;
  }

  /* ------------------------------------------------------------------ new content, page and section changes */
  function enqueue(n) {
    queue.push(n);
    if (queued) return;
    queued = true;
    setTimeout(function () {
      queued = false;
      var list = queue.splice(0);
      list.forEach(function (x) { if (x.isConnected) scan(x); });
    }, 120);
  }
  function watch() {
    if (mo) return;
    mo = new MutationObserver(function (records) {
      if (paused || !on) return;
      records.forEach(function (r) {
        Array.prototype.forEach.call(r.addedNodes, function (n) {
          if (n.nodeType === 1 && (n.classList.contains("arh") || n.closest(".arh"))) return;
          if (n.nodeType === 3 && n.parentElement && n.parentElement.closest(".arh")) return;
          if (n.nodeType === 1 || n.nodeType === 3) enqueue(n);
        });
      });
    });
    mo.observe(doc.body, { childList: true, subtree: true });
  }
  function rescanSoon() { if (on) setTimeout(function () { scan(doc.body); }, 60); }
  ["pushState", "replaceState"].forEach(function (k) {
    var orig = history[k];
    if (typeof orig !== "function") return;
    history[k] = function () { var r = orig.apply(this, arguments); rescanSoon(); return r; };
  });
  window.addEventListener("popstate", rescanSoon);
  window.addEventListener("hashchange", rescanSoon);
  window.addEventListener("pageshow", function (e) { if (e.persisted) rescanSoon(); });
  window.addEventListener("forlab:prefs", function () { if (on) { setTimeout(recolour, 60); declutterSoon(); } positionToggle(); });
  if (doc.fonts && doc.fonts.addEventListener) doc.fonts.addEventListener("loadingdone", function () { if (on) declutterSoon(); });

  /* ------------------------------------------------------------------ styles for the hints in the page */
  function styles() {
    if (doc.getElementById("arh-style")) return;
    var s = doc.createElement("style");
    s.id = "arh-style";
    s.textContent =
      "ruby.arh{display:inline;position:relative;ruby-position:over;text-decoration-line:underline;text-decoration-style:dotted;" +
      "text-decoration-color:" + ACCENT + ";text-decoration-thickness:1.5px;text-underline-offset:.2em;cursor:help;border-radius:.2em;" +
      "-webkit-tap-highlight-color:transparent;transition:background-color .15s}" +
      "ruby.arh>rt{display:block;position:absolute;left:50%;bottom:calc(100% - .12em);transform:translateX(-50%);margin:0;padding:0;" +
      "font:400 .68em/1 " + ARFONT + ";color:" + ACCENT_TEXT + ";white-space:nowrap;direction:rtl;unicode-bidi:isolate;text-align:center;" +
      "text-decoration:none;letter-spacing:0;word-spacing:0;text-indent:0;text-transform:none;font-style:normal;" +
      "pointer-events:none;-webkit-user-select:none;user-select:none;opacity:.95}" +
      "ruby.arh>rt::before{content:attr(data-ar)}" +
      /* a hint that would run into its neighbour is left out: the word keeps its underline and its card */
      "ruby.arh.arh-x>rt{visibility:hidden}" +
      /* dark themes, and any dark or blue background: a light, high-contrast tint of the accent */
      "html[data-themed=dark] ruby.arh>rt,html[data-themed=midnight] ruby.arh>rt,ruby.arh.arh-dk>rt{color:" + ON_DARK + "}" +
      "ruby.arh.arh-dk{text-decoration-color:" + ON_DARK + "}" +
      "ruby.arh:hover,ruby.arh.arh-open{background-color:color-mix(in srgb," + ACCENT + " 14%,transparent)}" +
      /* room above each line for the hints: the same for every line of the paragraph */
      ".arh-host{line-height:2.2!important}" +
      "h1.arh-host,h2.arh-host{line-height:1.7!important}" +
      "@media print{ruby.arh>rt{display:none}ruby.arh{text-decoration:none}.arh-host{line-height:inherit!important}}";
    (doc.head || root).appendChild(s);
  }

  /* ------------------------------------------------------------------ the card */
  var cardHost = null, cardSh = null, card = null, cardFor = null, hideT = 0, showT = 0;
  function fnv(str) { var x = 2166136261; for (var i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  /* the same tracing as the lecture text: with a signed-in reader's seed, one space of the text becomes the wider
     space U+2004, at a place that seed decides */
  function traced(text, salt) {
    var seed = null;
    try { seed = window.ForlabAccount && window.ForlabAccount.mark ? window.ForlabAccount.mark() : null; } catch (e) { seed = null; }
    if (!seed) return text;
    var gaps = [];
    for (var i = 1; i < text.length - 1; i++) if (text.charAt(i) === " " && /\S/.test(text.charAt(i - 1)) && /\S/.test(text.charAt(i + 1))) gaps.push(i);
    if (gaps.length < 2) return text;
    var at = gaps[fnv(seed + "|arh|" + salt) % gaps.length];
    return text.slice(0, at) + " " + text.slice(at + 1);
  }
  function makeCard() {
    if (cardHost) return;
    cardHost = doc.createElement("div");
    cardHost.className = "arh-host-ui arh-card-host";
    cardHost.setAttribute("aria-hidden", "false");
    cardSh = cardHost.attachShadow({ mode: "open" });
    cardSh.innerHTML = "<style>:host{all:initial}" +
      "*{box-sizing:border-box;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}" +
      ".c{position:fixed;z-index:2147470000;left:0;top:0;width:max-content;max-width:min(320px,calc(100vw - 20px));padding:14px 16px 13px;border-radius:16px;" +
      "border:1px solid " + LINE + ";background:" + SURFACE + ";color:" + TEXT + ";font:400 14px/1.55 " + UIFONT + ";" +
      "box-shadow:0 18px 44px rgba(10,16,32,.26),0 2px 6px rgba(10,16,32,.08);opacity:0;transform:translateY(6px) scale(.98);transform-origin:50% 100%;" +
      "transition:opacity .16s ease,transform .2s cubic-bezier(.22,1,.36,1);pointer-events:none}" +
      ".c.show{opacity:1;transform:none;pointer-events:auto}" +
      ".c.below{transform-origin:50% 0}" +
      ".c::after{content:'';position:absolute;left:var(--ax,50%);bottom:-6px;width:11px;height:11px;margin-left:-5.5px;background:" + SURFACE + ";" +
      "border:1px solid " + LINE + ";border-width:0 1px 1px 0;transform:rotate(45deg)}" +
      ".c.below::after{bottom:auto;top:-6px;border-width:1px 0 0 1px}" +
      ".en{display:flex;align-items:center;gap:8px;margin:0 0 6px;font:700 15px/1.3 " + UIFONT + ";color:" + ACCENT_TEXT + "}" +
      ".en i{font-style:normal;font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:2px 7px;border-radius:999px;" +
      "background:" + SUNK + ";color:" + MUTED + "}" +
      ".tr{margin:0 0 6px;font:400 17px/1.55 " + ARFONT + ";color:" + TEXT + ";direction:rtl;text-align:right}" +
      ".ex{margin:0;font:400 14px/1.75 " + ARFONT + ";color:" + MUTED + ";direction:rtl;text-align:right}" +
      ":host-context(html[data-themed=dark]) .c,:host-context(html[data-themed=midnight]) .c{box-shadow:0 18px 44px rgba(0,0,0,.5),0 2px 6px rgba(0,0,0,.3)}" +
      "@media (prefers-reduced-motion:reduce){.c{transition:none}}" +
      "</style><div class='c' role='tooltip'><p class='en'><span></span><i>AR</i></p><p class='tr'></p><p class='ex'></p></div>";
    card = cardSh.querySelector(".c");
    card.addEventListener("pointerenter", function () { clearTimeout(hideT); });
    card.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hideCard(); });
    card.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }
  function showCard(ruby, pinned) {
    if (!dict) return;
    var term = ruby.getAttribute("data-arh"), entry = dict[term];
    if (!entry) return;
    makeCard();
    /* a word inside an open <dialog> (drawn above the page) needs the card inside that dialog */
    var dlg = ruby.closest("dialog[open]"), into = dlg || doc.body;
    if (cardHost.parentNode !== into) into.appendChild(cardHost);
    clearTimeout(hideT);
    if (cardFor && cardFor !== ruby) cardFor.classList.remove("arh-open");
    cardFor = ruby;
    ruby.classList.add("arh-open");
    var word = "";
    for (var k = 0; k < ruby.childNodes.length; k++) if (ruby.childNodes[k].nodeName !== "RT") word += ruby.childNodes[k].textContent;
    word = word.replace(/[  ]/g, " ").trim();
    card.querySelector(".en span").textContent = word || term;
    card.querySelector(".tr").textContent = traced(entry[1], term + "|1");
    card.querySelector(".ex").textContent = traced(entry[2], term + "|2");
    card.classList.remove("show", "below");
    card.style.left = "0px"; card.style.top = "0px";
    var r = ruby.getBoundingClientRect(), cw = card.offsetWidth, ch = card.offsetHeight, vw = doc.documentElement.clientWidth;
    var rtEl = ruby.querySelector("rt"), top = Math.min(r.top, rtEl ? rtEl.getBoundingClientRect().top : r.top);
    var y = top - ch - 10, below = false;
    if (y < 8) { y = r.bottom + 10; below = true; }
    var x = Math.max(10, Math.min(vw - cw - 10, r.left + r.width / 2 - cw / 2));
    card.style.left = Math.round(x) + "px";
    card.style.top = Math.round(y) + "px";
    card.style.setProperty("--ax", Math.round(Math.max(16, Math.min(cw - 16, r.left + r.width / 2 - x))) + "px");
    card.classList.toggle("below", below);
    card.dataset.pinned = pinned ? "1" : "";
    void card.offsetWidth;
    card.classList.add("show");
  }
  function hideCard(now) {
    clearTimeout(showT);
    clearTimeout(hideT);
    var go = function () {
      if (card) card.classList.remove("show");
      if (cardFor) { cardFor.classList.remove("arh-open"); cardFor = null; }
    };
    if (now === true) go(); else hideT = setTimeout(go, 160);
  }
  function hintAt(t) { return t && t.closest ? t.closest("ruby.arh") : null; }
  doc.addEventListener("pointerover", function (e) {
    if (!on || e.pointerType !== "mouse") return;
    var r = hintAt(e.target);
    if (!r) return;
    clearTimeout(hideT); clearTimeout(showT);
    showT = setTimeout(function () { showCard(r, false); }, 140);
  });
  doc.addEventListener("pointerout", function (e) {
    if (!on || e.pointerType !== "mouse") return;
    var r = hintAt(e.target);
    if (!r || (e.relatedTarget && r.contains(e.relatedTarget))) return;
    clearTimeout(showT);
    if (card && card.dataset.pinned !== "1") hideCard();
  });
  /* a tap (or a click) opens the card and keeps it open; a tap anywhere else closes it */
  doc.addEventListener("click", function (e) {
    if (!on) return;
    var r = hintAt(e.target);
    if (r) {
      var sel = window.getSelection && window.getSelection();
      if (sel && !sel.isCollapsed) return;
      if (cardFor === r && card && card.classList.contains("show") && card.dataset.pinned === "1") hideCard(true); else showCard(r, true);
      return;
    }
    if (cardHost && e.composedPath && e.composedPath().indexOf(cardHost) !== -1) return;
    if (card && card.classList.contains("show")) hideCard(true);
  }, true);
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && card && card.classList.contains("show")) hideCard(true); });
  window.addEventListener("scroll", function () { if (card && card.classList.contains("show")) hideCard(true); }, { passive: true });
  window.addEventListener("resize", function () { if (card && card.classList.contains("show")) hideCard(true); positionToggle(); if (on) declutterSoon(); });

  /* ------------------------------------------------------------------ the floating switch */
  var tHost = null, tSh = null, tBtn = null;
  function makeToggle() {
    if (tHost || !doc.body || !doc.body.attachShadow) return;
    tHost = doc.createElement("div");
    tHost.id = "forlab-arh";
    tHost.className = "arh-host-ui";
    tSh = tHost.attachShadow({ mode: "open" });
    tSh.innerHTML = "<style>:host{all:initial}" +
      "*{box-sizing:border-box;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}" +
      ".pill{position:fixed;right:18px;bottom:calc(74px + env(safe-area-inset-bottom,0px));z-index:2147483000;display:inline-flex;align-items:center;gap:8px;" +
      "height:36px;padding:0 7px 0 12px;border-radius:999px;border:1px solid " + LINE + ";" +
      "background:color-mix(in srgb," + SURFACE + " 86%,transparent);-webkit-backdrop-filter:saturate(1.4) blur(14px);backdrop-filter:saturate(1.4) blur(14px);" +
      "color:" + TEXT + ";font:600 13px/1 " + UIFONT + ";cursor:pointer;box-shadow:0 8px 24px rgba(10,16,32,.18);" +
      "transition:transform .22s cubic-bezier(.22,1,.36,1),box-shadow .22s,border-color .2s,opacity .2s}" +
      ".pill:hover{transform:translateY(-2px);box-shadow:0 12px 28px rgba(10,16,32,.24);border-color:" + ACCENT + "}" +
      ".pill:focus-visible{outline:2px solid " + ACCENT + ";outline-offset:2px}" +
      ".pill[hidden]{display:none}" +
      ".ic{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}" +
      ".pill[aria-checked=true] .ic{color:" + ACCENT_TEXT + "}" +
      ".lb{white-space:nowrap;letter-spacing:.01em}" +
      ".sw{position:relative;width:32px;height:20px;flex:none;border-radius:999px;background:" + SUNK + ";border:1px solid " + LINE + ";transition:background .2s,border-color .2s}" +
      ".sw::after{content:'';position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:" + MUTED + ";" +
      "transition:transform .22s cubic-bezier(.22,1,.36,1),background .2s}" +
      ".pill[aria-checked=true] .sw{background:" + ACCENT + ";border-color:" + ACCENT + "}" +
      ".pill[aria-checked=true] .sw::after{transform:translateX(12px);background:var(--t-on-accent,var(--on-accent,#fff))}" +
      /* phones: a small round button sitting on the corner of the round settings button, so it takes no extra room */
      ".pill.mini{width:34px;height:34px;padding:0;gap:0;justify-content:center;border-radius:50%;box-shadow:0 6px 16px rgba(10,16,32,.22)}" +
      ".pill.mini .lb,.pill.mini .sw{display:none}" +
      ".pill.mini .ic{width:17px;height:17px}" +
      ".pill.mini[aria-checked=true]{background:" + ACCENT + ";border-color:" + ACCENT + "}" +
      ".pill.mini[aria-checked=true] .ic{color:var(--t-on-accent,var(--on-accent,#fff))}" +
      ".pill.mini:hover{transform:none}" +
      ".note{position:fixed;z-index:2147483000;padding:6px 11px;border-radius:999px;border:1px solid " + LINE + ";background:" + SURFACE + ";color:" + TEXT + ";" +
      "font:600 12px/1.2 " + UIFONT + ";box-shadow:0 8px 20px rgba(10,16,32,.18);opacity:0;transform:translateX(6px);transition:opacity .18s,transform .22s;pointer-events:none;white-space:nowrap}" +
      ".note.show{opacity:1;transform:none}" +
      "@media (prefers-reduced-motion:reduce){.pill,.sw,.sw::after,.note{transition:none}}" +
      "</style>" +
      "<button class='pill' type='button' role='switch' aria-checked='false'>" +
      "<svg class='ic' viewBox='0 0 24 24' aria-hidden='true'><path d='M4 5h8M8 3v2M10.5 5c-.7 3.6-3 6.4-6.5 8M6 8.5c1.2 2 3 3.6 5.2 4.5'/><path d='M12.5 21l4-10 4 10M14 17.5h5'/></svg>" +
      "<span class='lb'>AR Hints</span><span class='sw' aria-hidden='true'></span></button><span class='note' aria-hidden='true'></span>";
    tBtn = tSh.querySelector(".pill");
    tBtn.setAttribute("aria-label", "AR Hints: Arabic meanings above English terms");
    tBtn.addEventListener("click", function () { set(!on); if (tBtn.classList.contains("mini")) flashNote(); });
    doc.body.appendChild(tHost);
    paint();
    positionToggle();
    watchGear();
  }
  function paint() { if (tBtn) tBtn.setAttribute("aria-checked", on ? "true" : "false"); }
  /* on a phone the button has no words, so a short note says what it did */
  var noteT = 0;
  function flashNote() {
    var n = tSh && tSh.querySelector(".note");
    if (!n) return;
    n.textContent = on ? "AR Hints on" : "AR Hints off";
    var r = tBtn.getBoundingClientRect();
    n.style.right = Math.round(doc.documentElement.clientWidth - r.left + 8) + "px";
    n.style.top = Math.round(r.top + r.height / 2 - 13) + "px";
    n.classList.add("show");
    clearTimeout(noteT);
    noteT = setTimeout(function () { n.classList.remove("show"); }, 1300);
  }
  var small = window.matchMedia ? window.matchMedia("(max-width: 760px)") : null;
  /* 12px above the round settings button; where that button is hidden (the phone tab bar), above the tab bar */
  function gear() {
    var host = doc.getElementById("forlab-theme");
    return host && host.shadowRoot ? host.shadowRoot.querySelector(".fab") : null;
  }
  function positionToggle() {
    if (!tBtn) return;
    var g = gear(), r = g ? g.getBoundingClientRect() : null, mini = !!(small && small.matches);
    tBtn.classList.toggle("mini", mini);
    if (mini && r && r.width) {
      /* its centre on the settings button's top-left edge */
      tBtn.style.right = Math.round(doc.documentElement.clientWidth - r.left - 12) + "px";
      tBtn.style.bottom = Math.round(window.innerHeight - r.top - 12) + "px";
    } else if (mini) { tBtn.style.right = "14px"; tBtn.style.bottom = "calc(74px + env(safe-area-inset-bottom,0px))"; }
    else if (r && r.width) {
      tBtn.style.bottom = Math.round(window.innerHeight - r.top + 12) + "px";
      tBtn.style.right = Math.round(doc.documentElement.clientWidth - r.right) + "px";
    } else { tBtn.style.bottom = ""; tBtn.style.right = ""; }
  }
  /* out of the way while the settings panel is open (it opens over the same corner) */
  function watchGear() {
    var tries = 0;
    (function look() {
      var g = gear();
      if (!g) { if (tries++ < 40) setTimeout(look, 250); return; }
      positionToggle();
      new MutationObserver(function () { tBtn.hidden = g.getAttribute("aria-expanded") === "true"; positionToggle(); }).observe(g, { attributes: true, attributeFilter: ["aria-expanded", "style", "class"] });
    })();
  }

  /* ------------------------------------------------------------------ on and off */
  function set(state, keep) {
    on = !!state;
    if (keep !== false) { try { if (on) localStorage.setItem(KEY, "on"); else localStorage.removeItem(KEY); } catch (e) { /* not kept */ } }
    paint();
    root.classList.toggle("arh-on", on);
    if (on) {
      styles();
      loadDict().then(function () { if (on) { watch(); scan(doc.body); } }, function () { on = false; paint(); root.classList.remove("arh-on"); });
    } else unwrapAll();
  }
  /* "Reset defaults" in the settings, and the switch changed in another tab */
  window.addEventListener("forlab:reset", function () { set(false); });
  window.addEventListener("storage", function (e) { if (e.key === KEY) set(e.newValue === "on", false); });

  window.ForlabARHints = {
    on: function () { return on; },
    set: function (v) { set(v); },
    scan: function (node) { scan(node || doc.body); },
    refresh: function () { unwrapAll(); if (on) scan(doc.body); },
    lookup: function (text) {
      var q = String(text || "").trim().replace(/\s+/g, " ");
      if (!q) return Promise.resolve(null);
      return loadDict().then(function (d) {
        var term = termFor(q, true) || termFor(q, false);
        if (term && d[term]) return { term: term, ar: d[term][1] || d[term][0], mean: d[term][2] || "", source: "dictionary" };
        return null;
      }).catch(function () { return null; });
    }
  };

  function start() {
    makeToggle();
    if (on) set(true, false);
  }
  if (doc.body) start(); else doc.addEventListener("DOMContentLoaded", start);
})();
