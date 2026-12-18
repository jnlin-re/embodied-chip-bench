(() => {
  "use strict";
  const pages = document.querySelectorAll("main > section");
  const menu = document.getElementById("downloads");
  const overview = document.getElementById("sec-overview");
  const analysis = document.getElementById("sec-operators");
  const library = document.getElementById("sec-library");
  const topics = analysis.querySelectorAll(".ov-grid");

  function select(links, hash) {
    for (const link of links) {
      if (link.hash === hash) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
  }

  function loadCharts(page) {
    if (!page.dataset.script) return;
    const script = document.createElement("script");
    script.src = page.dataset.script;
    delete page.dataset.script;
    script.onerror = () => {
      page.dataset.script = script.src;
      script.remove();
      page.querySelector(".load-error")?.remove();
      const message = document.createElement("p");
      message.className = "load-error";
      message.textContent = "图表未加载，请刷新页面重试。";
      page.prepend(message);
    };
    document.body.appendChild(script);
  }

  function showPage() {
    const id = location.hash.slice(1);
    const record = /^record-(L[1-4]-[1-3])$/.exec(id);
    const target = document.getElementById(record ? "sec-evidence" : id);
    const page = target?.closest("main > section") || overview;
    const archive = page !== overview && page !== analysis;
    for (const el of pages) el.classList.toggle("is-current", el === page);
    select(document.querySelectorAll("#chapter-nav a"), "#" + (archive ? library.id : page.id));
    document.getElementById("back-library").hidden = !archive || page === library;
    menu.open = false;
    document.getElementById("chart-tooltip").classList.remove("show");
    if (page.id !== "sec-g1-wbc") {
      document.querySelectorAll("#sec-g1-wbc video").forEach(v => { if (!v.paused) v.pause(); });
    }
    if (page === analysis) {
      const topic = target.closest(".ov-grid") || topics[0];
      for (const grid of topics) grid.hidden = grid !== topic;
      select(analysis.querySelectorAll(".topic-tabs a"), "#" + (topic === topics[0] ? analysis.id : topic.id));
    }
    loadCharts(page);
    if (target?.matches(".ev-pane")) document.querySelector('[data-ev="' + id + '"]').click();
    if (record) {
      window.focusMasterAlgoRow(record[1]);
    } else if (page !== analysis && target && target !== page && page.contains(target)) {
      target.scrollIntoView({behavior:"instant", block:"start"});
    } else {
      window.scrollTo({top:0, behavior:"instant"});
    }
  }

  document.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!menu.contains(event.target) || event.target.closest(".download-menu")) menu.open = false;
    if (link && location.hash && link.getAttribute("href") === location.hash && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      showPage();
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  });
  window.addEventListener("hashchange", showPage);
  showPage();
})();
