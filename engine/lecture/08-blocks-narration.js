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
