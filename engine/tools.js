/* Study tools for a lecture page: the reader's own notes on selected text, and a voice that reads text aloud.
   Loaded after lecture.js. Uses window.LECTURE, and window.ForlabAccount / window.ForlabUI from theme.js when present. */
(function () {
  "use strict";
  var L = window.LECTURE, main = document.getElementById("main");
  if (!L || !main) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function icon(d) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>"; }
  var I = {
    pencil: icon('<path d="M4.5 19.5l1-4L16 5l3 3L8.5 18.5zM14 7l3 3"/>'),
    marker: icon('<path d="M5 19h14M8 15l-1.5-1.5L15 5l3 3-8.5 8.5z"/>'),
    study: icon('<path d="M12 3l2.2 4.6 5.1.7-3.7 3.6.9 5.1L12 14.6 7.5 17l.9-5.1-3.7-3.6 5.1-.7z"/>'),
    trash: icon('<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7M10 10.5v6M14 10.5v6"/>'),
    copy: icon('<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M5 15V6a1 1 0 0 1 1-1h9"/>'),
    arHint: icon('<path d="M5 8h8M9 5v3c0 3.5-1.8 6-4 7.5M6.5 11.5c1 1.6 2.3 2.8 4 3.5M13.5 19l3.2-8.5L20 19M14.6 16.5h4.2"/>'),
    sound: icon('<path d="M4.5 10v4h3l4.5 3.5v-11L7.5 10zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
    play: icon('<path d="M8 5.5l10 6.5-10 6.5z"/>'),
    pause: icon('<path d="M8 5.5v13M16 5.5v13"/>'),
    stop: icon('<rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/>'),
    close: icon('<path d="M6 6l12 12M18 6L6 18"/>')
  };

  var toastEl = null, toastT = null;
  function toast(msg) {
    if (!toastEl) { toastEl = el("div", "toast-msg"); toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove("show"); }, 3600);
  }

  /* text the tools leave alone: controls, answers not yet shown, the quiz */
  var SKIP = "svg, script, style, .quiz-sec, .sec-end, .pager, .refs, .tally, .plus-tag, .why, input, textarea, [hidden], .type-row, .tt-term, .sl-quote, .an-pill, .fl-ad, .gloss-tools, .chat-ctl, .calc, .bits, .bx, .bxu, .cl, .vp, .nw-stage, .nw-guess, .nw-verdict, .nw-strip, .nw-try, .nw-tool, .pw, .u8-bag, .u8-quick, .u8-leg, .u8-stats, .rc, .cs-head, .cs-pre, .cs-own, .cs-board, .cs-try, .cs-ctrl, .cs-prac, .cs-check, .od, .nm-live, .sx, .vx";
  function textNodes(scope) {
    var w = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, null), out = [], n;
    while ((n = w.nextNode())) if (n.nodeValue && n.parentNode && !n.parentNode.closest(SKIP)) out.push(n);
    return out;
  }

  /* ================================================================== universal admin study notes & reader's own notes
     Personal notes are anchored by section, exact words and occurrence, and synced to the user's own account.
     Universal study notes (admin-only button -> yellow .mn highlight) are saved on the server and rendered for all
     readers identically to built-in study-guide notes. */
  /* the page's subject (see engine/lecture/00-gate.js) */
  var SUBJ = window.FORLAB_SUBJECT || { id: (location.pathname.match(/\/subjects\/(\d{4,10})\//) || [])[1] || "1904102", store: "efc" };
  var SUBJECT = SUBJ.id;
  var NKEY = "forlab:" + SUBJ.store + ":notes-" + L.code + ":state";
  function loadNotes() {
    try { var s = JSON.parse(localStorage.getItem(NKEY) || "null"); if (s && s.items) return s; } catch (e) { /* unreadable */ }
    return { items: {}, resetAt: 0 };
  }
  var notes = loadNotes();
  var studyNotes = [];
  /* notes belong to an account: a guest can select and copy text, but is asked to sign in before adding a note */
  function signedIn() { return !!(window.ForlabAccount && window.ForlabAccount.user()); }
  function isAdmin() { return !!(window.ForlabAccount && window.ForlabAccount.role && window.ForlabAccount.role() === "admin"); }
  function askToSignIn() {
    if (window.ForlabUI && window.ForlabUI.signIn) window.ForlabUI.signIn("Sign in to add notes and highlights.");
    else toast("Sign in to add notes and highlights.");
  }
  function saveNotes() {
    notes.at = Date.now();
    try { localStorage.setItem(NKEY, JSON.stringify(notes)); } catch (e) { /* storage unavailable */ }
    if (window.ForlabAccount) window.ForlabAccount.saveProgress(SUBJ.store, "notes-" + L.code, notes);
  }
  function liveNotes() {
    return Object.keys(notes.items).filter(function (id) { return notes.items[id] && notes.items[id].v; })
      .map(function (id) { var v = notes.items[id].v; return { id: id, s: v.s, q: v.q, n: v.n || 0, t: v.t || "" }; });
  }

  /* Universal study-notes API helper (through the signed-in account: ForlabAccount.call) */
  function snApi(method, suffix, body) {
    var path = "/api/lectures/" + encodeURIComponent(SUBJECT) + "/" + encodeURIComponent(L.code) + "/study-notes" + (suffix || "");
    if (!window.ForlabAccount || !window.ForlabAccount.call) return Promise.resolve({ ok: false, status: 0, json: {} });
    return window.ForlabAccount.call(method, path, body);
  }

  function unwrapSpans(selector) {
    var spans = main.querySelectorAll(selector);
    if (window.ForlabWrap) { window.ForlabWrap.unwrap(spans); return; }
    Array.prototype.forEach.call(spans, function (sp) {
      var p = sp.parentNode;
      while (sp.firstChild) p.insertBefore(sp.firstChild, sp);
      p.removeChild(sp);
      p.normalize();
    });
  }
  function unrender() { unwrapSpans("span.un"); }
  function unrenderStudyNotes() { unwrapSpans("span.mn.mn-live"); }

  function placeAnchor(anchor, make) {
    var scene = document.getElementById("s" + (anchor.s + 1));
    if (!scene) return false;
    var nodes, full, starts, at = -1;
    function readScene(sc) {
      nodes = textNodes(sc); full = ""; starts = [];
      nodes.forEach(function (n) { starts.push(full.length); full += n.nodeValue.replace(/\u2004/g, " "); });
    }
    readScene(scene);
    var from = 0;
    for (var k = 0; k <= (anchor.n || 0); k++) { at = full.indexOf(anchor.q, from); if (at === -1) break; from = at + 1; }
    if (at === -1) at = full.indexOf(anchor.q); /* the text moved a little: fall back to its first occurrence */
    /* the section itself moved (the lecture's sections were reordered): look for the words in the other sections */
    if (at === -1) {
      var all = document.querySelectorAll("section.scene[id^='s']");
      for (var si = 0; si < all.length && at === -1; si++) { if (all[si] === scene) continue; readScene(all[si]); at = full.indexOf(anchor.q); }
    }
    var end = at !== -1 ? at + anchor.q.length : -1;
    /* fallback when minor punctuation/spacing changed (e.g. "octet = 8 bits, in networking" -> "octet=8 bits(networking)") */
    if (at === -1) {
      var normQ = anchor.q.replace(/,\s*in\s+/gi, " ").replace(/[\s,()]+/g, "").toLowerCase();
      if (normQ.length >= 6) {
        var trySections = [scene];
        document.querySelectorAll("section.scene[id^='s']").forEach(function (el) { if (el !== scene) trySections.push(el); });
        for (var ti = 0; ti < trySections.length && at === -1; ti++) {
          readScene(trySections[ti]);
          var normFull = "", idxMap = [];
          for (var fi = 0; fi < full.length; fi++) {
            var ch = full.charAt(fi);
            if (!/[\s,()]/.test(ch)) { normFull += ch.toLowerCase(); idxMap.push(fi); }
          }
          var nAt = normFull.indexOf(normQ);
          if (nAt !== -1) {
            at = idxMap[nAt];
            end = idxMap[nAt + normQ.length - 1] + 1;
            if (full.charAt(end) === ")") end++;
          }
        }
      }
    }
    if (at === -1) return false;
    /* the pieces of text the highlight covers, grouped by paragraph / item / cell: one box for each group, even
       when part of it is bold or italic (ForlabWrap in lecture.js) */
    var groups = [], W = window.ForlabWrap;
    nodes.forEach(function (n, i) {
      var a = Math.max(at, starts[i]) - starts[i], b = Math.min(end, starts[i] + n.nodeValue.length) - starts[i];
      if (b <= a) return;
      var blk = W ? W.blockOf(n.parentNode) : n.parentNode, last = groups[groups.length - 1];
      if (!last || last.blk !== blk) { last = { blk: blk, parts: [] }; groups.push(last); }
      last.parts.push({ n: n, a: a, b: b });
    });
    for (var gi = groups.length - 1; gi >= 0; gi--) {
      var parts = groups[gi].parts, first = parts[0], tail = parts[parts.length - 1];
      if (!parts.some(function (p) { return p.n.nodeValue.slice(p.a, p.b).trim(); })) continue;
      if (W && W.wrap(first.n, first.a, tail.n, tail.b, make())) continue;
      /* fallback: a box per piece */
      for (var pi = parts.length - 1; pi >= 0; pi--) {
        var pc = parts[pi], piece = pc.n.splitText(pc.a);
        piece.splitText(pc.b - pc.a);
        if (!piece.nodeValue.trim()) continue;
        var sp = make();
        piece.parentNode.replaceChild(sp, piece);
        sp.appendChild(piece);
      }
    }
    return true;
  }

  function place(note) {
    return placeAnchor(note, function () {
      var sp = el("span", "un" + (note.t ? " has-note" : ""));
      sp.dataset.id = note.id;
      sp.tabIndex = 0;
      sp.setAttribute("role", "button");
      sp.setAttribute("aria-label", note.t ? "Your note: " + note.t : "Your highlight");
      return sp;
    });
  }

  function placeStudyNote(sn) {
    return placeAnchor(sn, function () {
      /* a study note with no text is a highlight for all students: marked, but with nothing to open (admins can
         still open it to edit or delete it) */
      var sp = el("span", sn.t ? "mn mn-live" : "mn mn-live mn-hl");
      sp.dataset.snId = sn.id;
      sp.dataset.note = esc(sn.t || "").replace(/\n/g, "<br>");
      if (sn.t || isAdmin()) {
        sp.tabIndex = 0;
        sp.setAttribute("role", "button");
        sp.setAttribute("aria-label", sn.q + (sn.t ? " (study note)" : " (highlighted for all students)"));
      }
      return sp;
    });
  }

  var list = null;
  function renderPersonal() {
    unrender();
    var all = signedIn() ? liveNotes() : [], lost = 0;
    all.forEach(function (n) { if (!place(n)) lost++; });
    if (list) {
      list.hidden = !all.length;
      list.innerHTML = "<h2>Your notes</h2><ul>" + all.map(function (n) {
        return "<li><button type='button' data-go='" + n.id + "'><b>" + esc(n.q.length > 46 ? n.q.slice(0, 44) + "…" : n.q) + "</b>" + (n.t ? "<span>" + esc(n.t) + "</span>" : "<span class='hl-only'>highlight</span>") + "</button></li>";
      }).join("") + "</ul>" + (lost ? "<p>" + lost + " could not be placed because the text has changed.</p>" : "");
    }
  }
  function render() {
    unrender();
    unrenderStudyNotes();
    studyNotes.forEach(function (sn) { placeStudyNote(sn); });
    renderPersonal();
  }
  function fetchStudyNotes() {
    if (!signedIn()) {
      studyNotes = [];
      render();
      return;
    }
    snApi("GET", "").then(function (r) {
      if (r && r.ok && r.json && Array.isArray(r.json.notes)) {
        studyNotes = r.json.notes;
        render();
      }
    }).catch(function () { /* non-fatal */ });
  }

  /* what the reader has selected, as an anchor; null when it is not something a note can attach to */
  /* the selection: the browser's, or the one the page keeps after a mouse selection (see ForlabSelection in theme.js) */
  function selectedRange() {
    var sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.rangeCount) return sel.getRangeAt(0);
    return window.ForlabSelection && window.ForlabSelection.range() ? window.ForlabSelection.range() : null;
  }
  function clearSelection() {
    window.getSelection().removeAllRanges();
    if (window.ForlabSelection) window.ForlabSelection.clear();
  }
  var CTX_BLOCK = "td, th, li, p, blockquote, dt, dd, h1, h2, h3, h4, h5, h6";
  var CTX_NESTED_STOP = "td, th, tr, table, tbody, thead, tfoot, li, ul, ol, p, blockquote, dt, dd, h1, h2, h3, h4, h5, h6";
  var CTX_SKIP = SKIP + ", rt, rp, .ntool, #pop, .pop, .arh-card, [role=tooltip], [aria-hidden=true]";
  var CTX_INLINE_RE = /^(SPAN|B|STRONG|I|EM|CODE|MARK|A|RUBY|U|S|SMALL|SUB|SUP|ABBR|KBD|SAMP|VAR|CITE|Q|TIME)$/i;
  var CTX_FORBIDDEN_RE = /^(TABLE|TBODY|THEAD|TFOOT|TR|SECTION|MAIN|ARTICLE|UL|OL|DL)$/i;
  var CTX_MAX = 220;

  /* read-only walk of text nodes inside a single block/cell, skipping injected hints/tooltips and nested blocks */
  function blockTextNodes(scope) {
    var w = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, null), out = [], n;
    while ((n = w.nextNode())) {
      if (!n.nodeValue || !n.parentNode) continue;
      if (n.parentNode.closest(CTX_SKIP)) continue;
      var owner = n.parentNode.closest(CTX_NESTED_STOP);
      if (owner && owner !== scope && scope.contains(owner)) continue;
      out.push(n);
    }
    return out;
  }
  function readBlockWithRange(scope, r) {
    var nodes = blockTextNodes(scope), text = "", selStart = -1, selEnd = -1;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (r && r.intersectsNode(n)) {
        var s = n === r.startContainer ? r.startOffset : 0;
        var e = n === r.endContainer ? r.endOffset : n.nodeValue.length;
        if (e > s) {
          if (selStart === -1) selStart = text.length + s;
          selEnd = text.length + e;
        }
      }
      text += n.nodeValue.replace(/\u2004/g, " ");
    }
    if (selStart !== -1) {
      while (selStart < selEnd && /\s/.test(text.charAt(selStart))) selStart++;
      while (selEnd > selStart && /\s/.test(text.charAt(selEnd - 1))) selEnd--;
      if (selEnd <= selStart) { selStart = -1; selEnd = -1; }
    }
    return { text: text, selStart: selStart, selEnd: selEnd };
  }
  function hasFullSentence(s) {
    var t = s.replace(/\s+/g, " ").trim();
    if (!t) return false;
    var words = t.split(/\s+/).filter(function (w) { return /[A-Za-z]/.test(w); });
    if (words.length < 4) return false;
    return /(?:^|[^A-Za-z])[A-Za-z]{2,}[.!?](?:\s|$|["'”’)\]])/.test(t);
  }
  function isSentenceEnd(str, idx) {
    var ch = str.charAt(idx);
    if (ch === "\n") return true;
    if (ch !== "." && ch !== "!" && ch !== "?") return false;
    var after = str.slice(idx + 1);
    if (after && !/^["'”’)\]]*(?:\s|$)/.test(after)) return false;
    if (ch === "." && /(?:^|[\s.(])[A-Za-z]$/.test(str.slice(0, idx))) return false;
    return true;
  }
  function trimLeftBoundary(s, maxLen) {
    if (s.length <= maxLen) return s;
    if (maxLen <= 0) return "";
    var cut = s.length - maxLen;
    if (cut > 0 && !/\s/.test(s.charAt(cut - 1)) && !/\s/.test(s.charAt(cut))) {
      var nextWs = s.slice(cut).search(/\s/);
      if (nextWs === -1) return "";
      cut += nextWs;
    }
    return s.slice(cut).replace(/^(?:\s+|—\s*|–\s*|-\s+|[,;:]\s*)+/, "");
  }
  function trimRightBoundary(s, maxLen) {
    if (s.length <= maxLen) return s;
    if (maxLen <= 0) return "";
    var cut = maxLen;
    if (cut < s.length && !/\s/.test(s.charAt(cut - 1)) && !/\s/.test(s.charAt(cut))) {
      var lastWs = s.slice(0, cut).search(/\s+\S*$/);
      if (lastWs === -1) return "";
      cut = lastWs;
    }
    return s.slice(0, cut).replace(/(?:\s+|\s*—|\s*–|\s+-|[,;:])+$/, "");
  }
  function capContext(left, inner, right, maxLen) {
    left = left.replace(/^\s+/, "");
    right = right.replace(/\s+$/, "");
    var budget = maxLen - (inner.length + 2);
    if (budget <= 0) return "«" + inner + "»";
    if (left.length + right.length > budget) {
      var half = Math.floor(budget / 2);
      var leftCap = Math.min(left.length, half);
      var rightCap = Math.min(right.length, budget - leftCap);
      if (rightCap < budget - leftCap) leftCap = Math.min(left.length, budget - rightCap);
      left = trimLeftBoundary(left, leftCap);
      right = trimRightBoundary(right, rightCap);
    }
    return (left + "«" + inner + "»" + right).replace(/\s+/g, " ").trim();
  }
  function sentenceContext(text, selStart, selEnd, maxLen) {
    var sStart = selStart, sEnd = selEnd;
    while (sStart > 0 && !isSentenceEnd(text, sStart - 1)) sStart--;
    while (sStart < selStart && /[\s"'”’)\]]/.test(text.charAt(sStart))) sStart++;
    while (sEnd < text.length && !isSentenceEnd(text, sEnd)) sEnd++;
    if (sEnd < text.length && /[.!?]/.test(text.charAt(sEnd))) sEnd++;
    var left = text.slice(sStart, selStart).replace(/\s+/g, " ");
    var inner = text.slice(selStart, selEnd).replace(/\s+/g, " ").trim();
    var right = text.slice(selEnd, sEnd).replace(/\s+/g, " ");
    return capContext(left, inner, right, maxLen);
  }
  function extractArContext(scene, r, startNode, endNode) {
    var sEl = startNode && startNode.parentNode, eEl = endNode && endNode.parentNode;
    if (!sEl || !eEl || !sEl.closest || !eEl.closest) return "";
    var sBlock = sEl.closest(CTX_BLOCK);
    if (sBlock && !scene.contains(sBlock)) sBlock = null;
    if (sBlock) {
      if (sBlock.tagName === "TD" || sBlock.tagName === "TH") {
        var eBlock = eEl.closest(CTX_BLOCK);
        var cellInfo = readBlockWithRange(sBlock, r);
        if (eBlock === sBlock && cellInfo.selStart !== -1 && hasFullSentence(cellInfo.text)) {
          return sentenceContext(cellInfo.text, cellInfo.selStart, cellInfo.selEnd, CTX_MAX);
        }
        var tr = sBlock.closest("tr");
        if (!tr || !scene.contains(tr)) {
          return cellInfo.selStart !== -1 ? sentenceContext(cellInfo.text, cellInfo.selStart, cellInfo.selEnd, CTX_MAX) : "";
        }
        if (eEl.closest("tr") !== tr) return "";
        var cells = Array.prototype.filter.call(tr.querySelectorAll("th, td"), function (c) {
          return c.closest("tr") === tr;
        });
        var infos = cells.map(function (c) { return readBlockWithRange(c, r); });
        var firstSel = -1, lastSel = -1;
        for (var ci = 0; ci < infos.length; ci++) {
          if (infos[ci].selStart !== -1) {
            if (firstSel === -1) firstSel = ci;
            lastSel = ci;
          }
        }
        if (firstSel === -1) return "";
        var parts = [];
        for (var cj = 0; cj < infos.length; cj++) {
          var info = infos[cj], t = info.text, piece;
          if (cj === firstSel && cj === lastSel) {
            piece = t.slice(0, info.selStart) + "«" + t.slice(info.selStart, info.selEnd) + "»" + t.slice(info.selEnd);
          } else if (cj === firstSel) {
            piece = t.slice(0, info.selStart) + "«" + t.slice(info.selStart);
          } else if (cj === lastSel) {
            piece = t.slice(0, info.selEnd) + "»" + t.slice(info.selEnd);
          } else {
            piece = t;
          }
          piece = piece.replace(/\s+/g, " ").trim();
          if (piece) parts.push(piece);
        }
        var joined = parts.join(" — ");
        var openAt = joined.indexOf("«"), closeAt = joined.indexOf("»", openAt + 1);
        if (openAt === -1 || closeAt === -1) return "";
        return capContext(joined.slice(0, openAt), joined.slice(openAt + 1, closeAt), joined.slice(closeAt + 1), CTX_MAX);
      }
      if (eEl.closest(CTX_BLOCK) !== sBlock) return "";
      var bInfo = readBlockWithRange(sBlock, r);
      if (bInfo.selStart === -1) return "";
      return sentenceContext(bInfo.text, bInfo.selStart, bInfo.selEnd, CTX_MAX);
    }
    var cur = sEl;
    while (cur && cur !== scene && CTX_INLINE_RE.test(cur.tagName)) cur = cur.parentNode;
    if (!cur || cur === scene || !scene.contains(cur) || CTX_FORBIDDEN_RE.test(cur.tagName)) return "";
    if (cur.querySelector && cur.querySelector(CTX_NESTED_STOP)) return "";
    if (!cur.contains(eEl)) return "";
    var lInfo = readBlockWithRange(cur, r);
    if (lInfo.selStart === -1) return "";
    return sentenceContext(lInfo.text, lInfo.selStart, lInfo.selEnd, CTX_MAX);
  }

  function isPartialWord(scene, r, startNode, endNode) {
    var sEl = startNode && startNode.parentNode, eEl = endNode && endNode.parentNode;
    if (!sEl || !eEl) return false;
    var sScope = sEl.closest ? sEl.closest(CTX_BLOCK) : null;
    if (!sScope || !scene.contains(sScope)) sScope = sEl;
    var eScope = eEl.closest ? eEl.closest(CTX_BLOCK) : null;
    if (!eScope || !scene.contains(eScope)) eScope = eEl;
    var sInfo = readBlockWithRange(sScope, r);
    if (sInfo.selStart !== -1 && sInfo.selStart > 0 &&
        /[A-Za-z]/.test(sInfo.text.charAt(sInfo.selStart - 1)) &&
        /[A-Za-z]/.test(sInfo.text.charAt(sInfo.selStart))) return true;
    var eInfo = eScope === sScope ? sInfo : readBlockWithRange(eScope, r);
    if (eInfo.selEnd !== -1 && eInfo.selEnd < eInfo.text.length &&
        /[A-Za-z]/.test(eInfo.text.charAt(eInfo.selEnd - 1)) &&
        /[A-Za-z]/.test(eInfo.text.charAt(eInfo.selEnd))) return true;
    return false;
  }

  function anchorFromSelection() {
    var r = selectedRange();
    if (!r || r.collapsed) return null;
    var startEl = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentNode;
    var endEl = r.endContainer.nodeType === 1 ? r.endContainer : r.endContainer.parentNode;
    var scene = startEl && startEl.closest ? startEl.closest(".scene") : null;
    if (!scene || !endEl.closest || endEl.closest(".scene") !== scene) return null;
    /* buttons and flip cards (job roles, flashcards) are controls, not text to note or highlight */
    if (startEl.closest("button, .ro-card, .rc-card, .fc-3d") || endEl.closest("button, .ro-card, .rc-card, .fc-3d")) return null;
    var nodes = textNodes(scene), full = "", raw = "", a = -1, b = -1, firstNode = null, lastNode = null;
    nodes.forEach(function (n) {
      if (r.intersectsNode(n)) {
        var s = n === r.startContainer ? r.startOffset : 0, e = n === r.endContainer ? r.endOffset : n.nodeValue.length;
        if (e > s) {
          if (a === -1) { a = full.length + s; firstNode = n; }
          b = full.length + e;
          lastNode = n;
        }
      }
      full += n.nodeValue.replace(/\u2004/g, " ");
      raw += n.nodeValue;
    });
    if (a === -1) return null;
    while (a < b && /\s/.test(full.charAt(a))) a++;
    while (b > a && /\s/.test(full.charAt(b - 1))) b--;
    var q = full.slice(a, b);
    if (q.length < 1 || q.length > 400) return q.length > 400 ? { tooLong: true } : null;
    var n = 0, i = full.indexOf(q);
    while (i !== -1 && i < a) { n++; i = full.indexOf(q, i + 1); }
    var partialWord = isPartialWord(scene, r, firstNode, lastNode);
    /* capture surrounding context clamped to semantic block / single table row */
    var ctx = partialWord ? "" : extractArContext(scene, r, firstNode, lastNode);
    var mnEl = startEl.closest ? startEl.closest(".mn[data-note]") : null;
    var mnNote = mnEl && mnEl.dataset.note ? mnEl.dataset.note.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").trim() : "";
    /* raw keeps the page's own spacing, so copied text carries the reader's marks */
    return { s: +scene.dataset.i, q: q, raw: raw.slice(a, b), n: n, ctx: ctx, mnNote: mnNote, partialWord: partialWord, rect: r.getBoundingClientRect() };
  }

  /* one floating card, used as the selection toolbar, the note viewer and the editor */
  var card = el("div", "ntool");
  card.hidden = true;
  document.body.appendChild(card);
  var cardFor = null, shownAt = 0;
  function showCard(html, rect, kind) {
    card.innerHTML = html;
    card.dataset.kind = kind;
    card.hidden = false;
    var w = card.offsetWidth, h = card.offsetHeight, vw = document.documentElement.clientWidth;
    var x = Math.max(8, Math.min(rect.left + rect.width / 2 - w / 2, vw - w - 8));
    var above = rect.top - h - 10 > 58;
    card.style.left = (x + window.scrollX) + "px";
    card.style.top = ((above ? rect.top - h - 8 : rect.bottom + 8) + window.scrollY) + "px";
    shownAt = window.scrollY;
  }
  function hideCard() { card.hidden = true; card.innerHTML = ""; cardFor = null; }
  function newId() { return "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function toolbar(anchor) {
    cardFor = { anchor: anchor };
    var isArPage = /^ar(-|$)/i.test(document.documentElement.getAttribute("lang") || "");
    var arBtn = !isArPage && !anchor.partialWord && /[A-Za-z]/.test(anchor.q || "")
      ? "<button type='button' class='ntool-ar' data-a='ar-hint' title='Show Arabic meaning'>" + I.arHint + "AR Hint</button>"
      : "";
    var snBtn = isAdmin()
      ? "<button type='button' class='ntool-sn' data-a='study-note' title='Highlight this for all students, with or without a note'>" + I.study + "For all</button>"
      : "";
    showCard("<button type='button' data-a='note'>" + I.pencil + "Add note</button>" +
      "<button type='button' data-a='mark'>" + I.marker + "Highlight</button>" +
      arBtn +
      snBtn +
      "<button type='button' data-a='copy'>" + I.copy + "Copy</button>", anchor.rect, "bar");
  }
  function gTranslate(text, rejectSpellFix) {
    var gUrl = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ar&dt=t&dt=qc&q=" + encodeURIComponent(text);
    return fetch(gUrl).then(function (r) { if (!r.ok) throw new Error("g"); return r.json(); }).then(function (d) {
      if (rejectSpellFix && d && d[7] && d[7][1] && !/\s/.test(text)) {
        var fix = String(d[7][1]).replace(/<[^>]+>/g, "").trim().toLowerCase();
        var orig = text.trim().toLowerCase();
        var brit = orig.replace(/is(e|ed|es|ing|ation)$/, "iz$1").replace(/our$/, "or");
        if (fix && fix !== orig && fix !== brit) {
          var err = new Error("incomplete");
          err.code = "incomplete";
          throw err;
        }
      }
      var segs = Array.isArray(d && d[0]) ? d[0] : [];
      var out = segs.map(function (s) { return s && s[0] ? s[0] : ""; }).join("").trim()
        .replace(/يضعط/g, "يضغط").replace(/تضعط/g, "تضغط").replace(/اضعط/g, "اضغط");
      if (!out) throw new Error("empty");
      return out;
    });
  }
  function translateEnToAr(text, ctx, mnNote) {
    var hasCtx = ctx && ctx.indexOf("«") !== -1 && ctx.length > text.length + 4;
    var mainP = hasCtx
      ? gTranslate(ctx, false).then(function (fullAr) {
          var m = fullAr.match(/«([^»]+)»/) || fullAr.match(/"([^"]+)"/);
          if (m && m[1]) return { ar: m[1].trim(), mean: "", source: "translate" };
          return gTranslate(text, true).then(function (wAr) { return { ar: wAr, mean: "", source: "translate" }; });
        })
      : gTranslate(text, true).then(function (wAr) { return { ar: wAr, mean: "", source: "translate" }; });
    if (mnNote) {
      return Promise.all([mainP, gTranslate(mnNote, false).catch(function () { return ""; })]).then(function (arr) {
        var res = arr[0];
        if (arr[1]) res.mean = arr[1];
        return res;
      });
    }
    return mainP.catch(function (err) {
      if (err && err.code === "incomplete") throw err;
      var mUrl = "https://api.mymemory.translated.net/get?q=" + encodeURIComponent(text) + "&langpair=en|ar";
      return fetch(mUrl).then(function (r) { if (!r.ok) throw new Error("m"); return r.json(); }).then(function (d) {
        var out = d && d.responseData && d.responseData.translatedText ? String(d.responseData.translatedText).trim() : "";
        if (!out) throw new Error("empty");
        return { ar: out, mean: "", source: "translate" };
      });
    });
  }
  function showArHint(anchor) {
    var q = String((anchor && (anchor.raw || anchor.q)) || "").trim().replace(/\s+/g, " ");
    var preview = q.length > 64 ? q.slice(0, 62) + "…" : q;
    var reqId = newId();
    cardFor = { anchor: anchor, arReqId: reqId };
    showCard(
      "<div class='ntool-ar-head'>" + I.arHint + "<span>AR Hint</span></div>" +
      "<div class='ntool-ar-src'>“" + esc(preview) + "”</div>" +
      "<div class='ntool-ar-body' dir='rtl' lang='ar'>" + (anchor && anchor.partialWord ? "حدد كلمة كاملة للترجمة." : "جارٍ الترجمة…") + "</div>" +
      "<div class='ntool-row'><button type='button' data-a='ar-copy' disabled>Copy</button><button type='button' data-a='cancel'>Close</button></div>",
      anchor.rect, "ar-hint"
    );
    if (anchor && anchor.partialWord) return;
    var dictP = window.ForlabARHints && typeof window.ForlabARHints.lookup === "function"
      ? window.ForlabARHints.lookup(q)
      : Promise.resolve(null);
    dictP.then(function (res) {
      if (res && res.ar) return res;
      return translateEnToAr(q, anchor && anchor.ctx, anchor && anchor.mnNote);
    }).then(function (res) {
      if (card.hidden || !cardFor || cardFor.arReqId !== reqId) return;
      var body = card.querySelector(".ntool-ar-body"), cp = card.querySelector("[data-a='ar-copy']");
      if (!body) return;
      cardFor.arText = res.ar + (res.mean ? " — " + res.mean : "");
      body.innerHTML = "<div class='ntool-ar-main'>" + esc(res.ar) + "</div>" +
        (res.mean ? "<div class='ntool-ar-mean'>" + esc(res.mean) + "</div>" : "");
      if (cp) cp.disabled = false;
    }).catch(function (err) {
      if (card.hidden || !cardFor || cardFor.arReqId !== reqId) return;
      var body = card.querySelector(".ntool-ar-body");
      if (body) {
        body.textContent = err && err.code === "incomplete"
          ? "الكلمة غير مكتملة أو غير معروفة."
          : "Could not load Arabic meaning. Check your connection.";
      }
    });
  }
  function editor(id, anchor, rect) {
    var existing = id && notes.items[id] && notes.items[id].v;
    cardFor = { id: id, anchor: anchor, rect: rect };
    showCard("<label>" + (existing && existing.t ? "Edit your note" : "Your note") + "<textarea maxlength='500' rows='3' placeholder='Write a note about this text'></textarea></label>" +
      "<div class='ntool-row'><button type='button' class='pri' data-a='save'>Save</button><button type='button' data-a='cancel'>Cancel</button></div>", rect, "edit");
    var ta = card.querySelector("textarea");
    ta.value = existing ? existing.t || "" : "";
    ta.focus();
  }
  function studyNoteEditor(existingSn, anchor, rect) {
    var q = existingSn ? existingSn.q : anchor.q;
    var preview = q.length > 64 ? q.slice(0, 62) + "…" : q;
    cardFor = { snId: existingSn ? existingSn.id : null, anchor: anchor, rect: rect };
    showCard(
      "<div class='ntool-sn-head'>" + I.study + "<span>" + (existingSn ? "Edit · all students" : "Highlight for all students") + "</span></div>" +
      "<div class='ntool-sn-quote'>“" + esc(preview) + "”</div>" +
      "<label>Study note <span class='ntool-opt'>(optional)</span><textarea maxlength='3000' rows='3' placeholder='Leave empty to highlight only, or write a note everyone can open'></textarea></label>" +
      "<div class='ntool-row'><button type='button' class='pri pri-sn' data-a='sn-save'></button><button type='button' data-a='cancel'>Cancel</button></div>",
      rect, "sn-edit"
    );
    var ta = card.querySelector("textarea"), go = card.querySelector("[data-a='sn-save']");
    ta.value = existingSn ? existingSn.t || "" : "";
    /* the button says what will happen: a plain highlight, or a highlight with a note */
    function label() { go.textContent = ta.value.trim() ? (existingSn ? "Update note" : "Publish note") : (existingSn ? "Save as highlight" : "Highlight"); }
    ta.addEventListener("input", label);
    label();
    ta.focus();
  }
  function viewer(span) {
    var id = span.dataset.id, v = notes.items[id] && notes.items[id].v;
    if (!v) return;
    cardFor = { id: id, rect: span.getBoundingClientRect() };
    showCard((v.t ? "<p>" + esc(v.t).replace(/\n/g, "<br>") + "</p>" : "<p class='muted'>Highlight, no note yet.</p>") +
      "<div class='ntool-row'><button type='button' data-a='edit'>" + I.pencil + (v.t ? "Edit" : "Add note") + "</button><button type='button' data-a='delete'>" + I.trash + "Delete</button></div>", cardFor.rect, "view");
  }
  function put(id, anchor, text) {
    var v = id && notes.items[id] && notes.items[id].v ? notes.items[id].v : { s: anchor.s, q: anchor.q, n: anchor.n };
    v.t = text;
    notes.items[id || newId()] = { v: v, at: Date.now() };
    saveNotes(); renderPersonal();
  }

  /* Admin Edit / Delete actions injected into the #pop tooltip for live universal study notes */
  window.ForlabStudyNotePop = function (pop, span, hidePop) {
    if (!isAdmin()) return;
    var snId = span.dataset.snId;
    var sn = studyNotes.filter(function (x) { return x.id === snId; })[0];
    if (!sn) return;
    var row = el("div", "pop-admin",
      "<button type='button' data-sn-act='edit'>" + I.pencil + (sn.t ? "Edit" : "Add note") + "</button>" +
      "<button type='button' class='danger' data-sn-act='delete'>" + I.trash + "Delete</button>");
    row.addEventListener("click", function (ev) {
      var bt = ev.target.closest ? ev.target.closest("[data-sn-act]") : null;
      if (!bt) return;
      ev.preventDefault();
      ev.stopPropagation();
      var act = bt.dataset.snAct;
      var rect = span.getBoundingClientRect();
      if (act === "edit") {
        hidePop(true);
        studyNoteEditor(sn, null, rect);
      } else if (act === "delete") {
        bt.disabled = true;
        bt.textContent = "Deleting…";
        snApi("DELETE", "/" + encodeURIComponent(snId)).then(function (r) {
          if (r && r.ok) {
            studyNotes = studyNotes.filter(function (x) { return x.id !== snId; });
            hidePop(true);
            render();
            toast("Universal study note deleted");
          } else {
            bt.disabled = false;
            bt.innerHTML = I.trash + "Delete";
            toast((r && r.json && r.json.error) || "Could not delete study note");
          }
        }).catch(function () {
          bt.disabled = false;
          bt.innerHTML = I.trash + "Delete";
          toast("Could not delete study note");
        });
      }
    });
    pop.appendChild(row);
  };

  card.addEventListener("mousedown", function (e) { if (e.target.tagName !== "TEXTAREA") e.preventDefault(); }); /* keep the selection */
  card.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-a]") : null;
    if (!b || !cardFor) return;
    var a = b.dataset.a, c = cardFor;
    if ((a === "note" || a === "mark" || a === "study-note") && !signedIn()) { hideCard(); askToSignIn(); }
    else if (a === "note") editor(null, c.anchor, c.anchor.rect);
    else if (a === "mark") { put(null, c.anchor, ""); clearSelection(); hideCard(); }
    else if (a === "ar-hint") { showArHint(c.anchor); }
    else if (a === "ar-copy") {
      if (!c.arText) return;
      var doneAr = function () { toast("Copied"); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(c.arText).then(doneAr, function () { toast("Could not copy"); });
    }
    else if (a === "study-note") {
      if (!isAdmin()) { hideCard(); toast("Admin role required."); return; }
      studyNoteEditor(null, c.anchor, c.anchor.rect);
    }
    else if (a === "sn-save") {
      var ta = card.querySelector("textarea");
      var text = ta ? ta.value.trim() : "";
      var oldLabel = b.textContent;
      b.disabled = true;
      b.textContent = "Saving…";
      var req = c.snId
        ? snApi("PUT", "/" + encodeURIComponent(c.snId), { t: text })
        : snApi("POST", "", { s: c.anchor.s, q: c.anchor.q, n: c.anchor.n, t: text });
      req.then(function (r) {
        if (r && r.ok && r.json && r.json.note) {
          var saved = r.json.note;
          if (c.snId) {
            studyNotes = studyNotes.map(function (x) { return x.id === saved.id ? saved : x; });
          } else {
            studyNotes.push(saved);
          }
          clearSelection();
          hideCard();
          render();
          toast(text ? (c.snId ? "Study note updated" : "Study note published for all students") : "Highlighted for all students");
        } else {
          b.disabled = false;
          b.textContent = oldLabel;
          toast((r && r.json && r.json.error) || "Could not save study note");
        }
      }).catch(function () {
        b.disabled = false;
        b.textContent = oldLabel;
        toast("Could not save study note");
      });
    }
    else if (a === "copy") {
      var done = function () { toast("Copied"); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(c.anchor.raw || c.anchor.q).then(done, function () { toast("Could not copy"); });
      else { window.FORLAB_COPYING = true; try { document.execCommand("copy"); done(); } catch (err) { toast("Could not copy"); } window.FORLAB_COPYING = false; }
      hideCard();
    }
    else if (a === "save") { var t = card.querySelector("textarea").value.trim(); put(c.id, c.anchor, t); clearSelection(); hideCard(); }
    else if (a === "cancel") hideCard();
    else if (a === "edit") editor(c.id, null, c.rect);
    else if (a === "delete") { notes.items[c.id] = { v: null, at: Date.now() }; saveNotes(); renderPersonal(); hideCard(); }
  });
  card.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { e.stopPropagation(); hideCard(); clearSelection(); }
    else if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && card.dataset.kind === "edit") card.querySelector("[data-a=save]").click();
    else if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && card.dataset.kind === "sn-edit") card.querySelector("[data-a=sn-save]").click();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !card.hidden) { e.stopPropagation(); hideCard(); clearSelection(); }
  });

  function offerForSelection() {
    if ((card.dataset.kind === "edit" || card.dataset.kind === "sn-edit") && !card.hidden) return;
    var a = anchorFromSelection();
    if (!a) { if (!card.hidden && card.dataset.kind === "bar") hideCard(); return; }
    if (a.tooLong) { if (!card.hidden && card.dataset.kind === "bar") hideCard(); toast("Select a shorter passage (up to 400 characters) to copy it or add a note."); return; }
    toolbar(a);
  }
  document.addEventListener("mouseup", function (e) { if (!card.contains(e.target)) setTimeout(offerForSelection, 0); });
  document.addEventListener("touchend", function (e) { if (!card.contains(e.target)) setTimeout(offerForSelection, 250); });
  /* the page took over a selection (see ForlabSelection in theme.js), or cleared it: offer or hide */
  window.addEventListener("forlab:selection", function () {
    if (window.ForlabSelection && window.ForlabSelection.range()) offerForSelection();
    else if (!card.hidden && card.dataset.kind === "bar") hideCard();
  });
  document.addEventListener("keyup", function (e) { if (e.shiftKey && !card.contains(e.target)) offerForSelection(); });
  document.addEventListener("mousedown", function (e) { if (!card.hidden && !card.contains(e.target) && !(e.target.closest && e.target.closest("span.un"))) hideCard(); });
  /* the page's own menu on a selection or on one of the reader's notes, instead of the browser's */
  main.addEventListener("contextmenu", function (e) {
    var span = e.target.closest ? e.target.closest("span.un") : null, a = anchorFromSelection();
    if (a && !a.tooLong) { e.preventDefault(); toolbar(a); }
    else if (span) { e.preventDefault(); viewer(span); }
  });
  main.addEventListener("click", function (e) {
    var span = e.target.closest ? e.target.closest("span.un") : null;
    if (span && window.getSelection().isCollapsed) { e.stopPropagation(); viewer(span); }
  });
  /* hovering one of the reader's notes shows it; it goes away again when the pointer leaves both the text and the card */
  var leaveT = null;
  main.addEventListener("mouseover", function (e) {
    var span = e.target.closest ? e.target.closest("span.un") : null;
    if (span) clearTimeout(leaveT);
    if (span && card.hidden && window.getSelection().isCollapsed) viewer(span);
  });
  function leaveSoon() { clearTimeout(leaveT); leaveT = setTimeout(function () { if (!card.hidden && card.dataset.kind === "view" && !card.contains(document.activeElement)) hideCard(); }, 320); }
  main.addEventListener("mouseout", function (e) { if (e.target.closest && e.target.closest("span.un")) leaveSoon(); });
  card.addEventListener("mouseenter", function () { clearTimeout(leaveT); });
  card.addEventListener("mouseleave", function () { if (card.dataset.kind === "view") leaveSoon(); });
  main.addEventListener("keydown", function (e) {
    var span = e.target.classList && e.target.classList.contains("un") ? e.target : null;
    if (span && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); viewer(span); var f = card.querySelector("button"); if (f) f.focus(); }
  });
  /* the card belongs to a place on the page: it closes once the reader has scrolled well away from it */
  window.addEventListener("scroll", function () { if (!card.hidden && card.dataset.kind !== "edit" && card.dataset.kind !== "sn-edit" && Math.abs(window.scrollY - shownAt) > 80) hideCard(); }, { passive: true });

  var side = document.getElementById("side");
  if (side) {
    list = el("div", "my-notes");
    list.hidden = true;
    side.appendChild(list);
    list.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-go]") : null;
      if (!b) return;
      var span = main.querySelector("span.un[data-id='" + b.dataset.go + "']");
      if (span) { document.body.classList.remove("menu-open"); span.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" }); span.focus({ preventScroll: true }); }
      else toast("That note's text is no longer in the lecture.");
    });
  }
  window.addEventListener("forlab:progress", function () { notes = loadNotes(); renderPersonal(); });
  window.addEventListener("forlab:account", function () { notes = loadNotes(); hideCard(); fetchStudyNotes(); });
  renderPersonal();
  fetchStudyNotes();

  /* ================================================================== voice
     A reading tutor. In voice mode, click or tap any text (or press and hold it on a phone) to hear the lecture
     from there: to the end of the section, then on through the next sections. Enter reads the outlined text.
     Text is first rewritten for the ear: course codes are read digit by digit, gaps become pauses, abbreviations
     are said in full, and practice questions are asked the way a tutor asks them. It speaks with the natural
     (neural) voice from the Forlab server when one is set up, and otherwise with the best voice on the device;
     either way the pace and tone change with the kind of text: titles, explanations, questions, answers. */
  var bar = document.querySelector(".bar-in"), menuBtn = document.getElementById("menuBtn");
  var synth = window.speechSynthesis || null;
  var AC = window.AudioContext || window.webkitAudioContext || null;
  var acct = window.ForlabAccount && window.ForlabAccount.call ? window.ForlabAccount : null;
  var neural = !!(acct && AC); /* until the server says it has no natural voice */
  var touch = !!(window.matchMedia && window.matchMedia("(hover: none)").matches);
  var voiceBtn = el("button", "bar-btn", I.sound + "<span class='hide-s'>Voice</span>");
  voiceBtn.type = "button"; voiceBtn.id = "voiceBtn"; voiceBtn.setAttribute("aria-label", "Voice");
  voiceBtn.setAttribute("aria-pressed", "false");
  voiceBtn.title = "Voice: hear the lecture read aloud";
  if (bar) bar.insertBefore(voiceBtn, menuBtn);
  /* The voices are English, and the text is rewritten for an English ear (numbers, codes, abbreviations). On the
     pages of an Arabic subject there is no reading aloud until it has a voice of its own: no button, and the
     tutorials hear "nothing can be said" (ready() false, say() ends at once), as on a device without voices. */
  var NO_VOICE = SUBJ.lang === "ar";
  if (NO_VOICE) voiceBtn.hidden = true;

  /* what can be read: whole practice questions and quiz cards are one piece each */
  var UNIT = ".pick-item, .qcard, .stat, .scene-kicker, h1, h2, h3, h4, p, li, td, th, dd, figcaption, .bubble, .chip, .qt, .ans, .toast, .layer, .gcard";
  var VSKIP = "svg, script, style, .op, .sec-end, .pager, .refs, .tally, .plus-tag, input, textarea, [hidden], .gloss-tools, .chat-ctl, .calc, .bits, .bx, .bxu, .vp, .nw-stage, .nw-guess, .nw-verdict, .nw-strip, .nw-try, .nw-tool, .pw, .u8, .rc, .cs, .eyebrow, .qintro, .pips, .od, .nm-live, .sx, .vx";
  var TAPPABLE = "a, button, input, select, textarea, label, summary, [role=button], .mn, span.un, .opt, .qopt, .ntool, .find";
  var VR_KEY = "forlab:voice-rate";
  function readRate() {
    if (window.ForlabCookies && window.ForlabCookies.getVoice) return window.ForlabCookies.getVoice().rate;
    try { var r = Number(localStorage.getItem(VR_KEY)); return [0.85, 1, 1.25, 1.5].indexOf(r) !== -1 ? r : 1; } catch (e) { return 1; }
  }
  var on = false, target = null, queue = [], flow = null, current = null, paused = false, rate = readRate(), voice = null;
  /* the voice: male (the default) or female, kept across .forlab.me via cookie and shared with tutorials */
  var VG_KEY = "forlab:voice";
  function readGender() {
    if (window.ForlabCookies && window.ForlabCookies.getVoice) return window.ForlabCookies.getVoice().gender;
    try { return localStorage.getItem(VG_KEY) === "female" ? "female" : "male"; } catch (e) { return "male"; }
  }
  var gender = readGender(), whenDone = null;
  var ctx = null, source = null, gen = 0, audioCache = new Map(), quietUntil = 0;
  var ctl = el("div", "voice-ctl");
  ctl.hidden = true;
  ctl.setAttribute("role", "group");
  ctl.setAttribute("aria-label", "Voice controls");
  ctl.innerHTML = "<span class='voice-tip'>" + (touch ? "Tap or hold any text to listen from there" : "Click any text to listen from there") + "</span>" +
    "<button type='button' data-v='section' title='Read this section from the top'>" + I.play + "<span>Section</span></button>" +
    "<button type='button' data-v='pause' title='Pause or resume' disabled>" + I.pause + "</button>" +
    "<button type='button' data-v='stop' title='Stop' disabled>" + I.stop + "</button>" +
    "<button type='button' data-v='rate' title='Reading speed'>1×</button>" +
    "<button type='button' data-v='who' title='Male or female voice'></button>" +
    "<button type='button' data-v='off' title='Turn voice off'>" + I.close + "</button>";
  document.body.appendChild(ctl);

  /* ---- the device voice, used when the natural voice is not available */
  function pickVoice() {
    if (!synth) return;
    var all = synth.getVoices().filter(function (v) { return /^en[-_]/i.test(v.lang) || v.lang === "en"; });
    if (!all.length) return;
    function score(v) {
      var s = 0, n = v.name;
      if (/natural|neural|online|premium|enhanced|siri/i.test(n)) s += 60;
      if (/google/i.test(n)) s += 35;
      if (/(ava|aria|jenny|emma|sonia|libby|ryan|guy|andrew|brian|samantha|daniel|karen|serena|moira|tessa)/i.test(n)) s += 20;
      /* the reader's choice of a male or a female voice counts for more than anything but a robotic sound */
      var male = /\b(male|man)\b|guy|andrew|brian|ryan|daniel|christopher|eric|davis|tony|jason|roger|steffan|thomas|oliver|aaron|alex\b|rishi|arthur|george|david|mark/i.test(n);
      var female = /female|woman|ava|aria|jenny|emma|sonia|libby|samantha|karen|serena|moira|tessa|zira|susan|hazel|michelle|natasha|sara\b|victoria|allison|catherine/i.test(n);
      if (gender === "male" ? male && !female : female && !/\bmale\b/i.test(n.replace(/female/ig, ""))) s += 70;
      if (/en[-_]US/i.test(v.lang)) s += 6; else if (/en[-_]GB/i.test(v.lang)) s += 5;
      if (v.localService === false) s += 4;
      if (/microsoft (david|zira|mark|hazel|george)\b/i.test(n) && !/online|natural/i.test(n)) s -= 25; /* the old robotic Windows voices */
      if (/espeak|compact|eloquence|fred|albert|zarvox|bad news|bells|boing|bubbles|cellos|whisper|trinoids|junior|ralph/i.test(n)) s -= 60;
      return s;
    }
    voice = all.sort(function (a, b) { return score(b) - score(a); })[0];
  }
  if (synth) { pickVoice(); if (synth.addEventListener) synth.addEventListener("voiceschanged", pickVoice); }

  /* ---- text for the ear */
  var ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
  function clean(node) {
    if (!node) return "";
    /* a part that says how it should be spoken (data-say, e.g. the steps of the conversion labs) is read that way */
    if (node.dataset && node.dataset.say) return node.dataset.say;
    var c = node.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll("[data-say]"), function (x) { x.parentNode.replaceChild(document.createTextNode(" " + x.dataset.say + " "), x); });
    /* a line break is a gap between words ("digit.<br><br>Example" must not run together) */
    Array.prototype.forEach.call(c.querySelectorAll("br"), function (x) { x.parentNode.replaceChild(document.createTextNode(" "), x); });
    /* a superscript number right after a number is a power (10<sup>9</sup>): keep it as ⁹ so it is read "to the power
       of 9"; any other superscript is a footnote mark and is left out */
    Array.prototype.forEach.call(c.querySelectorAll("sup"), function (x) {
      var before = x.previousSibling, num = x.textContent.trim();
      if (/^\d{1,3}$/.test(num) && before && before.nodeType === 3 && /\d$/.test(before.nodeValue)) x.parentNode.replaceChild(document.createTextNode(num.split("").map(function (d) { return "⁰¹²³⁴⁵⁶⁷⁸⁹".charAt(+d); }).join("")), x);
    });
    /* a reading text's paragraph number (the small 3 before a paragraph) is said as its own sentence, with a pause,
       not run into the first words ("three binary numbers…") */
    Array.prototype.forEach.call(c.querySelectorAll("span.pn"), function (x) {
      var n = x.textContent.trim();
      x.parentNode.replaceChild(document.createTextNode(/^\d{1,2}$/.test(n) ? "Paragraph " + n + ". " : ""), x);
    });
    Array.prototype.forEach.call(c.querySelectorAll("svg, .tog, .n, .fc-n, .gn, .plus-tag, button, .ga, .who, sup, .ref-code, .k"), function (x) { x.parentNode.removeChild(x); });
    return c.textContent.replace(/[✎ ]/g, function (ch) { return ch === " " ? " " : ""; }).replace(/\s+/g, " ").replace(/\s([.,;:!?])/g, "$1").trim();
  }
  /* each character said on its own: digits as words, hex letters by their names (a lone "A" would be read "uh") */
  var LETTER = { A: "ay", B: "bee", C: "see", D: "dee", E: "ee", F: "eff" };
  function spell(s) { return String(s).toUpperCase().split("").map(function (c) { return /\d/.test(c) ? ONES[+c] : LETTER[c] || c; }).join(" "); }
  var SUP = { "⁰": 0, "¹": 1, "²": 2, "³": 3, "⁴": 4, "⁵": 5, "⁶": 6, "⁷": 7, "⁸": 8, "⁹": 9 }, SUB = { "₀": 0, "₁": 1, "₂": 2, "₃": 3, "₄": 4, "₅": 5, "₆": 6, "₇": 7, "₈": 8, "₉": 9 };
  var BASE = { 2: "two", 8: "eight", 10: "ten", 16: "sixteen" };
  var UNITS = { GB: "gigabyte", MB: "megabyte", KB: "kilobyte", TB: "terabyte", GiB: "gibibyte", GHz: "gigahertz", MHz: "megahertz", Hz: "hertz", kg: "kilogram", Wh: "watt-hour", mAh: "milliamp hour", mm: "millimetre", cm: "centimetre", ms: "millisecond" };
  /* Notations a voice would get wrong, read the way the lectures teach them: 0b1011 "binary one zero one one",
     0x2F "hex two eff", 1011₂ "one zero one one base two" (then a pause), 2³ "two cubed", #FF0000 "hash eff eff zero zero zero
     zero", chmod 755 "C H mod seven five five", 4.4 GHz "4.4 gigahertz", 1920 × 1200 "1920 by 1200", JD 520 "520
     dinars", and stress marks such as exECutable said as the word. Phonetic spellings (/ˈbaɪnəri/) are not read. */
  function notation(t) {
    var binary = /\b(binary|bits?|base 2|hex|hexadecimal|octal)\b/i.test(t);
    /* a phonetic spelling becomes a marker the natural voice pronounces (api/voice.js turns it into an SSML phoneme);
       the device voice cannot, and leaves it out (deviceText) */
    t = t.replace(/\/([^\/\s<>⟦⟧][^\/<>⟦⟧]{0,40}?)\//g, function (m, ph) { return /[ɪəʊæɒʃʒθðŋˈˌːɔɑɛʌɜɡ]/.test(ph) ? "⟦ipa:" + ph.trim() + "⟧" : m; });
    /* short sounds in plain letters, between spaces or brackets: an /s/ sound, (/ef/), /ks/ */
    t = t.replace(/(^|[\s(“"])\/([a-z]{1,3})\/(?=[\s),.;:!?”"]|$)/g, "$1⟦ipa:$2⟧");
    /* footnote marks (SSD², settings.²) are not read; powers after a number are (below) */
    t = t.replace(/([^\d⁰¹²³⁴⁵⁶⁷⁸⁹\s])[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, "$1");
    t = t.replace(/\b0b\b(?![01])/g, "zero bee").replace(/\b0x\b(?![0-9A-Fa-f])/g, "zero ex");
    t = t.replace(/\bOS X\b/g, "O S ten");
    t = t.replace(/\b0b([01]+)\b/g, function (m, d) { return "binary " + spell(d); });
    t = t.replace(/\b0x([0-9A-Fa-f]+)\b/g, function (m, d) { return "hex " + spell(d); });
    t = t.replace(/([0-9A-Fa-f]+)([₀-₉]+)/g, function (m, n, b) {
      var base = +b.split("").map(function (c) { return SUB[c]; }).join("");
      /* the number and its base are said as one unit, "three ay seven base sixteen" (no pause inside it); the marker
         lets forEar put a short pause after the base, before the rest of the sentence */
      return (base === 10 ? n : spell(n)) + " \u2063base " + (BASE[base] || base);
    });
    /* a hex digit in brackets after its value, and a digit to write: "10 (A)" "10, which is ay", "write A" "write ay" */
    t = t.replace(/(\d+) \(([A-F])\)/g, function (m, n, c) { return n + ", which is " + LETTER[c] + ","; });
    t = t.replace(/\bwrite ([A-F])(?![\w'’-])/g, function (m, c) { return "write " + LETTER[c]; });
    t = t.replace(/(\d+)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, function (m, n, e) {
      var p = +e.split("").map(function (c) { return SUP[c]; }).join("");
      return n + (p === 2 ? " squared" : p === 3 ? " cubed" : " to the power of " + p);
    });
    t = t.replace(/#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})\b/g, function (m, d) { return /[A-Fa-f]/.test(d) || d.length === 6 ? "hash " + spell(d) : "number " + d; });
    t = t.replace(/\bchmod (\d{3})\b/g, function (m, d) { return "C H mod " + spell(d); });
    t = t.replace(/\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b/g, "$1 dot $2 dot $3 dot $4");
    t = t.replace(/\b([0-9A-F]+) \((binary|octal|hex|hexadecimal)\)/g, function (m, d, k) { return spell(d) + ", " + k; });
    t = t.replace(/\bbinary ([01]{2,})\b/gi, function (m, d) { return m.slice(0, 7) + spell(d); });
    /* Groups of four bits wherever they are plainly bits, said digit by digit (never "one thousand and ten"): two side
       by side (0011 1010), one being converted (1101 = D, 1010 (8 + 2)), one a conversion gives (A = 1010), and the
       next one after a group already said. A number followed by a word (1000 bytes) is left alone. */
    var g4 = function (m, d) { return spell(d); };
    for (var r4 = 0; r4 < 3; r4++) {
      t = t.replace(/\b([01]{4})\b(?=\s+(?:[01]{4}\b|=\s|\())/g, g4);
      t = t.replace(/(=\s+|\b(?:zero|one) )([01]{4})\b(?!\s*[A-Za-z])/g, function (m, pre, d) { return pre + spell(d); });
    }
    /* "(= 45)" after a result: "which is 45" */
    t = t.replace(/\s?\(\s?=\s?([^()]{1,24})\)/g, ", which is $1");
    /* a hex digit on its own is said by its name, not read as the word "a": "A is 10", "1101 = D", "Answer: 2D" */
    t = t.replace(/(^|[.:;]\s+)([A-F]) is (?=\d)/g, function (m, pre, c) { return pre + LETTER[c] + " is "; });
    t = t.replace(/(=|\bequals) ([A-F])(?![\w'’-])/g, function (m, op, c) { return op + " " + LETTER[c]; });
    t = t.replace(/\b([A-F]) (?==\s?\d)/g, function (m, c) { return LETTER[c] + " "; });
    t = t.replace(/\bAnswer: (?=[0-9A-F]*[A-F])([0-9A-F]{1,3})\b/g, function (m, d) { return "Answer: " + spell(d); });
    t = t.replace(/\b(KB|MB|GB|TB)\/s\b/g, "$1 per second");                       /* 7,000 MB/s */
    t = t.replace(/(\d|\))\s−\s(?=\d)/g, "$1 minus ");                               /* 1,150 − 520 */
    var notUnit = "(?![\\d.,:%]|\\s?(?:GB|MB|KB|TB|GiB|GHz|MHz|Hz|kg|Wh|mm|cm|ms)\\b|\\s%)";
    t = t.replace(new RegExp("(^|[^\\d.,:])([01]{5,}|0[01]+)" + notUnit, "g"), function (m, pre, d) { return pre + spell(d); });
    if (binary) t = t.replace(new RegExp("(^|[^\\d.,:])([01]{4})" + notUnit, "g"), function (m, pre, d) { return pre + spell(d); });
    /* "16 gigabytes", but before a noun it describes "a 512 gigabyte SSD" */
    t = t.replace(/\b(\d[\d,]*(?:\.\d+)?)\s?(GB|MB|KB|TB|GiB|GHz|MHz|Hz|kg|Wh|mAh|mm|cm|ms)\b(?=(\s+[A-Za-z]+)?)/g, function (m, n, u, next) {
      var before = next && /^\s+([A-Z][A-Za-z0-9-]*|drive|disk|card|chip|module|stick|laptop|phone|model|version|plan|file|upgrade|processor|battery)$/.test(next);
      return n + " " + UNITS[u] + (n === "1" || before || /hertz$/.test(UNITS[u]) ? "" : "s");
    });
    t = t.replace(/(\d[\d,]*)\s?×\s?(\d[\d,]*)/g, function (m, a, b) { return a + (+a.replace(/,/g, "") >= 100 && +b.replace(/,/g, "") >= 100 ? " by " : " times ") + b; });
    t = t.replace(/(\d)\s?×\s?(?=[A-Z])/g, "$1 ");                                   /* 2 × USB-C: two USB-C ports */
    t = t.replace(/([a-z])\s×\s(?=[a-z])/g, "$1 by ");                                /* width × height */
    t = t.replace(/(^|[\s(“"])×(?=\s(=|is\b))/g, "$1the multiplication sign");       /* × is times in maths */
    t = t.replace(/\bJD\s?(\d{1,3}(?:,\d{3})+|\d+)/g, function (m, n) { return n + (n === "1" ? " dinar" : " dinars"); });
    t = t.replace(/(^|\s)#(?=\s)/g, "$1the hash sign");
    t = t.replace(/\b([a-z]+)\/(second|sec|minute|hour|day|month|year)\b/g, "$1 per $2");
    t = t.replace(/\b([a-z]*[A-Z]{2,}[a-z]{2,}[a-z]*)\b/g, function (w) { return w.toLowerCase(); });
    t = t.replace(/\bNVMe\b/g, "N V M E").replace(/\bPCIe\b/g, "P C I E").replace(/\bUEFI\b/g, "U E F I").replace(/\bCLI\b/g, "C L I");
    t = t.replace(/\b([a-z]+(?:_[a-z]+)+)(\(\))?/g, function (m, w) { return w.replace(/_/g, " "); });
    t = t.replace(/\[(\d)\]/g, "$1").replace(/[✓✗✔✘]/g, "").replace(/≈/g, " about ");
    return t;
  }
  /* a whole number in words, the British way the lectures teach: 1,024 "one thousand and twenty-four" */
  var TEENS = ["ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  var TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  function underThousand(n) {
    var h = Math.floor(n / 100), r = n % 100, out = h ? ONES[h] + " hundred" : "";
    if (!r) return out;
    var rest = r < 10 ? ONES[r] : r < 20 ? TEENS[r - 10] : TENS[Math.floor(r / 10)] + (r % 10 ? "-" + ONES[r % 10] : "");
    return out ? out + " and " + rest : rest;
  }
  function numberWords(n) {
    if (!n) return "zero";
    var big = n >= 1e6, parts = [];
    [[1e9, "billion"], [1e6, "million"], [1e3, "thousand"]].forEach(function (s) {
      if (n >= s[0]) { parts.push(underThousand(Math.floor(n / s[0])) + " " + s[1]); n %= s[0]; }
    });
    if (n) parts.push((parts.length && n < 100 ? "and " : "") + underThousand(n));
    return parts.join(big ? ", " : " ");
  }
  /* written amounts a voice reads badly: 49,000+ "more than forty-nine thousand", 8+ "eight or more",
     1,150 "one thousand one hundred and fifty" (a voice may say the digits after the comma one by one) */
  function amounts(t) {
    t = t.replace(/(^|[^\w.,])(\d{1,3}(?:,\d{3})+|\d{1,9})\+(?![\w+])/g, function (m, pre, n) {
      var v = +n.replace(/,/g, "");
      return pre + (v < 100 ? numberWords(v) + " or more" : "more than " + n);
    });
    return t.replace(/(^|[^\w.,])(\d{1,3}(?:,\d{3}){1,3})(?![\d,]|\.\d)/g, function (m, pre, n) { return pre + numberWords(+n.replace(/,/g, "")); });
  }
  function forEar(t) {
    t = " " + amounts(notation(t)) + " ";
    t = t.replace(/_{2,}/g, " … ");                                            /* a gap is a pause, never "underscore" */
    t = t.replace(/\b\d{5,}\b/g, function (d) { return d.split("").map(function (x) { return ONES[+x]; }).join(" "); }); /* 1904102 */
    /* references and short forms in the text, said in full: (para 2) "paragraph 2", (p. 46) "page 46" */
    t = t.replace(/\bparas?\.?\s*(\d+)\s*(?:[–-]|and)\s*(\d+)/gi, "paragraphs $1 and $2").replace(/\bparas?\.?(?=\s*\d)/gi, "paragraph");
    t = t.replace(/\bpp\.\s*(\d+)\s*[–-]\s*(\d+)/g, "pages $1 to $2").replace(/\bpp\.\s*(?=\d)/g, "pages ").replace(/(^|[\s(])p\.\s*(?=\d)/g, "$1page ");
    t = t.replace(/\bNo\.\s*(?=\d)/g, "number ").replace(/\bnos?\.\s*(?=\d)/g, "number ");
    t = t.replace(/\bFigs?\.\s*(?=\d)/g, "figure ").replace(/\bEx\.\s*(?=\d)/g, "exercise ").replace(/\bQ(\d{1,2})\b/g, "question $1");
    t = t.replace(/\bapprox\.(?=\s)/gi, "approximately").replace(/\bcf\.(?=\s)/gi, "compare").replace(/\bRef\.(?=\s)/g, "reference");
    t = t.replace(/\b([A-F])\s?[–-]\s?([A-F])\b/g, "$1 to $2");                     /* A–F */
    /* pseudocode keywords written in ALL CAPS must be spoken as English words, never spelled out ("TO" != "T O") */
    t = t.replace(/\b(START|END|SET|TO|REPEAT|UNTIL|INPUT|OUTPUT|IF|THEN|ELSE|WHILE)\b/g, function (w) { return w.toLowerCase(); });
    t = t.replace(/←\s*(?:=|means)\s*becomes/gi, "the left arrow means becomes");
    t = t.replace(/\bthe arrow\s+←\s*/gi, "the left arrow ");
    t = t.replace(/([A-Za-z0-9_]+)\s*←\s*/g, "$1 becomes ");
    t = t.replace(/(^|[\s;(])←(?=\s+(?:means|=))/g, "$1the left arrow");
    t = t.replace(/\s*↔\s*/g, " and ").replace(/\s*÷\s*/g, " divided by ").replace(/\s*±\s*/g, " plus or minus ").replace(/↻/g, "");
    /* inequalities & equality: avoid double "is" (e.g. "is 72 ≥ 50?" -> "is 72 greater than or equal to 50?") */
    t = t.replace(/\b(is|are|was|were)(\s+\S+)\s*≥\s*/gi, "$1$2 greater than or equal to ");
    t = t.replace(/\b(is|are|was|were)(\s+\S+)\s*≤\s*/gi, "$1$2 less than or equal to ");
    t = t.replace(/\b(is|are|was|were)(\s+\S+)\s*≠\s*/gi, "$1$2 not equal to ");
    t = t.replace(/\b(is|are|was|were)(\s+\S+)\s*=\s*(?=[\w(#])/gi, "$1$2 equal to ");
    t = t.replace(/\b(is|are|was|were)(\s+\S+)\s*>\s*(?=\S)/gi, "$1$2 greater than ");
    t = t.replace(/\b(is|are|was|were)(\s+\S+)\s*<\s*(?=\S)/gi, "$1$2 less than ");
    t = t.replace(/(\S+)\s*≥\s*(\S+)(?=\s+is\b)/gi, "$1 greater than or equal to $2");
    t = t.replace(/(\S+)\s*≤\s*(\S+)(?=\s+is\b)/gi, "$1 less than or equal to $2");
    t = t.replace(/\s*≥\s*/g, " is greater than or equal to ").replace(/\s*≤\s*/g, " is less than or equal to ").replace(/\s*≠\s*/g, " is not equal to ");
    t = t.replace(/(\w)\s+>\s+(?=\w)/g, "$1 is greater than ").replace(/(\w)\s+<\s+(?=\w)/g, "$1 is less than ");
    /* arithmetic said in words: keep "equals" for math expressions (both sides numeric), use "is" for definitions & terms */
    t = t.replace(/\(U\)\s*=\s*/g, "U means ").replace(/\(C\)\s*=\s*/g, "C means ");
    t = t.replace(/(\d|squared|cubed|power of \d+|\)|\bbase (?:two|eight|ten|sixteen))\s=\s(?=\d|(?:zero|one|two|three|four|five|six|seven|eight|nine|minus)\b)/gi, "$1 equals ");
    t = t.replace(/([\w)\-])\s=\s(?=[\w(#“"‘'])/g, "$1 is ");
    t = t.replace(/(\d)\s?\+\s?(?=\d)/g, "$1 plus ").replace(/(\w)\s+\+\s+(?=\w)/g, "$1 plus ").replace(/(\w|\))\s*−\s*(?=\w)/g, "$1 minus ").replace(/([A-Za-z]+)\s*\/\s*(\d+)/g, "$1 divided by $2");
    t = t.replace(/\bis (\d+) (?:equal to|equals|is)\b/g, "is $1, which is");         /* A is 10 = 1010 */
    /* letters a voice would read as a word, or not at all */
    t = t.replace(/\bIoT\b/g, "I O T").replace(/\bQ&A\b/g, "Q and A").replace(/\bICT\b/g, "I C T").replace(/\bPEU\b/g, "P E U").replace(/\bLSB\b/g, "L S B").replace(/\bMSB\b/g, "M S B");
    t = t.replace(/\be\.g\.,?/gi, "for example,").replace(/\bi\.e\.,?/gi, "that is,").replace(/\betc\./gi, "and so on.").replace(/\bvs\.?(?=\s)/gi, "versus");
    t = t.replace(/(\d)\s?[–-]\s?(\d)/g, "$1 to $2").replace(/\b(\d+)\s?min\b/g, "$1 minutes").replace(/\b1 minutes\b/g, "1 minute");
    t = t.replace(/\(U\)/g, ", uncountable,").replace(/\(C\)/g, ", countable,");
    t = t.replace(/\s&\s/g, " and ").replace(/\s[→⇒]\s?/g, ", so ").replace(/[←]/g, " the left arrow ").replace(/\s[·•|]\s/g, ", ").replace(/×/g, " times ");
    t = t.replace(/([a-z]+)\s*\/\s*([a-z]+)/g, "$1 or $2");                      /* a/an, version / release */
    t = t.replace(/\bIT\b/g, "I T").replace(/\bUI\b/g, "U I").replace(/\bGUI\b/g, "gooey").replace(/\bOS\b/g, "O S").replace(/\bSaaS\b/g, "sass").replace(/\bFAQ\b/g, "F A Q");
    /* turn parenthetical asides into natural spoken flow ("... , or an action", "... , such as ...") instead of abruptly jumping in */
    t = t.replace(/\s*\(([^()]+)\)/g, function (m, raw, offset, str) {
      var inner = raw.trim();
      if (!inner) return "";
      var before = str.slice(0, offset);
      var after = str.slice(offset + m.length);
      var tail = /^\s*(?:$|[.,;:!?])/.test(after) ? "" : ",";
      if (/\b(?:if|while)\s*$/i.test(before)) return " " + inner;
      if (/⟦ipa:/.test(inner)) return ", " + inner + tail;
      if (/^(?:or|and|but|so|for example|that is|such as|which|who|where|when|why|how|not|no|never|from|to|in|on|at|by|with|without|under|after|before|see|compare|about|up to|page|pages|paragraph|paragraphs|week|weeks|version|hard|soft|bonus|supplementary|original|like|versus|meaning|short for|both|either|also|sometimes|usually|often|measured|used|written|spoken|called|carry|carried|lent|borrowed|base|e\.g\.|i\.e\.)\b/i.test(inner)) {
        return ", " + inner + tail;
      }
      if (/^\d/.test(inner) || /\b(?:equals|plus|minus|times|divided by|squared|cubed|to the power of|base two|base eight|base ten|base sixteen)\b/i.test(inner) || /^[\d\s.,:%+-]+$/.test(inner)) {
        return ", " + inner + tail;
      }
      if (inner.indexOf(",") !== -1 && inner.split(",").length >= 2 && !/\b(?:is|are|was|were|has|have|can|will|does|do)\b/i.test(inner)) {
        return ", such as " + inner + tail;
      }
      if (/:/.test(inner) || /\b(?:is|are|was|were|has|have|had|can|could|will|would|should|may|might|does|do|did|runs|uses|labels|varies|records|means|comes|takes|gives|shows|needs|makes|adds|reaches)\b/i.test(inner)) {
        return ", " + inner + tail;
      }
      if (inner.split(/\s+/).length <= 6) return ", or " + inner + tail;
      return ", " + inner + tail;
    });
    /* after "base sixteen" from a subscript (3A7₁₆), a short pause when more words follow: "three ay seven base
       sixteen, plus one see nine base sixteen, column by column" */
    t = t.replace(/\u2063(base [a-z]+)(?=\s+[^\s.,;:!?)\]…])/g, "$1,").replace(/\u2063/g, "");
    t = t.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]\u{FE0F}?/gu, "");
    return t.replace(/\s+([.,;:!?])/g, "$1").replace(/([,.])\s*,/g, "$1").replace(/^[\s,]+/, "").replace(/\s+/g, " ").trim();
  }
  /* sentences end at . ! ? followed by a space and a capital or a digit, so 0.6% and 1.1 stay whole */
  function sentences(t) { return t.split(/(?<=[.!?…]["”’)]?)\s+(?=[A-Z0-9“"‘'(])/).filter(function (x) { return x.trim(); }); }
  function joinOr(a) { return a.length < 3 ? a.join(" or ") : a.slice(0, -1).join(", ") + ", or " + a[a.length - 1]; }
  function sentence(t) { t = t.replace(/[\s,;:]+$/, ""); return /[.!?…]$/.test(t) ? t : t + "."; }
  /* the parts of one piece of text, each with the way it should be spoken */
  function partsOf(e) {
    if (e.matches(".pick-item")) {
      var q = clean(e.querySelector(".pq")), hint = "";
      q = q.replace(/\(([^)]{1,30})\)\s*$/, function (m, w) { hint = w; return ""; }).trim();
      var stem = forEar(q.replace(/^_{2,}\s*/, ""));
      var opts = Array.prototype.map.call(e.querySelectorAll(".opts .opt"), function (b) { return forEar(clean(b)); });
      var out = [{ text: sentence(stem), kind: "body" }];
      if (hint) out.push({ text: "Use the word: " + forEar(hint) + ".", kind: "aside" });
      out.push(opts.length ? { text: "What is the answer? " + joinOr(opts) + "?", kind: "options" } : { text: "What is the missing word?", kind: "question" });
      var why = e.querySelector(".why.show p");
      if (why && clean(why)) out.push({ text: forEar(clean(why)), kind: "feedback" });
      return out;
    }
    if (e.matches(".stat")) {
      /* a figure and what it means: "32.1% of websites ..." then where it comes from */
      var bigEl = e.querySelector(".big"), d = bigEl ? bigEl.dataset : {};
      /* numbers that count up when they come into view: say the final value, not the one on screen right now */
      var big = forEar(d.to ? Number(d.to).toFixed(+d.dec || 0) + (d.suffix || "") : clean(bigEl)), what = forEar(clean(e.querySelector("p"))), src = e.querySelector("small");
      var said = [{ text: sentence(big + " " + what), kind: "body" }];
      if (src && clean(src)) said.push({ text: "Source: " + sentence(forEar(clean(src))), kind: "aside" });
      return said;
    }
    if (e.matches(".qcard")) {
      var parts = [{ text: sentence(forEar(clean(e.querySelector(".qcount")))), kind: "aside" }, { text: sentence(forEar(clean(e.querySelector(".qtext")))), kind: "question" }];
      var qo = Array.prototype.map.call(e.querySelectorAll(".qopt"), function (b) { var k = b.querySelector(".k"); return (k ? k.textContent + ": " : "") + forEar(clean(b)); });
      if (qo.length) parts.push({ text: "Is it " + joinOr(qo) + "?", kind: "options" });
      var fb = e.querySelector(".qfb");
      if (fb) parts.push({ text: forEar(clean(fb)), kind: "feedback" });
      return parts;
    }
    var t = forEar(clean(e));
    if (!t) return [];
    if (e.matches(".scene-kicker")) return [{ text: sentence(t), kind: "aside" }];
    var kind = e.tagName === "H1" ? "title" : /^H[2-4]$/.test(e.tagName) ? "heading" : e.matches("figcaption, small, .src, .ex, .muted") ? "aside" : /\?$/.test(t) ? "question" : "body";
    return [{ text: kind === "heading" || kind === "title" ? sentence(t) : t, kind: kind }];
  }

  /* ---- which pieces, in reading order */
  function visible(x) { return x.offsetParent !== null || x.getClientRects().length > 0; }
  function unitsIn(scope) {
    var out = [];
    Array.prototype.forEach.call(scope.querySelectorAll(UNIT), function (x) {
      if (x.closest(VSKIP) || !visible(x)) return;
      if (x.closest(".reveal-a") && !x.closest(".reveal-item.open")) return;
      if (out.some(function (u) { return u.contains(x); })) return; /* already read with its card, question or list item */
      if (!x.matches(".pick-item, .qcard, .stat") && !clean(x)) return;
      out.push(x);
    });
    return out;
  }
  function unitOf(node) {
    if (!node || !node.closest || !main.contains(node) || node.closest(VSKIP + ", .voice-ctl")) return null;
    var whole = node.closest(".pick-item, .qcard, .stat");
    if (whole) return whole;
    var e = node.closest(UNIT);
    return e && clean(e) ? e : null;
  }
  function itemsFor(units) {
    var items = [];
    units.forEach(function (u) {
      partsOf(u).forEach(function (p, i) {
        /* long paragraphs go in pieces of whole sentences */
        var chunks = [], buf = "";
        sentences(p.text).forEach(function (s) {
          if ((buf + " " + s).length > 600 && buf) { chunks.push(buf.trim()); buf = ""; }
          buf += " " + s;
        });
        if (buf.trim()) chunks.push(buf.trim());
        chunks.forEach(function (c, j) { items.push({ text: c, kind: p.kind, el: u, first: i === 0 && j === 0 }); });
      });
    });
    return items;
  }
  function sceneOf(x) { return x.closest(".scene") || x.closest(".quiz-sec"); }
  function nextScene(s) {
    for (var n = s.nextElementSibling; n; n = n.nextElementSibling) if (n.matches(".scene") && visible(n)) return n;
    return null;
  }

  /* ---- playing */
  var STYLE = { /* natural normal speed per kind and clean silent breath pause between consecutive items (ms) */
    title: { r: 0.97, p: 1, g: 420 }, heading: { r: 0.98, p: 1, g: 380 }, body: { r: 1, p: 1, g: 320 },
    question: { r: 0.98, p: 1, g: 400 }, options: { r: 0.98, p: 1, g: 420 }, aside: { r: 1, p: 1, g: 320 }, feedback: { r: 1, p: 1, g: 340 }
  };
  function setState() {
    var busy = !!current;
    ctl.querySelector("[data-v=pause]").disabled = !busy;
    ctl.querySelector("[data-v=stop]").disabled = !busy;
    ctl.querySelector("[data-v=pause]").innerHTML = paused ? I.play : I.pause;
    ctl.querySelector("[data-v=rate]").textContent = rate + "×";
    ctl.querySelector("[data-v=who]").textContent = gender === "female" ? "Female" : "Male";
    ctl.classList.toggle("busy", busy);
  }
  function unmarkNow() { Array.prototype.forEach.call(main.querySelectorAll(".voice-now"), function (x) { x.classList.remove("voice-now"); }); }
  function showing(e) {
    if (!e || !e.isConnected) return;
    if (!e.classList.contains("voice-now")) { unmarkNow(); e.classList.add("voice-now"); }
    var r = e.getBoundingClientRect();
    if (r.top < 70 || r.bottom > window.innerHeight - 70) e.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }
  function unlock() {
    if (!AC) return;
    try { if (!ctx) ctx = new AC(); if (ctx.state === "suspended") ctx.resume(); } catch (e) { ctx = null; }
  }
  /* strip leading/trailing MP3 encoder silence while keeping a clean natural breath margin */
  function trimBounds(buf) {
    try {
      var data = buf.getChannelData(0), sr = buf.sampleRate, len = data.length;
      if (!len || !sr) return { offset: 0, duration: buf.duration };
      var start = 0, end = len - 1, thresh = 0.004;
      while (start < len && Math.abs(data[start]) < thresh) start++;
      while (end > start && Math.abs(data[end]) < thresh) end--;
      if (end <= start) return { offset: 0, duration: buf.duration };
      var s = Math.max(0, start / sr - 0.015), e = Math.min(buf.duration, end / sr + 0.055);
      return { offset: s, duration: Math.max(0.05, e - s) };
    } catch (err) { return { offset: 0, duration: buf.duration }; }
  }
  /* said once a page: the device voice is standing in, so its sound is not mistaken for the natural voice */
  var fellBack = false, bytesCache = new Map();
  function fallbackNote(msg) { if (fellBack) return; fellBack = true; toast(msg); }
  function cacheKey(item) { return gender + "|" + rate + "|" + item.kind + "|" + item.text; }
  /* fetch raw MP3 bytes without requiring an unlocked AudioContext so Step 0 can prefetch before Play is pressed */
  function fetchBytes(item) {
    var key = cacheKey(item);
    if (bytesCache.has(key)) return bytesCache.get(key);
    var p = acct.call("POST", "/api/voice", { text: item.text, kind: item.kind, speed: rate, voice: gender }).then(function (r) {
      if (r.status === 501 || r.status === 404) { neural = false; fallbackNote("The natural voice isn't set up yet, so your device's own voice is reading."); throw new Error("no natural voice"); }
      if (r.status === 429 && r.json && r.json.quota) { neural = false; toast(r.json.error); throw new Error("quota"); }
      if (!r.ok || !r.json || !r.json.audio) { fallbackNote("The natural voice isn't answering right now, so your device's own voice is reading."); throw new Error("voice failed"); }
      var bin = atob(r.json.audio), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return bytes.buffer;
    });
    bytesCache.set(key, p);
    if (bytesCache.size > 48) bytesCache.delete(bytesCache.keys().next().value);
    p.catch(function () { bytesCache.delete(key); });
    return p;
  }
  function audioFor(item) {
    var key = cacheKey(item);
    if (audioCache.has(key)) return audioCache.get(key);
    var p = fetchBytes(item).then(function (arr) {
      return new Promise(function (res, rej) { ctx.decodeAudioData(arr.slice(0), res, rej); });
    });
    audioCache.set(key, p);
    if (audioCache.size > 40) audioCache.delete(audioCache.keys().next().value);
    p.catch(function () { audioCache.delete(key); });
    return p;
  }
  function prefetchQueue() {
    if (!neural || !(acct && acct.user && acct.user())) return;
    for (var i = 0; i < 3 && i < queue.length; i++) (ctx ? audioFor(queue[i]) : fetchBytes(queue[i])).catch(function () {});
  }
  function refill() {
    if (!flow) return false;
    var s = nextScene(flow);
    flow = s;
    if (!s) return false;
    queue = itemsFor(unitsIn(s));
    return queue.length > 0 || refill();
  }
  function playNext() {
    var my = gen;
    if (!queue.length && !refill()) { current = null; unmarkNow(); setState(); finish(true); return; }
    var item = queue.shift();
    current = item;
    showing(item.el);
    setState();
    /* the natural voice is for signed-in readers; anyone else hears the device voice without asking the server */
    if (neural && ctx && acct.user && acct.user()) {
      prefetchQueue(); /* start fetching the next 3 items immediately in parallel while this one loads/plays */
      audioFor(item).then(function (buffer) {
        if (my !== gen) return;
        var src = ctx.createBufferSource(), tb = trimBounds(buffer);
        src.buffer = buffer;
        src.connect(ctx.destination);
        src.onended = function () {
          if (my !== gen || source !== src) return;
          source = null;
          /* leave a clean silent breath between consecutive page items; single-step tutorials own their own step beat */
          var gap = item.el && (queue.length || flow) ? ((STYLE[item.kind] || STYLE.body).g) : 0;
          if (gap) setTimeout(function () { if (my === gen) playNext(); }, gap);
          else playNext();
        };
        source = src;
        src.start(0, tb.offset, tb.duration);
        prefetchQueue();
      }, function () { if (my === gen) speakDevice(item, my); });
    } else speakDevice(item, my);
  }
  /* the device voice cannot pronounce phonetic spellings: leave them out, and tidy the brackets they leave */
  /* a sound on its own (/s/, /ɪz/) is named ("the s sound,"); a phonetic spelling of a whole word is left out */
  var SOUND_NAMES = { s: "s", z: "z", "ɪz": "iz", f: "f", v: "v", k: "k", t: "t", d: "d", p: "p", b: "b", "ʃ": "sh", "θ": "th", "ð": "th", ks: "ks", ef: "ef", "eɪ": "ay", "iː": "ee" };
  function deviceText(t) { return t.replace(/\s*⟦ipa:([^⟧]*)⟧/g, function (m, ph) { ph = ph.trim(); return SOUND_NAMES[ph] ? " the " + SOUND_NAMES[ph] + " sound," : ""; }).replace(/\(\s*[,;]\s*/g, "(").replace(/\(\s*\)/g, "").replace(/\s+([.,;:!?)])/g, "$1").replace(/[:,;]+\./g, ".").replace(/\s+/g, " ").trim(); }
  function speakDevice(item, my) {
    if (!synth) { setTimeout(function () { if (my === gen) playNext(); }, 0); return; }
    var st = STYLE[item.kind] || STYLE.body;
    var text = deviceText(item.text);
    var bits = sentences(text.split(/\s*…\s*/).join(", "));
    if (!bits.length) bits = [text];
    var i = 0;
    (function one() {
      if (my !== gen) return;
      if (i >= bits.length) { setTimeout(function () { if (my === gen) playNext(); }, st.g); return; }
      var u = new SpeechSynthesisUtterance(bits[i++].trim());
      if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = "en-US";
      u.rate = rate * st.r;
      u.pitch = st.p;
      u.onend = u.onerror = function () { if (my === gen) one(); };
      synth.speak(u);
    })();
  }
  /* Scrolling away from what is being said pauses it: nobody scrolls on while still listening to a part. Only the
     reader's own scrolling counts (wheel, touch, keys, the scroll bar), never the page following the voice. The
     page reader pauses (its play button goes on); a tutorial sentence stops, and the tutorial shows Play again. */
  var sayEl = null, userScrollAt = 0, awayT = 0;
  function userScrolling() { userScrollAt = Date.now(); }
  window.addEventListener("wheel", userScrolling, { passive: true });
  window.addEventListener("touchmove", userScrolling, { passive: true });
  window.addEventListener("keydown", function (e) {
    var tg = e.target || {};
    if (/^(PageDown|PageUp|ArrowDown|ArrowUp|Home|End| |Spacebar)$/.test(e.key) && !/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName || "") && !tg.isContentEditable) userScrolling();
  });
  window.addEventListener("pointerdown", function (e) { if (e.clientX >= document.documentElement.clientWidth) userScrolling(); }); /* the scroll bar */
  window.addEventListener("scroll", function () {
    if (!current || paused || Date.now() - userScrollAt > 700) return;
    clearTimeout(awayT);
    awayT = setTimeout(scrolledAway, 160);
  }, { passive: true });
  function scrolledAway() {
    var el = current && (current.el || sayEl);
    if (!el || !el.isConnected || paused) return;
    var r = el.getBoundingClientRect(), vh = window.innerHeight || document.documentElement.clientHeight, top = 56;
    var seen = Math.min(r.bottom, vh) - Math.max(r.top, top);
    if (seen >= Math.min(r.height * 0.35, (vh - top) * 0.3)) return;
    if (whenDone) { stop(); return; }
    if (ctx && source) ctx.suspend();
    if (synth) synth.pause();
    paused = true;
    setState();
    toast("Paused: you scrolled on. Press play to continue.");
  }
  /* a tutorial waiting for its sentence (ForlabVoice.say) hears whether it was said to the end */
  function finish(done) { var f = whenDone; whenDone = null; if (f) f(done); }
  function stop() {
    gen++;
    finish(false);
    queue = []; flow = null; current = null; paused = false; sayEl = null;
    if (source) { try { source.onended = null; source.stop(); } catch (e) { /* already stopped */ } source = null; }
    if (synth) synth.cancel();
    if (ctx && ctx.state === "suspended") ctx.resume();
    unmarkNow();
    setState();
  }
  /* read from a piece of text to the end of its section, then on into the next sections */
  function readFrom(unit) {
    var scene = sceneOf(unit) || main;
    var all = unitsIn(scene), at = -1;
    for (var i = 0; i < all.length; i++) if (all[i] === unit || all[i].contains(unit) || unit.contains(all[i])) { at = i; break; }
    stop();
    unlock();
    queue = itemsFor(at === -1 ? [unit] : all.slice(at));
    flow = scene.matches && scene.matches(".scene") ? scene : null;
    playNext();
  }
  function readOnly(text) {
    stop();
    unlock();
    queue = [{ text: forEar(text), kind: "body", el: null }];
    playNext();
  }

  /* ---- turning it on and choosing where to start */
  function setTarget(e) {
    if (target === e) return;
    if (target) target.classList.remove("voice-target");
    target = e;
    if (target) target.classList.add("voice-target");
  }
  function turn(state) {
    if (state && !synth && !(neural && AC)) { toast("This browser cannot speak. Try Chrome, Edge or Safari."); return; }
    if (state && window.ForlabAccount && !window.ForlabAccount.user()) {
      if (window.ForlabUI && window.ForlabUI.signIn) window.ForlabUI.signIn("Sign in to use the voice reader.");
      else toast("Sign in to use the voice reader.");
      return;
    }
    on = state;
    document.body.classList.toggle("voice-on", on);
    voiceBtn.setAttribute("aria-pressed", on ? "true" : "false");
    ctl.hidden = !on;
    if (!on) { stop(); setTarget(null); }
    else {
      unlock(); /* this click lets the page play sound later */
      if (touch) toast("Tap or hold any text to listen from there.");
      pickVoice();
      voiceBtn.blur(); /* otherwise the next Enter would press this button again and turn the voice off */
    }
  }
  voiceBtn.addEventListener("click", function () { turn(!on); });
  main.addEventListener("mouseover", function (e) { if (on && !touch) setTarget(unitOf(e.target)); });
  main.addEventListener("focusin", function (e) { if (on) setTarget(unitOf(e.target)); });
  /* Words inside a button that opens or flips something (a reveal question and its answer, a glossary card): with
     the voice on, a click on the words reads them, and the button does not open or close. Its own label
     ("Show answer" / "Hide"), the number and the edges still open it; "Reveal all" still opens them all. */
  main.addEventListener("click", function (e) {
    if (!on || Date.now() < quietUntil || !e.target.closest) return;
    var words = e.target.closest(".reveal-item .qt, .reveal-item.open .ans, .gloss:not(.test) .gcard");
    if (!words || e.target.closest(".mn, span.un, .tog")) return;
    var r = selectedRange();
    if (r && r.toString().trim()) return;
    var u = unitOf(e.target);
    if (!u) return;
    e.preventDefault();
    e.stopPropagation();
    setTarget(u);
    readFrom(u);
  }, true);
  /* a click or tap on text starts reading there */
  main.addEventListener("click", function (e) {
    if (!on || Date.now() < quietUntil) return;
    if (e.target.closest && e.target.closest(TAPPABLE)) return;
    var r = selectedRange();
    if (r && r.toString().trim()) return; /* selecting text, for a note or to copy */
    var u = unitOf(e.target);
    if (u) { setTarget(u); readFrom(u); }
  });
  /* phones: press and hold */
  var hold = null;
  main.addEventListener("touchstart", function (e) {
    if (!on || e.touches.length !== 1) return;
    var t = e.touches[0], u = unitOf(e.target);
    if (!u || (e.target.closest && e.target.closest(TAPPABLE))) return;
    hold = { x: t.clientX, y: t.clientY, timer: setTimeout(function () {
      hold = null;
      quietUntil = Date.now() + 800; /* the tap that ends this press must not start it again */
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch (err) { /* not allowed */ } }
      setTarget(u);
      readFrom(u);
    }, 450) };
  }, { passive: true });
  function cancelHold() { if (hold) { clearTimeout(hold.timer); hold = null; } }
  main.addEventListener("touchmove", function (e) { if (hold && e.touches[0] && Math.hypot(e.touches[0].clientX - hold.x, e.touches[0].clientY - hold.y) > 10) cancelHold(); }, { passive: true });
  main.addEventListener("touchend", cancelHold);
  main.addEventListener("touchcancel", cancelHold);
  document.addEventListener("keydown", function (e) {
    if (!on) return;
    if (e.key === "Escape" && current) { stop(); return; }
    if (e.key !== "Enter" || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON" || tag === "A" || tag === "SELECT" || (t && t.isContentEditable) || (t.closest && t.closest("#forlab-theme, .find, .ntool"))) return;
    var r = selectedRange(), picked = r ? r.toString().replace(/\s+/g, " ").trim() : "";
    if (picked) { e.preventDefault(); readOnly(picked); }
    else if (target) { e.preventDefault(); readFrom(target); }
  });
  ctl.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-v]") : null;
    if (!b) return;
    var v = b.dataset.v;
    if (v === "off") turn(false);
    else if (v === "stop") stop();
    else if (v === "pause") {
      if (paused) { if (ctx && source) ctx.resume(); if (synth) synth.resume(); paused = false; }
      else { if (ctx && source) ctx.suspend(); if (synth) synth.pause(); paused = true; }
      setState();
    }
    else if (v === "rate") {
      rate = rate === 1 ? 1.25 : rate === 1.25 ? 1.5 : rate === 1.5 ? 0.85 : 1;
      if (window.ForlabCookies && window.ForlabCookies.setVoice) window.ForlabCookies.setVoice({ rate: rate });
      else try { localStorage.setItem(VR_KEY, String(rate)); } catch (err) { /* not kept */ }
      setState();
    }
    else if (v === "who") {
      gender = gender === "male" ? "female" : "male";
      if (window.ForlabCookies && window.ForlabCookies.setVoice) window.ForlabCookies.setVoice({ gender: gender });
      else try { localStorage.setItem(VG_KEY, gender); } catch (err) { /* not kept */ }
      pickVoice();
      setState();
      window.dispatchEvent(new CustomEvent("forlab:voicepref"));
    }
    else if (v === "section") {
      /* the section in the middle of the screen, from its top */
      var scenes = main.querySelectorAll(".scene"), mid = window.innerHeight / 2, cur = null;
      Array.prototype.forEach.call(scenes, function (s) { var r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom >= mid && s.offsetParent !== null) cur = s; });
      if (!cur) cur = main.querySelector(".scene");
      var first = unitsIn(cur)[0];
      if (first) readFrom(first);
    }
  });
  /* Sound is allowed once the reader has tapped, clicked or pressed a key on the page (a scroll does not count). The
     first such gesture opens the audio and tells any tutorial that is playing silently that it may now speak. */
  var gestured = false;
  function allowed() { return navigator.userActivation ? navigator.userActivation.hasBeenActive : gestured; }
  function firstGesture() {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; /* e.g. the end of a scroll */
    gestured = true;
    ["pointerdown", "keydown", "touchend"].forEach(function (t) { document.removeEventListener(t, firstGesture, true); });
    unlock();
    window.dispatchEvent(new CustomEvent("forlab:audio-ready"));
  }
  ["pointerdown", "keydown", "touchend"].forEach(function (t) { document.addEventListener(t, firstGesture, true); });
  /* a choice made in a tutorial (or another tab) */
  window.addEventListener("forlab:voicepref", function () { var g = readGender(); if (g !== gender) { gender = g; pickVoice(); } setState(); });
  window.addEventListener("storage", function (e) { if (e.key === VG_KEY) { gender = readGender(); pickVoice(); setState(); } if (e.key === VR_KEY) { rate = readRate(); setState(); } });
  /* For the tutorials (the stepper in lecture.js): say one step, in the reader's voice, whether or not voice mode is
     on. say(html) resolves true once it has been said to the end, false if something else cut it short (Pause, another
     step, the reader's own reading) and null if nothing could speak. */
  function chunksOf(html) {
    var holder = document.createElement("div");
    holder.innerHTML = String(html);
    var text = forEar(clean(holder));
    if (!text) return [];
    var out = [], buf = "";
    sentences(text).forEach(function (x) {
      if ((buf + " " + x).length > 600 && buf) { out.push({ text: buf.trim(), kind: "body", el: null }); buf = ""; }
      buf += " " + x;
    });
    if (buf.trim()) out.push({ text: buf.trim(), kind: "body", el: null });
    return out;
  }
  window.ForlabVoice = {
    /* el (optional): the part of the page this sentence is about; scrolling away from it stops the sentence */
    say: function (html, el) {
      if (NO_VOICE) return Promise.resolve(null);
      var list = chunksOf(html);
      if (!list.length || (!synth && !(neural && AC))) return Promise.resolve(null);
      var totalLen = list.reduce(function (n, x) { return n + x.text.length; }, 0);
      stop();
      unlock();
      sayEl = el && el.nodeType === 1 ? el : null;
      return new Promise(function (resolve) {
        /* a device voice that never says it has finished (some browsers without voices) must not hold the
           tutorial for ever: after far longer than the sentence could take, it is stopped */
        var limit = setTimeout(function () { if (whenDone === done) { whenDone = null; stop(); resolve(null); } }, 6000 + totalLen * 120);
        var done = function (r) { clearTimeout(limit); resolve(r); };
        whenDone = done;
        queue = list;
        playNext();
      });
    },
    warm: function (html) {
      if (NO_VOICE) return;
      if (!neural || !(acct && acct.user && acct.user())) return;
      chunksOf(html).forEach(function (it) { (ctx ? audioFor(it) : fetchBytes(it)).catch(function () {}); });
    },
    stop: stop,
    gender: function () { return gender; },
    /* whether the page may make sound now, and whether something is being said */
    ready: function () { return !NO_VOICE && allowed(); },
    /* Whether sound can start now, without waiting for a tap: true after any gesture, and in some browsers without
       one (Chrome and Edge after a click on a link from another page of the site, or on a site the reader often
       listens to). It tries to start the audio and reports whether the browser let it run. The natural voice only:
       the device voice cannot be tested without speaking. */
    canPlay: function () {
      if (NO_VOICE) return Promise.resolve(false);
      if (allowed()) return Promise.resolve(true);
      if (!AC || !(neural && acct && acct.user && acct.user())) return Promise.resolve(false);
      try { if (!ctx) ctx = new AC(); } catch (e) { return Promise.resolve(false); }
      if (ctx.state === "running") return Promise.resolve(true);
      return new Promise(function (res) {
        var settled = false;
        function end() { if (!settled) { settled = true; res(!!ctx && ctx.state === "running"); } }
        try { ctx.resume().then(end, end); } catch (e) { end(); }
        setTimeout(end, 300);
      });
    },
    busy: function () { return !!current; },
    /* the words as they are said, for checking */
    ear: function (html) { var d = document.createElement("div"); d.innerHTML = String(html); return forEar(clean(d)); }
  };
  /* the tutorials (built before this file loads) may be waiting for it */
  window.dispatchEvent(new CustomEvent("forlab:voice-loaded"));
  setState();
  window.addEventListener("pagehide", function () { stop(); });
  window.addEventListener("forlab:account", function () { if (on && window.ForlabAccount && !window.ForlabAccount.user()) turn(false); });
})();
