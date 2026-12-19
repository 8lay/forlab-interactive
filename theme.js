/* Forlab appearance settings.
   One copy of this file is served by each Forlab site (forlab.me and interactive.forlab.me); keep the copies identical.
   The choice is stored in a cookie on .forlab.me so that every Forlab page, on either site, shows the same theme.
   Load it in <head> without defer so the theme is applied before the page paints. */
(function () {
  "use strict";
  var NAME = "forlab_theme";
  var root = document.documentElement;

  var localTest = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var HOME_ORIGIN = (localTest && window.FORLAB_HOME_ORIGIN) ? String(window.FORLAB_HOME_ORIGIN).replace(/\/$/, "") : "https://forlab.me";
  var INTERACTIVE_ORIGIN = (localTest && window.FORLAB_INTERACTIVE_ORIGIN) ? String(window.FORLAB_INTERACTIVE_ORIGIN).replace(/\/$/, "") : "https://interactive.forlab.me";
  var inAppFrame = false;
  var isAppShell = root.getAttribute("data-page") === "app-shell";

  /* Forlab pages are never shown inside another site's frame (that could be used to trick readers or get
     around the protections below): allow only our own forlab.me /app/ standalone PWA shell, and break out
     (staying blank if blocked) for every other framing origin. */
  if (window.top !== window.self) {
    var trustedParent = false;
    try {
      if (window.top === window.parent && window.name === "forlab-app-frame") {
        if (location.ancestorOrigins && location.ancestorOrigins.length === 1) {
          trustedParent = location.ancestorOrigins[0] === HOME_ORIGIN;
        } else if (document.referrer) {
          var refOrigin = new URL(document.referrer).origin;
          trustedParent = refOrigin === HOME_ORIGIN || (refOrigin === location.origin && sessionStorage.getItem("forlab:app-frame") === "1");
        } else {
          trustedParent = sessionStorage.getItem("forlab:app-frame") === "1";
        }
      }
    } catch (e) {}
    if (trustedParent) {
      inAppFrame = true;
      try { sessionStorage.setItem("forlab:app-frame", "1"); } catch (e) {}
    } else {
      root.style.display = "none";
      try { window.top.location.replace(window.self.location.href); } catch (e) { /* the frame blocks it */ }
    }
  }

  /* Ensure the ForLab tab logo is present on every page */
  if (document.head && !document.head.querySelector('link[rel~="icon"]')) {
    var icoSvg = document.createElement("link");
    icoSvg.rel = "icon"; icoSvg.type = "image/svg+xml"; icoSvg.href = "/favicon.svg";
    var icoPng = document.createElement("link");
    icoPng.rel = "icon"; icoPng.type = "image/png"; icoPng.href = "/favicon.png";
    document.head.appendChild(icoSvg);
    document.head.appendChild(icoPng);
  }

  /* The ForLab logo ends with the small red tile of forlab.me's home page (its ".dot"), on every page, always red
     whatever the theme or accent. A logo
     written as For<i>Lab</i>. gets the tile in place of the full stop, also when a page draws its bar later. */
  (function () {
    var css = document.createElement("style");
    css.textContent = "a.logo .fl-dot{display:inline-block;width:7.5px;height:4.5px;border-radius:999px;" +
      "background:#ff4f1f;margin-inline-start:3px;vertical-align:baseline;" +
      "transform:translateY(-1px) rotate(-22deg);transition:transform .3s cubic-bezier(.34,1.56,.64,1)}" +
      "a.logo:hover .fl-dot{transform:translateY(-4px) rotate(12deg)}" +
      "@media (prefers-reduced-motion:reduce){a.logo .fl-dot{transition:none}}";
    (document.head || document.documentElement).appendChild(css);
    function dotLogos() {
      var logos = document.querySelectorAll("a.logo");
      for (var i = 0; i < logos.length; i++) {
        var a = logos[i], lab = a.querySelector("i");
        if (!lab || a.querySelector(".dot, .fl-dot")) continue;
        var t = lab.nextSibling;
        if (!t || t.nodeType !== 3 || t.data.charAt(0) !== ".") continue;
        var dot = document.createElement("span");
        dot.className = "fl-dot"; dot.setAttribute("aria-hidden", "true");
        t.data = t.data.slice(1);
        a.insertBefore(dot, t);
        if (!t.data) a.removeChild(t);
      }
    }
    var dotQueued = false;
    function queueDots() { if (dotQueued) return; dotQueued = true; setTimeout(function () { dotQueued = false; dotLogos(); }, 0); }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", dotLogos); else dotLogos();
    if (window.MutationObserver) {
      new MutationObserver(function (ms) {
        for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length) { queueDots(); return; }
      }).observe(document.documentElement, { childList: true, subtree: true });
    }
  })();

  /* ---------------------------------------------------------------- colour helpers */
  function rgb(hex) {
    hex = hex.replace("#", "");
    if (hex.length === 3) hex = hex.replace(/(.)/g, "$1$1");
    var n = parseInt(hex, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function hex(c) { return "#" + c.map(function (v) { return ("0" + Math.round(Math.max(0, Math.min(255, v))).toString(16)).slice(-2); }).join(""); }
  function mix(a, b, w) { var x = rgb(a), y = rgb(b); return hex([0, 1, 2].map(function (i) { return x[i] * (1 - w) + y[i] * w; })); }
  function alpha(a, o) { var x = rgb(a); return "rgba(" + x[0] + "," + x[1] + "," + x[2] + "," + o + ")"; }
  function lum(h) {
    var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  /* nudge a colour towards white or black until it is readable on bg */
  function readable(color, bg, min) {
    var target = lum(bg) < 0.4 ? "#ffffff" : "#000000", out = color, w = 0;
    while (contrast(out, bg) < min && w < 1) { w += 0.06; out = mix(color, target, w); }
    return out;
  }

  /* ---------------------------------------------------------------- themes */
  var LIGHT = { ok: "#1a7f5a", okSoft: "#e2f3ea", okInk: "#12412f", bad: "#b93a48", badSoft: "#fbe9eb", badInk: "#7c2330",
    hl: "#ffe270", note: "#fff7cf", noteLine: "#e9d47a", noteInk: "#6b5400", noteIco: "#fbe98a", sun: "#8a6d00", sunSoft: "#fbf1cf",
    violet: "#5b4bc4", violetSoft: "#efecfb" };
  var DARK = { ok: "#4cc79a", okSoft: "#173328", okInk: "#c9f2e0", bad: "#f08a96", badSoft: "#3a1d22", badInk: "#ffd6db",
    hl: "rgba(255,214,90,.3)", note: "#2e2a14", noteLine: "#5c5220", noteInk: "#f2d675", noteIco: "#4a4218", sun: "#e8c860", sunSoft: "#3a3215",
    violet: "#a99cf5", violetSoft: "#26223f" };
  var THEMES = {
    light:    { label: "Light",    dark: false, bg: "#f7f8fa", surface: "#ffffff", sunk: "#eef0f4", text: "#171c26", body: "#333b49", muted: "#636d7c", line: "#e1e4ea", strong: "#c9ced8", panel: "#172033", accent: "#1f5fd1" },
    dark:     { label: "Dark",     dark: true,  bg: "#12151c", surface: "#1b1f29", sunk: "#232835", text: "#eef1f6", body: "#cfd5df", muted: "#98a2b3", line: "#2c3240", strong: "#3d4556", panel: "#0c0f15", accent: "#4f8df5" },
    midnight: { label: "Midnight", dark: true,  bg: "#0a0e1c", surface: "#131a30", sunk: "#1a2340", text: "#f1f4ff", body: "#cdd5ee", muted: "#97a3c7", line: "#232c4a", strong: "#35406a", panel: "#060914", accent: "#8b7cff" },
    sepia:    { label: "Sepia",    dark: false, bg: "#f4ecd8", surface: "#fbf5e6", sunk: "#eadfc6", text: "#3b2f20", body: "#4d4030", muted: "#6c5d48", line: "#dccfb2", strong: "#c4b491", panel: "#3b2f20", accent: "#a0522d" }
  };
  var ACCENTS = [["Blue", "#2878f0"], ["Violet", "#7a5cf0"], ["Teal", "#0f9d8a"], ["Green", "#2e9d4f"], ["Lime", "#aec40e"], ["Orange", "#e07a1f"], ["Rose", "#e0457b"]];
  var SIZES = { small: "93.75%", normal: "", large: "112.5%" };
  var DEFAULTS = { theme: "original", accent: "", size: "normal" };

  /* ---------------------------------------------------------------- storage */
  function clean(p) {
    p = p || {};
    return {
      theme: p.theme === "system" || THEMES[p.theme] ? p.theme : "original",
      accent: /^#[0-9a-f]{6}$/i.test(p.accent || "") ? p.accent.toLowerCase() : "",
      size: SIZES[p.size] != null ? p.size : "normal"
    };
  }
  function read() {
    var raw = null, m = document.cookie.match(new RegExp("(?:^|; )" + NAME + "=([^;]*)"));
    try { if (m) raw = decodeURIComponent(m[1]); else raw = localStorage.getItem(NAME); } catch (e) { /* storage blocked */ }
    try { return clean(raw ? JSON.parse(raw) : null); } catch (e) { return clean(null); }
  }
  function write(p) {
    var v = JSON.stringify(p);
    var domain = /(^|\.)forlab\.me$/.test(location.hostname) ? "; domain=.forlab.me" : "";
    try { document.cookie = NAME + "=" + encodeURIComponent(v) + domain + "; path=/; max-age=31536000; SameSite=Lax"; } catch (e) { /* cookies blocked */ }
    try { localStorage.setItem(NAME, v); } catch (e) { /* storage blocked */ }
  }

  /* ---------------------------------------------------------------- applying */
  var applied = [];
  function setVars(map) {
    applied.forEach(function (k) { root.style.removeProperty(k); });
    applied = Object.keys(map);
    applied.forEach(function (k) { root.style.setProperty(k, map[k]); });
  }
  function resolve(p) {
    if (p.theme !== "system") return p.theme;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function onColor(c) { return contrast(c, "#ffffff") >= contrast(c, "#111827") ? "#ffffff" : "#111827"; }
  function colorDist(a, b) {
    var x = rgb(a), y = rgb(b), r = (x[0] + y[0]) / 2;
    var dr = x[0] - y[0], dg = x[1] - y[1], db = x[2] - y[2];
    return Math.sqrt((2 + r / 256) * dr * dr + 4 * dg * dg + (2 + (255 - r) / 256) * db * db);
  }
  function hueOf(h) {
    var c = rgb(h).map(function (v) { return v / 255; });
    var mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]), d = mx - mn;
    if (d < 0.04) return -1;
    var hue = mx === c[0] ? ((c[1] - c[2]) / d) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4;
    hue = Math.round(hue * 60);
    return hue < 0 ? hue + 360 : hue;
  }
  function hueDiff(a, b) {
    var ha = hueOf(a), hb = hueOf(b);
    if (ha < 0 || hb < 0) return 180;
    var d = Math.abs(ha - hb);
    return d > 180 ? 360 - d : d;
  }
  /* Pick a vivid, unmistakable spark colour against any background (accent stage or dark panel).
     Keeps Forlab's signature vermilion #ff4f1f whenever it clearly pops; automatically adapts
     to high-contrast complementary electric hues on Orange, Rose, Lime, Sepia, or custom reds. */
  function sparkFor(bgHex) {
    var base = "#ff4f1f";
    if (hueDiff(base, bgHex) >= 65 && colorDist(base, bgHex) >= 260 && (contrast(base, bgHex) >= 1.75 || colorDist(base, bgHex) >= 340)) {
      return base;
    }
    var vivid = ["#0038e6", "#00f0d4", "#ffe500", "#e11d48", "#ff4f1f"];
    var best = "", bestScore = -1;
    for (var i = 0; i < vivid.length; i++) {
      var cand = vivid[i];
      var c = contrast(cand, bgHex);
      var d = colorDist(cand, bgHex);
      var hd = hueDiff(cand, bgHex);
      if (c < 2.4 || d < 280 || hd < 55) continue;
      var score = Math.min(c, 5.5) * 42 + Math.min(d, 520) * 0.55 + Math.min(hd, 180) * 0.65;
      if (score > bestScore) { bestScore = score; best = cand; }
    }
    if (best) return best;
    return contrast("#ffffff", bgHex) >= contrast("#111827", bgHex) ? "#ffffff" : "#111827";
  }

  function syncChrome(bg, dark) {
    var head = document.head || document.getElementsByTagName("head")[0];
    if (!head) return;
    var tc = head.querySelector('meta[name="theme-color"]');
    if (!tc) { tc = document.createElement("meta"); tc.name = "theme-color"; head.appendChild(tc); }
    tc.content = bg;
    var sb = head.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (!sb) { sb = document.createElement("meta"); sb.name = "apple-mobile-web-app-status-bar-style"; head.appendChild(sb); }
    sb.content = dark ? "black-translucent" : "default";
    if (inAppFrame) {
      try { window.parent.postMessage({ type: "forlab:theme-color", bg: bg, dark: !!dark }, HOME_ORIGIN); } catch (e) {}
    }
  }

  function isStandaloneMode() {
    if (inAppFrame) return true;
    if (localTest && window.FORLAB_FORCE_STANDALONE === true) return true;
    return !!((window.matchMedia && (window.matchMedia("(display-mode: standalone)").matches || window.matchMedia("(display-mode: fullscreen)").matches)) || window.navigator.standalone === true);
  }

  function syncStandalone() {
    root.classList.toggle("is-standalone", isStandaloneMode());
  }
  syncStandalone();
  if (window.matchMedia) {
    try { window.matchMedia("(display-mode: standalone)").addEventListener("change", syncStandalone); } catch (e) {}
  }

  /* Keep standalone PWA navigation same-origin on forlab.me via /app/ so Android Chrome never drops into a
     Custom Tab URL bar when opening interactive.forlab.me, and cleanly break out to top-level forlab.me links. */
  (function appBridge() {
    function findAnchor(e) {
      if (e.composedPath) {
        var path = e.composedPath();
        for (var i = 0; i < path.length; i++) {
          var node = path[i];
          if (node && node.tagName && node.tagName.toUpperCase() === "A" && node.getAttribute && node.getAttribute("href")) return node;
        }
      }
      return e.target && e.target.closest ? e.target.closest("a[href]") : null;
    }

    document.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = findAnchor(e);
      if (!a || a.hasAttribute("download")) return;
      var tgt = (a.getAttribute("target") || "").toLowerCase();
      if (tgt && tgt !== "_self") return;
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#" || /^(mailto:|tel:|javascript:)/i.test(href)) return;
      var u;
      try { u = new URL(a.href, location.href); } catch (_) { return; }

      if (inAppFrame && u.origin === HOME_ORIGIN) {
        e.preventDefault();
        try { window.parent.postMessage({ type: "forlab:top-nav", href: u.href }, HOME_ORIGIN); }
        catch (_) { window.top.location.href = u.href; }
        return;
      }

      if (!inAppFrame && !isAppShell && isStandaloneMode() && location.origin === HOME_ORIGIN && u.origin === INTERACTIVE_ORIGIN) {
        e.preventDefault();
        var rel = (u.pathname || "/") + (u.search || "") + (u.hash || "");
        window.location.href = "/app/?to=" + encodeURIComponent(rel);
      }
    }, true);

    if (inAppFrame) {
      function notifyPage() {
        try {
          window.parent.postMessage({
            type: "forlab:page",
            path: location.pathname + location.search + location.hash,
            title: document.title || "ForLab"
          }, HOME_ORIGIN);
        } catch (_) {}
      }
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", notifyPage);
      else notifyPage();
      window.addEventListener("load", notifyPage);
      window.addEventListener("pageshow", notifyPage);
    }
  })();

  function apply(p) {
    var name = resolve(p), t = THEMES[name], v = {};
    root.style.fontSize = SIZES[p.size];
    if (p.size === "normal") root.removeAttribute("data-size"); else root.setAttribute("data-size", p.size);

    if (!t) {
      /* original design: leave every page as it was built; carry the chosen accent everywhere with readable contrast */
      root.removeAttribute("data-themed");
      root.style.removeProperty("color-scheme");
      var origStage = p.accent || "#0038d1";
      var origSpark = sparkFor(origStage);
      v["--t-spark"] = origSpark;
      v["--t-spark-glow"] = alpha(origSpark, 0.48);
      v["--t-spark-panel"] = sparkFor("#0f172a");
      if (p.accent) {
        var origText = readable(p.accent, "#f7f9fc", 4.5);
        var origOn = onColor(p.accent);
        v["--blue"] = v["--accent"] = v["--t-accent"] = p.accent;
        v["--accent-ink"] = v["--t-accent-text"] = origText;
        v["--accent-soft"] = mix("#ffffff", p.accent, 0.14);
        v["--on-accent"] = v["--t-on-accent"] = origOn;
      }
      setVars(v);
      syncChrome(root.getAttribute("data-page") === "subjects-hub" ? "#f8f9fc" : "#f6f5f1", false);
      return;
    }

    var S = t.dark ? DARK : LIGHT;
    var accent = p.accent || t.accent;
    var accentText = readable(accent, t.bg, 4.5);
    var accentSoft = mix(t.surface, accent, t.dark ? 0.22 : 0.12);
    var hover = mix(t.surface, t.text, 0.04);
    var shadow = t.dark ? "0 1px 2px rgba(0,0,0,.4), 0 8px 24px rgba(0,0,0,.35)" : "0 1px 2px rgba(27,36,48,.05), 0 6px 18px rgba(27,36,48,.05)";
    var sp = sparkFor(accent);
    var spPanel = sparkFor(t.panel);

    /* shared tokens, used by the page-specific rules below and by this panel */
    v["--t-bg"] = t.bg; v["--t-surface"] = t.surface; v["--t-sunk"] = t.sunk; v["--t-text"] = t.text; v["--t-muted"] = t.muted;
    v["--t-line"] = t.line; v["--t-panel"] = t.panel; v["--t-accent"] = accent; v["--t-accent-text"] = accentText; v["--t-on-accent"] = onColor(accent);
    v["--t-spark"] = sp; v["--t-spark-glow"] = alpha(sp, 0.48); v["--t-spark-panel"] = spPanel;
    v["--t-bar"] = alpha(t.bg, 0.88); v["--t-ok"] = S.ok; v["--t-ok-soft"] = S.okSoft; v["--t-bad"] = S.bad; v["--t-bad-soft"] = S.badSoft;

    /* home, subjects and the older lecture pages */
    v["--ink"] = t.text; v["--muted"] = t.muted; v["--paper"] = t.bg; v["--card"] = t.surface; v["--line"] = t.line;
    v["--blue"] = accentText; v["--shadow"] = shadow;
    /* messages dashboard */
    v["--bg"] = t.bg; v["--surface-strong"] = t.surface; v["--text"] = t.text; v["--border"] = t.line; v["--accent-2"] = accentText; v["--danger"] = S.bad;
    /* interactive lectures (assets/lecture.css) */
    v["--surface"] = t.surface; v["--sunk"] = t.sunk; v["--body"] = t.body; v["--line-strong"] = t.strong;
    v["--accent"] = accent; v["--accent-ink"] = accentText; v["--accent-soft"] = accentSoft; v["--on-accent"] = onColor(accent);
    v["--ok"] = S.ok; v["--ok-soft"] = S.okSoft; v["--ok-ink"] = S.okInk; v["--bad"] = S.bad; v["--bad-soft"] = S.badSoft; v["--bad-ink"] = S.badInk;
    v["--hl"] = S.hl; v["--note"] = S.note; v["--note-line"] = S.noteLine; v["--note-ink"] = S.noteInk; v["--note-ico"] = S.noteIco;
    v["--sun"] = S.sun; v["--sun-soft"] = S.sunSoft; v["--violet"] = S.violet; v["--violet-soft"] = S.violetSoft;
    v["--navy"] = t.panel; v["--bar-bg"] = alpha(t.bg, 0.92); v["--hover"] = hover;

    root.setAttribute("data-themed", name);
    root.style.setProperty("color-scheme", t.dark ? "dark" : "light");
    setVars(v);
    syncChrome(t.bg, !!t.dark);
  }

  /* Rules for the pages that were built with fixed colours. They only apply while a theme other than "Original" is on.
     Each of those pages names itself with data-page on <html>. */
  var ACCENT = "var(--t-accent,var(--accent,var(--blue,#2878f0)))";
  /* scroll bars: a slim pill in the accent colour that fills in when touched. Applied to every scrolling box,
     not only the page; browsers without the -webkit- pseudo-elements (Firefox) get the same colours. */
  var SCROLLBARS =
    "@supports not selector(::-webkit-scrollbar){*{scrollbar-width:thin;scrollbar-color:" + ACCENT + " transparent}}" +
    "::-webkit-scrollbar{width:13px;height:13px}" +
    "::-webkit-scrollbar-track{background:transparent}" +
    "::-webkit-scrollbar-thumb{border:4px solid transparent;border-radius:99px;background:" + ACCENT + " padding-box;box-shadow:inset 0 0 0 99px rgba(255,255,255,.45)}" +
    "::-webkit-scrollbar-thumb:hover,::-webkit-scrollbar-thumb:active{border-width:3px;box-shadow:none}" +
    "::-webkit-scrollbar-corner,::-webkit-scrollbar-button{background:transparent;width:0;height:0}";
  /* the site's own panels and cards are sealed off from page styles (shadow DOM), so each one repeats this:
     their text cannot be selected (no browser selection menu), only what is typed into their fields */
  var NOSEL = "*{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}input,textarea{-webkit-user-select:text;user-select:text}";
  /* skeleton shimmer: grey bars in the shape of what is on its way, with a soft light sweeping across them. Any page
     (and the site's own panels, which repeat it) draws one with <span class='fl-sk' style='width:60%'></span>; .pill
     and .round change its corners, .fl-sk-sr keeps the words "Loading…" for screen readers. The bars take their grey
     from the text colour around them and the light from the page, so they follow every theme. */
  var SKEL = ".fl-sk{display:block;position:relative;overflow:hidden;height:.8em;border-radius:7px;background:color-mix(in srgb,currentColor 11%,transparent);isolation:isolate}" +
    ".fl-sk::after{content:'';position:absolute;inset:0;transform:translateX(-100%);background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--t-bg,var(--paper,var(--bg,#fff))) 62%,transparent),transparent);animation:fl-sk 1.5s ease-in-out infinite}" +
    ".fl-sk.pill{border-radius:99px}.fl-sk.round{border-radius:50%}" +
    ".fl-sk-sr{position:absolute!important;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}" +
    "@keyframes fl-sk{to{transform:translateX(100%)}}" +
    "@media(prefers-reduced-motion:reduce){.fl-sk::after{animation:none;opacity:0}}";
  var FIXES = SCROLLBARS + SKEL +
    /* no grey or blue box on phones when a button or link is tapped */
    "*{-webkit-tap-highlight-color:transparent}" +
    /* text can be selected only where it can carry a note (lecture sections, which turn it back on) and in fields;
       the owner's admin page keeps normal selection */
    /* no browser pull-to-refresh or overscroll bounce: the page draws its own (see "pull to refresh" below) */
    "html,body{overscroll-behavior-y:none}" +
    "html:not([data-page=admin]),html:not([data-page=admin]) body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}" +
    "html:not([data-page=admin]) :is(input,textarea,select,[contenteditable='true'],[contenteditable='']){-webkit-user-select:text;user-select:text}" +
    /* the header's account entry where there is no button bar: an icon, and the name only where there is room */
    "#forlab-account.fl-plain{display:inline-flex;align-items:center;gap:6px;min-width:0;flex:none}" +
    "#forlab-account.fl-plain .fl-name{max-width:9em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    "#forlab-account .fl-cta{white-space:nowrap}#forlab-account .fl-short{display:none}" +
    "@media(max-width:420px){#forlab-account.fl-out svg{display:none}#forlab-account .fl-long{display:none}#forlab-account .fl-short{display:inline}#forlab-account.bar-btn.fl-out .fl-cta{line-height:16px}}" +
    "@media(max-width:340px){#forlab-account.bar-btn.fl-out{padding:6px 8px!important}#forlab-account.fl-plain.fl-out{padding:6px 0!important}}" +
    "@media(max-width:600px){#forlab-account.fl-plain .fl-name{display:none}#forlab-account.fl-plain{padding:8px!important}}" +
    /* role badges (Admin, QA, Student): a hairline border, a faint tint, small type; they never change a row's height */
    ".fl-role{display:inline-flex;align-items:center;gap:4px;height:18px;padding:0 6px;border:1px solid;border-radius:5px;font:600 11px/1 'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',sans-serif;letter-spacing:.02em;white-space:nowrap;flex:none;vertical-align:middle}" +
    ".fl-role svg{width:10px;height:10px;flex:none;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}" +
    ".fl-role-admin{color:var(--t-accent,var(--accent,var(--blue,#2457d6)));background:color-mix(in srgb,var(--t-accent,var(--accent,var(--blue,#2457d6))) 8%,transparent);border-color:color-mix(in srgb,var(--t-accent,var(--accent,var(--blue,#2457d6))) 30%,transparent)}" +
    ".fl-role-qa{color:color-mix(in srgb,#b8730f 82%,var(--t-text,#1b2230));background:color-mix(in srgb,#d89a2b 9%,transparent);border-color:color-mix(in srgb,#d89a2b 38%,transparent)}" +
    ".fl-role-student{color:var(--t-muted,var(--muted,#667085));background:transparent;border-color:var(--t-line,var(--line,rgba(18,32,51,.16)))}" +
    "#forlab-account .fl-role{margin-left:2px}" +
    /* a long username never pushes the bar off the screen */
    "#forlab-account.bar-btn{min-width:0;flex:0 1 auto}#forlab-account.bar-btn>svg{flex:none}" +
    "#forlab-account.bar-btn>span:not(.fl-role){min-width:0;max-width:9em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    "@media(max-width:900px){#forlab-account .fl-role{display:none}}" +
    /* the Admin button, for accounts with the Admin role */
    "#forlab-admin-link{text-decoration:none;flex:none}" +
    /* forlab.me's menu row puts a wide gap between items; the Admin button and the account button stay a pair */
    ".nav-inner #forlab-account.fl-after-admin{margin-left:-16px!important}" +
    "@media(max-width:380px){.nav-inner #forlab-account.fl-after-admin{margin-left:-4px!important}}" +
    "#forlab-admin-link.fl-plain{display:inline-flex;align-items:center;gap:6px;padding:6px 4px;font-size:.94rem;font-weight:600;color:inherit;opacity:.8;white-space:nowrap}" +
    "#forlab-admin-link.fl-plain:hover{opacity:1}" +
    /* where the bar gets tight, the Admin button keeps only its icon (its name stays in aria-label and the tooltip) */
    "@media(max-width:900px){#forlab-admin-link .fl-al{display:none}#forlab-admin-link.bar-btn{padding:0 10px}}" +
    "html[data-page=home] .nav .pill{white-space:nowrap}" +
    "#loader.loader{display:none!important}" +
    "html[data-size] body{font-size:1rem}" +
    "html[data-themed][data-page] body{background:var(--t-bg);color:var(--t-text)}" +
    "html[data-themed][data-page] .loader{background:var(--t-bg)}" +
    "html[data-themed][data-page] .loader-track{background:var(--t-line)}" +
    /* home */
    "html[data-themed][data-page=home] .nav{background:var(--t-bar)}" +
    "html[data-themed][data-page=home] .pill:not(.on-stage):not(.stage-ghost){background:var(--t-accent);color:var(--t-on-accent);border-color:transparent;box-shadow:none}" +
    "html[data-themed][data-page=home] .pill.light{background:var(--t-surface);color:var(--t-text);border-color:var(--t-line)}" +
    "html[data-themed][data-page=home] .orbit-card{background:var(--t-surface);border-color:var(--t-line)}" +
    "html[data-themed][data-page=home] .feature-icon{color:#122033}" +
    "html[data-themed][data-page=home] .path{background:var(--t-panel);color:#fff}" +
    "html[data-themed][data-page=home] .path::after{background:var(--t-accent)}" +
    "html[data-themed][data-page=home] .contact-form input,html[data-themed][data-page=home] .contact-form textarea{background:var(--t-sunk);color:var(--t-text)}" +
    /* subjects and the older lecture list */
    "html[data-themed][data-page=subjects] .subject:not(.active),html[data-themed][data-page=subjects] .lecture{background:var(--t-surface)}" +
    "html[data-themed][data-page=subjects] .subject.active{background:var(--t-accent);color:var(--t-on-accent)}" +
    "html[data-themed][data-page=subjects] .subject.active p{color:inherit;opacity:.88}" +
    "html[data-themed][data-page=subjects] .note{background:var(--t-ok-soft);color:var(--t-ok)}" +
    /* the older single lecture page */
    "html[data-themed][data-page=lesson] .lesson{background:var(--t-surface)}" +
    "html[data-themed][data-page=lesson] .options button{background:var(--t-surface);color:var(--t-text);border-color:var(--t-line)}" +
    "html[data-themed][data-page=lesson] .options button.correct{background:var(--t-ok-soft);border-color:var(--t-ok)}" +
    "html[data-themed][data-page=lesson] .options button.wrong{background:var(--t-bad-soft);border-color:var(--t-bad)}" +
    "html[data-themed][data-page=lesson] .word{background:#fff;color:#122033}" +
    "html[data-themed][data-page=lesson] .next{background:var(--t-accent);color:var(--t-on-accent)}" +
    "";

  var pref = read();
  apply(pref);
  var fix = document.createElement("style");
  fix.id = "forlab-theme-fixes";
  fix.textContent = FIXES;
  (document.head || root).appendChild(fix);

  /* ---------------------------------------------------------------- loading screen
     Shown from the first moment of a page load until the page is ready. A soft blob with three smaller ones
     circling it; a "goo" filter makes them merge and separate like drops of liquid. Colours follow the theme.
     In an installed standalone PWA, skipped only on the initial cold launch (where the OS already showed the
     launch splash) so there are never two successive logos, then plays between every page transition. */
  (function loader() {
    if (root.getAttribute("data-loader") === "off") return;
    if (isStandaloneMode() && !inAppFrame) {
      var launched = false;
      try { launched = sessionStorage.getItem("forlab:launched") === "1"; } catch (e) {}
      if (!launched) {
        try { sessionStorage.setItem("forlab:launched", "1"); } catch (e) {}
        return;
      }
    }
    var BG = "var(--t-bg,var(--paper,var(--bg,#f7f9fc)))", INK = "var(--t-text,var(--ink,var(--text,#122033)))";
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var el = document.createElement("div");
    el.id = "forlab-loader";
    el.setAttribute("role", "status");
    el.setAttribute("aria-label", "Loading");
    el.innerHTML =
      "<style>" +
      "#forlab-loader{position:fixed;inset:0;z-index:2147482000;display:grid;place-items:center;align-content:center;gap:26px;background:" + BG + ";transition:opacity .24s ease,visibility .24s}" +
      "#forlab-loader.fl-out{opacity:0;visibility:hidden;pointer-events:none}" +
      "#forlab-loader svg{position:absolute;width:0;height:0}" +
      ".fl-stage{position:relative;width:150px;height:150px;filter:url(#fl-goo)}" +
      ".fl-stage span{position:absolute;left:50%;top:50%;border-radius:50%;background:" + ACCENT + "}" +
      ".fl-core{width:62px;height:62px;margin:-31px 0 0 -31px;animation:fl-breathe 2.6s ease-in-out infinite}" +
      ".fl-orb{width:22px;height:22px;margin:-11px 0 0 -11px;animation:fl-orbit 2.6s cubic-bezier(.45,.05,.55,.95) infinite}" +
      ".fl-orb.b{width:17px;height:17px;margin:-8.5px 0 0 -8.5px;animation-duration:3.4s;animation-delay:-1.1s}" +
      ".fl-orb.c{width:13px;height:13px;margin:-6.5px 0 0 -6.5px;animation-duration:4.2s;animation-delay:-2.3s;animation-direction:reverse}" +
      ".fl-word{font:700 1.05rem/1 'IBM Plex Sans',system-ui,sans-serif;letter-spacing:-.01em;color:" + INK + "}" +
      ".fl-word i{font-style:normal;color:" + ACCENT + "}" +
      "@keyframes fl-orbit{0%{transform:rotate(0) translateX(58px) scale(1)}50%{transform:rotate(180deg) translateX(20px) scale(.8)}100%{transform:rotate(360deg) translateX(58px) scale(1)}}" +
      "@keyframes fl-breathe{0%,100%{transform:scale(1);border-radius:50%}33%{transform:scale(1.08) rotate(8deg);border-radius:46% 54% 52% 48%/52% 46% 54% 48%}66%{transform:scale(.95) rotate(-6deg);border-radius:54% 46% 47% 53%/47% 53% 46% 54%}}" +
      "@media(prefers-reduced-motion:reduce){.fl-core,.fl-orb{animation:none}.fl-orb{transform:translateX(52px)}.fl-orb.b{transform:rotate(120deg) translateX(52px)}.fl-orb.c{transform:rotate(240deg) translateX(52px)}}" +
      "@media print{#forlab-loader{display:none}}" +
      "</style>" +
      "<svg aria-hidden='true'><filter id='fl-goo'><feGaussianBlur in='SourceGraphic' stdDeviation='7'/><feColorMatrix values='1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9'/></filter></svg>" +
      "<div class='fl-stage' aria-hidden='true'><span class='fl-core'></span><span class='fl-orb'></span><span class='fl-orb b'></span><span class='fl-orb c'></span></div>" +
      "<div class='fl-word' aria-hidden='true'>For<i>Lab</i>.</div>";
    root.appendChild(el);
    var started = Date.now(), gone = false;
    function hide() {
      if (gone) return;
      gone = true;
      setTimeout(function () {
        el.classList.add("fl-out");
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
      }, Math.max(0, (still ? 100 : 250) - (Date.now() - started)));
    }
    if (document.readyState === "complete") hide(); else window.addEventListener("load", hide);
    setTimeout(hide, 6000); /* never leave it up if something on the page is slow */
  })();

  /* ---------------------------------------------------------------- small helpers */
  function fire(name) { try { window.dispatchEvent(new CustomEvent(name)); } catch (e) { /* very old browser */ } }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }
  function lsKeys() { var out = []; try { for (var i = 0; i < localStorage.length; i++) out.push(localStorage.key(i)); } catch (e) { /* storage blocked */ } return out; }
  function cookieTail(maxAge) {
    return (/(^|\.)forlab\.me$/.test(location.hostname) ? "; domain=.forlab.me" : "") + "; path=/; max-age=" + maxAge + "; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
  }

  /* ---------------------------------------------------------------- account and sync
     Signing in is optional. Without an account everything stays in this browser.
     With an account, the theme, page preferences and learning progress are also saved on the Forlab API,
     so they follow the user to other browsers and devices.

     Pages that keep progress in localStorage name their subjects in <html data-progress="efc">.
     Progress entries live under  forlab:<subject>:<key>:state  and  forlab:<subject>:last .
     An entry looks like { at, resetAt, items: { id: { v, at } }, ...other fields }. Two copies of an entry are merged
     item by item (the newer `at` wins, and anything older than the latest `resetAt` is dropped), so work done on two
     devices is combined instead of one copy replacing the other. */
  var API = (window.FORLAB_API || "https://forlab-api-8lay-ecb3cmfpd7gxbmba.italynorth-01.azurewebsites.net").replace(/\/$/, "");
  var SESSION = "forlab_session", OWNER = "forlab_owner", PAGES = "forlab_prefs", LEFT = "forlab_left";
  var subjects = (root.getAttribute("data-progress") || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
  var session = null, remote = null, pending = null, timer = null, busy = false, note = "", retry = 0;
  var pagePrefs = {};
  var cookiesWork = navigator.cookieEnabled !== false;
  function cookieGet(name) { var m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)")); try { return m ? decodeURIComponent(m[1]) : null; } catch (e) { return null; } }
  function cookieSet(name, value, maxAge) { try { document.cookie = name + "=" + (value === null ? "" : encodeURIComponent(value)) + cookieTail(value === null ? 0 : (maxAge || 31536000)); } catch (e) { /* cookies blocked */ } }
  function sharedGet(name) { return cookiesWork ? cookieGet(name) : lsGet(name); }
  function sharedSet(name, value, maxAge) { if (cookiesWork) cookieSet(name, value, maxAge); else lsSet(name, value); }
  try { session = JSON.parse(sharedGet(SESSION) || "null"); } catch (e) { session = null; }
  if (!session || typeof session.token !== "string" || typeof session.username !== "string") session = null;
  try { pagePrefs = JSON.parse(lsGet(PAGES) || "{}") || {}; } catch (e) { pagePrefs = {}; }

  /* ---------------------------------------------------------------- cross-subdomain utility cookies (.forlab.me)
     1. forlab_last       Continue where you left off across forlab.me and interactive.forlab.me (90 days)
     2. forlab_voice      Voice gender, tutorial mute, and reading rate synced across subdomains (1 year)
     3. forlab_ref        Referral source (?ref= / ?utm_source= / external referrer) attached on sign-up (30 days)
     4. forlab_dismissed  One-time dismissed announcement banner IDs so banners do not nag on reload (90 days) */
  var CK_LAST = "forlab_last", CK_VOICE = "forlab_voice", CK_REF = "forlab_ref", CK_DISM = "forlab_dismissed";
  function ckJsonGet(name) {
    var raw = sharedGet(name) || lsGet(name);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }
  function ckJsonSet(name, obj, maxAge) {
    var str = obj == null ? null : JSON.stringify(obj);
    sharedSet(name, str, maxAge);
    lsSet(name, str);
  }
  function captureReferral() {
    var src = null;
    try {
      var sp = new URLSearchParams(location.search);
      var q = sp.get("ref") || sp.get("utm_source") || sp.get("from") || "";
      q = q.trim().slice(0, 64);
      if (q && /^[A-Za-z0-9._:@/-]{1,64}$/.test(q)) src = q;
      else if (!ckJsonGet(CK_REF) && document.referrer) {
        var host = new URL(document.referrer).hostname.replace(/^www\./, "").toLowerCase();
        if (host && !/(^|\.)forlab\.me$/.test(host) && host !== location.hostname && /^[a-z0-9.-]{1,64}$/.test(host)) src = "ref:" + host.slice(0, 56);
      }
    } catch (e) { /* ignore malformed URL */ }
    if (src) ckJsonSet(CK_REF, { src: src, at: Date.now() }, 30 * 86400);
  }
  captureReferral();

  var ForlabCookies = {
    get: sharedGet,
    set: sharedSet,
    getJSON: ckJsonGet,
    setJSON: ckJsonSet,
    getLast: function () {
      if (!session) return null;
      var d = ckJsonGet(CK_LAST);
      if (d && d.user && d.user !== session.username.toLowerCase()) return null;
      return d && typeof d.url === "string" && typeof d.code === "string" ? d : null;
    },
    saveLast: function (info) {
      if (!session || !info || !info.code || !info.url) return;
      ckJsonSet(CK_LAST, {
        user: session.username.toLowerCase(),
        subject: String(info.subject || "1904102").slice(0, 20),
        code: String(info.code).slice(0, 12),
        short: String(info.short || "").slice(0, 80),
        section: Math.max(0, Number(info.section) || 0),
        total: Math.max(1, Number(info.total) || 1),
        url: String(info.url).slice(0, 220),
        at: Date.now()
      }, 90 * 86400);
    },
    getVoice: function () {
      var v = ckJsonGet(CK_VOICE) || {};
      var g = v.gender === "female" ? "female" : v.gender === "male" ? "male" : (lsGet("forlab:voice") === "female" ? "female" : "male");
      var muted = typeof v.muted === "boolean" ? v.muted : (lsGet("forlab:tutor-voice") === "off");
      var rRaw = Number(v.rate != null ? v.rate : lsGet("forlab:voice-rate"));
      var rate = [0.85, 1, 1.25, 1.5].indexOf(rRaw) !== -1 ? rRaw : 1;
      return { gender: g, muted: muted, rate: rate };
    },
    setVoice: function (patch) {
      var cur = ForlabCookies.getVoice();
      if (patch && (patch.gender === "male" || patch.gender === "female")) cur.gender = patch.gender;
      if (patch && typeof patch.muted === "boolean") cur.muted = patch.muted;
      if (patch && [0.85, 1, 1.25, 1.5].indexOf(Number(patch.rate)) !== -1) cur.rate = Number(patch.rate);
      ckJsonSet(CK_VOICE, cur, 365 * 86400);
      lsSet("forlab:voice", cur.gender);
      lsSet("forlab:tutor-voice", cur.muted ? "off" : null);
      lsSet("forlab:voice-rate", String(cur.rate));
      return cur;
    },
    getReferral: function () {
      var r = ckJsonGet(CK_REF);
      return r && typeof r.src === "string" ? r.src : null;
    },
    isDismissed: function (id) {
      if (!id) return false;
      var list = ckJsonGet(CK_DISM);
      return Array.isArray(list) && list.indexOf(String(id)) !== -1;
    },
    dismiss: function (id) {
      if (!id) return;
      var list = ckJsonGet(CK_DISM);
      if (!Array.isArray(list)) list = [];
      if (list.indexOf(String(id)) === -1) list.push(String(id));
      ckJsonSet(CK_DISM, list.slice(-20), 90 * 86400);
    }
  };
  window.ForlabCookies = ForlabCookies;

  /* ---------------------------------------------------------------- XP & Levelling System (window.ForlabXP)
     Rewards reading sections, practice exercises, flash quizzes, predict mode, flashcards, final quizzes, and
     extra quiz games. Deduplicated per event ID in localStorage (`forlab:efc:xp:state`), synced to the user's
     account via CRDT progress merge, and mirrored to a `.forlab.me` cookie (`forlab_xp`) for cross-subdomain display. */
  var CK_XP = "forlab_xp", XP_LS = "forlab:efc:xp:state", XP_HYD = "forlab:xp:hydrated";
  /* progress kept in this browser: English for Computing ("forlab:efc:…", which also holds the XP record), every other
     subject ("forlab:s<course code>:…", see tools/build-course.mjs) and the daily challenge */
  function isProgressKey(k) { return k.indexOf("forlab:efc:") === 0 || /^forlab:s\d{4,10}:/.test(k) || k.indexOf("forlab:daily_done:") === 0; }
  var RANKS = [
    [20, "Lab Legend"], [16, "Forlab Grandmaster"], [13, "Systems Virtuoso"],
    [10, "Algorithm Architect"], [7, "Circuit Crafter"], [5, "Logic Builder"],
    [3, "Bit Explorer"], [1, "Curious Spark"]
  ];
  function rankOf(lvl) {
    for (var i = 0; i < RANKS.length; i++) if (lvl >= RANKS[i][0]) return RANKS[i][1];
    return "Curious Spark";
  }
  function xpNeed(lvl) { return 100 + (lvl - 1) * 60; }
  function levelInfo(totalXp) {
    var xp = Math.max(0, Math.floor(Number(totalXp) || 0)), lvl = 1, rem = xp;
    while (rem >= xpNeed(lvl)) { rem -= xpNeed(lvl); lvl++; }
    var need = xpNeed(lvl);
    return { xp: xp, level: lvl, rank: rankOf(lvl), current: rem, need: need, pct: Math.min(100, Math.round((rem / need) * 100)) };
  }
  function dayKey(ts) {
    var d = new Date(ts || Date.now());
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function loadXpRec() {
    try {
      var r = JSON.parse(lsGet(XP_LS) || "null");
      if (r && typeof r === "object" && r.items) return r;
    } catch (e) { /* unreadable */ }
    return { items: {}, resetAt: 0, streak: 0, lastDay: "", at: 0 };
  }
  function sumItems(rec) {
    var total = 0, cut = +rec.resetAt || 0;
    Object.keys(rec.items || {}).forEach(function (k) {
      var it = rec.items[k];
      if (it && +it.at > cut && Number(it.v) > 0) total += Number(it.v);
    });
    return total;
  }
  var XP_RESET = "forlab:progress_reset_at";
  function syncXpCookie(rec) {
    if (!session) {
      ckJsonSet(CK_XP, null);
      return { xp: 0, streak: 0, lastDay: "" };
    }
    var uid = session.username.toLowerCase();
    var total = sumItems(rec);
    var ck = ckJsonGet(CK_XP) || {};
    if (ck.user && ck.user !== uid) ck = {};
    var recReset = +rec.resetAt || 0, ckReset = +ck.resetAt || 0;
    var bestXp;
    if (recReset > (+ck.at || 0)) bestXp = total;
    else if (ckReset > (+rec.at || 0)) bestXp = 0;
    else bestXp = Math.max(total, Number(ck.xp) || 0);
    var st = recReset > (+ck.at || 0) ? (Number(rec.streak) || 0) : (Number(rec.streak) || Number(ck.streak) || 0);
    var ld = recReset > (+ck.at || 0) ? (rec.lastDay || "") : (rec.lastDay || ck.lastDay || "");
    if (ld && ld !== dayKey(Date.now()) && ld !== dayKey(Date.now() - 86400000)) st = 0;
    var resetAt = Math.max(recReset, ckReset);
    ckJsonSet(CK_XP, { user: uid, xp: bestXp, streak: st, lastDay: ld, resetAt: resetAt, at: Date.now() }, 365 * 86400);
    return { xp: bestXp, streak: st, lastDay: ld };
  }
  function hydrateExistingProgress() {
    if (!session) return;
    if (lsGet(XP_HYD) === "1" || Number(lsGet(XP_RESET) || 0) > 0) return;
    var rec = loadXpRec(), changed = false, now = Date.now();
    if (+rec.resetAt > 0) { lsSet(XP_HYD, "1"); return; }
    lsKeys().forEach(function (k) {
      var m = k.match(/^forlab:efc:(\d+\.\d+):state$/);
      if (!m) return;
      try {
        var st = JSON.parse(lsGet(k) || "null");
        if (!st || !st.items) return;
        Object.keys(st.items).forEach(function (id) {
          var it = st.items[id];
          if (!it) return;
          /* Only credit explicitly completed sections (s:), practice checks (p:), and passed quizzes (q) */
          if (id.indexOf("s:") === 0 && it.v === 1) {
            var ek = "sec:" + m[1] + ":" + id.slice(2);
            if (!rec.items[ek]) { rec.items[ek] = { v: 25, at: it.at || now }; changed = true; }
          } else if (id.indexOf("p:") === 0 && it.v === 1) {
            var pk = "prac:" + m[1] + ":" + id.slice(2);
            if (!rec.items[pk]) { rec.items[pk] = { v: 15, at: it.at || now }; changed = true; }
          } else if (id === "q" && it.v && it.v.total && it.v.best / it.v.total >= 0.8) {
            var qk = "quiz-pass:" + m[1];
            if (!rec.items[qk]) { rec.items[qk] = { v: 80, at: it.at || now }; changed = true; }
            if (it.v.best === it.v.total && !rec.items["quiz-perfect:" + m[1]]) {
              rec.items["quiz-perfect:" + m[1]] = { v: 40, at: it.at || now }; changed = true;
            }
          }
        });
      } catch (e) { /* skip */ }
    });
    lsSet(XP_HYD, "1");
    if (changed) {
      rec.at = now;
      lsSet(XP_LS, JSON.stringify(rec));
      syncXpCookie(rec);
    }
  }
  hydrateExistingProgress();

  /* Shadow-DOM floating XP toast + Level Up celebration banner */
  var xpToastHost = null, xpToastTimer = null;
  function showXpToast(amount, label, info) {
    if (!document.body || !document.body.attachShadow) return;
    if (!xpToastHost) {
      xpToastHost = document.createElement("div");
      xpToastHost.id = "forlab-xp-toast";
      var sh = xpToastHost.attachShadow({ mode: "open" });
      sh.innerHTML = "<style>:host{all:initial;position:fixed;left:20px;bottom:22px;z-index:2147482400;pointer-events:none}" +
        ".t{display:inline-flex;align-items:center;gap:9px;padding:7px 13px 7px 9px;border-radius:999px;background:var(--t-panel,#0f172a);color:#f8fafc;" +
        "border:1px solid rgba(255,255,255,.14);box-shadow:0 10px 28px rgba(10,16,32,.22);" +
        "font:600 12.5px/1.2 'IBM Plex Sans',system-ui,sans-serif;opacity:0;transform:translateY(10px);transition:opacity .2s ease,transform .28s cubic-bezier(.22,1,.36,1)}" +
        ".t.on{opacity:1;transform:none}.b{display:inline-flex;align-items:center;padding:3px 8px;border-radius:999px;background:var(--t-accent,var(--accent,#2878f0));" +
        "color:var(--t-on-accent,var(--on-accent,#fff));font:700 11.5px/1 'JetBrains Mono',monospace}.lbl{color:rgba(248,250,252,.86)}.lv{font:700 11px/1 'JetBrains Mono',monospace;color:rgba(248,250,252,.58);margin-left:2px}" +
        "@media(max-width:600px){:host{left:12px;bottom:74px}}</style>" +
        "<div class='t' role='status' aria-live='polite'><span class='b'></span><span class='lbl'></span><span class='lv'></span></div>";
      document.body.appendChild(xpToastHost);
    }
    var sh2 = xpToastHost.shadowRoot, box = sh2.querySelector(".t");
    sh2.querySelector(".b").textContent = "+" + amount + " XP";
    sh2.querySelector(".lbl").textContent = label || "Progress";
    sh2.querySelector(".lv").textContent = "LVL " + info.level;
    box.classList.remove("on"); void box.offsetWidth; box.classList.add("on");
    clearTimeout(xpToastTimer);
    xpToastTimer = setTimeout(function () { box.classList.remove("on"); }, 2100);
  }

  function showLevelUp(info) {
    if (!document.body || !document.body.attachShadow) return;
    var old = document.getElementById("forlab-levelup");
    if (old) old.remove();
    var host = document.createElement("div");
    host.id = "forlab-levelup";
    var sh = host.attachShadow({ mode: "open" });
    var ACC = "var(--t-accent,var(--accent,#0038d1))", ON = "var(--t-on-accent,var(--on-accent,#fff))";
    sh.innerHTML = "<style>:host{all:initial;position:fixed;inset:0;z-index:2147482500;display:grid;place-items:center;padding:20px;background:rgba(10,14,26,.48);backdrop-filter:blur(6px)}" +
      NOSEL + "*{box-sizing:border-box;font-family:'IBM Plex Sans',system-ui,sans-serif}" +
      ".card{position:relative;width:min(360px,100%);padding:26px 24px 22px;border-radius:20px;background:var(--t-panel,#0f172a);color:#f8fafc;text-align:center;" +
      "border:1px solid rgba(255,255,255,.14);box-shadow:0 24px 64px rgba(0,0,0,.38);overflow:hidden;animation:pop .32s cubic-bezier(.22,1,.36,1) both}" +
      ".ey{display:inline-block;padding:4px 10px;border-radius:999px;background:var(--t-spark,#ff4f1f);color:#fff;font:700 10.5px/1.3 'JetBrains Mono',monospace;letter-spacing:.1em;text-transform:uppercase}" +
      ".num{margin:14px 0 4px;font:700 48px/1 'JetBrains Mono',monospace;letter-spacing:-.04em;color:#fff}" +
      ".rk{margin:0;font:700 17px/1.3 'IBM Plex Sans',sans-serif;color:#ffb4c8}" +
      ".sub{margin:8px 0 18px;font-size:13px;color:rgba(248,250,252,.74)}" +
      ".bar{height:6px;border-radius:99px;background:rgba(255,255,255,.14);overflow:hidden;margin-bottom:18px}" +
      ".bar i{display:block;height:100%;border-radius:inherit;background:" + ACC + ";width:" + Math.max(8, info.pct) + "%}" +
      "button{padding:9px 20px;border:0;border-radius:999px;background:" + ACC + ";color:" + ON + ";font:700 13.5px/1 'IBM Plex Sans',sans-serif;cursor:pointer}" +
      "button:hover{filter:brightness(1.07)}" +
      "@keyframes pop{from{opacity:0;transform:translateY(12px) scale(.96)}}</style>" +
      "<div class='card' role='dialog' aria-modal='true' aria-label='Level up'><span class='ey'>Level Up</span>" +
      "<div class='num'>LVL " + info.level + "</div><p class='rk'>" + info.rank + "</p>" +
      "<p class='sub'>" + info.xp + " total XP · " + (info.need - info.current) + " XP to Level " + (info.level + 1) + "</p>" +
      "<div class='bar'><i></i></div><button type='button'>Continue</button></div>";
    var close = function () { if (host.parentNode) host.parentNode.removeChild(host); };
    sh.querySelector("button").addEventListener("click", close);
    host.addEventListener("click", function (e) { if (e.target === host) close(); });
    document.body.appendChild(host);
    setTimeout(close, 4600);
  }

  var ForlabXP = {
    get: function () {
      if (!session) {
        var z = levelInfo(0);
        z.streak = 0;
        z.lastDay = "";
        z.signedIn = false;
        return z;
      }
      var uid = session.username.toLowerCase();
      var rec = loadXpRec(), ck = ckJsonGet(CK_XP) || {};
      if (ck.user && ck.user !== uid) ck = {};
      var recReset = +rec.resetAt || 0, ckReset = +ck.resetAt || 0;
      var total;
      if (recReset > (+ck.at || 0)) total = sumItems(rec);
      else if (ckReset > (+rec.at || 0)) total = Number(ck.xp) || 0;
      else total = Math.max(sumItems(rec), Number(ck.xp) || 0);
      var info = levelInfo(total);
      var st = recReset > (+ck.at || 0) ? (Number(rec.streak) || 0) : (Number(rec.streak) || Number(ck.streak) || 0);
      var ld = recReset > (+ck.at || 0) ? (rec.lastDay || "") : (rec.lastDay || ck.lastDay || "");
      if (ld && ld !== dayKey(Date.now()) && ld !== dayKey(Date.now() - 86400000)) st = 0;
      info.streak = st;
      info.lastDay = ld;
      info.signedIn = true;
      return info;
    },
    resetLocal: function (ts) {
      var now = Number(ts) || Date.now();
      lsKeys().forEach(function (k) {
        if (isProgressKey(k)) lsSet(k, null);
      });
      lsSet(XP_RESET, String(now));
      lsSet(XP_HYD, "1");
      var empty = { items: {}, resetAt: now, streak: 0, lastDay: "", at: now };
      lsSet(XP_LS, JSON.stringify(empty));
      if (session) {
        ckJsonSet(CK_XP, { user: session.username.toLowerCase(), xp: 0, streak: 0, lastDay: "", resetAt: now, at: now }, 365 * 86400);
      } else {
        ckJsonSet(CK_XP, null);
      }
      ckJsonSet(CK_LAST, null);
      fire("forlab:progress");
      fire("forlab:xp");
      if (ui && ui.account) ui.account();
    },
    earn: function (key, amount, label, opts) {
      if (!session) return null;
      amount = Math.floor(Number(amount) || 0);
      if (!key || amount <= 0) return null;
      opts = opts || {};
      var rec = loadXpRec();
      var cut = +rec.resetAt || 0;
      var k = String(key).slice(0, 64);
      if (!opts.repeat && rec.items[k] && +rec.items[k].at > cut) return null;
      var before = ForlabXP.get();
      var now = Date.now(), today = dayKey(now), yday = dayKey(now - 86400000);
      var added = amount;
      /* daily streak tracking + first-win-of-the-day +20 XP */
      var dailyBonus = false;
      if (rec.lastDay !== today) {
        rec.streak = rec.lastDay === yday ? (Number(rec.streak) || 0) + 1 : 1;
        rec.lastDay = today;
        var dk = "daily:" + today;
        if (!rec.items[dk] || +rec.items[dk].at <= cut) { rec.items[dk] = { v: 20, at: now }; added += 20; dailyBonus = true; }
      }
      var storeKey = opts.repeat ? k + ":" + now.toString(36) : k;
      rec.items[storeKey] = { v: amount, at: now };
      rec.at = now;
      lsSet(XP_LS, JSON.stringify(rec));
      syncXpCookie(rec);
      if (window.ForlabAccount && window.ForlabAccount.saveProgress) {
        window.ForlabAccount.saveProgress("efc", "xp", rec);
      }
      var after = ForlabXP.get();
      fire("forlab:xp");
      if (ui && ui.account) ui.account();
      if (!opts.silent) {
        showXpToast(added, dailyBonus ? (label || "Progress") + " + Daily bonus" : label, after);
        if (after.level > before.level) setTimeout(function () { showLevelUp(after); }, 420);
      }
      return after;
    }
  };
  window.ForlabXP = ForlabXP;
  window.addEventListener("forlab:progress", function () { syncXpCookie(loadXpRec()); fire("forlab:xp"); if (ui && ui.account) ui.account(); });

  function request(method, path, body, keepalive) {
    var headers = { "Content-Type": "application/json" };
    if (session) headers.Authorization = "Bearer " + session.token;
    return fetch(API + path, { method: method, headers: headers, credentials: "include", body: body === undefined ? undefined : JSON.stringify(body), keepalive: !!keepalive })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, json: j || {} }; }); });
  }
  function setNote(text) { note = text; if (ui) ui.account(); }
  /* the message for a refused sign-in or sign-up, when the owner or the guard has blocked it */
  function blockMessage(j) {
    var when = j.permanent || !j.until ? "" : new Date(+j.until).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
    if (j.accountBlocked) return j.permanent ? "This account has been blocked permanently." : "This account is blocked until " + when + (j.reason === "strikes" ? ", after 3 strikes." : ".");
    if (j.banned) return j.permanent ? "Your network has been blocked from Forlab. You can't sign in or create an account from it." : "You can't sign in or create an account from this network until " + when + ".";
    return null;
  }

  function localKey(subject, key) { return "forlab:" + subject + ":" + (key === "last" ? "last" : key + ":state"); }
  function localProgress(subject) {
    var pre = "forlab:" + subject + ":", out = {};
    lsKeys().forEach(function (k) {
      if (k.indexOf(pre) !== 0) return;
      var rest = k.slice(pre.length), key = rest === "last" ? "last" : (/:state$/.test(rest) ? rest.slice(0, -6) : null);
      if (!key) return;
      try { var v = JSON.parse(lsGet(k)); if (v && typeof v === "object") out[key] = v; } catch (e) { /* not ours */ }
    });
    return out;
  }
  function mergeRecords(a, b) {
    var newer = (+a.at || 0) >= (+b.at || 0) ? a : b, out = {}, k;
    for (k in newer) if (Object.prototype.hasOwnProperty.call(newer, k)) out[k] = newer[k];
    if (a.items || b.items) {
      var resetAt = Math.max(+a.resetAt || 0, +b.resetAt || 0), items = {};
      [a, b].forEach(function (rec) {
        Object.keys(rec.items || {}).forEach(function (id) {
          var it = rec.items[id];
          if (!it || !(+it.at > resetAt)) return;
          if (!items[id] || +it.at > +items[id].at) items[id] = it;
        });
      });
      out.items = items; out.resetAt = resetAt;
    }
    /* extra-quiz attempts made on two devices: keep both lists' attempts, the latest 15 */
    if (Array.isArray(a.attempts) || Array.isArray(b.attempts)) {
      var seenAt = {}, all = [];
      (a.attempts || []).concat(b.attempts || []).forEach(function (t) { if (t && !seenAt[t.at]) { seenAt[t.at] = 1; all.push(t); } });
      out.attempts = all.sort(function (x, y) { return x.at - y.at; }).slice(-15);
    }
    return out;
  }
  /* what an entry holds, ignoring when it was last written */
  function content(rec) {
    if (!rec) return "";
    if (!rec.items) { var c = {}; Object.keys(rec).sort().forEach(function (k) { if (k !== "at") c[k] = rec[k]; }); return JSON.stringify(c); }
    return (+rec.resetAt || 0) + "|" + Object.keys(rec.items).sort().map(function (id) { return id + ":" + JSON.stringify(rec.items[id].v) + "@" + rec.items[id].at; }).join(",");
  }
  function remoteEntry(s, k) { return (remote && remote.progress && remote.progress[s] && remote.progress[s][k]) || null; }
  /* combine a local and a server copy; returns what to keep here, and whether the server needs it */
  function reconcile(subject, key, local, server) {
    if (!server) return { keep: local, push: true, changed: false };
    if (!local) return { keep: server, push: false, changed: true };
    if (content(local) === content(server)) return { keep: local, push: false, changed: false };
    var merged = mergeRecords(local, server);
    var needsPush = content(merged) !== content(server);
    if (needsPush) merged.at = Math.max(Date.now(), (+server.at || 0) + 1, (+local.at || 0) + 1);
    else merged = server;
    return { keep: merged, push: needsPush, changed: content(merged) !== content(local) };
  }
  function wipeLocal() {
    lsKeys().forEach(function (k) {
      if (isProgressKey(k)) lsSet(k, null);
    });
    subjects.forEach(function (s) { Object.keys(localProgress(s)).forEach(function (k) { lsSet(localKey(s, k), null); }); });
    lsSet(XP_HYD, null);
    ckJsonSet(CK_XP, null);
    ckJsonSet(CK_LAST, null);
  }
  /* Progress in this browser belongs to whoever was signed in when it was made ("" = nobody).
     If that is no longer the current user, it must not be shown to, or merged into, someone else. */
  function reconcileOwner() {
    var was = lsGet(OWNER) || "", now = session ? session.username.toLowerCase() : "";
    if (!was || was === now) {
      if (now) lsSet(OWNER, now);
      else if (ckJsonGet(CK_XP) || ckJsonGet(CK_LAST)) { ckJsonSet(CK_XP, null); ckJsonSet(CK_LAST, null); }
      return false;
    }
    /* The progress here was made by `was`. Remove it when someone else is signed in, or when `was` signed out
       (possibly on the other Forlab site, which leaves the shared marker). An expired session keeps it, so nothing unsaved is lost. */
    if (now || sharedGet(LEFT) === was) { wipeLocal(); lsSet(OWNER, now || null); return true; }
    return false;
  }

  function collectPrefs() { return { theme: clean(pref), pages: pagePrefs }; }
  function enqueue(patch) {
    if (!session) return;
    pending = pending || {};
    if (patch.prefs) pending.prefs = patch.prefs;
    if (patch.progress) {
      pending.progress = pending.progress || {};
      Object.keys(patch.progress).forEach(function (s) {
        pending.progress[s] = pending.progress[s] || {};
        Object.keys(patch.progress[s]).forEach(function (k) { pending.progress[s][k] = patch.progress[s][k]; });
      });
    }
    clearTimeout(timer);
    timer = setTimeout(flush, 900);
  }
  function flush(keepalive) {
    clearTimeout(timer);
    if (!session || !pending || busy) return Promise.resolve();
    var sending = pending;
    pending = null; busy = true;
    setNote("Saving…");
    /* tell the server which version of each entry this browser last saw, so it can refuse to overwrite a newer one */
    var body = { prefs: sending.prefs, progress: sending.progress };
    if (sending.progress) {
      body.base = {};
      Object.keys(sending.progress).forEach(function (s) {
        body.base[s] = {};
        Object.keys(sending.progress[s]).forEach(function (k) { var e = remoteEntry(s, k); body.base[s][k] = e ? +e.at || 0 : 0; });
      });
    }
    return request("PUT", "/api/account/data", body, keepalive).then(function (r) {
      busy = false;
      if (r.ok) {
        remote = r.json.data; retry = 0;
        var again = {}, touched = false, conflicts = r.json.conflicts || {};
        Object.keys(conflicts).forEach(function (s) {
          Object.keys(conflicts[s]).forEach(function (k) {
            /* the server had a newer copy: combine it with ours, keep the result here, and send it back */
            var mine = null;
            try { mine = JSON.parse(lsGet(localKey(s, k)) || "null"); } catch (e) { mine = null; }
            mine = mine || sending.progress[s][k];
            var res = reconcile(s, k, mine, conflicts[s][k]);
            if (subjects.indexOf(s) !== -1 && res.changed) { lsSet(localKey(s, k), JSON.stringify(res.keep)); touched = true; }
            if (res.push) (again[s] = again[s] || {})[k] = res.keep;
          });
        });
        if (touched) fire("forlab:progress");
        if (Object.keys(again).length) enqueue({ progress: again });
        setNote("All changes saved");
      }
      else if (r.status === 401) { expire(); return; }
      else if (isPaused(r)) { pauseOut(r); return; }
      else if (r.status === 400 || r.status === 413) { setNote("Could not save: " + (r.json.error || "the data was rejected")); return; }
      else throw new Error("server " + r.status);
      if (pending) flush();
    }).catch(function () {
      busy = false;
      /* keep what was not saved; anything queued meanwhile is newer and wins */
      var newer = pending; pending = null;
      var keep = sending;
      if (newer) { if (newer.prefs) keep.prefs = newer.prefs; if (newer.progress) { keep.progress = keep.progress || {}; Object.keys(newer.progress).forEach(function (s) { keep.progress[s] = keep.progress[s] || {}; Object.keys(newer.progress[s]).forEach(function (k) { keep.progress[s][k] = newer.progress[s][k]; }); }); } }
      pending = keep;
      setNote("Could not reach the server. Your changes are kept here and will be sent again.");
      retry = Math.min(retry + 1, 6);
      clearTimeout(timer);
      timer = setTimeout(flush, 4000 * retry);
    });
  }

  /* bring this browser and the account into agreement, for the subjects this page keeps */
  function mergeProgress() {
    var changed = false, patch = {};
    subjects.forEach(function (s) {
      var r = (remote && remote.progress && remote.progress[s]) || {}, l = localProgress(s), seen = {};
      Object.keys(r).concat(Object.keys(l)).forEach(function (k) {
        if (seen[k]) return; seen[k] = true;
        var res = reconcile(s, k, l[k] || null, r[k] || null);
        if (res.changed) { lsSet(localKey(s, k), JSON.stringify(res.keep)); changed = true; }
        if (res.push) (patch[s] = patch[s] || {})[k] = res.keep;
      });
    });
    /* Also keep XP in sync even on pages that don't declare data-progress="efc" (e.g. home page & /subjects/) */
    if (subjects.indexOf("efc") === -1 && remote && remote.progress && remote.progress.efc && remote.progress.efc.xp) {
      var localXp = null;
      try { localXp = JSON.parse(lsGet(XP_LS) || "null"); } catch (e) { localXp = null; }
      var xpRes = reconcile("efc", "xp", localXp, remote.progress.efc.xp);
      if (xpRes.changed && xpRes.keep) { lsSet(XP_LS, JSON.stringify(xpRes.keep)); changed = true; }
      if (xpRes.push && xpRes.keep) (patch.efc = patch.efc || {}).xp = xpRes.keep;
    }
    if (Object.keys(patch).length) enqueue({ progress: patch });
    if (changed) fire("forlab:progress");
  }
  function adopt(data, serverResetAt) {
    remote = data && typeof data === "object" ? data : {};
    var resetTs = Number(serverResetAt) || 0;
    var localReset = Number(lsGet(XP_RESET) || 0);
    if (resetTs > localReset) {
      ForlabXP.resetLocal(resetTs);
    }
    var p = remote.prefs || {};
    if (p.theme) {
      pref = clean(p.theme); write(pref); apply(pref);
      pagePrefs = p.pages && typeof p.pages === "object" ? p.pages : {};
      lsSet(PAGES, JSON.stringify(pagePrefs));
      fire("forlab:prefs");
    } else {
      enqueue({ prefs: collectPrefs() }); /* a new account takes this browser's settings */
    }
    mergeProgress();
    hydrateExistingProgress();
    syncXpCookie(loadXpRec());
    fire("forlab:xp");
    if (ui) { ui.sync(); ui.account(); }
  }
  function saveSession() { sharedSet(SESSION, session ? JSON.stringify(session) : null); if (session) sharedSet(LEFT, null); }
  function leave() {
    var who = session ? session.username.toLowerCase() : "";
    session = null; remote = null; pending = null;
    if (who) sharedSet(LEFT, who);
    saveSession();
    wipeLocal();
    lsSet(OWNER, null);
  }
  function expire(why) {
    session = null; remote = null; pending = null; saveSession();
    ckJsonSet(CK_XP, null);
    setNote(why == null ? "Your session has ended. Please sign in again." : why);
    fire("forlab:xp");
    fire("forlab:account");
  }
  /* the owner switched signing in off: signed out for now. Progress and notes stay in this browser (and on the
     account), and come back on the next sign-in; the reader sees the same plain error as a refused sign-in. */
  function isPaused(r) { return r && r.status === 403 && r.json && r.json.paused; }
  var failedMsg = null; /* shown once the settings panel exists */
  /* the account was blocked by its third strike, caught on this page: signed out, keeping this browser's copy */
  function accountBlockedOut(j) { expire(blockMessage(j)); }
  function pauseOut(r) {
    var msg = (r.json && r.json.error) || "Something went wrong. Please try again later.";
    expire("");
    if (ui && ui.failed) ui.failed(msg); else failedMsg = msg;
  }

  var account = {
    user: function () { return session ? session.username : null; },
    note: function () { return note; },
    start: function (kind, username, password) {
      var body = { username: username, password: password };
      if (kind === "register") {
        body.data = { prefs: collectPrefs() };
        var refSrc = ForlabCookies.getReferral();
        if (refSrc) body.referral = refSrc;
      }
      return request("POST", "/api/account/" + kind, body).then(function (r) {
        if (!r.ok) throw new Error(blockMessage(r.json) || r.json.error || "Something went wrong. Please try again.");
        session = { token: r.json.token, username: r.json.username, role: r.json.role || (session && session.role) || "student", mark: r.json.mark || (session && session.mark) || null, ref: r.json.ref || (session && session.ref) || null };
        saveSession();
        var wiped = reconcileOwner();
        note = "Signed in";
        adopt(r.json.data, r.json.progressResetAt);
        if (wiped) fire("forlab:progress");
        fire("forlab:xp");
        fire("forlab:account");
      });
    },
    signOut: function () {
      return flush().catch(function () {}).then(function () {
        request("POST", "/api/account/logout").catch(function () {});
        leave();
        note = "";
        fire("forlab:progress");
        fire("forlab:xp");
        fire("forlab:account");
        if (ui) ui.account();
      });
    },
    changeUsername: function (next) {
      return request("POST", "/api/account/username", { username: next }).then(function (r) {
        if (!r.ok) throw new Error((r.json && r.json.error) || "Could not change the username.");
        session.username = r.json.username;
        lsSet(OWNER, session.username.toLowerCase());
        saveSession();
        setNote("Username changed to " + session.username + ".");
        fire("forlab:account");
      });
    },
    changePassword: function (current, next) {
      return request("POST", "/api/account/password", { currentPassword: current, newPassword: next }).then(function (r) {
        if (!r.ok) throw new Error(r.json.error || "Could not change the password.");
        session = { token: r.json.token, username: r.json.username, role: r.json.role || (session && session.role) || "student", mark: r.json.mark || (session && session.mark) || null, ref: r.json.ref || (session && session.ref) || null };
        saveSession();
        setNote("Password changed. Other devices have been signed out.");
      });
    },
    remove: function (password) {
      return request("DELETE", "/api/account", { password: password }).then(function (r) {
        if (!r.ok) throw new Error(r.json.error || "Could not delete the account.");
        leave();
        note = "Your account was deleted.";
        fire("forlab:progress"); fire("forlab:xp"); fire("forlab:account");
        if (ui) ui.account();
      });
    }
  };

  /* what other scripts on the page may use */
  window.ForlabAccount = {
    user: account.user,
    /* the signed-in user's role: "admin", "qa" or "student" (null when signed out); only shown, never trusted:
       the API checks the role itself */
    role: function () { return session ? (/^(admin|qa|student)$/.test(session.role) ? session.role : "student") : null; },
    /* the signed-in user's seed for the hidden marks in lecture text, or null */
    mark: function () { return session && typeof session.mark === "string" ? session.mark : null; },
    /* the signed-in user's short reference, shown on the lecture pages */
    ref: function () { return session && typeof session.ref === "string" ? session.ref : null; },
    /* page preferences that should follow the user, e.g. switches in the lecture sidebar */
    getPref: function (key, fallback) { return Object.prototype.hasOwnProperty.call(pagePrefs, key) ? pagePrefs[key] : fallback; },
    setPref: function (key, value) { pagePrefs[key] = value; lsSet(PAGES, JSON.stringify(pagePrefs)); enqueue({ prefs: collectPrefs() }); },
    /* call after writing a progress entry to localStorage; value must carry an `at` timestamp */
    saveProgress: function (subject, key, value) { var p = {}; p[subject] = {}; p[subject][key] = value; enqueue({ progress: p }); },
    flush: function () { return flush(); },
    /* an API call made as the signed-in user; resolves to { ok, status, json } */
    call: function (method, path, body) { return request(method, path, body); }
  };

  if (reconcileOwner()) fire("forlab:progress");
  if (session) {
    request("GET", "/api/account").then(function (r) {
      if (r.ok) {
        var renamed = r.json.username && session.username !== r.json.username;
        session.username = r.json.username; note = "All changes saved";
        if (renamed) { lsSet(OWNER, session.username.toLowerCase()); saveSession(); fire("forlab:account"); if (ui) ui.account(); }
        if (r.json.role && session.role !== r.json.role) { session.role = r.json.role; saveSession(); fire("forlab:account"); if (ui) ui.account(); }
        if ((r.json.mark && session.mark !== r.json.mark) || (r.json.ref && session.ref !== r.json.ref)) { session.mark = r.json.mark || session.mark; session.ref = r.json.ref || session.ref; saveSession(); fire("forlab:mark"); }
        adopt(r.json.data, r.json.progressResetAt);
      }
      else if (r.status === 401) expire();
      else if (isPaused(r)) pauseOut(r);
      else if (r.status === 403 && r.json && r.json.accountBlocked) expire(blockMessage(r.json));
      else setNote("Could not reach the server. Working from this browser's copy.");
    }).catch(function () { setNote("Could not reach the server. Working from this browser's copy."); });
  }
  window.addEventListener("pagehide", function () { if (pending) flush(true); });

  /* ---- notices: strikes from an admin, a removed strike, a lifted block... Kept in the account's inbox (Settings >
     Notices); one that is new is also shown live at the top of the page, on the next "still here" below. */
  var noticeUnread = 0, noticeList = null, noticeShown = {};
  function liveNotices(list) {
    /* each notice once per page; the API is told once it has been on screen (or dismissed), so a page that reloads
       straight away (signing in from a lecture) shows it again on the next page instead of losing it */
    list = (list || []).filter(function (x) { return x && x.id && !noticeShown[x.id]; });
    if (!document.body || !list.length) return;
    list.forEach(function (x) { noticeShown[x.id] = 1; });
    var ids = list.map(function (x) { return x.id; }), told = false;
    var tell = function () { if (told) return; told = true; request("POST", "/api/account/notices/shown", { ids: ids }).catch(function () { /* shown again next time */ }); };
    setTimeout(tell, 1500);
    var n = list[0], more = list.length - 1, bad = n.kind === "strike" || n.kind === "blocked" || n.kind === "payment_rejected" || n.kind === "access_revoked";
    var old = document.getElementById("forlab-live-notice");
    if (old) old.remove();
    var host = document.createElement("div");
    host.id = "forlab-live-notice";
    host.setAttribute("data-kind", n.kind || "");
    document.body.appendChild(host);
    var sh = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
    var TX = "var(--t-text,#1b2230)", MU = "var(--t-muted,#667085)", LN = "var(--t-line,rgba(18,32,51,.16))", SF = "var(--t-surface,#fff)";
    var EDGE = bad ? "var(--t-bad,#b93a48)" : "var(--t-ok,#1d7a46)", AC = "var(--t-accent,#2457d6)";
    var lim = +n.limit || 3, has = typeof n.strikes === "number";
    sh.innerHTML = "<style>:host{all:initial}" + NOSEL + "*{box-sizing:border-box;font-family:'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',sans-serif}" +
      ".w{position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:2147482600;width:min(440px,calc(100vw - 32px));padding:16px 40px 14px 18px;border:1px solid " + LN + ";border-left:4px solid " + EDGE + ";border-radius:12px;background:" + SF + ";color:" + TX + ";box-shadow:0 18px 50px rgba(0,0,0,.24)}" +
      "b{display:block;font-size:15px;margin-bottom:4px}p{margin:0;font-size:14px;line-height:1.5;color:" + MU + "}" +
      ".dots{display:flex;gap:5px;margin-top:10px}.dots i{width:22px;height:5px;border-radius:9px;background:" + LN + "}.dots i.on{background:" + EDGE + "}" +
      ".foot{display:flex;align-items:center;gap:12px;margin-top:10px;font-size:12.5px;color:" + MU + "}" +
      ".open{border:0;background:none;padding:0;color:" + AC + ";font-weight:600;font-size:12.5px;font-family:inherit;text-decoration:underline;cursor:pointer}" +
      ".x{position:absolute;top:10px;right:10px;border:0;background:none;color:" + MU + ";font-size:18px;line-height:1;cursor:pointer;padding:4px 6px;border-radius:6px}" +
      "button:focus-visible{outline:2px solid " + AC + "}" +
      "@media(prefers-reduced-motion:no-preference){.w{animation:in .2s ease-out}@keyframes in{from{opacity:0;transform:translate(-50%,-8px)}to{opacity:1;transform:translate(-50%,0)}}}</style>" +
      "<div class='w' role='alert'><button class='x' type='button' aria-label='Dismiss'>×</button><b></b><p></p>" +
      (has ? "<div class='dots' aria-hidden='true'>" + Array.apply(null, Array(lim)).map(function (x, i) { return "<i" + (i < n.strikes ? " class='on'" : "") + "></i>"; }).join("") + "</div>" : "") +
      "<div class='foot'><button class='open' type='button'>Open notices</button>" + (more > 0 ? "<span>and " + more + " more</span>" : "") + "</div></div>";
    sh.querySelector("b").textContent = n.title || "Notice";
    sh.querySelector("p").textContent = n.text || "";
    var close = function () { if (host.parentNode) host.remove(); tell(); };
    sh.querySelector(".x").addEventListener("click", function (e) { e.stopPropagation(); close(); });
    sh.querySelector(".open").addEventListener("click", function (e) { e.stopPropagation(); close(); if (ui && ui.notices) ui.notices(); });
    setTimeout(function () { if (host.parentNode) host.remove(); }, 15000);
  }
  function loadNotices() {
    return request("GET", "/api/account/notices").then(function (r) {
      if (!r.ok) throw new Error((r.json && r.json.error) || "Could not load your notices.");
      noticeList = r.json;
      var hadUnread = (+r.json.unread || 0) > 0;
      noticeUnread = 0;
      if (hadUnread) request("POST", "/api/account/notices/read", {}).catch(function () { /* next time */ });
      return r.json;
    });
  }

  /* "still here": while someone is signed in, each open page says so every 25 seconds, and says goodbye when it
     closes, so the owner's admin page can show who is online (api/accounts.js). A session that has been ended
     (signed out elsewhere, or blocked) is noticed here too. */
  var TAB = (Math.random().toString(36).slice(2, 10) + Date.now().toString(36)).slice(0, 24), pingT = null;
  function ping(away) {
    if (!session || window.FORLAB_PING === false) return;
    request("POST", "/api/account/ping", { tab: TAB, away: !!away }, !!away).then(function (r) {
      if (away) return;
      if (r.ok && r.json && typeof r.json.unread === "number") {
        var changed = r.json.unread !== noticeUnread;
        noticeUnread = r.json.unread;
        if (r.json.notices && r.json.notices.length) liveNotices(r.json.notices);
        if (changed && ui) ui.account();
        return;
      }
      if (r.status === 401) expire();
      else if (isPaused(r)) pauseOut(r);
      else if (r.status === 403 && r.json && r.json.accountBlocked) expire(blockMessage(r.json));
    }).catch(function () { /* offline: the next one will tell */ });
  }
  var pingFor = null;
  function pinging() {
    var who = session ? session.username : null;
    if (who && who === pingFor && pingT) return; /* the same user: keep the rhythm */
    clearInterval(pingT); pingT = null; pingFor = who;
    if (!session || window.FORLAB_PING === false) return;
    ping(false);
    pingT = setInterval(function () { ping(false); }, window.FORLAB_PING_MS || 25000);
  }
  window.addEventListener("forlab:account", pinging);
  window.addEventListener("pagehide", function () { if (pingT) { clearInterval(pingT); pingT = null; pingFor = null; ping(true); } });
  window.addEventListener("pageshow", function (e) { if (e.persisted) pinging(); });
  pinging();

  /* ---------------------------------------------------------------- in-page dialogs
     Replaces the browser's own confirm box. Colours come from the active theme, or from the page's own
     colours when the theme is "Original". Resolves true (confirmed) or false. */
  function confirmBox(o) {
    o = o || {};
    return new Promise(function (resolve) {
      if (!document.body || !document.body.attachShadow || !window.HTMLDialogElement) { resolve(window.confirm(o.message || "")); return; }
      var before = document.activeElement;
      var host = document.createElement("div");
      host.id = "forlab-dialog";
      document.body.appendChild(host);
      var sh = host.attachShadow({ mode: "open" });
      var SURFACE = "var(--t-surface,var(--surface-strong,var(--surface,#fff)))", TEXT = "var(--t-text,var(--ink,var(--text,#122033)))";
      var MUTED = "var(--t-muted,var(--muted,#64748b))", LINE = "var(--t-line,var(--line,var(--border,rgba(18,32,51,.16))))";
      var ACCENT = "var(--t-accent,var(--accent,var(--blue,#2878f0)))", ON = "var(--t-on-accent,var(--on-accent,#fff))", BAD = "var(--t-bad,var(--bad,var(--danger,#b93a48)))";
      sh.innerHTML =
        "<style>" + SCROLLBARS + ":host{all:initial}" + NOSEL + "*{box-sizing:border-box;font-family:'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
        "dialog{width:min(400px,calc(100vw - 32px));margin:auto;padding:22px;border:1px solid " + LINE + ";border-radius:14px;background:" + SURFACE + ";color:" + TEXT + ";box-shadow:0 24px 70px rgba(0,0,0,.35)}" +
        "dialog::backdrop{background:rgba(10,14,25,.5)}" +
        "h2{margin:0 0 6px;font-size:17px;line-height:1.3}p{margin:0;font-size:14.5px;line-height:1.5;color:" + MUTED + "}" +
        ".row{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:8px;margin-top:20px}" +
        "button{border:1px solid " + LINE + ";background:transparent;color:" + TEXT + ";border-radius:9px;padding:9px 16px;font-size:14px;font-weight:650;cursor:pointer}" +
        "button:focus-visible{outline:2px solid " + ACCENT + ";outline-offset:2px}" +
        ".yes{background:" + ACCENT + ";border-color:transparent;color:" + ON + "}" +
        ".yes.danger{background:" + BAD + ";color:" + SURFACE + "}" +
        "@media(prefers-reduced-motion:no-preference){dialog[open]{animation:in .18s ease-out}@keyframes in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}}" +
        "</style><dialog aria-labelledby='dt' aria-describedby='dm'><h2 id='dt'></h2><p id='dm'></p><div class='row'><button class='no' type='button'></button><button class='yes' type='button'></button></div></dialog>";
      var dlg = sh.querySelector("dialog"), yes = sh.querySelector(".yes"), no = sh.querySelector(".no");
      sh.querySelector("h2").textContent = o.title || "Are you sure?";
      sh.querySelector("p").textContent = o.message || "";
      yes.textContent = o.confirmLabel || "OK";
      no.textContent = o.cancelLabel || "Cancel";
      if (o.danger) yes.classList.add("danger");
      var finished = false;
      function done(v) {
        if (finished) return;
        finished = true;
        try { dlg.close(); } catch (e) { /* already closed */ }
        host.remove();
        if (before && before.focus) { try { before.focus(); } catch (e) { /* element gone */ } }
        resolve(v);
      }
      yes.addEventListener("click", function () { done(true); });
      no.addEventListener("click", function () { done(false); });
      dlg.addEventListener("cancel", function (e) { e.preventDefault(); done(false); });
      dlg.addEventListener("click", function (e) { if (e.target === dlg) done(false); });
      dlg.showModal();
      (o.danger ? no : yes).focus();
    });
  }
  /* ---------------------------------------------------------------- notices
     A short notice placed in the page, with an × to dismiss it. Dismissing hides it only until the next visit
     or refresh, so it is seen again. o: { into: element (placed at its top), title, text, icon: "game" | "info",
     link: { href, label } } */
  function notice(o) {
    if (!o || !o.into || !document.body || !document.body.attachShadow) return null;
    if (o.id && ForlabCookies.isDismissed(o.id)) return null;
    var host = document.createElement("div");
    host.className = "forlab-notice";
    host.style.display = "block";
    var sh = host.attachShadow({ mode: "open" });
    var SURFACE = "var(--t-surface,var(--surface-strong,var(--surface,#fff)))", TEXT = "var(--t-text,var(--ink,var(--text,#122033)))";
    var MUTED = "var(--t-muted,var(--muted,#64748b))", LINE = "var(--t-line,var(--line,var(--border,rgba(18,32,51,.16))))";
    var ACCENT = "var(--t-accent,var(--accent,var(--blue,#2878f0)))";
    var icons = {
      game: "<svg viewBox='0 0 24 24' width='22' height='22' fill='none' stroke='currentColor' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'><path d='M6.5 8h11a4 4 0 0 1 3.9 4.9l-.9 4a2.4 2.4 0 0 1-4.2 1l-1.8-2.4H9.5l-1.8 2.4a2.4 2.4 0 0 1-4.2-1l-.9-4A4 4 0 0 1 6.5 8z'/><path d='M8 11v3M6.5 12.5h3'/><circle cx='15.5' cy='11.5' r='.6' fill='currentColor'/><circle cx='17' cy='13.5' r='.6' fill='currentColor'/></svg>",
      info: "<svg viewBox='0 0 24 24' width='22' height='22' fill='none' stroke='currentColor' stroke-width='1.7' stroke-linecap='round'><circle cx='12' cy='12' r='9'/><path d='M12 11v5M12 8h.01'/></svg>"
    };
    sh.innerHTML = "<style>:host{all:initial;display:block}" + NOSEL + "*{box-sizing:border-box;font-family:'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',sans-serif}" +
      ".n{position:relative;display:flex;gap:14px;align-items:flex-start;margin:0 0 18px;padding:14px 46px 14px 14px;border:1px solid " + LINE + ";border-radius:14px;background:" + SURFACE + ";color:" + TEXT + ";overflow:hidden}" +
      ".n::before{content:'';position:absolute;inset:0 auto 0 0;width:4px;background:" + ACCENT + "}" +
      ".ic{flex:none;width:40px;height:40px;border-radius:11px;display:grid;place-items:center;color:" + ACCENT + ";background:color-mix(in srgb," + ACCENT + " 12%,transparent)}" +
      "b{display:block;font-size:15px;line-height:1.35;margin:1px 0 3px}p{margin:0;font-size:14px;line-height:1.5;color:" + MUTED + "}" +
      "a{display:inline-block;margin-top:8px;font-size:14px;font-weight:650;color:" + ACCENT + ";text-decoration:none}a:hover{text-decoration:underline}" +
      ".x{position:absolute;top:10px;right:10px;width:28px;height:28px;border:0;border-radius:8px;background:none;color:" + MUTED + ";font-size:19px;line-height:1;cursor:pointer}" +
      ".x:hover{background:color-mix(in srgb," + MUTED + " 14%,transparent);color:" + TEXT + "}.x:focus-visible{outline:2px solid " + ACCENT + "}" +
      "@media(prefers-reduced-motion:no-preference){.n{animation:in .45s cubic-bezier(.2,.9,.3,1.2) both}.n.out{animation:out .25s ease-in forwards}" +
      "@keyframes in{from{opacity:0;transform:translateY(-8px) scale(.98)}}@keyframes out{to{opacity:0;transform:translateY(-6px);height:0;margin:0;padding-top:0;padding-bottom:0}}}</style>" +
      "<div class='n' role='status'><div class='ic' aria-hidden='true'>" + (icons[o.icon] || icons.info) + "</div><div><b></b><p></p></div><button class='x' type='button' aria-label='Dismiss'>×</button></div>";
    sh.querySelector("b").textContent = o.title || "";
    sh.querySelector("p").textContent = o.text || "";
    if (o.link) { var a = document.createElement("a"); a.href = o.link.href; a.textContent = o.link.label; sh.querySelector("p").parentNode.appendChild(a); }
    sh.querySelector(".x").addEventListener("click", function () {
      if (o.id) ForlabCookies.dismiss(o.id);
      var n = sh.querySelector(".n");
      n.classList.add("out");
      setTimeout(function () { host.remove(); }, window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 260);
    });
    o.into.insertBefore(host, o.into.firstChild);
    return host;
  }
  window.ForlabUI = {
    confirm: confirmBox,
    notice: notice,
    signIn: function (why) { if (ui) ui.signIn(why); },
    openSettings: function (viewName) { if (ui) ui.open(viewName); },
    getTheme: function () { return { theme: pref.theme, accent: pref.accent, size: pref.size }; },
    setTheme: function (change) { update(change); },
    resetTheme: function () { update({ theme: DEFAULTS.theme, accent: DEFAULTS.accent, size: DEFAULTS.size }); fire("forlab:reset"); }
  };
  if (window.ForlabAccount) {
    window.ForlabAccount.open = function (viewName) { if (ui) ui.open(viewName); };
  }

  /* ---------------------------------------------------------------- settings panel */
  var ui = null;
  function update(change) {
    Object.keys(change).forEach(function (k) { pref[k] = change[k]; });
    pref = clean(pref);
    write(pref);
    apply(pref);
    enqueue({ prefs: collectPrefs() });
    if (ui) ui.sync();
    fire("forlab:prefs");
  }

  function mount() {
    if (isAppShell || ui || !document.body || !document.body.attachShadow) return;
    var host = document.createElement("div");
    host.id = "forlab-theme";
    if (root.getAttribute("data-mobile-settings") === "tab") host.setAttribute("data-mobile-tab", "");
    document.body.appendChild(host);
    var sh = host.attachShadow({ mode: "open" });

    var themeNames = ["original", "system"].concat(Object.keys(THEMES));
    function chip(name) {
      if (name === "original") return "<span class='sw og'><i></i></span>";
      if (name === "system") return "<span class='sw sys'><i></i></span>";
      var t = THEMES[name];
      return "<span class='sw' style='background:" + t.bg + ";border-color:" + t.strong + "'><b style='background:" + t.surface + ";border-color:" + t.line + "'></b><i style='background:" + t.accent + "'></i></span>";
    }
    var label = { original: "Original", system: "System" };

    sh.innerHTML =
      "<style>" + SCROLLBARS + NOSEL +
      ":host{all:initial}" +
      "*{box-sizing:border-box;font-family:'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
      ".fab{position:fixed;right:18px;bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:2147483000;width:44px;height:44px;border-radius:50%;border:1px solid var(--t-line,rgba(18,32,51,.16));background:var(--t-surface,#fff);color:var(--t-text,#122033);display:grid;place-items:center;cursor:pointer;box-shadow:0 8px 24px rgba(10,16,32,.18);transition:transform .22s cubic-bezier(.22,1,.36,1),box-shadow .22s,border-color .2s}" +
      "@media(max-width:760px){:host([data-mobile-tab]) .fab{display:none}:host([data-mobile-tab]) .panel{right:14px;bottom:calc(74px + env(safe-area-inset-bottom,0px));max-height:calc(100dvh - 96px - env(safe-area-inset-bottom,0px))}}" +
      ".fab:hover{transform:translateY(-2px);box-shadow:0 12px 28px rgba(10,16,32,.24);border-color:var(--t-accent,#2878f0)}" +
      ".fab[aria-expanded=true]{border-color:var(--t-accent,#2878f0);box-shadow:0 0 0 3px color-mix(in srgb,var(--t-accent,#2878f0) 18%,transparent),0 10px 26px rgba(10,16,32,.22)}" +
      "button:focus-visible,input:focus-visible{outline:2px solid var(--t-accent,#2878f0);outline-offset:2px}" +
      ".fab svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.85;stroke-linecap:round;stroke-linejoin:round;transition:transform .28s cubic-bezier(.22,1,.36,1)}" +
      ".fab[aria-expanded=true] svg{transform:rotate(45deg)}" +
      ".fab .on{position:absolute;right:1px;top:1px;width:11px;height:11px;border-radius:50%;background:#2fbf97;border:2px solid var(--t-surface,#fff)}" +
      ".panel{position:fixed;right:18px;bottom:72px;z-index:2147483000;width:min(358px,calc(100vw - 28px));max-height:calc(100vh - 92px);max-height:calc(100dvh - 92px);overflow:auto;overscroll-behavior:contain;padding:18px;border-radius:18px;border:1px solid var(--t-line,rgba(18,32,51,.14));background:var(--t-surface,#fff);color:var(--t-text,#122033);box-shadow:0 24px 60px rgba(10,16,32,.28),0 2px 8px rgba(10,16,32,.08);font-size:13.5px;line-height:1.45;animation:pIn .2s cubic-bezier(.22,1,.36,1)}" +
      "@keyframes pIn{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}" +
      ".panel[hidden]{display:none}" +
      ".head{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}" +
      ".head-t{display:flex;flex-direction:column;gap:1px}" +
      ".head b{font-size:15.5px;font-weight:700;letter-spacing:-.015em}" +
      ".head small{font-size:11.5px;color:var(--t-muted,#64748b)}" +
      ".x{width:28px;height:28px;display:grid;place-items:center;border:1px solid transparent;background:var(--t-sunk,#f1f4f9);color:var(--t-muted,#64748b);font-size:18px;line-height:1;cursor:pointer;padding:0;border-radius:8px;transition:background .15s,color .15s}" +
      ".x:hover{color:var(--t-text,#122033);border-color:var(--t-line,rgba(18,32,51,.14))}" +
      "h3{margin:14px 0 7px;font-size:10.5px;letter-spacing:.11em;text-transform:uppercase;color:var(--t-muted,#64748b);font-weight:700}" +
      ".grid{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}" +
      ".opt{display:grid;justify-items:center;gap:6px;padding:9px 6px 8px;border:1px solid var(--t-line,rgba(18,32,51,.14));border-radius:11px;background:var(--t-surface,#fff);color:inherit;font-size:12px;font-weight:600;cursor:pointer;transition:border-color .15s,background .15s,transform .12s}" +
      ".opt:hover{border-color:color-mix(in srgb,var(--t-accent,#2878f0) 45%,var(--t-line,#cbd5e1))}" +
      ".opt[aria-checked=true]{border-color:var(--t-accent,#2878f0);background:color-mix(in srgb,var(--t-accent,#2878f0) 7%,var(--t-surface,#fff));box-shadow:0 0 0 1px var(--t-accent,#2878f0)}" +
      ".sw{position:relative;width:40px;height:24px;border-radius:7px;border:1px solid rgba(128,128,128,.32);overflow:hidden}" +
      ".sw b{position:absolute;left:4px;top:4px;right:15px;bottom:4px;border-radius:3px;border:1px solid transparent}" +
      ".sw i{position:absolute;right:4px;bottom:4px;width:8px;height:8px;border-radius:50%}" +
      ".sw.og{background:linear-gradient(135deg,#f7f9fc 0 50%,#090d1a 50% 100%)}.sw.og i{background:#ff4f1f}" +
      ".sw.sys{background:linear-gradient(90deg,#f7f8fa 50%,#12151c 50%)}.sw.sys i{background:#2878f0}" +
      ".dots{display:flex;flex-wrap:nowrap;gap:5px;align-items:center;padding:7px 8px;border-radius:12px;background:var(--t-sunk,#f1f4f9);border:1px solid var(--t-line,rgba(18,32,51,.09))}" +
      ".dot{width:19px;height:19px;border-radius:50%;border:2px solid transparent;cursor:pointer;padding:0;background-clip:padding-box;flex:none;transition:transform .15s}" +
      ".dot:hover{transform:scale(1.08)}" +
      ".dot[aria-checked=true]{border-color:var(--t-text,#122033);box-shadow:0 0 0 2px var(--t-surface,#fff) inset}" +
      ".dot.auto{background:var(--t-surface,#fff);border:1px solid var(--t-line,rgba(18,32,51,.22));font-size:10px;font-weight:700;color:inherit;width:auto;height:21px;padding:0 7px;border-radius:99px}" +
      ".dot.auto[aria-checked=true]{border-color:var(--t-accent,#2878f0);background:var(--t-accent,#2878f0);color:var(--t-on-accent,#fff);box-shadow:none}" +
      ".custom{position:relative;display:inline-flex;align-items:center;gap:4px;margin-left:auto;padding:2px 7px 2px 4px;height:21px;border-radius:99px;border:1px solid var(--t-line,rgba(18,32,51,.18));background:var(--t-surface,#fff);font-size:10.5px;font-weight:600;color:var(--t-text,#122033);cursor:pointer;flex:none}" +
      ".custom[data-custom=true]{border-color:var(--t-accent,#2878f0);box-shadow:0 0 0 1px var(--t-accent,#2878f0)}" +
      ".custom-dot{width:12px;height:12px;border-radius:50%;border:1px solid rgba(0,0,0,.18);flex:none}" +
      ".custom input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;border:0;padding:0}" +
      ".seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px;border-radius:11px;background:var(--t-sunk,#f1f4f9);border:1px solid var(--t-line,rgba(18,32,51,.08))}" +
      ".seg-b{border:0;border-radius:8px;padding:6px 4px;background:transparent;color:var(--t-muted,#64748b);font-size:12px;font-weight:650;cursor:pointer;transition:background .15s,color .15s,box-shadow .15s}" +
      ".seg-b:hover{color:var(--t-text,#122033)}" +
      ".seg-b[aria-checked=true]{background:var(--t-surface,#fff);color:var(--t-text,#122033);box-shadow:0 1px 3px rgba(0,0,0,.1)}" +
      ".v-row{display:grid;grid-template-columns:1.25fr 1fr;gap:6px}" +
      ".foot{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:14px;padding-top:12px;border-top:1px solid var(--t-line,rgba(18,32,51,.1));font-size:11.5px;color:var(--t-muted,#64748b)}" +
      ".link{border:0;background:none;color:inherit;text-decoration:underline;cursor:pointer;font-size:12px;padding:0;white-space:nowrap}" +
      ".reset-btn{border:1px solid var(--t-line,rgba(18,32,51,.18));background:var(--t-sunk,#f1f4f9);color:var(--t-text,#122033);border-radius:8px;padding:4px 10px;font-size:11.5px;font-weight:600;cursor:pointer;white-space:nowrap;transition:border-color .15s}" +
      ".reset-btn:hover{border-color:var(--t-accent,#2878f0)}" +
      ".acct{padding:12px;border-radius:13px;background:var(--t-sunk,#f1f4f9);border:1px solid var(--t-line,rgba(18,32,51,.1));font-size:13px}" +
      ".acct p{margin:0 0 9px}.acct .who{font-weight:700}" +
      ".u-head{display:flex;align-items:center;gap:10px;margin-bottom:10px}" +
      ".u-av{width:34px;height:34px;border-radius:10px;background:var(--t-accent,#2878f0);color:var(--t-on-accent,#fff);display:grid;place-items:center;font:700 12.5px/1 'JetBrains Mono',monospace;flex:none}" +
      ".u-info{min-width:0;flex:1}" +
      ".u-info .signed{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;margin:0;font-size:13px}" +
      ".u-info .u-sub{display:block;font-size:11px;color:var(--t-muted,#64748b);margin-top:1px}" +
      ".xp-box{margin:0 0 10px;padding:9px 11px;border-radius:10px;border:1px solid var(--t-line,rgba(18,32,51,.12));background:var(--t-surface,#fff)}" +
      ".xp-top{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;margin-bottom:6px}" +
      ".xp-top b{font-weight:700}.xp-lv{display:inline-flex;align-items:center;padding:2px 7px;border-radius:99px;background:var(--t-accent,#2878f0);color:var(--t-on-accent,#fff);font:700 10.5px/1.3 'JetBrains Mono',monospace;margin-right:6px}" +
      ".xp-sk{font:700 11px/1 'JetBrains Mono',monospace;color:#d95d1e}" +
      ".xp-track{height:6px;border-radius:99px;background:var(--t-sunk,#eef1f6);overflow:hidden}" +
      ".xp-track i{display:block;height:100%;border-radius:inherit;background:var(--t-accent,#2878f0)}" +
      ".xp-sub{display:flex;justify-content:space-between;margin-top:5px;font:500 11px/1 'JetBrains Mono',monospace;color:var(--t-muted,#64748b)}" +
      ".fl-role{display:inline-flex;align-items:center;gap:4px;height:18px;padding:0 6px;border:1px solid;border-radius:5px;font:600 10.5px/1 'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',sans-serif;letter-spacing:.02em;white-space:nowrap;flex:none}" +
      ".fl-role-admin{color:var(--t-accent,#2457d6);background:color-mix(in srgb,var(--t-accent,#2457d6) 8%,transparent);border-color:color-mix(in srgb,var(--t-accent,#2457d6) 30%,transparent)}" +
      ".fl-role-qa{color:color-mix(in srgb,#b8730f 82%,var(--t-text,#1b2230));background:color-mix(in srgb,#d89a2b 9%,transparent);border-color:color-mix(in srgb,#d89a2b 38%,transparent)}" +
      ".fl-role-student{color:var(--t-muted,#667085);background:transparent;border-color:var(--t-line,rgba(18,32,51,.16))}" +
      ".admin-go{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;margin-bottom:6px;padding:7px 10px;border:1px solid color-mix(in srgb,var(--t-accent,#2457d6) 36%,var(--t-line,rgba(18,32,51,.14)));border-radius:9px;background:color-mix(in srgb,var(--t-accent,#2457d6) 9%,var(--t-surface,#fff));color:var(--t-accent-text,var(--t-accent,#2457d6));font-weight:650;font-size:12px;text-decoration:none;transition:background .15s,border-color .15s}" +
      ".admin-go:hover{border-color:var(--t-accent,#2457d6);background:color-mix(in srgb,var(--t-accent,#2457d6) 15%,var(--t-surface,#fff))}" +
      ".act-pills{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}" +
      ".act-pill{display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:7px 6px;border:1px solid var(--t-line,rgba(18,32,51,.14));border-radius:9px;background:var(--t-surface,#fff);color:inherit;font-weight:600;font-size:11.5px;font-family:inherit;white-space:nowrap;cursor:pointer;transition:border-color .15s,color .15s}" +
      ".act-pill:hover{border-color:var(--t-muted,#64748b)}" +
      ".act-pill.danger{color:var(--t-bad,#b93a48)}" +
      ".act-pill.danger:hover{border-color:var(--t-bad,#b93a48);background:color-mix(in srgb,var(--t-bad,#b93a48) 6%,var(--t-surface,#fff))}" +
      ".act-pill .nb{padding:1px 5px;border-radius:99px;background:var(--t-bad,#b93a48);color:#fff;font-size:10px;font-weight:700}" +
      ".nhead{display:flex;align-items:center;gap:12px;margin:0 0 10px}.nhead b{font-size:13.5px}" +
      ".ncount{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 10px;padding:8px 10px;border:1px solid var(--t-line,rgba(18,32,51,.14));border-radius:8px;background:var(--t-surface,#fff);font-size:12.5px}" +
      ".ndots{display:flex;gap:4px}.ndots i{width:18px;height:4px;border-radius:9px;background:var(--t-line,rgba(18,32,51,.16))}.ndots i.on{background:var(--t-bad,#b93a48)}" +
      ".nl{list-style:none;margin:0;padding:0;max-height:260px;overflow:auto;display:grid;gap:6px}" +
      SKEL + ".nl-sk .ni{display:grid;gap:7px}.nl-sk .ni::before{background:var(--t-line,rgba(18,32,51,.16))}" +
      ".ni{position:relative;padding:9px 10px 9px 14px;border:1px solid var(--t-line,rgba(18,32,51,.12));border-radius:8px;background:var(--t-surface,#fff)}" +
      ".ni::before{content:'';position:absolute;left:0;top:8px;bottom:8px;width:3px;border-radius:3px;background:var(--t-ok,#1d7a46)}.ni.bad::before{background:var(--t-bad,#b93a48)}" +
      ".ni b{display:block;font-size:12.5px}.ni p{margin:2px 0 4px;font-size:12px;line-height:1.45;color:var(--t-muted,#64748b)}.ni time{font-size:11px;color:var(--t-muted,#64748b)}" +
      ".ni.new b::after{content:'New';margin-left:6px;padding:0 6px;border-radius:99px;background:var(--t-accent,#2457d6);color:var(--t-on-accent,#fff);font-size:10px;vertical-align:1px}" +
      ".acct .note{margin:8px 0 0;font-size:11.5px;color:var(--t-muted,#64748b)}.acct .err{margin:8px 0 0;font-size:12px;color:var(--t-bad,#b93a48);font-weight:600}" +
      ".row{display:flex;flex-wrap:wrap;gap:6px}" +
      ".btn{border:1px solid var(--t-line,rgba(18,32,51,.2));background:var(--t-surface,#fff);color:inherit;border-radius:9px;padding:7px 12px;font-size:12.5px;font-weight:650;cursor:pointer;transition:border-color .15s,filter .15s}" +
      ".btn:hover{border-color:var(--t-muted,#64748b)}" +
      ".btn.sm{padding:5px 10px;font-size:11.5px;border-radius:8px}" +
      ".btn.pri{background:var(--t-accent,#2878f0);border-color:transparent;color:var(--t-on-accent,#fff)}" +
      ".btn.pri:hover{filter:brightness(1.06)}" +
      ".btn:disabled{opacity:.6;cursor:wait}" +
      "form{display:grid;gap:8px}label{display:grid;gap:3px;font-size:12px;font-weight:600}" +
      "form input{width:100%;padding:8px 10px;border:1px solid var(--t-line,rgba(18,32,51,.2));border-radius:8px;background:var(--t-surface,#fff);color:inherit;font-size:13.5px}" +
      "@media(prefers-reduced-motion:reduce){.fab,.fab svg,.panel{transition:none;animation:none}}" +
      "@media print{.fab,.panel{display:none}}" +
      "</style>" +
      "<button class='fab' type='button' aria-haspopup='dialog' aria-expanded='false' aria-label='Settings: appearance and account' title='Settings'>" +
        "<svg viewBox='0 0 24 24' aria-hidden='true'><circle cx='12' cy='12' r='3'/><path d='M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z'/></svg><span class='on' hidden></span></button>" +
      "<div class='panel' role='dialog' aria-label='Settings' hidden>" +
        "<div class='head'><div class='head-t'><b>Settings</b><small>Account, theme &amp; reading preferences</small></div><button class='x' type='button' aria-label='Close'>×</button></div>" +
        "<div class='acct' aria-live='polite'></div>" +
        "<h3 id='ft-t'>Theme</h3><div class='grid' role='radiogroup' aria-labelledby='ft-t'>" +
          themeNames.map(function (n) { return "<button class='opt' type='button' role='radio' data-theme='" + n + "'>" + chip(n) + (label[n] || THEMES[n].label) + "</button>"; }).join("") + "</div>" +
        "<h3 id='ft-a'>Accent colour</h3><div class='dots' role='radiogroup' aria-labelledby='ft-a'>" +
          "<button class='dot auto' type='button' role='radio' data-accent=''>Auto</button>" +
          ACCENTS.map(function (a) { return "<button class='dot' type='button' role='radio' data-accent='" + a[1] + "' aria-label='" + a[0] + "' title='" + a[0] + "' style='background-color:" + a[1] + "'></button>"; }).join("") +
          "<label class='custom' title='Pick a custom accent colour'><span class='custom-dot'></span><span>Custom</span><input type='color' aria-label='Custom accent colour'></label></div>" +
        "<h3 id='ft-s'>Text size</h3><div class='seg sizes' role='radiogroup' aria-labelledby='ft-s'>" +
          "<button class='seg-b' type='button' role='radio' data-size='small'>Small</button><button class='seg-b' type='button' role='radio' data-size='normal'>Default</button><button class='seg-b' type='button' role='radio' data-size='large'>Large</button></div>" +
        "<h3 id='ft-v'>Tutor voice &amp; speed</h3><div class='v-row'>" +
          "<div class='seg' role='radiogroup' aria-label='Tutor voice'>" +
            "<button class='seg-b' type='button' role='radio' data-vgen='male'>Male</button>" +
            "<button class='seg-b' type='button' role='radio' data-vgen='female'>Female</button>" +
            "<button class='seg-b' type='button' role='radio' data-vgen='mute'>Mute</button>" +
          "</div>" +
          "<div class='seg' role='radiogroup' aria-label='Voice speed'>" +
            "<button class='seg-b' type='button' role='radio' data-vrate='1'>1×</button>" +
            "<button class='seg-b' type='button' role='radio' data-vrate='1.25'>1.25×</button>" +
            "<button class='seg-b' type='button' role='radio' data-vrate='1.5'>1.5×</button>" +
          "</div>" +
        "</div>" +
        "<div class='foot'><span>Synced across ForLab</span><button class='reset-btn reset' type='button'>Reset defaults</button></div>" +
      "</div>";

    var fab = sh.querySelector(".fab"), panel = sh.querySelector(".panel"), color = sh.querySelector("input[type=color]"), customWrap = sh.querySelector(".custom"), customDot = sh.querySelector(".custom-dot"), acct = sh.querySelector(".acct");
    var view = "home", error = "", working = false;
    function text(s) { var d = document.createElement("span"); d.textContent = s; return d.innerHTML; }

    /* a role badge: Admin, QA or Student */
    var ROLE_NAME = { admin: "Admin", qa: "QA", student: "Student" };
    var ROLE_ICON = {
      admin: "<path d='M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z'/>",
      qa: "<path d='M5 12.5l4.5 4.5L19 7.5'/>",
      student: "<path d='M3 9l9-4 9 4-9 4z'/><path d='M7 11v4c1.5 1.4 3.2 2 5 2s3.5-.6 5-2v-4'/>"
    };
    function roleBadge(role) {
      if (!ROLE_NAME[role]) return "";
      return "<span class='fl-role fl-role-" + role + "'><svg viewBox='0 0 24 24' width='10' height='10' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' style='width:10px;height:10px;flex:none'>" + ROLE_ICON[role] + "</svg>" + ROLE_NAME[role] + "</span>";
    }
    function drawAccount() {
      var user = account.user(), html = "";
      sh.querySelector(".fab .on").hidden = !user;
      if (!user && (view === "username" || view === "password" || view === "delete" || view === "notices")) view = "home";
      if (user && (view === "login" || view === "register")) view = "home";
      var field = function (name, labelText, type, auto) { return "<label>" + labelText + "<input name='" + name + "' type='" + type + "' autocomplete='" + auto + "' required" + (type === "password" ? " minlength='8' maxlength='128'" : " minlength='3' maxlength='24' autocapitalize='none' spellcheck='false'") + "></label>"; };
      var actions = function (go) { return "<div class='row'><button class='btn pri' type='submit'" + (working ? " disabled" : "") + ">" + (working ? "Please wait…" : go) + "</button><button class='btn' type='button' data-view='home'>Cancel</button></div>"; };
      var xpInfo = ForlabXP.get();
      var xpHtml = "<div class='xp-box'><div class='xp-top'><span><span class='xp-lv'>LVL " + xpInfo.level + "</span><b>" + text(xpInfo.rank) + "</b></span>" +
        (xpInfo.streak ? "<span class='xp-sk'>🔥 " + xpInfo.streak + "d</span>" : "") + "</div>" +
        "<div class='xp-track'><i style='width:" + xpInfo.pct + "%'></i></div>" +
        "<div class='xp-sub'><span>" + xpInfo.xp + " XP</span><span>" + xpInfo.current + " / " + xpInfo.need + " to Lv." + (xpInfo.level + 1) + "</span></div></div>";
      if (view === "login") html = "<form data-form='login'>" + field("username", "Username", "text", "username") + field("password", "Password", "password", "current-password") + actions("Sign in") + "</form>";
      else if (view === "register") html = "<form data-form='register'>" + field("username", "Choose a username", "text", "username") + field("password", "Choose a password (8 or more characters)", "password", "new-password") + field("confirm", "Repeat the password", "password", "new-password") + actions("Create account") + "</form><p class='note'>There is no email on the account, so a forgotten password cannot be recovered.</p>";
      else if (view === "username") html = "<form data-form='username'>" + field("username", "New username (3–24 characters)", "text", "username") + actions("Save username") + "</form><p class='note'>Your progress, XP, and course access stay with your account.</p>";
      else if (view === "password") html = "<form data-form='password'>" + field("current", "Current password", "password", "current-password") + field("password", "New password", "password", "new-password") + actions("Change password") + "</form>";
      else if (view === "delete") html = "<form data-form='delete'><p>This permanently deletes the account <b>" + text(user) + "</b> and its saved progress.</p>" + field("password", "Password", "password", "current-password") + actions("Delete account") + "</form>";
      else if (view === "notices" && user) html = drawNotices();
      else if (user) {
        var avTxt = text(user.slice(0, 2).toUpperCase());
        var syncTxt = account.note() ? text(account.note()) : "All changes saved";
        var curRole = window.ForlabAccount.role();
        var adminBtnHtml = (curRole === "admin" && root.getAttribute("data-page") !== "admin")
          ? "<a class='admin-go' href='" + text(window.FORLAB_ADMIN || "https://forlab.me/admin/") + "'><svg viewBox='0 0 24 24' width='14' height='14' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z'/><path d='M9 12l2 2 4-4'/></svg><span>Open Admin panel</span></a>"
          : "";
        html =
          "<div class='u-head'>" +
            "<span class='u-av' aria-hidden='true'>" + avTxt + "</span>" +
            "<div class='u-info'>" +
              "<p class='signed'><span class='who'>" + text(user) + "</span>" + roleBadge(curRole) + "</p>" +
              "<span class='u-sub'>" + syncTxt + "</span>" +
            "</div>" +
            "<button class='btn sm' type='button' data-act='signout'>Sign out</button>" +
          "</div>" +
          xpHtml +
          adminBtnHtml +
          "<div class='act-pills'>" +
            "<button class='act-pill' type='button' data-view='notices'><svg viewBox='0 0 24 24' width='13' height='13' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9z'/><path d='M10 19a2 2 0 0 0 4 0'/></svg><span>Notices</span>" + (noticeUnread ? "<span class='nb'>" + noticeUnread + "</span>" : "") + "</button>" +
            "<button class='act-pill' type='button' data-view='username'><svg viewBox='0 0 24 24' width='13' height='13' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M12 20h9'/><path d='M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z'/></svg><span>Change username</span></button>" +
            "<button class='act-pill' type='button' data-view='password'><svg viewBox='0 0 24 24' width='13' height='13' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><rect x='3' y='11' width='18' height='11' rx='2'/><path d='M7 11V7a5 5 0 0 1 10 0v4'/></svg><span>Change password</span></button>" +
            "<button class='act-pill danger' type='button' data-view='delete'><svg viewBox='0 0 24 24' width='13' height='13' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><polyline points='3 6 5 6 21 6'/><path d='M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6'/><path d='M10 11v6'/><path d='M14 11v6'/><path d='M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2'/></svg><span>Delete account</span></button>" +
          "</div>";
      }
      else html = "<p>Sign in to keep your theme, XP level, preferences and lecture progress synced on every device.</p><div class='row'><button class='btn pri' type='button' data-view='login'>Sign in</button><button class='btn' type='button' data-view='register'>Create account</button></div>";
      if (error) html += "<p class='err' role='alert'>" + text(error) + "</p>";
      else if (!user && account.note() && view === "home") html += "<p class='note'>" + text(account.note()) + "</p>";
      acct.innerHTML = html;
      drawEntry();
    }
    function go(v) {
      view = v; error = ""; working = false;
      if (v === "notices") {
        noticeList = null;
        loadNotices().then(function () { if (view === "notices") drawAccount(); }).catch(function (e) { if (view === "notices") { error = e.message; drawAccount(); } });
      }
      drawAccount();
      var first = acct.querySelector("input");
      if (first) {
        if (v === "username" && account.user()) { first.value = account.user(); first.select(); }
        first.focus();
      }
      else if (v === "notices") { var back = acct.querySelector("[data-view=home]"); if (back) back.focus(); }
    }
    /* the inbox: the strike count, then up to 5 recent notices from the last 30 days, newest first */
    function drawNotices() {
      var head = "<div class='nhead'><button class='link' type='button' data-view='home'>‹ Back</button><b>Notices</b></div>";
      /* while they load: three grey notices in the shape of the real ones */
      if (!noticeList) return head + "<p class='fl-sk-sr' role='status'>Loading…</p><div class='ncount' aria-hidden='true'><span class='fl-sk' style='width:42%'></span><span class='fl-sk pill' style='width:62px;height:5px'></span></div>" +
        "<ul class='nl nl-sk' aria-hidden='true'>" + [62, 48, 70].map(function (w) {
          return "<li class='ni'><span class='fl-sk' style='width:" + w + "%'></span><span class='fl-sk' style='width:92%;height:.7em'></span><span class='fl-sk' style='width:30%;height:.6em'></span></li>";
        }).join("") + "</ul>";
      var lim = +noticeList.limit || 3, n = +noticeList.strikes || 0;
      var count = "<div class='ncount'><span>Strikes: <b>" + n + " of " + lim + "</b></span><span class='ndots' aria-hidden='true'>" + Array.apply(null, Array(lim)).map(function (x, i) { return "<i" + (i < n ? " class='on'" : "") + "></i>"; }).join("") + "</span></div>";
      var cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
      var recent = (noticeList.notices || []).filter(function (x) { return !x.at || +x.at >= cutoff; }).slice(0, 5);
      var items = recent.map(function (x) {
        var when = new Date(+x.at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
        var bad = x.kind === "strike" || x.kind === "blocked" || x.kind === "payment_rejected" || x.kind === "access_revoked";
        return "<li class='ni" + (x.read ? "" : " new") + (bad ? " bad" : "") + "'><b>" + text(x.title || "Notice") + "</b><p>" + text(x.text || "") + "</p><time>" + text(when) + "</time></li>";
      }).join("");
      var foot = "<p class='note'>Shows up to 5 recent notices from the last 30 days.</p>";
      return head + count + (items ? "<ul class='nl'>" + items + "</ul>" + foot : "<p class='note'>No recent notices.</p>");
    }

    /* "Create account" or "Sign in": anyone who has signed in on this browser, or a network the API knows, gets "Sign in" */
    var SEEN = "forlab_seen", NET = "forlab_net_known", netKnown = null;
    try { var nk = sessionStorage.getItem(NET); if (nk === "1" || nk === "0") netKnown = nk === "1"; } catch (e) { /* storage blocked */ }
    /* kept in a cookie for all of forlab.me, so forlab.me and interactive.forlab.me always agree; the copy this
       browser kept before (in one site's storage) moves into the cookie */
    function seenHere() {
      if (cookieGet(SEEN) === "1") return true;
      var old = false;
      try { old = localStorage.getItem(SEEN) === "1"; } catch (e) { /* storage blocked */ }
      if (old) cookieSet(SEEN, "1");
      return old;
    }
    function newcomer() { return !account.user() && !seenHere() && netKnown === false; }
    /* the header entry: "Sign in", or the user's name once signed in; it opens this panel */
    var entry = null, adminLink = null;
    /* the admin page lives on forlab.me (for a local copy of the sites, FORLAB_ADMIN can point elsewhere) */
    var ADMIN_URL = window.FORLAB_ADMIN || "https://forlab.me/admin/";
    (function () {
      if (root.getAttribute("data-page") === "admin") return;
      var bar = document.querySelector(".bar-in"), nav = document.querySelector(".nav-inner"), plain = document.querySelector("body > .wrap > header, body > header");
      var where = bar || nav || plain;
      if (!where) return;
      entry = document.createElement("button");
      entry.type = "button";
      entry.id = "forlab-account";
      if (bar) entry.className = "bar-btn";
      else entry.className = "fl-plain";
      if (!bar) entry.setAttribute("style", "border:0;background:none;padding:6px 4px;font:inherit;font-size:.94rem;font-weight:600;color:inherit;opacity:.8;cursor:pointer;white-space:nowrap" + (nav ? ";margin-left:auto" : ";margin-left:auto;margin-right:18px"));
      where.insertBefore(entry, nav ? nav.querySelector(".pill") : bar ? null : where.lastElementChild);
      /* accounts with the Admin role get a way to the admin page, just before their name */
      adminLink = document.createElement("a");
      adminLink.id = "forlab-admin-link";
      adminLink.href = ADMIN_URL;
      adminLink.className = bar ? "bar-btn" : "fl-plain";
      adminLink.title = "Open the Forlab admin page";
      adminLink.setAttribute("aria-label", "Admin page");
      adminLink.innerHTML = "<svg viewBox='0 0 24 24' aria-hidden='true' style='width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:none'><path d='M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z'/><path d='M9 12l2 2 4-4'/></svg><span class='fl-al" + (bar ? " hide-s" : "") + "'>Admin</span>";
      adminLink.style.display = "none"; /* a class's display would beat the hidden attribute */
      where.insertBefore(adminLink, entry);
      /* outside a button bar the account button pushes itself to the right; the Admin button goes there with it */
      if (!bar) { adminLink.style.marginLeft = "auto"; entry.style.marginLeft = "2px"; }
      entry.addEventListener("click", function (e) {
        e.stopPropagation();
        open(true);
        /* nobody has created an account on this network: straight to the create-account form, cursor in the username box.
           Otherwise the panel offers both, Sign in and Create account: the reader may have an account or want another. */
        if (newcomer()) go("register");
      });
      /* first visit from a network where nobody has an account yet: the button offers "Create account" */
      if (!account.user() && !seenHere()) {
        request("GET", "/api/account/known").then(function (r) {
          if (r.ok && r.json && typeof r.json.known === "boolean") { netKnown = r.json.known; try { sessionStorage.setItem(NET, netKnown ? "1" : "0"); } catch (e) { /* storage blocked */ } drawEntry(); }
        }).catch(function () { /* offline: it stays "Sign in" */ });
      }
    })();
    function drawEntry() {
      if (!entry) return;
      var user = account.user();
      var icon = "<svg class='i' viewBox='0 0 24 24' aria-hidden='true' style='width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;flex:none'><circle cx='12' cy='8' r='3.5'/><path d='M5 20c.8-3.5 3.5-5 7-5s6.2 1.5 7 5'/></svg>";
      var plain = entry.classList.contains("fl-plain");
      if (user && cookieGet(SEEN) !== "1") cookieSet(SEEN, "1");
      var label = user ? text(user) : newcomer() ? "Create account" : "Sign in";
      /* signed out, the words stay on every screen size: the button is the way in */
      /* on narrow phones a new reader's button says "Sign up" (same form, fewer letters) and drops the icon, so the bar stays on one line */
      var words = !user && label === "Create account" ? "<span class='fl-cta fl-long'>Create account</span><span class='fl-cta fl-short'>Sign up</span>" : "<span class='" + (user ? (plain ? "fl-name" : "hide-s") : "fl-cta") + "'>" + label + "</span>";
      var role = window.ForlabAccount.role();
      entry.innerHTML = icon + words + (user ? roleBadge(role) : "");
      if (adminLink) {
        adminLink.style.display = role === "admin" ? "" : "none";
        /* without the Admin button, the account button keeps the right-hand side itself */
        if (adminLink.className === "fl-plain") entry.style.marginLeft = role === "admin" ? "2px" : "auto";
        entry.classList.toggle("fl-after-admin", role === "admin");
      }
      entry.classList.toggle("fl-out", !user);
      entry.setAttribute("aria-label", user ? "Account: " + user : label);
      entry.title = user ? "Signed in as " + user : newcomer() ? "Create a free account to keep your progress on every device" : "Sign in to keep your progress on every device";
    }
    function run(promise) {
      working = true; error = ""; drawAccount();
      promise.then(function () { working = false; view = "home"; error = ""; drawAccount(); })
        .catch(function (e) { working = false; error = e && e.message && !/fetch|network|load/i.test(e.message) ? e.message : "Could not reach the server. Check your connection and try again."; drawAccount(); });
    }
    acct.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("button") : null;
      if (!b) return;
      e.stopPropagation();
      if (b.dataset.view) go(b.dataset.view);
      else if (b.dataset.act === "signout") run(account.signOut());
    });
    acct.addEventListener("submit", function (e) {
      e.preventDefault();
      if (working) return;
      var f = e.target, kind = f.getAttribute("data-form");
      var val = function (n) { return f.elements[n] ? f.elements[n].value : ""; };
      if (kind === "register" && val("password") !== val("confirm")) { error = "The two passwords are not the same."; drawAccount(); return; }
      if (kind === "login" || kind === "register") run(account.start(kind, val("username").trim(), val("password")));
      else if (kind === "username") run(account.changeUsername(val("username").trim()));
      else if (kind === "password") run(account.changePassword(val("current"), val("password")));
      else if (kind === "delete") run(account.remove(val("password")));
    });

    function open(on) {
      panel.hidden = !on;
      fab.setAttribute("aria-expanded", on ? "true" : "false");
      if (on) { if (view !== "home") go("home"); (panel.querySelector(".acct button") || panel.querySelector("button")).focus(); }
    }
    fab.addEventListener("click", function (e) { e.stopPropagation(); open(panel.hidden); });
    sh.querySelector(".x").addEventListener("click", function (e) { e.stopPropagation(); open(false); fab.focus(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { open(false); fab.focus(); } });
    document.addEventListener("click", function (e) {
      if (panel.hidden) return;
      var path = e.composedPath ? e.composedPath() : [];
      if (path.indexOf(host) !== -1 || e.target === host) return;
      open(false);
    });
    panel.addEventListener("click", function (e) {
      e.stopPropagation();
      var b = e.target.closest ? e.target.closest("button") : null;
      if (!b) return;
      if (b.dataset.theme != null) update({ theme: b.dataset.theme });
      else if (b.dataset.accent != null) update({ accent: b.dataset.accent });
      else if (b.dataset.size != null) update({ size: b.dataset.size });
      else if (b.dataset.vgen != null) {
        if (b.dataset.vgen === "mute") ForlabCookies.setVoice({ muted: true });
        else ForlabCookies.setVoice({ gender: b.dataset.vgen, muted: false });
        ui.sync();
        fire("forlab:voice");
      }
      else if (b.dataset.vrate != null) {
        ForlabCookies.setVoice({ rate: Number(b.dataset.vrate) });
        ui.sync();
        fire("forlab:voice");
      }
      else if (b.classList.contains("reset")) {
        update({ theme: DEFAULTS.theme, accent: DEFAULTS.accent, size: DEFAULTS.size });
        ForlabCookies.setVoice({ gender: "male", muted: false, rate: 1 });
        ui.sync();
        fire("forlab:voice");
        fire("forlab:reset"); /* the AR Hints switch (ar-hints.js) goes back to off */
      }
    });
    color.addEventListener("input", function () { update({ accent: color.value }); });

    ui = {
      sync: function () {
        Array.prototype.forEach.call(sh.querySelectorAll("[data-theme]"), function (b) { b.setAttribute("aria-checked", b.dataset.theme === pref.theme ? "true" : "false"); });
        var presetHit = false;
        Array.prototype.forEach.call(sh.querySelectorAll("[data-accent]"), function (b) {
          var hit = b.dataset.accent === pref.accent;
          if (hit && pref.accent !== "") presetHit = true;
          b.setAttribute("aria-checked", hit ? "true" : "false");
        });
        Array.prototype.forEach.call(sh.querySelectorAll("[data-size]"), function (b) { b.setAttribute("aria-checked", b.dataset.size === pref.size ? "true" : "false"); });
        var t = THEMES[resolve(pref)];
        var curHex = pref.accent || (t ? t.accent : "#2878f0");
        color.value = curHex;
        if (customDot) customDot.style.backgroundColor = curHex;
        if (customWrap) customWrap.setAttribute("data-custom", (pref.accent && !presetHit) ? "true" : "false");
        var v = ForlabCookies.getVoice();
        Array.prototype.forEach.call(sh.querySelectorAll("[data-vgen]"), function (b) {
          var on = v.muted ? b.dataset.vgen === "mute" : b.dataset.vgen === v.gender;
          b.setAttribute("aria-checked", on ? "true" : "false");
        });
        Array.prototype.forEach.call(sh.querySelectorAll("[data-vrate]"), function (b) {
          b.setAttribute("aria-checked", Number(b.dataset.vrate) === Number(v.rate) ? "true" : "false");
        });
      },
      account: function () { if (view === "home" && !working) drawAccount(); else { sh.querySelector(".fab .on").hidden = !account.user(); drawEntry(); } },
      open: function (viewName) {
        setTimeout(function () {
          open(true);
          if (typeof viewName === "string" && viewName) go(viewName);
        }, 0);
      },
      /* "Open notices" on a live notice */
      notices: function () {
        if (!account.user()) return;
        setTimeout(function () { open(true); go("notices"); }, 0);
      },
      /* signed out by the server for now: the sign-in form, with the same red error as a refused sign-in */
      failed: function (msg) {
        setTimeout(function () { open(true); go("login"); error = msg; drawAccount(); }, 0);
      },
      /* open the panel, on the sign-in form when nobody is signed in; `why` is shown above the form */
      signIn: function (why) {
        /* wait for the click that asked for this to finish, or it would count as a click outside the panel and close it */
        setTimeout(function () {
          open(true);
          if (account.user()) return;
          go("login");
          if (why) { var n = document.createElement("p"); n.className = "note"; n.textContent = why; acct.insertBefore(n, acct.firstChild); }
        }, 0);
      }
    };
    ui.sync();
    drawAccount();
    if (failedMsg) { ui.failed(failedMsg); failedMsg = null; }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();

  /* ---------------------------------------------------------------- guard
     Blocks the keyboard shortcuts for developer tools, viewing the source, saving, printing and screenshots, and
     reports each attempt to the API. Three attempts from one network address block it for a while (15 minutes,
     then 1 hour, 6 hours, 1 day, 7 days). While blocked, the page is covered.
     A web page cannot stop everything: the browser's own menus, phone screenshots and screen-capture apps are
     out of its reach. A faint watermark with the signed-in username makes any screenshot traceable instead.
     The messages page (the owner's inbox) and accounts named in GUARD_EXEMPT_USERS are left alone. */
  (function guard() {
    if (window.FORLAB_GUARD === false || root.getAttribute("data-page") === "admin") return;
    var BAN = "forlab_ban", LOCAL = "forlab_strikes", LIMIT = 3;
    var LADDER = [15, 60, 360, 1440, 10080]; /* minutes, for when the API cannot be reached */
    var exempt = false, allowScreenshots = false, lastStrike = 0, banUntil = 0, warnHost = null, banEl = null, tick = null;
    var ACCT_BAN = "forlab_acct_ban", acctBan = false, browserBan = false, acctTicket = null, acctAsked = 0;
    var SURFACE = "var(--t-surface,var(--surface-strong,var(--surface,#fff)))", TEXT = "var(--t-text,var(--ink,var(--text,#122033)))";
    var MUTED = "var(--t-muted,var(--muted,#64748b))", LINE = "var(--t-line,var(--line,var(--border,rgba(18,32,51,.16))))";
    var ACC = "var(--t-accent,var(--accent,var(--blue,#2878f0)))", BG = "var(--t-bg,var(--paper,var(--bg,#f7f9fc)))", BAD = "var(--t-bad,var(--bad,var(--danger,#b93a48)))";
    var FONT = "font-family:'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";

    var style = document.createElement("style");
    style.textContent =
      "@media print{html body{display:none!important}html::after{content:'Printing is turned off on Forlab.';display:block;padding:40px;font:16px sans-serif}}" +
      "html.fl-banned body{display:none!important}" +
      "#forlab-ban{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:24px;background:" + BG + ";color:" + TEXT + ";" + FONT + "}" +
      "#forlab-ban .b{max-width:440px;text-align:center}" +
      "#forlab-ban .ic{width:54px;height:54px;margin:0 auto 18px;border-radius:50%;display:grid;place-items:center;background:" + SURFACE + ";border:1px solid " + LINE + ";color:" + BAD + "}" +
      "#forlab-ban h1{margin:0 0 10px;font-size:22px;line-height:1.25;letter-spacing:-.01em}" +
      "#forlab-ban p{margin:0 0 8px;font-size:15px;line-height:1.55;color:" + MUTED + "}" +
      "#forlab-ban .t{display:inline-block;margin:12px 0 14px;padding:8px 16px;border-radius:10px;background:" + SURFACE + ";border:1px solid " + LINE + ";font:600 20px/1.2 'JetBrains Mono',ui-monospace,monospace;color:" + TEXT + "}" +
      "#forlab-mark{position:fixed;inset:0;z-index:2147480000;pointer-events:none;background:" + TEXT + ";opacity:.028}" +
      /* the same watermark inside windows drawn above the page (a <dialog>), which the page's own does not reach */
      ".forlab-mark-in{position:absolute;inset:0;z-index:50;pointer-events:none;background:" + TEXT + ";opacity:.028}" +
      "html[data-themed=dark] #forlab-mark,html[data-themed=dark] .forlab-mark-in{opacity:.01}" +
      "html[data-themed=midnight] #forlab-mark,html[data-themed=midnight] .forlab-mark-in{opacity:.009}" +
      "@media print{#forlab-mark,#forlab-ban{display:none}}";
    root.appendChild(style);

    function now() { return Date.now(); }
    function mins(ms) { if (ms < 60000) return Math.round(ms / 1000) + " seconds"; var m = Math.round(ms / 60000); return m >= 1440 ? (m / 1440) + (m === 1440 ? " day" : " days") : m >= 60 ? (m / 60) + (m === 60 ? " hour" : " hours") : m + " minutes"; }
    function clock(ms) {
      var s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
      var two = function (n) { return (n < 10 ? "0" : "") + n; };
      return (d ? d + "d " : "") + (d || h ? two(h) + ":" : "") + two(m) + ":" + two(r);
    }

    /* ---- the block screen */
    /* info: { permanent, reason } where reason is "strikes" (shortcut attempts) or "admin" (blocked by the owner) */
    function showBan(until, info) {
      info = info || {};
      var permanent = !!info.permanent, byOwner = permanent || info.reason === "admin", acct = !!info.account, own = !acct && !byOwner && !!info.browser;
      banUntil = permanent ? Infinity : until;
      /* a block from this browser's own strikes (a reader who is not signed in) is this browser's alone: the API
         never blocks a network for it, so the API's "not blocked" answer does not lift it, only its timer does */
      if (own) browserBan = true;
      /* a block is kept for this device; an account block belongs to the account (signing in is refused) */
      if (!acct) sharedSet(BAN, JSON.stringify({ u: permanent ? 0 : until, p: permanent, a: byOwner, b: own }));
      /* an account block stays on this tab through the reload that signing out causes; only its timer lifts it */
      else { acctBan = true; acctTicket = info.ticket || null; try { sessionStorage.setItem(ACCT_BAN, JSON.stringify({ u: until, t: acctTicket })); } catch (e) { /* storage blocked */ } }
      hideWarning();
      root.classList.add("fl-banned");
      if (!banEl) {
        banEl = document.createElement("div");
        banEl.id = "forlab-ban";
        banEl.setAttribute("role", "alertdialog");
        banEl.setAttribute("aria-labelledby", "fl-ban-t");
        root.appendChild(banEl);
      }
      banEl.innerHTML = "<div class='b'><div class='ic' aria-hidden='true'><svg viewBox='0 0 24 24' width='26' height='26' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round'><circle cx='12' cy='12' r='8.5'/><path d='M6 6l12 12'/></svg></div>" +
        (acct
          ? "<h1 id='fl-ban-t'>Your account is blocked</h1><p>That was strike " + LIMIT + " of " + LIMIT + " on your account, so you have been signed out. Your strikes start again at 0 when the block ends.</p>"
          : byOwner
          ? "<h1 id='fl-ban-t'>Access blocked</h1><p>Access to Forlab from your network has been blocked" + (permanent ? " permanently" : "") + " by the site owner.</p>"
          : "<h1 id='fl-ban-t'>Access paused</h1><p>Developer tools, saving, printing and screenshots are not allowed on Forlab, and too many attempts came from this browser.</p>") +
        (permanent ? "" : "<div class='t' aria-live='off'></div><p>" + (acct ? "You can sign in again when the timer ends." : "The page opens again when the timer ends.") + (byOwner ? "" : " Each further block lasts longer.") + "</p>") + "</div>";
      clearInterval(tick);
      if (permanent) return;
      var t = banEl.querySelector(".t");
      var step = function () {
        var left = banUntil - now();
        if (left <= 0) { clearInterval(tick); liftBan(); check(); return; }
        t.textContent = clock(left);
        if (acctBan && now() - acctAsked > 30000) askAcct();
      };
      step();
      tick = setInterval(step, 1000);
    }
    /* an admin can lift an account block early: the ticket the strike gave lets this page ask whether it still stands */
    function askAcct() {
      acctAsked = now();
      if (!acctTicket) return;
      request("POST", "/api/account/block-status", { ticket: acctTicket }).then(function (r) {
        if (!acctBan || !r.ok || !r.json) return;
        if (r.json.blocked === false) { liftBan(); check(); }
        else if (r.json.blocked && !r.json.permanent && +r.json.until > now() && +r.json.until !== banUntil) showBan(+r.json.until, { reason: "strikes", account: true, ticket: acctTicket });
      }).catch(function () { /* asked again in 30 seconds */ });
    }
    function liftBan() {
      banUntil = 0;
      acctTicket = null;
      if (acctBan) { acctBan = false; try { sessionStorage.removeItem(ACCT_BAN); } catch (e) { /* storage blocked */ } }
      browserBan = false;
      sharedSet(BAN, null);
      clearInterval(tick);
      root.classList.remove("fl-banned");
      if (banEl) { banEl.remove(); banEl = null; }
    }

    /* ---- the warning card, and a calmer notice card for tips */
    function hideWarning() { if (warnHost) { warnHost.remove(); warnHost = null; } }
    function notice(title, text) {
      if (!document.body) return;
      hideWarning();
      warnHost = document.createElement("div");
      warnHost.id = "forlab-warning";
      warnHost.setAttribute("data-kind", "notice");
      document.body.appendChild(warnHost);
      var sh = warnHost.attachShadow ? warnHost.attachShadow({ mode: "open" }) : warnHost;
      sh.innerHTML = "<style>:host{all:initial}" + NOSEL + "*{box-sizing:border-box;" + FONT + "}" +
        ".w{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);z-index:2147482500;width:min(420px,calc(100vw - 32px));padding:14px 40px 14px 16px;border:1px solid " + LINE + ";border-left:4px solid " + ACC + ";border-radius:12px;background:" + SURFACE + ";color:" + TEXT + ";box-shadow:0 18px 50px rgba(0,0,0,.22)}" +
        "b{display:block;font-size:14.5px;margin-bottom:3px}p{margin:0;font-size:13.5px;line-height:1.5;color:" + MUTED + "}" +
        "button{position:absolute;top:8px;right:8px;border:0;background:none;color:" + MUTED + ";font-size:18px;line-height:1;cursor:pointer;padding:4px 6px;border-radius:6px}button:focus-visible{outline:2px solid " + ACC + "}" +
        "@media(prefers-reduced-motion:no-preference){.w{animation:in .2s ease-out}@keyframes in{from{opacity:0;transform:translate(-50%,8px)}to{opacity:1;transform:translate(-50%,0)}}}</style>" +
        "<div class='w' role='status'><button type='button' aria-label='Dismiss'>×</button><b></b><p></p></div>";
      sh.querySelector("b").textContent = title;
      sh.querySelector("p").textContent = text;
      var me = warnHost;
      sh.querySelector("button").addEventListener("click", hideWarning);
      setTimeout(function () { if (warnHost === me) hideWarning(); }, 6000);
    }
    /* scope "account": a signed-in reader's strikes (the count the admin page shows, admin strikes included);
       otherwise this browser's own */
    function warn(strikes, next, scope) {
      if (!document.body) return;
      hideWarning();
      warnHost = document.createElement("div");
      warnHost.id = "forlab-warning";
      document.body.appendChild(warnHost);
      var sh = warnHost.attachShadow ? warnHost.attachShadow({ mode: "open" }) : warnHost;
      var left = LIMIT - strikes;
      sh.innerHTML = "<style>:host{all:initial}" + NOSEL + "*{box-sizing:border-box;" + FONT + "}" +
        ".w{position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:2147482500;width:min(430px,calc(100vw - 32px));padding:16px 18px;border:1px solid " + LINE + ";border-left:4px solid " + BAD + ";border-radius:12px;background:" + SURFACE + ";color:" + TEXT + ";box-shadow:0 18px 50px rgba(0,0,0,.28)}" +
        "b{display:block;font-size:15px;margin-bottom:4px}p{margin:0;font-size:14px;line-height:1.5;color:" + MUTED + "}" +
        ".dots{display:flex;gap:5px;margin-top:10px}.dots i{width:22px;height:5px;border-radius:9px;background:" + LINE + "}.dots i.on{background:" + BAD + "}" +
        "button{position:absolute;top:10px;right:10px;border:0;background:none;color:" + MUTED + ";font-size:18px;line-height:1;cursor:pointer;padding:4px 6px;border-radius:6px}button:focus-visible{outline:2px solid " + ACC + "}" +
        "@media(prefers-reduced-motion:no-preference){.w{animation:in .2s ease-out}@keyframes in{from{opacity:0;transform:translate(-50%,-8px)}to{opacity:1;transform:translate(-50%,0)}}}</style>" +
        "<div class='w' role='alert'><button type='button' aria-label='Dismiss'>×</button><b>That isn't allowed here</b>" +
        "<p>Developer tools, saving, printing and screenshots are turned off. Warning " + strikes + " of " + LIMIT + ": " +
        (left === 1 ? "one more and" : "after " + left + " more,") + " " + (scope === "account" ? "your account" : "this browser") + " is blocked for " + mins(next) + ".</p>" +
        "<div class='dots' aria-hidden='true'>" + [1, 2, 3].map(function (n) { return "<i" + (n <= strikes ? " class='on'" : "") + "></i>"; }).join("") + "</div></div>";
      var me = warnHost;
      sh.querySelector("button").addEventListener("click", hideWarning);
      setTimeout(function () { if (warnHost === me) hideWarning(); }, 9000);
    }

    /* ---- talking to the API, with a local count when it cannot be reached */
    function apply(j) {
      if (!j || typeof j !== "object") return false;
      var changed = (exempt !== !!j.exempt) || (allowScreenshots !== !!j.allowScreenshots);
      exempt = !!j.exempt;
      allowScreenshots = !!j.allowScreenshots;
      if (allowScreenshots) cover(false);
      if (changed) drawMark();
      if (j.available === false) return false;
      if (j.banned && (j.permanent || +j.until > now())) showBan(+j.until, j);
      else if (banUntil && !acctBan && !browserBan) liftBan(); /* the network is fine; an account or browser block keeps its own timer */
      return true;
    }
    function localStrike(kind) {
      var s = {};
      try { s = JSON.parse(lsGet(LOCAL) || "{}") || {}; } catch (e) { s = {}; }
      var t = now();
      if (!(t - (+s.at || 0) < 864e5)) s.n = 0;
      if (!(t - (+s.banAt || 0) < 30 * 864e5)) s.bans = 0;
      s.n = kind === "printscreen" ? LIMIT : (+s.n || 0) + 1; s.at = t;
      var next = LADDER[Math.min(+s.bans || 0, LADDER.length - 1)] * 60000, out = { strikes: s.n, next: next };
      if (s.n >= LIMIT) { out.until = t + next; s.n = 0; s.bans = (+s.bans || 0) + 1; s.banAt = t; }
      lsSet(LOCAL, JSON.stringify(s));
      return out;
    }
    function strike(kind) {
      var isShot = kind === "screenshot" || kind === "printscreen";
      if ((isShot ? allowScreenshots : exempt) || banUntil) return;
      var t = now();
      if (t - lastStrike < 1200) return; /* one key press can fire several events */
      lastStrike = t;
      request("POST", "/api/guard/strike", { kind: kind }).then(function (r) {
        if (r.ok && r.json && r.json.scope === "account") {
          if (r.json.accountBlocked) { showBan(+r.json.until, { permanent: !!r.json.permanent, reason: "strikes", account: true, ticket: r.json.ticket }); accountBlockedOut(r.json); }
          else warn(+r.json.strikes || 1, +r.json.next || 9e5, "account");
          return;
        }
        /* not signed in: this browser counts its own strikes (the API never blocks the network for them) */
        if (r.ok && r.json && r.json.scope === "browser") {
          apply(r.json);
          var b = localStrike(kind);
          if (b.until) showBan(b.until, { browser: true }); else warn(b.strikes, b.next);
          return;
        }
        if (r.ok && apply(r.json)) { if (!r.json.banned && !(isShot ? r.json.allowScreenshots : r.json.exempt)) warn(+r.json.strikes || 1, +r.json.next || 9e5); return; }
        if (r.status === 403 && r.json && r.json.banned) { showBan(+r.json.until, r.json); return; }
        throw new Error("unavailable");
      }).catch(function () {
        var l = localStrike(kind);
        if (l.until) showBan(l.until, { browser: true }); else warn(l.strikes, l.next);
      });
    }
    function check() {
      request("GET", "/api/guard/status").then(function (r) {
        if (r.ok) apply(r.json);
        else if (r.status === 403 && r.json && r.json.banned) showBan(+r.json.until, r.json);
      }).catch(function () { /* offline: keep whatever was cached */ });
    }

    /* ---- what counts as an attempt */
    function kindOf(e) {
      var k = e.key || "", c = e.code || "", mod = e.ctrlKey || e.metaKey;
      if (k === "F12" || c === "F12") return "devtools";
      if (k === "PrintScreen" || c === "PrintScreen") return "printscreen";
      if (mod && e.shiftKey && /^Key[IJCK]$/.test(c)) return "devtools";
      if (e.metaKey && e.altKey && /^Key[IJC]$/.test(c)) return "devtools";
      if (e.metaKey && e.altKey && c === "KeyU") return "source";
      if (e.ctrlKey && !e.shiftKey && !e.altKey && c === "KeyU") return "source";
      if (e.metaKey && e.shiftKey && /^Digit[3456]$/.test(c)) return "screenshot";
      if (e.metaKey && e.shiftKey && c === "KeyS") return "screenshot"; /* Windows snipping tool, if the browser sees it */
      if (mod && !e.altKey && c === "KeyS") return "save";
      if (mod && !e.altKey && c === "KeyP") return "print";
      return null;
    }
    function editable(t) {
      return !!(t && t.closest && t.closest("input,textarea,select,[contenteditable=''],[contenteditable=true]"));
    }
    /* copying: Ctrl+C and the browser's own copy are turned off outside text fields; the lecture pages offer
       a Copy button for highlighted text instead (up to 400 characters). Not a strike: it is only a habit. */
    var lastTip = 0;
    function copyTip() {
      if (now() - lastTip < 1500) return;
      lastTip = now();
      if (window.LECTURE) notice("Use the Copy button", "Select the text you need, then choose Copy in the small menu that appears next to it (up to 400 characters at a time).");
      else notice("Copying is turned off", "Text on this page cannot be copied.");
    }
    function isCopyKey(e) {
      var mod = e.ctrlKey || e.metaKey;
      /* not with Shift: Ctrl+Shift+C opens the developer tools' element picker, which is a strike, not a copy */
      return (mod && !e.altKey && !e.shiftKey && (e.code === "KeyC" || e.code === "KeyX" || e.code === "Insert")) || (e.shiftKey && !mod && e.code === "Delete");
    }
    ["copy", "cut"].forEach(function (type) {
      document.addEventListener(type, function (e) {
        if (exempt || window.FORLAB_COPYING || editable(e.target)) return;
        e.preventDefault();
        copyTip();
      }, true);
    });
    /* Screenshot shortcuts the system keeps for itself (Win+Shift+S, Cmd+Shift+3/4/5): the page never sees the last
       key, but it does see Win/Cmd and Shift go down first. From that moment the page is covered, so the capture
       shows the cover instead of the lecture.
       If the keys then come up without any other key reaching the page, the system took the last key: the shortcut
       is "armed" for 8 seconds and the page stays covered. Windows' snipping tool often opens only after the keys
       are released (and a capture can then be finished with Tab and Enter), so the page losing focus while the
       keys are held, within 2.5 seconds of pressing them, or while armed, is one strike on Windows. Each press of
       the keys counts once. Just switching windows, with no such keys before it, is never a strike. */
    var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || "");
    var held = false, heldAt = 0, otherKey = false, armedUntil = 0, coverTimer = null;
    var coverStyle = document.createElement("style");
    coverStyle.textContent =
      "html.fl-cover body{visibility:hidden!important}" +
      "html.fl-cover::after{content:'Screenshots are turned off on Forlab';position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;" +
      "background:" + BG + ";color:" + MUTED + ";font:600 17px/1.4 'IBM Plex Sans',system-ui,sans-serif;letter-spacing:.01em}" +
      "html.fl-cover #forlab-mark{display:none}";
    root.appendChild(coverStyle);
    function cover(on, ms) {
      clearTimeout(coverTimer);
      if (on) { root.classList.add("fl-cover"); if (ms) coverTimer = setTimeout(function () { cover(false); }, ms); }
      else root.classList.remove("fl-cover");
    }
    window.addEventListener("keydown", function (e) {
      if (allowScreenshots) return;
      var mod = e.key === "Meta" || e.key === "OS" || e.key === "Shift";
      if (e.metaKey && e.shiftKey) {
        if (!held) { held = true; heldAt = now(); otherKey = false; }
        if (!mod) otherKey = true; /* an ordinary shortcut that reached the page, such as Cmd+Shift+T */
        cover(true);
      } else if (held && !mod) otherKey = true;
    }, true);
    window.addEventListener("keyup", function (e) {
      if (!held || !(e.key === "Meta" || e.key === "OS" || e.key === "Shift")) return;
      held = false;
      if (!document.hasFocus()) return; /* the snipping tool has the screen: stay covered until the page is back */
      if (!otherKey && heldAt && now() - heldAt < 4000) { armedUntil = now() + 8000; cover(true, isMac ? 5000 : 6000); }
      else cover(true, 150);
    }, true);
    window.addEventListener("blur", function () {
      var wasHeld = held, t = now();
      held = false; /* the keys come up in another window, so the page will not hear them */
      if (allowScreenshots) return;
      if (!(wasHeld || (heldAt && t - heldAt < 2500) || t < armedUntil)) return; /* an ordinary switch of windows */
      cover(true);
      if (isMac) return;
      heldAt = 0; armedUntil = 0; /* one press of the keys, one strike */
      strike("screenshot");
    });
    window.addEventListener("focus", function () { if (root.classList.contains("fl-cover")) cover(true, 400); });

    function onKey(e) {
      if (!exempt && isCopyKey(e) && !editable(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) copyTip(); return; }
      var kind = kindOf(e);
      if (!kind) return;
      var isShot = kind === "screenshot" || kind === "printscreen";
      if (isShot ? allowScreenshots : exempt) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (isShot) { try { navigator.clipboard.writeText("Screenshots are turned off on Forlab.").catch(function () { /* not allowed */ }); } catch (err) { /* no clipboard */ } }
      if (!e.repeat) strike(kind);
    }
    window.addEventListener("keydown", onKey, true);
    /* Windows hands PrintScreen to the page only when the key is released */
    window.addEventListener("keyup", function (e) { if ((e.key === "PrintScreen" || e.code === "PrintScreen") && !allowScreenshots) onKey(e); }, true);
    window.addEventListener("beforeprint", function () { if (!exempt) strike("print"); });
    /* the browser's right-click menu is replaced by nothing; the lecture pages show their own on selected text, and
       text fields get the small menu below. On phones a long press in a field keeps the phone's own text toolbar
       (cut, copy, paste), which has none of the browser's extras. */
    var lastPointer = "mouse";
    document.addEventListener("pointerdown", function (e) { lastPointer = e.pointerType || "mouse"; }, true);
    document.addEventListener("contextmenu", function (e) {
      if (exempt) return;
      var field = editable(e.target) ? e.target.closest("input,textarea,[contenteditable=''],[contenteditable=true]") : null;
      if (field && lastPointer === "touch") return;
      e.preventDefault();
      if (field && !field.disabled && field.type !== "hidden") fieldMenu(field, e.clientX, e.clientY);
    });

    /* ---- text fields: the page's own Cut / Copy / Paste / Select all, instead of the browser's menu, which also
       offers web search, translation, "Inspect" and more. Works on the field's own text only. */
    var fm = null;
    function closeFieldMenu() {
      if (!fm) return;
      fm.host.remove(); fm = null;
      document.removeEventListener("pointerdown", fmOutside, true);
      window.removeEventListener("blur", closeFieldMenu);
      window.removeEventListener("resize", closeFieldMenu);
      window.removeEventListener("scroll", closeFieldMenu, true);
    }
    function fmOutside(e) { if (fm && !e.composedPath().includes(fm.host)) closeFieldMenu(); }
    function picked(f) {
      if (f.isContentEditable) { var s = window.getSelection(); return !!(s && !s.isCollapsed && f.contains(s.anchorNode)); }
      try { return f.selectionStart !== f.selectionEnd; } catch (err) { return false; }
    }
    function fieldMenu(f, x, y) {
      closeFieldMenu();
      var ro = !!(f.readOnly || f.disabled) || (f.isContentEditable === false && f.tagName !== "INPUT" && f.tagName !== "TEXTAREA");
      var secret = f.type === "password", has = picked(f), text = f.isContentEditable ? f.textContent : (f.value || "");
      var key = isMac ? "\u2318" : "Ctrl+";
      var items = [
        ["cut", "Cut", key + "X", has && !ro && !secret],
        ["copy", "Copy", key + "C", has && !secret],
        ["paste", "Paste", key + "V", !ro],
        ["all", "Select all", key + "A", text.length > 0]
      ];
      var host = document.createElement("div");
      host.id = "forlab-fieldmenu";
      var sh = host.attachShadow({ mode: "open" });
      sh.innerHTML = "<style>:host{all:initial}" + NOSEL + "*{box-sizing:border-box;" + FONT + "}" +
        ".m{position:fixed;z-index:2147483400;min-width:190px;padding:5px;border-radius:10px;border:1px solid " + LINE + ";background:" + SURFACE + ";color:" + TEXT + ";" +
        "box-shadow:0 10px 30px rgba(0,0,0,.18),0 2px 6px rgba(0,0,0,.08);font-size:13.5px}" +
        "button{display:flex;align-items:center;justify-content:space-between;gap:26px;width:100%;padding:7px 10px;border:0;border-radius:6px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}" +
        "button:hover:not(:disabled),button:focus-visible{background:" + ACC + ";color:#fff;outline:none}" +
        "button:disabled{opacity:.4;cursor:default}" +
        "kbd{font:500 11.5px/1 'JetBrains Mono',ui-monospace,monospace;opacity:.65}button:hover:not(:disabled) kbd{opacity:.9}" +
        "hr{border:0;border-top:1px solid " + LINE + ";margin:4px 2px}</style>" +
        "<div class='m' role='menu'>" + items.map(function (it, i) {
          return (i === 3 ? "<hr>" : "") + "<button type='button' role='menuitem' data-a='" + it[0] + "'" + (it[3] ? "" : " disabled") + "><span>" + it[1] + "</span><kbd>" + it[2] + "</kbd></button>";
        }).join("") + "</div>";
      /* inside an open <dialog> the menu must live in that dialog, or it would sit behind it */
      (f.closest("dialog[open]") || document.body || root).appendChild(host);
      var m = sh.querySelector(".m");
      var w = m.offsetWidth, h = m.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
      m.style.left = Math.max(6, Math.min(x, vw - w - 6)) + "px";
      m.style.top = Math.max(6, y + h > vh - 6 ? y - h : y) + "px";
      fm = { host: host, field: f };
      /* the field keeps its focus and selection while the menu is used */
      m.addEventListener("mousedown", function (e) { e.preventDefault(); });
      m.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b || b.disabled) return;
        var a = b.dataset.a;
        closeFieldMenu();
        f.focus();
        if (a === "all") { if (f.select) f.select(); else document.execCommand("selectAll"); }
        else if (a === "cut" || a === "copy") { try { document.execCommand(a); } catch (err) { /* not allowed */ } }
        else if (a === "paste") {
          var tip = function () { notice("Paste with the keyboard", "This browser lets pages paste only with " + (isMac ? "\u2318V" : "Ctrl+V") + ". Press it now: the field is ready."); };
          if (!navigator.clipboard || !navigator.clipboard.readText) { tip(); return; }
          navigator.clipboard.readText().then(function (t) {
            f.focus();
            if (!document.execCommand("insertText", false, t)) {
              var s0 = f.selectionStart, s1 = f.selectionEnd;
              f.value = f.value.slice(0, s0) + t + f.value.slice(s1);
              f.selectionStart = f.selectionEnd = s0 + t.length;
              f.dispatchEvent(new Event("input", { bubbles: true }));
            }
          }, tip);
        }
      });
      m.addEventListener("keydown", function (e) {
        var list = Array.prototype.filter.call(m.querySelectorAll("button"), function (b) { return !b.disabled; }), at = list.indexOf(sh.activeElement);
        if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeFieldMenu(); f.focus(); }
        else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (list.length) list[(at + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length].focus(); }
        else if (e.key === "Tab") { e.preventDefault(); closeFieldMenu(); f.focus(); }
      });
      setTimeout(function () {
        document.addEventListener("pointerdown", fmOutside, true);
        window.addEventListener("blur", closeFieldMenu);
        window.addEventListener("resize", closeFieldMenu);
        window.addEventListener("scroll", closeFieldMenu, true);
      }, 0);
    }
    /* Escape closes only this menu, not the search box or window around the field as well */
    window.addEventListener("keydown", function (e) {
      if (!fm || e.key !== "Escape") return;
      e.preventDefault(); e.stopImmediatePropagation();
      var f = fm.field; closeFieldMenu(); f.focus();
    }, true);
    document.addEventListener("dragstart", function (e) { if (!exempt && e.target && e.target.tagName === "IMG") e.preventDefault(); });

    /* ---- the page keeps its own selection
       Browsers such as Microsoft Edge pop up their own menu (copy, search, Copilot…) over selected text, and pages
       cannot switch it off. The menu needs a real browser selection, so when a mouse selection ends, the page keeps
       a copy of it, draws it with the same look, and clears the browser's: no browser menu, while the page's own
       tools (notes, copy, voice) use ForlabSelection.
       Phones do the same once the finger lifts: Chrome's "Tap to see search results" bar (Touch to Search) belongs to
       the browser's selection and closes with it. The browser's drag handles go with it, so the page draws its own. */
    var kept = null, paint = !!(window.CSS && CSS.highlights && window.Highlight);
    if (paint) {
      var selStyle = document.createElement("style");
      /* One look from the first moment of a selection to the last: the page draws it (below, from the first
         movement), and the browser's own colour, which covers the whole line height, is not shown on top. Text
         fields keep the browser's. */
      selStyle.textContent = "::highlight(forlab-sel){background-color:Highlight;color:HighlightText}" +
        "::selection{background-color:transparent}" +
        "input::selection,textarea::selection,[contenteditable]::selection,[contenteditable] *::selection{background-color:Highlight;color:HighlightText}" +
        ".forlab-hdl{position:absolute;z-index:2147482000;width:22px;height:22px;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;cursor:grab}" +
        ".forlab-hdl::before{content:'';position:absolute;inset:0;background:#4f86f7;opacity:.92;border-radius:50% 0 50% 50%;box-shadow:0 1px 3px rgba(0,0,0,.25)}" +
        ".forlab-hdl.end::before{border-radius:0 50% 50% 50%}" +
        ".forlab-hdl::after{content:'';position:absolute;inset:-12px}";
      root.appendChild(selStyle);
    }
    var handles = null, dragging = null, scope = null, byTouch = false;
    /* The drawn selection leaves out text that cannot be selected (user-select: none, as on a block that is
       tapped rather than read): a Highlight would paint it anyway, so the range is drawn as the runs of
       selectable text inside it. */
    function noSel(el) { var s = el && getComputedStyle(el); return !!s && (s.userSelect || s.webkitUserSelect) === "none"; }
    function selectableRanges(r) {
      var c = r.commonAncestorContainer;
      if (c.nodeType === 3) return noSel(c.parentElement) ? [] : [r];
      var out = [], w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT, null), n, last = null, lastNo = false, run = null;
      while ((n = w.nextNode())) {
        if (!r.intersectsNode(n)) continue;
        if (n.parentElement !== last) { last = n.parentElement; lastNo = noSel(last); }
        if (lastNo) { run = null; continue; }
        var s = n === r.startContainer ? r.startOffset : 0, e = n === r.endContainer ? r.endOffset : n.nodeValue.length;
        if (e <= s) continue;
        if (run) run.setEnd(n, e);
        else { run = document.createRange(); run.setStart(n, s); run.setEnd(n, e); out.push(run); }
      }
      return out;
    }
    function draw(r) {
      var rs = selectableRanges(r);
      if (!rs.length) { CSS.highlights.delete("forlab-sel"); return false; }
      var hl = new Highlight();
      rs.forEach(function (x) { hl.add(x); });
      CSS.highlights.set("forlab-sel", hl);
      return true;
    }
    function dropKept() { if (kept) { kept = null; CSS.highlights.delete("forlab-sel"); showHandles(false); fire("forlab:selection"); } }
    /* keep the browser's selection as the page's own; false when there is nothing to keep */
    function keep(touch) {
      var sel = window.getSelection();
      if (exempt || !paint || !sel || sel.isCollapsed || !sel.rangeCount || !sel.toString().trim()) return false;
      var r = sel.getRangeAt(0), n = r.commonAncestorContainer, el = n.nodeType === 1 ? n : n.parentElement;
      if (!el || editable(el)) return false;
      /* nothing selectable in it (only a tapped block): no selection, no menu */
      if (!selectableRanges(r).length) { sel.removeAllRanges(); CSS.highlights.delete("forlab-sel"); return false; }
      kept = r.cloneRange();
      scope = (el.closest && el.closest(".scene")) || document.body;
      draw(kept);
      sel.removeAllRanges();
      showHandles(touch);
      fire("forlab:selection");
      return true;
    }
    document.addEventListener("pointerup", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      /* a click in the page's own menu or on a handle is not a new selection */
      if (e.target.closest && e.target.closest(".ntool, .forlab-hdl")) return;
      keep(false);
    }, true);
    /* touch: once the selection is made and no finger is on the screen any more */
    var fingers = 0, settleT = null;
    function settle() { clearTimeout(settleT); settleT = setTimeout(function () { if (!fingers && !dragging && byTouch) keep(true); }, 250); }
    document.addEventListener("touchstart", function (e) { fingers = e.touches.length; byTouch = true; }, { capture: true, passive: true });
    ["touchend", "touchcancel"].forEach(function (t) {
      document.addEventListener(t, function (e) { fingers = e.touches.length; if (!fingers) settle(); }, { capture: true, passive: true });
    });
    document.addEventListener("selectionchange", function () { follow(); if (byTouch && !dragging) settle(); });
    /* while a selection is being made (mouse, keyboard or finger), the page draws it straight away */
    function follow() {
      if (exempt || !paint) return;
      var sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.rangeCount) {
        var r = sel.getRangeAt(0), n = r.commonAncestorContainer, el = n.nodeType === 1 ? n : n.parentElement;
        if (!el || editable(el)) return;
        draw(r.cloneRange());
      } else if (!kept) CSS.highlights.delete("forlab-sel");
    }
    document.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") byTouch = false;
      if (kept && e.button === 0 && !(e.target.closest && e.target.closest(".ntool, .forlab-hdl"))) dropKept();
    }, true);

    /* the page's drag handles for a kept touch selection */
    function edgeRect(atEnd) {
      var rects = Array.prototype.filter.call(kept.getClientRects(), function (r) { return r.width > 0 || r.height > 0; });
      return rects.length ? rects[atEnd ? rects.length - 1 : 0] : kept.getBoundingClientRect();
    }
    function placeHandles() {
      if (!handles || !kept) return;
      var a = edgeRect(false), b = edgeRect(true), sx = window.pageXOffset, sy = window.pageYOffset;
      handles[0].style.left = (a.left + sx - 22) + "px"; handles[0].style.top = (a.bottom + sy) + "px";
      handles[1].style.left = (b.right + sx) + "px"; handles[1].style.top = (b.bottom + sy) + "px";
    }
    function showHandles(on) {
      if (!on) { if (handles) handles.forEach(function (h) { h.hidden = true; }); return; }
      if (!handles) {
        handles = [0, 1].map(function (i) {
          var h = document.createElement("div");
          h.className = "forlab-hdl" + (i ? " end" : "");
          h.setAttribute("aria-hidden", "true");
          h.addEventListener("pointerdown", function (e) {
            e.preventDefault(); e.stopPropagation();
            dragging = i ? "end" : "start";
            try { h.setPointerCapture(e.pointerId); } catch (err) { /* already released */ }
          });
          h.addEventListener("pointermove", function (e) { if (dragging) moveEdge(e.clientX, e.clientY); });
          var stop = function () { if (dragging) { dragging = null; fire("forlab:selection"); } };
          h.addEventListener("pointerup", stop);
          h.addEventListener("pointercancel", stop);
          document.body.appendChild(h);
          return h;
        });
      }
      handles.forEach(function (h) { h.hidden = false; });
      placeHandles();
    }
    /* the text position under the finger, just above it so the finger does not hide the text */
    function caretAt(x, y) {
      if (document.caretRangeFromPoint) { var r = document.caretRangeFromPoint(x, y); return r ? { node: r.startContainer, offset: r.startOffset } : null; }
      if (document.caretPositionFromPoint) { var p = document.caretPositionFromPoint(x, y); return p ? { node: p.offsetNode, offset: p.offset } : null; }
      return null;
    }
    function moveEdge(x, y) {
      if (!kept) return;
      var c = caretAt(x, y - 24);
      if (!c || c.node.nodeType !== 3 || !scope.contains(c.node)) return;
      var edge = document.createRange();
      if (dragging === "start") {
        edge.setStart(kept.endContainer, kept.endOffset);
        if (edge.comparePoint(c.node, c.offset) >= 0) return;
        kept.setStart(c.node, c.offset);
      } else {
        edge.setStart(kept.startContainer, kept.startOffset);
        if (edge.comparePoint(c.node, c.offset) <= 0) return;
        kept.setEnd(c.node, c.offset);
      }
      draw(kept);
      placeHandles();
    }
    window.addEventListener("resize", placeHandles);
    document.addEventListener("keydown", function (e) { if (kept && e.key === "Escape") dropKept(); });
    window.ForlabSelection = {
      range: function () { return kept; },
      text: function () { return kept ? kept.toString() : ""; },
      clear: dropKept
    };

    /* ---- a faint watermark with the username, on the study pages, while someone is signed in */
    var mark = null;
    function drawMark() {
      var user = session ? session.username : null;
      if (!user || exempt || allowScreenshots || !subjects.length) { if (mark) { mark.remove(); mark = null; } return; }
      var safe = user.replace(/[&<>"']/g, function (ch) { return "&#" + ch.charCodeAt(0) + ";"; });
      var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='300' height='190'><g transform='rotate(-24 150 95)' font-family='sans-serif' font-size='15' font-weight='600' text-anchor='middle'>" +
        "<text x='150' y='88'>" + safe + "</text><text x='150' y='108' font-size='11' font-weight='400'>forlab.me</text></g></svg>";
      var url = "url(\"data:image/svg+xml," + encodeURIComponent(svg) + "\")";
      if (!mark) { mark = document.createElement("div"); mark.id = "forlab-mark"; mark.setAttribute("aria-hidden", "true"); root.appendChild(mark); }
      mark.style.webkitMaskImage = mark.style.maskImage = url;
      mark.style.webkitMaskRepeat = mark.style.maskRepeat = "repeat";
      paintLayers();
    }
    /* windows drawn above the page (a <dialog>, such as "every section with the word") get their own copy */
    var layers = [];
    function paintLayers() {
      layers = layers.filter(function (l) { return l.isConnected; });
      layers.forEach(function (l) {
        l.hidden = !mark;
        if (!mark) return;
        l.style.webkitMaskImage = l.style.maskImage = mark.style.maskImage || mark.style.webkitMaskImage;
        l.style.webkitMaskRepeat = l.style.maskRepeat = "repeat";
      });
    }
    window.ForlabWatermark = {
      into: function (box) {
        if (!box || !box.appendChild) return;
        var l = null;
        for (var i = 0; i < box.children.length; i++) if (box.children[i].classList.contains("forlab-mark-in")) l = box.children[i];
        if (!l) { l = document.createElement("div"); l.className = "forlab-mark-in"; l.setAttribute("aria-hidden", "true"); box.appendChild(l); layers.push(l); }
        if (layers.indexOf(l) === -1) layers.push(l);
        drawMark();
      }
    };
    window.addEventListener("forlab:account", function () { exempt = false; allowScreenshots = false; drawMark(); check(); });

    /* a block saved earlier covers the page at once; the API then confirms or lifts it */
    var cached = null;
    try { cached = JSON.parse(sharedGet(BAN) || "null"); } catch (e) { cached = null; }
    if (typeof cached === "number") cached = { u: cached };
    if (cached && (cached.p || +cached.u > now())) showBan(+cached.u, { permanent: !!cached.p, reason: cached.a ? "admin" : "strikes", browser: !!cached.b });
    else if (cached) sharedSet(BAN, null);
    /* this tab's account block (its own third strike), through the reload that signed it out */
    if (!banUntil) {
      var acctCached = null;
      try { acctCached = JSON.parse(sessionStorage.getItem(ACCT_BAN) || "null"); } catch (e) { acctCached = null; }
      /* without a ticket it cannot be checked, so it is dropped: signing in still refuses a blocked account */
      if (acctCached && acctCached.t && +acctCached.u > now()) showBan(+acctCached.u, { reason: "strikes", account: true, ticket: acctCached.t });
      else { try { sessionStorage.removeItem(ACCT_BAN); } catch (e) { /* storage blocked */ } }
    }
    drawMark();
    check();
  })();

  /* follow the system setting, and other tabs */
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var onMq = function () { if (pref.theme === "system") apply(pref); };
    if (mq.addEventListener) mq.addEventListener("change", onMq); else if (mq.addListener) mq.addListener(onMq);
  }
  window.addEventListener("storage", function (e) { if (e.key === NAME) { pref = read(); apply(pref); if (ui) ui.sync(); } });
  window.addEventListener("pageshow", function (e) { if (e.persisted) { pref = read(); apply(pref); if (ui) ui.sync(); } });

  window.ForlabTheme = { get: function () { return clean(pref); }, set: update };

  /* ---------------------------------------------------------------- pull to refresh
     The browser's own pull-to-refresh is off (overscroll-behavior above); this one is drawn by the page. At the
     top of the page, pull down with a finger, or swipe up with two fingers on a touchpad: a circle comes down
     and fills as you pull; let go once it is full and it spins while the page reloads. A mouse wheel, text
     fields, selection handles, pop-ups and panels with their own scrolling never start it. */
  (function pullToRefresh() {
    if (window.FORLAB_PTR === false || !window.addEventListener) return;
    var NEED = 78, MAX = 124, R = 11, C = 2 * Math.PI * R;
    var host = null, dot = null, fg = null, svgEl = null, busy = false, dist = 0;
    function build() {
      if (host) return;
      host = document.createElement("div");
      host.id = "forlab-ptr";
      host.setAttribute("aria-hidden", "true");
      var sh = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
      sh.innerHTML = "<style>" +
        ".d{position:fixed;left:50%;top:0;z-index:2147482500;width:42px;height:42px;margin-left:-21px;display:grid;place-items:center;border-radius:50%;" +
        "background:var(--t-surface,var(--surface,var(--card,#fff)));box-shadow:0 3px 12px rgba(0,0,0,.2),0 0 0 1px rgba(0,0,0,.04);opacity:0;transform:translateY(-52px);pointer-events:none;will-change:transform,opacity}" +
        ".d.back{transition:transform .28s cubic-bezier(.3,.7,.4,1),opacity .28s}" +
        "svg{width:28px;height:28px;overflow:visible}" +
        "circle{fill:none;stroke-width:3;stroke-linecap:round}" +
        ".bg{stroke:var(--t-line,rgba(127,127,127,.22))}" +
        ".fg{stroke:var(--t-accent,var(--accent,var(--blue,#2f6fed)));stroke-dasharray:" + C.toFixed(2) + ";transform:rotate(-90deg);transform-origin:16px 16px;transition:stroke-width .15s}" +
        ".d.full .fg{stroke-width:3.6}" +
        ".d.spin svg{animation:s .8s linear infinite}.d.spin .fg{stroke-dasharray:" + (C * 0.62).toFixed(2) + " " + C.toFixed(2) + ";stroke-dashoffset:0!important}" +
        "@keyframes s{to{transform:rotate(360deg)}}" +
        "@media(prefers-reduced-motion:reduce){.d.spin svg{animation-duration:2.4s}}" +
        "</style><div class='d'><svg viewBox='0 0 32 32'><circle class='bg' cx='16' cy='16' r='" + R + "'/><circle class='fg' cx='16' cy='16' r='" + R + "'/></svg></div>";
      dot = sh.querySelector(".d"); fg = sh.querySelector(".fg"); svgEl = sh.querySelector("svg");
      document.documentElement.appendChild(host);
    }
    /* how far the circle has come down for a pull, with resistance */
    function ease(raw) { return MAX * (1 - Math.exp(-raw / (MAX * 1.35))); }
    function draw(d) {
      build();
      dist = d;
      var k = Math.min(1, d / NEED);
      dot.classList.remove("back");
      dot.classList.toggle("full", k >= 1);
      dot.style.opacity = Math.min(1, d / 26).toFixed(2);
      dot.style.transform = "translateY(" + (d - 44).toFixed(1) + "px)";
      fg.style.strokeDashoffset = (C * (1 - k * 0.86)).toFixed(2);
      svgEl.style.transform = "rotate(" + (k * 250).toFixed(0) + "deg)";
    }
    function release() {
      if (!dot || busy) return;
      if (dist >= NEED) {
        busy = true;
        dot.classList.add("back", "spin", "full");
        dot.style.transform = "translateY(" + (NEED - 30) + "px)";
        dot.style.opacity = "1";
        svgEl.style.transform = "";
        setTimeout(function () { location.reload(); }, 260);
      } else {
        dot.classList.add("back");
        dot.style.transform = "translateY(-52px)";
        dot.style.opacity = "0";
      }
      dist = 0;
    }
    function atTop() { var se = document.scrollingElement || document.documentElement; return (se.scrollTop || window.pageYOffset || 0) <= 0; }
    /* places where a pull belongs to something else */
    function blocked(t) {
      if (busy || !t || t.nodeType !== 1) return true;
      if (t.closest && t.closest("input, textarea, select, [contenteditable=''], [contenteditable='true'], [role=dialog], [aria-modal=true], .forlab-hdl, .ntool, .att-pop, #forlab-theme, #forlab-dialog, #forlab-ban, #forlab-ptr")) return true;
      var sel = window.getSelection && window.getSelection();
      if (sel && !sel.isCollapsed && String(sel).trim()) return true;
      if (window.ForlabSelection && window.ForlabSelection.range()) return true;
      for (var e = t; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
        var oy = getComputedStyle(e).overflowY;
        if ((oy === "auto" || oy === "scroll") && e.scrollHeight > e.clientHeight + 1) return true;
      }
      return false;
    }

    /* a finger */
    var start = null, pulling = false;
    window.addEventListener("touchstart", function (e) {
      start = null; pulling = false;
      if (e.touches.length !== 1 || !atTop() || blocked(e.target)) return;
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true, capture: true });
    window.addEventListener("touchmove", function (e) {
      if (!start || e.touches.length !== 1) return;
      var dx = e.touches[0].clientX - start.x, dy = e.touches[0].clientY - start.y;
      if (!pulling) {
        if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return;
        if (dy <= 0 || Math.abs(dx) > dy || !atTop()) { start = null; return; }
        pulling = true;
      }
      draw(ease(Math.max(0, dy - 8)));
    }, { passive: true, capture: true });
    function end() { if (pulling) release(); start = null; pulling = false; }
    window.addEventListener("touchend", end, { passive: true, capture: true });
    window.addEventListener("touchcancel", function () { if (pulling) { dist = 0; release(); } start = null; pulling = false; }, { passive: true, capture: true });

    /* a touchpad: a two-finger swipe up that starts while the page is already at the top.
       Touchpads send movement in uneven bursts, so the circle glides towards where the swipe has got to, frame by
       frame, instead of jumping. A mouse wheel (whole notches, or lines) is left alone, and so is a swipe that was
       scrolling the page when it reached the top. Once the circle is full, the swipe ends as soon as the fingers
       lift (the touchpad's coasting is not waited for), and the coasting never starts a second pull. */
    var g = null, gT = null, want = 0, shown = 0, raf = 0;
    function glide() {
      raf = 0;
      shown += (want - shown) * 0.38;
      if (Math.abs(want - shown) < 0.5) shown = want;
      draw(shown);
      if (shown !== want) raf = requestAnimationFrame(glide);
    }
    function aim(d) { want = d; if (!raf && !busy) raf = requestAnimationFrame(glide); }
    function wheelEnd() {
      var was = g;
      clearTimeout(gT);
      /* the rest of this swipe (coasting) is ignored until the touchpad has been still for a moment */
      g = { ok: false };
      gT = setTimeout(function () { g = null; }, 220);
      if (!was || !was.ok || !was.n) return;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (want >= NEED) draw(Math.max(shown, NEED));
      dist = want;
      want = shown = 0;
      release();
    }
    function notched(e) { return e.deltaMode !== 0 || (Math.abs(e.deltaY) >= 50 && e.wheelDeltaY && e.wheelDeltaY % 120 === 0); }
    window.addEventListener("wheel", function (e) {
      if (busy || e.ctrlKey) return;
      if (g && !g.ok) { clearTimeout(gT); gT = setTimeout(function () { g = null; }, 220); return; }
      if (!g) {
        if (e.deltaY >= 0 || notched(e) || !atTop() || blocked(e.target)) { g = { ok: false }; gT = setTimeout(function () { g = null; }, 220); return; }
        g = { ok: true, raw: 0, n: 0, last: 0, easing: 0 };
      }
      clearTimeout(gT);
      if (notched(e) || Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.5) { gT = setTimeout(wheelEnd, 140); return; }
      if (!atTop()) { want = 0; wheelEnd(); return; }
      var a = Math.abs(e.deltaY);
      g.raw = Math.max(0, g.raw - e.deltaY);
      g.n++;
      aim(ease(g.raw * 0.9));
      /* full, and the movement is dying away: the fingers have lifted */
      if (want >= NEED) {
        g.easing = a < g.last ? g.easing + 1 : 0;
        if (g.easing >= 3) { g.last = a; wheelEnd(); return; }
      }
      g.last = a;
      gT = setTimeout(wheelEnd, want >= NEED ? 90 : 140);
    }, { passive: true, capture: true });
  })();

  /* AR Hints (ar-hints.js): Arabic meanings above English terms, switched on by the reader. Not on the admin page. */
  if (!isAppShell && root.getAttribute("data-page") !== "admin" && window.FORLAB_AR_HINTS !== false) {
    (function () {
      var s = document.createElement("script");
      s.src = "/ar-hints.js?v=7"; /* raise the number when ar-hints.js or dictionary.js changes, so browsers load the new copy */
      s.defer = true;
      (document.head || root).appendChild(s);
    })();
  }

  /* offline: a service worker shows one "you're offline" screen instead of an old saved copy of the site */
  if ("serviceWorker" in navigator && window.isSecureContext && window.FORLAB_SW !== false) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () { /* not available here */ }); });
  }
})();
