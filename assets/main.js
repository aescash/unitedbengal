/* ═══════════════════════════════════════════════════════════
   UNITED BENGAL — motion & interaction
   No dependencies. Everything degrades gracefully.
   ═══════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ── scroll progress bar ─────────────────────────────── */
  const bar = $("#scrollBar");
  const header = $("#header");

  let ticking = false;
  function onScroll() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;

    if (bar) bar.style.width = (pct * 100).toFixed(2) + "%";
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 40);

    if (heroParallax) heroParallax(window.scrollY);

    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }
  }, { passive: true });

  /* ── dates: years since partition, days since the line ── */
  const yearsEl = $("#yearsDivided");
  const daysEl = $("#daysSinceLine");
  const line = Date.UTC(1947, 7, 17); // Radcliffe award published, 17 Aug 1947
  const now = Date.now();
  const years = Math.floor((now - line) / (365.2425 * 864e5));
  const days = Math.floor((now - line) / 864e5);
  if (yearsEl) yearsEl.textContent = String(years);
  if (daysEl) daysEl.textContent = days.toLocaleString("en-GB");

  /* ── hero map: pointer-driven 3D tilt + scroll parallax ─ */
  const mapCard = $("#mapCard");
  const heroVisual = $(".hero-visual");
  let heroParallax = null;

  if (mapCard && !reduceMotion && window.matchMedia("(hover: hover)").matches) {
    const hero = $(".hero");
    let targetX = 8, targetY = -12, curX = 8, curY = -12, raf = null;

    function loop() {
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;
      mapCard.style.transform = "rotateX(" + curX.toFixed(2) + "deg) rotateY(" + curY.toFixed(2) + "deg)";
      if (Math.abs(targetX - curX) > 0.05 || Math.abs(targetY - curY) > 0.05) {
        raf = window.requestAnimationFrame(loop);
      } else {
        raf = null;
      }
    }

    function kick() { if (!raf) raf = window.requestAnimationFrame(loop); }

    hero.addEventListener("pointermove", function (e) {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      targetX = 8 - y * 14;
      targetY = -12 + x * 20;
      kick();
    });

    hero.addEventListener("pointerleave", function () {
      targetX = 8; targetY = -12; kick();
    });

    if (heroVisual) {
      heroParallax = function (y) {
        const shift = Math.min(y * 0.09, 90);
        heroVisual.style.transform = "translateY(" + shift.toFixed(1) + "px)";
      };
    }
  }

  /* ── mobile nav ──────────────────────────────────────── */
  const toggle = $("#navToggle");
  const nav = $("#nav");

  function closeNav() {
    if (!nav || !toggle) return;
    nav.classList.remove("is-open");
    if (header) header.classList.remove("is-nav-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
    toggle.textContent = "Menu";
  }

      if (toggle && nav) {
    toggle.addEventListener("click", function () {
      const open = nav.classList.toggle("is-open");
      if (header) header.classList.toggle("is-nav-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      toggle.textContent = open ? "Close" : "Menu";
      // transform is handled by the .is-open CSS class
    });

    $$("a", nav).forEach(function (a) {
      a.addEventListener("click", closeNav);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeNav();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 1000) closeNav();
    });
  }

  /* ── header notices panel ────────────────────────────── */
  const noticesBtn = $("#noticesBtn");
  const noticesPanel = $("#noticesPanel");

  function closeNotices(returnFocus) {
    if (!noticesBtn || !noticesPanel) return;
    noticesPanel.hidden = true;
    noticesBtn.setAttribute("aria-expanded", "false");
    if (returnFocus) noticesBtn.focus();
  }

  function openNotices() {
    if (!noticesBtn || !noticesPanel) return;
    noticesPanel.hidden = false;
    noticesBtn.setAttribute("aria-expanded", "true");
    document.dispatchEvent(new CustomEvent("ub:notices-opened"));
  }

  if (noticesBtn && noticesPanel) {
    noticesBtn.addEventListener("click", function (e) {
      e.preventDefault();
      if (noticesPanel.hidden) {
        openNotices();
      } else {
        closeNotices(false);
        noticesBtn.focus();
      }
    });

    document.addEventListener("click", function (e) {
      if (noticesPanel.hidden) return;
      if (noticesPanel.contains(e.target) || noticesBtn.contains(e.target)) return;
      closeNotices(false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || noticesPanel.hidden) return;
      closeNotices(true);
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 760 || noticesPanel.hidden) return;
      /* keep the panel open; it is scrollable and full width */
    });

    /* Safety net: if assets/notices.js never runs (blocked, failed to load,
       or an old cached copy), the page must not sit on "Loading notices…". */
    window.setTimeout(function () {
      ["noticesPanelList", "noticeList"].forEach(function (id) {
        var list = document.getElementById(id);
        if (!list) return;
        var text = (list.textContent || "").trim();
        if (text.indexOf("Loading notices") === -1) return;
        list.textContent = "";
        list.setAttribute("aria-busy", "false");
        var p = document.createElement("p");
        p.className = "notice-empty";
        p.setAttribute("role", "alert");
        p.textContent = "Notices could not be loaded. Please try again.";
        var retry = document.createElement("button");
        retry.type = "button";
        retry.className = "notice-retry";
        retry.textContent = "Try again";
        retry.addEventListener("click", function () { window.location.reload(); });
        list.appendChild(p);
        list.appendChild(retry);
      });
    }, 12000);
  }

  /* ── reveal on scroll ────────────────────────────────── */
  const revealables = $$(".reveal, .cut, .pillar, .stat-strip, .section-head");

  if (!("IntersectionObserver" in window) || reduceMotion) {
    revealables.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    /* the start state only applies when the observer is ready: without JS
       every block stays visible. */
    document.documentElement.classList.add("js-reveal");
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const siblings = Array.from(el.parentElement ? el.parentElement.children : []);
        const idx = Math.max(0, siblings.indexOf(el));
        el.style.transitionDelay = Math.min(idx * 70, 350) + "ms";
        el.classList.add("is-visible");
        io.unobserve(el);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });

    revealables.forEach(function (el) { io.observe(el); });
  }

  /* ── number counters ─────────────────────────────────── */
  const counters = $$("[data-count]");

  function formatCount(value, el) {
    if (el.dataset.format === "compact") {
      return Math.round(value).toLocaleString("en-GB");
    }
    return Math.round(value).toLocaleString("en-GB") + (el.dataset.suffix || "");
  }

  function runCounter(el) {
    const target = Number(el.dataset.count);
    if (!Number.isFinite(target)) return;
    if (reduceMotion) { el.textContent = formatCount(target, el); return; }

    const duration = 1500;
    const start = performance.now();
    function step(t) {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatCount(target * eased, el);
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  if (counters.length) {
    if (!("IntersectionObserver" in window)) {
      counters.forEach(runCounter);
    } else {
      const co = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          runCounter(entry.target);
          co.unobserve(entry.target);
        });
      }, { threshold: 0.4 });
      counters.forEach(function (el) { co.observe(el); });
    }
  }

  /* ── 3D tilt on photo and figure cards ───────────────── */
  const tiltTargets = $$(".tl-figure, .torn-figure, .land-map, .collage figure, .photo-strip figure");
  const canTilt = !reduceMotion &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (canTilt && tiltTargets.length) {
    const TILT_MAX = 6; // degrees

    tiltTargets.forEach(function (el) {
      let targetX = 0, targetY = 0, curX = 0, curY = 0, raf = null, held = false;

      function loop() {
        curX += (targetX - curX) * 0.12;
        curY += (targetY - curY) * 0.12;
        el.style.transform =
          "perspective(1100px) rotateX(" + curX.toFixed(2) + "deg) rotateY(" + curY.toFixed(2) + "deg)";

        if (Math.abs(targetX - curX) > 0.03 || Math.abs(targetY - curY) > 0.03) {
          raf = window.requestAnimationFrame(loop);
        } else {
          raf = null;
          if (!held) {
            el.style.transform = "";
            el.style.willChange = "";
          }
        }
      }

      function kick() { if (!raf) raf = window.requestAnimationFrame(loop); }

      el.addEventListener("pointerenter", function () {
        held = true;
        el.style.willChange = "transform";
      });

      el.addEventListener("pointermove", function (e) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        targetX = -py * TILT_MAX * 2;
        targetY = px * TILT_MAX * 2;
        kick();
      });

      el.addEventListener("pointerleave", function () {
        held = false;
        targetX = 0;
        targetY = 0;
        kick();
      });
    });
  }

  /* ── gentle parallax on chapter figures ──────────────── */
  const parallaxEls = reduceMotion ? [] : $$(".tl-figure, .torn-figure, .land-map");
  let parallaxRaf = null;

  function runParallax() {
    parallaxRaf = null;
    const vh = window.innerHeight || 800;
    parallaxEls.forEach(function (el) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -160 || r.top > vh + 160) return;
      const mid = r.top + r.height / 2;
      const off = Math.max(-1, Math.min(1, (mid - vh / 2) / vh));
      el.style.translate = "0 " + (off * -9).toFixed(2) + "px";
    });
  }

  function kickParallax() {
    if (parallaxRaf === null) parallaxRaf = window.requestAnimationFrame(runParallax);
  }

  if (parallaxEls.length) {
    window.addEventListener("scroll", kickParallax, { passive: true });
    window.addEventListener("resize", kickParallax, { passive: true });
    kickParallax();
  }

  /* if the visitor turns motion off mid-session, clear it */
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  function clearMotion() {
    tiltTargets.forEach(function (el) { el.style.transform = ""; el.style.willChange = ""; });
    parallaxEls.forEach(function (el) { el.style.translate = ""; });
  }
  if (motionQuery.addEventListener) {
    motionQuery.addEventListener("change", function (e) { if (e.matches) clearMotion(); });
  }

  /* ── legacy anchors ───────────────────────────────────
     The site used to be one page. Old hashes still exist as
     zero-height anchors in index.html; if one is opened, send
     the visitor to the chapter that now owns it. */
  const LEGACY = {
    timeline: "history.html#the-record",
    partition: "1947.html#the-free-state",
    genocide: "1971.html#the-war",
    "across-the-border": "borders.html",
    india: "india.html",
  };

  function followLegacyHash() {
    const id = (window.location.hash || "").replace("#", "");
    if (!id || !Object.prototype.hasOwnProperty.call(LEGACY, id)) return;
    window.location.replace(LEGACY[id]);
  }

  window.addEventListener("hashchange", followLegacyHash);
  followLegacyHash();

  /* ── footer year ─────────────────────────────────────── */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ── first paint ─────────────────────────────────────── */
  onScroll();
})();

