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


