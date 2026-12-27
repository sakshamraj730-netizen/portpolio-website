/* =========================================================
   Plix Media — landing page runtime (/tw, /agencies)
   - EN / 繁中 toggle (shares localStorage "lang" + ?lang= with main site)
   - Reveal on scroll, TST clock, mobile menu, package chip
   - 3-field Free Test Edit form + mail handoff modal
   ========================================================= */
(function () {
  "use strict";

  var EMAIL = "sakshamraj@plixmedia.online";
  var STORE_KEY = "lang";
  var current = "en";
  var selectedPkg = null;

  var STR = {
    opening: { en: "Opening your mail app…", "zh-Hant": "正在開啟你的郵件軟體…" },
    copied: { en: "Copied", "zh-Hant": "已複製" },
    copy: { en: "Copy details", "zh-Hant": "複製內容" }
  };

  function tr(key) {
    var row = STR[key];
    return (row && (row[current] || row.en)) || "";
  }

  function norm(code) {
    if (!code) return null;
    var c = String(code).trim().toLowerCase();
    if (c === "zh" || c === "zh-hant" || c === "zh-tw" || c === "zh-hk" || c === "zh-mo" || c.indexOf("zh-hant") === 0 || c.indexOf("zh-tw") === 0) {
      return "zh-Hant";
    }
    if (c === "en" || c.indexOf("en-") === 0) return "en";
    return null;
  }

  function save(code) {
    try { window.localStorage.setItem(STORE_KEY, norm(code) || "en"); } catch (e) {}
  }

  function detect() {
    var fromUrl = null;
    try { fromUrl = norm(new URLSearchParams(window.location.search).get("lang")); } catch (e) {}
    if (fromUrl) return { code: fromUrl, save: true };

    var saved = null;
    try { saved = norm(window.localStorage.getItem(STORE_KEY)); } catch (e) {}
    if (saved) return { code: saved, save: false };

    var list = [];
    if (navigator.languages && navigator.languages.length) list = navigator.languages;
    else if (navigator.language) list = [navigator.language];
    for (var i = 0; i < list.length; i++) {
      var c = norm(list[i]);
      if (c) return { code: c, save: false };
    }
    return { code: "en", save: false };
  }

  function setMeta(selector, value) {
    if (value == null) return;
    var node = document.querySelector(selector);
    if (node) node.setAttribute("content", value);
  }

  function applyLang(code) {
    current = norm(code) || "en";
    var isZh = current === "zh-Hant";

    document.documentElement.lang = current;

    var nodes = document.querySelectorAll("[data-en]");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var en = el.getAttribute("data-en") || "";
      var zh = el.getAttribute("data-zh");
      el.innerHTML = isZh && zh != null ? zh : en;
    }

    var phs = document.querySelectorAll("[data-ph-en]");
    for (var j = 0; j < phs.length; j++) {
      var ph = phs[j];
      var pe = ph.getAttribute("data-ph-en") || "";
      var pz = ph.getAttribute("data-ph-zh");
      ph.setAttribute("placeholder", isZh && pz != null ? pz : pe);
    }

    var root = document.documentElement;
    var title = root.getAttribute(isZh ? "data-title-zh" : "data-title-en");
    var desc = root.getAttribute(isZh ? "data-desc-zh" : "data-desc-en");
    var og = root.getAttribute(isZh ? "data-og-zh" : "data-og-en") || desc;
    if (title) document.title = title;
    setMeta('meta[name="description"]', desc);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', og);
    setMeta('meta[name="twitter:title"]', title);
    setMeta('meta[name="twitter:description"]', og);

    var langBtns = document.querySelectorAll("[data-set-lang]");
    for (var k = 0; k < langBtns.length; k++) {
      var b = langBtns[k];
      var btnCode = norm(b.getAttribute("data-set-lang")) || "en";
      b.setAttribute("aria-pressed", btnCode === current ? "true" : "false");
    }

    if (document.body) document.body.setAttribute("data-lang", current);

    refreshPkg();
    closeMenu();
  }

  /* ---------- package chip ---------- */
  function pkgText(btn, lang) {
    var sfx = lang === "zh-Hant" ? "zh" : "en";
    return {
      name: btn.getAttribute("data-pkg-" + sfx) || btn.getAttribute("data-pkg-en") || "",
      detail: btn.getAttribute("data-pkg-detail-" + sfx) || btn.getAttribute("data-pkg-detail-en") || ""
    };
  }

  function refreshPkg() {
    var box = document.getElementById("pkgPicked");
    var nameEl = document.getElementById("pkgPickedName");
    var detailEl = document.getElementById("pkgPickedDetail");
    if (!box || !nameEl) return;
    if (!selectedPkg) {
      box.hidden = true;
      nameEl.textContent = "";
      if (detailEl) { detailEl.textContent = ""; detailEl.hidden = true; }
      return;
    }
    var t = pkgText(selectedPkg, current);
    nameEl.textContent = t.name;
    if (detailEl) {
      detailEl.textContent = t.detail;
      detailEl.hidden = !t.detail;
    }
    box.hidden = !t.name;
  }

  /* ---------- mobile menu ---------- */
  function closeMenu() {
    var menu = document.getElementById("lpMenu");
    var burger = document.querySelector(".lp-burger");
    if (menu) menu.hidden = true;
    if (burger) burger.setAttribute("aria-expanded", "false");
  }

  function initMenu() {
    var menu = document.getElementById("lpMenu");
    var burger = document.querySelector(".lp-burger");
    if (!menu || !burger) return;
    window.matchMedia("(max-width:960px)").addEventListener("change", closeMenu);
    burger.addEventListener("click", function () {
      var open = menu.hidden;
      menu.hidden = !open;
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("a")) closeMenu();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMenu();
    });
    document.addEventListener("click", function (e) {
      if (menu.hidden) return;
      if (menu.contains(e.target) || burger.contains(e.target)) return;
      closeMenu();
    });
  }

  /* ---------- Taipei clock ---------- */
  function initClock() {
    var nodes = document.querySelectorAll("[data-tst-clock]");
    if (!nodes.length) return;
    var fmt = null;
    try {
      fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Taipei", hour: "2-digit", minute: "2-digit", hour12: false });
    } catch (e) {
      fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
    }
    var tick = function () {
      var txt;
      try { txt = fmt.format(new Date()); } catch (e) { txt = "--:--"; }
      for (var i = 0; i < nodes.length; i++) nodes[i].textContent = txt;
    };
    tick();
    window.setInterval(tick, 20000);
  }

  /* ---------- reveal ---------- */
  function initReveal() {
    var els = document.querySelectorAll(".lp-reveal");
    if (!els.length) return;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      for (var i = 0; i < els.length; i++) els[i].classList.add("in");
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    for (var j = 0; j < els.length; j++) io.observe(els[j]);
  }

  function initNav() {
    var nav = document.querySelector(".lp-nav");
    if (!nav) return;
    var onScroll = function () {
      nav.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- form + mail handoff modal ---------- */
  function initForm() {
    var form = document.getElementById("contactForm");
    if (!form) return;
    var submitBtn = form.querySelector("button[type='submit']");
    var modal = document.getElementById("mailModal");
    if (!modal) return;
    var panel = modal.querySelector(".mail-modal__panel");
    var gmailLink = document.getElementById("mailGmail");
    var outlookLink = document.getElementById("mailOutlook");
    var defaultLink = document.getElementById("mailDefault");
    var copyBtn = document.getElementById("mailCopy");
    var copyLabel = document.getElementById("mailCopyLabel");
    var previewTo = document.getElementById("mailPreviewTo");
    var previewSubject = document.getElementById("mailPreviewSubject");

    var launchTimer = null;
    var autoCloseTimer = null;
    var copyTimer = null;
    var abortLaunchWatch = null;
    var disarmAutoClose = null;
    var mailtoUrl = "";
    var copyText = "";
    var returnFocus = null;

    function setScrollLock(on) {
      document.documentElement.style.overflow = on ? "hidden" : "";
      document.body.style.overflow = on ? "hidden" : "";
    }

    function restoreSubmit() {
      if (!submitBtn) return;
      var attr = current === "zh-Hant" ? "data-zh" : "data-en";
      submitBtn.innerHTML = submitBtn.getAttribute(attr) || submitBtn.textContent;
    }

    function closeModal() {
      if (modal.hidden) return;
      modal.hidden = true;
      if (disarmAutoClose) { disarmAutoClose(); disarmAutoClose = null; }
      setScrollLock(false);
      if (returnFocus && returnFocus.focus) returnFocus.focus({ preventScroll: true });
    }

    function openModal() {
      returnFocus = submitBtn || document.activeElement;
      modal.hidden = false;
      setScrollLock(true);
      if (panel) panel.focus({ preventScroll: true });
      var disarm;
      var leave = function () { disarm(); closeModal(); };
      var onVis = function () { if (document.hidden) leave(); };
      disarm = function () {
        window.removeEventListener("blur", leave);
        document.removeEventListener("visibilitychange", onVis);
        clearTimeout(autoCloseTimer);
        autoCloseTimer = null;
      };
      disarmAutoClose = disarm;
      window.addEventListener("blur", leave);
      document.addEventListener("visibilitychange", onVis);
      autoCloseTimer = setTimeout(disarm, 15000);
    }

    if (defaultLink) defaultLink.href = "mailto:" + EMAIL;

    modal.addEventListener("click", function (e) {
      if (e.target.closest("[data-mail-close]")) closeModal();
    });

    document.addEventListener("keydown", function (e) {
      if (modal.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
        return;
      }
      if (e.key === "Tab") {
        var all = modal.querySelectorAll("button, a[href], [tabindex]:not([tabindex='-1'])");
        var items = [];
        for (var i = 0; i < all.length; i++) if (all[i].offsetParent !== null) items.push(all[i]);
        if (!items.length) return;
        var first = items[0];
        var last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    if (copyBtn) copyBtn.addEventListener("click", async function () {
      if (!copyText) return;
      var ok = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(copyText);
          ok = true;
        }
      } catch (err) { ok = false; }
      if (!ok) {
        var ta = document.createElement("textarea");
        ta.value = copyText;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (err) {}
        ta.remove();
      }
      if (copyLabel) {
        copyLabel.textContent = tr("copied");
        clearTimeout(copyTimer);
        copyTimer = setTimeout(function () { copyLabel.textContent = tr("copy"); }, 1600);
      }
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (abortLaunchWatch) abortLaunchWatch();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      var data = new FormData(form);
      var name = (data.get("name") || "").toString().trim();
      var contact = (data.get("contact") || "").toString().trim();
      var link = (data.get("link") || "").toString().trim();
      var pkgBox = document.getElementById("pkgPicked");
      var pkgEl = document.getElementById("pkgPickedName");
      var pkg = pkgBox && !pkgBox.hidden && pkgEl ? pkgEl.textContent.trim() : "";
      var subject = "Free 30-sec test edit — " + name + (pkg ? " (" + pkg + ")" : "");
      var body = [
        "Name: " + name,
        "LINE / email: " + contact,
        "Raw clip / video link: " + (link || "—"),
        "Package: " + (pkg || "—")
      ].join("\n");

      var gmailUrl = "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(EMAIL) +
        "&su=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      var outlookUrl = "https://outlook.live.com/mail/0/deeplink/compose?to=" + encodeURIComponent(EMAIL) +
        "&subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body.replace(/\r?\n/g, "\r\n"));
      mailtoUrl = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      copyText = "To: " + EMAIL + "\nSubject: " + subject + "\n\n" + body;

      if (gmailLink) gmailLink.href = gmailUrl;
      if (outlookLink) outlookLink.href = outlookUrl;
      if (defaultLink) defaultLink.href = mailtoUrl;
      if (previewTo) previewTo.textContent = EMAIL;
      if (previewSubject) previewSubject.textContent = subject;

      if (submitBtn) submitBtn.textContent = tr("opening");
      var settled = false;
      var finish = function () {
        window.removeEventListener("blur", onBlur);
        document.removeEventListener("visibilitychange", onVis);
        clearTimeout(launchTimer);
        launchTimer = null;
        abortLaunchWatch = null;
      };
      var onBlur = function () {
        if (settled) return;
        settled = true;
        finish();
        restoreSubmit();
      };
      var onVis = function () { if (document.hidden) onBlur(); };
      abortLaunchWatch = function () {
        if (settled) return;
        settled = true;
        finish();
        restoreSubmit();
      };
      window.addEventListener("blur", onBlur);
      document.addEventListener("visibilitychange", onVis);
      launchTimer = setTimeout(function () {
        if (settled) return;
        settled = true;
        finish();
        restoreSubmit();
        openModal();
      }, 1100);
      try { window.location.href = mailtoUrl; } catch (err) {}
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var d = detect();
    applyLang(d.code);
    if (d.save) save(d.code);

    var langBtns = document.querySelectorAll("[data-set-lang]");
    for (var i = 0; i < langBtns.length; i++) {
      langBtns[i].addEventListener("click", function () {
        var code = norm(this.getAttribute("data-set-lang")) || "en";
        applyLang(code);
        var current = new URL(window.location.href);
        current.searchParams.set("lang", code);
        window.history.replaceState(window.history.state, "", current);
        save(code);
      });
    }

    var clearBtn = document.getElementById("pkgPickedClear");
    if (clearBtn) clearBtn.addEventListener("click", function () {
      selectedPkg = null;
      refreshPkg();
    });

    document.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-pkg-en]") : null;
      if (!btn) return;
      selectedPkg = btn;
      refreshPkg();
    });

    initNav();
    initReveal();
    initClock();
    initMenu();
    initForm();
  });
})();
