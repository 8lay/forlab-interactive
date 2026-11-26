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
    gateShell("<h1>" + L.title + "</h1><p class='gate-wait'>Opening the lecture…</p>");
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

  function gateShell(inner) {
    document.title = PAGE_NAME + ": " + L.short + " — Forlab";
    app.innerHTML = "<header class='bar'><div class='bar-in'><a class='logo' href='https://forlab.me'>For<i>Lab</i>.</a>" +
      "<nav class='crumb' aria-label='Breadcrumb'><a class='hide-s' href='../'>" + S.name + "</a><span class='sep hide-s'>/</span><b>" + PAGE_NAME + "</b></nav>" +
      "<a class='bar-btn hide-s' href='../'>All lectures</a></div></header>" +
      "<main class='gate'><div class='gate-card'><div class='gate-ic' aria-hidden='true'><svg class='i' viewBox='0 0 24 24'><rect x='5' y='10.5' width='14' height='9.5' rx='2'/><path d='M8 10.5V8a4 4 0 0 1 8 0v2.5'/></svg></div>" +
      "<p class='gate-k'>" + S.name + (S.period === "unit" ? " · Unit " + L.week : " · Week " + L.week + " · Lecture " + L.code) + "</p>" + inner + "</div></main>";
  }
  function gate() {
    gateShell("<h1>" + L.title + "</h1><p>Lectures are open to Forlab accounts. Sign in, or create a free account in a few seconds; your progress, notes and quiz scores are saved to it.</p>" +
      "<div class='gate-row'><button class='btn' type='button' id='gateIn'>Sign in or create an account</button><a class='btn ghost' href='../'>All lectures</a></div>");
    document.getElementById("gateIn").addEventListener("click", function () { if (window.ForlabUI) window.ForlabUI.signIn("Sign in to read " + PAGE_NAME + "."); });
    window.addEventListener("forlab:account", function () { if (ACC && ACC.user()) location.reload(); });
  }

