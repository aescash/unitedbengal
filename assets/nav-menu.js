/* ═══════════════════════════════════════════════════════════
   UNITED BENGAL — navigation menus and back-to-top
   Six primary destinations with panels. Works without JS:
   every panel link is also reachable from the footer.
   ═══════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  var triggers = Array.prototype.slice.call(document.querySelectorAll(".nav-trigger"));
  var desktop = window.matchMedia("(min-width: 761px)");
  var suppressUntil = 0;
  var hoverOpenedAt = 0;
  var CLOSE_DELAY = 180;
  var closeTimers = new WeakMap();
  var pointerInGroupUntil = 0;

  function panelOf(trigger) {
    return document.getElementById(trigger.getAttribute("aria-controls"));
  }

  function cancelClose(trigger) {
    var timer = closeTimers.get(trigger);
    if (timer) {
      window.clearTimeout(timer);
      closeTimers.delete(trigger);
    }
  }

  function close(trigger) {
    cancelClose(trigger);
    hoverOpenedAt = 0;
    var panel = panelOf(trigger);
    trigger.setAttribute("aria-expanded", "false");
    if (panel) panel.hidden = true;
  }

  /* Closing waits a moment, so the pointer can cross from the trigger
     into the panel without the panel vanishing before the links are reached. */
  function scheduleClose(trigger) {
    cancelClose(trigger);
    closeTimers.set(trigger, window.setTimeout(function () {
      closeTimers.delete(trigger);
      if (Date.now() < pointerInGroupUntil) return;
      close(trigger);
    }, CLOSE_DELAY));
  }

  function closeAll(except) {
    triggers.forEach(function (t) {
      if (t !== except) close(t);
    });
    if (!except) {
      triggers.forEach(function (t) { cancelClose(t); });
    }
  }

  /* keep a panel inside the window: menus near the right edge flip to
     their group's right side instead of running off the screen */
  function place(panel) {
    if (!panel) return;
    panel.style.left = "";
    panel.style.right = "";
    var rect = panel.getBoundingClientRect();
    if (rect.right > window.innerWidth - 12) {
      panel.style.left = "auto";
      panel.style.right = "-1.1rem";
    }
  }

  function open(trigger) {
    cancelClose(trigger);
    closeAll(trigger);
    var panel = panelOf(trigger);
    trigger.setAttribute("aria-expanded", "true");
    if (panel) {
      panel.hidden = false;
      place(panel);
    }
  }

  triggers.forEach(function (trigger) {
    var panel = panelOf(trigger);

    trigger.addEventListener("click", function () {
      var isOpen = trigger.getAttribute("aria-expanded") === "true";
      if (isOpen) {
        /* The pointer entering the trigger already opened the panel, so the
           click that follows must not close it again. */
        if (desktop.matches && Date.now() - hoverOpenedAt < 800) {
          hoverOpenedAt = 0;
          return;
        }
        close(trigger);
        /* keep a hover from re-opening what a click just closed */
        suppressUntil = Date.now() + 500;
        return;
      }
      open(trigger);
    });

    trigger.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown" && panel) {
        event.preventDefault();
        open(trigger);
        var first = panel.querySelector("a");
        if (first) first.focus();
      }
      if (event.key === "Escape") close(trigger);
    });

    if (panel) {
      panel.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
          close(trigger);
          trigger.focus();
        }
      });

      /* A link closes its panel after the click has been delivered, so the
         browser always follows the href. */
      panel.addEventListener("click", function (event) {
        var link = event.target.closest ? event.target.closest("a[href]") : null;
        if (!link) return;
        window.setTimeout(function () { close(trigger); }, 0);
      });
    }

    var group = trigger.parentElement;
    if (group && panel) {
      group.addEventListener("mouseenter", function () {
        cancelClose(trigger);
        if (desktop.matches && Date.now() > suppressUntil) {
          open(trigger);
          hoverOpenedAt = Date.now();
        }
      });
      group.addEventListener("mouseleave", function () {
        if (desktop.matches) scheduleClose(trigger);
      });
      group.addEventListener("pointerdown", function () {
        pointerInGroupUntil = Date.now() + 1200;
        cancelClose(trigger);
      });
      group.addEventListener("pointerup", function () {
        pointerInGroupUntil = Date.now() + 400;
      });
      /* Focus leaving the group closes the panel, but never while a pointer
         press is inside it (the click on a link has not fired yet). */
      group.addEventListener("focusout", function (event) {
        if (group.contains(event.relatedTarget)) return;
        if (Date.now() < pointerInGroupUntil) return;
        window.setTimeout(function () {
          if (group.contains(document.activeElement)) return;
          if (Date.now() < pointerInGroupUntil) return;
          close(trigger);
        }, 120);
      });
    }
  });

  /* Clicks outside any menu close every panel. pointerdown covers mouse,
     touch and pen; a press inside a group is ignored, so it cannot unmount
     the panel before the link click completes. */
  document.addEventListener("pointerdown", function (event) {
    if (event.target.closest && event.target.closest(".nav-group")) return;
    closeAll(null);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeAll(null);
  });

  if (desktop.addEventListener) {
    desktop.addEventListener("change", function () { closeAll(null); });
  } else if (desktop.addListener) {
    desktop.addListener(function () { closeAll(null); });
  }

  /* ── back to top ─────────────────────────────────────── */
  var button = document.createElement("button");
  button.type = "button";
  button.className = "to-top";
  button.setAttribute("aria-label", "Back to top");
  button.innerHTML = '<span aria-hidden="true">\u2191</span>';
  document.body.appendChild(button);

  button.addEventListener("click", function () {
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  });

  function onScroll() {
    if (window.scrollY > 1200) button.classList.add("is-visible");
    else button.classList.remove("is-visible");
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
