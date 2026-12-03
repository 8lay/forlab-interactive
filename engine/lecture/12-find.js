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

