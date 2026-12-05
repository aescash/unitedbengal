(function () {
  "use strict";

  const list = document.getElementById("noticesPanelList");
  if (!list) return;

  const SEEN_KEY = "ub-notices-seen";
  const dot = document.getElementById("noticesDot");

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

  function formatDate(value) {
    if (!value) return "";
    const date = new Date(value + "T12:00:00Z");
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC"
    });
  }

  function empty(message) {
    list.textContent = "";
    const p = document.createElement("p");
    p.className = "notice-empty";
    p.textContent = message;
    list.appendChild(p);
  }

  fetch("notices.json", { cache: "no-store" })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (data) {
      const notices = Array.isArray(data.notices) ? data.notices.slice() : [];
      notices.sort(function (a, b) {
        return String(b.date || "").localeCompare(String(a.date || ""));
      });

      if (!notices.length) {
        empty("No notices have been published yet.");
        return;
      }

      list.textContent = "";

      notices.forEach(function (notice) {
        const item = document.createElement("article");
        item.className = "notice-item";

        const date = document.createElement("time");
        date.className = "notice-date";
        date.dateTime = notice.date || "";
        date.textContent = formatDate(notice.date);

        const body = document.createElement("div");
        body.className = "notice-body";

        const title = document.createElement("h3");
        title.textContent = notice.title || "Notice";
        body.appendChild(title);

        if (notice.summary) {
          const summary = document.createElement("p");
          summary.textContent = notice.summary;
          body.appendChild(summary);
        }

        const download = document.createElement("div");
        download.className = "notice-download";

        if (notice.pdf) {
          const link = document.createElement("a");
          link.href = notice.pdf;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.type = "application/pdf";
          link.textContent = "Download PDF";
          download.appendChild(link);
        }

        const size = document.createElement("span");
        size.className = "notice-size";
        size.textContent = "PDF" + (notice.size && notice.size !== "PDF" ? " · " + notice.size : "");
        download.appendChild(size);

        item.appendChild(date);
        item.appendChild(body);
        item.appendChild(download);
        list.appendChild(item);
      });
    })
    .catch(function () {
      empty("Could not load notices right now. Please try again later.");
    });
})();
