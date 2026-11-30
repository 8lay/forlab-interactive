  /* ------------------------------------------------------------------ study-note popover */
  function popovers() {
    var pop = h("div", "pop"); pop.id = "pop"; pop.setAttribute("role", "tooltip");
    document.body.appendChild(pop);
    var cur = null, hideT = null;
    function place(el) {
      var r = el.getBoundingClientRect();
      var pw = pop.offsetWidth, ph = pop.offsetHeight;
      var x = Math.max(12, Math.min(r.left + r.width / 2 - pw / 2, document.documentElement.clientWidth - pw - 12));
      var above = r.top - ph - 12 > 60;
      pop.classList.toggle("below", !above);
      pop.style.left = (x + window.scrollX) + "px";
      pop.style.top = ((above ? r.top - ph - 10 : r.bottom + 10) + window.scrollY) + "px";
      pop.style.setProperty("--ax", Math.max(14, Math.min(r.left + r.width / 2 - x - 5, pw - 24)) + "px");
    }
    function show(el) {
      if (document.body.classList.contains("notes-off")) return;
      /* a highlight for all students has no note to show; only an admin opens it, to edit or delete it */
      var admin = window.ForlabAccount && window.ForlabAccount.role && window.ForlabAccount.role() === "admin";
      if (!el.dataset.note && !(el.dataset.snId && admin)) return;
      clearTimeout(hideT);
      if (cur && cur !== el) cur.classList.remove("open");
      cur = el;
      pop.innerHTML = el.dataset.note || "<span class='pop-hl'>Highlighted for all students, with no note.</span>";
      pop.dir = "auto";
      if (el.dataset.snId && window.ForlabStudyNotePop) window.ForlabStudyNotePop(pop, el, hide);
      el.classList.add("open");
      el.setAttribute("aria-describedby", "pop");
      place(el);
      pop.classList.add("show");
    }
    var pinned = false;
    function hide(now) {
      clearTimeout(hideT);
      hideT = setTimeout(function () {
        pop.classList.remove("show");
        pinned = false;
        if (cur) { cur.classList.remove("open"); cur.removeAttribute("aria-describedby"); cur = null; }
      }, now ? 0 : 140);
    }
    function mnOf(e) { return e.target.closest ? e.target.closest(".mn") : null; }
    function inPop(e) { return e.target.closest ? e.target.closest(".pop") : null; }
    function canHover(m) { return !!(m && (!m.dataset.snId || m.dataset.note)); }
    /* hover and keyboard focus preview notes that have text; highlight-only public notes open on admin click/Enter */
    document.addEventListener("mouseover", function (e) { var m = mnOf(e); if (canHover(m) && !(pinned && cur !== m)) show(m); else if (inPop(e)) clearTimeout(hideT); });
    document.addEventListener("mouseout", function (e) { var m = mnOf(e); if (!pinned && (canHover(m) || inPop(e))) hide(false); });
    document.addEventListener("focusin", function (e) { var m = mnOf(e); if (canHover(m) && !pinned) show(m); });
    document.addEventListener("focusout", function (e) { var m = mnOf(e); if (!pinned && canHover(m)) hide(false); });
    document.addEventListener("click", function (e) {
      var m = mnOf(e);
      if (m && !m.dataset.note && !m.hasAttribute("tabindex")) m = null; /* a plain highlight: an ordinary part of the text */
      if (m) {
        e.preventDefault();
        if (pinned && cur === m) hide(true); else { show(m); pinned = true; }
      } else if (!inPop(e)) hide(true);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") hide(true);
      var m = mnOf(e);
      if (m && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); if (pinned && cur === m) hide(true); else { show(m); pinned = true; } }
    });
    window.addEventListener("scroll", function () { if (cur) hide(true); }, { passive: true });
    window.addEventListener("resize", function () { if (cur) place(cur); });
  }

  /* a themed in-page dialog (theme.js); falls back to the browser's own if that script is missing */
  function ask(o) {
    /* on an Arabic page the dialog (theme.js, out of reach of engine/i18n-ar.js) gets its words in Arabic first */
    var I = window.ForlabI18n;
    if (I) { o = Object.assign({}, o); ["title", "message", "confirmLabel"].forEach(function (k) { if (o[k]) o[k] = I.t(o[k]); }); o.cancelLabel = I.t(o.cancelLabel || "Cancel"); }
    return window.ForlabUI ? window.ForlabUI.confirm(o) : Promise.resolve(window.confirm(o.message));
  }

