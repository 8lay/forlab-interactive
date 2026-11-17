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
    trash: icon('<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7M10 10.5v6M14 10.5v6"/>'),
    copy: icon('<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M5 15V6a1 1 0 0 1 1-1h9"/>'),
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
  var SKIP = "svg, script, style, .quiz-sec, .sec-end, .pager, .refs, .tally, .plus-tag, .why, input, textarea, [hidden], .type-row, .gloss-tools, .chat-ctl, .calc, .bits";
  function textNodes(scope) {
    var w = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, null), out = [], n;
    while ((n = w.nextNode())) if (n.nodeValue && n.parentNode && !n.parentNode.closest(SKIP)) out.push(n);
    return out;
  }

  /* ================================================================== the reader's own notes
     A note is anchored by its section, the exact words selected, and which occurrence of those words it is.
     Notes are kept like progress (theme.js): one record per lecture, each note an item with its own time, so they
     sync to the account and merge between devices. A deleted note stays as an empty item so the deletion travels too. */
  var NKEY = "forlab:efc:notes-" + L.code + ":state";
  function loadNotes() {
    try { var s = JSON.parse(localStorage.getItem(NKEY) || "null"); if (s && s.items) return s; } catch (e) { /* unreadable */ }
    return { items: {}, resetAt: 0 };
  }
  var notes = loadNotes();
  /* notes belong to an account: a guest can select and copy text, but is asked to sign in before adding a note */
  function signedIn() { return !!(window.ForlabAccount && window.ForlabAccount.user()); }
  function askToSignIn() {
    if (window.ForlabUI && window.ForlabUI.signIn) window.ForlabUI.signIn("Sign in to add notes and highlights.");
    else toast("Sign in to add notes and highlights.");
  }
  function saveNotes() {
    notes.at = Date.now();
    try { localStorage.setItem(NKEY, JSON.stringify(notes)); } catch (e) { /* storage unavailable */ }
    if (window.ForlabAccount) window.ForlabAccount.saveProgress("efc", "notes-" + L.code, notes);
  }
  function liveNotes() {
    return Object.keys(notes.items).filter(function (id) { return notes.items[id] && notes.items[id].v; })
      .map(function (id) { var v = notes.items[id].v; return { id: id, s: v.s, q: v.q, n: v.n || 0, t: v.t || "" }; });
  }

  function unrender() {
    Array.prototype.forEach.call(main.querySelectorAll("span.un"), function (sp) {
      var p = sp.parentNode;
      while (sp.firstChild) p.insertBefore(sp.firstChild, sp);
      p.removeChild(sp);
      p.normalize();
    });
  }
  function place(note) {
    var scene = document.getElementById("s" + (note.s + 1));
    if (!scene) return false;
    var nodes = textNodes(scene), full = "", starts = [];
    nodes.forEach(function (n) { starts.push(full.length); full += n.nodeValue.replace(/\u2004/g, " "); });
    var at = -1, from = 0;
    for (var k = 0; k <= note.n; k++) { at = full.indexOf(note.q, from); if (at === -1) break; from = at + 1; }
    if (at === -1) at = full.indexOf(note.q); /* the text moved a little: fall back to its first occurrence */
    if (at === -1) return false;
    var end = at + note.q.length;
    for (var i = nodes.length - 1; i >= 0; i--) {
      var a = Math.max(at, starts[i]) - starts[i], b = Math.min(end, starts[i] + nodes[i].nodeValue.length) - starts[i];
      if (b <= a) continue;
      var piece = nodes[i].splitText(a);
      piece.splitText(b - a);
      if (!piece.nodeValue.trim()) continue;
      var sp = el("span", "un" + (note.t ? " has-note" : ""));
      sp.dataset.id = note.id;
      sp.tabIndex = 0;
      sp.setAttribute("role", "button");
      sp.setAttribute("aria-label", note.t ? "Your note: " + note.t : "Your highlight");
      piece.parentNode.replaceChild(sp, piece);
      sp.appendChild(piece);
    }
    return true;
  }
  var list = null;
  function render() {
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

  /* what the reader has selected, as an anchor; null when it is not something a note can attach to */
  function anchorFromSelection() {
    var sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    var r = sel.getRangeAt(0);
    var startEl = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentNode;
    var endEl = r.endContainer.nodeType === 1 ? r.endContainer : r.endContainer.parentNode;
    var scene = startEl && startEl.closest ? startEl.closest(".scene") : null;
    if (!scene || !endEl.closest || endEl.closest(".scene") !== scene) return null;
    var nodes = textNodes(scene), full = "", raw = "", a = -1, b = -1;
    nodes.forEach(function (n) {
      if (r.intersectsNode(n)) {
        var s = n === r.startContainer ? r.startOffset : 0, e = n === r.endContainer ? r.endOffset : n.nodeValue.length;
        if (e > s) { if (a === -1) a = full.length + s; b = full.length + e; }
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
    /* raw keeps the page's own spacing, so copied text carries the reader's marks */
    return { s: +scene.dataset.i, q: q, raw: raw.slice(a, b), n: n, rect: r.getBoundingClientRect() };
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
    showCard("<button type='button' data-a='note'>" + I.pencil + "Add note</button><button type='button' data-a='mark'>" + I.marker + "Highlight</button><button type='button' data-a='copy'>" + I.copy + "Copy</button>", anchor.rect, "bar");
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
    saveNotes(); render();
  }

  card.addEventListener("mousedown", function (e) { if (e.target.tagName !== "TEXTAREA") e.preventDefault(); }); /* keep the selection */
  card.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-a]") : null;
    if (!b || !cardFor) return;
    var a = b.dataset.a, c = cardFor;
    if ((a === "note" || a === "mark") && !signedIn()) { hideCard(); askToSignIn(); }
    else if (a === "note") editor(null, c.anchor, c.anchor.rect);
    else if (a === "mark") { put(null, c.anchor, ""); window.getSelection().removeAllRanges(); hideCard(); }
    else if (a === "copy") {
      var done = function () { toast("Copied"); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(c.anchor.raw || c.anchor.q).then(done, function () { toast("Could not copy"); });
      else { window.FORLAB_COPYING = true; try { document.execCommand("copy"); done(); } catch (err) { toast("Could not copy"); } window.FORLAB_COPYING = false; }
      hideCard();
    }
    else if (a === "save") { var t = card.querySelector("textarea").value.trim(); put(c.id, c.anchor, t); window.getSelection().removeAllRanges(); hideCard(); }
    else if (a === "cancel") hideCard();
    else if (a === "edit") editor(c.id, null, c.rect);
    else if (a === "delete") { notes.items[c.id] = { v: null, at: Date.now() }; saveNotes(); render(); hideCard(); }
  });
  card.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { e.stopPropagation(); hideCard(); }
    else if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && card.dataset.kind === "edit") card.querySelector("[data-a=save]").click();
  });

  function offerForSelection() {
    if (card.dataset.kind === "edit" && !card.hidden) return;
    var a = anchorFromSelection();
    if (!a) { if (!card.hidden && card.dataset.kind === "bar") hideCard(); return; }
    if (a.tooLong) { if (!card.hidden && card.dataset.kind === "bar") hideCard(); toast("Select a shorter passage (up to 400 characters) to copy it or add a note."); return; }
    toolbar(a);
  }
  document.addEventListener("mouseup", function (e) { if (!card.contains(e.target)) setTimeout(offerForSelection, 0); });
  document.addEventListener("touchend", function (e) { if (!card.contains(e.target)) setTimeout(offerForSelection, 250); });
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
  window.addEventListener("scroll", function () { if (!card.hidden && card.dataset.kind !== "edit" && Math.abs(window.scrollY - shownAt) > 80) hideCard(); }, { passive: true });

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
  window.addEventListener("forlab:progress", function () { notes = loadNotes(); render(); });
  window.addEventListener("forlab:account", function () { notes = loadNotes(); hideCard(); render(); });
  render();

  /* ================================================================== voice
     Reads text aloud with the browser's built-in speech engine, choosing the most natural English voice installed.
     Off until the reader turns it on. In voice mode, point at a passage and press Enter to hear it. */
  var bar = document.querySelector(".bar-in"), menuBtn = document.getElementById("menuBtn");
  var synth = window.speechSynthesis || null;
  var voiceBtn = el("button", "bar-btn", I.sound + "<span class='hide-s'>Voice</span>");
  voiceBtn.type = "button"; voiceBtn.id = "voiceBtn";
  voiceBtn.setAttribute("aria-pressed", "false");
  voiceBtn.title = "Voice: hear the lecture read aloud";
  if (bar) bar.insertBefore(voiceBtn, menuBtn);

  var READABLE = "h1, h2, h3, h4, p, li, td, th, dd, figcaption, .bubble, .chip, .qt, .ans, .toast, .pn, .layer, .gcard";
  var on = false, target = null, queue = [], speaking = null, paused = false, rate = 1, voice = null;
  var ctl = el("div", "voice-ctl");
  ctl.hidden = true;
  ctl.setAttribute("role", "group");
  ctl.setAttribute("aria-label", "Voice controls");
  ctl.innerHTML = "<span class='voice-tip'>Point at text and press <kbd>Enter</kbd></span>" +
    "<button type='button' data-v='section' title='Read this section'>" + I.play + "<span>Section</span></button>" +
    "<button type='button' data-v='pause' title='Pause or resume' disabled>" + I.pause + "</button>" +
    "<button type='button' data-v='stop' title='Stop' disabled>" + I.stop + "</button>" +
    "<button type='button' data-v='rate' title='Reading speed'>1×</button>" +
    "<button type='button' data-v='off' title='Turn voice off'>" + I.close + "</button>";
  document.body.appendChild(ctl);

  function pickVoice() {
    if (!synth) return;
    var all = synth.getVoices().filter(function (v) { return /^en[-_]/i.test(v.lang) || v.lang === "en"; });
    if (!all.length) return;
    function score(v) {
      var s = 0, n = v.name;
      if (/natural|neural|premium|enhanced/i.test(n)) s += 50;
      if (/google/i.test(n)) s += 30;
      if (/(aria|jenny|sonia|libby|ryan|guy|samantha|daniel|karen|serena)/i.test(n)) s += 20;
      if (/en[-_]GB/i.test(v.lang)) s += 6; else if (/en[-_]US/i.test(v.lang)) s += 5;
      if (v.localService === false) s += 3;
      if (/espeak|compact/i.test(n)) s -= 40;
      return s;
    }
    voice = all.sort(function (a, b) { return score(b) - score(a); })[0];
  }
  if (synth) { pickVoice(); if (synth.addEventListener) synth.addEventListener("voiceschanged", pickVoice); }

  function clean(node) {
    var c = node.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll("svg, .tog, .n, .gn, .plus-tag, button, .ga, .who, sup"), function (x) { x.parentNode.removeChild(x); });
    return c.textContent.replace(/[✎]/g, "").replace(/\s+/g, " ").replace(/\s([.,;:!?])/g, "$1").trim();
  }
  function setState() {
    var busy = !!speaking || queue.length > 0;
    ctl.querySelector("[data-v=pause]").disabled = !busy;
    ctl.querySelector("[data-v=stop]").disabled = !busy;
    ctl.querySelector("[data-v=pause]").innerHTML = paused ? I.play : I.pause;
    ctl.querySelector("[data-v=rate]").textContent = rate + "×";
    ctl.classList.toggle("busy", busy);
  }
  function unmarkNow() { Array.prototype.forEach.call(main.querySelectorAll(".voice-now"), function (x) { x.classList.remove("voice-now"); }); }
  function next() {
    unmarkNow();
    var item = queue.shift();
    if (!item) { speaking = null; setState(); return; }
    var u = new SpeechSynthesisUtterance(item.text);
    if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = "en-GB";
    u.rate = rate;
    u.onend = u.onerror = function () { if (speaking === u) { speaking = null; next(); } };
    speaking = u;
    if (item.el && item.el.isConnected) { item.el.classList.add("voice-now"); if (item.scroll) item.el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" }); }
    synth.speak(u);
    setState();
  }
  function stop() { queue = []; speaking = null; paused = false; if (synth) synth.cancel(); unmarkNow(); setState(); }
  /* long passages are spoken a sentence at a time: some browsers cut off a long utterance */
  function say(parts) {
    stop();
    parts.forEach(function (p) {
      (p.text.match(/[^.!?]+[.!?]*["”’)]*\s*/g) || [p.text]).forEach(function (s, i) { s = s.trim(); if (s) queue.push({ text: s, el: p.el, scroll: p.scroll && i === 0 }); });
    });
    if (queue.length) next();
  }
  function readable(node) {
    var e = node && node.closest ? node.closest(READABLE) : null;
    return e && main.contains(e) && !e.closest(SKIP) && clean(e) ? e : null;
  }
  function setTarget(e) {
    if (target === e) return;
    if (target) target.classList.remove("voice-target");
    target = e;
    if (target) target.classList.add("voice-target");
  }
  function turn(state) {
    if (state && !synth) { toast("This browser has no built-in voice. Try Chrome, Edge or Safari."); return; }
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
      pickVoice();
      if (!voice) toast("No English voice was found on this device; the default voice will be used.");
      voiceBtn.blur(); /* otherwise the next Enter would press this button again and turn the voice off */
    }
  }
  voiceBtn.addEventListener("click", function () { turn(!on); });
  main.addEventListener("mouseover", function (e) { if (on) setTarget(readable(e.target)); });
  main.addEventListener("focusin", function (e) { if (on) setTarget(readable(e.target)); });
  document.addEventListener("keydown", function (e) {
    if (!on) return;
    if (e.key === "Escape" && (speaking || queue.length)) { stop(); return; }
    if (e.key !== "Enter" || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON" || tag === "A" || tag === "SELECT" || (t && t.isContentEditable) || (t.closest && t.closest("#forlab-theme, .find, .ntool"))) return;
    var sel = window.getSelection(), picked = sel && !sel.isCollapsed ? sel.toString().replace(/\s+/g, " ").trim() : "";
    if (picked) { e.preventDefault(); say([{ text: picked, el: null }]); }
    else if (target) { e.preventDefault(); say([{ text: clean(target), el: target }]); }
  });
  ctl.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-v]") : null;
    if (!b) return;
    var v = b.dataset.v;
    if (v === "off") turn(false);
    else if (v === "stop") stop();
    else if (v === "pause") { if (paused) { synth.resume(); paused = false; } else { synth.pause(); paused = true; } setState(); }
    else if (v === "rate") { rate = rate === 1 ? 1.25 : rate === 1.25 ? 0.8 : 1; setState(); }
    else if (v === "section") {
      /* the section in the middle of the screen */
      var scenes = main.querySelectorAll(".scene"), mid = window.innerHeight / 2, cur = null;
      Array.prototype.forEach.call(scenes, function (s) { var r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom >= mid && s.offsetParent !== null) cur = s; });
      if (!cur) cur = main.querySelector(".scene");
      var parts = [], seen = [];
      Array.prototype.forEach.call(cur.querySelectorAll(READABLE), function (x) {
        if (x.closest(SKIP) || x.offsetParent === null) return;
        if (seen.some(function (p) { return p.contains(x); })) return; /* a list item inside a card is read once, with its card */
        if (x.closest(".reveal-a") && !x.closest(".reveal-item.open")) return;
        var text = clean(x);
        if (text) { seen.push(x); parts.push({ text: text, el: x, scroll: true }); }
      });
      say(parts);
    }
  });
  window.addEventListener("pagehide", function () { if (synth) synth.cancel(); });
  window.addEventListener("forlab:account", function () { if (on && window.ForlabAccount && !window.ForlabAccount.user()) turn(false); });
})();
