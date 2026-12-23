(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const root = $("sec-bottlenecks");
  if (!root) return;

  const esc = s => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const f = (v, n = 2) => Number(v).toLocaleString("en-US", { minimumFractionDigits: n, maximumFractionDigits: n });
  const fi = v => Math.round(Number(v)).toLocaleString("en-US");
  const bar = (v, max, cls) => {
    const pct = max > 0 ? Math.max(1.5, Math.min(100, (v / max) * 100)) : 0;
    return `<div class="ov-track ov-${cls}"><i style="width:${pct.toFixed(2)}%"></i></div>`;
  };
  const statusPill = st => {
    const map = { "实测归因": "bn-st-measured", "干预对照": "bn-st-intervene", "反例警示": "bn-st-counter", "受限未测": "bn-st-limit" };
    return `<span class="bn-pill ${map[st] || "bn-st-limit"}">${esc(st)}</span>`;
  };
  const BLAME_LABEL = {
    hardware: "芯片硬件",
    software: "软件栈",
    mixed: "软硬叠加",
    blocked_hw: "硬件受限",
    blocked_sw: "软件缺位",
    ok: "达标",
  };
  const blamePill = (blame, customLabel) =>
    `<span class="bn-pill bn-blame-${blame}">${esc(customLabel || BLAME_LABEL[blame] || blame)}</span>`;

  const shortKernel = name => (name.length <= 34 ? name : name.slice(0, 22) + "…" + name.slice(-9));
  const CHIPS = [
    ["a100", "A100 / EPYC"],
    ["agx", "AGX Orin"],
    ["nx", "Orin NX"],
    ["k3", "SpacemiT K3"],
  ];
  const LAYER_HEADERS = {
    1: "L1 · 三维视觉感知（3 项）",
    2: "L2 · 具身决策与 VLA（3 项）",
    3: "L3 · 逆运动学与安全滤波（3 项）",
    4: "L4 · 人形全身控制（3 项）",
  };
  const DIMS = [
    ["compute", "算力"],
    ["bandwidth", "带宽"],
    ["cache", "缓存与拓扑"],
    ["operator", "算子与运行时"],
  ];

  let switchLabTab = null;

  function labTargetForDim(dim) {
    if (/算子|编译|运行时|生态/.test(dim)) return ["operator", "看软件栈对照 ↓"];
    if (/缓存|容量|拓扑|NUMA/.test(dim)) return ["cache", "看缓存与拓扑图 ↓"];
    if (/系统 I\/O/.test(dim)) return ["traces", "看阶段与内核图 ↓"];
    return ["roofline", "看三 GPU Roofline ↓"];
  }

  /* ================= PART 1: CHIP-FIRST WEAKNESS DIAGNOSTIC ================= */
  function renderChipDiagnostic(data) {
    const box = $("bn-chip-diag");
    let activeChip = "agx";

    function blameCount(profile) {
      let hw = 0, sw = 0, mx = 0;
      for (const w of profile.weaknesses) {
        if (w.blame === "hardware") hw++;
        else if (w.blame === "software") sw++;
        else mx++;
      }
      return { hw, sw, mx };
    }

    function renderAlgoChip(text) {
      const m = /^(L[1-4]-[1-3])\s+(.+)$/.exec(text);
      if (!m) return `<span class="bn-algo-chip">${esc(text)}</span>`;
      return `<span class="bn-algo-chip"><i>${esc(m[1])}</i>${esc(m[2])}</span>`;
    }

    function draw() {
      const selector = data.chip_profiles.map(p => {
        const c = blameCount(p);
        return `<button class="bn-chip-btn ov-${p.key}" data-chip="${p.key}" aria-pressed="${p.key === activeChip}">
          <strong><i class="ov-dot"></i>${esc(p.short)}</strong>
          <small>${esc(p.role)}</small>
          <div class="bn-chip-counts">
            ${c.hw ? `<span style="color:var(--k3)">硬件 ${c.hw}</span>` : ""}
            ${c.sw ? `<span style="color:var(--nx)">软件 ${c.sw}</span>` : ""}
            ${c.mx ? `<span style="color:var(--warn)">叠加 ${c.mx}</span>` : ""}
          </div>
        </button>`;
      }).join("");

      const p = data.chip_profiles.find(x => x.key === activeChip) || data.chip_profiles[0];
      const sortedWeak = [...p.weaknesses].sort((a, b) => a.layer - b.layer);

      const layerStrip = p.layer_strip.map(ls => `
        <div class="bn-layer-cell">
          <div class="bn-layer-top"><b>${esc(ls.label)}</b>${blamePill(ls.blame)}</div>
          <p>${esc(ls.verdict)}</p>
        </div>`).join("");

      const cards = sortedWeak.map(w => {
        const [tabKey, jumpLabel] = labTargetForDim(w.dim);
        return `<article class="bn-weak-card bn-wc-${w.blame}">
          <div class="bn-weak-tags">
            ${blamePill(w.blame, w.blame_label)}
            <span class="bn-pill bn-dim-pill">${esc(w.dim)}</span>
            ${w.algos.map(renderAlgoChip).join("")}
          </div>
          <div class="bn-weak-symptom">${esc(w.symptom)}</div>
          <div class="bn-weak-body"><b>为什么：</b>${esc(w.why)}</div>
          <div class="bn-weak-foot">
            <span><b>建议 / 边界：</b>${esc(w.fix)}</span>
            <button type="button" class="bn-jump" data-lab-jump="${tabKey}">${jumpLabel}</button>
          </div>
        </article>`;
      }).join("");

      box.innerHTML = `
        <div class="bn-chip-bar" role="group" aria-label="选择要诊断的芯片平台" id="bn-chip-tabs">${selector}</div>
        <div class="ov-board bn-chip-panel ov-${p.key}">
          <div class="bn-chip-head">
            <div>
              <div class="ov-kicker"><i class="ov-dot"></i>${esc(p.name)} <span>/</span> 四层表现与缺点定性</div>
              <h3>${esc(p.short)}：哪些是芯片硬伤，哪些是软件栈背锅？</h3>
              <p>${esc(p.summary)}</p>
            </div>
          </div>
          <div class="bn-layer-strip" aria-label="该芯片在 L1 到 L4 四层的总体诊断">${layerStrip}</div>
          <div class="bn-weak-grid">${cards}</div>
        </div>`;

      $("bn-chip-tabs").addEventListener("click", ev => {
        const btn = ev.target.closest("[data-chip]");
        if (!btn) return;
        activeChip = btn.dataset.chip;
        draw();
      });
      box.querySelectorAll("[data-lab-jump]").forEach(btn => {
        btn.addEventListener("click", () => {
          if (switchLabTab) switchLabTab(btn.dataset.labJump, true);
        });
      });
    }
    draw();
  }

  /* ================= PART 2: 12x4 LAYERED CHIP-ALGO MATRIX ================= */
  function renderMatrix(data) {
    const box = $("bn-matrix");
    const dimMap = Object.fromEntries(data.matrix.map(r => [r.id, r]));
    let layerFilter = 0;
    let blameFilter = "all";
    let openId = "L3-2";

    function matchBlame(cellBlame) {
      if (blameFilter === "all") return true;
      if (blameFilter === "hardware") return cellBlame === "hardware" || cellBlame === "blocked_hw";
      if (blameFilter === "software") return cellBlame === "software" || cellBlame === "blocked_sw";
      return cellBlame === blameFilter;
    }

    function draw() {
      const rows = data.chip_algo_grid.filter(r => !layerFilter || r.layer === layerFilter);
      let html = "";
      let prevLayer = 0;

      for (const r of rows) {
        if (r.layer !== prevLayer) {
          prevLayer = r.layer;
          html += `<tr class="bn-layer-divider"><td colspan="5">${esc(LAYER_HEADERS[r.layer])}</td></tr>`;
        }
        const isOpen = openId === r.id;
        const cells = CHIPS.map(([ck, clbl]) => {
          const c = r.cells[ck];
          const hit = matchBlame(c.blame);
          const dimCls = blameFilter === "all" ? "" : (hit ? " bn-cell-hi" : " bn-cell-dim");
          return `<td data-chip="${esc(clbl)}" class="ov-${ck}${dimCls}">
            <div class="bn-cell-badges">${blamePill(c.blame)}<span class="bn-pill bn-dim-pill">${esc(c.dim)}</span></div>
            <span class="bn-cell-txt">${esc(c.short)}</span>
          </td>`;
        }).join("");

        let detail = "";
        if (isOpen) {
          const d4 = dimMap[r.id];
          const chipCols = CHIPS.map(([ck, clbl]) => {
            const c = r.cells[ck];
            return `<div class="bn-detail-col ov-${ck}">
              <h4><span><i class="ov-dot"></i>${esc(clbl)}</span>${blamePill(c.blame)}</h4>
              <b>${esc(c.dim)} · ${esc(c.short)}</b>
              <div>${esc(c.detail)}</div>
            </div>`;
          }).join("");
          const dimCols = d4 ? DIMS.map(([dk, dlbl]) => {
            const d = d4.dims[dk];
            return `<div class="bn-detail-col">
              <h4><span>${dlbl}</span>${statusPill(d.status)}</h4>
              <b>${esc(d.headline)}</b>
              <div>${esc(d.detail)}</div>
            </div>`;
          }).join("") : "";
          detail = `<tr class="bn-mextra"><td colspan="5"><div class="bn-detail-box">
            <div class="bn-detail-sec-lbl">${esc(r.id)} ${esc(r.name)}（${esc(r.layer_label)}）· 四芯片归因细拆</div>
            <div class="bn-detail-grid">${chipCols}</div>
            ${dimCols ? `<div class="bn-detail-sec-lbl">同一算法的四维证据（算力 / 带宽 / 缓存 / 算子）</div><div class="bn-detail-grid">${dimCols}</div>` : ""}
            ${d4 ? `<div class="bn-limit-bar"><strong>测量边界与反例</strong>${esc(d4.limits)}</div>` : ""}
          </div></td></tr>`;
        }

        html += `<tr data-bn-row="${r.id}" class="bn-mrow${isOpen ? " bn-open" : ""}">
          <th scope="row"><button class="bn-mbtn" aria-expanded="${isOpen}">
            <span class="ov-id">${r.id}</span>
            <span>${esc(r.name)}<small>${esc(r.layer_label)}</small></span>
            <span class="bn-plus" aria-hidden="true">${isOpen ? "−" : "+"}</span>
          </button></th>${cells}</tr>${detail}`;
      }
      $("bn-matrix-body").innerHTML = html;
    }

    box.innerHTML = `
      <div class="ov-tools">
        <div class="ov-tabs" role="group" aria-label="按算法层筛选" id="bn-layer-tabs">
          <button data-layer="0" aria-pressed="true">全部 (12)</button>
          <button data-layer="1" aria-pressed="false">L1 感知</button>
          <button data-layer="2" aria-pressed="false">L2 决策</button>
          <button data-layer="3" aria-pressed="false">L3 逆解</button>
          <button data-layer="4" aria-pressed="false">L4 控制</button>
        </div>
        <div class="ov-tabs ov-metrics" role="group" aria-label="按硬件或软件归属筛选" id="bn-blame-tabs">
          <button data-blame="all" aria-pressed="true">全部归属</button>
          <button data-blame="hardware" aria-pressed="false">只看芯片硬件</button>
          <button data-blame="software" aria-pressed="false">只看软件栈</button>
          <button data-blame="mixed" aria-pressed="false">只看软硬叠加</button>
        </div>
      </div>
      <div class="ov-guide">
        <span>按 L1–L4 明确分层，每格标出「硬件/软件归属」与「瓶颈维度」</span>
        <span>点击任意行展开四芯片 + 四维完整证据与测量边界</span>
      </div>
      <div class="bn-matrix-wrap">
        <table class="bn-matrix" aria-label="12 项分层算法在四块芯片上的缺点与软硬归属速查矩阵">
          <thead><tr>
            <th scope="col">层级与算法</th>
            ${CHIPS.map(([ck, clbl]) => `<th scope="col" class="ov-${ck}"><i class="ov-dot"></i>${esc(clbl)}</th>`).join("")}
          </tr></thead>
          <tbody id="bn-matrix-body"></tbody>
        </table>
      </div>
      <div class="ov-foot">归属图例：${blamePill("hardware")} / ${blamePill("blocked_hw")} 物理算力、带宽、缓存或容量硬墙　${blamePill("software")} / ${blamePill("blocked_sw")} 框架、编译器或生态原因　${blamePill("mixed")} 硬件特性与软件调度共同造成　${blamePill("ok")} 实测达标。</div>`;

    $("bn-layer-tabs").addEventListener("click", ev => {
      const btn = ev.target.closest("button");
      if (!btn) return;
      [...ev.currentTarget.children].forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
      layerFilter = Number(btn.dataset.layer);
      draw();
    });
    $("bn-blame-tabs").addEventListener("click", ev => {
      const btn = ev.target.closest("button");
      if (!btn) return;
      [...ev.currentTarget.children].forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
      blameFilter = btn.dataset.blame;
      draw();
    });
    $("bn-matrix-body").addEventListener("click", ev => {
      const row = ev.target.closest("[data-bn-row]");
      if (!row) return;
      const id = row.dataset.bnRow;
      openId = openId === id ? "" : id;
      draw();
      const focusBtn = $("bn-matrix-body").querySelector(`[data-bn-row="${id}"] button`);
      if (focusBtn) focusBtn.focus({ preventScroll: true });
    });
    draw();
  }

  /* ================= PART 3: 4-TAB INTERACTIVE EVIDENCE LAB ================= */
  function renderRoofline(box, data) {
    const rf = data.gpu_roofline;
    let calMode = "paired_copy";

    function roofSvg(mode) {
      const W = 500, H = 262;
      const x = ai => 56 + (Math.log2(ai) + 1) * 43;
      const y = gf => 214 - 58 * Math.log10(gf / 20);
      let out = "";
      for (const g of [50, 200, 1000, 5000, 20000]) {
        const yy = y(g);
        out += `<path d="M56 ${yy.toFixed(1)} H454" stroke="var(--hairline)" stroke-dasharray="3 4"/>`;
        out += `<text x="48" y="${(yy + 4).toFixed(1)}" text-anchor="end">${g >= 1000 ? (g / 1000) + "k" : g}</text>`;
      }
      for (const a of [0.5, 2, 8, 32, 128]) {
        const xx = x(a);
        out += `<path d="M${xx.toFixed(1)} 22 V214" stroke="var(--hairline)" opacity=".45"/>`;
        out += `<text x="${xx.toFixed(1)}" y="230" text-anchor="middle">${a}</text>`;
      }
      for (const [key, shortLbl] of [["a100", "A100"], ["agx", "AGX"], ["nx", "NX"]]) {
        const dev = rf.devices[key];
        const bw = mode === "paired_copy" ? dev.calibration.paired_copy_GBs : dev.calibration.sweep_copy_GBs;
        const gf = dev.calibration.mm4096_gflops;
        const rx = Math.min(454, x(gf / bw));
        const col = `var(--${key})`;
        const pts = dev.batches.map(p => `${x(p.ai).toFixed(1)},${y(p.gflops).toFixed(1)}`).join(" ");
        out += `<g stroke="${col}" fill="none">`;
        out += `<path d="M56 ${y(0.5 * bw).toFixed(1)} L${rx.toFixed(1)} ${y(gf).toFixed(1)} H454" stroke-width="1.6" stroke-dasharray="5 4" opacity=".78"/>`;
        out += `<polyline points="${pts}" stroke-width="2.1"/>`;
        for (const p of dev.batches) {
          out += `<circle cx="${x(p.ai).toFixed(1)}" cy="${y(p.gflops).toFixed(1)}" r="3.2" fill="${col}" stroke="var(--paper)" stroke-width="1"><title>${shortLbl} 连扫 B=${p.b} · AI=${p.ai} · ${fi(p.gflops)} GFLOP/s (${p.us} μs)</title></circle>`;
        }
        const p128 = dev.paired.find(p => p.b === 128);
        if (p128) {
          const px = x(p128.ai), py = y(p128.gflops);
          out += `<rect x="${(px - 4.2).toFixed(1)}" y="${(py - 4.2).toFixed(1)}" width="8.4" height="8.4" transform="rotate(45 ${px.toFixed(1)} ${py.toFixed(1)})" fill="var(--paper)" stroke="${col}" stroke-width="2"><title>${shortLbl} 短块交错 B=128 · ${fi(p128.gflops)} GFLOP/s (${p128.us} μs)</title></rect>`;
        }
        out += `</g>`;
      }
      const agxSw128 = rf.devices.agx.batches.find(p => p.b === 128);
      const agxPr128 = rf.devices.agx.paired.find(p => p.b === 128);
      const ax = x(agxSw128.ai);
      const ayMid = (y(agxPr128.gflops) + y(agxSw128.gflops)) / 2 + 4;
      out += `<path d="M${ax.toFixed(1)} ${(y(agxPr128.gflops) + 6).toFixed(1)} V${(y(agxSw128.gflops) - 5).toFixed(1)}" stroke="var(--k3)" stroke-width="1.6" stroke-dasharray="2 2"/>`;
      out += `<text x="${(ax - 9).toFixed(1)}" y="${ayMid.toFixed(1)}" text-anchor="end" fill="var(--k3)" font-weight="650" font-size="11" style="paint-order:stroke;stroke:var(--paper);stroke-width:3.5px;stroke-linejoin:round;">AGX B=128 差 ${rf.agx_b128_ratio}×</text>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="A100、AGX Orin 与 Orin NX 三款 GPU 的 SONIC 4096×4096 FP32 经验 Roofline 双对数图">
        <text x="10" y="14" font-size="11">GFLOP/s</text>${out}
        <text x="255" y="252" text-anchor="middle" font-size="11.5">算术强度 AI · FLOP / 最小逻辑字节（双对数轴）</text></svg>`;
    }

    function draw() {
      const tAgx = rf.transfer.a100_to_agx[calMode];
      const tNx = rf.transfer.a100_to_nx[calMode];
      const agxAbove = calMode === "paired_copy" ? rf.devices.agx.above_count.paired_copy_layers : rf.devices.agx.above_count.sweep_copy_layers;
      const modeName = calMode === "paired_copy" ? "短块交错拷贝" : "连续扫描拷贝";

      const devRows = ["a100", "agx", "nx"].map(k => {
        const d = rf.devices[k];
        const bw = calMode === "paired_copy" ? d.calibration.paired_copy_GBs : d.calibration.sweep_copy_GBs;
        const ridge = calMode === "paired_copy" ? d.calibration.ridge_paired : d.calibration.ridge_sweep;
        return `<tr>
          <td><span class="ov-${k}"><i class="ov-dot"></i></span><b>${esc(d.label)}</b></td>
          <td>${f(bw, 1)} GB/s</td>
          <td>${f(d.calibration.mm4096_gflops / 1000, 2)} TF/s</td>
          <td>${f(ridge, 1)}</td>
          <td>${f(d.trace_summary.l1_us, 1)} μs (${d.trace_summary.l1_share_pct}%)</td>
        </tr>`;
      }).join("");

      const layerRows = rf.devices.a100.layers.map((l, idx) => {
        const g = rf.devices.agx.layers[idx];
        const n = rf.devices.nx.layers[idx];
        return `<tr>
          <td class="mono">L${l.layer} · ${l.shape}</td>
          <td>${f(l.us, 1)}</td><td>${f(g.us, 1)}</td>
          <td>${f(n.us, 1)} (${n.kernels}k)</td>
          <td>${f(calMode === "paired_copy" ? g.ratio_paired : g.ratio_sweep, 2)}×</td>
        </tr>`;
      }).join("");

      box.innerHTML = `<div class="ov-grid">
        <article class="ov-card">
          <div class="bn-card-head">
            <div>
              <div class="ov-kicker">L4 控制 · SONIC 4096² FP32 <span>/</span> 三 GPU 经验 Roofline</div>
              <h3>校准方式一换，AGX 越线层数从 0/9 变 7/9</h3>
            </div>
            <div class="ov-tabs" role="group" aria-label="切换带宽参考校准基准" id="bn-roof-mode">
              <button data-mode="paired_copy" aria-pressed="${calMode === "paired_copy"}">短块交错拷贝</button>
              <button data-mode="sweep_copy" aria-pressed="${calMode === "sweep_copy"}">连续扫描拷贝</button>
            </div>
          </div>
          <p>实线为 5×32 连续批量扫描（B=1..512），空心菱形为 16×16 短块交错 B=128，虚线为当前所选 <b>${modeName}</b> 参考线与 4096 方阵算力参考线。</p>
          <div class="ov-chart">
            ${roofSvg(calMode)}
            <div class="bn-legend">
              <span><i class="bn-sw" style="background:var(--a100)"></i>A100 80GB</span>
              <span><i class="bn-sw" style="background:var(--agx)"></i>AGX Orin 64GB</span>
              <span><i class="bn-sw" style="background:var(--nx)"></i>Orin NX 16GB</span>
              <span>◇ 短块交错 B=128</span>
            </div>
          </div>
          <div class="bn-kpi-row">
            <div class="bn-kpi"><span>AGX 逐层越过当前参考线</span><b>${agxAbove} / 9 层</b><small>短块 0/9 vs 连扫 7/9</small></div>
            <div class="bn-kpi"><span>A100→AGX 9 层 MedAPE</span><b>${f(tAgx.mdape_pct, 2)}%</b><small>末层 512×29 仍错 ${f(tAgx.l8_ape_pct, 0)}%</small></div>
            <div class="bn-kpi"><span>A100→NX 9 层 MedAPE</span><b>${f(tNx.mdape_pct, 2)}%</b><small>NX 短块/连扫几乎一致</small></div>
          </div>
          <p class="ov-note">FP32、TF32 关闭。按最小逻辑读写字节计算；非物理 DRAM 字节计数器（Orin NX 上 ncu 因非 root 权限被拒）。</p>
        </article>
        <article class="ov-card">
          <div class="ov-kicker">三 GPU 校准与算子分裂 <span>/</span> 为什么不能只看单次 Roofline</div>
          <h3>同样 64 MiB 权重：NX 拆成 3 个内核，AGX B=128 漂移 2.35×</h3>
          <p>按 <b>${modeName}</b> 校准，A100、AGX、NX 实测如下。NX 在 PyTorch 2.5 下把 L1 拆为 3 个内核（nsys <b>${f(rf.devices.nx.trace_summary.l1_us, 1)} μs</b>），而在 CUDA Graph 独立扫描中仅 <b>${f(rf.devices.nx.batches[0].us, 1)} μs</b>（83.6 GB/s）。</p>
          <div class="ov-chart">
            <table class="ov-data">
              <thead><tr><th>GPU</th><th>拷贝参考</th><th>4096² 算力</th><th>拐点</th><th>L1 追踪耗时 (占比)</th></tr></thead>
              <tbody>${devRows}</tbody>
            </table>
          </div>
          <div class="bn-warn-box">
            <b>校准反例：</b>AGX 连续扫描 128 MiB 拷贝在 1.38–3.92 ms 间漂移（中位 69.3 GB/s），短块交错收窄至 1.385 ms（193.8 GB/s）；同层 B=128 短块达 <b>2.271 TFLOP/s</b>，连扫仅 <b>0.966 TFLOP/s</b>。
          </div>
          <details>
            <summary>展开 SONIC 解码器全部 9 层跨三 GPU 内核实测（μs）</summary>
            <table class="ov-data" style="margin-top:8px;">
              <thead><tr><th>层 · 形状</th><th>A100</th><th>AGX</th><th>NX (核数)</th><th>AGX/参考线</th></tr></thead>
              <tbody>${layerRows}</tbody>
            </table>
          </details>
          <p class="ov-note">算力倍率预测 A100→AGX 的 MedAPE 为 ${f(rf.transfer.a100_to_agx.sweep_mm4096.mdape_pct, 2)}%，A100→NX 为 ${f(rf.transfer.a100_to_nx.sweep_mm4096.mdape_pct, 2)}%。</p>
        </article>
      </div>`;

      $("bn-roof-mode").addEventListener("click", ev => {
        const btn = ev.target.closest("button");
        if (!btn) return;
        calMode = btn.dataset.mode;
        draw();
      });
    }
    draw();
  }

  function renderTraces(box, data) {
    const tr = data.nx_traces;
    const st = data.vision_stages;
    let activeKey = "ffs";

    function draw() {
      const m = tr.models.find(x => x.key === activeKey) || tr.models[0];
      const tot = m.nvtx_ms;
      const pK = (m.kernel_union_ms / tot) * 100;
      const pD2D = (m.d2d_ms / tot) * 100;
      const pOtherMc = Math.max(0, ((m.memcpy_union_ms + m.memset_union_ms - m.d2d_ms) / tot) * 100);
      const pUnc = (m.uncovered_ms / tot) * 100;
      const maxTop = Math.max(...m.top_kernels.map(k => k.ms));

      const tabs = tr.models.map(item =>
        `<button data-key="${item.key}" aria-pressed="${item.key === activeKey}">${esc(item.algo_id)} ${esc(item.key.toUpperCase())}</button>`
      ).join("");

      const topBars = m.top_kernels.map(k => `
        <div class="bn-kbar">
          <span class="bn-kname" title="${esc(k.name)}">${esc(shortKernel(k.name))} <small>(×${fi(k.count)})</small></span>
          ${bar(k.ms, maxTop, "nx")}
          <b>${f(k.ms, 1)} ms (${f(k.pct, 1)}%)</b>
        </div>`).join("");

      const stageBlock = (title, items) => `
        <div style="margin-bottom:12px;">
          <div style="font-size:12px;font-weight:680;color:var(--fg);margin-bottom:6px;">${title}</div>
          ${items.map(it => {
            const p1 = (it.preprocess_ms / it.total_ms) * 100;
            const p2 = (it.forward_ms / it.total_ms) * 100;
            const p3 = (it.post_io_ms / it.total_ms) * 100;
            return `<div class="bn-stage-row">
              <div class="bn-stage-lbl"><span>${esc(it.host)} · ${f(it.total_ms, 0)} ms</span><small>${esc(it.slowest_stage)} · 前向 ${f(it.forward_pct, 1)}%</small></div>
              <div class="bn-stack-bar" title="预处理 ${it.preprocess_ms} ms / GPU前向 ${it.forward_ms} ms / 后处理导出 ${it.post_io_ms} ms">
                <span class="bn-stack-seg bn-stack-pre" style="width:${p1.toFixed(1)}%"></span>
                <span class="bn-stack-seg bn-stack-fwd" style="width:${p2.toFixed(1)}%"></span>
                <span class="bn-stack-seg bn-stack-post" style="width:${p3.toFixed(1)}%"></span>
              </div>
            </div>`;
          }).join("")}
        </div>`;

      box.innerHTML = `<div class="ov-grid">
        <article class="ov-card">
          <div class="bn-card-head">
            <div>
              <div class="ov-kicker">L1/L2 · Orin NX <span>/</span> Nsight Systems (nsys) 独立内核追踪</div>
              <h3>${esc(m.algo_id)} ${esc(m.name)}：${fi(m.kernel_count)} 个内核拆解</h3>
            </div>
            <div class="ov-tabs" role="group" aria-label="切换 Orin NX 追踪模型" id="bn-trace-tabs">${tabs}</div>
          </div>
          <p>${esc(m.config)} · 无追踪中位数 <b>${f(m.clean_median_ms, 1)} ms</b>，追踪窗口 <b>${f(m.nvtx_ms, 1)} ms</b>（追踪膨胀 ${m.trace_overhead_pct >= 0 ? "+" : ""}${f(m.trace_overhead_pct, 1)}%）；末次输出 SHA-256 ${m.output_equal ? "一致" : "不一致"}。</p>
          <div class="bn-stack-bar" role="img" aria-label="GPU 内核、拷贝与未覆盖时间占比">
            <span class="bn-stack-seg bn-stack-k" style="width:${pK.toFixed(2)}%"></span>
            <span class="bn-stack-seg bn-stack-mc" style="width:${pD2D.toFixed(2)}%"></span>
            <span class="bn-stack-seg bn-stack-ms" style="width:${pOtherMc.toFixed(2)}%"></span>
            <span class="bn-stack-seg bn-stack-unc" style="width:${pUnc.toFixed(2)}%"></span>
          </div>
          <div class="bn-legend">
            <span><i class="bn-sw bn-stack-k"></i>GPU 内核 ${f(pK, 1)}% (${f(m.kernel_union_ms, 1)} ms)</span>
            <span><i class="bn-sw bn-stack-mc"></i>D2D 拷贝 ${f(m.d2d_gb, 2)} GB (${fi(m.d2d_count)} 次)</span>
            <span><i class="bn-sw bn-stack-unc"></i>未覆盖 ${f(pUnc, 1)}% (${f(m.uncovered_ms, 1)} ms)</span>
          </div>
          <div class="ov-chart">${topBars}</div>
          ${m.caution ? `<div class="bn-warn-box"><b>测量反例（EASG）：</b>${esc(m.caution)}</div>` : ""}
          <div class="bn-null-box">
            <b>未测与受限声明 (null)：</b>
            ${tr.unavailable.map(u => `<div style="margin-top:4px;">· <b>${esc(u.target)}</b>（${esc(u.status)}）：${esc(u.reason)}</div>`).join("")}
          </div>
        </article>
        <article class="ov-card">
          <div class="ov-kicker">L1/L2 跨平台瓶颈转移 <span>/</span> 为什么不能只看 GPU 算力</div>
          <h3>A100 已被前后处理 I/O 拖慢，边缘 GPU 才回到计算主导</h3>
          <p>在 HiRoom 全部 30 景（400 帧）上，A100 的计算时间已短于主机预处理或后处理导出；换到 AGX 与 Orin NX 后，GPU 前向重新占到 <b>78.6%–93.5%</b>。</p>
          <div class="ov-chart">
            <div class="bn-legend" style="margin-top:0;">
              <span><i class="bn-sw bn-stack-pre"></i>预处理 + H2D</span>
              <span><i class="bn-sw bn-stack-fwd"></i>GPU 同步前向</span>
              <span><i class="bn-sw bn-stack-post"></i>后处理 + D2H + 导出</span>
            </div>
            ${stageBlock("L1-2 · VGGT-1B（30 景均值）", st.vggt)}
            ${stageBlock("L1-3 · Depth Anything 3（30 景均值）", st.da3)}
            <div style="font-size:12px;font-weight:680;color:var(--fg);margin:12px 0 6px;">L2 动作生成 · AGX BF16 阶段占比（10 步去噪主导）</div>
            <table class="ov-data">
              <thead><tr><th>模型</th><th>视觉</th><th>预填充</th><th>10 步去噪</th><th>去噪占比</th></tr></thead>
              <tbody>${st.vla_agx.map(v => `<tr>
                <td><b>${esc(v.name)}</b></td>
                <td>${f(v.vision_ms, 1)} ms</td>
                <td>${f(v.prefill_ms, 1)} ms</td>
                <td>${f(v.denoise_ms, 1)} ms</td>
                <td><b>${f(v.denoise_pct, 1)}%</b>${bar(v.denoise_pct, 100, "agx")}</td>
              </tr>`).join("")}</tbody>
            </table>
          </div>
          <p class="ov-note">A100 合成纯 H2D+D2H 仅 0.4–1.1 ms，说明 A100 前后处理耗时来自 CPU 转换与落盘而非裸 PCIe 带宽。</p>
        </article>
      </div>`;

      $("bn-trace-tabs").addEventListener("click", ev => {
        const btn = ev.target.closest("button");
        if (!btn) return;
        activeKey = btn.dataset.key;
        draw();
      });
    }
    draw();
  }

  function renderCache(box, data) {
    const pc = data.pointer_chase;
    const ws = data.working_set;
    const topo = data.topology_proofs;
    let armMode = "agx_8192";

    function chaseSvg() {
      const W = 500, H = 256;
      const x = kib => 54 + (Math.log2(kib) - 3) * 30.5;
      const y = ns => 210 - 72 * Math.log10(ns / 1.0);
      let g = "";
      for (const lv of [2, 10, 50, 200]) {
        const yy = y(lv);
        g += `<path d="M54 ${yy.toFixed(1)} H454" stroke="var(--hairline)" stroke-dasharray="3 4"/>`;
        g += `<text x="46" y="${(yy + 4).toFixed(1)}" text-anchor="end">${lv} ns</text>`;
      }
      for (const [kb, lb] of [[8, "8K"], [64, "64K"], [512, "512K"], [4096, "4M"], [16384, "16M"], [65536, "64M"]]) {
        const xx = x(kb);
        g += `<path d="M${xx.toFixed(1)} 20 V210" stroke="var(--hairline)" opacity=".45"/>`;
        g += `<text x="${xx.toFixed(1)}" y="226" text-anchor="middle">${lb}</text>`;
      }
      for (const [k, col, name] of [["epyc", "var(--a100)", "EPYC"], ["agx", "var(--agx)", "AGX"], ["nx", "var(--nx)", "NX"]]) {
        const pts = pc[k].points;
        const poly = pts.map(p => `${x(p.kib).toFixed(1)},${y(p.ns).toFixed(1)}`).join(" ");
        g += `<g stroke="${col}" fill="none"><polyline points="${poly}" stroke-width="2.1"/>`;
        for (const p of pts) {
          g += `<circle cx="${x(p.kib).toFixed(1)}" cy="${y(p.ns).toFixed(1)}" r="2.9" fill="${col}" stroke="var(--paper)" stroke-width=".9"><title>${name} · ${p.kib >= 1024 ? (p.kib / 1024) + " MiB" : p.kib + " KiB"} · ${p.ns} ns/load</title></circle>`;
        }
        g += `</g>`;
      }
      const x1m = x(1024), yAgx1m = y(pc.agx.points.find(p => p.kib === 1024).ns);
      g += `<text x="${(x1m + 4).toFixed(1)}" y="${(yAgx1m + 18).toFixed(1)}" fill="var(--k3)" font-size="10.5" font-weight="600">AGX/NX 512K→1M 非单调下探</text>`;
      const x32m = x(32768), yEpyc32m = y(pc.epyc.points.find(p => p.kib === 32768).ns);
      g += `<text x="${(x32m - 4).toFixed(1)}" y="${(yEpyc32m + 18).toFixed(1)}" text-anchor="end" fill="var(--a100)" font-size="10.5" font-weight="600">EPYC 跨 32 MiB L3 拐点</text>`;
      return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="EPYC、AGX Orin 与 Orin NX 的依赖式指针追逐延迟曲线">
        <text x="10" y="14" font-size="11">ns / load</text>${g}
        <text x="255" y="247" text-anchor="middle" font-size="11.5">随机指针追逐工作集大小（对数轴）</text></svg>`;
    }

    function draw() {
      const modes = {
        agx_8192: { host: "agx", kb: "8192", title: "AGX · 16 KiB → 8 MiB", cls: "agx" },
        nx_8192: { host: "nx", kb: "8192", title: "NX · 16 KiB → 8 MiB", cls: "nx" },
        epyc_8192: { host: "epyc", kb: "8192", title: "EPYC · 16 KiB → 8 MiB", cls: "a100" },
        epyc_65536: { host: "epyc", kb: "65536", title: "EPYC · 16 KiB → 64 MiB", cls: "a100" },
      };
      const cfg = modes[armMode];
      const items = ws.workloads.map(w => {
        const h = w.hosts[cfg.host];
        const c = h.contrasts[cfg.kb];
        return { id: w.id, label: w.label, pmu: h.pmu_available, pmuWall: c.pmu_to_wall_wide, ...c };
      });
      const maxDelta = Math.max(...items.map(it => Math.abs(it.delta_us)), 1);

      const wsRows = items.map(it => {
        const refillTxt = it.pmu && it.l2_refill_delta != null ? `L2 回填 +${fi(it.l2_refill_delta)}` : "EPYC PMU=null (-13)";
        const pmuWarn = (it.id === "oscbf" && it.pmuWall != null) ? ` · PMU 覆盖 ${f(it.pmuWall * 100, 1)}%` : "";
        return `<div class="bn-ws-row">
          <div class="bn-ws-lbl">${esc(it.label)}<small>${it.positive_rounds}/${it.rounds} 轮正向${pmuWarn}</small></div>
          ${bar(Math.max(0, it.delta_us), maxDelta, cfg.cls)}
          <div class="bn-ws-val">+${f(it.delta_us, 1)} μs (${it.delta_pct >= 0 ? "+" : ""}${f(it.delta_pct, 1)}%)<small>${refillTxt}</small></div>
        </div>`;
      }).join("");

      const c2Rows = topo.k3_c2.map(r => `<tr>
        <td>${esc(r.fg)} · ${r.per_batch}/批</td>
        <td><b>${fi(r.same_late)} → ${fi(r.other_late)}</b> <small>/${fi(r.batches)}</small></td>
        <td>${f(r.same_ms, 2)} → ${f(r.other_ms, 2)} ms</td>
      </tr>`).join("");

      const n4Rows = topo.epyc_n4.map(r => `<tr>
        <td>${esc(r.mode)}</td><td><b>${fi(r.late_first240)}</b> / 2,880</td><td>${fi(r.prep_pages)} 页</td>
      </tr>`).join("");

      box.innerHTML = `<div class="ov-grid">
        <article class="ov-card">
          <div class="ov-kicker">L3/L4 缓存层级校准 <span>/</span> 指针追逐（8 KiB → 64 MiB）</div>
          <h3>Jetson 在 4–8 MiB 撞墙，EPYC 直到 32 MiB 才陡升</h3>
          <p>EPYC 的 32 MiB L3 让 8 MiB 仍停留在 <b>17.0 ns</b>；而 AGX 与 NX 在 8 MiB 已跃升至 <b>130.3 / 167.4 ns</b>。</p>
          <div class="ov-chart">
            ${chaseSvg()}
            <div class="bn-legend">
              <span><i class="bn-sw" style="background:var(--a100)"></i>EPYC 9554（64M: 84.5 ns）</span>
              <span><i class="bn-sw" style="background:var(--agx)"></i>AGX Orin（64M: 210.6 ns）</span>
              <span><i class="bn-sw" style="background:var(--nx)"></i>Orin NX（64M: 285.3 ns）</span>
            </div>
          </div>
          <div class="bn-warn-box">
            <b>非单调反例：</b>AGX 在 512 KiB 为 <b>14.28 ns</b>，到 1 MiB 反而降至 <b>9.25 ns</b>（NX 15.03→9.73 ns），不能仅凭单曲线硬划缓存容量边界。
          </div>
        </article>
        <article class="ov-card">
          <div class="bn-card-head">
            <div>
              <div class="ov-kicker">L3/L4 缓存驱逐干预 <span>/</span> 768 组配对差与 L2 回填反例</div>
              <h3>${esc(cfg.title)}：G1 慢最多，L2 回填却最少</h3>
            </div>
            <div class="ov-tabs" role="group" aria-label="切换工作集干预主机与范围" id="bn-ws-tabs">
              <button data-arm="agx_8192" aria-pressed="${armMode === "agx_8192"}">AGX 8M</button>
              <button data-arm="nx_8192" aria-pressed="${armMode === "nx_8192"}">NX 8M</button>
              <button data-arm="epyc_8192" aria-pressed="${armMode === "epyc_8192"}">EPYC 8M</button>
              <button data-arm="epyc_65536" aria-pressed="${armMode === "epyc_65536"}">EPYC 64M</button>
            </div>
          </div>
          <div class="ov-chart">${wsRows}</div>
          <div class="bn-warn-box">
            <b>三条反例：</b>① AGX G1 慢 <b>+528.8 μs</b> 但 L2 回填增量仅 <b>7,866</b>，少于 PolicyIK 首步（<b>14,664</b>，仅慢 <b>+170.6 μs</b>）；② 空调用自身也慢 <b>+10.3 / +14.5 μs</b>；③ OSCBF 调用线程 PMU 仅覆 <b>11–17%</b> 墙钟。
          </div>
          <p class="ov-note">${esc(ws.epyc_pmu_status)}</p>
        </article>
      </div>
      <div class="ov-grid" style="margin-top:16px;">
        <article class="ov-card">
          <div class="ov-kicker">L3-2 K3 共享 L2 簇拓扑 <span>/</span> 同簇争用 vs 跨簇隔离</div>
          <h3>把 PolicyIK 移出同簇：迟到从 14,400 骤降至 20–42</h3>
          <p>K3 四线程跨簇 STREAM 提速 <b>+${f(topo.k3_stream.rv64gcv_x100.spread_gain_pct, 1)}%</b>（15.43→19.69 GB/s）；C3 移相 8 ms 有 <b>11,510/11,520</b> 周期精确匹配（p=0.00195）。</p>
          <div class="ov-chart"><table class="ov-data"><thead><tr><th>前景与后台负载</th><th>同簇 → 跨簇迟到批</th><th>平均服务时间</th></tr></thead><tbody>${c2Rows}</tbody></table></div>
          <p class="ov-note">反例（R4）：前景换 SONIC 重载共跑，每批 5 次 IK 在全部 5 种配置下仍 14,400/14,400 迟到。</p>
        </article>
        <article class="ov-card">
          <div class="ov-kicker">L4-1 双路 EPYC AutoNUMA <span>/</span> 跨节点延迟迁页</div>
          <h3>相同 32 次预热：换个时机，迁页差 142 倍、迟到 156 → 0</h3>
          <p>N1 开启自动平衡使迟到从 0 增至 89/4,320；N4 同为 32 次调用，放在 2.4 s 处触发内核迁页后首段迟到归零。</p>
          <div class="ov-chart"><table class="ov-data"><thead><tr><th>EPYC N4 准备策略（12 进程）</th><th>首段迟到 / 2,880</th><th>准备期中位迁页数</th></tr></thead><tbody>${n4Rows}</tbody></table></div>
        </article>
      </div>`;

      $("bn-ws-tabs").addEventListener("click", ev => {
        const btn = ev.target.closest("button");
        if (!btn) return;
        armMode = btn.dataset.arm;
        draw();
      });
    }
    draw();
  }

  function renderOperator(box, data) {
    const bk = data.backend_swap;
    let batch = "1";

    function draw() {
      const hostOrder = [["agx", "agx"], ["nx", "nx"], ["epyc", "a100"]];
      const maxUs = Math.max(...hostOrder.map(([k]) => bk.hosts[k].batches[batch].arms.eager.p50_us));
      const hostBlocks = hostOrder.map(([k, cls]) => {
        const h = bk.hosts[k], b = h.batches[batch];
        const e = b.arms.eager, o0 = b.arms.ort_off, o1 = b.arms.ort_on;
        const pmuLine = h.pmu_available
          ? `ARM PMU (B=${batch})：指令数 ${fi(e.instructions)} → ${fi(o1.instructions)}（省 ${f(e.instructions / o1.instructions, 1)}×），L2 回填 ${fi(e.l2d_cache_refill)} → ${fi(o1.l2d_cache_refill)}，IPC ${f(e.ipc, 2)} → ${f(o1.ipc, 2)}`
          : `EPYC PMU 受限 (null) · torch ${h.torch} vs ORT ${h.ort}`;
        return `<div class="bn-bk-host">
          <div class="bn-bk-top">
            <strong><span class="ov-${cls}"><i class="ov-dot"></i></span>${esc(h.label)}（CPU ${h.cpu}）</strong>
            <span>PyTorch → ORT 快 ${f(b.eager_over_ort_on, 2)}× · 图优化仅省 ${f(b.ort_off_minus_on_us, 2)} μs</span>
          </div>
          <div class="bn-bk-bar"><span>PyTorch eager</span>${bar(e.p50_us, maxUs, "k3")}<b>${f(e.p50_us, 1)} μs</b></div>
          <div class="bn-bk-bar"><span>ORT 关优化</span>${bar(o0.p50_us, maxUs, cls)}<b>${f(o0.p50_us, 1)} μs</b></div>
          <div class="bn-bk-bar"><span>ORT 开优化</span>${bar(o1.p50_us, maxUs, cls)}<b>${f(o1.p50_us, 1)} μs</b></div>
          <div style="font-size:11px;color:var(--quiet);margin-top:3px;">${esc(pmuLine)}</div>
        </div>`;
      }).join("");

      const opRows = data.operator_interventions.map(it => `<tr>
        <td><b>${esc(it.algo)}</b><small>${esc(it.platform)}</small></td>
        <td>${esc(it.intervention)}<small>${esc(it.caveat)}</small></td>
        <td>${esc(it.before)} → <b>${esc(it.after)}</b><small style="color:var(--agx);font-weight:600;">${esc(it.delta)}</small></td>
      </tr>`).join("");

      box.innerHTML = `<div class="ov-grid">
        <article class="ov-card">
          <div class="bn-card-head">
            <div>
              <div class="ov-kicker">L3-2 PolicyIK 同权重换框架 <span>/</span> 单核 24 组平衡区组</div>
              <h3>换掉 PyTorch eager：AGX 提速 12.3× 且反超 NX</h3>
            </div>
            <div class="ov-tabs" role="group" aria-label="切换 PolicyIK 批量" id="bn-bk-batch">
              <button data-b="1" aria-pressed="${batch === "1"}">B = 1</button>
              <button data-b="8" aria-pressed="${batch === "8"}">B = 8</button>
              <button data-b="64" aria-pressed="${batch === "64"}">B = 64</button>
            </div>
          </div>
          <p>同一份 PolicyIK s1 权重（误差 < 10⁻⁵），AGX B=1 从 <b>477.7</b> 降至 <b>38.9 μs</b>，且原先因版本不同显得“AGX 比 NX 慢 2.1×”，换同版 ORT 1.23.0 后反变为 <b>AGX 38.9 vs NX 42.7 μs</b>。</p>
          <div class="ov-chart">${hostBlocks}</div>
          <p class="ov-note">ORT 图优化开关差值仅 0.45–1.23 μs，主要收益来自运行时调度与算子实现替换。</p>
        </article>
        <article class="ov-card">
          <div class="ov-kicker">L1–L4 软件栈干预对照 <span>/</span> 别把编译器和运行时当芯片差距</div>
          <h3>六项已验证的算子、编译器与线程等待干预</h3>
          <div class="ov-chart">
            <table class="ov-data bn-op-table">
              <thead><tr><th>层级与负载</th><th>对照干预与限制</th><th>实测前后变化</th></tr></thead>
              <tbody>${opRows}</tbody>
            </table>
          </div>
          <p class="ov-note">OpenLoong K3 交叉编译另在独立 Eigen 37×37 复现 32.3× 退化且 L1D 缺失率反降（0.39%→0.07%），证伪“缓存问题”。</p>
        </article>
      </div>`;

      $("bn-bk-batch").addEventListener("click", ev => {
        const btn = ev.target.closest("button");
        if (!btn) return;
        batch = btn.dataset.b;
        draw();
      });
    }
    draw();
  }

  function renderEvidenceLab(data) {
    const tabsBox = $("bn-lab-tabs");
    const stageBox = $("bn-lab-stage");
    const LAB_TABS = [
      ["roofline", "A. 算力 × 带宽（三 GPU Roofline）"],
      ["traces", "B. 内核与阶段（Orin NX nsys + 阶段转移）"],
      ["cache", "C. 缓存与拓扑（指针追逐 / L2 / K3 / NUMA）"],
      ["operator", "D. 算子与软件栈（PolicyIK 12.3× / RVV 14.3×）"],
    ];
    let current = "operator";

    function show(key, scrollIntoView) {
      current = key;
      tabsBox.innerHTML = LAB_TABS.map(([k, lbl]) =>
        `<button data-lab="${k}" aria-pressed="${k === current}">${lbl}</button>`
      ).join("");
      if (current === "roofline") renderRoofline(stageBox, data);
      else if (current === "traces") renderTraces(stageBox, data);
      else if (current === "cache") renderCache(stageBox, data);
      else renderOperator(stageBox, data);
      if (scrollIntoView) {
        const anchor = $("bn-lab-head");
        if (typeof window.ecbRecordJump === "function") {
          window.ecbRecordJump("查看证据实验室图表", document.activeElement, anchor);
        }
        if (anchor) anchor.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    switchLabTab = show;
    tabsBox.addEventListener("click", ev => {
      const btn = ev.target.closest("[data-lab]");
      if (!btn) return;
      show(btn.dataset.lab, false);
    });
    show(current, false);
  }

  function renderProvenance(data) {
    const entries = Object.entries(data.source_sha256);
    $("bn-prov").innerHTML = `
      <div class="ov-kicker">可下载复算包与来源哈希 <span>/</span> ${entries.length} 份已审计本地文件</div>
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
        <p style="font-size:13.2px;color:var(--fg-sec);">${esc(data.scope_note)}</p>
        <div class="bn-downloads">
          <a class="ov-download" href="assets/bottlenecks-12algos-20261223.csv" download>下载 12 算法四维总表 CSV ↓</a>
          <a class="ov-download" href="assets/bottlenecks-20261223.json" download>下载完整复算 JSON (${entries.length} SHA-256) ↓</a>
        </div>
      </div>
      <details style="margin-top:10px;">
        <summary>展开 ${entries.length} 份本地输入文件的 SHA-256 核验清单</summary>
        <div class="bn-prov-grid">${entries.map(([path, sha]) =>
          `<div class="bn-prov-item" title="${esc(path)} : ${sha}"><b>${esc(path.split("/").slice(-2).join("/"))}</b> ${sha.slice(0, 16)}…</div>`
        ).join("")}</div>
      </details>`;
  }

  fetch("assets/bottlenecks-20261223.json")
    .then(r => { if (!r.ok) throw Error(r.status); return r.json(); })
    .then(data => {
      renderChipDiagnostic(data);
      renderMatrix(data);
      renderEvidenceLab(data);
      renderProvenance(data);
    })
    .catch(err => {
      console.error("Bottlenecks 4D dataset", err);
      const target = $("bn-chip-diag");
      if (target) {
        target.innerHTML = '<div class="ov-card">四维瓶颈诊断加载失败，请通过 HTTP 访问页面或直接<a href="assets/bottlenecks-20261223.json">查看原始 JSON</a>。</div>';
      }
    });
})();
