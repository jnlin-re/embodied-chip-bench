(() => {
  "use strict";
  const nav = document.getElementById("chapter-nav");
  const slider = document.getElementById("nav-slider");
  const progress = document.getElementById("scroll-progress-bar");
  const chapters = [...nav.querySelectorAll("a")].map(link => ({
    link, section: document.querySelector(link.hash)
  }));
  let active;
  function update() {
    const extent = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = Math.max(0, Math.min(100, 100 * scrollY / extent)) + "%";
    const line = document.querySelector(".topbar-wrap").getBoundingClientRect().bottom + 60;
    const current = chapters.filter(c => c.section.getBoundingClientRect().top <= line).pop() || chapters[0];
    if (active === current.link) return;
    active = current.link;
    for (const {link} of chapters) {
      link.classList.toggle("active", link === active);
      if (link === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
    slider.style.width = active.offsetWidth + "px";
    slider.style.height = active.offsetHeight + "px";
    slider.style.transform = `translate(${active.offsetLeft}px,${active.offsetTop}px)`;
    slider.style.opacity = 1;
    if (nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
    }
  }
  window.addEventListener("scroll", update, {passive:true});
  window.addEventListener("resize", () => { active = null; update(); });
  document.fonts.ready.then(() => { active = null; update(); });
  update();

  // The table builds rows on demand. Keep shared links to individual records working.
  function reveal(hash, initial) {
    const id = hash.slice(1);
    const record = /^record-(L[1-4]-[1-3])$/.exec(id);
    if (record) {
      window.focusMasterAlgoRow(record[1]);
      return;
    }
    const target = document.getElementById(id);
    if (!target) return;
    if (target.matches(".ev-pane")) {
      document.querySelector('[data-ev="' + id + '"]').click();
      document.getElementById("sec-evidence").scrollIntoView();
    } else if (initial) {
      target.scrollIntoView({behavior:"instant"});
    }
  }
  window.addEventListener("hashchange", () => reveal(location.hash, false));
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!link.closest("#sec-g1-wbc")) {
      document.querySelectorAll("#sec-g1-wbc video").forEach(v => { if (!v.paused) v.pause(); });
    }
    if (link.hash === location.hash) reveal(link.hash, false);
  });
  window.addEventListener("bench-charts-ready", () => {
    if (location.hash) reveal(location.hash, true);
    update();
  }, {once:true});
})();
