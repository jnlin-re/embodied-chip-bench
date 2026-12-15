(function initPanorama4Platforms() {
  "use strict";
  const bench = typeof BENCH_DATA !== "undefined" ? BENCH_DATA : window.BENCH_DATA;
  if (!bench || !Array.isArray(bench.algos)) return;
  const PANO_META = {
    "L1-1": { short: "FFS 14.6M", metrics: ["BP-1/2/3 (%)", "EPE (px)", "P50/P99", "W · J/inf"], href: "#sec-official", jmp: "图 2 ↓", k3Jmp: false },
    "L1-2": { short: "VGGT 1.26B", metrics: ["Pose AUC@3–30°", "TSDF F1", "VRAM/VmHWM", "J/景"], href: "#sec-official", jmp: "图 3 ↓", k3Jmp: false },
    "L1-3": { short: "DA3 135M", metrics: ["Pose AUC@3–30°", "TSDF F1", "P50/P99", "W · J/景"], href: "#sec-official", jmp: "图 3 ↓", k3Jmp: false },
    "L2-1": { short: "EASG 0.8B", metrics: ["闭环成功率 (%)", "语法合法率", "tok/s", "J/步"], href: "#sec-official", jmp: "图 1 ↓", k3Jmp: false },
    "L2-2": { short: "LingBot 6.4B", metrics: ["开环 MAE (°)", "16G NvMap墙", "AGX 同步", "J/块"], href: "#sec-systems", jmp: "图 9 ↓", k3Jmp: false },
    "L2-3": { short: "π₀.₅ 3.6B", metrics: ["闭环 91.25%", "n=5 100%", "P50 块延时", "58.2J vs 84J"], href: "#sec-official", jmp: "图 1 ↓", k3Jmp: false },
    "L3-1": { short: "Pink QP", metrics: ["Strict 66.92%", "0 失败", "四芯一致", "1kHz P99"], href: "#sec-systems", jmp: "图 8 ↓", k3Jmp: false },
    "L3-2": { short: "PolicyIK", metrics: ["3 种子中位误差", "闭环 Hz", "mJ/步", "P99 抖动"], href: "#sec-systems", jmp: "图 8 ↓", k3Jmp: false },
    "L3-3": { short: "OSCBF", metrics: ["0/2,400 违约", "JAX aarch64", "min h(x)", "1kHz 断言"], href: "#sec-official", jmp: "图 4 ↓", k3Jmp: false },
    "L4-1": { short: "SONIC 49.7M", metrics: ["MPJPE (g/l/pa)", "NX 233 Hz", "K3 83.5 Hz", "0.10 J/步"], href: "#sec-evidence", jmp: "台账 ↓", k3Jmp: false },
    "L4-2": { short: "G1 RL Gym", metrics: ["100% 存活零摔倒", "A100 0.141ms", "AGX 0.550ms · 12.1W", "NX 0.296ms · K3 0.409ms"], href: "#sec-evidence", jmp: "台账 ↓", k3Jmp: false },
    "L4-3": { short: "OpenLoong", metrics: ["QP <1ms", "MPC <5ms", "15s 里程", "32.3× 消融"], href: "#sec-systems", jmp: "图 10 ↓", k3Jmp: false }
  };

  const compactMs = ms => !isNum(ms) ? "—" : (ms < 1 ? `${ms.toFixed(2)}ms` : (ms < 100 ? `${ms.toFixed(1)}ms` : (ms < 1000 ? `${ms.toFixed(0)}ms` : `${(ms / 1000).toFixed(1)}s`)));

  function chipState(a, mode) {
    if (mode === "a100") {
      return { st: "ok", line2: a.id === "L4-3" ? "0.39 / 0.89ms" : `${compactMs(a.a100Ms)}` };
    }
    if (mode === "agx") {
      if (isNum(a.agxMs)) {
        const ok = a.agxMs <= a.budgetMs * 1.25 || a.tier <= 2;
        return { st: ok ? "ok" : "warn", line2: compactMs(a.agxMs) };
      }
      if (a.agxStatus === "err") return { st: "err", line2: a.agxLabel || "受限" };
      return { st: "agx", line2: "无数据" };
    }
    if (mode === "nx") {
      if (isNum(a.nxMs)) {
        const fast = a.nxMs <= a.budgetMs * 1.1;
        return { st: fast ? "ok" : "warn", line2: `${compactMs(a.nxMs)}` };
      }
      if (a.nxStatus === "err") return { st: "err", line2: "16G OOM" };
      if (isNum(a.nxG1RefMs)) return { st: "ok", line2: "G1 0.30ms" };
      return { st: "agx", line2: "无数据" };
    }
    if (isNum(a.k3Ms)) {
      return { st: a.k3Status === "ok" ? "ok" : "warn", line2: a.k3Status === "ok" ? compactMs(a.k3Ms) : "离线等价" };
    }
    return { st: "err", line2: a.k3Label || "受限" };
  }

  function renderPanoSvg4() {
    const svg = document.getElementById("svg-panorama-map");
    if (!svg) return;
    const W = 1200, H = 418;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

    const statusStyle = {
      ok:   { fill: "url(#pano-grad-ok)",   stroke: "var(--ok-bdr)",   text: "var(--ok)",   glyph: "dot" },
      warn: { fill: "url(#pano-grad-warn)", stroke: "var(--warn-bdr)", text: "var(--warn)", glyph: "ring" },
      err:  { fill: "url(#pano-grad-err)",  stroke: "var(--err-bdr)",  text: "var(--err)",  glyph: "cross" },
      agx:  { fill: "url(#pano-grad-agx)",  stroke: "var(--agx-bdr)",  text: "var(--agx)",  glyph: "diamond" }
    };
    const tiers = [
      { t: 1, title: "L1 · 三维视觉", sub: "ETH3D / HiRoom", col: "var(--a100)" },
      { t: 2, title: "L2 · VLA 决策", sub: "LIBERO / RoboTwin", col: "var(--nx)" },
      { t: 3, title: "L3 · 逆解护栏", sub: "OpenArm / PyBullet", col: "var(--ok)" },
      { t: 4, title: "L4 · 全身运控", sub: "MuJoCo / 宇树 G1", col: "var(--k3)" }
    ];

    const agxOkCnt = bench.algos.filter(a => isNum(a.agxMs)).length;
    const agxHdrBadge = agxOkCnt > 0 ? `${agxOkCnt}/12 已测` : "实测进行中";

    let out = `
      <defs>
        <linearGradient id="pano-grad-ok" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--ok)" stop-opacity="0.15" />
          <stop offset="100%" stop-color="var(--ok)" stop-opacity="0.055" />
        </linearGradient>
        <linearGradient id="pano-grad-warn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--warn)" stop-opacity="0.16" />
          <stop offset="100%" stop-color="var(--warn)" stop-opacity="0.055" />
        </linearGradient>
        <linearGradient id="pano-grad-err" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--err)" stop-opacity="0.14" />
          <stop offset="100%" stop-color="var(--err)" stop-opacity="0.045" />
        </linearGradient>
        <linearGradient id="pano-grad-agx" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--agx)" stop-opacity="0.13" />
          <stop offset="100%" stop-color="var(--agx)" stop-opacity="0.04" />
        </linearGradient>
        <linearGradient id="pano-grad-star" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="var(--k3)" stop-opacity="0.22" />
          <stop offset="100%" stop-color="var(--ok)" stop-opacity="0.10" />
        </linearGradient>
      </defs>
    `;

    const colX = { tier: 10, a100: 176, agx: 432, nx: 688, k3: 944 };
    const colW = { tier: 156, a100: 246, agx: 246, nx: 246, k3: 246 };

    out += `<rect x="${colX.tier}" y="8" width="${colW.tier}" height="34" rx="11" fill="var(--surface-tint)" stroke="var(--hairline-strong)" />`;
    out += `<text x="${colX.tier + 12}" y="29" fill="var(--fg)" font-size="11.2" font-weight="720">4 层 × 3 算法栈</text>`;

    const hdrs = [
      { key: "a100", title: "A100 + EPYC", badge: "12/12 通过", soft: "var(--a100-soft)", bdr: "var(--a100-bdr)", col: "var(--a100)", dash: "" },
      { key: "agx", title: "AGX Orin 64GB", badge: agxHdrBadge, soft: "var(--agx-soft)", bdr: "var(--agx-bdr)", col: "var(--agx)", dash: agxOkCnt > 0 ? "" : ' stroke-dasharray="4 2"' },
      { key: "nx", title: "Orin NX 16GB", badge: "11通·1 OOM", soft: "var(--nx-soft)", bdr: "var(--nx-bdr)", col: "var(--nx)", dash: "" },
      { key: "k3", title: "SpacemiT K3", badge: "5实时·3离·4限", soft: "var(--k3-soft)", bdr: "var(--k3-bdr)", col: "var(--k3)", dash: "" }
    ];
    hdrs.forEach(h => {
      const x = colX[h.key], w = colW[h.key];
      out += `<rect x="${x}" y="8" width="${w}" height="34" rx="11" fill="${h.soft}" stroke="${h.bdr}"${h.dash} />`;
      out += `<text x="${x + 13}" y="29" fill="${h.col}" font-size="11.2" font-weight="720">${h.title}</text>`;
      out += `<rect x="${x + w - 92}" y="15" width="84" height="20" rx="10" fill="var(--surface-solid)" stroke="${h.bdr}" />`;
      out += `<text x="${x + w - 50}" y="28.3" text-anchor="middle" fill="${h.col}" font-family="var(--mono)" font-size="9.0" font-weight="700">${h.badge}</text>`;
    });

    const rowY = [54, 143, 233, 322];
    const rowH = 76;

    const k3Pad = 6, k3Gap = 5;
    const k3ChipW = (colW.k3 - k3Pad * 2 - k3Gap * 2) / 3;
    const stepSplitX = (colX.k3 + k3Pad + 2 * k3ChipW + 1.5 * k3Gap).toFixed(1);
    const hx0 = (colX.k3 - 3).toFixed(1), hx1 = (colX.k3 + colW.k3 + 3).toFixed(1);
    const hy0 = (rowY[2] - 4).toFixed(1), hyMid = (rowY[3] - 5).toFixed(1), hy1 = (rowY[3] + rowH + 4).toFixed(1);
    out += `<path d="M ${hx0} ${hy0} L ${stepSplitX} ${hy0} L ${stepSplitX} ${hyMid} L ${hx1} ${hyMid} L ${hx1} ${hy1} L ${hx0} ${hy1} Z" fill="var(--ok)" fill-opacity="0.035" stroke="var(--ok)" stroke-width="1.5" stroke-dasharray="5 3" stroke-linejoin="round" />`;

    tiers.forEach((tr, ti) => {
      const y = rowY[ti];
      const ms = bench.algos.filter(a => a.tier === tr.t);
      out += `<rect x="${colX.tier}" y="${y}" width="${colW.tier}" height="${rowH}" rx="13" fill="var(--surface-tint)" stroke="var(--hairline-strong)" />`;
      out += `<rect x="${colX.tier + 6}" y="${y + 14}" width="3.5" height="${rowH - 28}" rx="1.8" fill="${tr.col}" />`;
      out += `<text x="${colX.tier + 16}" y="${y + 31}" fill="var(--fg)" font-size="11.5" font-weight="730">${tr.title}</text>`;
      out += `<text x="${colX.tier + 16}" y="${y + 51}" fill="var(--fg-muted)" font-family="var(--mono)" font-size="9.6">${tr.sub}</text>`;

      ["a100", "agx", "nx", "k3"].forEach(mode => {
        const xStart = colX[mode], boxW = colW[mode];
        const pad = 6, gap = 5;
        const cw = (boxW - pad * 2 - gap * 2) / 3;
        const ch = rowH - pad * 2;
        out += `<rect x="${xStart}" y="${y}" width="${boxW}" height="${rowH}" rx="13" fill="var(--halo-bg)" fill-opacity="0.65" stroke="var(--hairline)" />`;

        ms.forEach((a, mi) => {
          const cx = xStart + pad + mi * (cw + gap), cy = y + pad;
          const meta = PANO_META[a.id] || { short: a.shortName };
          const cs = chipState(a, mode);
          const st = statusStyle[cs.st] || statusStyle.agx;
          const isStar = false;
          const fillVal = isStar ? "url(#pano-grad-star)" : st.fill;
          const strokeVal = isStar ? "var(--k3)" : st.stroke;
          const textCol = isStar ? "var(--k3)" : st.text;

          out += `<g class="pano-svg-cell" data-mid="${a.id}" data-mode="${mode}" tabindex="0" role="button" aria-label="${a.id} ${a.shortName} (${mode})">`;
          out += `<rect class="pano-chip-bg" x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" rx="9" fill="${fillVal}" stroke="${strokeVal}" stroke-width="${isStar ? "1.5" : "1"}"${cs.st === "agx" ? ' stroke-dasharray="3 2"' : ""} />`;
          const gx = cx + cw - 8.5, gy = cy + 11;
          if (st.glyph === "dot") out += `<circle cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="2.4" fill="var(--ok)" />`;
          else if (st.glyph === "ring") out += `<circle cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="2.4" fill="none" stroke="var(--warn)" stroke-width="1.3" />`;
          else if (st.glyph === "diamond") out += `<polygon points="${gx.toFixed(1)},${(gy - 2.8).toFixed(1)} ${(gx + 2.8).toFixed(1)},${gy.toFixed(1)} ${gx.toFixed(1)},${(gy + 2.8).toFixed(1)} ${(gx - 2.8).toFixed(1)},${gy.toFixed(1)}" fill="none" stroke="var(--agx)" stroke-width="1.2" />`;
          else {
            out += `<line x1="${(gx - 2.1).toFixed(1)}" y1="${(gy - 2.1).toFixed(1)}" x2="${(gx + 2.1).toFixed(1)}" y2="${(gy + 2.1).toFixed(1)}" stroke="var(--err)" stroke-width="1.3" />`;
            out += `<line x1="${(gx + 2.1).toFixed(1)}" y1="${(gy - 2.1).toFixed(1)}" x2="${(gx - 2.1).toFixed(1)}" y2="${(gy + 2.1).toFixed(1)}" stroke="var(--err)" stroke-width="1.3" />`;
          }
          out += `<text x="${(cx + 6).toFixed(1)}" y="${(cy + 23).toFixed(1)}" fill="var(--fg)" font-size="9.4" font-weight="710">${meta.short}</text>`;
          out += `<text x="${(cx + 6).toFixed(1)}" y="${(cy + 44).toFixed(1)}" fill="${textCol}" font-family="var(--mono)" font-size="8.7" font-weight="670">${cs.line2}</text>`;
          out += `</g>`;
        });
      });
    });

    svg.innerHTML = out;
    const allCells = Array.from(svg.querySelectorAll(".pano-svg-cell"));
    const setPeer = (mid, on) => {
      svg.classList.toggle("has-peer-hover", on);
      allCells.forEach(c => c.classList.toggle("is-peer-active", on && c.getAttribute("data-mid") === mid));
    };
    const platNames = { a100: "NVIDIA A100 + EPYC", agx: "Jetson AGX Orin 64GB", nx: "Jetson Orin NX 16GB", k3: "SpacemiT K3 (RISC-V)" };
    allCells.forEach(cell => {
      const mid = cell.getAttribute("data-mid"), mode = cell.getAttribute("data-mode");
      const a = bench.algos.find(x => x.id === mid);
      if (!a) return;
      const tipDetail = () => {
        if (mode === "a100") return `P50 ${fmtMs(a.a100Ms)} · ${String(a.a100Hz || "").split("\n")[0]}`;
        if (mode === "agx") return isNum(a.agxMs) ? `P50 ${fmtMs(a.agxMs)} (${fmtHz(a.agxNumHz)})` : `无数据 (${a.agxPlan || "—"} · ${a.agxNote || "—"})`;
        if (mode === "nx") return isNum(a.nxMs) ? `P50 ${fmtMs(a.nxMs)} · ${(a.nxHz || "").split("\n")[0]}` : (a.nxStatus === "err" ? `${a.nxLabel} (15.28 GiB 统一内存上限)` : (a.nxHz || "无数据"));
        return isNum(a.k3Ms) ? `P50 ${fmtMs(a.k3Ms)} (${a.k3Label})` : `不可行 (${a.k3Label})`;
      };
      cell.addEventListener("mouseenter", e => {
        setPeer(mid, true);
        tipTitle.textContent = `${a.id} ${a.shortName} · ${platNames[mode]}`;
        tipBody.textContent = `测试集: ${a.dataset}\n${tipDetail()}\n点击展开第 05 节四平台原始遥测台账`;
        tipEl.classList.add("show");
        let x = e.clientX + 14, y = e.clientY + 14;
        if (x + 360 > window.innerWidth) x = e.clientX - 365;
        if (y + 140 > window.innerHeight) y = e.clientY - 140;
        tipEl.style.left = `${x}px`; tipEl.style.top = `${y}px`;
      });
      cell.addEventListener("mousemove", e => {
        let x = e.clientX + 14, y = e.clientY + 14;
        if (x + 360 > window.innerWidth) x = e.clientX - 365;
        if (y + 140 > window.innerHeight) y = e.clientY - 140;
        tipEl.style.left = `${x}px`; tipEl.style.top = `${y}px`;
      });
      cell.addEventListener("mouseleave", () => { setPeer(mid, false); tipEl.classList.remove("show"); });
      cell.addEventListener("click", () => {
        tipEl.classList.remove("show");
        if (typeof window.focusMasterAlgoRow === "function") window.focusMasterAlgoRow(mid);
        else { const el = document.getElementById("sec-evidence"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }
      });
    });
  }

  let panoFilter = "all";
  let panoQuery = "";

  function renderPanoTable4() {
    const tbody = document.getElementById("pano-matrix-body");
    if (!tbody) return;
    const list = bench.algos.filter(a => {
      if (panoFilter === "k3_ok" && a.k3Status !== "ok") return false;
      if (panoFilter === "nx_ok" && !(isNum(a.nxMs) || isNum(a.nxG1RefMs))) return false;
      if (["1", "2", "3", "4"].includes(panoFilter) && String(a.tier) !== panoFilter) return false;
      if (panoQuery) {
        const meta = PANO_META[a.id] || { metrics: [] };
        const hay = `${a.id} ${a.name} ${a.shortName} ${a.arch} ${a.dataset} ${meta.metrics.join(" ")} ${a.a100Hz} ${a.nxHz || ""} ${a.nxLabel || ""} ${a.k3Hz} ${a.k3Label}`.toLowerCase();
        if (!hay.includes(panoQuery)) return false;
      }
      return true;
    });

    const cnt = document.getElementById("pano-match-count");
    if (cnt) cnt.textContent = `${list.length} / ${bench.algos.length} 项`;

    let prevTier = null;
    tbody.innerHTML = list.map(a => {
      const meta = PANO_META[a.id] || { metrics: [], href: "#sec-evidence", jmp: "台账 ↓", k3Jmp: false };
      const tierBreakCls = (prevTier !== null && prevTier !== a.tier) ? " tier-divider" : "";
      prevTier = a.tier;
      const chips = meta.metrics.map(mt => `<span class="pano-metric-chip">${mt}</span>`).join("");

      const agxCol = isNum(a.agxMs)
        ? `<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;"><span class="status-pill st-ok">已测</span><span class="pano-cell-main" style="color:var(--agx)">${fmtMs(a.agxMs)}</span></div><div class="pano-cell-sub">${fmtHz(a.agxNumHz)}${isNum(a.agxPowerW) ? ` · ${a.agxPowerW.toFixed(1)}W` : ""}</div>`
        : `<span class="status-pill st-agx">无数据</span><div class="pano-cell-sub">${a.agxPlan || "—"} · ${a.agxNote || "—"}</div>`;

      let nxCol;
      if (isNum(a.nxMs)) {
        const ok = a.nxMs <= a.budgetMs * 1.1;
        const pCls = ok ? "st-ok" : "st-nx";
        const pTxt = ok ? "实时达标" : "已测通过";
        const sub1 = isNum(a.nxPowerW) ? `${a.nxPowerW.toFixed(1)}W${isNum(a.nxEnergyJ) ? ` · ${a.nxEnergyJ < 0.1 ? (a.nxEnergyJ * 1000).toFixed(1) + "mJ" : a.nxEnergyJ.toFixed(1) + "J"}` : ""}` : "";
        const sub2 = (a.nxAcc || "").split("\n")[0];
        nxCol = `<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;"><span class="status-pill ${pCls}">${pTxt}</span><span class="pano-cell-main" style="color:var(--nx)">${fmtMs(a.nxMs)}</span></div><div class="pano-cell-sub">${sub1}${sub2 ? ` · ${sub2}` : ""}</div>`;
      } else if (a.nxStatus === "err") {
        nxCol = `<span class="status-pill st-err">${a.nxLabel || "OOM (16GB NvMap)"}</span><div class="pano-cell-sub">6.38B 超出 15.28 GiB 统一内存</div>`;
      } else {
        nxCol = `<span class="status-pill st-nx">${a.nxLabel || "无数据"}</span><div class="pano-cell-sub">${String(a.nxHz || "").split("\n")[0]}</div>`;
      }

      const k3Cls = a.k3Status === "ok" ? "st-ok" : (a.k3Status === "warn" ? "st-warn" : "st-err");
      const k3Main = isNum(a.k3Ms) ? fmtMs(a.k3Ms) : "未运行";
      const k3Sub = (a.k3Acc || "").split("\n")[0];

      return `
        <tr class="${meta.spotlight ? "is-spotlight" : ""}${tierBreakCls}">
          <td>
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;">
              <span class="tier-tag tier-t${a.tier}">${a.id}</span>
              <span class="pano-model-name">${a.shortName}</span>
            </div>
            <div class="pano-model-sub">${a.arch}</div>
          </td>
          <td>
            <div style="font-weight:650;color:var(--fg);font-size:11.6px;margin-bottom:3px;">${a.dataset}</div>
            <div class="pano-chip-group">${chips}</div>
          </td>
          <td>
            <div class="pano-cell-main" style="color:var(--a100)">${fmtMs(a.a100Ms)} (${fmtHz(a.a100NumHz)})</div>
            <div class="pano-cell-sub">${(a.a100Acc || "").split("\n")[0]}</div>
          </td>
          <td>${agxCol}</td>
          <td>${nxCol}</td>
          <td>
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              <span class="status-pill ${k3Cls}">${a.k3Label}</span>
              <span class="pano-cell-main">${k3Main}</span>
            </div>
            <div class="pano-cell-sub">${k3Sub}</div>
          </td>
          <td style="text-align:right;">
            <a class="pano-jump-btn ${meta.k3Jmp ? "is-k3" : ""}" href="${meta.href}">${meta.jmp}</a>
          </td>
        </tr>
      `;
    }).join("");
  }

  renderPanoSvg4();
  renderPanoTable4();

  const segWrap = document.getElementById("pano-filter-seg");
  if (segWrap) {
    segWrap.querySelectorAll(".seg-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        segWrap.querySelectorAll(".seg-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        panoFilter = btn.getAttribute("data-panofilter") || "all";
        renderPanoTable4();
      });
    });
  }
  const sIn = document.getElementById("pano-search");
  if (sIn) {
    sIn.addEventListener("input", e => {
      panoQuery = e.target.value.trim().toLowerCase();
      renderPanoTable4();
    });
  }
})();
