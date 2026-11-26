  /* ------------------------------------------------------------------ a lecture video (4.1)
     { t: "video", src: "https://….mp4", title?: "…", caption?: "…", poster?: "https://….jpg", cover?: { … } }
     cover: a thumbnail drawn on the page in the site's theme colours (so it follows the reader's theme and accent),
     shown until the video first plays: { title: "Why do computers <em>use binary?</em>", tag: "…",
     chip: ["ON", "1", "OFF", "0"], vs: [{ name, big, small }, { name, big, small }] }
     A 16:9 player with its own controls: a large play button, a seek bar (buffered and played, with a time preview),
     time, back / forward 10 seconds, volume, speed and full screen, and keyboard keys (Space or K, the arrow keys, M, F).
     The controls hide while the video plays and come back on any movement.
     Protection, as far as a web page can go: no download button and no picture-in-picture (controlsList, the
     disablePictureInPicture attribute), no right-click menu on the player, and the video pauses behind a solid black
     cover whenever the tab is hidden or the window loses focus, lifted when the reader comes back. A faint watermark
     (forlab.me, and the reader's email or username when signed in) drifts to a new place every few seconds, so a
     recording cannot simply crop it out. */
  var VP_ICON = {
    play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" stroke="none"/>',
    replay: '<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.6h4.6"/>',
    back: '<path d="M11 6 5 12l6 6M19 6l-6 6 6 6"/>',
    fwd: '<path d="m13 6 6 6-6 6M5 6l6 6-6 6"/>',
    vol: '<path d="M4.5 9.5v5h3.2l4.3 3.6V5.9L7.7 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    mute: '<path d="M4.5 9.5v5h3.2l4.3 3.6V5.9L7.7 9.5zM16 9.5l5 5M21 9.5l-5 5"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    exit: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'
  };
  function vpIcon(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + VP_ICON[n] + "</svg>"; }
  function vpTime(s) {
    if (!isFinite(s) || s < 0) s = 0;
    var m = Math.floor(s / 60), r = Math.floor(s % 60);
    return m + ":" + (r < 10 ? "0" : "") + r;
  }
  /* who is watching, for the watermark: the account's email when it has one, else its username */
  function vpViewer() {
    var a = window.ForlabAccount, who = null;
    try {
      if (a && a.email) who = a.email();
      if (!who && a && a.user) who = a.user();
    } catch (e) { who = null; }
    return who ? "forlab.me · " + who : "forlab.me";
  }

  B.video = function (b) {
    var fig = h("figure", "vp rv");
    var box = h("div", "vp-box");
    box.tabIndex = 0;
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", "Video player" + (b.title ? ": " + b.title : "") + ". Space plays or pauses; the arrow keys skip.");

    var v = document.createElement("video");
    v.className = "vp-v";
    v.preload = "metadata";
    v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.setAttribute("controlsList", "nodownload noremoteplayback noplaybackrate");
    v.setAttribute("disablePictureInPicture", "");
    v.disablePictureInPicture = true;
    v.setAttribute("disableRemotePlayback", "");
    if (b.poster) v.poster = b.poster;
    /* with no poster, a moment into the video is shown instead of a black frame (a media fragment) */
    v.src = b.poster || /#t=/.test(b.src) ? b.src : b.src + "#t=0.1";
    v.textContent = "Your browser cannot play this video.";

    var cover = null;
    if (b.cover) {
      var c = b.cover, ch = c.chip || [];
      var pins = "";
      for (var pi = 0; pi < 4; pi++) {
        var x = 34 + pi * 14, y = 34 + pi * 14;
        pins += "<path d='M" + x + " 14 V28 M" + x + " 92 V106 M14 " + y + " H28 M92 " + y + " H106'/>";
      }
      /* a half of the chip: a small label and a big value, made smaller when they are longer, so they always fit */
      function half(lb, val) {
        lb = String(lb || ""); val = String(val || "");
        return "<b style='font-size:" + n2c(Math.min(1.8, 8.4 / Math.max(1, lb.length))) + "cqw'>" + lb + "</b>" +
          "<i style='font-size:" + n2c(Math.min(5, 9 / Math.max(1, val.length))) + "cqw'>" + val + "</i>";
      }
      function n2c(x) { return Math.round(x * 100) / 100; }
      cover = h("div", "vp-cover");
      cover.setAttribute("aria-hidden", "true");
      cover.innerHTML =
        "<svg class='vp-cv-bg' viewBox='0 0 160 90' preserveAspectRatio='none'><g class='vp-cv-tr'>" +
          "<path d='M0 8 H22 L30 16 V26'/><path d='M0 70 H12 L20 62 H34'/><path d='M160 74 H140 L132 82 V90'/><path d='M118 90 V84 L126 76 H160'/><path d='M60 0 V6 L66 12 H86'/></g>" +
          "<g class='vp-cv-dots'><circle cx='30' cy='27' r='1.4'/><circle cx='34' cy='62' r='1.4'/><circle cx='132' cy='90' r='1.4'/><circle cx='86' cy='12' r='1.4'/></g></svg>" +
        "<div class='vp-cv-bits'><span>1001 0101</span><span>0110 1011</span><span>1100 1000</span></div>" +
        "<div class='vp-cv-chip'><svg viewBox='0 0 120 120'><g class='vp-cv-pins'>" + pins + "</g><rect class='vp-cv-die' x='26' y='26' width='68' height='68' rx='10'/></svg>" +
          "<div class='vp-cv-sw'><span class='on'>" + half(ch[0], ch[1]) + "</span><span class='off'>" + half(ch[2], ch[3]) + "</span></div></div>" +
        "<div class='vp-cv-text'><p class='vp-cv-title'>" + (c.title || b.title || "") + "</p>" +
          (c.vs && c.vs.length === 2 ? "<div class='vp-cv-vs'>" + c.vs.map(function (x, k) {
            return (k ? "<span class='vp-cv-or'>vs</span>" : "") + "<div class='vp-cv-side s" + k + "'><b>" + x.name + "</b><span>" + x.big + "</span><small>" + (x.small || "") + "</small></div>";
          }).join("") + "</div>" : "") + "</div>" +
        (c.tag ? "<span class='vp-cv-tag'>" + c.tag + "</span>" : "");
    }
    var wm = h("div", "vp-wm", esc(vpViewer()));
    wm.setAttribute("aria-hidden", "true");
    var big = button("vp-big", vpIcon("play"));
    big.setAttribute("aria-label", "Play the video");
    var spin = h("div", "vp-spin");
    spin.setAttribute("aria-hidden", "true");
    var veil = h("div", "vp-veil", "<span>" + vpIcon("pause") + "Paused while you are away</span>");
    veil.hidden = true;
    var oops = h("div", "vp-oops");
    oops.hidden = true;

    /* the control bar */
    var bar = h("div", "vp-bar");
    var track = h("div", "vp-track", "<span class='vp-buf'></span><span class='vp-fill'></span><span class='vp-thumb'></span><span class='vp-tip'>0:00</span>");
    track.tabIndex = 0;
    track.setAttribute("role", "slider");
    track.setAttribute("aria-label", "Seek");
    track.setAttribute("aria-valuemin", "0");
    var row = h("div", "vp-row");
    var playB = button("vp-btn vp-play", vpIcon("play")); playB.setAttribute("aria-label", "Play");
    var backB = button("vp-btn", vpIcon("back")); backB.setAttribute("aria-label", "Back 10 seconds"); backB.dataset.key = "←";
    var fwdB = button("vp-btn", vpIcon("fwd")); fwdB.setAttribute("aria-label", "Forward 10 seconds"); fwdB.dataset.key = "→";
    var muteB = button("vp-btn vp-mute", vpIcon("vol")); muteB.setAttribute("aria-label", "Mute"); muteB.dataset.key = "M";
    var vol = document.createElement("input");
    vol.type = "range"; vol.min = "0"; vol.max = "1"; vol.step = "0.05"; vol.value = "1";
    vol.className = "vp-vol"; vol.setAttribute("aria-label", "Volume");
    var time = h("span", "vp-time", "0:00 <i>/</i> 0:00");
    var gap = h("span", "vp-gap");
    var speedB = button("vp-btn vp-speed", "1×"); speedB.setAttribute("aria-label", "Playback speed: 1×"); 
    var fullB = button("vp-btn vp-full", vpIcon("full")); fullB.setAttribute("aria-label", "Full screen"); fullB.dataset.key = "F";
    add(row, playB, backB, fwdB, h("span", "vp-volgrp"), time, gap, speedB, fullB);
    add(row.querySelector(".vp-volgrp"), muteB, vol);
    add(bar, track, row);

    add(box, v, cover, wm, spin, big, oops, veil, bar);
    /* the drawn thumbnail goes once the video has started, and does not come back */
    if (cover) v.addEventListener("play", function () { box.classList.add("started"); });
    add(fig, box);
    if (b.title || b.caption) add(fig, h("figcaption", null, (b.title ? "<b>" + b.title + "</b>" : "") + (b.caption ? "<span>" + b.caption + "</span>" : "")));

    /* ---- playing */
    var SPEEDS = [1, 1.25, 1.5, 2, 0.75];
    function toggle() {
      if (!veil.hidden) return;
      if (v.paused || v.ended) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
    }
    function skip(s) { if (isFinite(v.duration)) v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + s)); wake(); }
    function state() {
      var playing = !v.paused && !v.ended;
      box.classList.toggle("playing", playing);
      box.classList.toggle("ended", v.ended);
      playB.innerHTML = vpIcon(v.ended ? "replay" : playing ? "pause" : "play");
      playB.setAttribute("aria-label", playing ? "Pause" : v.ended ? "Play again" : "Play");
      big.innerHTML = vpIcon(v.ended ? "replay" : "play");
      big.setAttribute("aria-label", v.ended ? "Play the video again" : "Play the video");
    }
    function paint() {
      var d = isFinite(v.duration) ? v.duration : 0, t = v.currentTime || 0, f = d ? t / d : 0;
      track.style.setProperty("--p", (f * 100).toFixed(3) + "%");
      track.setAttribute("aria-valuemax", String(Math.round(d)));
      track.setAttribute("aria-valuenow", String(Math.round(t)));
      track.setAttribute("aria-valuetext", vpTime(t) + " of " + vpTime(d));
      time.innerHTML = vpTime(t) + " <i>/</i> " + vpTime(d);
      var buf = 0;
      try { for (var i = 0; i < v.buffered.length; i++) if (v.buffered.start(i) <= t + 0.5) buf = Math.max(buf, v.buffered.end(i)); } catch (e) { buf = 0; }
      track.style.setProperty("--b", (d ? buf / d * 100 : 0).toFixed(3) + "%");
    }
    function sound() {
      var m = v.muted || v.volume === 0;
      muteB.innerHTML = vpIcon(m ? "mute" : "vol");
      muteB.setAttribute("aria-label", m ? "Unmute" : "Mute");
      vol.value = String(m ? 0 : v.volume);
      vol.style.setProperty("--v", (m ? 0 : v.volume * 100) + "%");
    }
    ["play", "pause", "ended", "loadedmetadata"].forEach(function (e) { v.addEventListener(e, function () { state(); paint(); }); });
    v.addEventListener("timeupdate", paint);
    v.addEventListener("progress", paint);
    v.addEventListener("durationchange", paint);
    v.addEventListener("volumechange", sound);
    v.addEventListener("waiting", function () { box.classList.add("busy"); });
    ["playing", "canplay", "pause", "seeked"].forEach(function (e) { v.addEventListener(e, function () { box.classList.remove("busy"); }); });
    v.addEventListener("error", function () {
      box.classList.remove("busy");
      box.classList.add("broken");
      oops.hidden = false;
      oops.innerHTML = "<p>The video could not be loaded. Check your connection and try again.</p>";
      var again = button("btn sm", "Try again");
      again.addEventListener("click", function (e) { e.stopPropagation(); box.classList.remove("broken"); oops.hidden = true; v.load(); });
      add(oops, again);
    });

    v.addEventListener("click", toggle);
    v.addEventListener("dblclick", function () { full(); });
    big.addEventListener("click", function (e) { e.stopPropagation(); toggle(); });
    playB.addEventListener("click", toggle);
    backB.addEventListener("click", function () { skip(-10); });
    fwdB.addEventListener("click", function () { skip(10); });
    muteB.addEventListener("click", function () { if (v.muted || v.volume === 0) { v.muted = false; if (!v.volume) v.volume = 0.6; } else v.muted = true; });
    vol.addEventListener("input", function () { v.volume = +vol.value; v.muted = +vol.value === 0; });
    speedB.addEventListener("click", function () {
      var s = SPEEDS[(SPEEDS.indexOf(v.playbackRate) + 1) % SPEEDS.length] || 1;
      v.playbackRate = s;
      speedB.textContent = s + "×";
      speedB.setAttribute("aria-label", "Playback speed: " + s + "×");
    });

    /* ---- seeking: press, drag, or the arrow keys on the bar */
    var dragging = false;
    function at(e) {
      var r = track.getBoundingClientRect();
      return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    }
    function seekTo(f) { if (isFinite(v.duration)) { v.currentTime = f * v.duration; paint(); } }
    function tip(f) {
      track.style.setProperty("--h", (f * 100).toFixed(3) + "%");
      track.querySelector(".vp-tip").textContent = vpTime(f * (isFinite(v.duration) ? v.duration : 0));
    }
    track.addEventListener("pointerdown", function (e) {
      dragging = true;
      track.classList.add("drag");
      try { track.setPointerCapture(e.pointerId); } catch (err) { /* not captured */ }
      var f = at(e); tip(f); seekTo(f);
    });
    track.addEventListener("pointermove", function (e) { var f = at(e); tip(f); if (dragging) seekTo(f); });
    function release() { dragging = false; track.classList.remove("drag"); }
    track.addEventListener("pointerup", release);
    track.addEventListener("pointercancel", release);
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); e.stopPropagation(); skip(-5); }
      else if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); e.stopPropagation(); skip(5); }
      else if (e.key === "Home") { e.preventDefault(); seekTo(0); }
      else if (e.key === "End") { e.preventDefault(); seekTo(1); }
    });

    /* ---- full screen: the whole player, so the watermark and the controls go with it */
    function isFull() { return (document.fullscreenElement || document.webkitFullscreenElement) === box; }
    function full() {
      if (isFull()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      if (box.requestFullscreen) box.requestFullscreen().catch(function () {});
      else if (box.webkitRequestFullscreen) box.webkitRequestFullscreen();
      else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); /* iPhone: only the video itself can go full screen */
    }
    fullB.addEventListener("click", full);
    function fullState() {
      var on = isFull();
      box.classList.toggle("is-full", on);
      fullB.innerHTML = vpIcon(on ? "exit" : "full");
      fullB.setAttribute("aria-label", on ? "Exit full screen" : "Full screen");
    }
    document.addEventListener("fullscreenchange", fullState);
    document.addEventListener("webkitfullscreenchange", fullState);

    /* ---- the controls hide while the video plays and nothing moves */
    var idle = 0;
    /* the controls' names, shown in the site's own small card above the control (never the browser's tooltip);
       they read the control's current name, so Play / Pause and Mute / Unmute stay right */
    playB.dataset.key = "Space";
    var vtip = h("div", "vp-ctip"), vtipFor = null;
    vtip.setAttribute("aria-hidden", "true");
    add(box, vtip);
    function vpShowTip(el) {
      vtipFor = el;
      var k = el.dataset.key;
      vtip.innerHTML = esc(el.getAttribute("aria-label") || "") + (k ? "<kbd>" + esc(k) + "</kbd>" : "");
      vtip.classList.add("on");
      var br = el.getBoundingClientRect(), bx = box.getBoundingClientRect(), w = vtip.offsetWidth;
      vtip.style.left = Math.round(Math.max(6, Math.min(bx.width - w - 6, br.left - bx.left + br.width / 2 - w / 2))) + "px";
      vtip.style.top = Math.round(br.top - bx.top - vtip.offsetHeight - 10) + "px";
    }
    function vpHideTip() { vtipFor = null; vtip.classList.remove("on"); }
    function vpTipTarget(t) { var el = t && t.closest ? t.closest(".vp-btn, .vp-vol") : null; return el && box.contains(el) ? el : null; }
    box.addEventListener("pointerover", function (e) { if (e.pointerType !== "mouse") return; var el = vpTipTarget(e.target); if (el) vpShowTip(el); });
    box.addEventListener("pointerout", function (e) { var el = vpTipTarget(e.target); if (el && !(e.relatedTarget && el.contains(e.relatedTarget))) vpHideTip(); });
    box.addEventListener("pointerleave", vpHideTip);
    box.addEventListener("focusin", function (e) { var el = vpTipTarget(e.target); if (el && el.matches(":focus-visible")) vpShowTip(el); });
    box.addEventListener("focusout", vpHideTip);
    box.addEventListener("click", function () { var el = vtipFor; if (el) setTimeout(function () { if (vtipFor === el) vpShowTip(el); }, 0); });

    function wake() {
      box.classList.add("awake");
      clearTimeout(idle);
      idle = setTimeout(function () { if (!v.paused && !dragging && !bar.contains(document.activeElement)) box.classList.remove("awake"); }, 2600);
    }
    ["pointermove", "pointerdown", "focusin"].forEach(function (e) { box.addEventListener(e, wake); });
    box.addEventListener("pointerleave", function () { if (!v.paused) { clearTimeout(idle); idle = setTimeout(function () { box.classList.remove("awake"); }, 600); } });
    v.addEventListener("pause", wake);

    /* ---- keys, while the player has focus */
    box.addEventListener("keydown", function (e) {
      if (e.target === vol || e.ctrlKey || e.metaKey || e.altKey) return;
      var k = e.key;
      if (k === " " || k === "k" || k === "K") { if (e.target.tagName === "BUTTON" && k === " ") return; e.preventDefault(); toggle(); }
      else if (k === "ArrowLeft") { e.preventDefault(); skip(-5); }
      else if (k === "ArrowRight") { e.preventDefault(); skip(5); }
      else if (k === "j" || k === "J") skip(-10);
      else if (k === "l" || k === "L") skip(10);
      else if (k === "m" || k === "M") muteB.click();
      else if (k === "f" || k === "F") full();
      else return;
      wake();
    });

    /* ---- protection: no right-click menu, no dragging the video out */
    box.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    box.addEventListener("dragstart", function (e) { e.preventDefault(); });

    /* ---- away from the page: pause, and cover the picture until the reader is back */
    function away() {
      if (!box.isConnected) return;
      if (!v.paused) v.pause();
      veil.hidden = false;
      box.classList.add("veiled");
    }
    function back() {
      if (document.visibilityState === "hidden") return;
      veil.hidden = true;
      box.classList.remove("veiled");
    }
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") away(); else if (document.hasFocus()) back(); });
    window.addEventListener("blur", away);
    window.addEventListener("focus", back);
    window.addEventListener("pagehide", away);

    /* ---- the watermark drifts to a new place every few seconds (it is inside the player, so full screen keeps it) */
    var spots = [[8, 10], [62, 14], [30, 42], [70, 58], [12, 72], [46, 22], [56, 80], [22, 26], [64, 36], [36, 66]], spot = 0;
    function drift() {
      spot = (spot + 3 + Math.floor(Math.random() * 4)) % spots.length;
      var s = spots[spot];
      wm.style.left = s[0] + "%";
      wm.style.top = s[1] + "%";
      wm.textContent = vpViewer(); /* the reader may sign in after the page was built */
    }
    drift();
    setInterval(function () { if (box.isConnected) drift(); }, 6000);

    state(); paint(); sound();
    box.classList.add("awake");
    return fig;
  };

