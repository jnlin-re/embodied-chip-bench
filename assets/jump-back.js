(() => {
  "use strict";
  if (window.__ecbJumpBackLoaded) return;
  window.__ecbJumpBackLoaded = true;

  const MAX_STACK = 15;
  const MIN_JUMP_DELTA = 140;
  const undoStack = [];
  const redoStack = [];
  let dismissed = false;
  let trailOpen = false;
  let isNavigating = false;
  let lastClickPushTs = 0;

  /* ---------- Smart Section & Label Resolution ---------- */
  function escHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function cleanLabel(text, maxLen = 20) {
    if (!text) return "";
    const s = String(text)
      .replace(/\s+/g, " ")
      .replace(/[↓↑→←↗↩↪]+/g, "")
      .trim();
    return s.length > maxLen ? s.slice(0, maxLen - 1) + "…" : s;
  }

  function resolveNavChapterForEl(el) {
    const navLinks = [...document.querySelectorAll('#chapter-nav a[href^="#"]')];
    if (!navLinks.length) return null;

    // 1) Try nearest ancestor section matching a chapter-nav hash
    let node = el;
    while (node && node !== document.body) {
      if (node.id) {
        const hit = navLinks.find(a => a.getAttribute("href") === "#" + node.id);
        if (hit) return cleanLabel(hit.textContent, 16);
      }
      node = node.parentElement;
    }

    // 2) Fallback to currently active chapter-nav item
    const active = navLinks.find(a => a.classList.contains("active"));
    if (active) return cleanLabel(active.textContent, 16);
    return null;
  }

  function resolveSectionLabel(el) {
    const fromNav = resolveNavChapterForEl(el);
    if (fromNav) return fromNav;

    const sec = el && el.closest
      ? el.closest("section[id], .ov[id], .chapter[id], .pano-section[id], article[id], .card[id]")
      : null;
    if (sec) {
      const h = sec.querySelector("h1, h2, h3, .card-title, .ov-kicker");
      if (h) return cleanLabel(h.textContent, 18);
    }

    // Scan visible major sections near current scrollY
    const candidates = [...document.querySelectorAll("main section[id], .ov[id], .chapter[id]")];
    let current = null;
    for (const c of candidates) {
      if (c.getBoundingClientRect().top <= 180) current = c;
    }
    if (current) {
      const h = current.querySelector("h1, h2, h3, .card-title");
      if (h) return cleanLabel(h.textContent, 18);
    }
    return "之前位置";
  }

  function resolveTriggerLabel(el) {
    if (!el) return "";
    // For story-path cards, pick the crisp span label instead of concatenating giant numbers
    const span = el.matches?.(".story-path a") ? el.querySelector("span") : null;
    if (span) return cleanLabel(span.textContent, 18);
    if (el.getAttribute?.("data-algo-id")) return el.getAttribute("data-algo-id");
    return cleanLabel(el.textContent || el.getAttribute?.("aria-label") || el.title || "", 18);
  }

  function getTargetScrollTop(targetEl) {
    if (!targetEl) return null;
    const rect = targetEl.getBoundingClientRect();
    const style = window.getComputedStyle(targetEl);
    const marginTop = parseFloat(style.scrollMarginTop) || 92;
    return Math.max(0, Math.round(rect.top + window.scrollY - marginTop));
  }

  function pushSnapshot(meta = {}) {
    if (isNavigating) return;
    const startY = Math.round(window.scrollY);
    const originEl = meta.originEl || null;
    const section = meta.section || resolveSectionLabel(originEl);
    const trigger = meta.trigger || resolveTriggerLabel(originEl);
    const targetLabel = meta.targetLabel || "";
    const targetY = typeof meta.targetY === "number" ? meta.targetY : null;

    // Ignore trivial micro-jumps inside the same viewport unless explicitly forced
    if (!meta.force && targetY !== null && Math.abs(targetY - startY) < MIN_JUMP_DELTA) {
      return;
    }

    const last = undoStack[undoStack.length - 1];
    if (last && Math.abs(last.y - startY) < 72 && last.section === section) {
      // Update trigger label in place rather than pushing duplicate
      if (trigger) last.trigger = trigger;
      dismissed = false;
      renderUI();
      return;
    }

    const originViewportTop =
      originEl && originEl.getBoundingClientRect
        ? Math.round(originEl.getBoundingClientRect().top)
        : null;

    undoStack.push({
      y: startY,
      section,
      trigger,
      targetLabel,
      hash: location.hash || "",
      originEl: originEl && originEl.isConnected ? originEl : null,
      originViewportTop,
      ts: Date.now()
    });
    if (undoStack.length > MAX_STACK) undoStack.shift();
    redoStack.length = 0;
    dismissed = false;
    trailOpen = false;
    renderUI();
  }

  /* ---------- Smooth Restore & Visual Highlight ---------- */
  function flashOrigin(el) {
    if (!el || !el.isConnected) return;
    const highlightTarget = el.closest?.("tr.data-row, .story-path a, .ov-foot a, .nav-link, a, button") || el;
    highlightTarget.classList.remove("ecb-origin-flash");
    void highlightTarget.offsetWidth;
    highlightTarget.classList.add("ecb-origin-flash");
    window.setTimeout(() => {
      highlightTarget.classList.remove("ecb-origin-flash");
    }, 1550);
  }

  function scrollToEntry(entry) {
    if (!entry) return;
    isNavigating = true;

    let destY = entry.y;
    // If origin element still exists and is visible in layout, preserve its exact viewport offset
    if (
      entry.originEl &&
      entry.originEl.isConnected &&
      entry.originViewportTop !== null &&
      entry.originEl.offsetParent !== null
    ) {
      const rect = entry.originEl.getBoundingClientRect();
      if (rect.height > 0 && rect.width > 0) {
        const clampedOffset = Math.max(96, Math.min(window.innerHeight - 96, entry.originViewportTop));
        const adjusted = Math.round(rect.top + window.scrollY - clampedOffset);
        if (Math.abs(adjusted - entry.y) < 1600) {
          destY = Math.max(0, adjusted);
        }
      }
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: destY,
      behavior: reducedMotion ? "auto" : "smooth"
    });

    // Keep URL hash cleanly synced without polluting browser history
    try {
      const cleanUrl = location.pathname + location.search + (entry.hash || "");
      history.replaceState(null, "", cleanUrl);
    } catch (_) {}

    window.setTimeout(() => {
      flashOrigin(entry.originEl);
      isNavigating = false;
      updateDirectionArrow();
    }, reducedMotion ? 40 : 420);
  }

  function jumpBack(steps = 1) {
    if (!undoStack.length) return;
    const count = Math.max(1, Math.min(steps, undoStack.length));

    // Save current position onto redo stack so user can jump forward again
    redoStack.push({
      y: Math.round(window.scrollY),
      section: resolveSectionLabel(null),
      trigger: "",
      hash: location.hash || "",
      originEl: null,
      originViewportTop: null,
      ts: Date.now()
    });
    if (redoStack.length > MAX_STACK) redoStack.shift();

    let targetEntry = null;
    for (let i = 0; i < count; i++) {
      targetEntry = undoStack.pop();
    }
    trailOpen = false;
    dismissed = false;
    renderUI();
    scrollToEntry(targetEntry);
  }

  function jumpForward() {
    if (!redoStack.length) return;
    const nextEntry = redoStack.pop();
    undoStack.push({
      y: Math.round(window.scrollY),
      section: resolveSectionLabel(null),
      trigger: "",
      hash: location.hash || "",
      originEl: null,
      originViewportTop: null,
      ts: Date.now()
    });
    trailOpen = false;
    dismissed = false;
    renderUI();
    scrollToEntry(nextEntry);
  }

  /* ---------- Build Floating Liquid Glass Dock ---------- */
  const dock = document.createElement("aside");
  dock.className = "ecb-jump-dock";
  dock.setAttribute("aria-label", "跳转回溯导航");
  dock.innerHTML = `
    <div class="ecb-jump-trail" id="ecb-jump-trail" hidden role="region" aria-label="跳转历史轨迹">
      <div class="ecb-trail-head">
        <span>跳转轨迹（点击直达）</span>
        <button type="button" class="ecb-trail-clear" id="ecb-trail-clear">清空</button>
      </div>
      <div class="ecb-trail-list" id="ecb-trail-list"></div>
    </div>
    <div class="ecb-jump-row">
      <div class="ecb-jump-pill" id="ecb-jump-pill" aria-live="polite">
        <button type="button" class="ecb-jump-main" id="ecb-jump-back-btn" title="回到跳转前的原位置（快捷键 Alt + ←）">
          <span class="ecb-jump-badge" aria-hidden="true">↩</span>
          <span class="ecb-jump-copy">
            <span class="ecb-jump-title">
              <span id="ecb-jump-dest">返回原位</span>
              <span class="ecb-jump-dir" id="ecb-jump-dir" aria-hidden="true">↑</span>
            </span>
            <span class="ecb-jump-sub" id="ecb-jump-sub">Alt+← 一步回溯</span>
          </span>
        </button>
        <button type="button" class="ecb-jump-count" id="ecb-jump-count" aria-expanded="false" aria-controls="ecb-jump-trail" title="展开全部跳转轨迹" hidden></button>
        <button type="button" class="ecb-jump-icon-btn" id="ecb-jump-forward-btn" aria-label="前进回到刚才位置" title="前进回到刚才位置（Alt + →）" hidden>↪</button>
        <button type="button" class="ecb-jump-icon-btn" id="ecb-jump-dismiss" aria-label="收起返回提示" title="收起提示">✕</button>
      </div>
      <button type="button" class="ecb-jump-top" id="ecb-jump-top" aria-label="回到顶部" title="回到顶部（原位置会自动记住，可随时返回）">↑</button>
    </div>
  `;
  document.body.appendChild(dock);

  const pillEl = dock.querySelector("#ecb-jump-pill");
  const backBtn = dock.querySelector("#ecb-jump-back-btn");
  const destEl = dock.querySelector("#ecb-jump-dest");
  const dirEl = dock.querySelector("#ecb-jump-dir");
  const subEl = dock.querySelector("#ecb-jump-sub");
  const countBtn = dock.querySelector("#ecb-jump-count");
  const fwdBtn = dock.querySelector("#ecb-jump-forward-btn");
  const dismissBtn = dock.querySelector("#ecb-jump-dismiss");
  const topBtn = dock.querySelector("#ecb-jump-top");
  const trailEl = dock.querySelector("#ecb-jump-trail");
  const trailListEl = dock.querySelector("#ecb-trail-list");
  const trailClearBtn = dock.querySelector("#ecb-trail-clear");

  function updateDirectionArrow() {
    if (!undoStack.length) return;
    const top = undoStack[undoStack.length - 1];
    const diff = top.y - window.scrollY;
    if (Math.abs(diff) < 60) {
      dirEl.textContent = "•";
    } else {
      dirEl.textContent = diff < 0 ? "↑" : "↓";
    }
  }

  function renderTrail() {
    if (!trailEl || !trailListEl) return;
    trailEl.hidden = !trailOpen || undoStack.length < 2;
    countBtn.setAttribute("aria-expanded", String(!trailEl.hidden));
    if (trailEl.hidden) return;

    trailListEl.innerHTML = "";
    // Display newest hop at top (steps=1), oldest hop at bottom (steps=undoStack.length)
    for (let i = undoStack.length - 1, step = 1; i >= 0; i--, step++) {
      const entry = undoStack[i];
      const item = document.createElement("button");
      item.type = "button";
      item.className = "ecb-trail-item";
      const arrow = entry.y < window.scrollY ? "↑" : "↓";
      const srcDesc = entry.trigger ? `原点击：${entry.trigger}` : `位置：${entry.y}px`;
      item.innerHTML = `
        <span class="ecb-trail-idx">${step}</span>
        <span class="ecb-trail-text">
          <span class="ecb-trail-sec">${escHtml(entry.section)}</span>
          <span class="ecb-trail-src">${escHtml(srcDesc)}</span>
        </span>
        <span class="ecb-trail-arrow">${arrow}</span>
      `;
      const jumpSteps = step;
      item.addEventListener("click", () => jumpBack(jumpSteps));
      trailListEl.appendChild(item);
    }
  }

  function renderUI() {
    const hasUndo = undoStack.length > 0;
    const hasRedo = redoStack.length > 0;
    const showPill = !dismissed && (hasUndo || hasRedo);

    pillEl.classList.toggle("is-visible", showPill);
    backBtn.hidden = !hasUndo;
    fwdBtn.hidden = !hasRedo;

    if (hasUndo) {
      const top = undoStack[undoStack.length - 1];
      destEl.textContent = `返回「${top.section}」`;
      subEl.textContent = top.trigger
        ? `原位：${top.trigger} · Alt+←`
        : "Alt+← 一键回到原处";
      updateDirectionArrow();

      fwdBtn.classList.remove("is-labeled");
      fwdBtn.textContent = "↪";

      if (undoStack.length >= 2) {
        countBtn.hidden = false;
        countBtn.textContent = `${undoStack.length}步 ▾`;
      } else {
        countBtn.hidden = true;
        trailOpen = false;
      }
    } else if (hasRedo) {
      const next = redoStack[redoStack.length - 1];
      countBtn.hidden = true;
      trailOpen = false;
      fwdBtn.classList.add("is-labeled");
      fwdBtn.textContent = `↪ 回到「${next.section}」`;
    }

    renderTrail();
  }

  /* ---------- Event Bindings ---------- */
  backBtn.addEventListener("click", () => jumpBack(1));
  fwdBtn.addEventListener("click", () => jumpForward());

  countBtn.addEventListener("click", () => {
    trailOpen = !trailOpen;
    renderTrail();
  });

  trailClearBtn.addEventListener("click", () => {
    undoStack.length = 0;
    redoStack.length = 0;
    trailOpen = false;
    dismissed = false;
    renderUI();
  });

  dismissBtn.addEventListener("click", () => {
    dismissed = true;
    trailOpen = false;
    renderUI();
  });

  topBtn.addEventListener("click", () => {
    if (window.scrollY > MIN_JUMP_DELTA) {
      pushSnapshot({
        originEl: null,
        section: resolveSectionLabel(null),
        trigger: "回顶前阅读位置",
        targetLabel: "页面顶部",
        targetY: 0,
        force: true
      });
    }
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  });

  // Close history trail when clicking outside
  document.addEventListener("click", event => {
    if (trailOpen && !dock.contains(event.target)) {
      trailOpen = false;
      renderTrail();
    }
  });

  // Capture ALL static & dynamically rendered in-page anchor clicks BEFORE browser scrolls
  document.addEventListener(
    "click",
    event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
        return;
      }
      const link = event.target.closest('a[href^="#"]');
      if (!link || dock.contains(link)) return;
      const href = link.getAttribute("href");
      if (!href || href === "#") return;

      const id = decodeURIComponent(href.slice(1));
      const isRecord = /^record-(L[1-4]-[1-3])$/.test(id);
      const targetEl = document.getElementById(id) || (isRecord ? document.getElementById("sec-evidence") : null);
      if (!targetEl) return;

      const targetY = getTargetScrollTop(targetEl);
      const isTopNav = Boolean(link.closest("#chapter-nav"));
      lastClickPushTs = Date.now();

      pushSnapshot({
        originEl: isTopNav ? null : link,
        section: resolveSectionLabel(isTopNav ? null : link),
        trigger: isTopNav ? `切换章节 → ${cleanLabel(link.textContent, 14)}` : resolveTriggerLabel(link),
        targetLabel: cleanLabel(link.textContent, 16),
        targetY,
        force: isRecord || Boolean(targetEl.closest(".ev-pane"))
      });
    },
    true
  );

  // Public helper for programmatic scrollIntoView jumps (e.g. bottlenecks lab, panorama)
  window.ecbRecordJump = function (label, sourceEl, targetEl) {
    if (Date.now() - lastClickPushTs < 260) return;
    pushSnapshot({
      originEl: sourceEl || null,
      section: resolveSectionLabel(sourceEl || null),
      trigger: label ? cleanLabel(label, 18) : resolveTriggerLabel(sourceEl),
      targetY: targetEl ? getTargetScrollTop(targetEl) : null,
      force: true
    });
  };

  // Wrap window.focusMasterAlgoRow so programmatic jumps from Panorama/tables are tracked too
  if (typeof window.focusMasterAlgoRow === "function" && !window.focusMasterAlgoRow.__ecbWrapped) {
    const origFocus = window.focusMasterAlgoRow;
    const wrappedFocus = function (algoId) {
      if (!isNavigating && Date.now() - lastClickPushTs >= 260) {
        pushSnapshot({
          originEl: document.activeElement && document.activeElement !== document.body ? document.activeElement : null,
          section: resolveSectionLabel(document.activeElement),
          trigger: `查看 ${algoId} 数据台账`,
          targetLabel: "数据台账",
          targetY: getTargetScrollTop(document.getElementById("sec-evidence")),
          force: true
        });
      }
      return origFocus.apply(this, arguments);
    };
    wrappedFocus.__ecbWrapped = true;
    window.focusMasterAlgoRow = wrappedFocus;
  }

  // Keyboard shortcuts: Alt+Left / Alt+[ to go back, Alt+Right / Alt+] to go forward
  document.addEventListener("keydown", event => {
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;

    if (event.key === "Escape" && trailOpen) {
      trailOpen = false;
      renderTrail();
      return;
    }
    if (event.altKey && (event.key === "ArrowLeft" || event.key === "[") && undoStack.length) {
      event.preventDefault();
      jumpBack(1);
    } else if (event.altKey && (event.key === "ArrowRight" || event.key === "]") && redoStack.length) {
      event.preventDefault();
      jumpForward();
    }
  });

  // Update back-to-top visibility & dynamic ↑/↓ arrow on scroll
  let scrollRaf = 0;
  function onScroll() {
    scrollRaf = 0;
    topBtn.classList.toggle("is-visible", window.scrollY > 520);
    updateDirectionArrow();
  }
  window.addEventListener(
    "scroll",
    () => {
      if (!scrollRaf) scrollRaf = window.requestAnimationFrame(onScroll);
    },
    { passive: true }
  );

  onScroll();
  renderUI();
})();
