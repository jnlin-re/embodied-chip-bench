/* =========================================================================
   EMBODIEDCHIPBENCH · TECHNICAL PANORAMA MAP & 12-MODEL MATRIX (v9)
   3 Hardware Platforms × 4 Tiers × 12 Models (3 per Tier) × 6 Metric Axes
   ========================================================================= */
(function () {
  "use strict";

  const PANO_MODELS = [
    // L1 · 3D Vision & Reconstruction (3)
    {
      id: "L1-1", tier: 1, tierLabel: "L1 三维视觉",
      name: "Fast-FoundationStereo", params: "14.6M · 三维代价体",
      dataset: "ETH3D 双目 (27 对)",
      metrics: ["BP-1/2/3 (%)", "EPE (px)", "P50/P99", "NVML W/J"],
      a100Main: "66.2 ms (13.1 Hz)", a100Sub: "BP-1 1.57% · EPE 0.192px · 17.4J",
      k3Status: "warn", k3Badge: "离线运行", k3Main: "37.9 s (8T CPU)", k3Sub: "EPE 0.1926px (Δ0.0001px) · 3.38G",
      agxBadge: "TRT FP16", agxSub: "预估 ~1.8 GiB · 待机位",
      jumpHref: "#sec-official", jumpLabel: "图 2 ↓", jumpK3: false
    },
    {
      id: "L1-2", tier: 1, tierLabel: "L1 三维视觉",
      name: "VGGT-1B", params: "1.26B · 多视图 ViT",
      dataset: "HiRoom 多视图 (30 景)",
      metrics: ["Pose AUC@3–30°", "TSDF F1", "VRAM", "NVML J/景"],
      a100Main: "728.8 ms (1.20 景/s)", a100Sub: "AUC@30 88.04% · TSDF 55.94% · 10.3G",
      k3Status: "err", k3Badge: "算力超限", k3Main: "未跑通 (>100× 超时)", k3Sub: "4.68G 权重 · 不替换小模型",
      agxBadge: "CUDA FP16", agxSub: "Orin 32G/64G 可装 · ~12G",
      jumpHref: "#sec-official", jumpLabel: "图 3 ↓", jumpK3: false
    },
    {
      id: "L1-3", tier: 1, tierLabel: "L1 三维视觉",
      name: "Depth Anything 3 (DA3-BASE)", params: "135M · 位姿与深度 ViT",
      dataset: "HiRoom 多视图 (30 景)",
      metrics: ["Pose AUC@3–30°", "TSDF F1", "P50/P99", "VmHWM"],
      a100Main: "137.1 ms (6.59 景/s)", a100Sub: "AUC@30 83.25% · TSDF 23.42% · 3.62G",
      k3Status: "warn", k3Badge: "离线运行", k3Main: "819.8 s/景 (44.4s/帧)", k3Sub: "AUC@30 83.28% · VmHWM 8.07G",
      agxBadge: "TRT FP16", agxSub: "预估 ~2.2 GiB · 待机位",
      jumpHref: "#sec-official", jumpLabel: "图 3 ↓", jumpK3: false
    },

    // L2 · VLA Decision & Manipulation (3)
    {
      id: "L2-1", tier: 2, tierLabel: "L2 VLA 策略",
      name: "EASG (Qwen3.5-0.8B)", params: "0.8B · DeltaNet + LoRA",
      dataset: "LIBERO-Spatial (30 回合)",
      metrics: ["闭环成功率 (%)", "语法合法率", "tok/s", "NVML J/步"],
      a100Main: "2,525 ms (40.2 tok/s)", a100Sub: "闭环 24/30 = 80.0% · 1.73G · 214.6J",
      k3Status: "warn", k3Badge: "离线运行", k3Main: "1,027.5 s (0.10 tok/s)", k3Sub: "100 tok 至 EOS 语法合规 · 5.48G",
      agxBadge: "CUDA BF16", agxSub: "预估 ~3.8 GiB · 待机位",
      jumpHref: "#sec-official", jumpLabel: "图 1 ↓", jumpK3: false
    },
    {
      id: "L2-2", tier: 2, tierLabel: "L2 VLA 策略",
      name: "LingBot-VLA 2.0", params: "6.38B · 32-Expert MoE",
      dataset: "RoboTwin 2.0 (150 帧回放)",
      metrics: ["开环轨迹 MAE (°)", "余弦相似度", "BF16 显存", "NVML J/块"],
      a100Main: "462.0 ms BF16 (2.16Hz)", a100Sub: "MAE 0.568° · 14.59G · 52.7J (省2.7×)",
      k3Status: "err", k3Badge: "内存不足 OOM", k3Main: "23.75G > 15.6G RAM", k3Sub: "板载无 swap，触发物理内存上限",
      agxBadge: "BF16 Orin 32G", agxSub: "统一内存 ~26.5G (FP32 需 64G)",
      jumpHref: "#sec-systems", jumpLabel: "图 9 ↓", jumpK3: false
    },
    {
      id: "L2-3", tier: 2, tierLabel: "L2 VLA 策略",
      name: "π₀.₅ (PI05Policy)", params: "3.62B · PaliGemma + Flow",
      dataset: "LIBERO 四套件 (160 回合)",
      metrics: ["闭环成功率 (%)", "n=5 重规划", "P50 块延时", "NVML J/块"],
      a100Main: "172.9 ms (5.78 Hz 块)", a100Sub: "160ep 91.25% · n=5 100% (20/20) · 31.5J",
      k3Status: "err", k3Badge: "内存不足 OOM", k3Main: "16.5G > 15.6G RAM", k3Sub: "超出 K3 15.6 GiB 可用物理内存",
      agxBadge: "CUDA BF16", agxSub: "Orin 32G/64G 可装 · ~12.5G",
      jumpHref: "#sec-official", jumpLabel: "图 1 ↓", jumpK3: false
    },

    // L3 · IK & Safety Control (3)
    {
      id: "L3-1", tier: 3, tierLabel: "L3 逆解与护栏",
      name: "Pinocchio + Pink (daqp)", params: "解析 7-DoF 微分 QP-IK",
      dataset: "OpenArm 4,120 题 (65.9万步)",
      metrics: ["Strict/Coarse (%)", "位置误差 (mm)", "QP 失败数", "1kHz P99"],
      a100Main: "0.104 ms (8,985 Hz)", a100Sub: "Strict 66.92% · 0 失败 · 0.026 mm",
      k3Status: "ok", k3Badge: "实时可用", k3Main: "0.590 ms (1,582 Hz)", k3Sub: "Strict 66.92% (Δ0.13μm) · 0% 超期",
      agxBadge: "CPU daqp", agxSub: "预估 ~0.3 GiB · 待机位",
      jumpHref: "#sec-systems", jumpLabel: "图 8 ↓", jumpK3: false
    },
    {
      id: "L3-2", tier: 3, tierLabel: "L3 逆解与护栏",
      name: "PolicyIK (3 Seeds)", params: "0.082M · 神经逆解 MLP",
      dataset: "4,120 题 × 3 种子 (1.24万回合)",
      metrics: ["中位位置/姿态误差", "前向差值", "闭环 Hz", "P99 抖动"],
      a100Main: "0.118 ms (7,862 Hz)", a100Sub: "17.48±2.72 mm · 2.34° · 纯MLP 20.7kHz",
      k3Status: "ok", k3Badge: "实时可用", k3Main: "0.637 ms (1,447 Hz)", k3Sub: "17.46±2.73 mm (Δ0.02mm) · 0% 超期",
      agxBadge: "CPU FP32", agxSub: "预估 ~0.3 GiB · 待机位",
      jumpHref: "#sec-systems", jumpLabel: "图 8 ↓", jumpK3: false
    },
    {
      id: "L3-3", tier: 3, tierLabel: "L3 逆解与护栏",
      name: "Stanford OSCBF", params: "JAX-XLA · 168 约束 CBF-QP",
      dataset: "PyBullet 2,400 步 + 10k 测速",
      metrics: ["安全违约步数", "min h(x)", "1kHz 断言", "P50/P99"],
      a100Main: "0.272 ms (3,488 Hz)", a100Sub: "0/2,400 违约 (未滤波 2,061) · EE 11.3kHz",
      k3Status: "err", k3Badge: "缺 riscv64 库", k3Main: "缺 jaxlib wheel", k3Sub: "上游未发布 riscv64 XLA 二进制包",
      agxBadge: "JAX aarch64", agxSub: "官方 wheel 支持 · ~0.8 GiB",
      jumpHref: "#sec-official", jumpLabel: "图 4 ↓", jumpK3: false
    },

    // L4 · Humanoid Whole-Body Control (3)
    {
      id: "L4-1", tier: 4, tierLabel: "L4 全身运控",
      name: "NVIDIA GEAR-SONIC v1.1", params: "49.7M · Enc+Dec ONNX",
      dataset: "13 条动捕 + 19 项舞蹈/特技",
      metrics: ["14-Body MPJPE (g/l/pa)", "完赛率 (%)", "50Hz 超时率", "带宽占用"],
      a100Main: "0.823 ms (1,211 Hz)", a100Sub: "13 动捕 MPJPE_pa 22.48mm · 19 项 12/19",
      k3Status: "ok", k3Badge: "83.5 Hz 压线", k3Main: "11.98 ms (8T IME2)", k3Sub: "4T 15.2ms / 闭环 16.9ms · RSS 922.6M",
      agxBadge: "ORT CUDA", agxSub: "预估 ~1.3 GiB · 待机位",
      jumpHref: "#sec-g1-wbc", jumpLabel: "录像 ↓", jumpK3: false
    },
    {
      id: "L4-2", tier: 4, tierLabel: "L4 全身运控", spotlight: true,
      name: "SuperMimic (单卡A100 4h 微调)", params: "8.89M · 世界模型 BPTT ONNX",
      dataset: "19 项舞蹈/特技/CMU + K3 6 项闭环",
      metrics: ["14-Body MPJPE (mm)", "腾空高度 (cm)", "跨芯余弦", "50Hz 超时率"],
      a100Main: "0.189 ms (5,288 Hz)", a100Sub: "18/19 完赛 (66.0mm) · 腾空 101.7cm",
      k3Status: "ok", k3Badge: "476.2 Hz 达标", k3Main: "2.10 ms (8T) · 5.92 ms (1T)", k3Sub: "6/6 通 (70.3 vs 70.6mm) · 腾空 99.9cm · 快SONIC 8.1×",
      agxBadge: "TRT / ORT", agxSub: "33.9 MiB ONNX · 待机位",
      jumpHref: "#sec-k3-supermimic", jumpLabel: "K3 录像 ↓", jumpK3: true
    },
    {
      id: "L4-3", tier: 4, tierLabel: "L4 全身运控",
      name: "OpenLoong MPC + QP-WBC", params: "C++17 FP64 · 37-DoF",
      dataset: "9,800 步测速 + 15.0s 双环行走",
      metrics: ["QP <1ms / MPC <5ms", "15s 里程 (m)", "2×2 编译消融", "perf IPC"],
      a100Main: "0.535 ms WBC / 0.893 ms MPC", a100Sub: "15s 行走 4.8660 m · 纯 QP 0.203 ms",
      k3Status: "ok", k3Badge: "MPC/QP 达标", k3Main: "QP 0.84ms · MPC 3.76ms", k3Sub: "15s 4.8784 m · Eigen 编译提速 32.3×",
      agxBadge: "C++17 arm64", agxSub: "预估 ~0.35 GiB · 待机位",
      jumpHref: "#sec-systems", jumpLabel: "图 10 ↓", jumpK3: false
    }
  ];

  function bindSvgInteractivity(svg) {
    const tipEl = document.getElementById("chart-tooltip");
    const tipTitle = document.getElementById("ct-title");
    const tipBody = document.getElementById("ct-body");

    svg.querySelectorAll(".pano-svg-cell").forEach(cell => {
      const mid = cell.getAttribute("data-mid");
      const mode = cell.getAttribute("data-mode");
      const m = PANO_MODELS.find(x => x.id === mid);
      if (!m) return;

      if (tipEl && tipTitle && tipBody) {
        cell.addEventListener("mouseenter", () => {
          const platName = mode === "a100" ? "A100 + EPYC" : (mode === "k3" ? "SpacemiT K3" : "Jetson AGX");
          tipTitle.textContent = `${m.id} ${m.name} · ${platName}`;
          const mainLine = mode === "a100" ? `${m.a100Main}\n${m.a100Sub}` : (mode === "k3" ? `[${m.k3Badge}] ${m.k3Main}\n${m.k3Sub}` : `[${m.agxBadge}] ${m.agxSub}`);
          tipBody.textContent = `测试集: ${m.dataset}\n${mainLine}\n点击查看原始遥测记录`;
          tipEl.classList.add("show");
        });
        cell.addEventListener("mousemove", e => {
          let x = e.clientX + 14, y = e.clientY + 14;
          if (x + 340 > window.innerWidth) x = e.clientX - 350;
          if (y + 130 > window.innerHeight) y = e.clientY - 130;
          tipEl.style.left = `${x}px`;
          tipEl.style.top = `${y}px`;
        });
        cell.addEventListener("mouseleave", () => tipEl.classList.remove("show"));
      }

      cell.addEventListener("click", () => {
        if (tipEl) tipEl.classList.remove("show");
        if (mid === "L4-2" && mode === "k3") {
          const k3Sec = document.getElementById("sec-k3-supermimic");
          if (k3Sec) {
            k3Sec.scrollIntoView({ behavior: "smooth", block: "start" });
            return;
          }
        }
        if (typeof window.focusMasterAlgoRow === "function") {
          window.focusMasterAlgoRow(mid);
        }
      });
    });
  }

  function renderPanoramaSvg() {
    const svg = document.getElementById("svg-panorama-map");
    if (!svg) return;

    const W = 1120;
    const H = 362;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

    const statusStyle = {
      ok:   { fill: "var(--ok-soft)",   stroke: "var(--ok-bdr)",   text: "var(--ok)" },
      warn: { fill: "var(--warn-soft)", stroke: "var(--warn-bdr)", text: "var(--warn)" },
      err:  { fill: "var(--err-soft)",  stroke: "var(--err-bdr)",  text: "var(--err)" },
      agx:  { fill: "var(--agx-soft)",  stroke: "var(--agx-bdr)",  text: "var(--agx)" }
    };

    const tiers = [
      { t: 1, title: "L1 · 三维视觉与重建", sub: "3 项 · ETH3D / HiRoom", col: "var(--a100)" },
      { t: 2, title: "L2 · VLA 具身决策", sub: "3 项 · LIBERO / RoboTwin", col: "var(--a100)" },
      { t: 3, title: "L3 · 运动学逆解与安全", sub: "3 项 · OpenArm / PyBullet", col: "var(--ok)" },
      { t: 4, title: "L4 · 人形全身运动控制", sub: "3 项 · MuJoCo / 宇树 G1", col: "var(--k3)" }
    ];

    let out = "";

    const colX = { tier: 10, a100: 210, k3: 534, agx: 868 };
    const colW = { tier: 186, a100: 308, k3: 318, agx: 242 };

    // Top Column Headers (Sharp 4px technical blocks)
    out += `<rect x="${colX.tier}" y="6" width="${colW.tier}" height="30" rx="4" fill="var(--surface-tint)" stroke="var(--hairline-strong)" />`;
    out += `<text x="${colX.tier + 12}" y="25" fill="var(--fg)" font-size="11.2" font-weight="700">算法层级 (4 × 3 = 12)</text>`;

    out += `<rect x="${colX.a100}" y="6" width="${colW.a100}" height="30" rx="4" fill="var(--a100-soft)" stroke="var(--a100-bdr)" />`;
    out += `<circle cx="${colX.a100 + 15}" cy="21" r="3.6" fill="var(--a100)" />`;
    out += `<text x="${colX.a100 + 25}" y="25" fill="var(--a100)" font-size="11.2" font-weight="700">A100 80GB + EPYC 9554 (12/12 通过)</text>`;

    out += `<rect x="${colX.k3}" y="6" width="${colW.k3}" height="30" rx="4" fill="var(--k3-soft)" stroke="var(--k3-bdr)" />`;
    out += `<polygon points="${colX.k3 + 15},16.5 ${colX.k3 + 19.5},25 ${colX.k3 + 10.5},25" fill="var(--k3)" />`;
    out += `<text x="${colX.k3 + 26}" y="25" fill="var(--k3)" font-size="11.2" font-weight="700">SpacemiT K3 (5 实时 / 3 离线 / 4 受限)</text>`;

    out += `<rect x="${colX.agx}" y="6" width="${colW.agx}" height="30" rx="4" fill="var(--agx-soft)" stroke="var(--agx-bdr)" stroke-dasharray="4 2" />`;
    out += `<text x="${colX.agx + 12}" y="25" fill="var(--agx)" font-size="11.2" font-weight="700">Jetson AGX Orin/Thor (脚本就绪)</text>`;

    // Real-time boundary box around K3 L3+L4
    out += `<rect x="${colX.k3 - 4}" y="200" width="${colW.k3 + 8}" height="154" rx="5" fill="none" stroke="var(--ok)" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.8" />`;
    out += `<rect x="${colX.k3 + colW.k3 - 130}" y="191" width="126" height="16" rx="3" fill="var(--ok)" />`;
    out += `<text x="${colX.k3 + colW.k3 - 67}" y="202" text-anchor="middle" fill="#ffffff" font-family="var(--mono)" font-size="9.1" font-weight="680">K3 实时控制区 (L3–L4)</text>`;

    const rowY = [48, 124, 206, 282];
    const rowH = 66;

    tiers.forEach((tr, ti) => {
      const y = rowY[ti];
      const ms = PANO_MODELS.filter(m => m.tier === tr.t);

      // Tier Left Label Box
      out += `<rect x="${colX.tier}" y="${y}" width="${colW.tier}" height="${rowH}" rx="4" fill="var(--surface-tint)" stroke="var(--hairline-strong)" />`;
      out += `<rect x="${colX.tier}" y="${y}" width="3.5" height="${rowH}" rx="1" fill="${tr.col}" />`;
      out += `<text x="${colX.tier + 13}" y="${y + 26}" fill="var(--fg)" font-size="11.8" font-weight="700">${tr.title}</text>`;
      out += `<text x="${colX.tier + 13}" y="${y + 45}" fill="var(--fg-muted)" font-family="var(--mono)" font-size="9.9">${tr.sub}</text>`;

      const drawChips = (xStart, boxW, mode) => {
        const cols = 3;
        const gap = 6;
        const pad = 6;
        const cw = (boxW - pad * 2 - gap * (cols - 1)) / cols;
        const ch = rowH - pad * 2;

        out += `<rect x="${xStart}" y="${y}" width="${boxW}" height="${rowH}" rx="4" fill="var(--halo-bg)" stroke="var(--hairline)" />`;

        ms.forEach((m, mi) => {
          const cx = xStart + pad + mi * (cw + gap);
          const cy = y + pad;

          let st, line1, line2;
          const shortTitle = m.name
            .replace("Fast-FoundationStereo", "FFS 14.6M")
            .replace("Depth Anything 3 (DA3-BASE)", "DA3 135M")
            .replace("EASG (Qwen3.5-0.8B)", "EASG 0.8B")
            .replace("LingBot-VLA 2.0", "LingBot 6.4B")
            .replace("π₀.₅ (PI05Policy)", "π₀.₅ 3.6B")
            .replace("Pinocchio + Pink (daqp)", "Pink QP")
            .replace("PolicyIK (3 Seeds)", "PolicyIK")
            .replace("Stanford OSCBF", "OSCBF")
            .replace("NVIDIA GEAR-SONIC v1.1", "SONIC 49.7M")
            .replace("OpenLoong MPC + QP-WBC", "OpenLoong")
            .replace("SuperMimic (单卡A100 4h 微调)", "SuperMimic");

          if (mode === "a100") {
            st = statusStyle.ok;
            line1 = shortTitle;
            line2 = m.id === "L4-3" ? "0.54 / 0.89 ms" : m.a100Main.split(" (")[0];
          } else if (mode === "k3") {
            st = statusStyle[m.k3Status];
            line1 = shortTitle;
            if (m.id === "L4-2") line2 = "2.10ms · 476Hz";
            else if (m.id === "L4-1") line2 = "11.98ms · 83Hz";
            else if (m.id === "L4-3") line2 = "QP 0.84/MPC 3.8";
            else if (m.id === "L3-1") line2 = "0.59ms · 1.6kHz";
            else if (m.id === "L3-2") line2 = "0.64ms · 1.4kHz";
            else if (m.k3Status === "warn") line2 = "离线可跑";
            else line2 = m.k3Badge.replace("内存不足 ", "");
          } else {
            st = statusStyle.agx;
            line1 = shortTitle;
            line2 = m.agxBadge;
          }

          const isHighlight = m.id === "L4-2" && mode === "k3";
          out += `<g class="pano-svg-cell" data-mid="${m.id}" data-mode="${mode}">`;
          out += `<rect x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" rx="3" fill="${st.fill}" stroke="${isHighlight ? "var(--k3)" : st.stroke}" stroke-width="${isHighlight ? "1.5" : "1"}" />`;
          out += `<text x="${(cx + 6).toFixed(1)}" y="${(cy + 20).toFixed(1)}" fill="var(--fg)" font-size="9.8" font-weight="680">${line1}</text>`;
          out += `<text x="${(cx + 6).toFixed(1)}" y="${(cy + 38).toFixed(1)}" fill="${isHighlight ? "var(--k3)" : st.text}" font-family="var(--mono)" font-size="9.0" font-weight="660">${line2}</text>`;
          out += `</g>`;
        });
      };

      drawChips(colX.a100, colW.a100, "a100");
      drawChips(colX.k3, colW.k3, "k3");
      drawChips(colX.agx, colW.agx, "agx");
    });

    svg.innerHTML = out;
    bindSvgInteractivity(svg);
  }

  let activePanoFilter = "all";
  let panoSearchText = "";

  function renderPanoramaTable() {
    const tbody = document.getElementById("pano-matrix-body");
    if (!tbody) return;

    const list = PANO_MODELS.filter(m => {
      if (activePanoFilter === "k3_ok" && m.k3Status !== "ok") return false;
      if (["1", "2", "3", "4"].includes(activePanoFilter) && String(m.tier) !== activePanoFilter) return false;
      if (panoSearchText) {
        const hay = `${m.id} ${m.name} ${m.params} ${m.dataset} ${m.metrics.join(" ")} ${m.a100Main} ${m.k3Main} ${m.k3Badge}`.toLowerCase();
        if (!hay.includes(panoSearchText)) return false;
      }
      return true;
    });

    const countEl = document.getElementById("pano-match-count");
    if (countEl) {
      countEl.textContent = `${list.length} / ${PANO_MODELS.length} 项`;
    }

    tbody.innerHTML = list.map(m => {
      const k3PillCls = m.k3Status === "ok" ? "st-ok" : (m.k3Status === "warn" ? "st-warn" : "st-err");
      const metricLine = m.metrics.join(" · ");
      return `
        <tr class="${m.spotlight ? "is-spotlight" : ""}">
          <td>
            <div style="display:flex;align-items:center;gap:6px;">
              <span class="tier-tag">${m.id}</span>
              <span class="pano-model-name">${m.name}</span>
            </div>
            <div class="pano-model-sub">${m.tierLabel} · ${m.params}</div>
          </td>
          <td>
            <div style="font-weight:620;color:var(--fg);font-size:11.8px;">${m.dataset}</div>
            <div class="pano-metric-inline">${metricLine}</div>
          </td>
          <td>
            <div class="pano-cell-main" style="color:var(--a100)">${m.a100Main}</div>
            <div class="pano-cell-sub">${m.a100Sub}</div>
          </td>
          <td>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span class="status-pill ${k3PillCls}">${m.k3Badge}</span>
              <span class="pano-cell-main">${m.k3Main}</span>
            </div>
            <div class="pano-cell-sub">${m.k3Sub}</div>
          </td>
          <td>
            <span class="status-pill st-agx">${m.agxBadge}</span>
            <div class="pano-cell-sub">${m.agxSub}</div>
          </td>
          <td style="text-align:right;">
            <a class="pano-jump-btn ${m.jumpK3 ? "is-k3" : ""}" href="${m.jumpHref}">${m.jumpLabel}</a>
          </td>
        </tr>
      `;
    }).join("");
  }

  function initPanorama() {
    renderPanoramaSvg();
    renderPanoramaTable();

    document.querySelectorAll("#pano-filter-seg .seg-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#pano-filter-seg .seg-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        activePanoFilter = btn.getAttribute("data-panofilter") || "all";
        renderPanoramaTable();
      });
    });

    const sInput = document.getElementById("pano-search");
    if (sInput) {
      sInput.addEventListener("input", e => {
        panoSearchText = e.target.value.trim().toLowerCase();
        renderPanoramaTable();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPanorama);
  } else {
    initPanorama();
  }
})();
