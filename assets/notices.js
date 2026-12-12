/* ═══════════════════════════════════════════════════════════
   UNITED BENGAL — notices
   One loader for both places notices appear: the header panel
   (id="noticesPanelList") and the notices page (id="noticeList").
   Every state is explicit: loading, published, empty, error with
   a retry. A visitor never sits on "Loading notices…" for ever.
   ═══════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  var containers = [
    document.getElementById("noticesPanelList"),
    document.getElementById("noticeList")
  ].filter(Boolean);

  if (!containers.length) return;

  var SEEN_KEY = "ub-notices-seen";
  var dot = document.getElementById("noticesDot");
  var TIMEOUT_MS = 9000;

  /* Resolve notices.json from the script's own address, so the request
     works on every route: /, /1947, /notices and a local file preview. */
  function noticesUrl() {
    var self = document.currentScript;
    if (self && self.src) return self.src.replace(/assets\/notices\.js.*$/, "notices.json");
    return "notices.json";
  }

  /* ── unread dot ─────────────────────────────────────── */
  function markSeen() {
    if (dot) dot.setAttribute("data-unread", "false");
    try { window.localStorage.setItem(SEEN_KEY, "1"); }
    catch (e) { /* storage may be unavailable; the dot still clears */ }
  }

  try {
    if (window.localStorage.getItem(SEEN_KEY) === "1" && dot) {
      dot.setAttribute("data-unread", "false");
    }
  } catch (e) { /* ignore */ }

  document.addEventListener("ub:notices-opened", markSeen);

  /* ── helpers ────────────────────────────────────────── */
  function formatDate(value) {
    if (!value) return "";
    var date = new Date(value + "T12:00:00Z");
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC"
    });
  }

  function clearAll() {
    containers.forEach(function (list) { list.textContent = ""; });
  }

  function showState(message, options) {
    var opts = options || {};
    clearAll();
    containers.forEach(function (list) {
      list.setAttribute("aria-busy", opts.busy ? "true" : "false");

      var p = document.createElement("p");
      p.className = "notice-empty";
      if (opts.error) p.setAttribute("role", "alert");
      p.textContent = message;
      list.appendChild(p);

      if (opts.retry) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "notice-retry";
        button.textContent = "Try again";
        button.addEventListener("click", load);
        list.appendChild(button);
      }
    });
  }

  /* ── render one notice ──────────────────────────────── */
  function noticeNode(notice) {
    var item = document.createElement("article");
    item.className = "notice-item";

    var date = document.createElement("time");
    date.className = "notice-date";
    date.dateTime = notice.date || "";
    date.textContent = formatDate(notice.date);

    var body = document.createElement("div");
    body.className = "notice-body";

    var title = document.createElement("h3");
    title.textContent = notice.title || "Notice";
    body.appendChild(title);

    if (notice.summary) {
      var summary = document.createElement("p");
      summary.textContent = notice.summary;
      body.appendChild(summary);
    }

    var download = document.createElement("div");
    download.className = "notice-download";

    if (notice.pdf) {
      var link = document.createElement("a");
      link.href = notice.pdf;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.type = "application/pdf";
      link.textContent = "Download PDF";
      download.appendChild(link);
    } else {
      var none = document.createElement("span");
      none.className = "notice-size";
      none.textContent = "No PDF attached";
      download.appendChild(none);
    }

    if (notice.size) {
      download.appendChild(document.createTextNode(" "));
      var size = document.createElement("span");
      size.className = "notice-size";
      size.textContent = "PDF · " + notice.size;
      download.appendChild(size);
    }

    item.appendChild(date);
    item.appendChild(document.createTextNode(" "));
    item.appendChild(body);
    item.appendChild(document.createTextNode(" "));
    item.appendChild(download);
    return item;
  }

  /* ── load ───────────────────────────────────────────── */
  var loading = false;
  var attempts = 0;

  function load() {
    if (loading) return;
    loading = true;

    showState("Loading notices…", { busy: true });

    var done = false;
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = window.setTimeout(function () {
      if (done) return;
      done = true;
      if (controller) controller.abort();
      loading = false;
      showState("The notices service did not answer in time.", { error: true, retry: true });
    }, TIMEOUT_MS);

    var source = noticesUrl();

    /* A retry must not read a cached failure, so every attempt after the first
       carries a fresh query string. */
    if (attempts > 0) source += (source.indexOf("?") === -1 ? "?" : "&") + "v=" + Date.now();
    attempts += 1;

    fetch(source, { cache: "no-store", signal: controller ? controller.signal : undefined })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        loading = false;

        var notices = Array.isArray(data.notices) ? data.notices.slice() : [];
        notices.sort(function (a, b) {
          return String(b.date || "").localeCompare(String(a.date || ""));
        });

        if (!notices.length) {
          showState("There are currently no published notices.", {});
          return;
        }

        clearAll();
        containers.forEach(function (list) {
          list.setAttribute("aria-busy", "false");
          notices.forEach(function (notice) {
            list.appendChild(noticeNode(notice));
          });
        });
      })
      .catch(function (error) {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        loading = false;
        if (error && error.name === "AbortError") return;
        showState("Notices could not be loaded. Please try again.", { error: true, retry: true });
      });
  }

  load();
})();
