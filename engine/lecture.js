/* Forlab lecture engine.
   A lecture page carries only its public details (window.LECTURE_META: code, week, title). The lecture itself is
   fetched from the Forlab API, which gives it only to signed-in readers, and then rendered here.
   Inline study notes are written in content as [[visible text::note text]].
   This file is built: the code lives in assets/lecture/*.js (one part per feature). Edit a part, then run
   node tools/build-lecture.mjs from the repository root. */
(function main() {
  "use strict";
  var L = window.LECTURE || window.LECTURE_META;
  /* The subject this page belongs to, written into every page by tools/build-course.mjs from its course.json:
       id     the course code, used by the API (/api/lectures/<id>/…) and payments
       name   shown in the breadcrumb and on the sign-in card
       store  where its progress is kept: forlab:<store>:… in the browser, progress.<store> on the account
       lang   "en" or "ar" (an Arabic subject is drawn right to left)
       period "week" or "unit": what its lectures are grouped by (National Culture has units)
       codes  its lectures, in order (Find looks in them)
     A page built before the engine was shared has none: it is English for Computing. */
  var S = window.FORLAB_SUBJECT || { id: "1904102", name: "English for Computing", store: "efc", lang: "en", codes: [] };
  /* the lecture in keys shared by every subject (XP): English for Computing keeps its first keys ("4.2") */
  var XC = S.store === "efc" ? L.code : S.id + "/" + L.code;
  /* how the page names itself: "Lecture 4.1", or "Unit 4" in a subject taught in units (one page per unit) */
  var PAGE_NAME = S.period === "unit" ? "Unit " + L.week : "Lecture " + L.code;
  /* an Arabic subject reads right to left: "next" points left (←), "back" points right (→) */
  var RTL = S.lang === "ar", NEXT_ARROW = RTL ? "←" : "→", BACK_ARROW = RTL ? "→" : "←";
  var app = document.getElementById("app");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var KEY = "forlab:" + S.store + ":" + L.code;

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
    gateLoading();
    fetchSource(L.code).then(function (src) {
      new Function("window", src)(window);
      if (!window.LECTURE) throw new Error("The lecture file is damaged.");
      main();
    }).catch(function (err) {
      if (err && err.status === 401 && !TRACE) { gate(); return; }
      if (err && err.status === 403 && err.paymentRequired && window.ForlabCliQ) {
        gateShell("<h1>" + L.title + "</h1><div id='gatePaywall'></div>");
        window.ForlabCliQ.renderPaywall(document.getElementById("gatePaywall"), {
          subjectId: err.subjectId || S.id,
          subjectName: S.name,
          lectureCode: L.code,
          backHref: "../",
          onUnlocked: function () { location.reload(); }
        });
        return;
      }
      gateShell("<h1>" + L.title + "</h1><p>" + (err && err.status === 403 ? (err.message || "Access from your network is blocked.") : "This lecture could not be loaded. Check your connection and try again.") + "</p>" +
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
    if (local) return fetch(local + (S.id === "1904102" ? "" : S.id + "/") + code).then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.text(); });
    var path = "/api/lectures/" + encodeURIComponent(S.id) + "/" + encodeURIComponent(code);
    var fail = function (status, json) {
      var e = new Error((json && json.error) || "Could not load the lecture");
      e.status = status;
      e.paymentRequired = !!(json && json.paymentRequired);
      e.subjectId = json && json.subjectId;
      throw e;
    };
    if (TRACE && traceData) {
      return fetch(API_BASE + path, { headers: { Authorization: "Bearer " + traceData.token } })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.source) fail(r.status, j); return j.source; }); });
    }
    if (!ACC || !ACC.call) return Promise.reject(new Error("No account script"));
    return ACC.call("GET", path).then(function (r) { if (!r.ok || !r.json.source) fail(r.status, r.json); return r.json.source; });
  }

  function gateBar() {
    document.title = PAGE_NAME + ": " + L.short + " — Forlab";
    return "<header class='bar'><div class='bar-in'><a class='logo' href='https://forlab.me'>For<i>Lab</i>.</a>" +
      "<nav class='crumb' aria-label='Breadcrumb'><a class='hide-s' href='../'>" + S.name + "</a><span class='sep hide-s'>/</span><b>" + PAGE_NAME + "</b></nav>" +
      "<a class='bar-btn hide-s' href='../'>All lectures</a></div></header>";
  }
  /* while the lecture is fetched: a grey outline of the page it becomes (the contents list, the opening stage, the
     title, the intro, the facts and the buttons), shimmering (.fl-sk, from theme.js) */
  function gateLoading() {
    function bar(w, h, cls) { return "<span class='fl-sk" + (cls ? " " + cls : "") + "' style='width:" + w + (h ? ";height:" + h : "") + "'></span>"; }
    var toc = [78, 64, 86, 58, 72, 90, 66, 54].map(function (w) { return "<li>" + bar("14px", ".7em") + bar(w + "%", ".7em") + "</li>"; }).join("");
    app.innerHTML = gateBar() +
      "<div class='shell lsk' aria-busy='true'><aside class='side' aria-hidden='true'>" + bar("46%", ".62em") + "<ol class='lsk-toc'>" + toc + "</ol></aside>" +
      "<main><p class='fl-sk-sr' role='status'>Opening the lecture…</p><section class='hero' aria-hidden='true'>" +
        bar("100%", "", "lsk-stage") + bar("150px", ".7em") +
        "<div class='lsk-title'>" + bar("94%", "") + bar("58%", "") + "</div>" +
        "<div class='lsk-intro'>" + bar("100%", "") + bar("96%", "") + bar("72%", "") + "</div>" +
        "<div class='lsk-facts'>" + bar("96px", "", "pill") + bar("120px", "", "pill") + bar("84px", "", "pill") + "</div>" +
        "<div class='lsk-cta'>" + bar("168px", "42px") + bar("132px", "42px") + "</div>" +
      "</section>" + bar("100%", "220px", "lsk-sec") + "</main></div>";
  }
  function gateShell(inner) {
    app.innerHTML = gateBar() +
      "<main class='gate'><div class='gate-card'><div class='gate-ic' aria-hidden='true'><svg class='i' viewBox='0 0 24 24'><rect x='5' y='10.5' width='14' height='9.5' rx='2'/><path d='M8 10.5V8a4 4 0 0 1 8 0v2.5'/></svg></div>" +
      "<p class='gate-k'>" + S.name + (S.period === "unit" ? " · Unit " + L.week : " · Week " + L.week + " · Lecture " + L.code) + "</p>" + inner + "</div></main>";
  }
  function gate() {
    gateShell("<h1>" + L.title + "</h1><p>Lectures are open to Forlab accounts. Sign in, or create a free account in a few seconds; your progress, notes and quiz scores are saved to it.</p>" +
      "<div class='gate-row'><button class='btn' type='button' id='gateIn'>Sign in or create an account</button><a class='btn ghost' href='../'>All lectures</a></div>");
    document.getElementById("gateIn").addEventListener("click", function () { if (window.ForlabUI) window.ForlabUI.signIn("Sign in to read " + PAGE_NAME + "."); });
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
                  "done"   v 1: the lecture was completed; it stays completed when more sections become required later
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
  function isSeen(i) {
    var it = state.items[sectionKey(i)];
    /* a section that used to be optional: a read recorded then ("o:<n>") still counts, until the reader marks it again */
    if (!it && L.scenes[i] && !L.scenes[i].extra) it = state.items["o:" + i];
    return !!it && it.v === 1;
  }
  /* a score from an older version of the quiz does not count */
  /* The final quiz is drawn from a bank: QUIZ_SIZE questions per attempt out of L.quiz (see drawQuiz). */
  var QUIZ_SIZE = L.quiz ? Math.min(L.quizSize || L.quiz.length, L.quiz.length) : 0;
  function quizRecord() { var it = state.items.q, q = it && it.v; return q && q.total === QUIZ_SIZE ? q : null; }
  function stats() {
    var reqSeen = REQUIRED.filter(isSeen).length, pDone = 0, pOk = 0;
    Object.keys(state.items).forEach(function (k) { if (k.indexOf("p:") === 0) { pDone++; if (state.items[k].v === 1) pOk++; } });
    var q = quizRecord(), passed = !!q && q.best / q.total >= PASS;
    return { req: REQUIRED.length, reqSeen: reqSeen, pTotal: practiceTotal, pDone: pDone, pOk: pOk, passed: passed,
      done: (reqSeen === REQUIRED.length && passed) || doneBefore(passed) };
  }
  /* A lecture completed under the rules of its time stays completed (the same rule as the lecture list):
     the "done" item, or a quiz passed while fewer sections were required (course.json "requiredBefore",
     LECTURE_META.requiredBefore = [[sections, until ms], …]) with that many sections read. */
  function doneBefore(passed) {
    var items = state.items;
    if (items.done && items.done.v === 1) return true;
    var rb = window.LECTURE_META && window.LECTURE_META.requiredBefore;
    if (!passed || !rb || !rb.length) return false;
    var when = +(items.q && items.q.at) || 0;
    /* a signed-in reader's XP record keeps the time of the first pass, even after a later attempt */
    var xp = store.get("forlab:efc:xp:state", null), xq = xp && xp.items && xp.items["quiz-pass:" + XC];
    if (xq && +xq.at > (+state.resetAt || 0) && +xq.at > (+xp.resetAt || 0) && (!when || +xq.at < when)) when = +xq.at;
    if (!when) return false;
    var read0 = 0;
    Object.keys(items).forEach(function (id) {
      var i = +id.slice(2);
      if (id.indexOf("s:") === 0 && items[id].v === 1 && !(L.scenes[i] && /^(summary|ملخص)$/i.test(L.scenes[i].nav || ""))) read0++;
    });
    return rb.some(function (r) { return when <= r[1] && read0 >= r[0]; });
  }
  /* save the "done" item once, so a later change to the lecture cannot undo the completion */
  function stampDone(st) {
    if (!st.done || (state.items.done && state.items.done.v === 1)) return false;
    state.items.done = { v: 1, at: stamp() };
    return true;
  }
  var onProgress = function () {};
  function syncLastCookie() {
    if (!window.ForlabCookies || !window.ForlabCookies.saveLast) return;
    var sec = Math.max(0, state.last || 0);
    var url = location.origin + location.pathname + (sec > 0 ? "#s" + (sec + 1) : "");
    window.ForlabCookies.saveLast({ subject: S.id, code: L.code, short: L.short || L.title, section: sec, total: L.scenes.length, url: url });
  }
  syncLastCookie();
  function save() {
    var st = stats();
    stampDone(st);
    state.req = st.req; state.pTotal = st.pTotal; state.at = Date.now();
    store.set(KEY + ":state", state);
    var last = { code: L.code, section: state.last, at: state.at };
    store.set("forlab:" + S.store + ":last", last);
    syncLastCookie();
    /* a signed-in user's progress is also saved to their account (theme.js) */
    var account = window.ForlabAccount;
    if (account) { account.saveProgress(S.store, L.code, state); account.saveProgress(S.store, "last", last); }
    onProgress(st);
  }
  function record(id, ok) {
    state.items["p:" + id] = { v: ok ? 1 : 0, at: stamp() };
    save();
    if (ok && window.ForlabXP) window.ForlabXP.earn("prac:" + XC + ":" + id, 15, "Practice correct");
  }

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
    chevron: '<path d="M6.5 9.5l5.5 5.5 5.5-5.5"/>',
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
    mute: '<path d="M4.5 10v4h3l4.5 3.5v-11L7.5 10zM16 9l5 6M21 9l-5 6"/>',
    eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    "eye-off": '<path d="M2.5 12s3.5-6.5 9.5-6.5c1.9 0 3.6.6 5 1.5M21.5 12s-3.5 6.5-9.5 6.5c-1.9 0-3.6-.6-5-1.5"/><path d="M4 20 20 4"/>',
    deck: '<rect x="5" y="6" width="14" height="13" rx="2"/><path d="M8 3.5h8"/>',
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
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    flame: '<path d="M12 2.5c1.5 3.2 5 5.3 5 9.5a5 5 0 0 1-10 0c0-2 .8-3.7 2-5 .3 1.4 1.2 2.3 2.2 2.5-.5-2.3.1-4.8.8-7z"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="8.5" cy="8.5" r="1"/><circle cx="15.5" cy="8.5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="8.5" cy="15.5" r="1"/><circle cx="15.5" cy="15.5" r="1"/>',
    split: '<path d="M16 4h4v4M14 10l6-6M4 18h5l6-8h5M16 14l4 4-4 4"/>',
    cup: '<path d="M5 8h11v6a5.5 5.5 0 0 1-11 0zM16 9.5h2a2.5 2.5 0 0 1 0 5h-2M4 19.5h13"/>',
    calc: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 7.5h7M8.5 11.5h1.5M12 11.5h1.5M15.5 11.5h.1M8.5 15h1.5M12 15h1.5M15.5 15v2"/>',
    bell: '<path d="M6 16h12l-1.5-2.5V10a4.5 4.5 0 0 0-9 0v3.5z"/><path d="M10 18.5a2 2 0 0 0 4 0"/>',
    palette: '<circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="9.5" r="1"/><circle cx="14.5" cy="9.5" r="1"/><circle cx="8.5" cy="14" r="1"/><circle cx="15" cy="14.5" r="1.5"/>',
    clipboard: '<rect x="5.5" y="5" width="13" height="15.5" rx="2"/><path d="M9 5V3.5h6V5M9 10.5h6M9 14.5h6"/>',
    diamond: '<path d="M12 3.5l8.5 8.5-8.5 8.5L3.5 12z"/>',
    card: '<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M3.5 10.5h17M7.5 14.5h3"/>',
    cart: '<path d="M3.5 5h2.5l2 9.5h10l2-6.5H7"/><circle cx="9.5" cy="18.5" r="1.2"/><circle cx="16.5" cy="18.5" r="1.2"/>',
    key: '<circle cx="8" cy="12" r="3.5"/><path d="M11.5 12h9M17.5 12v3M20.5 12v2"/>',
    idcard: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><circle cx="9" cy="11.5" r="2"/><path d="M6.5 16c.6-1.5 1.5-2 2.5-2s1.9.5 2.5 2M14 10h4M14 13.5h3"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4.5 7l7.5 5.5L19.5 7"/>',
    burst: '<path d="M12 3l2 4.5 4.5-1.5-1.5 4.5 4 2-4 2 1.5 4.5-4.5-1.5-2 4.5-2-4.5-4.5 1.5 1.5-4.5-4-2 4-2-1.5-4.5 4.5 1.5z"/>'
  };
  var EMOJI = {
    "📚": "book", "✅": "check", "💻": "laptop", "⌨": "keyboard", "🪟": "window", "📖": "doc", "🎓": "cap", "💬": "chat", "💼": "case",
    "👉": "arrow", "✂": "cut", "🔁": "repeat", "❓": "question", "🧑‍💻": "code", "🙂": "user", "🚪": "exit", "🏠": "home",
    "🔒": "lock", "💾": "save", "🔄": "repeat", "⛔": "block", "📡": "wifi", "⚙": "gear", "🖥": "monitor", "🧩": "grid", "🔗": "link",
    "🗣": "sound", "🎧": "headset", "🗄": "db", "🛡": "shield", "📊": "chart", "🐞": "bug", "🖧": "net", "🌐": "globe", "🛠": "wrench",
    "🤝": "users", "🌟": "star", "🙋": "user", "🔍": "search", "👋": "chat", "☑": "check", "🧠": "bulb", "⚡": "bolt", "🔌": "plug",
    "🖨": "printer", "✍": "pencil", "🏷": "tag", "📍": "pin", "✨": "star", "🧪": "formula", "💡": "bulb", "⚠": "warn", "ℹ": "info",
    "📝": "list", "⏱": "clock", "📏": "ruler", "⚖": "compare", "🏆": "trophy", "🔊": "sound", "🔧": "wrench", "📁": "folder",
    "▶": "play", "📱": "phone", "🔢": "hash", "🔤": "Aa", "🔠": "Aa", "★": "star", "✓": "check",
    "🧮": "calc", "🌀": "repeat", "🔔": "bell", "🎨": "palette", "📋": "clipboard", "🔷": "diamond", "1⃣": "list", "🔀": "split",
    "💳": "card", "🛒": "cart", "🔑": "key", "🪪": "idcard", "✉": "mail", "🕘": "clock", "💥": "burst"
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
  /* {{words}} in a lecture's text: an extra explanation the owner added, in its own colour (ex-in, lecture.css) */
  function notes(html) {
    if (typeof html !== "string") return html;
    if (html.indexOf("{{") !== -1) html = html.replace(/\{\{([\s\S]+?)\}\}/g, "<span class='ex-in'>$1</span>");
    if (html.indexOf("[[") === -1) return html;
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
  /* a number for a badge: Arabic-Indic digits (١ ٢ ٣) on an Arabic page. Only badges: the lecture's own numbers
     (years, laws, figures) keep the digits the lecture uses. */
  function badgeNum(n) { return S.lang === "ar" ? String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }) : String(n); }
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

  function cardPlain(s) {
    return String(s || "")
      .replace(/\[\[([\s\S]+?)::([\s\S]+?)\]\]/g, "$1")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function makeCard(c) {
    var card = h("div", "card" + (c.tone ? " t-" + c.tone : ""));
    var head = h("div", "card-head");
    if (c.icon) add(head, h("div", "ico", ico(c.icon)));
    add(head, h("h3", null, c.title));
    add(card, head);
    if (c.html) add(card, h("p", null, c.html));
    if (c.list) add(card, bullets(c.list));
    if (c.foot) add(card, h("p", null, c.foot));
    return card;
  }

  B.cards = function (b) {
    var cols = b.cols || 3;
    var items = b.items || [];
    var hasList = items.some(function (c) { return c.list && c.list.length; });
    var maxLen = items.reduce(function (m, c) {
      var len = cardPlain(c.html).length +
        (c.list ? c.list.reduce(function (s, li) { return s + cardPlain(li).length; }, 0) : 0) +
        cardPlain(c.foot).length;
      return Math.max(m, len);
    }, 0);

    /* Dense 3+ column groups render as a full-width Tabbed Spotlight Deck with a
       "Show all" stacked view toggle so cards never collapse into narrow columns.
       All card <p>/<li> nodes stay in the DOM in original order for trace parity. */
    if (cols >= 3 && items.length >= 2 && items.length <= 5 && (hasList || maxLen >= 115)) {
      var deck = h("div", "cards-deck rv");
      var bar = h("div", "cards-deck-bar");
      var tabs = h("div", "cards-tabs");
      tabs.setAttribute("role", "tablist");
      var allBtn = button("cards-all-btn", "Show all");
      allBtn.setAttribute("aria-pressed", "false");
      add(bar, tabs, allBtn);

      var stage = h("div", "cards-deck-stage");
      var cards = [];
      var tabBtns = [];

      items.forEach(function (c, i) {
        var tab = button("cards-tab" + (c.tone ? " t-" + c.tone : ""));
        tab.setAttribute("role", "tab");
        tab.setAttribute("aria-selected", i === 0 ? "true" : "false");
        tab.tabIndex = i === 0 ? 0 : -1;
        add(tab, h("span", "cards-tab-dot"), h("span", "cards-tab-lbl", esc(cardPlain(c.title))));
        tab.addEventListener("click", function () { activate(i); });
        tab.addEventListener("keydown", function (e) {
          if (e.key === "ArrowRight" || e.key === "ArrowDown") {
            e.preventDefault();
            var next = (i + 1) % items.length;
            activate(next);
            tabBtns[next].focus();
          } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
            e.preventDefault();
            var prev = (i - 1 + items.length) % items.length;
            activate(prev);
            tabBtns[prev].focus();
          }
        });
        add(tabs, tab);
        tabBtns.push(tab);

        var card = makeCard(c);
        card.dataset.idx = String(i);
        card.setAttribute("role", "tabpanel");
        if (i === 0) card.classList.add("is-active");
        add(stage, card);
        cards.push(card);
      });

      var foot = h("div", "cards-deck-foot");
      var count = h("span", "cards-deck-count");
      var nav = h("div", "cards-deck-nav");
      var prevBtn = button("cards-step-btn", "← Prev");
      var nextBtn = button("cards-step-btn", "Next →");
      add(nav, prevBtn, nextBtn);
      add(foot, count, nav);

      var cur = 0;
      function syncNav() {
        count.textContent = (cur + 1) + " of " + items.length;
        prevBtn.disabled = cur === 0;
        nextBtn.disabled = cur === items.length - 1;
      }
      function activate(i) {
        cur = i;
        if (deck.classList.contains("is-all")) {
          deck.classList.remove("is-all");
          allBtn.setAttribute("aria-pressed", "false");
          allBtn.textContent = "Show all";
        }
        tabBtns.forEach(function (t, j) {
          var on = j === i;
          t.classList.toggle("on", on);
          t.setAttribute("aria-selected", on ? "true" : "false");
          t.tabIndex = on ? 0 : -1;
        });
        cards.forEach(function (card, j) {
          card.classList.toggle("is-active", j === i);
        });
        syncNav();
      }
      tabBtns[0].classList.add("on");
      syncNav();

      prevBtn.addEventListener("click", function () { if (cur > 0) activate(cur - 1); });
      nextBtn.addEventListener("click", function () { if (cur < items.length - 1) activate(cur + 1); });
      allBtn.addEventListener("click", function () {
        var on = deck.classList.toggle("is-all");
        allBtn.setAttribute("aria-pressed", on ? "true" : "false");
        allBtn.textContent = on ? "One at a time" : "Show all";
        tabBtns.forEach(function (t, j) {
          t.classList.toggle("on", !on && j === cur);
          t.setAttribute("aria-selected", !on && j === cur ? "true" : "false");
        });
      });

      deck._activate = activate;
      add(deck, bar, stage, foot);
      return deck;
    }

    var effCols = cols >= 4 ? 2 : cols;
    var g = h("div", "cards c" + effCols + (effCols === 2 && (maxLen >= 210 || hasList) ? " is-dense" : ""));
    var quadTones = items.length === 4 ? ["", "blue", "mint", "sun"] : null;
    items.forEach(function (c, i) {
      var item = quadTones && c.tone !== "dark" ? Object.assign({}, c, { tone: quadTones[i] }) : c;
      add(g, makeCard(item));
    });
    stagger(g.children, 70);
    return g;
  };

  B.stats = function (b) {
    var g = h("div", "stats" + (b.cols ? " s" + b.cols : ""));
    b.items.forEach(function (s) {
      var d = h("div", "stat");
      var big = h("div", "big", s.big);
      if (s.count) { big.dataset.to = s.count.to; big.dataset.dec = s.count.dec || 0; big.dataset.suffix = s.count.suffix || ""; if (/\d,\d/.test(s.big)) big.dataset.sep = "1"; big.textContent = (0).toFixed(s.count.dec || 0) + (s.count.suffix || ""); }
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
      /* each cell knows its column's heading, so a narrow Arabic page can show a row as a card (lecture.css) */
      r.forEach(function (c, i) { var td = h("td", null, c); if (b.head[i] != null) td.setAttribute("data-th", plainOf(b.head[i])); add(row, td); });
      add(tb, row);
    });
    add(t, th, tb); add(w, t);
    return w;
  };

  var CALL = { tip: ["bulb", ""], warn: ["warn", "warn"], info: ["info", "info"], teacher: ["cap", "teacher"], todo: ["list", "todo"], guide: ["pencil", "guide"], plus: ["plus", "plus"] };
  B.callout = function (b) {
    var k = CALL[b.tone || "tip"];
    var d = h("div", "callout rv " + k[1] + (b.title ? " has-head" : ""));
    var ic = h("div", "ico", ico(b.icon || k[0]));
    var body = h("div", "co-body");
    if (b.html) add(body, h("p", null, b.html));
    if (b.steps) { var ol = h("ol"); b.steps.forEach(function (s) { add(ol, h("li", null, s)); }); add(body, ol); }
    if (b.list) add(body, bullets(b.list));
    if (b.foot) add(body, h("p", null, b.foot));
    if (b.title) {
      var head = h("div", "co-head");
      add(head, ic, h("h4", null, b.title));
      add(d, head, body);
    } else {
      add(d, ic, body);
    }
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
  /* a long list of short prompts (abbreviations, numbers to say aloud, short sums) is drawn as a grid of tiles */
  function revealTiles(b) {
    return !b.style && b.items.length >= 5 && b.items.every(function (it) { return String(it.q).replace(/<[^>]+>/g, "").length <= 28; });
  }
  /* what a "say it" tile speaks: the item's own "say", or the bold parts of its answer */
  function revealSpeech(it) {
    if (it.say) return it.say;
    var d = document.createElement("div"), out = [];
    d.innerHTML = it.a;
    each(d.querySelectorAll("b"), function (x) { out.push(x.textContent); });
    return out.length ? out.join(". Or: ") : d.textContent;
  }
  B.reveal = function (b) {
    var wrap = h("div", "reveal");
    var tiles = revealTiles(b);
    var list = h("div", "reveal-list" + (tiles ? " rv-tiles" : ""));
    var cta = b.cta || "Show answer";
    b.items.forEach(function (it, i) {
      var spoken = tiles && it.n === "🔊";
      var btn = button("reveal-item" + (b.style ? " " + b.style : "") + (tiles ? " rv-tile" + (/^[\s\d#.,·²³⁰¹⁴⁵⁶⁷⁸⁹₀₁₂₈₁₆x×A-F+\-]+$/.test(String(it.q).replace(/<[^>]+>/g, "")) ? " rv-num" : "") : "") + (spoken ? " rv-say" : ""));
      btn.setAttribute("aria-expanded", "false");
      var label = it.n != null ? ico(it.n) : (i + 1);
      btn.innerHTML = notes("<span class='reveal-q'><span class='n'>" + label + "</span><span class='qt'>" + it.q + "</span><span class='tog'>" + cta + "</span></span>" +
        "<span class='reveal-a'><span><span class='ans'>" + it.a + "</span></span></span>");
      btn.addEventListener("pointerdown", function (e) { btn._down = [e.clientX, e.clientY]; });
      btn.addEventListener("click", function (e) {
        if (e.target.closest(".mn")) return;
        /* selecting text in the question or answer (to note or highlight it) ends in a click: keep the row as it is.
           A drag of more than a few pixels, or a selection inside the row (the browser's or the page's own), is not a tap. */
        var down = btn._down; btn._down = null;
        if (e.detail && down && Math.abs(e.clientX - down[0]) + Math.abs(e.clientY - down[1]) > 6) return;
        var sel = window.getSelection && window.getSelection(), kept = window.ForlabSelection && window.ForlabSelection.range();
        var r = kept || (sel && !sel.isCollapsed && sel.rangeCount ? sel.getRangeAt(0) : null);
        if (r && !r.collapsed && btn.contains(r.commonAncestorContainer)) return;
        var open = btn.classList.toggle("open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.querySelector(".tog").textContent = open ? "Hide" : cta;
        /* a "say it" tile says the answer as it opens (not while "Reveal all" opens every tile) */
        if (spoken && open && !wrap.classList.contains("rv-all-busy") && window.ForlabVoice) window.ForlabVoice.say(esc(revealSpeech(it)), btn);
        if (spoken && !open && window.ForlabVoice && window.ForlabVoice.stop) window.ForlabVoice.stop();
        if (syncAll) syncAll();
      });
      add(list, btn);
    });
    stagger(list.children, 50);
    /* "Show all" sits above the list, on the right, and always says what it will do: "Hide all" once every item is
       open, whether they were opened one by one or all at once */
    var syncAll = null;
    if (b.items.length > 2) {
      var all = button("reveal-all rv", "");
      syncAll = function () {
        var anyClosed = !!list.querySelector(".reveal-item:not(.open)");
        all.innerHTML = svg(anyClosed ? "eye" : "eye-off") + "<span>" + (anyClosed ? "Show all" : "Hide all") + "</span>";
        all.setAttribute("aria-pressed", anyClosed ? "false" : "true");
      };
      all.addEventListener("click", function () {
        var anyClosed = list.querySelector(".reveal-item:not(.open)");
        wrap.classList.add("rv-all-busy");
        each(list.children, function (x) { if (!!anyClosed !== x.classList.contains("open")) x.click(); });
        wrap.classList.remove("rv-all-busy");
        syncAll();
      });
      syncAll();
      add(wrap, h("div", "reveal-bar"));
      add(wrap.lastChild, all);
    }
    add(wrap, list);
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
      /* a single question is not a list: no number */
      add(d, h("p", "pq", (b.items.length > 1 ? "<span class='n'>" + (it.n != null ? ico(it.n) : i + 1) + "</span>" : "") + "<span>" + it.q + "</span>"));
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
          if (typeof hitStreak === "function") hitStreak(ok);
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
  /* A number answer (binary, octal, decimal or hex) is right whatever its spacing (011 010 110), and with extra
     zeros at the front (011010110 for 11010110) when the answer itself has none. An answer written to a fixed width
     (00000101) keeps its zeros, and a different base subscript or prefix (₈ for ₂, 0x for 0b) is still wrong. */
  function numParts(s) {
    var m = /^(0x|0b|0o)?([0-9a-f]+)([₀-₉]*)$/i.exec(String(s).replace(/<[^>]+>/g, "").replace(/\s+/g, ""));
    return m ? { pre: (m[1] || "").toLowerCase(), d: m[2].toLowerCase(), sub: m[3] } : null;
  }
  function sameNumber(answer, typed) {
    var a = numParts(answer), t = numParts(typed);
    if (!a || !t || !/\d/.test(a.d)) return false;
    if (t.sub && a.sub && t.sub !== a.sub) return false;
    if (t.pre && a.pre && t.pre !== a.pre) return false;
    if (t.sub && !a.sub && !t.pre) return false;
    return /^0./.test(a.d) ? t.d === a.d : t.d.replace(/^0+(?=.)/, "") === a.d;
  }
  /* Type the answer, plainly: a question, a box and a Check button. Used on the pages of an Arabic subject, where the
     terminal below (English prompts, a left-to-right command line) does not fit. An Arabic answer is compared without
     diacritics or tatweel, and with the letters people type either way made the same: أ إ آ ٱ → ا, ة → ه, ى → ي.
     A right answer counts once; "Show the answer" counts as missed. */
  function arNorm(s) {
    return String(s).replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
      .replace(/[؟?!.،,؛;:«»"'()]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
  }
  function typePlain(b) {
    var ctx = CTX, items = b.items || [], total = items.length;
    practiceTotal += total;
    var wrap = h("div", "ty rv"), count = tally(wrap, total), recorded = {};
    items.forEach(function (it, i) {
      var card = h("div", "ty-item"), row = h("div", "ty-row"), fb = h("p", "ty-fb");
      fb.setAttribute("aria-live", "polite");
      var inp = h("input", "ty-in");
      inp.type = "text"; inp.autocomplete = "off"; inp.spellcheck = false;
      inp.setAttribute("dir", "auto"); inp.setAttribute("autocapitalize", "off"); inp.setAttribute("enterkeyhint", "go");
      inp.placeholder = b.placeholder || "Type the answer";
      inp.setAttribute("aria-label", "Your answer for question " + (i + 1));
      var go = button("btn sm", "Check"), show = button("btn sm ghost", "Show the answer");
      function once(ok) { if (recorded[i]) return; recorded[i] = true; count(ok); if (typeof hitStreak === "function") hitStreak(ok); record(ctx + "." + i, ok); }
      function finish() { inp.disabled = true; go.disabled = true; show.hidden = true; }
      function check() {
        var v = inp.value;
        if (!arNorm(v)) { inp.focus(); return; }
        var ok = (it.answers || []).some(function (a) { return arNorm(a) === arNorm(v) || sameNumber(a, v.trim()); });
        card.classList.toggle("ok", ok); card.classList.toggle("no", !ok);
        if (ok) { once(true); finish(); fb.innerHTML = "<b>Right.</b> " + (it.why || ""); }
        else fb.innerHTML = "<b>Not yet.</b> Try again, or show the answer.";
      }
      go.addEventListener("click", check);
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); check(); } });
      show.addEventListener("click", function () {
        once(false); finish(); card.classList.remove("ok"); card.classList.add("no");
        fb.innerHTML = "<b>The answer:</b> " + esc(String((it.answers || [""])[0])) + (it.why ? " " + it.why : "");
      });
      add(row, inp, go, show);
      add(card, h("p", "ty-q", notes(it.q)), row, fb);
      add(wrap, card);
    });
    return wrap;
  }

  B.type = function (b) {
    if (S.lang === "ar") return typePlain(b);
    var ctx = CTX;
    var items = b.items || [];
    var total = items.length;
    /* single: true (one question on its own): no question count, points or streak, and the result stays on screen */
    var single = !!b.single && total === 1;
    practiceTotal += total;
    var wrap = h("div", "tt-wrap rv");
    var count = tally(wrap, total);
    var recorded = {};

    var rawUser = (window.ForlabAccount && window.ForlabAccount.user && window.ForlabAccount.user()) || "student";
    var handle = String(rawUser).toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 16) || "student";
    var dirName = "~/lecture-" + (L && L.code ? L.code : "practice");
    var placeholder = b.placeholder || "type your answer…";

    var term = h("section", "tt-term");
    term.setAttribute("aria-label", "Interactive Linux terminal exercise");

    var bar = h("div", "tt-bar");
    bar.innerHTML =
      "<div class='tt-dots' aria-hidden='true'><span class='tt-dot tt-r'></span><span class='tt-dot tt-y'></span><span class='tt-dot tt-g'></span></div>" +
      "<div class='tt-title'><b>" + esc(handle) + "@forlab</b>: " + esc(dirName) + "<span class='tt-title-sh'> — bash</span></div>" +
      "<div class='tt-live'><i></i><span>LIVE</span></div>";

    var screen = h("div", "tt-screen");
    screen.setAttribute("aria-live", "polite");
    screen.title = "Click to type at the prompt";

    var foot = h("div", "tt-foot");
    var footLeft = h("div", "tt-foot-cmds");
    footLeft.innerHTML =
      "<span class='tt-foot-key'><kbd>Enter</kbd> check</span>" +
      "<button type='button' class='tt-chip' data-cmd='skip'>skip</button>" +
      "<button type='button' class='tt-chip' data-cmd='restart'>restart</button>";
    var timerEl = h("span", "tt-timer", "00:00 · UTF-8 · bash 5.2");
    add(foot, footLeft, timerEl);

    add(term, bar, screen, foot);
    wrap.insertBefore(term, wrap.firstChild);

    var idx = 0, score = 0, streak = 0, bestStreak = 0, attempts = 0;
    var finished = false, waitingNext = false, results = [];
    var seconds = 0, timerId = 0, nextTimer = 0, started = false;
    var liveEl = bar.querySelector(".tt-live");
    var liveLabel = bar.querySelector(".tt-live span");

    function startTimer() {
      if (started) return;
      started = true;
      timerId = setInterval(function () {
        seconds++;
        var m = String(Math.floor(seconds / 60)).padStart(2, "0");
        var s = String(seconds % 60).padStart(2, "0");
        timerEl.textContent = m + ":" + s + " · UTF-8 · bash 5.2";
      }, 1000);
    }
    function stopTimer() { if (timerId) { clearInterval(timerId); timerId = 0; } }
    function clearNext() { if (nextTimer) { clearTimeout(nextTimer); nextTimer = 0; } }
    function scrollDown() { screen.scrollTop = screen.scrollHeight; }
    function clearScreen() { screen.innerHTML = ""; screen.scrollTop = 0; }
    function print(html, cls) {
      var p = h("p", "tt-line" + (cls ? " " + cls : ""));
      p.innerHTML = html;
      screen.appendChild(p);
      scrollDown();
      return p;
    }
    function progressBar(doneCount) {
      var slots = Math.min(total, 12);
      var filled = total ? Math.round((doneCount / total) * slots) : 0;
      return "[" + "█".repeat(filled) + "░".repeat(Math.max(0, slots - filled)) + "]";
    }
    function printStatus() {
      var cur = Math.min(idx + 1, total);
      print(
        "<span class='tt-bar-ascii'>" + progressBar(results.length) + "</span> " +
        "<b class='tt-nw'>" + cur + " / " + total + "</b>  ·  <span class='tt-nw'>score: <b>" + score + " / " + (total * 10) + " pts</b></span>" +
        (streak > 0 ? "  ·  <span class='tt-nw'>streak: <b class='tt-ok'>" + streak + "</b></span>" : ""),
        "tt-status"
      );
    }
    function printRule() {
      print("────────────────────────────────────────────────────────", "tt-rule");
    }
    function formatQ(raw) {
      var html = notes(raw);
      /* style runs of 3+ underscores outside tags */
      html = html.replace(/(<[^>]+>)|(_{3,})/g, function (m, tag, blanks) {
        return tag ? tag : "<span class='tt-blank'>_______</span>";
      });
      /* highlight trailing plain-text parenthetical cue like (secure) or (check) */
      html = html.replace(/(\([^()<>]{1,42}\))(\s*)$/, "<span class='tt-cue'>$1</span>$2");
      return html;
    }
    function formatFilled(raw, answer, isMiss) {
      var html = notes(raw);
      var cls = isMiss ? "tt-warn" : "tt-filled";
      if (/_{3,}/.test(html)) {
        html = html.replace(/(<[^>]+>)|(_{3,})/, function (m, tag) {
          return tag ? tag : "<span class='" + cls + "'>" + esc(answer) + "</span>";
        });
        /* strip trailing root-word cue like (secure) or <i>(program)</i> once filled in */
        html = html.replace(/\s*(?:<i>\([^()<>]{1,42}\)<\/i>|\([^()<>]{1,42}\))\s*$/, "");
        return html;
      }
      return html + " <span class='tt-dim'>→</span> <span class='" + cls + "'>" + esc(answer) + "</span>";
    }
    function currentInput() { return screen.querySelector(".tt-in"); }
    function focusInput() {
      var inp = currentInput();
      if (inp) inp.focus({ preventScroll: true });
    }
    function removePrompt() {
      var old = screen.querySelector(".tt-prompt-row.tt-live-row");
      if (old) old.remove();
    }
    function freezePrompt(typed) {
      var row = screen.querySelector(".tt-prompt-row.tt-live-row");
      if (!row) return;
      row.classList.remove("tt-live-row");
      row.innerHTML =
        "<span class='tt-ps'>" + esc(handle) + "@forlab<span>:~$</span></span>" +
        "<span class='tt-typed'>" + esc(typed) + "</span>";
    }
    function createPrompt(shouldFocus, customPlaceholder) {
      removePrompt();
      var row = h("div", "tt-prompt-row tt-live-row");
      row.innerHTML = "<span class='tt-ps'>" + esc(handle) + "@forlab<span>:~$</span></span>";
      var inp = h("input", "tt-in");
      inp.type = "text";
      inp.autocomplete = "off";
      inp.spellcheck = false;
      inp.setAttribute("autocapitalize", "off");
      /* phone keyboards show "Next" and jump to the next text box on the page; "go" makes the key send Enter */
      inp.setAttribute("enterkeyhint", "go");
      inp.setAttribute("aria-label", finished ? "Terminal command (type restart)" : "Your answer for question " + (idx + 1));
      inp.placeholder = customPlaceholder || (finished ? "type restart…" : placeholder);
      inp.addEventListener("input", startTimer);
      inp.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          if (waitingNext) { advanceNow(); return; }
          if (finished) handleFinishCmd(inp.value);
          else handleSubmit(inp.value);
        }
      });
      row.appendChild(inp);
      screen.appendChild(row);
      scrollDown();
      if (shouldFocus) setTimeout(function () { inp.focus({ preventScroll: true }); }, 20);
      return row;
    }
    function recordOnce(itemIdx, ok) {
      if (recorded[itemIdx]) return;
      recorded[itemIdx] = true;
      count(ok);
      if (typeof hitStreak === "function") hitStreak(ok);
      record(ctx + "." + itemIdx, ok);
    }
    function advanceNow() {
      if (!waitingNext) return;
      clearNext();
      waitingNext = false;
      askQuestion(true);
    }
    function scheduleNext(ms) {
      waitingNext = true;
      print("press <span class='tt-cyan'>Enter</span> or wait for next question…", "tt-next");
      var inp = currentInput();
      if (!inp) {
        /* keep a silent focusable capture prompt so pressing Enter immediately advances */
        var row = createPrompt(true, "press Enter for next…");
        row.classList.add("tt-wait-row");
      }
      clearNext();
      nextTimer = setTimeout(advanceNow, ms);
    }

    /* after an answer: the next question, or (single) the end, with the answer left on screen */
    function afterAnswer(ms) {
      if (!single) { scheduleNext(ms); return; }
      finished = true;
      stopTimer();
      liveEl.classList.add("tt-done");
      liveLabel.textContent = "DONE";
      printRule();
      print("<span class='tt-ok'>done.</span> <span class='tt-dim'>type</span> <span class='tt-cyan'>restart</span> <span class='tt-dim'>to try again.</span>");
      createPrompt(true);
    }

    function askQuestion(shouldFocus) {
      if (idx >= total) { finish(shouldFocus); return; }
      attempts = 0;
      waitingNext = false;
      clearNext();
      clearScreen();
      var it = items[idx];
      if (idx === 0) {
        print("<span class='tt-ps-inline'>$</span> ./practice.sh <span class='tt-dim'><span class='tt-nw'>--lecture " + esc(L && L.code ? L.code : "forlab") + "</span>" + (single ? "" : " <span class='tt-nw'>--items " + total + "</span>") + "</span>", "tt-cmd");
      }
      if (!single) printStatus();
      printRule();
      print("<span class='tt-qnum'>" + (single ? "QUESTION" : "Q" + (idx + 1)) + "</span> <span class='tt-dim'>· " + esc(placeholder) + " · 2 tries</span>", "tt-qhead");
      print(formatQ(it.q), "tt-q");
      createPrompt(!!shouldFocus);
    }

    function handleSubmit(raw) {
      if (finished || waitingNext) return;
      var trimmed = String(raw || "").trim();
      if (!trimmed) { focusInput(); return; }
      startTimer();
      var low = norm(trimmed);
      freezePrompt(trimmed);

      var it = items[idx];
      var isAnswer = !!(it && it.answers.some(function (a) { return norm(a) === low || sameNumber(a, trimmed); }));
      if (!isAnswer) {
        if (low === "skip" || low === "show") { doSkip(true); return; }
        if (low === "restart" || low === "reset") { reset(true); return; }
        if (low === "help") {
          print("<span class='tt-cyan'>commands:</span> <b class='tt-white'>skip</b> (reveal answer) · <b class='tt-white'>restart</b> (start over) · <b class='tt-white'>Enter</b> (check / next)", "tt-dim");
          createPrompt(true);
          return;
        }
      }

      attempts++;
      var ok = isAnswer;
      if (ok) {
        var pts = attempts === 1 ? 10 : 5;
        var secondTry = attempts > 1;
        score += pts;
        streak++;
        if (streak > bestStreak) bestStreak = streak;
        results.push({ ok: true, pts: pts, secondTry: secondTry });
        recordOnce(idx, true);
        print("<span class='tt-ok'>✓ CORRECT</span>" + (secondTry ? " <span class='tt-warn'>(2nd try)</span>" : "") + (single ? "" : " <span class='tt-dim'>— <span class='tt-nw'>+" + pts + " pts</span>" + (streak > 1 ? " · <span class='tt-nw'>streak " + streak + "</span>" : "") + "</span>"));
        print(formatFilled(it.q, it.answers[0]), "tt-ans");
        if (it.why) print(notes(it.why), "tt-why");
        idx++;
        afterAnswer(1850);
      } else {
        streak = 0;
        if (attempts >= 2) {
          results.push({ ok: false, pts: 0 });
          recordOnce(idx, false);
          print("<span class='tt-bad'>✗ WRONG</span> <span class='tt-dim'>— out of tries. answer:</span> <b class='tt-white'>" + esc(it.answers[0]) + "</b>");
          print(formatFilled(it.q, it.answers[0]), "tt-ans");
          if (it.why) print(notes(it.why), "tt-why");
          idx++;
          afterAnswer(2400);
        } else {
          print("<span class='tt-bad'>✗ WRONG</span> <span class='tt-warn'>— try again (1 try left · or type skip)</span>");
          var row = createPrompt(true);
          row.classList.remove("tt-shake");
          void row.offsetWidth;
          row.classList.add("tt-shake");
        }
      }
    }

    function doSkip(alreadyFrozen) {
      if (finished || waitingNext || idx >= total) return;
      startTimer();
      if (!alreadyFrozen) freezePrompt("skip");
      var it = items[idx];
      streak = 0;
      results.push({ ok: false, pts: 0, skipped: true });
      recordOnce(idx, false);
      print("<span class='tt-warn'>» SKIPPED</span> <span class='tt-dim'>— answer:</span> <b class='tt-white'>" + esc(it.answers[0]) + "</b>");
      print(formatFilled(it.q, it.answers[0]), "tt-ans");
      if (it.why) print(notes(it.why), "tt-why");
      idx++;
      afterAnswer(2200);
    }

    function finish(shouldFocus) {
      finished = true;
      waitingNext = false;
      clearNext();
      stopTimer();
      liveEl.classList.add("tt-done");
      liveLabel.textContent = "DONE";
      clearScreen();
      var okCount = results.filter(function (r) { return r.ok; }).length;
      var maxScore = total * 10;
      var pct = total ? Math.round((okCount / total) * 100) : 100;
      var verdict = score === maxScore ? "Clean sweep — every answer on the first try."
        : okCount === total ? "All correct — nice recovery on the second try."
        : pct >= 70 ? "Solid run — review any misses below."
        : "Good practice — check the answers below and run restart.";
      print("<span class='tt-ps-inline'>$</span> ./results.sh", "tt-cmd");
      printRule();
      print("RESULT: <span class='tt-nw'><span class='tt-ok'>" + okCount + " / " + total + "</span> correct</span>  ·  <span class='tt-white tt-nw'>" + score + " / " + maxScore + " pts</span>", "tt-big");
      print(esc(verdict) + " <span class='tt-dim tt-nw'>(" + timerEl.textContent.split(" ·")[0] + " · best streak: " + bestStreak + ")</span>");
      printRule();
      items.forEach(function (it, i) {
        var r = results[i] || { ok: false, pts: 0 };
        if (r.ok) {
          print("<span class='tt-ok'>✓</span> <span class='tt-dim'>" + (i + 1) + ".</span> " + formatFilled(it.q, it.answers[0], false) + " <span class='tt-dim tt-nw'>(+" + r.pts + (r.secondTry ? " · 2nd try" : "") + ")</span>");
        } else {
          print("<span class='tt-bad'>✗</span> <span class='tt-dim'>" + (i + 1) + ".</span> " + formatFilled(it.q, it.answers[0], true));
        }
      });
      printRule();
      print("<span class='tt-ok'>session complete.</span> <span class='tt-dim'>type</span> <span class='tt-cyan'>restart</span> <span class='tt-dim'>to run again.</span>");
      createPrompt(!!shouldFocus);
    }

    function handleFinishCmd(raw) {
      var trimmed = String(raw || "").trim();
      if (!trimmed) { focusInput(); return; }
      freezePrompt(trimmed);
      var low = norm(trimmed);
      if (low === "restart" || low === "reset") { reset(true); return; }
      print("<span class='tt-dim'>bash: " + esc(trimmed.split(/\s+/)[0]) + ": command not found — type</span> <span class='tt-cyan'>restart</span>");
      createPrompt(true);
    }

    function reset(shouldFocus) {
      clearNext();
      stopTimer();
      idx = 0; score = 0; streak = 0; bestStreak = 0; attempts = 0;
      finished = false; waitingNext = false; results = [];
      seconds = 0; started = false;
      timerEl.textContent = "00:00 · UTF-8 · bash 5.2";
      liveEl.classList.remove("tt-done");
      liveLabel.textContent = "LIVE";
      askQuestion(!!shouldFocus);
    }

    screen.addEventListener("click", function () {
      if (waitingNext) advanceNow();
      else focusInput();
    });
    footLeft.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-cmd]") : null;
      if (!btn) return;
      var cmd = btn.dataset.cmd;
      if (cmd === "skip") { if (waitingNext) advanceNow(); else doSkip(false); }
      else if (cmd === "restart") reset(true);
    });

    askQuestion(false);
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

  /* B.bits (eight bits to switch on and off) is in 08-blocks-bytes.js */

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
  /* ================================================================== Week 7: artificial intelligence (7.1, 7.2, 7.3)
     Hands-on pictures for the AI lectures. Every text a student reads comes from the lecture file (the block's
     fields); these functions only draw and move it. Class names start with vx- (shared by weeks 7, 9 and 10). */

  /* a later step of a small animation, dropped if the reader starts another one: var t = vxClock(); t.at(400, fn); t.clear() */
  function vxClock() {
    var ts = [];
    return {
      at: function (ms, fn) { if (reduce) { fn(); return; } ts.push(setTimeout(fn, ms)); },
      clear: function () { ts.forEach(clearTimeout); ts = []; }
    };
  }
  /* the card every one of these blocks sits in */
  function vxBox(cls, label) {
    var w = h("div", "vx " + cls + " rv");
    if (label) { w.setAttribute("role", "group"); w.setAttribute("aria-label", label); }
    return w;
  }
  function vxLive(cls) { var e = h("div", cls); e.setAttribute("aria-live", "polite"); return e; }
  function vxAgain(e, cls) { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); }
  /* right or wrong, for the blocks that ask: counts once for each question */
  function vxVerdict(ok, html) { return "<p class='" + (ok ? "vx-ok" : "vx-no") + "'>" + svg(ok ? "check" : "close") + "<span><b>" + (ok ? "Right. " : "Not quite. ") + "</b>" + notes(html) + "</span></p>"; }

  /* ---- 7.1 a model learns to predict the price of a flat, in the five steps of the machine learning process: the
     examples arrive (collect), each gets its real price as a label (prepare), a line finds the pattern (train), it is
     checked on examples it has not seen (test), and it predicts the price of a new flat (use).
     { steps: [{ name, html }] (5), axes: [x, y], data, label, seen, unseen, answer, fresh } */
  B.trainlab = function (b) {
    var w = vxBox("vx-train", "How a model is trained"), n = b.steps.length;
    var pts = [[62, 196], [88, 176], [112, 184], [134, 154], [158, 160], [182, 134], [206, 142], [232, 112], [256, 122], [282, 94], [306, 100], [334, 70]];
    var held = [[100, 170], [194, 146], [300, 88]];
    var s = "<svg class='vx-art' viewBox='0 0 460 260' aria-hidden='true'>" +
      "<path class='vx-tr-grid' d='M40 60 H420 M40 105 H420 M40 150 H420 M40 195 H420'/><path class='vx-axis' d='M40 28 V226 H424'/>" +
      "<text class='vx-tr-ax' x='424' y='246' text-anchor='end'>" + b.axes[0] + " →</text><text class='vx-tr-ax' x='48' y='34'>↑ " + b.axes[1] + "</text>";
    pts.forEach(function (p, i) {
      s += "<g class='vx-tr-pt' style='--k:" + i + "'><circle cx='" + p[0] + "' cy='" + p[1] + "' r='7'/><path class='vx-tr-tag' d='M" + (p[0] + 6) + " " + (p[1] - 9) + " l7 -7 h13 v12 h-13 z'/></g>";
    });
    held.forEach(function (p, i) {
      var y = 212 - (p[0] - 40) * .43;
      s += "<g class='vx-tr-held' style='--k:" + i + "'><path d='M" + p[0] + " " + p[1] + " V" + y.toFixed(1) + "'/><circle cx='" + p[0] + "' cy='" + p[1] + "' r='7'/></g>";
    });
    s += "<g class='vx-tr-line'><path d='M40 212 L410 53'/></g>" +
      "<g class='vx-tr-new'><path class='vx-tr-drop' d='M378 226 V67 H40'/><g transform='translate(378 226)'><path class='vx-tr-home' d='M-13 0 V-14 L0 -26 L13 -14 V0 Z'/><path class='vx-tr-door' d='M-4 0 V-10 H4 V0'/></g><circle class='vx-tr-hit' cx='378' cy='67' r='9'/></g></svg>";
    var stage = h("div", "vx-stage vx-tr-stage", s +
      "<span class='vx-tr-cap a'>" + b.data + "</span><span class='vx-tr-cap b'>" + b.label + "</span><span class='vx-tr-cap c'>" + b.seen + "</span><span class='vx-tr-cap d'>" + b.unseen + "</span><span class='vx-tr-cap e'><small>" + b.fresh + "</small><b>" + b.answer + "</b></span>");
    var say = vxLive("vx-say");
    var st = stepper(n, function (k) {
      for (var i = 0; i < n; i++) stage.classList.toggle("at" + i, i <= k);
      stage.dataset.now = k;
      say.innerHTML = "<span class='vx-num'>" + (k + 1) + "</span><div><b>" + b.steps[k].name + "</b><p>" + notes(b.steps[k].html) + "</p></div>";
      vxAgain(say, "in");
    }, 3000, function (k) { return b.steps[k].name + ". " + b.steps[k].html; });
    add(w, st.rail, stage, say, st.nav);
    st.go(0);
    return w;
  };

  /* ---- 7.1 three ways to learn: with labelled examples, without labels, by trial and error. Each is drawn as it
     learns when the reader presses the button.
     { modes: [{ k: "sup" | "uns" | "rei", name, how, ex, words }], go, again } */
  B.learntypes = function (b) {
    var w = vxBox("vx-learn", "Three types of machine learning"), cur = 0, clock = vxClock(), tries = 0;
    var stage = h("div", "vx-stage vx-le-stage"), info = vxLive("vx-le-info"), go = button("btn sm", "");
    var tabs = sxTabs(b.modes.map(function (m) { return m.name; }), 0, function (i) { cur = i; draw(); });
    var CAT = "<path class='vx-cat' d='M-9 7 V-3 L-10 -11 L-4 -7 H4 L10 -11 L9 -3 V7 Q0 13 -9 7 Z'/><circle cx='-4' cy='0' r='1.4'/><circle cx='4' cy='0' r='1.4'/>";
    var NOT = ["<path d='M-9 8 L0 -9 L9 8 Z'/>", "<rect x='-8' y='-8' width='16' height='16' rx='3'/>", "<circle r='9'/>"];
    var SUP = [[70, 60, 1], [350, 70, 1], [150, 170, 1], [260, 50, 1], [110, 110, 0], [300, 160, 0], [200, 100, 0], [390, 130, 0]];
    var SUPTO = [[60, 60], [120, 60], [60, 125], [120, 125], [340, 60], [400, 60], [340, 125], [400, 125]];
    var UNS = [], C = [[90, 80], [230, 150], [370, 80]], rnd = seeded(77);
    for (var i = 0; i < 18; i++) { var c = C[i % 3], a = i * 2.4, r = 10 + (i % 6) * 4.6; UNS.push([40 + rnd() * 380, 24 + rnd() * 160, c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, i % 3]); }
    function svgOpen() { return "<svg class='vx-art' viewBox='0 0 460 210' aria-hidden='true'>"; }
    function draw() {
      clock.clear(); tries = 0;
      var m = b.modes[cur], s = svgOpen();
      stage.className = "vx-stage vx-le-stage k-" + m.k;
      if (m.k === "sup") {
        s += "<path class='vx-le-wall' pathLength='1' d='M230 14 V178'/>";
        SUP.forEach(function (p, i) {
          var to = SUPTO[i];
          s += "<g class='vx-le-photo" + (p[2] ? " cat" : "") + "' style='--x:" + p[0] + "px;--y:" + p[1] + "px;--tx:" + to[0] + "px;--ty:" + to[1] + "px;--k:" + i + "'><rect x='-22' y='-20' width='44' height='40' rx='7'/><g class='vx-le-pic' transform='translate(0 -4)'>" + (p[2] ? CAT : NOT[i % 3]) + "</g><text y='32'>" + (p[2] ? "cat" : "not cat") + "</text></g>";
        });
        s += "<g class='vx-le-fresh'><rect x='-24' y='-22' width='48' height='44' rx='8'/><g transform='translate(0 0) scale(1.15)'>" + CAT + "</g></g>";
      } else if (m.k === "uns") {
        C.forEach(function (c, i) { s += "<circle class='vx-le-ring' style='--k:" + i + "' cx='" + c[0] + "' cy='" + c[1] + "' r='52'/>"; });
        UNS.forEach(function (p, i) { s += "<g class='vx-le-cust g" + p[4] + "' style='--x:" + p[0].toFixed(0) + "px;--y:" + p[1].toFixed(0) + "px;--tx:" + p[2].toFixed(0) + "px;--ty:" + p[3].toFixed(0) + "px;--k:" + (i % 6) + "'><circle cy='-5' r='4.4'/><path d='M-7 8 Q-7 1 0 1 Q7 1 7 8 Z'/></g>"; });
      } else {
        for (var y = 0; y < 3; y++) for (var x = 0; x < 6; x++) s += "<rect class='vx-le-cell' x='" + (72 + x * 54) + "' y='" + (18 + y * 54) + "' width='48' height='48' rx='9'/>";
        [[2, 1], [3, 0], [4, 2]].forEach(function (c) { s += "<g class='vx-le-trap' transform='translate(" + (96 + c[0] * 54) + " " + (42 + c[1] * 54) + ")'><path d='M-10 -10 L10 10 M10 -10 L-10 10'/></g>"; });
        s += "<g class='vx-le-goal' transform='translate(366 42)'><path d='M0 -14 L4.4 -4.6 L14 -4 L6.6 2.8 L9 13 L0 7.4 L-9 13 L-6.6 2.8 L-14 -4 L-4.4 -4.6 Z'/></g><polyline class='vx-le-path' points=''/>" +
          "<g class='vx-le-bot' style='--x:96px;--y:150px'><rect x='-14' y='-13' width='28' height='25' rx='8'/><circle cx='-5' cy='-2' r='2.6'/><circle cx='5' cy='-2' r='2.6'/><path d='M0 -13 V-20'/><circle cx='0' cy='-21' r='2.4'/></g>";
      }
      stage.innerHTML = s + "</svg><span class='vx-le-tag'></span>";
      info.innerHTML = "<h5>" + m.name + "</h5><p>" + notes(m.how) + "</p><p class='vx-ex'>" + notes(m.ex) + "</p><p class='vx-keys'>" + m.words.map(function (x) { return "<span>" + x + "</span>"; }).join("") + "</p>";
      vxAgain(info, "in");
      go.innerHTML = svg("play") + b.go;
    }
    function tag(t, cls) { var e = stage.querySelector(".vx-le-tag"); e.textContent = t; e.className = "vx-le-tag " + (cls || ""); vxAgain(e, "in"); }
    /* the game: three tries; the first two meet a penalty, the third finds the way to the reward */
    var PATHS = [[[0, 2], [1, 2], [2, 2], [2, 1]], [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2]], [[0, 2], [1, 2], [2, 2], [3, 2], [3, 1], [4, 1], [5, 1], [5, 0]]];
    function play() {
      var p = PATHS[tries % 3], last = tries % 3 === 2, bot = stage.querySelector(".vx-le-bot"), line = stage.querySelector(".vx-le-path"), done = "";
      clock.clear(); bot.classList.remove("win", "hurt"); go.disabled = !reduce;
      p.forEach(function (q, i) {
        clock.at(i * 300, function () {
          var x = 96 + q[0] * 54, y = 42 + q[1] * 54;
          bot.style.setProperty("--x", x + "px"); bot.style.setProperty("--y", y + "px");
          done += x + "," + y + " "; line.setAttribute("points", done);
          if (i === p.length - 1) { bot.classList.add(last ? "win" : "hurt"); tag(last ? "reward: points" : "penalty", last ? "good" : "bad"); go.disabled = false; tries++; go.innerHTML = svg("repeat") + (last ? b.again : b.next); }
        });
      });
    }
    go.addEventListener("click", function () {
      var k = b.modes[cur].k;
      if (k === "rei") { play(); return; }
      if (stage.classList.contains("done")) { draw(); return; }
      stage.classList.add("done");
      go.innerHTML = svg("repeat") + b.again;
      if (k === "sup") clock.at(1500, function () { stage.classList.add("fresh"); clock.at(700, function () { tag("prediction: cat", "good"); }); });
      else clock.at(1100, function () { tag("groups", "good"); });
    });
    add(w, tabs, h("div", "vx-two"));
    add(w.lastChild, h("div", null), info);
    add(w.lastChild.firstChild, stage, go);
    draw();
    return w;
  };

  /* ---- 7.1 the spam filter from the reading: choose what a new message contains, and the model compares it with the
     patterns it has learned. Reporting a message as spam gives it a new labelled example, and it learns.
     { signals: [{ k: "words" | "link" | "sender", label }], ask, spam, ham, fp, report, learned } */
  B.spamlab = function (b) {
    var w = vxBox("vx-spam", "A spam filter you can test"), on = {}, taught = false, sent = false;
    var chips = h("div", "vx-chips"), stage = h("div", "vx-stage vx-sp-stage"), out = vxLive("vx-sp-out"), acts = h("div", "vx-row");
    b.signals.forEach(function (s) {
      var c = button("vx-chip", svg(s.k === "link" ? "link" : s.k === "sender" ? "user" : "chat") + s.label);
      c.setAttribute("aria-pressed", "false");
      c.addEventListener("click", function () { on[s.k] = !on[s.k]; c.classList.toggle("on", !!on[s.k]); c.setAttribute("aria-pressed", on[s.k] ? "true" : "false"); sent = false; draw(); });
      add(chips, c);
    });
    stage.innerHTML = "<div class='vx-sp-mail'><span class='vx-sp-from'>" + svg("user") + "<i></i></span><i class='l1'></i><i class='l2'></i><i class='l3'></i><span class='vx-sp-link'>" + svg("link") + "<i></i></span></div>" +
      "<div class='vx-sp-model'><svg viewBox='0 0 120 90' aria-hidden='true'>" + net() + "</svg><b>" + b.model + "</b></div>" +
      "<div class='vx-sp-boxes'><span class='in'>" + svg("mail") + "<b>" + b.ham + "</b></span><span class='sp'>" + svg("block") + "<b>" + b.spam + "</b></span></div>";
    /* a little network: three layers, every node joined to the next layer */
    function net() {
      var L = [[14, [18, 45, 72]], [60, [10, 33, 57, 80]], [106, [30, 60]]], s = "";
      for (var l = 0; l < 2; l++) L[l][1].forEach(function (y1, i) { L[l + 1][1].forEach(function (y2, j) { s += "<path style='--k:" + ((i + j) % 4) + "' d='M" + L[l][0] + " " + y1 + " L" + L[l + 1][0] + " " + y2 + "'/>"; }); });
      L.forEach(function (c, l) { c[1].forEach(function (y, i) { s += "<circle style='--k:" + (l * 2 + i) + "' cx='" + c[0] + "' cy='" + y + "' r='6.5'/>"; }); });
      return s;
    }
    function count() { return b.signals.filter(function (s) { return on[s.k]; }).length; }
    function draw() {
      stage.classList.toggle("s-words", !!on.words); stage.classList.toggle("s-link", !!on.link); stage.classList.toggle("s-sender", !!on.sender);
      stage.classList.toggle("sent", sent);
      var n = count(), spam = n >= (taught ? 1 : 2);
      stage.classList.toggle("to-spam", sent && spam); stage.classList.toggle("to-in", sent && !spam);
      acts.innerHTML = ""; out.innerHTML = "";
      var go = button("btn sm", svg("mail") + b.go);
      go.addEventListener("click", function () { sent = true; draw(); });
      if (!sent) { add(acts, go); out.innerHTML = "<p class='vx-hint'>" + b.ask + "</p>"; return; }
      out.innerHTML = "<p>" + svg(spam ? "block" : "check") + "<span>" + notes(spam ? b.saysSpam : b.saysHam) + "</span></p>";
      if (spam) add(out, h("p", "vx-hint", b.fp));
      if (!spam && n > 0) {
        var rep = button("btn sm ghost", svg("warn") + b.report);
        rep.addEventListener("click", function () { taught = true; sent = false; draw(); stage.classList.add("learn"); setTimeout(function () { stage.classList.remove("learn"); }, 1400); out.innerHTML = "<p>" + svg("repeat") + "<span>" + notes(b.learned) + "</span></p>"; });
        add(acts, rep);
      }
      var re = button("btn sm ghost", svg("repeat") + b.another);
      re.addEventListener("click", function () { on = {}; sent = false; each(chips.children, function (c) { c.classList.remove("on"); c.setAttribute("aria-pressed", "false"); }); draw(); });
      add(acts, re);
    }
    add(w, chips, stage, out, acts);
    draw();
    return w;
  };

  /* ---- 7.2 eight AI applications: tap one and watch what the AI does.
     { items: [{ k: code | spam | rec | vision | speech | trans | chat | anom, name, does, ex }] } */
  B.applab = function (b) {
    var w = vxBox("vx-apps", "AI applications"), tiles = h("div", "vx-ap-tiles"), stage = h("div", "vx-stage vx-ap-stage"), info = vxLive("vx-ap-info");
    var ICON = { code: "code", spam: "shield", rec: "star", vision: "eye", speech: "sound", trans: "globe", chat: "chat", anom: "chart" };
    function bars(n, f) { var s = ""; for (var i = 0; i < n; i++) s += f(i); return s; }
    var ART = {
      code: function () { return "<div class='vx-ap-code'>" + "<p><i style='--w:7em'></i></p><p class='in'><i style='--w:4em'></i><i style='--w:6em' class='k'></i></p><p class='in ghost'><i style='--w:9em'></i><i style='--w:3em'></i><kbd>" + svg("check") + "</kbd></p><p class='in ghost b'><i style='--w:6em'></i></p></div>"; },
      spam: function () { return "<div class='vx-ap-sort'>" + bars(5, function (i) { return "<span class='" + (i % 2 ? "bad" : "good") + "' style='--k:" + i + "'>" + svg(i === 3 ? "doc" : "mail") + "</span>"; }) + "<b class='good'>" + svg("check") + "safe</b><b class='bad'>" + svg("warn") + "dangerous</b></div>"; },
      rec: function () { return "<div class='vx-ap-rec'>" + bars(5, function (i) { return "<span style='--k:" + i + "' class='" + (i === 3 ? "pick" : "") + "'>" + svg(["play", "sound", "cart", "play", "sound"][i]) + "</span>"; }) + "</div>"; },
      vision: function () { return "<svg class='vx-art' viewBox='0 0 300 170' aria-hidden='true'><g class='vx-ap-face'><circle cx='110' cy='78' r='38'/><path d='M52 160 Q56 124 110 124 Q164 124 168 160'/><circle class='e' cx='97' cy='74' r='4'/><circle class='e' cx='123' cy='74' r='4'/><path d='M96 92 Q110 103 124 92'/></g><g class='vx-ap-mug'><path d='M214 98 h40 v44 q0 10 -10 10 h-20 q-10 0 -10 -10 z M254 108 h8 q10 0 10 12 t-10 12 h-8'/></g><rect class='vx-ap-box a' x='62' y='30' width='96' height='98' rx='8'/><rect class='vx-ap-box b' x='204' y='88' width='78' height='74' rx='8'/><g class='vx-ap-lab a'><rect x='62' y='14' width='44' height='18' rx='5'/><text x='84' y='27'>face</text></g><g class='vx-ap-lab b'><rect x='204' y='72' width='50' height='18' rx='5'/><text x='229' y='85'>object</text></g></svg>"; },
      speech: function () { return "<div class='vx-ap-voice'><div class='w'>" + bars(22, function (i) { return "<i style='--h:" + (18 + Math.abs(Math.sin(i * 1.3)) * 60 + (i % 3) * 8).toFixed(0) + "%;--k:" + i + "'></i>"; }) + "</div>" + svg("arrow") + "<div class='t'>" + bars(3, function (i) { return "<i style='--k:" + i + "'></i>"; }) + "</div></div>"; },
      trans: function () { return "<div class='vx-ap-trans'><span>A</span>" + svg("repeat") + "<span class='b' lang='ar'>ع</span></div>"; },
      chat: function () { return "<div class='vx-ap-chat'><p class='u'>" + svg("question") + "<i></i></p><p class='a'>" + svg("chip") + "<em><i></i><i></i><i></i></em><span><i></i><i></i></span></p></div>"; },
      anom: function () { return "<svg class='vx-art' viewBox='0 0 300 150' aria-hidden='true'><path class='vx-axis' d='M14 12 V134 H290'/><path class='vx-ap-line' pathLength='1' d='M18 104 L40 98 L62 106 L84 96 L106 102 L128 95 L150 104 L166 98 L182 26 L198 100 L220 94 L242 104 L264 97 L286 101'/><circle class='vx-ap-alert' cx='182' cy='26' r='15'/></svg>"; }
    };
    function pick(i) {
      var it = b.items[i];
      each(tiles.children, function (x, k) { x.classList.toggle("on", k === i); x.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      stage.innerHTML = ART[it.k]();
      vxAgain(stage, "go");
      info.innerHTML = "<h5>" + svg(ICON[it.k]) + it.name + "</h5><p>" + notes(it.does) + "</p><p class='vx-ex'>e.g. " + notes(it.ex) + "</p>";
      vxAgain(info, "in");
    }
    b.items.forEach(function (it, i) {
      var t = button("vx-ap-tile", svg(ICON[it.k]) + "<b>" + it.name + "</b>");
      t.addEventListener("click", function () { pick(i); });
      add(tiles, t);
    });
    add(w, tiles, h("div", "vx-two"));
    add(w.lastChild, stage, info);
    pick(0);
    return w;
  };

  /* ---- 7.2 almost right: run the AI's code with a normal list, then with an empty one. The line that is running
     lights up; the empty list stops it.
     { file, prompt, lines: [html], runs: [{ label, path: [line numbers], out, ok, note }] } */
  B.coderun = function (b) {
    var w = vxBox("vx-code", "Run the code"), clock = vxClock(), done = {};
    var code = h("ol", "vx-co-lines"), con = vxLive("vx-co-out"), acts = h("div", "vx-row"), note = vxLive("vx-co-note");
    b.lines.forEach(function (l) { add(code, h("li", null, "<code>" + l + "</code>")); });
    function lit(n, cls) { each(code.children, function (li, i) { li.classList.toggle("now", i === n && !cls); li.classList.toggle("err", i === n && cls === "err"); }); }
    b.runs.forEach(function (r) {
      var x = button("btn sm" + (r.ok ? "" : " vx-warnbtn"), svg("play") + "<span class='vx-mono'>" + r.label + "</span>");
      x.addEventListener("click", function () {
        clock.clear(); lit(-1); note.innerHTML = ""; con.className = "vx-co-out"; con.innerHTML = "<span class='vx-cur'></span>";
        r.path.forEach(function (n, i) { clock.at(i * 330, function () { lit(n); }); });
        clock.at(r.path.length * 330, function () {
          var end = r.path[r.path.length - 1];
          lit(r.ok ? -1 : end, r.ok ? "" : "err");
          con.className = "vx-co-out " + (r.ok ? "ok" : "bad"); con.innerHTML = r.out;
          note.innerHTML = "<p class='" + (r.ok ? "vx-ok" : "vx-no") + "'>" + svg(r.ok ? "check" : "warn") + "<span>" + notes(r.note) + "</span></p>";
          vxAgain(note, "in");
          done[r.label] = 1; x.classList.add("done");
        });
      });
      add(acts, x);
    });
    con.innerHTML = "<span class='vx-cur'></span>";
    add(w, h("p", "vx-co-prompt", svg("chat") + "<span><b>Prompt:</b> <i>" + b.prompt + "</i></span>"),
      h("div", "vx-co-win", "<div class='vx-co-bar'><i></i><i></i><i></i><b>" + b.file + "</b></div>"), acts, note);
    add(w.querySelector(".vx-co-win"), code, con);
    return w;
  };

  /* ---- 7.3 a balanced answer: tap benefits and limitations to put them on the scale. When both sides weigh the same,
     the balanced sentence appears.
     { left: { name, items: [{ b, html }] }, right: { name, items }, hint, done, heavy: [left, right] } */
  B.balance = function (b) {
    var w = vxBox("vx-bal", b.left.name + " and " + b.right.name), on = [[], []];
    var stage = h("div", "vx-stage vx-ba-stage"), msg = vxLive("vx-ba-msg"), cols = h("div", "vx-two vx-ba-cols");
    stage.innerHTML = "<svg class='vx-art' viewBox='0 0 480 230' aria-hidden='true'><path class='vx-ba-foot' d='M190 222 H290 L272 206 H208 Z'/><path class='vx-ba-post' d='M240 208 V58'/>" +
      "<g class='vx-ba-beam'><path d='M92 58 H388'/><g class='vx-ba-pan l'><path class='s' d='M92 58 L52 142 M92 58 L132 142'/><path class='p' d='M40 142 H144 Q136 168 92 168 Q48 168 40 142 Z'/><g class='vx-ba-load'></g></g>" +
      "<g class='vx-ba-pan r'><path class='s' d='M388 58 L348 142 M388 58 L428 142'/><path class='p' d='M336 142 H440 Q432 168 388 168 Q344 168 336 142 Z'/><g class='vx-ba-load'></g></g></g><circle class='vx-ba-hub' cx='240' cy='58' r='11'/></svg>";
    var loads = stage.querySelectorAll(".vx-ba-load");
    function draw() {
      var d = on[1].length - on[0].length, a = Math.max(-14, Math.min(14, d * 5));
      stage.style.setProperty("--a", a + "deg");
      [0, 1].forEach(function (s) {
        var x0 = s ? 388 : 92;
        loads[s].innerHTML = on[s].map(function (i, k) { var row = Math.floor(k / 3), n = Math.min(3, on[s].length - row * 3); return "<g class='vx-ba-w' transform='translate(" + (x0 + (k % 3 - (n - 1) / 2) * 31) + " " + (141 - row * 27) + ")'><path d='M-13 0 L-10 -19 H10 L13 0 Z'/><circle cy='-22' r='4'/></g>"; }).join("");
      });
      var even = on[0].length && on[0].length === on[1].length;
      stage.classList.toggle("even", !!even);
      msg.innerHTML = !on[0].length && !on[1].length ? "<p class='vx-hint'>" + b.hint + "</p>" : even ? "<p class='vx-ok'>" + svg("check") + "<span>" + notes(b.done) + "</span></p>" : "<p class='vx-hint'>" + notes(b.heavy[d < 0 ? 0 : 1]) + "</p>";
    }
    [b.left, b.right].forEach(function (side, s) {
      var c = h("div", "vx-ba-col s" + s, "<h5>" + side.name + "</h5>");
      side.items.forEach(function (it, i) {
        var x = button("vx-ba-item", "<b>" + it.b + "</b>" + (it.html ? "<span>" + it.html + "</span>" : ""));
        x.setAttribute("aria-pressed", "false");
        x.addEventListener("click", function () { var at = on[s].indexOf(i); if (at === -1) on[s].push(i); else on[s].splice(at, 1); x.classList.toggle("on", at === -1); x.setAttribute("aria-pressed", at === -1 ? "true" : "false"); draw(); });
        add(c, x);
      });
      add(cols, c);
    });
    add(w, stage, msg, cols);
    draw();
    return w;
  };

  /* ---- 7.3 what makes AI trustworthy: six qualities round a wheel. Explore them, or decide which one is missing
     when a system fails.
     { center, tabs: [explore, missing], items: [{ icon, name, means }], ask, cases: [{ t, g, why }] } */
  B.trustwheel = function (b) {
    var ctx = CTX, w = vxBox("vx-trust", b.center), mode = 0, ci = 0, tried = {}, score = 0, n = b.items.length;
    practiceTotal += b.cases.length;
    var wheel = h("div", "vx-tw-wheel"), panel = vxLive("vx-tw-panel"), nodes = [];
    add(wheel, h("span", "vx-tw-mid", svg("shield") + "<b>" + b.center + "</b>"));
    b.items.forEach(function (it, i) {
      var a = (-90 + i * 360 / n) * Math.PI / 180, x = button("vx-tw-node", ico(it.icon) + "<b>" + it.name + "</b>");
      x.style.setProperty("--x", (50 + 37 * Math.cos(a)).toFixed(2) + "%"); x.style.setProperty("--y", (50 + 38 * Math.sin(a)).toFixed(2) + "%");
      x.addEventListener("click", function () { tap(i); });
      nodes.push(x); add(wheel, x);
    });
    var tabs = sxTabs(b.tabs, 0, function (i) { mode = i; draw(); });
    function light(k, cls) { nodes.forEach(function (x, i) { x.classList.remove("on", "gap", "miss"); if (i === k) x.classList.add(cls); }); }
    function draw() {
      light(-1); wheel.classList.toggle("ask", mode === 1);
      if (mode === 0) { tap(0); return; }
      if (ci >= b.cases.length) {
        panel.innerHTML = "<h5>" + score + " / " + b.cases.length + "</h5>";
        var re = button("btn sm ghost", svg("repeat") + "Try again");
        re.addEventListener("click", function () { ci = 0; score = 0; tried = {}; draw(); }); add(panel, re); return;
      }
      panel.innerHTML = "<p class='vx-hint'>" + b.ask + "</p><p class='vx-q'><span class='vx-num'>" + (ci + 1) + "</span><span>" + notes(b.cases[ci].t) + "</span></p>";
      vxAgain(panel, "in");
    }
    function tap(i) {
      if (mode === 0) { light(i, "on"); panel.innerHTML = "<h5>" + ico(b.items[i].icon) + b.items[i].name + "</h5><p>" + notes(b.items[i].means) + "</p>"; vxAgain(panel, "in"); return; }
      if (ci >= b.cases.length || tried[ci]) return;
      var c = b.cases[ci], ok = c.g === i;
      tried[ci] = 1; record(ctx + "." + ci, ok); if (ok) score++;
      if (typeof hitStreak === "function") hitStreak(ok);
      light(c.g, "gap"); if (!ok) nodes[i].classList.add("miss");
      panel.innerHTML += vxVerdict(ok, "<b>" + b.items[c.g].name + ":</b> " + c.why);
      var nx = button("btn sm", ci + 1 < b.cases.length ? "Next →" : "See your score");
      nx.addEventListener("click", function () { ci++; draw(); }); add(panel, nx);
    }
    add(w, tabs, h("div", "vx-two vx-tw-two"));
    add(w.lastChild, wheel, panel);
    draw();
    return w;
  };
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
  /* once a word-by-word reveal finishes, unwrap the temporary spans back into plain text so highlighting never
     replays the reveal animation or splits Arabic words across inline-block boxes */
  function settleWords(box, cls) {
    if (!box) return;
    var spans = box.querySelectorAll("." + cls);
    if (!spans.length) { box.classList.add("st-settled"); return; }
    var ms = reduce ? 0 : (spans.length * 55 + 480);
    setTimeout(function () {
      if (!box.isConnected) return;
      box.classList.add("st-settled");
      if (box.querySelector(".mn, .un, mark.find-hit")) return;
      var cur = box.querySelectorAll("." + cls);
      for (var i = 0; i < cur.length; i++) {
        var sp = cur[i], p = sp.parentNode;
        if (!p) continue;
        while (sp.firstChild) p.insertBefore(sp.firstChild, sp);
        p.removeChild(sp);
        p.normalize();
      }
    }, ms);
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
        if (typeof hitStreak === "function") hitStreak(ok);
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
      if (typeof hitStreak === "function") hitStreak(ok);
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

  /* ---- a stepper: a rail of dots, Back / Play / Next, one step at a time (steps, installer, conversion & flowchart labs)
     Default voice is Male, auto-playing cleanly as it enters view (with early prefetch for zero Step-1 delay and a crisp
     520ms breath between steps). Clicking the voice button switches Male ↔ Female directly; a separate small icon-only
     button mutes / unmutes the voice. Preferences travel across .forlab.me via forlab_voice cookie. */
  var TV_KEY = "forlab:tutor-voice", VG_KEY = "forlab:voice";
  /* the tutorial whose voice is playing now: one at a time */
  var TV_OWNER = { now: null };
  function tvOn() {
    if (window.ForlabCookies && window.ForlabCookies.getVoice) return !window.ForlabCookies.getVoice().muted;
    try { return localStorage.getItem(TV_KEY) !== "off"; } catch (e) { return true; }
  }
  function tvGender() {
    if (window.ForlabCookies && window.ForlabCookies.getVoice) return window.ForlabCookies.getVoice().gender;
    try { return localStorage.getItem(VG_KEY) === "female" ? "female" : "male"; } catch (e) { return "male"; }
  }
  function tvSet(on, gender) {
    if (window.ForlabCookies && window.ForlabCookies.setVoice) {
      window.ForlabCookies.setVoice({ muted: !on, gender: gender });
    } else {
      try {
        if (on) localStorage.removeItem(TV_KEY); else localStorage.setItem(TV_KEY, "off");
        localStorage.setItem(VG_KEY, gender);
      } catch (e) { /* not kept on this device */ }
    }
    window.dispatchEvent(new CustomEvent("forlab:voicepref"));
  }
  function tvLabel(vb, mb) {
    var on = tvOn(), g = tvGender();
    if (vb) {
      vb.innerHTML = svg("sound") + "<span>" + (g === "female" ? "Female voice" : "Male voice") + "</span>";
      vb.classList.toggle("off", !on);
      vb.setAttribute("aria-label", "Voice: " + g + ". Switch to " + (g === "female" ? "male" : "female") + " voice");
      vb.title = "Switch to " + (g === "female" ? "male" : "female") + " voice";
    }
    if (mb) {
      mb.innerHTML = svg(on ? "sound" : "mute");
      mb.classList.toggle("muted", !on);
      mb.setAttribute("aria-pressed", String(!on));
      mb.setAttribute("aria-label", on ? "Mute voice" : "Unmute voice");
      mb.title = on ? "Mute voice" : "Unmute voice";
    }
  }
  function stepper(n, show, ms, narr, notSteps) {
    /* the voices are English: an Arabic subject's steps play without them (no voice or mute buttons) */
    var textOf = narr; /* kept for the reading time below, even where there is no voice */
    if (S.lang === "ar") narr = null;
    var k = -1, run = 0, playing = false, used = false, speaking = false, voiced = false, waitTap = null, io = null;
    var rail = h("div", "st-rail"), fill = h("span", "st-fill");
    add(rail, fill);
    rail._narr = narr; /* what each step says: lets a test read every step's spoken text */
    var dots = [];
    for (var i = 0; i < n; i++) (function (i) {
      var d = button("st-dot", "<span>" + (i + 1) + "</span>");
      d.setAttribute("aria-label", notSteps ? String(i + 1) : "Step " + (i + 1));
      d.addEventListener("click", function () { stop(); used = true; go(i, true); });
      dots.push(d); add(rail, d);
    })(i);
    var nav = h("div", "st-nav");
    var back = button("btn sm ghost", "← Back"), play = button("btn sm", "▶ Play"), next = button("btn sm ghost", "Next →");
    back.addEventListener("click", function () { stop(); used = true; go(k - 1, true); });
    next.addEventListener("click", function () { stop(); used = true; go(k + 1, true); });
    play.addEventListener("click", function () {
      if (playing) { stop(); return; }
      used = true;
      start(true);
    });
    var vb = null, mb = null;
    if (narr) {
      vb = button("btn sm ghost st-voice", "");
      mb = button("btn sm ghost st-mute", "");
      tvLabel(vb, mb);
      vb.addEventListener("click", function () {
        /* Direct Male ↔ Female switch; if currently speaking/playing unmuted, switch immediately on this step */
        var on = tvOn(), nextG = tvGender() === "male" ? "female" : "male";
        tvSet(on, nextG);
        if (on && window.ForlabVoice && window.ForlabVoice.warm && k >= 0) {
          if (k + 1 < n) window.ForlabVoice.warm(narr(k + 1));
        }
        if (on && playing && voiced && k >= 0) {
          used = true;
          start(true);
        }
      });
      mb.addEventListener("click", function () {
        var nextOn = !tvOn();
        tvSet(nextOn, tvGender());
        if (!nextOn) {
          if (speaking && window.ForlabVoice) window.ForlabVoice.stop();
          drop();
        } else if (playing && k >= 0) {
          used = true;
          start(true);
        }
      });
      window.addEventListener("forlab:voicepref", function () { tvLabel(vb, mb); });
    }
    /* Playing by itself as it comes into view (play("auto")): it speaks as soon as the browser lets the page make
       sound. That is after any tap, click or key press on the page, and in Chrome and Edge often without one (after a
       click on a link from another page of the site, or on a site the reader often listens to): ForlabVoice.canPlay
       tries to start the audio and says whether it was allowed. Only if the browser refuses does it play silently
       with "Tap to hear", and the reader's first tap anywhere starts the voice from the step it has reached. One
       tutorial speaks at a time: one that arrives while another voice is speaking plays quietly and takes the voice
       over as soon as it is free. */
    var me = {};
    function busyElsewhere() {
      var v = window.ForlabVoice;
      return !!((TV_OWNER.now && TV_OWNER.now !== me) || (v && v.busy && v.busy() && !speaking));
    }
    function canSpeak() { var v = window.ForlabVoice; return !!(narr && v && tvOn() && v.ready && v.ready() && !busyElsewhere()); }
    function once(type, fn) { var f = function () { window.removeEventListener(type, f); fn(); }; window.addEventListener(type, f); }
    function tryVoice(my) {
      var v = window.ForlabVoice;
      if (my !== run || !playing || !narr || !tvOn()) return;
      if (!v) { once("forlab:voice-loaded", function () { tryVoice(my); }); return; }
      /* the voice is taken: keep playing quietly, and speak as soon as it is free */
      if (busyElsewhere()) { setTimeout(function () { tryVoice(my); }, 700); return; }
      (v.canPlay ? v.canPlay() : Promise.resolve(!!(v.ready && v.ready()))).then(function (ok) {
        if (my !== run || !playing) return;
        if (busyElsewhere()) { setTimeout(function () { tryVoice(my); }, 700); return; }
        if (ok) { used = true; start(true); return; }
        hint(true);
        waitTap = function () {
          drop();
          if (my !== run || !playing || !tvOn()) return;
          if (busyElsewhere()) { tryVoice(my); return; }
          used = true;
          start(true);
        };
        window.addEventListener("forlab:audio-ready", waitTap);
      });
    }
    function hint(on) {
      if (!vb) return;
      vb.classList.toggle("tap", on);
      if (on) vb.innerHTML = svg("sound") + "<span>Tap to hear</span>"; else tvLabel(vb, mb);
    }
    function drop() { if (waitTap) { window.removeEventListener("forlab:audio-ready", waitTap); waitTap = null; hint(false); } }
    function auto() {
      if (playing) return;
      warmFirst();
      if (canSpeak()) { used = true; start(true); return; }
      start(false);
      tryVoice(run);
    }
    /* a tutorial that is speaking stops cleanly when scrolled out of view */
    function watch() {
      if (io || !window.IntersectionObserver) return;
      var box = nav.closest ? nav.closest(".cl, .steps, .installer, .fc-sim, .ps-lab") || nav.parentNode : nav.parentNode;
      if (!box) return;
      io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting && playing && voiced) stop(); }); });
      io.observe(box);
    }
    /* prefetch the first three steps well before the block enters view, so they start with no wait. The whole block
       is watched, 1200px ahead: its buttons sit at its foot, and watching only them started the fetch after the block
       had already begun to play. */
    var warmed0 = false;
    function warmFirst() {
      if (warmed0 || !narr || !tvOn()) return;
      if (!window.ForlabVoice || !window.ForlabVoice.warm) { once("forlab:voice-loaded", warmFirst); return; }
      warmed0 = true;
      for (var j = 0; j < Math.min(3, n); j++) window.ForlabVoice.warm(narr(j));
    }
    play.addEventListener("pointerenter", warmFirst);
    play.addEventListener("focus", warmFirst);
    (function nearby(tries) {
      if (!narr || !("IntersectionObserver" in window)) return;
      if (!nav.isConnected) { if (tries < 40) setTimeout(function () { nearby(tries + 1); }, 250); return; }
      var box = (nav.closest && nav.closest(".cl, .steps, .installer, .fc-sim, .ps-lab")) || nav.parentNode || nav;
      var preIo = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) { preIo.disconnect(); warmFirst(); }
      }, { rootMargin: "1200px 0px" });
      preIo.observe(box);
    })(0);
    /* say step i; resolves true once said, false if cut short (another voice started, or Pause), null if not said */
    function say(i, voice) {
      if (!voice || !used || !narr || !window.ForlabVoice || !tvOn()) return Promise.resolve(null);
      speaking = true;
      var p = window.ForlabVoice.say(narr(i), rail.closest(".rv") || rail.parentNode).then(function (r) { speaking = false; return r; }, function () { speaking = false; return null; });
      if (window.ForlabVoice.warm) {
        if (i + 1 < n) window.ForlabVoice.warm(narr(i + 1));
        if (i + 2 < n) window.ForlabVoice.warm(narr(i + 2));
      }
      return p;
    }
    function stop() {
      run++;
      drop();
      if (TV_OWNER.now === me) TV_OWNER.now = null;
      playing = false;
      play.textContent = "▶ Play";
      if (speaking && window.ForlabVoice) window.ForlabVoice.stop();
    }
    /* how long a card stays on screen when it is not spoken: time to read its text (about 150 words a minute in
       Arabic, 190 in English, plus a second and a half to look at it), never less than the block's own time */
    function readFor(i) {
      var t = textOf ? String(textOf(i) || "").replace(/<[^>]*>/g, " ") : "";
      var words = t.split(/\s+/).filter(Boolean).length;
      return Math.min(40000, Math.max(ms || 2600, 1500 + words * (S.lang === "ar" ? 400 : 320)));
    }
    /* play from the step shown (from the first if at the end): crisp 520ms beat between spoken instructions */
    function start(voice) {
      var my = ++run;
      playing = true;
      voiced = !!voice;
      if (voice) { watch(); TV_OWNER.now = me; }
      play.textContent = "❚❚ Pause";
      var said = k >= n - 1 || k < 0 ? go(0, voice) : say(k, voice);
      (function hold(p) {
        var t0 = Date.now();
        p.then(function (r) {
          if (my !== run) return;
          if (r === false) { stop(); return; }
          setTimeout(function () {
            if (my !== run) return;
            if (k >= n - 1) { stop(); return; }
            hold(go(k + 1, voice));
          }, r === true ? 520 : Math.max(0, readFor(k) - (Date.now() - t0)));
        });
      })(said);
    }
    function go(i, voice) {
      if (i < 0 || i >= n || i === k) return Promise.resolve(null);
      var dir = i > k ? 1 : -1;
      k = i;
      dots.forEach(function (d, j) { d.classList.toggle("on", j === k); d.classList.toggle("past", j < k); if (j === k) d.setAttribute("aria-current", "step"); else d.removeAttribute("aria-current"); });
      fill.style.width = (n > 1 ? k / (n - 1) * 100 : 100) + "%";
      back.disabled = k === 0; next.disabled = k === n - 1;
      show(k, dir);
      return say(k, voice);
    }
    add(nav, back, play, next, vb, mb);
    /* play(true): as if the reader pressed Play (spoken); play("auto"): plays by itself as it comes into view (spoken
       once the page may make sound); play(false): plays silently */
    return { rail: rail, nav: nav, go: function (i) { return go(i, false); }, stop: stop,
      play: function (mode) { if (mode === "auto") { auto(); return; } if (mode) used = true; if (!playing) start(!!mode); } };
  }

  /* ---- a process, step by step (3.3 automatic update)
     { t: "steps", title?, list?, steps: [{ icon?, title, html? }] }   list: true for items that are not steps of a
     process (issues, challenges): each card is numbered "2 of 6", never "Step 2 of 6" */
  B.steps = function (b) {
    var w = h("div", "steps rv");
    if (b.title) add(w, h("h4", "st-title", b.title));
    var stage = h("div", "st-stage");
    stage.setAttribute("aria-live", "polite");
    var s = stepper(b.steps.length, function (k, dir) {
      var it = b.steps[k];
      var card = h("div", "st-card " + (dir > 0 ? "from-r" : "from-l"),
        "<span class='st-n'>" + (b.list ? "" : "Step ") + (k + 1) + " of " + b.steps.length + "</span>" + (it.icon ? "<span class='st-ico'>" + ico(it.icon) + "</span>" : "") +
        "<h5>" + it.title + "</h5>" + (it.html ? "<p>" + wordsIn(it.html, "st-w") + "</p>" : ""));
      stage.innerHTML = "";
      add(stage, card);
      settleWords(card, "st-w");
    }, b.ms, function (k) { var it = b.steps[k]; return (b.list ? "" : "Step " + (k + 1) + ". ") + it.title + ". " + (it.html || ""); }, b.list);
    add(w, s.rail, stage, s.nav);
    s.go(0);
    w.dataset.inview = "play";
    w._play = function () { if (!reduce) s.play("auto"); };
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
    var prev = button("ro-arrow", BACK_ARROW), nxt = button("ro-arrow", NEXT_ARROW);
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
      say.classList.remove("st-settled");
      settleWords(say, "in-w");
      say.classList.remove("in"); void say.offsetWidth; say.classList.add("in");
    }, b.ms || 3200, function (k) { var st = b.steps[k]; return "Step " + (k + 1) + ". " + st.title + ". " + (st.say || ""); });
    add(w, s.rail, win, say, s.nav);
    s.go(0);
    w.dataset.inview = "play";
    w._play = function () { if (!reduce) s.play("auto"); };
    return w;
  };
  /* ------------------------------------------------------------------ one byte, lit up
     bits      (4.1) eight switches with lamps; each lit bit sends its place value down a wire to the bus, and the
               value rolls to its new number in binary, decimal, hex and octal. Fields: start ("00001011"),
               show (["bin","dec","hex","oct"], the read-outs and their order), tags (MSB and LSB labels, default on),
               group (the label under each group of four bits, default "4 bits").
     bytelens  (4.2) the same switches feed four live meanings of one byte: a number (0 to 255), a character (ASCII),
               a colour value and part of an IPv4 address. Fields: start, presets ([{ label, bits }]), ip (the first
               three bytes, default [192, 168, 1]), channel ("r", "g" or "b"), group (default "nibble").
     units     (4.2) the units from a bit to a terabyte as a staircase of drawings; each step shows its size and
               example. Fields: items ([{ name, sym, size, ex, icon }]; icon is one of bit nibble byte doc photo film
               drive) and by (the label on each rise, one fewer than the items). */
  var BX_EXP = ["⁰", "¹", "²", "³", "⁴", "⁵", "⁶", "⁷"];
  function bxHex(v) { return ("0" + v.toString(16).toUpperCase()).slice(-2); }
  function bxVal(st) { return st.reduce(function (a, s) { return a * 2 + s; }, 0); }
  function bxBits(s) { return /^[01]{8}$/.test(s || "") ? s.split("").map(Number) : [0, 0, 0, 0, 0, 0, 0, 0]; }
  /* a number that rolls from the value it shows to the new one */
  function bxRoll(el, to, fmt) {
    fmt = fmt || String;
    var from = el.dataset.v == null ? to : +el.dataset.v;
    el.dataset.v = to;
    if (el._raf) cancelAnimationFrame(el._raf);
    if (reduce || from === to) { el.textContent = fmt(to); return; }
    var t0 = 0;
    function f(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / 460), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(Math.round(from + (to - from) * e));
      el._raf = k < 1 ? requestAnimationFrame(f) : 0;
    }
    el._raf = requestAnimationFrame(f);
  }
  /* restart a one-shot animation class */
  function bxZap(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  /* the eight switches, their wires, the bus and the two groups of four bits */
  function bxRig(st, o, onFlip) {
    var rig = h("div", "bx-rig"), keys = h("div", "bx-keys"), bus = h("div", "bx-bus", "<i></i>"), nibs = h("div", "bx-nibs");
    st.forEach(function (_, i) {
      var p = 7 - i, pv = 1 << p;
      var k = button("bx-key", "<span class='bx-pv'><i>2" + BX_EXP[p] + "</i><b>" + pv + "</b></span><span class='bx-lamp'></span>" +
        "<span class='bx-d'>0</span>" + (o.tags ? "<span class='bx-tag'>" + (i === 0 ? "MSB" : i === 7 ? "LSB" : "") + "</span>" : "") + "<span class='bx-wire'></span>");
      k.setAttribute("aria-label", "Bit with place value " + pv);
      k.style.setProperty("--k", i);
      k.addEventListener("click", function () { st[i] = st[i] ? 0 : 1; bxZap(k, "zap"); bxZap(bus, "zap"); onFlip(i); });
      add(keys, k);
    });
    [0, 1].forEach(function () { add(nibs, h("div", "bx-nib", "<span class='bx-nb'></span><span class='bx-nh'><small>" + esc(o.group) + " →</small><b></b></span>")); });
    add(rig, keys, bus, nibs);
    rig.sync = function () {
      each(keys.children, function (k, i) {
        k.classList.toggle("on", !!st[i]);
        k.querySelector(".bx-d").textContent = st[i];
        k.setAttribute("aria-pressed", st[i] ? "true" : "false");
      });
      bus.classList.toggle("on", st.indexOf(1) !== -1);
      each(nibs.children, function (n, j) {
        var four = st.slice(j * 4, j * 4 + 4), d = HEXD[parseInt(four.join(""), 2)], b = n.querySelector(".bx-nh b");
        n.querySelector(".bx-nb").textContent = four.join("");
        if (b.textContent !== d) { b.textContent = d; bxZap(b, "bx-pp"); }
        n.classList.toggle("on", four.indexOf(1) !== -1);
      });
    };
    return rig;
  }
  /* "64 + 1 = 65": a chip for each lit place value; the one just switched on pops in */
  function bxSum(el, st, flipped) {
    var parts = [], val = bxVal(st);
    st.forEach(function (s, i) { if (s) parts.push("<span class='bx-chip" + (i === flipped ? " new" : "") + "'>" + (1 << (7 - i)) + "</span>"); });
    el.innerHTML = parts.length ? parts.join("<i>+</i>") + "<i>=</i><b>" + val + "</b>" : "<span class='bx-none'>All bits are 0, so the value is 0</span>";
  }

  B.bits = function (b) {
    var st = bxBits(b.start), w = h("div", "bx rv"), out = h("div", "bx-out"), sum = h("p", "bx-sum");
    var show = b.show || ["bin", "dec", "hex", "oct"], cells = {};
    var NAMES = { bin: "Binary", dec: "Decimal", hex: "Hexadecimal", oct: "Octal" };
    var rig = bxRig(st, { tags: b.tags !== false, group: b.group || "4 bits" }, function (i) { render(i); });
    show.forEach(function (k) {
      var c = h("div", "bx-r bx-r-" + k, "<small>" + NAMES[k] + "</small><b></b>");
      cells[k] = c.querySelector("b");
      add(out, c);
    });
    out.setAttribute("aria-live", "polite");
    function render(flipped) {
      var val = bxVal(st);
      rig.sync();
      if (cells.bin) cells.bin.innerHTML = st.slice(0, 4).join("") + "<span class='bx-gap'></span>" + st.slice(4).join("") + "<sub>2</sub>";
      if (cells.dec) bxRoll(cells.dec, val);
      if (cells.hex) cells.hex.innerHTML = "<span class='bx-0x'>0x</span>" + bxHex(val);
      if (cells.oct) cells.oct.innerHTML = val.toString(8) + "<sub>8</sub>";
      bxSum(sum, st, flipped);
    }
    add(w, rig, sum, out);
    render(-1);
    return w;
  };

  /* binary ⇄ hex, live, in two nibbles: { t: "nibmap", start?: "00101101", examples: [{ label, bits? | hex? }],
     steps: { b2h: [lines], h2b: [lines] } }. Tap a bit to flip it (binary → hex: each group of four shows its 8-4-2-1
     sum and its hex digit), or step a hex digit with − / + (hex → binary: its four bits change). An example with fewer
     than 8 bits shows the zeros added on the left, dashed. The steps (from the lecture) sit beside it, and the steps
     of the direction being used light up. */
  B.nibmap = function (b) {
    var HX = "0123456789ABCDEF", W8 = [8, 4, 2, 1];
    var bits = String(b.start || "00101101").split("").map(Number), lead = 0, dir = "b2h", pop = -1;
    var w = h("div", "nm rv"), live = h("div", "nm-live"), board = h("div", "nm-board"), out = h("p", "nm-out");
    out.setAttribute("aria-live", "polite");
    var chips = h("div", "nm-chips", "<span>Try:</span>");
    (b.examples || []).forEach(function (ex) {
      var c = button("nm-chip", ex.label);
      c.addEventListener("click", function () {
        if (ex.bits) { var raw = String(ex.bits); lead = Math.max(0, 8 - raw.length); bits = (new Array(lead + 1).join("0") + raw).slice(-8).split("").map(Number); dir = "b2h"; }
        else { var hx = String(ex.hex).toUpperCase(); hx = (hx.length < 2 ? "0" : "") + hx; bits = hx.split("").map(function (d) { return ("000" + HX.indexOf(d).toString(2)).slice(-4); }).join("").split("").map(Number); lead = 0; dir = "h2b"; }
        pop = 2; render();
      });
      add(chips, c);
    });
    var nibs = [0, 1].map(function (k) {
      var col = h("div", "nm-nib");
      var wt = h("div", "nm-w", W8.map(function (v) { return "<span>" + v + "</span>"; }).join(""));
      var row = h("div", "nm-bits"), cells = [];
      for (var j = 0; j < 4; j++) (function (j) {
        var bt = button("nm-bit", "0");
        bt.setAttribute("aria-label", "Bit " + (k * 4 + j + 1) + " of 8 (worth " + W8[j] + ")");
        bt.addEventListener("click", function () { bits[k * 4 + j] ^= 1; lead = 0; dir = "b2h"; pop = k; render(); });
        cells.push(bt); add(row, bt);
      })(j);
      var sum = h("div", "nm-sum"), arrow = h("div", "nm-arrow", "<span>↓</span><span>↑</span>");
      var hexRow = h("div", "nm-hexrow"), minus = button("nm-step", "−"), digit = h("b", "nm-hex"), plus = button("nm-step", "+");
      minus.setAttribute("aria-label", "Hex digit " + (k + 1) + " down"); plus.setAttribute("aria-label", "Hex digit " + (k + 1) + " up");
      function stepBy(d) {
        var v = (parseInt(bits.slice(k * 4, k * 4 + 4).join(""), 2) + d + 16) % 16, b4 = ("000" + v.toString(2)).slice(-4);
        for (var j = 0; j < 4; j++) bits[k * 4 + j] = +b4[j];
        lead = 0; dir = "h2b"; pop = k; render();
      }
      minus.addEventListener("click", function () { stepBy(-1); });
      plus.addEventListener("click", function () { stepBy(1); });
      add(hexRow, minus, digit, plus);
      add(col, wt, row, sum, arrow, hexRow);
      add(board, col);
      return { cells: cells, sum: sum, digit: digit, col: col };
    });
    var leadTag = h("div", "nm-lead-tag", "leading zeros added");
    add(board, leadTag);
    var steps = h("div", "nm-steps");
    var st = b.steps || {};
    var icoB2H = "<svg viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M4 7h12m0 0-3-3m3 3-3 3M16 13H4'/></svg>";
    var icoH2B = "<svg viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M16 7H4m0 0 3-3M4 7l3 3M4 13h12'/></svg>";
    steps.innerHTML =
      "<div class='nm-st' data-d='b2h'><div class='nm-st-head'><span class='nm-st-ico'>" + icoB2H + "</span><b>Binary → hex</b></div><ol>" + (st.b2h || []).map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol></div>" +
      "<div class='nm-st' data-d='h2b'><div class='nm-st-head'><span class='nm-st-ico'>" + icoH2B + "</span><b>Hex → binary</b></div><ol>" + (st.h2b || []).map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol></div>";
    function render() {
      nibs.forEach(function (n, k) {
        var four = bits.slice(k * 4, k * 4 + 4), v = parseInt(four.join(""), 2), on = [];
        n.cells.forEach(function (c, j) {
          c.textContent = four[j];
          c.classList.toggle("on", four[j] === 1);
          c.classList.toggle("nm-added", k * 4 + j < lead);
          c.setAttribute("aria-pressed", four[j] === 1 ? "true" : "false");
          if (four[j]) on.push(W8[j]);
        });
        n.sum.innerHTML = on.length ? on.join(" + ") + " = <b>" + v + "</b>" : "<b>0</b>";
        n.digit.textContent = HX[v];
        n.digit.setAttribute("title", "");
        n.digit.classList.remove("nm-pop"); if (pop === k || pop === 2) { void n.digit.offsetWidth; n.digit.classList.add("nm-pop"); }
      });
      leadTag.hidden = !lead;
      leadTag.style.setProperty("--lead", lead);
      var dec = parseInt(bits.join(""), 2), hx = HX[parseInt(bits.slice(0, 4).join(""), 2)] + HX[parseInt(bits.slice(4).join(""), 2)];
      out.innerHTML = "<span>Binary <b class='mono'>" + bits.slice(0, 4).join("") + " " + bits.slice(4).join("") + "</b></span><span class='nm-eq'>⇄</span>" +
        "<span>Hex <b class='mono'>" + hx + "</b></span><span class='nm-dec'>= " + dec + " in decimal</span>";
      each(steps.querySelectorAll(".nm-st"), function (x) { x.classList.toggle("on", x.dataset.d === dir); });
      pop = -1;
    }
    add(live, chips, board, out);
    add(w, live, steps);
    render();
    return w;
  };

  B.bytelens = function (b) {
    var st = bxBits(b.start || "01000001"), ip = b.ip || [192, 168, 1], ch = "rgb".indexOf(b.channel || "r");
    var w = h("div", "bx bx-lens rv");
    var rig = bxRig(st, { tags: false, group: b.group || "nibble" }, function (i) { render(i); });

    /* ready-made bytes */
    var pre = null;
    if (b.presets && b.presets.length) {
      pre = h("div", "bx-pre", "<small>Try:</small>");
      b.presets.forEach(function (p) {
        var c = button("bx-pchip", esc(p.label) + " <span class='mono'>" + p.bits + "</span>");
        c.addEventListener("click", function () { var nb = bxBits(p.bits); nb.forEach(function (x, i) { st[i] = x; }); bxZap(rig, "flood"); render(-1); });
        add(pre, c);
      });
    }

    /* the four meanings */
    var grid = h("div", "bxl-grid");
    var num = h("div", "bxl bxl-num",
      "<h5><span>1</span>A number</h5>" +
      "<div class='bxl-gauge'><svg viewBox='0 0 120 68' aria-hidden='true'><path class='bxl-track' d='M10 62 A50 50 0 0 1 110 62'/>" +
      "<path class='bxl-arc' pathLength='255' d='M10 62 A50 50 0 0 1 110 62'/></svg><b class='bxl-big'></b></div>" +
      "<p class='bxl-cap'>One byte: 2⁸ = <b>256</b> values, 0 to 255</p><p class='bx-sum bxl-sum'></p>");
    var chr = h("div", "bxl bxl-chr",
      "<h5><span>2</span>A character</h5>" +
      "<div class='bxl-mon'><div class='bxl-scr'><span class='bxl-glyph'></span><span class='bxl-cur'></span></div><i class='bxl-stand'></i></div>" +
      "<p class='bxl-cap bxl-chcap'></p>");
    var col = h("div", "bxl bxl-col",
      "<h5><span>3</span>A colour value</h5>" +
      "<div class='bxl-seg' role='group' aria-label='Colour channel'></div>" +
      "<div class='bxl-sw'><i></i></div><p class='bxl-hexc mono'></p><p class='bxl-cap bxl-colcap'></p>");
    var adr = h("div", "bxl bxl-ip",
      "<h5><span>4</span>Part of an address</h5>" +
      "<div class='bxl-oct'>" + ip.map(function (x) { return "<span>" + x + "</span><i>.</i>"; }).join("") + "<span class='bxl-me'></span></div>" +
      "<p class='bxl-cap'>An IPv4 address has <b>four bytes</b> (octets). Each part is 0–255.</p>");
    chr.querySelector(".bxl-chcap").setAttribute("aria-live", "polite");
    var seg = col.querySelector(".bxl-seg");
    ["Red", "Green", "Blue"].forEach(function (n, j) {
      var s = button("bxl-ch bxl-ch-" + "rgb"[j], n);
      s.addEventListener("click", function () { ch = j; render(-1); });
      add(seg, s);
    });
    add(grid, num, chr, col, adr);
    stagger(grid.children, 80);

    var big = num.querySelector(".bxl-big"), arc = num.querySelector(".bxl-arc"), glyph = chr.querySelector(".bxl-glyph");
    function render(flipped) {
      var v = bxVal(st), hx = bxHex(v);
      rig.sync();
      /* 1 a number */
      bxRoll(big, v);
      arc.style.strokeDashoffset = String(255 - v);
      bxSum(num.querySelector(".bxl-sum"), st, flipped);
      /* 2 a character: ASCII has 128 (0–127); 0–31 and 127 are control codes */
      var g, cap;
      if (v > 127) { g = "?"; cap = v + " is not in ASCII: ASCII uses <b>7 bits</b>, so it has 128 characters (0–127)."; }
      else if (v < 32 || v === 127) { g = "·"; cap = "In ASCII, " + v + " is a <b>control code</b>, not a letter or a digit."; }
      else if (v === 32) { g = "␣"; cap = "In ASCII, 32 = 0x20 = a <b>space</b>."; }
      else { g = String.fromCharCode(v); cap = "In ASCII, <b>" + esc(g) + "</b> = " + v + " = 0x" + hx + " = <span class='mono'>" + st.join("") + "</span>."; }
      chr.classList.toggle("off", v > 127 || v < 33 || v === 127);
      if (glyph.textContent !== g) { glyph.textContent = g; bxZap(glyph, "bx-ty"); }
      chr.querySelector(".bxl-chcap").innerHTML = cap;
      /* 3 a colour value: this byte in one channel, the other two 0 */
      var rgb = [0, 0, 0]; rgb[ch] = v;
      col.querySelector(".bxl-sw i").style.background = "rgb(" + rgb.join(",") + ")";
      col.querySelector(".bxl-hexc").innerHTML = "#" + rgb.map(function (x, j) { return j === ch ? "<b>" + bxHex(x) + "</b>" : bxHex(x); }).join("");
      col.querySelector(".bxl-colcap").innerHTML = ["red", "green", "blue"].map(function (n, j) { return j === ch ? "<b>" + n + " = " + v + "</b>" : n + " = 0"; }).join(", ") + ".";
      each(seg.children, function (s, j) { s.classList.toggle("on", j === ch); s.setAttribute("aria-pressed", j === ch ? "true" : "false"); });
      /* 4 part of an address */
      var me = adr.querySelector(".bxl-me");
      if (me.textContent !== String(v)) { me.textContent = v; bxZap(me, "bx-pp"); }
    }
    add(w, pre, rig, grid);
    render(-1);
    return w;
  };

  /* the drawings on the unit staircase */
  var BX_ICON = {
    bit: "<rect x='8' y='17' width='32' height='16' rx='8' class='f2'/><circle cx='31' cy='25' r='6' class='f1'/><text x='16' y='29' class='t'>1</text>",
    nibble: "<rect x='9' y='9' width='13' height='13' rx='3' class='f1'/><rect x='26' y='9' width='13' height='13' rx='3' class='f2'/><rect x='9' y='26' width='13' height='13' rx='3' class='f2'/><rect x='26' y='26' width='13' height='13' rx='3' class='f1'/>",
    byte: "<rect x='9' y='7' width='30' height='34' rx='6' class='f1'/><text x='24' y='32' class='t big'>A</text>",
    doc: "<path d='M12 6h17l9 9v27H12z' class='f2'/><path d='M29 6v9h9' class='s'/><path d='M17 22h16M17 28h16M17 34h10' class='s'/>",
    photo: "<rect x='6' y='10' width='36' height='28' rx='4' class='f2'/><circle cx='16' cy='19' r='4' class='f1'/><path d='M8 36l11-11 7 7 6-5 9 9' class='f3'/>",
    film: "<rect x='6' y='12' width='36' height='26' rx='3' class='f2'/><path d='M6 18h36M6 32h36' class='s'/><path d='M10 14v2M16 14v2M22 14v2M28 14v2M34 14v2M38 14v2M10 34v2M16 34v2M22 34v2M28 34v2M34 34v2M38 34v2' class='s'/><path d='M21 21l8 4-8 4z' class='f1'/>",
    drive: "<rect x='7' y='9' width='34' height='30' rx='6' class='f2'/><rect x='12' y='31' width='14' height='3' rx='1.5' class='f3'/><circle cx='34' cy='32.5' r='2.5' class='f1 led'/><path d='M12 15h24' class='s'/>"
  };

  /* put things in order by tapping them: { t: "order", label?, low?, high?, items: [{ k, size? }] (in the right order,
     smallest first), tray: [indexes] (the order they are shown in, as on the slide), by?: ["× 4", …] (between steps) }.
     A right tap moves the item to the next step of a rising ladder and shows its size; a wrong tap shakes and says why.
     One practice item: right when the order was built with no wrong tap. */
  B.order = function (b) {
    if (b.seq) return orderSeq(b);
    var ctx = CTX, items = b.items || [], n = items.length, by = b.by || [];
    var tray = (b.tray && b.tray.length === n ? b.tray : items.map(function (x, i) { return i; }));
    practiceTotal += 1;
    var w = h("div", "od rv"), top = h("div", "od-top"), pool = h("div", "od-pool"), ladder = h("ol", "od-steps");
    var msg = h("p", "od-msg"), again = button("btn sm ghost od-again", "Try again");
    w.setAttribute("role", "group"); w.setAttribute("aria-label", b.label || "Put the items in order");
    msg.setAttribute("aria-live", "polite");
    add(top, h("span", "od-lbl", b.label || "Tap them in order, smallest first"), again);
    var next = 0, wrong = 0, chips = [], rows = [];
    items.forEach(function (it, i) {
      var li = h("li", "od-step");
      li.style.setProperty("--od-w", b.seq ? "100%" : (34 + Math.round(66 * i / Math.max(1, n - 1))) + "%");
      li.innerHTML = "<span class='od-n'>" + (i + 1) + "</span><span class='od-slot'></span><span class='od-bar' aria-hidden='true'><i></i></span>" +
        (i < n - 1 && by[i] ? "<span class='od-by' aria-hidden='true'>" + by[i] + "</span>" : "");
      rows.push(li); add(ladder, li);
    });
    tray.forEach(function (ix) {
      var c = button("od-chip", items[ix].k);
      c.dataset.ix = ix;
      c.addEventListener("click", function () { pickIt(c); });
      chips.push(c); add(pool, c);
    });
    function say(t) { msg.innerHTML = t; }
    function pickIt(c) {
      var ix = +c.dataset.ix;
      if (c.disabled || next >= n) return;
      if (ix !== next) {
        wrong++;
        c.classList.remove("od-no"); void c.offsetWidth; c.classList.add("od-no");
        clearTimeout(c._odT); c._odT = setTimeout(function () { c.classList.remove("od-no"); }, 1400);
        say(b.seq ? "<b>Not yet.</b> " + items[ix].k + " comes later. Find the one that comes next."
          : "<b>Not yet.</b> " + items[ix].k + " is bigger than " + items[next].k + ", which is still in the row. Find the smallest one left.");
        if (typeof hitStreak === "function") hitStreak(false);
        return;
      }
      c.disabled = true; c.classList.add("od-gone");
      var row = rows[next];
      row.querySelector(".od-slot").innerHTML = "<b>" + items[ix].k + "</b>" + (items[ix].size ? "<small>" + items[ix].size + "</small>" : "");
      row.classList.add("od-on");
      next++;
      if (next < n) { say(next === 1 ? "<b>Right:</b> " + items[ix].k + (b.seq ? " comes first. Now the next one." : " is the smallest. Now the next one up.") : "<b>Right.</b> " + (n - next) + " to go."); return; }
      var clean = wrong === 0;
      w.classList.add("od-done");
      say((clean ? "<b>All " + n + " in order, with no wrong tap.</b> " : "<b>All " + n + " in order.</b> <span>Wrong taps: " + wrong + ". Try again for a clean run.</span> ") +
        items.map(function (x) { return x.k; }).join(" " + NEXT_ARROW + " "));
      if (typeof hitStreak === "function") hitStreak(clean);
      record(ctx, clean);
    }
    again.addEventListener("click", function () {
      next = 0; wrong = 0; say("");
      w.classList.remove("od-done");
      chips.forEach(function (c) { c.disabled = false; c.classList.remove("od-gone", "od-no"); });
      rows.forEach(function (r) { r.classList.remove("od-on"); r.querySelector(".od-slot").innerHTML = ""; });
    });
    add(w, top, pool, ladder, msg);
    return w;
  };

  /* put steps in order (seq: true): a trail of numbered stops. A right tap flies the chip onto its stop, the trail
     fills down to it with a burst, and the step's own line from the lecture opens under its name. Right taps in a row
     build a streak; a wrong tap shakes, breaks the streak and makes the next empty stop ask "?". At the end a light
     runs down the whole trail and a stamp says how it went.
     { t: "order", seq: true, time?, label?, items: [{ k, icon?, html?, early? }] (right order), tray: [indexes] }
     early: true for a step that the source also lets come one step sooner: both orders are right.
     time: true for things put in order of their date (events, laws): no "steps", the first stop says earliest and
     the last latest, and the hints speak of earlier and later. */
  function orderSeq(b) {
    var ctx = CTX, items = (b.items || []).slice(), n = items.length;
    var tray = (b.tray && b.tray.length === n ? b.tray : items.map(function (x, i) { return i; }));
    var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    practiceTotal += 1;
    var w = h("div", "od od-seq rv"), top = h("div", "od-top"), pool = h("div", "od-pool"), trail = h("ol", "od-trail");
    var fill = h("span", "od-fill"), msg = h("p", "od-msg"), again = button("btn sm ghost od-again", "Try again");
    var streak = h("span", "od-streak"), stamp = h("div", "od-stamp");
    var R = 15, C = +(2 * Math.PI * R).toFixed(2);
    var ring = h("span", "od-ring", "<svg viewBox='0 0 36 36' aria-hidden='true'><circle cx='18' cy='18' r='" + R + "' class='od-ring-bg'/>" +
      "<circle cx='18' cy='18' r='" + R + "' class='od-ring-on' stroke-dasharray='" + C + "' stroke-dashoffset='" + C + "'/></svg><b>0/" + n + "</b>");
    w.setAttribute("role", "group"); w.setAttribute("aria-label", b.label || (b.time ? "Put them in order of time" : "Put the steps in order")); w.style.setProperty("--n", n);
    msg.setAttribute("aria-live", "polite"); streak.setAttribute("aria-hidden", "true"); stamp.setAttribute("aria-hidden", "true");
    add(top, h("span", "od-lbl", b.label || "Tap the steps in order"), h("span", "od-meta", null), again);
    add(top.querySelector(".od-meta"), streak, ring);
    add(trail, fill);
    var next = 0, wrong = 0, run = 0, gen = 0, chips = [], stops = [];
    items.forEach(function (it, i) {
      var li = h("li", "od-stop" + (i % 2 ? " od-r" : ""));
      li.style.setProperty("--i", i);
      li.innerHTML = "<span class='od-node'><span class='od-num'>" + (i + 1) + "</span><span class='od-ic'>" + (it.icon ? ico(it.icon) : svg("check")) + "</span><span class='od-burst'></span></span>" +
        "<div class='od-card'><span class='od-ph'>" + (!b.time ? "Step " + (i + 1) + " ?" : i === 0 ? "Earliest ?" : i === n - 1 ? "Latest ?" : "?") + "</span><b class='od-name'></b>" + (it.html ? "<span class='od-desc'>" + it.html + "</span>" : "") + "</div>";
      stops.push(li); add(trail, li);
    });
    tray.forEach(function (ix, j) {
      var it = items[ix];
      var c = button("od-chip", (it.icon ? "<span class='od-cic'>" + ico(it.icon) + "</span>" : "") + "<span>" + it.k + "</span>");
      c.dataset.ix = ix; c.style.setProperty("--j", j);
      c.addEventListener("click", function () { pickIt(c); });
      chips.push(c); add(pool, c);
    });
    function say(t) { msg.innerHTML = t; }
    function setRing(k) {
      ring.querySelector(".od-ring-on").setAttribute("stroke-dashoffset", (C * (1 - k / n)).toFixed(2));
      ring.querySelector("b").textContent = k + "/" + n;
    }
    /* the filled part of the trail runs from the first stop's node to the newest filled one */
    function setFill() {
      w.classList.toggle("od-go", next > 0);
      if (!next) { fill.style.height = "0px"; return; }
      var a = stops[0].querySelector(".od-node"), z = stops[next - 1].querySelector(".od-node");
      var top0 = a.offsetTop + stops[0].offsetTop + a.offsetHeight / 2;
      fill.style.top = top0 + "px";
      fill.style.height = Math.max(0, z.offsetTop + stops[next - 1].offsetTop + z.offsetHeight / 2 - top0) + "px";
    }
    function deal() { bump(pool, "od-deal"); clearTimeout(pool._odT); pool._odT = setTimeout(function () { pool.classList.remove("od-deal"); }, 400 + n * 55 + 100); }
    function bump(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
    function burst(stop) {
      var bz = stop.querySelector(".od-burst"), s = "";
      for (var k = 0; k < 10; k++) s += "<i style='--a:" + (k * 36 + (k % 2 ? 14 : 0)) + "deg;--d:" + (k % 3 ? 26 : 34) + "px'></i>";
      bz.innerHTML = s; bump(stop, "od-pop");
    }
    function setStreak() {
      if (run >= 2) { streak.innerHTML = "<b>" + run + "</b> in a row"; bump(streak, "od-hot"); }
      else streak.classList.remove("od-hot");
    }
    /* the chip flies along an arc from the tray onto the stop's card */
    function fly(c, a, card, done) {
      if (calm || !c.animate) { done(); return; }
      var z = card.getBoundingClientRect();
      if (!a.width || !z.width) { done(); return; }
      var g = c.cloneNode(true);
      g.className = "od-chip od-fly"; g.removeAttribute("style");
      g.style.left = a.left + "px"; g.style.top = a.top + "px"; g.style.width = a.width + "px"; g.style.height = a.height + "px";
      document.body.appendChild(g);
      var dx = z.left + 12 - a.left, dy = z.top + 6 - a.top, lift = Math.min(90, 30 + Math.abs(dy) * 0.25);
      var an = g.animate([
        { transform: "translate(0,0) scale(1) rotate(0deg)" },
        { transform: "translate(" + dx * 0.45 + "px," + (dy * 0.45 - lift) + "px) scale(1.18) rotate(" + (dx > 0 ? 8 : -8) + "deg)", offset: 0.45 },
        { transform: "translate(" + dx + "px," + dy + "px) scale(.92) rotate(0deg)", opacity: 0.2 }
      ], { duration: 520, easing: "cubic-bezier(.45,.05,.3,1)" });
      var fin = false;
      function end() { if (fin) return; fin = true; g.remove(); done(); }
      an.onfinish = end; setTimeout(end, 700);
    }
    /* two steps that may come in either order change places: their stops and their chips */
    function swapNext() {
      var x = items[next], y = items[next + 1];
      x.early = y.early = true; items[next] = y; items[next + 1] = x;
      [next, next + 1].forEach(function (i) {
        stops[i].querySelector(".od-ic").innerHTML = items[i].icon ? ico(items[i].icon) : svg("check");
        var d = stops[i].querySelector(".od-desc"); if (d) d.innerHTML = items[i].html || "";
      });
      chips.forEach(function (c) { var i = +c.dataset.ix; if (i === next) c.dataset.ix = next + 1; else if (i === next + 1) c.dataset.ix = next; });
    }
    function pickIt(c) {
      var ix = +c.dataset.ix;
      if (c.disabled || next >= n || w.classList.contains("od-busy")) return;
      if (ix === next + 1 && items[ix].early) { swapNext(); ix = next; }
      if (ix !== next) {
        wrong++; run = 0; setStreak();
        bump(c, "od-no"); clearTimeout(c._odT); c._odT = setTimeout(function () { c.classList.remove("od-no"); }, 1400);
        var s = stops[next]; bump(s, "od-ask"); clearTimeout(s._odT); s._odT = setTimeout(function () { s.classList.remove("od-ask"); }, 1600);
        say("<b>Not yet.</b> " + items[ix].k + (b.time ? " is later. Find the earliest one left." : " comes later. Which one comes at step " + (next + 1) + "?"));
        if (typeof hitStreak === "function") hitStreak(false);
        return;
      }
      var stop = stops[next], k = next, r0 = c.getBoundingClientRect();
      c.disabled = true; c.classList.add("od-gone");
      next++; run++;
      w.classList.add("od-busy");
      var my = gen;
      fly(c, r0, stop.querySelector(".od-card"), function () {
        if (my !== gen) return;
        w.classList.remove("od-busy");
        stop.querySelector(".od-name").innerHTML = items[ix].k;
        stop.classList.add("od-on"); burst(stop); setFill(); setRing(next); setStreak();
        if (next < n) { say(k === 0 ? "<b>Right:</b> " + items[ix].k + (b.time ? " is the earliest. Now the next one in time." : " comes first. Now step 2.") : "<b>Right.</b> " + (n - next) + " to go."); return; }
        finish();
      });
    }
    function finish() {
      var clean = wrong === 0;
      w.classList.add("od-done");
      stamp.innerHTML = clean ? "<b>Clean run</b><small>" + n + " of " + n + ", no wrong tap</small>" : "<b>All in order</b><small>Wrong taps: " + wrong + "</small>";
      stamp.classList.toggle("od-clean", clean);
      say((clean ? "<b>All " + n + " in order, with no wrong tap.</b> " : "<b>All " + n + " in order.</b> <span>Wrong taps: " + wrong + ". Try again for a clean run.</span> ") +
        items.map(function (x) { return x.k; }).join(" " + NEXT_ARROW + " "));
      if (typeof hitStreak === "function") hitStreak(clean);
      record(ctx, clean);
    }
    again.addEventListener("click", function () {
      gen++; next = 0; wrong = 0; run = 0; say(""); setStreak(); setRing(0); setFill();
      w.classList.remove("od-done", "od-busy");
      chips.forEach(function (c) { c.disabled = false; c.classList.remove("od-gone", "od-no"); });
      deal();
      stops.forEach(function (s) { s.classList.remove("od-on", "od-pop", "od-ask"); s.querySelector(".od-name").innerHTML = ""; s.querySelector(".od-burst").innerHTML = ""; });
    });
    window.addEventListener("resize", function () { if (next) setFill(); });
    deal();
    add(w, top, pool, trail, stamp, msg);
    return w;
  }

  B.units = function (b) {
    var items = b.items, by = b.by || [], n = items.length;
    var w = h("div", "bxu rv"), stairs = h("ol", "bxu-st"), card = h("div", "bxu-card");
    card.setAttribute("aria-live", "polite");
    var cur = -1, timer = 0;
    items.forEach(function (it, i) {
      var li = h("li", "bxu-s");
      li.style.setProperty("--i", i);
      li.style.setProperty("--h", (0.22 + 0.78 * i / Math.max(1, n - 1)).toFixed(3));
      var bt = button("bxu-b", "<svg viewBox='0 0 48 48' aria-hidden='true' class='bxu-ic'>" + (BX_ICON[it.icon] || "") + "</svg>" +
        "<span class='bxu-bar'></span><span class='bxu-sym'>" + esc(it.sym) + "</span>");
      bt.setAttribute("aria-label", it.name + ": " + it.size.replace(/<[^>]+>/g, ""));
      bt.addEventListener("click", function () { stop(); pick(i); });
      bt.addEventListener("mouseenter", function () { if (!timer) pick(i); });
      add(li, bt);
      if (i < n - 1 && by[i]) add(li, h("span", "bxu-by", esc(by[i])));
      add(stairs, li);
    });
    function pick(i) {
      if (i === cur) return;
      cur = i;
      each(stairs.children, function (li, j) { li.classList.toggle("on", j === i); li.classList.toggle("lit", j <= i); li.querySelector("button").setAttribute("aria-pressed", j === i ? "true" : "false"); });
      var it = items[i];
      card.innerHTML = "<svg viewBox='0 0 48 48' aria-hidden='true' class='bxu-ic'>" + (BX_ICON[it.icon] || "") + "</svg>" +
        "<div><h5>" + it.name + "</h5><p class='bxu-size'>" + it.size + "</p><p class='bxu-ex'><small>Example</small>" + it.ex + "</p></div>";
      bxZap(card, "bx-in");
    }
    function stop() { clearInterval(timer); timer = 0; w.classList.remove("auto"); }
    w._play = function () {
      if (reduce) return;
      var i = 0; pick(0); w.classList.add("auto");
      timer = setInterval(function () { i++; if (i >= n) { stop(); return; } pick(i); }, 1100);
    };
    w.dataset.inview = "play";
    w.style.setProperty("--n", n);
    add(w, stairs, card);
    pick(reduce ? n - 1 : 0);
    return w;
  };

  /* ------------------------------------------------------------------ the conversion lab (4.2)
     Four conversions, animated one step at a time, each step said in the lecture's own language:
       b2d  binary → decimal: the place values, the positions with a 1, their sum, the check
       d2b  decimal → binary: divide by 2 until the quotient is 0, then read the remainders from bottom to top
       b2h  binary → hex: groups of four bits from the right, leading zeros, one hex digit per group
       h2b  hex → binary: each hex digit becomes four bits
     The reader picks a method, then an example or a number of their own. Fields: modes (which tabs, in order) and
     examples ({ b2d: ["10110"], d2b: [45], b2h: ["101101"], h2b: ["3A"] }; the first of each is shown first).
     Built from parts that appear at a step (data-at), light up at one (data-hi) or stay lit from one (data-on); with
     less motion the parts simply appear. */
  var CL_NAMES = {
    b2d: "Binary → decimal", d2b: "Decimal → binary", b2h: "Binary → hex", h2b: "Hex → binary",
    b2o: "Binary → octal", o2b: "Octal → binary", o2d: "Octal → decimal", o2h: "Octal → hex",
    h2d: "Hex → decimal", h2o: "Hex → octal"
  };
  var CL_ASK = {
    b2d: "A binary number (up to 8 bits)", d2b: "A decimal number from 1 to 255",
    b2h: "A binary number (up to 12 bits)", h2b: "A hex number (1 to 3 digits)",
    b2o: "A binary number (up to 12 bits)", o2b: "An octal number (1 to 4 digits, 0–7)",
    o2d: "An octal number (1 to 4 digits, 0–7)", o2h: "An octal number (1 to 4 digits, 0–7)",
    h2d: "A hex number (1 to 3 digits, 0–F)", h2o: "A hex number (1 to 3 digits, 0–F)"
  };
  var CL_METHOD = {
    b2d: "Method: <b>add the place values</b> (powers of 2) of the bits that are <b>1</b>.",
    o2b: "Method: replace <b>each octal digit</b> with <b>3 bits</b>; keep the inner zeros, drop only the leading zeros.",
    h2b: "Method: replace <b>each hex digit</b> with <b>4 bits</b> (A = 1010 … F = 1111); drop only the leading zeros."
  };
  var ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  var TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  /* a number in words, as the lecture says them (forty-five, one hundred and twenty-eight) */
  function inWords(n) {
    if (n < 20) return ONES[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? "-" + ONES[n % 10] : "");
    return ONES[Math.floor(n / 100)] + " hundred" + (n % 100 ? " and " + inWords(n % 100) : "");
  }
  /* "the sixteens, fours and twos": place values as position names */
  function placeNames(list) {
    var names = list.map(function (v) { var w = inWords(v); return /x$/.test(w) ? w + "es" : w + "s"; });
    return names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : names[0];
  }
  function clList(parts, joiner) { return parts.length > 1 ? parts.slice(0, -1).join(", ") + " " + joiner + " " + parts[parts.length - 1] : parts[0]; }
  var HEXD = "0123456789ABCDEF";
  var SUPD = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  function supNum(n) { return String(n).split("").map(function (c) { return SUPD[+c] || c; }).join(""); }
  function nib(v) { return ("0000" + v.toString(2)).slice(-4); }
  function tri(v) { return ("000" + v.toString(2)).slice(-3); }
  function trimBin(s) { return s.replace(/^0+(?=.)/, ""); }
  function fmtNum(n) { return Number(n).toLocaleString("en-US"); }

  /* ---- what the voice says. A step is shown with symbols (3A7₁₆, A(10) + C(12), 001 → 1) but spoken as a person would
     say it: a step can be { t: what is shown, say: what is spoken }, or one string used for both. */
  var SAY_LETTER = { A: "ay", B: "bee", C: "see", D: "dee", E: "ee", F: "eff" };
  /* digits one by one: "3A7" "three ay seven", "0010" "zero zero one zero" */
  function sayDigits(s) { return String(s).toUpperCase().split("").map(function (c) { return SAY_LETTER[c] || ONES[+c]; }).join(" "); }
  /* a number with its base: "three ay seven base sixteen"; a decimal number is said as a number */
  var SAY_BASE = { 2: "two", 8: "eight", 10: "ten", 16: "sixteen" };
  function sayNum(raw, base) { return base === 10 ? String(raw) : sayDigits(raw) + " base " + SAY_BASE[base]; }
  /* one digit's value: 7 "7"; 10 in hex "ay, which is 10," */
  function sayVal(v, base) { return base === 16 && v > 9 ? SAY_LETTER[HEXD[v]] + ", which is " + v + "," : String(v); }
  /* one digit to write: "7", or "ay" */
  function sayDigit(v) { return v > 9 ? SAY_LETTER[HEXD[v]] : String(v); }
  function sayList(parts) { return clList(parts, "and"); }
  function sayZeros(n) { return n === 1 ? "a zero" : n === 2 ? "two zeros" : "three zeros"; }
  /* every spoken sentence starts with a capital ("Ay is 10."), which also tells the voice where a sentence ends */
  function step(t, say) { return { t: t, say: say.replace(/(^|[.!?]\s+)([a-z])/g, function (m, pre, c) { return pre + c.toUpperCase(); }) }; }
  function stepT(x) { return typeof x === "string" ? x : x.t; }
  function stepSay(x) { return typeof x === "string" ? x : x.say; }
  /* the step line under the stage: what it shows, and (data-say) what the page's read-aloud says for it */
  function showStep(el, i, x) {
    el.innerHTML = "<span class='cl-n'>" + (i + 1) + "</span><span>" + stepT(x) + "</span>";
    if (typeof x === "string") delete el.dataset.say; else el.dataset.say = x.say;
  }

  /* each method: read(text) → a value or null; plan(value) → { html of the stage, steps: [sentence, …] } */
  var CL = {
    b2d: {
      read: function (t) { t = t.replace(/^0b/i, "").replace(/[\s₂]/g, ""); return /^[01]{1,8}$/.test(t) ? t : null; },
      plan: function (bits) {
        var n = bits.length, val = parseInt(bits, 2), ones = [], cols = "";
        bits.split("").forEach(function (bit, i) {
          var pv = Math.pow(2, n - 1 - i);
          if (bit === "1") ones.push(pv);
          cols += "<div class='cl-col" + (bit === "1" ? " one" : "") + "'><span class='cl-pv' data-at='1' style='--i:" + (n - 1 - i) + "'>" + pv + "</span>" +
            "<span class='cl-bit' data-hi='2'" + (bit === "1" ? " data-on='2'" : "") + ">" + bit + "</span>" + (bit === "1" ? "<span class='cl-drop' data-at='3'>+" + pv + "</span>" : "<span class='cl-drop cl-nil'></span>") + "</div>";
        });
        var next = Math.pow(2, n), sum = ones.length > 1 ? ones.join(" + ") + " = " : "";
        return {
          html: "<div class='cl-row'>" + cols + "</div><p class='cl-eq' data-at='3'>" + sum + "<b>" + val + "</b></p>" +
            "<p class='cl-check' data-at='4'>Check: " + val + " is smaller than the next place value, " + next + ". ✓</p>",
          steps: [
            "Here is the binary number <b>" + bits + "₂</b>.",
            "First, write the place values above the bits, from right to left: " + clList(bits.split("").map(function (_, i) { return Math.pow(2, i); }), "and") + ".",
            ones.length ? "Next, find the positions with a 1: the " + placeNames(ones) + "." : "There are no positions with a 1.",
            ones.length > 1 ? "Then add their place values: " + ones.join(" plus ") + " equals <b>" + val + "</b>." :
              ones.length ? "There is only one, so the value is its place value: <b>" + val + "</b>." : "So the value is <b>0</b>.",
            "Finally, check: " + val + " is smaller than the next place value, " + next + ". " +
              (ones.length ? "<i>Say:</i> There " + (ones.length > 1 ? "are ones" : "is a one") + " in the " + placeNames(ones) + " position" + (ones.length > 1 ? "s" : "") +
              ", so the value is " + ones.map(inWords).join(" plus ") + (ones.length > 1 ? ", which equals " + inWords(val) : "") + "." : "")
          ]
        };
      }
    },
    d2b: {
      read: function (t) { t = t.replace(/[\s,]/g, ""); if (!/^\d{1,3}$/.test(t)) return null; var v = +t; return v >= 1 && v <= 255 ? v : null; },
      plan: function (v) {
        var rows = "", rem = [], q = v, steps = ["Divide " + v + " by 2 repeatedly, until the quotient is 0. Write each remainder."], k = 1;
        while (q > 0) {
          var nq = Math.floor(q / 2), r = q % 2;
          rem.push(r);
          rows += "<div class='cl-lad' data-at='" + k + "' data-hi='" + k + "'><span class='cl-div'>" + q + " ÷ 2</span><span class='cl-q'>" + nq + "</span><span class='cl-r'>" + r + "</span></div>";
          steps.push(q + " divided by 2 is " + nq + ", remainder " + r + "." + (nq === 0 ? " The quotient is 0, so stop." : ""));
          q = nq; k++;
        }
        var bin = rem.slice().reverse().join(""), parts = [];
        bin.split("").forEach(function (bit, i) { if (bit === "1") parts.push(Math.pow(2, bin.length - 1 - i)); });
        var out = bin.split("").map(function (bit, i) { return "<span class='cl-bit' style='--i:" + i + "'>" + bit + "</span>"; }).join("");
        steps.push("Read the remainders <b>from bottom to top</b>: <b>" + bin + "</b>.");
        steps.push("To check the answer, convert it back to decimal: " + parts.join(" + ") + " = " + v + ". ✓");
        return {
          html: "<div class='cl-ladder'><div class='cl-lad cl-head'><span>Calculation</span><span>Quotient</span><span>Remainder</span></div>" + rows +
            "<span class='cl-up' data-at='" + k + "' aria-hidden='true'></span></div>" +
            "<div class='cl-row cl-out' data-at='" + k + "'>" + out + "</div>" +
            "<p class='cl-check' data-at='" + (k + 1) + "'>Check: " + parts.join(" + ") + " = " + v + " ✓</p>",
          steps: steps
        };
      }
    },
    b2o: {
      read: function (t) { t = t.replace(/^0b/i, "").replace(/[\s₂]/g, ""); return /^[01]{1,12}$/.test(t) ? t : null; },
      plan: function (bits) {
        var pad = (3 - bits.length % 3) % 3, full = "000".slice(0, pad) + bits, groups = full.match(/.{3}/g), oct = "", tris = "";
        groups.forEach(function (g, gi) {
          var v = parseInt(g, 2), cells = "";
          g.split("").forEach(function (bit, i) {
            var lead = gi === 0 && i < pad;
            cells += "<span class='cl-bit" + (lead ? " cl-lead" : "") + "'" + (lead ? " data-at='2'" : "") + ">" + bit + "<small data-at='3'>" + [4, 2, 1][i] + "</small></span>";
          });
          oct += String(v);
          tris += "<div class='cl-nib'><div class='cl-nibbits'>" + cells + "</div><span class='cl-arrow' data-at='3'>↓</span><span class='cl-hex' data-at='3' style='--i:" + gi + "'>" + v + "<small>octal</small></span></div>";
        });
        var dec = parseInt(bits, 2);
        return {
          html: "<div class='cl-row cl-nibs' data-split='1'>" + tris + "</div><p class='cl-eq' data-at='4'><b>" + oct + "₈</b> <span>(= " + fmtNum(dec) + ")</span></p>" +
            "<p class='cl-check' data-at='4'>Check: both numbers equal " + fmtNum(dec) + " in decimal. ✓</p>",
          steps: [
            "Here is the binary number <b>" + bits + "₂</b>.",
            step("Split the bits into <b>groups of 3</b>, starting from the <b>right</b>.", "Split the bits into groups of three, starting from the right."),
            pad ? step("Add leading zeros on the left: " + bits + " → <b>" + groups.join(" ") + "</b>.",
              "The group on the left is short, so add " + sayZeros(pad) + " at the front. Now the groups are " + sayList(groups.map(sayDigits)) + ".")
              : "No leading zeros are needed: every group already has 3 bits.",
            step("Convert each group (4-2-1): " + groups.map(function (g) { return g + " = " + parseInt(g, 2); }).join(", ") + ".",
              "Now turn each group into one octal digit, with the place values four, two and one. " + groups.map(function (g) { return sayDigits(g) + " is " + parseInt(g, 2); }).join(". ") + "."),
            step("Answer: <b>" + oct + "₈</b>. Check: both numbers equal <b>" + fmtNum(dec) + "</b> in decimal. (1 octal digit = 3 bits, because 8 = 2³.)",
              "So the answer is " + sayNum(oct, 8) + ". To check, both numbers are " + fmtNum(dec) + " in decimal. One octal digit is always three bits, because eight is two cubed.")
          ]
        };
      }
    },
    b2h: {
      read: function (t) { t = t.replace(/^0b/i, "").replace(/[\s₂]/g, ""); return /^[01]{1,12}$/.test(t) ? t : null; },
      plan: function (bits) {
        var pad = (4 - bits.length % 4) % 4, full = "0000".slice(0, pad) + bits, groups = full.match(/.{4}/g), hx = "", nibs = "";
        groups.forEach(function (g, gi) {
          var v = parseInt(g, 2), cells = "";
          g.split("").forEach(function (bit, i) {
            var lead = gi === 0 && i < pad;
            cells += "<span class='cl-bit" + (lead ? " cl-lead" : "") + "'" + (lead ? " data-at='2'" : "") + ">" + bit + "<small data-at='3'>" + [8, 4, 2, 1][i] + "</small></span>";
          });
          hx += HEXD[v];
          nibs += "<div class='cl-nib'><div class='cl-nibbits'>" + cells + "</div><span class='cl-arrow' data-at='3'>↓</span><span class='cl-hex' data-at='3' style='--i:" + gi + "'>" + HEXD[v] + "<small>" + v + "</small></span></div>";
        });
        var dec = parseInt(bits, 2);
        return {
          html: "<div class='cl-row cl-nibs' data-split='1'>" + nibs + "</div><p class='cl-eq' data-at='4'><b>" + hx + "</b> <span>(= " + fmtNum(dec) + ")</span></p>",
          steps: [
            "Here is the binary number <b>" + bits + "₂</b>.",
            "Split the bits into <b>groups of four</b>, starting from the <b>right</b>.",
            pad ? step("Add leading zeros: " + bits + " → <b>" + groups.join(" ") + "</b>.",
              "The group on the left is short, so add " + sayZeros(pad) + " at the front. Now the groups are " + sayList(groups.map(sayDigits)) + ".")
              : "No leading zeros are needed: every group already has four bits.",
            step("Convert each group: " + groups.map(function (g) { return g + " = " + HEXD[parseInt(g, 2)]; }).join(", ") + ".",
              "Now turn each group into one hex digit. " + groups.map(function (g) { var v = parseInt(g, 2); return sayDigits(g) + " is " + (v > 9 ? v + ", which is " + SAY_LETTER[HEXD[v]] : v); }).join(". ") + "."),
            step("Answer: <b>" + hx + "</b> (= " + fmtNum(dec) + "). One hex digit is four bits (one nibble), because 16 = 2⁴.",
              "So the answer is " + sayNum(hx, 16) + ", which is " + fmtNum(dec) + " in decimal. One hex digit is four bits, one nibble, because sixteen is two to the power of four.")
          ]
        };
      }
    },
    o2b: {
      read: function (t) { t = t.replace(/^0o/i, "").replace(/[\s₈]/g, ""); return /^[0-7]{1,4}$/.test(t) ? t : null; },
      plan: function (oct) {
        var digits = oct.split(""), cols = "", steps = [step("Replace <b>each</b> octal digit with <b>3 bits</b> (4-2-1).", "Replace each octal digit with three bits, using the place values four, two and one.")];
        digits.forEach(function (d, i) {
          var v = +d, b3 = tri(v), parts = [];
          [4, 2, 1].forEach(function (w, j) { if (b3[j] === "1") parts.push(w); });
          cols += "<div class='cl-nib' data-hi='" + (i + 1) + "'><span class='cl-hex'>" + d + "<small>octal</small></span><span class='cl-arrow' data-at='" + (i + 1) + "'>↓</span>" +
            "<div class='cl-nibbits' data-at='" + (i + 1) + "'>" + b3.split("").map(function (bit, j) { return "<span class='cl-bit' style='--i:" + j + "'>" + bit + "<small>" + [4, 2, 1][j] + "</small></span>"; }).join("") + "</div></div>";
          steps.push(step(d + " → <b>" + b3 + "</b>" + (parts.length ? " (" + parts.join(" + ") + ")" : " (zero)") + ".",
            v + " becomes " + sayDigits(b3) + (parts.length > 1 ? ", because " + parts.join(" plus ") + " is " + v : "") + "."));
        });
        var grouped = digits.map(function (d) { return tri(+d); }).join(" ");
        var clean = trimBin(digits.map(function (d) { return tri(+d); }).join(""));
        var dec = parseInt(oct, 8);
        var dropped = clean.length < digits.length * 3;
        steps.push(step("Join the groups" + (dropped ? " and drop the leading zeros: " + grouped + " → " : ": ") + "<b>" + clean + "₂</b>. Check: both equal <b>" + fmtNum(dec) + "</b> in decimal.",
          "Join the groups" + (dropped ? " and drop the zeros at the front" : "") + ". The answer is " + sayNum(clean, 2) + ". To check, both numbers are " + fmtNum(dec) + " in decimal."));
        return {
          html: "<div class='cl-row cl-nibs'>" + cols + "</div><p class='cl-eq' data-at='" + (digits.length + 1) + "'><b>" + clean + "₂</b> <span>(= " + fmtNum(dec) + ")</span></p>" +
            "<p class='cl-check' data-at='" + (digits.length + 1) + "'>Keep inner zeros; drop only leading zeros. Check: " + fmtNum(dec) + " ✓</p>",
          steps: steps
        };
      }
    },
    o2d: {
      read: function (t) { t = t.replace(/^0o/i, "").replace(/[\s₈]/g, ""); return /^[0-7]{1,4}$/.test(t) ? t : null; },
      plan: function (oct) {
        var ds = oct.split(""), n = ds.length, dec = parseInt(oct, 8), cols = "", terms = [], prods = [], says = [];
        ds.forEach(function (d, i) {
          var p = n - 1 - i, pv = Math.pow(8, p), v = +d, pr = v * pv;
          terms.push(v + " × " + fmtNum(pv));
          says.push(v + " times " + fmtNum(pv));
          prods.push(fmtNum(pr));
          cols += "<div class='cl-col" + (v > 0 ? " one" : "") + "'><span class='cl-pv' data-at='1' style='--i:" + p + "'>8" + supNum(p) + "=" + fmtNum(pv) + "</span>" +
            "<span class='cl-bit' data-hi='2'" + (v > 0 ? " data-on='2'" : "") + ">" + d + "</span>" +
            "<span class='cl-drop' data-at='3'>" + fmtNum(pr) + "</span></div>";
        });
        var pvs = ds.map(function (_, i) { return fmtNum(Math.pow(8, i)); });
        return {
          html: "<div class='cl-row'>" + cols + "</div><p class='cl-eq' data-at='3'>" + prods.join(" + ") + " = <b>" + fmtNum(dec) + "</b></p>" +
            "<p class='cl-check' data-at='4'>Answer: " + oct + "₈ = " + fmtNum(dec) + "₁₀ ✓</p>",
          steps: [
            "Here is the octal number <b>" + oct + "₈</b>.",
            step("Write the place values (powers of 8) from right to left: " + clList(pvs, "and") + ".", "Write the place values, the powers of eight, from right to left: " + clList(pvs, "and") + "."),
            step("Multiply each digit by its place value: " + terms.join(" + ") + ".", "Multiply each digit by its place value: " + sayList(says) + "."),
            step("Add the results: " + prods.join(" + ") + " = <b>" + fmtNum(dec) + "</b>.", "Add the results: " + prods.join(" plus ") + " equals " + fmtNum(dec) + "."),
            step("Answer: <b>" + oct + "₈ = " + fmtNum(dec) + "₁₀</b>.", "So " + sayNum(oct, 8) + " is " + fmtNum(dec) + " in decimal.")
          ]
        };
      }
    },
    o2h: {
      read: function (t) { t = t.replace(/^0o/i, "").replace(/[\s₈]/g, ""); return /^[0-7]{1,4}$/.test(t) ? t : null; },
      plan: function (oct) {
        var ds = oct.split(""), rawBin = ds.map(function (d) { return tri(+d); }).join("");
        var step1 = ds.map(function (d, i) {
          var b3 = tri(+d);
          return "<div class='cl-nib'><span class='cl-hex cl-oct'>" + d + "</span><span class='cl-arrow' data-at='1'>↓</span>" +
            "<div class='cl-nibbits' data-at='1'>" + b3.split("").map(function (b) { return "<span class='cl-bit'>" + b + "</span>"; }).join("") + "</div></div>";
        }).join("");
        var trimmed = trimBin(rawBin);
        var pad = (4 - trimmed.length % 4) % 4, full = "0000".slice(0, pad) + trimmed, groups = full.match(/.{4}/g);
        var hx = "", step2 = "";
        groups.forEach(function (g, gi) {
          var v = parseInt(g, 2);
          hx += HEXD[v];
          step2 += "<div class='cl-nib'><div class='cl-nibbits' data-at='2'>" + g.split("").map(function (b, bi) {
            var lead = gi === 0 && bi < pad;
            return "<span class='cl-bit" + (lead ? " cl-lead" : "") + "'>" + b + "</span>";
          }).join("") + "</div><span class='cl-arrow' data-at='3'>↓</span><span class='cl-hex' data-at='3' style='--i:" + gi + "'>" + HEXD[v] + "<small>" + v + "</small></span></div>";
        });
        var dec = parseInt(oct, 8);
        return {
          html: "<div class='cl-bridge'><div class='cl-bstep'><span class='cl-blbl'>Step 1 · Octal → binary (3 bits)</span><div class='cl-row cl-nibs cl-nibs-open'>" + step1 + "</div></div>" +
            "<div class='cl-bstep' data-at='2'><span class='cl-blbl'>Step 2 · Regroup in 4s from right → hex</span><div class='cl-row cl-nibs cl-nibs-open'>" + step2 + "</div></div></div>" +
            "<p class='cl-eq' data-at='4'><b>" + hx + "₁₆</b> <span>(= " + fmtNum(dec) + ")</span></p>" +
            "<p class='cl-check' data-at='4'>Check: " + oct + "₈ and " + hx + "₁₆ both equal " + fmtNum(dec) + " in decimal. ✓</p>",
          steps: [
            step("To convert <b>" + oct + "₈</b> to hexadecimal, go <b>through binary</b>.", "To change " + sayNum(oct, 8) + " to hexadecimal, go through binary."),
            step("Step 1: replace each octal digit with 3 bits: " + ds.map(function (d) { return d + " → " + tri(+d); }).join(", ") + ".",
              "First, replace each octal digit with three bits. " + ds.map(function (d) { return d + " becomes " + sayDigits(tri(+d)); }).join(". ") + "."),
            step("Step 2: regroup those bits in <b>4s from the right</b>" + (pad ? " (adding leading zeros)" : "") + ": <b>" + groups.join(" ") + "</b>.",
              "Then regroup the bits in fours, starting from the right" + (pad ? ", with " + sayZeros(pad) + " added at the front" : "") + ". The groups are " + sayList(groups.map(sayDigits)) + "."),
            step("Convert each 4-bit group to hex: " + groups.map(function (g) { return g + " = " + HEXD[parseInt(g, 2)]; }).join(", ") + ".",
              "Now turn each group of four into one hex digit. " + groups.map(function (g) { var v = parseInt(g, 2); return sayDigits(g) + " is " + (v > 9 ? v + ", which is " + SAY_LETTER[HEXD[v]] : v); }).join(". ") + "."),
            step("Answer: <b>" + oct + "₈ = " + hx + "₁₆</b>. Check: both equal <b>" + fmtNum(dec) + "</b> in decimal.",
              "So " + sayNum(oct, 8) + " is " + sayNum(hx, 16) + ". To check, both are " + fmtNum(dec) + " in decimal.")
          ]
        };
      }
    },
    h2b: {
      read: function (t) { t = t.replace(/^0x/i, "").replace(/[\s₁₆]/g, "").toUpperCase(); return /^[0-9A-F]{1,3}$/.test(t) ? t : null; },
      plan: function (hx) {
        var digits = hx.split(""), cols = "", steps = ["Replace <b>each</b> hex digit with <b>four bits</b>."];
        digits.forEach(function (d, i) {
          var v = HEXD.indexOf(d), b4 = nib(v), parts = [];
          [8, 4, 2, 1].forEach(function (w, j) { if (b4[j] === "1") parts.push(w); });
          cols += "<div class='cl-nib' data-hi='" + (i + 1) + "'><span class='cl-hex'>" + d + "<small>" + v + "</small></span><span class='cl-arrow' data-at='" + (i + 1) + "'>↓</span>" +
            "<div class='cl-nibbits' data-at='" + (i + 1) + "'>" + b4.split("").map(function (bit, j) { return "<span class='cl-bit' style='--i:" + j + "'>" + bit + "<small>" + [8, 4, 2, 1][j] + "</small></span>"; }).join("") + "</div></div>";
          steps.push(step(d + (v > 9 ? " is " + v : "") + " = <b>" + b4 + "</b>" + (parts.length ? " (" + parts.join(" + ") + ")" : "") + ".",
            (v > 9 ? SAY_LETTER[d] + " is " + v + ", and " + v : String(v)) + " becomes " + sayDigits(b4) + (parts.length > 1 ? ", because " + parts.join(" plus ") + " is " + v : "") + "."));
        });
        var all = digits.map(function (d) { return nib(HEXD.indexOf(d)); }).join(" "), dec = parseInt(hx, 16);
        steps.push(step("Answer: <b>" + all + "</b> (= " + fmtNum(dec) + ").",
          "So the answer is " + sayList(all.split(" ").map(sayDigits)) + ". That is " + fmtNum(dec) + " in decimal."));
        return { html: "<div class='cl-row cl-nibs'>" + cols + "</div><p class='cl-eq' data-at='" + (digits.length + 1) + "'><b>" + all + "</b> <span>(= " + fmtNum(dec) + ")</span></p>", steps: steps };
      }
    },
    h2d: {
      read: function (t) { t = t.replace(/^0x/i, "").replace(/[\s₁₆]/g, "").toUpperCase(); return /^[0-9A-F]{1,3}$/.test(t) ? t : null; },
      plan: function (hx) {
        var ds = hx.split(""), n = ds.length, dec = parseInt(hx, 16), cols = "", terms = [], prods = [], letters = [], lettersSay = [], says = [];
        ds.forEach(function (d, i) {
          var p = n - 1 - i, pv = Math.pow(16, p), v = HEXD.indexOf(d), pr = v * pv;
          if (v > 9) { letters.push(d + " = " + v); lettersSay.push(SAY_LETTER[d] + " is " + v); }
          terms.push(v + " × " + fmtNum(pv));
          says.push(v + " times " + fmtNum(pv));
          prods.push(fmtNum(pr));
          cols += "<div class='cl-col" + (v > 0 ? " one" : "") + "'><span class='cl-pv' data-at='1' style='--i:" + p + "'>16" + supNum(p) + "=" + fmtNum(pv) + "</span>" +
            "<span class='cl-bit' data-hi='2'" + (v > 0 ? " data-on='2'" : "") + ">" + d + (v > 9 ? "<small>=" + v + "</small>" : "") + "</span>" +
            "<span class='cl-drop' data-at='3'>" + fmtNum(pr) + "</span></div>";
        });
        var pvs = ds.map(function (_, i) { return fmtNum(Math.pow(16, i)); });
        return {
          html: "<div class='cl-row'>" + cols + "</div><p class='cl-eq' data-at='3'>" + prods.join(" + ") + " = <b>" + fmtNum(dec) + "</b></p>" +
            "<p class='cl-check' data-at='4'>Answer: " + hx + "₁₆ = " + fmtNum(dec) + "₁₀ ✓</p>",
          steps: [
            "Here is the hexadecimal number <b>" + hx + "₁₆</b>.",
            step("Write the place values (powers of 16) from right to left: " + clList(pvs, "and") + ".", "Write the place values, the powers of sixteen, from right to left: " + clList(pvs, "and") + "."),
            step((letters.length ? "Change letters to numbers (" + letters.join(", ") + ") and multiply: " : "Multiply each digit by its place value: ") + terms.join(" + ") + ".",
              (lettersSay.length ? "Change the letters to numbers: " + sayList(lettersSay) + ". Then multiply" : "Multiply") + " each digit by its place value: " + sayList(says) + "."),
            step("Add the results: " + prods.join(" + ") + " = <b>" + fmtNum(dec) + "</b>.", "Add the results: " + prods.join(" plus ") + " equals " + fmtNum(dec) + "."),
            step("Answer: <b>" + hx + "₁₆ = " + fmtNum(dec) + "₁₀</b>.", "So " + sayNum(hx, 16) + " is " + fmtNum(dec) + " in decimal.")
          ]
        };
      }
    },
    h2o: {
      read: function (t) { t = t.replace(/^0x/i, "").replace(/[\s₁₆]/g, "").toUpperCase(); return /^[0-9A-F]{1,3}$/.test(t) ? t : null; },
      plan: function (hx) {
        var ds = hx.split(""), rawBin = ds.map(function (d) { return nib(HEXD.indexOf(d)); }).join("");
        var step1 = ds.map(function (d) {
          var v = HEXD.indexOf(d), b4 = nib(v);
          return "<div class='cl-nib'><span class='cl-hex'>" + d + "<small>" + v + "</small></span><span class='cl-arrow' data-at='1'>↓</span>" +
            "<div class='cl-nibbits' data-at='1'>" + b4.split("").map(function (b) { return "<span class='cl-bit'>" + b + "</span>"; }).join("") + "</div></div>";
        }).join("");
        var trimmed = trimBin(rawBin);
        var pad = (3 - trimmed.length % 3) % 3, full = "000".slice(0, pad) + trimmed, groups = full.match(/.{3}/g);
        var oct = "", step2 = "";
        groups.forEach(function (g, gi) {
          var v = parseInt(g, 2);
          oct += String(v);
          step2 += "<div class='cl-nib'><div class='cl-nibbits' data-at='2'>" + g.split("").map(function (b, bi) {
            var lead = gi === 0 && bi < pad;
            return "<span class='cl-bit" + (lead ? " cl-lead" : "") + "'>" + b + "</span>";
          }).join("") + "</div><span class='cl-arrow' data-at='3'>↓</span><span class='cl-hex cl-oct' data-at='3' style='--i:" + gi + "'>" + v + "<small>octal</small></span></div>";
        });
        var dec = parseInt(hx, 16);
        return {
          html: "<div class='cl-bridge'><div class='cl-bstep'><span class='cl-blbl'>Step 1 · Hex → binary (4 bits)</span><div class='cl-row cl-nibs cl-nibs-open'>" + step1 + "</div></div>" +
            "<div class='cl-bstep' data-at='2'><span class='cl-blbl'>Step 2 · Regroup in 3s from right → octal</span><div class='cl-row cl-nibs cl-nibs-open'>" + step2 + "</div></div></div>" +
            "<p class='cl-eq' data-at='4'><b>" + oct + "₈</b> <span>(= " + fmtNum(dec) + ")</span></p>" +
            "<p class='cl-check' data-at='4'>Check: " + hx + "₁₆ and " + oct + "₈ both equal " + fmtNum(dec) + " in decimal. ✓</p>",
          steps: [
            step("To convert <b>" + hx + "₁₆</b> to octal, go <b>through binary</b>.", "To change " + sayNum(hx, 16) + " to octal, go through binary."),
            step("Step 1: replace each hex digit with 4 bits: " + ds.map(function (d) { return d + " → " + nib(HEXD.indexOf(d)); }).join(", ") + ".",
              "First, replace each hex digit with four bits. " + ds.map(function (d) { return sayDigits(d) + " becomes " + sayDigits(nib(HEXD.indexOf(d))); }).join(". ") + "."),
            step("Step 2: regroup those bits in <b>3s from the right</b>" + (pad ? " (adding leading zeros)" : "") + ": <b>" + groups.join(" ") + "</b>.",
              "Then regroup the bits in threes, starting from the right" + (pad ? ", with " + sayZeros(pad) + " added at the front" : "") + ". The groups are " + sayList(groups.map(sayDigits)) + "."),
            step("Convert each 3-bit group to octal: " + groups.map(function (g) { return g + " = " + parseInt(g, 2); }).join(", ") + ".",
              "Now turn each group of three into one octal digit. " + groups.map(function (g) { return sayDigits(g) + " is " + parseInt(g, 2); }).join(". ") + "."),
            step("Answer: <b>" + hx + "₁₆ = " + oct + "₈</b>. Check: both equal <b>" + fmtNum(dec) + "</b> in decimal.",
              "So " + sayNum(hx, 16) + " is " + sayNum(oct, 8) + ". To check, both are " + fmtNum(dec) + " in decimal.")
          ]
        };
      }
    }
  };

  B.convlab = function (b) {
    var modes = (b.modes || ["b2d", "d2b", "b2h", "h2b"]).filter(function (m) { return CL[m]; }), ex = b.examples || {};
    var w = h("div", "cl rv"), mode = modes[0], player = null, k = 0;
    w.setAttribute("role", "group"); w.setAttribute("aria-label", "Conversion lab");
    var tabs = h("div", "cl-tabs"), tabBtns = {};
    modes.forEach(function (m) {
      var t = button("cl-tab", CL_NAMES[m]); t.setAttribute("aria-pressed", "false");
      t.addEventListener("click", function () { choose(m); });
      tabBtns[m] = t; add(tabs, t);
    });
    var form = h("form", "cl-form"), inp = h("input", "cl-in"), lab = h("label", "cl-lab"), chips = h("div", "cl-ex"), go = button("btn sm", "Show the steps");
    inp.type = "text"; inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("autocapitalize", "characters");
    go.type = "submit"; lab.appendChild(document.createTextNode(""));
    add(form, lab, inp, go);
    var methodNote = h("div", "cl-method"); methodNote.hidden = true;
    var err = h("p", "cl-err"); err.setAttribute("role", "alert");
    var stage = h("div", "cl-stage"), say = h("p", "cl-say"), ctl = h("div", "cl-ctl");
    say.setAttribute("aria-live", "polite");
    add(w, tabs, form, chips, methodNote, err, stage, say, ctl);

    function show(i) {
      k = i;
      each(stage.querySelectorAll("[data-at]"), function (e) { e.classList.toggle("in", +e.dataset.at <= i); });
      each(stage.querySelectorAll("[data-hi]"), function (e) { e.classList.toggle("now", +e.dataset.hi === i); });
      each(stage.querySelectorAll("[data-on]"), function (e) { e.classList.toggle("on", i >= +e.dataset.on); });
      each(stage.querySelectorAll("[data-split]"), function (e) { e.classList.toggle("split", i >= 1); });
      showStep(say, i, current.steps[i]);
    }
    var current = null;
    function load(value) {
      current = CL[mode].plan(value);
      stage.className = "cl-stage cl-" + mode;
      stage.innerHTML = current.html;
      if (player) player.stop();
      ctl.innerHTML = "";
      player = stepper(current.steps.length, show, 2400, function (i) { return stepSay(current.steps[i]); });
      add(ctl, player.rail, player.nav);
      k = -1;
      player.go(0);
    }
    function choose(m) {
      mode = m;
      modes.forEach(function (x) { tabBtns[x].setAttribute("aria-pressed", String(x === m)); });
      lab.firstChild.nodeValue = CL_ASK[m];
      var list = (ex[m] || []).map(String);
      chips.innerHTML = list.length ? "<span>Examples:</span>" : "";
      list.forEach(function (v) {
        var c = button("cl-chip", esc(v));
        c.addEventListener("click", function () { inp.value = v; submit(); });
        add(chips, c);
      });
      if (CL_METHOD[m]) {
        methodNote.innerHTML = "<span class='cl-mico'>" + ico("bulb") + "</span><span>" + CL_METHOD[m] + "</span>";
        methodNote.hidden = false;
      } else {
        methodNote.hidden = true;
      }
      err.textContent = "";
      inp.value = list[0] || "";
      if (inp.value) load(CL[m].read(inp.value));
    }
    function submit() {
      var v = CL[mode].read(inp.value || "");
      if (v === null) { err.textContent = "That is not " + CL_ASK[mode].charAt(0).toLowerCase() + CL_ASK[mode].slice(1) + "."; return; }
      err.textContent = "";
      load(v);
      if (!reduce && player) player.play(true); /* play it through, said aloud: the reader asked for it */
    }
    form.addEventListener("submit", function (e) { e.preventDefault(); submit(); });
    choose(mode);
    /* the first time it comes into view, the first example plays through, said aloud once the page may make sound */
    w.dataset.inview = "play";
    w._play = function () { if (!reduce && player) player.play("auto"); };
    return w;
  };

  /* ------------------------------------------------------------------ the base arithmetic lab (5.1)
     Animated column-by-column addition and subtraction in binary (base 2), octal (base 8),
     hexadecimal (base 16), and decimal (base 10), showing carries / after-borrow values and
     a decimal check at the end. */
  var AL_MODES = {
    bin_add: { name: "Binary +", base: 2, sub: "₂", op: "+", re: /^[01]{1,8}$/, ask: "Two binary numbers (1–8 bits)" },
    bin_sub: { name: "Binary −", base: 2, sub: "₂", op: "−", re: /^[01]{1,8}$/, ask: "Two binary numbers (top ≥ bottom, 1–8 bits)" },
    oct_add: { name: "Octal +", base: 8, sub: "₈", op: "+", re: /^[0-7]{1,5}$/, ask: "Two octal numbers (digits 0–7)" },
    oct_sub: { name: "Octal −", base: 8, sub: "₈", op: "−", re: /^[0-7]{1,5}$/, ask: "Two octal numbers (top ≥ bottom, digits 0–7)" },
    hex_add: { name: "Hex +", base: 16, sub: "₁₆", op: "+", re: /^[0-9A-F]{1,5}$/, ask: "Two hex numbers (digits 0–9, A–F)" },
    hex_sub: { name: "Hex −", base: 16, sub: "₁₆", op: "−", re: /^[0-9A-F]{1,5}$/, ask: "Two hex numbers (top ≥ bottom, digits 0–F)" },
    dec_add: { name: "Decimal +", base: 10, sub: "₁₀", op: "+", re: /^[0-9]{1,5}$/, ask: "Two decimal numbers" },
    dec_sub: { name: "Decimal −", base: 10, sub: "₁₀", op: "−", re: /^[0-9]{1,5}$/, ask: "Two decimal numbers (top ≥ bottom)" }
  };
  function alDig(v, base) {
    var d = HEXD[v];
    return base === 16 && v >= 10 ? d + "(" + v + ")" : d;
  }
  function alClean(t, base) {
    t = String(t || "").trim().replace(/[\s,₂₈₁₆₀]/g, "").toUpperCase();
    if (base === 2) t = t.replace(/^0B/i, "");
    if (base === 8) t = t.replace(/^0O/i, "");
    if (base === 16) t = t.replace(/^0X/i, "");
    return t;
  }
  /* the working for one column, line by line (the same as the column-step lab): addition shows the sum, the test
     against the base and sum − base = the digit written, with the carried 1; subtraction shows the 1 lent, the borrow
     (y + base) and (y + base) − bottom = the digit written */
  function alWork(c, base, isAdd, pos) {
    var L = [];
    function line(math, note, tone) { L.push("<div class='cs-wl" + (tone ? " " + tone : "") + "' style='--d:" + L.length + "'><span class='cs-wm'>" + math + "</span>" + (note ? "<span class='cs-wn'>" + note + "</span>" : "") + "</div>"); }
    function dn(v) { return v > 9 ? HEXD[v] + "<small>(" + v + ")</small>" : String(v); }
    if (c.lead) line("1", "the last carry has no column left: write it at the front", "res");
    else if (isAdd) {
      line(dn(c.da) + " + " + dn(c.db) + (c.cIn ? " + <b class='cs-k'>1</b>" : "") + " = <b>" + c.sum + "</b>", c.cIn ? "the <b class='cs-k'>1</b> is the carry" : "");
      if (c.out) {
        line(c.sum + " ≥ " + base, "carry <b class='cs-k'>1</b> to the left ←", "carry");
        line(c.sum + " − " + base + " = <b>" + c.wr + "</b>", "write <b>" + HEXD[c.wr] + "</b>", "res");
      } else line(c.sum + " &lt; " + base, "write <b>" + HEXD[c.wr] + "</b>", "res");
    } else if (c.bIn && c.ta === 0) {
      line("0 − <b class='cs-k'>1</b>", "it lent 1 to the right, but it is 0", "lend");
      line("0 + " + base + " − 1 = <b>" + c.eff + "</b>", "← so it borrows 1 from the left, worth " + base, "carry");
      line(c.eff + " − " + dn(c.tb) + " = <b>" + c.diff + "</b>", "write <b>" + HEXD[c.diff] + "</b>", "res");
    } else {
      if (c.bIn) line(dn(c.ta) + " − <b class='cs-k'>1</b> = " + c.top, "it lent 1 to the right", "lend");
      if (c.out) {
        line(c.top + " &lt; " + dn(c.tb), "← borrow 1 from the left", "carry");
        line(c.top + " + " + base + " = <b>" + c.eff + "</b>", "the borrowed 1 is worth " + base, "carry");
        line("(" + c.top + " + " + base + ") − " + dn(c.tb) + " = <b>" + c.diff + "</b>", "write <b>" + HEXD[c.diff] + "</b>", "res");
      } else line(c.top + " − " + dn(c.tb) + " = <b>" + c.diff + "</b>", "write <b>" + HEXD[c.diff] + "</b>", "res");
    }
    return "<div class='cs-wcard'><div class='al-wh'>" + (c.lead ? "The final carry" : "Column " + pos) + "</div>" + L.join("") + "</div>";
  }
  function alPlan(mKey, rawA, rawB) {
    var cfg = AL_MODES[mKey], base = cfg.base, sub = cfg.sub, isAdd = cfg.op === "+";
    var decA = parseInt(rawA, base), decB = parseInt(rawB, base);
    var decRes = isAdd ? decA + decB : decA - decB;
    var w = Math.max(rawA.length, rawB.length);
    var padA = new Array(w - rawA.length + 1).join("0") + rawA;
    var padB = new Array(w - rawB.length + 1).join("0") + rawB;
    var steps = [];
    var cols = []; /* left to right */

    if (isAdd) {
      var carry = 0, stepNum = 1, colData = [];
      for (var i = w - 1; i >= 0; i--) {
        var cIdx = w - i;
        var da = parseInt(padA[i], base), db = parseInt(padB[i], base), cIn = carry;
        var sum = da + db + cIn, wr = sum % base, nextC = Math.floor(sum / base);
        var expr = alDig(da, base) + " + " + alDig(db, base) + (cIn ? " + " + cIn + " (carry)" : "") + " = " + sum;
        var desc;
        if (nextC) {
          desc = "Column " + cIdx + ": " + expr + " = " + base + " + " + wr + " → write <b>" + HEXD[wr] + "</b>, carry <b>1</b>.";
        } else {
          desc = "Column " + cIdx + ": " + expr + " → write <b>" + HEXD[wr] + "</b>.";
        }
        /* said as a person would: "Column 2. Ay is 10 and see is 12. 10 plus 12, plus the 1 we carried, makes 23.
           That is one full 16, with 7 left over, so write 7 and carry 1." */
        var named = [da, db].filter(function (v, k, all) { return base === 16 && v > 9 && all.indexOf(v) === k; })
          .map(function (v) { return SAY_LETTER[HEXD[v]] + " is " + v; });
        var said = "Column " + cIdx + ". " + (named.length ? named.join(" and ") + ". " : "") +
          da + " plus " + db + (cIn ? ", plus the 1 we carried," : "") + " makes " + sum + ". " +
          (nextC ? "That is one full " + base + (wr ? ", with " + wr + " left over" : ", with nothing left over") + ", so write " + sayDigit(wr) + " and carry 1."
            : "That is less than " + base + ", so just write " + sayDigit(wr) + (wr > 9 ? ", for " + wr : "") + ".");
        desc = step(desc, said);
        colData.unshift({ a: padA[i], b: padB[i], res: HEXD[wr], at: stepNum, da: da, db: db, cIn: cIn, sum: sum, wr: wr, out: nextC });
        steps.push(desc);
        carry = nextC;
        stepNum++;
      }
      if (carry) {
        colData.unshift({ a: "", b: "", res: HEXD[carry], at: stepNum, lead: true });
        steps.push(step("The final carry becomes a new leftmost digit: write <b>" + HEXD[carry] + "</b>.", "There is still a carry of 1, and no column left, so write the 1 at the front."));
        stepNum++;
      }
      cols = colData;
      var ansStr = decRes.toString(base).toUpperCase();
      steps.unshift(step("Add <b>" + rawA + sub + " + " + rawB + sub + "</b> column by column, from right to left. If the column sum is equal to or exceeds the base (sum ≥ " + base + "), carry 1 to the left, subtract the base (sum − " + base + "), and write the remainder down.",
        "Let's add " + sayNum(rawA, base) + " and " + sayNum(rawB, base) + ". Work one column at a time, from right to left. If a column adds up to " + base + " or more, carry 1 to the left, take " + base + " away, and write down what is left."));
      steps.push(step("Answer: <b>" + ansStr + sub + "</b>. Check in decimal: " + fmtNum(decA) + " + " + fmtNum(decB) + " = <b>" + fmtNum(decRes) + "</b>. ✓",
        "So the answer is " + sayNum(ansStr, base) + "." + (base === 10 ? "" : " To check it in decimal: " + fmtNum(decA) + " plus " + fmtNum(decB) + " equals " + fmtNum(decRes) + ".")));
    } else {
      var borrow = 0, stepN = 1, subCols = [];
      for (var j = w - 1; j >= 0; j--) {
        var cN = w - j;
        var ta = parseInt(padA[j], base), tb = parseInt(padB[j], base), bIn = borrow;
        var afterLent = ta - bIn, needBorrow = afterLent < tb;
        var eff = needBorrow ? afterLent + base : afterLent;
        var diff = eff - tb, nextB = needBorrow ? 1 : 0;
        var changed = bIn > 0 || needBorrow;
        var sText;
        if (ta === 0 && bIn > 0) {
          sText = "Column " + cN + ": 0 has lent, borrow " + base + ": 0 + " + base + " − 1 = " + eff + "; " + eff + " − " + alDig(tb, base) + " = " + diff + (diff >= 10 ? " (" + HEXD[diff] + ")" : "") + " → write <b>" + HEXD[diff] + "</b>.";
        } else if (bIn > 0 && needBorrow) {
          sText = "Column " + cN + ": " + alDig(ta, base) + " − 1 (lent) = " + afterLent + " &lt; " + alDig(tb, base) + ", borrow " + base + ": " + eff + " − " + alDig(tb, base) + " = " + diff + (diff >= 10 ? " (" + HEXD[diff] + ")" : "") + " → write <b>" + HEXD[diff] + "</b>.";
        } else if (needBorrow) {
          sText = "Column " + cN + ": " + alDig(ta, base) + " &lt; " + alDig(tb, base) + ", borrow " + base + ": " + eff + " − " + alDig(tb, base) + " = " + diff + (diff >= 10 ? " (" + HEXD[diff] + ")" : "") + " → write <b>" + HEXD[diff] + "</b>.";
        } else if (bIn > 0) {
          sText = "Column " + cN + ": " + alDig(ta, base) + " − 1 (lent) = " + eff + "; " + eff + " − " + alDig(tb, base) + " = " + diff + (diff >= 10 ? " (" + HEXD[diff] + ")" : "") + " → write <b>" + HEXD[diff] + "</b>.";
        } else {
          sText = "Column " + cN + ": " + alDig(ta, base) + " − " + alDig(tb, base) + " = " + diff + (diff >= 10 ? " (" + HEXD[diff] + ")" : "") + " → write <b>" + HEXD[diff] + "</b>.";
        }
        subCols.unshift({ a: padA[j], b: padB[j], res: HEXD[diff], at: stepN, ta: ta, tb: tb, bIn: bIn, top: afterLent, out: needBorrow ? 1 : 0, eff: eff, diff: diff });
        /* said as a person would: "Column 2. The top digit, see, is 12, but it lent 1, so now it is 11. 11 is less
           than ee, which is 14, so borrow 1 from the next column. That adds 16, making 27. 27 minus 14 is 13, so write dee." */
        var sNamed = [ta, tb].filter(function (v, k, all) { return base === 16 && v > 9 && all.indexOf(v) === k; })
          .map(function (v) { return SAY_LETTER[HEXD[v]] + " is " + v; });
        var sWrite = "so write " + sayDigit(diff) + ".";
        var sSay;
        if (ta === 0 && bIn > 0) sSay = "The top digit is 0, and it has already lent 1 to the column on its right. So it borrows 1 from the next column, worth " + base + ": 0 plus " + base + " minus 1 is " + eff + ". " + eff + " minus " + tb + " is " + diff + ", " + sWrite;
        else if (bIn > 0 && needBorrow) sSay = "The top digit, " + ta + ", lent 1, so now it is " + afterLent + ". " + afterLent + " is less than " + tb + ", so borrow 1 from the next column. That adds " + base + ", making " + eff + ". " + eff + " minus " + tb + " is " + diff + ", " + sWrite;
        else if (needBorrow) sSay = ta + " is less than " + tb + ", so borrow 1 from the next column. That adds " + base + ", making " + eff + ". " + eff + " minus " + tb + " is " + diff + ", " + sWrite;
        else if (bIn > 0) sSay = "The top digit, " + ta + ", lent 1, so now it is " + eff + ". " + eff + " minus " + tb + " is " + diff + ", " + sWrite;
        else sSay = ta + " minus " + tb + " is " + diff + ", " + sWrite;
        sSay = (sNamed.length ? sNamed.join(" and ") + ". " : "") + sSay;
        steps.push(step(sText, "Column " + cN + ". " + sSay));
        borrow = nextB;
        stepN++;
      }
      cols = subCols;
      var ansSub = decRes.toString(base).toUpperCase();
      steps.unshift(step("Subtract <b>" + rawA + sub + " − " + rawB + sub + "</b> column by column, from right to left. If the top digit is smaller than the bottom digit, borrow 1 from the column on the left: that digit goes down by 1 (x − 1), and the top digit here gains the base (y + " + base + ").",
        "Let's take " + sayNum(rawB, base) + " away from " + sayNum(rawA, base) + ". Work one column at a time, from right to left. When the top digit is too small, borrow 1 from the column on the left: that digit goes down by 1, and the top digit here gains " + base + "."));
      steps.push(step("Answer: <b>" + ansSub + sub + "</b>. Check in decimal: " + fmtNum(decA) + " − " + fmtNum(decB) + " = <b>" + fmtNum(decRes) + "</b>. ✓",
        "So the answer is " + sayNum(ansSub, base) + "." + (base === 10 ? "" : " To check it in decimal: " + fmtNum(decA) + " minus " + fmtNum(decB) + " equals " + fmtNum(decRes) + ".")));
    }

    var lastStep = steps.length - 1;
    var ansFinal = decRes.toString(base).toUpperCase();
    /* The stage. Carry row: in addition, the +1 a column carries appears over the column on its left (and stays); in
       subtraction, at the step a column borrows, the column on its left shows −1 → (it lends 1) and the column itself
       shows +base. Top row: a digit that lent is struck through and shows x − 1; a digit that borrowed shows its new
       value (y + base). Under the sum, each step has its working, line by line. */
    var topRow = "<span class='al-lbl'>" + (isAdd ? "carry" : "borrow") + "</span><span class='al-op'></span>";
    var rowA = "<span class='al-lbl'></span><span class='al-op'></span>";
    var rowB = "<span class='al-lbl'></span><span class='al-op'>" + cfg.op + "</span>";
    var rowR = "<span class='al-lbl'>answer</span><span class='al-op'></span>";
    var works = "";
    cols.forEach(function (c, j) {
      var right = cols[j + 1];
      if (isAdd) {
        topRow += right && right.out ? "<span class='al-cell al-top al-plus' data-at='" + right.at + "'>+1</span>" : "<span class='al-cell al-top al-empty'>·</span>";
      } else {
        topRow += "<span class='al-cell al-chips'>" + (right && right.out ? "<i class='al-lend' data-hi='" + right.at + "'>−1<span class='cs-ar'> →</span></i>" : "") +
          (c.out ? "<i class='al-gain' data-hi='" + c.at + "'>+" + base + "</i>" : "") + "</span>";
      }
      var lent = !isAdd && c.bIn && right;
      rowA += "<span class='al-cell al-dig" + (lent ? " al-can-strike" : "") + "' data-hi='" + c.at + "'" + (lent ? " data-on='" + right.at + "'" : "") + ">" + (c.a || "") +
        (lent ? "<small class='al-new' data-at='" + right.at + "'>" + (c.ta > 0 ? c.ta - 1 : "−1") + "</small>" : "") +
        (!isAdd && c.out ? "<small class='al-eff' data-at='" + c.at + "'>" + c.eff + "</small>" : "") + "</span>";
      rowB += "<span class='al-cell al-dig' data-hi='" + c.at + "'>" + (c.b || "") + "</span>";
      rowR += "<span class='al-cell al-res' data-at='" + c.at + "' data-hi='" + c.at + "'>" + c.res + "</span>";
      works += "<div class='al-work' data-hi='" + c.at + "'>" + alWork(c, base, isAdd, cols.length - j) + "</div>";
    });
    var gridStyle = "--cols:" + cols.length;
    var html = "<div class='al-grid' style='" + gridStyle + "'>" +
      "<div class='al-line al-carries'>" + topRow + "</div>" +
      "<div class='al-line'>" + rowA + "</div>" +
      "<div class='al-line al-bar'>" + rowB + "</div>" +
      "<div class='al-line al-out'>" + rowR + "</div>" +
      "</div>" + works +
      "<p class='cl-eq' data-at='" + lastStep + "'><b>" + ansFinal + sub + "</b></p>" +
      "<p class='cl-check' data-at='" + lastStep + "'>Decimal check: " + fmtNum(decA) + " " + cfg.op + " " + fmtNum(decB) + " = " + fmtNum(decRes) + " ✓</p>";
    return { html: html, steps: steps };
  }

  B.arithlab = function (b) {
    var modes = (b.modes || ["bin_add", "bin_sub"]).filter(function (m) { return AL_MODES[m]; }), ex = b.examples || {};
    var w = h("div", "cl al rv"), mode = modes[0], player = null;
    w.setAttribute("role", "group"); w.setAttribute("aria-label", "Base arithmetic lab");
    var tabs = h("div", "cl-tabs"), tabBtns = {};
    modes.forEach(function (m) {
      var t = button("cl-tab", AL_MODES[m].name); t.setAttribute("aria-pressed", "false");
      t.addEventListener("click", function () { choose(m); });
      tabBtns[m] = t; add(tabs, t);
    });
    var form = h("form", "cl-form al-form"), lab = h("label", "cl-lab");
    var inpA = h("input", "cl-in al-in"), opBadge = h("span", "al-op-badge", "+"), inpB = h("input", "cl-in al-in");
    var go = button("btn sm", "Show the steps");
    [inpA, inpB].forEach(function (x) { x.type = "text"; x.autocomplete = "off"; x.spellcheck = false; x.setAttribute("autocapitalize", "characters"); });
    inpA.setAttribute("aria-label", "First number"); inpB.setAttribute("aria-label", "Second number");
    go.type = "submit"; lab.appendChild(document.createTextNode(""));
    add(form, lab, inpA, opBadge, inpB, go);
    var chips = h("div", "cl-ex"), err = h("p", "cl-err"); err.setAttribute("role", "alert");
    var stage = h("div", "cl-stage al-stage"), say = h("p", "cl-say"), ctl = h("div", "cl-ctl");
    say.setAttribute("aria-live", "polite");
    if (modes.length > 1) add(w, tabs);
    add(w, form, chips, err, stage, say, ctl);

    var current = null;
    function show(i) {
      each(stage.querySelectorAll("[data-at]"), function (e) { e.classList.toggle("in", +e.dataset.at <= i); });
      each(stage.querySelectorAll("[data-hi]"), function (e) { e.classList.toggle("now", +e.dataset.hi === i); });
      each(stage.querySelectorAll("[data-on]"), function (e) { e.classList.toggle("on", i >= +e.dataset.on); });
      showStep(say, i, current.steps[i]);
    }
    function load(a, bVal) {
      current = alPlan(mode, a, bVal);
      stage.innerHTML = current.html;
      if (player) player.stop();
      ctl.innerHTML = "";
      player = stepper(current.steps.length, show, 2400, function (i) { return stepSay(current.steps[i]); });
      add(ctl, player.rail, player.nav);
      player.go(0);
    }
    function choose(m) {
      mode = m;
      var cfg = AL_MODES[m];
      modes.forEach(function (x) { if (tabBtns[x]) tabBtns[x].setAttribute("aria-pressed", String(x === m)); });
      lab.firstChild.nodeValue = cfg.ask;
      opBadge.textContent = cfg.op;
      var list = ex[m] || [];
      chips.innerHTML = list.length ? "<span>Examples:</span>" : "";
      list.forEach(function (pair) {
        var c = button("cl-chip", esc(pair[0] + " " + cfg.op + " " + pair[1]));
        c.addEventListener("click", function () { inpA.value = pair[0]; inpB.value = pair[1]; submit(); });
        add(chips, c);
      });
      err.textContent = "";
      if (list[0]) { inpA.value = list[0][0]; inpB.value = list[0][1]; load(alClean(list[0][0], cfg.base), alClean(list[0][1], cfg.base)); }
    }
    function submit() {
      var cfg = AL_MODES[mode];
      var a = alClean(inpA.value, cfg.base), bVal = alClean(inpB.value, cfg.base);
      if (!cfg.re.test(a) || !cfg.re.test(bVal)) {
        err.textContent = "Please enter " + cfg.ask.charAt(0).toLowerCase() + cfg.ask.slice(1) + ".";
        return;
      }
      if (cfg.op === "−" && parseInt(a, cfg.base) < parseInt(bVal, cfg.base)) {
        err.textContent = "For subtraction here, the first number must be greater than or equal to the second.";
        return;
      }
      err.textContent = "";
      load(a, bVal);
      if (!reduce && player) player.play(true);
    }
    form.addEventListener("submit", function (e) { e.preventDefault(); submit(); });
    choose(mode);
    w.dataset.inview = "play";
    w._play = function () { if (!reduce && player) player.play("auto"); };
    return w;
  };


  /* =========================================================================
     CREATIVE INTERACTIVE BLOCKS (Lectures 5.1 & 5.2 — native ForLab core tokens)
     1. B.bitboard   — Live 8-bit toggle switches + 0–15 strip + 4-base telemetry + cheat sheet
     2. B.bitbridge  — Interactive unfold-and-regroup 3-bit ↔ 4-bit binary bridge
     3. B.placescale — Visual place-value coin multiplier & balance meter (base 8 / base 16)
     4. B.carrygame  — Hands-on interactive carry & borrow column challenge (base 2 / base 8)
     5. B.symmatch   — Fast SVG flowchart-symbol ↔ pseudocode keyword snap matcher
     6. B.formulalab — Live sequence machines (scaling circle, glowing thermometer + 5/9 bug, sum/zero guard)
     7. B.branchgate — Interactive decision-diamond chute simulator with equal-value boundary fix
     8. B.loopmeter  — Live loop pass odometer + <=98/<=100 boundary switch + inline symbol check
     9. B.oddgrid    — Geometric k² L-layer square builder for odd-number sums (1+3+5+7+9 = 25)
    10. B.tracefill  — Interactive fill-the-blank trace table challenge + WHILE/FOR code switcher
     ========================================================================= */

  /* ---- 1. B.bitboard (5.1 §2) ---- */
  B.bitboard = function (b) {
    var w = h("div", "cr-box cr-bb rv"), bits = (b.initial || [0, 0, 0, 0, 1, 1, 0, 1]).slice(0, 8);
    while (bits.length < 8) bits.unshift(0);
    var weights = [128, 64, 32, 16, 8, 4, 2, 1];
    var head = h("div", "cr-head", "<div><span class='cr-k'>Four number systems</span><h4>Flip any bit — watch all four systems move together</h4></div>");
    var strip = h("div", "cr-strip"), swRow = h("div", "cr-bits"), sumLine = h("p", "cr-sum"), readouts = h("div", "cr-read4");
    var drawerBtn = button("btn sm ghost cr-tog", "Show full 0–15 reference table");
    var drawer = h("div", "cr-drawer"); drawer.hidden = true;
    var rows = "";
    for (var n = 0; n < 16; n++) {
      rows += "<tr><td><b>" + n + "</b></td><td class='mono'>" + ("0000" + n.toString(2)).slice(-4) + "</td><td class='mono'>" + n.toString(8) + "</td><td class='mono'><b>" + n.toString(16).toUpperCase() + "</b></td></tr>";
    }
    drawer.innerHTML = "<div class='table-wrap'><table><thead><tr><th>Decimal</th><th>Binary (4 bits)</th><th>Octal</th><th>Hex</th></tr></thead><tbody>" + rows + "</tbody></table></div>";
    drawerBtn.addEventListener("click", function () {
      drawer.hidden = !drawer.hidden;
      drawerBtn.textContent = drawer.hidden ? "Show full 0–15 reference table" : "Hide 0–15 reference table";
    });

    function paint() {
      var val = parseInt(bits.join(""), 2);
      var oct = val.toString(8), hex = val.toString(16).toUpperCase();
      var binTrim = val.toString(2);
      strip.innerHTML = "<span class='cr-plbl'>Quick 0–15:</span>" + Array.apply(null, Array(16)).map(function (_, i) {
        return "<button type='button' class='cr-pill" + (val === i ? " on" : "") + "' data-v='" + i + "'>" + i + "</button>";
      }).join("");
      each(strip.querySelectorAll("[data-v]"), function (bt) {
        bt.addEventListener("click", function () {
          var v = +bt.dataset.v, s = ("00000000" + v.toString(2)).slice(-8);
          bits = s.split("").map(Number);
          paint();
        });
      });
      swRow.innerHTML = bits.map(function (bit, i) {
        return "<div class='cr-bcol'><span class='cr-wt'>" + weights[i] + "</span><button type='button' class='cr-btile" + (bit ? " on" : "") + "' data-i='" + i + "' aria-pressed='" + (bit ? "true" : "false") + "'>" + bit + "</button></div>";
      }).join("");
      each(swRow.querySelectorAll("[data-i]"), function (bt) {
        bt.addEventListener("click", function () { var idx = +bt.dataset.i; bits[idx] = bits[idx] ? 0 : 1; paint(); });
      });
      var parts = [];
      weights.forEach(function (wt, i) { if (bits[i]) parts.push(wt); });
      sumLine.innerHTML = parts.length ? ("Active place values: " + parts.join(" + ") + " = <b>" + val + "</b>") : "All bits are 0 → value = <b>0</b>";
      readouts.innerHTML =
        "<div class='cr-stat'><span>Decimal (base 10)</span><b>" + val + "<sub>10</sub></b></div>" +
        "<div class='cr-stat'><span>Binary (base 2)</span><b>" + binTrim + "<sub>2</sub></b></div>" +
        "<div class='cr-stat hi'><span>Octal (3-bit groups)</span><b>" + oct + "<sub>8</sub></b></div>" +
        "<div class='cr-stat hi2'><span>Hex (4-bit groups)</span><b>" + hex + "<sub>16</sub></b></div>";
    }
    paint();
    add(w, head, strip, swRow, sumLine, readouts, drawerBtn, drawer);
    return w;
  };

  /* ---- 2. B.bitbridge (5.1 §4 — interactive 3-bit ↔ 4-bit regrouping bridge) ---- */
  B.bitbridge = function (b) {
    var items = b.items || [
      { label: "75₈ → Hex", from: 8, val: "75", to: 16 },
      { label: "1534₈ → Hex", from: 8, val: "1534", to: 16 },
      { label: "B6₁₆ → Octal", from: 16, val: "B6", to: 8 },
      { label: "7D2₁₆ → Octal", from: 16, val: "7D2", to: 8 },
      { label: "2F₁₆ → Octal (Exit)", from: 16, val: "2F", to: 8 }
    ];
    var w = h("div", "cr-box cr-br rv"), idx = 0, unfolded = {}, phase = 0, revealed = {};
    var head = h("div", "cr-head", "<div><span class='cr-k'>Octal ↔ hexadecimal</span><h4>Unfold digits into bits, then slice &amp; regroup from the right</h4></div>");
    var tabs = h("div", "cl-tabs"), stage = h("div", "cr-stage"), foot = h("div", "cr-foot");

    function padBits(s, sz) {
      var r = (sz - s.length % sz) % sz;
      return { pad: r, full: new Array(r + 1).join("0") + s };
    }
    function paint() {
      var it = items[idx], fromSz = it.from === 8 ? 3 : 4, toSz = it.to === 8 ? 3 : 4;
      var digits = it.val.split(""), dec = parseInt(it.val, it.from), targetStr = dec.toString(it.to).toUpperCase();
      var allUnfolded = digits.every(function (_, i) { return unfolded[i]; });
      var rawBin = digits.map(function (d) { return ("0000" + parseInt(d, it.from).toString(2)).slice(-fromSz); }).join("");
      var cleanBin = rawBin.replace(/^0+(?=.)/, "");
      var pg = padBits(cleanBin, toSz), groups = pg.full.match(new RegExp(".{" + toSz + "}", "g"));
      var allRev = groups.every(function (_, i) { return revealed[i]; });

      var srcHtml = "<div class='cr-br-row'>" + digits.map(function (d, i) {
        var bStr = ("0000" + parseInt(d, it.from).toString(2)).slice(-fromSz);
        var open = !!unfolded[i];
        return "<button type='button' class='cr-dig-card" + (open ? " open" : "") + "' data-u='" + i + "'>" +
          "<span class='cr-dig-big'>" + d + "<sub>" + it.from + "</sub></span>" +
          (open ? "<span class='cr-dig-bits'>" + bStr + "</span>" : "<span class='cr-dig-tap'>Tap → " + fromSz + " bits</span>") +
          "</button>";
      }).join("") + "</div>";

      var actionHtml = "<div class='cr-br-mid'>" +
        (!allUnfolded
          ? "<button type='button' class='btn sm' id='brUnfoldAll'>Unfold all digits (" + fromSz + " bits each) ↓</button>"
          : "<button type='button' class='btn sm" + (phase ? " ghost" : "") + "' id='brSlice'>" + (phase ? "↺ Back to " + fromSz + "-bit groups" : "Slice into " + toSz + "-bit groups from right ⇄") + "</button>") +
        "</div>";

      var dstHtml = "";
      if (phase === 1) {
        dstHtml = "<div class='cr-br-row cr-br-dst'>" + groups.map(function (g, gi) {
          var v = parseInt(g, 2), outCh = v.toString(it.to).toUpperCase(), rev = !!revealed[gi];
          var bCells = g.split("").map(function (ch, bi) {
            var isPad = gi === 0 && bi < pg.pad;
            return "<i class='" + (isPad ? "pad" : "") + "'>" + ch + "</i>";
          }).join("");
          return "<button type='button' class='cr-grp-card" + (rev ? " rev" : "") + "' data-r='" + gi + "'>" +
            "<span class='cr-grp-bits'>" + bCells + "</span>" +
            (rev ? "<span class='cr-grp-out'>" + outCh + (v >= 10 ? "<small>=" + v + "</small>" : "") + "</span>" : "<span class='cr-dig-tap'>Tap to read</span>") +
            "</button>";
        }).join("") + "</div>";
      }

      stage.innerHTML = srcHtml + actionHtml + dstHtml;
      each(stage.querySelectorAll("[data-u]"), function (bt) {
        bt.addEventListener("click", function () { unfolded[+bt.dataset.u] = true; paint(); });
      });
      var uAll = stage.querySelector("#brUnfoldAll");
      if (uAll) uAll.addEventListener("click", function () { digits.forEach(function (_, i) { unfolded[i] = true; }); phase = 1; paint(); });
      var sl = stage.querySelector("#brSlice");
      if (sl) sl.addEventListener("click", function () { phase = phase ? 0 : 1; revealed = {}; paint(); });
      each(stage.querySelectorAll("[data-r]"), function (bt) {
        bt.addEventListener("click", function () { revealed[+bt.dataset.r] = true; paint(); });
      });

      if (phase === 1 && allRev) {
        foot.innerHTML = "<span class='cr-ok'>✓ " + it.val + "<sub>" + it.from + "</sub> = <b>" + targetStr + "<sub>" + it.to + "</sub></b> — Decimal check: both equal <b>" + dec.toLocaleString("en-US") + "</b>!</span>";
      } else if (phase === 1) {
        foot.innerHTML = "<span class='cr-hint'>Tap each " + toSz + "-bit bracket to read its base-" + it.to + " digit" + (pg.pad ? " (dashed zeros were added on the left)." : ".") + "</span>";
      } else if (allUnfolded) {
        foot.innerHTML = "<span class='cr-hint'>All digits expanded! Now press <b>Slice into " + toSz + "-bit groups from right</b> above.</span>";
      } else {
        foot.innerHTML = "<span class='cr-hint'>Tap each digit above to expand it into " + fromSz + " bits, or press <b>Unfold all digits</b>.</span>";
      }
    }

    items.forEach(function (it, i) {
      var bt = button("cl-tab", it.label);
      bt.setAttribute("aria-pressed", String(i === 0));
      bt.addEventListener("click", function () {
        idx = i; unfolded = {}; phase = 0; revealed = {};
        each(tabs.children, function (c, ci) { c.setAttribute("aria-pressed", String(ci === i)); });
        paint();
      });
      add(tabs, bt);
    });
    paint();
    add(w, head, tabs, stage, foot);
    return w;
  };

  /* ---- 3. B.placescale (5.1 §5 — interactive place-value coin multiplier) ---- */
  B.placescale = function (b) {
    var items = b.items || [
      { label: "145₈ → Decimal", base: 8, val: "145" },
      { label: "2075₈ → Decimal", base: 8, val: "2075" },
      { label: "3F₁₆ → Decimal", base: 16, val: "3F" },
      { label: "2C9₁₆ → Decimal", base: 16, val: "2C9" }
    ];
    var w = h("div", "cr-box cr-ps rv"), idx = 0, dropped = {};
    var head = h("div", "cr-head", "<div><span class='cr-k'>Place values</span><h4>Tap each column to drop its weighted value into the total</h4></div>");
    var tabs = h("div", "cl-tabs"), stage = h("div", "cr-stage");

    function paint() {
      var it = items[idx], ds = it.val.split(""), n = ds.length, total = parseInt(it.val, it.base);
      var curSum = 0, expr = [];
      var cols = ds.map(function (d, i) {
        var p = n - 1 - i, pv = Math.pow(it.base, p), v = parseInt(d, 16), prod = v * pv, on = !!dropped[i];
        if (on) { curSum += prod; expr.push(prod.toLocaleString("en-US")); }
        return "<button type='button' class='cr-ps-col" + (on ? " on" : "") + "' data-c='" + i + "'>" +
          "<span class='cr-ps-pv'>" + it.base + "<sup>" + p + "</sup> = " + pv.toLocaleString("en-US") + "</span>" +
          "<span class='cr-ps-d'>" + d + (v >= 10 ? "<small>=" + v + "</small>" : "") + "</span>" +
          "<span class='cr-ps-prod'>" + (on ? (v + " × " + pv.toLocaleString("en-US") + " = <b>" + prod.toLocaleString("en-US") + "</b>") : "Tap to weigh") + "</span>" +
          "</button>";
      }).join("");
      var pct = total ? Math.round((curSum / total) * 100) : 100;
      var allOn = ds.every(function (_, i) { return dropped[i]; });
      stage.innerHTML = "<div class='cr-ps-row'>" + cols + "</div>" +
        "<div class='cr-meter'><div class='cr-meter-bar'><i style='width:" + pct + "%'></i></div>" +
        "<div class='cr-meter-txt'>" + (expr.length ? expr.join(" + ") + " = " : "Total so far: ") + "<b>" + curSum.toLocaleString("en-US") + "</b>" + (allOn ? " <span class='cr-ok'>✓ " + it.val + "<sub>" + it.base + "</sub> = " + total.toLocaleString("en-US") + "<sub>10</sub></span>" : "") + "</div></div>" +
        (!allOn ? "<div class='cr-br-mid'><button type='button' class='btn sm ghost' id='psAll'>Drop all columns</button></div>" : "");
      each(stage.querySelectorAll("[data-c]"), function (bt) {
        bt.addEventListener("click", function () { dropped[+bt.dataset.c] = !dropped[+bt.dataset.c]; paint(); });
      });
      var allBtn = stage.querySelector("#psAll");
      if (allBtn) allBtn.addEventListener("click", function () { ds.forEach(function (_, i) { dropped[i] = true; }); paint(); });
    }

    items.forEach(function (it, i) {
      var bt = button("cl-tab", it.label);
      bt.setAttribute("aria-pressed", String(i === 0));
      bt.addEventListener("click", function () {
        idx = i; dropped = {};
        each(tabs.children, function (c, ci) { c.setAttribute("aria-pressed", String(ci === i)); });
        paint();
      });
      add(tabs, bt);
    });
    paint();
    add(w, head, tabs, stage);
    return w;
  };

  /* ---- 4. B.carrygame (5.1 §7 — hands-on carry & borrow column challenge) ---- */
  B.carrygame = function () {
    var DIGS = "0123456789ABCDEF";
    var w = h("div", "cr-box cr-cg rv"), customTask = { base: 2, op: "+", a: "1011", b: "0111" }, step = 0;
    var head = h("div", "cr-head", "<div><span class='cr-k'>Column arithmetic</span><h4>You drive the carries and borrows — right to left</h4></div>");
    var stage = h("div", "cr-stage");

    var own = h("form", "cr-cg-own");
    var ia = h("input", "cs-in cr-cg-in"), opSel = h("select", "cr-cg-sel"), ib = h("input", "cs-in cr-cg-in"), baseSel = h("select", "cr-cg-sel");
    ia.type = "text"; ib.type = "text"; ia.maxLength = ib.maxLength = 8;
    ia.spellcheck = ib.spellcheck = false;
    ia.setAttribute("aria-label", "First number"); ib.setAttribute("aria-label", "Second number");
    opSel.setAttribute("aria-label", "Operation"); baseSel.setAttribute("aria-label", "Number base");
    [["+", "+"], ["−", "−"]].forEach(function (o) { var opt = document.createElement("option"); opt.value = o[0]; opt.textContent = o[1]; opSel.appendChild(opt); });
    [[2, "Base 2"], [8, "Base 8"], [10, "Base 10"], [16, "Base 16"]].forEach(function (bs) { var opt = document.createElement("option"); opt.value = String(bs[0]); opt.textContent = bs[1]; baseSel.appendChild(opt); });
    var goBtn = button("btn sm", "Start"); goBtn.type = "submit";
    var ownErr = h("p", "cr-cg-err cr-cg-own-err"); ownErr.setAttribute("role", "alert");
    add(own, ia, opSel, ib, baseSel, goBtn);

    function activeTask() { return customTask; }
    function syncInputs(t) { ia.value = t.a; ib.value = t.b; opSel.value = t.op; baseSel.value = String(t.base); }
    function dStr(v) { return DIGS[v] != null ? DIGS[v] : String(v); }

    function buildMoves(t) {
      var base = t.base, isAdd = t.op === "+", wLen = Math.max(t.a.length, t.b.length);
      var pa = new Array(wLen - t.a.length + 1).join("0") + t.a;
      var pb = new Array(wLen - t.b.length + 1).join("0") + t.b;
      var moves = [], carry = 0, borrow = 0;
      if (isAdd) {
        for (var i = wLen - 1; i >= 0; i--) {
          var da = parseInt(pa[i], base), db = parseInt(pb[i], base), cIn = carry;
          var sum = da + db + cIn, wr = sum % base, nC = Math.floor(sum / base);
          moves.push({ col: i, kind: "pick", carryIn: cIn, nextCarry: nC, wr: wr,
            msg: "Col " + (wLen - i) + ": <b>" + dStr(da) + " + " + dStr(db) + (cIn ? " + " + cIn + " (carry)" : "") + " = " + sum + "</b>" + (nC ? " (= " + base + " + " + wr + " → carry 1!)." : ".") + " Which digit do you write?" });
          carry = nC;
        }
        if (carry) moves.push({ col: -1, kind: "final", wr: carry, msg: "A carry of <b>1</b> remains past the leftmost column! Drop it as the new front digit." });
      } else {
        for (var j = wLen - 1; j >= 0; j--) {
          var ta = parseInt(pa[j], base), tb = parseInt(pb[j], base), bIn = borrow;
          var after = ta - bIn, need = after < tb, eff = need ? after + base : after, diff = eff - tb;
          if (need) {
            moves.push({ col: j, kind: "borrow", eff: eff,
              msg: "Col " + (wLen - j) + ": " + (ta === 0 && bIn ? "0 lent 1 → borrow " + base + " so 0 + " + base + " − 1 = <b>" + eff + "</b>." : (bIn ? dStr(ta) + " − 1 (lent) = " + after : dStr(ta)) + " &lt; " + dStr(tb) + " — borrow <b>" + base + "</b> so it becomes <b>" + eff + "</b>!") });
          }
          moves.push({ col: j, kind: "pick", eff: eff, changed: bIn > 0 || need, wr: diff,
            msg: "Col " + (wLen - j) + ": <b>" + eff + " − " + dStr(tb) + " = ?</b> Tap the result digit." });
          borrow = need ? 1 : 0;
        }
      }
      return { pa: pa, pb: pb, wLen: wLen, moves: moves, hasExtra: isAdd && carry > 0 };
    }

    function paint() {
      var t = activeTask(), data = buildMoves(t), mv = data.moves[step], done = step >= data.moves.length;
      var sub = ({ 2: "₂", 8: "₈", 10: "₁₀", 16: "₁₆" })[t.base] || "";
      var totalCols = data.wLen + (data.hasExtra ? 1 : 0);
      var off = data.hasExtra ? 1 : 0;
      var topVals = new Array(totalCols).fill(""), struck = new Array(totalCols).fill(false), ansVals = new Array(totalCols).fill("");

      for (var k = 0; k < Math.min(step, data.moves.length); k++) {
        var m = data.moves[k];
        if (t.op === "+") {
          if (m.kind === "pick") {
            ansVals[m.col + off] = dStr(m.wr);
            if (m.nextCarry) topVals[m.col + off - 1] = "1";
          } else if (m.kind === "final") {
            ansVals[0] = dStr(m.wr);
          }
        } else {
          if (m.kind === "borrow") { topVals[m.col] = String(m.eff); struck[m.col] = true; }
          else if (m.kind === "pick") {
            if (m.changed) { topVals[m.col] = String(m.eff); struck[m.col] = true; }
            ansVals[m.col] = dStr(m.wr);
          }
        }
      }
      var activeG = done ? -99 : (mv.col === -1 ? 0 : mv.col + off);

      var topRow = "<span class='al-lbl'>" + (t.op === "+" ? "carry" : "after borrow") + "</span><span class='al-op'></span>";
      var rowA = "<span class='al-lbl'></span><span class='al-op'></span>";
      var rowB = "<span class='al-lbl'></span><span class='al-op'>" + t.op + "</span>";
      var rowR = "<span class='al-lbl'>answer</span><span class='al-op'></span>";
      for (var c = 0; c < totalCols; c++) {
        var aCh = c < off ? "" : data.pa[c - off];
        var bCh = c < off ? "" : data.pb[c - off];
        topRow += "<span class='al-cell al-top" + (topVals[c] ? " in" : " al-empty") + "'>" + (topVals[c] || "·") + "</span>";
        rowA += "<span class='al-cell al-dig" + (c === activeG ? " now" : "") + (struck[c] ? " al-can-strike on" : "") + "'>" + aCh + "</span>";
        rowB += "<span class='al-cell al-dig" + (c === activeG ? " now" : "") + "'>" + bCh + "</span>";
        rowR += "<span class='al-cell al-res" + (ansVals[c] ? " in" : " cr-qmark") + "'>" + (ansVals[c] || "?") + "</span>";
      }

      var ctrlHtml = "";
      if (done) {
        var decA = parseInt(t.a, t.base), decB = parseInt(t.b, t.base), decR = t.op === "+" ? decA + decB : decA - decB;
        if (!customTask) solved[tIdx] = true;
        ctrlHtml = "<p class='cr-ok'>✓ Solved! <b>" + decR.toString(t.base).toUpperCase() + sub + "</b> — Decimal check: " + decA.toLocaleString("en-US") + " " + t.op + " " + decB.toLocaleString("en-US") + " = <b>" + decR.toLocaleString("en-US") + "</b></p>" +
          "<button type='button' class='btn sm ghost' id='cgReset'>Replay ↺</button>";
      } else if (mv.kind === "borrow") {
        ctrlHtml = "<p class='cr-cg-msg'>" + mv.msg + "</p><button type='button' class='btn sm' id='cgAct'>Borrow " + t.base + " → " + mv.eff + "</button>";
      } else if (mv.kind === "final") {
        ctrlHtml = "<p class='cr-cg-msg'>" + mv.msg + "</p><button type='button' class='btn sm' id='cgAct'>Write front digit 1</button>";
      } else {
        var opts = t.base === 2 ? [0, 1] : [mv.wr, (mv.wr + 1) % t.base, (mv.wr + 2) % t.base, (mv.wr + t.base - 1) % t.base].filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (x, y) { return x - y; });
        ctrlHtml = "<p class='cr-cg-msg'>" + mv.msg + "</p><div class='cr-cg-opts'>" + opts.map(function (o) {
          return "<button type='button' class='cr-cg-btn' data-o='" + o + "'>" + dStr(o) + "</button>";
        }).join("") + "</div><p class='cr-cg-err' id='cgErr'></p>";
      }

      stage.innerHTML = "<div class='al-grid' style='--cols:" + totalCols + "'>" +
        "<div class='al-line al-carries'>" + topRow + "</div><div class='al-line'>" + rowA + "</div>" +
        "<div class='al-line al-bar'>" + rowB + "</div><div class='al-line al-out'>" + rowR + "</div></div>" +
        "<div class='cr-cg-ctrl'>" + ctrlHtml + "</div>";

      var act = stage.querySelector("#cgAct");
      if (act) act.addEventListener("click", function () { step++; paint(); });
      var rst = stage.querySelector("#cgReset");
      if (rst) rst.addEventListener("click", function () { step = 0; paint(); });
      each(stage.querySelectorAll("[data-o]"), function (bt) {
        bt.addEventListener("click", function () {
          if (+bt.dataset.o === mv.wr) { step++; paint(); }
          else {
            bt.classList.add("bad");
            var err = stage.querySelector("#cgErr");
            if (err) err.textContent = "Try again — check the column math in base " + t.base + "!";
          }
        });
      });
    }

    own.addEventListener("submit", function (e) {
      e.preventDefault();
      var bs = +baseSel.value || 2, opV = opSel.value === "−" ? "−" : "+";
      var a = String(ia.value || "").toUpperCase().replace(/\s+/g, "");
      var bVal = String(ib.value || "").toUpperCase().replace(/\s+/g, "");
      var validRe = bs === 2 ? /^[01]{1,8}$/ : bs === 8 ? /^[0-7]{1,8}$/ : bs === 10 ? /^[0-9]{1,8}$/ : /^[0-9A-F]{1,8}$/;
      if (!validRe.test(a) || !validRe.test(bVal)) {
        ownErr.textContent = "Base " + bs + " uses only digits " + (bs === 16 ? "0–9 and A–F" : "0–" + (bs - 1)) + ".";
        return;
      }
      if (opV === "−" && parseInt(a, bs) < parseInt(bVal, bs)) {
        ownErr.textContent = "For subtraction, put the larger number first.";
        return;
      }
      ownErr.textContent = "";
      customTask = { base: bs, op: opV, a: a, b: bVal };
      step = 0;
      paint();
    });

    syncInputs(customTask);
    paint();
    add(w, head, own, ownErr, stage);
    return w;
  };

  /* ---- 5. B.symmatch (5.2 §2 — flowchart shape ↔ pseudocode snap matcher) ---- */
  B.symmatch = function () {
    var pairs = [
      { id: 0, shape: "<svg viewBox='0 0 80 30'><rect x='6' y='4' width='68' height='22' rx='11'/></svg>", name: "Terminal", kw: "START · END" },
      { id: 1, shape: "<svg viewBox='0 0 80 30'><polygon points='14,4 74,4 66,26 6,26'/></svg>", name: "Parallelogram", kw: "INPUT · PRINT" },
      { id: 2, shape: "<svg viewBox='0 0 80 30'><rect x='8' y='4' width='64' height='22' rx='1'/></svg>", name: "Rectangle", kw: "SET I = 10 · C = A + B" },
      { id: 3, shape: "<svg viewBox='0 0 80 30'><polygon points='40,2 74,15 40,28 6,15'/></svg>", name: "Diamond", kw: "IF … THEN … ELSE" },
      { id: 4, shape: "<svg viewBox='0 0 80 30'><path d='M58 22 H22 V8 H56' fill='none'/><polygon points='54,4 62,8 54,12'/></svg>", name: "Loop arrow", kw: "WHILE … DO … END WHILE" },
      { id: 5, shape: "<svg viewBox='0 0 80 30'><circle cx='40' cy='15' r='11'/></svg>", name: "Connector", kw: "(no keyword — continues at A)" }
    ];
    var orderR = [3, 0, 4, 1, 5, 2];
    var w = h("div", "cr-box cr-sm rv"), selL = null, done = {}, msg = "Tap a flowchart symbol on the left, then its matching pseudocode on the right.";
    var head = h("div", "cr-head", "<div><span class='cr-k'>Matching</span><h4>Pair every symbol with its pseudocode</h4></div>");
    var grid = h("div", "cr-sm-grid"), fb = h("p", "cr-hint");

    function paint() {
      var nDone = Object.keys(done).length;
      var leftHtml = "<div class='cr-sm-col'>" + pairs.map(function (p) {
        return "<button type='button' class='cr-sm-btn" + (done[p.id] ? " ok" : selL === p.id ? " sel" : "") + "' data-l='" + p.id + "' aria-label='" + p.name + "'" + (done[p.id] ? " disabled" : "") + ">" + p.shape + (done[p.id] ? "<span>" + p.name + "</span>" : "") + "</button>";
      }).join("") + "</div>";
      var rightHtml = "<div class='cr-sm-col'>" + orderR.map(function (id) {
        var p = pairs[id];
        return "<button type='button' class='cr-sm-btn cr-sm-kw" + (done[id] ? " ok" : "") + "' data-r='" + id + "'" + (done[id] ? " disabled" : "") + "><code>" + p.kw + "</code></button>";
      }).join("") + "</div>";
      grid.innerHTML = leftHtml + rightHtml;
      fb.innerHTML = nDone === pairs.length ? "<span class='cr-ok'>✓ All 6 symbols matched! Every shape maps cleanly to pseudocode.</span>" : msg;
      each(grid.querySelectorAll("[data-l]"), function (bt) {
        bt.addEventListener("click", function () { selL = +bt.dataset.l; msg = "Now tap the matching pseudocode on the right."; paint(); });
      });
      each(grid.querySelectorAll("[data-r]"), function (bt) {
        bt.addEventListener("click", function () {
          if (selL === null) { msg = "Pick a symbol on the left first!"; paint(); return; }
          if (+bt.dataset.r === selL) { done[selL] = true; msg = "<span class='cr-ok'>✓ Matched " + pairs[selL].name + " → " + pairs[selL].kw + "</span>"; selL = null; paint(); }
          else { bt.classList.add("bad"); msg = "Not that one — try again."; fb.innerHTML = msg; }
        });
      });
    }
    paint();
    add(w, head, grid, fb);
    return w;
  };

  /* ---- 6. B.formulalab (5.2 §3 — live visual sequence machines for Problems 1–3) ---- */
  B.formulalab = function () {
    var w = h("div", "cr-box cr-fl rv"), tab = 0;
    var rVal = 5, fVal = 98.6, intBug = false, aVal = 7, bVal = 5;
    var head = h("div", "cr-head", "<div><span class='cr-k'>Problems 1–3 · Sequence</span><h4>Drag the inputs &amp; test the edge cases</h4></div>");
    var tabs = h("div", "cl-tabs"), stage = h("div", "cr-stage");

    /* Each tab is built once (build), and a drag or a keystroke only updates the readouts (update): rebuilding the
       slider while it is being dragged stopped the drag after one step, and rebuilding a number box lost the typing. */
    var built = -1, q = function (sel) { return stage.querySelector(sel); };
    function build() {
      built = tab;
      if (tab === 0) {
        stage.innerHTML = "<div class='cr-fl-split'>" +
          "<div class='cr-fl-vis'><svg viewBox='0 0 160 160' class='cr-fl-svg'><circle cx='80' cy='80' r='12' class='cr-circ'/>" +
            "<line x1='80' y1='80' x2='92' y2='80' class='cr-rad'/><text x='80' y='152' class='cr-svg-lbl'></text></svg></div>" +
          "<div class='cr-fl-ctl'><label class='cr-rng'>Radius <b class='fl-lbl'></b><input type='range' id='flR' min='-2' max='10' step='1'></label>" +
            "<div class='cr-chips'><button type='button' class='cl-chip' data-rv='1'>r = 1</button><button type='button' class='cl-chip' data-rv='5'>r = 5</button><button type='button' class='cl-chip' data-rv='10'>r = 10</button><button type='button' class='cl-chip' data-rv='-2'>r = −2 (test error)</button></div>" +
            "<div class='cr-code-mini'><code>START → INPUT r → AREA = 3.14 * r * r → PRINT AREA → END</code></div>" +
            "<div class='fl-res'></div></div></div>";
        q("#flR").addEventListener("input", function (e) { rVal = +e.target.value; update(); });
        each(stage.querySelectorAll("[data-rv]"), function (bt) { bt.addEventListener("click", function () { rVal = +bt.dataset.rv; update(); }); });
      } else if (tab === 1) {
        stage.innerHTML = "<div class='cr-fl-split'>" +
          "<div class='cr-fl-vis'><svg viewBox='0 0 110 160' class='cr-fl-svg'><rect x='45' y='14' width='20' height='104' rx='10' class='cr-th-tube'/>" +
            "<rect x='49' y='100' width='12' height='16' rx='6' class='cr-th-fill fl-col'/><circle cx='55' cy='124' r='16' class='cr-th-fill fl-bulb'/>" +
            "<text x='55' y='154' class='cr-svg-lbl'></text></svg></div>" +
          "<div class='cr-fl-ctl'><label class='cr-rng'>Fahrenheit <b class='fl-lbl'></b><input type='range' id='flF' min='-40' max='212' step='0.2'></label>" +
            "<div class='cr-chips'><button type='button' class='cl-chip' data-fv='212'>212 °F (boils)</button><button type='button' class='cl-chip' data-fv='98.6'>98.6 °F (body)</button><button type='button' class='cl-chip' data-fv='32'>32 °F (freezes)</button><button type='button' class='cl-chip' data-fv='-40'>−40 °F (same!)</button></div>" +
            "<label class='cr-bug-tog'><input type='checkbox' id='flBug'><span>Simulate integer-division bug (<code>5 / 9 = 0</code>)</span></label>" +
            "<div class='fl-res'></div></div></div>";
        q("#flF").addEventListener("input", function (e) { fVal = Math.round(+e.target.value * 10) / 10; update(); });
        each(stage.querySelectorAll("[data-fv]"), function (bt) { bt.addEventListener("click", function () { fVal = +bt.dataset.fv; update(); }); });
        q("#flBug").addEventListener("change", function (e) { intBug = e.target.checked; update(); });
      } else {
        stage.innerHTML = "<div class='cr-fl-sum'>" +
          "<div class='cr-fl-pair'><label>A <input type='number' step='0.5' id='flA'></label><span>+</span><label>B <input type='number' step='0.5' id='flB'></label></div>" +
          "<div class='cr-chips'><button type='button' class='cl-chip' data-ab='7,5'>7, 5</button><button type='button' class='cl-chip' data-ab='-3,10'>−3, 10 (negative)</button><button type='button' class='cl-chip' data-ab='2.5,4.5'>2.5, 4.5 (decimal)</button><button type='button' class='cl-chip' data-ab='8,0'>8, 0 (zero guard!)</button></div>" +
          "<div class='fl-res'></div></div>";
        q("#flA").addEventListener("input", function (e) { aVal = +e.target.value || 0; update(); });
        q("#flB").addEventListener("input", function (e) { bVal = +e.target.value || 0; update(); });
        each(stage.querySelectorAll("[data-ab]"), function (bt) {
          bt.addEventListener("click", function () { var p = bt.dataset.ab.split(","); aVal = +p[0]; bVal = +p[1]; update(); });
        });
      }
    }
    /* a control is set from the value only when the reader is not using it (a chip was pressed) */
    function setCtl(el, v) { if (el && document.activeElement !== el && String(el.value) !== String(v)) el.value = v; }
    function update() {
      if (built !== tab) build();
      if (tab === 0) {
        var neg = rVal < 0, area = Math.round(3.14 * rVal * rVal * 100) / 100, circ = Math.round(2 * 3.14 * rVal * 100) / 100;
        var radPx = neg ? 8 : Math.max(12, Math.min(68, 12 + rVal * 5.6));
        var c = q(".cr-circ"); c.setAttribute("r", radPx); c.classList.toggle("err", neg);
        q(".cr-rad").setAttribute("x2", 80 + radPx);
        q(".cr-svg-lbl").textContent = "r = " + rVal + " cm";
        q(".fl-lbl").textContent = "r = " + rVal;
        setCtl(q("#flR"), rVal);
        q(".fl-res").innerHTML = neg ? "<p class='cr-bad-box'><b>IF r &lt; 0 THEN PRINT \"Error\"</b> — A negative radius makes no sense! Guarding it prevents a misleading area.</p>"
          : "<div class='cr-fl-out'><span>AREA = 3.14 × " + rVal + " × " + rVal + " = <b>" + area + " cm²</b></span><small>Extend: Circumference C = 2 × 3.14 × r = " + circ + " cm</small></div>";
      } else if (tab === 1) {
        var cVal = intBug ? 0 : Math.round(((5 / 9) * (fVal - 32)) * 100) / 100;
        var pct = Math.max(4, Math.min(100, ((fVal + 40) / 252) * 100)), hMerc = Math.round(pct * 0.96);
        var col = q(".fl-col"); col.setAttribute("y", 116 - hMerc); col.setAttribute("height", hMerc);
        col.classList.toggle("bug", intBug); q(".fl-bulb").classList.toggle("bug", intBug);
        q(".cr-svg-lbl").textContent = cVal + " °C";
        q(".fl-lbl").textContent = "F = " + fVal + " °F";
        setCtl(q("#flF"), fVal);
        q("#flBug").checked = intBug;
        q(".fl-res").innerHTML = intBug ? "<p class='cr-bad-box'><b>Bug active!</b> <code>5 / 9</code> truncates to <b>0</b>, so <code>0 × (" + fVal + " − 32) = 0 °C</code> for EVERY input! Fix: write <code>5.0 / 9</code> or <code>(F − 32) × 5 / 9</code>.</p>"
          : "<div class='cr-fl-out'><span>C = 5/9 × (" + fVal + " − 32) = <b>" + cVal + " °C</b></span><small>" + (fVal === -40 ? "−40 is the exact same temperature in both scales!" : "Reverse algorithm: F = 9 / 5 × C + 32") + "</small></div>";
      } else {
        var sum = Math.round((aVal + bVal) * 100) / 100, avg = Math.round(((aVal + bVal) / 2) * 100) / 100;
        var zero = bVal === 0, quot = zero ? "Blocked (B = 0)" : String(Math.round((aVal / bVal) * 100) / 100);
        setCtl(q("#flA"), aVal); setCtl(q("#flB"), bVal);
        q(".fl-res").innerHTML = "<div class='cr-read4 cr-read3'>" +
            "<div class='cr-stat hi'><span>Sum (C = A + B)</span><b>" + sum + "</b></div>" +
            "<div class='cr-stat'><span>Average (AV)</span><b>" + avg + "</b></div>" +
            "<div class='cr-stat" + (zero ? " bad" : "") + "'><span>Quotient (A / B)</span><b>" + quot + "</b></div>" +
          "</div>" +
          (zero ? "<p class='cr-bad-box'><b>Selection needed!</b> Dividing by 0 crashes — add <code>IF B = 0 THEN PRINT \"Cannot divide\"</code>.</p>" : "<p class='cr-hint'>Good test data covers positive, negative, zero and decimal values.</p>");
      }
    }
    var paint = update;

    ["1. Circle area", "2. °F → °C thermometer", "3. Sum & zero guard"].forEach(function (lbl, i) {
      var bt = button("cl-tab", lbl);
      bt.setAttribute("aria-pressed", String(i === 0));
      bt.addEventListener("click", function () {
        tab = i;
        each(tabs.children, function (c, ci) { c.setAttribute("aria-pressed", String(ci === i)); });
        paint();
      });
      add(tabs, bt);
    });
    paint();
    add(w, head, tabs, stage);
    return w;
  };

  /* ---- 7. B.branchgate (5.2 §4 — interactive selection diamond chute for Problem 4) ---- */
  B.branchgate = function () {
    var w = h("div", "cr-box cr-bg rv"), a = 8, bVal = 3, fixTie = false;
    var head = h("div", "cr-head", "<div><span class='cr-k'>Problem 4 · Selection</span><h4>Drop two numbers into the diamond — only ONE branch runs</h4></div>");
    var stage = h("div", "cr-stage");

    function paint() {
      var tie = a === bVal, gt = a > bVal;
      var branch = (tie && fixTie) ? "eq" : (gt ? "true" : "false");
      var out = branch === "eq" ? "\"Equal\" (A = B = " + a + ")" : branch === "true" ? ("PRINT A → " + a) : ("PRINT B → " + bVal);
      /* the two number boxes and the chips are built once: rebuilding a box while typing lost the typing */
      if (!stage.querySelector("#bgA")) {
        stage.innerHTML = "<div class='cr-fl-pair'><label>A <input type='number' id='bgA'></label><span class='cr-vs'>vs</span><label>B <input type='number' id='bgB'></label></div>" +
          "<div class='cr-chips'><button type='button' class='cl-chip' data-ab='8,3'>8, 3 (True)</button><button type='button' class='cl-chip' data-ab='2,9'>2, 9 (False)</button><button type='button' class='cl-chip' data-ab='4,4'>4, 4 (Boundary tie!)</button></div>" +
          "<div class='bg-res'></div>" +
          "<label class='cr-bug-tog bg-tog' hidden><input type='checkbox' id='bgFix'><span>Improve it: add <code>IF A = B THEN PRINT \"Equal\"</code></span></label><div class='bg-msg'></div>";
        stage.querySelector("#bgFix").addEventListener("change", function (e) { fixTie = e.target.checked; paint(); });
        stage.querySelector("#bgA").addEventListener("input", function (e) { a = +e.target.value || 0; paint(); });
        stage.querySelector("#bgB").addEventListener("input", function (e) { bVal = +e.target.value || 0; paint(); });
        each(stage.querySelectorAll("[data-ab]"), function (bt) {
          bt.addEventListener("click", function () { var p = bt.dataset.ab.split(","); a = +p[0]; bVal = +p[1]; paint(); });
        });
      }
      [["#bgA", a], ["#bgB", bVal]].forEach(function (x) { var el = stage.querySelector(x[0]); if (document.activeElement !== el && String(el.value) !== String(x[1])) el.value = x[1]; });
      stage.querySelector(".bg-res").innerHTML = "<div class='cr-gate-diag'>" +
          "<div class='cr-dia'><span>" + a + " &gt; " + bVal + " ?</span><b>" + (gt ? "True" : "False") + "</b></div>" +
          "<div class='cr-chutes'>" +
            "<div class='cr-chute" + (branch === "true" ? " live ok" : " dim") + "'><small>True branch</small><b>PRINT A (" + a + ")</b></div>" +
            "<div class='cr-chute" + (branch === "false" ? " live" : " dim") + "'><small>False (ELSE) branch</small><b>PRINT B (" + bVal + ")</b></div>" +
          "</div>" +
          "<div class='cr-end-pill'>Both branches rejoin at END · Output: <b>" + out + "</b></div>" +
        "</div>";
      stage.querySelector(".bg-tog").hidden = !tie;
      stage.querySelector("#bgFix").checked = fixTie;
      stage.querySelector(".bg-msg").innerHTML = (tie ? (!fixTie ? "<p class='cr-bad-box'><b>Boundary spotted!</b> For 4 and 4, <code>4 &gt; 4</code> is False so it prints B = 4 even though neither number is greater. Toggle the fix above!</p>"
            : "<p class='cr-ok'>✓ Boundary handled! Equal values now print <b>\"Equal\"</b> cleanly.</p>") : "<p class='cr-hint'>Say: <i>If A is greater than B, the algorithm prints A; otherwise, it prints B.</i></p>");
    }
    paint();
    add(w, head, stage);
    return w;
  };

  /* ---- 8. B.loopmeter (5.2 §5 — live loop odometer + boundary switch + symbol check for Problem 5) ---- */
  B.loopmeter = function () {
    var w = h("div", "cr-box cr-lm rv"), limit = 98, curI = 10, pass = 0, outList = [], timer = null, symPick = null;
    var head = h("div", "cr-head", "<div><span class='cr-k'>Problem 5 · Iteration</span><h4>Watch <code>I</code> step by 2 from 10 until the condition stops it</h4></div>");
    var stage = h("div", "cr-stage");

    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function stepOnce() {
      if (curI > limit) { stop(); return; }
      pass++;
      outList.push(curI);
      curI += 2;
      paint();
      if (curI > limit) stop();
    }
    function paint() {
      var total = (limit - 10) / 2 + 1, stopped = curI > limit;
      var shown = outList.length > 10 ? outList.slice(0, 4).concat(["…"], outList.slice(-4)) : outList;
      stage.innerHTML = "<div class='cr-lm-top'>" +
        "<div class='cr-lm-dial'><span>Current I</span><b>" + curI + "</b><small>" + (stopped ? curI + " &lt;= " + limit + " → No (STOP)" : curI + " &lt;= " + limit + " → Yes (repeat)") + "</small></div>" +
        "<div class='cr-lm-dial'><span>Passes</span><b>" + pass + " / " + total + "</b><small>(" + limit + " − 10) ÷ 2 + 1 = " + total + "</small></div>" +
        "</div>" +
        "<div class='cr-lm-strip'>" + (shown.length ? shown.map(function (v) { return "<span>" + v + "</span>"; }).join("") : "<small class='cr-hint'>Press Step or Run to start printing even numbers…</small>") + "</div>" +
        "<div class='cr-lm-acts'>" +
          "<button type='button' class='btn sm' id='lmStep'" + (stopped ? " disabled" : "") + ">Step +1 pass</button>" +
          "<button type='button' class='btn sm ghost' id='lmRun'" + (stopped ? " disabled" : "") + ">" + (timer ? "Pause" : "Run fast ▶") + "</button>" +
          "<button type='button' class='btn sm ghost' id='lmJump'" + (stopped ? " disabled" : "") + ">Jump to pass " + total + "</button>" +
          "<button type='button' class='btn sm ghost' id='lmReset'>Reset ↺</button>" +
        "</div>" +
        "<label class='cr-bug-tog'><input type='checkbox' id='lmBound'" + (limit === 100 ? " checked" : "") + "><span>Boundary check: include 100? (<code>I &lt;= 100</code> → 46 passes instead of 45)</span></label>" +
        "<div class='cr-sym-mini'><span><b>Symbol check:</b> Which shape holds <code>I = I + 2</code>?</span>" +
          "<button type='button' class='cl-chip" + (symPick === "rect" ? " ok" : "") + "' data-sp='rect'>Rectangle (Process)</button>" +
          "<button type='button' class='cl-chip" + (symPick === "io" ? " bad" : "") + "' data-sp='io'>Parallelogram (I/O)</button>" +
          (symPick ? "<small class='" + (symPick === "rect" ? "cr-ok" : "cr-err-t") + "'>" + (symPick === "rect" ? "✓ Correct! Updating I is a process, not input/output." : "✗ Parallelogram is only for READ/WRITE. I = I + 2 is a process rectangle!") + "</small>" : "") +
        "</div>";

      stage.querySelector("#lmStep").addEventListener("click", function () { stop(); stepOnce(); });
      stage.querySelector("#lmRun").addEventListener("click", function () {
        if (timer) { stop(); paint(); return; }
        timer = setInterval(stepOnce, 120);
        paint();
      });
      stage.querySelector("#lmJump").addEventListener("click", function () {
        stop(); outList = []; pass = 0;
        for (var v = 10; v <= limit; v += 2) { outList.push(v); pass++; }
        curI = limit + 2;
        paint();
      });
      stage.querySelector("#lmReset").addEventListener("click", function () { stop(); curI = 10; pass = 0; outList = []; paint(); });
      stage.querySelector("#lmBound").addEventListener("change", function (e) { stop(); limit = e.target.checked ? 100 : 98; curI = 10; pass = 0; outList = []; paint(); });
      each(stage.querySelectorAll("[data-sp]"), function (bt) { bt.addEventListener("click", function () { symPick = bt.dataset.sp; paint(); }); });
    }
    paint();
    add(w, head, stage);
    return w;
  };

  /* ---- 9. B.oddgrid (5.2 §6 — geometric k² L-layer square builder for Problem 6) ---- */
  B.oddgrid = function () {
    var w = h("div", "cr-box cr-og rv"), k = 1, maxK = 6;
    var colors = ["#1f5fd1", "#1a7f5a", "#d97706", "#7c5ce0", "#dc2626", "#0891b2"];
    var head = h("div", "cr-head", "<div><span class='cr-k'>Problem 6 · Sum of odd numbers</span><h4>Why the sum of the first <i>k</i> odd numbers is always <b>k²</b></h4></div>");
    var stage = h("div", "cr-stage");

    function paint() {
      var cells = "";
      for (var r = 0; r < k; r++) {
        for (var c = 0; c < k; c++) {
          var layer = Math.max(r, c);
          cells += "<span class='cr-og-cell" + (layer === k - 1 ? " newest" : "") + "' style='background:" + colors[layer % colors.length] + "'>" + (2 * layer + 1) + "</span>";
        }
      }
      var odds = [];
      for (var i = 0; i < k; i++) odds.push(2 * i + 1);
      stage.innerHTML = "<div class='cr-og-wrap'>" +
        "<div class='cr-og-grid' style='--k:" + k + "'>" + cells + "</div>" +
        "<div class='cr-og-info'>" +
          "<p class='cr-og-eq'>" + odds.join(" + ") + " = <b>" + (k * k) + "</b> = " + k + "²</p>" +
          "<p class='cr-hint'>Count <b>W = " + k + "</b> odd numbers · Running total <b>S = " + (k * k) + "</b>. Each new odd number wraps cleanly around the previous square as one new L-shaped layer!</p>" +
          "<div class='cr-lm-acts'>" +
            "<button type='button' class='btn sm' id='ogAdd'" + (k >= maxK ? " disabled" : "") + ">+ Add next odd (" + (2 * k + 1) + ")</button>" +
            "<button type='button' class='btn sm ghost' id='ogReset'>Reset to 1 ↺</button>" +
          "</div></div></div>";
      stage.querySelector("#ogAdd").addEventListener("click", function () { if (k < maxK) { k++; paint(); } });
      stage.querySelector("#ogReset").addEventListener("click", function () { k = 1; paint(); });
    }
    paint();
    add(w, head, stage);
    return w;
  };

  /* ---- 10. B.tracefill (5.2 §7 — hands-on fill-the-blank trace table for Problem 7) ---- */
  B.tracefill = function () {
    var blanks = [
      { row: 0, col: "Sum", ans: 70, opts: [70, 85, 0] },
      { row: 1, col: "Sum", ans: 155, opts: [140, 155, 165] },
      { row: 2, col: "Sum", ans: 245, opts: [235, 245, 255] },
      { row: 3, col: "Av", ans: 81.67, opts: [78.33, 81.67, 85] }
    ];
    var w = h("div", "cr-box cr-tf rv"), cur = 0, mode = "while25";
    var head = h("div", "cr-head", "<div><span class='cr-k'>Problem 7 · Trace table</span><h4>Test small with 3 scores (70, 85, 90) before scaling to 25</h4></div>");
    var stage = h("div", "cr-stage");

    var CODES = {
      while25: "START\nSET Sum = 0 · SET C = 0\nWHILE C < 25 DO\n  INPUT S · Sum = Sum + S · C = C + 1\nEND WHILE\nAv = Sum / 25 · PRINT Av · END",
      whileN: "START\nINPUT N\nSET Sum = 0 · SET C = 0\nWHILE C < N DO\n  INPUT S · Sum = Sum + S · C = C + 1\nEND WHILE\nAv = Sum / N · PRINT Av · END",
      forLoop: "START\nSET Sum = 0\nFOR C = 1 TO 25\n  INPUT S\n  Sum = Sum + S\nEND FOR\nAv = Sum / 25 · PRINT Av · END"
    };

    function cell(i, val) {
      if (cur > i) return "<b class='cr-ok'>" + val + " ✓</b>";
      if (cur === i) return "<span class='cr-tf-cur'>?</span>";
      return "—";
    }

    function paint() {
      var done = cur >= blanks.length, bNow = blanks[cur];
      stage.innerHTML = "<div class='table-wrap'><table class='tl-tbl'><thead><tr><th>S (input)</th><th>Sum = Sum + S</th><th>C = C + 1</th><th>C = 3 ?</th></tr></thead><tbody>" +
        "<tr class='" + (cur === 0 ? "now" : "") + "'><td>70</td><td>" + cell(0, 70) + "</td><td>1</td><td>No (repeat)</td></tr>" +
        "<tr class='" + (cur === 1 ? "now" : "") + "'><td>85</td><td>" + cell(1, 155) + "</td><td>2</td><td>No (repeat)</td></tr>" +
        "<tr class='" + (cur === 2 ? "now" : "") + "'><td>90</td><td>" + cell(2, 245) + "</td><td>3</td><td>Yes (exit)</td></tr>" +
        "<tr class='" + (cur === 3 ? "now" : "") + "'><td></td><td>Av = 245 / 3</td><td></td><td>PRINT " + cell(3, "81.67") + "</td></tr>" +
        "</tbody></table></div>" +
        "<div class='cr-cg-ctrl'>" +
          (done ? "<p class='cr-ok'>✓ Trace complete! Average = <b>81.67</b>. Now compare how to scale or rewrite the loop:</p>" +
            "<div class='cl-tabs' style='justify-content:center;margin:8px 0'>" +
              "<button type='button' class='cl-tab' data-m='while25' aria-pressed='" + (mode === "while25") + "'>Original (25 scores)</button>" +
              "<button type='button' class='cl-tab' data-m='whileN' aria-pressed='" + (mode === "whileN") + "'>Generalised (N scores)</button>" +
              "<button type='button' class='cl-tab' data-m='forLoop' aria-pressed='" + (mode === "forLoop") + "'>FOR loop</button>" +
            "</div><pre class='cr-pre'>" + esc(CODES[mode]) + "</pre>"
            : "<p class='cr-cg-msg'>Step " + (cur + 1) + " of 4 — choose the value for <b>" + bNow.col + "</b>:</p>" +
              "<div class='cr-cg-opts'>" + bNow.opts.map(function (o) { return "<button type='button' class='cr-cg-btn' data-v='" + o + "'>" + o + "</button>"; }).join("") + "</div><p class='cr-cg-err' id='tfErr'></p>") +
        "</div>";

      each(stage.querySelectorAll("[data-v]"), function (bt) {
        bt.addEventListener("click", function () {
          if (+bt.dataset.v === bNow.ans) { cur++; paint(); }
          else { bt.classList.add("bad"); var e = stage.querySelector("#tfErr"); if (e) e.textContent = "Check the addition or division and try again!"; }
        });
      });
      each(stage.querySelectorAll("[data-m]"), function (bt) {
        bt.addEventListener("click", function () { mode = bt.dataset.m; paint(); });
      });
    }
    paint();
    add(w, head, stage);
    return w;
  };
  /* ------------------------------------------------------------------ algorithms & flowcharts (4.3)
     Four interactive blocks built for Lecture 4.3:
       tea        interactive "making tea" warm-up algorithm studio with animated kettle, boiling loop & sugar decision
       symbols    living ISO 5807 flowchart symbol gallery with per-shape micro-animations & built-in Flash Quiz mode
       flowsim    animated SVG flowchart simulator with flowing arrows & natural voice stepper:
                    mode "structures": Sequence, Selection (instant live Mark slider), Iteration (swinging SVG bell)
                    mode "portal":     Student portal login flowchart synced 1-to-1 with a live Student Portal UI mockup
       pseudolab  13-step pseudocode tracer with editable / random 5 marks, live 5-bar chart + average line & voice
     Every block follows --t-* theme tokens, respects prefers-reduced-motion, avoids accidental text selection on
     tapped controls, and supplies natural spoken English to stepper() so keywords like TO are never spelled out. */

  /* ---- 0. Warm-up: Interactive "Making tea" algorithm studio (Slide 2) */
  B.tea = function () {
    var STEPS = [
      { id: "c", lbl: "c) Fill the kettle with water.", kind: "seq", tag: "Sequence" },
      { id: "e", lbl: "e) Switch on the kettle.", kind: "seq", tag: "Sequence" },
      { id: "b", lbl: "b) Is the water boiling? If not, wait.", kind: "loop", tag: "Loop" },
      { id: "f", lbl: "f) Put a tea bag in the cup.", kind: "seq", tag: "Sequence" },
      { id: "a", lbl: "a) Pour the water into the cup.", kind: "seq", tag: "Sequence" },
      { id: "d", lbl: "d) Do you want sugar? If yes, add it.", kind: "dec", tag: "Decision" }
    ];
    /* display cards in Slide 2's exact scrambled order a..f */
    var SCRAMBLED = ["a", "b", "c", "d", "e", "f"].map(function (id) {
      return STEPS.filter(function (s) { return s.id === id; })[0];
    });
    var MODEL = ["c", "e", "b", "f", "a", "d"];

    var w = h("div", "tea-lab rv"), top = h("div", "tea-top"), grid = h("div", "tea-grid");
    var stageWrap = h("div", "tea-stage"), right = h("div", "tea-right");
    var tray = h("div", "tea-tray"), slots = h("ol", "tea-slots"), msg = h("p", "tea-msg");
    w.setAttribute("role", "group"); w.setAttribute("aria-label", "Interactive tea-making algorithm");
    msg.setAttribute("aria-live", "polite");

    var sugarYes = true, chosen = [], runTimer = null, running = false;

    /* top bar: sugar decision toggle + action buttons */
    var decWrap = h("div", "tea-dec-tog");
    decWrap.appendChild(h("span", "tea-dec-lbl", "Decision (step d) — Sugar?"));
    var bYes = button("fc-pchip", "Yes, add sugar"), bNo = button("fc-pchip", "No sugar");
    bYes.setAttribute("aria-pressed", "true"); bNo.setAttribute("aria-pressed", "false");
    var bRun = button("btn sm", "▶ Watch it run"), bReset = button("btn sm ghost", "Reset");
    var acts = h("div", "tea-acts");
    add(decWrap, bYes, bNo);
    add(acts, bRun, bReset);
    add(top, decWrap, acts);

    /* animated SVG kitchen stage */
    var svgBox = h("div", "tea-svg-wrap");
    svgBox.innerHTML =
      "<svg class='tea-svg' viewBox='0 0 280 198' aria-hidden='true'>" +
        "<rect class='t-table' x='12' y='162' width='256' height='12' rx='6'/>" +
        /* kettle group */
        "<g class='t-kettle'>" +
          "<path class='t-khandle' d='M42 96 C22 96 22 142 42 142' fill='none'/>" +
          "<path class='t-kspout' d='M110 96 L128 84 L118 112 Z'/>" +
          "<clipPath id='tea-kclip'><rect x='44' y='84' width='68' height='74' rx='12'/></clipPath>" +
          "<rect class='t-kbody' x='44' y='84' width='68' height='74' rx='12'/>" +
          "<rect class='t-kwater' clip-path='url(#tea-kclip)' x='44' y='158' width='68' height='0'/>" +
          "<g class='t-bubbles' clip-path='url(#tea-kclip)'>" +
            "<circle cx='62' cy='144' r='3.5'/><circle cx='78' cy='148' r='4.2'/><circle cx='94' cy='143' r='3'/>" +
          "</g>" +
          "<rect class='t-kbase' x='40' y='154' width='76' height='8' rx='4'/>" +
          "<rect class='t-kcoil' x='52' y='155' width='52' height='4' rx='2'/>" +
          "<rect class='t-klid' x='50' y='78' width='56' height='8' rx='4'/>" +
          "<circle class='t-kled' cx='98' cy='144' r='4'/>" +
        "</g>" +
        /* pouring stream from spout to cup */
        "<path class='t-pour' d='M126 86 Q162 82 184 128'/>" +
        /* teacup group */
        "<g class='t-cup'>" +
          "<path class='t-chandle' d='M222 118 C240 118 240 148 222 148' fill='none'/>" +
          "<clipPath id='tea-cclip'><path d='M162 110 H222 L216 156 Q214 162 206 162 H178 Q170 162 168 156 Z'/></clipPath>" +
          "<path class='t-cbody' d='M162 110 H222 L216 156 Q214 162 206 162 H178 Q170 162 168 156 Z'/>" +
          "<rect class='t-ctea' clip-path='url(#tea-cclip)' x='160' y='162' width='66' height='0'/>" +
          "<g class='t-bag'>" +
            "<line x1='196' y1='110' x2='196' y2='132'/>" +
            "<rect x='186' y='130' width='20' height='22' rx='4'/>" +
            "<rect class='t-tag' x='224' y='110' width='12' height='12' rx='2'/>" +
          "</g>" +
          "<rect class='t-sugar' x='186' y='66' width='12' height='12' rx='2'/>" +
          "<g class='t-steam'>" +
            "<path d='M178 102 Q173 92 178 82 Q183 72 178 64'/>" +
            "<path d='M192 100 Q187 88 192 78 Q197 68 192 58'/>" +
            "<path d='M206 102 Q201 92 206 82 Q211 72 206 64'/>" +
          "</g>" +
        "</g>" +
      "</svg>";
    var badge = h("div", "tea-badge", "Tap the 6 steps in order — or press <b>Watch it run</b>.");
    add(stageWrap, svgBox, badge);

    function setVisual(state) {
      svgBox.className = "tea-svg-wrap" + (state.filled ? " s-fill" : "") + (state.on ? " s-on" : "") +
        (state.boil ? " s-boil" : "") + (state.bag ? " s-bag" : "") + (state.pour ? " s-pour" : "") +
        (state.sugar ? " s-sugar" : "");
    }

    function stopRun() {
      if (runTimer) { clearTimeout(runTimer); runTimer = null; }
      running = false;
      bRun.textContent = "▶ Watch it run";
    }

    var stepBtns = {};
    function renderSlots() {
      slots.innerHTML = "";
      for (var i = 0; i < 6; i++) {
        var id = chosen[i];
        var st = id ? STEPS.filter(function (x) { return x.id === id; })[0] : null;
        var li = h("li", "tea-slot" + (st ? " filled k-" + st.kind : ""));
        li.innerHTML = "<span class='tea-sn'>" + (i + 1) + "</span>" +
          (st ? "<span class='tea-st'>" + esc(st.lbl) + "</span><em class='tea-tag k-" + st.kind + "'>" + esc(st.tag) + "</em>"
              : "<span class='tea-ph'>Tap step " + (i + 1) + "…</span>");
        add(slots, li);
      }
      SCRAMBLED.forEach(function (st) {
        var used = chosen.indexOf(st.id) !== -1;
        stepBtns[st.id].disabled = used;
        stepBtns[st.id].classList.toggle("used", used);
        if (used) stepBtns[st.id].classList.remove("nope");
      });
    }

    function canPick(id) {
      var has = function (k) { return chosen.indexOf(k) !== -1; };
      if (id === "c") return true;
      if (id === "f") return true; /* tea bag can go in cup at any point before pouring */
      if (id === "e") return has("c") ? true : "Fill the kettle with water first (c) before switching it on!";
      if (id === "b") return has("e") ? true : "Switch on the kettle (e) before checking if the water is boiling!";
      if (id === "a") {
        if (!has("b")) return "Wait until the water is boiling (b) before pouring!";
        if (!has("f")) return "Put the tea bag in the cup (f) before pouring the water!";
        return true;
      }
      if (id === "d") return has("a") ? true : "Pour the hot water into the cup (a) before asking about sugar!";
      return true;
    }

    function syncVisualFromChosen() {
      var has = function (k) { return chosen.indexOf(k) !== -1; };
      setVisual({
        filled: has("c"), on: has("e"), boil: has("b"), bag: has("f"),
        pour: has("a"), sugar: has("d") && sugarYes
      });
    }

    function pickStep(id) {
      stopRun();
      var ok = canPick(id);
      if (ok !== true) {
        var btn = stepBtns[id];
        btn.classList.remove("nope"); void btn.offsetWidth; btn.classList.add("nope");
        msg.className = "tea-msg warn";
        msg.innerHTML = "<b>Not yet:</b> " + esc(ok);
        return;
      }
      chosen.push(id);
      renderSlots();
      syncVisualFromChosen();
      var st = STEPS.filter(function (x) { return x.id === id; })[0];
      if (chosen.length === 6) {
        msg.className = "tea-msg ok";
        msg.innerHTML = "<b>Tea is ready!</b> Step <b>b</b> is the <b>repeated loop</b> (check &amp; wait until boiling), and step <b>d</b> is the <b>decision</b> (<i>If yes, add sugar</i>).";
        badge.innerHTML = ico("cup") + " " + (sugarYes ? "Cup of tea ready — <b>with sugar</b>!" : "Cup of tea ready — <b>no sugar</b>!");
      } else {
        msg.className = "tea-msg";
        msg.innerHTML = "Added <b>" + esc(st.lbl) + "</b>";
        badge.innerHTML = st.kind === "loop" ? ico("repeat") + " <b>Loop:</b> checking if water is boiling…" :
          st.kind === "dec" ? ico("split") + " <b>Decision:</b> sugar " + (sugarYes ? "Yes → add cube" : "No → skip") :
          "✓ " + esc(st.lbl);
      }
    }

    function runAnimation() {
      if (running) { stopRun(); return; }
      running = true;
      bRun.textContent = "❚❚ Stop";
      chosen = [];
      renderSlots();
      setVisual({});
      var frames = [
        { id: "c", st: { filled: true }, badge: "1 · <b>Sequence:</b> Fill the kettle with water." },
        { id: "e", st: { filled: true, on: true }, badge: "2 · <b>Sequence:</b> Switch on the kettle." },
        { id: "b", st: { filled: true, on: true, boil: true }, badge: "3 · " + ico("repeat") + " <b>Loop (pass 1):</b> Is the water boiling? <b>No → wait…</b>", hold: true },
        { id: "b", st: { filled: true, on: true, boil: true }, badge: "3 · " + ico("repeat") + " <b>Loop (pass 2):</b> Is the water boiling? <b>Yes!</b> Exit loop." },
        { id: "f", st: { filled: true, on: true, boil: true, bag: true }, badge: "4 · <b>Sequence:</b> Put a tea bag in the cup." },
        { id: "a", st: { filled: true, on: true, boil: true, bag: true, pour: true }, badge: "5 · <b>Sequence:</b> Pour the boiling water into the cup." },
        { id: "d", st: { filled: true, on: true, boil: true, bag: true, pour: true, sugar: sugarYes }, badge: sugarYes ? "6 · " + ico("split") + " <b>Decision:</b> Sugar? <b>Yes → add sugar!</b> " + ico("cup") : "6 · " + ico("split") + " <b>Decision:</b> Sugar? <b>No → enjoy plain tea!</b> " + ico("cup") }
      ];
      var i = 0;
      function next() {
        if (!running || i >= frames.length) {
          running = false; bRun.textContent = "▶ Watch it run";
          msg.className = "tea-msg ok";
          msg.innerHTML = "<b>Model order complete:</b> <b>b</b> is the <b>repeated loop</b> and <b>d</b> is the <b>decision</b>. Toggle <i>Sugar</i> above and watch again!";
          return;
        }
        var fr = frames[i++];
        if (!fr.hold && chosen.indexOf(fr.id) === -1) chosen.push(fr.id);
        renderSlots();
        setVisual(fr.st);
        badge.innerHTML = fr.badge;
        runTimer = setTimeout(next, reduce ? 120 : 1250);
      }
      next();
    }

    SCRAMBLED.forEach(function (st) {
      var bt = button("tea-chip", esc(st.lbl));
      bt.addEventListener("click", function () { pickStep(st.id); });
      stepBtns[st.id] = bt;
      add(tray, bt);
    });
    bYes.addEventListener("click", function () {
      sugarYes = true; bYes.setAttribute("aria-pressed", "true"); bNo.setAttribute("aria-pressed", "false");
      if (chosen.indexOf("d") !== -1) { syncVisualFromChosen(); badge.innerHTML = ico("cup") + " Decision changed: <b>Yes → add sugar!</b>"; }
    });
    bNo.addEventListener("click", function () {
      sugarYes = false; bYes.setAttribute("aria-pressed", "false"); bNo.setAttribute("aria-pressed", "true");
      if (chosen.indexOf("d") !== -1) { syncVisualFromChosen(); badge.innerHTML = ico("cup") + " Decision changed: <b>No → skip sugar!</b>"; }
    });
    bRun.addEventListener("click", runAnimation);
    bReset.addEventListener("click", function () {
      stopRun(); chosen = []; renderSlots(); setVisual({});
      msg.className = "tea-msg"; msg.innerHTML = "";
      badge.innerHTML = "Tap the 6 steps in order — or press <b>Watch it run</b>.";
    });

    add(right, h("div", "tea-sub", "Scrambled steps (tap in order):"), tray, h("div", "tea-sub", "Your tea algorithm:"), slots);
    add(grid, stageWrap, right);
    add(w, top, grid, msg);
    renderSlots();
    return w;
  };

  /* ---- 1. Living Standard Flowchart Symbols Studio (Slide 5) */
  var SYM_SVG = {
    terminator: "<rect class='fs-sh fs-anim-pulse' x='12' y='16' width='96' height='36' rx='18'/>",
    process: "<rect class='fs-sh' x='12' y='14' width='96' height='40' rx='2'/><rect class='fs-bar' x='22' y='30' width='76' height='8' rx='4'/>",
    decision: "<polygon class='fs-sh' points='60,8 108,34 60,60 12,34'/><line class='fs-tick fs-ty' x1='108' y1='34' x2='117' y2='34'/><line class='fs-tick fs-tn' x1='60' y1='60' x2='60' y2='67'/>",
    io: "<polygon class='fs-sh' points='24,14 110,14 96,54 10,54'/><rect class='fs-pkt' x='32' y='30' width='22' height='8' rx='4'/>",
    flowline: "<line class='fs-sh fs-ln' x1='14' y1='34' x2='98' y2='34'/><polyline class='fs-sh fs-ln' points='86,23 100,34 86,45'/><circle class='fs-dot' cx='26' cy='34' r='4'/>",
    predefined: "<rect class='fs-sh' x='12' y='14' width='96' height='40' rx='2'/><line class='fs-sh' x1='24' y1='14' x2='24' y2='54'/><line class='fs-sh' x1='96' y1='14' x2='96' y2='54'/><rect class='fs-sub' x='34' y='26' width='52' height='16' rx='3'/>",
    connector: "<circle class='fs-sh' cx='60' cy='34' r='20'/><circle class='fs-ring' cx='60' cy='34' r='12'/><circle class='fs-fill' cx='60' cy='34' r='4'/>",
    document: "<path class='fs-sh' d='M14 14 H106 V49 Q83 39 60 49 T14 49 Z'/><line class='fs-docl' x1='26' y1='24' x2='86' y2='24'/><line class='fs-docl d2' x1='26' y1='33' x2='72' y2='33'/>"
  };

  B.symbols = function (b) {
    var items = b.items || [];
    var w = h("div", "fc-sym rv"), bar = h("div", "fc-sbar"), grid = h("div", "fc-sgrid"), spot = h("div", "fc-spot");
    w.setAttribute("role", "group"); w.setAttribute("aria-label", "Standard flowchart symbols");
    spot.setAttribute("aria-live", "polite");
    var bExp = button("fc-tab", "Explore symbols"), bQuiz = button("fc-tab", ico("bolt") + " Flash quiz (0 / " + items.length + ")");
    bExp.setAttribute("aria-pressed", "true"); bQuiz.setAttribute("aria-pressed", "false");
    add(bar, bExp, bQuiz);

    var btns = [], quizOn = false, order = [], qPos = 0, score = 0, streak = 0, locked = false;

    function pick(idx) {
      var it = items[idx]; if (!it) return;
      btns.forEach(function (bt, j) {
        bt.classList.remove("q-ok", "q-bad", "q-revealed");
        bt.classList.toggle("on", j === idx);
        bt.setAttribute("aria-pressed", String(j === idx));
      });
      spot.innerHTML =
        "<div class='fc-spot-art on'><svg viewBox='0 0 120 68' aria-hidden='true'>" + (SYM_SVG[it.icon] || SYM_SVG.process) + "</svg></div>" +
        "<div class='fc-spot-body'>" +
          "<div class='fc-spot-top'><h5>" + esc(it.name) + "</h5>" + (it.shape ? "<span class='fc-shape-pill'>" + esc(it.shape) + "</span>" : "") + "</div>" +
          "<p class='fc-spot-def'>" + notes(it.def || "") + "</p>" +
          (it.ex ? "<p class='fc-spot-ex'><small>Example</small> " + notes(it.ex) + "</p>" : "") +
        "</div>";
      spot.classList.remove("fc-pop"); void spot.offsetWidth; spot.classList.add("fc-pop");
    }

    function showQuestion() {
      locked = false;
      bQuiz.innerHTML = ico("bolt") + " Flash quiz (" + score + " / " + items.length + ")";
      btns.forEach(function (bt) { bt.classList.remove("on", "q-bad"); bt.setAttribute("aria-pressed", "false"); });
      if (qPos >= order.length) {
        spot.innerHTML =
          "<div class='fc-spot-art on'><svg viewBox='0 0 120 68' aria-hidden='true'><circle class='fs-sh fs-anim-pulse' cx='60' cy='34' r='22'/><path class='fs-sh fs-ln' d='M50 34l7 7 14-15'/></svg></div>" +
          "<div class='fc-spot-body'>" +
            "<div class='fc-spot-top'><h5>All " + items.length + " symbols matched!</h5><span class='fc-shape-pill'>" + score + " / " + items.length + "</span></div>" +
            "<p class='fc-spot-def'>You recognized every ISO 5807 symbol by shape alone. Switch back to <b>Explore symbols</b> or play another shuffled round.</p>" +
            "<p class='fc-spot-ex'><button class='btn sm' type='button' id='fcAgain'>Play again</button></p>" +
          "</div>";
        var ag = spot.querySelector("#fcAgain");
        if (ag) ag.addEventListener("click", startQuiz);
        if (window.ForlabCelebrate) window.ForlabCelebrate();
        if (window.ForlabXP) window.ForlabXP.earn("sym-all:" + XC, 35, "All symbols mastered!");
        return;
      }
      var it = items[order[qPos]];
      spot.innerHTML =
        "<div class='fc-spot-art fc-mystery' aria-hidden='true'><span>?</span></div>" +
        "<div class='fc-spot-body'>" +
          "<div class='fc-spot-top'><h5>Which shape does this job?</h5><span class='fc-shape-pill'>" + (qPos + 1) + " of " + items.length + "</span>" +
            (streak >= 2 ? "<span class='fc-streak-pill'>" + ico("flame") + " " + streak + " streak</span>" : "") + "</div>" +
          "<p class='fc-spot-def'>" + notes(it.def || "") + "</p>" +
          (it.ex ? "<p class='fc-spot-ex'><small>Example</small> " + notes(it.ex) + "</p>" : "") +
          "<p class='fc-spot-ex' id='fcQHint'><button type='button' class='fc-hint-btn' id='fcHintBtn'>Need a hint?</button></p>" +
        "</div>";
      var hb = spot.querySelector("#fcHintBtn");
      if (hb) hb.addEventListener("click", function () {
        var hEl = spot.querySelector("#fcQHint");
        if (hEl) hEl.innerHTML = "<small>Hint</small> Symbol name: <b>" + esc(it.name) + "</b>";
      });
      spot.classList.remove("fc-pop"); void spot.offsetWidth; spot.classList.add("fc-pop");
    }

    function startQuiz() {
      quizOn = true; score = 0; qPos = 0; streak = 0; locked = false;
      order = items.map(function (_, i) { return i; }).sort(function () { return Math.random() - .5; });
      bExp.setAttribute("aria-pressed", "false"); bQuiz.setAttribute("aria-pressed", "true");
      grid.classList.add("quiz-mode");
      btns.forEach(function (bt) { bt.classList.remove("q-ok", "q-bad", "q-revealed", "on"); });
      showQuestion();
    }

    function stopQuiz() {
      quizOn = false; locked = false;
      bExp.setAttribute("aria-pressed", "true"); bQuiz.setAttribute("aria-pressed", "false");
      bQuiz.innerHTML = ico("bolt") + " Flash quiz (0 / " + items.length + ")";
      grid.classList.remove("quiz-mode");
      if (items.length) pick(0);
    }

    bExp.addEventListener("click", stopQuiz);
    bQuiz.addEventListener("click", startQuiz);

    items.forEach(function (it, i) {
      var btn = button("fc-stile", "<svg viewBox='0 0 120 68' aria-hidden='true'>" + (SYM_SVG[it.icon] || SYM_SVG.process) + "</svg><b>" + esc(it.name) + "</b>" + (it.short ? "<span>" + esc(it.short) + "</span>" : ""));
      btn.style.setProperty("--i", i);
      btn.setAttribute("aria-pressed", "false");
      btn.setAttribute("aria-label", it.name);
      btn.addEventListener("click", function () {
        if (!quizOn) { pick(i); return; }
        if (locked || qPos >= order.length || btn.classList.contains("q-ok")) return;
        if (i === order[qPos]) {
          locked = true;
          score++; streak++;
          btn.classList.add("q-ok", "q-revealed");
          bQuiz.innerHTML = ico("bolt") + " Flash quiz (" + score + " / " + items.length + ")";
          if (window.ForlabXP) window.ForlabXP.earn("sym:" + XC + ":" + (it.icon || i), 10, "Symbol matched");
          /* briefly reveal the matched symbol animation and shape name before moving on */
          spot.innerHTML =
            "<div class='fc-spot-art on'><svg viewBox='0 0 120 68' aria-hidden='true'>" + (SYM_SVG[it.icon] || SYM_SVG.process) + "</svg></div>" +
            "<div class='fc-spot-body'>" +
              "<div class='fc-spot-top'><h5>✓ " + esc(it.name) + "</h5>" + (it.shape ? "<span class='fc-shape-pill'>" + esc(it.shape) + "</span>" : "") + "</div>" +
              "<p class='fc-spot-def'>" + notes(it.def || "") + "</p>" +
            "</div>";
          qPos++;
          setTimeout(showQuestion, reduce ? 120 : 760);
        } else {
          streak = 0;
          btn.classList.remove("q-bad"); void btn.offsetWidth; btn.classList.add("q-bad");
          var hint = spot.querySelector("#fcQHint");
          if (hint) hint.innerHTML = "<small>Not quite</small> Look closely at the job above and pick a different shape, or <button type='button' class='fc-hint-btn' id='fcHintBtn2'>reveal symbol name</button>.";
          var hb2 = spot.querySelector("#fcHintBtn2");
          if (hb2) hb2.addEventListener("click", function () {
            var cur = items[order[qPos]];
            if (hint && cur) hint.innerHTML = "<small>Hint</small> Symbol name: <b>" + esc(cur.name) + "</b>";
          });
        }
      });
      btns.push(btn); add(grid, btn);
    });
    add(w, bar, grid, spot);
    if (b.note) add(w, h("p", "fc-foot", notes(b.note)));
    if (items.length) pick(0);
    return w;
  };

  /* ---- 2. Interactive Flowchart Simulator: Control Structures (Slide 6) & Login Portal (Slide 7) */
  function fcNode(id, shape, x, y, w, hh, lines, extraCls) {
    var cx = x + w / 2, cy = y + hh / 2, sh = "";
    if (shape === "term") sh = "<rect class='fn-bg' x='" + x + "' y='" + y + "' width='" + w + "' height='" + hh + "' rx='" + (hh / 2) + "'/>";
    else if (shape === "dec") sh = "<polygon class='fn-bg' points='" + cx + "," + y + " " + (x + w) + "," + cy + " " + cx + "," + (y + hh) + " " + x + "," + cy + "'/>";
    else if (shape === "io") sh = "<polygon class='fn-bg' points='" + (x + 14) + "," + y + " " + (x + w) + "," + y + " " + (x + w - 14) + "," + (y + hh) + " " + x + "," + (y + hh) + "'/>";
    else sh = "<rect class='fn-bg' x='" + x + "' y='" + y + "' width='" + w + "' height='" + hh + "' rx='2'/>";
    var ls = Array.isArray(lines) ? lines : [lines];
    var dy0 = ls.length === 1 ? 4 : -4;
    var txt = ls.map(function (t, i) {
      return "<text class='fn-t' x='" + cx + "' y='" + (cy + dy0 + i * 14) + "' text-anchor='middle'>" + esc(t) + "</text>";
    }).join("");
    return "<g class='fn fn-" + shape + (extraCls ? " " + extraCls : "") + "' data-node='" + id + "'>" + sh + txt + "</g>";
  }
  function fcEdge(id, d, label, lx, ly, tone) {
    return "<g class='fe" + (tone ? " fe-" + tone : "") + "' data-edge='" + id + "'>" +
      "<path class='fe-p' d='" + d + "' marker-end='url(#fc-arr)'/>" +
      "<path class='fe-flow' d='" + d + "'/>" +
      (label ? "<text class='fe-lbl' x='" + lx + "' y='" + ly + "' text-anchor='middle'>" + esc(label) + "</text>" : "") +
      "</g>";
  }
  var FC_DEFS = "<defs>" +
    "<marker id='fc-arr' viewBox='0 0 10 10' refX='8.5' refY='5' markerWidth='6' markerHeight='6' orient='auto-start-reverse'><path d='M1 1.5 L8.5 5 L1 8.5 Z' fill='currentColor'/></marker>" +
    "</defs>";

  var BELL_SVG = "<svg class='fc-bell' viewBox='0 0 24 24' aria-hidden='true'>" +
    "<path class='b-wave' d='M4 8 C2.5 10 2.5 13 4 15 M20 8 C21.5 10 21.5 13 20 15'/>" +
    "<g class='b-body'><path d='M12 3a6 6 0 0 0-6 6v4l-1.5 2.5h15L18 13V9a6 6 0 0 0-6-6Z'/><path d='M10 18a2 2 0 0 0 4 0'/></g></svg>";

  function buildStructures(w) {
    var tabs = h("div", "fc-tabs"), ctrl = h("div", "fc-extra"), stage = h("div", "fc-stage"), say = h("p", "fc-say"), ctl = h("div", "fc-ctl");
    say.setAttribute("aria-live", "polite");
    var mode = "seq", mark = 72, player = null;
    var TAB_LIST = [["seq", "1 · Sequence"], ["sel", "2 · Selection (decision)"], ["iter", "3 · Iteration (loop)"]];
    var tabBtns = {};

    function plan() {
      if (mode === "seq") {
        var svg = "<svg class='fc-svg' viewBox='0 0 360 286' aria-hidden='true'>" + FC_DEFS +
          fcEdge("e1", "M180 42 V64") + fcEdge("e2", "M180 100 V122") + fcEdge("e3", "M180 158 V180") + fcEdge("e4", "M180 216 V238") +
          fcNode("s0", "term", 120, 8, 120, 34, "Start") +
          fcNode("s1", "proc", 90, 64, 180, 36, "Open the app") +
          fcNode("s2", "proc", 90, 122, 180, 36, "Enter your password") +
          fcNode("s3", "proc", 90, 180, 180, 36, "Select Log in") +
          fcNode("s4", "term", 120, 238, 120, 34, "End") +
          "</svg>";
        return {
          svg: svg,
          watch: function (i) { return "<span class='fc-pill'>Structure: <b>Sequence</b></span><span class='fc-pill'>Step <b>" + (i + 1) + " of 5</b></span>"; },
          steps: [
            { node: "s0", edges: [], text: "<b>Start:</b> in a sequence, the steps run in order, one after another.", say: "Start. In a sequence, the steps run in order, one after another." },
            { node: "s1", edges: ["e1"], text: "<b>First</b>, open the app.", say: "First, open the app." },
            { node: "s2", edges: ["e1", "e2"], text: "<b>Then</b>, enter your password.", say: "Then, enter your password." },
            { node: "s3", edges: ["e1", "e2", "e3"], text: "<b>Next</b>, select Log in.", say: "Next, select Log in." },
            { node: "s4", edges: ["e1", "e2", "e3", "e4"], text: "<b>Finally</b>, the sequence ends. Every step ran once, in order.", say: "Finally, the sequence ends. Every step ran once, in order." }
          ]
        };
      }
      if (mode === "sel") {
        var pass = mark >= 50;
        var svg = "<svg class='fc-svg' viewBox='0 0 420 248' aria-hidden='true'>" + FC_DEFS +
          fcEdge("ey", "M138 56 H86 V110", "Yes", 104, 48, "yes") +
          fcEdge("en", "M282 56 H334 V110", "No", 316, 48, "no") +
          fcEdge("ey2", "M86 150 V214 H156", "", 0, 0, "yes") +
          fcEdge("en2", "M334 150 V214 H264", "", 0, 0, "no") +
          fcNode("d1", "dec", 138, 16, 144, 80, "Mark ≥ 50?") +
          fcNode("oy", "io", 20, 110, 132, 40, 'Output "Pass"', "fn-yes") +
          fcNode("on", "io", 268, 110, 132, 40, 'Output "Fail"', "fn-no") +
          fcNode("end", "term", 156, 196, 108, 36, "End") +
          "</svg>";
        return {
          svg: svg,
          watch: function (i) {
            var out = i >= 1 ? (pass ? '"Pass"' : '"Fail"') : "—";
            return "<span class='fc-pill'>Mark = <b>" + mark + "</b></span><span class='fc-pill " + (pass ? "ok" : "bad") + "'>Mark ≥ 50? <b>" + (pass ? "Yes" : "No") + "</b></span><span class='fc-pill" + (i >= 1 ? (pass ? " ok" : " bad") : "") + "'>Output: <b>" + out + "</b></span>";
          },
          steps: [
            { node: "d1", edges: [], text: "Test the condition: is <b>" + mark + " ≥ 50</b>? A decision chooses a path depending on a condition.", say: "Test the condition: is " + mark + " fifty or more? A decision chooses a path depending on a condition." },
            { node: pass ? "oy" : "on", edges: [pass ? "ey" : "en"], text: pass ? "<b>Yes</b> (" + mark + " is 50 or more): <b>\"Pass\"</b> is displayed." : "<b>No</b> (" + mark + " is less than 50): otherwise, <b>\"Fail\"</b> is displayed.", say: pass ? "Yes, " + mark + " is fifty or more, so Pass is displayed." : "No, " + mark + " is less than fifty. Otherwise, Fail is displayed." },
            { node: "end", edges: [pass ? "ey" : "en", pass ? "ey2" : "en2"], text: "If the mark is 50 or more, \"Pass\" is displayed; otherwise, \"Fail\" is displayed.", say: "If the mark is fifty or more, Pass is displayed; otherwise, Fail is displayed." }
          ]
        };
      }
      /* Iteration (loop): count <- 1, while count <= 3 ring the bell */
      var svg = "<svg class='fc-svg' viewBox='0 0 430 278' aria-hidden='true'>" + FC_DEFS +
        fcEdge("e0", "M186 42 V64") +
        fcEdge("ey", "M186 138 V162", "Yes", 204, 154, "yes") +
        fcEdge("e2", "M186 200 V222") +
        fcEdge("eloop", "M110 241 H42 V101 H116", "", 0, 0, "loop") +
        fcEdge("eno", "M256 101 H354 V196", "No", 312, 92, "no") +
        fcNode("init", "proc", 126, 8, 120, 34, "count ← 1") +
        fcNode("cond", "dec", 116, 64, 140, 74, "count ≤ 3?") +
        fcNode("ring", "proc", 114, 162, 144, 38, "Ring the bell") +
        fcNode("inc", "proc", 110, 222, 152, 38, "count ← count + 1") +
        fcNode("end", "term", 306, 196, 96, 36, "End") +
        "</svg>";
      return {
        svg: svg,
        watch: function (i) {
          var vals = [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4];
          var rings = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3];
          var ringing = (i === 2 || i === 5 || i === 8);
          var c = vals[i] || 1, r = rings[i] || 0;
          return "<span class='fc-pill'>count = <b>" + c + "</b></span>" +
            "<span class='fc-pill" + (r ? " ok" : "") + (ringing ? " ringing" : "") + "'>" + BELL_SVG + " Rings: <b>" + r + " / 3</b></span>";
        },
        steps: [
          { node: "init", edges: [], text: "First, <b>count</b> is set to <b>1</b>.", say: "First, count is set to 1." },
          { node: "cond", edges: ["e0"], text: "Check the condition: is <b>1 ≤ 3</b>? Yes, so enter the loop.", say: "Check the condition: is 1 three or less? Yes, so enter the loop." },
          { node: "ring", edges: ["e0", "ey"], text: "<b>Pass 1:</b> ring the bell (1st ring).", say: "Pass 1: ring the bell, first ring." },
          { node: "inc", edges: ["ey", "e2"], text: "<b>count</b> increases by 1: count becomes <b>2</b>.", say: "Count increases by 1, so count becomes 2." },
          { node: "cond", edges: ["eloop"], text: "Loop back and test again: is <b>2 ≤ 3</b>? Yes.", say: "Loop back and test again: is 2 three or less? Yes." },
          { node: "ring", edges: ["ey"], text: "<b>Pass 2:</b> ring the bell (2nd ring).", say: "Pass 2: ring the bell, second ring." },
          { node: "inc", edges: ["e2"], text: "<b>count</b> increases by 1: count becomes <b>3</b>.", say: "Count increases by 1, so count becomes 3." },
          { node: "cond", edges: ["eloop"], text: "Loop back and test again: is <b>3 ≤ 3</b>? Yes.", say: "Loop back and test again: is 3 three or less? Yes." },
          { node: "ring", edges: ["ey"], text: "<b>Pass 3:</b> ring the bell (3rd ring).", say: "Pass 3: ring the bell, third ring." },
          { node: "inc", edges: ["e2"], text: "<b>count</b> increases by 1: count becomes <b>4</b>.", say: "Count increases by 1, so count becomes 4." },
          { node: "cond", edges: ["eloop"], text: "Test again: is <b>4 ≤ 3</b>? <b>No</b>, so the loop ends.", say: "Test again: is 4 three or less? No, so the loop ends." },
          { node: "end", edges: ["eno"], text: "The bell rings while the count is 3 or less. The loop is <b>repeated</b> three times.", say: "The bell rings while the count is 3 or less. The loop is repeated three times." }
        ]
      };
    }

    var current = null, watchEl = null;
    function show(i) {
      var st = current.steps[i];
      if (watchEl) watchEl.innerHTML = current.watch(i);
      each(stage.querySelectorAll(".fn"), function (el) { el.classList.toggle("now", el.dataset.node === st.node); });
      each(stage.querySelectorAll(".fe"), function (el) { el.classList.toggle("now", st.edges.indexOf(el.dataset.edge) !== -1); });
      say.innerHTML = "<span class='fc-n'>" + (i + 1) + "</span><span>" + st.text + "</span>";
      if (st.say) say.dataset.say = st.say; else delete say.dataset.say;
    }
    function load(autoPlay, startStep) {
      current = plan();
      stage.innerHTML = "<div class='fc-watch'></div>" + current.svg;
      watchEl = stage.querySelector(".fc-watch");
      if (player) player.stop();
      ctl.innerHTML = "";
      player = stepper(current.steps.length, show, 2100, function (i) { return current.steps[i].say || current.steps[i].text; });
      add(ctl, player.rail, player.nav);
      player.go(startStep || 0);
      if (autoPlay && !reduce) player.play(true);
    }
    function drawExtra() {
      ctrl.innerHTML = "";
      if (mode !== "sel") { ctrl.hidden = true; return; }
      ctrl.hidden = false;
      var row = h("div", "fc-mark-row");
      var lbl = h("label", "fc-mark-lbl", "Try a mark: <b id='fcMarkVal'>" + mark + "</b>");
      var rng = document.createElement("input");
      rng.type = "range"; rng.min = "0"; rng.max = "100"; rng.value = String(mark);
      rng.setAttribute("aria-label", "Student mark from 0 to 100");
      var presets = h("div", "fc-presets");
      [35, 50, 72].forEach(function (v) {
        var b = button("fc-pchip", String(v));
        b.addEventListener("click", function () { mark = v; rng.value = String(v); lbl.querySelector("b").textContent = String(v); load(false, 1); });
        add(presets, b);
      });
      rng.addEventListener("input", function () { mark = +rng.value; lbl.querySelector("b").textContent = String(mark); load(false, 1); });
      add(row, lbl, rng, presets);
      add(ctrl, row);
    }
    function choose(m, autoPlay) {
      mode = m;
      TAB_LIST.forEach(function (x) { tabBtns[x[0]].setAttribute("aria-pressed", String(x[0] === m)); });
      drawExtra();
      load(autoPlay, 0);
    }
    TAB_LIST.forEach(function (x) {
      var bt = button("fc-tab", x[1]);
      bt.setAttribute("aria-pressed", "false");
      bt.addEventListener("click", function () { choose(x[0], false); });
      tabBtns[x[0]] = bt; add(tabs, bt);
    });
    add(w, tabs, ctrl, stage, say, ctl);
    choose("seq", false);
    w.dataset.inview = "play";
    w._play = function () { if (!reduce && player) player.play("auto"); };
  }

  function buildPortal(w) {
    var tabs = h("div", "fc-tabs"), stage = h("div", "fc-stage fc-stage-portal"), say = h("p", "fc-say"), ctl = h("div", "fc-ctl");
    say.setAttribute("aria-live", "polite");
    var SCENARIOS = [
      { id: "ok1", label: "Correct on 1st try" },
      { id: "ok2", label: "Wrong once, then correct" },
      { id: "lock", label: "3 wrong attempts (locked)" }
    ];
    var scen = "ok2", player = null, tabBtns = {};

    var PORTAL_SVG = "<svg class='fc-svg fc-svg-portal' viewBox='0 0 520 436' aria-hidden='true'>" + FC_DEFS +
      fcEdge("e-st", "M160 40 V58") +
      fcEdge("e-in", "M160 94 V114") +
      fcEdge("e-inc", "M160 156 V174") +
      fcEdge("e-pw", "M160 210 V228") +
      fcEdge("e-yes", "M160 304 V328", "Yes", 178, 320, "yes") +
      fcEdge("e-end1", "M160 370 V392", "", 0, 0, "yes") +
      fcEdge("e-no", "M242 266 H302", "No", 272, 256, "no") +
      fcEdge("e-loop", "M382 228 V135 H254", "No", 398, 184, "loop") +
      fcEdge("e-lock", "M382 304 V328", "Yes", 400, 320, "no") +
      fcEdge("e-end2", "M382 370 V392", "", 0, 0, "no") +
      fcNode("start", "term", 106, 6, 108, 34, "Start") +
      fcNode("init", "proc", 88, 58, 144, 36, "attempts ← 0") +
      fcNode("input", "io", 62, 114, 196, 42, ["Input username", "and password"]) +
      fcNode("inc", "proc", 72, 174, 176, 36, "attempts ← attempts + 1") +
      fcNode("checkpw", "dec", 78, 228, 164, 76, ["Password", "correct?"]) +
      fcNode("dash", "io", 72, 328, 176, 42, ["Open the", "dashboard"], "fn-yes") +
      fcNode("end1", "term", 106, 392, 108, 34, "End") +
      fcNode("check3", "dec", 302, 228, 160, 76, "attempts = 3?") +
      fcNode("locked", "io", 278, 328, 208, 42, ['Output "Account', 'locked for 15 minutes"'], "fn-no") +
      fcNode("end2", "term", 328, 392, 108, 34, "End") +
      "</svg>";

    function portalScreen(ui, att) {
      if (ui === "dash") {
        return "<div class='fp-scr fp-ok'><div class='fp-ico'>✓</div><b>Dashboard Opened</b><span>Welcome back, student01</span><div class='fp-cards'><i></i><i></i><i></i></div></div>";
      }
      if (ui === "lock") {
        return "<div class='fp-scr fp-bad'><div class='fp-ico'>" + ico("lock") + "</div><b>Account locked for 15 minutes</b><span>3 of 3 failed attempts</span><div class='fp-timer'>15:00</div></div>";
      }
      var dots = (ui === "typing" || ui === "check" || ui === "wrong") ? "••••••••" : "";
      var note = ui === "wrong" ? "<div class='fp-alert bad'>Wrong password — checking attempts (" + att + "/3)</div>" :
        ui === "retry" ? "<div class='fp-alert'>Try again (" + att + " of 3 attempts used)</div>" :
        ui === "check" ? "<div class='fp-alert info'>Checking password…</div>" :
        ui === "typing" ? "<div class='fp-alert info'>Entering username &amp; password…</div>" :
        "<div class='fp-alert'>Ready · attempts = " + att + "</div>";
      return "<div class='fp-form" + (ui === "wrong" ? " shake" : "") + "'>" +
        "<div class='fp-f'><small>Username</small><div>student01</div></div>" +
        "<div class='fp-f" + (ui === "typing" ? " typing" : "") + "'><small>Password</small><div>" + (dots || "<em>Enter password</em>") + "</div></div>" +
        note + "</div>";
    }

    function stepsFor(id) {
      var s = [
        { node: "start", edges: [], att: 0, ui: "idle", st: "Login page opened", tone: "", text: "The algorithm <b>starts</b> when the user opens the login page.", say: "The algorithm starts when the user opens the login page." },
        { node: "init", edges: ["e-st"], att: 0, ui: "idle", st: "Counter set to 0", tone: "", text: "The number of attempts <b>is set to 0</b>.", say: "The number of attempts is set to zero." }
      ];
      if (id === "ok1") {
        s.push(
          { node: "input", edges: ["e-in"], att: 0, ui: "typing", st: "Entering details", tone: "", text: "The user <b>enters</b> a username and password.", say: "The user enters a username and password." },
          { node: "inc", edges: ["e-inc"], att: 1, ui: "typing", st: "Attempt 1 of 3", tone: "", text: "The counter <b>increases by 1</b>: attempts becomes <b>1</b>.", say: "The counter increases by one, so attempts becomes one." },
          { node: "checkpw", edges: ["e-pw"], att: 1, ui: "check", st: "Checking password", tone: "", text: "Decision: is the <b>password correct</b>? Yes.", say: "Decision: is the password correct? Yes." },
          { node: "dash", edges: ["e-yes"], att: 1, ui: "dash", st: "Dashboard opened", tone: "ok", text: "<b>If</b> the password is correct, the dashboard <b>is opened</b>.", say: "If the password is correct, the dashboard is opened." },
          { node: "end1", edges: ["e-yes", "e-end1"], att: 1, ui: "dash", st: "Signed in", tone: "ok", text: "The algorithm reaches <b>End</b>.", say: "The algorithm reaches End." }
        );
      } else if (id === "ok2") {
        s.push(
          { node: "input", edges: ["e-in"], att: 0, ui: "typing", st: "Attempt 1: wrong password", tone: "", text: "The user <b>enters</b> a username and password (wrong password).", say: "The user enters a username and password, with a wrong password." },
          { node: "inc", edges: ["e-inc"], att: 1, ui: "typing", st: "Attempt 1 of 3", tone: "", text: "The counter <b>increases by 1</b>: attempts becomes <b>1</b>.", say: "The counter increases by one, so attempts becomes one." },
          { node: "checkpw", edges: ["e-pw"], att: 1, ui: "wrong", st: "Password wrong", tone: "bad", text: "Is the password correct? <b>No</b>.", say: "Is the password correct? No." },
          { node: "check3", edges: ["e-no"], att: 1, ui: "wrong", st: "1 = 3? No", tone: "", text: "<b>If not</b>, the algorithm <b>checks</b> the number of attempts: is 1 = 3? No.", say: "If not, the algorithm checks the number of attempts: does attempts equal three? No." },
          { node: "input", edges: ["e-loop"], att: 1, ui: "retry", st: "Repeating input", tone: "", text: "Input <b>is repeated</b>: the user enters the password again (correct this time).", say: "Input is repeated: the user enters the password again, and this time it is correct." },
          { node: "inc", edges: ["e-inc"], att: 2, ui: "typing", st: "Attempt 2 of 3", tone: "", text: "The counter <b>increases by 1</b>: attempts becomes <b>2</b>.", say: "The counter increases by one, so attempts becomes two." },
          { node: "checkpw", edges: ["e-pw"], att: 2, ui: "check", st: "Password correct!", tone: "ok", text: "Is the password correct? <b>Yes</b>.", say: "Is the password correct? Yes." },
          { node: "dash", edges: ["e-yes"], att: 2, ui: "dash", st: "Dashboard opened", tone: "ok", text: "<b>If</b> the password is correct, the dashboard <b>is opened</b>.", say: "If the password is correct, the dashboard is opened." },
          { node: "end1", edges: ["e-yes", "e-end1"], att: 2, ui: "dash", st: "Signed in", tone: "ok", text: "Input was repeated until the password was correct.", say: "Input was repeated until the password was correct." }
        );
      } else {
        s.push(
          { node: "input", edges: ["e-in"], att: 0, ui: "typing", st: "Attempt 1: wrong", tone: "", text: "The user <b>enters</b> a username and password (wrong).", say: "The user enters a username and password, which is wrong." },
          { node: "inc", edges: ["e-inc"], att: 1, ui: "typing", st: "Attempt 1 of 3", tone: "", text: "The counter <b>increases by 1</b>: attempts becomes <b>1</b>.", say: "The counter increases by one, so attempts becomes one." },
          { node: "checkpw", edges: ["e-pw"], att: 1, ui: "wrong", st: "Password wrong", tone: "bad", text: "Is the password correct? <b>No</b>.", say: "Is the password correct? No." },
          { node: "check3", edges: ["e-no"], att: 1, ui: "wrong", st: "1 = 3? No → loop", tone: "", text: "<b>If not</b>, the algorithm checks the number of attempts: 1 is not 3, so repeat.", say: "If not, the algorithm checks the number of attempts: one is not three, so repeat." },
          { node: "input", edges: ["e-loop"], att: 1, ui: "retry", st: "Attempt 2: wrong", tone: "", text: "Input <b>is repeated</b>: the user tries a second wrong password.", say: "Input is repeated: the user tries a second wrong password." },
          { node: "inc", edges: ["e-inc"], att: 2, ui: "typing", st: "Attempt 2 of 3", tone: "", text: "The counter <b>increases by 1</b>: attempts becomes <b>2</b>.", say: "The counter increases by one, so attempts becomes two." },
          { node: "check3", edges: ["e-pw", "e-no"], att: 2, ui: "wrong", st: "2 = 3? No → loop", tone: "", text: "Password wrong again. Is attempts = 3? No, so input is repeated.", say: "Password wrong again. Does attempts equal three? No, so input is repeated." },
          { node: "input", edges: ["e-loop"], att: 2, ui: "retry", st: "Attempt 3: wrong", tone: "", text: "Third try: the user enters a third wrong password.", say: "Third try: the user enters a third wrong password." },
          { node: "inc", edges: ["e-inc"], att: 3, ui: "typing", st: "Attempt 3 of 3", tone: "bad", text: "The counter <b>increases by 1</b>: attempts becomes <b>3</b>.", say: "The counter increases by one, so attempts becomes three." },
          { node: "check3", edges: ["e-pw", "e-no"], att: 3, ui: "wrong", st: "3 = 3? Yes!", tone: "bad", text: "Password wrong. Check attempts: is <b>attempts = 3</b>? <b>Yes</b>.", say: "Password wrong. Check attempts: does attempts equal three? Yes." },
          { node: "locked", edges: ["e-lock"], att: 3, ui: "lock", st: "Locked for 15 minutes", tone: "bad", text: "After three wrong attempts, the account <b>is locked for 15 minutes</b>.", say: "After three wrong attempts, the account is locked for fifteen minutes." },
          { node: "end2", edges: ["e-lock", "e-end2"], att: 3, ui: "lock", st: "Ended (locked)", tone: "bad", text: "Input is repeated until the password is correct <b>or</b> there have been three attempts.", say: "Input is repeated until the password is correct or there have been three attempts." }
        );
      }
      return s;
    }

    var current = [], watchEl = null, uiEl = null;
    function show(i) {
      var st = current[i];
      var pips = "";
      for (var p = 0; p < 3; p++) pips += "<i class='" + (p < st.att ? "on" : "") + "'></i>";
      watchEl.innerHTML = "<span class='fc-pill'>attempts = <b>" + st.att + "</b> <span class='fc-pips' aria-hidden='true'>" + pips + "</span></span>" +
        "<span class='fc-pill" + (st.tone ? " " + st.tone : "") + "'>" + esc(st.st) + "</span>";
      if (uiEl) uiEl.innerHTML = "<div class='fp-bar'><i></i><i></i><i></i><span>student-portal.edu/login</span></div>" + portalScreen(st.ui, st.att);
      each(stage.querySelectorAll(".fn"), function (el) { el.classList.toggle("now", el.dataset.node === st.node); });
      each(stage.querySelectorAll(".fe"), function (el) { el.classList.toggle("now", st.edges.indexOf(el.dataset.edge) !== -1); });
      say.innerHTML = "<span class='fc-n'>" + (i + 1) + "</span><span>" + st.text + "</span>";
      if (st.say) say.dataset.say = st.say; else delete say.dataset.say;
    }
    function choose(id, autoPlay) {
      scen = id;
      SCENARIOS.forEach(function (x) { tabBtns[x.id].setAttribute("aria-pressed", String(x.id === id)); });
      current = stepsFor(id);
      stage.innerHTML = "<div class='fc-watch'></div><div class='fc-portal-split'><div class='fc-portal-ui'></div>" + PORTAL_SVG + "</div>";
      watchEl = stage.querySelector(".fc-watch");
      uiEl = stage.querySelector(".fc-portal-ui");
      if (player) player.stop();
      ctl.innerHTML = "";
      player = stepper(current.length, show, 2200, function (i) { return current[i].say || current[i].text; });
      add(ctl, player.rail, player.nav);
      player.go(0);
      if (autoPlay && !reduce) player.play(true);
    }
    SCENARIOS.forEach(function (x) {
      var bt = button("fc-tab", x.label);
      bt.setAttribute("aria-pressed", "false");
      bt.addEventListener("click", function () { choose(x.id, true); });
      tabBtns[x.id] = bt; add(tabs, bt);
    });
    add(w, tabs, stage, say, ctl);
    choose("ok2", false);
    w.dataset.inview = "play";
    w._play = function () { if (!reduce && player) player.play("auto"); };
  }

  B.flowsim = function (b) {
    var w = h("div", "fc-sim rv");
    w.setAttribute("role", "group");
    w.setAttribute("aria-label", b.mode === "portal" ? "Login flowchart simulator" : "Control structures simulator");
    if (b.mode === "portal") buildPortal(w); else buildStructures(w);
    return w;
  };

  /* ---- 3. Interactive Pseudocode Execution Tracer (Slide 9) */
  var PS_LINES = [
    "<em class='ps-kw'>START</em>",
    "  <em class='ps-kw'>SET</em> <span class='ps-var'>total</span> <em class='ps-kw'>TO</em> 0",
    "  <em class='ps-kw'>SET</em> <span class='ps-var'>count</span> <em class='ps-kw'>TO</em> 0",
    "  <em class='ps-kw'>REPEAT</em>",
    "    <em class='ps-kw'>INPUT</em> <span class='ps-var'>mark</span>",
    "    <span class='ps-var'>total</span> <em class='ps-op'>←</em> <span class='ps-var'>total</span> + <span class='ps-var'>mark</span>",
    "    <span class='ps-var'>count</span> <em class='ps-op'>←</em> <span class='ps-var'>count</span> + 1",
    "  <em class='ps-kw'>UNTIL</em> <span class='ps-var'>count</span> = 5",
    "  <span class='ps-var'>average</span> <em class='ps-op'>←</em> <span class='ps-var'>total</span> / 5",
    "  <em class='ps-kw'>OUTPUT</em> <span class='ps-var'>average</span>",
    "<em class='ps-kw'>END</em>"
  ];

  B.pseudolab = function (b) {
    var presets = b.presets || [
      { label: "80, 90, 70, 85, 75", marks: [80, 90, 70, 85, 75] },
      { label: "60, 70, 80, 90, 100", marks: [60, 70, 80, 90, 100] },
      { label: "50, 55, 65, 70, 60", marks: [50, 55, 65, 70, 60] }
    ];
    var w = h("div", "ps-lab rv"), top = h("div", "ps-top"), grid = h("div", "ps-grid"), codeEl = h("div", "ps-code"), side = h("div", "ps-side");
    var say = h("p", "fc-say"), ctl = h("div", "fc-ctl");
    w.setAttribute("role", "group"); w.setAttribute("aria-label", "Pseudocode execution tracer");
    say.setAttribute("aria-live", "polite");

    var pBtns = [], player = null, steps = [], curMarks = presets[0].marks.slice(), predictOn = false, predBox = h("div", "ps-pred");
    predBox.hidden = true;
    function buildSteps(marks) {
      var list = [
        { lines: [0], mark: "—", total: "—", count: "—", avg: "—", read: 0, hi: "",
          text: "<b>START:</b> this algorithm reads five marks and outputs their average.",
          say: "Start. This algorithm reads five marks and outputs their average." },
        { lines: [1], mark: "—", total: 0, count: "—", avg: "—", read: 0, hi: "total",
          text: "<b>SET total TO 0:</b> the variable <i>total</i> is set to 0.",
          say: "Set total to zero: the variable total is set to zero." },
        { lines: [2], mark: "—", total: 0, count: 0, avg: "—", read: 0, hi: "count",
          text: "<b>SET count TO 0:</b> the counter <i>count</i> is set to 0.",
          say: "Set count to zero: the counter count is set to zero." }
      ];
      var tot = 0;
      marks.forEach(function (m, idx) {
        var c = idx + 1, nextTot = tot + m;
        if (idx === 0) {
          list.push(
            { lines: [4], mark: m, total: tot, count: 0, avg: "—", read: 1, hi: "mark",
              text: "<b>Pass 1 — INPUT mark:</b> reads the first mark, <b>" + m + "</b>.",
              say: "Pass 1, input mark: reads the first mark, " + m + "." },
            { lines: [5], mark: m, total: nextTot, count: 0, avg: "—", read: 1, hi: "total",
              pred: { label: "total", prev: tot, add: m, ans: nextTot },
              text: "<b>total ← total + mark:</b> total becomes 0 plus " + m + " = <b>" + nextTot + "</b>.",
              say: "Total becomes total plus mark: total becomes zero plus " + m + ", which is " + nextTot + "." },
            { lines: [6], mark: m, total: nextTot, count: 1, avg: "—", read: 1, hi: "count",
              text: "<b>count ← count + 1:</b> count increases by 1 to <b>1</b>.",
              say: "Count becomes count plus one: count increases by one to one." },
            { lines: [7], mark: m, total: nextTot, count: 1, avg: "—", read: 1, hi: "",
              text: "<b>UNTIL count = 5:</b> count is 1 (not 5 yet), so repeat the loop.",
              say: "Until count equals five: count is one, not five yet, so repeat the loop." }
          );
        } else if (c < 5) {
          list.push(
            { lines: [4, 5, 6, 7], mark: m, total: nextTot, count: c, avg: "—", read: c, hi: "total",
              pred: { label: "total", prev: tot, add: m, ans: nextTot },
              text: "<b>Pass " + c + " of 5:</b> reads mark <b>" + m + "</b>; total becomes " + tot + " + " + m + " = <b>" + nextTot + "</b>; count becomes <b>" + c + "</b> (not 5 → repeat).",
              say: "Pass " + c + " of 5: reads mark " + m + "; total becomes " + tot + " plus " + m + ", which is " + nextTot + "; count becomes " + c + ", not five yet, so repeat." }
          );
        } else {
          list.push(
            { lines: [4, 5, 6, 7], mark: m, total: nextTot, count: 5, avg: "—", read: 5, hi: "count",
              pred: { label: "total", prev: tot, add: m, ans: nextTot },
              text: "<b>Pass 5 of 5:</b> reads mark <b>" + m + "</b>; total becomes " + tot + " + " + m + " = <b>" + nextTot + "</b>; count becomes <b>5</b> → <i>UNTIL count = 5</i> ends the loop.",
              say: "Pass 5 of 5: reads mark " + m + "; total becomes " + tot + " plus " + m + ", which is " + nextTot + "; count becomes five, so until count equals five ends the loop." }
          );
        }
        tot = nextTot;
      });
      var avg = Math.round((tot / 5) * 100) / 100;
      list.push(
        { lines: [8], mark: marks[4], total: tot, count: 5, avg: avg, read: 5, hi: "avg",
          pred: { label: "average", div: tot, ans: avg },
          text: "<b>average ← total / 5:</b> average becomes " + tot + " divided by 5 = <b>" + avg + "</b>.",
          say: "Average becomes total divided by five: average becomes " + tot + " divided by five, which is " + avg + "." },
        { lines: [9], mark: marks[4], total: tot, count: 5, avg: avg, read: 5, hi: "out",
          text: "<b>OUTPUT average:</b> displays <b>" + avg + "</b>. The algorithm reads five marks and outputs their average.",
          say: "Output average: displays " + avg + ". The algorithm reads five marks and outputs their average." }
      );
      return list;
    }

    codeEl.innerHTML = PS_LINES.map(function (ln, i) {
      return "<div class='ps-ln' data-ln='" + i + "'><span class='ps-num'>" + (i + 1) + "</span><code>" + ln + "</code></div>";
    }).join("");

    /* live editable 5-mark inputs + visual bar chart + variable watch */
    var qWrap = h("div", "ps-q"), barsWrap = h("div", "ps-bars"), varsWrap = h("div", "ps-vars"), outWrap = h("div", "ps-out");
    add(side, qWrap, barsWrap, varsWrap, outWrap);

    function renderInputs(st) {
      var inputs = qWrap.querySelectorAll("input.ps-in");
      if (inputs.length !== 5) {
        qWrap.innerHTML = "<small>5 marks (tap any mark to edit)</small><div class='ps-inrow'>" +
          curMarks.map(function (m, idx) {
            return "<input class='ps-in' type='number' min='0' max='100' value='" + m + "' aria-label='Mark " + (idx + 1) + "'>";
          }).join("") + "</div>";
        each(qWrap.querySelectorAll("input.ps-in"), function (inp, idx) {
          inp.addEventListener("change", function () {
            var v = Math.max(0, Math.min(100, Math.round(+inp.value || 0)));
            inp.value = String(v);
            curMarks[idx] = v;
            pBtns.forEach(function (bt) { bt.setAttribute("aria-pressed", "false"); });
            runMarks(curMarks, false);
          });
        });
        inputs = qWrap.querySelectorAll("input.ps-in");
      }
      each(inputs, function (inp, idx) {
        if (document.activeElement !== inp) inp.value = String(curMarks[idx]);
        inp.classList.toggle("done", idx < st.read);
        inp.classList.toggle("now", idx === st.read - 1 && (st.hi === "mark" || st.lines.length > 1));
      });
    }

    function show(i) {
      var st = steps[i];
      each(codeEl.querySelectorAll(".ps-ln"), function (el) { el.classList.toggle("now", st.lines.indexOf(+el.dataset.ln) !== -1); });
      renderInputs(st);
      var needPred = predictOn && st.pred && !st._solved;
      var showAvg = st.avg !== "—" && !(needPred && st.pred.label === "average");
      var avgPct = showAvg ? Math.max(4, Math.min(96, st.avg)) : 0;
      barsWrap.innerHTML =
        "<div class='ps-bars-area'>" +
          curMarks.map(function (m, idx) {
            var on = idx < st.read;
            var ht = on ? Math.max(6, Math.min(100, m)) : 6;
            return "<div class='ps-bar-track'><i class='ps-bar-fill" + (on ? " on" : "") + (idx === st.read - 1 ? " now" : "") + "' style='height:" + ht + "%'></i></div>";
          }).join("") +
          (showAvg ? "<div class='ps-avg-ln' style='bottom:" + avgPct + "%'><em>avg " + st.avg + "</em></div>" : "") +
        "</div><div class='ps-bars-lbls'>" +
          curMarks.map(function (m, idx) { return "<span>" + (idx < st.read ? m : "·") + "</span>"; }).join("") +
        "</div>";

      var cell = function (k, name, val) {
        return "<div class='ps-v" + (st.hi === k ? " hit" : "") + "'><span>" + name + "</span><b>" + val + "</b></div>";
      };
      var dispTotal = needPred && st.pred.label === "total" ? "?" : st.total;
      var dispAvg = needPred && st.pred.label === "average" ? "?" : st.avg;
      varsWrap.innerHTML = cell("mark", "mark", st.mark) + cell("total", "total", dispTotal) + cell("count", "count", st.count) + cell("avg", "average", dispAvg);
      outWrap.className = "ps-out" + (st.hi === "out" ? " on" : "");
      outWrap.innerHTML = "<span>Output</span><b>" + (st.hi === "out" ? st.avg : "—") + "</b>";
      say.innerHTML = "<span class='fc-n'>" + (i + 1) + "</span><span>" + (needPred ? "<b>Predict the value!</b> Choose the right result above to unlock this step." : st.text) + "</span>";
      if (st.say && !needPred) say.dataset.say = st.say; else delete say.dataset.say;

      if (needPred) {
        if (player) player.stop();
        var pr = st.pred, ans = pr.ans;
        var choices = [ans, ans + (pr.label === "average" ? 4 : 10), Math.max(0, ans - (pr.label === "average" ? 5 : 15))];
        choices = choices.filter(function (v, idx, a) { return a.indexOf(v) === idx; });
        while (choices.length < 3) choices.push(ans + choices.length * 7);
        choices = shuffle(choices);
        var qTxt = pr.label === "average"
          ? "<b>average ← " + pr.div + " / 5</b> — what is <i>average</i>?"
          : "<b>total ← " + pr.prev + " + " + pr.add + "</b> — what is the new <i>total</i>?";
        predBox.innerHTML = "<span class='ps-pq'>" + qTxt + "</span><div class='ps-popts'>" +
          choices.map(function (v) { return "<button type='button' class='fc-pchip' data-val='" + v + "'>" + v + "</button>"; }).join("") + "</div>";
        predBox.hidden = false;
        each(predBox.querySelectorAll("button"), function (bt) {
          bt.addEventListener("click", function () {
            var ok = Number(bt.dataset.val) === ans;
            if (ok) {
              st._solved = true;
              if (typeof hitStreak === "function") hitStreak(true);
              if (window.ForlabXP) window.ForlabXP.earn("pred:" + XC + ":" + i, 15, "Predicted right");
              predBox.hidden = true;
              show(i);
            } else {
              bt.disabled = true;
              bt.classList.add("nope");
              if (typeof hitStreak === "function") hitStreak(false);
            }
          });
        });
      } else {
        predBox.hidden = true;
      }
    }

    function runMarks(marks, autoPlay) {
      curMarks = marks.slice();
      steps = buildSteps(curMarks);
      if (player) player.stop();
      ctl.innerHTML = "";
      player = stepper(steps.length, show, 1850, function (i) { return steps[i].say || steps[i].text; });
      add(ctl, player.rail, player.nav);
      player.go(0);
      if (autoPlay && !reduce) player.play(true);
    }

    function loadPreset(idx, autoPlay) {
      pBtns.forEach(function (bt, j) { bt.setAttribute("aria-pressed", String(j === idx)); });
      runMarks(presets[idx].marks, autoPlay);
    }

    top.appendChild(h("span", "ps-plbl", "Sample 5 marks:"));
    presets.forEach(function (pr, i) {
      var bt = button("fc-pchip", pr.label);
      bt.setAttribute("aria-pressed", "false");
      bt.addEventListener("click", function () { loadPreset(i, true); });
      pBtns.push(bt); add(top, bt);
    });
    var rnd = button("fc-pchip ps-rnd", ico("dice") + " Random");
    rnd.addEventListener("click", function () {
      pBtns.forEach(function (bt) { bt.setAttribute("aria-pressed", "false"); });
      var arr = [];
      for (var k = 0; k < 5; k++) arr.push(45 + Math.floor(Math.random() * 11) * 5);
      runMarks(arr, true);
    });
    var predBtn = button("fc-pchip ps-pred-tog", ico("bulb") + " Predict mode");
    predBtn.setAttribute("aria-pressed", "false");
    predBtn.addEventListener("click", function () {
      predictOn = !predictOn;
      predBtn.setAttribute("aria-pressed", String(predictOn));
      steps.forEach(function (s) { s._solved = false; });
      if (player) player.stop();
      predBox.hidden = true;
      runMarks(curMarks, false);
    });
    add(top, rnd, predBtn);

    add(grid, codeEl, side);
    add(w, top, grid, predBox, say, ctl);
    loadPreset(0, false);
    w.dataset.inview = "play";
    w._play = function () { if (!reduce && player) player.play("auto"); };
    return w;
  };

  /* ---- 4. Worked Flowchart + Synchronized Pseudocode + Live Trace Table Lab (5.2) */
  function tlTerm(id, x, y, w, h, txt) {
    return "<g class='fn tl-n' data-node='" + id + "'><rect class='fn-box fn-term' x='" + (x - w / 2) + "' y='" + (y - h / 2) + "' width='" + w + "' height='" + h + "' rx='" + (h / 2) + "'/><text class='fn-t fn-t-inv' x='" + x + "' y='" + (y + 4) + "'>" + esc(txt) + "</text></g>";
  }
  function tlIO(id, x, y, w, h, txt) {
    var x1 = x - w / 2, y1 = y - h / 2, sk = 12;
    var pts = (x1 + sk) + "," + y1 + " " + (x1 + w) + "," + y1 + " " + (x1 + w - sk) + "," + (y1 + h) + " " + x1 + "," + (y1 + h);
    return "<g class='fn tl-n' data-node='" + id + "'><polygon class='fn-box fn-io' points='" + pts + "'/><text class='fn-t' x='" + x + "' y='" + (y + 4) + "'>" + esc(txt) + "</text></g>";
  }
  function tlProc(id, x, y, w, h, txt) {
    return "<g class='fn tl-n' data-node='" + id + "'><rect class='fn-box fn-proc' x='" + (x - w / 2) + "' y='" + (y - h / 2) + "' width='" + w + "' height='" + h + "' rx='2'/><text class='fn-t' x='" + x + "' y='" + (y + 4) + "'>" + esc(txt) + "</text></g>";
  }
  function tlDec(id, x, y, w, h, txt) {
    var pts = x + "," + (y - h / 2) + " " + (x + w / 2) + "," + y + " " + x + "," + (y + h / 2) + " " + (x - w / 2) + "," + y;
    return "<g class='fn tl-n' data-node='" + id + "'><polygon class='fn-box fn-dec' points='" + pts + "'/><text class='fn-t' x='" + x + "' y='" + (y + 4) + "'>" + esc(txt) + "</text></g>";
  }
  var tlSvgSeq = 0;
  function tlEdge(id, d, lbl, lx, ly, cls) {
    return "<path class='fe tl-e" + (cls ? " " + cls : "") + "' data-edge='" + id + "' d='" + d + "' marker-end='url(#__TL_ARR__)'/>" +
      (lbl ? "<text class='tl-elbl" + (cls ? " " + cls : "") + "' x='" + lx + "' y='" + ly + "'>" + esc(lbl) + "</text>" : "");
  }
  function tlSvg(w, h, body) {
    var mid = "tl-arr-" + (++tlSvgSeq);
    return "<svg class='tl-svg' viewBox='0 0 " + w + " " + h + "' role='img' aria-label='Algorithm flowchart'>" +
      "<defs><marker id='" + mid + "' viewBox='0 0 10 10' refX='8' refY='5' markerWidth='6' markerHeight='6' orient='auto-start-reverse'><path d='M1 1.5 L8.5 5 L1 8.5 Z' fill='currentColor'/></marker></defs>" +
      body.replace(/__TL_ARR__/g, mid) + "</svg>";
  }
  function tlKw(line) {
    return esc(line).replace(/\b(START|END WHILE|END IF|END FOR|END|INPUT|SET|PRINT|OUTPUT|WHILE|DO|IF|THEN|ELSE|REPEAT|UNTIL|FOR|TO)\b/g, "<em class='ps-kw'>$1</em>");
  }
  function tlRound(v) { return Math.round(v * 100) / 100; }

  var TL_PROBS = {
    circle: {
      name: "1. Area of a circle",
      tag: "SEQUENCE",
      cols: ["r (input)", "AREA = 3.14 × r × r", "PRINT AREA"],
      code: ["START", "INPUT r", "AREA = 3.14 * r * r", "PRINT AREA", "END"],
      svg: tlSvg(240, 290,
        tlEdge("e1", "M120 40 V62") + tlEdge("e2", "M120 96 V120") + tlEdge("e3", "M120 156 V180") + tlEdge("e4", "M120 214 V238") +
        tlTerm("n0", 120, 24, 92, 30, "START") + tlIO("n1", 120, 79, 134, 34, "READ r") +
        tlProc("n2", 120, 138, 178, 36, "AREA = 3.14 × r × r") + tlIO("n3", 120, 197, 146, 34, "PRINT AREA") +
        tlTerm("n4", 120, 254, 92, 30, "END")
      ),
      presets: [
        { label: "r = 5", val: 5 },
        { label: "r = 1", val: 1 },
        { label: "r = 10", val: 10 }
      ],
      steps: function (r) {
        var area = tlRound(3.14 * r * r);
        return [
          { node: "n0", edges: [], ln: [0], rows: [], out: "—", text: "<b>START:</b> Every step runs once, in order — this is a <b>sequence</b>.", say: "Start. Every step runs once, in order. This is a sequence." },
          { node: "n1", edges: ["e1"], ln: [1], rows: [[String(r), "—", "—"]], out: "—", text: "<b>INPUT r:</b> The user enters the radius <b>r = " + r + "</b>.", say: "Input r. The user enters the radius: r is " + r + "." },
          { node: "n2", edges: ["e2"], ln: [2], rows: [[String(r), "3.14 × " + r + " × " + r + " = " + area, "—"]], out: "—", text: "<b>AREA = 3.14 × r × r:</b> The area is calculated: 3.14 × " + r + " × " + r + " = <b>" + area + "</b>.", say: "Area equals 3.14 times r times r. So the area is 3.14 times " + r + " times " + r + ", which is " + area + "." },
          { node: "n3", edges: ["e3"], ln: [3], rows: [[String(r), "3.14 × " + r + " × " + r, String(area)]], out: String(area), text: "<b>PRINT AREA:</b> The result <b>" + area + "</b> is printed.", say: "Print area. The result, " + area + ", is printed." },
          { node: "n4", edges: ["e4"], ln: [4], rows: [[String(r), "3.14 × " + r + " × " + r, String(area)]], out: String(area), text: "<b>END:</b> <i>Say:</i> The algorithm reads the radius, calculates the area of the circle and prints it.", say: "End. You can say: the algorithm reads the radius, calculates the area of the circle and prints it." }
        ];
      }
    },
    temp: {
      name: "2. Fahrenheit → Celsius",
      tag: "SEQUENCE",
      cols: ["F (input)", "C = 5/9 × (F − 32)", "PRINT C"],
      code: ["START", "INPUT F", "C = 5 / 9 * (F - 32)", "PRINT C", "END"],
      svg: tlSvg(240, 290,
        tlEdge("e1", "M120 40 V62") + tlEdge("e2", "M120 96 V120") + tlEdge("e3", "M120 156 V180") + tlEdge("e4", "M120 214 V238") +
        tlTerm("n0", 120, 24, 92, 30, "START") + tlIO("n1", 120, 79, 134, 34, "READ F") +
        tlProc("n2", 120, 138, 178, 36, "C = 5/9 × (F − 32)") + tlIO("n3", 120, 197, 138, 34, "PRINT C") +
        tlTerm("n4", 120, 254, 92, 30, "END")
      ),
      presets: [
        { label: "212 °F (boils)", val: 212 },
        { label: "98.6 °F (body)", val: 98.6 },
        { label: "32 °F (freezes)", val: 32 },
        { label: "−40 °F (same)", val: -40 }
      ],
      steps: function (f) {
        var c = tlRound((5 / 9) * (f - 32));
        return [
          { node: "n0", edges: [], ln: [0], rows: [], out: "—", text: "<b>START:</b> A three-step sequence converts Fahrenheit (F) into Celsius (C).", say: "Start. This three-step sequence converts Fahrenheit, F, into Celsius, C." },
          { node: "n1", edges: ["e1"], ln: [1], rows: [[String(f), "—", "—"]], out: "—", text: "<b>INPUT F:</b> The user enters a temperature in Fahrenheit: <b>" + f + " °F</b>.", say: "Input F. The user enters a temperature in Fahrenheit: " + f + " degrees." },
          { node: "n2", edges: ["e2"], ln: [2], rows: [[String(f), "5/9 × (" + f + " − 32) = " + c, "—"]], out: "—", text: "<b>C = 5/9 × (F − 32):</b> 32 is subtracted from " + f + ", and the result is multiplied by 5/9 to get <b>" + c + " °C</b>.", say: "C equals five ninths times F minus 32. So 32 is subtracted from " + f + ", and the result is multiplied by five ninths. That gives " + c + " degrees Celsius." },
          { node: "n3", edges: ["e3"], ln: [3], rows: [[String(f), "5/9 × (" + f + " − 32)", String(c)]], out: c + " °C", text: "<b>PRINT C:</b> The temperature in Celsius (<b>" + c + "</b>) is printed.", say: "Print C. The temperature in Celsius, " + c + ", is printed." },
          { node: "n4", edges: ["e4"], ln: [4], rows: [[String(f), "5/9 × (" + f + " − 32)", String(c)]], out: c + " °C", text: "<b>END:</b> <i>Say:</i> The algorithm converts a temperature from Fahrenheit to Celsius.", say: "End. You can say: the algorithm converts a temperature from Fahrenheit to Celsius." }
        ];
      }
    },
    sum: {
      name: "3. Sum of two numbers",
      tag: "SEQUENCE",
      cols: ["A", "B", "C = A + B", "PRINT C"],
      code: ["START", "INPUT A, B", "C = A + B", "PRINT C", "END"],
      svg: tlSvg(240, 290,
        tlEdge("e1", "M120 40 V62") + tlEdge("e2", "M120 96 V120") + tlEdge("e3", "M120 156 V180") + tlEdge("e4", "M120 214 V238") +
        tlTerm("n0", 120, 24, 92, 30, "START") + tlIO("n1", 120, 79, 140, 34, "READ A, B") +
        tlProc("n2", 120, 138, 152, 36, "C = A + B") + tlIO("n3", 120, 197, 138, 34, "PRINT C") +
        tlTerm("n4", 120, 254, 92, 30, "END")
      ),
      presets: [
        { label: "7 and 5", val: [7, 5] },
        { label: "−3 and 10", val: [-3, 10] },
        { label: "2.5 and 4.5", val: [2.5, 4.5] }
      ],
      steps: function (pair) {
        var a = pair[0], bVal = pair[1], c = tlRound(a + bVal);
        return [
          { node: "n0", edges: [], ln: [0], rows: [], out: "—", text: "<b>START:</b> Test with positive, negative and decimal values.", say: "Start. Test it with positive, negative and decimal values." },
          { node: "n1", edges: ["e1"], ln: [1], rows: [[String(a), String(bVal), "—", "—"]], out: "—", text: "<b>INPUT A, B:</b> The user enters two numbers: A = <b>" + a + "</b> and B = <b>" + bVal + "</b>.", say: "Input ay and bee. The user enters two numbers: ay is " + a + ", and bee is " + bVal + "." },
          { node: "n2", edges: ["e2"], ln: [2], rows: [[String(a), String(bVal), a + " + " + bVal + " = " + c, "—"]], out: "—", text: "<b>C = A + B:</b> Their sum (<b>" + c + "</b>) is stored in C.", say: "C equals ay plus bee. Their sum, " + c + ", is stored in C." },
          { node: "n3", edges: ["e3"], ln: [3], rows: [[String(a), String(bVal), a + " + " + bVal, String(c)]], out: String(c), text: "<b>PRINT C:</b> C (<b>" + c + "</b>) is printed.", say: "Print C. C, which is " + c + ", is printed." },
          { node: "n4", edges: ["e4"], ln: [4], rows: [[String(a), String(bVal), a + " + " + bVal, String(c)]], out: String(c), text: "<b>END:</b> <i>Say:</i> The algorithm reads two numbers, adds them and prints their sum.", say: "End. You can say: the algorithm reads two numbers, adds them and prints their sum." }
        ];
      }
    },
    greater: {
      name: "4. Greater of two numbers",
      tag: "SELECTION (DECISION)",
      cols: ["A", "B", "A > B ?", "Output"],
      code: ["START", "INPUT A, B", "IF A > B THEN", "  PRINT A", "ELSE", "  PRINT B", "END IF", "END"],
      svg: tlSvg(268, 302,
        tlEdge("e1", "M134 38 V58") + tlEdge("e2", "M134 90 V112") +
        tlEdge("et", "M84 140 H58 V176", "True", 62, 132, "yes") +
        tlEdge("ef", "M184 140 H210 V176", "False", 204, 132, "no") +
        tlEdge("et2", "M58 210 V248 H88") + tlEdge("ef2", "M210 210 V248 H180") +
        tlTerm("n0", 134, 22, 88, 28, "START") + tlIO("n1", 134, 74, 136, 32, "READ A, B") +
        tlDec("n2", 134, 140, 102, 54, "A > B ?") +
        tlIO("nA", 58, 193, 98, 32, "PRINT A") + tlIO("nB", 210, 193, 98, 32, "PRINT B") +
        tlTerm("n4", 134, 248, 88, 28, "END")
      ),
      presets: [
        { label: "A = 8, B = 3 (True)", val: [8, 3] },
        { label: "A = 2, B = 9 (False)", val: [2, 9] },
        { label: "A = 4, B = 4 (Equal!)", val: [4, 4] }
      ],
      steps: function (pair) {
        var a = pair[0], bVal = pair[1], gt = a > bVal;
        var outStr = gt ? ("A = " + a) : ("B = " + bVal);
        return [
          { node: "n0", edges: [], ln: [0], rows: [], out: "—", text: "<b>START:</b> A decision diamond splits execution into two branches — only <b>one</b> branch runs.", say: "Start. A decision diamond splits the algorithm into two branches, and only one branch runs." },
          { node: "n1", edges: ["e1"], ln: [1], rows: [[String(a), String(bVal), "—", "—"]], out: "—", text: "<b>INPUT A, B:</b> Reads A = <b>" + a + "</b> and B = <b>" + bVal + "</b>.", say: "Input ay and bee. It reads ay, which is " + a + ", and bee, which is " + bVal + "." },
          { node: "n2", edges: ["e2"], ln: [2], rows: [[String(a), String(bVal), gt ? "True" : "False", "—"]], out: "—", text: "<b>IF A &gt; B THEN:</b> Is " + a + " &gt; " + bVal + "? <b>" + (gt ? "True" : "False") + "</b>" + (a === bVal ? " (boundary case: they are equal, so the False branch runs!)." : "."), say: "If ay is greater than bee. Is " + a + " greater than " + bVal + "? " + (gt ? "Yes, that is true." : "No, that is false.") + (a === bVal ? " This is the boundary case: they are equal, so the false branch runs." : "") },
          gt
            ? { node: "nA", edges: ["et"], ln: [3], rows: [[String(a), String(bVal), "True", outStr]], out: outStr, text: "<b>PRINT A:</b> Because A &gt; B is True, A (<b>" + a + "</b>) is printed and the ELSE branch is skipped.", say: "Print ay. Because ay is greater than bee, ay, which is " + a + ", is printed, and the else branch is skipped." }
            : { node: "nB", edges: ["ef"], ln: [4, 5], rows: [[String(a), String(bVal), "False", outStr]], out: outStr, text: "<b>ELSE → PRINT B:</b> Because A &gt; B is False, B (<b>" + bVal + "</b>) is printed.", say: "Else, print bee. Because ay is not greater than bee, bee, which is " + bVal + ", is printed." },
          { node: "n4", edges: [gt ? "et2" : "ef2"], ln: [6, 7], rows: [[String(a), String(bVal), gt ? "True" : "False", outStr]], out: outStr, text: "<b>END:</b> Both branches meet again at END. <i>Say:</i> If A is greater than B, the algorithm prints A; otherwise, it prints B.", say: "End. Both branches meet again at the end. You can say: if ay is greater than bee, the algorithm prints ay; otherwise, it prints bee." }
        ];
      }
    },
    evens: {
      name: "5. Even numbers (9–100)",
      tag: "ITERATION (LOOP)",
      cols: ["Pass", "WRITE I", "I = I + 2", "I <= 98 ?"],
      code: ["START", "SET I = 10", "WHILE I <= 98 DO", "  PRINT I", "  I = I + 2", "END WHILE", "END"],
      svg: tlSvg(260, 326,
        tlEdge("e1", "M112 36 V54") + tlEdge("e2", "M112 86 V112") + tlEdge("e3", "M112 146 V168") + tlEdge("e4", "M112 200 V218") +
        tlEdge("eloop", "M166 246 H226 V99 H115", "Yes", 198, 238, "yes") +
        tlEdge("eend", "M112 274 V290", "No", 126, 286, "no") +
        tlTerm("n0", 112, 22, 86, 28, "START") + tlProc("n1", 112, 70, 114, 30, "I = 10") +
        tlIO("n2", 112, 129, 126, 32, "WRITE I") + tlProc("n3", 112, 184, 126, 30, "I = I + 2") +
        tlDec("n4", 112, 246, 108, 54, "I <= 98 ?") + tlTerm("n5", 112, 304, 86, 28, "END")
      ),
      presets: [
        { label: "10..98 (Slide 13 · 45 passes)", val: 98 },
        { label: "10..16 (Short trace · 4 passes)", val: 16 }
      ],
      steps: function (limit) {
        var rows = [], st = [
          { node: "n0", edges: [], ln: [0], rows: [], out: "—", text: "<b>START:</b> We want every even number strictly between 9 and 100 (10, 12, 14 … 98).", say: "Start. We want every even number between 9 and 100: 10, 12, 14, and so on, up to 98." },
          { node: "n1", edges: ["e1"], ln: [1], rows: [], out: "—", text: "<b>SET I = 10:</b> I starts at <b>10</b>, the first even number after 9.", say: "Set I to 10. I starts at 10, the first even number after 9." }
        ];
        var seq = limit === 98 ? [10, 12, 14, -1, 96, 98] : [10, 12, 14, 16];
        var passMap = { 10: 1, 12: 2, 14: 3, 16: 4, 96: 44, 98: 45 };
        seq.forEach(function (v) {
          if (v === -1) {
            rows = rows.concat([["…", "…", "…", "…"]]);
            st.push({ node: "n2", edges: ["eloop"], ln: [2, 3, 4], rows: rows.slice(), out: "10, 12, 14 …", text: "<b>Passes 4–43:</b> The loop keeps printing I and increasing I by 2 each pass.", say: "Passes 4 to 43. The loop keeps printing I, and adding 2 to I on each pass." });
            return;
          }
          var nxt = v + 2, keep = nxt <= limit, pNum = passMap[v];
          rows = rows.concat([[String(pNum), String(v), String(nxt), keep ? "Yes (repeat)" : "No (stop)"]]);
          st.push({
            node: keep ? "n4" : "n4", edges: pNum === 1 ? ["e2", "e3", "e4"] : ["eloop", "e3", "e4"],
            ln: [2, 3, 4], rows: rows.slice(), out: limit === 98 ? "10..98 (45 nums)" : "10, 12, 14, 16",
            text: "<b>Pass " + pNum + ":</b> Prints <b>" + v + "</b>, then I = I + 2 becomes <b>" + nxt + "</b>. Is " + nxt + " ≤ " + limit + "? <b>" + (keep ? "Yes — loop back!" : "No — stop!") + "</b>", say: "Pass " + pNum + ". It prints " + v + ", then adds 2 to I, so I becomes " + nxt + ". Is " + nxt + " less than or equal to " + limit + "? " + (keep ? "Yes, so loop back." : "No, so stop.")
          });
        });
        st.push({ node: "n5", edges: ["eend"], ln: [5, 6], rows: rows.slice(), out: limit === 98 ? "45 even numbers" : "10, 12, 14, 16", text: "<b>END:</b> When I becomes " + (limit + 2) + ", the loop stops. Count = (" + limit + " − 10) ÷ 2 + 1 = <b>" + ((limit - 10) / 2 + 1) + "</b> numbers.", say: "End. When I becomes " + (limit + 2) + ", the loop stops. To count them: " + limit + " minus 10, divided by 2, plus 1, gives " + ((limit - 10) / 2 + 1) + " numbers." });
        return st;
      }
    },
    odds: {
      name: "6. Odd numbers < n, sum & count",
      tag: "ITERATION + COUNTER + TOTAL",
      cols: ["I", "I < n ?", "PRINT I", "S", "W", "I = I + 2"],
      code: ["START", "INPUT n", "SET S = 0", "SET W = 0", "SET I = 1", "WHILE I < n DO", "  PRINT I", "  S = S + I", "  W = W + 1", "  I = I + 2", "END WHILE", "PRINT S", "PRINT W", "END"],
      svg: tlSvg(286, 384,
        tlEdge("e1", "M112 31 V49") + tlEdge("e2", "M112 77 V94") + tlEdge("e3", "M112 122 V142") +
        tlEdge("ey", "M112 192 V209", "Yes", 128, 204, "yes") +
        tlEdge("en", "M164 167 H224 V217", "No", 196, 160, "no") +
        tlEdge("e4", "M112 237 V251") + tlEdge("e5", "M112 277 V291") + tlEdge("e6", "M112 317 V331") +
        tlEdge("eloop", "M50 344 H16 V132 H109") +
        tlEdge("eout", "M224 247 V271") +
        tlTerm("n0", 112, 18, 82, 26, "START") + tlIO("n1", 112, 63, 118, 28, "READ n") +
        tlProc("n2", 112, 108, 138, 28, "S = 0, W = 0, I = 1") +
        tlDec("n3", 112, 167, 104, 50, "I < n ?") +
        tlIO("n4", 112, 223, 118, 28, "WRITE I") +
        tlProc("n5", 112, 264, 124, 26, "S = S + I") +
        tlProc("n5b", 112, 304, 124, 26, "W = W + 1") +
        tlProc("n6", 112, 344, 124, 26, "I = I + 2") +
        tlIO("n7", 224, 232, 110, 30, "WRITE S, W") + tlTerm("n8", 224, 284, 82, 26, "END")
      ),
      presets: [
        { label: "n = 10 (Slide 15)", val: 10 },
        { label: "n = 9 (boundary)", val: 9 },
        { label: "n = 6", val: 6 }
      ],
      steps: function (n) {
        var rows = [], s = 0, wCount = 0, iVal = 1, printed = [];
        var st = [
          { node: "n0", edges: [], ln: [0], rows: [], out: "—", text: "<b>START:</b> Prints odd numbers below n, their running total <b>S</b> and their count <b>W</b>.", say: "Start. This prints the odd numbers below n, their running total, S, and how many there are, W." },
          { node: "n1", edges: ["e1"], ln: [1], rows: [], out: "—", text: "<b>INPUT n:</b> Reads <b>n = " + n + "</b>.", say: "Input n. It reads n, which is " + n + "." },
          { node: "n2", edges: ["e2"], ln: [2, 3, 4], rows: [], out: "—", text: "<b>Initialise:</b> SET S = 0, SET W = 0, SET I = 1. S and W must start at 0 so the total and count stay accurate.", say: "Initialise. Set S to 0, W to 0, and I to 1. S and W must start at 0, so the total and the count stay accurate." }
        ];
        while (iVal < n) {
          var nextS = s + iVal, nextW = wCount + 1, nextI = iVal + 2;
          printed.push(iVal);
          rows = rows.concat([[String(iVal), iVal + " < " + n + ": Yes", String(iVal), String(nextS), String(nextW), String(nextI)]]);
          st.push({
            node: "n5", edges: rows.length === 1 ? ["e3", "ey", "e4", "e5", "e6"] : ["eloop", "ey", "e4", "e5", "e6"],
            ln: [5, 6, 7, 8, 9], rows: rows.slice(), out: printed.join(", "),
            text: "<b>I = " + iVal + " (&lt; " + n + "):</b> Prints <b>" + iVal + "</b>, adds it to S (" + s + " + " + iVal + " = <b>" + nextS + "</b>), increments W to <b>" + nextW + "</b>, and advances I to <b>" + nextI + "</b>.", say: "I is " + iVal + ", which is less than " + n + ", so the loop runs. It prints " + iVal + " and adds it to S: " + s + " plus " + iVal + " is " + nextS + ". W goes up to " + nextW + ", and I moves on to " + nextI + "."
          });
          s = nextS; wCount = nextW; iVal = nextI;
        }
        rows = rows.concat([[String(iVal), iVal + " < " + n + ": No", "—", String(s), String(wCount), "stop"]]);
        st.push({
          node: "n3", edges: ["eloop"], ln: [5, 10], rows: rows.slice(), out: "S=" + s + ", W=" + wCount,
          text: "<b>Condition False:</b> I = " + iVal + ", and " + iVal + " &lt; " + n + " is <b>No</b> — exit the loop!", say: "Now I is " + iVal + ". Is " + iVal + " less than " + n + "? No, so the loop ends."
        });
        st.push({
          node: "n7", edges: ["en"], ln: [11, 12], rows: rows.slice(), out: "S = " + s + ", W = " + wCount,
          text: "<b>PRINT S, PRINT W:</b> Displays total <b>S = " + s + "</b> (= " + wCount + "²) and count <b>W = " + wCount + "</b>.", say: "Print S and W. The total, S, is " + s + ", which is " + wCount + " squared, and the count, W, is " + wCount + "."
        });
        st.push({
          node: "n8", edges: ["eout"], ln: [13], rows: rows.slice(), out: "S = " + s + ", W = " + wCount,
          text: "<b>END:</b> <i>Pattern:</i> The sum of the first " + wCount + " odd numbers is " + wCount + "² = <b>" + s + "</b>.", say: "End. Here is the pattern: the sum of the first " + wCount + " odd numbers is " + wCount + " squared, which is " + s + "."
        });
        return st;
      }
    },
    scores: {
      name: "7. Average of exam scores",
      tag: "ITERATION (COUNTED LOOP)",
      cols: ["S (input)", "Sum = Sum + S", "C = C + 1", "C = N ?"],
      code: ["START", "SET Sum = 0", "SET C = 0", "WHILE C < N DO", "  INPUT S", "  Sum = Sum + S", "  C = C + 1", "END WHILE", "Av = Sum / N", "PRINT Av", "END"],
      svg: tlSvg(286, 344,
        tlEdge("e1", "M108 32 V48") + tlEdge("e2", "M108 78 V100") + tlEdge("e3", "M108 130 V146") + tlEdge("e4", "M108 174 V190") + tlEdge("e5", "M108 218 V234") +
        tlEdge("eloop", "M54 260 H18 V89 H105", "No", 36, 252, "no") +
        tlEdge("eyes", "M162 260 H180", "Yes", 171, 252, "yes") +
        tlEdge("e6", "M228 274 V290") + tlEdge("e7", "M228 318 V332") +
        tlTerm("n0", 108, 18, 82, 26, "START") + tlProc("n1", 108, 63, 128, 28, "Sum = 0, C = 0") +
        tlIO("n2", 108, 115, 130, 28, "INPUT score S") + tlProc("n3", 108, 160, 132, 26, "Sum = Sum + S") +
        tlProc("n4", 108, 204, 114, 26, "C = C + 1") + tlDec("n5", 108, 260, 108, 50, "C = N ?") +
        tlProc("n6", 228, 260, 96, 28, "Av = Sum / N") + tlIO("n7", 228, 304, 96, 28, "PRINT Av") +
        tlTerm("n8", 228, 336, 70, 20, "END")
      ),
      presets: [
        { label: "70, 85, 90 (Slide 17 · N=3)", val: [70, 85, 90] },
        { label: "60, 80, 100 (N=3)", val: [60, 80, 100] },
        { label: "45, 80, 62, 30 (Task 6 · N=4)", val: [45, 80, 62, 30] }
      ],
      steps: function (arr) {
        var n = arr.length, rows = [], sum = 0;
        var st = [
          { node: "n0", edges: [], ln: [0], rows: [], out: "—", text: "<b>START:</b> Test small with <b>" + n + " scores</b> (same logic as 25 scores — just change N back to 25!).", say: "Start. Test it small, with " + n + " scores. The logic is the same as for 25 scores: just change N back to 25." },
          { node: "n1", edges: ["e1"], ln: [1, 2], rows: [], out: "—", text: "<b>SET Sum = 0, SET C = 0:</b> Initialise both the running total Sum and counter C to 0.", say: "Set Sum to 0 and C to 0. Both the running total, Sum, and the counter, C, start at 0." }
        ];
        arr.forEach(function (sc, idx) {
          var c = idx + 1, nextSum = sum + sc, done = c === n;
          rows = rows.concat([[String(sc), String(nextSum), String(c), done ? "Yes" : "No (repeat)"]]);
          st.push({
            node: "n5", edges: idx === 0 ? ["e2", "e3", "e4", "e5"] : ["eloop", "e3", "e4", "e5"],
            ln: [3, 4, 5, 6], rows: rows.slice(), out: "Sum = " + nextSum,
            text: "<b>Score " + c + " (" + sc + "):</b> Sum becomes " + sum + " + " + sc + " = <b>" + nextSum + "</b>; C becomes <b>" + c + "</b>. Is C = " + n + "? <b>" + (done ? "Yes — exit loop!" : "No — repeat!") + "</b>", say: "Score " + c + " is " + sc + ". Sum becomes " + sum + " plus " + sc + ", which is " + nextSum + ", and C becomes " + c + ". Is C equal to " + n + "? " + (done ? "Yes, so leave the loop." : "No, so repeat.")
          });
          sum = nextSum;
        });
        var av = tlRound(sum / n);
        rows = rows.concat([["", "Av = " + sum + " / " + n, "", "PRINT " + av]]);
        st.push({
          node: "n6", edges: ["eyes"], ln: [7, 8], rows: rows.slice(), out: String(av),
          text: "<b>Av = Sum / " + n + ":</b> Computes " + sum + " ÷ " + n + " = <b>" + av + "</b>.", say: "Av equals Sum divided by " + n + ". So " + sum + " divided by " + n + " is " + av + "."
        });
        st.push({
          node: "n7", edges: ["e6"], ln: [9, 10], rows: rows.slice(), out: String(av),
          text: "<b>PRINT Av → END:</b> Prints average <b>" + av + "</b>. <i>Say:</i> The algorithm reads the scores, adds them up and prints their average.", say: "Print Av, then end. It prints the average, " + av + ". You can say: the algorithm reads the scores, adds them up and prints their average."
        });
        return st;
      }
    }
  };

  B.tracelab = function (b) {
    var ids = (b.problems || ["circle", "temp", "sum"]).filter(function (id) { return TL_PROBS[id]; });
    var w = h("div", "fc-sim tl rv"), tabs = h("div", "fc-tabs"), pBar = h("div", "tl-presets");
    var grid = h("div", "tl-grid"), fcWrap = h("div", "tl-fc"), right = h("div", "tl-right");
    var codeWrap = h("div", "ps-code tl-code"), tblWrap = h("div", "tl-tbl-wrap");
    var say = h("p", "fc-say"), ctl = h("div", "fc-ctl");
    w.setAttribute("role", "group"); w.setAttribute("aria-label", "Worked flowchart and trace table lab");
    say.setAttribute("aria-live", "polite");

    var curId = ids[0], curPreset = 0, steps = [], player = null, tabBtns = {};
    ids.forEach(function (id) {
      var bt = button("fc-tab", TL_PROBS[id].name);
      bt.setAttribute("aria-pressed", "false");
      bt.addEventListener("click", function () { choose(id, 0, false); });
      tabBtns[id] = bt; add(tabs, bt);
    });

    function show(i) {
      var st = steps[i], P = TL_PROBS[curId];
      each(fcWrap.querySelectorAll(".tl-n"), function (el) { el.classList.toggle("now", el.dataset.node === st.node); });
      each(fcWrap.querySelectorAll(".tl-e"), function (el) { el.classList.toggle("now", st.edges.indexOf(el.dataset.edge) !== -1); });
      each(codeWrap.querySelectorAll(".ps-ln"), function (el) { el.classList.toggle("now", st.ln.indexOf(+el.dataset.ln) !== -1); });
      var head = "<tr>" + P.cols.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr>";
      var body = st.rows.length
        ? st.rows.map(function (r, ri) { return "<tr class='" + (ri === st.rows.length - 1 ? "now" : "") + "'>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("")
        : "<tr><td colspan='" + P.cols.length + "' class='tl-empty'>Step through to populate the trace table…</td></tr>";
      tblWrap.innerHTML = "<div class='tl-tbar'><span>Trace table</span><b class='tl-out-pill'>Output: " + esc(st.out) + "</b></div><table class='tl-tbl'><thead>" + head + "</thead><tbody>" + body + "</tbody></table>";
      say.innerHTML = "<span class='fc-n'>" + (i + 1) + "</span><span>" + st.text + "</span>";
      if (st.say) say.dataset.say = st.say; else delete say.dataset.say;
    }

    function choose(id, pi, autoPlay) {
      curId = id; curPreset = pi || 0;
      var P = TL_PROBS[id];
      ids.forEach(function (x) { if (tabBtns[x]) tabBtns[x].setAttribute("aria-pressed", String(x === id)); });
      pBar.innerHTML = "<span class='tl-tag'>" + esc(P.tag) + "</span><span class='tl-plbl'>Test data:</span>";
      P.presets.forEach(function (pr, idx) {
        var chip = button("fc-pchip", pr.label);
        chip.setAttribute("aria-pressed", String(idx === curPreset));
        chip.addEventListener("click", function () { choose(id, idx, true); });
        add(pBar, chip);
      });
      fcWrap.innerHTML = P.svg;
      codeWrap.innerHTML = P.code.map(function (ln, li) {
        return "<div class='ps-ln' data-ln='" + li + "'><span class='ps-num'>" + (li + 1) + "</span><code>" + tlKw(ln) + "</code></div>";
      }).join("");
      steps = P.steps(P.presets[curPreset].val);
      if (player) player.stop();
      ctl.innerHTML = "";
      player = stepper(steps.length, show, 2300, function (i) { return steps[i].say || steps[i].text; });
      add(ctl, player.rail, player.nav);
      player.go(0);
      if (autoPlay && !reduce) player.play(true);
    }

    add(right, codeWrap, tblWrap);
    add(grid, fcWrap, right);
    if (ids.length > 1) add(w, tabs);
    add(w, pBar, grid, say, ctl);
    choose(curId, 0, false);
    w.dataset.inview = "play";
    w._play = function () { if (!reduce && player) player.play("auto"); };
    return w;
  };

  /* ---- 5. Paired Flowchart + Pseudocode + Marginal Boxes Card (5.2 & 4.3) ---- */
  var FP_EXTRA = {
    scores25: {
      name: "Problem 7: the average of 25 exam scores",
      tag: "ITERATION (COUNTED LOOP)",
      code: ["START", "SET Sum = 0", "SET C = 0", "WHILE C < 25 DO", "    INPUT S", "    Sum = Sum + S", "    C = C + 1", "END WHILE", "Av = Sum / 25", "PRINT Av", "END"],
      svg: tlSvg(294, 358,
        tlEdge("e1", "M108 31 V49") + tlEdge("e2", "M108 77 V101") + tlEdge("e3", "M108 129 V147") +
        tlEdge("e4", "M108 173 V191") + tlEdge("e5", "M108 217 V235") +
        tlEdge("eloop", "M54 260 H16 V89 H105", "No", 34, 252, "no") +
        tlEdge("eyes", "M162 260 H181", "Yes", 171, 251, "yes") +
        tlEdge("e6", "M233 274 V290") + tlEdge("e7", "M233 318 V330") +
        tlTerm("n0", 108, 18, 82, 26, "START") + tlProc("n1", 108, 63, 128, 28, "Sum = 0, C = 0") +
        tlIO("n2", 108, 115, 134, 28, "INPUT score S") + tlProc("n3", 108, 160, 132, 26, "Sum = Sum + S") +
        tlProc("n4", 108, 204, 114, 26, "C = C + 1") + tlDec("n5", 108, 260, 108, 50, "C = 25 ?") +
        tlProc("n6", 233, 260, 102, 28, "Av = Sum / 25") + tlIO("n7", 233, 304, 102, 28, "PRINT Av") +
        tlTerm("n8", 233, 342, 76, 24, "END")
      )
    },
    avg5: {
      name: "Average of five marks",
      tag: "ITERATION (REPEAT … UNTIL)",
      code: ["START", "  SET total TO 0", "  SET count TO 0", "  REPEAT", "    INPUT mark", "    total ← total + mark", "    count ← count + 1", "  UNTIL count = 5", "  average ← total / 5", "  OUTPUT average", "END"],
      svg: tlSvg(312, 358,
        tlEdge("e1", "M114 31 V49") + tlEdge("e2", "M114 77 V101") + tlEdge("e3", "M114 129 V147") +
        tlEdge("e4", "M114 173 V191") + tlEdge("e5", "M114 217 V235") +
        tlEdge("eloop", "M57 260 H16 V89 H111", "No", 35, 252, "no") +
        tlEdge("eyes", "M171 260 H190", "Yes", 180, 251, "yes") +
        tlEdge("e6", "M246 274 V290") + tlEdge("e7", "M246 318 V330") +
        tlTerm("n0", 114, 18, 82, 26, "START") + tlProc("n1", 114, 63, 150, 28, "total ← 0, count ← 0") +
        tlIO("n2", 114, 115, 130, 28, "INPUT mark") + tlProc("n3", 114, 160, 148, 26, "total ← total + mark") +
        tlProc("n4", 114, 204, 138, 26, "count ← count + 1") + tlDec("n5", 114, 260, 114, 50, "count = 5 ?") +
        tlProc("n6", 246, 260, 110, 28, "avg ← total / 5") + tlIO("n7", 246, 304, 118, 28, "OUTPUT average") +
        tlTerm("n8", 246, 342, 76, 24, "END")
      )
    }
  };

  var FPC_ICO_HOW = "<svg viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><circle cx='10' cy='10' r='7.5'/><polygon points='13.2,6.8 11.4,11.4 6.8,13.2 8.6,8.6' fill='currentColor' stroke='none'/></svg>";
  var FPC_ICO_ENR = "<svg viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M10 2.5l1.9 4.6 4.9.5-3.7 3.2 1.1 4.8L10 13.1l-4.2 2.5 1.1-4.8-3.7-3.2 4.9-.5z'/></svg>";

  B.flowpair = function (b) {
    var src = (b.id && (FP_EXTRA[b.id] || TL_PROBS[b.id])) || null;
    var w = h("div", "fpc rv" + (b.onlyNotes ? " fpc-notes-only" : ""));
    w.setAttribute("role", "region");
    w.setAttribute("aria-label", b.title || (src && src.name) || "Flowchart and pseudocode");

    if (!b.onlyNotes && src) {
      var head = h("div", "fpc-head");
      var titleText = b.title || src.name;
      var tagText = b.tag || src.tag || "";
      head.innerHTML =
        "<div class='fpc-hleft'>" +
          "<span class='fpc-k'>Flowchart &amp; pseudocode</span>" +
          "<h4 class='fpc-title'>" + esc(titleText) + "</h4>" +
        "</div>" +
        (tagText ? "<span class='fpc-badge'>" + esc(tagText) + "</span>" : "");
      add(w, head);

      var body = h("div", "fpc-body");
      var fcPanel = h("div", "fpc-panel fpc-fc-panel");
      fcPanel.innerHTML = "<div class='fpc-pbar'><span class='fpc-plbl'>Flowchart</span><span class='fpc-pchip'>ISO 5807</span></div><div class='fpc-svg-box'>" + src.svg + "</div>";

      var codeLines = b.code || src.code || [];
      var codePanel = h("div", "fpc-panel fpc-code-panel");
      codePanel.innerHTML =
        "<div class='fpc-code-shell'>" +
          "<div class='fpc-code-bar'><span class='fpc-dots' aria-hidden='true'><i></i><i></i><i></i></span><span class='fpc-plbl'>Pseudocode</span><span class='fpc-clines'>" + codeLines.length + " lines</span></div>" +
          "<div class='ps-code fpc-code'>" +
            codeLines.map(function (ln, li) {
              return "<div class='ps-ln'><span class='ps-num'>" + (li + 1) + "</span><code>" + tlKw(ln) + "</code></div>";
            }).join("") +
          "</div>" +
        "</div>";

      add(body, fcPanel, codePanel);
      add(w, body);
    }

    var hasHow = Array.isArray(b.how) && b.how.length;
    var hasEnrich = Array.isArray(b.enrich) && b.enrich.length;
    if (hasHow || hasEnrich) {
      var notesGrid = h("div", "fpc-notes" + (hasHow && hasEnrich ? " two" : ""));
      if (hasHow) {
        var howBox = h("div", "fpc-note fpc-how");
        howBox.innerHTML =
          "<div class='fpc-nhead'>" +
            "<span class='fpc-nico'>" + FPC_ICO_HOW + "</span>" +
            "<div class='fpc-ntitle'><b>How it works</b><span>Step-by-step walkthrough</span></div>" +
            (b.onlyNotes && b.tag ? "<span class='fpc-nbadge'>" + esc(b.tag) + "</span>" : "") +
          "</div>" +
          "<ol class='fpc-list fpc-steps'>" + b.how.map(function (it, idx) {
            return "<li><span class='fpc-snum' aria-hidden='true'>" + (idx + 1) + "</span><span>" + notes(it) + "</span></li>";
          }).join("") + "</ol>" +
          (b.say ? "<div class='fpc-say'><span class='fpc-say-tag'>Say it</span><p><i>" + notes(b.say) + "</i></p></div>" : "");
        add(notesGrid, howBox);
      }
      if (hasEnrich) {
        var enrBox = h("div", "fpc-note fpc-enrich");
        enrBox.innerHTML =
          "<div class='fpc-nhead'>" +
            "<span class='fpc-nico'>" + FPC_ICO_ENR + "</span>" +
            "<div class='fpc-ntitle'><b>Enrich it</b><span>Edge cases, accuracy &amp; extensions</span></div>" +
          "</div>" +
          "<ul class='fpc-list fpc-sparks'>" + b.enrich.map(function (it) {
            return "<li><span class='fpc-spark' aria-hidden='true'>✦</span><span>" + notes(it) + "</span></li>";
          }).join("") + "</ul>";
        add(notesGrid, enrBox);
      }
      add(w, notesGrid);
    }

    return w;
  };


  /* ================================================================== narration: telling a unit in pictures
     Made for the Arabic courses (National Culture), whose units are told, not drilled. Both blocks work in either
     direction and follow the site's themes. */

  /* ---- a story on paper: one sheet per moment, pegged on a line like prints drying in a darkroom. As the reader
     scrolls, the stage stays on screen and the line runs sideways, bringing each sheet to the middle in turn. Each
     sheet rests there for a while before the next one comes (so the sheets never flash past), swings on its peg as
     the line moves and settles when it stops, every sheet at its own pace. The string sags between the pegs, and the
     scraps and the big date behind drift at their own speeds (parallax). The dates under the stage, the arrows
     beside them and the arrow keys move along the line. With less motion (prefers-reduced-motion), or where the
     stage cannot stay on screen, the sheets are simply a column of flat pages.
     { t: "paperstory", label?, items: [{ tag?, title, html }] }   tag: a date or a short mark, shown big behind */
  /* the text of some HTML, for labels */
  function plainOf(html) { var d = document.createElement("div"); d.innerHTML = String(html || ""); return d.textContent.replace(/\s+/g, " ").trim(); }
  var PP_TILT = [-1.6, 1.2, -0.8, 1.8, -1.2, 0.6];
  B.paperstory = function (b) {
    var items = b.items || [], n = items.length;
    var w = h("div", "pp rv"), track = h("div", "pp-track"), steps = h("div", "pp-steps");
    var stage = h("div", "pp-stage"), desk = h("ol", "pp-desk"), rail = h("div", "pp-rail"), dots = h("div", "pp-dots");
    w.setAttribute("role", "group");
    w.setAttribute("aria-label", b.label || "A story in pages");
    if (b.label) add(w, h("p", "pp-label", b.label));
    var bg = h("div", "pp-bg");
    bg.setAttribute("aria-hidden", "true");
    /* each scrap stays inside the stage: --x plus its width (at most 20% of the stage, scaled and turned) < 100% */
    bg.innerHTML = "<i class='pp-scrap' style='--x:5%;--y:14%;--s:1.1;--r:-14deg;--sp:90'></i>" +
      "<i class='pp-scrap' style='--x:70%;--y:8%;--s:.8;--r:22deg;--sp:150'></i>" +
      "<i class='pp-scrap' style='--x:72%;--y:66%;--s:1;--r:-8deg;--sp:60'></i>" +
      "<i class='pp-scrap' style='--x:4%;--y:72%;--s:.7;--r:30deg;--sp:180'></i>" +
      "<b class='pp-big'></b>";
    var NS = "http://www.w3.org/2000/svg", line = document.createElementNS(NS, "svg"), string = document.createElementNS(NS, "path");
    line.setAttribute("class", "pp-string"); line.setAttribute("aria-hidden", "true");
    line.appendChild(string);
    var hangs = [], sheets = items.map(function (it, i) {
      var li = h("li", "pp-hang"), sh = h("div", "pp-sheet");
      sh.innerHTML = (it.tag ? "<span class='pp-tag'>" + it.tag + "</span>" : "") + "<h4 class='pp-h'>" + it.title + "</h4>" +
        "<div class='pp-text'>" + it.html + "</div>";
      add(li, h("i", "pp-peg"), sh);
      li.querySelector(".pp-peg").setAttribute("aria-hidden", "true");
      add(desk, li);
      hangs.push(li);
      var dot = button("pp-dot", it.tag ? "<span>" + it.tag + "</span>" : "<span>" + (i + 1) + "</span>");
      dot.setAttribute("aria-label", plainOf(it.title));
      dot.addEventListener("click", function () { go(i); });
      add(dots, dot);
      return sh;
    });
    var prevB = button("pp-arrow pp-prev", svg("chevron")), nextB = button("pp-arrow pp-next", svg("chevron"));
    prevB.setAttribute("aria-label", "Previous"); nextB.setAttribute("aria-label", "Next");
    add(rail, prevB, dots, nextB);
    add(stage, bg, line, desk, rail);
    add(track, stage, steps);
    add(w, track);

    var cur = -1, big = bg.querySelector(".pp-big");
    function show(k) {
      if (k === cur) return;
      cur = k;
      hangs.forEach(function (li, i) {
        li.classList.toggle("on", i === k);
        if (i === k) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      });
      each(dots.children, function (d, i) { d.classList.toggle("on", i === k); d.classList.toggle("seen", i < k); });
      /* on a phone the dates scroll sideways in one row: bring the current one to the middle */
      var dt = dots.children[k];
      if (dt && dots.scrollWidth > dots.clientWidth) {
        var a = dt.getBoundingClientRect(), c = dots.getBoundingClientRect();
        dots.scrollBy({ left: (a.left + a.width / 2) - (c.left + c.width / 2), behavior: "smooth" });
      }
      prevB.disabled = k === 0; nextB.disabled = k === n - 1;
      big.classList.remove("in"); void big.offsetWidth;
      big.textContent = items[k] && items[k].tag ? plainOf(items[k].tag) : "";
      big.classList.add("in");
    }

    /* flat: a column of pages; chosen once, when the page is built */
    var flat = reduce || n < 2 || !window.IntersectionObserver || !(window.CSS && CSS.supports && CSS.supports("position", "sticky"));
    if (flat) {
      w.classList.add("pp-flat");
      hangs.forEach(function (li) { li.classList.add("on"); });
      return w;
    }
    w.classList.add("pp-line");
    steps.style.setProperty("--pp-n", n - 1);
    var rtl = S.lang === "ar" || document.documentElement.dir === "rtl", dir = rtl ? -1 : 1;
    /* the sizes, measured once and again when the window changes */
    var W = 0, step = 0, pegY = 0, stickTop = 66;
    function measure() {
      W = stage.clientWidth;
      var sw = hangs[0].offsetWidth || W * 0.7;
      step = sw + Math.max(26, W * 0.05);
      pegY = desk.offsetTop - 4;
      stickTop = parseFloat(getComputedStyle(stage).top) || 66;
      line.setAttribute("viewBox", "0 0 " + W + " " + stage.clientHeight);
    }
    /* where the reader is: 0 at the first sheet, n - 1 at the last. Each sheet holds the middle for the middle of
       its stretch of scrolling; the line moves only between (an S-shaped ease). */
    function scrolled() {
      var r = track.getBoundingClientRect(), span = r.height - stage.offsetHeight;
      var t = span > 0 ? Math.max(0, Math.min(1, (stickTop - r.top) / span)) * (n - 1) : 0;
      var i = Math.min(n - 2, Math.floor(t)), f = t - i, e = Math.max(0, Math.min(1, (f - 0.3) / 0.4));
      return i + e * e * (3 - 2 * e);
    }
    /* each sheet is a pendulum on its peg: pushed by how fast the line runs, damped, and a little slower or quicker
       than its neighbours, so the sheets never swing in step */
    var pos = 0, last = 0, ang = items.map(function () { return 0; }), vel = ang.slice(), rate = items.map(function (_, i) { return 5.2 + ((i * 7) % 5) * 0.55; });
    var running = false, near = false, tPrev = 0;
    function draw() {
      var pts = [];
      hangs.forEach(function (li, i) {
        var d = i - pos, ad = Math.abs(d);
        if (ad > 2.3) { li.style.visibility = "hidden"; return; }
        li.style.visibility = "";
        var x = d * step * dir, y = Math.min(ad, 1.5) * 16, s = 1 - Math.min(ad, 1.5) * 0.12;
        var tilt = PP_TILT[i % PP_TILT.length] * Math.min(ad, 1) * 2 + ang[i];
        li.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) rotate(" + tilt.toFixed(2) + "deg) scale(" + s.toFixed(3) + ")";
        li.style.opacity = (1 - Math.min(ad, 2) * 0.28).toFixed(2);
        pts.push([W / 2 + x, pegY + y]);
      });
      /* the string: in from the edge, through every peg on screen, sagging between them */
      pts.sort(function (a, c) { return a[0] - c[0]; });
      var p = "M-20 " + (pegY - 18), px = -20, py = pegY - 18;
      pts.concat([[W + 20, pegY - 18]]).forEach(function (q) {
        var sag = Math.min(46, Math.abs(q[0] - px) * 0.14);
        p += " Q" + ((px + q[0]) / 2).toFixed(1) + " " + (Math.max(py, q[1]) + sag).toFixed(1) + " " + q[0].toFixed(1) + " " + q[1].toFixed(1);
        px = q[0]; py = q[1];
      });
      string.setAttribute("d", p);
      stage.style.setProperty("--p", (pos / (n - 1)).toFixed(3));
    }
    function tick(now) {
      var dt = Math.min(0.05, Math.max(0.001, ((now || 0) - tPrev) / 1000)); tPrev = now || 0;
      pos = scrolled();
      var v = (pos - last) * step * dir / dt; last = pos;
      var push = Math.max(-9, Math.min(9, v * 0.006)), busy = Math.abs(v) > 1;
      for (var i = 0; i < n; i++) {
        var k = rate[i];
        vel[i] += (-k * k * (ang[i] - push) - 2 * 0.3 * k * vel[i]) * dt;
        ang[i] += vel[i] * dt;
        if (Math.abs(ang[i] - push) > 0.05 || Math.abs(vel[i]) > 0.2) busy = true; else { ang[i] = push; vel[i] = 0; }
      }
      draw();
      show(Math.round(pos));
      if (busy && near) requestAnimationFrame(tick); else running = false;
    }
    function kick() { if (near && !running) { running = true; tPrev = performance.now(); requestAnimationFrame(tick); } }
    /* a date, an arrow or an arrow key: scroll to the middle of that sheet's stretch */
    function go(i) {
      i = Math.max(0, Math.min(n - 1, i));
      var r = track.getBoundingClientRect(), span = r.height - stage.offsetHeight;
      window.scrollTo({ top: window.pageYOffset + r.top - stickTop + span * i / (n - 1), behavior: "smooth" });
    }
    prevB.addEventListener("click", function () { go(cur - 1); });
    nextB.addEventListener("click", function () { go(cur + 1); });
    stage.tabIndex = 0;
    stage.addEventListener("keydown", function (e) {
      var fwd = rtl ? "ArrowLeft" : "ArrowRight", back = rtl ? "ArrowRight" : "ArrowLeft";
      if (e.key === fwd) { go(cur + 1); e.preventDefault(); } else if (e.key === back) { go(cur - 1); e.preventDefault(); }
    });
    new IntersectionObserver(function (es) { near = es[0].isIntersecting; if (near) { measure(); kick(); } }, { rootMargin: "200px 0px" }).observe(track);
    window.addEventListener("scroll", kick, { passive: true });
    var rT;
    window.addEventListener("resize", function () { clearTimeout(rT); rT = setTimeout(function () { measure(); kick(); }, 120); });
    show(0);
    requestAnimationFrame(function () { measure(); draw(); });
    return w;
  };

  /* ---- levels inside levels: rings, the innermost first. Tap a ring (or its name) to read about it; the rings
     ripple outward when they come into view.
     { t: "rings", label?, items: [{ name, html }] }   two to four items, innermost first */
  B.rings = function (b) {
    var items = (b.items || []).slice(0, 4), n = items.length;
    var w = h("div", "rg rv"), stage = h("div", "rg-stage"), names = h("div", "rg-names"), card = h("div", "rg-card");
    card.setAttribute("aria-live", "polite");
    if (b.label) add(w, h("p", "rg-label", b.label));
    var rings = [], tabs = [];
    /* the outermost ring first in the page, so the inner ones sit above it and take their own taps */
    for (var j = n - 1; j >= 0; j--) (function (i) {
      var r = button("rg-ring", "<span class='rg-in'>" + items[i].name + "</span>");
      r.style.setProperty("--size", (34 + (66 * i) / Math.max(1, n - 1)).toFixed(1) + "%");
      r.style.setProperty("--i", i);
      r.dataset.i = i;
      r.setAttribute("aria-label", plainOf(items[i].name));
      r.addEventListener("click", function () { pick(i); });
      rings[i] = r;
      add(stage, r);
    })(j);
    items.forEach(function (it, i) {
      var t = button("rg-name", "<i>" + (i + 1) + "</i>" + it.name);
      t.addEventListener("click", function () { pick(i); });
      tabs.push(t);
      add(names, t);
    });
    function pick(i) {
      rings.forEach(function (r, k) { r.classList.toggle("on", k === i); });
      tabs.forEach(function (t, k) { t.classList.toggle("on", k === i); t.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      card.innerHTML = "<h5>" + items[i].name + "</h5><div>" + items[i].html + "</div>";
      card.classList.remove("in"); void card.offsetWidth; card.classList.add("in");
    }
    add(w, h("div", "rg-wrap", null), names, card);
    add(w.querySelector(".rg-wrap"), stage);
    if (n) pick(0);
    return w;
  };
  /* ------------------------------------------------------------------ number-systems lab blocks (4.1)
     wild:      numbers as they appear in real places (a style sheet, a router label, a terminal, a textbook, code).
                Guess the system, then the answer opens with the allowed digits lit up and a live tool to play with.
     placewalk: place value, step by step: positions from 0 on the right, place values, digit × place value, sum. */

  /* run fn once, the first time el is on screen (at once where there is no IntersectionObserver) */
  function nlSeen(el, fn, margin) {
    if (!("IntersectionObserver" in window)) { setTimeout(fn, 0); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } });
    }, { rootMargin: margin || "0px 0px -15% 0px" });
    io.observe(el);
  }
  /* type text into el, one character at a time */
  function nlType(el, text, speed, done) {
    if (reduce) { el.textContent = text; if (done) done(); return; }
    var i = 0;
    el.textContent = "";
    (function step() {
      el.textContent = text.slice(0, ++i);
      if (i < text.length) setTimeout(step, speed || 55); else if (done) done();
    })();
  }
  var NL_SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  function nlSup(n) { return String(n).split("").map(function (c) { return NL_SUP[c]; }).join(""); }
  var NL_SYS = {
    dec: { name: "Decimal", base: 10, digits: "0123456789" },
    bin: { name: "Binary", base: 2, digits: "01" },
    oct: { name: "Octal", base: 8, digits: "01234567" },
    hex: { name: "Hexadecimal", short: "Hex", base: 16, digits: "0123456789ABCDEF" }
  };
  function nlHex2(v) { return ("0" + v.toString(16).toUpperCase()).slice(-2); }

  /* ---- the context each number is seen in */
  function nlStage(it) {
    var st = h("div", "nw-stage nw-s-" + it.kind), v = esc(it.value);
    if (it.kind === "css") {
      st.innerHTML = "<div class='nw-win'><div class='nw-tb'><i></i><i></i><i></i><span>style.css</span></div>" +
        "<pre class='nw-code'><span class='nw-sel'>.header</span> {\n  <span class='nw-prop'>background</span>: <span class='nw-val nw-type' data-v='" + v + "'></span><span class='nw-sw'></span>;\n}</pre></div>";
    } else if (it.kind === "router") {
      st.innerHTML = "<div class='nw-label'><div class='nw-lb-top'>" + svg("wifi") + "<b>Wi-Fi router</b></div>" +
        "<div class='nw-lb-row'><span>IP address</span><b class='nw-val nw-type' data-v='" + v + "'></b></div>" +
        "<div class='nw-lb-code' aria-hidden='true'>" + new Array(29).join("<i></i>") + "</div></div>";
    } else if (it.kind === "terminal") {
      st.innerHTML = "<div class='nw-win nw-term'><div class='nw-tb'><i></i><i></i><i></i><span>Terminal</span></div>" +
        "<pre class='nw-code'><span class='nw-pr'>$</span> <span class='nw-type' data-v='" + v + " app.sh'></span><span class='nw-cur'></span>\n<span class='nw-out'></span></pre></div>";
    } else if (it.kind === "book") {
      st.innerHTML = "<div class='nw-page'><div class='nw-pg-l'><i></i><i></i><i style='width:72%'></i></div>" +
        "<p class='nw-val nw-type nw-bk' data-v='" + v + "'></p><div class='nw-pg-l'><i style='width:84%'></i><i></i><i style='width:58%'></i></div></div>";
    } else {
      st.innerHTML = "<div class='nw-win'><div class='nw-tb'><i></i><i></i><i></i><span class='nw-tabs'><b class='on'>main.c</b><b>main.py</b></span></div>" +
        "<pre class='nw-code'><span class='nw-c'><span class='nw-kw'>int</span> x = <span class='nw-val nw-type' data-v='" + v + "'></span>;</span>" +
        "<span class='nw-py' hidden>x = <span class='nw-val'>" + v + "</span></span></pre></div>";
      var tabs = st.querySelectorAll(".nw-tabs b");
      each(tabs, function (t, k) {
        t.addEventListener("click", function () {
          each(tabs, function (x, j) { x.classList.toggle("on", j === k); });
          st.querySelector(".nw-c").hidden = k !== 0;
          st.querySelector(".nw-py").hidden = k !== 1;
        });
      });
    }
    return st;
  }

  /* ---- the allowed digits of the right system, with the digits this number uses lit up */
  function nlSyncStrip(strip, sys, value, live) {
    if (!strip) return;
    var S = NL_SYS[sys], used = {};
    String(value).toUpperCase().replace(/^0X|^#/, "").split("").forEach(function (c) { if (S.digits.indexOf(c) !== -1) used[c] = true; });
    if (live) strip.classList.add("live");
    each(strip.querySelectorAll(".nw-st-d i"), function (el) {
      el.classList.toggle("u", !!used[el.textContent]);
    });
  }
  function nlStrip(sys, value) {
    var S = NL_SYS[sys], strip = h("div", "nw-strip");
    add(strip, h("span", "nw-st-l", "Base " + S.base + " uses"));
    var row = h("span", "nw-st-d");
    S.digits.split("").forEach(function (c, i) { add(row, h("i", null, c)).lastChild.style.setProperty("--d", i * 45 + "ms"); });
    add(strip, row);
    nlSyncStrip(strip, sys, value, false);
    return strip;
  }

  /* ---- the live tool for each kind of number */
  function nlToolCss(it, card, strip) {
    var m = it.value.match(/[0-9A-F]{6}/i), v = m ? m[0] : "1F4E79";
    var ch = [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
    var t = h("div", "nw-tool nw-mix");
    var names = ["Red", "Green", "Blue"], rows = [];
    var big = h("div", "nw-mx-top");
    add(t, big);
    names.forEach(function (nm, k) {
      var r = h("label", "nw-mx-row nw-c" + k, "<span class='nw-mx-n'>" + nm + "</span><b class='nw-mx-h'></b><input type='range' min='0' max='255' step='1'><span class='nw-mx-d'></span>");
      var inp = r.querySelector("input");
      inp.value = ch[k];
      inp.setAttribute("aria-label", nm + ", 0 to 255");
      inp.addEventListener("input", function () { ch[k] = +inp.value; draw(true); });
      rows.push(r);
      add(t, r);
    });
    add(t, h("p", "nw-tip", "Each pair of hex digits is one colour: from <b>00</b> (0, none) to <b>FF</b> (255, full)."));
    function draw(live) {
      var code = "#" + ch.map(nlHex2).join("");
      big.innerHTML = "<span class='nw-mx-sw' style='background:" + code + "'></span><span><code>" + code.slice(0, 1) + "<b class='nw-c0'>" + nlHex2(ch[0]) + "</b><b class='nw-c1'>" + nlHex2(ch[1]) + "</b><b class='nw-c2'>" + nlHex2(ch[2]) + "</b></code><small>rgb(" + ch.join(", ") + ")</small></span>";
      rows.forEach(function (r, k) {
        r.querySelector(".nw-mx-h").textContent = nlHex2(ch[k]);
        r.querySelector(".nw-mx-d").textContent = "= " + ch[k];
        r.style.setProperty("--p", (ch[k] / 255 * 100) + "%");
      });
      var val = card.querySelector(".nw-stage .nw-val"), sw = card.querySelector(".nw-sw");
      if (val) val.textContent = code;
      if (sw) sw.style.background = code;
      if (live) nlSyncStrip(strip, "hex", code, true);
    }
    draw(false);
    return t;
  }
  function nlToolRouter(it) {
    var t = h("div", "nw-tool nw-ip"), parts = it.value.split(".");
    var row = h("div", "nw-ip-row");
    parts.forEach(function (p, k) {
      if (k) add(row, h("span", "nw-ip-dot", "."));
      add(row, h("span", "nw-ip-p", "<b>" + esc(p) + "</b><small>number " + (k + 1) + "</small>")).lastChild.style.setProperty("--d", k * 140 + "ms");
    });
    add(t, row, h("p", "nw-tip", "Four ordinary decimal numbers, separated by dots. No letters, no prefix: every digit is from 0 to 9."));
    return t;
  }
  function nlToolTerminal(it, card, strip) {
    var m = it.value.match(/\d{3}/), start = m ? m[0] : "755";
    var who = ["Owner", "Group", "Others"], bits = [["r", "read", 4], ["w", "write", 2], ["x", "run", 1]];
    var val = start.split("").map(Number);
    var t = h("div", "nw-tool nw-perm"), grid = h("div", "nw-pm-grid"), cmd = h("p", "nw-pm-cmd");
    var cols = who.map(function (nm, k) {
      var col = h("div", "nw-pm-col", "<span class='nw-pm-who'>" + nm + "</span><b class='nw-pm-dig'></b>");
      var btns = bits.map(function (b) {
        var x = button("nw-pm-b", "<i>" + b[0] + "</i><span>" + b[1] + "</span><small>" + b[2] + "</small>");
        x.addEventListener("click", function () { val[k] ^= b[2]; draw(true, k); });
        add(col, x);
        return x;
      });
      add(col, h("span", "nw-pm-bin"));
      add(grid, col);
      return { col: col, btns: btns };
    });
    add(t, grid, cmd, h("p", "nw-tip", "Each octal digit is the sum of three permissions: read = 4, write = 2, run = 1. So one octal digit is three bits (0–7)."));
    function draw(anim, k) {
      var code = val.join(""), rwx = "-";
      cols.forEach(function (c, i) {
        var d = c.col.querySelector(".nw-pm-dig");
        d.textContent = val[i];
        if (anim && i === k && !reduce) { d.classList.remove("nw-bump"); void d.offsetWidth; d.classList.add("nw-bump"); }
        c.btns.forEach(function (x, j) { var on = !!(val[i] & bits[j][2]); x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); rwx += on ? bits[j][0] : "-"; });
        c.col.querySelector(".nw-pm-bin").textContent = ("00" + val[i].toString(2)).slice(-3);
      });
      cmd.innerHTML = "<span class='nw-pr'>$</span> chmod <b>" + code + "</b> app.sh <span class='nw-pm-ls'>" + rwx + "</span>";
      var typed = card.querySelector(".nw-stage .nw-type");
      if (typed && anim) typed.textContent = "chmod " + code + " app.sh";
      var out = card.querySelector(".nw-out");
      if (out) out.innerHTML = "<span class='nw-pr'>$</span> ls -l app.sh\n" + rwx + "  app.sh";
      if (anim) nlSyncStrip(strip, "oct", code, true);
    }
    draw(false);
    return t;
  }
  function nlToolBook(it) {
    var bytes = it.value.split(/\s+/), t = h("div", "nw-tool nw-dec");
    var rows = bytes.map(function (by) {
      var r = h("div", "nw-dc-row"), cells = h("span", "nw-dc-bits"), n = parseInt(by, 2);
      by.split("").forEach(function (c, i) { add(cells, h("i", c === "1" ? "on" : null, "<small>" + Math.pow(2, 7 - i) + "</small>" + c)); });
      add(r, cells, h("span", "nw-dc-eq", "= <b>" + n + "</b>"), h("span", "nw-dc-ch", "<b>" + esc(String.fromCharCode(n)) + "</b>"));
      add(t, r);
      return r;
    });
    var go = button("btn sm nw-dc-go", "Decode the bytes");
    add(t, go, h("p", "nw-tip", "Groups of eight bits are bytes. As text (ASCII, Lecture 4.2), 72 is <b>H</b> and 105 is <b>i</b>."));
    go.addEventListener("click", function () {
      go.disabled = true;
      rows.forEach(function (r, k) { setTimeout(function () { r.classList.add("done"); }, reduce ? 0 : k * 700); });
      setTimeout(function () { t.classList.add("read"); go.textContent = "“" + rows.map(function (r) { return r.querySelector(".nw-dc-ch b").textContent; }).join("") + "”"; }, reduce ? 0 : rows.length * 700);
    });
    return t;
  }
  function nlToolCode(it) {
    var digits = it.value.replace(/^0x/i, "").toUpperCase().split(""), n = digits.length, t = h("div", "nw-tool nw-x");
    var row = h("div", "nw-x-row"), sum = h("p", "nw-x-sum"), step = 0;
    add(row, h("span", "nw-x-pre", "<b>0x</b><small>means hex</small>"));
    var cells = digits.map(function (d, i) {
      var p = n - 1 - i, v = parseInt(d, 16);
      return add(row, h("span", "nw-x-d", "<b>" + d + "</b><small>" + (v > 9 ? d + " = " + v : "&nbsp;") + "</small><em>× 16" + nlSup(p) + "</em><strong>" + (v * Math.pow(16, p)).toLocaleString("en-US") + "</strong>")).lastChild;
    });
    var next = button("btn sm nw-x-go", "Show the next step");
    add(t, row, sum, next);
    sum.setAttribute("aria-live", "polite");
    function draw() {
      cells.forEach(function (c, i) { c.classList.toggle("lit", i >= n - step); });
      var on = digits.map(function (d, i) { return i >= n - step ? parseInt(d, 16) * Math.pow(16, n - 1 - i) : null; }).filter(function (x) { return x !== null; });
      var total = digits.reduce(function (a, d, i) { return a + parseInt(d, 16) * Math.pow(16, n - 1 - i); }, 0);
      sum.innerHTML = step === 0 ? "Start on the right: each place is worth 16 times the place to its right." :
        on.map(function (x) { return x.toLocaleString("en-US"); }).join(" + ") + (step === n ? " = <b>" + total.toLocaleString("en-US") + "</b> in decimal" : " + …");
      next.textContent = step === n ? "Start again" : "Show the next step";
    }
    next.addEventListener("click", function () { step = step === n ? 0 : step + 1; draw(); });
    draw();
    return t;
  }

  B.wild = function (b) {
    var w = h("div", "nw"), count = tally(w, b.items.length);
    var list = h("div", "nw-list");
    add(w, list);
    w.insertBefore(list, w.firstChild);
    b.items.forEach(function (it, i) {
      var card = h("article", "nw-card rv nw-k-" + it.kind);
      card.style.setProperty("--d", Math.min(i * 70, 400) + "ms");
      var head = h("header", "nw-head", "<span class='nw-n'>" + (i + 1) + "</span><span class='nw-where'>" + it.where + "</span>");
      var stage = nlStage(it);
      var guess = h("div", "nw-guess", "<span class='nw-g-l'>Which system?</span>");
      var opts = h("div", "nw-g-o");
      ["dec", "bin", "oct", "hex"].forEach(function (k) {
        var x = button("nw-g-b", NL_SYS[k].short || NL_SYS[k].name);
        x.dataset.k = k;
        x.addEventListener("click", function () { choose(k); });
        add(opts, x);
      });
      var skip = button("nw-g-skip", "Show answer");
      skip.addEventListener("click", function () { choose(null); });
      add(guess, opts, skip);
      var ans = h("div", "nw-ans");
      ans.hidden = true;
      var verdict = h("p", "nw-verdict");
      verdict.setAttribute("aria-live", "polite");
      add(card, head, stage, guess, verdict, ans);
      add(list, card);
      var done = false;
      function choose(k) {
        if (done) return;
        done = true;
        var ok = k === it.answer;
        each(opts.children, function (x) {
          x.disabled = true;
          if (x.dataset.k === it.answer) x.classList.add("right");
          else if (x.dataset.k === k) x.classList.add("wrong");
        });
        skip.hidden = true;
        card.classList.add(k === null ? "shown" : ok ? "ok" : "no");
        verdict.innerHTML = k === null ? "" : ok ? svg("check") + "<span>Right!</span>" : "<span>Not quite: it is <b>" + NL_SYS[it.answer].name.toLowerCase() + "</b>.</span>";
        count(ok); /* a skipped card counts as not guessed */
        ans.innerHTML = "<p class='nw-a'>" + notes(it.a) + "</p>";
        var strip = nlStrip(it.answer, it.kind === "terminal" ? (it.value.match(/\d+/) || [""])[0] : it.value);
        add(ans, strip);
        var tool = it.kind === "css" ? nlToolCss(it, card, strip) : it.kind === "router" ? nlToolRouter(it) : it.kind === "terminal" ? nlToolTerminal(it, card, strip) :
          it.kind === "book" ? nlToolBook(it) : nlToolCode(it);
        add(ans, h("p", "nw-try", svg("play") + "<span>" + (it.kind === "css" ? "Mix your own colour" : it.kind === "router" ? "Four numbers, one address" :
          it.kind === "terminal" ? "Switch the permissions" : it.kind === "book" ? "Read the bits" : "Expand the hex number") + "</span>"), tool);
        ans.hidden = false;
        if (!reduce) { ans.classList.remove("in"); void ans.offsetWidth; ans.classList.add("in"); }
      }
      /* the number types itself in when the card comes on screen */
      nlSeen(card, function () {
        var typed = stage.querySelector(".nw-type"), sw = stage.querySelector(".nw-sw");
        if (!typed) return;
        nlType(typed, typed.dataset.v, it.kind === "book" ? 40 : 65, function () {
          if (sw) sw.style.background = it.value;
          var cur = stage.querySelector(".nw-cur");
          if (cur) cur.classList.add("idle");
        });
      });
    });
    return w;
  };

  /* ---- place value, step by step */
  B.placewalk = function (b) {
    var w = h("div", "pw rv"), k = 0, step = 0, timer = 0, auto = false;
    var tabs = h("div", "pw-tabs"), stage = h("div", "pw-stage"), say = h("p", "pw-say"), sum = h("div", "pw-sum");
    var ctrl = h("div", "pw-ctrl"), back = button("pw-btn", "← Back"), play = button("pw-btn pw-play", ""), fwd = button("pw-btn pw-pri", "Next step →");
    var dots = h("div", "pw-dots");
    say.setAttribute("aria-live", "polite");
    tabs.setAttribute("role", "tablist");
    b.items.forEach(function (it, i) {
      var t = button("pw-tab", "<span>" + (it.label || ({ 2: "Binary", 8: "Octal", 10: "Decimal", 16: "Hex" })[it.base] + " (base " + it.base + ")") + "</span><b>" + esc(it.value) + "</b>");
      t.setAttribute("role", "tab");
      t.addEventListener("click", function () { stopAuto(); k = i; step = 0; build(); draw(); });
      add(tabs, t);
    });
    add(ctrl, back, play, fwd);
    add(w, tabs, stage, sum, say, dots, ctrl);
    var STEPS = 5;
    for (var d = 0; d < STEPS; d++) add(dots, h("i"));
    function cur() { return b.items[k]; }
    function digitVal(c) { return parseInt(c, 16); }
    var cols = [];
    function build() {
      var it = cur(), ds = it.value.toUpperCase().split(""), n = ds.length;
      stage.innerHTML = "";
      stage.style.setProperty("--n", n);
      var rowLab = h("div", "pw-lab", "<span class='pw-l1'>position</span><span class='pw-l2'>place value</span><span class='pw-l3'>digit</span><span class='pw-l4'>digit × place value</span>");
      add(stage, rowLab);
      cols = ds.map(function (c, i) {
        var p = n - 1 - i, pv = Math.pow(it.base, p), v = digitVal(c);
        var col = h("div", "pw-col" + (v === 0 ? " zero" : ""),
          "<span class='pw-pos'>" + p + "</span>" +
          "<span class='pw-pv'><em>" + it.base + nlSup(p) + "</em><b>" + pv.toLocaleString("en-US") + "</b></span>" +
          "<span class='pw-dig'><b>" + c + "</b>" + (v > 9 ? "<small>" + c + " = " + v + "</small>" : "") + "</span>" +
          "<span class='pw-prod'><em>" + v + " × " + pv.toLocaleString("en-US") + "</em><b>" + (v * pv).toLocaleString("en-US") + "</b></span>");
        col.style.setProperty("--r", (n - 1 - i) * 120 + "ms");
        add(stage, col);
        return { col: col, v: v, pv: pv };
      });
      each(tabs.children, function (t, i) { t.classList.toggle("on", i === k); t.setAttribute("aria-selected", i === k ? "true" : "false"); });
    }
    function line() {
      var it = cur();
      return cols.map(function (c) { return c.v + " × " + c.pv.toLocaleString("en-US"); }).join(" + ");
    }
    function total() { return cols.reduce(function (a, c) { return a + c.v * c.pv; }, 0); }
    function draw() {
      var it = cur(), n = cols.length;
      stage.className = "pw-stage s" + step;
      var texts = [
        "<b>" + esc(it.value) + "</b> in base " + it.base + " has " + n + " digits. Each digit sits in a <b>position</b>.",
        "Count the positions from <b>0</b>, starting on the <b>right</b>.",
        "Each position has a <b>place value</b>: the base (" + it.base + ") to the power of the position" + (it.base === 2 ? ". In binary, each place value is twice the one to its right." : "."),
        "Multiply each digit by its place value." + (it.base === 16 && /[A-F]/.test(it.value.toUpperCase()) ? " In hex, the letters are values: A = 10 … F = 15." : ""),
        "Add the results: " + line() + " = <b>" + total().toLocaleString("en-US") + "</b>" + (it.base !== 10 ? " in decimal." : ".")
      ];
      say.innerHTML = texts[step];
      sum.innerHTML = step < 4 ? "" : "<span>" + cols.filter(function (c) { return true; }).map(function (c) { return "<i" + (c.v ? "" : " class='z'") + ">" + (c.v * c.pv).toLocaleString("en-US") + "</i>"; }).join("<em>+</em>") + "<em>=</em><b class='pw-tot'>" + total().toLocaleString("en-US") + "</b>" + (it.base !== 10 ? "<small>in decimal</small>" : "") + "</span>";
      if (step === 4 && !reduce) { var tt = sum.querySelector(".pw-tot"); if (tt) countUp(tt, total()); }
      each(dots.children, function (x, i) { x.classList.toggle("on", i <= step); });
      back.disabled = step === 0;
      fwd.textContent = step === STEPS - 1 ? (k < b.items.length - 1 ? "Next example →" : "Start again") : "Next step →";
      play.innerHTML = auto ? svg("close") + "<span>Pause</span>" : svg("play") + "<span>Play</span>";
    }
    function countUp(el, to) {
      var t0 = 0, dur = 650;
      function f(ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString("en-US"); if (p < 1 && el.isConnected) requestAnimationFrame(f); }
      requestAnimationFrame(f);
    }
    function forward() {
      if (step < STEPS - 1) step++;
      else if (k < b.items.length - 1) { k++; step = 0; build(); }
      else { k = 0; step = 0; build(); }
      draw();
    }
    function stopAuto() { auto = false; clearTimeout(timer); }
    function tick() {
      if (!auto) return;
      if (step === STEPS - 1 && k === b.items.length - 1) { stopAuto(); draw(); return; }
      forward();
      timer = setTimeout(tick, step === 0 ? 1700 : 2300);
    }
    fwd.addEventListener("click", function () { stopAuto(); forward(); });
    back.addEventListener("click", function () { stopAuto(); if (step > 0) step--; draw(); });
    play.addEventListener("click", function () {
      if (auto) { stopAuto(); draw(); return; }
      auto = true;
      if (step === STEPS - 1 && k === b.items.length - 1) { k = 0; step = 0; build(); draw(); }
      timer = setTimeout(tick, 900);
      draw();
    });
    build();
    draw();
    /* plays through the first example by itself when it comes on screen (not with reduced motion) */
    if (!reduce) nlSeen(w, function () { if (step === 0 && k === 0 && !auto) { auto = true; draw(); timer = setTimeout(function first() { if (!auto) return; if (step === STEPS - 1) { stopAuto(); draw(); return; } forward(); timer = setTimeout(first, 2300); }, 1200); } }, "0px 0px -30% 0px");
    return w;
  };

  /* ---- UTF-8: how many bytes each character takes (4.2 reading: one byte for ASCII, two to four for others) */
  B.utf8 = function (b) {
    var w = h("div", "u8 rv"), enc = window.TextEncoder ? new TextEncoder() : null;
    var top = h("div", "u8-top"), inp = h("input", "u8-in");
    inp.type = "text"; inp.value = b.start || "Hi بيت 🚀"; inp.maxLength = 40; inp.setAttribute("aria-label", "Type English, Arabic or emoji"); inp.setAttribute("dir", "auto");
    var stats = h("div", "u8-stats");
    add(top, inp, stats);
    var quick = h("div", "u8-quick", "<span>Add:</span>");
    (b.quick || ["A", "z", "ب", "ي", "ت", "🚀", "💻"]).forEach(function (c) {
      var x = button("u8-q", "<b>" + esc(c) + "</b>");
      x.addEventListener("click", function () { if (Array.from(inp.value).length < 40) { inp.value += c; draw(true); } });
      add(quick, x);
    });
    var clear = button("u8-q u8-clr", "Clear");
    clear.addEventListener("click", function () { inp.value = ""; draw(false); inp.focus(); });
    add(quick, clear);
    var bag = h("div", "u8-bag"), legend = h("div", "u8-leg",
      "<span><i class='u8-b1'></i>1 byte · ASCII</span><span><i class='u8-b2'></i>2 bytes · e.g. Arabic</span><span><i class='u8-b3'></i>3 bytes</span><span><i class='u8-b4'></i>4 bytes · e.g. emoji</span>");
    var myth = h("p", "u8-myth", "UTF-8 does <b>not</b> use four bytes for every character: ASCII characters take <b>one</b> byte, an Arabic letter normally takes <b>two</b>, and other characters take up to <b>four</b>.");
    add(w, top, quick, bag, legend, myth);
    var last = [];
    function bytesOf(ch) {
      if (enc) return Array.prototype.slice.call(enc.encode(ch));
      var u = unescape(encodeURIComponent(ch)), out = [];
      for (var i = 0; i < u.length; i++) out.push(u.charCodeAt(i));
      return out;
    }
    function draw(anim) {
      var chars = Array.from(inp.value), total = 0;
      bag.innerHTML = "";
      chars.forEach(function (ch, i) {
        var by = bytesOf(ch), n = by.length, cp = ch.codePointAt(0);
        total += n;
        var box = h("div", "u8-ch u8-n" + Math.min(n, 4) + (ch === " " ? " u8-sp" : ""));
        box.innerHTML = "<b class='u8-glyph'" + (/[؀-ۿ]/.test(ch) ? " lang='ar'" : "") + ">" + (ch === " " ? "␣" : esc(ch)) + "</b><small>U+" + ("000" + cp.toString(16).toUpperCase()).slice(-4) + "</small>" +
          "<span class='u8-bytes'>" + by.map(function (x) { return "<i>" + nlHex2(x) + "</i>"; }).join("") + "</span><em>" + n + (n === 1 ? " byte" : " bytes") + "</em>";
        if (anim && !reduce && (i >= last.length || last[i] !== ch)) box.classList.add("u8-new");
        add(bag, box);
      });
      if (!chars.length) bag.innerHTML = "<p class='u8-empty'>Type or add a character.</p>";
      stats.innerHTML = "<span><b>" + chars.length + "</b> characters</span><span class='u8-arrow'>→</span><span class='u8-total'><b>" + total + "</b> bytes</span>";
      last = chars;
    }
    inp.addEventListener("input", function () { draw(true); });
    draw(false);
    return w;
  };

  /* ---- b and B: a download race (Mbps is megabits per second; a file is measured in megabytes) */
  B.race = function (b) {
    var w = h("div", "rc rv"), plans = b.plans || [50, 100, 200, 400], files = b.files || [100, 250, 400];
    var plan = b.plan || 100, file = b.file || 100, raf = 0, running = false;
    var pick = h("div", "rc-pick");
    function seg(label, list, unit, get, set) {
      var g = h("div", "rc-seg", "<span>" + label + "</span>"), row = h("div", "rc-sg");
      list.forEach(function (v) {
        var x = button("rc-o", v + " " + unit);
        x.addEventListener("click", function () { set(v); stop(); draw(); });
        add(row, x);
      });
      add(g, row);
      return g;
    }
    var gp = seg("Internet plan", plans, "Mbps", function () { return plan; }, function (v) { plan = v; });
    var gf = seg("File size", files, "MB", function () { return file; }, function (v) { file = v; });
    add(pick, gp, gf);
    var math = h("div", "rc-math");
    var lanes = h("div", "rc-lanes");
    var wrong = h("div", "rc-lane rc-wrong", "<div class='rc-lt'><b>Reading b as B</b><span></span></div><div class='rc-track'><i></i></div><div class='rc-num'></div>");
    var right = h("div", "rc-lane rc-right", "<div class='rc-lt'><b>Real download</b><span></span></div><div class='rc-track'><i></i></div><div class='rc-num'></div>");
    add(lanes, wrong, right);
    var go = button("btn sm rc-go", svg("play") + "<span>Start the download</span>");
    var note = h("p", "rc-note");
    add(w, pick, math, lanes, go, note);
    function times() { var mbs = plan / 8; return { mbs: mbs, real: file / mbs, naive: file / plan }; }
    function fmt(s) { return (Math.round(s * 10) / 10).toString(); }
    function draw() {
      each(gp.querySelectorAll(".rc-o"), function (x, i) { x.classList.toggle("on", plans[i] === plan); });
      each(gf.querySelectorAll(".rc-o"), function (x, i) { x.classList.toggle("on", files[i] === file); });
      var t = times();
      math.innerHTML = "<span class='rc-chip'><b>" + plan + "</b> Mbps</span><span class='rc-op'>÷ 8</span><span class='rc-chip rc-hi'><b>" + fmt(t.mbs) + "</b> MB/s</span>" +
        "<span class='rc-op'>→</span><span class='rc-chip'><b>" + file + "</b> MB ÷ " + fmt(t.mbs) + " = <b>" + fmt(t.real) + " s</b></span>";
      wrong.querySelector(".rc-lt span").textContent = file + " MB at " + plan + " “MB/s” = " + fmt(t.naive) + " s";
      right.querySelector(".rc-lt span").textContent = file + " MB at " + fmt(t.mbs) + " MB/s = " + fmt(t.real) + " s";
      set(0);
      note.innerHTML = "<b>b</b> = bit, <b>B</b> = byte, and 1 byte = 8 bits. So the real time is <b>8 ×</b> longer than the wrong guess.";
    }
    function set(sec) {
      var t = times();
      [[wrong, t.naive], [right, t.real]].forEach(function (p) {
        var f = Math.min(1, sec / p[1]);
        p[0].querySelector(".rc-track i").style.width = (f * 100) + "%";
        p[0].querySelector(".rc-num").innerHTML = "<b>" + fmt(Math.min(sec, p[1])) + " s</b> · " + Math.round(f * file) + " / " + file + " MB";
        p[0].classList.toggle("done", f >= 1);
      });
    }
    function stop() { running = false; cancelAnimationFrame(raf); go.disabled = false; }
    go.addEventListener("click", function () {
      var t = times(), speed = Math.max(1, t.real / 8), t0 = 0;
      if (reduce) { set(t.real); return; }
      running = true; go.disabled = true;
      note.innerHTML = speed > 1 ? "Shown " + fmt(speed) + "× faster than real time." : "Real time: watch the seconds.";
      raf = requestAnimationFrame(function f(ts) {
        if (!running) return;
        if (!t0) t0 = ts;
        var sec = (ts - t0) / 1000 * speed;
        set(sec);
        if (sec < t.real) raf = requestAnimationFrame(f);
        else { stop(); note.innerHTML = "Done: " + fmt(t.real) + " s, not " + fmt(t.naive) + " s. <b>Mbps ÷ 8 = MB/s.</b>"; }
      });
    });
    draw();
    return w;
  };

  /* ---- column addition and subtraction in any base, one column at a time (5.1) */
  B.colstep = function (b) {
    var w = h("div", "cs rv"), D = "0123456789ABCDEF";
    var presets = b.presets || [];
    var base = 2, op = "+", A = "", Bv = "", plan = null, step = 0, auto = 0, practice = false;
    var head = h("div", "cs-head");
    var bases = h("div", "cs-seg"), ops = h("div", "cs-seg");
    [2, 8, 10, 16].forEach(function (bs) { var x = button("cs-o", "Base " + bs); x.dataset.b = bs; x.addEventListener("click", function () { base = bs; var p = presets.filter(function (q) { return q.base === bs && q.op === op; })[0] || presets.filter(function (q) { return q.base === bs; })[0]; if (p) { op = p.op; load(p.a, p.b); } else randomise(); }); add(bases, x); });
    ["+", "−"].forEach(function (o) { var x = button("cs-o", o === "+" ? "Add +" : "Subtract −"); x.dataset.o = o; x.addEventListener("click", function () { op = o; var p = presets.filter(function (q) { return q.base === base && q.op === o; })[0]; if (p) load(p.a, p.b); else randomise(); }); add(ops, x); });
    var ia = h("input", "cs-in"), ib = h("input", "cs-in"), lbtn = button("cs-o cs-load", "Load"), rnd = button("cs-o", "Random");
    ia.setAttribute("aria-label", "First number"); ib.setAttribute("aria-label", "Second number");
    ia.maxLength = ib.maxLength = 8; ia.spellcheck = ib.spellcheck = false;
    var own = h("div", "cs-own"); add(own, ia, h("span", "cs-own-op"), ib, lbtn, rnd);
    add(head, bases, ops);
    var pre = h("div", "cs-pre");
    if (presets.length) add(pre, h("span", "cs-pre-lbl", "Examples:"));
    presets.forEach(function (p) {
      var x = button("cs-p", esc(p.a) + " " + p.op + " " + esc(p.b) + "<sub>" + p.base + "</sub>");
      x.addEventListener("click", function () { base = p.base; op = p.op; load(p.a, p.b); });
      add(pre, x);
    });
    var err = h("p", "cs-err"); err.setAttribute("aria-live", "polite");
    var board = h("div", "cs-board"), work = h("div", "cs-work"), say = h("p", "cs-say"), check = h("div", "cs-check");
    work.setAttribute("aria-live", "polite");
    say.setAttribute("aria-live", "polite");
    var scrub = h("input", "cs-scrub"); scrub.type = "range"; scrub.min = 0; scrub.setAttribute("aria-label", "Step");
    var ctrl = h("div", "cs-ctrl"), prev = button("pw-btn", "← Back"), play = button("pw-btn", ""), next = button("pw-btn pw-pri", "Next column →");
    var prac = h("label", "cs-prac", "<input type='checkbox'><span>Practice: I work out each column</span>");
    var tryBox = h("div", "cs-try");
    add(ctrl, prev, play, next);
    add(w, head, pre, own, err, board, work, scrub, say, tryBox, ctrl, prac, check);
    function val(s) { return s.split("").reduce(function (a, c) { return a * base + D.indexOf(c); }, 0); }
    function ok(s) { return s.length > 0 && s.split("").every(function (c) { var k = D.indexOf(c); return k >= 0 && k < base; }); }
    function digitName(k) { return k > 9 ? D[k] + "(" + k + ")" : String(k); }
    function load(a, bb) {
      a = String(a).toUpperCase().replace(/\s/g, ""); bb = String(bb).toUpperCase().replace(/\s/g, "");
      ia.value = a; ib.value = bb;
      if (!ok(a) || !ok(bb)) { err.textContent = "Base " + base + " uses only the digits " + (base === 16 ? "0–9 and A–F" : "0–" + (base - 1)) + "."; return; }
      if (op === "−" && val(a) < val(bb)) { err.textContent = "For subtraction, put the larger number first."; return; }
      err.textContent = "";
      A = a; Bv = bb; build(); step = 0; stopAuto(); draw();
    }
    function randomise() {
      var len = base === 2 ? 6 : base === 16 ? 3 : 3, mk = function () { var s = D[1 + Math.floor(Math.random() * (base - 1))]; for (var i = 1; i < len; i++) s += D[Math.floor(Math.random() * base)]; return s; };
      var a = mk(), bb = mk();
      if (op === "−" && val(a) < val(bb)) { var t = a; a = bb; bb = t; }
      load(a, bb);
    }
    /* the whole sum, worked out column by column, with what to say at each one */
    function build() {
      var n = Math.max(A.length, Bv.length), a = A.padStart(n, "0"), bb = Bv.padStart(n, "0"), cols = [], carry = 0;
      for (var i = n - 1; i >= 0; i--) {
        var x = D.indexOf(a[i]), y = D.indexOf(bb[i]), c = { a: x, b: y, cin: carry }, pos = n - i;
        if (op === "+") {
          var s = x + y + carry;
          c.out = s >= base ? 1 : 0; c.r = s - c.out * base; c.sum = s;
          c.say = "Column " + pos + ": " + digitName(x) + " + " + digitName(y) + (carry ? " + 1 (carried)" : "") + " = " + s + ". " +
            (c.out ? s + " reaches the base (" + base + "), so write " + s + " − " + base + " = <b>" + D[c.r] + "</b> and carry 1." : "Less than " + base + ", so write <b>" + D[c.r] + "</b>.");
        } else {
          var top = x - carry, X = digitName(x), Y = digitName(y), P = "Column " + pos + ": ";
          c.out = top < y ? 1 : 0; c.r = top + c.out * base - y; c.top = top; c.eff = top + c.out * base;
          var R = "<b>" + D[c.r] + "</b>.";
          if (!c.out) c.say = P + (carry ? X + " − 1 (lent) = " + top + "; " + top : X) + " − " + Y + " = " + R;
          else if (carry && x === 0) c.say = P + "the 0 has lent, so borrow 1 worth " + base + ": 0 + " + base + " − 1 = " + (base - 1) + "; " + (base - 1) + " − " + Y + " = " + R + " (A 0 that has lent becomes " + D[base - 1] + ".)";
          else if (carry) c.say = P + X + " − 1 (lent) = " + top + ". " + top + " is less than " + Y + ", so borrow 1 worth " + base + ": " + top + " + " + base + " = " + (top + base) + "; " + (top + base) + " − " + Y + " = " + R;
          else c.say = P + X + " is less than " + Y + ", so borrow 1 worth " + base + ": " + x + " + " + base + " = " + (x + base) + "; " + (x + base) + " − " + Y + " = " + R;
        }
        carry = c.out;
        cols.unshift(c);
      }
      if (op === "+" && carry) cols.unshift({ a: -1, b: -1, cin: 1, out: 0, r: 1, lead: true, say: "The last carry becomes a new digit on the left: <b>1</b>." });
      var res = cols.map(function (c) { return D[c.r]; }).join("");
      if (op === "−") res = res.replace(/^0+(?=.)/, "");
      plan = { n: n, a: a, b: bb, cols: cols, res: res };
      scrub.max = cols.length;
      render();
    }
    function render() {
      var cols = plan.cols, m = cols.length;
      board.style.setProperty("--m", m + 1);
      var rows = { c: "", a: "", b: "", r: "" };
      rows.c += "<span class='cs-lab'>" + (op === "+" ? "carry" : "borrow") + "</span>";
      rows.a += "<span class='cs-lab'></span>";
      rows.b += "<span class='cs-lab cs-opl'>" + op + "</span>";
      rows.r += "<span class='cs-lab'>=</span>";
      cols.forEach(function (c, i) {
        rows.c += "<span class='cs-cell cs-cc' data-i='" + i + "'></span>";
        rows.a += "<span class='cs-cell cs-ca' data-i='" + i + "'>" + (c.lead ? "" : "<b>" + D[c.a] + "</b>") + "</span>";
        rows.b += "<span class='cs-cell cs-cb' data-i='" + i + "'>" + (c.lead ? "" : "<b>" + D[c.b] + "</b>") + "</span>";
        rows.r += "<span class='cs-cell cs-cr' data-i='" + i + "'><b></b></span>";
      });
      board.innerHTML = "<div class='cs-row cs-rc'>" + rows.c + "</div><div class='cs-row cs-ra'>" + rows.a + "</div><div class='cs-row cs-rb'>" + rows.b + "</div><div class='cs-line'></div><div class='cs-row cs-rr'>" + rows.r + "</div>";
      each(bases.children, function (x) { x.classList.toggle("on", +x.dataset.b === base); });
      each(ops.children, function (x) { x.classList.toggle("on", x.dataset.o === op); });
      own.querySelector(".cs-own-op").textContent = op;
      each(pre.querySelectorAll(".cs-p"), function (x, i) {
        var p = presets[i];
        x.hidden = p.base !== base;
        x.classList.toggle("on", p.base === base && p.op === op && p.a.toUpperCase() === A && p.b.toUpperCase() === Bv);
      });
    }
    function draw() {
      var cols = plan.cols, m = cols.length, done = m - step; /* columns from index done onwards are worked */
      scrub.value = step;
      each(board.querySelectorAll(".cs-cell"), function (cell) {
        var i = +cell.dataset.i, c = cols[i], worked = i >= done;
        if (cell.classList.contains("cs-cr")) { cell.querySelector("b").textContent = worked ? D[c.r] : ""; cell.classList.toggle("in", worked); }
        if (cell.classList.contains("cs-cc")) {
          /* the carry into this column (+1), or for subtraction the 1 this column lends to the right (−1) and the base
             it gains when it borrows itself (+16): each shown from the step it happens, the newest one moving in */
          var into = i + 1 < m ? cols[i + 1] : null, fresh = into && into.out && i + 1 === done;
          /* a carry stays on its column; a lend and a borrow are shown only at the step they happen */
          var gave = into && into.out && (op === "+" ? i + 1 >= done : fresh);
          var gain = op === "−" && !c.lead && c.out && i === done;
          cell.innerHTML = (gave ? "<i class='" + (op === "+" ? "cs-plus" : "cs-lend") + (fresh ? " cs-fly" : "") + "'>" + (op === "+" ? "+1" : "−1<span class='cs-ar'> →</span>") + "</i>" : "") +
            (gain ? "<i class='cs-gain" + (i === done ? " cs-pop" : "") + "'>+" + base + "</i>" : "");
          cell.classList.toggle("in", !!(gave || gain));
        }
        if (cell.classList.contains("cs-ca") && op === "−" && !c.lead) {
          /* a digit that lent 1 to the right is struck through and shows its new value (x − 1) */
          var lent = c.cin && i + 1 >= done, borrowed = c.out && i >= done;
          cell.classList.toggle("lent", !!lent);
          cell.classList.toggle("gained", !!borrowed);
          cell.innerHTML = "<b>" + D[c.a] + "</b>" + (borrowed ? "<small class='cs-eff'>" + c.eff + "</small>" : lent ? "<small>" + (c.a > 0 ? c.a - 1 : "−1") + "</small>" : "");
        }
      });
      each(board.querySelectorAll(".cs-cell"), function (cell) { cell.classList.toggle("now", +cell.dataset.i === m - step && step > 0); });
      var askI = practice && step < m && !cols[m - 1 - step].lead ? m - 1 - step : -1;
      each(board.querySelectorAll(".cs-cell"), function (cell) {
        var ask = +cell.dataset.i === askI && !cell.classList.contains("cs-cc");
        cell.classList.toggle("ask", ask);
        if (cell.classList.contains("cs-cr") && ask) cell.querySelector("b").textContent = "?";
      });
      var fin = step === m;
      drawWork(step > 0 ? cols[m - step] : null, m - step);
      say.innerHTML = step === 0 ? "Start with the rightmost column and work from right to left. " + (op === "+" ?
        "If the column sum is equal to or exceeds the base (sum ≥ base), carry 1 to the left, subtract the base (sum − base), and write the remainder down." :
        "If the top digit is smaller than the bottom digit, borrow 1 from the column on the left: that digit goes down by 1, and the top digit here gains the base (+" + base + ").")
        : cols[m - step].say + (fin ? " Answer: <b>" + plan.res + "<sub>" + base + "</sub></b>." : "");
      check.innerHTML = fin ? "<span class='cs-ck'>" + svg("check") + "Decimal check</span><span>" + val(A).toLocaleString("en-US") + " " + op + " " + val(Bv).toLocaleString("en-US") + " = <b>" + (op === "+" ? val(A) + val(Bv) : val(A) - val(Bv)).toLocaleString("en-US") + "</b>, and " + plan.res + "<sub>" + base + "</sub> = <b>" + parseInt(plan.res, base).toLocaleString("en-US") + "</b>.</span>" : "";
      check.classList.toggle("on", fin);
      prev.disabled = step === 0;
      next.textContent = fin ? "Start again" : step === 0 ? "First column →" : "Next column →";
      play.innerHTML = auto ? svg("close") + "<span>Pause</span>" : svg("play") + "<span>Play</span>";
      drawTry();
    }
    /* the working for the column just done, line by line, under that column: addition shows the sum, the test against
       the base, and sum − base = the digit written (the +1 moves to the left); subtraction shows the 1 lent, the borrow
       (top + base) and (top + base) − bottom = the digit written */
    function dn(k) { return k > 9 ? D[k] + "<small>(" + k + ")</small>" : String(k); }
    function drawWork(c, i) {
      if (!c) { work.innerHTML = ""; work.classList.remove("on"); return; }
      var L = [];
      function line(math, note, tone) { L.push("<div class='cs-wl" + (tone ? " " + tone : "") + "' style='--d:" + L.length + "'><span class='cs-wm'>" + math + "</span>" + (note ? "<span class='cs-wn'>" + note + "</span>" : "") + "</div>"); }
      if (c.lead) line("1", "the last carry has no column left: write it at the front", "res");
      else if (op === "+") {
        line(dn(c.a) + " + " + dn(c.b) + (c.cin ? " + <b class='cs-k'>1</b>" : "") + " = <b>" + c.sum + "</b>", c.cin ? "the <b class='cs-k'>1</b> is the carry" : "");
        if (c.out) {
          line(c.sum + " ≥ " + base, "carry <b class='cs-k'>1</b> to the left ←", "carry");
          line(c.sum + " − " + base + " = <b>" + c.r + "</b>", "write <b>" + D[c.r] + "</b>", "res");
        } else line(c.sum + " &lt; " + base, "write <b>" + D[c.r] + "</b>", "res");
      } else {
        if (c.cin && c.a === 0) {
          /* a 0 that has lent has nothing to give: it borrows too (the lecture: 0 + 16 − 1 = 15) */
          line("0 − <b class='cs-k'>1</b>", "it lent 1 to the right, but it is 0", "lend");
          line("0 + " + base + " − 1 = <b>" + c.eff + "</b>", "← so it borrows 1 from the left, worth " + base, "carry");
          line(c.eff + " − " + dn(c.b) + " = <b>" + c.r + "</b>", "write <b>" + D[c.r] + "</b>", "res");
        } else if (c.cin) line(dn(c.a) + " − <b class='cs-k'>1</b> = " + c.top, "it lent 1 to the right", "lend");
        if (c.cin && c.a === 0) { /* done above */ }
        else if (c.out) {
          line(c.top + " &lt; " + dn(c.b), "← borrow 1 from the left", "carry");
          line(c.top + " + " + base + " = <b>" + c.eff + "</b>", "the borrowed 1 is worth " + base, "carry");
          line("(" + c.top + " + " + base + ") − " + dn(c.b) + " = <b>" + c.r + "</b>", "write <b>" + D[c.r] + "</b>", "res");
        } else line(c.top + " − " + dn(c.b) + " = <b>" + c.r + "</b>", "write <b>" + D[c.r] + "</b>", "res");
      }
      work.innerHTML = "<div class='cs-wcard'>" + L.join("") + "</div>";
      work.classList.add("on");
      /* the card points at its column */
      var cell = board.querySelector(".cs-ca[data-i='" + i + "']");
      if (cell) {
        var bx = work.getBoundingClientRect(), cx = cell.getBoundingClientRect();
        work.style.setProperty("--px", Math.round(cx.left + cx.width / 2 - bx.left) + "px");
      }
    }
    /* practice: the student gives the digit and the carry (or borrow) before the column is shown */
    function drawTry() {
      tryBox.innerHTML = "";
      tryBox.hidden = !practice || step >= plan.cols.length;
      if (tryBox.hidden) return;
      var c = plan.cols[plan.cols.length - 1 - step];
      if (c.lead) { tryBox.hidden = true; return; }
      /* say exactly what to work out: which column, its numbers, and two plain questions in the order a student
         thinks them (subtraction: borrow first, then the digit; addition: the digit, then the carry) */
      var top = op === "−" ? (c.cin ? D[c.a] + " <small>(it lent 1, so " + (c.a > 0 ? "now " + D[c.a - 1] : "it must borrow too") + ")</small>" : D[c.a]) : D[c.a];
      var sum = op === "+" ? D[c.a] + " + " + D[c.b] + (c.cin ? " + <b class='cs-k'>1</b> <small>(carried)</small>" : "") : top + " − " + D[c.b];
      var qDigit = "<label class='cs-t-q'><span class='cs-t-n'>{n}</span><span>Which digit do you write in the answer row, under this column?</span><input class='cs-t-d' maxlength='1' aria-label='Digit to write'></label>";
      var qYN = "<div class='cs-t-q'><span class='cs-t-n'>{n}</span><span>" + (op === "+" ? "Do you carry 1 to the next column on the left? <small>(you carry when the sum is " + base + " or more)</small>" :
        "Do you borrow 1 from the column on the left? <small>(you borrow when the top digit is smaller than the bottom digit)</small>") +
        "</span><span class='cs-t-yn'><button type='button' data-v='0'>No</button><button type='button' data-v='1'>Yes</button></span></div>";
      tryBox.innerHTML = "<div class='cs-t-head'>Your turn · Column " + (step + 1) + ": <span class='cs-t-sum'>" + sum + "</span></div>" +
        (op === "+" ? qDigit.replace("{n}", "1") + qYN.replace("{n}", "2") : qYN.replace("{n}", "1") + qDigit.replace("{n}", "2")) +
        "<div class='cs-t-act'><button type='button' class='pw-btn pw-pri cs-t-go'>Check</button></div><span class='cs-t-msg'></span>";
      var yn = null;
      each(tryBox.querySelectorAll(".cs-t-yn button"), function (x) { x.addEventListener("click", function () { yn = +x.dataset.v; each(tryBox.querySelectorAll(".cs-t-yn button"), function (q) { q.classList.toggle("on", q === x); }); }); });
      var inD = tryBox.querySelector(".cs-t-d"), msg = tryBox.querySelector(".cs-t-msg");
      tryBox.querySelector(".cs-t-go").addEventListener("click", function () {
        var d = (inD.value || "").toUpperCase();
        if (!d || yn === null) { msg.textContent = "Answer both questions: the digit, and yes or no."; msg.className = "cs-t-msg"; return; }
        var okD = D.indexOf(d) === c.r, okYN = yn === c.out;
        if (okD && okYN) { msg.textContent = "Right!"; msg.className = "cs-t-msg good"; setTimeout(function () { step++; draw(); }, 500); return; }
        /* a hint for the part that is wrong, without giving the answer */
        msg.className = "cs-t-msg bad";
        if (!okYN) msg.textContent = op === "+" ? "Check the carry: is the column sum " + base + " or more?" : "Check the borrow: is the top digit" + (c.cin ? " (after lending 1)" : "") + " smaller than " + D[c.b] + "?";
        else msg.textContent = op === "+" ? "Check the digit: if the sum is " + base + " or more, write the sum − " + base + "; otherwise write the sum." : "Check the digit: if you borrow, add " + base + " to the top digit first, then subtract " + D[c.b] + ".";
      });
    }
    function stopAuto() { clearTimeout(auto); auto = 0; }
    function tick() {
      if (step >= plan.cols.length) { stopAuto(); draw(); return; }
      step++; draw();
      auto = setTimeout(tick, 2200);
    }
    next.addEventListener("click", function () { stopAuto(); step = step >= plan.cols.length ? 0 : step + 1; draw(); });
    prev.addEventListener("click", function () { stopAuto(); if (step > 0) step--; draw(); });
    play.addEventListener("click", function () { if (auto) { stopAuto(); draw(); return; } if (step >= plan.cols.length) step = 0; practice = false; prac.querySelector("input").checked = false; auto = setTimeout(tick, 400); draw(); });
    scrub.addEventListener("input", function () { stopAuto(); step = +scrub.value; draw(); });
    prac.querySelector("input").addEventListener("change", function (e) { practice = e.target.checked; stopAuto(); draw(); });
    lbtn.addEventListener("click", function () { load(ia.value, ib.value); });
    rnd.addEventListener("click", randomise);
    ib.setAttribute("enterkeyhint", "go");
    [ia, ib].forEach(function (x) { x.addEventListener("keydown", function (e) { if (e.key === "Enter") load(ia.value, ib.value); }); });
    var first = presets[0] || { base: 2, op: "+", a: "1011", b: "0111" };
    base = first.base; op = first.op; load(first.a, first.b);
    return w;
  };
  /* ================================================================== Week 10: processes and procedures (10.1, 10.2)
     How a system works, step by step (a web page opening, an email on its way), the words that put events in time, and
     how to follow a procedure safely (four levels of safety message, replacing an SSD), and a small drawing board.
     Every sentence comes from the lecture file. Class names start with vx- (see 08-blocks-ai.js). */

  /* ---- 10.1 a process as a journey: the stations stand on a map, and at each step a packet travels between them.
     { title, nodes: [{ k, name, icon, x, y }] (percent), links: [[k, k]], steps: [{ name, html, from, to, icon, tag, back? }], ms? } */
  B.packetflow = function (b) {
    var w = vxBox("vx-flow", b.title), at = {}, n = b.steps.length, clock = vxClock();
    var stage = h("div", "vx-stage vx-fl-stage"), say = vxLive("vx-say"), s = "<svg class='vx-fl-links' viewBox='0 0 100 100' preserveAspectRatio='none' aria-hidden='true'>";
    b.nodes.forEach(function (d) { at[d.k] = d; });
    (b.links || []).forEach(function (l, i) { s += "<path data-l='" + l.join("-") + "' d='M" + at[l[0]].x + " " + at[l[0]].y + " L" + at[l[1]].x + " " + at[l[1]].y + "'/>"; });
    stage.innerHTML = s + "</svg>";
    var els = {};
    b.nodes.forEach(function (d) { var e = h("span", "vx-fl-node", "<i>" + svg(d.icon) + "</i><b>" + d.name + "</b>"); e.style.left = d.x + "%"; e.style.top = d.y + "%"; els[d.k] = e; add(stage, e); });
    var pk = h("span", "vx-fl-pkt"); add(stage, pk);
    function place(k) { pk.style.left = at[k].x + "%"; pk.style.top = at[k].y + "%"; }
    function show(k) {
      var st = b.steps[k]; clock.clear();
      Object.keys(els).forEach(function (x) { els[x].classList.toggle("on", x === st.from || x === st.to); els[x].classList.toggle("end", x === st.to); });
      each(stage.querySelectorAll("path[data-l]"), function (p) { var l = p.dataset.l; p.classList.toggle("hot", st.from !== st.to && (l === st.from + "-" + st.to || l === st.to + "-" + st.from)); });
      pk.innerHTML = svg(st.icon) + (st.tag ? "<b>" + st.tag + "</b>" : "");
      pk.classList.add("jump"); place(st.from); void pk.offsetWidth; pk.classList.remove("jump");
      clock.at(260, function () { place(st.to); });
      /* an answer comes back the same way: a question to a DNS server and its reply */
      if (st.back) clock.at(1500, function () { pk.innerHTML = svg(st.icon) + "<b>" + st.back + "</b>"; place(st.from); });
      say.innerHTML = "<span class='vx-num'>" + (k + 1) + "</span><div><b>" + st.name + "</b><p>" + notes(st.html) + "</p></div>"; vxAgain(say, "in");
    }
    var st = stepper(n, show, b.ms || 2800, function (k) { return b.steps[k].name + ". " + b.steps[k].html; });
    add(w, st.rail, stage, say, st.nav);
    st.go(0);
    return w;
  };

  /* ---- 10.1 when does it happen? Two events on a time line, drawn for each time word: the next stage, at the same
     time, immediately after, up to a point.
     { items: [{ word, kind: "next" | "while" | "after" | "until", a, b, html, use }] }  a: the first event, b: the second */
  B.timewords = function (b) {
    var w = vxBox("vx-time", "Time words"), stage = h("div", "vx-stage vx-ti-stage"), info = vxLive("vx-ti-info");
    /* where each bar starts and ends (percent of the line) */
    var G = { next: [[4, 40], [50, 92]], while: [[8, 92], [24, 76]], after: [[6, 50], [51, 94]], until: [[4, 62], [62, 66]] };
    var tabs = sxTabs(b.items.map(function (x) { return x.word; }), 0, draw);
    function draw(i) {
      var it = b.items[i], g = G[it.kind];
      function bar(c, r, t) { return "<div class='vx-ti-row'><span class='vx-ti-bar " + c + "' style='--l:" + r[0] + "%;--w:" + (r[1] - r[0]) + "%'></span><em style='--l:" + r[0] + "%'>" + t + "</em></div>"; }
      stage.innerHTML = bar("a", g[0], it.a) + bar("b" + (it.kind === "until" ? " pt" : ""), g[1], it.b) + (it.kind === "after" || it.kind === "until" ? "<span class='vx-ti-cut' style='--l:" + (it.kind === "after" ? 50.5 : 62) + "%'></span>" : "") + "<span class='vx-ti-axis'>time</span>";
      vxAgain(stage, "go");
      info.innerHTML = "<p class='vx-ti-s'>" + notes(it.html) + "</p><p class='vx-hint'>" + notes(it.use) + "</p>"; vxAgain(info, "in");
    }
    add(w, tabs, stage, info);
    draw(0);
    return w;
  };

  /* ---- 10.2 four levels of safety message, from the highest risk to damage to things only.
     { levels: [{ k: danger | warning | caution | notice, name, risk, ex, who: "people" | "things" }], people, things } */
  B.safetysigns = function (b) {
    var w = vxBox("vx-safe", "Safety messages"), ladder = h("div", "vx-sa-ladder"), sign = vxLive("vx-sa-sign");
    var ART = { danger: "bolt", warning: "flame", caution: "drive", notice: "save" };
    function pick(i) {
      var l = b.levels[i];
      each(ladder.children, function (x, k) { x.classList.toggle("on", k === i); x.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      sign.className = "vx-sa-sign s-" + l.k;
      sign.innerHTML = "<div class='hd'>" + (l.k === "notice" ? svg("info") : svg("warn")) + "<b>" + l.name + "</b></div><div class='bd'><span class='pic'>" + svg(ART[l.k]) + "</span><div><p class='rk'>" + notes(l.risk) + "</p><p>" + notes(l.ex) + "</p><p class='who'>" + svg(l.who === "people" ? "users" : "monitor") + (l.who === "people" ? b.people : b.things) + "</p></div></div>";
      vxAgain(sign, "in");
    }
    b.levels.forEach(function (l, i) {
      var x = button("vx-sa-step s-" + l.k, "<b>" + l.name + "</b><span class='m'><i></i><i></i><i></i><i></i></span>");
      x.dataset.lv = 4 - i; x.addEventListener("click", function () { pick(i); }); add(ladder, x);
    });
    add(w, h("div", "vx-two vx-sa-two")); add(w.firstChild, ladder, sign);
    pick(0);
    return w;
  };

  /* ---- 10.2 the hardware procedure, carried out on a drawn computer: safety messages first, then the seven steps.
     { before, signs: [{ k: "warning" | "notice", html }], steps: [html] (7) } */
  B.ssdlab = function (b) {
    var w = vxBox("vx-ssd", "Replace the SSD, step by step"), n = b.steps.length, stage = h("div", "vx-stage vx-sd-stage"), say = vxLive("vx-say");
    stage.innerHTML = "<svg class='vx-art' viewBox='0 0 520 300' aria-hidden='true'>" +
      "<path class='desk' d='M10 284 H510'/>" +
      /* the open case: the motherboard and its parts */
      "<g class='case'><rect class='body' x='120' y='34' width='250' height='250' rx='14'/><rect class='in' x='134' y='48' width='222' height='222' rx='8'/>" +
      "<rect class='mb' x='146' y='60' width='150' height='176' rx='6'/><rect class='cpu' x='168' y='78' width='46' height='46' rx='5'/><circle class='fan' cx='191' cy='101' r='17'/><path class='fan2' d='M191 84 V118 M174 101 H208'/>" +
      "<path class='ram' d='M232 74 V134 M242 74 V134 M252 74 V134'/><rect class='psu' x='304' y='196' width='44' height='66' rx='5'/><path class='psu2' d='M314 210 H338 M314 220 H338 M314 230 H338'/>" +
      "<rect class='slot' x='164' y='172' width='12' height='24' rx='2'/><path class='lane' d='M176 177 H268 M176 191 H268' /><circle class='post' cx='272' cy='184' r='5'/></g>" +
      "<g class='old drv'><rect x='172' y='174' width='98' height='20' rx='3'/><path d='M184 180 h20 v8 h-20 z M212 180 h20 v8 h-20 z'/><text x='252' y='188'>SSD</text></g>" +
      "<g class='new drv'><rect x='172' y='174' width='98' height='20' rx='3'/><path d='M184 180 h20 v8 h-20 z M212 180 h20 v8 h-20 z'/><text x='252' y='188'>new</text></g>" +
      "<g class='screw s0'><circle cx='272' cy='184' r='5.5'/><path d='M268.5 184 H275.5 M272 180.5 V187.5'/></g>" +
      "<g class='vx-lid'><rect x='120' y='34' width='250' height='250' rx='14'/><path d='M150 70 H230 M150 82 H230 M150 94 H230'/><circle class='pw' cx='332' cy='66' r='9'/></g>" +
      "<g class='screw s1'><circle cx='382' cy='76' r='6'/><path d='M378 76 H386 M382 72 V80'/></g><g class='screw s2'><circle cx='382' cy='242' r='6'/><path d='M378 242 H386 M382 238 V246'/></g>" +
      "<g class='cable'><path d='M370 214 C410 214 402 262 452 262'/><g><rect x='452' y='250' width='30' height='24' rx='5'/><path d='M482 257 H490 M482 267 H490'/></g></g>" +
      "<g class='driver'><path d='M0 0 L0 -46'/><rect x='-7' y='-84' width='14' height='40' rx='6'/></g>" +
      "<path class='arc' d='M306 184 A44 44 0 0 0 300 162'/><text class='deg' x='312' y='172'>30°</text>" +
      "<g class='ring'><circle cx='222' cy='184' r='66'/></g>" +
      "<g class='mon'><rect x='20' y='150' width='84' height='60' rx='7'/><path d='M54 210 V224 M40 226 H84'/><path class='tick' d='M46 180 L58 192 L80 168'/></g></svg>";
    var signs = h("div", "vx-sd-signs"); b.signs.forEach(function (s) { add(signs, h("p", "s-" + s.k, svg(s.k === "warning" ? "warn" : "info") + "<span>" + notes(s.html) + "</span>")); });
    var st = stepper(n, function (k) {
      stage.dataset.now = k + 1;
      for (var i = 0; i < n; i++) stage.classList.toggle("d" + (i + 1), i <= k);
      say.innerHTML = "<span class='vx-num'>" + (k + 1) + "</span><div><p>" + notes(b.steps[k]) + "</p></div>"; vxAgain(say, "in");
    }, 3400, function (k) { return "Step " + (k + 1) + ". " + b.steps[k]; });
    add(w, h("p", "vx-sd-before", svg("clipboard") + "<span>" + notes(b.before) + "</span>"), signs, st.rail, stage, say, st.nav);
    st.go(0);
    return w;
  };

  /* ---- 10.2 a drawing board for the pair task: boxes, solid and dotted lines, and labels.
     { tools: [box, solid, dotted, label], hint, labelHint } */
  B.sketchpad = function (b) {
    var w = vxBox("vx-sketch", "Drawing board"), NS = "http://www.w3.org/2000/svg", tool = 0, a = null, live = null;
    var bar = h("div", "vx-chips"), inp = h("input", "vx-sk-in"), pad2 = h("div", "vx-stage vx-sk-stage"), row = h("div", "vx-row");
    var s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 600 340"); s.setAttribute("role", "img"); s.setAttribute("aria-label", "Your drawing"); pad2.appendChild(s);
    inp.type = "text"; inp.maxLength = 24; inp.placeholder = b.labelHint; inp.setAttribute("aria-label", b.labelHint); inp.hidden = true;
    var IC = ["card", "minus", "dots", "pencil"], SVGS = ["<rect x='4' y='7' width='16' height='10' rx='2'/>", "<path d='M4 12 H20'/>", "<path d='M4 12 H20' stroke-dasharray='1 4'/>", "<path d='M6 6 H18 M12 6 V18'/>"];
    b.tools.forEach(function (t, i) {
      var c = button("vx-chip" + (i === 0 ? " on" : ""), "<svg class='i' viewBox='0 0 24 24' aria-hidden='true'>" + SVGS[i] + "</svg>" + t); c.dataset.t = IC[i]; c.setAttribute("aria-pressed", i === 0 ? "true" : "false");
      c.addEventListener("click", function () { tool = i; inp.hidden = i !== 3; if (i === 3) inp.focus(); each(bar.children, function (x) { x.classList.toggle("on", x === c); x.setAttribute("aria-pressed", x === c ? "true" : "false"); }); });
      add(bar, c);
    });
    function pt(e) { var r = s.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 600, (e.clientY - r.top) / r.height * 340]; }
    function el(tag, o) { var x = document.createElementNS(NS, tag); Object.keys(o).forEach(function (k) { x.setAttribute(k, o[k]); }); s.appendChild(x); return x; }
    s.addEventListener("pointerdown", function (e) {
      a = pt(e); e.preventDefault();
      if (tool === 3) { var v = inp.value.trim(); if (!v) { inp.focus(); return; } el("text", { x: a[0], y: a[1], "text-anchor": "middle" }).textContent = v; a = null; return; }
      s.setPointerCapture(e.pointerId);
      live = tool === 0 ? el("rect", { x: a[0], y: a[1], width: 1, height: 1, rx: 9 }) : el("path", { d: "M" + a.join(" ") + " L" + a.join(" "), "class": tool === 2 ? "dot" : "" });
    });
    s.addEventListener("pointermove", function (e) {
      if (!live || !a) return;
      var p = pt(e);
      if (tool === 0) { live.setAttribute("x", Math.min(a[0], p[0])); live.setAttribute("y", Math.min(a[1], p[1])); live.setAttribute("width", Math.abs(p[0] - a[0])); live.setAttribute("height", Math.abs(p[1] - a[1])); }
      else live.setAttribute("d", "M" + a.join(" ") + " L" + p.join(" "));
    });
    function end(e) { if (!live) return; var p = pt(e); if (Math.abs(p[0] - a[0]) + Math.abs(p[1] - a[1]) < 10) { if (tool === 0) { live.setAttribute("x", a[0] - 45); live.setAttribute("y", a[1] - 24); live.setAttribute("width", 90); live.setAttribute("height", 48); } else s.removeChild(live); } live = null; a = null; }
    s.addEventListener("pointerup", end); s.addEventListener("pointercancel", end);
    var undo = button("btn sm ghost", "← Undo"), clear = button("btn sm ghost", "Clear");
    undo.addEventListener("click", function () { if (s.lastChild) s.removeChild(s.lastChild); });
    clear.addEventListener("click", function () { s.innerHTML = ""; });
    add(row, undo, clear);
    add(w, h("p", "vx-hint", b.hint), bar, inp, pad2, row);
    return w;
  };
  /* ================================================================== Week 9: technical reading (9.1, 9.2, 9.3)
     Reading done by hand: where the eyes go, skimming and scanning against the clock, a documentation page to explore,
     version numbers, context clues, main ideas, and sentences taken apart. The texts come from the lecture file.
     Class names start with vx- (the shared card and helpers are in 08-blocks-ai.js). */

  /* a countdown or a stopwatch: vxTimer(seconds or 0, onEnd) → { el, start, stop, secs } */
  function vxTimer(total, end) {
    var el = h("span", "vx-timer", svg("clock") + "<b></b>"), num = el.querySelector("b"), t0 = 0, id = 0, last = 0;
    function show(s) { var m = Math.floor(s / 60), r = Math.floor(s % 60); num.textContent = m + ":" + pad(r); if (total) el.style.setProperty("--p", (1 - s / total)); }
    function tick() { var g = (Date.now() - t0) / 1000; last = g; if (total) { show(Math.max(0, Math.ceil(total - g))); if (g >= total) { stop(); el.classList.add("out"); if (end) end(); } } else show(g); }
    function stop() { clearInterval(id); id = 0; el.classList.remove("run"); }
    show(total || 0);
    return { el: el, start: function () { stop(); el.classList.remove("out"); el.classList.add("run"); t0 = Date.now(); tick(); id = setInterval(tick, 250); }, stop: function () { if (id) tick(); stop(); return last; },
      reset: function () { stop(); el.classList.remove("out"); last = 0; show(total || 0); }, on: function () { return !!id; } };
  }

  /* ---- 9.1 where readers look on a web page: the eye moves over a page in each of the three patterns; the F-pattern
     can be mirrored for Arabic text.
     { patterns: [{ k: "f" | "cake" | "spot", name, html }], mirror: { label, html } } */
  B.gazelab = function (b) {
    var w = vxBox("vx-gaze", "Eye-tracking patterns"), cur = 0, rtl = false;
    var stage = h("div", "vx-stage vx-ga-stage"), info = vxLive("vx-ga-info"), flip = button("vx-chip", svg("repeat") + b.mirror.label), re = button("btn sm ghost", svg("repeat") + "Watch again");
    var P = {
      f: [[46, 44], [110, 42], [190, 46], [280, 43], [50, 74], [120, 78], [196, 76], [48, 108], [54, 140], [47, 172], [52, 206]],
      cake: [[60, 40], [170, 42], [54, 96], [150, 95], [56, 152], [176, 153], [52, 208], [140, 208]],
      spot: [[70, 48], [262, 112], [92, 168], [210, 199]]
    };
    /* the page the eye reads: headings and lines of text */
    function page(k) {
      var s = "", ys = [[60, 4], [116, 3], [172, 3]];
      s += "<rect class='hd' x='34' y='34' width='" + (k === "f" ? 262 : 170) + "' height='" + (k === "f" ? 8 : 13) + "' rx='4'/>";
      if (k === "f") for (var i = 1; i < 14; i++) s += "<rect class='ln' x='34' y='" + (34 + i * 14.5) + "' width='" + [262, 240, 256, 210][i % 4] + "' height='7' rx='3.5'/>";
      else ys.forEach(function (y, j) {
        if (j) s += "<rect class='hd' x='34' y='" + (y[0] - 26) + "' width='" + [0, 130, 160][j] + "' height='11' rx='4'/>";
        for (var i = 0; i < 3 - (j ? 0 : 1); i++) s += "<rect class='ln' x='34' y='" + (y[0] - (j ? 6 : 4) + i * 13) + "' width='" + [262, 246, 180][i] + "' height='6' rx='3'/>";
      });
      if (k !== "f") s += "<rect class='hd' x='34' y='202' width='120' height='11' rx='4'/><rect class='ln' x='34' y='220' width='250' height='6' rx='3'/>";
      if (k === "spot") s += "<rect class='lk' x='236' y='107' width='52' height='9' rx='4'/><rect class='lk' x='188' y='194' width='46' height='9' rx='4'/><rect class='lk' x='72' y='163' width='40' height='9' rx='4'/>";
      return s;
    }
    function draw() {
      var p = b.patterns[cur], pts = P[p.k];
      var d = pts.map(function (q, i) { return (i ? "L" : "M") + q[0] + " " + q[1]; }).join(" ");
      stage.innerHTML = "<svg class='vx-art" + (rtl && p.k === "f" ? " rtl" : "") + "' viewBox='0 0 330 250' aria-hidden='true'><g class='vx-ga-m'><rect class='pg' x='16' y='10' width='298' height='230' rx='12'/><path class='br' d='M16 24 H314'/><circle class='bd' cx='26' cy='17' r='2.4'/><circle class='bd' cx='34' cy='17' r='2.4'/><circle class='bd' cx='42' cy='17' r='2.4'/>" + page(p.k) +
        pts.map(function (q, i) { return "<circle class='heat' style='--k:" + i + "' cx='" + q[0] + "' cy='" + q[1] + "' r='" + (p.k === "spot" ? 21 : 17) + "'/>"; }).join("") +
        "<path class='path" + (p.k === "spot" ? " jump" : "") + "' pathLength='1' d='" + d + "'/>" + pts.map(function (q, i) { return "<circle class='fix' style='--k:" + i + "' cx='" + q[0] + "' cy='" + q[1] + "' r='4.5'/>"; }).join("") + "</g></svg>";
      stage.style.setProperty("--n", pts.length);
      vxAgain(stage, "go");
      info.innerHTML = "<h5>" + p.name + "</h5><p>" + notes(p.html) + "</p>" + (rtl && p.k === "f" ? "<p class='vx-ex'>" + notes(b.mirror.html) + "</p>" : "");
      flip.hidden = p.k !== "f"; flip.classList.toggle("on", rtl); flip.setAttribute("aria-pressed", rtl ? "true" : "false");
    }
    flip.addEventListener("click", function () { rtl = !rtl; draw(); });
    re.addEventListener("click", draw);
    var tabs = sxTabs(b.patterns.map(function (p) { return p.name; }), 0, function (i) { cur = i; draw(); });
    var side = h("div", null), row = h("div", "vx-row"); add(row, re, flip); add(side, info, row);
    add(w, tabs, h("div", "vx-two")); add(w.lastChild, stage, side);
    w.dataset.inview = "play"; w._play = draw;
    draw();
    return w;
  };

  /* ---- 9.1 one text, three ways to read it. Skim keeps the title, the headings and each first sentence in view, with
     a time limit; Scan lights up what scanning looks for (numbers, names, times: marked <em class='rk'> in the text);
     Read shows it all.
     { label, title, sections: [{ h, sents: [html] }], modes: [{ name, html, secs? }] } (Read, Skim, Scan) */
  B.readlens = function (b) {
    var w = vxBox("vx-lens", "Read, skim or scan"), cur = 0, timer = null;
    var text = h("article", "vx-ln-text"), bar = h("div", "vx-ln-bar"), tip = vxLive("vx-ln-tip");
    text.innerHTML = "<p class='vx-ln-lab'>" + b.label + "</p><h5 class='vx-ln-t'>" + b.title + "</h5>";
    b.sections.forEach(function (s) {
      add(text, h("h6", null, s.h), h("p", null, s.sents.map(function (x, i) { return "<span class='" + (i ? "rs" : "r1") + "'>" + x + "</span>"; }).join(" ")));
    });
    function draw() {
      var m = b.modes[cur];
      if (timer) timer.stop();
      text.className = "vx-ln-text m" + cur; bar.innerHTML = "";
      tip.innerHTML = "<p>" + notes(m.html) + "</p>";
      if (m.secs) {
        timer = vxTimer(m.secs, function () { tip.innerHTML = "<p class='vx-no'>" + svg("clock") + "<span>Time! Now answer the questions.</span></p>"; });
        var go = button("btn sm", svg("play") + "Start " + m.secs + " seconds"), tm = timer;
        go.addEventListener("click", function () { if (tm.on()) { tm.reset(); go.innerHTML = svg("play") + "Start " + m.secs + " seconds"; } else { tm.start(); go.innerHTML = svg("repeat") + "Reset"; } });
        add(bar, go, timer.el);
      } else timer = null;
    }
    var tabs = sxTabs(b.modes.map(function (m) { return m.name; }), 0, function (i) { cur = i; draw(); });
    add(w, tabs, tip, bar, text);
    draw();
    return w;
  };

  /* ---- 9.1 a scanning race: a question appears, the clock runs, and the reader taps the cell of the table that
     answers it. A question may need several cells.
     { title, head, rows, items: [{ q, cells: [[row, col]…], why }] } */
  B.scanrace = function (b) {
    var ctx = CTX, w = vxBox("vx-race", b.title), i = -1, score = 0, wrong = false, got = {}, timer = vxTimer(0), KEY = "forlab:" + S.store + ":" + L.code + ":race";
    practiceTotal += b.items.length;
    var ask = vxLive("vx-ra-ask"), top = h("div", "vx-ra-top"), wrap = h("div", "vx-ra-wrap"), tb = "<table><thead><tr>" + b.head.map(function (x) { return "<th scope='col'>" + x + "</th>"; }).join("") + "</tr></thead><tbody></tbody></table>";
    wrap.innerHTML = tb;
    var body = wrap.querySelector("tbody"), cells = [];
    b.rows.forEach(function (r, y) {
      var tr = h("tr"); cells[y] = [];
      r.forEach(function (c, x) {
        var td = h("td"), bt = button("vx-ra-c", c); bt.dataset.h = b.head[x];
        bt.addEventListener("click", function () { tap(y, x); });
        cells[y][x] = bt; add(td, bt); add(tr, td);
      });
      add(body, tr);
    });
    function clean() { cells.forEach(function (r) { r.forEach(function (c) { c.classList.remove("hit", "miss"); }); }); }
    function best() { try { return +localStorage.getItem(KEY) || 0; } catch (e) { return 0; } }
    function start() { i = 0; score = 0; timer.reset(); timer.start(); next(); }
    function next() {
      clean(); got = {}; wrong = false;
      if (i >= b.items.length) {
        var s = timer.stop(), was = best();
        if (score === b.items.length && (!was || s < was)) { try { localStorage.setItem(KEY, s.toFixed(1)); } catch (e) { /* not kept */ } }
        ask.innerHTML = "<p class='vx-q'>" + svg("trophy") + "<span><b>" + score + " / " + b.items.length + "</b> right at the first tap, in <b>" + s.toFixed(1) + " seconds</b>." + (best() ? " Your best full score: <b>" + best() + " s</b>." : "") + "</span></p>";
        var again = button("btn sm", svg("repeat") + "Race again"); again.addEventListener("click", start); add(ask, again);
        i = -1; return;
      }
      ask.innerHTML = "<p class='vx-q'><span class='vx-num'>" + (i + 1) + "</span><span>" + notes(b.items[i].q) + (b.items[i].cells.length > 1 ? " <em>(tap " + b.items[i].cells.length + " cells)</em>" : "") + "</span></p>";
      vxAgain(ask, "in");
    }
    function tap(y, x) {
      if (i < 0) return;
      var it = b.items[i], ok = it.cells.some(function (c) { return c[0] === y && c[1] === x; });
      if (!ok) { wrong = true; vxAgain(cells[y][x], "miss"); return; }
      if (got[y + "." + x]) return;
      got[y + "." + x] = 1; cells[y][x].classList.add("hit");
      if (Object.keys(got).length < it.cells.length) return;
      if (!wrong) score++;
      record(ctx + "." + i, !wrong);
      if (typeof hitStreak === "function") hitStreak(!wrong);
      var my = ++i;
      setTimeout(function () { if (i === my) next(); }, reduce ? 0 : 650);
    }
    var go = button("btn sm", svg("play") + "Start the race"); go.addEventListener("click", start);
    ask.innerHTML = "<p class='vx-hint'>" + b.hint + "</p>"; add(ask, go);
    add(top, h("b", null, b.title), timer.el);
    add(w, top, ask, wrap);
    return w;
  };

  /* ---- 9.2 the anatomy of a documentation web page: twelve numbered parts. Explore them from the page or the list,
     or find the part that is asked for.
     { page: { url, site, version, search, nav: [[text, level?, on?]], crumbs, title, lead, before, steps: [], cmd, note, warn, see, foot },
       parts: [{ name, html }] (1–12), ask: [part numbers] } */
  B.docpage = function (b) {
    var ctx = CTX, w = vxBox("vx-doc", "A documentation web page"), mode = 0, qi = 0, score = 0, tried = {}, p = b.page;
    practiceTotal += b.ask.length;
    function spot(n, tag, cls, html) { return "<" + tag + " class='vx-dc-s " + cls + "' data-n='" + n + "' role='button' tabindex='0' aria-label='Part " + n + "'>" + html + "<i class='vx-dc-n'>" + n + "</i></" + tag + ">"; }
    var win = h("div", "vx-dc-win");
    win.innerHTML = "<div class='vx-dc-url'><i></i><i></i><i></i>" + spot(1, "span", "url", p.url) + "</div>" +
      "<div class='vx-dc-bar'><b>" + p.site + "</b>" + spot(2, "span", "search", svg("search") + p.search) + spot(3, "span", "ver", p.version + svg("chevron")) + "</div>" +
      "<div class='vx-dc-body'>" + spot(4, "div", "nav", p.nav.map(function (n) { return "<span class='l" + (n[1] || 0) + (n[2] ? " on" : "") + "'>" + n[0] + "</span>"; }).join("")) +
      "<div class='vx-dc-main'>" + spot(5, "div", "crumbs", p.crumbs) + spot(6, "div", "title", p.title) + "<p class='lead'>" + p.lead + "</p>" + spot(7, "div", "before", p.before) +
      spot(8, "div", "steps", "<ol>" + p.steps.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ol>") + spot(9, "div", "cmd", "<code>" + p.cmd + "</code>") +
      spot(10, "div", "note", p.note) + spot(11, "div", "warn", p.warn) + spot(12, "div", "see", p.see) + "<p class='foot'>" + p.foot + "</p></div></div>";
    var list = h("ol", "vx-dc-list"), say = vxLive("vx-dc-say");
    b.parts.forEach(function (x, i) { var bt = button("", "<i>" + (i + 1) + "</i>" + x.name); bt.addEventListener("click", function () { if (mode === 0) show(i + 1, true); }); add(list, add(h("li"), bt)); });
    function mark(n, cls) { each(win.querySelectorAll(".vx-dc-s"), function (s) { s.classList.remove("on", "ok", "miss"); if (+s.dataset.n === n) s.classList.add(cls); }); each(list.children, function (li, i) { li.classList.toggle("on", i + 1 === n && mode === 0); }); }
    function show(n) { mark(n, "on"); say.innerHTML = "<p><span class='vx-num'>" + n + "</span><span><b>" + b.parts[n - 1].name + ":</b> " + notes(b.parts[n - 1].html) + "</span></p>"; vxAgain(say, "in"); }
    function ask() {
      mark(0);
      if (qi >= b.ask.length) { say.innerHTML = "<p>" + svg("trophy") + "<span><b>" + score + " / " + b.ask.length + "</b> parts found at the first tap.</span></p>"; var re = button("btn sm ghost", svg("repeat") + "Try again"); re.addEventListener("click", function () { qi = 0; score = 0; tried = {}; ask(); }); add(say, re); return; }
      say.innerHTML = "<p><span class='vx-num'>" + (qi + 1) + "</span><span>Tap this part of the page: <b>" + b.parts[b.ask[qi] - 1].name + "</b></span></p>"; vxAgain(say, "in");
    }
    function tap(n) {
      if (mode === 0) { show(n); return; }
      if (qi >= b.ask.length || tried[qi] === 2) return;
      var want = b.ask[qi], ok = n === want;
      if (!tried[qi]) { tried[qi] = 1; record(ctx + "." + qi, ok); if (ok) score++; if (typeof hitStreak === "function") hitStreak(ok); }
      if (!ok) { var s = win.querySelector(".vx-dc-s[data-n='" + n + "']"); vxAgain(s, "miss"); return; }
      tried[qi] = 2; mark(n, "ok");
      say.innerHTML = vxVerdict(true, "<b>" + b.parts[n - 1].name + ":</b> " + b.parts[n - 1].html);
      var nx = button("btn sm", qi + 1 < b.ask.length ? "Next →" : "See your score"); nx.addEventListener("click", function () { qi++; ask(); }); add(say, nx);
    }
    each(win.querySelectorAll(".vx-dc-s"), function (s) {
      var n = +s.dataset.n;
      s.addEventListener("click", function () { tap(n); });
      s.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(n); } });
    });
    var tabs = sxTabs(["Explore the page", "Find the part"], 0, function (i) { mode = i; w.classList.toggle("quiz", mode === 1); if (mode) { qi = 0; score = 0; tried = {}; ask(); } else show(1); });
    add(w, tabs, say, h("div", "vx-dc-grid")); add(w.lastChild, win, list);
    show(1);
    return w;
  };

  /* ---- 9.2 version numbers: release a patch, a minor or a major version and watch MAJOR.MINOR.PATCH change.
     { start: [4, 3, 1], names: [major, minor, patch], kinds: [{ i: 2 | 1 | 0, name, html }] } */
  B.semver = function (b) {
    var w = vxBox("vx-ver", "Version numbers"), v = b.start.slice(), digits = h("div", "vx-ve-digits"), acts = h("div", "vx-ve-acts"), say = vxLive("vx-say"), log = h("ol", "vx-ve-log");
    function draw(at) {
      digits.innerHTML = v.map(function (n, i) { return "<span class='" + (i === at ? "up" : at != null && i > at ? "zero" : "") + "'><b>" + n + "</b><small>" + b.names[i] + "</small></span>"; }).join("<i>.</i>");
    }
    b.kinds.forEach(function (k) {
      var x = button("vx-ve-btn k" + k.i, "<b>" + k.name + "</b><span>" + notes(k.html) + "</span>");
      x.addEventListener("click", function () {
        var was = v.join("."); v[k.i]++; for (var j = k.i + 1; j < 3; j++) v[j] = 0;
        draw(k.i); vxAgain(digits, "go");
        say.innerHTML = "<p><b class='vx-mono'>" + was + " → " + v.join(".") + "</b> · <b>" + k.name + "</b>: " + notes(k.html) + "</p>";
        var li = h("li", "k" + k.i, "<b>" + v.join(".") + "</b><span>" + k.name + "</span>"); log.insertBefore(li, log.firstChild); while (log.children.length > 4) log.removeChild(log.lastChild);
      });
      add(acts, x);
    });
    draw(null);
    say.innerHTML = "<p class='vx-hint'>" + b.hint + "</p>";
    var re = button("btn sm ghost", svg("repeat") + "Back to " + b.start.join(".")); re.addEventListener("click", function () { v = b.start.slice(); log.innerHTML = ""; draw(null); say.innerHTML = "<p class='vx-hint'>" + b.hint + "</p>"; });
    add(w, digits, acts, say, log, re);
    return w;
  };

  /* ---- 9.3 context clues: a new word is lit up in its sentence; tap the words that help you guess it. In the text,
     {word} is the new word and [words] the signal.
     { hint, items: [{ s, clue, means, note? }] } */
  B.clues = function (b) {
    var ctx = CTX, w = vxBox("vx-clue", "Find the clue"), i = 0, tried = {}, open = {};
    practiceTotal += b.items.length;
    var line = h("p", "vx-cl-line"), out = vxLive("vx-cl-out"), nav = h("div", "vx-row"), dots = h("div", "vx-dots");
    var back = button("btn sm ghost", "← Back"), next = button("btn sm", "Next →");
    b.items.forEach(function () { add(dots, h("i")); });
    function draw() {
      var it = b.items[i], done = open[i];
      line.innerHTML = "";
      (it.s.match(/\{[^}]+\}|\[[^\]]+\]|[^\s{}\[\]]+|\s+/g) || []).forEach(function (t) {
        if (/^\s+$/.test(t)) { line.appendChild(document.createTextNode(" ")); return; }
        if (/^[.,;:!?…]+$/.test(t)) { line.appendChild(document.createTextNode(t)); return; }
        if (t.charAt(0) === "{") { add(line, h("mark", null, t.slice(1, -1))); return; }
        var sig = t.charAt(0) === "[", x = button("vx-cl-w" + (sig && done ? " hit" : ""), sig ? t.slice(1, -1) : t);
        if (!done) x.addEventListener("click", function () {
          if (!tried[i]) { tried[i] = 1; record(ctx + "." + i, sig); if (typeof hitStreak === "function") hitStreak(sig); }
          if (sig) { open[i] = 1; draw(); } else vxAgain(x, "miss");
        });
        add(line, x);
      });
      out.innerHTML = done ? "<div class='vx-cl-card'><span class='vx-cl-kind'>" + svg("search") + it.clue + "</span><p>" + notes(it.means) + "</p></div>" : "<p class='vx-hint'>" + b.hint + "</p>";
      if (done) vxAgain(out, "in");
      back.disabled = i === 0; next.disabled = i === b.items.length - 1;
      next.classList.toggle("ghost", !done);
      each(dots.children, function (d, k) { d.className = (k === i ? "on " : "") + (open[k] ? "ok" : ""); });
    }
    back.addEventListener("click", function () { if (i) { i--; draw(); } });
    next.addEventListener("click", function () { if (i < b.items.length - 1) { i++; draw(); } });
    add(nav, back, dots, next);
    add(w, line, out, nav);
    draw();
    return w;
  };

  /* ---- 9.3 where is the main idea? Tap the sentence that holds it, or say that it is not written in one sentence.
     { none, items: [{ sents: [html], at: index | -1, idea, why }] } */
  B.mainidea = function (b) {
    var ctx = CTX, w = vxBox("vx-main", "Find the main idea"), cur = 0, tried = {}, done = {};
    practiceTotal += b.items.length;
    var para = h("div", "vx-mi-para"), out = vxLive("vx-mi-out");
    var tabs = sxTabs(b.items.map(function (x, i) { return "Paragraph " + (i + 1); }), 0, function (i) { cur = i; draw(); });
    function draw() {
      var it = b.items[cur], ok = done[cur];
      para.innerHTML = ""; para.className = "vx-mi-para" + (ok ? " done" : "") + (ok && it.at === -1 ? " none" : "");
      function choice(x, k) {
        if (ok) { x.disabled = true; x.classList.toggle("main", k === it.at); return; }
        x.addEventListener("click", function () {
          var r = k === it.at;
          if (!tried[cur]) { tried[cur] = 1; record(ctx + "." + cur, r); if (typeof hitStreak === "function") hitStreak(r); }
          if (r) { done[cur] = 1; draw(); } else vxAgain(x, "miss");
        });
      }
      it.sents.forEach(function (s, k) { var x = button("vx-mi-s", s); choice(x, k); add(para, x); });
      var none = button("vx-mi-none", svg("close") + b.none); choice(none, -1); add(para, none);
      out.innerHTML = ok ? "<div class='vx-mi-idea'><span>" + svg("bulb") + "Main idea</span><b>" + it.idea + "</b><p>" + notes(it.why) + "</p></div>" : "<p class='vx-hint'>" + b.hint + "</p>";
      if (ok) vxAgain(out, "in");
    }
    add(w, tabs, para, out);
    draw();
    return w;
  };

  /* ---- 9.3, 10.1, 10.2 a sentence taken apart: each part in its colour with its name below. Hide the names to test
     yourself, and tap a part to bring its name back.
     { items: [{ tab, parts: [[text, name, colour 1–4] | text], note? }] } */
  B.parse = function (b) {
    var w = vxBox("vx-parse", "The parts of a sentence"), cur = 0, hide = false;
    var line = h("p", "vx-pa-line"), note = vxLive("vx-pa-note"), eye = button("btn sm ghost", "");
    var tabs = sxTabs(b.items.map(function (x) { return x.tab; }), 0, function (i) { cur = i; draw(); });
    function draw() {
      var it = b.items[cur], k = 0;
      line.innerHTML = "";
      it.parts.forEach(function (p) {
        if (typeof p === "string") { add(line, h("span", "", p)); line.appendChild(document.createTextNode(" ")); return; }
        var x = button("vx-pa-part c" + p[2] + (hide ? " hid" : ""), "<span>" + p[0] + "</span><small>" + p[1] + "</small>");
        x.style.setProperty("--k", k++);
        x.addEventListener("click", function () { x.classList.toggle("hid", hide && !x.classList.contains("hid")); });
        add(line, x); line.appendChild(document.createTextNode(" "));
      });
      vxAgain(line, "go");
      note.innerHTML = it.note ? "<p>" + notes(it.note) + "</p>" : "";
      eye.innerHTML = svg("eye") + (hide ? "Show the names" : "Hide the names: test yourself");
    }
    eye.addEventListener("click", function () { hide = !hide; draw(); });
    add(w, tabs, line, note, eye);
    draw();
    return w;
  };
  /* ================================================================== Week 6: cybersecurity (6.1, 6.2, 6.3)
     Interactive pictures and demonstrations for the security lectures. Every text a student reads comes from the
     lecture file (the block's fields); these functions only draw and move it. Class names start with sx-. */

  /* a small toolbar of tabs: names, the one chosen, and what happens on a choice */
  function sxTabs(names, on, pick) {
    var bar = h("div", "sx-tabs");
    names.forEach(function (n, i) {
      var b = button("sx-tab" + (i === on ? " on" : ""), n);
      b.setAttribute("aria-pressed", i === on ? "true" : "false");
      b.addEventListener("click", function () {
        each(bar.children, function (x, k) { x.classList.toggle("on", k === i); x.setAttribute("aria-pressed", k === i ? "true" : "false"); });
        pick(i);
      });
      add(bar, b);
    });
    return bar;
  }

  /* ---- 6.1 threat, vulnerability, risk: the lecture's two analogies (a house, a university network) drawn as a
     scene. The threat keeps trying; the reader closes the vulnerability with the control, and the risk falls.
     { scenes: [{ art: "house" | "network", name, asset, threat, vuln, risk, control, closed }], note } */
  B.riskscene = function (b) {
    var w = h("div", "sx sx-risk rv"), cur = 0, closed = false, timer = 0;
    var stage = h("div", "sx-risk-stage"), side = h("div", "sx-risk-side"), meter = h("div", "sx-risk-meter"), ctl = button("btn sm sx-risk-btn", "");
    meter.setAttribute("aria-live", "polite");
    var tabs = sxTabs(b.scenes.map(function (s) { return s.name; }), 0, function (i) { cur = i; closed = false; draw(); });
    function art(s) {
      if (s.art === "house") return "<svg viewBox='0 0 320 200' class='sx-art' aria-hidden='true'>" +
        "<path class='sx-ground' d='M0 182 H320'/>" +
        "<path class='sx-wall' d='M60 182 V96 L150 40 L240 96 V182 Z'/>" +
        "<rect class='sx-door' x='164' y='128' width='34' height='54' rx='3'/>" +
        "<g class='sx-win" + (closed ? " shut" : "") + "'><rect class='sx-frame' x='84' y='120' width='52' height='42' rx='3'/>" +
          "<rect class='sx-pane' x='86' y='122' width='" + (closed ? 48 : 18) + "' height='38'/><path class='sx-bar' d='" + (closed ? "M110 120 V162" : "M104 120 V162") + "'/></g>" +
        "<g class='sx-asset'><rect x='98' y='146' width='24' height='14' rx='2'/><path d='M94 162 H126'/></g>" +
        "<g class='sx-thief" + (closed ? " bounce" : " in") + "'><circle cx='0' cy='-30' r='8'/><path d='M0 -22 V2 M-10 -12 L10 -12 M0 2 L-8 20 M0 2 L8 20'/><path class='sx-mask' d='M-7 -32 H7'/></g>" +
        "</svg>";
      return "<svg viewBox='0 0 320 200' class='sx-art' aria-hidden='true'>" +
        "<g class='sx-cloud'><path d='M18 70 Q18 48 40 50 Q48 32 68 40 Q86 34 90 54 Q106 56 102 72 Z'/><text x='60' y='64'>Internet</text></g>" +
        "<g class='sx-server" + (closed ? " safe" : "") + "'><rect x='140' y='60' width='56' height='92' rx='6'/><path d='M150 80 H186 M150 98 H186 M150 116 H186'/>" +
          "<circle class='sx-led' cx='186' cy='136' r='4'/><text x='168' y='172'>" + (closed ? "updated" : "no update") + "</text></g>" +
        "<g class='sx-db'><path d='M240 86 V126 Q266 140 292 126 V86'/><path d='M240 106 Q266 120 292 106'/><ellipse cx='266' cy='86' rx='26' ry='9'/></g>" +
        "<path class='sx-link' d='M102 70 Q122 70 140 96 M196 106 H240'/>" +
        "<g class='sx-pkts" + (closed ? " blocked" : " through") + "'><circle r='5'/><circle r='5'/><circle r='5'/></g>" +
        (closed ? "<g class='sx-shield'><path d='M128 92 L140 86 L152 92 V104 Q152 114 140 120 Q128 114 128 104 Z'/></g>" : "") +
        "</svg>";
    }
    function row(k, label, text, tone) { return "<li class='sx-rk-" + k + (tone ? " " + tone : "") + "'><b>" + label + "</b><span>" + text + "</span></li>"; }
    function draw() {
      var s = b.scenes[cur];
      stage.innerHTML = art(s);
      side.innerHTML = "<ul class='sx-rk-list'>" + row("a", "Asset", s.asset) + row("t", "Threat", s.threat) +
        row("v", "Vulnerability", closed ? "<s>" + s.vuln + "</s> " + (s.closed || "") : s.vuln, closed ? "done" : "hot") +
        row("c", "Control", s.control, closed ? "done" : "") + "</ul>";
      meter.className = "sx-risk-meter " + (closed ? "low" : "high");
      meter.innerHTML = "<span class='sx-rm-bar'><i></i></span><b>Risk: " + (closed ? "low" : "high") + "</b><small>" + (closed ? b.note : s.risk) + "</small>";
      ctl.innerHTML = closed ? svg("repeat") + "Undo the control" : svg("shield") + "Apply the control: " + s.control;
    }
    ctl.addEventListener("click", function () { closed = !closed; draw(); });
    add(w, tabs, h("div", "sx-risk-grid"), meter, ctl);
    var grid = w.querySelector(".sx-risk-grid"); add(grid, stage, side);
    draw();
    return w;
  };

  /* ---- 6.1 the CIA triad: a triangle of the three goals. Goals: tap a corner for its meaning, example and controls.
     Controls: tap a control to see the goals it mainly protects. Harmed?: for each situation, tap the goal it harms.
     { goals: [{ k: "c"|"i"|"a", name, means, ex, controls }], controls: [{ name, does, protects: ["c"…] }],
       cases: [{ t, g }], modes?: ["goals", "controls", "harmed"] } */
  B.ciatriad = function (b) {
    var ctx = CTX, w = h("div", "sx sx-cia rv"), mode = 0, sel = null, ci = 0, score = 0, tried = {};
    var cases = (b.modes && b.modes.indexOf("harmed") === -1) ? [] : (b.cases || []);
    practiceTotal += cases.length;
    var POS = { c: [160, 34], i: [52, 214], a: [268, 214] }, ICON = { c: "lock", i: "check", a: "bolt" };
    var tri = h("div", "sx-cia-tri"), panel = h("div", "sx-cia-panel"), chips = h("div", "sx-cia-chips");
    panel.setAttribute("aria-live", "polite");
    /* modes: which tabs to show (default all three; "harmed" only when there are cases) */
    var NAMES = { goals: "Goals", controls: "Controls", harmed: "Which goal is harmed?" }, ORDER = ["goals", "controls", "harmed"];
    var modes = (b.modes || ORDER).filter(function (m) { return NAMES[m] && (m !== "harmed" || cases.length) && (m !== "controls" || (b.controls || []).length); });
    mode = ORDER.indexOf(modes[0]);
    var tabs = modes.length > 1 ? sxTabs(modes.map(function (m) { return NAMES[m]; }), 0, function (i) { mode = ORDER.indexOf(modes[i]); sel = null; draw(); }) : null;
    tri.innerHTML = "<svg viewBox='0 0 320 250' class='sx-art' aria-hidden='true'><path class='sx-tri' d='M160 34 L52 214 L268 214 Z'/>" +
      "<text class='sx-tri-mid' x='160' y='158'>CIA</text></svg>";
    var nodes = {};
    b.goals.forEach(function (g) {
      var n = button("sx-cia-node sx-g-" + g.k, svg(ICON[g.k] || "shield") + "<b>" + g.name + "</b>");
      n.style.left = (POS[g.k][0] / 3.2) + "%"; n.style.top = (POS[g.k][1] / 2.5) + "%";
      n.addEventListener("click", function () { tap(g.k); });
      nodes[g.k] = n; add(tri, n);
    });
    function goal(k) { return b.goals.filter(function (g) { return g.k === k; })[0]; }
    function light(ks, cls) { Object.keys(nodes).forEach(function (k) { nodes[k].classList.remove("lit", "sx-bad", "ok"); if (ks.indexOf(k) !== -1) nodes[k].classList.add(cls || "lit"); }); }
    function tap(k) {
      if (mode === 0) { sel = k; draw(); return; }
      if (mode === 2 && ci < cases.length) {
        var c = cases[ci], ok = c.g === k;
        if (!tried[ci]) { tried[ci] = 1; record(ctx + "." + ci, ok); if (ok) score++; if (typeof hitStreak === "function") hitStreak(ok); }
        light([c.g], "sx-bad");
        if (!ok) nodes[k].classList.add("miss");
        panel.innerHTML = "<p class='sx-cia-case'>" + c.t + "</p><p class='" + (ok ? "sx-ok" : "sx-no") + "'><b>" + (ok ? "Right: " : "Not quite: ") + "</b>" +
          goal(c.g).name.toLowerCase() + " is harmed (" + goal(c.g).name.toLowerCase() + ": " + goal(c.g).means.charAt(0).toLowerCase() + goal(c.g).means.slice(1).replace(/\.$/, "") + ").</p>";
        var nx = button("btn sm", ci + 1 < cases.length ? "Next situation →" : "See your score");
        nx.addEventListener("click", function () { ci++; each(tri.querySelectorAll(".miss"), function (x) { x.classList.remove("miss"); }); draw(); });
        add(panel, nx);
      }
    }
    function draw() {
      chips.innerHTML = ""; chips.hidden = mode !== 1;
      tri.classList.toggle("ask", mode === 2);
      if (mode === 0) {
        light(sel ? [sel] : []);
        var g = sel && goal(sel);
        panel.innerHTML = g ? "<h5>" + g.name + "</h5><p>" + g.means + "</p><p class='sx-ex'><i>" + g.ex + "</i></p><p class='sx-ctl'><b>Controls:</b> " + g.controls + "</p>"
          : "<p class='sx-hint'>Tap a goal on the triangle.</p>";
      } else if (mode === 1) {
        light([]);
        panel.innerHTML = "<p class='sx-hint'>Tap a control to see which goals it mainly protects.</p>";
        b.controls.forEach(function (c) {
          var x = button("sx-chip", c.name);
          x.addEventListener("click", function () {
            each(chips.children, function (y) { y.classList.toggle("on", y === x); });
            light(c.protects);
            panel.innerHTML = "<h5>" + c.name + "</h5><p>" + c.does + ".</p><p class='sx-ctl'><b>Protects mainly:</b> " +
              (c.protects.length === 3 ? "all three" : c.protects.map(function (k) { return goal(k).name.toLowerCase(); }).join(", ")) + "</p>";
          });
          add(chips, x);
        });
      } else {
        light([]);
        if (ci >= cases.length) {
          panel.innerHTML = "<p class='sx-ok'><b>" + score + " of " + cases.length + "</b> right.</p>";
          var again = button("btn sm ghost", "Try again");
          again.addEventListener("click", function () { ci = 0; score = 0; tried = {}; draw(); });
          add(panel, again);
        } else panel.innerHTML = "<p class='sx-q'><span>" + (ci + 1) + " / " + cases.length + "</span>" + cases[ci].t + "</p><p class='sx-hint'>Tap the goal it harms.</p>";
      }
    }
    var grid = h("div", "sx-cia-grid");
    add(grid, tri, h("div", "sx-cia-right"));
    add(grid.lastChild, chips, panel);
    add(w, tabs, grid);
    draw();
    return w;
  };

  /* ---- 6.2 warm-up: an inbox of subject lines; mark each real or suspicious, then see why.
     { items: [{ subject, verdict: "real" | "suspicious", why }] } */
  B.inbox = function (b) {
    var ctx = CTX, w = h("div", "sx sx-inbox rv"), list = h("ol", "sx-mails");
    practiceTotal += b.items.length;
    b.items.forEach(function (it, i) {
      var li = h("li", "sx-mail");
      li.innerHTML = "<span class='sx-mail-ico'>" + svg("doc") + "</span><span class='sx-mail-s'>" + it.subject + "</span>" +
        "<span class='sx-mail-act'><button type='button' data-v='real'>Real</button><button type='button' data-v='suspicious'>Suspicious</button></span><p class='sx-mail-why' hidden></p>";
      each(li.querySelectorAll("button"), function (x) {
        x.addEventListener("click", function () {
          var ok = x.dataset.v === it.verdict;
          each(li.querySelectorAll("button"), function (y) { y.disabled = true; y.classList.toggle("on", y.dataset.v === it.verdict); });
          if (!ok) x.classList.add("miss");
          li.classList.add(it.verdict === "real" ? "is-real" : "is-sus");
          var why = li.querySelector(".sx-mail-why");
          why.innerHTML = "<b>" + (ok ? "Right: " : "Not quite: ") + (it.verdict === "real" ? "real." : "suspicious.") + "</b> " + it.why;
          why.hidden = false;
          record(ctx + "." + i, ok);
          if (typeof hitStreak === "function") hitStreak(ok);
        });
      });
      add(list, li);
    });
    add(w, list);
    return w;
  };

  /* replay a lab's animation on its own while it is on screen: it starts again when the reader scrolls to it, rests
     between runs, and stops when it is scrolled away or the tab is hidden. Not with less motion (reduce). */
  var SX_REST = 2600;
  function sxAutoplay(w, replay, halt) {
    var st = { on: false, held: false };
    if (reduce || !("IntersectionObserver" in window)) return st;
    new IntersectionObserver(function (es) {
      var e = es[es.length - 1];
      if (e.isIntersecting && !st.on) { st.on = true; replay(); }
      else if (!e.isIntersecting && st.on) { st.on = false; halt(); }
    }, { threshold: .35 }).observe(w);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden && st.on) { st.held = true; halt(); }
      else if (!document.hidden && st.held) { st.held = false; if (st.on) replay(); }
    });
    return st;
  }

  /* ---- 6.2 types of malware: a small lab of computers; choose a type and watch what it does.
     { items: [{ k: virus|worm|trojan|ransomware|spyware|keylogger|botnet, name, how, effect }] } */
  B.malwarelab = function (b) {
    var w = h("div", "sx sx-mal rv"), cur = 0, t = [], kl = "";
    var stage = h("div", "sx-mal-stage"), info = h("div", "sx-mal-info"), play = button("btn sm", svg("play") + "Play again");
    info.setAttribute("aria-live", "polite");
    var tabs = sxTabs(b.items.map(function (it) { return it.name; }), 0, function (i) { cur = i; show(); });
    tabs.classList.add("sx-scroll");
    function later(fn, ms) { t.push(setTimeout(fn, reduce ? 0 : ms)); }
    function stop() { t.forEach(clearTimeout); t = []; }
    function pc(n, extra) { return "<div class='sx-pc" + (extra ? " " + extra : "") + "' data-n='" + n + "'>" + svg("monitor") + "<span class='sx-pc-badge'></span></div>"; }
    function show() {
      stop();
      var it = b.items[cur], k = it.k, html = "";
      info.innerHTML = "<h5>" + it.name + "</h5><p><b>How it works:</b> " + it.how + "</p><p><b>Typical effect:</b> " + it.effect + "</p>";
      if (k === "virus") html = "<div class='sx-files'>" + [1, 2, 3, 4, 5].map(function (n) { return "<span class='sx-file' data-n='" + n + "'>" + svg("doc") + "</span>"; }).join("") + "</div><p class='sx-cap'>A file with a virus is opened…</p>";
      else if (k === "worm") html = "<div class='sx-netrow'>" + [1, 2, 3, 4, 5].map(function (n) { return pc(n); }).join("<i class='sx-wire'></i>") + "</div><p class='sx-cap'>Nobody opens a file.</p>";
      else if (k === "trojan") html = "<div class='sx-troj'><span class='sx-gift'>" + svg("star") + "<b>Useful program</b></span><span class='sx-bdoor'>" + svg("exit") + "<b>back door</b></span><span class='sx-att'>" + svg("user") + "<b>attacker</b></span></div>";
      else if (k === "ransomware") html = "<div class='sx-files'>" + [1, 2, 3, 4, 5].map(function (n) { return "<span class='sx-file' data-n='" + n + "'>" + svg("doc") + "</span>"; }).join("") + "</div><div class='sx-note' hidden>" + svg("lock") + "<b>" + (b.ransomNote || "files cannot be opened") + "</b></div>";
      else if (k === "spyware") html = "<div class='sx-spy'><div class='sx-browser'><span>" + svg("globe") + "</span><ol class='sx-hist'></ol></div><div class='sx-eye'>" + svg("eye") + "<ol class='sx-log'></ol></div></div>";
      else if (k === "keylogger") html = "<div class='sx-kl'><label class='sx-kl-in'>Type a password here <input type='text' maxlength='24' autocomplete='off' autocorrect='off' autocapitalize='off' spellcheck='false' data-lpignore='true' data-1p-ignore='true' data-bwignore='true' data-form-type='other' aria-label='Type something: the keylogger records every key'></label><div class='sx-eye'>" + svg("keyboard") + "<code class='sx-keys'></code></div></div>";
      else if (k === "botnet") html = "<div class='sx-bot'><span class='sx-boss'>" + svg("user") + "<b>attacker</b></span><div class='sx-bots'>" + [1, 2, 3, 4, 5, 6].map(function (n) { return pc(n, "bot"); }).join("") + "</div><span class='sx-target'>" + svg("monitor") + "<b>a website</b><i class='sx-load'><i></i></i></span></div>";
      stage.innerHTML = html;
      stage.className = "sx-mal-stage"; /* a fresh start: no flood or crash left from the last run */
      stage.dataset.k = k;
      run(k);
      /* how long each animation runs (ms), then the rest and the next run; the keylogger waits for the reader's typing */
      var END = { virus: 4000, worm: 3600, trojan: 2400, ransomware: 2700, botnet: 3700, spyware: 700 + (b.spyItems || ["", ""]).length * 700 };
      if (auto && auto.on && END[k]) later(show, END[k] + SX_REST);
    }
    function run(k) {
      var q = function (s) { return stage.querySelector(s); }, qa = function (s) { return stage.querySelectorAll(s); };
      if (k === "virus") {
        later(function () { q(".sx-file[data-n='1']").classList.add("open", "sx-bad"); q(".sx-cap").textContent = "…it spreads when the file is opened: files are damaged or deleted."; }, 1600);
        [2, 3, 4].forEach(function (n, i) { later(function () { q(".sx-file[data-n='" + n + "']").classList.add("sx-bad"); }, 2200 + i * 450); });
        later(function () { q(".sx-file[data-n='4']").classList.add("gone"); }, 3800);
      } else if (k === "worm") {
        [1, 2, 3, 4, 5].forEach(function (n, i) { later(function () { q(".sx-pc[data-n='" + n + "']").classList.add("sx-bad"); if (i) qa(".sx-wire")[i - 1].classList.add("hot"); }, 400 + i * 550); });
        later(function () { stage.classList.add("crash"); q(".sx-cap").textContent = "It spreads by itself across the network: the network slows down or crashes."; }, 3300);
      } else if (k === "trojan") {
        later(function () { q(".sx-gift").classList.add("open"); }, 600);
        later(function () { q(".sx-bdoor").classList.add("on"); }, 1400);
        later(function () { q(".sx-att").classList.add("in"); }, 2100);
      } else if (k === "ransomware") {
        [1, 2, 3, 4, 5].forEach(function (n, i) { later(function () { q(".sx-file[data-n='" + n + "']").classList.add("locked"); }, 400 + i * 350); });
        later(function () { q(".sx-note").hidden = false; }, 2400);
      } else if (k === "spyware") {
        (b.spyItems || ["browsing", "personal data"]).forEach(function (p, i) {
          later(function () { add(q(".sx-hist"), h("li", null, p)); add(q(".sx-log"), h("li", "in", p)); }, 500 + i * 700);
        });
      } else if (k === "keylogger") {
        var inp = q("input"), keys = q(".sx-keys");
        kl = "";
        inp.addEventListener("keydown", function (e) {
          if (e.key.length === 1) kl += e.key; else if (e.key === "Backspace") kl += "⌫";
          keys.textContent = kl.slice(-30);
          keys.classList.remove("blip"); void keys.offsetWidth; keys.classList.add("blip");
        });
        inp.addEventListener("input", function (e) { if (e.inputType === "insertText" && e.data && !kl.endsWith(e.data)) { kl += e.data; keys.textContent = kl.slice(-30); } });
      } else if (k === "botnet") {
        [1, 2, 3, 4, 5, 6].forEach(function (n, i) { later(function () { q(".sx-pc[data-n='" + n + "']").classList.add("sx-bad"); }, 300 + i * 250); });
        later(function () { stage.classList.add("flood"); }, 2000);
        later(function () { q(".sx-target").classList.add("down"); }, 3400);
      }
    }
    play.addEventListener("click", show);
    var grid = h("div", "sx-mal-grid");
    add(grid, stage, info);
    var manual = reduce || !("IntersectionObserver" in window);
    add(w, tabs, grid, manual ? play : null);
    var auto = null;
    show();
    auto = sxAutoplay(w, show, stop);
    return w;
  };

  /* ---- 6.2 anatomy of a phishing email: a (fictional) message in a mail window; find its red flags by tapping
     them. Hovering or focusing the button shows where its link really goes, in a status bar.
     { label, from, subject, greeting, body: [{ text, flag? }], button, link, sign: [..], flags: [{ k, text }] } */
  B.phishmail = function (b) {
    var ctx = CTX, w = h("div", "sx sx-phish rv"), found = {}, shown = false, flags = b.flags || [];
    practiceTotal += 1;
    var num = {}; flags.forEach(function (f, i) { num[f.k] = i + 1; });
    function spot(k, html, tag) { return "<" + (tag || "span") + " class='sx-spot' data-k='" + k + "' tabindex='0' role='button'>" + html + "<i class='sx-pin'>" + (num[k] || "") + "</i></" + (tag || "span") + ">"; }
    var mail = h("div", "sx-mailwin");
    mail.innerHTML = "<div class='sx-mw-bar'><span></span><span></span><span></span><b>Inbox</b><small>" + (b.label || "") + "</small></div>" +
      "<div class='sx-mw-head'><p><span>From:</span> " + spot("from", b.from) + "</p><p><span>Subject:</span> " + spot("subject", "<b>" + b.subject + "</b>") + "</p></div>" +
      "<div class='sx-mw-body'><p>" + spot("greet", b.greeting) + "</p>" +
        b.body.map(function (p) { return "<p>" + (p.flag ? spot(p.flag, p.text) : p.text) + "</p>"; }).join("") +
        "<p class='sx-mw-btnrow'>" + spot("link", "<span class='sx-mw-btn'>" + b.button + "</span>") + "</p>" +
        "<p>" + spot("sign", b.sign.join("<br>")) + "</p></div>" +
      "<div class='sx-mw-status' aria-hidden='true'></div>";
    var side = h("div", "sx-flags"), count = h("p", "sx-flag-count"), showAll = button("btn sm ghost", "Show all red flags");
    count.setAttribute("aria-live", "polite");
    var ol = h("ol", "sx-flag-list");
    flags.forEach(function (f) { add(ol, h("li", null, "<i>" + num[f.k] + "</i><span>" + f.text + "</span>")); });
    add(side, h("h5", null, "Red flags"), count, ol, showAll);
    var status = mail.querySelector(".sx-mw-status");
    function hit(k, auto) {
      if (found[k]) return;
      found[k] = 1;
      each(mail.querySelectorAll(".sx-spot[data-k='" + k + "']"), function (x) { x.classList.add("hit"); });
      var li = ol.children[num[k] - 1]; if (li) li.classList.add("on");
      var n = Object.keys(found).length;
      count.innerHTML = "<b>" + n + " of " + flags.length + "</b> found" + (n === flags.length && !shown ? " — all of them." : "");
      if (n === flags.length && !auto) { record(ctx, !shown); if (typeof hitStreak === "function") hitStreak(!shown); }
    }
    each(mail.querySelectorAll(".sx-spot"), function (x) {
      x.addEventListener("click", function (e) { e.preventDefault(); hit(x.dataset.k); });
      x.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hit(x.dataset.k); } });
    });
    var btn = mail.querySelector(".sx-spot[data-k='link']");
    function peek(on) { status.textContent = on ? "Link: " + b.link : ""; status.classList.toggle("on", on); }
    btn.addEventListener("pointerenter", function () { peek(true); }); btn.addEventListener("pointerleave", function () { peek(false); });
    btn.addEventListener("focus", function () { peek(true); }); btn.addEventListener("blur", function () { peek(false); });
    showAll.addEventListener("click", function () { if (Object.keys(found).length < flags.length) { if (!shown) record(ctx, false); shown = true; } flags.forEach(function (f) { hit(f.k, true); }); });
    count.innerHTML = "<b>0 of " + flags.length + "</b> found. Tap each suspicious part of the email.";
    var grid = h("div", "sx-phish-grid"); add(grid, mail, side);
    add(w, grid);
    return w;
  };

  /* ---- 6.2 authentication: choose how a login proves who you are; it is MFA only with two or more DIFFERENT
     factors. With a password, its length is checked against the guidance (15 alone, 8 with MFA).
     { factors: [{ k, name, ex }], methods: [{ label, f, pw? }], alone, withMfa, rules: [..] } */
  B.authlab = function (b) {
    var w = h("div", "sx sx-auth rv"), on = {};
    var pick = h("div", "sx-auth-pick"), slots = h("div", "sx-auth-slots"), verdict = h("div", "sx-auth-verdict"), pw = h("div", "sx-auth-pw");
    verdict.setAttribute("aria-live", "polite");
    var ICON = { know: "keyboard", have: "phone", are: "user" };
    b.factors.forEach(function (f) { add(slots, h("div", "sx-slot sx-f-" + f.k, svg(ICON[f.k] || "lock") + "<b>" + f.name + "</b><small>" + f.ex + "</small>")); });
    add(pick, h("p", "sx-hint", "Choose up to three ways to log in:"));
    var row = h("div", "sx-chips"); add(pick, row);
    b.methods.forEach(function (m, i) {
      var c = button("sx-chip sx-f-" + m.f, m.label);
      c.setAttribute("aria-pressed", "false");
      c.addEventListener("click", function () {
        if (on[i]) delete on[i]; else if (Object.keys(on).length < 3) on[i] = 1;
        draw();
      });
      add(row, c);
    });
    pw.innerHTML = "<label>Try a password <input type='text' autocomplete='off' spellcheck='false' maxlength='64' aria-label='Try a password'></label><div class='sx-pw-meter'><i></i></div><p class='sx-pw-says'></p>";
    var input = pw.querySelector("input");
    input.addEventListener("input", draw);
    var rules = h("div", "sx-auth-rules", "<h5>" + (b.rulesTitle || "Passwords") + "</h5>" + bullets(b.rules || []).outerHTML);
    function draw() {
      var picked = Object.keys(on).map(function (i) { return b.methods[i]; }), kinds = {};
      picked.forEach(function (m) { kinds[m.f] = 1; });
      each(row.children, function (c, i) { c.classList.toggle("on", !!on[i]); c.setAttribute("aria-pressed", on[i] ? "true" : "false"); });
      each(slots.children, function (s, i) { s.classList.toggle("lit", !!kinds[b.factors[i].k]); });
      var n = Object.keys(kinds).length, mfa = n >= 2, name = function (k) { return b.factors.filter(function (f) { return f.k === k; })[0].name; };
      if (!picked.length) verdict.innerHTML = "<p class='sx-hint'>Nothing chosen yet.</p>";
      else if (mfa) verdict.innerHTML = "<p class='sx-ok'>" + svg("check") + "<b>MFA:</b> " + n + " different factors (" + Object.keys(kinds).map(name).join(" + ") + ").</p>";
      else verdict.innerHTML = "<p class='sx-no'>" + svg("close") + "<b>Not MFA:</b> " + (picked.length > 1 ? "all of these are " + name(picked[0].f) + ". MFA needs two or more different factors." : "one factor only (" + name(picked[0].f) + ").") + "</p>";
      var usesPw = picked.some(function (m) { return m.pw; });
      pw.hidden = !usesPw;
      if (usesPw) {
        var need = mfa ? b.withMfa : b.alone, len = Array.from(input.value).length, ok = len >= need;
        pw.querySelector(".sx-pw-meter i").style.width = Math.min(100, len / need * 100) + "%";
        pw.classList.toggle("ok", ok);
        pw.querySelector(".sx-pw-says").innerHTML = "<b>" + len + " / " + need + "</b> characters " + (mfa ? "(a password with MFA)" : "(a password used alone)") + (ok ? ": long enough." : ".");
      }
    }
    var grid = h("div", "sx-auth-grid"); add(grid, pick, h("div", "sx-auth-right"));
    add(grid.lastChild, slots, verdict, pw);
    add(w, grid, rules);
    draw();
    return w;
  };

  /* ---- 6.2 how encryption works: type a message, encrypt it with a key, send it past someone listening on the
     network, and decrypt it. Symmetric (one shared key) or public-key (the public key encrypts; only the private
     key decrypts). With the wrong key it stays unreadable. The scrambling is a picture of the idea, not a real cipher.
     { plain, steps: [{ name, html }] (the five steps), modes: [{ name, note }], https } */
  B.cryptolab = function (b) {
    var w = h("div", "sx sx-crypt rv"), mode = 0, wrong = false, busy = 0;
    var CH = "AbCdEfGhJkLmNpQrStUvWxYz23456789#$%&!?*+=@";
    function scramble(s, seed) { return Array.from(s).map(function (c, i) { var x = (c.charCodeAt(0) * 7 + seed * 13 + i * 5) % CH.length; return CH[x]; }).join(""); }
    var tabs = sxTabs(b.modes.map(function (m) { return m.name; }), 0, function (i) { mode = i; reset(); });
    var row = h("div", "sx-crypt-row");
    row.innerHTML =
      "<div class='sx-c-end'><b>Sender</b><input class='sx-c-in' maxlength='24' aria-label='Plaintext to send' spellcheck='false'></div>" +
      "<div class='sx-c-key sx-k-enc'>" + svg("lock") + "<span></span></div>" +
      "<div class='sx-c-wire'><span class='sx-c-pkt'></span><div class='sx-c-spy'>" + svg("eye") + "<code></code></div></div>" +
      "<div class='sx-c-key sx-k-dec'>" + svg("lock") + "<span></span></div>" +
      "<div class='sx-c-end'><b>Receiver</b><output class='sx-c-out'></output></div>";
    var steps = h("ol", "sx-c-steps");
    b.steps.forEach(function (s, i) { add(steps, h("li", null, "<i>" + (i + 1) + "</i><b>" + s.name + "</b><span>" + s.html + "</span>")); });
    var ctl = h("div", "sx-c-ctl"), send = button("btn sm", svg("play") + "Encrypt and send"), wk = h("label", "sx-c-wrong", "<input type='checkbox'><span>The receiver uses the wrong key</span>");
    var note = h("p", "sx-c-note"); note.setAttribute("aria-live", "polite");
    add(ctl, send, wk);
    var inp = row.querySelector(".sx-c-in"); inp.value = b.plain;
    var out = row.querySelector(".sx-c-out"), spy = row.querySelector(".sx-c-spy code"), pkt = row.querySelector(".sx-c-pkt");
    function keys() {
      var enc = row.querySelector(".sx-k-enc span"), dec = row.querySelector(".sx-k-dec span");
      row.classList.toggle("pk", mode === 1);
      if (mode === 0) { enc.textContent = "shared key"; dec.textContent = wrong ? "a different key" : "shared key"; }
      else { enc.textContent = "public key"; dec.textContent = wrong ? "public key" : "private key"; }
      row.querySelector(".sx-k-dec").classList.toggle("sx-bad", wrong);
    }
    function lightStep(i) { each(steps.children, function (li, k) { li.classList.toggle("now", k === i); li.classList.toggle("done", k < i); }); }
    function morph(el, from, to, ms, done) {
      if (reduce) { el.textContent = to; if (done) done(); return; }
      var t0 = performance.now(), L = Math.max(from.length, to.length);
      (function f(t) {
        var k = Math.min(1, (t - t0) / ms), n = Math.floor(k * L), s = "";
        for (var i = 0; i < L; i++) s += i < n ? (to[i] || "") : CH[(i * 11 + Math.floor(t / 60)) % CH.length];
        el.textContent = s;
        if (k < 1) busy = requestAnimationFrame(f); else if (done) done();
      })(t0);
    }
    function reset() { cancelAnimationFrame(busy); out.textContent = ""; spy.textContent = ""; out.className = "sx-c-out"; pkt.className = "sx-c-pkt"; note.innerHTML = b.modes[mode].note; lightStep(-1); keys(); }
    function go() {
      reset();
      var plain = inp.value || b.plain, cipher = scramble(plain, 3), bad = scramble(cipher, 8);
      lightStep(0);
      setTimeout(function () { lightStep(1); }, reduce ? 0 : 500);
      morph(spy, plain, cipher, reduce ? 0 : 700, function () {
        lightStep(2);
        pkt.classList.add("go");
        setTimeout(function () {
          lightStep(3);
          morph(out, cipher, wrong ? bad : plain, reduce ? 0 : 800, function () {
            lightStep(wrong ? 3 : 4);
            out.classList.add(wrong ? "sx-bad" : "ok");
            note.innerHTML = wrong ? "<b>Still unreadable:</b> " + (mode === 0 ? "only the same shared key reverses it." : "only the private key decrypts.") : b.modes[mode].note;
          });
        }, reduce ? 0 : 900);
      });
    }
    send.addEventListener("click", go);
    wk.querySelector("input").addEventListener("change", function (e) { wrong = e.target.checked; reset(); });
    add(w, tabs, row, ctl, note, steps, b.https ? h("p", "sx-c-https", svg("lock") + "<span>" + b.https + "</span>") : null);
    reset();
    return w;
  };

  /* ---- 6.2 common cyberattacks: choose an attack and watch it happen.
     { items: [{ k: ddos|mitm|brute|stuffing|sqli|zeroday, name, what, ex }], labels?: {} } */
  B.attacklab = function (b) {
    var w = h("div", "sx sx-atk rv"), cur = 0, t = [], L = b.labels || {};
    var stage = h("div", "sx-atk-stage"), info = h("div", "sx-mal-info"), again = button("btn sm", svg("play") + "Play again");
    info.setAttribute("aria-live", "polite");
    var tabs = sxTabs(b.items.map(function (it) { return it.name; }), 0, function (i) { cur = i; show(); });
    tabs.classList.add("sx-scroll");
    function later(fn, ms) { t.push(setTimeout(fn, reduce ? 0 : ms)); }
    function node(cls, icon, label) { return "<span class='sx-node " + cls + "'>" + svg(icon) + "<b>" + label + "</b></span>"; }
    function show() {
      t.forEach(clearTimeout); t = [];
      var it = b.items[cur], k = it.k, html = "";
      info.innerHTML = "<h5>" + it.name + "</h5><p><b>What happens:</b> " + it.what + "</p><p><b>Example:</b> " + it.ex + "</p>";
      if (k === "ddos") html = "<div class='sx-flood'><div class='sx-bots'>" + Array(8).join("<span class='sx-bot'>" + svg("monitor") + "</span>") + "</div><div class='sx-streams'>" + Array(13).join("<i></i>") + "</div>" + node("sx-srv", "monitor", L.server || "server") + "</div><div class='sx-loadbar'><i></i><b></b></div>";
      else if (k === "mitm") html = "<div class='sx-mitm'>" + node("sx-u", "laptop", L.user || "user") + "<i class='sx-ln'></i>" + node("sx-mid", "wifi", L.wifi || "fake public Wi-Fi") + "<i class='sx-ln'></i>" + node("sx-web", "globe", L.site || "website") + "<span class='sx-env'>" + svg("doc") + "</span><span class='sx-read'>" + svg("eye") + "</span></div>";
      else if (k === "brute") html = "<div class='sx-brute'><div class='sx-lock'>" + svg("lock") + "</div><div class='sx-pinpad'><span>0</span><span>0</span><span>0</span><span>0</span></div><p class='sx-tries'></p></div>";
      else if (k === "stuffing") html = "<div class='sx-stuff'><div class='sx-leak'>" + svg("doc") + "<b>" + (L.leak || "leaked password") + "</b></div><div class='sx-sites'>" + [1, 2, 3, 4].map(function (n) { return "<span class='sx-site' data-n='" + n + "'>" + svg("globe") + "<b>" + (L.siteN || "site") + " " + n + "</b><i></i></span>"; }).join("") + "</div></div>";
      else if (k === "sqli") html = "<div class='sx-sqli'><div class='sx-form'><b>" + (L.form || "a form") + "</b><span class='sx-field'><code></code></span></div><i class='sx-ln'></i><div class='sx-table'>" + Array(7).join("<span></span>") + "</div><b class='sx-cap'>" + (L.db || "database") + "</b></div>";
      else if (k === "zeroday") html = "<div class='sx-zero'><i class='sx-track'></i>" +
        "<span class='sx-z sx-z1'><b>" + (L.vuln || "vulnerability") + "</b></span><span class='sx-z sx-z2'><b>" + (L.attack || "attack") + "</b></span>" +
        "<span class='sx-z sx-z3'><b>" + (L.vendor || "the vendor knows") + "</b></span><span class='sx-z sx-z4'><b>" + (L.patch || "patch") + "</b></span></div>";
      stage.innerHTML = html; stage.dataset.k = k;
      stage.className = "sx-atk-stage"; /* a fresh start: no flood, hit or leak left from the last run */
      run(k);
      var END = { ddos: 3000, mitm: 3000, brute: 3000, stuffing: 2700, sqli: 400 + (L.sql || "malicious SQL").length * 60 + 900, zeroday: 3000 };
      if (auto && auto.on && END[k]) later(show, END[k] + SX_REST);
    }
    function run(k) {
      var q = function (s) { return stage.querySelector(s); };
      if (k === "ddos") {
        later(function () { stage.classList.add("on"); }, 200);
        [20, 45, 70, 92, 100].forEach(function (p, i) { later(function () { q(".sx-loadbar i").style.width = p + "%"; q(".sx-loadbar b").textContent = p < 100 ? p + "%" : (L.offline || "offline"); if (p === 100) q(".sx-srv").classList.add("down"); }, 500 + i * 550); });
      } else if (k === "mitm") {
        later(function () { q(".sx-env").classList.add("a"); }, 300);
        later(function () { q(".sx-read").classList.add("on"); q(".sx-mid").classList.add("sx-bad"); }, 1300);
        later(function () { q(".sx-env").classList.add("b"); }, 2100);
      } else if (k === "brute") {
        var target = 1000 + Math.floor(Math.random() * 8999), n = 0, d = stage.querySelectorAll(".sx-pinpad span"), tries = q(".sx-tries");
        var step = Math.ceil(target / 60);
        (function spin() {
          n = Math.min(target, n + step);
          String(n).padStart(4, "0").split("").forEach(function (c, i) { d[i].textContent = c; });
          tries.textContent = n.toLocaleString("en-US") + " " + (L.tries || "tries");
          if (n < target) later(spin, 40); else { q(".sx-lock").classList.add("open"); stage.classList.add("hit"); }
        })();
      } else if (k === "stuffing") {
        var reused = b.reused || [2, 4];
        [1, 2, 3, 4].forEach(function (s, i) { later(function () { var el = q(".sx-site[data-n='" + s + "']"); el.classList.add("try", reused.indexOf(s) !== -1 ? "in" : "no"); }, 500 + i * 600); });
      } else if (k === "sqli") {
        var code = q(".sx-field code"), txt = L.sql || "malicious SQL", i2 = 0;
        (function type() { code.textContent = txt.slice(0, ++i2); if (i2 < txt.length) later(type, 60); else later(function () { stage.classList.add("leak"); }, 400); })();
      } else if (k === "zeroday") {
        ["sx-z1", "sx-z2", "sx-z3", "sx-z4"].forEach(function (c, i) { later(function () { q("." + c).classList.add("on"); }, 300 + i * 800); });
      }
    }
    again.addEventListener("click", show);
    var grid = h("div", "sx-mal-grid"); add(grid, stage, info);
    add(w, tabs, grid, reduce || !("IntersectionObserver" in window) ? again : null);
    var auto = null;
    show();
    auto = sxAutoplay(w, show, function () { t.forEach(clearTimeout); t = []; });
    return w;
  };

  /* ---- 6.3 responding to an incident: a lab PC goes through the six steps (notice, contain, report, fix, recover,
     learn); each step changes the scene and is said in the passive, as in the lecture.
     { steps: [{ name, html }], note } */
  B.incidentlab = function (b) {
    var w = h("div", "sx sx-ir rv"), n = b.steps.length;
    var stage = h("div", "sx-ir-stage");
    stage.innerHTML =
      "<div class='sx-ir-pc'><div class='sx-ir-screen'><span class='sx-ir-warn'>" + svg("warn") + "</span><span class='sx-ir-bug'>" + svg("bug") + "</span><span class='sx-ir-files'>" + Array(5).join("<i>" + svg("doc") + "</i>") + "</span><span class='sx-ir-acct'>" + svg("lock") + "</span></div><span class='sx-ir-stand'></span></div>" +
      "<span class='sx-ir-cable'><i></i></span><span class='sx-ir-net'>" + svg("net") + "</span>" +
      "<span class='sx-ir-mail'>" + svg("doc") + svg("clock") + "</span><span class='sx-ir-it'>" + svg("headset") + "<b>IT</b></span>" +
      "<span class='sx-ir-key'>" + svg("repeat") + "</span><span class='sx-ir-patch'>" + svg("shield") + "</span>" +
      "<span class='sx-ir-backup'>" + svg("drive") + "</span><span class='sx-ir-learn'>" + svg("search") + svg("list") + "</span>";
    var cards = h("ol", "sx-ir-cards");
    b.steps.forEach(function (s, i) { add(cards, h("li", null, "<i>" + (i + 1) + "</i><b>" + s.name + "</b><span>" + s.html + "</span>")); });
    function show(k) {
      for (var i = 0; i < n; i++) stage.classList.toggle("at" + i, i <= k);
      stage.dataset.now = k;
      each(cards.children, function (li, i) { li.classList.toggle("now", i === k); li.classList.toggle("done", i < k); });
    }
    var s = stepper(n, function (k) { show(k); }, 2600, function (k) { return b.steps[k].name + ". " + b.steps[k].html; });
    add(w, stage, s.rail, cards, s.nav, b.note ? h("p", "sx-ir-note", b.note) : null);
    s.go(0);
    return w;
  };

  /* ---- 6.3 from incident to solution: tap an incident to see the immediate action and the prevention.
     { items: [{ icon, incident, now, prevent }] } */
  B.incidentdesk = function (b) {
    var w = h("div", "sx sx-desk rv"), tiles = h("div", "sx-desk-tiles"), card = h("div", "sx-desk-card");
    card.setAttribute("aria-live", "polite");
    function list(s) { return "<ul>" + s.split(/;\s*/).map(function (x) { return "<li>" + svg("check") + "<span>" + x + "</span></li>"; }).join("") + "</ul>"; }
    b.items.forEach(function (it, i) {
      var t = button("sx-desk-tile", ico(it.icon) + "<b>" + it.incident + "</b>");
      t.addEventListener("click", function () {
        each(tiles.children, function (x) { x.classList.toggle("on", x === t); });
        card.innerHTML = "<h5>" + ico(it.icon) + it.incident + "</h5><div class='sx-desk-cols'><div class='sx-now'><b>" + (b.nowLabel || "Immediate action") + "</b>" + list(it.now) +
          "</div><div class='sx-prev'><b>" + (b.preventLabel || "Prevention") + "</b>" + list(it.prevent) + "</div></div>";
        card.classList.remove("in"); void card.offsetWidth; card.classList.add("in");
      });
      add(tiles, t);
    });
    card.innerHTML = "<p class='sx-hint'>Tap an incident.</p>";
    add(w, tiles, card);
    return w;
  };

  /* ---- 6.3 writing: an 80–100-word incident description, with a live word count and the lecture's checklist ticked
     as the language appears. The text stays in this browser only.
     { choices: [..], checks: [{ k: when|cont|passive|perfect|recs, label }], min, max } */
  B.writecheck = function (b) {
    var w = h("div", "sx sx-write rv"), KEY = "forlab:" + S.store + ":" + L.code + ":write";
    var chips = h("div", "sx-chips"), ta = h("textarea", "sx-w-text"), meter = h("div", "sx-w-count"), list = h("ul", "sx-w-checks");
    ta.rows = 7; ta.placeholder = b.placeholder || ""; ta.setAttribute("aria-label", b.aria || "Your incident description");
    (b.choices || []).forEach(function (c) {
      var x = button("sx-chip", c);
      x.addEventListener("click", function () { each(chips.children, function (y) { y.classList.toggle("on", y === x); }); });
      add(chips, x);
    });
    var TESTS = {
      when: function (s) { return /\b(on (monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d)|at (about |around )?\d|yesterday|last (night|week|month)|this (morning|afternoon|evening))/i.test(s); },
      cont: function (s) { return /\b(was|were) \w+ing\b/i.test(s); },
      passive: function (s) { return /\b(was|were|is|are|been|be) (\w+ed|stolen|taken|broken|lost|sent|written|seen|hit|done|made|given|known|found|left|caught|told|kept|shown|encrypted)\b/i.test(s); },
      perfect: function (s) { return /\b(has|have)( not)? (been|\w+ed|\w+en)\b/i.test(s); },
      recs: function (s) { return (s.match(/\b(should|must|recommends? \w+ing|advise \w+ to)\b/gi) || []).length >= 2; },
      own: function (s) { return wordsOf(s).length >= 12 && !copied(s); }
    };
    function wordsOf(s) { return s.toLowerCase().replace(/<[^>]+>/g, " ").match(/[a-z0-9’'-]+/g) || []; }
    /* seven words in a row from the lecture's reading text: a copied sentence, not the writer's own words */
    var source = " " + wordsOf(L.scenes.map(function (sc) { return sc.blocks.map(function (x) { return x.t === "reading" ? x.paras.join(" ") : ""; }).join(" "); }).join(" ")).join(" ") + " ";
    function copied(s) { var a = wordsOf(s); for (var i = 0; i + 7 <= a.length; i++) if (source.indexOf(" " + a.slice(i, i + 7).join(" ") + " ") !== -1) return true; return false; }
    /* a check written in the lecture file: { re, min?, not?, label }: at least min different matches, or (not) none */
    (b.checks || []).forEach(function (c, i) {
      if (!c.re) return;
      c.k = "re" + i;
      TESTS[c.k] = function (s) { var seen = {}; (s.match(new RegExp(c.re, "gi")) || []).forEach(function (m) { seen[m.toLowerCase()] = 1; }); var n = Object.keys(seen).length; return c.not ? wordsOf(s).length >= 12 && !n : n >= (c.min || 1); };
    });
    (b.checks || []).forEach(function (c) { add(list, h("li", null, svg("check") + "<span>" + c.label + "</span>")).lastChild.dataset.k = c.k; });
    function draw() {
      var s = ta.value, n = (s.match(/[A-Za-z0-9’'-]+/g) || []).length, inRange = n >= b.min && n <= b.max;
      meter.innerHTML = "<span class='sx-w-bar'><i style='width:" + Math.min(100, n / b.max * 100) + "%'></i><em style='left:" + (b.min / b.max * 100) + "%'></em></span><b>" + n + "</b> words · " + b.min + "–" + b.max;
      meter.classList.toggle("ok", inRange); meter.classList.toggle("over", n > b.max);
      each(list.children, function (li) { var f = TESTS[li.dataset.k]; li.classList.toggle("ok", li.dataset.k === "words" ? inRange : !!(f && f(s))); });
      try { localStorage.setItem(KEY, s); } catch (e) { /* not kept */ }
    }
    try { ta.value = localStorage.getItem(KEY) || ""; } catch (e) { /* none */ }
    ta.addEventListener("input", draw);
    var grid = h("div", "sx-write-grid"); add(grid, h("div", null), list);
    add(grid.firstChild, ta, meter);
    add(w, chips, grid);
    draw();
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

  /* ================================================================== study layouts: a lecture's own text, laid out
     to be scanned. Each block only arranges the words it is given: nothing is added, so a paragraph turned into
     points reads exactly as before, point after point. All of them follow the site's themes and either direction. */

  /* ---- points: the sentences of a paragraph (or the items of a list) as tiles, each with a small marker. A point may
     start with a few of its own words in bold (b), which is how the eye finds it again. Numbers only where the lecture
     itself numbers the items (numbered: true): a paragraph's sentences are not a numbered list.
     { t: "points", cols?: 1 | 2, tone?: "warn" (challenges, in red), numbered?, count?, items: [{ b?, html, tag? }] }
     tag: a short mark above the item, such as its year
     b + " " + html is the sentence, as in the lecture.
     count: words naming what is counted (from the lecture, such as "من مظاهر الفساد السياسي"); the list then opens
     with how many there are, large, which is the number a student remembers ("7 …"). Only for words that name the
     things counted: a sentence that leads into the list ("… من خلال:") is a head instead.
     head: the lecture's words that lead into the list, as a heading over it, with no number */
  B.points = function (b) {
    var items = b.items || [];
    var w = h("ol", "sl-points" + (b.cols === 2 ? " sl-two" : "") + (b.tone === "warn" ? " sl-warn" : ""));
    if (b.count || b.head) {
      var box = h("div", "sl-counted" + (b.tone === "warn" ? " sl-warn" : ""));
      add(box, b.count ? h("p", "sl-count rv", "<b class='sl-count-n'>" + items.length + "</b><span class='sl-count-t'>" + b.count + "</span>")
        : h("p", "sl-head rv", b.head));
      add(box, w);
      fillPoints(w, items, b);
      return box;
    }
    fillPoints(w, items, b);
    return w;
  };
  function fillPoints(w, items, b) {
    items.forEach(function (it, i) {
      var li = h("li", "sl-point rv");
      li.style.setProperty("--d", Math.min(i, 8) * 60 + "ms");
      li.innerHTML = (b.numbered ? "<span class='sl-n' aria-hidden='true'>" + badgeNum(i + 1) + "</span>" : "<span class='sl-m' aria-hidden='true'></span>") + "<div class='sl-t'>" +
        (it.tag ? "<span class='sl-tag'>" + it.tag + "</span>" : "") + (it.b ? "<b class='sl-lead'>" + it.b + "</b> " : "") + it.html + "</div>";
      add(w, li);
    });
  }

  /* ---- recall: remember it now. Cards with a question on the front and the lecture's own answer on the back; tap
     (or Space / Enter) to turn one over, then say whether you knew it. A card you knew leaves the pile, one you did
     not goes to the back, so the pile ends with what you have learned. The dots and the bar show how many you know,
     and what you knew is kept on this device. Nothing is counted as practice or in the quiz.
     { t: "recall", label?, items: [{ q, a }] }   q: a question about the section; a: its answer in the lecture's words */
  B.recall = function (b) {
    var items = b.items || [];
    var known = [];
    var w = h("div", "rc rv");
    var head = h("div", "rc-head");
    add(head, h("p", "rc-k", svg("deck") + "<span>" + (b.label || "Remember it") + "</span>"));
    var meter = h("div", "rc-meter"), meterFill = h("span", "rc-meter-fill"), score = h("span", "rc-score");
    meter.setAttribute("aria-hidden", "true");
    add(meter, meterFill); add(head, score, meter);
    var dots = h("div", "rc-dots");
    dots.setAttribute("aria-hidden", "true");
    var dotEls = items.map(function () { var d = h("i"); add(dots, d); return d; });
    var stage = h("div", "rc-stage");
    var card = h("div", "rc-card");
    card.tabIndex = 0; card.setAttribute("role", "button");
    var inner = h("span", "rc-inner"), front = h("span", "rc-face rc-front"), back = h("span", "rc-face rc-back");
    add(inner, front, back); add(card, inner); add(stage, card);
    var tip = h("p", "rc-tip", "Tap or press Space to flip");
    var acts = h("div", "rc-acts");
    var again = button("btn ghost rc-again", "← Review again"), got = button("btn rc-got", "Got it →");
    add(acts, again, got);
    var done = h("div", "rc-done");
    var restart = button("btn ghost rc-restart", "Start again");
    add(done, h("p", "rc-done-t", "<b>" + svg("check") + "</b><span>All cards known. Well done.</span>"), restart);
    /* the tip and the two buttons share one row, so nothing below moves when the buttons appear */
    var ctl = h("div", "rc-ctl");
    add(ctl, tip, acts);
    add(w, head, dots, stage, ctl, done);

    /* Two layers move, never the same one twice: .rc-inner only turns (the flip, a transition), and .rc-card only
       slides in and out (rc-leave / rc-enter, animations). A new card is set face up while it is out of sight. */
    var pile = [], cur = -1, flipped = false, busy = false;
    function paint() {
      var n = known.length;
      score.textContent = n + " of " + items.length + " known";
      meterFill.style.transform = "scaleX(" + (items.length ? n / items.length : 0) + ")";
      dotEls.forEach(function (d, k) { d.className = known.indexOf(k) >= 0 ? "ok" : (k === cur ? "now" : ""); });
    }
    function show() {
      flipped = false;
      card.classList.remove("flip");
      w.classList.toggle("rc-fin", !pile.length);
      if (!pile.length) { cur = -1; paint(); return; }
      cur = pile[0];
      var it = items[cur];
      front.innerHTML = "<span class='rc-n'>" + (cur + 1) + " / " + items.length + "</span><span class='rc-q'>" + it.q + "</span><span class='rc-turn' aria-hidden='true'>" + svg("arrow") + "</span>";
      back.innerHTML = "<span class='rc-n'>" + (cur + 1) + " / " + items.length + "</span><span class='rc-a'>" + it.a + "</span>";
      card.setAttribute("aria-label", plainOf(it.q));
      card.setAttribute("aria-expanded", "false");
      w.classList.remove("rc-open");
      paint();
    }
    function turn() {
      if (cur < 0 || busy) return;
      flipped = !flipped;
      card.classList.toggle("flip", flipped);
      card.setAttribute("aria-expanded", flipped ? "true" : "false");
      if (flipped) { w.classList.add("rc-open"); card.setAttribute("aria-label", plainOf(items[cur].a)); }
      else card.setAttribute("aria-label", plainOf(items[cur].q));
    }
    function after(el, name, ms, fn) {
      var fired = false;
      function go() { if (fired) return; fired = true; el.removeEventListener("animationend", onEnd); fn(); }
      function onEnd(e) { if (e.target === el && e.animationName === name) go(); }
      el.addEventListener("animationend", onEnd);
      setTimeout(go, ms + 120); /* in case the animation never runs (a hidden tab) */
    }
    function next(knewIt) {
      if (cur < 0 || busy) return;
      var k = pile.shift();
      if (knewIt) { if (known.indexOf(k) < 0) known.push(k); }
      else pile.push(k);
      w.classList.remove("rc-open");
      if (reduce) { show(); return; }
      busy = true;
      card.classList.remove("rc-enter");
      card.dataset.dir = knewIt ? "ok" : "again";
      card.classList.add("rc-leave");
      after(card, "rc-leave", 240, function () {
        inner.classList.add("rc-still");
        show();
        void inner.offsetWidth;
        inner.classList.remove("rc-still");
        card.classList.remove("rc-leave");
        if (!pile.length) { busy = false; return; }
        card.classList.add("rc-enter");
        after(card, "rc-enter", 320, function () { card.classList.remove("rc-enter"); busy = false; });
      });
    }
    card.addEventListener("click", turn);
    card.addEventListener("keydown", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); turn(); } });
    got.addEventListener("click", function () { next(true); });
    again.addEventListener("click", function () { next(false); });
    restart.addEventListener("click", function () { known = []; start(); card.focus(); });
    function start() {
      pile = items.map(function (_, k) { return k; }).filter(function (k) { return known.indexOf(k) < 0; });
      show();
    }
    start();
    return w;
  };

  /* ---- explain: an extra explanation the owner adds to the lecture, where students need it. It is drawn in its
     own colour, with its own label and a dashed edge, so it is never taken for the lecture's text. Inside any other
     text, {{words}} does the same for a few words (05-helpers.js).
     { t: "explain", title?, html }   title: the label (default "Extra explanation") */
  B.explain = function (b) {
    var a = h("aside", "ex rv");
    add(a, h("p", "ex-k", svg("bulb") + "<span>" + (b.title || "Extra explanation") + "</span>"), h("div", "ex-t", b.html));
    return a;
  };

  /* ---- hook: a memory hook (in Arabic "ملقط ذاكرة") that the owner asks for: a short way to hold a list, a number
     or a year in mind. Like explain, it is the owner's extra and never the lecture's text, so it is drawn as a note
     clipped onto the page with its own label.
     { t: "hook", title?, html }   title: the label (default "Memory hook") */
  B.hook = function (b) {
    var a = h("aside", "hk rv");
    var clip = h("span", "hk-clip");
    clip.setAttribute("aria-hidden", "true");
    add(a, clip, h("p", "hk-k", "<span>" + (b.title || "Memory hook") + "</span>"), h("div", "hk-t", b.html));
    return a;
  };

  /* ---- drill: the two kinds of question the exam asks about a section, answered in the lecture's own words.
     - count ("عدّد"): list the items. One empty ring stands for each item, and the number of items is shown, so the
       student knows how many to name. "Next" writes the next item and fills its ring, so each one can be said before
       it is seen; "Show all" writes the rest.
     - why ("علّل"): give the reason. The answer stays covered until "Show the answer".
     Nothing is scored. q is the question without its verb: the card writes the verb (List / Give the reason).
     { t: "drill", items: [{ k: "count", q, list: [html] } | { k: "why", q, a }] } */
  B.drill = function (b) {
    var w = h("div", "dr rv");
    (b.items || []).forEach(function (it, i) {
      var count = it.k === "count", list = it.list || [];
      var c = h("div", "dr-card " + (count ? "dr-count" : "dr-why"));
      c.style.setProperty("--d", Math.min(i, 6) * 70 + "ms");
      var q = h("p", "dr-q");
      q.innerHTML = "<span class='dr-k'><span>" + (count ? "List" : "Give the reason") + "</span></span><span class='dr-qt'>" + it.q +
        (count ? " <b class='dr-num'>(" + badgeNum(list.length) + ")</b>" : "") + "</span>";
      add(c, q);
      var acts = h("div", "dr-acts");
      if (count) {
        var rings = h("div", "dr-rings");
        rings.setAttribute("aria-hidden", "true");
        var ringEls = list.map(function (_, k) { var r = h("i", null, badgeNum(k + 1)); add(rings, r); return r; });
        var ol = h("ol", "dr-list");
        var lis = list.map(function (x, k) {
          var li = h("li", null, "<span class='dr-n' aria-hidden='true'>" + badgeNum(k + 1) + "</span><span>" + x + "</span>");
          add(ol, li); return li;
        });
        var shown = 0;
        var nxt = button("btn sm dr-next", "Next →"), all = button("btn sm ghost dr-all", "Show all"), again = button("btn sm ghost dr-again", "Start again");
        var paint = function () {
          lis.forEach(function (li, k) { li.classList.toggle("on", k < shown); li.inert = k >= shown; });
          ringEls.forEach(function (r, k) { r.classList.toggle("on", k < shown); });
          nxt.hidden = all.hidden = shown >= list.length; again.hidden = shown < list.length;
          c.classList.toggle("dr-done", shown >= list.length);
        };
        nxt.addEventListener("click", function () { shown = Math.min(list.length, shown + 1); paint(); });
        all.addEventListener("click", function () { shown = list.length; paint(); });
        again.addEventListener("click", function () { shown = 0; paint(); nxt.focus(); });
        add(acts, nxt, all, again);
        add(c, rings, acts, ol);
        paint();
      } else {
        var ans = h("div", "dr-a", it.a);
        var show = button("btn sm dr-show", "Show the answer");
        ans.inert = true;
        show.addEventListener("click", function () {
          var on = !c.classList.contains("dr-open");
          c.classList.toggle("dr-open", on); ans.inert = !on;
          show.textContent = on ? "Hide the answer" : "Show the answer";
        });
        add(acts, show);
        add(c, ans, acts);
      }
      add(w, c);
    });
    return w;
  };

  /* ---- anchor: what to hold on to for the exam, in the lecture's words. Three kinds, each with its own edge colour
     and label: concept (a key concept, teal), fact (a fact to remember, gold) and warn (watch out, crimson).
     { t: "anchor", kind: "concept" | "fact" | "warn", title?, html?, list?: [html], numbered? } */
  var ANCHOR = { concept: ["Key concept", "bulb"], fact: ["Remember this", "pin"], warn: ["Watch out", "warn"] };
  B.anchor = function (b) {
    var k = ANCHOR[b.kind] ? b.kind : "fact";
    var a = h("aside", "an an-" + k + " rv");
    add(a, h("p", "an-pill", svg(ANCHOR[k][1]) + "<span>" + ANCHOR[k][0] + "</span>"));
    if (b.title) add(a, h("h4", "an-title", b.title));
    if (b.html) add(a, h("div", "an-t", b.html));
    if (b.list) {
      var ol = h(b.numbered ? "ol" : "ul", "an-list");
      b.list.forEach(function (x, i) { add(ol, h("li", null, (b.numbered ? "<span class='an-n' aria-hidden='true'>" + badgeNum(i + 1) + "</span>" : "") + "<span>" + x + "</span>")); });
      add(a, ol);
    }
    return a;
  };

  /* ---- statgrid: the unit's key numbers in a grid, four across (two on a phone); each counts up as it comes into view.
     { t: "statgrid", label?, items: [{ n, count?: { to, dec?, prefix?, suffix? }, html }] }
     n: the number as the lecture writes it (shown with reduced motion and before counting) */
  B.statgrid = function (b) {
    var w = h("div", "sg rv");
    if (b.label) add(w, h("p", "sg-label", svg("chart") + "<span>" + b.label + "</span>"));
    var g = h("ul", "sg-grid");
    (b.items || []).forEach(function (it, i) {
      var li = h("li", "sg-item");
      li.style.setProperty("--d", Math.min(i, 8) * 70 + "ms");
      var big = h("b", "sg-n", it.n);
      if (it.count) {
        big.dataset.to = it.count.to; big.dataset.dec = it.count.dec || 0;
        big.dataset.suffix = it.count.suffix || ""; big.dataset.prefix = it.count.prefix || "";
        if (/\d,\d/.test(it.n)) big.dataset.sep = "1";
        big.classList.add("big");
      }
      add(li, big, h("span", "sg-t", it.html));
      add(g, li);
    });
    add(w, g);
    return w;
  };

  /* ---- fold: a list whose items open and close, one panel each. kind "stages": a vertical timeline, each stage with
     its years in a pill (the first open); kind "list": numbered rows with round badges (all closed). "Show all" opens
     every one. Closed text stays in the page (Find opens the item it lands in, 12-find.js).
     { t: "fold", kind?: "list" | "stages", count?, open?: [indexes], items: [{ title, tag?, html }] }
     count: as in points, the lecture's words for what is listed, after the number of items */
  B.fold = function (b) {
    var items = b.items || [], stages = b.kind === "stages";
    var w = h("div", "fd " + (stages ? "fd-stages" : "fd-list") + " rv");
    var head = h("div", "fd-head");
    if (b.count) add(head, h("p", "sl-count fd-count", "<b class='sl-count-n'>" + items.length + "</b><span class='sl-count-t'>" + b.count + "</span>"));
    var all = button("btn sm ghost fd-all", "Show all");
    all.setAttribute("aria-pressed", "false");
    add(head, all);
    add(w, head);
    var ol = h("ol", "fd-items"), rows = [];
    var open = b.open || (stages ? [0] : []);
    items.forEach(function (it, i) {
      /* an item whose words all fit in its title has nothing to open: a plain numbered row */
      if (!it.html) {
        var row = h("li", "fd-item fd-static", "<div class='fd-btn'><span class='fd-n' aria-hidden='true'>" + (stages ? "" : badgeNum(i + 1)) + "</span>" +
          "<span class='fd-title'>" + (it.tag ? "<span class='fd-tag'>" + it.tag + "</span>" : "") + "<b>" + it.title + "</b></span></div>");
        add(ol, row);
        return;
      }
      var li = h("li", "fd-item");
      var btn = button("fd-btn", "<span class='fd-n' aria-hidden='true'>" + (stages ? "" : badgeNum(i + 1)) + "</span>" +
        "<span class='fd-title'>" + (it.tag ? "<span class='fd-tag'>" + it.tag + "</span>" : "") + "<b>" + it.title + "</b></span>" +
        "<span class='fd-chev' aria-hidden='true'>" + svg("chevron") + "</span>");
      var panel = h("div", "fd-panel"), inner = h("div", "fd-inner", it.html);
      var pid = "fd-" + CTX.replace(/\./g, "-") + "-" + i;
      panel.id = pid; btn.setAttribute("aria-controls", pid); btn.setAttribute("aria-expanded", "false");
      add(panel, inner); add(li, btn, panel); add(ol, li);
      li._open = function (on) {
        li.classList.toggle("open", on); btn.setAttribute("aria-expanded", on ? "true" : "false");
        panel.setAttribute("aria-hidden", on ? "false" : "true"); inner.inert = !on;
      };
      li._open(open.indexOf(i) >= 0);
      btn.addEventListener("click", function () { li._touched = true; li._open(!li.classList.contains("open")); paintAll(); });
      rows.push(li);
    });
    function paintAll() {
      var every = rows.every(function (r) { return r.classList.contains("open"); });
      all.textContent = every ? "Hide all" : "Show all";
      all.setAttribute("aria-pressed", every ? "true" : "false");
    }
    if (!rows.length) all.hidden = true;
    all.addEventListener("click", function () {
      var every = rows.every(function (r) { return r.classList.contains("open"); });
      rows.forEach(function (r) { r._touched = true; r._open(!every); });
      paintAll();
    });
    add(w, ol);
    /* in a cinema unit (L.cinema) the stages come out of the dark as the reader scrolls to them, the line fills down
       behind them, and each stage opens by itself when it reaches the middle of the screen. Nothing closes by itself,
       and a stage the reader opened or closed is left as the reader left it. */
    if (stages && L.cinema && !reduce && window.IntersectionObserver) {
      w.classList.add("fd-scroll");
      rows.forEach(function (r) { r._open(false); });
      each(ol.children, function (li) { li.classList.add("fd-void"); });
      var near = false, tk = false;
      var frame = function () {
        tk = false;
        var H = window.innerHeight || 800, r = ol.getBoundingClientRect();
        w.style.setProperty("--fd-p", r.height ? Math.max(0, Math.min(1, (H * 0.6 - r.top) / r.height)).toFixed(3) : 0);
        each(ol.children, function (li) {
          var top = li.getBoundingClientRect().top;
          if (top < H * 0.9) li.classList.remove("fd-void");
          if (top < H * 0.6 && li._open && !li._touched && !li._auto) { li._auto = true; li._open(true); paintAll(); }
        });
      };
      var onScroll = function () { if (near && !tk) { tk = true; requestAnimationFrame(frame); } };
      new IntersectionObserver(function (es) { near = es[0].isIntersecting; onScroll(); }, { rootMargin: "100px 0px" }).observe(w);
      window.addEventListener("scroll", onScroll, { passive: true });
    }
    paintAll();
    return w;
  };

  /* ---- quote: words someone said or wrote, as the lecture quotes them (its own «» marks), with who said it when the lecture says
     { t: "quote", title?, html, by? } */
  B.quote = function (b) {
    var f = h("figure", "sl-quote rv");
    f.innerHTML = (b.title ? "<p class='sl-q-k'>" + b.title + "</p>" : "") +
      "<blockquote class='sl-q-t'>" + b.html + "</blockquote>" + (b.by ? "<figcaption class='sl-q-by'>" + b.by + "</figcaption>" : "");
    return f;
  };

  /* ---- timeline: dated steps down a line. The line fills as the reader scrolls past, and each step lights up as
     it reaches the middle of the screen; tap a step to keep it lit. A step without a date has a plain dot.
     { t: "timeline", label?, items: [{ when?, html }] } */
  B.timeline = function (b) {
    var items = b.items || [];
    var w = h("div", "sl-tl rv"), line = h("div", "sl-tl-line"), fill = h("span", "sl-tl-fill");
    if (b.label) add(w, h("p", "sl-tl-label", b.label));
    line.setAttribute("aria-hidden", "true");
    add(line, fill);
    var ol = h("ol", "sl-tl-list");
    var rows = items.map(function (it) {
      var li = h("li", "sl-tl-item" + (it.when && it.when !== "—" ? "" : " sl-tl-nodate"));
      li.innerHTML = "<span class='sl-tl-dot' aria-hidden='true'></span>" +
        (it.when && it.when !== "—" ? "<span class='sl-tl-when'>" + it.when + "</span>" : "<span class='sl-tl-when sl-tl-dash'>" + (it.when || "") + "</span>") +
        "<div class='sl-tl-t'>" + it.html + "</div>";
      li.tabIndex = 0;
      li.addEventListener("click", function () { li.classList.toggle("pin"); });
      li.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); li.classList.toggle("pin"); } });
      add(ol, li);
      return li;
    });
    add(w, line, ol);
    var ticking = false;
    function frame() {
      ticking = false;
      var r = ol.getBoundingClientRect(), mid = (window.innerHeight || 800) * 0.55;
      var p = r.height ? Math.max(0, Math.min(1, (mid - r.top) / r.height)) : 0;
      fill.style.transform = "scaleY(" + p.toFixed(3) + ")";
      rows.forEach(function (li) { li.classList.toggle("on", li.getBoundingClientRect().top < mid); });
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
    if (window.IntersectionObserver) {
      var near = false;
      new IntersectionObserver(function (es) { near = es[0].isIntersecting; if (near) onScroll(); }, { rootMargin: "300px 0px" }).observe(w);
      window.addEventListener("scroll", function () { if (near) onScroll(); }, { passive: true });
      window.addEventListener("resize", function () { if (near) onScroll(); });
    } else rows.forEach(function (li) { li.classList.add("on"); });
    return w;
  };

  /* ---- key numbers: a strip of the lecture's own numbers and dates, each with the words the lecture gives it.
     The strip scrolls sideways inside itself on a narrow screen (the page never does).
     { t: "keynums", label?, items: [{ n, html }] } */
  B.keynums = function (b) {
    var w = h("div", "sl-kn rv");
    if (b.label) add(w, h("p", "sl-kn-label", b.label));
    var strip = h("ul", "sl-kn-strip");
    strip.setAttribute("tabindex", "0");
    if (b.label) strip.setAttribute("aria-label", plainOf(b.label));
    (b.items || []).forEach(function (it, i) {
      var li = h("li", "sl-kn-item");
      li.style.setProperty("--d", Math.min(i, 10) * 70 + "ms");
      li.innerHTML = "<b class='sl-kn-n'>" + it.n + "</b><span class='sl-kn-t'>" + it.html + "</span>";
      add(strip, li);
    });
    add(w, strip);
    return w;
  };
  /* ------------------------------------------------------------------ a lecture video (4.1)
     { t: "video", src: "https://….mp4", title?: "…", caption?: "…", poster?: "https://….jpg", cover?: { … } }
     cover: a thumbnail drawn on the page in the site's theme colours (so it follows the reader's theme and accent),
     shown until the video first plays: { title: "Why do computers <em>use binary?</em>", tag: "…",
     chip: ["ON", "1", "OFF", "0"], vs: [{ name, big, small }, { name, big, small }] }
     A 16:9 player with its own controls: a large play button, a seek bar (buffered and played, with a time preview),
     time, back / forward 10 seconds, volume, speed and full screen, and keyboard keys (Space or K, the arrow keys, M, F).
     The controls hide while the video plays and come back on any movement.
     Protection, as far as a web page can go: no download button and no picture-in-picture (controlsList, the
     disablePictureInPicture attribute), no right-click menu on the player, and the video pauses behind a solid black
     cover whenever the tab is hidden or the window loses focus, lifted when the reader comes back. A faint watermark
     (forlab.me, and the reader's email or username when signed in) drifts to a new place every few seconds, so a
     recording cannot simply crop it out. */
  var VP_ICON = {
    play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" stroke="none"/>',
    replay: '<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.6h4.6"/>',
    back: '<path d="M11 6 5 12l6 6M19 6l-6 6 6 6"/>',
    fwd: '<path d="m13 6 6 6-6 6M5 6l6 6-6 6"/>',
    vol: '<path d="M4.5 9.5v5h3.2l4.3 3.6V5.9L7.7 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    mute: '<path d="M4.5 9.5v5h3.2l4.3 3.6V5.9L7.7 9.5zM16 9.5l5 5M21 9.5l-5 5"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    exit: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'
  };
  function vpIcon(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + VP_ICON[n] + "</svg>"; }
  function vpTime(s) {
    if (!isFinite(s) || s < 0) s = 0;
    var m = Math.floor(s / 60), r = Math.floor(s % 60);
    return m + ":" + (r < 10 ? "0" : "") + r;
  }
  /* who is watching, for the watermark: the account's email when it has one, else its username */
  function vpViewer() {
    var a = window.ForlabAccount, who = null;
    try {
      if (a && a.email) who = a.email();
      if (!who && a && a.user) who = a.user();
    } catch (e) { who = null; }
    return who ? "forlab.me · " + who : "forlab.me";
  }

  B.video = function (b) {
    var fig = h("figure", "vp rv");
    var box = h("div", "vp-box");
    box.tabIndex = 0;
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", "Video player" + (b.title ? ": " + b.title : "") + ". Space plays or pauses; the arrow keys skip.");

    var v = document.createElement("video");
    v.className = "vp-v";
    v.preload = "metadata";
    v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.setAttribute("controlsList", "nodownload noremoteplayback noplaybackrate");
    v.setAttribute("disablePictureInPicture", "");
    v.disablePictureInPicture = true;
    v.setAttribute("disableRemotePlayback", "");
    if (b.poster) v.poster = b.poster;
    /* with no poster, a moment into the video is shown instead of a black frame (a media fragment) */
    v.src = b.poster || /#t=/.test(b.src) ? b.src : b.src + "#t=0.1";
    v.textContent = "Your browser cannot play this video.";

    var cover = null;
    if (b.cover) {
      var c = b.cover, ch = c.chip || [];
      var pins = "";
      for (var pi = 0; pi < 4; pi++) {
        var x = 34 + pi * 14, y = 34 + pi * 14;
        pins += "<path d='M" + x + " 14 V28 M" + x + " 92 V106 M14 " + y + " H28 M92 " + y + " H106'/>";
      }
      /* a half of the chip: a small label and a big value, made smaller when they are longer, so they always fit */
      function half(lb, val) {
        lb = String(lb || ""); val = String(val || "");
        return "<b style='font-size:" + n2c(Math.min(1.8, 8.4 / Math.max(1, lb.length))) + "cqw'>" + lb + "</b>" +
          "<i style='font-size:" + n2c(Math.min(5, 9 / Math.max(1, val.length))) + "cqw'>" + val + "</i>";
      }
      function n2c(x) { return Math.round(x * 100) / 100; }
      cover = h("div", "vp-cover");
      cover.setAttribute("aria-hidden", "true");
      cover.innerHTML =
        "<svg class='vp-cv-bg' viewBox='0 0 160 90' preserveAspectRatio='none'><g class='vp-cv-tr'>" +
          "<path d='M0 8 H22 L30 16 V26'/><path d='M0 70 H12 L20 62 H34'/><path d='M160 74 H140 L132 82 V90'/><path d='M118 90 V84 L126 76 H160'/><path d='M60 0 V6 L66 12 H86'/></g>" +
          "<g class='vp-cv-dots'><circle cx='30' cy='27' r='1.4'/><circle cx='34' cy='62' r='1.4'/><circle cx='132' cy='90' r='1.4'/><circle cx='86' cy='12' r='1.4'/></g></svg>" +
        "<div class='vp-cv-bits'><span>1001 0101</span><span>0110 1011</span><span>1100 1000</span></div>" +
        "<div class='vp-cv-chip'><svg viewBox='0 0 120 120'><g class='vp-cv-pins'>" + pins + "</g><rect class='vp-cv-die' x='26' y='26' width='68' height='68' rx='10'/></svg>" +
          "<div class='vp-cv-sw'><span class='on'>" + half(ch[0], ch[1]) + "</span><span class='off'>" + half(ch[2], ch[3]) + "</span></div></div>" +
        "<div class='vp-cv-text'><p class='vp-cv-title'>" + (c.title || b.title || "") + "</p>" +
          (c.vs && c.vs.length === 2 ? "<div class='vp-cv-vs'>" + c.vs.map(function (x, k) {
            return (k ? "<span class='vp-cv-or'>vs</span>" : "") + "<div class='vp-cv-side s" + k + "'><b>" + x.name + "</b><span>" + x.big + "</span><small>" + (x.small || "") + "</small></div>";
          }).join("") + "</div>" : "") + "</div>" +
        (c.tag ? "<span class='vp-cv-tag'>" + c.tag + "</span>" : "");
    }
    var wm = h("div", "vp-wm", esc(vpViewer()));
    wm.setAttribute("aria-hidden", "true");
    var big = button("vp-big", vpIcon("play"));
    big.setAttribute("aria-label", "Play the video");
    var spin = h("div", "vp-spin");
    spin.setAttribute("aria-hidden", "true");
    var veil = h("div", "vp-veil", "<span>" + vpIcon("pause") + "Paused while you are away</span>");
    veil.hidden = true;
    var oops = h("div", "vp-oops");
    oops.hidden = true;

    /* the control bar */
    var bar = h("div", "vp-bar");
    var track = h("div", "vp-track", "<span class='vp-buf'></span><span class='vp-fill'></span><span class='vp-thumb'></span><span class='vp-tip'>0:00</span>");
    track.tabIndex = 0;
    track.setAttribute("role", "slider");
    track.setAttribute("aria-label", "Seek");
    track.setAttribute("aria-valuemin", "0");
    var row = h("div", "vp-row");
    var playB = button("vp-btn vp-play", vpIcon("play")); playB.setAttribute("aria-label", "Play");
    var backB = button("vp-btn", vpIcon("back")); backB.setAttribute("aria-label", "Back 10 seconds"); backB.dataset.key = "←";
    var fwdB = button("vp-btn", vpIcon("fwd")); fwdB.setAttribute("aria-label", "Forward 10 seconds"); fwdB.dataset.key = "→";
    var muteB = button("vp-btn vp-mute", vpIcon("vol")); muteB.setAttribute("aria-label", "Mute"); muteB.dataset.key = "M";
    var vol = document.createElement("input");
    vol.type = "range"; vol.min = "0"; vol.max = "1"; vol.step = "0.05"; vol.value = "1";
    vol.className = "vp-vol"; vol.setAttribute("aria-label", "Volume");
    var time = h("span", "vp-time", "0:00 <i>/</i> 0:00");
    var gap = h("span", "vp-gap");
    var speedB = button("vp-btn vp-speed", "1×"); speedB.setAttribute("aria-label", "Playback speed: 1×"); 
    var fullB = button("vp-btn vp-full", vpIcon("full")); fullB.setAttribute("aria-label", "Full screen"); fullB.dataset.key = "F";
    add(row, playB, backB, fwdB, h("span", "vp-volgrp"), time, gap, speedB, fullB);
    add(row.querySelector(".vp-volgrp"), muteB, vol);
    add(bar, track, row);

    add(box, v, cover, wm, spin, big, oops, veil, bar);
    /* the drawn thumbnail goes once the video has started, and does not come back */
    if (cover) v.addEventListener("play", function () { box.classList.add("started"); });
    add(fig, box);
    if (b.title || b.caption) add(fig, h("figcaption", null, (b.title ? "<b>" + b.title + "</b>" : "") + (b.caption ? "<span>" + b.caption + "</span>" : "")));

    /* ---- playing */
    var SPEEDS = [1, 1.25, 1.5, 2, 0.75];
    function toggle() {
      if (!veil.hidden) return;
      if (v.paused || v.ended) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
    }
    function skip(s) { if (isFinite(v.duration)) v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + s)); wake(); }
    function state() {
      var playing = !v.paused && !v.ended;
      box.classList.toggle("playing", playing);
      box.classList.toggle("ended", v.ended);
      playB.innerHTML = vpIcon(v.ended ? "replay" : playing ? "pause" : "play");
      playB.setAttribute("aria-label", playing ? "Pause" : v.ended ? "Play again" : "Play");
      big.innerHTML = vpIcon(v.ended ? "replay" : "play");
      big.setAttribute("aria-label", v.ended ? "Play the video again" : "Play the video");
    }
    function paint() {
      var d = isFinite(v.duration) ? v.duration : 0, t = v.currentTime || 0, f = d ? t / d : 0;
      track.style.setProperty("--p", (f * 100).toFixed(3) + "%");
      track.setAttribute("aria-valuemax", String(Math.round(d)));
      track.setAttribute("aria-valuenow", String(Math.round(t)));
      track.setAttribute("aria-valuetext", vpTime(t) + " of " + vpTime(d));
      time.innerHTML = vpTime(t) + " <i>/</i> " + vpTime(d);
      var buf = 0;
      try { for (var i = 0; i < v.buffered.length; i++) if (v.buffered.start(i) <= t + 0.5) buf = Math.max(buf, v.buffered.end(i)); } catch (e) { buf = 0; }
      track.style.setProperty("--b", (d ? buf / d * 100 : 0).toFixed(3) + "%");
    }
    function sound() {
      var m = v.muted || v.volume === 0;
      muteB.innerHTML = vpIcon(m ? "mute" : "vol");
      muteB.setAttribute("aria-label", m ? "Unmute" : "Mute");
      vol.value = String(m ? 0 : v.volume);
      vol.style.setProperty("--v", (m ? 0 : v.volume * 100) + "%");
    }
    ["play", "pause", "ended", "loadedmetadata"].forEach(function (e) { v.addEventListener(e, function () { state(); paint(); }); });
    v.addEventListener("timeupdate", paint);
    v.addEventListener("progress", paint);
    v.addEventListener("durationchange", paint);
    v.addEventListener("volumechange", sound);
    v.addEventListener("waiting", function () { box.classList.add("busy"); });
    ["playing", "canplay", "pause", "seeked"].forEach(function (e) { v.addEventListener(e, function () { box.classList.remove("busy"); }); });
    v.addEventListener("error", function () {
      box.classList.remove("busy");
      box.classList.add("broken");
      oops.hidden = false;
      oops.innerHTML = "<p>The video could not be loaded. Check your connection and try again.</p>";
      var again = button("btn sm", "Try again");
      again.addEventListener("click", function (e) { e.stopPropagation(); box.classList.remove("broken"); oops.hidden = true; v.load(); });
      add(oops, again);
    });

    v.addEventListener("click", toggle);
    v.addEventListener("dblclick", function () { full(); });
    big.addEventListener("click", function (e) { e.stopPropagation(); toggle(); });
    playB.addEventListener("click", toggle);
    backB.addEventListener("click", function () { skip(-10); });
    fwdB.addEventListener("click", function () { skip(10); });
    muteB.addEventListener("click", function () { if (v.muted || v.volume === 0) { v.muted = false; if (!v.volume) v.volume = 0.6; } else v.muted = true; });
    vol.addEventListener("input", function () { v.volume = +vol.value; v.muted = +vol.value === 0; });
    speedB.addEventListener("click", function () {
      var s = SPEEDS[(SPEEDS.indexOf(v.playbackRate) + 1) % SPEEDS.length] || 1;
      v.playbackRate = s;
      speedB.textContent = s + "×";
      speedB.setAttribute("aria-label", "Playback speed: " + s + "×");
    });

    /* ---- seeking: press, drag, or the arrow keys on the bar */
    var dragging = false;
    function at(e) {
      var r = track.getBoundingClientRect();
      return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    }
    function seekTo(f) { if (isFinite(v.duration)) { v.currentTime = f * v.duration; paint(); } }
    function tip(f) {
      track.style.setProperty("--h", (f * 100).toFixed(3) + "%");
      track.querySelector(".vp-tip").textContent = vpTime(f * (isFinite(v.duration) ? v.duration : 0));
    }
    track.addEventListener("pointerdown", function (e) {
      dragging = true;
      track.classList.add("drag");
      try { track.setPointerCapture(e.pointerId); } catch (err) { /* not captured */ }
      var f = at(e); tip(f); seekTo(f);
    });
    track.addEventListener("pointermove", function (e) { var f = at(e); tip(f); if (dragging) seekTo(f); });
    function release() { dragging = false; track.classList.remove("drag"); }
    track.addEventListener("pointerup", release);
    track.addEventListener("pointercancel", release);
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); e.stopPropagation(); skip(-5); }
      else if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); e.stopPropagation(); skip(5); }
      else if (e.key === "Home") { e.preventDefault(); seekTo(0); }
      else if (e.key === "End") { e.preventDefault(); seekTo(1); }
    });

    /* ---- full screen: the whole player, so the watermark and the controls go with it */
    function isFull() { return (document.fullscreenElement || document.webkitFullscreenElement) === box; }
    function full() {
      if (isFull()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      if (box.requestFullscreen) box.requestFullscreen().catch(function () {});
      else if (box.webkitRequestFullscreen) box.webkitRequestFullscreen();
      else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); /* iPhone: only the video itself can go full screen */
    }
    fullB.addEventListener("click", full);
    function fullState() {
      var on = isFull();
      box.classList.toggle("is-full", on);
      fullB.innerHTML = vpIcon(on ? "exit" : "full");
      fullB.setAttribute("aria-label", on ? "Exit full screen" : "Full screen");
    }
    document.addEventListener("fullscreenchange", fullState);
    document.addEventListener("webkitfullscreenchange", fullState);

    /* ---- the controls hide while the video plays and nothing moves */
    var idle = 0;
    /* the controls' names, shown in the site's own small card above the control (never the browser's tooltip);
       they read the control's current name, so Play / Pause and Mute / Unmute stay right */
    playB.dataset.key = "Space";
    var vtip = h("div", "vp-ctip"), vtipFor = null;
    vtip.setAttribute("aria-hidden", "true");
    add(box, vtip);
    function vpShowTip(el) {
      vtipFor = el;
      var k = el.dataset.key;
      vtip.innerHTML = esc(el.getAttribute("aria-label") || "") + (k ? "<kbd>" + esc(k) + "</kbd>" : "");
      vtip.classList.add("on");
      var br = el.getBoundingClientRect(), bx = box.getBoundingClientRect(), w = vtip.offsetWidth;
      vtip.style.left = Math.round(Math.max(6, Math.min(bx.width - w - 6, br.left - bx.left + br.width / 2 - w / 2))) + "px";
      vtip.style.top = Math.round(br.top - bx.top - vtip.offsetHeight - 10) + "px";
    }
    function vpHideTip() { vtipFor = null; vtip.classList.remove("on"); }
    function vpTipTarget(t) { var el = t && t.closest ? t.closest(".vp-btn, .vp-vol") : null; return el && box.contains(el) ? el : null; }
    box.addEventListener("pointerover", function (e) { if (e.pointerType !== "mouse") return; var el = vpTipTarget(e.target); if (el) vpShowTip(el); });
    box.addEventListener("pointerout", function (e) { var el = vpTipTarget(e.target); if (el && !(e.relatedTarget && el.contains(e.relatedTarget))) vpHideTip(); });
    box.addEventListener("pointerleave", vpHideTip);
    box.addEventListener("focusin", function (e) { var el = vpTipTarget(e.target); if (el && el.matches(":focus-visible")) vpShowTip(el); });
    box.addEventListener("focusout", vpHideTip);
    box.addEventListener("click", function () { var el = vtipFor; if (el) setTimeout(function () { if (vtipFor === el) vpShowTip(el); }, 0); });

    function wake() {
      box.classList.add("awake");
      clearTimeout(idle);
      idle = setTimeout(function () { if (!v.paused && !dragging && !bar.contains(document.activeElement)) box.classList.remove("awake"); }, 2600);
    }
    ["pointermove", "pointerdown", "focusin"].forEach(function (e) { box.addEventListener(e, wake); });
    box.addEventListener("pointerleave", function () { if (!v.paused) { clearTimeout(idle); idle = setTimeout(function () { box.classList.remove("awake"); }, 600); } });
    v.addEventListener("pause", wake);

    /* ---- keys, while the player has focus */
    box.addEventListener("keydown", function (e) {
      if (e.target === vol || e.ctrlKey || e.metaKey || e.altKey) return;
      var k = e.key;
      if (k === " " || k === "k" || k === "K") { if (e.target.tagName === "BUTTON" && k === " ") return; e.preventDefault(); toggle(); }
      else if (k === "ArrowLeft") { e.preventDefault(); skip(-5); }
      else if (k === "ArrowRight") { e.preventDefault(); skip(5); }
      else if (k === "j" || k === "J") skip(-10);
      else if (k === "l" || k === "L") skip(10);
      else if (k === "m" || k === "M") muteB.click();
      else if (k === "f" || k === "F") full();
      else return;
      wake();
    });

    /* ---- protection: no right-click menu, no dragging the video out */
    box.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    box.addEventListener("dragstart", function (e) { e.preventDefault(); });

    /* ---- away from the page: pause, and cover the picture until the reader is back */
    function away() {
      if (!box.isConnected) return;
      if (!v.paused) v.pause();
      veil.hidden = false;
      box.classList.add("veiled");
    }
    function back() {
      if (document.visibilityState === "hidden") return;
      veil.hidden = true;
      box.classList.remove("veiled");
    }
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") away(); else if (document.hasFocus()) back(); });
    window.addEventListener("blur", away);
    window.addEventListener("focus", back);
    window.addEventListener("pagehide", away);

    /* ---- the watermark drifts to a new place every few seconds (it is inside the player, so full screen keeps it) */
    var spots = [[8, 10], [62, 14], [30, 42], [70, 58], [12, 72], [46, 22], [56, 80], [22, 26], [64, 36], [36, 66]], spot = 0;
    function drift() {
      spot = (spot + 3 + Math.floor(Math.random() * 4)) % spots.length;
      var s = spots[spot];
      wm.style.left = s[0] + "%";
      wm.style.top = s[1] + "%";
      wm.textContent = vpViewer(); /* the reader may sign in after the page was built */
    }
    drift();
    setInterval(function () { if (box.isConnected) drift(); }, 6000);

    state(); paint(); sound();
    box.classList.add("awake");
    return fig;
  };

  /* =========================================================================
     INTERACTIVE VISUAL ANIMATION LABS (reusable across all current & future lectures)
     1. B.conceptsim  — Live SVG signal-flow & architecture animator (Play / Step /
                        Scenario switch / clickable nodes with animated travelling packets).
     2. B.comparelab  — Live animated side-by-side comparator ("tradeoff" animated bars
                        & "transform" sliding syntax / grammar / morpheme visualizer).
     ========================================================================= */

  B.conceptsim = function (b) {
    var root = h("div", "vlab conceptsim rv");
    var scenarios = Array.isArray(b.scenarios) && b.scenarios.length ? b.scenarios : [{ label: b.title || "Trace", steps: b.steps || [] }];
    var nodes = Array.isArray(b.nodes) ? b.nodes : [];
    var scIdx = 0, stepIdx = 0, curAt = null, playing = false, timer = null, animId = null;

    var head = h("div", "vl-head");
    var titleBox = h("div", "vl-titles");
    if (b.title) add(titleBox, h("h4", "vl-title", b.title));
    add(head, titleBox);

    var ctrl = h("div", "vl-ctrl");
    var prevBtn = button("vl-btn", "← Prev");
    var playBtn = button("vl-btn primary", "▶ Play");
    var stepBtn = button("vl-btn", "Next →");
    var resetBtn = button("vl-btn", "↺");
    resetBtn.setAttribute("aria-label", "Reset animation");
    add(ctrl, prevBtn, playBtn, stepBtn, resetBtn);
    add(head, ctrl);
    add(root, head);

    var tabs = null;
    if (scenarios.length > 1) {
      tabs = h("div", "vl-tabs");
      scenarios.forEach(function (sc, i) {
        var tb = button("vl-tab" + (i === 0 ? " on" : ""), sc.label);
        tb.addEventListener("click", function () {
          stopPlay();
          scIdx = i;
          stepIdx = 0;
          curAt = null;
          each(tabs.children, function (x, xi) { x.classList.toggle("on", xi === i); });
          render(false);
        });
        add(tabs, tb);
      });
      add(root, tabs);
    }

    var stage = h("div", "vl-stage");
    var nCount = Math.max(2, nodes.length);
    var boxW = nCount <= 3 ? 176 : nCount === 4 ? 152 : nCount === 5 ? 130 : 124;
    var halfW = boxW / 2;
    var W = nCount <= 4 ? 760 : nCount === 5 ? 800 : Math.max(800, nCount * 160);
    var padX = Math.max(halfW + 14, nCount <= 4 ? 88 : 78);
    var xs = nodes.map(function (_, i) {
      return nCount === 1 ? W / 2 : padX + (i * (W - padX * 2)) / (nCount - 1);
    });
    var stepX = nCount > 1 ? (W - padX * 2) / (nCount - 1) : W;
    var maxLabPx = boxW - 30;
    var hardBoxPx = boxW - 16;
    var cy = 55;
    var H = 148;
    var pktX = xs[0] || padX;

    function estTextW(str, charPx) {
      var w = 0;
      for (var ci = 0; ci < str.length; ci++) {
        var ch = str.charAt(ci);
        if (ch === " ") w += 0.42;
        else if ("iltfrjI1.,:;'|/!()[]".indexOf(ch) !== -1) w += 0.56;
        else if ("MWmw@&%#".indexOf(ch) !== -1) w += 1.28;
        else if (ch >= "A" && ch <= "Z") w += 1.1;
        else w += 0.94;
      }
      return w * charPx;
    }

    function wrapBalanced(text, maxPx, measureFn, maxLines) {
      var raw = String(text || "").trim().replace(/\s+/g, " ");
      if (!raw) return [""];
      if (measureFn(raw) <= maxPx) return [raw];
      var words = raw.split(" ");
      if (words.length === 1) return [raw];

      var best2 = null, bestMax = Infinity;
      for (var wi = 1; wi < words.length; wi++) {
        var a = words.slice(0, wi).join(" ");
        var b = words.slice(wi).join(" ");
        var m = Math.max(measureFn(a), measureFn(b));
        if (m < bestMax) { bestMax = m; best2 = [a, b]; }
      }
      if (best2 && (bestMax <= maxPx || (maxLines || 3) <= 2)) return best2;

      var lines = [], cur = words[0];
      for (var k = 1; k < words.length; k++) {
        var next = cur + " " + words[k];
        if (measureFn(next) <= maxPx) cur = next;
        else { lines.push(cur); cur = words[k]; }
      }
      lines.push(cur);
      return lines;
    }

    function maxSubPxFor(i) {
      var edgeMax = (i === 0 || i === nCount - 1) ? (padX * 2 - 12) : stepX - 12;
      return Math.max(88, Math.min(stepX - 12, edgeMax));
    }

    var svgNS = "http://www.w3.org/2000/svg";
    var svgEl = document.createElementNS(svgNS, "svg");
    svgEl.setAttribute("viewBox", "0 0 " + W + " " + H);
    svgEl.setAttribute("class", "vl-svg");
    svgEl.setAttribute("role", "img");
    svgEl.setAttribute("aria-label", b.title || "Interactive system flow");

    var wireGroup = document.createElementNS(svgNS, "g");
    var bgWires = [];
    var wires = [];
    for (var wi = 0; wi < nCount - 1; wi++) {
      var bgLine = document.createElementNS(svgNS, "line");
      bgLine.setAttribute("x1", (xs[wi] + halfW).toFixed(1));
      bgLine.setAttribute("y1", cy);
      bgLine.setAttribute("x2", (xs[wi + 1] - halfW).toFixed(1));
      bgLine.setAttribute("y2", cy);
      bgLine.setAttribute("class", "vl-wire-bg");
      wireGroup.appendChild(bgLine);
      bgWires.push(bgLine);

      var fgLine = document.createElementNS(svgNS, "line");
      fgLine.setAttribute("x1", (xs[wi] + halfW).toFixed(1));
      fgLine.setAttribute("y1", cy);
      fgLine.setAttribute("x2", (xs[wi + 1] - halfW).toFixed(1));
      fgLine.setAttribute("y2", cy);
      fgLine.setAttribute("class", "vl-wire-fg");
      wireGroup.appendChild(fgLine);
      wires.push(fgLine);
    }
    svgEl.appendChild(wireGroup);

    var packet = document.createElementNS(svgNS, "g");
    packet.setAttribute("class", "vl-packet");
    var pktGlow = document.createElementNS(svgNS, "circle");
    pktGlow.setAttribute("r", "14");
    pktGlow.setAttribute("class", "vl-pkt-glow");
    var pktDot = document.createElementNS(svgNS, "circle");
    pktDot.setAttribute("r", "6");
    pktDot.setAttribute("class", "vl-pkt-dot");
    packet.appendChild(pktGlow);
    packet.appendChild(pktDot);
    svgEl.appendChild(packet);

    var nodeEls = [];
    var nodeParts = [];
    nodes.forEach(function (nd, i) {
      var g = document.createElementNS(svgNS, "g");
      g.setAttribute("class", "vl-node");
      g.setAttribute("transform", "translate(" + xs[i].toFixed(1) + "," + cy + ")");
      g.style.cursor = "pointer";

      var rect = document.createElementNS(svgNS, "rect");
      rect.setAttribute("x", String(-halfW));
      rect.setAttribute("y", "-37");
      rect.setAttribute("width", String(boxW));
      rect.setAttribute("height", "74");
      rect.setAttribute("rx", "14");
      rect.setAttribute("class", "vl-nbox");

      var tag = document.createElementNS(svgNS, "text");
      tag.setAttribute("y", "-11");
      tag.setAttribute("text-anchor", "middle");
      tag.setAttribute("class", "vl-ntag");
      tag.textContent = nd.tag || ("0" + (i + 1));

      var lab = document.createElementNS(svgNS, "text");
      lab.setAttribute("text-anchor", "middle");
      lab.setAttribute("class", "vl-nlab");

      var sub = document.createElementNS(svgNS, "text");
      sub.setAttribute("text-anchor", "middle");
      sub.setAttribute("class", "vl-nsub");

      g.appendChild(rect);
      g.appendChild(tag);
      g.appendChild(lab);
      g.appendChild(sub);
      g.addEventListener("click", function () {
        stopPlay();
        var steps = scenarios[scIdx].steps || [];
        var found = -1;
        for (var si = 0; si < steps.length; si++) {
          if (steps[si].at === i) { found = si; break; }
        }
        if (found === -1) {
          for (var sj = 0; sj < steps.length; sj++) {
            if (steps[sj].from === i) { found = sj; break; }
          }
        }
        if (found !== -1) { stepIdx = found; render(true); }
      });
      svgEl.appendChild(g);
      nodeEls.push(g);
      nodeParts.push({ g: g, rect: rect, tag: tag, lab: lab, sub: sub, nd: nd });
    });

    function setLines(textEl, lines, ys) {
      textEl.textContent = "";
      textEl.style.fontSize = "";
      textEl.removeAttribute("textLength");
      textEl.removeAttribute("lengthAdjust");
      if (lines.length === 1) {
        textEl.setAttribute("y", String(ys[0]));
        textEl.textContent = lines[0];
        return;
      }
      textEl.removeAttribute("y");
      lines.forEach(function (ln, li) {
        var ts = document.createElementNS(svgNS, "tspan");
        ts.setAttribute("x", "0");
        ts.setAttribute("y", String(ys[li]));
        ts.textContent = ln;
        textEl.appendChild(ts);
      });
    }

    function applyLayout(labLinesArr, subLinesArr) {
      var maxLabLines = 1, maxSubLines = 1;
      labLinesArr.forEach(function (ls) { if (ls.length > maxLabLines) maxLabLines = ls.length; });
      subLinesArr.forEach(function (ls) { if (ls.length > maxSubLines) maxSubLines = ls.length; });

      var boxH = maxLabLines === 1 ? 74 : 88 + (maxLabLines - 2) * 16;
      var halfH = boxH / 2;
      cy = Math.round(halfH) + 18;
      var subY = Math.round(halfH) + 20;
      H = cy + subY + 14 + (maxSubLines - 1) * 14;
      svgEl.setAttribute("viewBox", "0 0 " + W + " " + H);

      bgWires.forEach(function (ln) { ln.setAttribute("y1", cy); ln.setAttribute("y2", cy); });
      wires.forEach(function (ln) { ln.setAttribute("y1", cy); ln.setAttribute("y2", cy); });
      packet.setAttribute("transform", "translate(" + pktX.toFixed(1) + "," + cy + ")");

      var tagY = maxLabLines === 1 ? -11 : Math.round(-halfH + 23);
      var lineH = 16;
      var zoneCenter = 12;

      nodeParts.forEach(function (p, i) {
        p.g.setAttribute("transform", "translate(" + xs[i].toFixed(1) + "," + cy + ")");
        p.rect.setAttribute("x", String(-halfW));
        p.rect.setAttribute("y", String(-halfH));
        p.rect.setAttribute("width", String(boxW));
        p.rect.setAttribute("height", String(boxH));
        p.tag.setAttribute("y", String(tagY));

        var lLines = labLinesArr[i];
        var lYs = [];
        if (maxLabLines === 1) {
          lYs.push(14);
        } else {
          var startY = zoneCenter - ((lLines.length - 1) * lineH) / 2 + 4;
          for (var li = 0; li < lLines.length; li++) lYs.push(Math.round(startY + li * lineH));
        }
        setLines(p.lab, lLines, lYs);

        var sLines = subLinesArr[i];
        var sYs = [];
        for (var si = 0; si < sLines.length; si++) sYs.push(subY + si * 14);
        setLines(p.sub, sLines, sYs);
      });
    }

    var curLabLines = nodes.map(function (nd) {
      return wrapBalanced(nd.label || "", maxLabPx, function (s) { return estTextW(s, 8.1); }, 3);
    });
    var curSubLines = nodes.map(function (nd, i) {
      return wrapBalanced(nd.sub || "", maxSubPxFor(i), function (s) { return estTextW(s, 6.4); }, 2);
    });
    applyLayout(curLabLines, curSubLines);

    function shrinkToFit(el, maxW, baseSize, minSize) {
      if (!el || !el.textContent) return;
      el.style.fontSize = "";
      el.removeAttribute("textLength");
      el.removeAttribute("lengthAdjust");
      var w = 0;
      try { w = el.getComputedTextLength(); } catch (_) { return; }
      if (!w || w <= maxW) return;
      var nextSize = Math.max(minSize, Math.floor((baseSize * (maxW / w)) * 10) / 10);
      el.style.fontSize = nextSize + "px";
      try {
        if (el.getComputedTextLength() > maxW) {
          el.setAttribute("textLength", String(Math.floor(maxW)));
          el.setAttribute("lengthAdjust", "spacingAndGlyphs");
        }
      } catch (_) {}
    }

    function fitSvgNodes() {
      if (!svgEl.isConnected) return;
      var r = svgEl.getBoundingClientRect();
      if (!r || r.width < 10) return;
      try {
        var probe = document.createElementNS(svgNS, "text");
        probe.setAttribute("visibility", "hidden");
        probe.setAttribute("aria-hidden", "true");
        svgEl.appendChild(probe);

        function measureCls(cls, text) {
          probe.setAttribute("class", cls);
          probe.textContent = text;
          return probe.getComputedTextLength();
        }

        var nextLab = curLabLines.slice();
        var nextSub = curSubLines.slice();
        var changed = false;

        nodeParts.forEach(function (p, i) {
          var rawLab = p.nd.label || "";
          var wrappedLab = wrapBalanced(rawLab, maxLabPx, function (s) { return measureCls("vl-nlab", s); }, 3);
          if (wrappedLab.join("\n") !== curLabLines[i].join("\n")) {
            nextLab[i] = wrappedLab;
            changed = true;
          }
          var rawSub = p.nd.sub || "";
          var wrappedSub = wrapBalanced(rawSub, maxSubPxFor(i), function (s) { return measureCls("vl-nsub", s); }, 2);
          if (wrappedSub.join("\n") !== curSubLines[i].join("\n")) {
            nextSub[i] = wrappedSub;
            changed = true;
          }
        });

        svgEl.removeChild(probe);

        if (changed) {
          curLabLines = nextLab;
          curSubLines = nextSub;
          applyLayout(curLabLines, curSubLines);
        }

        nodeParts.forEach(function (p, i) {
          shrinkToFit(p.tag, hardBoxPx, 10.5, 8);

          var labSpans = p.lab.querySelectorAll("tspan");
          if (labSpans.length) {
            each(labSpans, function (ts) { shrinkToFit(ts, hardBoxPx, 13.5, 10); });
          } else {
            shrinkToFit(p.lab, hardBoxPx, 13.5, 10);
          }

          var subMax = maxSubPxFor(i);
          var subSpans = p.sub.querySelectorAll("tspan");
          if (subSpans.length) {
            each(subSpans, function (ts) { shrinkToFit(ts, subMax, 11, 8.5); });
          } else {
            shrinkToFit(p.sub, subMax, 11, 8.5);
          }
        });
      } catch (_) {}
    }

    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(fitSvgNodes);
    }
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(fitSvgNodes);
    }

    stage.appendChild(svgEl);
    add(root, stage);

    var read = h("div", "vl-read");
    read.setAttribute("aria-live", "polite");
    var readHead = h("div", "vl-read-head");
    var badge = h("span", "vl-step-pill", "Step 1");
    var stateTag = h("span", "vl-state", "");
    add(readHead, badge, stateTag);
    var desc = h("p", "vl-desc", "");
    add(read, readHead, desc);
    add(root, read);

    var dots = h("div", "vl-dots");
    add(root, dots);

    function setPacketX(x) {
      pktX = x;
      packet.setAttribute("transform", "translate(" + x.toFixed(1) + "," + cy + ")");
    }

    function animatePacketTo(targetX, shouldAnimate) {
      if (animId) { cancelAnimationFrame(animId); animId = null; }
      if (!shouldAnimate || reduce || Math.abs(targetX - pktX) < 0.5) {
        setPacketX(targetX);
        return;
      }
      var startX = pktX;
      var delta = targetX - startX;
      var dur = 480;
      var t0 = performance.now();
      function tick(now) {
        var p = Math.min(1, (now - t0) / dur);
        var ease = 1 - Math.pow(1 - p, 3);
        setPacketX(startX + delta * ease);
        if (p < 1) {
          animId = requestAnimationFrame(tick);
        } else {
          animId = null;
          setPacketX(targetX);
        }
      }
      animId = requestAnimationFrame(tick);
    }

    function stopPlay() {
      playing = false;
      if (timer) { clearTimeout(timer); timer = null; }
      playBtn.textContent = "▶ Play";
    }

    function render(animate) {
      var sc = scenarios[scIdx];
      var steps = sc.steps || [];
      if (!steps.length) return;
      if (stepIdx >= steps.length) stepIdx = 0;
      if (stepIdx < 0) stepIdx = 0;
      var st = steps[stepIdx];
      var at = Math.max(0, Math.min(nCount - 1, Number(st.at) || 0));
      var from = (curAt !== null) ? curAt : at;
      var tone = st.tone || "ok";

      var isErr = tone === "bad";
      /* what this scenario has really passed through so far: the nodes of the earlier steps, and the wires of each
         hand-off (from the step's "from", or the step before it, to its node). Never "everything to the left", so a
         scenario that starts in the middle or goes backwards lights only its own path. */
      var clampN = function (v) { return Math.max(0, Math.min(nCount - 1, Number(v) || 0)); };
      var visited = {}, litW = {}, errW = {};
      for (var k = 0; k <= stepIdx; k++) {
        var sk = steps[k], to = clampN(sk.at);
        var fr = sk.from != null ? clampN(sk.from) : (k > 0 ? clampN(steps[k - 1].at) : to);
        var loopBack = to < fr && !!visited[to];
        if (loopBack) {
          for (var vn in visited) if (Number(vn) >= to) delete visited[vn];
          for (var lw in litW) if (Number(lw) >= to) delete litW[lw];
          for (var ew in errW) if (Number(ew) >= to) delete errW[ew];
        }
        if (k < stepIdx) visited[to] = true;
        if (!loopBack) {
          for (var w = Math.min(fr, to); w < Math.max(fr, to); w++) {
            if (k === stepIdx && isErr) errW[w] = true; else litW[w] = true;
          }
        }
      }
      nodeEls.forEach(function (g, i) {
        g.classList.toggle("active", i === at);
        g.classList.toggle("done", !!visited[i] && i !== at);
        g.classList.toggle("err", i === at && isErr);
      });
      wires.forEach(function (line, i) {
        line.classList.toggle("lit", !!litW[i] && !errW[i]);
        line.classList.toggle("err", !!errW[i]);
      });

      packet.classList.toggle("err", isErr);
      if (!animate || curAt === null) {
        if (animId) { cancelAnimationFrame(animId); animId = null; }
        setPacketX(xs[at]);
      } else {
        animatePacketTo(xs[at], from !== at);
      }
      curAt = at;

      prevBtn.disabled = stepIdx === 0;
      badge.textContent = "Step " + (stepIdx + 1) + " of " + steps.length;
      stateTag.textContent = st.badge || "";
      stateTag.className = "vl-state " + (isErr ? "err" : tone);
      desc.innerHTML = st.say || "";

      dots.innerHTML = "";
      steps.forEach(function (_, di) {
        var d = button("vl-dot" + (di === stepIdx ? " on" : di < stepIdx ? " past" : ""), "");
        d.setAttribute("aria-label", "Go to step " + (di + 1));
        d.addEventListener("click", function () { stopPlay(); stepIdx = di; render(true); });
        add(dots, d);
      });
    }

    function advance() {
      var steps = scenarios[scIdx].steps || [];
      if (!steps.length) return;
      stepIdx = (stepIdx + 1) % steps.length;
      if (stepIdx === 0) curAt = null;
      render(stepIdx !== 0);
      if (playing) {
        if (stepIdx === steps.length - 1) {
          timer = setTimeout(function () { stopPlay(); }, 1800);
        } else {
          timer = setTimeout(advance, 1950);
        }
      }
    }

    prevBtn.addEventListener("click", function () {
      stopPlay();
      if (stepIdx > 0) {
        stepIdx--;
        render(true);
      }
    });
    playBtn.addEventListener("click", function () {
      if (playing) { stopPlay(); return; }
      var steps = scenarios[scIdx].steps || [];
      if (stepIdx >= steps.length - 1) { stepIdx = 0; curAt = null; render(false); }
      playing = true;
      playBtn.textContent = "❚❚ Pause";
      timer = setTimeout(advance, 1250);
    });
    stepBtn.addEventListener("click", function () {
      stopPlay();
      var steps = scenarios[scIdx].steps || [];
      var nextIdx = (stepIdx + 1) % Math.max(1, steps.length);
      stepIdx = nextIdx;
      if (nextIdx === 0) { curAt = null; render(false); }
      else render(true);
    });
    resetBtn.addEventListener("click", function () {
      stopPlay();
      stepIdx = 0;
      curAt = null;
      render(false);
    });

    render(false);
    return root;
  };

  /* ---- Interactive Animated Comparator / Syntax Transformer (B.comparelab) ---- */
  B.comparelab = function (b) {
    var root = h("div", "vlab comparelab rv");
    var head = h("div", "vl-head");
    var titleBox = h("div", "vl-titles");
    if (b.title) add(titleBox, h("h4", "vl-title", b.title));
    add(head, titleBox);
    add(root, head);

    if (b.mode === "transform") {
      var cases = Array.isArray(b.cases) ? b.cases : [];
      var cIdx = 0, flipped = false;
      var tabs = h("div", "vl-tabs");
      cases.forEach(function (cs, i) {
        var tb = button("vl-tab" + (i === 0 ? " on" : ""), cs.label);
        tb.addEventListener("click", function () {
          cIdx = i; flipped = false;
          each(tabs.children, function (x, xi) { x.classList.toggle("on", xi === i); });
          drawTransform();
        });
        add(tabs, tb);
      });
      if (cases.length > 1) add(root, tabs);

      var stage = h("div", "cl-tstage");
      var modePill = h("span", "cl-mode-pill", "");
      var tokRow = h("div", "cl-tokens");
      var rule = h("p", "vl-desc cl-rule", "");
      var toggleBtn = button("vl-btn primary cl-flip", b.toggleLabel || "Transform ⇄");
      toggleBtn.addEventListener("click", function () { flipped = !flipped; drawTransform(); });
      add(stage, modePill, tokRow, rule, toggleBtn);
      add(root, stage);

      function renderTokens(container, tokens, defaultJoin, delayBase) {
        var joined = false;
        (tokens || []).forEach(function (tk, ti) {
          if (ti > 0) {
            var joiner = tk.sep != null ? tk.sep : defaultJoin;
            if (joiner) {
              joined = true;
              var j = h("span", "cl-join" + (joiner === "→" ? " is-arrow" : ""), joiner);
              j.setAttribute("aria-hidden", "true");
              add(container, j);
            }
          }
          var el = h("span", "cl-tok " + (tk.role || "plain"),
            "<b>" + tk.text + "</b>" + (tk.note ? "<small>" + tk.note + "</small>" : ""));
          el.style.animationDelay = ((delayBase || 0) + ti * 55) + "ms";
          add(container, el);
        });
        if (joined) container.classList.add("has-join");
      }

      function drawTransform() {
        var cs = cases[cIdx];
        if (!cs) return;
        var state = flipped ? cs.after : cs.before;
        modePill.textContent = state.tag || (flipped ? "Transformed" : "Original");
        modePill.className = "cl-mode-pill " + (flipped ? "after" : "before");
        tokRow.innerHTML = "";
        if (Array.isArray(state.lanes) && state.lanes.length) {
          tokRow.className = "cl-lanes";
          state.lanes.forEach(function (lane, li) {
            var box = h("div", "cl-lane" + (lane.tone ? " t-" + lane.tone : ""));
            if (lane.label) add(box, h("span", "cl-lane-lbl", lane.label));
            var row = h("div", "cl-tokens");
            renderTokens(row, lane.tokens, lane.join || "", li * 80);
            add(box, row);
            add(tokRow, box);
          });
        } else {
          tokRow.className = "cl-tokens";
          renderTokens(tokRow, state.tokens, state.join || "", 0);
        }
        rule.innerHTML = state.why || cs.why || "";
        toggleBtn.textContent = flipped ? (cs.backLabel || "← Show original") : (cs.goLabel || b.toggleLabel || "Transform ⇄");
      }
      drawTransform();
      return root;
    }

    /* Default mode: "tradeoff" animated metric comparison across selectable profiles/scenarios */
    var profiles = Array.isArray(b.profiles) ? b.profiles : [];
    var pIdx = 0;
    var tabs = h("div", "vl-tabs");
    profiles.forEach(function (pr, i) {
      var tb = button("vl-tab" + (i === 0 ? " on" : ""), pr.label);
      tb.addEventListener("click", function () {
        pIdx = i;
        each(tabs.children, function (x, xi) { x.classList.toggle("on", xi === i); });
        drawTradeoff();
      });
      add(tabs, tb);
    });
    if (profiles.length > 1) add(root, tabs);

    var brief = h("p", "cl-brief", "");
    var barsHost = h("div", "cl-bars");
    var verdict = h("div", "cl-verdict");
    add(root, brief, barsHost, verdict);

    function drawTradeoff() {
      var pr = profiles[pIdx];
      if (!pr) return;
      brief.innerHTML = pr.brief || "";
      barsHost.innerHTML = "";
      (pr.items || []).forEach(function (it, idx) {
        var row = h("div", "cl-row" + (it.win ? " win" : ""));
        var top = h("div", "cl-row-top",
          "<b>" + it.name + (it.win ? " <span class='cl-win-tag'>" + (pr.winLabel || b.winLabel || "Best fit") + "</span>" : "") + "</b><span>" + (it.val || "") + "</span>");
        var track = h("div", "cl-track");
        var fill = h("i", "cl-fill");
        fill.style.width = "0%";
        track.appendChild(fill);
        add(row, top, track);
        if (it.note) add(row, h("div", "cl-note", it.note));
        add(barsHost, row);
        setTimeout(function () { fill.style.width = Math.max(6, Math.min(100, Number(it.pct) || 50)) + "%"; }, 30 + idx * 70);
      });
      verdict.innerHTML = pr.verdict || "";
    }
    drawTradeoff();
    return root;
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

  /* A reader can supply optimized images before the browser sees the old URLs.
     All three surfaces (cover, board and reel) use the same source. */
  function sceneImage(s, small) {
    var photo = s.readerPhoto;
    if (photo) return small ? photo.thumb : photo.src;
    return "/subjects/" + S.id + "/art/" + (small ? "thumb/" : "") + s.art;
  }

  function build() {
    var photos = window.LECTURE_META && window.LECTURE_META.photos;
    if (photos) L.scenes.forEach(function (s, i) { s.readerPhoto = photos[i]; });
    document.title = PAGE_NAME + ": " + L.short + " — Forlab";
    /* the week on the page itself, so a week can have its own look (html[data-subject][data-week] in lecture.css) */
    document.documentElement.dataset.week = L.week;
    /* replace the "Opening the lecture…" card, keeping the buttons the site placed in its top bar */
    var keep = document.getElementById("forlab-account"), keepAdmin = document.getElementById("forlab-admin-link");
    app.innerHTML = "";

    var bar = h("header", "bar");
    var logoHref = document.documentElement.classList.contains("is-standalone") ? "../../" : "https://forlab.me";
    bar.innerHTML = "<div class='bar-in'><a class='logo' href='" + logoHref + "'>For<i>Lab</i>.</a>" +
      "<nav class='crumb' aria-label='Breadcrumb'><a class='hide-s' href='../'>" + S.name + "</a><span class='sep hide-s'>/</span><b>" + PAGE_NAME + "</b></nav>" +
      "<button class='bar-btn' id='recallBtn' type='button' aria-label='Active recall mode' aria-pressed='false' title='Active recall: blur key terms and tap to reveal'>" + svg("eye") + "<span class='hide-s'>Recall</span></button>" +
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
    /* the instructions switch only where the lecture has instructions to hide: "What to do" steps, or optional class
       activities (an optional section that is not the Summary). Without it, everything always shows. */
    var hasInstr = L.scenes.some(function (s) {
      return (s.extra && !/^(summary|ملخص)$/i.test(s.nav || "")) || s.blocks.some(function (b) { return b.t === "callout" && b.tone === "todo"; });
    });
    var sw = h("label", "switch", "<input type='checkbox' id='instrSw' checked><span class='tr'></span><span><b>Show lecture instructions</b>Class activities and the “What to do” steps from the slides. Turn off to keep only the material to revise.</span>");
    if (hasInstr) add(tools, sw);
    var sw2 = h("label", "switch", "<input type='checkbox' id='notesSw' checked><span class='tr'></span><span><b>Study notes</b>Highlight words that carry a note.</span>");
    add(tools, sw2);
    var sw3 = h("label", "switch", "<input type='checkbox' id='recallSw'><span class='tr'></span><span><b>Active recall mode</b>Blur key terms across the lecture; tap any blurred pill to test your memory.</span>");
    add(tools, sw3);
    add(side, tools);
    var xpPanel = h("div", "xp-panel",
      "<div class='xp-p-top'><span class='xp-p-lv' id='xpLv'>LVL 1</span><b id='xpRk'>Curious Spark</b><span class='xp-p-sk' id='xpSk' hidden></span></div>" +
      "<div class='pbar' aria-hidden='true'><span id='xpBar'></span></div>" +
      "<div class='xp-p-sub'><span id='xpTot'>0 XP</span><span id='xpNext'>0 / 100</span></div>");
    xpPanel.id = "xpPanel";
    add(side, xpPanel);
    var panel = h("div", "prog-panel",
      "<h2>Your progress</h2><div class='pbar' aria-hidden='true'><span id='pBar'></span></div>" +
      "<dl><dt>Sections</dt><dd id='pSec'></dd><dt>Practice</dt><dd id='pPrac'></dd><dt>Quiz</dt><dd id='pQuiz'></dd></dl>" +
      "<p id='pStatus' class='pstatus'></p><button type='button' id='resetBtn'>Reset this lecture</button>");
    add(side, panel);

    var main = h("main");
    main.id = "main";
    var hero = h("section", "hero");
    var mins = Math.max(10, Math.round(L.scenes.length * 2.2 / 5) * 5);
    add(hero, h("div", "eyebrow", S.name + (S.period === "unit" ? " · Unit " + L.week : " · Week " + L.week + " · Lecture " + L.code)),
      h("h1", null, L.title), h("p", "intro", L.intro));
    var facts = h("ul", "facts",
      "<li>" + svg("list") + L.scenes.length + " sections</li><li>" + svg("clock") + "about " + mins + " minutes</li><li>" + svg("check") + QUIZ_SIZE + "-question quiz</li><li class='ref-li' title='Your reader reference'><span class='ref-code'></span></li>");
    add(hero, facts);
    var cta = h("div", "cta");
    var start = h("a", "btn", "Start the lecture"); start.href = "#s1"; start.id = "startBtn";
    var deckBtn = button("btn ghost", svg("deck") + "Flashcards"); deckBtn.id = "deckBtn";
    var toQuiz = h("a", "btn ghost", "Go to the quiz"); toQuiz.href = "#quiz";
    add(cta, start, deckBtn, toQuiz);
    /* a study page of the unit's own (course.json "study": its folder under the lecture), e.g. memory aids and drills */
    var studyAt = window.LECTURE_META && window.LECTURE_META.study;
    if (studyAt) { var study = h("a", "btn ghost", svg("list") + "Study sheet"); study.href = studyAt; add(cta, study); }
    add(hero, cta);

    var out = h("div", "outcomes");
    add(out, h("h2", null, "By the end, you will be able to"));
    var ol = h("ol");
    L.outcomes.forEach(function (o) { add(ol, h("li", null, "<span>" + o + "</span>")); });
    add(out, ol);
    add(hero, out);
    if (L.guide) add(hero, h("div", "legend-note", svg("pencil") + "<span>Words marked <span class='mn' tabindex='0' role='button' data-note='Like this. Notes come from the Quiz 1 study guide: extra explanations, Arabic meanings and memory tricks.'>like this</span> carry a note from the study guide. Hover over them, tap them, or focus them with the keyboard.</span>"));
    if (L.guide) add(hero, h("div", "legend-plus", plusTag() + "<span>marks material that the study guide adds to the lecture slides.</span>"));
    opening(hero); /* the lecture's title sequence, on a stage above its title (09-opening.js) */
    add(main, hero);

    L.scenes.forEach(function (s, i) {
      var sec = h("section", "scene" + (s.extra ? " is-extra" : ""));
      sec.id = "s" + (i + 1); sec.dataset.i = i; sec.dataset.n = pad(i + 1);
      /* s.icon: the section's badge, one of the engine's line icons (04-icons.js), shown before its number */
      var top = h("div", "scene-top rv", (s.icon && P[s.icon] ? "<span class='scene-ic' aria-hidden='true'>" + svg(s.icon) + "</span>" : "") + "<span class='scene-num'>" + pad(i + 1) + "</span>" + (s.kicker ? "<span class='scene-kicker'>" + s.kicker + "</span>" : "") +
        (s.extra ? "<span class='tag-extra'>Optional</span>" : ""));
      var h2 = h("h2", "rv", s.title);
      /* s.art: the section's picture, a file in subjects/<id>/art/ (decorative: the text says it all). With a picture
         the section opens on a cover: the picture fills a frame, the section's number, kicker and title sit on it, and
         the picture, its number and its title move at different speeds as the page scrolls (parallax, 13-progress.js).
         A picture that fails to load leaves the title above the text, as without one. */
      if (s.art) {
        var cover = h("header", "scene-cover rv"), fig = h("figure", "scene-art"), img = new Image(), cap = h("div", "sc-cap");
        /* in a cinema unit the cover is a fullscreen shot, held while the page scrolls, with a camera move of its own:
           six moves in turn, so two sections in a row never move the same way (13-progress.js, lecture.css) */
        if (L.cinema) { cover.classList.add("sc-cine"); cover.dataset.cine = ["dolly", "pan-r", "crane", "iris", "pan-l", "rack"][i % 6]; }
        /* the first two pictures load at once, except in a cinema unit, where the case board fills the first screen
           and they load about two screens ahead like the rest (13-progress.js) */
        img.alt = ""; img.loading = i < 2 && !L.cinema ? "eager" : "lazy"; img.decoding = "async";
        img.onerror = function () { cover.classList.add("sc-noimg"); if (fig.parentNode) fig.remove(); };
        img.onload = function () { cover.classList.add("sc-ready"); };
        if (s.readerPhoto) {
          img.onerror = function () { this.onerror = null; this.removeAttribute("srcset"); this.src = s.readerPhoto.thumb; };
          if (location.hash === "#" + sec.id) { img.fetchPriority = "high"; img.loading = "eager"; }
          img.sizes = "100vw";
          img.srcset = s.readerPhoto.srcset;
        }
        img.src = sceneImage(s);
        add(fig, img, h("span", "sc-bignum", pad(i + 1)));
        fig.lastChild.setAttribute("aria-hidden", "true");
        /* s.artFront: the same scene's foreground, cut out on a transparent ground. It lies over the picture, with
           the big number between the two, and comes towards the reader as the page scrolls (13-progress.js). The
           picture is the whole scene, so a foreground that fails to load leaves nothing missing. */
        if (s.artFront && !s.readerPhoto) {
          var front = new Image();
          front.alt = ""; front.className = "sc-front"; front.loading = img.loading; front.decoding = "async";
          front.onerror = function () { this.remove(); };
          front.onload = function () { this.classList.add("on"); };
          front.src = "/subjects/" + S.id + "/art/" + s.artFront;
          add(fig, front);
        }
        top.classList.remove("rv"); h2.classList.remove("rv");
        add(cap, top, h2); add(cover, fig, cap); add(sec, cover);
        /* a cinema shot opens like a documentary's chapter card: a plate in one of the flag's colours, the section's
           title slammed in word by word over its own outline repeated behind, then a flash and a whip cut to the
           picture. Played once, when the shot first fills the screen (13-progress.js); decorative, as the title is
           also the shot's heading. */
        if (L.cinema) {
          var tt = document.createElement("div"); tt.innerHTML = s.title; tt = (tt.textContent || "").replace(/\s+/g, " ").trim();
          var slam = h("div", "sc-slam");
          slam.setAttribute("aria-hidden", "true");
          slam.dataset.tone = ["crim", "obs", "olive", "gold"][i % 4];
          var echo = "";
          for (var e = 0; e < 7; e++) echo += "<span>" + esc(tt) + "</span>";
          slam.innerHTML = "<div class='sc-slam-echo'>" + echo + "</div><p class='sc-slam-n'>" + pad(i + 1) + " / " + pad(L.scenes.length) + "</p>" +
            "<p class='sc-slam-t'>" + tt.split(" ").map(function (w, k) { return "<span style='--k:" + k + "'>" + esc(w) + "</span>"; }).join(" ") + "</p><i class='sc-slam-flash'></i>";
          add(cover, slam);
        }
      } else add(sec, top, h2);
      /* the section's map, under its cover: its sub-headings, numbered, each a link down to its part. Only where
         there are three or more, so a short section is not given a map it does not need. */
      var subs = s.blocks.filter(function (b) { return b.t === "sub"; });
      if (s.art && subs.length >= 3) {
        var map = h("nav", "sc-map rv"), mol = h("ol", "sc-map-list"), k = 0;
        map.setAttribute("aria-label", "In this section");
        add(map, h("p", "sc-map-k", svg("list") + "<span>In this section</span>"));
        s.blocks.forEach(function (b, j) {
          if (b.t !== "sub") return;
          var a = h("a", "sc-map-a", "<span class='sc-map-n'>" + badgeNum(++k) + "</span><span class='sc-map-t'>" + String(b.html).replace(/^\s*[0-9٠-٩]+\s*[-–.)]\s*/, "") + "</span>");
          a.href = "#s" + (i + 1) + "-p" + j;
          /* scroll there without changing the address, which always names a section (14-landing.js) */
          a.addEventListener("click", function (e) {
            var t = document.getElementById(this.getAttribute("href").slice(1));
            if (!t) return;
            e.preventDefault();
            t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
          });
          var li = h("li"); add(li, a); add(mol, li);
        });
        add(map, mol); add(sec, map);
      }
      s.blocks.forEach(function (b, j) {
        /* a kind of block this version of the engine does not know (newer content, an older cached engine) is left out */
        if (!B[b.t]) { if (window.console) console.warn("Unknown block type: " + b.t); return; }
        var wrap = h("div", "block" + (b.plus ? " is-plus" : "") + (b.t === "callout" && b.tone === "todo" ? " is-instr" : ""));
        if (b.plus) wrap.insertAdjacentHTML("beforeend", plusTag());
        CTX = i + "." + j;
        if (b.t === "sub") wrap.id = "s" + (i + 1) + "-p" + j;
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
    /* a cinema unit (L.cinema) opens on its case board, before the page, and reads full width (lecture.css) */
    if (L.cinema) { document.documentElement.dataset.cinema = ""; add(app, caseBoard(), cinemaHud()); }
    add(app, shell, h("div", "scrim"));
    if (!TRACE) mountAds(side, main);
  }

  /* Google AdSense: in-article (between sections) and vertical (sidebar rail), controlled by /api/ads */
  function mountAds(side, main) {
    var CLIENT = "ca-pub-9463080536600337";
    fetch(API_BASE + "/api/ads").then(function (r) {
      return r.ok ? r.json() : { enabled: true };
    }).catch(function () {
      return { enabled: true };
    }).then(function (cfg) {
      if (!cfg || cfg.enabled === false) return;
      if (!document.querySelector('script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]')) {
        var sc = document.createElement("script");
        sc.async = true;
        sc.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + CLIENT;
        sc.crossOrigin = "anonymous";
        document.head.appendChild(sc);
      }
      function pushSlot(box, attrs, cssText) {
        var ins = document.createElement("ins");
        ins.className = "adsbygoogle";
        ins.style.cssText = cssText;
        ins.setAttribute("data-ad-client", CLIENT);
        Object.keys(attrs).forEach(function (k) { ins.setAttribute(k, attrs[k]); });
        box.appendChild(ins);
        try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* adblock */ }
      }
      /* In-article fluid ads between lecture sections (every 3rd section, up to 3 slots) */
      var secs = main.querySelectorAll("section.scene[id^='s']");
      var spots = [];
      for (var i = 2; i < secs.length && spots.length < 3; i += 3) spots.push(secs[i]);
      if (!spots.length && secs.length) spots.push(secs[0]);
      spots.forEach(function (sec) {
        var box = h("div", "fl-ad fl-ad-article no-i18n");
        box.setAttribute("aria-label", "Advertisement");
        sec.parentNode.insertBefore(box, sec.nextSibling);
        pushSlot(box, {
          "data-ad-layout": "in-article",
          "data-ad-format": "fluid",
          "data-ad-slot": "4439785250"
        }, "display:block; text-align:center;");
      });
      /* Vertical responsive ad in the lecture sidebar rail */
      if (side) {
        var vBox = h("div", "fl-ad fl-ad-vert no-i18n");
        vBox.setAttribute("aria-label", "Advertisement");
        side.appendChild(vBox);
        pushSlot(vBox, {
          "data-ad-slot": "1255539518",
          "data-ad-format": "auto",
          "data-full-width-responsive": "true"
        }, "display:block;");
      }
    });
  }


  /* ------------------------------------------------------------------ the case board (L.cinema)
     A unit whose content says "cinema": true opens on a fullscreen evidence board, before its title: every section
     is a photograph pinned to a dark board (its own picture, number and short name), the unit's key numbers are
     clippings behind them, and a red string joins the sections in order. A 3D camera flies from photograph to
     photograph: the reader taps one (or uses the timeline, the arrow keys or a swipe), its title is typed over the
     picture, and "Open this section" goes down to it. "Auto tour" flies through them all. Everything written on the
     board is the unit's own text (section titles, short names, key numbers); nothing is added.
     Built by build() (09-build.js) when L.cinema is set; its look is .cb-* in lecture.css. */
  var boardPaint = null; /* redraws the "read" stamps; called by paint() in 13-progress.js */
  function caseBoard() {
    var scenes = L.scenes, n = scenes.length, rtl = S.lang === "ar";
    var text = function (html) { var d = document.createElement("div"); d.innerHTML = String(html || ""); return (d.textContent || "").replace(/\s+/g, " ").trim(); };
    /* a fixed scatter: the same board every time, never a grid that looks machine-made */
    var rnd = function (i, k) { var v = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    var DX = 380, DY = 350, cols = 0, rows = 0, W = 0, H = 0, pos = [];

    var cb = h("section", "cb");
    cb.setAttribute("aria-label", "Case file");
    var view = h("div", "cb-view"), tilt = h("div", "cb-tilt"), rig = h("div", "cb-rig");
    var wall = h("div", "cb-wall");
    add(rig, wall);
    var NS = "http://www.w3.org/2000/svg", strings = document.createElementNS(NS, "svg");
    strings.setAttribute("class", "cb-strings"); strings.setAttribute("aria-hidden", "true");
    add(rig, strings);
    /* clippings: the unit's key numbers (its "keynums" block), pinned in the gaps behind the photographs */
    var kn = [];
    scenes.forEach(function (s) { (s.blocks || []).forEach(function (b) { if (b.t === "keynums" && Array.isArray(b.items)) kn = kn.concat(b.items); }); });
    var clips = kn.map(function (it) {
      var c = h("div", "cb-clip", "<b>" + esc(text(it.n)) + "</b><span>" + esc(text(it.html || it.t)) + "</span>");
      c.setAttribute("aria-hidden", "true");
      add(rig, c); return c;
    });

    /* the board's layout for the screen's shape: five columns on a wide screen, three on a tall phone */
    function layout() {
      var r = cb.getBoundingClientRect(), want = (r.width || window.innerWidth) < (r.height || window.innerHeight) * 0.9 ? 3 : 5;
      if (want === 3 && (r.height || window.innerHeight) < 760) want = 5; /* a short phone: wider and flatter, so the photographs fit and stay big enough */
      want = Math.min(want, n > 12 ? 5 : n > 8 ? 4 : n > 4 ? 3 : n);
      if (want === cols) return false;
      cols = want; rows = Math.ceil(n / cols);
      DX = cols === 3 ? 340 : 380; DY = cols === 3 ? 300 : 350; /* a tall screen packs the rows closer */
      pos = scenes.map(function (s, i) {
        var rr = Math.floor(i / cols), c = i % cols, inRow = Math.min(cols, n - rr * cols);
        var x = (c - (inRow - 1) / 2) * DX + (rnd(i, 1) - 0.5) * 46, y = (rr - (rows - 1) / 2) * DY + (rnd(i, 2) - 0.5) * 40;
        return { x: rtl ? -x : x, y: y, z: 30 + Math.round(rnd(i, 3) * 110), rz: (rnd(i, 4) - 0.5) * 10, ry: (rnd(i, 5) - 0.5) * 9 };
      });
      W = cols * DX + 260; H = rows * DY + 220;
      wall.style.width = (W + 1400) + "px"; wall.style.height = (H + 1200) + "px";
      /* the red string, from section to section in order */
      strings.setAttribute("viewBox", (-W / 2) + " " + (-H / 2) + " " + W + " " + H);
      strings.style.width = W + "px"; strings.style.height = H + "px";
      while (strings.firstChild) strings.removeChild(strings.firstChild);
      pos.forEach(function (p, i) {
        if (!i) return;
        var q = pos[i - 1], ln = document.createElementNS(NS, "path"), mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2 + 26 + rnd(i, 6) * 30;
        ln.setAttribute("d", "M" + q.x + " " + q.y + " Q" + mx + " " + my + " " + p.x + " " + p.y);
        if (i % 3 === 2) ln.setAttribute("stroke-dasharray", "7 5");
        strings.appendChild(ln);
      });
      var slots = [];
      for (var ry = 0; ry < rows - 1; ry++) for (var cx = 0; cx < cols - 1; cx++) slots.push({ x: (cx - (cols - 2) / 2) * DX, y: (ry - (rows - 2) / 2) * DY });
      slots.push({ x: -W / 2 + 40, y: -H / 2 + 30 }, { x: W / 2 - 40, y: H / 2 - 30 });
      clips.forEach(function (c, i) {
        var sl = slots[i];
        c.hidden = !sl;
        if (sl) c.style.transform = "translate(-50%,-50%) translate3d(" + (rtl ? -sl.x : sl.x) + "px," + sl.y + "px," + (-90 - Math.round(rnd(i, 7) * 60)) + "px) rotate(" + ((rnd(i, 8) - 0.5) * 12).toFixed(1) + "deg)";
      });
      if (cards) cards.forEach(placeCard);
      return true;
    }
    function placeCard(card, i) {
      var p = pos[i];
      card.style.transform = "translate(-50%,-50%) translate3d(" + p.x + "px," + p.y + "px," + p.z + "px) rotateZ(" + p.rz.toFixed(2) + "deg) rotateY(" + p.ry.toFixed(2) + "deg)";
    }

    /* the photographs */
    var cards = null;
    cards = scenes.map(function (s, i) {
      /* a photograph shows the section's small picture (art/thumb/, tools/board-thumbs.py: 640 px, the old-photo
         look baked in); only the photograph the camera flies to, or the mouse is over, loads the full picture over
         it. Fourteen 1600 px pictures in a 3D scene took seconds to arrive and more graphics memory than a laptop
         gives, and the photographs stayed black. A subject without small pictures falls back to the full ones. */
      var pic = s.art ? "<img class='cb-th' alt='' decoding='async'" + (s.readerPhoto ? " loading='lazy'" : "") + " src='" + sceneImage(s, true) + "'>" : "<span class='cb-noart'>" + svg(s.icon && P[s.icon] ? s.icon : "doc") + "</span>";
      var card = button("cb-card" + (i % 2 ? " cb-pinned" : " cb-taped"),
        "<span class='cb-photo'>" + pic + "<span class='cb-type' aria-hidden='true'><span class='cb-typed'></span><i class='cb-caret'></i></span>" +
        "<span class='cb-stamp' hidden>Read</span></span>" +
        "<span class='cb-foot'><span class='cb-n'>" + pad(i + 1) + "</span><span class='cb-nav'>" + esc(text(s.nav || s.title)) + "</span></span>");
      card.setAttribute("aria-label", pad(i + 1) + " " + text(s.title));
      card.style.setProperty("--d", (i * 70) + "ms");
      var th = card.querySelector(".cb-th");
      if (th) {
        th.onerror = function () { th.onerror = null; th.classList.add("cb-raw"); th.src = sceneImage(s); };
        card.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") fullPic(card, s); });
      }
      add(rig, card);
      return card;
    });
    function fullPic(card, s) {
      var th = card.querySelector(".cb-th");
      if (!th || card._full) return;
      var im = new Image();
      card._full = im;
      im.alt = ""; im.className = "cb-full"; im.decoding = "async";
      im.onload = function () { im.classList.add("ld"); };
      im.onerror = function () { im.remove(); };
      im.src = sceneImage(s);
      th.parentNode.insertBefore(im, th.nextSibling);
    }
    add(tilt, rig); add(view, tilt); add(cb, view);

    /* atmosphere: dust in the lamp light, film grain and a vignette */
    /* the dust is 24 specks that drift up on the graphics card (CSS transforms, .cb-mote in lecture.css): a
       full-screen canvas redrawn every frame made the whole 3D board redraw with it, and the board ran at 20 frames
       a second. Each speck gets its own place, size, brightness, speed and sway. */
    var dust = h("div", "cb-dust"); dust.setAttribute("aria-hidden", "true");
    if (!reduce) for (var di = 0; di < 24; di++) {
      var mote = document.createElement("i"), rr = function (k) { return rnd(di + 40, k); };
      mote.className = "cb-mote";
      mote.style.cssText = "left:" + (rr(1) * 100).toFixed(1) + "%;top:" + (rr(2) * 100).toFixed(1) + "%;--s:" + (2 + rr(3) * 3).toFixed(1) +
        "px;--a:" + (0.12 + rr(4) * 0.3).toFixed(2) + ";--dx:" + ((rr(5) - 0.5) * 60).toFixed(0) + "px;animation-duration:" + (16 + rr(6) * 18).toFixed(1) +
        "s;animation-delay:-" + (rr(7) * 30).toFixed(1) + "s";
      add(dust, mote);
    }
    add(cb, dust, h("div", "cb-vig"), h("div", "cb-grain"));

    /* the title card over the board, while the camera looks at all of it */
    var plate = h("div", "cb-plate", "<p class='cb-kick'>Case file</p><h2>" + esc(text(L.title)) + "</h2><p class='cb-sub'>" + esc(text(S.name)) + "</p>");
    add(cb, plate);

    /* the top line: a recording light and where the camera is */
    var top = h("div", "cb-top", "<i class='cb-rec' aria-hidden='true'></i><span class='cb-where' aria-live='polite'></span>");
    add(cb, top);
    var where = top.querySelector(".cb-where");

    /* the timeline at the foot */
    var hud = h("div", "cb-hud");
    var ov = button("cb-btn cb-ov", "Overview"), prev = button("cb-btn cb-arrow", svg("chevron")), next = button("cb-btn cb-arrow cb-next", svg("chevron"));
    prev.setAttribute("aria-label", "Previous"); next.setAttribute("aria-label", "Next");
    var dots = h("div", "cb-dots"), count = h("span", "cb-count");
    var dotEls = scenes.map(function (s, i) {
      var d = button("cb-dot", pad(i + 1));
      d.setAttribute("aria-label", text(s.nav || s.title));
      d.addEventListener("click", function () { stopTour(); go(i + 1); });
      add(dots, d); return d;
    });
    var tourBtn = button("cb-btn cb-tour", svg("play") + "<span>Auto tour</span>");
    var fsBtn = button("cb-btn cb-fs", "<span>Full screen</span>");
    var fsOk = !!(document.fullscreenEnabled && document.documentElement.requestFullscreen);
    if (!fsOk) fsBtn.hidden = true;
    add(hud, ov, prev, dots, count, next, tourBtn, fsBtn);
    var openBtn = button("btn cb-open", "<span>Open this section</span>" + svg("down"));
    var enter = button("btn cb-enter", "<span>Enter the unit</span>" + svg("down"));
    add(cb, hud, h("div", "cb-acts"));
    add(cb.lastChild, openBtn, enter);

    /* ---- the camera */
    var cur = 0, typing = null, tourT = null;
    /* the overview frames the photographs in the free band: below the title card on a wide screen (above it on a
       phone, where the title sits low), and above the buttons at the foot */
    var band = { top: 110, bottom: 160 };
    function measure() {
      var r = view.getBoundingClientRect(), pr = plate.getBoundingClientRect(), ar = cb.querySelector(".cb-acts").getBoundingClientRect();
      var hgt = r.height || window.innerHeight;
      /* the photographs take whichever free band is taller: above the title card, or below it and above the buttons
         (a short phone's card sits just under the middle, and its band below is almost nothing) */
      var lowPlate = (pr.top - r.top - 110) > (ar.top - r.top) - (pr.bottom - r.top) - 12;
      band.top = lowPlate ? 110 : pr.bottom - r.top + 12;
      band.bottom = hgt - Math.min(lowPlate ? pr.top - r.top : hgt, ar.top - r.top) + 12;
    }
    function fit() {
      var r = view.getBoundingClientRect(), w = r.width || window.innerWidth, hgt = r.height || window.innerHeight;
      var free = Math.max(160, hgt - band.top - band.bottom);
      return { over: Math.min(w / (W + 80), free / (H + 40), 1.1), near: Math.min(w / 420, (hgt - 230) / 380, 1.9),
        shift: band.top + free / 2 - hgt * 0.52 };
    }
    function place(animate) {
      rig.classList.toggle("cb-still", !animate || reduce);
      var f = fit();
      if (!cur) { rig.style.transform = "translateY(" + f.shift.toFixed(1) + "px) scale(" + f.over.toFixed(4) + ") rotateX(4deg)"; return; }
      var p = pos[cur - 1];
      rig.style.transform = "scale(" + f.near.toFixed(4) + ") rotateX(2deg) rotateY(" + (-p.ry).toFixed(2) + "deg) rotateZ(" + (-p.rz).toFixed(2) + "deg) translate3d(" + (-p.x) + "px," + (-p.y) + "px," + (-p.z) + "px)";
    }
    function typeTitle(card, s) {
      var out = card.querySelector(".cb-typed"), full = text(s.title), k = 0;
      clearInterval(typing);
      if (reduce) { out.textContent = full; return; }
      out.textContent = "";
      setTimeout(function () {
        clearInterval(typing);
        typing = setInterval(function () { k++; out.textContent = full.slice(0, k); if (k >= full.length) clearInterval(typing); }, 42);
      }, 650);
    }
    function go(i) {
      if (i < 0) i = n; if (i > n) i = 0;
      cur = i;
      cb.classList.toggle("cb-zoom", !!cur);
      cards.forEach(function (c, k) { c.classList.toggle("on", k === cur - 1); c.setAttribute("aria-pressed", k === cur - 1 ? "true" : "false"); });
      dotEls.forEach(function (d, k) { d.classList.toggle("on", k === cur - 1); });
      ov.classList.toggle("on", !cur);
      count.textContent = cur ? pad(cur) + " / " + pad(n) : "";
      where.textContent = cur ? pad(cur) + " · " + text(scenes[cur - 1].nav || scenes[cur - 1].title) : "Overview";
      if (cur) { fullPic(cards[cur - 1], scenes[cur - 1]); typeTitle(cards[cur - 1], scenes[cur - 1]); } else clearInterval(typing);
      place(true);
    }
    function openSection(i) {
      stopTour();
      var t = document.getElementById("s" + i);
      if (t) t.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }
    cards.forEach(function (c, k) {
      c.addEventListener("click", function () { stopTour(); if (cur === k + 1) openSection(k + 1); else go(k + 1); });
    });
    ov.addEventListener("click", function () { stopTour(); go(0); });
    prev.addEventListener("click", function () { stopTour(); go(cur - 1); });
    next.addEventListener("click", function () { stopTour(); go(cur + 1); });
    openBtn.addEventListener("click", function () { if (cur) openSection(cur); });
    enter.addEventListener("click", function () {
      stopTour();
      var t = document.querySelector("main .hero") || document.getElementById("s1");
      if (t) t.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    });

    /* ---- the tour: each photograph stays long enough to read its title (as the step-by-step blocks do) */
    function stopTour() {
      clearTimeout(tourT); tourT = null;
      cb.classList.remove("cb-touring");
      tourBtn.innerHTML = svg("play") + "<span>Auto tour</span>";
    }
    function tourStep() {
      if (cur >= n) { go(0); stopTour(); return; }
      go(cur + 1);
      var words = text(scenes[cur - 1].title).split(" ").length;
      tourT = setTimeout(tourStep, 2600 + words * 420);
    }
    tourBtn.addEventListener("click", function () {
      if (tourT) { stopTour(); return; }
      cb.classList.add("cb-touring");
      tourBtn.innerHTML = svg("close") + "<span>Stop tour</span>";
      if (cur >= n) go(0);
      tourStep();
    });

    /* ---- full screen: the whole page, so the unit is read without the browser around it */
    function paintFs() { fsBtn.firstChild.textContent = document.fullscreenElement ? "Exit full screen" : "Full screen"; }
    fsBtn.addEventListener("click", function () {
      if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () {});
    });
    document.addEventListener("fullscreenchange", paintFs);

    /* ---- keys (while the board has focus), a swipe across the board, and the pointer tilting the camera a little */
    cb.addEventListener("keydown", function (e) {
      var fwd = rtl ? "ArrowLeft" : "ArrowRight", back = rtl ? "ArrowRight" : "ArrowLeft";
      if (e.key === fwd) { stopTour(); go(cur + 1); e.preventDefault(); }
      else if (e.key === back) { stopTour(); go(cur - 1); e.preventDefault(); }
      else if (e.key === "Escape" && cur) { stopTour(); go(0); }
    });
    var tx = null, ty0 = 0;
    view.addEventListener("touchstart", function (e) { tx = e.changedTouches[0].clientX; ty0 = e.changedTouches[0].clientY; }, { passive: true });
    view.addEventListener("touchend", function (e) {
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty0; tx = null;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      stopTour(); go(cur + ((dx > 0) === rtl ? 1 : -1));
    }, { passive: true });
    if (!reduce) view.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      var r = view.getBoundingClientRect();
      tilt.style.transform = "rotateX(" + (((e.clientY - r.top) / r.height - 0.5) * -5).toFixed(2) + "deg) rotateY(" + (((e.clientX - r.left) / r.width - 0.5) * 6).toFixed(2) + "deg)";
    });

    /* off screen, the board hides its 3D layers so a phone gets their graphics memory back for the rest of the page */
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (es) { cb.classList.toggle("cb-away", !es[0].isIntersecting); }, { rootMargin: "150px 0px" }).observe(cb);
    }

    /* ---- the "read" stamps follow the reader's progress */
    boardPaint = function () { cards.forEach(function (c, k) { c.querySelector(".cb-stamp").hidden = !isSeen(k); c.classList.toggle("cb-read", isSeen(k)); }); };
    boardPaint();

    var rT;
    window.addEventListener("resize", function () { clearTimeout(rT); rT = setTimeout(function () { layout(); measure(); place(false); }, 150); });
    go(0);
    /* measured once the board is on the page and laid out */
    requestAnimationFrame(function () { layout(); measure(); place(false); cb.classList.add("cb-in"); });
    return cb;
  }

  /* ---- the timecode frame of a cinema unit: corner brackets over the page, and at the foot a recording light, a
     running timecode (the page's scroll, as a film's running time) and the chapter on screen. Shown once the case
     board has scrolled away; decorative (aria-hidden), only numbers and the unit's own section names. */
  function cinemaHud() {
    var hud = h("div", "cin-hud", "<i class='cin-c cin-tl'></i><i class='cin-c cin-tr'></i><i class='cin-c cin-bl'></i><i class='cin-c cin-br'></i>" +
      "<p class='cin-tc'><i class='cin-rec'></i><span class='cin-time'>00:00:00:00</span><span class='cin-ch'></span></p>");
    each(hud.children, function (c) { c.setAttribute("aria-hidden", "true"); });
    var time = hud.querySelector(".cin-time"), ch = hud.querySelector(".cin-ch"), scenesEl = null, last = "";
    /* the film strip: one frame per section, its own small picture (art/thumb/, as on the case board), the section on
       screen lit. A frame jumps to its section. It comes and goes with the top bar (away while the reader scrolls
       down, back on the way up), so it never sits over the text being read. */
    var strip = h("nav", "cin-strip"), reel = h("div", "cin-reel"), frames = [], stripCur = -2, loaded = false;
    strip.setAttribute("aria-label", "Lecture contents");
    L.scenes.forEach(function (s, i) {
      var f = button("cin-fr", s.art ? "<img alt='' decoding='async' data-src='" + sceneImage(s, true) + "'>" : "<span>" + pad(i + 1) + "</span>");
      f.setAttribute("aria-label", pad(i + 1) + " · " + plainOf(s.nav || s.title));
      f.title = plainOf(s.nav || s.title);
      f.addEventListener("click", function () {
        var t = document.getElementById("s" + (i + 1));
        if (t) t.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
      });
      frames.push(f);
      add(reel, f);
    });
    add(strip, reel);
    add(hud, strip);
    function stripTo(k) {
      if (!loaded) { loaded = true; each(reel.querySelectorAll("img[data-src]"), function (im) { im.src = im.getAttribute("data-src"); }); }
      if (k === stripCur) return;
      stripCur = k;
      frames.forEach(function (f, i) {
        f.classList.toggle("on", i === k); f.classList.toggle("seen", i < k);
        if (i === k) f.setAttribute("aria-current", "true"); else f.removeAttribute("aria-current");
      });
      var fr = frames[k];
      if (fr && reel.scrollWidth > reel.clientWidth) {
        var a = fr.getBoundingClientRect(), c = reel.getBoundingClientRect();
        reel.scrollBy({ left: (a.left + a.width / 2) - (c.left + c.width / 2), behavior: reduce ? "auto" : "smooth" });
      }
    }
    var two = function (v) { return (v < 10 ? "0" : "") + v; };
    function update() {
      var board = document.querySelector(".cb"), past = !board || board.getBoundingClientRect().bottom < 40;
      hud.classList.toggle("on", past);
      if (!past || (L.scenes[0].readerPhoto && !hud.getClientRects().length)) return;
      var sec = window.scrollY / 90, f = Math.floor((sec % 1) * 24), s = Math.floor(sec);
      time.textContent = two(Math.floor(s / 3600)) + ":" + two(Math.floor(s / 60) % 60) + ":" + two(s % 60) + ":" + two(f);
      if (!scenesEl) scenesEl = document.querySelectorAll("main .scene");
      var cur = -1, mid = window.innerHeight * 0.45;
      for (var i = 0; i < scenesEl.length; i++) if (scenesEl[i].getBoundingClientRect().top < mid) cur = i;
      var label = cur < 0 ? "" : pad(cur + 1) + " / " + pad(L.scenes.length) + "|" + (L.scenes[cur].nav || "");
      stripTo(cur);
      if (label !== last) { last = label; ch.innerHTML = label ? "<bdi dir='ltr'>" + label.split("|")[0] + "</bdi> · <bdi>" + esc(label.split("|")[1]) + "</bdi>" : ""; }
    }
    var tk = false;
    window.addEventListener("scroll", function () { if (!tk) { tk = true; requestAnimationFrame(function () { tk = false; update(); }); } }, { passive: true });
    requestAnimationFrame(update);
    return hud;
  }
  /* ------------------------------------------------------------------ the opening
     Every lecture opens with a short title sequence of its own (about three seconds) on a stage above its title, in
     its week's colours (as on its summary page): a point of light in the dark, an iris that opens from it while the
     camera pulls back, the scene building itself out of the lecture's own words (L.words), and the lecture's number
     arriving last. The title rises in word by word with it, then the introduction, the facts and the buttons.
     - The scene for each lecture is named in OPENINGS (by XC: "4.2" for English for Computing, "<subject id>/1.1" for
       any other subject, so a subject never borrows another's scenes). A lecture without one gets its week's scene
       (WEEK_OPENING); a scene gives a word a special look or place only when the word fits a pattern, so any words work.
     - It plays once the fonts are in, the site's loading screen has gone and the stage is on screen; the button on the
       stage plays it again. It pauses while scrolled away. With less motion (prefers-reduced-motion) the finished
       scene is simply there, still.
     - The stage is a picture: hidden from screen readers (the title below says the same), left out of Find and the
       voice. Only the lecture's own words are written on it: L.words, its code and "Lecture".
     - A scene draws on a canvas of 800 x 320 units that scales with the stage (1em = 10 units). On a phone the stage is
       taller than the canvas, so the canvas's sides are cut: what matters stays between x = 120 and x = 680.
     - Base styles are the finished scene; the animations (lecture.css, "the opening") start from elsewhere. */
  var OPENINGS = { "1.1": "screen", "1.2": "keys", "1.3": "badges", "2.1": "board", "2.2": "blueprint", "2.3": "flaps", "3.1": "stack", "3.2": "gui", "3.3": "install", "4.1": "binary", "4.2": "byte", "4.3": "flowchart", "5.1": "arith", "5.2": "trace", "6.1": "shield", "6.2": "phish", "6.3": "respond", "7.1": "neurons", "7.2": "vision", "7.3": "scales", "9.1": "gaze", "9.2": "docs", "9.3": "pinboard", "10.1": "conveyor", "10.2": "signs",
    /* National Culture (3400100) */
    "3400100/4.1": "papers" };
  var WEEK_OPENING = ["screen", "flaps", "install", "binary"];
  var WEEK_COLOURS = 10; /* weeks with colours of their own: raise it when a new week gets its colours */
  var SC = {};

  /* ---- drawing helpers */
  function n2(v) { return Math.round(v * 100) / 100; }
  function tx(w) { return esc(String(w)); }
  /* a point on the canvas, as the stage's percentages */
  function at(x, y) { return "left:" + n2(x / 8) + "%;top:" + n2(y / 3.2) + "%"; }
  /* a place for one word (or the number): k its look, (x, y) its anchor, d when it arrives (s), o more style */
  function slot(k, x, y, d, inner, o) {
    return "<span class='op-slot " + k + "' style='" + at(x, y) + ";--d:" + n2(d) + "s" + (o || "") + "'>" + inner + "</span>";
  }
  /* where a word flies in from, as an offset from its place (1em = 10 units) */
  function from(x, y, x0, y0) { return ";--ox:" + n2((x0 - x) / 10) + "em;--oy:" + n2((y0 - y) / 10) + "em"; }
  /* a long word is set a little smaller */
  function lk(w) { return String(w).length > 12 ? " op-long" : ""; }
  /* the lecture's words, handed out: take() the first that fits a pattern, rest() all the others, in order */
  function cast(list) {
    var left = (Array.isArray(list) ? list : []).filter(function (w) { return typeof w === "string" && w.trim(); }).slice(0, 8);
    return {
      take: function (re) { for (var i = 0; i < left.length; i++) if (re.test(left[i])) return left.splice(i, 1)[0]; return null; },
      rest: function () { return left.splice(0, left.length); }
    };
  }
  /* the lecture's number with "Lecture" over it; each character its own span (--k: its turn). A subject taught in
     units, one page per unit, shows the unit's number under "Unit" */
  function num(code) {
    if (S.period === "unit") return "<small>Unit</small><b>" + String(code).split(".")[0].split("").map(function (c, i) { return "<span style='--k:" + i + "'>" + tx(c) + "</span>"; }).join("") + "</b>";
    return "<small>Lecture</small><b>" + String(code).split("").map(function (c, i) { return "<span style='--k:" + i + "'>" + tx(c) + "</span>"; }).join("") + "</b>";
  }
  function ring(x, y) { return "<span class='op-ring' style='" + at(x, y) + "'></span>"; }
  /* a line from a word to the part it names, drawn out, with a dot on the part */
  function lead(x1, y1, x2, y2, d) {
    return "<path class='op-lead' pathLength='1' style='--d:" + n2(d) + "s' d='M" + x1 + " " + y1 + " L" + x2 + " " + y2 + "'/>" +
      "<circle class='op-lead-dot' style='--d:" + n2(d + .3) + "s' cx='" + x2 + "' cy='" + y2 + "' r='3.2'/>";
  }
  /* shapes as paths, so that they can be drawn out line by line in every browser */
  function rp(x, y, w, h, r) {
    return "M" + (x + r) + " " + y + " H" + (x + w - r) + " Q" + (x + w) + " " + y + " " + (x + w) + " " + (y + r) + " V" + (y + h - r) + " Q" + (x + w) + " " + (y + h) + " " + (x + w - r) + " " + (y + h) +
      " H" + (x + r) + " Q" + x + " " + (y + h) + " " + x + " " + (y + h - r) + " V" + (y + r) + " Q" + x + " " + y + " " + (x + r) + " " + y + " Z";
  }
  function cp(cx, cy, r) { return "M" + (cx - r) + " " + cy + " A" + r + " " + r + " 0 1 0 " + (cx + r) + " " + cy + " A" + r + " " + r + " 0 1 0 " + (cx - r) + " " + cy + " Z"; }
  /* the same pseudo-random letters on every visit (the rolling flaps and bits) */
  function seeded(seed) { var s = seed >>> 0 || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  /* the stage's own icons (24 x 24, drawn like the engine's); the engine's (P) are used too */
  var OI = {
    down: '<path d="M12 4.5v10M7.5 10.5l4.5 4.5 4.5-4.5M5 19.5h14"/>',
    share: '<circle cx="6.5" cy="12" r="2.2"/><circle cx="17" cy="6.5" r="2.2"/><circle cx="17" cy="17.5" r="2.2"/><path d="M8.5 11l6.4-3.4M8.5 13l6.4 3.4"/>',
    bell: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5zM10 20.5h4"/>',
    person: '<circle cx="12" cy="9" r="3.6"/><path d="M5 20.5c.9-3.9 3.6-5.6 7-5.6s6.1 1.7 7 5.6"/>'
  };
  function oi(name) { return "<svg class='op-i' viewBox='0 0 24 24' aria-hidden='true'>" + (OI[name] || P[name] || "") + "</svg>"; }

  /* ---- what drifts on the wall behind a week's scenes (as on the summary pages) */
  function glyphs(kind, list) {
    return "<div class='op-glyphs " + kind + "'>" + list.map(function (g, i) {
      return "<span style='left:" + g[1] + "%;top:" + g[2] + "%;font-size:" + g[3] + "em;--k:" + i + "'>" + tx(g[0]) + "</span>";
    }).join("") + "</div>";
  }
  var TRACES = ["M0 70 H64 L92 98 V150", "M0 250 H58 L88 220 H126", "M800 64 H736 L706 94 V150", "M800 246 H744 L714 276 H668", "M28 320 V292 L56 264", "M772 0 V26 L744 54", "M300 0 V14 L326 40", "M500 320 V306 L476 282"];
  function endOf(d) {
    var x = 0, y = 0;
    (d.match(/[MHVL][^MHVL]*/g) || []).forEach(function (s) {
      var v = s.slice(1).trim().split(/[ ,]+/).map(Number);
      if (s.charAt(0) === "M" || s.charAt(0) === "L") { x = v[0]; y = v[1]; } else if (s.charAt(0) === "H") x = v[0]; else y = v[0];
    });
    return [x, y];
  }
  function decor(week) {
    if (week === 1) return glyphs("serif", [["A", 5, 18, 5.6], ["e", 15, 72, 3.4], ["?", 28, 10, 3], ["&", 72, 14, 4], ["b", 90, 22, 5], ["Z", 94, 74, 3], ["r", 9, 86, 2.6], ["“", 63, 88, 3]]);
    if (week === 2) {
      return "<svg class='op-decor' viewBox='0 0 800 320' preserveAspectRatio='none' aria-hidden='true'><g class='op-trc'>" + TRACES.map(function (d) { return "<path d='" + d + "'/>"; }).join("") + "</g>" +
        "<g class='op-pads'>" + TRACES.map(function (d) { var e = endOf(d); return "<circle cx='" + e[0] + "' cy='" + e[1] + "' r='4.5'/>"; }).join("") + "</g>" +
        "<g class='op-pulse'>" + TRACES.map(function (d, i) { return "<path pathLength='100' style='--k:" + i + "' d='" + d + "'/>"; }).join("") + "</g></svg>";
    }
    if (week === 6) {
      /* week 6: shields and padlocks on the wall, and a radar that sweeps */
      return "<svg class='op-decor op-vault' viewBox='0 0 800 320' preserveAspectRatio='none' aria-hidden='true'>" +
        "<path d='M70 40 L104 52 V88 Q104 116 70 130 Q36 116 36 88 V52 Z'/><path d='M712 196 L740 206 V234 Q740 256 712 268 Q684 256 684 234 V206 Z'/>" +
        "<path d='M60 250 V236 Q60 220 76 220 Q92 220 92 236 V250 M50 250 H102 V290 H50 Z'/><path d='M716 70 V58 Q716 44 730 44 Q744 44 744 58 V70 M706 70 H754 V104 H706 Z'/>" +
        "<g transform='translate(752 150)'><circle r='30'/><circle r='17'/><path class='op-vsweep' d='M0 0 L30 0 A30 30 0 0 0 21.2 -21.2 Z'/></g></svg>";
    }
    if (week === 7) {
      /* week 7: a net of neurons at the edges of the wall, with signals running along it */
      var N = [[36, 44], [96, 98], [40, 164], [104, 226], [44, 286], [764, 40], [700, 92], [758, 158], [696, 224], [760, 284]], E = [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8], [8, 9], [0, 2], [5, 7], [2, 4], [7, 9]];
      var link = function (e) { return "M" + N[e[0]].join(" ") + " L" + N[e[1]].join(" "); };
      return "<svg class='op-decor op-net' viewBox='0 0 800 320' preserveAspectRatio='none' aria-hidden='true'>" + E.map(function (e) { return "<path d='" + link(e) + "'/>"; }).join("") +
        E.slice(0, 8).map(function (e, i) { return "<path class='sig' pathLength='100' style='--k:" + i + "' d='" + link(e) + "'/>"; }).join("") + N.map(function (n) { return "<circle cx='" + n[0] + "' cy='" + n[1] + "' r='7'/>"; }).join("") + "</svg>";
    }
    if (week === 9) {
      /* week 9: a ruled page with its red margin line, and big printed letters */
      return "<div class='op-ruled'></div>" + glyphs("serif", [["A", 4, 14, 7], ["¶", 91, 12, 5.4], ["g", 5, 66, 6.4], ["&", 92, 62, 6], ["“", 14, 42, 4.6], ["R", 84, 40, 4.6]]);
    }
    if (week === 10) {
      /* week 10: gears that turn, pipes with something flowing in them, and a strip of hazard tape */
      var gear = function (x, y, r, t, k) { var d = ""; for (var i = 0; i < t; i++) { var a = i / t * Math.PI * 2, b = Math.PI / t * .5; d += (i ? " L" : "M") + [[a - b * 1.2, r], [a - b * .7, r * 1.2], [a + b * .7, r * 1.2], [a + b * 1.2, r]].map(function (q) { return n2(q[1] * Math.cos(q[0])) + " " + n2(q[1] * Math.sin(q[0])); }).join(" L"); } return "<g transform='translate(" + x + " " + y + ")'><g class='op-gear g" + k + "'><path d='" + d + " Z'/><circle r='" + r * .4 + "'/></g></g>"; };
      return "<svg class='op-decor op-works' viewBox='0 0 800 320' preserveAspectRatio='xMidYMid slice' aria-hidden='true'>" + gear(48, 216, 44, 12, 0) + gear(112, 276, 27, 8, 1) + gear(754, 92, 40, 11, 1) + gear(702, 36, 24, 8, 0) +
        "<path class='pipe' d='M0 96 H64 Q84 96 84 116 V150'/><path class='pipe' d='M800 236 H748 Q728 236 728 256 V320'/><path class='flow' pathLength='100' d='M0 96 H64 Q84 96 84 116 V150'/><path class='flow' pathLength='100' d='M800 236 H748 Q728 236 728 256 V320'/></svg><div class='op-tape'></div>";
    }
    if (week === 3) {
      var wins = [[24, 34, 104, 66, 0], [672, 26, 100, 62, 1], [34, 222, 88, 56, 2], [680, 222, 92, 58, 3]];
      var sparks = [[160, 28, 1], [636, 150, .8], [118, 158, .7], [704, 300, .9], [258, 298, .6]];
      return "<svg class='op-decor' viewBox='0 0 800 320' preserveAspectRatio='none' aria-hidden='true'>" + wins.map(function (w) {
        return "<g class='op-fw' style='--k:" + w[4] + "'><rect x='" + w[0] + "' y='" + w[1] + "' width='" + w[2] + "' height='" + w[3] + "' rx='10'/><path d='M" + w[0] + " " + (w[1] + 18) + " H" + (w[0] + w[2]) + "'/>" +
          "<circle cx='" + (w[0] + 11) + "' cy='" + (w[1] + 9) + "' r='3'/><circle cx='" + (w[0] + 21) + "' cy='" + (w[1] + 9) + "' r='3'/><circle cx='" + (w[0] + 31) + "' cy='" + (w[1] + 9) + "' r='3'/></g>";
      }).join("") + sparks.map(function (s, k) {
        return "<g transform='translate(" + s[0] + " " + s[1] + ") scale(" + s[2] + ")'><path class='op-twinkle' style='--k:" + k + "' d='M0 -14 L3 -3 L14 0 L3 3 L0 14 L-3 3 L-14 0 L-3 -3 Z'/></g>";
      }).join("") + "</svg>";
    }
    return glyphs("mono", [["1", 5, 20, 4.4], ["0", 15, 70, 3], ["1", 28, 12, 2.6], ["0", 72, 16, 3.4], ["1", 89, 24, 4.2], ["0", 94, 72, 2.8], ["0", 10, 86, 2.4], ["1", 64, 88, 2.6]]);
  }
  /* the ones and zeros that rain behind 4.1 */
  function rain(code) {
    var rnd = seeded(77 + String(code).charCodeAt(2)), cols = "";
    for (var c = 0; c < 15; c++) {
      var s = "";
      for (var k = 0; k < 24; k++) s += (rnd() < .5 ? "0" : "1") + "<br>";
      cols += "<span style='left:" + n2(2 + c * 6.75) + "%;--t:" + n2(6 + rnd() * 6) + "s;--o:" + n2(.07 + rnd() * .12) + ";--k:" + c + "'>" + s + s + "</span>";
    }
    return "<div class='op-rain'>" + cols + "</div>";
  }

  /* ================================================================ the scenes
     Each takes the words (cast) and the lecture's code and gives back its drawing (art: SVG on the 800 x 320 canvas),
     the words and the number in their places (html), the point it starts from (focus), how close the camera starts
     (zoom), when the number arrives (tc, seconds) and, if it has one, its own wall (bg). */

  /* ---- 1.1 English on the screen: a laptop's cursor is the first light; the interface bursts out of the screen,
     each word as what it would be on a screen (a button, a menu, a download, a line of code, a notice, Wi-Fi, Share,
     a file), and the lecture's number is typed on the screen last */
  var UI_KINDS = [
    ["btn", /^(log ?in|log ?out|sign (in|up|out)|ok|save|submit|send|next|start|continue)$/i],
    ["menu", /setting|option|preference/i],
    ["dl", /download|upload/i],
    ["code", /\b(if|else|for|while|return|print|true|false|null)\b|[{};=]/],
    ["toast", /update|upgrade|restart|warning|error/i],
    ["wifi", /wi-?fi|bluetooth|network/i],
    ["share", /\bshare\b/i],
    ["file", /readme|\.[a-z]{2,4}$|\bfile\b/i]
  ];
  function uiKind(w) { for (var i = 0; i < UI_KINDS.length; i++) if (UI_KINDS[i][1].test(w)) return UI_KINDS[i][0]; return "chip"; }
  function uiWord(k, w) {
    var t = tx(w);
    if (k === "menu") return oi("gear") + "<b>" + t + "</b><i class='op-chev'></i>";
    if (k === "dl") return oi("down") + "<b>" + t + "</b><i class='op-bar'><i></i></i>";
    if (k === "code") return "<b>" + t.replace(/\b(if|else|for|while|return|print|true|false|null)\b/g, "<em>$1</em>") + "</b><i class='op-caret'></i>";
    if (k === "toast") return "<i class='op-bell'>" + oi("bell") + "</i><b>" + t + "</b>";
    if (k === "wifi") return "<svg class='op-i op-wf' viewBox='0 0 24 24' aria-hidden='true'><path d='M3.5 9.5a12 12 0 0 1 17 0'/><path d='M6.8 13a7.5 7.5 0 0 1 10.4 0'/><path d='M10 16.4a3 3 0 0 1 4 0'/><circle cx='12' cy='19.3' r='.9'/></svg><b>" + t + "</b>";
    if (k === "share") return oi("share") + "<b>" + t + "</b>";
    if (k === "file") return oi("doc") + "<b>" + t + "</b>";
    return "<b>" + t + "</b>";
  }
  SC.screen = function (W, code) {
    var C = [400, 122];
    var spots = [[206, 88], [596, 80], [190, 170], [616, 166], [400, 30], [602, 254], [200, 252], [400, 294]];
    var art = "<defs><linearGradient id='opg-glass' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#17352d'/><stop offset='1' stop-color='#0a1914'/></linearGradient>" +
      "<radialGradient id='opg-spill'><stop offset='0' stop-color='#8cf5a8' stop-opacity='.28'/><stop offset='1' stop-color='#8cf5a8' stop-opacity='0'/></radialGradient></defs>" +
      "<ellipse class='op-spill' cx='400' cy='122' rx='250' ry='140' fill='url(#opg-spill)'/>" +
      "<ellipse cx='400' cy='238' rx='170' ry='9' fill='rgba(0,0,0,.3)'/>" +
      "<rect x='298' y='48' width='204' height='146' rx='12' fill='#1f232a'/>" +
      "<rect x='307' y='57' width='186' height='126' rx='5' fill='url(#opg-glass)'/>" +
      "<circle cx='400' cy='52.5' r='1.8' fill='#4b515b'/>" +
      "<g class='op-scr'><circle cx='318' cy='66' r='2.8' fill='#ff6a4d'/><circle cx='327.5' cy='66' r='2.8' fill='#ffd977'/><circle cx='337' cy='66' r='2.8' fill='#7cc96b'/>" +
      "<rect x='307' y='73' width='186' height='1' fill='rgba(255,255,255,.08)'/>" +
      "<rect x='322' y='160' width='72' height='4' rx='2' fill='rgba(140,245,168,.22)'/><rect x='322' y='169' width='46' height='4' rx='2' fill='rgba(140,245,168,.13)'/></g>" +
      "<rect x='292' y='194' width='216' height='5' rx='2.5' fill='#9aa1ab'/>" +
      "<path d='M268 199 H532 L554 222 Q558 228 550 228 H250 Q242 228 246 222 Z' fill='#dfe3e8'/>" +
      "<path d='M268 199 H532 L535.5 202.5 H264.5 Z' fill='#f6f8fa'/>" +
      "<rect x='372' y='223' width='56' height='3.5' rx='1.75' fill='#b9bfc8'/>";
    var html = "";
    W.rest().forEach(function (w, i) {
      var k = uiKind(w), p = spots[i], top = p[1] < 50;
      html += slot("op-ui op-ui-" + k + (top ? " op-drop" : " op-burst") + " op-bob", p[0], p[1], .95 + i * .09, "<span class='op-w'>" + uiWord(k, w) + "</span>", top ? "" : from(p[0], p[1], C[0], C[1]));
    });
    /* the cursor is on the screen from the start: it is the light the scene opens from */
    html += slot("op-code op-c-screen", 322, 122, 1.75, "<span class='op-w'>" + num(code) + "<i class='op-cur'></i></span>");
    return { art: art, html: html, focus: [329, 128], zoom: 2.7, tc: 1.75, spark: false };
  };

  /* ---- 1.2 words are built: keycaps rain onto a keyboard; an abbreviation gets a key of its own, and a prefix and its
     root land apart, slide together and become one word; the lecture's number is the big key, pressed last */
  function deck() {
    var s = "<path d='M118 262 H682 L722 336 H78 Z' fill='#e8d8b8'/><path d='M118 262 H682 L686 267 H114 Z' fill='#f7eedb'/>";
    for (var r = 0; r < 3; r++) {
      var n = 15 + r, kw = 27 + r * 1.5, gap = 6, y = 271 + r * 17, x0 = 400 - (n * kw + (n - 1) * gap) / 2;
      for (var i = 0; i < n; i++) {
        var mid = r === 0 && i === 7;
        s += "<rect" + (mid ? " class='op-k0'" : "") + " x='" + n2(x0 + i * (kw + gap)) + "' y='" + y + "' width='" + n2(kw) + "' height='12' rx='3' fill='" + (mid ? "#ff6a4d" : "#fffaf0") + "' stroke='" + (mid ? "#d9502f" : "#cdb98f") + "'/>";
      }
    }
    return s;
  }
  SC.keys = function (W, code) {
    var joins = [[232, 70], [568, 70]], abbr = [[194, 160], [606, 160]], free = [[268, 234], [532, 234], [400, 26], [400, 236], [160, 98], [640, 98], [150, 234], [650, 234]];
    var html = "";
    W.rest().forEach(function (w, i) {
      var m = /^([a-z]+)\s*\+\s*([a-z]+)$/i.exec(w), ab = /^[A-Z0-9]{2,5}$/.test(w), p, inner, k = "op-key";
      if (m && joins.length) {
        p = joins.shift(); k += " op-join";
        inner = "<span class='op-w op-cap op-j1'>" + tx(m[1]) + "</span><span class='op-w op-cap op-j2'>" + tx(m[2]) + "</span><span class='op-w op-cap op-jm'><em>" + tx(m[1]) + "</em>" + tx(m[2]) + "</span><i class='op-zap'></i>";
      } else {
        p = ab && abbr.length ? abbr.shift() : free.shift();
        if (ab) k += " op-abbr";
        inner = "<span class='op-w op-cap'>" + tx(w) + "</span>";
      }
      html += slot(k, p[0], p[1], .72 + i * .11, inner);
    });
    /* the big key drops (d), then is pressed as its number arrives (tc) */
    html += slot("op-key op-code op-c-key", 400, 142, 1.4, "<span class='op-w op-cap'>" + num(code) + "</span>") + ring(400, 142);
    return { art: deck(), html: html, focus: [400, 277], zoom: 2.5, tc: 2.3 };
  };

  /* ---- 1.3 careers day: name badges swing in on their lanyards (a job on each), two people talk in speech bubbles
     (typing first), skills are stuck on like stickers; the lecture's number is on the visitor's pass in the middle */
  SC.badges = function (W, code) {
    /* x, the top of the badge (canvas units), the swing it starts with; badges are set at 1.5em, so the cord is y / 15 em */
    var roles = [[244, 70, 22], [556, 62, -20], [672, 30, 16]], says = [[236, 254, "l"], [566, 254, "r"]];
    var stick = [[178, 194, -7], [400, 292, 4], [630, 206, 7], [150, 290, -4], [652, 292, 5], [400, 24, -3], [134, 96, 5], [668, 120, -5]];
    var html = "";
    W.rest().forEach(function (w, i) {
      var d = .85 + i * .13, p;
      if (/(developer|tester|analyst|engineer|designer|manager|administrator|architect|programmer|technician|specialist|scientist)$/i.test(w) && roles.length) {
        p = roles.shift();
        html += slot("op-badge", p[0], 0, d, "<span class='op-w'><i class='op-hole'></i><i class='op-av'>" + oi("person") + "</i><b>" + tx(w) + "</b></span>", ";--cord:" + n2(p[1] / 15) + "em;--sw:" + p[2] + "deg");
      } else if (/[?…]$|^(i'?m|i am|what|how|can|could|would|do|does)\b/i.test(w) && says.length) {
        p = says.shift();
        html += slot("op-say op-say-" + p[2] + lk(w), p[0], p[1], d + .25, "<span class='op-w'><i class='op-dots'><i></i><i></i><i></i></i><b>" + tx(w) + "</b></span>");
      } else {
        p = stick.shift();
        html += slot("op-sticker op-st" + (i % 3), p[0], p[1], d + .1, "<span class='op-w' style='--r:" + p[2] + "deg'><b>" + tx(w) + "</b></span>");
      }
    });
    html += slot("op-badge op-pass", 400, 0, .45, "<span class='op-w'><i class='op-hole'></i>" + num(code) + "<i class='op-stripes'></i></span>", ";--cord:" + n2(84 / 15) + "em;--sw:-14deg") + ring(400, 150);
    return { art: "", html: html, focus: [400, 112], zoom: 2.2, tc: 2.15 };
  };

  /* ---- 2.1 inside the system unit: a motherboard in the dark; its power light comes on, power runs along the
     traces, the parts drop into their sockets with their names on them, and the debug display shows the number */
  var SEG = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcfgd" };
  function seg7(code, x0, y0, z) {
    var s = "", x = x0, k = 0;
    String(code).split("").forEach(function (c) {
      if (c === ".") { s += "<rect class='op-sg on' style='--k:" + (k++) + "' x='" + n2(x - z) + "' y='" + n2(y0 + 27 * z) + "' width='" + n2(4 * z) + "' height='" + n2(4 * z) + "' rx='" + n2(z) + "'/>"; x += 7 * z; return; }
      var R = { a: [3, 0, 12, 3.4], g: [3, 13.3, 12, 3.4], d: [3, 26.6, 12, 3.4], f: [0, 2, 3.4, 12], b: [14.6, 2, 3.4, 12], e: [0, 16, 3.4, 12], c: [14.6, 16, 3.4, 12] };
      "abcdefg".split("").forEach(function (sg) {
        var r = R[sg], on = (SEG[c] || "").indexOf(sg) !== -1;
        s += "<rect class='op-sg" + (on ? " on" : "") + "' style='--k:" + k + "' x='" + n2(x + r[0] * z) + "' y='" + n2(y0 + r[1] * z) + "' width='" + n2(r[2] * z) + "' height='" + n2(r[3] * z) + "' rx='" + n2(1.4 * z) + "'/>";
      });
      k++; x += 24 * z;
    });
    return s;
  }
  /* the width of seg7()'s digits, to centre them */
  function seg7w(code, z) { var w = 0; String(code).split("").forEach(function (c) { w += c === "." ? 7 * z : 24 * z; }); return w - 6 * z; }
  /* a fan: its blades turn about its centre (the group's transform-origin is that point, in the drawing's units) */
  function fan(cx, cy, r) {
    var b = "";
    for (var i = 0; i < 7; i++) b += "<path transform='rotate(" + n2(i * 360 / 7) + ")' d='M-2 " + n2(-r * .25) + " Q" + n2(r * .45) + " " + n2(-r * .55) + " " + n2(r * .3) + " " + n2(-r * .95) + " Q" + n2(-r * .1) + " " + n2(-r * .8) + " " + n2(-r * .3) + " " + n2(-r * .3) + " Z'/>";
    return "<circle cx='" + cx + "' cy='" + cy + "' r='" + r + "' fill='#12161c' stroke='#3c4757' stroke-width='2'/><g class='op-fan' style='transform-origin:" + cx + "px " + cy + "px'><g transform='translate(" + cx + " " + cy + ")' fill='#8d99aa'>" + b + "</g></g><circle cx='" + cx + "' cy='" + cy + "' r='" + n2(r * .24) + "' fill='#c9d0d8'/>";
  }
  SC.board = function (W, code) {
    var wCPU = W.take(/\bcpu\b|processor/i), wRAM = W.take(/\bram\b|memory/i), wSSD = W.take(/ssd|nvme|hdd/i), wTB = W.take(/^\d+(\.\d+)?\s?(tb|gb)$/i),
      wGPU = W.take(/\bgpu\b|graphics/i), wCache = W.take(/cache/i), wUSB = W.take(/usb|hdmi|\bport/i), wMB = W.take(/motherboard/i);
    var t = function (w, x, y, cls) { return w ? "<text class='op-pt " + (cls || "") + "' x='" + x + "' y='" + y + "'>" + tx(w) + "</text>" : ""; };
    var holes = [[166, 38], [634, 38], [166, 282], [634, 282]].map(function (h) { return "<circle cx='" + h[0] + "' cy='" + h[1] + "' r='6' fill='#0a1c22' stroke='#c9a64e' stroke-width='2'/>"; }).join("");
    var paths = ["M614 232 H560 V180 H548", "M614 232 H556 V214 H476 V196", "M614 232 V250 H568", "M614 232 V206", "M330 172 V186 H262 V196", "M280 120 H246 V108 H178", "M494 173 H478 V152 H380", "M384 222 V230 H300 V236", "M404 100 H380"];
    var pins = "";
    for (var i = 0; i < 7; i++) for (var j = 0; j < 7; j++) pins += "<circle cx='" + (294 + i * 12) + "' cy='" + (84 + j * 12) + "' r='1.5'/>";
    var art = "<rect x='150' y='22' width='500' height='276' rx='14' fill='#10303a' stroke='#245866' stroke-width='2'/>" + holes +
      "<g class='op-trc2'>" + paths.map(function (d) { return "<path d='" + d + "'/>"; }).join("") + "</g>" +
      "<g class='op-surge'>" + paths.map(function (d, i) { return "<path pathLength='100' style='--k:" + i + "' d='" + d + "'/>"; }).join("") + "</g>" +
      /* the rear ports */
      "<rect x='150' y='40' width='28' height='164' fill='#97a2b0'/><g fill='#0b1015'><rect x='155' y='50' width='18' height='9' rx='1.5'/><rect x='155' y='64' width='18' height='9' rx='1.5'/>" +
      "<rect x='155' y='138' width='18' height='16' rx='2'/><circle cx='164' cy='172' r='4.5'/><circle cx='164' cy='188' r='4.5'/></g>" +
      "<rect class='op-usbc' x='156' y='104' width='16' height='8' rx='4' fill='#0b1015' stroke='#7ff7d0' stroke-width='1.5'/>" +
      /* the CPU socket and the CPU */
      "<rect x='280' y='70' width='100' height='100' rx='7' fill='#0a1f26' stroke='#3f7280' stroke-width='2'/><g fill='#c9a64e' opacity='.55'>" + pins + "</g>" +
      "<g class='op-part op-cpu'><rect x='288' y='78' width='84' height='84' rx='7' fill='#aeb7c2'/><rect x='294' y='84' width='72' height='72' rx='5' fill='#dce2e9'/>" +
      "<rect x='294' y='84' width='72' height='9' rx='4' fill='#eef2f6'/>" + t(wCPU, 330, 128, "big") + "</g>" +
      /* the memory slots and two sticks */
      "<g fill='#081419' stroke='#2c5c68'><rect x='404' y='42' width='12' height='154' rx='2'/><rect x='422' y='42' width='12' height='154' rx='2'/><rect x='440' y='42' width='12' height='154' rx='2'/><rect x='458' y='42' width='12' height='154' rx='2'/></g>" +
      "<g class='op-part op-ram'>" + [402, 438].map(function (x) {
        return "<g><rect x='" + x + "' y='40' width='16' height='158' rx='2' fill='#1d6b4b'/><rect x='" + x + "' y='190' width='16' height='8' fill='#c9a64e'/><g fill='#11161c'>" +
          [50, 84, 118, 152].map(function (y) { return "<rect x='" + (x + 3) + "' y='" + y + "' width='10' height='26' rx='1'/>"; }).join("") + "</g></g>";
      }).join("") + "</g>" +
      /* the chipset */
      "<rect x='494' y='146' width='54' height='54' rx='6' fill='#1b2530'/><path d='M502 156 H540 M502 166 H540 M502 176 H540 M502 186 H540' stroke='#3a4a5a' stroke-width='3'/>" +
      /* the M.2 drive */
      "<rect x='200' y='194' width='12' height='30' rx='2' fill='#081419' stroke='#3f7280'/>" +
      "<g class='op-part op-m2'><rect x='208' y='194' width='176' height='30' rx='4' fill='#1b242e'/><rect x='216' y='199' width='102' height='20' rx='2.5' fill='#e8edf2'/>" +
      t(wSSD, 267, 213, "on-light") + (wTB ? "<rect x='323' y='199' width='44' height='20' rx='2.5' fill='#7ff7d0'/>" + t(wTB, 345, 213, "on-light") : "") +
      "<g class='op-screw'><circle cx='392' cy='209' r='5.5' fill='#c9a64e'/><path d='M389 209 H395 M392 206 V212' stroke='#7a5d1c' stroke-width='1.4'/></g></g>" +
      /* the graphics card */
      "<rect x='196' y='256' width='372' height='8' rx='2' fill='#081419' stroke='#2c5c68'/>" +
      "<g class='op-part op-gpu'><rect x='196' y='234' width='372' height='54' rx='11' fill='#252b35' stroke='#3c4757' stroke-width='2'/><rect x='206' y='234' width='352' height='5' rx='2.5' fill='#34e39b' opacity='.85'/>" +
      fan(298, 262, 21) + fan(466, 262, 21) + t(wGPU, 382, 268, "big") + "</g>" +
      /* the debug display (the lecture's number) and the power light */
      "<rect x='566' y='142' width='80' height='64' rx='7' fill='#05090c' stroke='#2c5c68' stroke-width='1.5'/>" + seg7(code, n2(606 - seg7w(code, 1.4) / 2), 153, 1.4) +
      "<text class='op-pt op-silk op-lbl' x='606' y='136'>Lecture</text>" +
      "<circle class='op-halo' cx='614' cy='232' r='9' fill='rgba(52,227,155,.35)'/><circle cx='614' cy='232' r='5' fill='#34e39b'/>" +
      (wMB ? "<text class='op-pt op-silk op-mb' x='596' y='114'>" + tx(wMB) + "</text>" : "") +
      (wRAM ? lead(560, 78, 454, 70, 1.25) : "") + (wCache ? lead(214, 52, 292, 82, 1.15) : "") + (wUSB ? lead(232, 140, 172, 108, 1.35) : "");
    var html = (wRAM ? slot("op-tag", 560, 78, 1.5, "<span class='op-w'>" + tx(wRAM) + "</span>") : "") +
      (wCache ? slot("op-tag", 214, 52, 1.4, "<span class='op-w'>" + tx(wCache) + "</span>") : "") +
      (wUSB ? slot("op-tag", 232, 140, 1.6, "<span class='op-w'>" + tx(wUSB) + "</span>") : "");
    var free = [[400, 12], [400, 308], [126, 100], [674, 100], [126, 220], [674, 220], [126, 160], [674, 160]];
    W.rest().forEach(function (w, i) { var p = free[i]; html += slot("op-tag" + lk(w), p[0], p[1], 1.6 + i * .1, "<span class='op-w'>" + tx(w) + "</span>"); });
    return { art: art, html: html, focus: [614, 232], zoom: 2.4, tc: 1.9 };
  };

  /* ---- 2.2 describing parts: a blueprint draws itself line by line, lines run out from its parts to what each
     one does (processes, stores, supplies...), and the drawing is stamped with the lecture's number */
  SC.blueprint = function (W, code) {
    var D = [rp(330, 40, 140, 250, 8), rp(344, 56, 100, 136, 3), rp(362, 74, 40, 40, 3), cp(382, 94, 15), rp(410, 70, 6, 52, 1), rp(420, 70, 6, 52, 1),
      rp(350, 148, 90, 15, 2), rp(344, 234, 78, 44, 3), cp(383, 256, 13), rp(432, 226, 30, 52, 2), "M436 244 H458 M436 260 H458", "M352 234 C 336 214, 336 202, 356 192",
      "M492 40 V290 M486 40 H498 M486 290 H498 M488.5 48 L492 40 L495.5 48 M488.5 282 L492 290 L495.5 282", "M330 304 H470 M330 298 V310 M470 298 V310"];
    var art = "<g class='op-bp'>" + D.map(function (d, i) { return "<path class='op-ln' pathLength='1' style='--k:" + i + "' d='" + d + "'/>"; }).join("") +
      "<g class='op-fanbp' style='transform-origin:382px 94px'><path d='M382 82 V106 M370 94 H394'/></g></g>";
    var spots = [[/process/i, 590, 70, 384, 92], [/connected to|plugged/i, 590, 140, 440, 155], [/\bstores?\b|saves/i, 590, 250, 462, 250], [/mounted on|inserted/i, 210, 124, 362, 110], [/suppl/i, 210, 256, 344, 256]];
    var html = "", n = 0;
    spots.forEach(function (s) {
      var w = W.take(s[0]);
      if (!w) return;
      art += lead(s[1], s[2], s[3], s[4], 1.25 + n * .14);
      html += slot("op-note" + lk(w), s[1], s[2], 1.45 + n * .14, "<span class='op-w'><b>" + tx(w) + "</b></span>");
      n++;
    });
    var free = [[210, 190], [590, 196], [400, 18], [210, 300], [590, 302], [126, 160], [674, 160], [400, 312]];
    W.rest().forEach(function (w, i) { var p = free[i]; html += slot("op-note op-free" + lk(w), p[0], p[1], 1.6 + i * .14, "<span class='op-w'><b>" + tx(w) + "</b></span>"); });
    html += slot("op-code op-c-stamp", 214, 52, 2.25, "<span class='op-w'>" + num(code) + "</span>") + ring(214, 52);
    return { art: art, html: html, focus: [382, 94], zoom: 2.6, tc: 2.25, spark: "cross", bg: "none" };
  };

  /* ---- 2.3 reading specifications: a split-flap board flips through letters until each line reads one of the
     lecture's words; the number rolls in at the top, beside three laptops being compared */
  function flaps(text, rnd) {
    var LET = "ABCDEFGHJKLMNPRSTUVWXYZ", DIG = "0123456789", cells = "";
    String(text).split("").forEach(function (c, i) {
      if (c === " ") { cells += "<i class='op-fc sp'></i>"; return; }
      var pool = /\d/.test(c) ? DIG : LET, strip = "<span></span>";
      for (var k = 0; k < 3; k++) strip += "<span>" + pool.charAt(Math.floor(rnd() * pool.length)) + "</span>";
      cells += "<i class='op-fc'><i style='--c:" + i + "'>" + strip + "<span>" + tx(c) + "</span></i></i>";
    });
    return cells;
  }
  SC.flaps = function (W, code) {
    var rnd = seeded(String(code).charCodeAt(0) * 977 + String(code).charCodeAt(2) * 131), html = "";
    var art = "<rect x='136' y='22' width='528' height='284' rx='14' fill='#0b0f14' stroke='#2d3846' stroke-width='2'/>" +
      "<rect x='146' y='32' width='508' height='44' rx='8' fill='#121922'/>" +
      [[486, .8], [540, 1], [600, 1.2]].map(function (l, i) {
        return "<g transform='translate(" + l[0] + " 58) scale(" + l[1] + ")'><rect x='-16' y='-14' width='32' height='21' rx='2.5' fill='none' stroke='#9cf2cf' stroke-width='2'/><path d='M-21 10 H21' stroke='#9cf2cf' stroke-width='2.4' stroke-linecap='round'/>" +
          "<rect class='op-meter' style='--k:" + i + "' x='-10' y='-8' width='20' height='4' rx='2' fill='#34e39b'/></g>";
      }).join("");
    W.rest().forEach(function (w, r) {
      var y = 100 + r * 26.5, d = .7 + r * .1;
      art += "<circle class='op-rowled' style='--d:" + n2(d + .45) + "s' cx='160' cy='" + y + "' r='3.5'/>";
      /* a line longer than the board holds (20 flaps) is set smaller, so that it still fits */
      var fz = w.length > 20 ? Math.max(.5, 20 / w.length) : 1;
      html += slot("op-flaprow", 174, y, d, "<span class='op-w' style='--r0:" + n2(d) + "s" + (fz < 1 ? ";font-size:" + n2(fz) + "em" : "") + "'>" + flaps(w, rnd) + "</span>");
    });
    html += slot("op-code op-c-flap", 158, 54, 1.95, "<span class='op-w' style='--r0:1.95s'><small>Lecture</small><span class='op-big'>" + flaps(code, rnd) + "</span></span>");
    return { art: art, html: html, focus: [160, 100], zoom: 2.4, tc: 1.95 };
  };

  /* ---- 3.1 the layers of software: slabs drop and stack up from the hardware (firmware, drivers, the operating
     system, the applications); a crack in one is mended with a patch, and it is up to date; the number lands on top */
  function slab(cy, cols, i) {
    var cx = 400, a = 120, b = 24, t = 22;
    var top = (cx - a) + "," + cy + " " + cx + "," + (cy - b) + " " + (cx + a) + "," + cy + " " + cx + "," + (cy + b);
    var left = (cx - a) + "," + cy + " " + cx + "," + (cy + b) + " " + cx + "," + (cy + b + t) + " " + (cx - a) + "," + (cy + t);
    var right = cx + "," + (cy + b) + " " + (cx + a) + "," + cy + " " + (cx + a) + "," + (cy + t) + " " + cx + "," + (cy + b + t);
    return "<g class='op-slab' style='--i:" + i + "'><polygon points='" + left + "' fill='" + cols[1] + "'/><polygon points='" + right + "' fill='" + cols[2] + "'/><polygon points='" + top + "' fill='" + cols[0] + "'/>";
  }
  SC.stack = function (W, code) {
    var C = [["#3b4152", "#2a2f3c", "#20242e"], ["#ff9b7c", "#e8714f", "#c85a3b"], ["#ffe07a", "#e8bd2f", "#c49a17"], ["#73e3cb", "#2ec4a6", "#1d9f86"], ["#b8abff", "#8f7bff", "#735de6"]];
    var Y = [240, 210, 180, 150, 120];
    var wFirm = W.take(/firmware|bios/i), wDrv = W.take(/driver/i), wOS = W.take(/operating system|\bos\b/i), wPatch = W.take(/^patch(es)?$/i), wUp = W.take(/up to date|updated/i);
    var art = "<ellipse cx='400' cy='292' rx='150' ry='12' fill='rgba(20,8,60,.35)'/>";
    Y.forEach(function (cy, i) {
      art += slab(cy, C[i], i);
      /* the hardware: a chip and its tracks on the bottom slab */
      if (i === 0) art += "<g fill='none' stroke='#6c7590' stroke-width='1.3' opacity='.9'><polygon points='370,240 400,234 430,240 400,246' fill='#1a1d26'/><path d='M340 234 L370 240 M430 240 L460 246 M400 246 L400 256 M400 234 L400 224'/></g>";
      if (i === 3) art += "<path class='op-crack' pathLength='1' d='M430 140 L442 148 L436 154 L450 160 L445 166' fill='none' stroke='#0b4a3f' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/>";
      if (i === 4) art += "<g class='op-apps'>" + [[366, 112, "#ff7a59"], [389, 104, "#ffd23f"], [412, 112, "#2ec4a6"], [435, 104, "#ffffff"]].map(function (a, k) {
        return "<rect style='--k:" + k + "' x='" + (a[0] - 9) + "' y='" + (a[1] - 18) + "' width='18' height='18' rx='5' fill='" + a[2] + "'/>";
      }).join("") + "</g>";
      art += "</g>";
    });
    var html = "";
    [[wFirm, 1, "l"], [wDrv, 2, "r"], [wOS, 3, "l"]].forEach(function (g) {
      if (!g[0]) return;
      var y = Y[g[1]] + 12, left = g[2] === "l";
      art += "<path class='op-lead' pathLength='1' style='--d:" + n2(1.0 + g[1] * .2) + "s' d='M" + (left ? 262 : 538) + " " + y + " H" + (left ? 280 : 520) + "'/>";
      html += slot("op-tag op-t" + g[2] + lk(g[0]), left ? 262 : 538, y, 1.1 + g[1] * .2, "<span class='op-w'>" + tx(g[0]) + "</span>");
    });
    if (wPatch) html += slot("op-patch", 442, 153, 1.85, "<span class='op-w'><b>" + tx(wPatch) + "</b></span>");
    if (wUp) html += slot("op-uptodate" + lk(wUp), 560, 116, 2.1, "<span class='op-w'>" + oi("check") + "<b>" + tx(wUp) + "</b></span>");
    var free = [[262, 104, "l"], [538, 262, "r"], [262, 276, "l"], [538, 76, "r"], [262, 40, "l"], [538, 300, "r"], [262, 304, "l"], [538, 38, "r"]];
    W.rest().forEach(function (w, i) {
      var p = free[i], inner = /^compil/i.test(w) ? "<b>" + tx(w) + "</b><i class='op-cmp'><i>{ }</i><i>01</i></i>" : "<b>" + tx(w) + "</b>";
      html += slot("op-tag op-t" + p[2] + " op-free" + lk(w), p[0], p[1], 1.6 + i * .12, "<span class='op-w'>" + inner + "</span>");
    });
    html += slot("op-code op-c-top", 400, 44, 2.2, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 50);
    return { art: art, html: html, focus: [400, 252], zoom: 2.4, tc: 2.2 };
  };

  /* ---- 3.2 the language on screen: a Settings window opens from the dock; the path is typed, a pointer ticks a
     checkbox and turns on Dark mode, and the window goes dark in a circle from the switch; a dialog box asks to save */
  SC.gui = function (W, code) {
    var wPath = W.take(/settings\s*>|^go to\b/i), wDark = W.take(/dark mode/i), wCheck = W.take(/checkbox|check box/i), wDlg = W.take(/dialog/i),
      wBtn = W.take(/^select\b|^(save|ok|open|cancel)$/i), wOS = W.take(/android|\bios\b|windows|macos|linux/i), wGUI = W.take(/\bgui\b/i), wRuns = wOS ? W.take(/^runs on$/i) : null;
    function win(dark) {
      var c = dark ? { bg: "#1c1633", bar: "#2a2150", side: "#231c42", line: "#3a3066", ink: "#f3efff", mut: "#a59cd2", box: "#3a3066" } : { bg: "#fffdf8", bar: "#efe9fd", side: "#f6f2fe", line: "#e3dcf7", ink: "#231a4d", mut: "#8f86b8", box: "#ffffff" };
      var t = function (w, x, y, cls) { return w ? "<text class='op-wt " + (cls || "") + "' x='" + x + "' y='" + y + "' fill='" + c.ink + "'>" + tx(w) + "</text>" : ""; };
      return "<rect x='236' y='30' width='328' height='240' rx='14' fill='" + c.bg + "'/>" +
        "<path d='M236 44 Q236 30 250 30 H550 Q564 30 564 44 V56 H236 Z' fill='" + c.bar + "'/>" +
        "<circle cx='253' cy='43' r='4.6' fill='#ff5f57'/><circle cx='268' cy='43' r='4.6' fill='#ffbd2e'/><circle cx='283' cy='43' r='4.6' fill='#28c840'/>" +
        "<rect x='236' y='56' width='328' height='26' fill='" + c.side + "'/><rect x='236' y='82' width='328' height='1' fill='" + c.line + "'/>" +
        "<g class='op-typed'>" + t(wPath, 248, 74, "mono") + "</g>" +
        "<path d='M236 83 H316 V256 Q316 270 302 270 H250 Q236 270 236 256 Z' fill='" + c.side + "'/>" +
        [104, 128, 152, 176].map(function (y, i) { return "<rect x='248' y='" + y + "' width='" + [52, 40, 46, 34][i] + "' height='8' rx='4' fill='" + (i === 1 ? "#7b61ff" : c.line) + "'/>"; }).join("") +
        "<text class='op-wt op-wnum' x='332' y='118' fill='" + c.ink + "'><tspan class='op-wl' fill='" + c.mut + "'>Lecture </tspan>" + tx(code) + "</text>" +
        "<rect x='332' y='138' width='15' height='15' rx='3.5' fill='" + c.box + "' stroke='" + (dark ? "#8f7bff" : "#b9aee6") + "' stroke-width='1.6'/>" +
        "<rect class='op-tickbox' x='332' y='138' width='15' height='15' rx='3.5' fill='#7b61ff'/><path class='op-tick' pathLength='1' d='M335.5 145.5 L338.8 149 L344 142' fill='none' stroke='#fff' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/>" +
        t(wCheck, 356, 151) +
        "<rect x='332' y='172' width='30' height='16' rx='8' fill='" + (dark ? "#7b61ff" : c.line) + "'/><circle class='op-knob' cx='" + (dark ? 354 : 340) + "' cy='180' r='6' fill='#fff'/>" +
        t(wDark, 372, 185) +
        "<rect x='332' y='208' width='150' height='8' rx='4' fill='" + c.line + "'/><rect x='332' y='226' width='108' height='8' rx='4' fill='" + c.line + "'/>";
    }
    var art = "<rect x='330' y='292' width='140' height='26' rx='10' fill='rgba(255,255,255,.18)'/>" +
      [[348, "#ff7a59"], [374, "#2ec4a6"], [400, "#ffd23f"], [426, "#4f8cff"], [452, "#ffffff"]].map(function (d) { return "<rect" + (d[0] === 400 ? " class='op-dockon'" : "") + " x='" + (d[0] - 8) + "' y='297' width='16' height='16' rx='4.5' fill='" + d[1] + "'/>"; }).join("") +
      (wOS ? "<g class='op-phone'><rect x='590' y='110' width='72' height='146' rx='14' fill='#1d1533'/><rect x='596' y='118' width='60' height='130' rx='9' fill='#3ddc84'/>" +
        "<rect x='614' y='122' width='24' height='5' rx='2.5' fill='#1d1533'/><text class='op-wt op-os' x='626' y='190'>" + tx(wOS) + "</text></g>" : "") +
      "<g class='op-win'><rect x='244' y='40' width='328' height='240' rx='14' fill='rgba(20,8,60,.28)'/><g class='op-light'>" + win(false) + "</g><g class='op-dark'>" + win(true) + "</g>" +
      "<g class='op-dlg'><rect x='384' y='196' width='176' height='70' rx='10' fill='#2a2150' stroke='#8f7bff' stroke-width='1.5'/>" +
      (wDlg ? "<text class='op-wt op-dt' x='398' y='217' fill='#f3efff'>" + tx(wDlg) + "</text>" : "") +
      "<rect x='398' y='228' width='90' height='6' rx='3' fill='#3a3066'/>" +
      "<g class='op-okbtn'><rect x='" + (wBtn ? 452 : 494) + "' y='241' width='" + (wBtn ? 96 : 54) + "' height='18' rx='9' fill='#7b61ff'/>" + (wBtn ? "<text class='op-wt op-bt' x='500' y='254' fill='#fff'>" + tx(wBtn) + "</text>" : "") + "</g></g></g>" +
      "<g class='op-ptr'><path d='M0 0 L0 22 L6 16.5 L10.5 26 L14.5 24.2 L10.2 15 L18 15 Z' fill='#fff' stroke='#1b1236' stroke-width='2' stroke-linejoin='round'/></g>";
    var html = "";
    if (wGUI) { art += lead(178, 58, 236, 58, 1.0); html += slot("op-tag", 178, 58, 1.15, "<span class='op-w'>" + tx(wGUI) + "</span>"); }
    if (wRuns) html += slot("op-tag op-runs", 626, 88, 1.4, "<span class='op-w'>" + tx(wRuns) + "</span>");
    var free = [[166, 140], [166, 204], [166, 266], [632, 292], [632, 40], [400, 12], [126, 100], [674, 180]];
    W.rest().forEach(function (w, i) { var p = free[i]; html += slot("op-tag op-free" + lk(w), p[0], p[1], 1.3 + i * .12, "<span class='op-w'>" + tx(w) + "</span>"); });
    return { art: art, html: html, focus: [400, 305], zoom: 2.3, tc: 2.05 };
  };

  /* ---- 3.3 installing software: a box opens, its files fly over to a laptop and are copied, the progress bar fills to
     100%, the requirements are ticked, and the software is installed in a burst of confetti */
  SC.install = function (W, code) {
    var wSteps = W.take(/first.*finally|^first\b/i), wCopy = W.take(/copied|copy/i), wDone = W.take(/is installed|^installed$/i), wReq = W.take(/requirement/i), wFree = W.take(/freemium|price/i);
    /* the files' flight: a parabola from the box to the screen */
    var art = "<ellipse cx='256' cy='256' rx='92' ry='9' fill='rgba(20,8,60,.3)'/><ellipse cx='550' cy='218' rx='124' ry='8' fill='rgba(20,8,60,.3)'/>" +
      /* the box */
      "<polygon points='290,150 320,128 320,228 290,250' fill='#d9a91a'/><polygon points='190,150 290,150 290,250 190,250' fill='#ffd23f'/>" +
      "<rect x='190' y='212' width='100' height='14' fill='#6b4ff0'/><polygon points='290,212 320,190 320,204 290,226' fill='#5638d6'/>" +
      "<polygon points='190,150 220,128 320,128 290,150' fill='#3d2a8c'/>" +
      "<g class='op-lid'><polygon points='190,150 220,128 320,128 290,150' fill='#ffe27a'/><polygon points='190,150 220,128 223,130 194,151.5' fill='#fff1b8'/></g>" +
      /* the laptop */
      "<rect x='456' y='60' width='188' height='132' rx='10' fill='#1d1533'/><rect x='464' y='68' width='172' height='116' rx='5' fill='#f8f6ff'/>" +
      "<path d='M464 73 Q464 68 469 68 H631 Q636 68 636 73 V84 H464 Z' fill='#e6e0fb'/><circle cx='474' cy='76' r='2.6' fill='#ff5f57'/><circle cx='482' cy='76' r='2.6' fill='#ffbd2e'/><circle cx='490' cy='76' r='2.6' fill='#28c840'/>" +
      "<path d='M440 192 H660 L676 210 Q678 214 672 214 H428 Q422 214 424 210 Z' fill='#d8d2ee'/><rect x='520' y='209' width='60' height='3' rx='1.5' fill='#b3aad6'/>" +
      "<g class='op-bar2'><rect x='480' y='140' width='140' height='10' rx='5' fill='#e6e0fb'/><rect class='op-fill' x='480' y='140' width='140' height='10' rx='5' fill='#6b4ff0'/></g>" +
      "<g class='op-done'><circle cx='550' cy='108' r='17' fill='#2ec4a6'/><path class='op-donetick' pathLength='1' d='M542 108 L548 114 L559 102' fill='none' stroke='#fff' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'/>" +
      (wDone ? "<text class='op-wt op-dn' x='550' y='170'>" + tx(wDone) + "</text>" : "") + "</g>" +
      "<path class='op-arc' d='M254 126 Q 400 -14 550 104' fill='none' stroke='rgba(255,255,255,.4)' stroke-width='2.2' stroke-linecap='round' stroke-dasharray='1 9'/>" +
      [0, 1, 2, 3, 4].map(function (k) {
        return "<g transform='translate(254 126)'><g class='op-file' style='--k:" + k + "'><path d='M-7 -9 H3 L8 -4 V9 H-7 Z' fill='#fff' stroke='#6b4ff0' stroke-width='1.6'/><path d='M-3 -1 H4 M-3 3 H4' stroke='#6b4ff0' stroke-width='1.4'/></g></g>";
      }).join("");
    var html = slot("op-pct", 550, 112, .9, "<span class='op-w'></span>") + slot("op-code op-c-box", 240, 182, 1.9, "<span class='op-w'>" + num(code) + "</span>") + ring(240, 182);
    if (wCopy) html += slot("op-tag op-cap2", 400, 92, 1.2, "<span class='op-w'>" + tx(wCopy) + "</span>");
    if (wReq) html += slot("op-req", 396, 238, 1.05, "<span class='op-w'><b>" + tx(wReq) + "</b><i></i><i></i><i></i></span>");
    if (wSteps) html += slot("op-tag op-steps" + lk(wSteps), 566, 248, 1.35, "<span class='op-w'>" + tx(wSteps) + "</span>");
    if (wFree) html += slot("op-price", 236, 292, 1.5, "<span class='op-w'><i></i>" + tx(wFree) + "</span>");
    var conf = "";
    for (var i = 0; i < 20; i++) {
      var a = (i / 20) * Math.PI * 2 + .3, r = 7 + (i % 3) * 3.4;
      conf += "<i style='--tx:" + n2(Math.cos(a) * r) + "em;--ty:" + n2(Math.sin(a) * r * .7 - 2.5) + "em;--rot:" + (i * 47 % 360 + 180) + "deg;--c:" + ["#ffd23f", "#ff7a59", "#2ec4a6", "#ffffff", "#8f7bff"][i % 5] + "'></i>";
    }
    html += slot("op-confetti", 550, 108, 2.38, conf);
    var free = [[168, 50], [612, 292], [640, 38], [400, 300], [168, 300], [400, 18], [126, 170], [674, 140]];
    W.rest().forEach(function (w, i) { var p = free[i]; html += slot("op-tag op-feat" + lk(w), p[0], p[1], 1.45 + i * .12, "<span class='op-w'>" + tx(w) + "</span>"); });
    return { art: art, html: html, focus: [255, 139], zoom: 2.4, tc: 1.9 };
  };

  /* ---- 4.1 number systems: ones and zeros rain down; in the middle, bits roll and lock into a binary number under
     its place values, while a hexadecimal number, a colour code, a file permission and a power arrive around it; the
     number lands last */
  SC.binary = function (W, code) {
    var rnd = seeded(4099 + String(code).charCodeAt(0));
    var wBin = W.take(/^(0b)?[01]{2,8}₂?$/), wPV = wBin ? W.take(/place value/i) : null;
    var art = "", html = "";
    if (wBin) {
      var digits = wBin.replace(/^0b/, "").replace(/₂$/, "").split(""), n = digits.length, tw = 46, gap = 10, x0 = 400 - (n * tw + (n - 1) * gap) / 2;
      digits.forEach(function (dg, i) {
        var x = x0 + i * (tw + gap) + tw / 2, strip = "";
        for (var k = 0; k < 5; k++) strip += "<span>" + (rnd() < .5 ? "0" : "1") + "</span>";
        html += slot("op-pv" + (dg === "1" ? " on" : ""), x, 84, 1.2 + i * .1, "<span class='op-w'>" + Math.pow(2, n - 1 - i) + "</span>");
        html += slot("op-bit" + (dg === "1" ? " on" : ""), x, 134, .62 + i * .13, "<span class='op-w'><i>" + strip + "<span>" + dg + "</span></i></span>");
      });
      if (/₂$/.test(wBin)) html += slot("op-base2", x0 + n * (tw + gap) - 2, 158, 1.3, "<span class='op-w'>₂</span>");
      if (wPV) {
        art += "<path class='op-brace' pathLength='1' d='M" + n2(x0 + 2) + " 68 V61 H" + n2(x0 + n * tw + (n - 1) * gap - 2) + " V68'/>";
        html += slot("op-pvl", 400, 44, 1.45, "<span class='op-w'>" + tx(wPV) + "</span>");
      }
    }
    var free = [[178, 96], [622, 96], [168, 178], [632, 178], [198, 262], [602, 262], [400, 16], [400, 304]];
    W.rest().forEach(function (w, i) {
      var p = free[i], inner, k = "op-num op-burst";
      if (/^#[0-9a-f]{6}$/i.test(w)) { k += " op-swatch"; inner = "<i style='--sw:" + w + "'></i><b>" + tx(w) + "</b>"; }
      else if (/^chmod\b/i.test(w)) { k += " op-term"; inner = "<i>$</i><b>" + w.split("").map(function (c, j) { return "<span style='--j:" + j + "'>" + tx(c) + "</span>"; }).join("") + "</b><i class='op-cur'></i>"; }
      else if (/^0x[0-9a-f]+$/i.test(w)) inner = "<i>" + tx(w.slice(0, 2)) + "</i><b>" + tx(w.slice(2)) + "</b>";
      else if (/^bits?$/i.test(w)) { k += " op-onebit"; inner = "<i class='op-bt'><i>0</i><i>1</i></i><b>" + tx(w) + "</b>"; }
      else if (/^\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]+$/.test(w)) { k += " op-pow"; inner = "<b>" + tx(w) + "</b>"; }
      else inner = "<b>" + tx(w) + "</b>";
      html += slot(k + lk(w), p[0], p[1], .95 + i * .12, "<span class='op-w'>" + inner + "</span>", from(p[0], p[1], 400, 134));
    });
    var cy = wBin ? 246 : 160;
    html += slot("op-code op-c-big", 400, cy, 1.95, "<span class='op-w'>" + num(code) + "</span>") + ring(400, cy + 6);
    return { art: art, html: html, focus: [400, 134], zoom: 2.5, tc: 1.95, bg: "rain" };
  };

  /* ---- 4.2 bits and bytes: eight tiles roll into the bits of a byte (from the lecture's hex word, such as 0x41); one
     tile is a bit, four are a nibble, eight are a byte; the byte becomes its decimal value and its ASCII character,
     while the units, the speeds and the Unicode code point arrive around it; the number lands last */
  SC.byte = function (W, code) {
    var rnd = seeded(8191 + String(code).charCodeAt(2));
    var wBit = W.take(/^bits?$/i), wNib = W.take(/^nibbles?$/i), wByte = W.take(/^bytes?$/i), wHex = W.take(/^0x[0-9a-f]{2}$/i);
    var val = wHex ? parseInt(wHex.slice(2), 16) : 255, bits = ("00000000" + val.toString(2)).slice(-8);
    var tw = 44, gap = 8, x0 = 400 - (8 * tw + 7 * gap) / 2, cx = function (i) { return x0 + i * (tw + gap) + tw / 2; };
    var art = "", html = "";
    bits.split("").forEach(function (dg, i) {
      var strip = "";
      for (var k = 0; k < 5; k++) strip += "<span>" + (rnd() < .5 ? "0" : "1") + "</span>";
      html += slot("op-bit" + (dg === "1" ? " on" : ""), cx(i), 118, .55 + i * .07, "<span class='op-w'><i>" + strip + "<span>" + dg + "</span></i></span>");
    });
    /* one tile: a bit; the right four: a nibble; all eight: a byte */
    if (wBit) { art += lead(cx(0), 78, cx(0), 86, 1.2); html += slot("op-pvl", cx(0), 64, 1.25, "<span class='op-w'>" + tx(wBit) + "</span>"); }
    if (wNib) {
      art += "<path class='op-lead' pathLength='1' style='--d:1.45s' d='M" + n2(cx(4) - 22) + " 86 V78 H" + n2(cx(7) + 22) + " V86'/>";
      html += slot("op-pvl", n2((cx(4) + cx(7)) / 2), 64, 1.5, "<span class='op-w'>" + tx(wNib) + "</span>");
    }
    if (wByte) {
      art += "<path class='op-lead' pathLength='1' style='--d:1.7s' d='M" + n2(cx(0) - 22) + " 152 V160 H" + n2(cx(7) + 22) + " V152'/>";
      html += slot("op-pvl", 400, 174, 1.75, "<span class='op-w'>" + tx(wByte) + "</span>");
    }
    /* the byte as a number and, when it is a printable ASCII code, as a character */
    if (wHex) {
      var ch = val >= 33 && val <= 126 ? String.fromCharCode(val) : null;
      html += slot("op-num op-burst", ch ? 300 : 360, 212, 1.85, "<span class='op-w'><i>" + tx(wHex.slice(0, 2)) + "</i><b>" + tx(wHex.slice(2).toUpperCase()) + "</b></span>", from(ch ? 300 : 360, 212, 400, 118)) +
        slot("op-eqs", ch ? 352 : 412, 212, 1.95, "<span class='op-w'>=</span>") +
        slot("op-num op-burst", ch ? 400 : 455, 212, 2.0, "<span class='op-w'><b>" + val + "</b></span>", from(ch ? 400 : 455, 212, 400, 118));
      if (ch) html += slot("op-eqs", 448, 212, 2.1, "<span class='op-w'>=</span>") + slot("op-glyph", 500, 212, 2.15, "<span class='op-w'>" + tx(ch) + "</span>");
    }
    var free = [[262, 24], [538, 24], [206, 256], [592, 256], [400, 24], [168, 300], [632, 300], [120, 160]];
    W.rest().forEach(function (w, i) {
      var p = free[i], inner = "<b>" + tx(w) + "</b>", k = "op-num op-burst", m = /^U\+([0-9A-F]{4,5})$/i.exec(w);
      if (m) {
        var cp = parseInt(m[1], 16);
        if (cp > 31 && cp <= 0x10FFFF && !(cp >= 0xD800 && cp <= 0xDFFF)) { k += " op-cp"; inner = "<i dir='auto'>" + tx(String.fromCodePoint(cp)) + "</i><b>" + tx(w.toUpperCase()) + "</b>"; }
      } else if (/[MGK]bps$/i.test(w)) { k += " op-speed"; inner = "<i class='op-gauge'></i><b>" + tx(w) + "</b>"; }
      html += slot(k + lk(w), p[0], p[1], 1.0 + i * .12, "<span class='op-w'>" + inner + "</span>", from(p[0], p[1], 400, 118));
    });
    html += slot("op-code op-c-big op-c-low", 400, 284, 2.3, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 288);
    return { art: art, html: html, focus: [cx(0), 118], zoom: 2.5, tc: 2.3, bg: "rain" };
  };

  /* ---- 4.3 algorithms and flowcharting: a glowing decision diamond opens the stage; a terminator, an input
     parallelogram, a Yes process branch and a No iteration loop draw themselves out line by line around it,
     populated with the lecture's own terms; the lecture number lands last */
  SC.flowchart = function (W, code) {
    var wAlg = W.take(/^algorithm$/i);
    var wCond = W.take(/^condition$/i) || W.take(/decision|selection/i);
    var wIter = W.take(/^iteration$/i) || W.take(/loop|repeat/i);
    var wSeq = W.take(/^sequence$/i) || W.take(/process|step/i);
    var wVar = W.take(/^variable$/i) || W.take(/←/);
    var wPseudo = W.take(/^pseudocode$/i) || W.take(/if|repeat/i);
    var art =
      "<defs><radialGradient id='opg-fc'><stop offset='0' stop-color='#7dd3fc' stop-opacity='.34'/><stop offset='1' stop-color='#7dd3fc' stop-opacity='0'/></radialGradient></defs>" +
      "<ellipse class='op-spill' cx='400' cy='154' rx='260' ry='126' fill='url(#opg-fc)'/>" +
      /* Top terminator (Start) -> Input parallelogram -> Decision diamond */
      "<path class='op-fc-sh' pathLength='1' style='--d:.45s' d='" + rp(334, 24, 132, 30, 15) + "'/>" +
      "<path class='op-fc-ln' pathLength='1' style='--d:.68s' d='M400 54 V74'/>" +
      "<path class='op-fc-sh' pathLength='1' style='--d:.78s' d='M338 74 H474 L462 104 H326 Z'/>" +
      "<path class='op-fc-ln' pathLength='1' style='--d:.96s' d='M400 104 V120'/>" +
      /* Center decision diamond */
      "<path class='op-fc-sh op-fc-dia' pathLength='1' style='--d:.35s' d='M400 120 L468 156 L400 192 L332 156 Z'/>" +
      /* Yes branch (left) -> Process rectangle */
      "<path class='op-fc-ln op-fc-yes' pathLength='1' style='--d:1.12s' d='M332 156 H244 V186'/>" +
      "<path class='op-fc-sh op-fc-yes' pathLength='1' style='--d:1.28s' d='" + rp(184, 186, 120, 34, 6) + "'/>" +
      /* No branch (right) -> Loop arc back to Input parallelogram */
      "<path class='op-fc-ln op-fc-loop' pathLength='1' style='--d:1.22s' d='M468 156 H556 V89 H472'/>" +
      "<circle class='op-lead-dot' style='--d:1.52s' cx='472' cy='89' r='3.6'/>" +
      /* Down connector into Lecture 4.3 terminator */
      "<path class='op-fc-ln' pathLength='1' style='--d:1.68s' d='M400 192 V226'/>";

    var html = "";
    if (wAlg) html += slot("op-num op-fc-top op-burst", 400, 39, .54, "<span class='op-w'><b>" + tx(wAlg) + "</b></span>", from(400, 39, 400, 156));
    if (wCond) html += slot("op-pvl op-fc-lbl", 400, 156, .62, "<span class='op-w'>" + tx(wCond) + "</span>");
    if (wSeq) html += slot("op-num op-fc-chip op-fc-c-yes op-burst", 244, 203, 1.38, "<span class='op-w'><b>" + tx(wSeq) + "</b></span>", from(244, 203, 400, 156));
    if (wIter) html += slot("op-num op-fc-chip op-fc-c-loop op-burst", 556, 124, 1.46, "<span class='op-w'><i>↻</i><b>" + tx(wIter) + "</b></span>", from(556, 124, 400, 156));
    if (wVar) html += slot("op-num op-fc-top op-burst", 400, 89, .92, "<span class='op-w'><b>" + tx(wVar) + "</b></span>", from(400, 89, 400, 156));
    if (wPseudo) html += slot("op-num op-term op-burst", 564, 203, 1.56, "<span class='op-w'><i>IF</i><b>" + tx(wPseudo) + "</b></span>", from(564, 203, 400, 156));

    var free = [[218, 86], [582, 42], [218, 266], [582, 266], [234, 38], [160, 156], [640, 156]];
    W.rest().forEach(function (w, i) {
      var p = free[i];
      if (!p) return;
      html += slot("op-num op-burst" + lk(w), p[0], p[1], 1.05 + i * .12, "<span class='op-w'><b>" + tx(w) + "</b></span>", from(p[0], p[1], 400, 156));
    });
    html += slot("op-code op-c-big op-c-low", 400, 268, 2.05, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 272);
    return { art: art, html: html, focus: [400, 156], zoom: 2.5, tc: 2.05, bg: "rain" };
  };

  /* ---- 5.1 conversions & base arithmetic: three glowing base pillars (2 · 8 · 16) linked by carry/borrow arcs
     around a live columnar calculation grid; the lecture's own words settle around the grid and 5.1 arrives last */
  SC.arith = function (W, code) {
    var wCarry = W.take(/^carry$/i) || W.take(/add/i);
    var wBorrow = W.take(/^borrow$/i) || W.take(/subtract/i);
    var wOct = W.take(/^octal$/i) || W.take(/8/);
    var wHex = W.take(/^hexadecimal$/i) || W.take(/^hex$/i);
    var wBin = W.take(/^binary$/i);
    var wCheck = W.take(/check|decimal/i);
    var art =
      "<defs><radialGradient id='opg-ar'><stop offset='0' stop-color='#fde68a' stop-opacity='.28'/><stop offset='1' stop-color='#fde68a' stop-opacity='0'/></radialGradient></defs>" +
      "<ellipse class='op-spill' cx='400' cy='136' rx='260' ry='120' fill='url(#opg-ar)'/>" +
      /* Center columnar arithmetic card */
      "<path class='op-ar-card' pathLength='1' style='--d:.35s' d='" + rp(296, 56, 208, 134, 14) + "'/>" +
      /* Carry / borrow jump arcs across the top of the card */
      "<path class='op-ar-arc' pathLength='1' style='--d:.78s' d='M456 88 Q430 56 404 88'/>" +
      "<path class='op-ar-arc' pathLength='1' style='--d:.95s' d='M404 88 Q378 56 352 88'/>" +
      "<circle class='op-ar-dot' style='--d:.95s' cx='404' cy='88' r='3.5'/>" +
      "<circle class='op-ar-dot' style='--d:1.12s' cx='352' cy='88' r='3.5'/>" +
      /* Divider rule inside the calculation card */
      "<path class='op-ar-bar' pathLength='1' style='--d:.62s' d='M324 148 H476'/>" +
      /* Base bridge tracks left (base 8) and right (base 16) */
      "<path class='op-ar-ln' pathLength='1' style='--d:.84s' d='M296 122 H218'/>" +
      "<path class='op-ar-ln' pathLength='1' style='--d:.84s' d='M504 122 H582'/>" +
      "<path class='op-ar-pill' pathLength='1' style='--d:1.0s' d='" + rp(142, 102, 76, 40, 10) + "'/>" +
      "<path class='op-ar-pill' pathLength='1' style='--d:1.0s' d='" + rp(582, 102, 76, 40, 10) + "'/>" +
      /* Calculation glyphs inside SVG */
      "<g class='op-ar-txt'>" +
        "<text x='352' y='114'>1</text><text x='384' y='114'>0</text><text x='416' y='114'>1</text><text x='448' y='114'>1</text>" +
        "<text class='op-ar-op' x='326' y='138'>+</text><text x='352' y='138'>0</text><text x='384' y='138'>1</text><text x='416' y='138'>1</text><text x='448' y='138'>1</text>" +
        "<text class='op-ar-res' x='336' y='174'>1</text><text class='op-ar-res' x='364' y='174'>0</text><text class='op-ar-res' x='392' y='174'>0</text><text class='op-ar-res' x='420' y='174'>1</text><text class='op-ar-res' x='448' y='174'>0</text>" +
        "<text class='op-ar-base' x='180' y='127'>BASE 8</text><text class='op-ar-base' x='620' y='127'>BASE 16</text>" +
      "</g>";

    var html = "";
    if (wBin) html += slot("op-num op-burst", 400, 32, .56, "<span class='op-w'><i>2</i><b>" + tx(wBin) + "</b></span>", from(400, 32, 400, 132));
    if (wOct) html += slot("op-num op-burst", 180, 68, .92, "<span class='op-w'><i>3 bits</i><b>" + tx(wOct) + "</b></span>", from(180, 68, 400, 132));
    if (wHex) html += slot("op-num op-burst", 620, 68, .98, "<span class='op-w'><i>4 bits</i><b>" + tx(wHex) + "</b></span>", from(620, 68, 400, 132));
    if (wCarry) html += slot("op-num op-ar-carry op-burst", 224, 206, 1.18, "<span class='op-w'><i>+1</i><b>" + tx(wCarry) + "</b></span>", from(224, 206, 400, 132));
    if (wBorrow) html += slot("op-num op-ar-borrow op-burst", 576, 206, 1.28, "<span class='op-w'><i>−base</i><b>" + tx(wBorrow) + "</b></span>", from(576, 206, 400, 132));
    if (wCheck) html += slot("op-num op-burst", 400, 214, 1.44, "<span class='op-w'><i>✓</i><b>" + tx(wCheck) + "</b></span>", from(400, 214, 400, 132));

    var free = [[206, 266], [594, 266], [238, 34], [562, 34]];
    W.rest().forEach(function (w, i) {
      var p = free[i];
      if (!p) return;
      html += slot("op-num op-burst" + lk(w), p[0], p[1], 1.32 + i * .12, "<span class='op-w'><b>" + tx(w) + "</b></span>", from(p[0], p[1], 400, 132));
    });
    html += slot("op-code op-c-big op-c-low", 400, 272, 2.0, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 276);
    return { art: art, html: html, focus: [400, 132], zoom: 2.4, tc: 2.0, bg: "rain" };
  };

  /* ---- 5.2 worked flowcharts, pseudocode & trace tables: three synced cards — flowchart shapes on the left,
     pseudocode lines in the center, and a glowing trace table on the right — linked by live arrows */
  SC.trace = function (W, code) {
    var wSeq = W.take(/^sequence$/i);
    var wSel = W.take(/^selection$/i);
    var wIter = W.take(/^iteration$/i) || W.take(/loop|while/i);
    var wTrace = W.take(/^trace/i);
    var wCount = W.take(/^counter$/i) || W.take(/total/i);
    var wBound = W.take(/^boundary$/i) || W.take(/initial/i);
    var art =
      "<defs><radialGradient id='opg-tr'><stop offset='0' stop-color='#6ee7b7' stop-opacity='.28'/><stop offset='1' stop-color='#6ee7b7' stop-opacity='0'/></radialGradient></defs>" +
      "<ellipse class='op-spill' cx='400' cy='136' rx='260' ry='124' fill='url(#opg-tr)'/>" +
      /* Left: miniature flowchart */
      "<path class='op-tr-box' pathLength='1' style='--d:.35s' d='" + rp(174, 62, 114, 136, 12) + "'/>" +
      "<path class='op-tr-sh' pathLength='1' style='--d:.52s' d='" + rp(204, 74, 54, 18, 9) + "'/>" +
      "<path class='op-tr-sh' pathLength='1' style='--d:.65s' d='M231 102 L262 122 L231 142 L200 122 Z'/>" +
      "<path class='op-tr-sh' pathLength='1' style='--d:.78s' d='" + rp(198, 154, 66, 22, 4) + "'/>" +
      "<path class='op-tr-ln' pathLength='1' style='--d:.85s' d='M231 92 V102 M231 142 V154'/>" +
      /* Center: pseudocode panel */
      "<path class='op-tr-box op-tr-mid' pathLength='1' style='--d:.42s' d='" + rp(326, 56, 148, 148, 12) + "'/>" +
      /* Right: trace table panel */
      "<path class='op-tr-box' pathLength='1' style='--d:.5s' d='" + rp(512, 62, 114, 136, 12) + "'/>" +
      "<path class='op-tr-ln' pathLength='1' style='--d:.88s' d='M512 96 H626 M512 128 H626 M512 160 H626 M569 62 V198'/>" +
      /* Connecting sync arrows */
      "<path class='op-tr-sync' pathLength='1' style='--d:.95s' d='M288 130 H326 M474 130 H512'/>" +
      "<g class='op-tr-txt'>" +
        "<text class='op-tr-kw' x='344' y='88'>WHILE I &lt; n</text>" +
        "<text x='352' y='114'>PRINT I</text>" +
        "<text x='352' y='138'>S = S + I</text>" +
        "<text x='352' y='162'>W = W + 1</text>" +
        "<text class='op-tr-kw' x='344' y='186'>END WHILE</text>" +
        "<text class='op-tr-th' x='540' y='85'>I</text><text class='op-tr-th' x='597' y='85'>S</text>" +
        "<text class='op-tr-td' x='540' y='118'>1</text><text class='op-tr-td' x='597' y='118'>1</text>" +
        "<text class='op-tr-td' x='540' y='150'>3</text><text class='op-tr-td' x='597' y='150'>4</text>" +
        "<text class='op-tr-ok' x='540' y='184'>9</text><text class='op-tr-ok' x='597' y='184'>25</text>" +
      "</g>";

    var html = "";
    if (wSeq) html += slot("op-num op-burst", 230, 32, .68, "<span class='op-w'><i>1–3</i><b>" + tx(wSeq) + "</b></span>", from(230, 32, 400, 132));
    if (wSel) html += slot("op-num op-burst", 400, 30, .8, "<span class='op-w'><i>IF</i><b>" + tx(wSel) + "</b></span>", from(400, 30, 400, 132));
    if (wIter) html += slot("op-num op-burst", 570, 32, .92, "<span class='op-w'><i>↻</i><b>" + tx(wIter) + "</b></span>", from(570, 32, 400, 132));
    if (wTrace) html += slot("op-num op-burst", 224, 224, 1.15, "<span class='op-w'><i>✓</i><b>" + tx(wTrace) + "</b></span>", from(224, 224, 400, 132));
    if (wCount) html += slot("op-num op-burst", 576, 224, 1.25, "<span class='op-w'><i>+1</i><b>" + tx(wCount) + "</b></span>", from(576, 224, 400, 132));
    if (wBound) html += slot("op-num op-burst", 224, 274, 1.38, "<span class='op-w'><b>" + tx(wBound) + "</b></span>", from(224, 274, 400, 132));

    var free = [[576, 274], [400, 220], [160, 130], [640, 130]];
    W.rest().forEach(function (w, i) {
      var p = free[i];
      if (!p) return;
      html += slot("op-num op-burst" + lk(w), p[0], p[1], 1.45 + i * .12, "<span class='op-w'><b>" + tx(w) + "</b></span>", from(p[0], p[1], 400, 132));
    });
    html += slot("op-code op-c-big op-c-low", 400, 272, 2.0, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 276);
    return { art: art, html: html, focus: [400, 132], zoom: 2.35, tc: 2.0, bg: "rain" };
  };

  /* ---- 6.1 security terms: a shield with the CIA triangle inside guards the asset (a database); the threat's
     packets fly at the shield and bounce off, a crack (the vulnerability) is patched, and 6.1 arrives last */
  SC.shield = function (W, code) {
    var wCia = W.take(/^cia$/i), wAsset = W.take(/^asset/i), wThreat = W.take(/^threat/i), wVuln = W.take(/vulnerab/i);
    var wRisk = W.take(/^risk/i), wWall = W.take(/firewall/i), wBreach = W.take(/breach/i), wMfa = W.take(/^mfa$/i);
    var art =
      "<defs><radialGradient id='opg-sx'><stop offset='0' stop-color='#ffb703' stop-opacity='.26'/><stop offset='1' stop-color='#34e39b' stop-opacity='0'/></radialGradient></defs>" +
      "<ellipse class='op-spill' cx='400' cy='140' rx='250' ry='120' fill='url(#opg-sx)'/>" +
      "<path class='op-sx-shd' pathLength='1' style='--d:.3s' d='M400 52 L470 78 V140 Q470 196 400 228 Q330 196 330 140 V78 Z'/>" +
      "<path class='op-sx-tri' pathLength='1' style='--d:.62s' d='M400 96 L440 168 H360 Z'/>" +
      "<path class='op-sx-ln' pathLength='1' style='--d:.8s' d='M470 140 H532'/>" +
      "<path class='op-sx-db' pathLength='1' style='--d:.9s' d='M534 120 V164 Q562 176 590 164 V120 M534 142 Q562 154 590 142'/>" +
      "<ellipse class='op-sx-db op-sx-top' cx='562' cy='120' rx='28' ry='9' pathLength='1' style='--d:.9s'/>" +
      "<path class='op-sx-crack' pathLength='1' style='--d:1s' d='M338 160 L348 170 L340 178 L350 188'/>" +
      "<path class='op-sx-patch' pathLength='1' style='--d:1.7s' d='M334 158 L356 192'/>" +
      "<g class='op-sx-hits'><circle cx='300' cy='112' r='5'/><circle cx='300' cy='140' r='5'/><circle cx='300' cy='168' r='5'/></g>";
    var html = "";
    if (wCia) html += slot("op-num op-sx-cia op-burst", 400, 150, .7, "<span class='op-w'><b>" + tx(wCia) + "</b></span>", from(400, 150, 400, 140));
    if (wWall) html += slot("op-num op-burst", 400, 28, .9, "<span class='op-w'><i>▦</i><b>" + tx(wWall) + "</b></span>", from(400, 28, 400, 140));
    if (wThreat) html += slot("op-num op-sx-bad op-burst", 206, 76, .98, "<span class='op-w'><i>!</i><b>" + tx(wThreat) + "</b></span>", from(206, 76, 400, 140));
    if (wAsset) html += slot("op-num op-sx-good op-burst", 594, 76, 1.06, "<span class='op-w'><i>◆</i><b>" + tx(wAsset) + "</b></span>", from(594, 76, 400, 140));
    if (wVuln) html += slot("op-num op-sx-bad op-burst" + lk(wVuln), 230, 214, 1.14, "<span class='op-w'><b>" + tx(wVuln) + "</b></span>", from(230, 214, 400, 140));
    if (wRisk) html += slot("op-num op-burst", 590, 214, 1.22, "<span class='op-w'><i>▲</i><b>" + tx(wRisk) + "</b></span>", from(590, 214, 400, 140));
    if (wBreach) html += slot("op-num op-sx-bad op-burst", 206, 142, 1.3, "<span class='op-w'><b>" + tx(wBreach) + "</b></span>", from(206, 142, 400, 140));
    if (wMfa) html += slot("op-num op-sx-good op-burst", 594, 266, 1.38, "<span class='op-w'><i>✓✓</i><b>" + tx(wMfa) + "</b></span>", from(594, 266, 400, 140));
    var free = [[206, 266], [636, 142], [164, 30], [636, 30]];
    W.rest().forEach(function (w, i) {
      var p = free[i]; if (!p) return;
      html += slot("op-num op-burst" + lk(w), p[0], p[1], 1.46 + i * .1, "<span class='op-w'><b>" + tx(w) + "</b></span>", from(p[0], p[1], 400, 140));
    });
    html += slot("op-code op-c-big op-c-low", 400, 272, 2.0, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 276);
    return { art: art, html: html, focus: [400, 140], zoom: 2.4, tc: 2.0 };
  };

  /* ---- 6.2 phishing and attacks: an email hangs on a hook with red flags on it; a padlock turns words into
     ciphertext beside it, a bug crawls on the other side, and 6.2 arrives last */
  SC.phish = function (W, code) {
    var wPhish = W.take(/phish/i), wFlags = W.take(/flag/i), wMal = W.take(/malware/i), wEnc = W.take(/encrypt/i);
    var wCipher = W.take(/cipher/i), wMfa = W.take(/^mfa$/i), wDdos = W.take(/dos/i), wZero = W.take(/zero/i);
    var art =
      "<defs><radialGradient id='opg-ph'><stop offset='0' stop-color='#ffb703' stop-opacity='.24'/><stop offset='1' stop-color='#34e39b' stop-opacity='0'/></radialGradient></defs>" +
      "<ellipse class='op-spill' cx='400' cy='140' rx='250' ry='120' fill='url(#opg-ph)'/>" +
      "<path class='op-sx-line' pathLength='1' style='--d:.25s' d='M400 0 V62'/>" +
      "<path class='op-sx-hook' pathLength='1' style='--d:.5s' d='M400 62 V80 Q400 92 412 92 Q424 92 424 80'/>" +
      "<g class='op-sx-mail'><path class='op-sx-env' pathLength='1' style='--d:.62s' d='" + rp(336, 100, 128, 86, 10) + "'/>" +
        "<path class='op-sx-env' pathLength='1' style='--d:.82s' d='M340 106 L400 148 L460 106'/></g>" +
      "<path class='op-sx-flag' pathLength='1' style='--d:1s' d='M346 98 V74 L366 81 L346 88'/>" +
      "<path class='op-sx-flag' pathLength='1' style='--d:1.1s' d='M454 98 V74 L474 81 L454 88'/>" +
      "<path class='op-sx-lock' pathLength='1' style='--d:.9s' d='" + rp(578, 128, 46, 38, 7) + " M588 128 V118 Q601 102 614 118 V128'/>" +
      "<g class='op-sx-bug'><ellipse cx='202' cy='142' rx='18' ry='24'/><path d='M184 130 L170 122 M184 144 H166 M184 158 L170 166 M220 130 L234 122 M220 144 H238 M220 158 L234 166 M196 118 L190 106 M208 118 L214 106'/></g>" +
      "<g class='op-sx-hits'><circle cx='640' cy='120' r='4'/><circle cx='652' cy='146' r='4'/><circle cx='640' cy='172' r='4'/></g>";
    var html = "";
    if (wPhish) html += slot("op-num op-sx-bad op-burst", 268, 44, .7, "<span class='op-w'><b>" + tx(wPhish) + "</b></span>", from(268, 44, 400, 140));
    if (wFlags) html += slot("op-num op-sx-bad op-burst", 532, 44, .82, "<span class='op-w'><i>⚑</i><b>" + tx(wFlags) + "</b></span>", from(532, 44, 400, 140));
    if (wMal) html += slot("op-num op-sx-bad op-burst", 202, 208, .96, "<span class='op-w'><b>" + tx(wMal) + "</b></span>", from(202, 208, 400, 140));
    if (wCipher) html += slot("op-num op-burst", 601, 80, 1.06, "<span class='op-w'><b>" + tx(wCipher) + "</b></span>", from(601, 80, 400, 140));
    if (wEnc) html += slot("op-num op-sx-good op-burst" + lk(wEnc), 601, 208, 1.16, "<span class='op-w'><b>" + tx(wEnc) + "</b></span>", from(601, 208, 400, 140));
    if (wZero) html += slot("op-num op-burst", 400, 214, 1.26, "<span class='op-w'><i>0</i><b>" + tx(wZero) + "</b></span>", from(400, 214, 400, 140));
    if (wMfa) html += slot("op-num op-sx-good op-burst", 214, 268, 1.36, "<span class='op-w'><i>✓✓</i><b>" + tx(wMfa) + "</b></span>", from(214, 268, 400, 140));
    if (wDdos) html += slot("op-num op-sx-bad op-burst", 586, 268, 1.44, "<span class='op-w'><b>" + tx(wDdos) + "</b></span>", from(586, 268, 400, 140));
    var free = [[176, 44], [624, 44], [150, 140], [650, 214]];
    W.rest().forEach(function (w, i) {
      var p = free[i]; if (!p) return;
      html += slot("op-num op-burst" + lk(w), p[0], p[1], 1.5 + i * .1, "<span class='op-w'><b>" + tx(w) + "</b></span>", from(p[0], p[1], 400, 140));
    });
    html += slot("op-code op-c-big op-c-low", 400, 272, 2.0, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 276);
    return { art: art, html: html, focus: [400, 140], zoom: 2.4, tc: 2.0 };
  };

  /* ---- 6.3 incident response: a warning in the middle of a ring of six steps; the ring fills step by step as the
     steps arrive around it (clockwise from the top), and 6.3 arrives last */
  SC.respond = function (W, code) {
    var wInc = W.take(/incident/i), wNotice = W.take(/^notice/i), wContain = W.take(/^contain/i), wReport = W.take(/^report/i);
    var wRecover = W.take(/^recover/i), wTime = W.take(/timeline/i), wMust = W.take(/^must$/i), wShould = W.take(/^should$/i);
    var R = 84, cx = 400, cy = 136, dots = "";
    for (var k = 0; k < 6; k++) {
      var a = (-90 + k * 60) * Math.PI / 180;
      dots += "<circle class='op-sx-step' style='--k:" + k + "' cx='" + n2(cx + R * Math.cos(a)) + "' cy='" + n2(cy + R * Math.sin(a)) + "' r='7'/>";
    }
    var art =
      "<defs><radialGradient id='opg-rs'><stop offset='0' stop-color='#ffb703' stop-opacity='.24'/><stop offset='1' stop-color='#34e39b' stop-opacity='0'/></radialGradient></defs>" +
      "<ellipse class='op-spill' cx='400' cy='136' rx='250' ry='120' fill='url(#opg-rs)'/>" +
      "<path class='op-sx-ring' pathLength='1' style='--d:.3s' d='" + cp(cx, cy, R) + "'/>" +
      "<path class='op-sx-prog' pathLength='1' style='--d:.9s' d='M" + cx + " " + (cy - R) + " A" + R + " " + R + " 0 1 1 " + n2(cx - .01) + " " + (cy - R) + "'/>" +
      "<path class='op-sx-warn' pathLength='1' style='--d:.55s' d='M400 96 L428 146 H372 Z M400 112 V128 M400 136 V138'/>" +
      "<g class='op-sx-steps'>" + dots + "</g>";
    var html = "";
    if (wInc) html += slot("op-num op-sx-bad op-burst", 400, 172, .7, "<span class='op-w'><b>" + tx(wInc) + "</b></span>", from(400, 172, 400, 136));
    if (wNotice) html += slot("op-num op-burst", 400, 30, .95, "<span class='op-w'><i>1</i><b>" + tx(wNotice) + "</b></span>", from(400, 30, 400, 136));
    if (wContain) html += slot("op-num op-burst", 566, 88, 1.08, "<span class='op-w'><i>2</i><b>" + tx(wContain) + "</b></span>", from(566, 88, 400, 136));
    if (wReport) html += slot("op-num op-burst", 566, 186, 1.2, "<span class='op-w'><i>3</i><b>" + tx(wReport) + "</b></span>", from(566, 186, 400, 136));
    if (wRecover) html += slot("op-num op-sx-good op-burst", 234, 186, 1.32, "<span class='op-w'><i>5</i><b>" + tx(wRecover) + "</b></span>", from(234, 186, 400, 136));
    if (wTime) html += slot("op-num op-burst", 196, 30, 1.42, "<span class='op-w'><i>◷</i><b>" + tx(wTime) + "</b></span>", from(196, 30, 400, 136));
    if (wMust) html += slot("op-num op-burst", 210, 266, 1.52, "<span class='op-w'><b>" + tx(wMust) + "</b></span>", from(210, 266, 400, 136));
    if (wShould) html += slot("op-num op-burst", 590, 266, 1.6, "<span class='op-w'><b>" + tx(wShould) + "</b></span>", from(590, 266, 400, 136));
    var free = [[604, 30], [234, 88], [150, 136], [650, 136]];
    W.rest().forEach(function (w, i) {
      var p = free[i]; if (!p) return;
      html += slot("op-num op-burst" + lk(w), p[0], p[1], 1.66 + i * .1, "<span class='op-w'><b>" + tx(w) + "</b></span>", from(p[0], p[1], 400, 136));
    });
    html += slot("op-code op-c-big op-c-low", 400, 272, 2.05, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 276);
    return { art: art, html: html, focus: [400, 136], zoom: 2.4, tc: 2.05 };
  };

  /* ---- 7.1 a neural network: labelled data goes in on the left, light runs through the layers, the model glows in
     the middle, and a prediction comes out on the right */
  SC.neurons = function (W, code) {
    var wAI = W.take(/^ai$/i), wData = W.take(/data/i), wLabel = W.take(/label/i), wTrain = W.take(/train/i), wModel = W.take(/model/i), wPred = W.take(/predict/i), wPrompt = W.take(/prompt/i), wToken = W.take(/token/i);
    var cols = [[254, [76, 136, 196]], [328, [52, 108, 164, 220]], [472, [52, 108, 164, 220]], [548, [136]]], links = "", dots = "", k = 0;
    cols.forEach(function (c, i) {
      c[1].forEach(function (y, j) {
        if (i < 3) cols[i + 1][1].forEach(function (y2, m) { links += "<path class='op-dr" + ((j + m) % 3 === 0 ? " hot" : "") + "' pathLength='1' style='--d:" + n2(.45 + i * .32 + m * .03) + "s' d='M" + c[0] + " " + y + " L" + cols[i + 1][0] + " " + y2 + "'/>"; });
        dots += "<circle class='op-nn' style='--d:" + n2(.4 + i * .32) + "s;--k:" + (k++) + "' cx='" + c[0] + "' cy='" + y + "' r='" + (i === 3 ? 12 : 9) + "'/>";
      });
    });
    var art = "<defs><radialGradient id='opg-nn'><stop offset='0' stop-color='#c8ff4d' stop-opacity='.3'/><stop offset='1' stop-color='#c8ff4d' stop-opacity='0'/></radialGradient></defs><ellipse class='op-spill' cx='400' cy='136' rx='210' ry='120' fill='url(#opg-nn)'/><g class='op-nnet'>" + links + dots + "</g>";
    var html = "", P0 = [400, 136];
    function w(word, x, y, d, cls, i) { if (word) html += slot("op-num op-burst " + (cls || "") + lk(word), x, y, d, "<span class='op-w'>" + (i ? "<i>" + i + "</i>" : "") + "<b>" + tx(word) + "</b></span>", from(x, y, P0[0], P0[1])); }
    w(wData, 174, 76, .7, "", oi("db")); w(wLabel, 182, 196, .82, "", oi("tag")); w(wPrompt, 188, 136, .94);
    w(wTrain, 400, 86, 1.1); w(wModel, 400, 142, 1.25, "op-hero7"); w(wPred, 630, 136, 1.55, "op-lit");
    w(wAI, 400, 28, 1.35, "op-lit"); w(wToken, 620, 206, 1.7);
    var free = [[620, 66], [160, 28], [640, 28]];
    W.rest().forEach(function (x, i) { if (free[i]) w(x, free[i][0], free[i][1], 1.8 + i * .08); });
    html += slot("op-code op-c-big op-c-low", 400, 274, 2.1, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 278);
    return { art: art, html: html, focus: [400, 136], zoom: 2.6, tc: 2.1 };
  };

  /* ---- 7.2 a machine that sees: an eye opens and scans, and every word it finds is caught in a detection box */
  SC.vision = function (W, code) {
    var P1 = [[206, 58], [172, 130], [206, 202], [596, 58], [630, 130], [594, 202]], ray = "", html = "", i = 0, spokes = "";
    var wEdge = W.take(/edge/i), wChat = W.take(/chat/i);
    for (var a = 0; a < 24; a++) { var t = a / 24 * Math.PI * 2; spokes += "<path d='M" + n2(400 + 25 * Math.cos(t)) + " " + n2(126 + 25 * Math.sin(t)) + " L" + n2(400 + 41 * Math.cos(t)) + " " + n2(126 + 41 * Math.sin(t)) + "'/>"; }
    P1.forEach(function (p, k) { var s = p[0] < 400 ? -1 : 1; ray += "<path class='op-ray' pathLength='1' style='--d:" + n2(.95 + k * .1) + "s' d='M" + (400 + s * 58) + " " + n2(126 + (p[1] - 126) * .3) + " L" + (p[0] - s * 62) + " " + p[1] + "'/>"; });
    var art = "<defs><radialGradient id='opg-eye'><stop offset='0' stop-color='#f0abfc'/><stop offset='.55' stop-color='#c026d3'/><stop offset='1' stop-color='#4a0d57'/></radialGradient><clipPath id='opg-lid'><path d='M296 126 Q400 22 504 126 Q400 230 296 126 Z'/></clipPath></defs>" + ray +
      "<g class='op-eye'><path class='lid' d='M296 126 Q400 22 504 126 Q400 230 296 126 Z'/><g clip-path='url(#opg-lid)'><circle cx='400' cy='126' r='46' fill='url(#opg-eye)'/><g class='spk'>" + spokes + "</g><circle cx='400' cy='126' r='20' fill='#16041b'/><circle cx='408' cy='117' r='6' fill='#fff'/><rect class='op-scan' x='290' y='124' width='220' height='4'/></g></g>" +
      "<path class='op-dr op-frame' pathLength='1' style='--d:.55s' d='M286 46 V26 H306 M494 26 H514 V46 M514 206 V226 H494 M306 226 H286 V206'/>";
    function w(word, p, d, cls) { html += slot("op-num op-det op-burst " + (cls || "") + lk(word), p[0], p[1], d, "<span class='op-w'><b>" + tx(word) + "</b></span>", from(p[0], p[1], 400, 126)); }
    W.rest().forEach(function (x) { if (P1[i]) w(x, P1[i], 1.05 + i * .11); i++; });
    if (wChat) w(wChat, [186, 270], 1.72); if (wEdge) w(wEdge, [612, 270], 1.8, "op-odd");
    html += slot("op-code op-c-big op-c-low", 400, 274, 2.1, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 278);
    return { art: art, html: html, focus: [400, 126], zoom: 3, tc: 2.1 };
  };

  /* ---- 7.3 a pair of scales: benefits on one side, limitations and risks on the other; it swings, then balances */
  SC.scales = function (W, code) {
    var wB = W.take(/benefit/i), wL = W.take(/limit/i), wR = W.take(/^risk/i), html = "";
    var pan = function (x, c) { return "<g class='op-pan " + c + "'><path class='cord' d='M" + x + " 78 L" + (x - 66) + " 164 M" + x + " 78 L" + (x + 66) + " 164'/><path class='dish' d='M" + (x - 82) + " 164 H" + (x + 82) + " Q" + (x + 62) + " 196 " + x + " 196 Q" + (x - 62) + " 196 " + (x - 82) + " 164 Z'/></g>"; };
    var art = "<defs><linearGradient id='opg-brass' x1='0' x2='1'><stop offset='0' stop-color='#f5d0fe'/><stop offset='1' stop-color='#c026d3'/></linearGradient></defs><g class='op-sca'><path class='post' d='M392 78 H408 V214 H392 Z M352 214 H448 L456 226 H344 Z'/>" + pan(248, "l") + pan(552, "r") +
      "<g class='beam'><path d='M240 78 Q400 58 560 78 Q400 72 240 78 Z'/><circle cx='248' cy='78' r='6'/><circle cx='552' cy='78' r='6'/></g><circle class='knob' cx='400' cy='68' r='13'/></g>";
    function w(word, x, y, d, cls, fx, fy) { if (word) html += slot("op-num op-burst " + (cls || "") + lk(word), x, y, d, "<span class='op-w'><b>" + tx(word) + "</b></span>", from(x, y, fx === undefined ? 400 : fx, fy === undefined ? 68 : fy)); }
    w(wB, 248, 148, .85, "op-hero7", 248, 10); w(wR, 552, 112, 1.2, "op-odd", 552, 0); w(wL, 552, 148, 1.02, "op-odd", 552, 0);
    var free = [[176, 36], [624, 36], [400, 28], [196, 250], [604, 250], [248, 112]];
    W.rest().forEach(function (x, i) { if (free[i]) w(x, free[i][0], free[i][1], 1.4 + i * .1, i > 1 ? "op-lit" : ""); });
    html += slot("op-code op-c-big op-c-low", 400, 276, 2.1, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 280);
    return { art: art, html: html, focus: [400, 68], zoom: 2.4, tc: 2.1 };
  };

  /* ---- 9.1 how the eyes read: a page of text, the look falls on it in the shape of an F, line by line */
  SC.gaze = function (W, code) {
    var y, lines = "", hot = "", look = [[272, 52], [330, 52], [392, 52], [456, 52], [272, 92], [332, 92], [400, 92], [272, 128], [272, 160], [272, 192]];
    for (y = 0; y < 9; y++) lines += "<path d='M268 " + (52 + y * 20) + " H" + (y % 4 === 3 ? 440 : 520 - (y * 37) % 30) + "'/>";
    [[52, 246], [92, 176], [132, 74], [152, 52], [172, 44], [192, 38]].forEach(function (h, i) { hot += "<rect class='op-hl' style='--d:" + n2(.7 + i * .16) + "s' x='262' y='" + (h[0] - 9) + "' width='" + h[1] + "' height='18' rx='3'/>"; });
    var art = "<g class='op-pg'><rect class='sh' x='250' y='22' width='300' height='204' rx='6'/><rect class='pp' x='244' y='16' width='300' height='204' rx='6'/>" + hot + "<g class='ln'>" + lines + "</g></g>" +
      "<g class='op-look'>" + look.map(function (p, i) { return "<circle style='--d:" + n2(.75 + i * .11) + "s' cx='" + p[0] + "' cy='" + p[1] + "' r='" + (i % 4 ? 7 : 10) + "'/>"; }).join("") + "<path class='op-dr' pathLength='1' style='--d:.75s' d='M" + look.map(function (p) { return p.join(" "); }).join(" L") + "'/></g>" +
      "<g class='op-lens'><circle cx='478' cy='160' r='34'/><path d='M503 184 L530 212'/></g>";
    var html = "", at0 = { p: [170, 46], a: [170, 100], b: [634, 46], c: [634, 100], d: [156, 154], e: [644, 154], f: [170, 208], g: [634, 208] };
    function w(word, k, d, cls) { if (word) { var p = at0[k]; html += slot("op-num op-burst " + (cls || "") + lk(word), p[0], p[1], d, "<span class='op-w'><b>" + tx(word) + "</b></span>", from(p[0], p[1], 400, 110)); } }
    w(W.take(/predict/i), "p", .95); w(W.take(/skim/i), "a", 1.05, "op-mark"); w(W.take(/scan/i), "b", 1.15, "op-mark"); w(W.take(/close/i), "c", 1.25);
    w(W.take(/pattern/i), "g", 1.55, "op-mark"); W.rest().forEach(function (x, i) { w(x, ["d", "e", "f"][i] || "", 1.35 + i * .1); });
    html += slot("op-code op-c-big op-c-low", 400, 272, 2.05, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 276);
    return { art: art, html: html, focus: [272, 52], zoom: 3, tc: 2.05 };
  };

  /* ---- 9.2 a documentation page opens like a browser window: breadcrumb, notes and warnings on it, books, a README
     and a pile of questions around it */
  SC.docs = function (W, code) {
    var wB = W.take(/breadcrumb/i), wN = W.take(/^note/i), wW = W.take(/^warning/i), html = "";
    var art = "<g class='op-dw'><rect class='sh' x='246' y='22' width='320' height='206' rx='12'/><rect class='pp' x='240' y='14' width='320' height='206' rx='12'/><path class='bar' d='M240 26 Q240 14 252 14 H548 Q560 14 560 26 V40 H240 Z'/><circle cx='256' cy='27' r='4.5' class='r'/><circle cx='270' cy='27' r='4.5' class='y'/><circle cx='284' cy='27' r='4.5' class='g'/><rect class='url' x='300' y='20' width='246' height='14' rx='7'/>" +
      "<path class='side' d='M240 40 H304 V220 H252 Q240 220 240 208 Z'/><g class='ln'><path d='M252 62 H290 M252 78 H282 M252 94 H292 M252 110 H278 M252 126 H288'/><path class='op-dr' pathLength='1' style='--d:.9s' d='M322 88 H500 M322 100 H530 M322 112 H470'/></g><rect class='cur' x='246' y='87' width='52' height='14' rx='4'/></g>";
    function w(word, x, y, d, cls, ic) { if (word) html += slot("op-num op-burst " + (cls || "") + lk(word), x, y, d, "<span class='op-w'>" + (ic ? "<i>" + oi(ic) + "</i>" : "") + "<b>" + tx(word) + "</b></span>", from(x, y, 400, 110)); }
    w(wB, 416, 62, .85, "op-crumb"); w(wN, 380, 144, 1, "op-cl-note", "info"); w(wW, 422, 188, 1.12, "op-cl-warn", "warn");
    w(W.take(/manual/i), 160, 52, 1.22, "op-book", "book"); w(W.take(/readme/i), 160, 122, 1.32, "", "doc"); w(W.take(/^faq/i), 164, 192, 1.42, "op-mark", "question");
    w(W.take(/reference/i), 640, 82, 1.52, "", "search"); w(W.take(/release/i), 640, 160, 1.62, "", "bolt");
    var free = [[640, 30], [640, 220]]; W.rest().forEach(function (x, i) { if (free[i]) w(x, free[i][0], free[i][1], 1.7 + i * .1); });
    html += slot("op-code op-c-big op-c-low", 400, 272, 2.05, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 276);
    return { art: art, html: html, focus: [400, 110], zoom: 2.6, tc: 2.05 };
  };

  /* ---- 9.3 a detective's board: the main idea in the middle, red thread to every clue around it */
  SC.pinboard = function (W, code) {
    var P2 = [[186, 48], [622, 44], [166, 128], [646, 124], [190, 208], [616, 206], [400, 26]], main = W.take(/main/i), html = "", art = "", words = W.rest();
    words.forEach(function (x, i) { var p = P2[i]; if (p) art += "<path class='op-dr op-thread' pathLength='1' style='--d:" + n2(.7 + i * .12) + "s' d='M400 104 Q" + n2((400 + p[0]) / 2) + " " + n2((104 + p[1] - 14) / 2 + 16) + " " + p[0] + " " + (p[1] - 16) + "'/>"; });
    art += "<g class='op-lens big'><circle cx='400' cy='132' r='70'/><path d='M449 182 L484 218'/></g>";
    function card(word, x, y, d, r, cls) { html += slot("op-num op-pin op-burst " + (cls || "") + lk(word), x, y, d, "<span class='op-w' style='--r:" + r + "deg'><b>" + tx(word) + "</b></span>", from(x, y, 400, 132)); }
    if (main) card(main, 400, 134, .6, -2, "op-mark op-hero9");
    words.forEach(function (x, i) { if (P2[i]) card(x, P2[i][0], P2[i][1], .95 + i * .12, [-5, 4, 3, -4, -3, 5, 1][i]); });
    html += slot("op-code op-c-big op-c-low", 400, 272, 2.05, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 276);
    return { art: art, html: html, focus: [400, 132], zoom: 2.8, tc: 2.05 };
  };

  /* ---- 10.1 a conveyor: the words travel along it as crates, stage by stage, down the chute and back */
  SC.conveyor = function (W, code) {
    var list = W.take(/^process/i), words = (list ? [list] : []).concat(W.rest()).slice(0, 8), html = "", rollers = "", k;
    for (k = 0; k < 13; k++) rollers += "<circle cx='" + (136 + k * 41) + "' cy='92' r='8'/><circle cx='" + (172 + k * 41) + "' cy='200' r='8'/>";
    var art = "<g class='op-cv'><path class='leg' d='M170 102 V122 M420 102 V122 M200 210 V230 M640 210 V230'/><rect class='belt' x='122' y='80' width='520' height='24' rx='12'/><rect class='belt' x='158' y='188' width='538' height='24' rx='12'/>" + rollers +
      "<path class='tread' d='M132 80 H632'/><path class='tread back' d='M168 188 H668'/><path class='chute' d='M642 92 H662 Q682 92 682 112 V162'/><path class='tip' d='M670 152 L682 166 L694 152'/></g>";
    var X = [189, 327, 455, 578], X2 = [622, 501, 355, 215];
    words.forEach(function (x, i) {
      var top = i < 4, px = top ? X[i] : X2[i - 4], py = top ? 60 : 168;
      html += slot("op-num op-crate op-burst" + lk(x), px, py, .6 + i * .17, "<span class='op-w'><i>" + (i + 1) + "</i><b>" + tx(x) + "</b></span>", from(px, py, top ? 40 : 760, py));
    });
    html += slot("op-code op-c-big op-c-low", 400, 276, 2.15, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 280);
    return { art: art, html: html, focus: [180, 70], zoom: 2.4, tc: 2.15 };
  };

  /* ---- 10.2 the four safety signs swing from a rail, highest risk first; the parts of a procedure stand below them */
  SC.signs = function (W, code) {
    var names = [["danger", /^danger$/i], ["warning", /^warning$/i], ["caution", /^caution$/i], ["notice", /^notice$/i]], X = [178, 326, 474, 622], html = "";
    var art = "<g class='op-rail'><path d='M96 16 H704'/>" + X.map(function (x) { return "<path class='ch' d='M" + (x - 40) + " 16 V46 M" + (x + 40) + " 16 V46'/>"; }).join("") + "</g>";
    names.forEach(function (n, i) {
      var w = W.take(n[1]); if (!w) return;
      html += slot("op-sign op-s-" + n[0] + " op-burst", X[i], 88, .55 + i * .22, "<span class='op-w'><em>" + oi(n[0] === "notice" ? "info" : "warn") + "<b>" + tx(w) + "</b></em><u></u><u></u></span>", from(X[i], 88, X[i], -60));
    });
    var X2 = [182, 342, 501, 632];
    W.rest().forEach(function (x, i) { if (X2[i]) html += slot("op-num op-plate op-burst" + lk(x), X2[i], 188, 1.4 + i * .13, "<span class='op-w'><i>" + (i + 1) + "</i><b>" + tx(x) + "</b></span>", from(X2[i], 188, 400, 260)); });
    html += slot("op-code op-c-big op-c-low", 400, 270, 2.1, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 274);
    return { art: art, html: html, focus: [178, 88], zoom: 2.4, tc: 2.1 };
  };

  /* National Culture (3400100), Unit 4: crumpled sheets of an archive land on a desk, a round seal is pressed on the
     middle one, the unit's own words settle onto paper strips around it, and the unit's number is stamped last. */
  SC.papers = function (W, code) {
    var sheet = function (x, y, r, d) {
      /* the place is on the outer group; the inner one is animated (a CSS transform would replace the attribute) */
      return "<g transform='translate(" + x + " " + y + ") rotate(" + r + ")'><g class='op-pp-sheet' style='--d:" + d + "s'>" +
        "<path d='M-70 -52 L-30 -56 L12 -50 L70 -55 L66 -10 L71 52 L24 55 L-22 50 L-71 54 L-66 4 Z' fill='#f6ead2'/>" +
        "<path d='M-70 -52 L-30 -56 L12 -50 L70 -55 L66 -10 L71 52 L24 55 L-22 50 L-71 54 L-66 4 Z' fill='url(#opg-pp-crease)'/>" +
        "<path d='M-46 -24 H40 M-46 -8 H32 M-46 8 H44 M-46 24 H18' stroke='#b9a37a' stroke-width='3' stroke-linecap='round' opacity='.7'/></g></g>";
    };
    var art = "<defs><linearGradient id='opg-pp-crease' x1='0' y1='0' x2='1' y2='1'>" +
        "<stop offset='0' stop-color='#000' stop-opacity='0'/><stop offset='.42' stop-color='#000' stop-opacity='.08'/><stop offset='.45' stop-color='#fff' stop-opacity='.2'/>" +
        "<stop offset='.7' stop-color='#000' stop-opacity='0'/><stop offset='.72' stop-color='#000' stop-opacity='.07'/><stop offset='1' stop-color='#000' stop-opacity='0'/></linearGradient>" +
        "<radialGradient id='opg-pp-lamp'><stop offset='0' stop-color='#ffe2a8' stop-opacity='.32'/><stop offset='1' stop-color='#ffe2a8' stop-opacity='0'/></radialGradient></defs>" +
      "<ellipse class='op-spill' cx='400' cy='140' rx='280' ry='140' fill='url(#opg-pp-lamp)'/>" +
      "<ellipse cx='400' cy='250' rx='220' ry='12' fill='rgba(0,0,0,.28)'/>" +
      sheet(290, 150, -9, .25) + sheet(512, 146, 8, .4) + sheet(400, 136, -2, .55) +
      "<g class='op-pp-seal' style='--d:1.05s'><circle cx='400' cy='136' r='30' fill='#c8102e'/><circle cx='400' cy='136' r='23' fill='none' stroke='#fbe3c7' stroke-width='2' stroke-dasharray='4 3'/>" +
      "<path d='M400 120 L405 131 L417 132 L408 140 L411 152 L400 146 L389 152 L392 140 L383 132 L395 131 Z' fill='#fbe3c7'/></g>";
    var spots = [[400, 30], [600, 52], [200, 52], [640, 230], [160, 230], [560, 290], [240, 290], [400, 300]];
    var html = "";
    W.rest().forEach(function (w, i) {
      var p = spots[i]; if (!p) return;
      html += slot("op-num op-burst op-pp-word", p[0], p[1], 1.2 + i * .1, "<span class='op-w'><b>" + tx(w) + "</b></span>", from(p[0], p[1], 400, 136));
    });
    html += slot("op-code op-c-big op-c-low", 400, 214, 2.05, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 218);
    return { art: art, html: html, focus: [400, 136], zoom: 2.3, tc: 2.05, bg: "none" };
  };

  /* ================================================================ the stage */
  function opening(hero) {
    /* a copy of lecture.css from before the openings (still in the browser's cache) cannot draw one: leave the page as it was */
    if (getComputedStyle(document.documentElement).getPropertyValue("--op-css").trim() !== "1") return;
    /* the week scenes, colours and wall designs are English for Computing's: a lecture of another subject has an
       opening only once it has a scene of its own in OPENINGS ("<subject id>/<code>") */
    if (S.store !== "efc" && !OPENINGS[XC]) return;
    /* each week has its own colours on the stage (lecture.css, .op[data-week]); a new week without its own yet
       borrows an earlier week's until they are added (WEEK_COLOURS) */
    var wk = +L.week || 1, name = OPENINGS[XC] || WEEK_OPENING[(wk - 1) % 4], week = (wk - 1) % WEEK_COLOURS + 1, sc;
    if (week === 8) week = 4; /* week 8 has no lecture yet, so no colours of its own */
    try { sc = SC[name](cast(L.words), L.code); } catch (err) { if (window.console) console.warn("The opening could not be drawn: " + err.message); return; }
    var box = h("div", "op-box"), stage = document.createElement("div");
    stage.className = "op";
    stage.setAttribute("aria-hidden", "true");
    stage.dataset.week = week;
    stage.dataset.subject = S.id; /* a subject's own colours: .op[data-subject="…"][data-week="…"] in lecture.css */
    stage.dataset.scene = name;
    stage.style.cssText = "--fx:" + n2(sc.focus[0] / 8) + "%;--fy:" + n2(sc.focus[1] / 3.2) + "%;--zoom:" + sc.zoom + ";--tc:" + sc.tc + "s";
    stage.innerHTML = "<div class='op-cam'><div class='op-bg'>" + (sc.bg === "rain" ? rain(L.code) : sc.bg === "none" ? "" : decor(week)) + "</div>" +
      "<div class='op-fg'><svg class='op-art' viewBox='0 0 800 320' aria-hidden='true' focusable='false'>" + sc.art + "</svg>" +
      (sc.spark === false ? "" : "<span class='op-spark" + (sc.spark ? " op-" + sc.spark : "") + "' style='" + at(sc.focus[0], sc.focus[1]) + "'></span>") +
      "<div class='op-words'>" + sc.html + "</div></div></div><div class='op-flash'></div>";
    add(box, stage);
    hero.insertBefore(box, hero.firstChild);
    hero.classList.add("has-op");

    /* the title, word by word: each word in a span that clips it, so that it can rise into view */
    var h1 = hero.querySelector("h1"), k = 0, texts = [], node;
    var walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT, null);
    while ((node = walker.nextNode())) texts.push(node);
    texts.forEach(function (t) {
      var frag = document.createDocumentFragment();
      t.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        var outer = document.createElement("span"), inner = document.createElement("span");
        outer.className = "op-wd"; inner.textContent = part; inner.style.setProperty("--k", k++);
        outer.appendChild(inner); frag.appendChild(outer);
      });
      t.parentNode.replaceChild(frag, t);
    });
    each(hero.querySelectorAll(".facts li, .cta .btn, .outcomes li"), function (e) { e.style.setProperty("--k", Array.prototype.indexOf.call(e.parentNode.children, e)); });

    if (reduce) return; /* less motion: the finished scene, still */
    var timers = [], started = false, ended = false;
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    /* never leave the title hidden: if anything here fails, show everything as it is */
    function bare() { stage.classList.remove("op-wait"); hero.classList.remove("op-wait", "op-in"); }
    function play(first) {
      try {
        timers.forEach(clearTimeout); timers = [];
        box.classList.remove("done"); ended = false;
        stage.classList.remove("play", "op-wait");
        void stage.offsetWidth; /* so that the animations start again from the beginning */
        stage.classList.add("play");
        if (first) {
          hero.classList.remove("op-wait");
          hero.classList.add("op-in");
          later(function () { hero.classList.remove("op-in"); }, 1800);
        }
        later(function () { box.classList.add("done"); ended = true; }, (sc.tc + 1.4) * 1000);
      } catch (err) { bare(); }
    }
    function start() { if (started) return; started = true; play(true); }
    function inView() { var r = stage.getBoundingClientRect(); return r.bottom > 0 && r.top < (window.innerHeight || document.documentElement.clientHeight); }
    try {
      stage.classList.add("op-wait");
      hero.classList.add("op-wait");
      /* it starts once the fonts are in, the site's loading screen (theme.js) is fading away, and the stage is on
         screen (not while the reader is further down the page) */
      var fontsIn = !(document.fonts && document.fonts.ready) ? Promise.resolve() : Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 250); })]);
      var loaderGone = new Promise(function (r) {
        var t0 = Date.now();
        (function check() {
          var l = document.getElementById("forlab-loader");
          if (!l || !l.parentNode || Date.now() - t0 > 3000) r();
          else if (l.classList.contains("fl-out")) setTimeout(r, 80);
          else setTimeout(check, 40);
        })();
      });
      Promise.all([fontsIn, loaderGone]).then(function () {
        if (inView() || !("IntersectionObserver" in window)) { start(); }
        else {
          /* reader already scrolled past the opening stage: show the hero immediately */
          if (stage.getBoundingClientRect().bottom <= 0) { bare(); }
          var seen = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { seen.disconnect(); start(); } }); }, { threshold: .1 });
          seen.observe(stage);
        }
        if ("IntersectionObserver" in window) {
          /* while it is scrolled away, its motion rests */
          new IntersectionObserver(function (es) { stage.classList.toggle("away", !es[es.length - 1].isIntersecting); }).observe(stage);
        }
      }).catch(function () { start(); });
      /* and if all of that never happens, never leave the title hidden */
      setTimeout(function () { if (!started) bare(); }, 2500);
    } catch (err) { bare(); return; }

    /* once it has played, the scene follows the pointer a little: the wall moves less than what stands in front of it */
    var raf = 0, px = 0, py = 0;
    stage.addEventListener("pointermove", function (e) {
      if (!ended || e.pointerType === "touch") return;
      var r = stage.getBoundingClientRect();
      px = (e.clientX - r.left) / r.width - .5; py = (e.clientY - r.top) / r.height - .5;
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; stage.style.setProperty("--px", n2(px)); stage.style.setProperty("--py", n2(py)); });
    });
    stage.addEventListener("pointerleave", function () { stage.style.setProperty("--px", 0); stage.style.setProperty("--py", 0); });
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
    var LAST_Q = "forlab:" + S.store + ":" + L.code + ":lastquiz";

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
          if (typeof hitStreak === "function") hitStreak(ok);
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
      if (window.ForlabXP && pct >= PASS) {
        var gotPass = window.ForlabXP.earn("quiz-pass:" + XC, 80, "Final quiz passed!");
        if (pct === 1) window.ForlabXP.earn("quiz-perfect:" + XC, 40, "Perfect 100% score!");
        else if (!gotPass) window.ForlabXP.earn("quiz-replay:" + XC, 20, "Quiz mastery", { repeat: true });
      }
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
      /* the A–D keys by their place on the keyboard, so they also work with an Arabic keyboard layout (A types ش there) */
      if (pos === -1 && /^Key[A-D]$/.test(e.code || "")) { pos = e.code.charCodeAt(3) - 65; k = "x"; }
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
      /* a highlight for all students has no note to show; only an admin opens it, to edit or delete it */
      var admin = window.ForlabAccount && window.ForlabAccount.role && window.ForlabAccount.role() === "admin";
      if (!el.dataset.note && !(el.dataset.snId && admin)) return;
      clearTimeout(hideT);
      if (cur && cur !== el) cur.classList.remove("open");
      cur = el;
      pop.innerHTML = el.dataset.note || "<span class='pop-hl'>Highlighted for all students, with no note.</span>";
      pop.dir = "auto";
      if (el.dataset.snId && window.ForlabStudyNotePop) window.ForlabStudyNotePop(pop, el, hide);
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
    function canHover(m) { return !!(m && (!m.dataset.snId || m.dataset.note)); }
    /* hover and keyboard focus preview notes that have text; highlight-only public notes open on admin click/Enter */
    document.addEventListener("mouseover", function (e) { var m = mnOf(e); if (canHover(m) && !(pinned && cur !== m)) show(m); else if (inPop(e)) clearTimeout(hideT); });
    document.addEventListener("mouseout", function (e) { var m = mnOf(e); if (!pinned && (canHover(m) || inPop(e))) hide(false); });
    document.addEventListener("focusin", function (e) { var m = mnOf(e); if (canHover(m) && !pinned) show(m); });
    document.addEventListener("focusout", function (e) { var m = mnOf(e); if (!pinned && canHover(m)) hide(false); });
    document.addEventListener("click", function (e) {
      var m = mnOf(e);
      if (m && !m.dataset.note && !m.hasAttribute("tabindex")) m = null; /* a plain highlight: an ordinary part of the text */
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
  function ask(o) {
    /* on an Arabic page the dialog (theme.js, out of reach of engine/i18n-ar.js) gets its words in Arabic first */
    var I = window.ForlabI18n;
    if (I) { o = Object.assign({}, o); ["title", "message", "confirmLabel"].forEach(function (k) { if (o[k]) o[k] = I.t(o[k]); }); o.cancelLabel = I.t(o.cancelLabel || "Cancel"); }
    return window.ForlabUI ? window.ForlabUI.confirm(o) : Promise.resolve(window.confirm(o.message));
  }

  /* ------------------------------------------------------------------ find
     Searches the text of this lecture and steps through the matches. A term that is not here is looked up
     in the other lectures, whose content files are fetched once and read without being rendered. */
  /* this subject's lectures, from the page (FORLAB_SUBJECT.codes, written by tools/build-course.mjs) */
  var LECTURE_CODES = S.codes || [];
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
  function settleAncestor(node) {
    var el = node && (node.nodeType === 1 ? node : node.parentNode);
    var host = el && el.closest ? el.closest(".st-card, .in-say, .ds-out") : null;
    if (host) host.classList.add("st-settled");
  }
  var Wrap = window.ForlabWrap = {
    blockOf: blockOf,
    /* wrap the text from (n0, a) to (n1, b) in el; false when it cannot be done in one piece */
    wrap: function (n0, a, n1, b, el) {
      var r = document.createRange();
      try { r.setStart(n0, a); r.setEnd(n1, b); } catch (err) { return false; }
      if (r.collapsed) return false;
      var common = r.commonAncestorContainer;
      if (common.nodeType !== 1) common = common.parentNode;
      settleAncestor(common);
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
        settleAncestor(p);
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
      if (el.closest("svg, script, style, .op, .quiz-sec, .sec-end, .pager, .refs, .tally, [hidden], .gui .win, p.cap, .bits, .cv-sum, .cards-deck-bar, .cards-deck-foot")) return true;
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
      var fold = hit.closest(".fd-item");
      if (fold) fold.classList.remove("fd-void");
      if (fold && !fold.classList.contains("open") && fold._open) fold._open(true);
      var chat = hit.closest(".chat");
      if (chat) each(chat.children, function (b) { b.classList.add("show"); });
      var card = hit.closest(".gcard");
      if (card && card.parentNode.classList.contains("test")) card.classList.add("open");
      var deckCard = hit.closest(".cards-deck .card");
      if (deckCard && !deckCard.classList.contains("is-active")) {
        var deck = deckCard.closest(".cards-deck");
        if (deck && !deck.classList.contains("is-all") && deck._activate) deck._activate(+deckCard.dataset.idx);
      }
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
      var topBar = document.querySelector(".bar"); if (topBar) topBar.classList.remove("bar-shy"); /* Find sits under the bar */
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

  /* ------------------------------------------------------------------ viral study studio (all lectures)
     Engine-wide interactive layer built 100% from each lecture's official content (zero invented facts):
       1. Active Recall ("Blur & Tap") mode  blur bold key terms across the lecture; tap any pill to snap-reveal
       2. Speed Flashcards 3D Flip Studio    spaced-repetition 3D deck extracted from this lecture's tables, reveals, cards & quiz
       3. Live Practice Streak & Celebration combo badge on consecutive right answers + lightweight confetti burst */

  var streakCount = 0;
  function hitStreak(ok) {
    if (!ok) { streakCount = 0; return; }
    streakCount++;
    if ((streakCount === 3 || streakCount === 5 || streakCount === 8) && window.ForlabXP) {
      var d = new Date();
      var dk = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
      window.ForlabXP.earn("streak:" + XC + ":" + dk + ":" + streakCount, 5 * Math.ceil(streakCount / 2), streakCount + "-answer streak");
    }
  }

  function burstConfetti() { /* intentionally quiet: no distracting confetti burst */ }
  window.ForlabCelebrate = burstConfetti;

  /* ---- 1. Active Recall ("Blur & Tap") Mode */
  function toggleRecall(on) {
    document.body.classList.toggle("recall-mode", on);
    var rb = document.getElementById("recallBtn");
    if (rb) { rb.setAttribute("aria-pressed", String(on)); rb.classList.toggle("on", on); }
    var sw = document.getElementById("recallSw");
    if (sw) sw.checked = on;
    if (!on) {
      each(document.querySelectorAll(".rc-open"), function (x) { x.classList.remove("rc-open"); });
    }
  }
  function wireRecall() {
    var mainEl = document.getElementById("main");
    if (!mainEl) return;
    mainEl.addEventListener("click", function (e) {
      if (!document.body.classList.contains("recall-mode")) return;
      var term = e.target.closest && e.target.closest(".scene b, .scene .mono, .scene code");
      if (!term || term.closest("button, a, .sec-end, .fc-sym, .fc-sim, .ps-lab, .tea-lab, .pick-item, .tt-term, .surgery, .sorter")) return;
      e.preventDefault();
      e.stopPropagation();
      term.classList.toggle("rc-open");
    }, true);
  }

  /* ---- 2. Speed Flashcards 3D Flip Deck Studio (built strictly from official lecture content) */
  function stripHtml(s) {
    var d = document.createElement("div");
    d.innerHTML = String(s || "");
    return (d.textContent || "").replace(/\s+/g, " ").trim();
  }
  function buildDeckCards() {
    var cards = [], seen = {};
    function pushCard(front, back, tag) {
      var fk = stripHtml(front).toLowerCase(), bk = stripHtml(back).toLowerCase();
      if (!fk || !bk || fk.length > 180 || bk.length > 360 || seen[fk]) return;
      seen[fk] = true;
      cards.push({ front: front, back: back, tag: tag || "Concept" });
    }
    (L.scenes || []).forEach(function (sc) {
      (sc.blocks || []).forEach(function (b) {
        if (b.t === "glossary" && Array.isArray(b.items)) {
          b.items.forEach(function (it) { if (it.term && it.def) pushCard(esc(it.term), it.def, "Term"); });
        } else if (b.t === "symbols" && Array.isArray(b.items)) {
          b.items.forEach(function (it) {
            if (it.name && it.def) pushCard(esc(it.name) + (it.shape ? "<small>" + esc(it.shape) + "</small>" : ""), it.def + (it.ex ? "<br><small>" + it.ex + "</small>" : ""), "Symbol");
          });
        } else if (b.t === "table" && Array.isArray(b.rows) && b.head && b.head.length >= 2 && b.head.length <= 3) {
          b.rows.forEach(function (r) {
            if (r[0] && r[1] && stripHtml(r[0]).length <= 55) pushCard(r[0], r[1] + (r[2] ? "<br><small>" + r[2] + "</small>" : ""), sc.nav || "Table");
          });
        } else if (b.t === "cards" && Array.isArray(b.items)) {
          /* class tasks (the exit question, after-class work, anything with blanks to fill) are not facts to recall */
          b.items.forEach(function (it) {
            if (!it.title || !it.html || stripHtml(it.html).length < 16) return;
            if (/^(exit question|after class)$/i.test(stripHtml(it.title)) || /_{3,}/.test(it.html)) return;
            pushCard(it.title, it.html, sc.nav || "Key idea");
          });
        } else if (b.t === "reveal" && Array.isArray(b.items)) {
          b.items.forEach(function (it) { if (it.q && it.a) pushCard(it.q, it.a, "Check"); });
        }
      });
    });
    if (cards.length < 8 && Array.isArray(L.quiz)) {
      L.quiz.forEach(function (q) {
        if (q.q && Array.isArray(q.options) && q.options[q.answer]) {
          pushCard(q.q, "<b>" + q.options[q.answer] + "</b>" + (q.why ? "<br><small>" + q.why + "</small>" : ""), "Quiz prep");
        }
      });
    }
    return cards.slice(0, 18);
  }

  function openFlashcards() {
    var all = buildDeckCards();
    if (!all.length) return;
    var old = document.getElementById("flDeckPop");
    if (old) old.remove();

    var queue = shuffle(all.slice()), mastered = 0, flipped = false, dealt = false;
    var pop = h("div", "fc-deck-pop");
    pop.id = "flDeckPop";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-modal", "true");
    pop.setAttribute("aria-label", "Speed Flashcards for Lecture " + L.code);

    var modal = h("div", "fc-deck-card");
    modal.innerHTML =
      "<div class='fc-dk-head'>" +
        "<div><span class='fc-dk-k'>Speed Flashcards · Lecture " + esc(L.code) + "</span><h3>" + esc(L.short) + "</h3></div>" +
        "<button type='button' class='fc-dk-x' aria-label='Close flashcards'>×</button>" +
      "</div>" +
      "<div class='fc-dk-prog'><div class='fc-dk-bar'><i id='dkBar'></i></div><span id='dkStat'>0 / " + all.length + " mastered</span></div>" +
      "<div class='fc-dk-stage' id='dkStage'></div>" +
      "<div class='fc-dk-foot' id='dkFoot'>" +
        "<button type='button' class='btn sm ghost' id='dkAgain'>← Review again</button>" +
        "<button type='button' class='btn sm ghost' id='dkFlip'>Flip card <kbd>Space</kbd></button>" +
        "<button type='button' class='btn sm' id='dkGot'>Got it →</button>" +
      "</div>";
    add(pop, modal);
    document.body.appendChild(pop);
    requestAnimationFrame(function () { pop.classList.add("on"); });

    var stage = modal.querySelector("#dkStage"), bar = modal.querySelector("#dkBar"), stat = modal.querySelector("#dkStat");
    var bAgain = modal.querySelector("#dkAgain"), bFlip = modal.querySelector("#dkFlip"), bGot = modal.querySelector("#dkGot"), bClose = modal.querySelector(".fc-dk-x");

    function close() {
      document.removeEventListener("keydown", onKey);
      pop.classList.remove("on");
      setTimeout(function () { if (pop.parentNode) pop.parentNode.removeChild(pop); }, reduce ? 0 : 180);
    }

    function renderCard() {
      flipped = false;
      var pct = Math.round((mastered / all.length) * 100);
      bar.style.width = pct + "%";
      stat.textContent = mastered + " / " + all.length + " mastered";
      if (!queue.length) {
        stage.innerHTML =
          "<div class='fc-dk-done'>" +
            "<span class='fc-dk-trophy'>★</span>" +
            "<h4>All " + all.length + " cards mastered!</h4>" +
            "<p>You locked in every key idea from Lecture " + esc(L.code) + ".</p>" +
            "<button type='button' class='btn sm' id='dkRestart'>Practice again</button>" +
          "</div>";
        modal.querySelector("#dkFoot").hidden = true;
        burstConfetti();
        if (window.ForlabXP) {
          var td = new Date();
          var dstr = td.getFullYear() + "-" + (td.getMonth() + 1) + "-" + td.getDate();
          window.ForlabXP.earn("deck:" + XC + ":" + dstr, 40, "Flashcards mastered");
        }
        var rs = stage.querySelector("#dkRestart");
        if (rs) rs.addEventListener("click", function () {
          queue = shuffle(all.slice()); mastered = 0;
          modal.querySelector("#dkFoot").hidden = false;
          renderCard();
        });
        return;
      }
      var c = queue[0];
      stage.innerHTML =
        "<button type='button' class='fc-3d' id='dk3d' aria-label='Flip flashcard'>" +
          "<span class='fc-3d-in'>" +
            "<span class='fc-3d-face fc-3d-front'><em class='fc-dk-tag'>" + esc(c.tag) + "</em><div class='fc-dk-txt'>" + notes(c.front) + "</div><span class='fc-dk-hint'>Tap or press Space to flip</span></span>" +
            "<span class='fc-3d-face fc-3d-back'><em class='fc-dk-tag'>Answer</em><div class='fc-dk-txt'>" + notes(c.back) + "</div><span class='fc-dk-hint'>Did you remember it?</span></span>" +
          "</span>" +
        "</button>";
      var cardBtn = stage.querySelector("#dk3d");
      cardBtn.addEventListener("click", flipCard);
      /* the next card comes in face up (a new element: it never turns back in front of the reader) */
      if (!reduce && dealt) cardBtn.classList.add("fc-enter");
      dealt = true;
      bAgain.disabled = false; bGot.disabled = false; bFlip.disabled = false;
    }

    function flipCard() {
      var cardBtn = stage.querySelector("#dk3d");
      if (!cardBtn) return;
      flipped = !flipped;
      cardBtn.classList.toggle("flipped", flipped);
    }

    function act(known) {
      if (!queue.length) return;
      var cur = queue.shift();
      if (known) { mastered++; hitStreak(true); }
      else { queue.splice(Math.min(2, queue.length), 0, cur); hitStreak(false); }
      renderCard();
    }

    function onKey(e) {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === " " || e.key === "Enter") { if (queue.length && e.target !== bClose && e.target !== bAgain && e.target !== bGot) { e.preventDefault(); flipCard(); } }
      /* the arrow keys follow the buttons: "Got it" points forward, which is left on a right-to-left page */
      else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        var fwd = document.documentElement.dir === "rtl" ? "ArrowLeft" : "ArrowRight";
        act(e.key === fwd);
      }
    }

    bClose.addEventListener("click", close);
    pop.addEventListener("click", function (e) { if (e.target === pop) close(); });
    bFlip.addEventListener("click", flipCard);
    bAgain.addEventListener("click", function () { act(false); });
    bGot.addEventListener("click", function () { act(true); });
    document.addEventListener("keydown", onKey);
    renderCard();
    bClose.focus();
  }
  /* ------------------------------------------------------------------ progress, contents, motion */
  function countUp(el) {
    var to = parseFloat(el.dataset.to), dec = parseInt(el.dataset.dec, 10) || 0, suf = el.dataset.suffix || "", pre = el.dataset.prefix || "";
    /* data-sep: thousands are grouped with commas, as the lecture writes the number (657,195) */
    var fmt = function (v) { return pre + (el.dataset.sep ? Number(v.toFixed(dec)).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec)) + suf; };
    if (reduce) { el.textContent = fmt(to); return; }
    var t0 = null, dur = 1300;
    function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min((t - t0) / dur, 1);
      el.textContent = fmt(to * (1 - Math.pow(1 - p, 3)));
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
      if (on && window.ForlabXP) window.ForlabXP.earn("sec:" + XC + ":" + i, 25, "Section read");
    }
    function paintXp() {
      if (!window.ForlabXP) return;
      var x = window.ForlabXP.get();
      var lv = el("xpLv"), rk = el("xpRk"), sk = el("xpSk"), br = el("xpBar"), tot = el("xpTot"), nx = el("xpNext");
      if (lv) lv.textContent = "LVL " + x.level;
      if (rk) rk.textContent = x.rank;
      if (sk) { sk.hidden = !x.streak; sk.innerHTML = ico("flame") + " " + x.streak + "d"; }
      if (br) br.style.transform = "scaleX(" + (x.need ? Math.min(1, x.current / x.need) : 0) + ")";
      if (tot) tot.textContent = x.xp + " XP";
      if (nx) nx.textContent = x.current + " / " + x.need + " to Lv." + (x.level + 1);
    }
    window.addEventListener("forlab:xp", paintXp);
    paintXp();
    function paint(st) {
      each(links, function (a) { if (a.dataset.i !== "quiz") a.classList.toggle("seen", isSeen(+a.dataset.i)); else a.classList.toggle("seen", st.passed); });
      each(marks, function (m) {
        var on = isSeen(+m.dataset.i);
        m.classList.toggle("on", on);
        m.setAttribute("aria-pressed", on ? "true" : "false");
        m.innerHTML = svg("check") + (on ? "Read" : "Mark as read");
      });
      if (boardPaint) boardPaint(); /* the case board's "read" stamps (09-case-board.js) */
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
    /* a lecture already completed (or completed on another device) saves its "done" item now (03-storage.js) */
    var paintSeen = function () { var st = stats(); if (stampDone(st)) save(); else paint(st); };
    each(marks, function (m) {
      m.addEventListener("click", function () { var i = +m.dataset.i, on = !isSeen(i); if (!on) offByHand[i] = true; setSeen(i, on); });
    });
    each(document.querySelectorAll(".sec-end .next"), function (a) {
      a.addEventListener("click", function () { var i = +a.dataset.next; if (!offByHand[i]) setSeen(i, true); });
    });
    function setNow(key) {
      each(links, function (a) { var on = a.dataset.i === String(key); a.classList.toggle("now", on); if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    }

    /* a cinema unit's small effects (dates stamping down, key numbers slamming in, a quote's caption bar) each wait
       until that piece itself is well on screen, not just its block: on a phone the foot of a tall block is still
       below the screen when its top comes in (lecture.css, .cn-wait / .cn-in) */
    if (L.cinema && !reduce && "IntersectionObserver" in window) {
      var cnIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("cn-in"); cnIo.unobserve(en.target); } });
      }, { rootMargin: "0px 0px -12% 0px", threshold: 0.6 });
      each(document.querySelectorAll("main .lx-yr, main .sg-n, main .sl-kn-n, main .sl-q-by"), function (el) {
        el.classList.add("cn-wait"); cnIo.observe(el);
      });
    }

    /* reveal on scroll; stepper blocks wait to auto-play until their Play / voice controls are on screen */
    var targets = document.querySelectorAll(".rv, [data-inview], .big[data-to]");
    function startPlay(el) {
      if (el.dataset.inview === "play" && el._play && !el.dataset.playDone) {
        el.dataset.playDone = "1";
        el._play();
      }
    }
    function fire(el, withPlay) {
      el.classList.add("in");
      if (el.dataset.to != null && !el.dataset.done) { el.dataset.done = "1"; countUp(el); }
      if (withPlay) startPlay(el);
    }
    if (!("IntersectionObserver" in window)) { each(targets, function (t) { fire(t, true); }); }
    else {
      var playIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            var host = en.target._playHost;
            if (host) startPlay(host);
            playIo.unobserve(en.target);
          }
        });
      }, { rootMargin: "0px 0px -2% 0px", threshold: 0.2 });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            var el = en.target;
            var hasCtrl = el.dataset.inview === "play" && el._play && el.querySelector(".st-nav, .ro-nav");
            fire(el, !hasCtrl);
            io.unobserve(el);
          }
        });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
      each(targets, function (t) {
        io.observe(t);
        if (t.dataset.inview === "play" && t._play) {
          var ctrl = t.querySelector(".st-nav, .ro-nav");
          if (ctrl) { ctrl._playHost = t; playIo.observe(ctrl); }
        }
      });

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
    /* the top bar slides away while you scroll down, leaving only the reading-progress line, and comes back as soon
       as you scroll up or reach the top. It stays while Find, the contents menu or a field in the bar is in use. */
    var barEl = document.querySelector(".bar"), lastY = window.scrollY || 0;
    /* a click or a switch can change the page's height (instructions shown or hidden, an answer opened), which
       moves the scroll position without the reader scrolling: such moves never show or hide the bar */
    var layoutUntil = 0;
    function layoutChange() { layoutUntil = Date.now() + 700; }
    document.addEventListener("click", layoutChange, true);
    document.addEventListener("change", layoutChange, true);
    function barShy() {
      if (!barEl) return;
      var y = window.scrollY || 0, dy = y - lastY;
      if (Date.now() < layoutUntil && y >= 80) { lastY = y; return; }
      var box = document.getElementById("findBox");
      var busy = (box && !box.hidden) || document.body.classList.contains("menu-open") || barEl.contains(document.activeElement);
      if (busy || y < 80) barEl.classList.remove("bar-shy");
      else if (dy > 6) barEl.classList.add("bar-shy");
      else if (dy < -6) barEl.classList.remove("bar-shy");
      if (Math.abs(dy) > 6 || y < 80) lastY = y;
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { upd(); barShy(); }); } }, { passive: true });
    if (barEl) barEl.addEventListener("focusin", function () { barEl.classList.remove("bar-shy"); });
    /* opening the contents menu brings the bar back (Find does it itself, 12-find.js) */
    if (barEl && window.MutationObserver) new MutationObserver(function () { if (document.body.classList.contains("menu-open")) barEl.classList.remove("bar-shy"); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    upd();

    /* section covers (09-build.js): three layers at three speeds. The picture drifts slower than the page and eases
       out of a slight zoom, the big number behind it moves faster, and the title rises a little. Only covers on or
       near the screen are moved, with transforms only, once per frame. Still with reduced motion. */
    var covers = [].slice.call(document.querySelectorAll(".scene-cover"));
    /* the big number must never be hidden by a cover's foreground, so it is always drawn over it (lecture.css).
       Where it stands, the foreground's own pixels are read: if they cover the number, it moves to the other top
       corner, and if that is covered too it stays in the emptier corner, with a darker shadow.
       Measured on the page as drawn, so phone, tablet and desktop crops each get the right place. */
    function placeNum(c) {
      var fig = c.querySelector(".scene-art"), front = c.querySelector(".sc-front"), num = c.querySelector(".sc-bignum");
      if (!fig || !front || !num || !front.naturalWidth || c.classList.contains("sc-noimg")) return;
      var cv = placeNum.cv || (placeNum.cv = document.createElement("canvas")), W = 320, H = Math.round(320 * front.naturalHeight / front.naturalWidth);
      var data;
      try {
        cv.width = W; cv.height = H;
        var g = cv.getContext("2d", { willReadFrequently: true });
        g.clearRect(0, 0, W, H); g.drawImage(front, 0, 0, W, H);
        data = g.getImageData(0, 0, W, H).data;
      } catch (e) { return; }
      var bw = front.offsetWidth, bh = front.offsetHeight, k = Math.max(bw / W, bh / H);
      var dx = front.offsetLeft + (bw - W * k) / 2, dy = front.offsetTop + (bh - H * k) / 2;
      function covered() {
        var pad = 10, x0 = num.offsetLeft - pad, y0 = num.offsetTop - pad, x1 = x0 + num.offsetWidth + 2 * pad, y1 = y0 + num.offsetHeight + 2 * pad;
        var hit = 0, all = 0;
        for (var y = y0; y <= y1; y += (y1 - y0) / 14) for (var x = x0; x <= x1; x += (x1 - x0) / 20) {
          var px = Math.floor((x - dx) / k), py = Math.floor((y - dy) / k);
          all++;
          if (px >= 0 && py >= 0 && px < W && py < H && data[(py * W + px) * 4 + 3] > 40) hit++;
        }
        return hit / all;
      }
      c.classList.remove("sc-num-end", "sc-num-over");
      var a = covered();
      if (a <= 0.02) return;
      c.classList.add("sc-num-end");
      var b = covered();
      if (b <= 0.02) return;
      /* both corners are covered: the emptier one, with a darker shadow so it reads over the drawing */
      if (a <= b) c.classList.remove("sc-num-end");
      c.classList.add("sc-num-over");
    }
    /* the number's font changes its size: measure again once the fonts are in */
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { covers.forEach(placeNum); });
    covers.forEach(function (c) {
      var f = c.querySelector(".sc-front");
      if (!f) return;
      if (f.complete && f.naturalWidth) placeNum(c); else f.addEventListener("load", function () { placeNum(c); });
    });
    var numT;
    window.addEventListener("resize", function () { clearTimeout(numT); numT = setTimeout(function () { covers.forEach(placeNum); }, 200); });
    /* a cinema shot fills the screen, so its pictures start loading about two screens before it arrives: a picture
       still on its way showed as a dark box while the reader scrolled into it */
    if (window.IntersectionObserver) {
      var preload = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (!en.isIntersecting) return;
          preload.unobserve(en.target);
          en.target.classList.add("sc-pre"); /* the chapter card's paper (lecture.css) loads from here on */
          [].forEach.call(en.target.querySelectorAll("img[loading='lazy']"), function (im) { im.loading = "eager"; });
        });
      }, { rootMargin: "250% 0px" });
      covers.forEach(function (c) { if (c.classList.contains("sc-cine")) preload.observe(c); });
    }
    if (covers.length && !reduce && window.IntersectionObserver) {
      var live = [], pTick = false;
      var paintCovers = function () {
        pTick = false;
        var vh = window.innerHeight || 800;
        live.forEach(function (c) {
          var r = c.getBoundingClientRect();
          /* a cinema cover (sc-cine) is a shot held on screen while the page scrolls past it: --cq runs from 0 as it
             reaches the top to 1 as it lets go, and its camera move is drawn from that in lecture.css */
          if (c._cine) {
            c.style.setProperty("--cq", Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - vh))).toFixed(4));
            /* the chapter card plays once, as the shot reaches the top of the screen */
            if (!c._slammed && r.top < vh * 0.12) { c._slammed = true; c.classList.add("sc-slam-go"); }
            return;
          }
          /* p: -1 while the cover enters at the bottom, 0 in the middle, 1 as it leaves at the top */
          var p = Math.max(-1, Math.min(1, ((vh - r.top) / (vh + r.height)) * 2 - 1));
          var ty = (p * 5).toFixed(2), sc = 1.06 - Math.max(0, 1 - Math.abs(p + 0.35)) * 0.04;
          if (c._img) c._img.style.transform = "translate3d(0," + ty + "%,0) scale(" + sc.toFixed(4) + ")";
          /* the foreground is cut from the same scene, so it stays within a few pixels of its copy in the picture:
             what shows between them reads as the thickness of a paper layer. The pointer adds a little tilt. */
          if (c._front) c._front.style.transform = "translate3d(" + (c._mx || 0) * -7 + "px,calc(" + ty + "% + " + (p * -9 + (c._my || 0) * -5).toFixed(1) + "px),0) scale(" + sc.toFixed(4) + ")";
          if (c._num) c._num.style.transform = "translate3d(" + ((c._mx || 0) * 5).toFixed(1) + "px," + (p * -42).toFixed(1) + "px,0)";
          if (c._cap) c._cap.style.transform = "translate3d(0," + (p * -12).toFixed(1) + "px,0)";
        });
      };
      var askPaint = function () { if (!pTick) { pTick = true; requestAnimationFrame(paintCovers); } };
      var near = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          var c = en.target, k = live.indexOf(c);
          if (en.isIntersecting && k < 0) live.push(c); else if (!en.isIntersecting && k >= 0) live.splice(k, 1);
        });
        askPaint();
      }, { rootMargin: "120px 0px" });
      covers.forEach(function (c) {
        c._img = c.querySelector(".scene-art img:not(.sc-front)"); c._front = c.querySelector(".scene-art .sc-front"); c._num = c.querySelector(".sc-bignum"); c._cap = c.querySelector(".sc-cap");
        c._cine = c.classList.contains("sc-cine");
        c.classList.add("sc-px");
        near.observe(c);
        /* a mouse over a cover with a foreground tilts the layers a little (not on touch: a finger scrolls) */
        if (c._front && !c._cine) {
          c.addEventListener("pointermove", function (e) {
            if (e.pointerType !== "mouse") return;
            var r = c.getBoundingClientRect();
            c._mx = ((e.clientX - r.left) / r.width - 0.5) * 2; c._my = ((e.clientY - r.top) / r.height - 0.5) * 2;
            askPaint();
          });
          c.addEventListener("pointerleave", function () { c._mx = c._my = 0; askPaint(); });
        }
      });
      window.addEventListener("scroll", function () { if (live.length) askPaint(); }, { passive: true });
      window.addEventListener("resize", askPaint);
    }

    /* cinema units: the page reads like a fly-over. Each big part lies tilted back like paper on a table while it is
       low or high on the screen, and stands up to face the reader as it reaches the middle (the reading band). A part
       taller than the band stays flat for as long as it covers the middle. A part being pressed stays flat.
       Only on a wide screen with a mouse: on phones and tablets every tilted part became its own graphics layer, the
       scroll stuttered and the phone drew black squares where its memory ran out. */
    /* a list's rows (.sl-point) are marked read once the reader has scrolled past them (.sl-seen), for designs that
       show it, such as National Culture's record sheets in lecture.css. Each row is watched once, then let go. */
    if (window.IntersectionObserver) {
      var seenObs = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (en.isIntersecting || en.boundingClientRect.top < 0) { en.target.classList.add("sl-seen"); seenObs.unobserve(en.target); }
        });
      }, { rootMargin: "0px 0px -45% 0px" });
      each(document.querySelectorAll("main .sl-point"), function (li) { seenObs.observe(li); });
    }

    var flyOk = window.matchMedia && window.matchMedia("(min-width:821px) and (pointer:fine)").matches;
    if (document.documentElement.hasAttribute("data-cinema") && !reduce && flyOk && window.IntersectionObserver) {
      var flyEls = [].slice.call(document.querySelectorAll("main .hero .op-box, main .hero .outcomes, main .scene > .block, main .scene > .sl-quote, #quiz .qcard"));
      var flyLive = [], fTick = false;
      var flyPaint = function () {
        fTick = false;
        var vh = window.innerHeight || 800, ang = window.innerWidth < 700 ? 30 : 38;
        /* positions are read without the tilt (offsetTop ignores transforms), all reads first, then all writes */
        var sy = window.scrollY, todo = flyLive.map(function (el) {
          var y = 0, n = el; while (n) { y += n.offsetTop; n = n.offsetParent; }
          return { el: el, top: y - sy, h: el.offsetHeight };
        });
        todo.forEach(function (o) {
          var el = o.el;
          if (el._hold || o.h > vh * 1.5) { if (el._flat !== 1) { el._flat = 1; el.style.transform = ""; el.style.opacity = ""; } return; }
          var c = o.top + o.h / 2 - vh * 0.5;
          var allow = Math.max(vh * 0.1, (o.h - vh * 0.55) / 2);
          var e = Math.max(0, Math.abs(c) - allow), k = Math.min(1, e / (vh * 0.42)), s = k * k * (3 - 2 * k);
          if (s < 0.004) { if (el._flat !== 1) { el._flat = 1; el.style.transform = ""; el.style.opacity = ""; } return; }
          el._flat = 0;
          el.style.transform = "perspective(1300px) translate3d(0," + (c > 0 ? 0 : (s * 24).toFixed(1)) + "px," + (-s * 110).toFixed(1) + "px) rotateX(" + (s * ang).toFixed(2) + "deg)";
          el.style.opacity = (1 - s * 0.4).toFixed(3);
        });
      };
      var flyAsk = function () { if (!fTick) { fTick = true; requestAnimationFrame(flyPaint); } };
      var flyObs = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          var el = en.target, i = flyLive.indexOf(el);
          if (en.isIntersecting && i < 0) { flyLive.push(el); el.classList.add("fly-on"); }
          else if (!en.isIntersecting && i >= 0) { flyLive.splice(i, 1); el.classList.remove("fly-on"); }
        });
        flyAsk();
      }, { rootMargin: "200px 0px" });
      flyEls.forEach(function (el) {
        el.classList.add("fly");
        flyObs.observe(el);
        el.addEventListener("pointerdown", function () { clearTimeout(el._holdT); el._hold = true; flyAsk(); });
        var letGo = function () { clearTimeout(el._holdT); el._holdT = setTimeout(function () { el._hold = false; flyAsk(); }, 1500); };
        el.addEventListener("pointerup", letGo); el.addEventListener("pointercancel", letGo);
        el.addEventListener("focusin", function () { el._hold = true; flyAsk(); });
        el.addEventListener("focusout", letGo);
      });
      window.addEventListener("scroll", function () { if (flyLive.length) flyAsk(); }, { passive: true });
      window.addEventListener("resize", flyAsk);
    }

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
      var saved = (account && account.getPref("lecture", null)) || store.get("forlab:" + S.store + ":prefs", null);
      return saved || { instructions: !store.get("forlab:" + S.store + ":focus", false), notes: store.get("forlab:" + S.store + ":notes", true) !== false };
    }
    function prefSet(key, value) {
      var all = prefAll();
      all[key] = value;
      store.set("forlab:" + S.store + ":prefs", all);
      if (window.ForlabAccount) window.ForlabAccount.setPref("lecture", all);
    }
    var instrSw = el("instrSw") || document.createElement("input"), notesSw = el("notesSw"); /* a lecture without instructions has no switch */
    function applyPrefs() {
      var p = prefAll();
      instrSw.checked = !instrSw.isConnected || p.instructions !== false; /* no switch on the page: show everything */
      notesSw.checked = p.notes !== false;
      body.classList.toggle("no-instr", !instrSw.checked);
      body.classList.toggle("notes-off", !notesSw.checked);
      paintSeen();
    }
    instrSw.addEventListener("change", function () { prefSet("instructions", instrSw.checked); applyPrefs(); });
    notesSw.addEventListener("change", function () { prefSet("notes", notesSw.checked); applyPrefs(); });
    var recallBtn = el("recallBtn"), recallSw = el("recallSw"), deckBtn = el("deckBtn");
    if (recallBtn) recallBtn.addEventListener("click", function () { toggleRecall(!body.classList.contains("recall-mode")); });
    if (recallSw) recallSw.addEventListener("change", function () { toggleRecall(recallSw.checked); });
    if (deckBtn) deckBtn.addEventListener("click", openFlashcards);
    wireRecall();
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
  tools.src = "/engine/tools.js?v=18048a1db2";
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
