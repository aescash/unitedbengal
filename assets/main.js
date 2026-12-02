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
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });

    $$("a", nav).forEach(function (a) {
      a.addEventListener("click", closeNav);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeNav();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 760) closeNav();
    });
  }

  /* ── reveal on scroll ────────────────────────────────── */
  const revealables = $$(".reveal");

  if (!("IntersectionObserver" in window) || reduceMotion) {
    revealables.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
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

  /* ── footer year ─────────────────────────────────────── */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ── first paint ─────────────────────────────────────── */
  onScroll();
})();
