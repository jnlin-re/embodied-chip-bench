/* =========================================================================
   EMBODIEDCHIPBENCH · LUXURY LIQUID GLASS PANORAMA & 12-MODEL MATRIX (v10)
   Co-designed synthesis: 1200×416 Optical SVG · Stepped 5-Chip K3 Real-Time Halo
   Cross-Platform Synced Hover · Restored Jewel Metric Chips & Tier Grouping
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
      agxBadge: "TRT FP16", agxSub: "预估 ~1.8 GiB · 待上板实测",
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
      agxBadge: "TRT FP16", agxSub: "预估 ~2.2 GiB · 待上板实测",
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
      agxBadge: "CUDA BF16", agxSub: "预估 ~3.8 GiB · 待上板实测",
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
      agxBadge: "CPU daqp", agxSub: "预估 ~0.3 GiB · 待上板实测",
      jumpHref: "#sec-systems", jumpLabel: "图 8 ↓", jumpK3: false
    },
    {
      id: "L3-2", tier: 3, tierLabel: "L3 逆解与护栏",
      name: "PolicyIK (3 Seeds)", params: "0.082M · 神经逆解 MLP",
      dataset: "4,120 题 × 3 种子 (1.24万回合)",
      metrics: ["中位位置/姿态误差", "前向差值", "闭环 Hz", "P99 抖动"],
      a100Main: "0.118 ms (7,862 Hz)", a100Sub: "17.48±2.72 mm · 2.34° · 纯MLP 20.7kHz",
      k3Status: "ok", k3Badge: "实时可用", k3Main: "0.637 ms (1,447 Hz)", k3Sub: "17.46±2.73 mm (Δ0.02mm) · 0% 超期",
      agxBadge: "CPU FP32", agxSub: "预估 ~0.3 GiB · 待上板实测",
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
      agxBadge: "ORT CUDA", agxSub: "预估 ~1.3 GiB · 待上板实测",
      jumpHref: "#sec-g1-wbc", jumpLabel: "录像 ↓", jumpK3: false
    },
    {
      id: "L4-2", tier: 4, tierLabel: "L4 全身运控", spotlight: true,
      name: "SuperMimic (单卡A100 4h 微调)", params: "8.89M · 世界模型 BPTT ONNX",
      dataset: "19 项舞蹈/特技/CMU + K3 6 项闭环",
      metrics: ["14-Body MPJPE (mm)", "腾空高度 (cm)", "跨芯余弦", "50Hz 超时率"],
      a100Main: "0.189 ms (5,288 Hz)", a100Sub: "18/19 完赛 (66.0mm) · 腾空 101.7cm",
      k3Status: "ok", k3Badge: "476.2 Hz 达标", k3Main: "2.10 ms (8T) · 5.92 ms (1T)", k3Sub: "6/6 通 (70.3 vs 70.6mm) · 腾空 99.9cm · 快SONIC 8.1×",
      agxBadge: "TRT / ORT", agxSub: "33.9 MiB ONNX · 待上板实测",
      jumpHref: "#sec-k3-supermimic", jumpLabel: "K3 录像 ↓", jumpK3: true
    },
    {
      id: "L4-3", tier: 4, tierLabel: "L4 全身运控",
      name: "OpenLoong MPC + QP-WBC", params: "C++17 FP64 · 37-DoF",
      dataset: "9,800 步测速 + 15.0s 双环行走",
      metrics: ["QP <1ms / MPC <5ms", "15s 里程 (m)", "2×2 编译消融", "perf IPC"],
      a100Main: "0.535 ms WBC / 0.893 ms MPC", a100Sub: "15s 行走 4.8660 m · 纯 QP 0.203 ms",
      k3Status: "ok", k3Badge: "MPC/QP 达标", k3Main: "QP 0.84ms · MPC 3.76ms", k3Sub: "15s 4.8784 m · Eigen 编译提速 32.3×",
      agxBadge: "C++17 arm64", agxSub: "预估 ~0.35 GiB · 待上板实测",
      jumpHref: "#sec-systems", jumpLabel: "图 10 ↓", jumpK3: false
    }
  ];

  function bindSvgInteractivity(svg) {
    const tipEl = document.getElementById("chart-tooltip");
    const tipTitle = document.getElementById("ct-title");
    const tipBody = document.getElementById("ct-body");
    const allCells = Array.from(svg.querySelectorAll(".pano-svg-cell"));

    function setPeerHighlight(mid, on) {
      svg.classList.toggle("has-peer-hover", on);
      allCells.forEach(c => {
        c.classList.toggle("is-peer-active", on && c.getAttribute("data-mid") === mid);
      });
    }

    function activateCell(mid, mode) {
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
    }

    allCells.forEach(cell => {
      const mid = cell.getAttribute("data-mid");
      const mode = cell.getAttribute("data-mode");
      const m = PANO_MODELS.find(x => x.id === mid);
      if (!m) return;

      const showTip = (clientX, clientY) => {
        if (!tipEl || !tipTitle || !tipBody) return;
        const platName = mode === "a100" ? "NVIDIA A100 + EPYC" : (mode === "k3" ? "SpacemiT K3 (RISC-V)" : "Jetson AGX (Orin / Thor)");
        tipTitle.textContent = `${m.id} ${m.name} · ${platName}`;
        const mainLine = mode === "a100"
          ? `${m.a100Main}\n${m.a100Sub}`
          : (mode === "k3" ? `[${m.k3Badge}] ${m.k3Main}\n${m.k3Sub}` : `[${m.agxBadge} · 脚本就绪待上板] ${m.agxSub}`);
        const actionHint = mode === "agx"
          ? "点击跳转第 05 节查看 AGX 部署配置与 run_agx.sh 规划"
          : (mid === "L4-2" && mode === "k3" ? "点击直接观看 K3 vs A100 闭环仿真对比录像" : "点击展开第 05 节原始遥测记录与 SHA-256");
        tipBody.textContent = `测试集: ${m.dataset}\n${mainLine}\n${actionHint}`;
        tipEl.classList.add("show");
        if (typeof clientX === "number" && typeof clientY === "number") {
          let x = clientX + 14, y = clientY + 14;
          if (x + 350 > window.innerWidth) x = clientX - 360;
          if (y + 135 > window.innerHeight) y = clientY - 135;
          tipEl.style.left = `${x}px`;
          tipEl.style.top = `${y}px`;
        }
      };

      cell.addEventListener("mouseenter", e => {
        setPeerHighlight(mid, true);
        showTip(e.clientX, e.clientY);
      });
      cell.addEventListener("mousemove", e => {
        if (!tipEl) return;
        let x = e.clientX + 14, y = e.clientY + 14;
        if (x + 350 > window.innerWidth) x = e.clientX - 360;
        if (y + 135 > window.innerHeight) y = e.clientY - 135;
        tipEl.style.left = `${x}px`;
        tipEl.style.top = `${y}px`;
      });
      cell.addEventListener("mouseleave", () => {
        setPeerHighlight(mid, false);
        if (tipEl) tipEl.classList.remove("show");
      });
      cell.addEventListener("focus", () => {
        setPeerHighlight(mid, true);
        const r = cell.getBoundingClientRect();
        showTip(r.left + r.width / 2, r.bottom);
      });
      cell.addEventListener("blur", () => {
        setPeerHighlight(mid, false);
        if (tipEl) tipEl.classList.remove("show");
      });
      cell.addEventListener("click", () => activateCell(mid, mode));
      cell.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activateCell(mid, mode);
        }
      });
    });
  }

  function renderPanoramaSvg() {
    const svg = document.getElementById("svg-panorama-map");
    if (!svg) return;

    const W = 1200;
    const H = 414;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

    const statusStyle = {
      ok:   { fill: "url(#pano-grad-ok)",   stroke: "var(--ok-bdr)",   text: "var(--ok)",   glyph: "dot" },
      warn: { fill: "url(#pano-grad-warn)", stroke: "var(--warn-bdr)", text: "var(--warn)", glyph: "ring" },
      err:  { fill: "url(#pano-grad-err)",  stroke: "var(--err-bdr)",  text: "var(--err)",  glyph: "cross" },
      agx:  { fill: "url(#pano-grad-agx)",  stroke: "var(--agx-bdr)",  text: "var(--agx)",  glyph: "diamond" }
    };

    const tiers = [
      { t: 1, title: "L1 · 三维视觉与重建", sub: "3 项 · ETH3D / HiRoom", col: "var(--a100)" },
      { t: 2, title: "L2 · VLA 具身决策", sub: "3 项 · LIBERO / RoboTwin", col: "var(--a100)" },
      { t: 3, title: "L3 · 运动学逆解与安全", sub: "3 项 · OpenArm / PyBullet", col: "var(--ok)" },
      { t: 4, title: "L4 · 人形全身运动控制", sub: "3 项 · MuJoCo / 宇树 G1", col: "var(--k3)" }
    ];

    // Theme-aware vertical glass gradients + soft K3 spotlight glow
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
          <stop offset="0%" stop-color="var(--agx)" stop-opacity="0.14" />
          <stop offset="100%" stop-color="var(--agx)" stop-opacity="0.045" />
        </linearGradient>
        <linearGradient id="pano-grad-star" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="var(--k3)" stop-opacity="0.22" />
          <stop offset="100%" stop-color="var(--ok)" stop-opacity="0.10" />
        </linearGradient>
        <filter id="pano-k3-glow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="2" stdDeviation="3.5" flood-color="var(--k3)" flood-opacity="0.24" />
        </filter>
      </defs>
    `;

    // Generous column widths so AGX chips (94px wide each) never feel cramped
    const colX = { tier: 12, a100: 214, k3: 554, agx: 894 };
    const colW = { tier: 188, a100: 326, k3: 326, agx: 294 };

    // Top Platform Capsule Headers
    out += `<rect x="${colX.tier}" y="8" width="${colW.tier}" height="34" rx="12" fill="var(--surface-tint)" stroke="var(--hairline-strong)" />`;
    out += `<text x="${colX.tier + 14}" y="29" fill="var(--fg)" font-size="11.5" font-weight="720">全栈架构 (4 层 × 3 项)</text>`;

    out += `<rect x="${colX.a100}" y="8" width="${colW.a100}" height="34" rx="12" fill="var(--a100-soft)" stroke="var(--a100-bdr)" />`;
    out += `<circle cx="${colX.a100 + 16}" cy="25" r="4" fill="var(--a100)" />`;
    out += `<text x="${colX.a100 + 27}" y="29" fill="var(--a100)" font-size="11.5" font-weight="720">NVIDIA A100 + EPYC</text>`;
    out += `<rect x="${colX.a100 + colW.a100 - 82}" y="15" width="72" height="20" rx="10" fill="var(--surface-solid)" stroke="var(--a100-bdr)" />`;
    out += `<text x="${colX.a100 + colW.a100 - 46}" y="28.5" text-anchor="middle" fill="var(--a100)" font-family="var(--mono)" font-size="9.6" font-weight="700">12/12 通过</text>`;

    out += `<rect x="${colX.k3}" y="8" width="${colW.k3}" height="34" rx="12" fill="var(--k3-soft)" stroke="var(--k3-bdr)" />`;
    out += `<polygon points="${colX.k3 + 16},20 ${colX.k3 + 21},29 ${colX.k3 + 11},29" fill="var(--k3)" />`;
    out += `<text x="${colX.k3 + 28}" y="29" fill="var(--k3)" font-size="11.5" font-weight="720">SpacemiT K3 (RISC-V)</text>`;
    out += `<rect x="${colX.k3 + colW.k3 - 114}" y="15" width="104" height="20" rx="10" fill="var(--surface-solid)" stroke="var(--k3-bdr)" />`;
    out += `<text x="${colX.k3 + colW.k3 - 62}" y="28.5" text-anchor="middle" fill="var(--k3)" font-family="var(--mono)" font-size="9.4" font-weight="700">5实时·3离线·4限</text>`;

    out += `<rect x="${colX.agx}" y="8" width="${colW.agx}" height="34" rx="12" fill="var(--agx-soft)" stroke="var(--agx-bdr)" stroke-dasharray="4 2" />`;
    out += `<polygon points="${colX.agx + 16},20.5 ${colX.agx + 20.5},25 ${colX.agx + 16},29.5 ${colX.agx + 11.5},25" fill="none" stroke="var(--agx)" stroke-width="1.5" />`;
    out += `<text x="${colX.agx + 27}" y="29" fill="var(--agx)" font-size="11.5" font-weight="720">Jetson AGX</text>`;
    out += `<rect x="${colX.agx + colW.agx - 86}" y="15" width="76" height="20" rx="10" fill="var(--surface-solid)" stroke="var(--agx-bdr)" />`;
    out += `<text x="${colX.agx + colW.agx - 48}" y="28.5" text-anchor="middle" fill="var(--agx)" font-family="var(--mono)" font-size="9.4" font-weight="700">12/12 就绪</text>`;

    const rowY = [54, 142, 232, 320];
    const rowH = 76;

    // Stepped 5-Chip K3 Real-Time Halo: encloses L3-1 + L3-2 (cols 0..1 of row 2) and L4-1 + L4-2 + L4-3 (cols 0..2 of row 3),
    // truthfully excluding L3-3 OSCBF (col 2 of row 2, which lacks riscv64 jaxlib)!
    const k3Pad = 7, k3Gap = 7;
    const k3ChipW = (colW.k3 - k3Pad * 2 - k3Gap * 2) / 3;
    const stepSplitX = (colX.k3 + k3Pad + 2 * k3ChipW + 1.5 * k3Gap).toFixed(1);
    const hx0 = (colX.k3 - 4).toFixed(1);
    const hx1 = (colX.k3 + colW.k3 + 4).toFixed(1);
    const hy0 = (rowY[2] - 5).toFixed(1);
    const hyMid = (rowY[3] - 6).toFixed(1);
    const hy1 = (rowY[3] + rowH + 5).toFixed(1);

    const steppedPath = `M ${hx0} ${hy0} L ${stepSplitX} ${hy0} L ${stepSplitX} ${hyMid} L ${hx1} ${hyMid} L ${hx1} ${hy1} L ${hx0} ${hy1} Z`;
    out += `<path d="${steppedPath}" fill="var(--ok)" fill-opacity="0.035" stroke="var(--ok)" stroke-width="1.6" stroke-dasharray="5 3" stroke-linejoin="round" />`;
    out += `<rect x="${colX.k3 + 8}" y="${rowY[2] - 13}" width="118" height="17" rx="8.5" fill="var(--ok)" />`;
    out += `<text x="${colX.k3 + 67}" y="${rowY[2] - 1.5}" text-anchor="middle" fill="#ffffff" font-family="var(--mono)" font-size="9.2" font-weight="700">K3 实时可用 · 5 项</text>`;

    tiers.forEach((tr, ti) => {
      const y = rowY[ti];
      const ms = PANO_MODELS.filter(m => m.tier === tr.t);

      // Tier Left Glass Container
      out += `<rect x="${colX.tier}" y="${y}" width="${colW.tier}" height="${rowH}" rx="14" fill="var(--surface-tint)" stroke="var(--hairline-strong)" />`;
      out += `<rect x="${colX.tier + 6}" y="${y + 14}" width="3.5" height="${rowH - 28}" rx="1.8" fill="${tr.col}" />`;
      out += `<text x="${colX.tier + 18}" y="${y + 31}" fill="var(--fg)" font-size="12" font-weight="730">${tr.title}</text>`;
      out += `<text x="${colX.tier + 18}" y="${y + 51}" fill="var(--fg-muted)" font-family="var(--mono)" font-size="10">${tr.sub}</text>`;

      const drawChips = (xStart, boxW, mode) => {
        const cols = 3;
        const gap = 7;
        const pad = 7;
        const cw = (boxW - pad * 2 - gap * (cols - 1)) / cols;
        const ch = rowH - pad * 2;

        out += `<rect x="${xStart}" y="${y}" width="${boxW}" height="${rowH}" rx="14" fill="var(--halo-bg)" fill-opacity="0.65" stroke="var(--hairline)" />`;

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

          const isStar = m.id === "L4-2" && mode === "k3";
          const fillVal = isStar ? "url(#pano-grad-star)" : st.fill;
          const strokeVal = isStar ? "var(--k3)" : st.stroke;
          const textCol = isStar ? "var(--k3)" : st.text;

          out += `<g class="pano-svg-cell" data-mid="${m.id}" data-mode="${mode}" tabindex="0" role="button" aria-label="${m.id} ${m.name} (${mode})"${isStar ? ' filter="url(#pano-k3-glow)"' : ""}>`;
          out += `<rect class="pano-chip-bg" x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" rx="10" fill="${fillVal}" stroke="${strokeVal}" stroke-width="${isStar ? "1.6" : "1"}" />`;
          // Subtle top specular inner highlight line on each glass chip
          out += `<line x1="${(cx + 8).toFixed(1)}" y1="${(cy + 1.2).toFixed(1)}" x2="${(cx + cw - 8).toFixed(1)}" y2="${(cy + 1.2).toFixed(1)}" stroke="#ffffff" stroke-opacity="0.45" stroke-width="1" />`;

          // Status micro-glyph in top-right of chip
          const gx = cx + cw - 10, gy = cy + 12;
          if (isStar) {
            out += `<circle cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="3.2" fill="var(--k3)" />`;
          } else if (st.glyph === "dot") {
            out += `<circle cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="2.6" fill="var(--ok)" opacity="0.85" />`;
          } else if (st.glyph === "ring") {
            out += `<circle cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="2.6" fill="none" stroke="var(--warn)" stroke-width="1.4" />`;
          } else if (st.glyph === "diamond") {
            out += `<polygon points="${gx.toFixed(1)},${(gy - 3).toFixed(1)} ${(gx + 3).toFixed(1)},${gy.toFixed(1)} ${(gx).toFixed(1)},${(gy + 3).toFixed(1)} ${(gx - 3).toFixed(1)},${gy.toFixed(1)}" fill="none" stroke="var(--agx)" stroke-width="1.2" />`;
          } else {
            out += `<line x1="${(gx - 2.3).toFixed(1)}" y1="${(gy - 2.3).toFixed(1)}" x2="${(gx + 2.3).toFixed(1)}" y2="${(gy + 2.3).toFixed(1)}" stroke="var(--err)" stroke-width="1.3" />`;
            out += `<line x1="${(gx + 2.3).toFixed(1)}" y1="${(gy - 2.3).toFixed(1)}" x2="${(gx - 2.3).toFixed(1)}" y2="${(gy + 2.3).toFixed(1)}" stroke="var(--err)" stroke-width="1.3" />`;
          }

          out += `<text x="${(cx + 8).toFixed(1)}" y="${(cy + 23).toFixed(1)}" fill="var(--fg)" font-size="10.1" font-weight="710">${line1}</text>`;
          out += `<text x="${(cx + 8).toFixed(1)}" y="${(cy + 44).toFixed(1)}" fill="${textCol}" font-family="var(--mono)" font-size="9.2" font-weight="670">${line2}</text>`;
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

    let prevTier = null;
    tbody.innerHTML = list.map(m => {
      const k3PillCls = m.k3Status === "ok" ? "st-ok" : (m.k3Status === "warn" ? "st-warn" : "st-err");
      const metricChips = m.metrics.map(mt => `<span class="pano-metric-chip">${mt}</span>`).join("");
      const tierBreakCls = (prevTier !== null && prevTier !== m.tier) ? " tier-divider" : "";
      prevTier = m.tier;
      return `
        <tr class="${m.spotlight ? "is-spotlight" : ""}${tierBreakCls}">
          <td>
            <div style="display:flex;align-items:center;gap:7px;margin-bottom:3px;">
              <span class="tier-tag tier-t${m.tier}">${m.id}</span>
              <span class="pano-model-name">${m.name}</span>
            </div>
            <div class="pano-model-sub">${m.tierLabel} · ${m.params}</div>
          </td>
          <td>
            <div style="font-weight:650;color:var(--fg);font-size:11.9px;margin-bottom:3px;">${m.dataset}</div>
            <div class="pano-chip-group">${metricChips}</div>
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
