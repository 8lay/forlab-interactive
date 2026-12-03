  /* ================================================================== narration: telling a unit in pictures
     Made for the Arabic courses (National Culture), whose units are told, not drilled. Both blocks work in either
     direction and follow the site's themes. */

  /* ---- a story on paper: one sheet per moment. As the reader scrolls, the stage stays on screen; each new sheet
     unfolds out of a crumpled ball, the earlier ones settle into a tilted pile behind it, and scraps of paper and the
     big date behind the sheets drift at different speeds (parallax). The dots under the stage jump to a sheet.
     With less motion (prefers-reduced-motion), or where the stage cannot stay on screen, the sheets are simply a
     column of flat pages.
     { t: "paperstory", label?, items: [{ tag?, title, html }] }   tag: a date or a short mark, shown big behind */
  /* the text of some HTML, for labels */
  function plainOf(html) { var d = document.createElement("div"); d.innerHTML = String(html || ""); return d.textContent.replace(/\s+/g, " ").trim(); }
  var PP_TILT = ["-1.6deg", "1.2deg", "-0.8deg", "1.8deg", "-1.2deg", "0.6deg"];
  B.paperstory = function (b) {
    var items = b.items || [], n = items.length;
    var w = h("div", "pp rv"), track = h("div", "pp-track"), steps = h("div", "pp-steps");
    var stage = h("div", "pp-stage"), desk = h("ol", "pp-desk"), rail = h("div", "pp-rail"), dots = h("div", "pp-dots");
    w.setAttribute("role", "group");
    w.setAttribute("aria-label", b.label || "A story in pages");
    if (b.label) add(w, h("p", "pp-label", b.label));
    /* the layers behind the sheets: scraps that drift at their own speed, and the current sheet's tag, big */
    var bg = h("div", "pp-bg");
    bg.setAttribute("aria-hidden", "true");
    /* each scrap stays inside the stage: --x plus its width (at most 20% of the stage, scaled and turned) < 100% */
    bg.innerHTML = "<i class='pp-scrap' style='--x:5%;--y:14%;--s:1.1;--r:-14deg;--sp:90'></i>" +
      "<i class='pp-scrap' style='--x:70%;--y:8%;--s:.8;--r:22deg;--sp:150'></i>" +
      "<i class='pp-scrap' style='--x:72%;--y:66%;--s:1;--r:-8deg;--sp:60'></i>" +
      "<i class='pp-scrap' style='--x:4%;--y:72%;--s:.7;--r:30deg;--sp:180'></i>" +
      "<b class='pp-big'></b>";
    var sheets = items.map(function (it, i) {
      var li = h("li", "pp-sheet");
      li.style.setProperty("--tilt", PP_TILT[i % PP_TILT.length]);
      li.innerHTML = (it.tag ? "<span class='pp-tag'>" + it.tag + "</span>" : "") + "<h4 class='pp-h'>" + it.title + "</h4>" +
        "<div class='pp-text'>" + it.html + "</div>";
      add(desk, li);
      var dot = button("pp-dot", it.tag ? "<span>" + it.tag + "</span>" : "<span>" + (i + 1) + "</span>");
      dot.setAttribute("aria-label", plainOf(it.title));
      dot.addEventListener("click", function () { go(i); });
      add(dots, dot);
      add(steps, h("div", "pp-step"));
      return li;
    });
    add(rail, dots);
    add(stage, bg, desk, rail);
    add(track, stage, steps);
    add(w, track);

    var cur = -1, big = bg.querySelector(".pp-big");
    function show(k) {
      if (k === cur) return;
      cur = k;
      sheets.forEach(function (s, i) {
        var past = k - i;
        s.classList.toggle("on", i === k);
        s.classList.toggle("past", past > 0);
        s.classList.toggle("gone", past > 3);
        s.style.setProperty("--k", past > 0 ? past : 0);
        if (i === k) s.setAttribute("aria-current", "step"); else s.removeAttribute("aria-current");
      });
      each(dots.children, function (d, i) { d.classList.toggle("on", i === k); d.classList.toggle("seen", i < k); });
      /* on a phone the dates scroll sideways in one row: bring the current one to the middle */
      var dt = dots.children[k];
      if (dt && dots.scrollWidth > dots.clientWidth) {
        var a = dt.getBoundingClientRect(), c = dots.getBoundingClientRect();
        dots.scrollBy({ left: (a.left + a.width / 2) - (c.left + c.width / 2), behavior: reduce ? "auto" : "smooth" });
      }
      big.classList.remove("in"); void big.offsetWidth;
      big.textContent = items[k] && items[k].tag ? plainOf(items[k].tag) : "";
      big.classList.add("in");
    }
    /* a deck in the reader's hands: the page scrolls as usual, and the sheets turn only when the reader turns them
       (tap the sheet, swipe it, the arrows beside the dots, or the arrow keys). Turned by scrolling, the sheets
       flashed past while the reader was only moving down the page. The top sheet goes onto the pile behind, the
       next one lands, and the scraps behind drift a little with each turn. */
    function go(i) {
      i = Math.max(0, Math.min(n - 1, i));
      if (flat) { sheets[i].scrollIntoView({ block: "center" }); return; }
      show(i);
      stage.style.setProperty("--p", (n > 1 ? i / (n - 1) : 0).toFixed(3));
      prevB.disabled = i === 0; nextB.disabled = i === n - 1;
    }
    var flat = reduce;
    var prevB = button("pp-arrow pp-prev", svg("chevron")), nextB = button("pp-arrow pp-next", svg("chevron"));
    prevB.setAttribute("aria-label", "Previous"); nextB.setAttribute("aria-label", "Next");
    if (flat) {
      w.classList.add("pp-flat");
      sheets.forEach(function (s) { s.classList.add("on"); });
      big.textContent = "";
    } else {
      w.classList.add("pp-deck");
      steps.remove();
      rail.insertBefore(prevB, rail.firstChild); add(rail, nextB);
      prevB.addEventListener("click", function () { go(cur - 1); });
      nextB.addEventListener("click", function () { go(cur + 1); });
      /* a tap on the sheet turns it, unless the reader is selecting its words, scrolling a long sheet, or taps a link */
      desk.addEventListener("click", function (e) {
        var sel = window.getSelection && window.getSelection();
        if ((sel && !sel.isCollapsed) || (e.target.closest && e.target.closest("a, button, input, .mn"))) return;
        go(cur < n - 1 ? cur + 1 : 0);
      });
      var tx = null, ty = 0;
      stage.addEventListener("touchstart", function (e) { tx = e.changedTouches[0].clientX; ty = e.changedTouches[0].clientY; }, { passive: true });
      stage.addEventListener("touchend", function (e) {
        if (tx === null) return;
        var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null;
        if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
        go(cur + ((dx > 0) === (S.lang === "ar") ? 1 : -1));
      }, { passive: true });
      stage.tabIndex = 0;
      stage.setAttribute("aria-roledescription", "deck");
      stage.addEventListener("keydown", function (e) {
        var fwd = S.lang === "ar" ? "ArrowLeft" : "ArrowRight", back = S.lang === "ar" ? "ArrowRight" : "ArrowLeft";
        if (e.key === fwd) { go(cur + 1); e.preventDefault(); } else if (e.key === back) { go(cur - 1); e.preventDefault(); }
      });
      cur = -1; go(0);
    }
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
