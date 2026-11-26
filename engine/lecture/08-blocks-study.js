  /* ================================================================== study layouts: a lecture's own text, laid out
     to be scanned. Each block only arranges the words it is given: nothing is added, so a paragraph turned into
     points reads exactly as before, point after point. All of them follow the site's themes and either direction. */

  /* ---- points: the sentences of a paragraph (or the items of a list) as tiles, each with a small marker. A point may
     start with a few of its own words in bold (b), which is how the eye finds it again. Numbers only where the lecture
     itself numbers the items (numbered: true): a paragraph's sentences are not a numbered list.
     { t: "points", cols?: 1 | 2, tone?: "warn" (challenges, in red), numbered?, items: [{ b?, html }] }
     b + " " + html is the sentence, as in the lecture */
  B.points = function (b) {
    var items = b.items || [];
    var w = h("ol", "sl-points" + (b.cols === 2 ? " sl-two" : "") + (b.tone === "warn" ? " sl-warn" : ""));
    items.forEach(function (it, i) {
      var li = h("li", "sl-point rv");
      li.style.setProperty("--d", Math.min(i, 8) * 60 + "ms");
      li.innerHTML = (b.numbered ? "<span class='sl-n' aria-hidden='true'>" + (i + 1) + "</span>" : "<span class='sl-m' aria-hidden='true'></span>") + "<div class='sl-t'>" +
        (it.b ? "<b class='sl-lead'>" + it.b + "</b> " : "") + it.html + "</div>";
      add(w, li);
    });
    return w;
  };

  /* ---- quote: words someone said or wrote, as the lecture quotes them (its own «» marks), with who said it when the lecture says
     { t: "quote", title?, html, by? } */
  B.quote = function (b) {
    var f = h("figure", "sl-quote rv");
    f.innerHTML = (b.title ? "<p class='sl-q-k'>" + b.title + "</p>" : "") +
      "<blockquote class='sl-q-t'>" + b.html + "</blockquote>" + (b.by ? "<figcaption class='sl-q-by'>" + b.by + "</figcaption>" : "");
    return f;
  };

  /* ---- timeline: dated steps down a line. The line fills as the reader scrolls past, and each step lights up as
     it reaches the middle of the screen; tap a step to keep it lit. A step without a date has a plain dot.
     { t: "timeline", label?, items: [{ when?, html }] } */
  B.timeline = function (b) {
    var items = b.items || [];
    var w = h("div", "sl-tl rv"), line = h("div", "sl-tl-line"), fill = h("span", "sl-tl-fill");
    if (b.label) add(w, h("p", "sl-tl-label", b.label));
    line.setAttribute("aria-hidden", "true");
    add(line, fill);
    var ol = h("ol", "sl-tl-list");
    var rows = items.map(function (it) {
      var li = h("li", "sl-tl-item" + (it.when && it.when !== "—" ? "" : " sl-tl-nodate"));
      li.innerHTML = "<span class='sl-tl-dot' aria-hidden='true'></span>" +
        (it.when && it.when !== "—" ? "<span class='sl-tl-when'>" + it.when + "</span>" : "<span class='sl-tl-when sl-tl-dash'>" + (it.when || "") + "</span>") +
        "<div class='sl-tl-t'>" + it.html + "</div>";
      li.tabIndex = 0;
      li.addEventListener("click", function () { li.classList.toggle("pin"); });
      li.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); li.classList.toggle("pin"); } });
      add(ol, li);
      return li;
    });
    add(w, line, ol);
    var ticking = false;
    function frame() {
      ticking = false;
      var r = ol.getBoundingClientRect(), mid = (window.innerHeight || 800) * 0.55;
      var p = r.height ? Math.max(0, Math.min(1, (mid - r.top) / r.height)) : 0;
      fill.style.transform = "scaleY(" + p.toFixed(3) + ")";
      rows.forEach(function (li) { li.classList.toggle("on", li.getBoundingClientRect().top < mid); });
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
    if (window.IntersectionObserver) {
      var near = false;
      new IntersectionObserver(function (es) { near = es[0].isIntersecting; if (near) onScroll(); }, { rootMargin: "300px 0px" }).observe(w);
      window.addEventListener("scroll", function () { if (near) onScroll(); }, { passive: true });
      window.addEventListener("resize", function () { if (near) onScroll(); });
    } else rows.forEach(function (li) { li.classList.add("on"); });
    return w;
  };

  /* ---- key numbers: a strip of the lecture's own numbers and dates, each with the words the lecture gives it.
     The strip scrolls sideways inside itself on a narrow screen (the page never does).
     { t: "keynums", label?, items: [{ n, html }] } */
  B.keynums = function (b) {
    var w = h("div", "sl-kn rv");
    if (b.label) add(w, h("p", "sl-kn-label", b.label));
    var strip = h("ul", "sl-kn-strip");
    strip.setAttribute("tabindex", "0");
    if (b.label) strip.setAttribute("aria-label", plainOf(b.label));
    (b.items || []).forEach(function (it, i) {
      var li = h("li", "sl-kn-item");
      li.style.setProperty("--d", Math.min(i, 10) * 70 + "ms");
      li.innerHTML = "<b class='sl-kn-n'>" + it.n + "</b><span class='sl-kn-t'>" + it.html + "</span>";
      add(strip, li);
    });
    add(w, strip);
    return w;
  };
