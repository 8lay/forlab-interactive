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

