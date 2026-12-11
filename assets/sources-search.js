/* ═══════════════════════════════════════════════════════════
   UNITED BENGAL — search the citation archive
   Filters the citation groups in place. No dependencies,
   no network, no stored data. The page works without it.
   ═══════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  const input = document.getElementById("srcSearch");
  const clearBtn = document.getElementById("srcClear");
  const status = document.getElementById("srcSearchStatus");
  const index = document.querySelector(".src-index");
  const groups = Array.from(document.querySelectorAll(".chapter-sources"));

  if (!input || !clearBtn || !status || !groups.length) return;

  /* fold accents and case: "e" finds "é", "radcliffe" finds "Radcliffe" */
  function fold(value) {
    return String(value)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  const entries = groups.map(function (group) {
    return {
      group: group,
      list: Array.from(group.querySelectorAll("li")),
      heading: group.querySelector("h4")
    };
  });

  const total = entries.reduce(function (n, e) { return n + e.list.length; }, 0);
  const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  const groupWord = WORDS[entries.length] || String(entries.length);

  /* counts are read from the page, so the numbers can never drift again */
  function syncCounts() {
    const heading = document.querySelector(".src-index h4");
    if (heading) {
      heading.textContent = total + " citations in " + groupWord + " categories — jump to one";
    }
    entries.forEach(function (e) {
      if (!e.group.id) return;
      const link = document.querySelector('.src-index a[href="#' + e.group.id + '"] span');
      if (link) link.textContent = String(e.list.length);
    });
  }

  syncCounts();

  function badge(heading, text) {
    if (!heading) return;
    let span = heading.querySelector(".src-group-count");
    if (!span) {
      span = document.createElement("span");
      span.className = "src-group-count";
      heading.appendChild(span);
    }
    span.textContent = text;
  }

  function reset() {
    entries.forEach(function (e) {
      e.group.hidden = false;
      e.group.classList.remove("is-filtered");
      e.list.forEach(function (li) { li.hidden = false; });
      const span = e.heading && e.heading.querySelector(".src-group-count");
      if (span) span.remove();
    });
    if (index) index.hidden = false;
    clearBtn.hidden = true;
    input.setAttribute("aria-invalid", "false");
    status.textContent = total + " citations in " + groupWord + " categories.";
  }

  function filter(raw) {
    const query = fold(raw).trim();
    if (!query) { reset(); return; }

    let matches = 0;
    let groupsHit = 0;

    entries.forEach(function (e) {
      let groupMatches = 0;

      e.list.forEach(function (li) {
        const hit = fold(li.textContent).indexOf(query) !== -1;
        li.hidden = !hit;
        if (hit) groupMatches += 1;
      });

      e.group.hidden = groupMatches === 0;
      e.group.classList.toggle("is-filtered", groupMatches > 0);

      if (groupMatches > 0) {
        groupsHit += 1;
        matches += groupMatches;
        badge(e.heading, groupMatches + " of " + e.list.length);
      } else {
        const span = e.heading && e.heading.querySelector(".src-group-count");
        if (span) span.remove();
      }
    });

    /* the jump index would point at groups that are now hidden */
    if (index) index.hidden = true;
    clearBtn.hidden = false;
    input.setAttribute("aria-invalid", matches === 0 ? "true" : "false");

    if (matches === 0) {
      status.textContent =
        "No citation matches “" + raw.trim() +
        "”. Try a shorter word, an author's surname or a year.";
      return;
    }

    status.textContent =
      matches + (matches === 1 ? " citation" : " citations") +
      " matching “" + raw.trim() + "” in " + groupsHit +
      (groupsHit === 1 ? " group." : " groups.");
  }

  let timer = null;

  input.addEventListener("input", function () {
    window.clearTimeout(timer);
    const value = input.value;
    timer = window.setTimeout(function () { filter(value); }, 110);
  });

  input.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      input.value = "";
      reset();
      input.blur();
    }
    if (event.key === "Enter") {
      event.preventDefault();
      window.clearTimeout(timer);
      filter(input.value);
    }
  });

  clearBtn.addEventListener("click", function () {
    input.value = "";
    reset();
    input.focus();
  });

  /* "/" focuses the box, the way an archive usually behaves */
  document.addEventListener("keydown", function (event) {
    if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    event.preventDefault();
    input.focus();
    input.select();
  });

  reset();
})();
