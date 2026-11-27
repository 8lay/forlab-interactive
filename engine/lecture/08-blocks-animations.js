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