/* ═══════════════════════════════════════════════════════════
   Reading meta: chapter number and estimated reading time.
   Computed from the page itself, so it cannot go stale.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  const order = ["history.html", "1947.html", "1971.html", "borders.html", "india.html", "bangladesh.html", "future.html"];
  /* the live site serves /future and /1947, the local server /future.html */
  let page = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
  if (!page) page = "index.html";
  if (page.indexOf(".") === -1) page += ".html";
  const position = order.indexOf(page);
  if (position === -1) return;

  const head = document.querySelector(".page-first .section-head, .page-first .wrap > .section-head");
  const heading = head && head.querySelector("h1");
  if (!heading || head.querySelector(".reading-meta")) return;

  const main = document.querySelector("main");
  if (!main) return;

  const text = (main.innerText || main.textContent || "").trim();
  const words = text ? text.split(/\s+/).length : 0;
  if (words < 200) return;

  const minutes = Math.max(3, Math.round(words / 220));
  const label = position === 6 ? "Future programme" : "Chapter " + String(position + 1).padStart(2, "0");

  const meta = document.createElement("p");
  meta.className = "reading-meta";
  meta.textContent = label + " · about " + minutes + " minutes to read · " + words.toLocaleString("en-GB") + " words";
  heading.after(meta);
})();
