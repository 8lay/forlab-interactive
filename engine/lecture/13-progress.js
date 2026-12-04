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
  tools.src = "/engine/tools.js?v=__TOOLS_V__";
  document.body.appendChild(tools);
  var loader = document.getElementById("loader");
  if (loader) loader.classList.add("is-hidden");
