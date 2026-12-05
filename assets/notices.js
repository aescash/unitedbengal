(function () {
  "use strict";

  const DISMISS_PREFIX = "ub-notice-dismissed:";

  function readDismissed(id) {
    try { return window.localStorage.getItem(DISMISS_PREFIX + id) === "1"; }
    catch (e) { return false; }
  }

  function writeDismissed(id) {
    try { window.localStorage.setItem(DISMISS_PREFIX + id, "1"); }
    catch (e) { /* storage may be unavailable; the banner still closes */ }
  }

  function newest(list) {
    return list.slice().sort(function (a, b) {
      return String(b.date || "").localeCompare(String(a.date || ""));
    })[0];
  }

  function render(notice) {
    const banner = document.createElement("div");
    banner.className = "notice-banner";
    banner.id = "ubNoticeBanner";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Site notice");

    const inner = document.createElement("div");
    inner.className = "wrap notice-banner-inner";

    const kicker = document.createElement("span");
    kicker.className = "notice-kicker";
    kicker.textContent = "Notice";

    const copy = document.createElement("p");
    copy.className = "notice-copy";

    const title = document.createElement("strong");
    title.textContent = notice.title || "Site notice";
    copy.appendChild(title);

    if (notice.summary) {
      copy.appendChild(document.createTextNode(" " + notice.summary));
    }

    const link = document.createElement("a");
    link.href = "notices.html";
    link.textContent = "Read notice";
    copy.appendChild(document.createTextNode(" "));
    copy.appendChild(link);

    const dismiss = document.createElement("button");
    dismiss.type = "button";
    dismiss.className = "notice-dismiss";
    dismiss.setAttribute("aria-label", "Dismiss notice");
    dismiss.textContent = "Dismiss";
    dismiss.addEventListener("click", function () {
      writeDismissed(String(notice.id || notice.title || "notice"));
      banner.classList.add("is-closing");
      window.setTimeout(function () { banner.remove(); }, 400);
    });

    inner.appendChild(kicker);
    inner.appendChild(copy);
    inner.appendChild(dismiss);
    banner.appendChild(inner);
    document.body.appendChild(banner);
  }

  fetch("notices.json", { cache: "no-store" })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (data) {
      const list = Array.isArray(data.notices) ? data.notices : [];
      const notice = newest(list);
      if (!notice) return;

      const id = String(notice.id || notice.title || "notice");
      if (readDismissed(id)) return;
      if (document.getElementById("ubNoticeBanner")) return;
      render(notice);
    })
    .catch(function () {
      /* No banner is better than a broken page if the JSON is unavailable. */
    });
})();
