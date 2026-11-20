/* Forlab lecture engine.
   A lecture page carries only its public details (window.LECTURE_META: code, week, title). The lecture itself is
   fetched from the Forlab API, which gives it only to signed-in readers, and then rendered here.
   Inline study notes are written in content as [[visible text::note text]].
   This file is built: the code lives in assets/lecture/*.js (one part per feature). Edit a part, then run
   node tools/build-lecture.mjs from the repository root. */
(function main() {
  "use strict";
  var L = window.LECTURE || window.LECTURE_META;
  var app = document.getElementById("app");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var KEY = "forlab:efc:" + L.code;

  /* ------------------------------------------------------------------ who may read
     Lectures are for signed-in users; everyone else sees a sign-in card. ?trace opens the owner's tool for
     tracing a leaked screenshot, behind the admin sign-in. FORLAB_GATE=false (local tests only) skips the gate. */
  var ACC = window.ForlabAccount;
  var API_BASE = (window.FORLAB_API || "https://forlab-api-8lay-ecb3cmfpd7gxbmba.italynorth-01.azurewebsites.net").replace(/\/$/, "");
  var TRACE = /[?&]trace(=|&|$)/.test(location.search);
  var OPEN = window.FORLAB_GATE === false && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var traceData = TRACE ? readTrace() : null;
  var reader = ACC && ACC.user ? ACC.user() : null;
  if (TRACE ? !traceData : !(OPEN || reader)) { if (TRACE) traceGate(); else gate(); return; }
  /* signed in: fetch the lecture, then start again with it */
  if (!window.LECTURE) {
    gateShell("<h1>" + L.title + "</h1><p class='gate-wait'>Opening the lecture…</p>");
    fetchSource(L.code).then(function (src) {
      new Function("window", src)(window);
      if (!window.LECTURE) throw new Error("The lecture file is damaged.");
      main();
    }).catch(function (err) {
      if (err && err.status === 401 && !TRACE) { gate(); return; }
      gateShell("<h1>" + L.title + "</h1><p>" + (err && err.status === 403 ? "Access from your network is blocked." : "This lecture could not be loaded. Check your connection and try again.") + "</p>" +
        "<div class='gate-row'><button class='btn' type='button' id='gateRetry'>Try again</button><a class='btn ghost' href='../'>All lectures</a></div>");
      var again = document.getElementById("gateRetry");
      if (again) again.addEventListener("click", function () { location.reload(); });
    });
    return;
  }
  if (!TRACE && !OPEN) {
    /* signing out, or in as someone else, reloads the page */
    window.addEventListener("forlab:account", function () { if (ACC.user() !== reader) location.reload(); });
  }

  /* a lecture's source, from the API (or, in local tests only, from FORLAB_LECTURES_FROM) */
  function fetchSource(code) {
    var local = window.FORLAB_LECTURES_FROM && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? window.FORLAB_LECTURES_FROM : null;
    if (local) return fetch(local + code).then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.text(); });
    var path = "/api/lectures/1904102/" + encodeURIComponent(code);
    var fail = function (status, json) { var e = new Error((json && json.error) || "Could not load the lecture"); e.status = status; throw e; };
    if (TRACE && traceData) {
      return fetch(API_BASE + path, { headers: { Authorization: "Bearer " + traceData.token } })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.source) fail(r.status, j); return j.source; }); });
    }
    if (!ACC || !ACC.call) return Promise.reject(new Error("No account script"));
    return ACC.call("GET", path).then(function (r) { if (!r.ok || !r.json.source) fail(r.status, r.json); return r.json.source; });
  }

  function gateShell(inner) {
    document.title = "Lecture " + L.code + ": " + L.short + " — Forlab";
    app.innerHTML = "<header class='bar'><div class='bar-in'><a class='logo' href='https://forlab.me'>For<i>Lab</i>.</a>" +
      "<nav class='crumb' aria-label='Breadcrumb'><a class='hide-s' href='../'>English for Computing</a><span class='sep hide-s'>/</span><b>Lecture " + L.code + "</b></nav>" +
      "<a class='bar-btn hide-s' href='../'>All lectures</a></div></header>" +
      "<main class='gate'><div class='gate-card'><div class='gate-ic' aria-hidden='true'><svg class='i' viewBox='0 0 24 24'><rect x='5' y='10.5' width='14' height='9.5' rx='2'/><path d='M8 10.5V8a4 4 0 0 1 8 0v2.5'/></svg></div>" +
      "<p class='gate-k'>English for Computing · Week " + L.week + " · Lecture " + L.code + "</p>" + inner + "</div></main>";
  }
  function gate() {
    gateShell("<h1>" + L.title + "</h1><p>Lectures are open to Forlab accounts. Sign in, or create a free account in a few seconds; your progress, notes and quiz scores are saved to it.</p>" +
      "<div class='gate-row'><button class='btn' type='button' id='gateIn'>Sign in or create an account</button><a class='btn ghost' href='../'>All lectures</a></div>");
    document.getElementById("gateIn").addEventListener("click", function () { if (window.ForlabUI) window.ForlabUI.signIn("Sign in to read Lecture " + L.code + "."); });
    window.addEventListener("forlab:account", function () { if (ACC && ACC.user()) location.reload(); });
  }

  /* ------------------------------------------------------------------ the owner's trace tool: sign-in */
  var TRACE_KEY = "forlab_trace";
  function readTrace() {
    try {
      var t = JSON.parse(sessionStorage.getItem(TRACE_KEY) || "null");
      return t && typeof t.token === "string" && Array.isArray(t.users) && t.exp > Date.now() ? t : null;
    } catch (e) { return null; }
  }
  function traceGate() {
    /* opened from the admin page: the admin token arrives in the address fragment, which never reaches a server */
    var handed = location.hash.match(/^#t=([^&]+)/);
    if (handed) {
      var token = decodeURIComponent(handed[1]);
      history.replaceState(null, "", location.pathname + location.search);
      gateShell("<h1>Trace a screenshot</h1><p>Opening the trace tool…</p>");
      fetch(API_BASE + "/api/admin/marks", { headers: { Authorization: "Bearer " + token } })
        .then(function (r) { return r.json().then(function (m) { if (!r.ok) throw new Error(m.error || "Could not load accounts"); return m; }); })
        .then(function (m) { sessionStorage.setItem(TRACE_KEY, JSON.stringify({ token: token, users: m.users || [], exp: Date.now() + 7 * 3600 * 1000 })); location.reload(); })
        .catch(function () { traceForm(); });
      return;
    }
    traceForm();
  }
  function traceForm() {
    gateShell("<h1>Trace a screenshot</h1><p>Owner only. Sign in with the admin account used for the messages dashboard.</p>" +
      "<form class='gate-form' id='traceForm'><label>Username<input name='username' autocomplete='username' required></label>" +
      "<label>Password<input name='password' type='password' autocomplete='current-password' required></label>" +
      "<p class='gate-err' role='alert' hidden></p><div class='gate-row'><button class='btn' type='submit'>Open the trace tool</button></div></form>");
    var form = document.getElementById("traceForm"), err = form.querySelector(".gate-err");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      err.hidden = true;
      var btn = form.querySelector("button"); btn.disabled = true;
      var fail = function (msg) { err.textContent = msg; err.hidden = false; btn.disabled = false; };
      fetch(API_BASE + "/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: form.username.value, password: form.password.value }) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "Could not sign in"); return j; }); })
        .then(function (j) {
          return fetch(API_BASE + "/api/admin/marks", { headers: { Authorization: "Bearer " + j.token } })
            .then(function (r) { return r.json().then(function (m) { if (!r.ok) throw new Error(m.error || "Could not load accounts"); return { token: j.token, users: m.users || [], exp: Date.now() + Math.max(60, (+j.expiresIn || 3600) - 60) * 1000 }; }); });
        })
        .then(function (t) { sessionStorage.setItem(TRACE_KEY, JSON.stringify(t)); location.reload(); })
        .catch(function (x) { fail(x && x.message ? x.message : "Could not reach the server"); });
    });
  }

  /* ------------------------------------------------------------------ hidden marks
     In every paragraph and list item with enough words, one ordinary space between two words is replaced by a
     slightly wider space (U+2004). Which space depends on a per-user seed from the server, so a screenshot, a
     photo or copied text shows whose account it came from. The words themselves never change. Positions are
     counted on the element's whole text, so notes, Find highlights and study-note spans do not move them. */
  var WIDE = "\u2004", MIN_GAPS = 6;
  function markTargets() {
    return Array.prototype.filter.call(app.querySelectorAll(".scene p, .scene li"), function (e) { return !(e.tagName === "LI" && e.querySelector("p")); });
  }
  function gapsOf(e) {
    var w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, null), n, nodes = [], full = "";
    while ((n = w.nextNode())) { nodes.push({ n: n, at: full.length }); full += n.nodeValue; }
    var list = [];
    for (var i = 1; i < full.length - 1; i++) {
      var c = full.charAt(i);
      if ((c === " " || c === WIDE) && /\S/.test(full.charAt(i - 1)) && /\S/.test(full.charAt(i + 1))) list.push(i);
    }
    return { nodes: nodes, list: list, full: full };
  }
  function nodeAt(g, pos) {
    for (var k = g.nodes.length - 1; k >= 0; k--) if (g.nodes[k].at <= pos && pos < g.nodes[k].at + g.nodes[k].n.nodeValue.length) return { n: g.nodes[k].n, o: pos - g.nodes[k].at };
    return null;
  }
  function setChar(g, pos, ch) {
    var t = nodeAt(g, pos);
    if (t && t.n.nodeValue.charAt(t.o) !== ch) t.n.nodeValue = t.n.nodeValue.slice(0, t.o) + ch + t.n.nodeValue.slice(t.o + 1);
  }
  function fnv(str) { var x = 2166136261; for (var i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  function gapIndex(seed, idx, count) { return fnv(seed + "|" + L.code + "|" + idx) % count; }
  /* seed null: plain spaces everywhere; otherwise one wide space per element, at that seed's place */
  function setMarks(seed) {
    var out = [];
    markTargets().forEach(function (e, idx) {
      var g = gapsOf(e);
      if (g.list.length < MIN_GAPS) return;
      var pick = seed ? g.list[gapIndex(seed, idx, g.list.length)] : -1;
      g.list.forEach(function (pos) { setChar(g, pos, pos === pick ? WIDE : " "); });
      if (pick !== -1) out.push({ e: e, g: g, pos: pick });
    });
    return out;
  }

  /* ------------------------------------------------------------------ storage */
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: page still works */ } }
  };
  /* One progress record per lecture, kept in localStorage and, for a signed-in user, in their account:
       items    { id: { v, at } }: one entry per thing the reader did, with the time it happened
                  "s:<n>"  required section n marked as read (v 1) or unmarked by hand (v 0); "o:<n>" the same for an optional section
                  "p:<id>" a practice item answered correctly (v 1) or not (v 0)
                  "q"      the final quiz, v = { best, last, attempts, total }
       resetAt  time of the last reset; items older than this no longer count
       last     index of the section the reader was in most recently
       at       time of the last change
     A time on every item lets the copies on two devices be merged item by item (see theme.js).
     req and pTotal are totals for the lecture list, which cannot load a lecture to count them. */
  var PASS = 0.8;
  var REQUIRED = L.scenes.map(function (s, i) { return i; }).filter(function (i) { return !L.scenes[i].extra; });
  var practiceTotal = 0, CTX = "";
  function blank() { return { items: {}, resetAt: 0, last: 0 }; }
  function sectionKey(i) { return (L.scenes[i] && L.scenes[i].extra ? "o:" : "s:") + i; }
  function load() {
    var s = store.get(KEY + ":state", null);
    if (!s || typeof s !== "object") return blank();
    if (!s.items) {
      /* a record written before items carried their own time */
      var t = +s.at || 1, items = {};
      (s.seen || []).forEach(function (i) { if (L.scenes[i]) items[sectionKey(i)] = { v: 1, at: t }; });
      Object.keys(s.practice || {}).forEach(function (id) { items["p:" + id] = { v: s.practice[id] ? 1 : 0, at: t }; });
      if (s.quiz) items.q = { v: s.quiz, at: t };
      s = { items: items, resetAt: 0, last: +s.last || 0, at: +s.at || 0 };
    }
    if (!s.resetAt) s.resetAt = 0;
    return s;
  }
  var state = load();
  function stamp() { return Math.max(Date.now(), (+state.resetAt || 0) + 1); }
  function isSeen(i) { var it = state.items[sectionKey(i)]; return !!it && it.v === 1; }
  /* a score from an older version of the quiz does not count */
  /* The final quiz is drawn from a bank: QUIZ_SIZE questions per attempt out of L.quiz (see drawQuiz). */
  var QUIZ_SIZE = L.quiz ? Math.min(L.quizSize || L.quiz.length, L.quiz.length) : 0;
  function quizRecord() { var it = state.items.q, q = it && it.v; return q && q.total === QUIZ_SIZE ? q : null; }
  function stats() {
    var reqSeen = REQUIRED.filter(isSeen).length, pDone = 0, pOk = 0;
    Object.keys(state.items).forEach(function (k) { if (k.indexOf("p:") === 0) { pDone++; if (state.items[k].v === 1) pOk++; } });
    var q = quizRecord(), passed = !!q && q.best / q.total >= PASS;
    return { req: REQUIRED.length, reqSeen: reqSeen, pTotal: practiceTotal, pDone: pDone, pOk: pOk, passed: passed, done: reqSeen === REQUIRED.length && passed };
  }
  var onProgress = function () {};
  function save() {
    var st = stats();
    state.req = st.req; state.pTotal = st.pTotal; state.at = Date.now();
    store.set(KEY + ":state", state);
    var last = { code: L.code, section: state.last, at: state.at };
    store.set("forlab:efc:last", last);
    /* a signed-in user's progress is also saved to their account (theme.js) */
    var account = window.ForlabAccount;
    if (account) { account.saveProgress("efc", L.code, state); account.saveProgress("efc", "last", last); }
    onProgress(st);
  }
  function record(id, ok) { state.items["p:" + id] = { v: ok ? 1 : 0, at: stamp() }; save(); }

  /* ------------------------------------------------------------------ icons */
  var P = {
    book: '<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2z"/><path d="M9 8h6M9 12h6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 19h18"/>',
    code: '<path d="M9 8l-4 4 4 4M15 8l4 4-4 4"/>',
    window: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 9.5h17"/>',
    doc: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4M10 12h5M10 16h5"/>',
    cap: '<path d="M3 9.5l9-4.5 9 4.5-9 4.5z"/><path d="M7 12v4.5c2.8 2 7.2 2 10 0V12"/>',
    chat: '<path d="M5 5.5h14v10h-8l-4 3.5v-3.5H5z"/>',
    case: '<rect x="3.5" y="8" width="17" height="11" rx="2"/><path d="M9 8V5.5h6V8"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    cut: '<circle cx="7" cy="7" r="2.5"/><circle cx="7" cy="17" r="2.5"/><path d="M9 8.5L20 17M9 15.5L20 7"/>',
    repeat: '<path d="M5 11V9a3 3 0 0 1 3-3h10M15 3l3 3-3 3M19 13v2a3 3 0 0 1-3 3H6M9 21l-3-3 3-3"/>',
    question: '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.5-1.1 1-1.1 1.8M12 16.6v.1"/>',
    user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.5 3.5-5 7-5s6.2 1.5 7 5"/>',
    users: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.6-3 2.6-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/><circle cx="17" cy="9" r="2.3"/><path d="M16.5 14.5c2.3.1 3.6 1.4 4 4"/>',
    home: '<path d="M4 11l8-6.5 8 6.5M6.5 9.5v10h11v-10"/>',
    exit: '<path d="M10 4.5H5.5v15H10M14 8l4 4-4 4M9.5 12H18"/>',
    bulb: '<path d="M12 3.5a5.5 5.5 0 0 0-3.4 9.8c.6.5.9 1.2.9 2v.7h5v-.7c0-.8.3-1.5.9-2A5.5 5.5 0 0 0 12 3.5zM9.8 19.5h4.4"/>',
    warn: '<path d="M12 4.5l8.5 14.5h-17z"/><path d="M12 10v4M12 16.4v.1"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/>',
    pencil: '<path d="M4.5 19.5l1-4L16 5l3 3L8.5 18.5zM14 7l3 3"/>',
    list: '<path d="M9 7h10M9 12h10M9 17h10M5 7h.1M5 12h.1M5 17h.1"/>',
    tag: '<path d="M4 4.5h7.5l8 8-7 7-8-8z"/><circle cx="8" cy="8.5" r="1.2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5V6M12 18v2.5M3.5 12H6M18 12h2.5M6 6l1.8 1.8M16.2 16.2L18 18M6 18l1.8-1.8M16.2 7.8L18 6"/>',
    pin: '<path d="M12 21s6-5.6 6-10.5a6 6 0 0 0-12 0C6 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2"/>',
    star: '<path d="M12 4l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.8 5.4-.7z"/>',
    shield: '<path d="M12 3.5l7 2.5v5.5c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6z"/>',
    headset: '<path d="M5 14v-2a7 7 0 0 1 14 0v2"/><rect x="3.5" y="13" width="3.5" height="5.5" rx="1.2"/><rect x="17" y="13" width="3.5" height="5.5" rx="1.2"/>',
    db: '<ellipse cx="12" cy="6.5" rx="7" ry="2.8"/><path d="M5 6.5v11c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-11M5 12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17"/>',
    net: '<rect x="9.5" y="3.5" width="5" height="4.5" rx="1"/><rect x="3.5" y="16" width="5" height="4.5" rx="1"/><rect x="15.5" y="16" width="5" height="4.5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>',
    chart: '<path d="M4.5 19.5h15M7.5 16v-4M12 16V7M16.5 16v-6"/>',
    bug: '<ellipse cx="12" cy="13.5" rx="4.5" ry="5.5"/><path d="M9.5 8.5a2.5 2.5 0 0 1 5 0M3.5 13h4M16.5 13h4M5 7.5l3 2.5M19 7.5l-3 2.5M5 19.5l3-2.5M19 19.5l-3-2.5"/>',
    wrench: '<path d="M15 4.5a4.5 4.5 0 0 0-4.3 5.9L4.5 16.6v2.9h2.9l6.2-6.2A4.5 4.5 0 0 0 19.5 9l-3 3-2.5-2.5 3-3A4.5 4.5 0 0 0 15 4.5z"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    chip: '<rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M10 3.5V7M14 3.5V7M10 17v3.5M14 17v3.5M3.5 10H7M3.5 14H7M17 10h3.5M17 14h3.5"/>',
    drive: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 14.5h16M16.5 17h.1"/>',
    plug: '<path d="M9 3.5v5M15 3.5v5M6.5 8.5h11v3a5.5 5.5 0 0 1-11 0zM12 17v3.5"/>',
    printer: '<path d="M7 9V4.5h10V9"/><rect x="4" y="9" width="16" height="7.5" rx="1.5"/><path d="M7 14h10v5.5H7z"/>',
    keyboard: '<rect x="3" y="6.5" width="18" height="11" rx="2"/><path d="M7 10.5h.1M11 10.5h.1M15 10.5h.1M8 14h8"/>',
    monitor: '<rect x="3.5" y="4.5" width="17" height="11.5" rx="1.5"/><path d="M9 20h6M12 16v4"/>',
    sound: '<path d="M4.5 10v4h3l4.5 3.5v-11L7.5 10zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    ruler: '<rect x="3" y="8.5" width="18" height="7" rx="1"/><path d="M7 8.5v3M11 8.5v3M15 8.5v3"/>',
    compare: '<path d="M12 4v16M5 20h14M5 8h14M5 8l-2 6h4zM19 8l-2 6h4z"/>',
    trophy: '<path d="M8 4.5h8v5a4 4 0 0 1-8 0zM8 6H5c0 2.5 1.2 4 3 4.5M16 6h3c0 2.5-1.2 4-3 4.5M12 13.5V17M8.5 20h7"/>',
    phone: '<rect x="7.5" y="3.5" width="9" height="17" rx="2"/><path d="M11 17.5h2"/>',
    folder: '<path d="M3.5 6.5h6l2 2.5h9v10.5h-17z"/>',
    play: '<path d="M8 5.5l10 6.5-10 6.5z"/>',
    layers: '<path d="M12 4l8.5 4.5L12 13 3.5 8.5zM3.5 12.5L12 17l8.5-4.5"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M15.5 15.5l4.5 4.5"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    save: '<path d="M5 4.5h11l3.5 3.5v11.5H5z"/><path d="M8 4.5V9h7V4.5M8 19.5v-6h8v6"/>',
    block: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
    wifi: '<path d="M4 9.5a12 12 0 0 1 16 0M7 13a7.5 7.5 0 0 1 10 0M10 16.5a3 3 0 0 1 4 0M12 19.5v.1"/>',
    formula: '<path d="M9.5 3.5h5M10 3.5v6L5 18.5a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2L14 9.5v-6M7.5 15h9"/>',
    bolt: '<path d="M13 3.5L5.5 13.5H12l-1 7 7.5-10H12z"/>',
    hash: '<path d="M9 4.5L7.5 19.5M16.5 4.5L15 19.5M4.5 9.5h15M4 14.5h15"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    plus: '<path d="M12 5.5v13M5.5 12h13"/>',
    up: '<path d="M6 14.5l6-6 6 6"/>',
    down: '<path d="M6 9.5l6 6 6-6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  var EMOJI = {
    "📚": "book", "✅": "check", "💻": "laptop", "⌨": "keyboard", "🪟": "window", "📖": "doc", "🎓": "cap", "💬": "chat", "💼": "case",
    "👉": "arrow", "✂": "cut", "🔁": "repeat", "❓": "question", "🧑‍💻": "code", "🙂": "user", "🚪": "exit", "🏠": "home",
    "🔒": "lock", "💾": "save", "🔄": "repeat", "⛔": "block", "📡": "wifi", "⚙": "gear", "🖥": "monitor", "🧩": "grid", "🔗": "link",
    "🗣": "sound", "🎧": "headset", "🗄": "db", "🛡": "shield", "📊": "chart", "🐞": "bug", "🖧": "net", "🌐": "globe", "🛠": "wrench",
    "🤝": "users", "🌟": "star", "🙋": "user", "🔍": "search", "👋": "chat", "☑": "check", "🧠": "bulb", "⚡": "bolt", "🔌": "plug",
    "🖨": "printer", "✍": "pencil", "🏷": "tag", "📍": "pin", "✨": "star", "🧪": "formula", "💡": "bulb", "⚠": "warn", "ℹ": "info",
    "📝": "list", "⏱": "clock", "📏": "ruler", "⚖": "compare", "🏆": "trophy", "🔊": "sound", "🔧": "wrench", "📁": "folder",
    "▶": "play", "📱": "phone", "🔢": "hash", "🔤": "Aa", "🔠": "Aa", "★": "star", "✓": "check"
  };
  function svg(name) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + (P[name] || P.info) + "</svg>"; }
  function ico(x) {
    if (x == null || x === "") return "";
    var k = String(x).replace(/️/g, "");
    if (P[k]) return svg(k);
    var m = EMOJI[k];
    if (m) return P[m] ? svg(m) : m;
    return k;
  }

  /* ------------------------------------------------------------------ helpers */
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function notes(html) {
    if (typeof html !== "string" || html.indexOf("[[") === -1) return html;
    return html.replace(/\[\[([\s\S]+?)::([\s\S]+?)\]\]/g, function (_, text, note) {
      return '<span class="mn" tabindex="0" role="button" aria-label="' + esc(text.replace(/<[^>]+>/g, "")) + ' (study note)" data-note="' + esc(note) + '">' + text + "</span>";
    });
  }
  function h(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = notes(html);
    return e;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]);
    return parent;
  }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  function stagger(nodes, step, base) {
    each(nodes, function (n, i) {
      n.classList.add("rv");
      n.style.setProperty("--d", Math.min((base || 0) + i * (step || 60), 600) + "ms");
    });
  }
  function bullets(items) {
    var ul = h("ul", "bullets");
    items.forEach(function (t) { add(ul, h("li", null, t)); });
    return ul;
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function button(cls, html) { var b = h("button", cls, html); b.type = "button"; return b; }

  /* ------------------------------------------------------------------ blocks */
  var B = {};

  B.p = function (b) { return h("p", "lead rv", b.html); };
  B.sub = function (b) { var d = h("div", "rv"); add(d, h("h3", "sub", b.html)); if (b.hint) add(d, h("p", "hint", b.hint)); return d; };
  B.list = function (b) { var ul = bullets(b.items); stagger(ul.children, 50); return ul; };
  B.chips = function (b) {
    var d = h("div", "chips rv");
    b.items.forEach(function (t) { add(d, h("span", "chip", t)); });
    return d;
  };

  B.cards = function (b) {
    var g = h("div", "cards c" + (b.cols || 3));
    b.items.forEach(function (c) {
      var card = h("div", "card" + (c.tone ? " t-" + c.tone : ""));
      var head = h("div", "card-head");
      if (c.icon) add(head, h("div", "ico", ico(c.icon)));
      add(head, h("h3", null, c.title));
      add(card, head);
      if (c.html) add(card, h("p", null, c.html));
      if (c.list) add(card, bullets(c.list));
      if (c.foot) add(card, h("p", null, c.foot));
      add(g, card);
    });
    stagger(g.children, 70);
    return g;
  };

  B.stats = function (b) {
    var g = h("div", "stats" + (b.cols ? " s" + b.cols : ""));
    b.items.forEach(function (s) {
      var d = h("div", "stat");
      var big = h("div", "big", s.big);
      if (s.count) { big.dataset.to = s.count.to; big.dataset.dec = s.count.dec || 0; big.dataset.suffix = s.count.suffix || ""; big.textContent = (0).toFixed(s.count.dec || 0) + (s.count.suffix || ""); }
      add(d, big, h("p", null, s.html), s.src ? h("small", null, s.src) : null);
      add(g, d);
    });
    stagger(g.children, 90);
    return g;
  };

  B.table = function (b) {
    var w = h("div", "table-wrap rv" + (b.plain ? " plain" : ""));
    var t = h("table"), th = h("thead"), tr = h("tr"), tb = h("tbody");
    b.head.forEach(function (c) { add(tr, h("th", null, c)); });
    add(th, tr);
    b.rows.forEach(function (r) {
      var row = h("tr");
      r.forEach(function (c) { add(row, h("td", null, c)); });
      add(tb, row);
    });
    add(t, th, tb); add(w, t);
    return w;
  };

  var CALL = { tip: ["bulb", ""], warn: ["warn", "warn"], info: ["info", "info"], teacher: ["cap", "teacher"], todo: ["list", "todo"], guide: ["pencil", "guide"], plus: ["plus", "plus"] };
  B.callout = function (b) {
    var k = CALL[b.tone || "tip"];
    var d = h("div", "callout rv " + k[1]);
    var body = h("div");
    if (b.title) add(body, h("h4", null, b.title));
    if (b.html) add(body, h("p", null, b.html));
    if (b.steps) { var ol = h("ol"); b.steps.forEach(function (s) { add(ol, h("li", null, s)); }); add(body, ol); }
    if (b.list) add(body, bullets(b.list));
    if (b.foot) add(body, h("p", null, b.foot));
    add(d, h("div", "ico", ico(b.icon || k[0])), body);
    return d;
  };

  B.toasts = function (b) {
    var g = h("div", "toasts");
    b.items.forEach(function (m) {
      var t = h("div", "toast");
      add(t, h("div", "ico", ico(m.icon || "chat")), h("div", null, m.text + (m.note ? "<small>" + m.note + "</small>" : "")));
      add(g, t);
    });
    stagger(g.children, 80);
    return g;
  };

  /* code with a clickable legend: lines are arrays of [text, kind] */
  B.code = function (b) {
    var box = h("div", "codebox");
    var pre = h("pre", "code");
    pre.setAttribute("data-inview", "in");
    b.lines.forEach(function (line, i) {
      var ln = h("span", "ln");
      ln.style.setProperty("--d", i * 130 + "ms");
      line.forEach(function (tok) {
        var s = h("span", tok[1] ? "tk tk-" + tok[1] : "pl");
        s.textContent = tok[0];
        if (tok[1]) s.dataset.k = tok[1];
        add(ln, s);
      });
      add(pre, ln);
    });
    var lg = h("div", "legend");
    function focus(k, btn) {
      var on = btn.classList.contains("on");
      each(lg.children, function (x) { x.classList.remove("on"); x.setAttribute("aria-pressed", "false"); });
      each(pre.querySelectorAll(".tk"), function (t) { t.classList.toggle("hot", !on && t.dataset.k === k); });
      pre.classList.toggle("focus", !on);
      if (!on) { btn.classList.add("on"); btn.setAttribute("aria-pressed", "true"); }
    }
    b.legend.forEach(function (g) {
      var btn = button();
      btn.setAttribute("aria-pressed", "false");
      add(btn, h("span", "dot"), h("span", null, "<b>" + g.title + "</b><span class='tx'>" + g.html + "</span>"));
      btn.firstChild.style.background = g.color;
      btn.addEventListener("click", function (e) { if (e.target.closest(".mn")) return; focus(g.k, btn); });
      add(lg, btn);
    });
    stagger(lg.children, 70, 150);
    add(box, pre, lg);
    return box;
  };

  /* tap-to-reveal answers */
  B.reveal = function (b) {
    var wrap = h("div");
    var list = h("div", "reveal-list");
    var cta = b.cta || "Show answer";
    b.items.forEach(function (it, i) {
      var btn = button("reveal-item" + (b.style ? " " + b.style : ""));
      btn.setAttribute("aria-expanded", "false");
      var label = it.n != null ? ico(it.n) : (i + 1);
      btn.innerHTML = notes("<span class='reveal-q'><span class='n'>" + label + "</span><span class='qt'>" + it.q + "</span><span class='tog'>" + cta + "</span></span>" +
        "<span class='reveal-a'><span><span class='ans'>" + it.a + "</span></span></span>");
      btn.addEventListener("click", function (e) {
        if (e.target.closest(".mn")) return;
        var open = btn.classList.toggle("open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.querySelector(".tog").textContent = open ? "Hide" : cta;
      });
      add(list, btn);
    });
    stagger(list.children, 50);
    add(wrap, list);
    if (b.items.length > 2) {
      var all = button("reveal-all rv", "Reveal all");
      all.addEventListener("click", function () {
        var anyClosed = list.querySelector(".reveal-item:not(.open)");
        each(list.children, function (x) { if (!!anyClosed !== x.classList.contains("open")) x.click(); });
        all.textContent = anyClosed ? "Hide all" : "Reveal all";
      });
      add(wrap, all);
    }
    return wrap;
  };

  function tally(wrap, total) {
    if (total < 3) return function () {};
    var t = h("p", "tally"), done = 0, right = 0;
    t.setAttribute("aria-live", "polite");
    add(wrap, t);
    return function (ok) {
      done++; if (ok) right++;
      t.innerHTML = "<b>" + right + "</b> of " + done + " correct" + (done === total ? (right === total ? " — all right." : " — reread the ones you missed.") : " · " + (total - done) + " to go");
    };
  }

  /* choose-an-option practice with instant feedback */
  B.pick = function (b) {
    var ctx = CTX;
    practiceTotal += b.items.length;
    var wrap = h("div");
    var list = h("div", "pick-list");
    add(wrap, list);
    var count = tally(wrap, b.items.length);
    b.items.forEach(function (it, i) {
      var d = h("div", "pick-item");
      add(d, h("p", "pq", "<span class='n'>" + (it.n != null ? ico(it.n) : i + 1) + "</span><span>" + it.q + "</span>"));
      var opts = h("div", "opts");
      var why = h("div", "why", "<div><p></p></div>");
      why.setAttribute("aria-live", "polite");
      it.options.forEach(function (o, oi) {
        var btn = button("opt", o);
        btn.addEventListener("click", function () {
          var ok = oi === it.answer;
          each(opts.children, function (x, xi) { x.disabled = true; if (xi === it.answer) x.classList.add("correct"); });
          if (!ok) btn.classList.add("wrong");
          why.querySelector("p").innerHTML = notes((ok ? "<b>Correct.</b> " : "<b>Not quite.</b> ") + (it.why || ""));
          why.classList.add("show");
          count(ok);
          record(ctx + "." + i, ok);
        });
        add(opts, btn);
      });
      add(d, opts, why);
      add(list, d);
    });
    stagger(list.children, 50);
    return wrap;
  };

  /* type-the-answer practice */
  function norm(s) { return s.toLowerCase().replace(/[‘’]/g, "'").replace(/[.\s]+$/g, "").replace(/\s+/g, " ").trim(); }
  B.type = function (b) {
    var ctx = CTX;
    practiceTotal += b.items.length;
    var wrap = h("div");
    var list = h("div", "pick-list");
    add(wrap, list);
    var count = tally(wrap, b.items.length);
    b.items.forEach(function (it, i) {
      var d = h("div", "pick-item");
      add(d, h("p", "pq", "<span class='n'>" + (i + 1) + "</span><span>" + it.q + "</span>"));
      var row = h("div", "type-row");
      var inp = h("input");
      inp.type = "text"; inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("autocapitalize", "off");
      inp.setAttribute("aria-label", "Your answer for item " + (i + 1));
      inp.placeholder = b.placeholder || "Type your answer";
      var check = button("btn sm", "Check");
      var show = button("btn sm ghost", "Show");
      var why = h("div", "why", "<div><p></p></div>");
      why.setAttribute("aria-live", "polite");
      function done(ok, revealed) {
        inp.classList.remove("wrong", "correct");
        if (ok || revealed) {
          if (revealed) inp.value = it.answers[0];
          inp.classList.add("correct"); inp.disabled = true; check.disabled = true; show.disabled = true;
          why.querySelector("p").innerHTML = notes((ok ? "<b>Correct.</b> " : "<b>Answer: " + it.answers[0] + ".</b> ") + (it.why || ""));
          why.classList.add("show");
          count(ok);
          record(ctx + "." + i, ok);
        } else {
          void inp.offsetWidth; inp.classList.add("wrong");
        }
      }
      function run() {
        if (!inp.value.trim()) { inp.focus(); return; }
        done(it.answers.map(norm).indexOf(norm(inp.value)) !== -1, false);
      }
      check.addEventListener("click", run);
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") run(); });
      show.addEventListener("click", function () { done(false, true); });
      add(row, inp, check, show);
      add(d, row, why);
      add(list, d);
    });
    stagger(list.children, 50);
    return wrap;
  };

  B.flow = function (b) {
    var f = h("div", "flow rv");
    function node(n, cls) {
      var d = h("div", "node" + (cls || ""));
      add(d, h("h3", null, (n.icon ? ico(n.icon) : "") + "<span>" + n.title + "</span>"));
      d.insertAdjacentHTML("beforeend", notes(n.html));
      return d;
    }
    b.nodes.forEach(function (n, i) {
      if (i) add(f, h("div", "arrow"));
      add(f, node(n, n.sys ? " sys" : ""));
    });
    if (b.under) {
      var u = h("div", "flow-under");
      add(u, h("div", "arrow v"), node(b.under));
      add(f, u);
    }
    return f;
  };

  /* a process drawn as boxes joined by labelled arrows; it stacks vertically on narrow screens */
  B.pipe = function (b) {
    var w = h("figure", "pipe rv");
    if (b.title) add(w, h("figcaption", "pipe-title", b.title));
    if (b.lead) add(w, h("p", "pipe-lead", b.lead));
    b.rows.forEach(function (r) {
      if (r.label) add(w, h("div", "pipe-label", r.label));
      var row = h("div", "pipe-row");
      r.steps.forEach(function (it) {
        if (it.a != null) add(row, h("div", "pa" + (it.key ? " key" : ""), "<span>" + it.a + "</span>"));
        else add(row, h("div", "pn" + (it.tone ? " " + it.tone : ""), "<b>" + it.n + "</b>" + (it.sub ? "<small>" + it.sub + "</small>" : "")));
      });
      add(w, row);
    });
    if (b.cap) add(w, h("p", "pipe-cap", b.cap));
    return w;
  };

  B.builder = function (b) {
    var w = h("div", "builder");
    var keys = b.key || [["prefix", "prefix"], ["root / base word", "root"], ["suffix", "suffix"]];
    add(w, h("div", "bkey rv", keys.map(function (k) { return "<span class='bp " + k[1] + "' style='opacity:1;transform:none'>" + k[0] + "</span>"; }).join("")));
    b.items.forEach(function (it) {
      var row = h("div", "brow");
      row.setAttribute("data-inview", "in");
      var t = 0;
      it.parts.forEach(function (p, i) {
        if (i) { var pl = h("span", "bplus", "+"); pl.style.setProperty("--d", t + "ms"); add(row, pl); }
        var s = h("span", "bp " + p[1], p[0]); s.style.setProperty("--d", t + "ms"); add(row, s);
        t += 220;
      });
      if (it.result) {
        var eq = h("span", "beq", "="); eq.style.setProperty("--d", t + "ms");
        var res = h("span", "bres", it.result); res.style.setProperty("--d", (t + 100) + "ms");
        var mean = h("span", "bmean", it.meaning || ""); mean.style.setProperty("--d", (t + 300) + "ms");
        add(row, eq, res, mean);
      }
      add(w, row);
    });
    return w;
  };

  B.chat = function (b) {
    var wrap = h("div", "rv");
    var c = h("div", "chat");
    b.lines.forEach(function (ln) {
      var d = h("div", "bubble " + (ln[0] === b.right ? "b" : "a"));
      d.innerHTML = notes("<b class='who'>" + ln[0] + "</b>" + ln[1]);
      add(c, d);
    });
    var timers = [];
    function play() {
      timers.forEach(clearTimeout); timers = [];
      each(c.children, function (x) { x.classList.remove("show"); });
      each(c.children, function (x, i) { timers.push(setTimeout(function () { x.classList.add("show"); }, reduce ? 0 : 200 + i * 600)); });
    }
    function all() { timers.forEach(clearTimeout); each(c.children, function (x) { x.classList.add("show"); }); }
    c._play = play;
    c.setAttribute("data-inview", "play");
    var ctl = h("div", "chat-ctl");
    var r = button("btn sm ghost", "Replay"); r.addEventListener("click", play);
    var s = button("btn sm ghost", "Show all"); s.addEventListener("click", all);
    add(ctl, r, s);
    add(wrap, c, ctl);
    return wrap;
  };

  B.reading = function (b) {
    var d = h("div", "reading rv");
    if (b.label) add(d, h("p", "lbl", b.label));
    b.paras.forEach(function (p) { add(d, h("p", null, p)); });
    return d;
  };

  B.layers = function (b) {
    var w = h("div", "layers");
    b.items.forEach(function (it, i) {
      if (i) add(w, h("div", "layer-link"));
      var d = h("div", "layer" + (it.tone ? " l-" + it.tone : ""));
      add(d, h("div", "ico", ico(it.icon)), h("div", null, "<b>" + it.title + "</b><span>" + it.html + "</span>"));
      d.style.setProperty("--w", (100 - (b.items.length - 1 - i) * 4) + "%");
      add(w, d);
    });
    stagger(w.querySelectorAll(".layer"), 100);
    return w;
  };

  /* shared: a list of names linked to parts of a picture */
  function linked(w, pic, items) {
    var list = h("div", "unit-list");
    function sel(k) {
      var already = w.dataset.sel === k;
      w.dataset.sel = already ? "" : k;
      w.classList.toggle("focus", !already);
      each(w.querySelectorAll("[data-k]"), function (x) { x.classList.toggle("on", !already && x.dataset.k === k); });
    }
    items.forEach(function (it) {
      var btn = button(null, notes("<b>" + it.title + "</b><span>" + it.html + "</span>"));
      btn.dataset.k = it.k;
      btn.addEventListener("click", function (e) { if (e.target.closest(".mn")) return; sel(it.k); });
      add(list, btn);
    });
    stagger(list.children, 50, 120);
    each(pic.querySelectorAll("[data-k]"), function (g) {
      g.setAttribute("role", "button"); g.setAttribute("tabindex", "0");
      g.addEventListener("click", function (e) { e.stopPropagation(); sel(g.dataset.k); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); sel(g.dataset.k); } });
    });
    add(w, pic, list);
    return w;
  }

  B.unit = function (b) {
    var w = h("div", "unit rv");
    var pic = h("div", null,
      '<svg class="diagram" viewBox="0 0 600 440" role="img" aria-label="System unit (case), side view">' +
      '<rect x="6" y="6" width="588" height="428" rx="14" fill="#efece3" stroke="#cfc9b8" stroke-width="2"/>' +
      '<line x1="110" y1="95" x2="110" y2="122" stroke="#27364d" stroke-width="4"/>' +
      '<g class="hs" data-k="mb"><rect class="shape" x="24" y="120" width="552" height="296" rx="8" fill="#2f6b4f"/><text x="566" y="404" text-anchor="end" fill="#fff">Motherboard</text></g>' +
      '<g class="hs" data-k="psu"><rect class="shape" x="24" y="24" width="220" height="72" rx="6" fill="#465166"/><text x="134" y="65" text-anchor="middle" fill="#fff">Power supply unit (PSU)</text></g>' +
      '<g class="hs" data-k="fan"><circle class="shape" cx="520" cy="62" r="42" fill="#8c95a6"/><g class="fan-blades" fill="#aab2c0"><ellipse cx="520" cy="40" rx="9" ry="20"/><ellipse cx="520" cy="84" rx="9" ry="20"/><ellipse cx="498" cy="62" rx="20" ry="9"/><ellipse cx="542" cy="62" rx="20" ry="9"/></g><circle cx="520" cy="62" r="17" fill="#5d6678"/><text x="520" y="66" text-anchor="middle" fill="#fff" style="font-size:12px">Fan</text></g>' +
      '<g class="hs" data-k="ports"><rect class="shape" x="36" y="134" width="46" height="200" rx="4" fill="#8c93a8"/><text x="59" y="238" text-anchor="middle" fill="#fff">Ports</text></g>' +
      '<g class="hs" data-k="cpu"><rect class="shape" x="128" y="146" width="136" height="122" rx="6" fill="#b9c0cd"/><text x="196" y="212" text-anchor="middle" fill="#122033">CPU + cooler</text></g>' +
      '<g class="hs" data-k="ram"><rect x="296" y="138" width="78" height="150" fill="transparent"/><rect class="shape" x="300" y="140" width="12" height="130" fill="#1d3c6e"/><rect class="shape" x="319" y="140" width="12" height="130" fill="#1d3c6e"/><rect class="shape" x="338" y="140" width="12" height="130" fill="#1d3c6e"/><rect class="shape" x="357" y="140" width="12" height="130" fill="#1d3c6e"/><text x="335" y="290" text-anchor="middle" fill="#fff">RAM slots</text></g>' +
      '<g class="hs" data-k="ssd"><rect class="shape" x="128" y="284" width="140" height="30" rx="4" fill="#c9a227"/><text x="198" y="304" text-anchor="middle" fill="#122033">M.2 SSD</text></g>' +
      '<g class="hs" data-k="gpu"><rect class="shape" x="100" y="338" width="340" height="40" rx="5" fill="#2d3445"/><text x="270" y="363" text-anchor="middle" fill="#fff">Graphics card (GPU)</text></g>' +
      "</svg><p class='cap'>System unit (case), side view. Select a part to find it.</p>");
    return linked(w, pic, b.items);
  };

  B.gui = function (b) {
    var w = h("div", "unit gui rv");
    var n = function (i) { return "<i class='gn'>" + i + "</i>"; };
    var pic = h("div", null,
      "<div class='win' aria-label='Simplified word processor window with a Print dialog box'>" +
        "<div class='w-title' data-k='title'>" + n(1) + "<span>Report.docx – WriteRight</span><span class='w-ctl'>–&nbsp;&nbsp;□&nbsp;&nbsp;×</span></div>" +
        "<div class='w-menu' data-k='menu'>" + n(2) + "<span>File</span><span>Edit</span><span>View</span><span>Insert</span><span>Format</span><span>Help</span></div>" +
        "<div class='w-tool' data-k='tool'>" + n(3) + "<b>B</b><i>I</i><u>U</u><span>≡</span><span>A</span><span>⎙</span></div>" +
        "<div class='w-body'>" +
          "<div class='w-dialog' data-k='dialog'>" + n(4) +
            "<div class='d-head'><b>Print</b><span>×</span></div>" +
            "<div class='d-row'><label>Printer:</label><span class='d-drop' data-k='drop'>" + n(5) + "Office Printer 2 <em>▼</em></span></div>" +
            "<div class='d-row top'><label>Pages:</label><div class='d-radio' data-k='radio'>" + n(6) +
              "<span><em class='r on'></em>All</span><span><em class='r'></em>Current page</span><span><em class='r'></em>Custom: <span class='d-text' data-k='text'>" + n(7) + "1-3</span></span></div></div>" +
            "<div class='d-row'><span class='d-check' data-k='check'>" + n(8) + "<em class='c'>✓</em>Print on both sides</span></div>" +
            "<div class='d-btns' data-k='btn'>" + n(9) + "<span class='pb'>Print</span><span>Cancel</span></div>" +
          "</div>" +
          "<div class='w-scroll' data-k='scroll'>" + n(10) + "<span></span></div>" +
        "</div>" +
        "<div class='w-status' data-k='status'>" + n(11) + "<span>Page 1 of 3</span><span>412 words</span><span>English (UK)</span></div>" +
      "</div><p class='cap'>A simplified, original drawing of a word processor with a Print dialog box.</p>");
    return linked(w, pic, b.items);
  };

  /* eight toggleable bits with live decimal / hex / octal values */
  B.bits = function (b) {
    var w = h("div", "bits rv");
    var row = h("div", "bit-row");
    var out = h("div", "bit-out");
    out.setAttribute("aria-live", "polite");
    var st = (b.start || "00000000").split("").map(Number);
    function render() {
      var val = 0, parts = [];
      st.forEach(function (s, i) { var pv = Math.pow(2, 7 - i); if (s) { val += pv; parts.push(pv); } });
      each(row.children, function (c, i) {
        c.classList.toggle("on", !!st[i]);
        c.querySelector(".bv").textContent = st[i];
        c.setAttribute("aria-pressed", st[i] ? "true" : "false");
      });
      var hex = val.toString(16).toUpperCase(); if (hex.length < 2) hex = "0" + hex;
      out.innerHTML =
        "<div><small>Binary</small><b>" + st.join("").replace(/(....)(....)/, "$1 $2") + "<sub>2</sub></b></div>" +
        "<div><small>Decimal</small><b>" + val + "</b></div>" +
        "<div><small>Hexadecimal</small><b>0x" + hex + "</b></div>" +
        "<div><small>Octal</small><b>" + val.toString(8) + "<sub>8</sub></b></div>" +
        "<p>" + (parts.length ? parts.join(" + ") + " = " + val : "All bits are 0, so the value is 0") + "</p>";
    }
    st.forEach(function (_, i) {
      var c = button("bit", "<small>2<sup>" + (7 - i) + "</sup> = " + Math.pow(2, 7 - i) + "</small><span class='bv'>0</span>" + (i === 0 ? "<em>MSB</em>" : i === 7 ? "<em>LSB</em>" : "<em>&nbsp;</em>"));
      c.setAttribute("aria-label", "Bit with place value " + Math.pow(2, 7 - i));
      c.addEventListener("click", function () { st[i] = st[i] ? 0 : 1; render(); });
      add(row, c);
    });
    add(w, row, out);
    render();
    return w;
  };

  function trim1(x) { return (Math.round(x * 10) / 10).toString(); }

  /* processor speed: clock speed x word size */
  B.clock = function (b) {
    var w = h("div", "calc rv");
    var ghz = b.ghz || 2.3, bits = b.bits || 64;
    add(w, h("h4", null, "Try it: clock speed × word size"));
    var inp = h("div", "calc-in");
    var lab = h("label", null, "<span>Clock speed</span>");
    var range = h("input"); range.type = "range"; range.min = "1"; range.max = "6"; range.step = "0.1"; range.value = String(ghz);
    range.setAttribute("aria-label", "Clock speed in gigahertz");
    var o = h("output");
    add(lab, range, o);
    var seg = h("div", "seg");
    seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Word size");
    var out = h("div", "calc-out c3");
    out.setAttribute("aria-live", "polite");
    function render() {
      o.textContent = ghz.toFixed(1) + " GHz";
      each(seg.children, function (x) { var on = +x.dataset.b === bits; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      var bps = ghz * bits;
      out.innerHTML =
        "<div><small>Clock cycles per second</small><b>" + trim1(ghz) + " billion</b></div>" +
        "<div><small>Word size</small><b>" + bits + " bits = " + bits / 8 + " bytes</b></div>" +
        "<div><small>Bits per second</small><b>" + trim1(bps) + " billion</b></div>" +
        "<p>" + bits + " × " + trim1(ghz) + " × 10<sup>9</sup> = " + trim1(bps) + " billion bits/second = " + trim1(bps / 8) + " billion bytes/second (theoretical, assuming one " + bits + "-bit operation per clock cycle)</p>";
    }
    [32, 64].forEach(function (n) {
      var x = button(null, n + "-bit"); x.dataset.b = n;
      x.addEventListener("click", function () { bits = n; render(); });
      add(seg, x);
    });
    range.addEventListener("input", function () { ghz = parseFloat(range.value); render(); });
    add(inp, lab, seg);
    add(w, inp, out);
    render();
    return w;
  };

  /* decimal GB on the box vs binary GiB shown by Windows */
  B.gib = function (b) {
    var w = h("div", "calc rv");
    var gb = b.gb || 1000;
    add(w, h("h4", null, "Try it: the size on the box vs the size Windows shows"));
    var inp = h("div", "calc-in");
    var seg = h("div", "seg");
    seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Drive size as sold");
    var out = h("div", "calc-out c2");
    out.setAttribute("aria-live", "polite");
    function render() {
      each(seg.children, function (x) { var on = +x.dataset.g === gb; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      var gib = gb * 1e9 / 1073741824;
      out.innerHTML =
        "<div><small>Sold as (decimal GB)</small><b>" + gb.toLocaleString("en-US") + " GB</b></div>" +
        "<div><small>Windows shows about</small><b>" + Math.round(gib).toLocaleString("en-US") + " GB</b></div>" +
        "<p>" + gb.toLocaleString("en-US") + " × 1,000,000,000 bytes ÷ 1,073,741,824 = " + gib.toFixed(1) + " GiB (Windows labels this “GB”)</p>";
    }
    [256, 512, 1000, 2000].forEach(function (n) {
      var x = button(null, n.toLocaleString("en-US") + " GB"); x.dataset.g = n;
      x.addEventListener("click", function () { gb = n; render(); });
      add(seg, x);
    });
    add(inp, seg);
    add(w, inp, out);
    render();
    return w;
  };

  /* glossary: searchable, with a self-test mode and optional Arabic */
  /* ------------------------------------------------------------------ animated blocks
     Reusable: surgery (find the mistake, watch it fixed), explode (a word splits into its parts), sort (drag or tap
     items into groups), steps (a process played step by step). Signature pieces: roles (1.3), describe (2.2),
     licence (3.1), desktop (3.2), installer (3.3). Every one shows its final state at once when the reader asked
     for less motion. */

  /* move an element with a FLIP animation: measure, change the layout (fn), then slide from the old place */
  function flip(el, fn) {
    var a = el.getBoundingClientRect();
    fn();
    if (reduce || !el.animate) return;
    var z = el.getBoundingClientRect(), dx = a.left - z.left, dy = a.top - z.top;
    if (!dx && !dy) return;
    el.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, reduce ? 0 : ms); }); }
  /* words of a sentence (HTML allowed) wrapped so they can appear one after another */
  function wordsIn(html, cls) {
    var n = 0;
    return html.split(/(<[^>]+>|\s+)/).map(function (p) {
      if (!p || p.charAt(0) === "<" || /^\s+$/.test(p)) return p;
      return "<span class='" + cls + "' style='--d:" + (n++ * 55) + "ms'>" + p + "</span>";
    }).join("");
  }

  /* ---- find the mistake, then watch it cut out and the correction slide in (1.2, 2.2, 3.1, 3.3) */
  B.surgery = function (b) {
    var ctx = CTX;
    practiceTotal += b.items.length;
    var wrap = h("div", "surgery");
    add(wrap, h("p", "hint sg-hint", b.hint || "Each sentence has one mistake. Tap the word that is wrong."));
    var list = h("div", "sg-list");
    add(wrap, list);
    var count = tally(wrap, b.items.length);
    function words(s, inBad) {
      return s.split(/(\s+)/).map(function (w) {
        if (!w || /^\s+$/.test(w)) return w;
        return "<button type='button' class='sg-w" + (inBad ? " in" : "") + "'>" + esc(w) + "</button>";
      }).join("");
    }
    b.items.forEach(function (it, i) {
      var at = it.text.indexOf(it.wrong);
      var card = h("div", "sg-item");
      var line = h("p", "sg-line");
      line.innerHTML = "<span class='sg-n'>" + (i + 1) + "</span>" + words(it.text.slice(0, at)) +
        "<span class='sg-bad'>" + words(it.wrong, true) + "</span>" + (it.fix ? "<span class='sg-gap'> </span><span class='sg-fix'>" + esc(it.fix) + "</span>" : "") +
        words(it.text.slice(at + it.wrong.length));
      var why = h("div", "why", "<div><p></p></div>");
      why.setAttribute("aria-live", "polite");
      var done = false;
      line.addEventListener("click", function (e) {
        var w = e.target.closest(".sg-w");
        if (!w || done) return;
        done = true;
        var ok = w.classList.contains("in");
        if (!ok) w.classList.add("miss");
        each(line.querySelectorAll(".sg-w"), function (x) { x.disabled = true; });
        line.classList.add("sg-done");
        why.querySelector("p").innerHTML = notes((ok ? "<b>Correct.</b> " : "<b>Not quite:</b> the mistake is <i>" + esc(it.wrong) + "</i>. ") + (it.why || ""));
        why.classList.add("show");
        count(ok);
        record(ctx + "." + i, ok);
      });
      add(card, line, why);
      add(list, card);
    });
    stagger(list.children, 50);
    return wrap;
  };

  /* ---- a word splits into its parts, each labelled, and the meaning builds up (1.2, 4.1) */
  B.explode = function (b) {
    var w = h("div", "explode rv");
    var cards = [];
    b.items.forEach(function (it) {
      var card = h("div", "xp-item");
      var word = button("xp-word", "");
      word.setAttribute("aria-expanded", "false");
      it.parts.forEach(function (p) {
        add(word, h("span", "xp-part k-" + p[1], "<b>" + esc(p[0]) + "</b><small>" + esc(p[1]) + "</small>" + (p[2] ? "<em>" + p[2] + "</em>" : "")));
      });
      var mean = h("p", "xp-mean", "<span>= </span>" + it.meaning);
      var tip = h("p", "xp-tip", "Tap the word to split it");
      word.addEventListener("click", function () {
        var open = !card.classList.contains("open");
        card.classList.toggle("open", open);
        word.setAttribute("aria-expanded", open ? "true" : "false");
        tip.textContent = open ? "Tap again to join it" : "Tap the word to split it";
      });
      add(card, word, mean, tip);
      add(w, card);
      cards.push(card);
    });
    /* the first word splits by itself once, so the reader sees what to do */
    w.dataset.inview = "play";
    w._play = function () { setTimeout(function () { if (cards[0] && !cards[0].classList.contains("open")) cards[0].querySelector(".xp-word").click(); }, 500); };
    return w;
  };

  /* ---- sort items into groups: drag them with a mouse, or tap an item and then its group (2.3, 3.3) */
  B.sort = function (b) {
    var ctx = CTX;
    practiceTotal += b.items.length;
    var wrap = h("div", "sorter");
    add(wrap, h("p", "hint so-hint", b.hint || "Drag each card to its group, or tap a card and then a group."));
    var tray = h("div", "so-tray"), bins = h("div", "so-bins"), fb = h("p", "so-fb");
    tray.setAttribute("aria-label", "Cards to sort");
    fb.setAttribute("aria-live", "polite");
    bins.style.setProperty("--n", b.groups.length);
    var drops = b.groups.map(function (g, gi) {
      var bin = h("div", "so-bin");
      var head = button("so-head", esc(g));
      head.dataset.g = gi;
      var drop = h("div", "so-drop");
      bin.dataset.g = gi;
      add(bin, head, drop);
      add(bins, bin);
      head.addEventListener("click", function () { if (sel) place(sel, gi); });
      bin.addEventListener("click", function (e) { if (sel && !e.target.closest(".so-head")) place(sel, gi); });
      return drop;
    });
    var count = (function () { var c = h("div"); add(wrap, tray, bins, fb, c); return tally(c, b.items.length); })();
    var sel = null, left = b.items.length;
    function choose(chip) {
      if (sel) { sel.classList.remove("sel"); sel.setAttribute("aria-pressed", "false"); }
      sel = chip === sel ? null : chip;
      if (sel) { sel.classList.add("sel"); sel.setAttribute("aria-pressed", "true"); }
      wrap.classList.toggle("choosing", !!sel);
    }
    function place(chip, gi) {
      var i = +chip.dataset.i, it = b.items[i], ok = it.g === gi;
      choose(null);
      chip.disabled = true;
      chip.classList.add(ok ? "ok" : "no");
      flip(chip, function () { add(drops[it.g], chip); });
      fb.innerHTML = notes((ok ? "<b>Correct.</b> " : "<b>Not quite:</b> <i>" + it.t + "</i> belongs in <b>" + esc(b.groups[it.g]) + "</b>. ") + (it.why || ""));
      fb.classList.remove("pop"); void fb.offsetWidth; fb.classList.add("pop");
      count(ok);
      record(ctx + "." + i, ok);
      if (--left === 0) tray.classList.add("empty");
    }
    shuffle(b.items.map(function (_, i) { return i; })).forEach(function (i) {
      var chip = button("so-chip", b.items[i].t);
      chip.dataset.i = i;
      chip.setAttribute("aria-pressed", "false");
      chip.addEventListener("click", function () { if (!chip.disabled && !chip._dragged) choose(chip); chip._dragged = false; });
      /* drag with a mouse or pen; on a touch screen a finger scrolls the page, so there it is tap and tap */
      chip.addEventListener("pointerdown", function (e) {
        if (e.pointerType === "touch" || chip.disabled || e.button !== 0) return;
        var x0 = e.clientX, y0 = e.clientY, ghost = null, over = null;
        function move(ev) {
          if (!ghost && Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 6) return;
          if (!ghost) {
            var r = chip.getBoundingClientRect();
            ghost = chip.cloneNode(true);
            ghost.className = "so-chip so-ghost";
            ghost.style.width = r.width + "px";
            ghost._dx = x0 - r.left; ghost._dy = y0 - r.top;
            document.body.appendChild(ghost);
            chip.classList.add("lifted");
          }
          ghost.style.transform = "translate(" + (ev.clientX - ghost._dx) + "px," + (ev.clientY - ghost._dy) + "px)";
          var under = document.elementFromPoint(ev.clientX, ev.clientY), bin = under && under.closest(".so-bin");
          if (bin && !wrap.contains(bin)) bin = null;
          if (over !== bin) { if (over) over.classList.remove("over"); over = bin; if (over) over.classList.add("over"); }
        }
        function up() {
          document.removeEventListener("pointermove", move);
          document.removeEventListener("pointerup", up);
          document.removeEventListener("pointercancel", up);
          if (!ghost) return;
          ghost.remove();
          chip.classList.remove("lifted");
          chip._dragged = true;
          if (over) { over.classList.remove("over"); place(chip, +over.dataset.g); }
        }
        document.addEventListener("pointermove", move);
        document.addEventListener("pointerup", up);
        document.addEventListener("pointercancel", up);
      });
      add(tray, chip);
    });
    return wrap;
  };

  /* ---- a stepper: a rail of dots, Back / Play / Next, one step at a time (steps, installer) */
  function stepper(n, show, ms) {
    var k = -1, timer = null;
    var rail = h("div", "st-rail"), fill = h("span", "st-fill");
    add(rail, fill);
    var dots = [];
    for (var i = 0; i < n; i++) (function (i) {
      var d = button("st-dot", "<span>" + (i + 1) + "</span>");
      d.setAttribute("aria-label", "Step " + (i + 1));
      d.addEventListener("click", function () { stop(); go(i); });
      dots.push(d); add(rail, d);
    })(i);
    var nav = h("div", "st-nav");
    var back = button("btn sm ghost", "← Back"), play = button("btn sm", "▶ Play"), next = button("btn sm ghost", "Next →");
    back.addEventListener("click", function () { stop(); go(k - 1); });
    next.addEventListener("click", function () { stop(); go(k + 1); });
    play.addEventListener("click", function () {
      if (timer) { stop(); return; }
      if (k >= n - 1) go(0);
      play.textContent = "❚❚ Pause";
      timer = setInterval(function () { if (k >= n - 1) stop(); else go(k + 1); }, ms || 2800);
    });
    function stop() { if (timer) clearInterval(timer); timer = null; play.textContent = "▶ Play"; }
    function go(i) {
      if (i < 0 || i >= n || i === k) return;
      var dir = i > k ? 1 : -1;
      k = i;
      dots.forEach(function (d, j) { d.classList.toggle("on", j === k); d.classList.toggle("past", j < k); if (j === k) d.setAttribute("aria-current", "step"); else d.removeAttribute("aria-current"); });
      fill.style.width = (n > 1 ? k / (n - 1) * 100 : 100) + "%";
      back.disabled = k === 0; next.disabled = k === n - 1;
      show(k, dir);
    }
    add(nav, back, play, next);
    return { rail: rail, nav: nav, go: go, stop: stop };
  }

  /* ---- a process, step by step (3.3 automatic update) */
  B.steps = function (b) {
    var w = h("div", "steps rv");
    if (b.title) add(w, h("h4", "st-title", b.title));
    var stage = h("div", "st-stage");
    stage.setAttribute("aria-live", "polite");
    var s = stepper(b.steps.length, function (k, dir) {
      var it = b.steps[k];
      var card = h("div", "st-card " + (dir > 0 ? "from-r" : "from-l"),
        "<span class='st-n'>Step " + (k + 1) + " of " + b.steps.length + "</span>" + (it.icon ? "<span class='st-ico'>" + ico(it.icon) + "</span>" : "") +
        "<h5>" + it.title + "</h5>" + (it.html ? "<p>" + wordsIn(it.html, "st-w") + "</p>" : ""));
      stage.innerHTML = "";
      add(stage, card);
    }, b.ms);
    add(w, s.rail, stage, s.nav);
    s.go(0);
    return w;
  };

  /* ---- job role cards that flip over (1.3) */
  B.roles = function (b) {
    var w = h("div", "roles rv");
    var track = h("div", "ro-track");
    b.items.forEach(function (it) {
      var card = button("ro-card", "");
      card.setAttribute("aria-pressed", "false");
      card.setAttribute("aria-label", it.role + ": select to see the job");
      card.innerHTML = "<span class='ro-in'>" +
        "<span class='ro-face ro-front'><span class='ro-ico'>" + ico(it.icon) + "</span><b>" + it.role + "</b><small>Tap to see the job</small></span>" +
        "<span class='ro-face ro-back'><b>" + it.role + "</b><span class='ro-does'>" + it.does + "</span>" +
        (it.skills ? "<span class='ro-skills'>" + it.skills.map(function (s) { return "<i>" + s + "</i>"; }).join("") + "</span>" : "") +
        (it.says ? "<q class='ro-says'>" + it.says + "</q>" : "") + "</span></span>";
      card.addEventListener("click", function (e) {
        if (e.target.closest(".mn")) return;
        var on = !card.classList.contains("flipped");
        card.classList.toggle("flipped", on);
        card.setAttribute("aria-pressed", on ? "true" : "false");
      });
      add(track, card);
    });
    var nav = h("div", "ro-nav");
    var prev = button("ro-arrow", "←"), nxt = button("ro-arrow", "→");
    prev.setAttribute("aria-label", "Previous roles"); nxt.setAttribute("aria-label", "More roles");
    /* one dot for each place the row can stop at, not for each card: with three cards in view, eight cards
       make six stops, and the last dot lights up on the last card */
    var dots = h("div", "ro-dots");
    dots.setAttribute("aria-hidden", "true");
    function page(d) { var c = track.querySelector(".ro-card"); track.scrollBy({ left: d * (c ? c.offsetWidth + 14 : 240), behavior: reduce ? "auto" : "smooth" }); }
    prev.addEventListener("click", function () { page(-1); });
    nxt.addEventListener("click", function () { page(1); });
    function mark() {
      var c = track.querySelector(".ro-card"), step = c ? c.offsetWidth + 14 : 240;
      var max = Math.max(0, track.scrollWidth - track.clientWidth), stops = max > 4 ? Math.round(max / step) + 1 : 1;
      while (dots.children.length < stops) add(dots, h("i"));
      while (dots.children.length > stops) dots.removeChild(dots.lastChild);
      dots.style.display = stops < 2 ? "none" : ""; /* (its display:flex would beat the hidden attribute) */
      var at = track.scrollLeft >= max - 4 ? stops - 1 : Math.min(stops - 1, Math.round(track.scrollLeft / step));
      each(dots.children, function (d, i) { d.classList.toggle("on", i === at); });
      prev.disabled = track.scrollLeft < 4;
      nxt.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    }
    track.addEventListener("scroll", function () { requestAnimationFrame(mark); }, { passive: true });
    window.addEventListener("resize", mark);
    add(nav, prev, dots, nxt);
    add(w, track, nav);
    setTimeout(mark, 0);
    return w;
  };

  /* ---- choose a component and its sentence builds itself: the verb and preposition light up (2.2) */
  B.describe = function (b) {
    var w = h("div", "describe rv");
    var row = h("div", "ds-parts"), out = h("p", "ds-out"), key = h("p", "ds-key", "<span class='ds-v'>verb</span> <span class='ds-p'>preposition</span>" + (b.key ? " · " + b.key : ""));
    out.setAttribute("aria-live", "polite");
    function sentence(s) {
      var n = 0;
      return s.split(/(\[[^\]]+\]|\s+)/).map(function (p) {
        if (!p) return "";
        if (/^\s+$/.test(p)) return p;
        var m = p.match(/^\[([^\]:]+):(v|p)\]$/), txt = m ? m[1] : p, cls = m ? " ds-" + m[2] : "";
        return "<span class='ds-w" + cls + "' style='--d:" + (n++ * 70) + "ms'>" + txt + "</span>";
      }).join("");
    }
    var btns = b.items.map(function (it, i) {
      var x = button("ds-part", "<span class='ds-ico'>" + ico(it.icon) + "</span>" + it.name);
      x.setAttribute("aria-pressed", "false");
      x.addEventListener("click", function () { show(i); });
      add(row, x);
      return x;
    });
    function show(i) {
      btns.forEach(function (x, j) { x.classList.toggle("on", j === i); x.setAttribute("aria-pressed", j === i ? "true" : "false"); });
      out.innerHTML = sentence(b.items[i].say);
      out.classList.remove("in"); void out.offsetWidth; out.classList.add("in");
    }
    add(w, row, out, key);
    show(0);
    return w;
  };

  /* ---- slide from closed and paid to free and open: the licence's terms change as it moves (3.1) */
  B.licence = function (b) {
    var w = h("div", "licence rv");
    var n = b.stops.length;
    var top = h("div", "li-top");
    var range = document.createElement("input");
    range.type = "range"; range.min = 0; range.max = n - 1; range.step = 1; range.value = 0;
    range.className = "li-range";
    range.setAttribute("aria-label", "Licence type");
    var ends = h("div", "li-ends", "<span>" + (b.from || "paid, closed code") + "</span><span>" + (b.to || "free, open code") + "</span>");
    var ticks = h("div", "li-ticks");
    b.stops.forEach(function (s, i) { var t = button("li-tick", s.name); t.addEventListener("click", function () { range.value = i; show(i); }); add(ticks, t); });
    add(top, range, ticks, ends);
    var card = h("div", "li-card");
    var name = h("h4", "li-name"), rows = h("dl", "li-rows"), free = h("p", "li-free");
    var fields = b.rows || [["cost", "Cost"], ["source", "Source code"], ["means", "What it means"], ["examples", "Examples"]];
    var cells = {};
    fields.forEach(function (f) { var dt = h("dt", null, f[1]), dd = h("dd"); cells[f[0]] = dd; add(rows, dt, dd); });
    var meter = h("div", "li-meter", "<span></span>");
    add(card, name, meter, rows, free);
    var last = null;
    function show(i) {
      var s = b.stops[i];
      name.innerHTML = s.name;
      meter.firstChild.style.width = Math.round(i / Math.max(1, n - 1) * 100) + "%";
      fields.forEach(function (f) {
        var v = s[f[0]] || "—", dd = cells[f[0]];
        if (dd._v !== v) { dd._v = v; dd.innerHTML = notes(v); if (last !== null) { dd.classList.remove("flash"); void dd.offsetWidth; dd.classList.add("flash"); } }
      });
      free.innerHTML = s.free ? notes(s.free) : "";
      free.classList.toggle("on", !!s.free);
      each(ticks.children, function (t, j) { t.classList.toggle("on", j === i); });
      range.setAttribute("aria-valuetext", s.name.replace(/<[^>]+>/g, ""));
      last = i;
    }
    range.addEventListener("input", function () { show(+range.value); });
    add(w, top, card);
    show(0);
    return w;
  };

  /* ---- a small Settings window: choose an instruction and watch it done, or try it yourself (3.2) */
  B.desktop = function (b) {
    var w = h("div", "desktop rv");
    var tasks = h("div", "dk-tasks"), say = h("p", "dk-say");
    say.setAttribute("aria-live", "polite");
    var win = h("div", "dk-win"), bar = h("div", "dk-bar", "<span class='dk-app'>" + (b.app || "Settings") + "</span><span class='dk-btns' aria-hidden='true'><i>–</i><i>□</i><i>×</i></span>");
    var body = h("div", "dk-body"), side = h("div", "dk-side"), pane = h("div", "dk-pane");
    var cursor = h("span", "dk-cursor", "<svg viewBox='0 0 24 24' aria-hidden='true'><path d='M5 3l14 8-6 1.6L9.6 19z'/></svg>");
    add(body, side, pane); add(win, bar, body, cursor);
    var state = {}, current = null, els = {}, menuBtns = {};
    Object.keys(b.panes).forEach(function (p) { b.panes[p].forEach(function (c) { state[c.k] = c.type === "text" ? (c.value || "") : !!c.on; }); });
    b.menu.forEach(function (m) {
      var x = button("dk-menu", m);
      x.addEventListener("click", function () { open(m); });
      menuBtns[m] = x; add(side, x);
    });
    function open(m) {
      current = m;
      each(side.children, function (x) { x.classList.toggle("on", x.textContent === m); });
      pane.innerHTML = "";
      add(pane, h("h5", null, m));
      els = {};
      b.panes[m].forEach(function (c) {
        var rowEl = h("div", "dk-row");
        if (c.type === "toggle" || c.type === "check") {
          var x = button("dk-" + c.type, "<span></span>");
          x.setAttribute("role", c.type === "toggle" ? "switch" : "checkbox");
          var lab = h("span", null, c.label);
          var sync = function () { x.setAttribute("aria-checked", state[c.k] ? "true" : "false"); if (c.k === b.darkKey) win.classList.toggle("dark", !!state[c.k]); };
          x.addEventListener("click", function () { state[c.k] = !state[c.k]; sync(); });
          sync();
          if (c.type === "check") add(rowEl, x, lab); else add(rowEl, lab, x);
          x.setAttribute("aria-label", c.label);
          els[c.k] = x;
        } else if (c.type === "text") {
          var lb = document.createElement("label"), inp = document.createElement("input");
          lb.textContent = c.label; inp.className = "dk-text"; inp.value = state[c.k]; inp.setAttribute("aria-label", c.label);
          inp.addEventListener("input", function () { state[c.k] = inp.value; });
          add(rowEl, lb, inp); els[c.k] = inp;
        } else if (c.type === "button") {
          var bt = button("dk-button", c.label);
          bt.addEventListener("click", function () { bt.classList.remove("done"); void bt.offsetWidth; bt.classList.add("done"); });
          add(rowEl, bt); els[c.k] = bt;
        }
        add(pane, rowEl);
      });
    }
    function point(el) {
      var a = win.getBoundingClientRect(), r = el.getBoundingClientRect();
      cursor.style.transform = "translate(" + (r.left - a.left + Math.min(r.width * 0.6, 40)) + "px," + (r.top - a.top + r.height * 0.55) + "px)";
      cursor.classList.add("on");
    }
    function press(el) {
      cursor.classList.remove("click"); void cursor.offsetWidth; cursor.classList.add("click");
      el.classList.add("pressed"); setTimeout(function () { el.classList.remove("pressed"); }, 250);
    }
    var busy = false;
    function run(t, x) {
      if (busy) return;
      busy = true;
      each(tasks.children, function (y) { y.classList.toggle("on", y === x); y.disabled = true; });
      say.innerHTML = t.say;
      say.classList.remove("in"); void say.offsetWidth; say.classList.add("in");
      var chain = wait(250);
      t.steps.forEach(function (s) {
        chain = chain.then(function () {
          var menu = /^menu:/.test(s.to) ? s.to.slice(5) : null;
          var el = menu ? menuBtns[menu] : els[s.to];
          if (!el) return null;
          point(el);
          return wait(700).then(function () {
            press(el);
            if (menu) { open(menu); return wait(450); }
            if (s.type != null) {
              el.value = ""; state[s.to] = ""; el.focus({ preventScroll: true });
              var chars = String(s.type).split(""), p = Promise.resolve();
              chars.forEach(function (ch) { p = p.then(function () { el.value += ch; state[s.to] = el.value; return wait(90); }); });
              return p.then(function () { el.blur(); return wait(300); });
            }
            if (s.set != null) { if (state[s.to] !== s.set) el.click(); return wait(450); }
            el.click();
            return wait(450);
          });
        });
      });
      chain.then(function () {
        cursor.classList.remove("on");
        busy = false;
        each(tasks.children, function (y) { y.disabled = false; });
      });
    }
    b.tasks.forEach(function (t) {
      var x = button("dk-task", t.say);
      x.addEventListener("click", function () { run(t, x); });
      add(tasks, x);
    });
    add(w, h("p", "hint dk-hint", b.hint || "Choose an instruction to watch it done, then try it yourself in the window."), tasks, win, say);
    open(b.start || b.menu[0]);
    return w;
  };

  /* ---- an installer, step by step, with the passive sentence for each step (3.3) */
  B.installer = function (b) {
    var w = h("div", "installer rv");
    var app = b.app || "the app";
    var win = h("div", "in-win"), bar = h("div", "in-bar", "<span>" + esc(app) + " Setup</span><span class='dk-btns' aria-hidden='true'><i>–</i><i>□</i><i>×</i></span>");
    var body = h("div", "in-body"), say = h("p", "in-say");
    say.setAttribute("aria-live", "polite");
    add(win, bar, body);
    var timers = [];
    function later(fn, ms) { timers.push(setTimeout(fn, reduce ? 0 : ms)); }
    function clear() { timers.forEach(clearTimeout); timers = []; }
    function bar_(label, then) {
      var p = h("div", "in-prog", "<div class='in-track'><span></span></div><small>" + label + "</small>");
      var fill = p.querySelector("span"), pct = 0;
      (function tick() {
        pct = Math.min(100, pct + (reduce ? 100 : 7 + Math.random() * 9));
        fill.style.width = pct + "%";
        if (pct < 100) later(tick, 120); else if (then) then();
      })();
      return p;
    }
    var UI = {
      check: function (s) {
        var list = h("ul", "in-checks");
        (s.checks || []).forEach(function (c, i) { var li = h("li", null, "<span class='in-tick'></span>" + c); add(list, li); later(function () { li.classList.add("ok"); }, 350 + i * 420); });
        return list;
      },
      download: function (s) { return bar_(esc(s.file || app.replace(/\s+/g, "") + "Setup.exe") + " · downloading"); },
      run: function () {
        var d = h("div", "in-ask", "<p>Do you want to allow this app to make changes to your device?</p><div><span class='in-btn'>No</span><span class='in-btn yes'>Yes</span></div>");
        later(function () { d.querySelector(".yes").classList.add("pressed"); }, 900);
        return d;
      },
      licence: function (s) {
        var d = h("div", "in-lic", "<div class='in-text'>" + (s.lines || ["END-USER LICENCE AGREEMENT", "1. This software is licensed, not sold.", "2. You may install it on up to three devices.", "3. You may not copy or resell it."]).map(function (l) { return "<p>" + l + "</p>"; }).join("") + "</div><p class='in-agree'><span class='in-box'></span> I accept the agreement</p>");
        later(function () { d.querySelector(".in-agree").classList.add("ok"); }, 1100);
        return d;
      },
      options: function (s) {
        var d = h("div", "in-opts", "<label>Install location</label><div class='in-path'>" + esc(s.path || "C:\\Program Files\\" + app) + "</div><p class='in-agree'><span class='in-box'></span> Create a desktop shortcut</p>");
        later(function () { d.querySelector(".in-agree").classList.add("ok"); }, 900);
        return d;
      },
      copy: function (s) {
        var files = s.files || ["app.exe", "core.dll", "templates/", "help/", "shortcut.lnk"], d = h("div");
        var name = h("p", "in-file mono", "");
        add(d, bar_("Copying files…"), name);
        files.forEach(function (f, i) { later(function () { name.textContent = f; }, i * 260); });
        return d;
      },
      launch: function () {
        var d = h("div", "in-launch", "<span class='in-logo'>" + esc(app.charAt(0)) + "</span><b>" + esc(app) + "</b><small>Starting…</small>");
        later(function () { d.classList.add("on"); }, 200);
        return d;
      },
      activate: function () {
        var d = h("div", "in-act", "<p class='in-agree'><span class='in-box'></span> Licence activated</p>");
        later(function () { d.querySelector(".in-agree").classList.add("ok"); }, 500);
        later(function () { add(d, bar_("Installing the latest updates…")); }, 900);
        return d;
      }
    };
    var s = stepper(b.steps.length, function (k, dir) {
      clear();
      var st = b.steps[k];
      body.innerHTML = "";
      var page = h("div", "in-page " + (dir > 0 ? "from-r" : "from-l"));
      add(page, h("h5", null, "<span>" + (k + 1) + "</span>" + st.title));
      var make = UI[st.ui];
      if (make) add(page, make(st));
      add(body, page);
      say.innerHTML = wordsIn(st.say, "in-w");
      say.classList.remove("in"); void say.offsetWidth; say.classList.add("in");
    }, b.ms || 3200);
    add(w, s.rail, win, say, s.nav);
    s.go(0);
    return w;
  };
  /* ---- RAM fills up: open apps and watch memory spill over to the much slower drive (2.1) */
  B.ramsim = function (b) {
    var w = h("div", "ramsim rv"), ram = b.ram, on = {};
    var apps = h("div", "rs-apps");
    var meters = h("div", "rs-meters");
    var status = h("p", "rs-status");
    status.setAttribute("aria-live", "polite");
    b.apps.forEach(function (a, i) {
      var c = button("rs-app", "<b>" + a.name + "</b><small>" + a.gb + " GB</small>");
      c.setAttribute("aria-pressed", "false");
      c.addEventListener("click", function () { on[i] = !on[i]; c.setAttribute("aria-pressed", on[i] ? "true" : "false"); draw(); });
      add(apps, c);
    });
    var up = button("btn sm ghost rs-up", "Upgrade to " + b.upgrade + " GB");
    up.addEventListener("click", function () { ram = ram === b.ram ? b.upgrade : b.ram; up.textContent = ram === b.ram ? "Upgrade to " + b.upgrade + " GB" : "Back to " + b.ram + " GB"; draw(); });
    meters.innerHTML = "<div class='rs-row'><span class='rs-lab'>RAM <i class='rs-cap'></i></span><div class='rs-bar ram'></div></div>" +
      "<div class='rs-row'><span class='rs-lab'>Moved to the drive</span><div class='rs-bar swap'></div></div>";
    function seg(name, gb, total, cls) { return "<span class='rs-seg " + (cls || "") + "' style='--w:" + (gb / total * 100) + "%' title='" + name + ": " + gb + " GB'>" + (gb / total > .09 ? name : "") + "</span>"; }
    function draw() {
      var list = [{ name: "System", gb: b.os, cls: "os" }].concat(b.apps.filter(function (_, i) { return on[i]; })), used = 0, inRam = [], out = [];
      list.forEach(function (a) {
        var free = Math.max(0, ram - used), fit = Math.min(a.gb, free);
        if (fit > 0) inRam.push({ name: a.name, gb: fit, cls: a.cls });
        if (a.gb > fit) out.push({ name: a.name, gb: +(a.gb - fit).toFixed(1) });
        used += a.gb;
      });
      meters.querySelector(".rs-cap").textContent = Math.min(used, ram).toFixed(1).replace(/\.0$/, "") + " / " + ram + " GB";
      meters.querySelector(".ram").innerHTML = inRam.map(function (a) { return seg(a.name, a.gb, ram, a.cls); }).join("");
      meters.querySelector(".swap").innerHTML = out.map(function (a) { return seg(a.name, a.gb, ram, "out"); }).join("");
      var over = used - ram;
      w.classList.toggle("slow", over > 0);
      status.innerHTML = over > 0
        ? "<b>RAM is full.</b> " + over.toFixed(1).replace(/\.0$/, "") + " GB had to move to the storage drive, which is much slower than RAM, so the laptop freezes, even with a fast CPU."
        : "<b>Smooth.</b> Everything fits in RAM, where the CPU can read it quickly. " + (ram - used).toFixed(1).replace(/\.0$/, "") + " GB free.";
    }
    add(w, h("p", "rs-hint", b.hint || "Open the programs one by one."), apps, meters, status, up);
    draw();
    return w;
  };

  /* ---- compare devices: bars that rearrange for each spec, with the sentence that says it (2.3) */
  B.bars = function (b) {
    var w = h("div", "bars rv"), tabs = h("div", "bc-tabs"), rows = h("div", "bc-rows"), say = h("p", "bc-say");
    say.setAttribute("aria-live", "polite");
    b.items.forEach(function (name) { add(rows, h("div", "bc-row", "<span class='bc-name'>" + name + "</span><span class='bc-track'><span class='bc-fill'></span></span><b class='bc-val'></b>")); });
    function show(k) {
      var m = b.metrics[k], max = Math.max.apply(null, m.values), best = m.better === "less" ? Math.min.apply(null, m.values) : max;
      each(tabs.children, function (t, i) { t.setAttribute("aria-selected", i === k ? "true" : "false"); });
      each(rows.children, function (r, i) {
        var v = m.values[i];
        r.querySelector(".bc-fill").style.width = (v / max * 100) + "%";
        r.querySelector(".bc-val").textContent = (m.pre || "") + v + (m.unit ? " " + m.unit : "");
        r.classList.toggle("best", v === best);
      });
      say.innerHTML = m.say + " <small>(" + (m.better === "less" ? "less is better" : "more is better") + ")</small>";
    }
    b.metrics.forEach(function (m, k) {
      var t = button("bc-tab", m.name); t.setAttribute("role", "tab");
      t.addEventListener("click", function () { show(k); });
      add(tabs, t);
    });
    tabs.setAttribute("role", "tablist");
    add(w, tabs, rows, say);
    show(0);
    return w;
  };

  /* ---- a decimal number becomes binary, then four bits at a time become hex (4.1) */
  B.convert = function (b) {
    var w = h("div", "conv rv");
    var inp = h("input"); inp.type = "number"; inp.min = 0; inp.max = 255; inp.value = b.start || 200; inp.setAttribute("aria-label", "A decimal number from 0 to 255");
    var top = h("label", "cv-in", "<span>Decimal</span>"); add(top, inp);
    var bitsRow = h("div", "cv-bits"), nib = h("div", "cv-nib"), sum = h("p", "cv-sum");
    sum.setAttribute("aria-live", "polite");
    for (var i = 0; i < 8; i++) add(bitsRow, h("span", "cv-bit", "<small>" + Math.pow(2, 7 - i) + "</small><b>0</b>"));
    function draw() {
      var v = Math.max(0, Math.min(255, Math.floor(+inp.value || 0)));
      var bin = ("00000000" + v.toString(2)).slice(-8), parts = [];
      each(bitsRow.children, function (c, i) {
        var bit = bin[i], was = c.querySelector("b").textContent;
        c.querySelector("b").textContent = bit;
        c.classList.toggle("on", bit === "1");
        if (was !== bit && !reduce) { c.classList.remove("flip"); void c.offsetWidth; c.classList.add("flip"); }
        if (bit === "1") parts.push(Math.pow(2, 7 - i));
      });
      var hi = bin.slice(0, 4), lo = bin.slice(4), hx = function (q) { return parseInt(q, 2).toString(16).toUpperCase(); };
      nib.innerHTML = "<span class='cv-q'><code>" + hi + "</code><i>→</i><b>" + hx(hi) + "</b><small>" + parseInt(hi, 2) + "</small></span>" +
        "<span class='cv-q'><code>" + lo + "</code><i>→</i><b>" + hx(lo) + "</b><small>" + parseInt(lo, 2) + "</small></span>" +
        "<span class='cv-res'>hex <b>0x" + hx(hi) + hx(lo) + "</b> · octal <b>" + v.toString(8) + "<sub>8</sub></b></span>";
      sum.innerHTML = v ? v + " = " + parts.join(" + ") + " → binary <b>" + bin + "</b>" : "0 is 00000000 in binary.";
    }
    inp.addEventListener("input", draw);
    add(w, top, bitsRow, h("p", "cv-note", "Each group of four bits is one hex digit:"), nib, sum);
    draw();
    return w;
  };

  /* ---- one sentence becomes another; the words that change light up (1.1 audience, 3.3 passive) */
  B.morph = function (b) {
    var w = h("div", "morph rv" + (b.skin === "screens" ? " mo-screens" : "")), k = 0, side = 0;
    /* skin "screens": the text sits on the screen each audience sees (b.frames: a title for each side) */
    var frame = b.skin === "screens" ? h("div", "mo-frame") : null, fbar = frame ? h("div", "mo-fbar") : null, fbtn = frame ? h("div", "mo-fbtn") : null;
    var head = h("div", "mo-head"), text = h("p", "mo-text"), note = h("p", "mo-note");
    text.setAttribute("aria-live", "polite");
    var sw = button("mo-switch", "");
    var next = b.pairs.length > 1 ? button("btn sm ghost", "Next example →") : null;
    function words(s) { return s.split(/(\s+)/); }
    /* the words of `to` that are not in `from`, by a longest-common-subsequence on words */
    function changed(from, to) {
      var A = from.split(/\s+/), Bw = to.split(/\s+/), n = A.length, m = Bw.length, L = [];
      for (var i = 0; i <= n; i++) { L[i] = []; for (var j = 0; j <= m; j++) L[i][j] = 0; }
      for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) L[i][j] = A[i] === Bw[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
      var keep = {}; i = 0; j = 0;
      while (i < n && j < m) { if (A[i] === Bw[j]) { keep[j] = true; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
      return keep;
    }
    function draw(animate) {
      var pr = b.pairs[k], from = pr.texts[1 - side], to = pr.texts[side], keep = animate ? changed(from, to) : null, n = 0;
      /* before the first switch nothing has changed yet: no highlights */
      if (!keep) { keep = {}; to.split(/\s+/).forEach(function (_, j) { keep[j] = true; }); }
      text.innerHTML = to.split(/\s+/).map(function (wd, j) { return keep[j] ? esc(wd) : "<mark class='mo-chg' style='--d:" + (n++ * 40) + "ms'>" + esc(wd) + "</mark>"; }).join(" ");
      if (animate && !reduce) { text.classList.remove("in"); void text.offsetWidth; text.classList.add("in"); }
      note.innerHTML = pr.notes ? pr.notes[side] : "";
      head.innerHTML = "<span class='" + (side === 0 ? "on" : "") + "'>" + b.labels[0] + "</span><span class='" + (side === 1 ? "on" : "") + "'>" + b.labels[1] + "</span>";
      sw.textContent = "Switch to “" + b.labels[1 - side] + "”";
      if (frame) {
        frame.className = "mo-frame side-" + side;
        fbar.innerHTML = "<i></i><i></i><i></i><span>" + ((b.frames || [])[side] || b.labels[side]) + "</span>";
        fbtn.innerHTML = side === 1 ? "<span class='in-btn yes'>Try again</span>" : "";
        if (animate && !reduce) { frame.classList.remove("swap"); void frame.offsetWidth; frame.classList.add("swap"); }
      }
    }
    sw.addEventListener("click", function () { side = 1 - side; draw(true); });
    if (next) next.addEventListener("click", function () { k = (k + 1) % b.pairs.length; side = 0; draw(true); });
    var row = h("div", "mo-row"); add(row, sw); if (next) add(row, next);
    if (frame) { add(frame, fbar, text, fbtn); add(w, head, frame, note, row); }
    else add(w, head, text, note, row);
    draw(false);
    return w;
  };

  B.glossary = function (b) {
    var wrap = h("div", "rv");
    var tools = h("div", "gloss-tools");
    var q = h("input", "field"); q.type = "search"; q.placeholder = "Search " + b.items.length + " terms"; q.setAttribute("aria-label", "Search the glossary");
    var test = button("btn sm ghost", "Test yourself"); test.setAttribute("aria-pressed", "false");
    var ar = button("btn sm ghost", "Hide Arabic"); ar.setAttribute("aria-pressed", "true");
    add(tools, q, test, ar);
    var list = h("div", "gloss");
    var empty = h("p", "gloss-empty", "No term matches your search."); empty.hidden = true;
    b.items.forEach(function (it) {
      var c = button("gcard", notes(
        "<span class='gt'><b>" + it.term + "</b><small>" + it.cls + "</small></span>" +
        "<span class='gd'>" + it.def + (it.ex ? "<i>" + it.ex + "</i>" : "") + "</span>" +
        "<span class='ga' lang='ar' dir='rtl'>" + (it.ar || "") + "</span>"));
      c.dataset.s = (it.term + " " + it.def + " " + (it.ar || "")).toLowerCase().replace(/<[^>]+>/g, "");
      c.addEventListener("click", function (e) { if (e.target.closest(".mn")) return; if (list.classList.contains("test")) c.classList.toggle("open"); });
      add(list, c);
    });
    q.addEventListener("input", function () {
      var v = q.value.trim().toLowerCase(), shown = 0;
      each(list.children, function (c) { var ok = c.dataset.s.indexOf(v) !== -1; c.hidden = !ok; if (ok) shown++; });
      empty.hidden = shown > 0;
    });
    test.addEventListener("click", function () {
      var on = list.classList.toggle("test");
      each(list.children, function (c) { c.classList.remove("open"); });
      test.setAttribute("aria-pressed", on ? "true" : "false");
      test.textContent = on ? "Show all definitions" : "Test yourself";
    });
    ar.addEventListener("click", function () {
      var off = list.classList.toggle("no-ar");
      ar.setAttribute("aria-pressed", off ? "false" : "true");
      ar.textContent = off ? "Show Arabic" : "Hide Arabic";
    });
    add(wrap, tools, list, empty);
    if (b.note) add(wrap, h("p", "hint", b.note));
    return wrap;
  };

  /* ------------------------------------------------------------------ page */
  var visible = function () { return L.scenes.map(function (s, i) { return i; }).filter(function (i) { return !(document.body.classList.contains("no-instr") && L.scenes[i].extra); }); };

  /* marks content that is not in the lecture slides (it comes from the study guide) */
  function plusTag() { return "<span class='plus-tag'>" + svg("plus") + "Extra · not in the slides</span>"; }

  /* ------------------------------------------------------------------ the owner's trace tool
     Click, on this page, each gap that looks wider in the leaked screenshot; the accounts whose marks match
     every click are listed. "Show marks" puts one account's marks on the page and highlights them. */
  function tracer() {
    var users = traceData.users, picks = [], targets = markTargets();
    var hl = window.CSS && CSS.highlights && window.Highlight ? CSS.highlights : null;
    var panel = h("aside", "trace");
    panel.setAttribute("aria-label", "Trace a screenshot");
    panel.innerHTML = "<div class='trace-head'><b>Trace a screenshot</b><button type='button' class='trace-x' data-t='min' aria-label='Minimise'>–</button></div>" +
      "<div class='trace-body'><p>In the screenshot, find a gap between two words that is a little wider than the gaps around it; most paragraphs have one. Click the same gap on this page. Each gap you add narrows the list.</p>" +
      "<ol class='trace-picks'></ol><p class='trace-count' aria-live='polite'></p><ul class='trace-list'></ul>" +
      "<label class='trace-show'>Show one account's marks<select><option value=''>None</option>" +
      users.map(function (u) { return "<option value='" + esc(u.mark) + "'>" + esc(u.username) + "</option>"; }).join("") + "</select></label>" +
      "<div class='trace-row'><button type='button' class='btn sm ghost' data-t='clear'>Clear clicks</button><button type='button' class='btn sm ghost' data-t='out'>Close the tool</button></div></div>";
    document.body.appendChild(panel);
    function esc(x) { return String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "&#39;").replace(/"/g, "&quot;"); }
    function rangeAt(g, pos) { var t = nodeAt(g, pos); if (!t) return null; var r = document.createRange(); r.setStart(t.n, t.o); r.setEnd(t.n, t.o + 1); return r; }
    function paintPicks() {
      if (!hl) return;
      var rs = [];
      picks.forEach(function (p) { var g = gapsOf(targets[p.idx]); var r = rangeAt(g, g.list[p.gap]); if (r) rs.push(r); });
      hl.set("trace-pick", new Highlight(...rs));
    }
    function draw() {
      panel.querySelector(".trace-picks").innerHTML = picks.map(function (p, i) {
        return "<li><span>§" + p.sec + " · …" + esc(p.label) + "…</span><button type='button' data-rm='" + i + "' aria-label='Remove'>×</button></li>";
      }).join("");
      var match = users.filter(function (u) { return picks.every(function (p) { return gapIndex(u.mark, p.idx, p.count) === p.gap; }); });
      panel.querySelector(".trace-count").textContent = !picks.length ? users.length + " accounts. Click a wide gap to start." :
        match.length === 1 ? "One account matches." : match.length + " of " + users.length + " accounts match.";
      panel.querySelector(".trace-list").innerHTML = picks.length && match.length <= 25 ? match.map(function (u) { return "<li>" + esc(u.username) + "</li>"; }).join("") : "";
      paintPicks();
    }
    var caret = function (x, y) {
      if (document.caretRangeFromPoint) { var r = document.caretRangeFromPoint(x, y); return r ? { n: r.startContainer, o: r.startOffset } : null; }
      if (document.caretPositionFromPoint) { var c = document.caretPositionFromPoint(x, y); return c ? { n: c.offsetNode, o: c.offset } : null; }
      return null;
    };
    app.addEventListener("click", function (ev) {
      var at = caret(ev.clientX, ev.clientY);
      if (!at || at.n.nodeType !== 3) return;
      var idx = -1;
      for (var i = 0; i < targets.length; i++) if (targets[i].contains(at.n)) idx = i;
      if (idx === -1) return;
      var g = gapsOf(targets[idx]);
      if (g.list.length < MIN_GAPS) return;
      var base = -1;
      g.nodes.forEach(function (x) { if (x.n === at.n) base = x.at; });
      if (base === -1) return;
      var pos = base + at.o, best = 0;
      g.list.forEach(function (q, k) { if (Math.abs(q - pos) < Math.abs(g.list[best] - pos)) best = k; });
      if (Math.abs(g.list[best] - pos) > 2) return; /* not near a gap */
      ev.preventDefault();
      ev.stopPropagation();
      var q = g.list[best], from = g.full.lastIndexOf(" ", q - 1), to = g.full.indexOf(" ", q + 1);
      var label = g.full.slice(from + 1, to === -1 ? undefined : to).replace(/\s/, " ⟷ ");
      var scene = targets[idx].closest(".scene");
      picks = picks.filter(function (p) { return p.idx !== idx; });
      picks.push({ idx: idx, gap: best, count: g.list.length, label: label, sec: scene ? +scene.dataset.i + 1 : "?" });
      draw();
    }, true);
    panel.addEventListener("click", function (ev) {
      var b = ev.target.closest("button");
      if (!b) return;
      if (b.dataset.rm) { picks.splice(+b.dataset.rm, 1); draw(); }
      else if (b.dataset.t === "clear") { picks = []; draw(); }
      else if (b.dataset.t === "out") { sessionStorage.removeItem(TRACE_KEY); location.href = location.pathname; }
      else if (b.dataset.t === "min") { panel.classList.toggle("is-min"); }
    });
    panel.querySelector("select").addEventListener("change", function () {
      var on = setMarks(this.value || null);
      if (hl) {
        var rs = [];
        on.forEach(function (m) { var r = rangeAt(m.g, m.pos); if (r) rs.push(r); });
        hl.set("trace-mark", new Highlight(...rs));
      }
      paintPicks();
    });
    draw();
  }

  function build() {
    document.title = "Lecture " + L.code + ": " + L.short + " — Forlab";
    /* replace the "Opening the lecture…" card, keeping the buttons the site placed in its top bar */
    var keep = document.getElementById("forlab-account"), keepAdmin = document.getElementById("forlab-admin-link");
    app.innerHTML = "";

    var bar = h("header", "bar");
    bar.innerHTML = "<div class='bar-in'><a class='logo' href='https://forlab.me'>For<i>Lab</i>.</a>" +
      "<nav class='crumb' aria-label='Breadcrumb'><a class='hide-s' href='../'>English for Computing</a><span class='sep hide-s'>/</span><b>Lecture " + L.code + "</b></nav>" +
      "<button class='bar-btn' id='findBtn' type='button' aria-label='Find' aria-expanded='false' aria-controls='findBox' title='Find in this lecture ( / )'>" + svg("search") + "<span class='hide-s'>Find</span></button>" +
      "<button class='bar-btn' id='menuBtn' type='button' aria-expanded='false' aria-controls='side'>" + svg("menu") + "Contents</button>" +
      "<a class='bar-btn hide-s' href='../'>All lectures</a></div><div class='bar-progress'><span id='prog'></span></div>";
    add(app, bar);
    if (keepAdmin) bar.querySelector(".bar-in").appendChild(keepAdmin); /* the Admin button, for admin accounts */
    if (keep) bar.querySelector(".bar-in").appendChild(keep);

    var shell = h("div", "shell");
    var side = h("aside", "side"); side.id = "side"; side.setAttribute("aria-label", "Lecture contents");
    var back = h("a", "side-back", "← All lectures"); back.href = "../";
    add(side, back, h("h2", null, "In this lecture"));
    var toc = h("ol", "toc");
    L.scenes.forEach(function (s, i) {
      var li = h("li", s.extra ? "is-extra" : null);
      var a = h("a", null, "<span class='tn'><span>" + pad(i + 1) + "</span></span><span>" + (s.nav || s.title) + "</span>");
      a.href = "#s" + (i + 1); a.dataset.i = i;
      add(li, a); add(toc, li);
    });
    var tq = h("li", "tq"); var tqa = h("a", null, "<span class='tn'><span>★</span></span><span>Final quiz</span>"); tqa.href = "#quiz"; tqa.dataset.i = "quiz";
    add(tq, tqa); add(toc, tq);
    /* a lecture with its own summary page (L.summaryPage, e.g. "summary/") lists it last */
    if (L.summaryPage) {
      var tsp = h("li", "tsp"); var tspa = h("a", null, "<span class='tn'><span>◆</span></span><span>Summary page</span>"); tspa.href = L.summaryPage;
      add(tsp, tspa); add(toc, tsp);
    }
    add(side, toc);

    var tools = h("div", "side-tools");
    var sw = h("label", "switch", "<input type='checkbox' id='instrSw' checked><span class='tr'></span><span><b>Show lecture instructions</b>Class activities and the “What to do” steps from the slides. Turn off to keep only the material to revise.</span>");
    add(tools, sw);
    var sw2 = h("label", "switch", "<input type='checkbox' id='notesSw' checked><span class='tr'></span><span><b>Study notes</b>Highlight words that carry a note.</span>");
    add(tools, sw2);
    add(side, tools);
    var panel = h("div", "prog-panel",
      "<h2>Your progress</h2><div class='pbar' aria-hidden='true'><span id='pBar'></span></div>" +
      "<dl><dt>Sections</dt><dd id='pSec'></dd><dt>Practice</dt><dd id='pPrac'></dd><dt>Quiz</dt><dd id='pQuiz'></dd></dl>" +
      "<p id='pStatus' class='pstatus'></p><button type='button' id='resetBtn'>Reset this lecture</button>");
    add(side, panel);

    var main = h("main");
    main.id = "main";
    var hero = h("section", "hero");
    var mins = Math.max(10, Math.round(L.scenes.length * 2.2 / 5) * 5);
    add(hero, h("div", "eyebrow", "English for Computing · Week " + L.week + " · Lecture " + L.code),
      h("h1", null, L.title), h("p", "intro", L.intro));
    var facts = h("ul", "facts",
      "<li>" + svg("list") + L.scenes.length + " sections</li><li>" + svg("clock") + "about " + mins + " minutes</li><li>" + svg("check") + QUIZ_SIZE + "-question quiz</li><li class='ref-li' title='Your reader reference'><span class='ref-code'></span></li>");
    add(hero, facts);
    var cta = h("div", "cta");
    var start = h("a", "btn", "Start the lecture"); start.href = "#s1"; start.id = "startBtn";
    var toQuiz = h("a", "btn ghost", "Go to the quiz"); toQuiz.href = "#quiz";
    add(cta, start, toQuiz);
    add(hero, cta);

    var out = h("div", "outcomes rv");
    add(out, h("h2", null, "By the end, you will be able to"));
    var ol = h("ol");
    L.outcomes.forEach(function (o) { add(ol, h("li", null, "<span>" + o + "</span>")); });
    add(out, ol);
    add(hero, out);
    if (L.guide) add(hero, h("div", "legend-note rv", svg("pencil") + "<span>Words marked <span class='mn' tabindex='0' role='button' data-note='Like this. Notes come from the Quiz 1 study guide: extra explanations, Arabic meanings and memory tricks.'>like this</span> carry a note from the study guide. Hover over them, tap them, or focus them with the keyboard.</span>"));
    if (L.guide) add(hero, h("div", "legend-plus rv", plusTag() + "<span>marks material that the study guide adds to the lecture slides.</span>"));
    add(main, hero);

    L.scenes.forEach(function (s, i) {
      var sec = h("section", "scene" + (s.extra ? " is-extra" : ""));
      sec.id = "s" + (i + 1); sec.dataset.i = i;
      var top = h("div", "scene-top rv", "<span class='scene-num'>" + pad(i + 1) + "</span>" + (s.kicker ? "<span class='scene-kicker'>" + s.kicker + "</span>" : "") +
        (s.extra ? "<span class='tag-extra'>Optional</span>" : ""));
      add(sec, top, h("h2", "rv", s.title));
      s.blocks.forEach(function (b, j) {
        /* a kind of block this version of the engine does not know (newer content, an older cached engine) is left out */
        if (!B[b.t]) { if (window.console) console.warn("Unknown block type: " + b.t); return; }
        var wrap = h("div", "block" + (b.plus ? " is-plus" : "") + (b.t === "callout" && b.tone === "todo" ? " is-instr" : ""));
        if (b.plus) wrap.insertAdjacentHTML("beforeend", plusTag());
        CTX = i + "." + j;
        add(wrap, B[b.t](b));
        add(sec, wrap);
      });
      var end = h("div", "sec-end");
      var mark = button("mark", ""); mark.dataset.i = i;
      var nextI = i + 1 < L.scenes.length ? "#s" + (i + 2) : "#quiz";
      var cont = h("a", "next", (i + 1 < L.scenes.length ? "Next section" : "Final quiz") + svg("arrow")); cont.href = nextI; cont.dataset.next = i;
      add(end, mark, h("span", "ref-code"), cont);
      add(sec, end);
      add(main, sec);
    });

    add(main, quiz());

    /* the extra quiz: a game for this lecture, on its own page */
    /* only the Play button opens the game; the card itself is not a link */
    var game = h("section", "xq-entry", "<div><p class='k'>Game mode · Extra quiz</p><h2>Think you have mastered it?</h2>" +
      "<p>Five rounds from easy to extreme: quick questions, spot the error, a crossword, a sorting game and a final round of precise questions. Your mark appears when you hand in.</p>" +
      "<div class='dots' aria-hidden='true'><i></i><i></i><i></i><i></i><i></i></div></div><a class='play' href='extra-quiz/'>Play ▸</a>");
    game.setAttribute("aria-label", "Extra quiz");
    add(main, game);

    /* the summary page: the whole lecture on one animated page */
    if (L.summaryPage) {
      var sp = h("section", "sp-entry", "<div><p class='k'>Summary page<i class='dot' aria-hidden='true'></i></p><h2>The whole lecture on one page</h2>" +
        "<p>Everything to remember from Lecture " + L.code + ", in one short, animated page to revise from.</p></div><a class='sp-go' href='" + L.summaryPage + "'>Open the summary ▸</a>");
      sp.setAttribute("aria-label", "Summary page");
      add(main, sp);
    }

    if (L.refs) {
      var refs = h("details", "refs");
      var ul = h("ul");
      L.refs.forEach(function (r) { add(ul, h("li", null, r)); });
      add(refs, h("summary", null, "References used in this lecture"), ul);
      if (L.refsNote) add(refs, h("p", null, "<i>" + L.refsNote + "</i>"));
      add(main, refs);
    }

    var pager = h("nav", "pager");
    pager.setAttribute("aria-label", "Other lectures");
    var p = h("a", "btn ghost", L.prev ? "← " + L.prev.label : "← All lectures"); p.href = L.prev ? L.prev.href : "../";
    var n = h("a", "btn ghost", L.next ? L.next.label + " →" : "All lectures →"); n.href = L.next ? L.next.href : "../";
    add(pager, p, n);
    /* the copyright line under every lecture */
    var rights = h("p", "rights", "© " + new Date().getFullYear() + " Forlab. All rights reserved. The lecture texts, questions, notes and design may not be copied, republished or shared without permission.");
    add(main, pager, rights);

    add(shell, side, main);
    add(app, shell, h("div", "scrim"));
  }

  /* ------------------------------------------------------------------ final quiz */
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  function quiz() {
    var sec = h("section", "quiz-sec");
    sec.id = "quiz";
    var box = h("div", "quiz rv");
    add(sec, box);
    var Q = [], idx, score, missed, answered;
    /* Each attempt: QUIZ_SIZE questions from the bank. The questions not asked in the reader's last attempt come
       first, and every pick goes to the topic with the fewest questions so far, so each attempt covers the topics
       evenly; the order is new every time. */
    var LAST_Q = "forlab:efc:" + L.code + ":lastquiz";
    function drawQuiz() {
      var before = store.get(LAST_Q, []) || [], count = {}, picked = [];
      var left = shuffle(L.quiz.map(function (q, i) { return i; }));
      function topic(i) { return L.quiz[i].topic || "general"; }
      while (picked.length < QUIZ_SIZE && left.length) {
        var best = 0;
        for (var k = 1; k < left.length; k++) {
          var a = left[k], c = left[best];
          var ka = (before.indexOf(a) !== -1) * 1000 + (count[topic(a)] || 0), kc = (before.indexOf(c) !== -1) * 1000 + (count[topic(c)] || 0);
          if (ka < kc) best = k;
        }
        var i = left.splice(best, 1)[0];
        count[topic(i)] = (count[topic(i)] || 0) + 1;
        picked.push(i);
      }
      store.set(LAST_Q, picked);
      return shuffle(picked).map(function (i) { return L.quiz[i]; });
    }

    function start() {
      Q = drawQuiz();
      idx = 0; score = 0; missed = []; answered = false;
      box.innerHTML = "";
      add(box, h("div", "eyebrow", "Final quiz · Lecture " + L.code), h("h2", null, "Check what you learned"),
        h("p", "qintro", Q.length + " questions on the content of this lecture, with the explanation after every answer. Keyboard: <kbd>A</kbd>–<kbd>D</kbd> to answer, <kbd>Enter</kbd> for the next question."));
      var pips = h("div", "pips");
      Q.forEach(function () { add(pips, h("span", "pip")); });
      add(box, pips);
      var slot = h("div"); slot.id = "qslot";
      add(box, slot);
      show();
    }

    function show() {
      var q = Q[idx];
      answered = false;
      var slot = box.querySelector("#qslot");
      var pips = box.querySelectorAll(".pip");
      pips[idx].classList.add("now");
      slot.innerHTML = "";
      var card = h("div", "qcard");
      add(card, h("div", "qcount", "Question " + (idx + 1) + " of " + Q.length), h("p", "qtext", q.q));
      var opts = h("div", "qopts");
      var order = shuffle(q.options.map(function (_, i) { return i; }));
      order.forEach(function (oi, pos) {
        var btn = button("qopt", "<span class='k'>" + "ABCD".charAt(pos) + "</span><span>" + q.options[oi] + "</span>");
        btn.addEventListener("click", function () {
          if (answered) return;
          answered = true;
          var ok = oi === q.answer;
          each(opts.children, function (x, xi) {
            x.disabled = true;
            if (order[xi] === q.answer) x.classList.add("correct"); else if (x !== btn) x.classList.add("dim");
          });
          if (ok) score++; else { btn.classList.add("wrong"); missed.push({ q: q }); }
          pips[idx].classList.remove("now");
          pips[idx].classList.add(ok ? "ok" : "no");
          var fb = h("div", "qfb" + (ok ? "" : " no"), "<b>" + (ok ? "Correct." : "Not quite.") + "</b> " + q.why);
          fb.setAttribute("role", "status");
          var nav = h("div", "qnav", "<span></span>");
          var next = button("btn", idx === Q.length - 1 ? "See my result" : "Next question");
          next.id = "qnext";
          next.addEventListener("click", function () { idx++; if (idx < Q.length) show(); else finish(); });
          add(nav, next);
          add(card, fb, nav);
          next.focus({ preventScroll: true });
        });
        add(opts, btn);
      });
      add(card, opts);
      add(slot, card);
    }

    function finish() {
      var slot = box.querySelector("#qslot");
      slot.innerHTML = "";
      var pct = score / Q.length;
      var C = 2 * Math.PI * 56;
      var msg = pct === 1 ? ["Full marks.", "Every answer was correct."]
        : pct >= 0.8 ? ["Well done.", "You know this lecture well. Check the points below before you move on."]
        : pct >= 0.5 ? ["A fair start.", "Go over the points below, reread those parts of the lecture, and try again."]
        : ["Not there yet.", "Work through the lecture once more, then retry. The explanations below show what to look for."];
      var res = h("div", "result");
      res.innerHTML = "<svg class='ring' viewBox='0 0 132 132' aria-hidden='true'><circle class='tr' cx='66' cy='66' r='56'/><circle class='fg' cx='66' cy='66' r='56' stroke-dasharray='" + C + "' stroke-dashoffset='" + C + "'/><text x='66' y='66'>" + score + "/" + Q.length + "</text></svg>" +
        "<div><h3>" + msg[0] + "</h3><p>You scored <b>" + score + " out of " + Q.length + "</b>. " + msg[1] + "</p></div>";
      add(slot, res);
      setTimeout(function () { res.querySelector(".fg").style.strokeDashoffset = C * (1 - pct); }, 80);
      if (missed.length) {
        var rev = h("div", "review");
        add(rev, h("h4", null, "Points to review"));
        missed.forEach(function (m) {
          add(rev, h("div", "rev", "<div class='rq'>" + m.q.q + "</div><div class='ra'>✓ " + m.q.options[m.q.answer] + "</div><div class='rw'>" + m.q.why + "</div>"));
        });
        add(slot, rev);
      }
      var end = h("div", "qend");
      var again = button("btn", "Try again");
      again.addEventListener("click", function () { start(); sec.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); });
      add(end, again);
      var nx = h("a", "btn alt", L.next ? "Next: " + L.next.label : "Back to all lectures");
      nx.href = L.next ? L.next.href : "../";
      add(end, nx);
      add(slot, end);
      var prev = quizRecord() || { best: 0, attempts: 0 };
      state.items.q = { v: { best: Math.max(prev.best, score), last: score, attempts: prev.attempts + 1, total: Q.length }, at: stamp() };
      save();
      if (score / Q.length < PASS) add(slot, h("p", "qhint", "To complete this lecture you need " + Math.ceil(Q.length * PASS) + " or more out of " + Q.length + "."));
    }

    document.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      var r = box.getBoundingClientRect();
      if (r.bottom < 80 || r.top > window.innerHeight - 80) return;
      var k = e.key.toLowerCase();
      var pos = "abcd".indexOf(k);
      if (pos === -1 && /^[1-4]$/.test(k)) pos = +k - 1;
      var optsEl = box.querySelectorAll(".qopt");
      if (pos !== -1 && k.length === 1 && optsEl[pos] && !optsEl[pos].disabled) { e.preventDefault(); optsEl[pos].click(); }
    });

    start();
    return sec;
  }

  /* ------------------------------------------------------------------ study-note popover */
  function popovers() {
    var pop = h("div", "pop"); pop.id = "pop"; pop.setAttribute("role", "tooltip");
    document.body.appendChild(pop);
    var cur = null, hideT = null;
    function place(el) {
      var r = el.getBoundingClientRect();
      var pw = pop.offsetWidth, ph = pop.offsetHeight;
      var x = Math.max(12, Math.min(r.left + r.width / 2 - pw / 2, document.documentElement.clientWidth - pw - 12));
      var above = r.top - ph - 12 > 60;
      pop.classList.toggle("below", !above);
      pop.style.left = (x + window.scrollX) + "px";
      pop.style.top = ((above ? r.top - ph - 10 : r.bottom + 10) + window.scrollY) + "px";
      pop.style.setProperty("--ax", Math.max(14, Math.min(r.left + r.width / 2 - x - 5, pw - 24)) + "px");
    }
    function show(el) {
      if (document.body.classList.contains("notes-off")) return;
      clearTimeout(hideT);
      if (cur && cur !== el) cur.classList.remove("open");
      cur = el;
      pop.innerHTML = el.dataset.note;
      pop.dir = "auto";
      el.classList.add("open");
      el.setAttribute("aria-describedby", "pop");
      place(el);
      pop.classList.add("show");
    }
    var pinned = false;
    function hide(now) {
      clearTimeout(hideT);
      hideT = setTimeout(function () {
        pop.classList.remove("show");
        pinned = false;
        if (cur) { cur.classList.remove("open"); cur.removeAttribute("aria-describedby"); cur = null; }
      }, now ? 0 : 140);
    }
    function mnOf(e) { return e.target.closest ? e.target.closest(".mn") : null; }
    function inPop(e) { return e.target.closest ? e.target.closest(".pop") : null; }
    /* hover and keyboard focus preview a note; a click or tap pins it until the next click elsewhere */
    document.addEventListener("mouseover", function (e) { var m = mnOf(e); if (m && !(pinned && cur !== m)) show(m); else if (inPop(e)) clearTimeout(hideT); });
    document.addEventListener("mouseout", function (e) { if (!pinned && (mnOf(e) || inPop(e))) hide(false); });
    document.addEventListener("focusin", function (e) { var m = mnOf(e); if (m && !pinned) show(m); });
    document.addEventListener("focusout", function (e) { if (!pinned && mnOf(e)) hide(false); });
    document.addEventListener("click", function (e) {
      var m = mnOf(e);
      if (m) {
        e.preventDefault();
        if (pinned && cur === m) hide(true); else { show(m); pinned = true; }
      } else if (!inPop(e)) hide(true);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") hide(true);
      var m = mnOf(e);
      if (m && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); if (pinned && cur === m) hide(true); else { show(m); pinned = true; } }
    });
    window.addEventListener("scroll", function () { if (cur) hide(true); }, { passive: true });
    window.addEventListener("resize", function () { if (cur) place(cur); });
  }

  /* a themed in-page dialog (theme.js); falls back to the browser's own if that script is missing */
  function ask(o) { return window.ForlabUI ? window.ForlabUI.confirm(o) : Promise.resolve(window.confirm(o.message)); }

  /* ------------------------------------------------------------------ find
     Searches the text of this lecture and steps through the matches. A term that is not here is looked up
     in the other lectures, whose content files are fetched once and read without being rendered. */
  var LECTURE_CODES = ["1.1", "1.2", "1.3", "2.1", "2.2", "2.3", "3.1", "3.2", "3.3", "4.1"];
  /* "Start the lecture", "Continue", "Next section" and the contents can point at a section that is hidden while
     "Show lecture instructions" is off; they then go to the nearest section that is shown, after it if possible. */
  function shownFrom(n, onward) {
    var i, s;
    for (i = n; i <= L.scenes.length; i++) { s = document.getElementById("s" + i); if (s && s.offsetParent !== null) return s; }
    /* past the last shown section ("Next section" before a hidden Summary) the way on is the quiz */
    if (onward) return document.getElementById("quiz");
    for (i = n - 1; i >= 1; i--) { s = document.getElementById("s" + i); if (s && s.offsetParent !== null) return s; }
    return null;
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[href^='#s']") : null;
    var m = a && a.getAttribute("href").match(/^#s(\d+)$/);
    if (!m) return;
    var want = document.getElementById("s" + m[1]);
    if (!want || want.offsetParent !== null) return;
    var to = shownFrom(+m[1], true);
    if (!to) return;
    e.preventDefault();
    if (location.hash === "#" + to.id) to.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    else location.hash = "#" + to.id;
  }, true);

  /* ------------------------------------------------------------------ one box around a run of text
     Find's matches and the reader's highlights are drawn by wrapping the text in one element. When the run starts
     or ends inside a bold or italic part ("nor|mal **bo|ld**"), that part is cut in two at the edge (both halves
     keep data-cut), so a single element holds the whole run and the box is one piece. unwrap() puts the halves
     back together. Runs never cross a paragraph, item or cell: blockOf() tells where one ends. */
  var INLINE = { A: 1, B: 1, STRONG: 1, I: 1, EM: 1, U: 1, S: 1, SMALL: 1, SUB: 1, SUP: 1, CODE: 1, KBD: 1, MARK: 1, ABBR: 1, Q: 1, BDI: 1, BDO: 1, TIME: 1, DFN: 1, VAR: 1, SAMP: 1 };
  function inlineEl(el) { return !!el && el.nodeType === 1 && (INLINE[el.tagName] || (el.tagName === "SPAN" && !el.classList.contains("qt") && !el.classList.contains("ans"))); }
  function blockOf(el) { while (el && el !== main && inlineEl(el)) el = el.parentNode; return el; }
  var Wrap = window.ForlabWrap = {
    blockOf: blockOf,
    /* wrap the text from (n0, a) to (n1, b) in el; false when it cannot be done in one piece */
    wrap: function (n0, a, n1, b, el) {
      var r = document.createRange();
      try { r.setStart(n0, a); r.setEnd(n1, b); } catch (err) { return false; }
      if (r.collapsed) return false;
      var common = r.commonAncestorContainer;
      if (common.nodeType !== 1) common = common.parentNode;
      var cut = [];
      for (var side = 0; side < 2; side++) {
        for (var e = (side ? n1 : n0).parentNode; e && e !== common; e = e.parentNode) {
          if (!inlineEl(e)) return false; /* the run would leave its paragraph */
          cut.push(e);
        }
      }
      cut.forEach(function (e) { e.setAttribute("data-cut", ""); });
      el.appendChild(r.extractContents());
      r.insertNode(el);
      /* a part cut exactly at its edge leaves an empty shell behind */
      [el.previousSibling, el.nextSibling].forEach(function (x) { if (x && x.nodeType === 1 && x.hasAttribute("data-cut") && !x.textContent) x.parentNode.removeChild(x); });
      Array.prototype.forEach.call(el.querySelectorAll("[data-cut]"), function (x) { if (!x.textContent) x.parentNode.removeChild(x); });
      return true;
    },
    /* take the wrappers away and join every part that was cut back into one */
    unwrap: function (list) {
      var parents = [];
      Array.prototype.forEach.call(list, function (w) {
        var p = w.parentNode;
        if (!p) return;
        while (w.firstChild) p.insertBefore(w.firstChild, w);
        p.removeChild(w);
        if (parents.indexOf(p) === -1) parents.push(p);
      });
      var same = function (a, b) { return a && b && a.nodeType === 1 && b.nodeType === 1 && a.tagName === b.tagName && a.className === b.className && a.getAttribute("data-note") === b.getAttribute("data-note") && a.hasAttribute("data-cut") && b.hasAttribute("data-cut"); };
      parents.forEach(function (p) {
        var again = true;
        while (again) {
          again = false;
          Array.prototype.forEach.call(p.querySelectorAll("[data-cut]"), function (x) {
            var prev = x.previousSibling;
            while (prev && prev.nodeType === 3 && prev.nodeValue === "") prev = prev.previousSibling;
            if (x.parentNode && same(prev, x)) { while (x.firstChild) prev.appendChild(x.firstChild); x.parentNode.removeChild(x); prev.normalize(); again = true; }
          });
        }
        /* a part that is whole again, and not inside another highlight, loses the marker: the page is as it was */
        Array.prototype.forEach.call(p.querySelectorAll("[data-cut]"), function (x) {
          var prev = x.previousSibling, next = x.nextSibling;
          if (x.closest("span.un, mark.find-hit") || same(prev, x) || same(x, next)) return;
          var twin = function (n) { return n && n.nodeType === 1 && n.matches && n.matches("span.un, mark.find-hit"); };
          if (twin(prev) || twin(next)) return; /* its other half is still inside a neighbouring highlight */
          x.removeAttribute("data-cut");
        });
        p.normalize();
      });
    }
  };

  function finder() {
    var main = document.getElementById("main"), btn = document.getElementById("findBtn");
    var box = h("div", "find");
    box.id = "findBox"; box.hidden = true; box.setAttribute("role", "search");
    box.innerHTML = "<div class='find-row'>" + svg("search") +
      "<input type='search' placeholder='Find in this lecture' aria-label='Find in this lecture' autocomplete='off' spellcheck='false'>" +
      "<span class='find-count' aria-live='polite'></span>" +
      "<button type='button' data-f='prev' aria-label='Previous match'>" + svg("up") + "</button>" +
      "<button type='button' data-f='next' aria-label='Next match'>" + svg("down") + "</button>" +
      "<button type='button' data-f='close' aria-label='Close find'>" + svg("close") + "</button></div><div class='find-more' hidden></div>";
    document.body.appendChild(box);
    var input = box.querySelector("input"), count = box.querySelector(".find-count"), more = box.querySelector(".find-more");
    var hits = [], cur = -1, term = "", timer = null, library = null, run = 0;

    function plain(html) { var d = document.createElement("div"); d.innerHTML = html; return d.textContent; }
    function unmark() {
      /* put back exactly what was there: a mark can hold bold or italic parts as well as text */
      Wrap.unwrap(main.querySelectorAll("mark.find-hit"));
      each(main.querySelectorAll(".find-note, .find-now"), function (e) { e.classList.remove("find-note", "find-now"); });
      hits = []; cur = -1;
    }
    /* text the reader cannot see, or should not be shown early, is left out */
    function skip(el) {
      /* the page's own drawings and their captions (the computer case, the word-processor window) are pictures,
         not lecture text, and the search across lectures does not have them either */
      if (el.closest("svg, script, style, .quiz-sec, .sec-end, .pager, .refs, .tally, [hidden], .gui .win, p.cap, .bits, .cv-sum")) return true;
      /* the animated blocks: only what they show before the reader does anything (the search across lectures has
         the same), not their hints, their answers or the screens that change as they play */
      if (el.closest(".sg-n, .sg-fix, .sg-gap, .sg-hint, .so-hint, .so-fb, .xp-mean, .xp-part small, .xp-part em, .xp-tip, .st-stage, .st-rail, .st-nav, .ro-back, .ro-front small, .ro-nav, .ds-out, .ds-key, .li-card, .li-ends, .dk-hint, .dk-win, .dk-say, .in-win, .in-say, .mo-fbar, .mo-fbtn")) return true;
      var why = el.closest(".why");
      if (why && !why.classList.contains("show")) return true;
      return document.body.classList.contains("no-instr") && !!el.closest(".scene.is-extra, .block.is-instr");
    }
    /* a match can run across bold or italic parts of one line ("<b>FIRM</b>ware", "ap<b>PLI</b>cation") but never
       from one paragraph, item or cell into the next (blockOf, above) */
    function mark(q) {
      unmark();
      var walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT, null), node, runs = [], run = null;
      while ((node = walker.nextNode())) {
        if (!node.parentNode || !node.nodeValue || skip(node.parentNode)) { run = null; continue; }
        var blk = blockOf(node.parentNode);
        if (!run || run.blk !== blk) { run = { blk: blk, nodes: [], text: "" }; runs.push(run); }
        run.nodes.push({ n: node, at: run.text.length });
        run.text += node.nodeValue.replace(/\u2004/g, " ").toLowerCase();
      }
      /* every match, as the pieces of text it covers (one piece, or several across bold / italic parts) */
      var slices = [];
      runs.forEach(function (r) {
        var i = r.text.indexOf(q);
        while (i !== -1 && hits.length + slices.length < 2000) {
          var end = i + q.length, group = { marks: [] };
          r.nodes.forEach(function (t) {
            var a = Math.max(i, t.at), b = Math.min(end, t.at + t.n.nodeValue.length);
            if (a < b) slices.push({ n: t.n, s: a - t.at, e: b - t.at, group: group });
          });
          i = r.text.indexOf(q, end);
        }
      });
      /* Wrap the matches from the last to the first, so the offsets of the earlier ones stay right. A match over
         whole bold or italic parts ("licen<b>c</b>e") is wrapped in one mark; one that ends partway into such a
         part cannot be, and is marked piece by piece, drawn as one box (fh-a / fh-m / fh-z). */
      var groups = [];
      slices.forEach(function (sl) { if (groups.indexOf(sl.group) === -1) { groups.push(sl.group); sl.group.slices = []; } sl.group.slices.push(sl); });
      function wrapPiece(n, a, b) {
        var piece = n.splitText(a);
        piece.splitText(b - a);
        var m = document.createElement("mark");
        m.className = "find-hit";
        piece.parentNode.replaceChild(m, piece);
        m.appendChild(piece);
        return m;
      }
      for (var gi = groups.length - 1; gi >= 0; gi--) {
        var g = groups[gi], sl = g.slices;
        if (sl.length === 1) { g.marks = [wrapPiece(sl[0].n, sl[0].s, sl[0].e)]; continue; }
        var mk = document.createElement("mark");
        mk.className = "find-hit";
        if (Wrap.wrap(sl[0].n, sl[0].s, sl[sl.length - 1].n, sl[sl.length - 1].e, mk)) { g.marks = [mk]; continue; }
        g.marks = [];
        for (var si = sl.length - 1; si >= 0; si--) g.marks.unshift(wrapPiece(sl[si].n, sl[si].s, sl[si].e));
      }
      groups.forEach(function (g) {
        if (!g.marks.length || hits.length > 400) return;
        g.marks[0].findGroup = g.marks;
        /* a match across bold or italic parts is drawn as one box: its ends close it, the middle pieces join */
        if (g.marks.length > 1) g.marks.forEach(function (m, k) { m.classList.add(k === 0 ? "fh-a" : k === g.marks.length - 1 ? "fh-z" : "fh-m"); });
        hits.push(g.marks[0]);
      });
      /* a study note can hold the term even when the marked word does not */
      each(main.querySelectorAll(".mn[data-note]"), function (m) {
        if (skip(m) || m.querySelector("mark.find-hit")) return;
        if (plain(m.dataset.note).toLowerCase().indexOf(q) !== -1) { m.classList.add("find-note"); hits.push(m); }
      });
      hits.sort(function (a, b) { return a === b ? 0 : (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1); });
    }
    function show(i) {
      if (!hits.length) return;
      if (cur >= 0 && hits[cur]) (hits[cur].findGroup || [hits[cur]]).forEach(function (x) { x.classList.remove("find-now"); });
      cur = (i + hits.length) % hits.length;
      var hit = hits[cur];
      if (!hit.isConnected) { search(); return; }
      /* bring the match into view even when it sits in a closed answer, an unplayed dialogue or a hidden definition */
      var answer = hit.closest(".reveal-a"), item = answer && answer.closest(".reveal-item");
      if (item && !item.classList.contains("open")) item.click();
      var chat = hit.closest(".chat");
      if (chat) each(chat.children, function (b) { b.classList.add("show"); });
      var card = hit.closest(".gcard");
      if (card && card.parentNode.classList.contains("test")) card.classList.add("open");
      (hit.findGroup || [hit]).forEach(function (x) { x.classList.add("find-now"); });
      hit.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
      count.textContent = (cur + 1) + " of " + hits.length;
    }

    /* the other lectures, as plain text per section */
    /* a study note [[shown::note]]: the shown words are part of the text; the note is kept apart, between
       \u0003…\u0001 (shown) and \u0001…\u0002 (note), so it can be found without counting as text */
    function strip(s) { return String(s).replace(/\[\[([\s\S]+?)::([\s\S]+?)\]\]/g, "\u0003$1\u0001$2\u0002"); }
    function collect(v, key) {
      if (typeof v === "string") return plain(strip(v)) + " ";
      if (Array.isArray(v)) {
        /* a dialogue: [speaker, words] pairs; a typing exercise: lines of [text, kind] tokens */
        if (key === "lines") return v.map(function (line) {
          if (!Array.isArray(line)) return collect(line, "");
          if (line.every(function (x) { return typeof x === "string"; })) return line.join(" ");
          return line.map(function (tok) { return Array.isArray(tok) ? tok[0] : String(tok); }).join("");
        }).join(" ") + " ";
        if (key === "parts") return v.map(function (p) { return p[0]; }).join(" ") + " ";
        /* a table reads cell by cell, row by row, as on the page: "British English (UK) · licence · license" */
        if (key === "head" && v.every(function (c) { return typeof c === "string"; })) return v.map(function (c) { return collect(c, "").trim(); }).filter(Boolean).join(" · ") + " — ";
        if (key === "rows" && v.every(function (r) { return Array.isArray(r); })) return v.map(function (r) { return r.map(function (c) { return collect(c, "").trim(); }).filter(Boolean).join(" · "); }).filter(Boolean).join(" — ") + " ";
        /* "Next example" blocks show one pair at a time, one side at a time: what is on the page at first */
        if (key === "pairs") { var f = v[0] || {}; return f.texts ? collect(f.texts[0], "") + (f.notes ? collect(f.notes[0], "") : "") : collect(v.slice(0, 1), ""); }
        return v.map(function (x) { return collect(x, key); }).join("");
      }
      if (v && typeof v === "object") {
        /* the animated blocks: only what shows before the reader does anything (Find on the page skips the rest) */
        if (v.word && v.parts) return collect(v.word, "");
        if (v.role) return collect(v.role, "");
        if (v.name && (v.say || v.cost || v.means)) return collect(v.name, "");
        return Object.keys(v).map(function (k) {
          if (k === "t") return "g" in v ? collect(v[k], k) : "";
          if (k === "steps" && Array.isArray(v[k]) && v[k].some(function (x) { return x && typeof x === "object"; })) return "";
          return /^(tone|icon|k|color|style|cta|answer|answers|cols|plus|key|why|wrong|fix|frames|skin|panes|menu|app|start|darkKey|hint|ui|checks|file|from|to|ms)$/.test(k) ? "" : collect(v[k], k);
        }).join("");
      }
      return "";
    }
    /* a lecture as searchable sections; `raw` keeps the original case for the snippets */
    function shape(code, dir, lec) {
      return { code: code, dir: dir, short: lec.short, sections: lec.scenes.map(function (s, i) {
        /* raw: the section as it reads on the page (title, then its blocks), for the lines shown in the window;
           text: also the short name it has in the contents, so a word there finds the section too */
        var title = plain(strip(s.title)).replace(/[\u0001-\u0003]/g, "");
        var marked = (plain(strip(s.kicker || "")) + " " + title + " " + collect(s.blocks, "")).replace(/\s+/g, " ");
        /* the text as it reads (notes taken out), and each note with the place of its shown words */
        var raw = "", notes = [], re = /\u0003([^\u0001]*)\u0001([^\u0002]*)\u0002/g, last = 0, m;
        while ((m = re.exec(marked))) {
          raw += marked.slice(last, m.index).replace(/[\u0001-\u0003]/g, "");
          notes.push({ at: raw.length, shown: m[1], note: m[2] });
          raw += m[1];
          last = m.index + m[0].length;
        }
        raw += marked.slice(last).replace(/[\u0001-\u0003]/g, "");
        var noteText = notes.map(function (x) { return x.note; }).join(" ");
        return { n: i + 1, title: title, raw: raw, notes: notes, text: (raw + " " + noteText + " " + plain(strip(s.nav || "")).replace(/[\u0001-\u0003]/g, " ")).toLowerCase(), extra: !!s.extra };
      }) };
    }
    function loadLibrary() {
      if (library) return library;
      library = Promise.all(LECTURE_CODES.filter(function (c) { return c !== L.code; }).map(function (code) {
        var dir = "../lecture-" + code.replace(".", "-") + "/";
        return fetchSource(code).then(function (src) {
          var w = {};
          new Function("window", src)(w);
          return shape(code, dir, w.LECTURE);
        }).catch(function () { return null; });
      })).then(function (all) { return all.filter(Boolean); });
      return library;
    }
    function elsewhere(q) {
      var mine = ++run;
      more.hidden = false;
      more.innerHTML = "<p class='find-msg'>Looking in the other lectures…</p>";
      loadLibrary().then(function (lib) {
        if (mine !== run) return;
        var out = "";
        lib.forEach(function (lec) {
          var secs = lec.sections.filter(function (s) { return s.text.indexOf(q) !== -1; });
          if (!secs.length) return;
          out += "<div class='find-lec'><b>Lecture " + lec.code + "</b><span>" + esc(lec.short) + "</span><em>" + plural(secs.length, "section", "sections") + "</em><ul>" +
            secs.slice(0, 5).map(function (s) { return "<li><a href='" + lec.dir + "?find=" + encodeURIComponent(q).replace(/'/g, "%27") + "#s" + s.n + "'><i>" + pad(s.n) + "</i>" + esc(s.title) + "</a></li>"; }).join("") +
            (secs.length > 5 ? "<li><button type='button' class='find-all-btn' data-f='all'>and " + (secs.length - 5) + " more sections</button></li>" : "") + "</ul></div>";
        });
        more.innerHTML = out ? "<p class='find-msg'>" + (hits.length ? "Also in other lectures" : "Found in other lectures") + "</p>" + out +
            "<button type='button' class='find-all-btn wide' data-f='all'>See every section with “" + esc(q) + "”</button>"
          : "<p class='find-msg'>" + (hits.length ? "Not in any other lecture." : "Not found in any lecture.") + "</p>";
      });
    }

    function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }

    /* every section, in every lecture, that has the word: a window in the middle of the screen */
    var allBox = null;
    /* every place the word is in a section, as short lines of text; places close together share a line.
       k: the number of the first place on the line, counted from the top of the section */
    function snippets(raw, q, notes) {
      var low = raw.toLowerCase(), at = [], i = low.indexOf(q), out = [];
      while (i !== -1) { at.push(i); i = low.indexOf(q, i + q.length); }
      var noted = (notes || []).filter(function (x) { return x.note.toLowerCase().indexOf(q) !== -1 && x.shown.toLowerCase().indexOf(q) === -1; });
      at.forEach(function (a, k) {
        var last = out[out.length - 1];
        if (last && a < last.to) { last.hits.push(a); last.to = Math.max(last.to, Math.min(raw.length, a + q.length + 40)); return; }
        var from = Math.max(0, raw.lastIndexOf(" ", Math.max(0, a - 24)) + 1);
        if (last && from < last.to) from = last.to;
        var to = raw.indexOf(" ", Math.min(raw.length, a + q.length + 80));
        out.push({ k: k, from: from, to: to === -1 ? raw.length : to, hits: [a] });
      });
      var lines = out.map(function (sn) {
        var html = sn.from > 0 ? "…" : "", pos = sn.from;
        sn.hits.forEach(function (a) { html += esc(raw.slice(pos, a)) + "<mark>" + esc(raw.slice(a, a + q.length)) + "</mark>"; pos = a + q.length; });
        html += esc(raw.slice(pos, sn.to)) + (sn.to < raw.length ? "…" : "");
        /* the words just after the first place on the line: how the page finds that very place */
        return { k: sn.k, n: sn.hits.length, html: html, at: sn.hits[0], ctx: raw.slice(Math.max(0, sn.hits[0] - 40), sn.hits[0]) + " | " + raw.slice(sn.hits[0] + q.length, sn.hits[0] + q.length + 50) };
      });
      /* a study note that has the word: its own line, in its place among the others */
      noted.forEach(function (x) {
        var nl = x.note.toLowerCase(), a = nl.indexOf(q), from = Math.max(0, x.note.lastIndexOf(" ", Math.max(0, a - 40)) + 1), to = x.note.indexOf(" ", Math.min(x.note.length, a + q.length + 50));
        if (to === -1) to = x.note.length;
        lines.push({ k: 0, n: 1, at: x.at, note: true,
          html: "<i class='fa-note'>Study note on “" + esc(x.shown) + "”:</i> " + (from > 0 ? "…" : "") + esc(x.note.slice(from, a)) + "<mark>" + esc(x.note.slice(a, a + q.length)) + "</mark>" + esc(x.note.slice(a + q.length, to)) + (to < x.note.length ? "…" : ""),
          ctx: raw.slice(Math.max(0, x.at - 40), x.at) + " | " + raw.slice(x.at + x.shown.length, x.at + x.shown.length + 50) });
      });
      lines.sort(function (p1, p2) { return p1.at - p2.at; });
      var k = 0;
      lines.forEach(function (l) { l.k = k; k += l.n; });
      return lines;
    }
    /* Find's match in section n that sits among the words ctx ("words before | words after", as listed in the
       window), else its k-th, or the first. The page shows a little more than the window reads (item numbers,
       button labels) and a little less (hidden translations), so the place is the one whose neighbouring words
       overlap most with the line's, before and after; numbers and short words do not count. */
    function wordsIn(t) { return (String(t || "").replace(/\u2004/g, " ").toLowerCase().match(/[a-z\u0600-\u06ff][a-z\u0600-\u06ff'-]{2,}/g) || []); }
    function around(m, back) {
      var g = m.findGroup || [m], edge = back ? g[0] : g[g.length - 1];
      var sec = edge.closest(".scene") || main, w = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT, null), node, out = "", blk = blockOf(edge.parentNode);
      var deep = edge; while (back ? deep.firstChild : deep.lastChild) deep = back ? deep.firstChild : deep.lastChild;
      w.currentNode = deep;
      while (out.length < 90 && (node = back ? w.previousNode() : w.nextNode())) {
        if (!node.parentNode || skip(node.parentNode)) continue;
        var b = blockOf(node.parentNode);
        if (b !== blk) { out = back ? " " + out : out + " "; blk = b; }
        out = back ? node.nodeValue + out : out + node.nodeValue;
      }
      return out;
    }
    function overlap(want, have) { var n = 0; want.forEach(function (x) { if (have.indexOf(x) !== -1) n++; }); return n; }
    function hitInSection(n, k, ctx) {
      var sec = document.getElementById("s" + n), list = [];
      for (var i = 0; i < hits.length; i++) if (sec && sec.contains(hits[i])) list.push(i);
      if (!list.length) return -1;
      var parts = String(ctx || "").split(" | "), before = wordsIn(parts[0]).slice(-5), next = wordsIn(parts[1] || "").slice(0, 6);
      var best = -1, bestScore = 0, want = Math.min(k || 0, list.length - 1);
      if (before.length || next.length) list.forEach(function (h, j) {
        var score = overlap(next, wordsIn(around(hits[h], false)).slice(0, 10)) * 2 + overlap(before, wordsIn(around(hits[h], true)).slice(-8));
        /* equal scores: the one nearest the place's position in the window's list */
        if (score > bestScore || (score === bestScore && score > 0 && Math.abs(j - want) < Math.abs(list.indexOf(best) - want))) { best = h; bestScore = score; }
      });
      return best !== -1 ? best : list[want];
    }
    function everywhere(q) {
      if (!allBox) {
        allBox = document.createElement("dialog");
        allBox.className = "find-all";
        allBox.setAttribute("aria-label", "Every section with the word");
        allBox.innerHTML = "<div class='fa-head'>" + svg("search") + "<input type='text' enterkeyhint='search' aria-label='Search every lecture' placeholder='Search every lecture' autocomplete='off' spellcheck='false'>" +
          "<button type='button' class='fa-x' aria-label='Close'>" + svg("close") + "</button></div><p class='fa-count' aria-live='polite'></p><div class='fa-list'></div>";
        document.body.appendChild(allBox);
        var fin = allBox.querySelector("input"), wait = null;
        fin.addEventListener("input", function () { clearTimeout(wait); wait = setTimeout(function () { fill(fin.value); }, 180); });
        allBox.querySelector(".fa-x").addEventListener("click", function () { allBox.close(); });
        /* Escape closes this window first (other Escape handlers on the page would otherwise get it) */
        allBox.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); allBox.close(); } });
        allBox.addEventListener("click", function (e) {
          if (e.target === allBox) { allBox.close(); return; }
          var go = e.target.closest ? e.target.closest("a[data-here]") : null;
          if (!go) return;
          /* a section of this lecture: go there and light up the word, without reloading */
          e.preventDefault();
          allBox.close();
          var n = +go.dataset.here, word = fin.value.trim();
          if (box.hidden) open(word); else { input.value = word; search(); }
          var sec = document.getElementById("s" + n), k = hitInSection(n, +go.dataset.k || 0, go.dataset.ctx || "");
          if (k !== -1) show(k); else if (sec) sec.scrollIntoView({ block: "start" });
        });
      }
      var fin2 = allBox.querySelector("input");
      fin2.value = q || input.value.trim();
      if (!allBox.open) allBox.showModal();
      /* the reader's watermark, which the page's own does not reach over a window like this */
      if (window.ForlabWatermark) window.ForlabWatermark.into(allBox);
      fin2.focus(); fin2.select();
      fill(fin2.value);
    }
    var fillRun = 0;
    function fill(raw) {
      var q = String(raw || "").trim().toLowerCase(), mine = ++fillRun;
      var list = allBox.querySelector(".fa-list"), note = allBox.querySelector(".fa-count");
      if (q.length < 2) { list.innerHTML = ""; note.textContent = "Type 2 letters or more."; return; }
      note.textContent = "Searching…";
      loadLibrary().then(function (lib) {
        if (mine !== fillRun) return;
        var here = shape(L.code, "", L), total = 0, lectures = 0, out = "";
        [here].concat(lib).forEach(function (lec) {
          var secs = lec.sections.filter(function (x) { return x.text.indexOf(q) !== -1; });
          if (!secs.length) return;
          total += secs.length; lectures++;
          out += "<section class='fa-lec'><h3>Lecture " + lec.code + (lec === here ? " <span>this lecture</span>" : "") + "<small>" + esc(lec.short) + "</small>" +
            "<em>" + plural(secs.length, "section", "sections") + "</em></h3><ul>" +
            secs.map(function (x) {
              var link = function (k, ctx) {
                ctx = ctx || "";
                /* the attributes are in single quotes: an apostrophe in the text ("lecturer's") must not end them */
                var attr = function (t) { return esc(t).replace(/'/g, "&#39;"); }, url = function (t) { return encodeURIComponent(t).replace(/'/g, "%27"); };
                return lec === here ? "href='#s" + x.n + "' data-here='" + x.n + "' data-k='" + k + "' data-ctx='" + attr(ctx) + "'"
                  : "href='" + lec.dir + "?find=" + url(q) + "&at=" + k + "&ctx=" + url(ctx) + "#s" + x.n + "'";
              };
              /* every place in the section is its own line, each going to that place */
              var lines = snippets(x.raw, q, x.notes), shown = lines.slice(0, 8), rest = lines.slice(8).reduce(function (sum, l) { return sum + l.n; }, 0);
              return "<li><a class='fa-sec' " + link(0) + "><b><i>" + pad(x.n) + "</i>" + esc(x.title) + "</b></a>" +
                shown.map(function (l) { return "<a class='fa-snip' " + link(l.k, l.ctx) + "><span>" + l.html + "</span></a>"; }).join("") +
                (rest ? "<a class='fa-snip more' " + link(lines[8].k, lines[8].ctx) + "><span>and " + rest + " more in this section</span></a>" : "") + "</li>";
            }).join("") + "</ul></section>";
        });
        note.textContent = total ? plural(total, "section", "sections") + " in " + plural(lectures, "lecture", "lectures") : "Not found in any lecture.";
        list.innerHTML = out;
      });
    }

    function search() {
      var q = input.value.trim().toLowerCase();
      term = q; run++;
      more.hidden = true; more.innerHTML = "";
      if (q.length < 2) { unmark(); count.textContent = q ? "Type 2 letters or more" : ""; return; }
      mark(q);
      if (!hits.length) { count.textContent = "Not in this lecture"; elsewhere(q); return; }
      /* start from the first match at or below the top of the screen */
      var first = 0;
      for (var i = 0; i < hits.length; i++) if (hits[i].getBoundingClientRect().bottom > 70) { first = i; break; }
      show(first);
      more.hidden = false;
      more.innerHTML = "<button type='button' class='find-else' data-f='else'>Search the other lectures too</button>";
    }
    function open(q) {
      box.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      if (q != null) input.value = q;
      input.focus(); input.select();
      if (input.value.trim()) search();
    }
    function close() {
      box.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      clearTimeout(timer); run++;
      unmark();
      count.textContent = ""; more.hidden = true; more.innerHTML = "";
    }

    btn.addEventListener("click", function () { if (box.hidden) open(); else { close(); btn.focus(); } });
    input.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(search, 180); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); clearTimeout(timer); if (input.value.trim().toLowerCase() !== term) search(); else show(cur + (e.shiftKey ? -1 : 1)); }
    });
    /* Escape closes the box from anywhere inside it, not only from the text field */
    box.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); btn.focus(); } });
    box.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-f]") : null;
      if (!b) return;
      if (b.dataset.f === "close") { close(); btn.focus(); }
      else if (b.dataset.f === "else") elsewhere(term);
      else if (b.dataset.f === "all") everywhere(term);
      else show(cur + (b.dataset.f === "prev" ? -1 : 1));
    });
    document.addEventListener("keydown", function (e) {
      var t = e.target, typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if ((e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) || ((e.ctrlKey || e.metaKey) && !e.altKey && /^[kf]$/i.test(e.key))) { e.preventDefault(); open(); }
    });

    /* arriving from another lecture's results: ../lecture-2-1/?find=term#s6 */
    var asked = null;
    try { asked = new URLSearchParams(location.search).get("find"); } catch (e) { asked = null; }
    if (asked) setTimeout(function () {
      open(asked);
      /* ?at=k: the k-th place in the section of the address (#sN), as listed in the window */
      var at = 0, ctx = "", m = location.hash.match(/^#s(\d+)$/);
      try { var sp = new URLSearchParams(location.search); at = parseInt(sp.get("at"), 10) || 0; ctx = sp.get("ctx") || ""; } catch (e) { at = 0; }
      if (m) { var k = hitInSection(+m[1], at, ctx); if (k !== -1) show(k); }
    }, 450);
  }

  /* ------------------------------------------------------------------ progress, contents, motion */
  function countUp(el) {
    var to = parseFloat(el.dataset.to), dec = parseInt(el.dataset.dec, 10) || 0, suf = el.dataset.suffix || "";
    if (reduce) { el.textContent = to.toFixed(dec) + suf; return; }
    var t0 = null, dur = 1300;
    function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min((t - t0) / dur, 1);
      el.textContent = (to * (1 - Math.pow(1 - p, 3))).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function wire() {
    var body = document.body;
    var links = document.querySelectorAll(".toc a");
    var marks = document.querySelectorAll(".sec-end .mark");
    var el = function (id) { return document.getElementById(id); };
    var offByHand = {};

    function setSeen(i, on) {
      if (isSeen(i) === on) return;
      state.items[sectionKey(i)] = { v: on ? 1 : 0, at: stamp() };
      save();
    }
    function paint(st) {
      each(links, function (a) { if (a.dataset.i !== "quiz") a.classList.toggle("seen", isSeen(+a.dataset.i)); else a.classList.toggle("seen", st.passed); });
      each(marks, function (m) {
        var on = isSeen(+m.dataset.i);
        m.classList.toggle("on", on);
        m.setAttribute("aria-pressed", on ? "true" : "false");
        m.innerHTML = svg("check") + (on ? "Read" : "Mark as read");
      });
      var optional = L.scenes.length - st.req;
      el("pBar").style.transform = "scaleX(" + (st.req ? st.reqSeen / st.req : 0) + ")";
      el("pSec").textContent = st.reqSeen + " / " + st.req + (optional ? " (+" + optional + " optional)" : "");
      el("pPrac").textContent = st.pTotal ? st.pOk + " / " + st.pTotal : "none in this lecture";
      var q = quizRecord();
      el("pQuiz").textContent = q ? "best " + q.best + " / " + q.total + " · " + q.attempts + (q.attempts === 1 ? " attempt" : " attempts") : "not taken yet";
      var need = Math.ceil(QUIZ_SIZE * PASS);
      el("pStatus").className = "pstatus" + (st.done ? " done" : "");
      el("pBar").parentNode.classList.toggle("done", st.done);
      el("pStatus").textContent = st.done ? "Lecture completed." : "To complete: read every section and score " + need + " or more in the quiz.";
    }
    onProgress = paint;
    var paintSeen = function () { paint(stats()); };
    each(marks, function (m) {
      m.addEventListener("click", function () { var i = +m.dataset.i, on = !isSeen(i); if (!on) offByHand[i] = true; setSeen(i, on); });
    });
    each(document.querySelectorAll(".sec-end .next"), function (a) {
      a.addEventListener("click", function () { var i = +a.dataset.next; if (!offByHand[i]) setSeen(i, true); });
    });
    function setNow(key) {
      each(links, function (a) { var on = a.dataset.i === String(key); a.classList.toggle("now", on); if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    }

    /* reveal on scroll */
    var targets = document.querySelectorAll(".rv, [data-inview], .big[data-to]");
    function fire(el) {
      el.classList.add("in");
      if (el.dataset.to != null && !el.dataset.done) { el.dataset.done = "1"; countUp(el); }
      if (el.dataset.inview === "play" && el._play && !el.dataset.done) { el.dataset.done = "1"; el._play(); }
    }
    if (!("IntersectionObserver" in window)) { each(targets, fire); }
    else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { fire(en.target); io.unobserve(en.target); } });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
      each(targets, function (t) { io.observe(t); });

      /* which section is being read */
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var id = en.target.id;
          /* a section address in the bar ("#s2" from a link) follows the reader, so a refresh or a copied
             link opens the section being read now, not the one the link pointed at */
          if (/^#(s\d+|quiz)$/.test(location.hash) && location.hash !== "#" + id && history.replaceState) {
            try { history.replaceState(history.state, "", location.pathname + location.search + "#" + id); } catch (err) { /* not allowed here */ }
          }
          if (id === "quiz") { setNow("quiz"); return; }
          var i = +en.target.dataset.i;
          setNow(i);
          current = i;
          if (state.last !== i) { state.last = i; save(); }
          tryMark(i);
        });
      }, { rootMargin: "-40% 0px -55% 0px" });
      each(document.querySelectorAll(".scene, .quiz-sec"), function (s) { spy.observe(s); });

      /* A section counts as read once its end has been on screen and the reader has spent a few seconds in it.
         Scrolling straight past does not count; the button at the end of each section overrides either way. */
      var endSeen = {}, dwell = {}, current = -1, DWELL = 5;
      var tryMark = function (i) { if (endSeen[i] && (dwell[i] || 0) >= DWELL && !offByHand[i] && !isSeen(i)) setSeen(i, true); };
      var ends = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { var i = +en.target.querySelector(".mark").dataset.i; endSeen[i] = true; tryMark(i); } });
      });
      each(document.querySelectorAll(".sec-end"), function (e) { ends.observe(e); });
      setInterval(function () {
        if (document.hidden || current < 0) return;
        dwell[current] = (dwell[current] || 0) + 1;
        tryMark(current);
      }, 1000);
    }

    /* reading progress */
    var prog = document.getElementById("prog"), ticking = false;
    function upd() {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      prog.style.transform = "scaleX(" + (max > 0 ? Math.min(window.scrollY / max, 1) : 0) + ")";
      ticking = false;
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();

    /* contents drawer (small screens) */
    var menuBtn = document.getElementById("menuBtn");
    function menu(open) { body.classList.toggle("menu-open", open); menuBtn.setAttribute("aria-expanded", open ? "true" : "false"); }
    menuBtn.addEventListener("click", function () { menu(!body.classList.contains("menu-open")); });
    document.querySelector(".scrim").addEventListener("click", function () { menu(false); });
    each(links, function (a) { a.addEventListener("click", function () { menu(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") menu(false); });

    /* switches: preferences that follow a signed-in user (theme.js keeps and syncs them) */
    function prefAll() {
      var account = window.ForlabAccount;
      var saved = (account && account.getPref("lecture", null)) || store.get("forlab:efc:prefs", null);
      return saved || { instructions: !store.get("forlab:efc:focus", false), notes: store.get("forlab:efc:notes", true) !== false };
    }
    function prefSet(key, value) {
      var all = prefAll();
      all[key] = value;
      store.set("forlab:efc:prefs", all);
      if (window.ForlabAccount) window.ForlabAccount.setPref("lecture", all);
    }
    var instrSw = el("instrSw"), notesSw = el("notesSw");
    function applyPrefs() {
      var p = prefAll();
      instrSw.checked = p.instructions !== false;
      notesSw.checked = p.notes !== false;
      body.classList.toggle("no-instr", !instrSw.checked);
      body.classList.toggle("notes-off", !notesSw.checked);
      paintSeen();
    }
    instrSw.addEventListener("change", function () { prefSet("instructions", instrSw.checked); applyPrefs(); });
    notesSw.addEventListener("change", function () { prefSet("notes", notesSw.checked); applyPrefs(); });
    applyPrefs();
    window.addEventListener("forlab:prefs", applyPrefs);
    /* progress arrived from the account, or was cleared because the user changed */
    window.addEventListener("forlab:progress", function () { state = load(); paintSeen(); });

    document.getElementById("resetBtn").addEventListener("click", function () {
      ask({ title: "Reset Lecture " + L.code + "?", message: "Your reading, practice and quiz progress for this lecture will be cleared.", confirmLabel: "Reset lecture", danger: true }).then(function (yes) {
        if (!yes) return;
        /* a dated reset, so it also clears what the user's other devices hold */
        state = { items: {}, resetAt: Date.now(), last: 0 };
        save();
      });
    });

    /* resume where the reader stopped */
    var startBtn = document.getElementById("startBtn");
    if (state.last > 0 && !location.hash) {
      startBtn.textContent = "Continue at section " + (state.last + 1);
      startBtn.href = "#s" + (state.last + 1);
    }
    paintSeen();
  }

  build();
  popovers();
  wire();
  finder();
  if (TRACE) tracer();
  else if (ACC && ACC.mark) {
    if (ACC.mark()) setMarks(ACC.mark());
    paintRef();
    window.addEventListener("forlab:mark", function () { setMarks(ACC.mark()); paintRef(); });
  }
  /* the reader's short reference, shown quietly in the lecture facts and at the end of each section */
  function paintRef() {
    var ref = ACC.ref ? ACC.ref() : null;
    Array.prototype.forEach.call(app.querySelectorAll(".ref-code"), function (e) { e.textContent = ref ? "Ref. " + ref : ""; });
  }
  /* the reader's tools (notes, voice) work on the finished page */
  var tools = document.createElement("script");
  tools.src = "../assets/tools.js";
  document.body.appendChild(tools);
  var loader = document.getElementById("loader");
  if (loader) loader.classList.add("is-hidden");
  /* Where to put the reader once the sections exist (they are built after the page has loaded, so the browser's
     own jump to "#sN", or its own scroll restore on a refresh, finds an empty page):
     - a refresh, or Back / Forward: exactly where they were, measured from the section they were reading
     - otherwise a "#sN" address (the Continue link on the lecture list): that section, or the nearest shown one
     - or "#quiz" (Take the final quiz, on the summary page): the final quiz */
  var POS_KEY = "forlab:pos:" + location.pathname;
  function readPos() { try { return JSON.parse(sessionStorage.getItem(POS_KEY) || "null"); } catch (err) { return null; } }
  function sectionAtTop() {
    var all = app.querySelectorAll(".scene, .quiz-sec"), line = 90, pick = null;
    for (var i = 0; i < all.length; i++) {
      if (all[i].offsetParent === null) continue;
      var r = all[i].getBoundingClientRect();
      if (r.top <= line) pick = all[i]; else break;
    }
    return pick;
  }
  function savePos() {
    var sec = sectionAtTop();
    var rec = sec ? { id: sec.id, dy: Math.round(window.pageYOffset - (sec.getBoundingClientRect().top + window.pageYOffset)) } : { id: null, y: Math.round(window.pageYOffset) };
    try { sessionStorage.setItem(POS_KEY, JSON.stringify(rec)); } catch (err) { /* storage blocked */ }
  }
  if (L.scenes && L.scenes.length && !window.__forlabPosWired) {
    window.__forlabPosWired = true;
    var posT = null;
    window.addEventListener("scroll", function () { clearTimeout(posT); posT = setTimeout(savePos, 150); }, { passive: true });
    window.addEventListener("pagehide", savePos);
  }
  var nav = (window.performance && performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || null;
  var again = nav ? (nav.type === "reload" || nav.type === "back_forward") : (window.performance && performance.navigation && (performance.navigation.type === 1 || performance.navigation.type === 2));
  var was = again ? readPos() : null, wasEl = was && was.id ? document.getElementById(was.id) : null;
  var arrived = location.hash.match(/^#s(\d+)$/), landing = null, extra = 0;
  if (was && (!was.id || (wasEl && wasEl.offsetParent !== null))) { landing = wasEl; extra = was.id ? was.dy : was.y; }
  else if (arrived) { landing = shownFrom(+arrived[1]); extra = -76; }
  else if (location.hash === "#quiz") { landing = document.getElementById("quiz"); extra = -76; }
  if ((landing || (was && !was.id)) && L.scenes && L.scenes.length) {
    if (history.scrollRestoration) history.scrollRestoration = "manual";
    var moved = false;
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (t) {
      window.addEventListener(t, function () { moved = true; }, { once: true, passive: true });
    });
    var land = function () {
      if (moved) return;
      var top = (landing ? landing.getBoundingClientRect().top + window.pageYOffset : 0) + extra;
      window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
    };
    land();
    requestAnimationFrame(land);
    setTimeout(land, 250);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(land);
  }
  /* a "#sN" typed or followed on this page that points at a hidden section */
  window.addEventListener("hashchange", function () {
    var m = location.hash.match(/^#s(\d+)$/), want = m && document.getElementById("s" + m[1]);
    if (!want || want.offsetParent !== null) return;
    var to = shownFrom(+m[1]);
    if (to) to.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  });
})();
