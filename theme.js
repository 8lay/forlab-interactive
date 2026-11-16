/* Forlab appearance settings.
   One copy of this file is served by each Forlab site (forlab.me and interactive.forlab.me); keep the copies identical.
   The choice is stored in a cookie on .forlab.me so that every Forlab page, on either site, shows the same theme.
   Load it in <head> without defer so the theme is applied before the page paints. */
(function () {
  "use strict";
  var NAME = "forlab_theme";
  var root = document.documentElement;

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
  var ACCENTS = [["Blue", "#2878f0"], ["Violet", "#7a5cf0"], ["Teal", "#0f9d8a"], ["Green", "#2e9d4f"], ["Orange", "#e07a1f"], ["Rose", "#e0457b"]];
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

  function apply(p) {
    var name = resolve(p), t = THEMES[name], v = {};
    root.style.fontSize = SIZES[p.size];
    if (p.size === "normal") root.removeAttribute("data-size"); else root.setAttribute("data-size", p.size);

    if (!t) {
      /* original design: leave every page as it was built; only a chosen accent is carried over */
      root.removeAttribute("data-themed");
      root.style.removeProperty("color-scheme");
      if (p.accent) {
        v["--blue"] = v["--accent"] = p.accent;
        v["--accent-ink"] = p.accent;
        v["--on-accent"] = onColor(p.accent);
      }
      setVars(v);
      return;
    }

    var S = t.dark ? DARK : LIGHT;
    var accent = p.accent || t.accent;
    var accentText = readable(accent, t.bg, 4.5);
    var accentSoft = mix(t.surface, accent, t.dark ? 0.22 : 0.12);
    var hover = mix(t.surface, t.text, 0.04);
    var shadow = t.dark ? "0 1px 2px rgba(0,0,0,.4), 0 8px 24px rgba(0,0,0,.35)" : "0 1px 2px rgba(27,36,48,.05), 0 6px 18px rgba(27,36,48,.05)";

    /* shared tokens, used by the page-specific rules below and by this panel */
    v["--t-bg"] = t.bg; v["--t-surface"] = t.surface; v["--t-sunk"] = t.sunk; v["--t-text"] = t.text; v["--t-muted"] = t.muted;
    v["--t-line"] = t.line; v["--t-panel"] = t.panel; v["--t-accent"] = accent; v["--t-accent-text"] = accentText; v["--t-on-accent"] = onColor(accent);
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
  }

  /* Rules for the pages that were built with fixed colours. They only apply while a theme other than "Original" is on.
     Each of those pages names itself with data-page on <html>. */
  var FIXES =
    "html[data-size] body{font-size:1rem}" +
    "html[data-themed][data-page] body{background:var(--t-bg);color:var(--t-text)}" +
    "html[data-themed][data-page] .loader{background:var(--t-bg)}" +
    "html[data-themed][data-page] .loader-track{background:var(--t-line)}" +
    /* home */
    "html[data-themed][data-page=home] .nav{background:var(--t-bar)}" +
    "html[data-themed][data-page=home] .pill{background:var(--t-accent);color:var(--t-on-accent);border-color:transparent;box-shadow:none}" +
    "html[data-themed][data-page=home] .pill.light{background:var(--t-surface);color:var(--t-text);border-color:var(--t-line)}" +
    "html[data-themed][data-page=home] .orbit-card{background:var(--t-surface);border-color:var(--t-line)}" +
    "html[data-themed][data-page=home] .feature-icon{color:#122033}" +
    "html[data-themed][data-page=home] .path{background:var(--t-panel);color:#fff}" +
    "html[data-themed][data-page=home] .path::after{background:var(--t-accent)}" +
    "html[data-themed][data-page=home] .contact-form input,html[data-themed][data-page=home] .contact-form textarea{background:var(--t-sunk);color:var(--t-text)}" +
    /* subjects and the older lecture list */
    "html[data-themed][data-page=subjects] .subject:not(.active),html[data-themed][data-page=subjects] .lecture{background:var(--t-surface)}" +
    "html[data-themed][data-page=subjects] .subject.active{background:var(--t-accent);color:var(--t-on-accent)}" +
    "html[data-themed][data-page=subjects] .subject.active p{color:inherit;opacity:.85}" +
    "html[data-themed][data-page=subjects] .note{background:var(--t-ok-soft);color:var(--t-ok)}" +
    /* the older single lecture page */
    "html[data-themed][data-page=lesson] .lesson{background:var(--t-surface)}" +
    "html[data-themed][data-page=lesson] .options button{background:var(--t-surface);color:var(--t-text);border-color:var(--t-line)}" +
    "html[data-themed][data-page=lesson] .options button.correct{background:var(--t-ok-soft);border-color:var(--t-ok)}" +
    "html[data-themed][data-page=lesson] .options button.wrong{background:var(--t-bad-soft);border-color:var(--t-bad)}" +
    "html[data-themed][data-page=lesson] .word{background:#fff;color:#122033}" +
    "html[data-themed][data-page=lesson] .next{background:var(--t-accent);color:var(--t-on-accent)}" +
    /* messages dashboard */
    "html[data-themed][data-page=messages]{--surface:var(--t-surface);--accent:var(--t-accent)}" +
    "html[data-themed][data-page=messages] .panel,html[data-themed][data-page=messages] .message{backdrop-filter:none;-webkit-backdrop-filter:none}" +
    "html[data-themed][data-page=messages] input:not([type=checkbox]){background:var(--t-sunk);color:var(--t-text)}" +
    "html[data-themed][data-page=messages] button{background:var(--t-accent);color:var(--t-on-accent)}" +
    "html[data-themed][data-page=messages] .delete-button{background:var(--t-bad-soft);color:var(--t-bad)}" +
    "html[data-themed][data-page=messages] .cancel-button{background:var(--t-sunk);color:var(--t-text)}";

  var pref = read();
  apply(pref);
  var fix = document.createElement("style");
  fix.id = "forlab-theme-fixes";
  fix.textContent = FIXES;
  (document.head || root).appendChild(fix);

  /* ---------------------------------------------------------------- settings panel */
  var ui = null;
  function update(change) {
    Object.keys(change).forEach(function (k) { pref[k] = change[k]; });
    pref = clean(pref);
    write(pref);
    apply(pref);
    if (ui) ui.sync();
  }

  function mount() {
    if (ui || !document.body || !document.body.attachShadow) return;
    var host = document.createElement("div");
    host.id = "forlab-theme";
    document.body.appendChild(host);
    var sh = host.attachShadow({ mode: "open" });

    var themeNames = ["original", "system"].concat(Object.keys(THEMES));
    function chip(name) {
      if (name === "original") return "<span class='sw og'></span>";
      if (name === "system") return "<span class='sw' style='background:linear-gradient(90deg,#f7f8fa 50%,#12151c 50%)'></span>";
      var t = THEMES[name];
      return "<span class='sw' style='background:" + t.bg + ";border-color:" + t.strong + "'><i style='background:" + t.accent + "'></i></span>";
    }
    var label = { original: "Original", system: "System" };

    sh.innerHTML =
      "<style>" +
      ":host{all:initial}" +
      "*{box-sizing:border-box;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
      ".fab{position:fixed;right:18px;bottom:18px;z-index:2147483000;width:44px;height:44px;border-radius:50%;border:1px solid var(--t-line,rgba(18,32,51,.16));background:var(--t-surface,#fff);color:var(--t-text,#122033);display:grid;place-items:center;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.18);transition:transform .2s}" +
      ".fab:hover{transform:translateY(-2px)}.fab:focus-visible,.x:focus-visible,.opt:focus-visible,.dot:focus-visible,.reset:focus-visible{outline:2px solid var(--t-accent,#2878f0);outline-offset:2px}" +
      ".fab svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}" +
      ".panel{position:fixed;right:18px;bottom:72px;z-index:2147483000;width:min(300px,calc(100vw - 36px));max-height:calc(100vh - 96px);overflow:auto;padding:16px;border-radius:14px;border:1px solid var(--t-line,rgba(18,32,51,.14));background:var(--t-surface,#fff);color:var(--t-text,#122033);box-shadow:0 18px 50px rgba(0,0,0,.24);font-size:14px;line-height:1.45}" +
      ".panel[hidden]{display:none}" +
      ".head{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.head b{font-size:15px}" +
      ".x{border:0;background:none;color:inherit;font-size:20px;line-height:1;cursor:pointer;padding:2px 6px;border-radius:6px}" +
      "h3{margin:14px 0 7px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--t-muted,#64748b);font-weight:700}" +
      ".grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}" +
      ".opt{display:grid;justify-items:center;gap:5px;padding:8px 4px;border:1px solid var(--t-line,rgba(18,32,51,.14));border-radius:10px;background:none;color:inherit;font-size:12px;font-weight:600;cursor:pointer}" +
      ".opt[aria-checked=true]{border-color:var(--t-accent,#2878f0);box-shadow:0 0 0 1px var(--t-accent,#2878f0)}" +
      ".sw{position:relative;width:34px;height:22px;border-radius:6px;border:1px solid rgba(128,128,128,.4);overflow:hidden}" +
      ".sw i{position:absolute;right:4px;bottom:4px;width:9px;height:9px;border-radius:50%}" +
      ".sw.og{background:linear-gradient(135deg,#f7f9fc 0 50%,#090d1a 50% 100%)}" +
      ".dots{display:flex;flex-wrap:wrap;gap:8px;align-items:center}" +
      ".dot{width:26px;height:26px;border-radius:50%;border:2px solid transparent;cursor:pointer;padding:0;background-clip:padding-box}" +
      ".dot[aria-checked=true]{border-color:var(--t-text,#122033);box-shadow:0 0 0 2px var(--t-surface,#fff) inset}" +
      ".dot.auto{background:none;border:1px dashed var(--t-muted,#64748b);font-size:10px;font-weight:700;color:inherit;width:auto;padding:0 9px;border-radius:13px}" +
      ".dot.auto[aria-checked=true]{border-style:solid;box-shadow:none}" +
      ".custom{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--t-muted,#64748b)}" +
      ".custom input{width:28px;height:28px;padding:0;border:0;background:none;cursor:pointer}" +
      ".sizes{grid-template-columns:repeat(3,1fr)}.sizes .opt{padding:7px 4px}" +
      ".foot{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;font-size:12px;color:var(--t-muted,#64748b)}" +
      ".reset{border:0;background:none;color:inherit;text-decoration:underline;cursor:pointer;font-size:12px;padding:0;white-space:nowrap}" +
      "@media(prefers-reduced-motion:reduce){.fab{transition:none}}" +
      "@media print{.fab,.panel{display:none}}" +
      "</style>" +
      "<button class='fab' type='button' aria-haspopup='dialog' aria-expanded='false' aria-label='Appearance settings' title='Appearance'>" +
        "<svg viewBox='0 0 24 24' aria-hidden='true'><circle cx='12' cy='12' r='8.5'/><path d='M12 3.5v17M12 7.5a4.5 4.5 0 0 1 0 9' /><path d='M12 3.5a8.5 8.5 0 0 1 0 17z' fill='currentColor' stroke='none'/></svg></button>" +
      "<div class='panel' role='dialog' aria-label='Appearance' hidden>" +
        "<div class='head'><b>Appearance</b><button class='x' type='button' aria-label='Close'>×</button></div>" +
        "<h3 id='ft-t'>Theme</h3><div class='grid' role='radiogroup' aria-labelledby='ft-t'>" +
          themeNames.map(function (n) { return "<button class='opt' type='button' role='radio' data-theme='" + n + "'>" + chip(n) + (label[n] || THEMES[n].label) + "</button>"; }).join("") + "</div>" +
        "<h3 id='ft-a'>Accent colour</h3><div class='dots' role='radiogroup' aria-labelledby='ft-a'>" +
          "<button class='dot auto' type='button' role='radio' data-accent=''>Auto</button>" +
          ACCENTS.map(function (a) { return "<button class='dot' type='button' role='radio' data-accent='" + a[1] + "' aria-label='" + a[0] + "' title='" + a[0] + "' style='background-color:" + a[1] + "'></button>"; }).join("") +
          "<label class='custom'><input type='color' aria-label='Custom accent colour'>Custom</label></div>" +
        "<h3 id='ft-s'>Text size</h3><div class='grid sizes' role='radiogroup' aria-labelledby='ft-s'>" +
          "<button class='opt' type='button' role='radio' data-size='small'>Small</button><button class='opt' type='button' role='radio' data-size='normal'>Default</button><button class='opt' type='button' role='radio' data-size='large'>Large</button></div>" +
        "<div class='foot'><span>Applies to every Forlab page in this browser.</span><button class='reset' type='button'>Reset</button></div>" +
      "</div>";

    var fab = sh.querySelector(".fab"), panel = sh.querySelector(".panel"), color = sh.querySelector("input[type=color]");
    function open(on) {
      panel.hidden = !on;
      fab.setAttribute("aria-expanded", on ? "true" : "false");
      if (on) (sh.querySelector(".opt[aria-checked=true]") || panel.querySelector("button")).focus();
    }
    fab.addEventListener("click", function () { open(panel.hidden); });
    sh.querySelector(".x").addEventListener("click", function () { open(false); fab.focus(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { open(false); fab.focus(); } });
    document.addEventListener("click", function (e) { if (!panel.hidden && e.target !== host) open(false); });
    panel.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("button") : null;
      if (!b) return;
      if (b.dataset.theme != null) update({ theme: b.dataset.theme });
      else if (b.dataset.accent != null) update({ accent: b.dataset.accent });
      else if (b.dataset.size != null) update({ size: b.dataset.size });
      else if (b.classList.contains("reset")) update({ theme: DEFAULTS.theme, accent: DEFAULTS.accent, size: DEFAULTS.size });
    });
    color.addEventListener("input", function () { update({ accent: color.value }); });

    ui = {
      sync: function () {
        Array.prototype.forEach.call(sh.querySelectorAll("[data-theme]"), function (b) { b.setAttribute("aria-checked", b.dataset.theme === pref.theme ? "true" : "false"); });
        Array.prototype.forEach.call(sh.querySelectorAll("[data-accent]"), function (b) { b.setAttribute("aria-checked", b.dataset.accent === pref.accent ? "true" : "false"); });
        Array.prototype.forEach.call(sh.querySelectorAll("[data-size]"), function (b) { b.setAttribute("aria-checked", b.dataset.size === pref.size ? "true" : "false"); });
        var t = THEMES[resolve(pref)];
        color.value = pref.accent || (t ? t.accent : "#2878f0");
      }
    };
    ui.sync();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();

  /* follow the system setting, and other tabs */
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var onMq = function () { if (pref.theme === "system") apply(pref); };
    if (mq.addEventListener) mq.addEventListener("change", onMq); else if (mq.addListener) mq.addListener(onMq);
  }
  window.addEventListener("storage", function (e) { if (e.key === NAME) { pref = read(); apply(pref); if (ui) ui.sync(); } });
  window.addEventListener("pageshow", function (e) { if (e.persisted) { pref = read(); apply(pref); if (ui) ui.sync(); } });

  window.ForlabTheme = { get: function () { return clean(pref); }, set: update };
})();
