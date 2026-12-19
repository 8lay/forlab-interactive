/* Forlab student CliQ checkout & paywall UI (Lectures 4.1+).
   Security: this script NEVER calculates or sends a price or discount to the server.
   Checkout sends ONLY { subjectId }; the backend computes and locks the exact payable JOD amount,
   verifies proof uploads, and gates Lectures 4.1+ strictly server-side. */
(function () {
  "use strict";

  var MAX_FILE_BYTES = 3 * 1024 * 1024; /* 3 MB */
  var ALLOWED_EXT = /\.(jpe?g|png|webp|pdf)$/i;
  var ALLOWED_MIME = { "image/jpeg": 1, "image/png": 1, "image/webp": 1, "application/pdf": 1 };
  var cssInjected = false;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* UI hint only — actual access enforcement happens strictly on the server. */
  function isPaidCode(code) {
    var m = String(code || "").trim().match(/^(\d+)\.(\d+)$/);
    if (!m) return false;
    var maj = Number(m[1]), min = Number(m[2]);
    return maj > 4 || (maj === 4 && min >= 1);
  }

  function injectCss() {
    if (cssInjected || !document.head) return;
    cssInjected = true;
    var st = document.createElement("style");
    st.id = "forlab-cliq-css";
    st.textContent =
      ".cq-box{text-align:start;color:var(--t-text,var(--ink,#1b2230));font-family:'IBM Plex Sans',system-ui,-apple-system,sans-serif}" +
      ".cq-box *{box-sizing:border-box}" +
      ".cq-price{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;padding:12px 14px;border:1px solid var(--t-line,var(--line,#e2dfd6));border-radius:10px;background:var(--t-sunk,var(--sunk,#f1efe9));margin:14px 0}" +
      ".cq-price b{font:700 1.35rem/1 'JetBrains Mono',ui-monospace,monospace;color:var(--t-text,var(--ink,#1b2230))}" +
      ".cq-price s{font:500 .92rem/1 'JetBrains Mono',ui-monospace,monospace;color:var(--t-muted,var(--muted,#667085))}" +
      ".cq-pill{display:inline-flex;align-items:center;padding:2px 9px;border-radius:99px;font-size:.75rem;font-weight:700;background:var(--t-ok-soft,var(--ok-soft,#e7f5ec));color:var(--t-ok,var(--ok,#1d7a46))}" +
      ".cq-pill.warn{background:rgba(217,119,6,.15);color:#9a5b00}" +
      ".cq-pill.bad{background:var(--t-bad-soft,var(--bad-soft,#fdecea));color:var(--t-bad,var(--bad,#b42318))}" +
      ".cq-alert{padding:11px 13px;border-radius:10px;margin:12px 0;font-size:.88rem;line-height:1.5;border:1px solid var(--t-line,var(--line,#e2dfd6));background:var(--t-sunk,var(--sunk,#f1efe9))}" +
      ".cq-alert.bad{border-color:color-mix(in srgb,var(--t-bad,#b42318) 38%,transparent);background:var(--t-bad-soft,#fdecea);color:var(--t-bad,#b42318)}" +
      ".cq-alert.ok{border-color:color-mix(in srgb,var(--t-ok,#1d7a46) 35%,transparent);background:var(--t-ok-soft,#e7f5ec);color:var(--t-ok,#1d7a46)}" +
      ".cq-step{margin:14px 0;padding:14px 15px;border:1px solid var(--t-line,var(--line,#e2dfd6));border-radius:11px;background:var(--t-surface,var(--surface,#fff))}" +
      ".cq-step h3{margin:0 0 8px;font-size:.9rem;font-weight:700;display:flex;align-items:center;gap:8px}" +
      ".cq-step-n{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--t-accent,var(--accent,#2457d6));color:var(--t-on-accent,#fff);font-size:.75rem;font-weight:700;flex:none}" +
      ".cq-kv{display:grid;gap:8px;margin:10px 0 0}" +
      ".cq-kv-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 11px;border-radius:8px;background:var(--t-sunk,var(--sunk,#f1efe9))}" +
      ".cq-kv-row span{display:block;font-size:.73rem;color:var(--t-muted,var(--muted,#667085))}" +
      ".cq-kv-val{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:2px}" +
      ".cq-kv-row strong{font-size:.94rem;font-weight:700;word-break:break-word}" +
      ".cq-kv-row strong.mono{font-family:'JetBrains Mono',ui-monospace,monospace;letter-spacing:.03em}" +
      ".cq-kv-row.ref{border:1.5px dashed var(--t-accent,var(--accent,#2457d6));background:color-mix(in srgb,var(--t-accent,#2457d6) 7%,var(--t-surface,#fff))}" +
      ".cq-copy{border:1px solid var(--t-line,var(--line,#d0d5dd));background:var(--t-surface,var(--surface,#fff));color:var(--t-text,var(--ink,#1b2230));border-radius:7px;padding:4px 9px;font:600 .76rem/1.4 inherit;cursor:pointer;flex:none}" +
      ".cq-copy:hover{border-color:var(--t-accent,var(--accent,#2457d6));color:var(--t-accent,var(--accent,#2457d6))}" +
      ".cq-form{display:grid;gap:10px;margin-top:10px}" +
      ".cq-field{display:grid;gap:5px;font-size:.83rem;font-weight:600}" +
      ".cq-field small{font-weight:400;color:var(--t-muted,var(--muted,#667085));font-size:.76rem}" +
      ".cq-input{width:100%;padding:9px 11px;border:1px solid var(--t-line,var(--line,#d0d5dd));border-radius:8px;background:var(--t-surface,var(--surface,#fff));color:var(--t-text,var(--ink,#1b2230));font:inherit;font-size:.9rem}" +
      ".cq-input:focus{outline:none;border-color:var(--t-accent,var(--accent,#2457d6));box-shadow:0 0 0 3px color-mix(in srgb,var(--t-accent,#2457d6) 18%,transparent)}" +
      ".cq-file{padding:10px 12px;border:1.5px dashed var(--t-line,var(--line,#cbd5e1));border-radius:9px;background:var(--t-sunk,var(--sunk,#f8fafc));font-size:.83rem}" +
      ".cq-file input{width:100%;font:inherit;font-size:.83rem}" +
      ".cq-file-info{margin-top:6px;font-size:.78rem;color:var(--t-muted,var(--muted,#667085))}" +
      ".cq-acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px}" +
      ".cq-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--t-line,var(--line,#d0d5dd));background:var(--t-surface,var(--surface,#fff));color:var(--t-text,var(--ink,#1b2230));border-radius:9px;padding:9px 15px;font:600 .88rem/1.2 inherit;cursor:pointer;text-decoration:none}" +
      ".cq-btn:hover:not(:disabled){border-color:var(--t-accent,var(--accent,#2457d6))}" +
      ".cq-btn.pri{background:var(--t-accent,var(--accent,#2457d6));border-color:var(--t-accent,var(--accent,#2457d6));color:var(--t-on-accent,#fff)}" +
      ".cq-btn.pri:hover:not(:disabled){filter:brightness(1.06)}" +
      ".cq-btn.ghost{background:transparent}" +
      ".cq-btn.danger{color:var(--t-bad,var(--bad,#b42318))}" +
      ".cq-btn:disabled{opacity:.55;cursor:default}" +
      ".cq-err{margin:6px 0 0;color:var(--t-bad,var(--bad,#b42318));font-size:.85rem;min-height:1.1em}" +
      ".cq-sk{display:grid;gap:10px;color:var(--t-text,var(--ink,#1b2230))}.cq-sk .fl-sk{height:.85em}" +
      ".cq-sk .cq-sk-price{width:100%;height:52px;margin:4px 0;border-radius:10px}" +
      ".cq-sk-acts{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0}.cq-sk-acts .fl-sk{height:40px;border-radius:10px}" +
      ".cq-note{margin:8px 0 0;color:var(--t-muted,var(--muted,#667085));font-size:.82rem;line-height:1.5}" +
      ".cq-pop{position:fixed;inset:0;z-index:2147481500;display:grid;place-items:center;padding:16px;background:rgba(12,16,26,.54);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}" +
      ".cq-modal{width:min(540px,100%);max-height:min(88dvh,780px);overflow:auto;border:1px solid var(--t-line,var(--line,#e2dfd6));border-radius:16px;background:var(--t-surface,var(--surface,#fff));color:var(--t-text,var(--ink,#1b2230));box-shadow:0 24px 70px rgba(0,0,0,.3);padding:20px 22px 22px}" +
      ".cq-modal-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:8px}" +
      ".cq-modal-head h2{margin:0;font-size:1.18rem;line-height:1.3}" +
      ".cq-x{width:32px;height:32px;border-radius:50%;border:1px solid var(--t-line,var(--line,#e2dfd6));background:transparent;color:var(--t-muted,var(--muted,#667085));cursor:pointer;font-size:18px;line-height:1;flex:none}" +
      ".cq-x:hover{color:var(--t-text,var(--ink,#1b2230));border-color:var(--t-muted,#667085)}";
    document.head.appendChild(st);
  }

  function autoFavSubject(sid) {
    if (!sid) return;
    var ACC = window.ForlabAccount;
    var uname = (ACC && ACC.user && ACC.user()) ? String(ACC.user()).toLowerCase() : "";
    var autoKey = "forlab:paid_autofav:" + (uname || "guest");
    var autoDone = [];
    try { autoDone = JSON.parse(localStorage.getItem(autoKey) || "[]") || []; } catch (_) { autoDone = []; }
    if (autoDone.indexOf(sid) !== -1) return;
    autoDone.push(sid);
    try { localStorage.setItem(autoKey, JSON.stringify(autoDone)); } catch (_) {}
    var cur = [];
    if (ACC && ACC.getPref) {
      var p = ACC.getPref("favSubjects", null);
      if (Array.isArray(p)) cur = p.slice();
    }
    if (!cur.length) {
      try {
        var raw = localStorage.getItem("forlab:fav_subjects");
        if (raw) {
          var parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) cur = parsed.slice();
        }
      } catch (_) {}
    }
    if (cur.indexOf(sid) === -1) {
      cur.push(sid);
      try { localStorage.setItem("forlab:fav_subjects", JSON.stringify(cur)); } catch (_) {}
      if (ACC && ACC.setPref) ACC.setPref("favSubjects", cur);
    }
  }

  function fetchStatus() {
    var ACC = window.ForlabAccount;
    if (!ACC || !ACC.call || !ACC.user || !ACC.user()) return Promise.resolve(null);
    return ACC.call("GET", "/api/payments/status").then(function (r) {
      if (!r.ok) return null;
      var st = r.json;
      if (st) {
        (st.entitlements || []).forEach(function (e) { if (e && e.subjectId) autoFavSubject(e.subjectId); });
        (st.orders || []).forEach(function (o) {
          if (o && o.subjectId && (o.status === "APPROVED" || o.status === "SUBMITTED")) autoFavSubject(o.subjectId);
        });
      }
      return st;
    }).catch(function () { return null; });
  }

  function formatCopyAmount(jod) {
    var s = String(jod == null ? "" : jod).trim();
    if (!/^\d+(?:\.\d+)?$/.test(s)) return s;
    return s.replace(/(\.\d*?[1-9])0+$/, "$1").replace(/\.0+$/, "");
  }

  function copyText(text, btn) {
    if (text === "" || text == null) return;
    var str = String(text).trim();
    var done = function () {
      var prev = btn.dataset.label || btn.textContent;
      btn.dataset.label = prev;
      btn.textContent = "Copied";
      clearTimeout(btn._cqTimer);
      btn._cqTimer = setTimeout(function () { btn.textContent = prev; }, 1400);
    };
    var fallback = function () {
      try {
        var ta = document.createElement("textarea");
        ta.value = str;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, str.length);
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) done();
      } catch (e) { /* clipboard blocked */ }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).then(done).catch(fallback);
    } else {
      fallback();
    }
  }

  function readFileAsBase64(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var res = String(reader.result || "");
        var comma = res.indexOf(",");
        resolve(comma !== -1 ? res.slice(comma + 1) : res);
      };
      reader.onerror = function () { reject(new Error("Could not read the selected file.")); };
      reader.readAsDataURL(file);
    });
  }

  function fmtDate(d) {
    if (!d) return "—";
    try { return new Date(d).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }); }
    catch (e) { return String(d); }
  }

  /* the page's subject (written into the page by tools/build-course.mjs); English for Computing on older pages */
  var SUBJ = window.FORLAB_SUBJECT || { id: "1904102", name: "English for Computing" };
  function renderPaywall(container, opts) {
    injectCss();
    opts = opts || {};
    var subjectId = String(opts.subjectId || SUBJ.id);
    var subjectName = opts.subjectName || SUBJ.name;
    var lectureCode = opts.lectureCode || "";
    var backHref = opts.backHref || "";
    var onUnlocked = typeof opts.onUnlocked === "function" ? opts.onUnlocked : function () { location.reload(); };
    var ACC = window.ForlabAccount;

    var root = document.createElement("div");
    root.className = "cq-box";
    container.innerHTML = "";
    container.appendChild(root);

    if (!ACC || !ACC.user || !ACC.user()) {
      root.innerHTML =
        "<p class='cq-note'>Sign in to your Forlab account to check access or unlock Lectures 4.1+ via CliQ.</p>" +
        "<div class='cq-acts'><button type='button' class='cq-btn pri' id='cqSignIn'>Sign in or create an account</button>" +
        (backHref ? "<a class='cq-btn ghost' href='" + esc(backHref) + "'>All lectures</a>" : "") + "</div>";
      var sb = root.querySelector("#cqSignIn");
      if (sb) sb.addEventListener("click", function () { if (window.ForlabUI) window.ForlabUI.signIn("Sign in to unlock " + subjectName + "."); });
      return;
    }

    /* while the payment status loads: the checkout's shape in grey shimmering bars (.fl-sk in theme.js) */
    root.innerHTML = "<p class='fl-sk-sr' role='status'>Loading CliQ payment status…</p><div class='cq-sk' aria-hidden='true'>" +
      "<span class='fl-sk' style='width:96%'></span><span class='fl-sk' style='width:70%'></span>" +
      "<span class='fl-sk cq-sk-price'></span><div class='cq-sk-acts'><span class='fl-sk' style='width:150px'></span><span class='fl-sk' style='width:118px'></span></div>" +
      "<span class='fl-sk' style='width:84%;height:.65em'></span></div>";

    function load() {
      ACC.call("GET", "/api/payments/status?subjectId=" + encodeURIComponent(subjectId)).then(function (r) {
        if (!r.ok) {
          root.innerHTML = "<p class='cq-err'>" + esc((r.json && r.json.error) || "Could not load payment status.") + "</p>" +
            "<div class='cq-acts'><button type='button' class='cq-btn' id='cqRetry'>Try again</button></div>";
          var rb = root.querySelector("#cqRetry");
          if (rb) rb.addEventListener("click", load);
          return;
        }
        draw(r.json);
      }).catch(function () {
        root.innerHTML = "<p class='cq-err'>Network error while loading payment details.</p>" +
          "<div class='cq-acts'><button type='button' class='cq-btn' id='cqRetry'>Try again</button></div>";
        var rb = root.querySelector("#cqRetry");
        if (rb) rb.addEventListener("click", load);
      });
    }

    function draw(status) {
      var subPricing = (status.subjectPricing && status.subjectPricing[subjectId]) || status.pricing;
      var isFree = !!(subPricing && subPricing.finalAmountFils === 0);
      var hasAccess = !!status.isAdmin || isFree || (status.entitlements || []).some(function (e) { return e.subjectId === subjectId; });
      if (hasAccess) {
        root.innerHTML =
          "<div class='cq-alert ok'><b>" + (isFree && !status.isAdmin ? "Free access!" : "Access unlocked!") + "</b> You have full access to " + esc(subjectName) + " (Lectures 4.1+).</div>" +
          "<div class='cq-acts'><button type='button' class='cq-btn pri' id='cqOpen'>Open lecture</button></div>";
        var ob = root.querySelector("#cqOpen");
        if (ob) ob.addEventListener("click", function () { onUnlocked(); });
        return;
      }

      var subOrders = (status.orders || []).filter(function (o) { return o.subjectId === subjectId; });
      var submitted = subOrders.filter(function (o) { return o.status === "SUBMITTED"; })[0] || null;
      var pending = subOrders.filter(function (o) { return o.status === "PENDING"; })[0] || null;
      var lastRejected = (!submitted && !pending) ? (subOrders.filter(function (o) { return o.status === "REJECTED"; })[0] || null) : null;

      if (submitted) {
        drawSubmitted(submitted);
      } else if (pending) {
        drawPending(pending);
      } else {
        drawStart(status.pricing, status.cliqConfigured, lastRejected);
      }
    }

    function drawStart(pricing, cliqConfigured, lastRejected) {
      var disc = pricing && pricing.discountPercent > 0;
      var html = "";
      if (lectureCode) {
        html += "<p class='cq-note' style='margin-top:0'>Lecture " + esc(lectureCode) + " is part of the paid section of <b>" + esc(subjectName) + "</b>. One CliQ payment unlocks <b>all Lectures 4.1+</b> (including summaries and extra quizzes) for this subject.</p>";
      } else {
        html += "<p class='cq-note' style='margin-top:0'>Lectures 1.1 – 3.3 are free. Unlock <b>" + esc(subjectName) + "</b> once via CliQ to access <b>all Lectures 4.1+</b>, summaries, and extra quizzes.</p>";
      }
      if (lastRejected) {
        html += "<div class='cq-alert bad'><b>Previous order " + esc(lastRejected.referenceCode) + " was not approved.</b>" +
          (lastRejected.reviewNote ? "<br>Reason: " + esc(lastRejected.reviewNote) : "") + "</div>";
      }
      html += "<div class='cq-price'>" +
        "<b>" + esc(pricing ? pricing.finalAmountJod : "7.000") + " " + esc((pricing && pricing.currency) || "JOD") + "</b>" +
        (disc ? "<s>" + esc(pricing.baseAmountJod) + " JOD</s><span class='cq-pill'>" + esc(pricing.discountPercent) + "% OFF</span>" : "<span class='cq-pill'>One-time subject unlock</span>") +
        "</div>";
      if (!cliqConfigured && (!pricing || pricing.finalAmountFils > 0)) {
        html += "<div class='cq-alert bad'>CliQ receiver details are being configured by the admin. Please check back shortly.</div>";
      }
      html += "<p class='cq-err' id='cqErr' role='alert'></p>" +
        "<div class='cq-acts'>" +
        "<button type='button' class='cq-btn pri' id='cqCreate'" + (!cliqConfigured && (!pricing || pricing.finalAmountFils > 0) ? " disabled" : "") + ">Unlock via CliQ</button>" +
        (backHref ? "<a class='cq-btn ghost' href='" + esc(backHref) + "'>All lectures</a>" : "") +
        "</div>" +
        "<p class='cq-note'>Server-verified checkout: you will get a unique reference code and CliQ transfer instructions. Access unlocks as soon as an admin verifies your transfer.</p>";
      root.innerHTML = html;

      var btn = root.querySelector("#cqCreate");
      if (btn) btn.addEventListener("click", function () {
        btn.disabled = true;
        var err = root.querySelector("#cqErr");
        err.textContent = "";
        /* Strictly send ONLY subjectId — never price or discount */
        ACC.call("POST", "/api/payments/orders", { subjectId: subjectId }).then(function (r) {
          if (!r.ok) {
            if (r.json && r.json.alreadyUnlocked) { onUnlocked(); return; }
            err.textContent = (r.json && r.json.error) || "Could not create checkout order.";
            btn.disabled = false;
            return;
          }
          drawPending(r.json.order);
        }).catch(function () {
          err.textContent = "Connection error. Please try again.";
          btn.disabled = false;
        });
      });
    }

    function kvRow(label, displayValue, copyValue, mono, highlight, badge) {
      return "<div class='cq-kv-row" + (highlight ? " ref" : "") + "'>" +
        "<div><span>" + esc(label) + "</span><div class='cq-kv-val'><strong" + (mono ? " class='mono'" : "") + ">" + esc(displayValue) + "</strong>" +
        (badge ? "<span class='cq-pill'>" + esc(badge) + "</span>" : "") + "</div></div>" +
        "<button type='button' class='cq-copy' data-copy='" + esc(copyValue) + "'>Copy</button></div>";
    }

    function drawPending(order) {
      var cliq = order.cliq || {};
      var freeOrder = order.amountFils === 0;
      var amountCopy = formatCopyAmount(order.amountJod);
      var amountDisplay = order.amountJod + " " + (order.currency || "JOD");
      var discBadge = order.discountPercent > 0 ? order.discountPercent + "% OFF" : "";
      var html = "<div class='cq-step'>" +
        "<h3><span class='cq-step-n'>1</span>" + (freeOrder ? "Confirm your 100% discounted order" : "Transfer the exact amount via CliQ") + "</h3>" +
        "<div class='cq-kv'>" +
        kvRow("Exact Payable Amount (locked)", amountDisplay, amountCopy, true, false, discBadge) +
        (cliq.alias ? kvRow("CliQ Alias", cliq.alias.trim(), cliq.alias.trim(), true, false) : "") +
        (cliq.receiverName ? kvRow("Receiver Name", cliq.receiverName.trim(), cliq.receiverName.trim(), false, false) : "") +
        (cliq.bankName ? kvRow("Bank Name", cliq.bankName.trim(), cliq.bankName.trim(), false, false) : "") +
        kvRow("Reference Code (paste in CliQ transfer note)", order.referenceCode.trim(), order.referenceCode.trim(), true, true) +
        "</div>" +
        "<p class='cq-note'>Always paste <b>" + esc(order.referenceCode) + "</b> into the CliQ transfer note/purpose and send the exact amount (<b>" + esc(order.amountJod) + " JOD</b>).</p>" +
        "</div>";

      html += "<div class='cq-step'>" +
        "<h3><span class='cq-step-n'>2</span>Submit your payment proof</h3>" +
        "<form class='cq-form' id='cqProofForm'>" +
        "<label class='cq-field'>CliQ Transaction Reference ID " + (freeOrder ? "<small>(optional for 0.000 JOD)</small>" : "<small>(required — from your banking app or SMS)</small>") +
        "<input class='cq-input' id='cqTxRef' maxlength='64' placeholder='e.g. CLQ2026112100491' autocomplete='off'" + (freeOrder ? "" : " required") + "></label>" +
        "<label class='cq-field'>Sender Name on Bank Account <small>(optional — helps verify faster)</small>" +
        "<input class='cq-input' id='cqSender' maxlength='100' placeholder='Name shown on your bank transfer' autocomplete='off'></label>" +
        "<label class='cq-field'>Receipt Screenshot / PDF <small>(JPEG, PNG, WebP, or PDF · max 3 MB)</small>" +
        "<div class='cq-file'><input type='file' id='cqFile' accept='.jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf'><div class='cq-file-info' id='cqFileInfo'>No file selected</div></div></label>" +
        "<label class='cq-field'>Additional Note <small>(optional)</small>" +
        "<input class='cq-input' id='cqNote' maxlength='300' placeholder='Any extra details for the admin'></label>" +
        "<p class='cq-err' id='cqProofErr' role='alert'></p>" +
        "<div class='cq-acts'>" +
        "<button type='submit' class='cq-btn pri' id='cqProofBtn'>Submit Payment Proof</button>" +
        "<button type='button' class='cq-btn ghost danger' id='cqCancelBtn'>Cancel order</button>" +
        (backHref ? "<a class='cq-btn ghost' href='" + esc(backHref) + "'>All lectures</a>" : "") +
        "</div></form></div>";

      root.innerHTML = html;

      root.querySelectorAll("[data-copy]").forEach(function (b) {
        b.addEventListener("click", function () { copyText(b.dataset.copy, b); });
      });

      var fileInput = root.querySelector("#cqFile");
      var fileInfo = root.querySelector("#cqFileInfo");
      var selectedFile = null;
      if (fileInput) {
        fileInput.addEventListener("change", function () {
          var f = fileInput.files && fileInput.files[0];
          var err = root.querySelector("#cqProofErr");
          err.textContent = "";
          if (!f) { selectedFile = null; fileInfo.textContent = "No file selected"; return; }
          if (f.size > MAX_FILE_BYTES) {
            selectedFile = null;
            fileInput.value = "";
            fileInfo.textContent = "File too large";
            err.textContent = "Receipt file must be 3 MB or smaller.";
            return;
          }
          if (!(ALLOWED_MIME[f.type] || ALLOWED_EXT.test(f.name || ""))) {
            selectedFile = null;
            fileInput.value = "";
            fileInfo.textContent = "Unsupported file type";
            err.textContent = "Upload a JPEG, PNG, WebP image, or PDF document.";
            return;
          }
          selectedFile = f;
          fileInfo.textContent = f.name + " (" + Math.max(1, Math.round(f.size / 1024)) + " KB)";
        });
      }

      var cancelBtn = root.querySelector("#cqCancelBtn");
      if (cancelBtn) {
        cancelBtn.addEventListener("click", function () {
          cancelBtn.disabled = true;
          ACC.call("POST", "/api/payments/orders/" + encodeURIComponent(order.id) + "/cancel", {}).then(function (r) {
            if (!r.ok) {
              root.querySelector("#cqProofErr").textContent = (r.json && r.json.error) || "Could not cancel order.";
              cancelBtn.disabled = false;
              return;
            }
            load();
          }).catch(function () {
            root.querySelector("#cqProofErr").textContent = "Connection error.";
            cancelBtn.disabled = false;
          });
        });
      }

      var form = root.querySelector("#cqProofForm");
      if (form) {
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          var err = root.querySelector("#cqProofErr");
          var btn = root.querySelector("#cqProofBtn");
          err.textContent = "";
          var txRef = (root.querySelector("#cqTxRef").value || "").trim();
          var senderName = (root.querySelector("#cqSender").value || "").trim();
          var note = (root.querySelector("#cqNote").value || "").trim();
          if (!freeOrder && txRef.length < 4) {
            err.textContent = "Enter your CliQ transaction reference ID (at least 4 characters).";
            return;
          }
          btn.disabled = true;
          btn.textContent = "Submitting…";

          var prep = selectedFile
            ? readFileAsBase64(selectedFile).then(function (b64) { return { name: selectedFile.name, dataBase64: b64 }; })
            : Promise.resolve(null);

          prep.then(function (receiptPayload) {
            var payload = { txReference: txRef, senderName: senderName, note: note };
            if (receiptPayload) payload.receipt = receiptPayload;
            return ACC.call("POST", "/api/payments/orders/" + encodeURIComponent(order.id) + "/proof", payload);
          }).then(function (r) {
            if (!r.ok) {
              err.textContent = (r.json && r.json.error) || "Could not submit payment proof.";
              btn.disabled = false;
              btn.textContent = "Submit Payment Proof";
              return;
            }
            drawSubmitted(r.json.order);
          }).catch(function (ex) {
            err.textContent = (ex && ex.message) || "Connection error while uploading proof.";
            btn.disabled = false;
            btn.textContent = "Submit Payment Proof";
          });
        });
      }
    }

    function drawSubmitted(order) {
      autoFavSubject((order && order.subjectId) || subjectId);
      root.innerHTML =
        "<div class='cq-alert'>" +
        "<span class='cq-pill warn' style='margin-bottom:8px'>Pending Admin Verification</span>" +
        "<p style='margin:6px 0 0'>We received your proof for order <b>" + esc(order.referenceCode) + "</b> (<b>" + esc(order.amountJod) + " JOD</b>). An admin will verify the transfer in the banking app and unlock <b>" + esc(subjectName) + " (Lectures 4.1+)</b> shortly.</p>" +
        "</div>" +
        "<div class='cq-kv'>" +
        "<div class='cq-kv-row'><div><span>Order Reference</span><strong class='mono'>" + esc(order.referenceCode) + "</strong></div></div>" +
        (order.txReference ? "<div class='cq-kv-row'><div><span>Submitted CliQ Tx Reference</span><strong class='mono'>" + esc(order.txReference) + "</strong></div></div>" : "") +
        "<div class='cq-kv-row'><div><span>Locked Amount</span><strong class='mono'>" + esc(order.amountJod) + " " + esc(order.currency || "JOD") + "</strong></div></div>" +
        "<div class='cq-kv-row'><div><span>Submitted At</span><strong>" + esc(fmtDate(order.proofSubmittedAt)) + "</strong></div></div>" +
        "</div>" +
        "<div class='cq-acts'>" +
        "<button type='button' class='cq-btn pri' id='cqRefresh'>Check Verification Status</button>" +
        (backHref ? "<a class='cq-btn ghost' href='" + esc(backHref) + "'>All lectures</a>" : "") +
        "</div>";
      var rb = root.querySelector("#cqRefresh");
      if (rb) rb.addEventListener("click", function () {
        rb.disabled = true;
        rb.textContent = "Checking…";
        load();
      });
    }

    load();
  }

  function openModal(opts) {
    injectCss();
    opts = opts || {};
    var old = document.getElementById("forlab-cliq-pop");
    if (old) old.remove();
    var pop = document.createElement("div");
    pop.id = "forlab-cliq-pop";
    pop.className = "cq-pop";
    pop.innerHTML =
      "<div class='cq-modal' role='dialog' aria-modal='true' aria-labelledby='cqModalTitle'>" +
      "<div class='cq-modal-head'><h2 id='cqModalTitle'>Unlock " + esc(opts.subjectName || SUBJ.name) + " (Lectures 4.1+)</h2>" +
      "<button type='button' class='cq-x' aria-label='Close'>×</button></div>" +
      "<div id='cqModalBody'></div></div>";
    var close = function () {
      pop.remove();
      document.removeEventListener("keydown", onKey, true);
    };
    var onKey = function (e) { if (e.key === "Escape") { e.preventDefault(); close(); } };
    pop.addEventListener("click", function (e) { if (e.target === pop || e.target.closest(".cq-x")) close(); });
    document.addEventListener("keydown", onKey, true);
    document.body.appendChild(pop);
    renderPaywall(pop.querySelector("#cqModalBody"), {
      subjectId: opts.subjectId || SUBJ.id,
      subjectName: opts.subjectName || SUBJ.name,
      lectureCode: opts.lectureCode || "",
      onUnlocked: function () {
        close();
        if (typeof opts.onUnlocked === "function") opts.onUnlocked();
        else location.reload();
      }
    });
  }

  window.ForlabCliQ = {
    isPaidCode: isPaidCode,
    fetchStatus: fetchStatus,
    renderPaywall: renderPaywall,
    openModal: openModal
  };
})();
