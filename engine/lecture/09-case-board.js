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
