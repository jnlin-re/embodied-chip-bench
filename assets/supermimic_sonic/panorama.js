/* =========================================================================
   EMBODIEDCHIPBENCH · INTERACTIVE PANORAMA MAP & 13-MODEL MATRIX (v7)
   3 Hardware Platforms × 4 Full-Stack Tiers × 13 Models × 6 Metric Axes
   ========================================================================= */
(function () {
  "use strict";

  const PANO_MODELS = [
    // L1 · 3D Vision & Reconstruction (3)
    {
      id: "L1-1", tier: 1, tierLabel: "L1 · 3D视觉",
      name: "Fast-FoundationStereo", params: "14.6M · 3D Cost-Volume",
      dataset: "ETH3D 双目 (27 景)",
      metrics: ["BP-1/2/3 (%)", "EPE (px)", "P50/P99", "NVML W/J"],
      a100Main: "66.2 ms (13.1 Hz)", a100Sub: "BP-1 1.57% · EPE 0.192px · 17.4J",
      k3Status: "warn", k3Badge: "离线等价", k3Main: "37.9 s (8T CPU)", k3Sub: "EPE 0.1926px (Δ0.0001px) · 3.38G",
      agxBadge: "TRT FP16 就绪", agxSub: "预估 ~1.8 GiB · 全速",
      jumpHref: "#sec-official", jumpLabel: "看精度 ↓", jumpK3: false
    },
    {
      id: "L1-2", tier: 1, tierLabel: "L1 · 3D视觉",
      name: "VGGT-1B", params: "1.26B · Multi-View ViT",
      dataset: "HiRoom 多视图 (30 景)",
      metrics: ["Pose AUC@3–30°", "TSDF F1", "VRAM", "NVML J/景"],
      a100Main: "728.8 ms (1.20 景/s)", a100Sub: "AUC@30 88.04% · TSDF 55.94% · 10.3G",
      k3Status: "err", k3Badge: "算力超限", k3Main: "不可行 (>100×)", k3Sub: "4.68G 权重 · 零静默替换",
      agxBadge: "CUDA FP16", agxSub: "Orin 32G/64G 降频可跑 · ~12G",
      jumpHref: "#sec-official", jumpLabel: "看曲线 ↓", jumpK3: false
    },
    {
      id: "L1-3", tier: 1, tierLabel: "L1 · 3D视觉",
      name: "Depth Anything 3 (DA3-BASE)", params: "135M · Pose/Depth ViT",
      dataset: "HiRoom 多视图 (30 景)",
      metrics: ["Pose AUC@3–30°", "TSDF F1", "P50/P99", "VmHWM"],
      a100Main: "137.1 ms (6.59 景/s)", a100Sub: "AUC@30 83.25% · TSDF 23.42% · 3.62G",
      k3Status: "warn", k3Badge: "离线等价", k3Main: "819.8 s/景 (44.4s/帧)", k3Sub: "AUC@30 83.28% (双芯一致) · 8.07G",
      agxBadge: "TRT FP16 就绪", agxSub: "预估 ~2.2 GiB · 全速",
      jumpHref: "#sec-official", jumpLabel: "看曲线 ↓", jumpK3: false
    },

    // L2 · VLA Decision & Manipulation (3)
    {
      id: "L2-1", tier: 2, tierLabel: "L2 · VLA大脑",
      name: "EASG (Qwen3.5-0.8B)", params: "0.8B · DeltaNet + LoRA",
      dataset: "LIBERO-Spatial (30 回合)",
      metrics: ["闭环成功率 (%)", "语法合法率", "tok/s", "NVML J/步"],
      a100Main: "2,525 ms (40.2 tok/s)", a100Sub: "闭环 24/30 = 80.0% · 1.73G · 214.6J",
      k3Status: "warn", k3Badge: "离线等价", k3Main: "1,027.5 s (0.10 tok/s)", k3Sub: "完整 100 tok 100% 合法 · 5.48G",
      agxBadge: "CUDA BF16", agxSub: "预估 ~3.8 GiB · 降频可跑",
      jumpHref: "#sec-official", jumpLabel: "看闭环 ↓", jumpK3: false
    },
    {
      id: "L2-2", tier: 2, tierLabel: "L2 · VLA大脑",
      name: "LingBot-VLA 2.0", params: "6.38B · 32-Expert MoE",
      dataset: "RoboTwin 2.0 (150 帧)",
      metrics: ["开环轨迹 MAE (°)", "余弦相似度", "BF16 显存", "NVML J/块"],
      a100Main: "462.0 ms BF16 (2.16Hz)", a100Sub: "MAE 0.568° · 14.59G · 52.7J (省2.7×)",
      k3Status: "err", k3Badge: "内存超限 OOM", k3Main: "不可行 (23.75G > 15.6G)", k3Sub: "零 swap 物理内存墙",
      agxBadge: "BF16 Orin 32G", agxSub: "统一内存 ~26.5G (FP32 需 64G)",
      jumpHref: "#sec-systems", jumpLabel: "看内存墙 ↓", jumpK3: false
    },
    {
      id: "L2-3", tier: 2, tierLabel: "L2 · VLA大脑",
      name: "π₀.₅ (PI05Policy)", params: "3.62B · PaliGemma + Flow",
      dataset: "LIBERO 四套件 (160 回合)",
      metrics: ["闭环成功率 (%)", "n=5 重规划", "P50 块延时", "NVML J/块"],
      a100Main: "172.9 ms (5.78 Hz 块)", a100Sub: "160ep 91.25% · n=5 100% (20/20) · 31.5J",
      k3Status: "err", k3Badge: "内存超限 OOM", k3Main: "不可行 (16.5G > 15.6G)", k3Sub: "超出 K3 15.6 GiB 可用内存",
      agxBadge: "CUDA BF16", agxSub: "Orin 32G/64G 可装 · ~12.5G",
      jumpHref: "#sec-official", jumpLabel: "看闭环 ↓", jumpK3: false
    },

    // L3 · IK & Safety Control (3)
    {
      id: "L3-1", tier: 3, tierLabel: "L3 · 逆解安全",
      name: "Pinocchio + Pink (daqp)", params: "解析 7-DoF 微分 QP-IK",
      dataset: "OpenArm 4,120 题 (65.9万步)",
      metrics: ["Strict/Coarse (%)", "位置误差 (mm)", "QP 失败数", "1kHz P99"],
      a100Main: "0.104 ms (8,985 Hz)", a100Sub: "Strict 66.92% · 0 失败 · 0.026 mm",
      k3Status: "ok", k3Badge: "实时达标", k3Main: "0.590 ms (1,582 Hz)", k3Sub: "Strict 66.92% (Δ0.13μm) · 0% 超期",
      agxBadge: "CPU daqp 就绪", agxSub: "预估 ~0.3 GiB · 全速",
      jumpHref: "#sec-systems", jumpLabel: "看实时 ↓", jumpK3: false
    },
    {
      id: "L3-2", tier: 3, tierLabel: "L3 · 逆解安全",
      name: "PolicyIK (3 Seeds)", params: "0.082M · RL 神经 IK",
      dataset: "4,120 题 × 3 种子 (1.24万回合)",
      metrics: ["中位位置/姿态误差", "前向 Parity", "闭环 Hz", "P99 抖动"],
      a100Main: "0.118 ms (7,862 Hz)", a100Sub: "17.48±2.72 mm · 2.34° · 纯MLP 20.7kHz",
      k3Status: "ok", k3Badge: "实时达标", k3Main: "0.637 ms (1,447 Hz)", k3Sub: "17.46±2.73 mm (Δ0.02mm) · 0% 超期",
      agxBadge: "CPU FP32 就绪", agxSub: "预估 ~0.3 GiB · 全速",
      jumpHref: "#sec-systems", jumpLabel: "看实时 ↓", jumpK3: false
    },
    {
      id: "L3-3", tier: 3, tierLabel: "L3 · 逆解安全",
      name: "Stanford OSCBF", params: "JAX-XLA · 168 约束 CBF-QP",
      dataset: "PyBullet 2,400 步 + 10k 测速",
      metrics: ["安全违约步数", "min h(x)", "1kHz 断言", "P50/P99"],
      a100Main: "0.272 ms (3,488 Hz)", a100Sub: "0/2,400 违约 (未滤波 2,061) · EE 11.3kHz",
      k3Status: "err", k3Badge: "缺 riscv64 jaxlib", k3Main: "生态缺口", k3Sub: "上游无 riscv64 XLA wheel · 拒静默替换",
      agxBadge: "JAX aarch64", agxSub: "官方 wheel 就绪 · ~0.8 GiB",
      jumpHref: "#sec-official", jumpLabel: "看违约 ↓", jumpK3: false
    },

    // L4 · Humanoid Whole-Body Control (4, including SuperMimic!)
    {
      id: "L4-1", tier: 4, tierLabel: "L4 · 全身运控",
      name: "NVIDIA GEAR-SONIC v1.1", params: "49.7M · Enc+Dec ONNX",
      dataset: "13 动捕 + 19 项热舞/特技",
      metrics: ["14-Body MPJPE (g/l/pa)", "完赛率 (%)", "50Hz 超时率", "带宽 Roofline"],
      a100Main: "0.823 ms (1,211 Hz)", a100Sub: "13 动捕 MPJPE_pa 22.48mm · 19 项 12/19",
      k3Status: "ok", k3Badge: "83.5 Hz 极限达标", k3Main: "11.98 ms (8T IME2)", k3Sub: "4T 15.2ms / 闭环 16.9ms · RSS 922.6M",
      agxBadge: "ORT CUDA 原生", agxSub: "预估 ~1.3 GiB · 高裕量",
      jumpHref: "#sec-g1-wbc", jumpLabel: "看对比 ↓", jumpK3: false
    },
    {
      id: "L4-2", tier: 4, tierLabel: "L4 · 全身运控",
      name: "Unitree RL Gym G1", params: "0.036M · 12-DoF TorchScript",
      dataset: "g1.yaml 60.0s 闭环行走",
      metrics: ["60s 行走里程 (m)", "最小骨盆高度", "Roll/Pitch", "50Hz P99"],
      a100Main: "0.141 ms (6,761 Hz)", a100Sub: "60s 稳走 25.2596 m · z_min 0.7626 m",
      k3Status: "ok", k3Badge: "实时达标", k3Main: "0.409 ms (2,312 Hz)", k3Sub: "25.2596 m (Δ0.0000m 零差) · 0% 超期",
      agxBadge: "TorchScript 就绪", agxSub: "预估 ~0.3 GiB · 全速",
      jumpHref: "#sec-systems", jumpLabel: "看实时 ↓", jumpK3: false
    },
    {
      id: "L4-3", tier: 4, tierLabel: "L4 · 全身运控",
      name: "OpenLoong MPC + QP-WBC", params: "C++17 FP64 · 37-DoF",
      dataset: "9,800 步测速 + 15.0s 双环",
      metrics: ["QP <1ms / MPC <5ms", "15s 里程 (m)", "2×2 编译消融", "PMU IPC"],
      a100Main: "0.535 ms WBC / 0.893 ms MPC", a100Sub: "15s 稳走 4.8660 m · 纯 QP 0.203 ms",
      k3Status: "ok", k3Badge: "MPC/QP 达标", k3Main: "QP 0.84ms · MPC 3.76ms", k3Sub: "15s 4.8784 m · Eigen 消融快 32.3×",
      agxBadge: "C++17 arm64", agxSub: "预估 ~0.35 GiB · 全速",
      jumpHref: "#sec-systems", jumpLabel: "看消融 ↓", jumpK3: false
    },
    {
      id: "L4-4", tier: 4, tierLabel: "L4 · 全身运控", spotlight: true,
      name: "SuperMimic (单卡A100 4h 微调)", params: "8.89M · 世界模型 BPTT ONNX",
      dataset: "19 项热舞/特技/CMU + K3 6 项非舞蹈闭环",
      metrics: ["14-Body MPJPE (mm)", "峰值真滞空 (cm)", "跨芯 cos", "50Hz 超时率"],
      a100Main: "0.189 ms (5,288 Hz)", a100Sub: "18/19 完赛 (66.0mm) · 峰值真滞空 101.7cm",
      k3Status: "ok", k3Badge: "476.2 Hz 强实时", k3Main: "2.10 ms (8T) · 5.92 ms (1T)", k3Sub: "6/6 通 (70.3 vs 70.6mm) · 滞空 99.9cm · 快SONIC 8.1×",
      agxBadge: "TRT/ORT 就绪", agxSub: "33.9 MiB ONNX · 极速部署",
      jumpHref: "#sec-k3-supermimic", jumpLabel: "看 K3 视频 ↓", jumpK3: true
    }
  ];

  function renderPanoramaSvg() {
    const svg = document.getElementById("svg-panorama-map");
    if (!svg) return;

    const W = 1120;
    const H = 378;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

    const statusStyle = {
      ok:   { fill: "var(--ok-soft)",   stroke: "var(--ok-bdr)",   text: "var(--ok)",   dot: "var(--ok)" },
      warn: { fill: "var(--warn-soft)", stroke: "var(--warn-bdr)", text: "var(--warn)", dot: "var(--warn)" },
      err:  { fill: "var(--err-soft)",  stroke: "var(--err-bdr)",  text: "var(--err)",  dot: "var(--err)" },
      agx:  { fill: "var(--agx-soft)",  stroke: "var(--agx-bdr)",  text: "var(--agx)",  dot: "var(--agx)" }
    };

    const tiers = [
      { t: 1, title: "L1 · 3D 视觉重建", sub: "3 个模型 · ETH3D / HiRoom", col: "var(--a100)" },
      { t: 2, title: "L2 · VLA 具身大脑", sub: "3 个模型 · LIBERO / RoboTwin", col: "var(--a100)" },
      { t: 3, title: "L3 · 逆解与安全控制", sub: "3 个模型 · OpenArm / PyBullet", col: "var(--ok)" },
      { t: 4, title: "L4 · 人形全身运控", sub: "4 个模型 · MuJoCo / 宇树 G1", col: "var(--k3)" }
    ];

    let out = "";

    // Column headers: Tier | A100+EPYC | SpacemiT K3 | Jetson AGX
    const colX = { tier: 14, a100: 212, k3: 534, agx: 866 };
    const colW = { tier: 184, a100: 306, k3: 316, agx: 240 };

    // Top Header Bar
    out += `<rect x="${colX.tier}" y="8" width="${colW.tier}" height="32" rx="8" fill="var(--surface-tint)" stroke="var(--hairline)" />`;
    out += `<text x="${colX.tier + 12}" y="28" fill="var(--fg)" font-size="11.4" font-weight="700">4 层具身全栈 (13 模型)</text>`;

    out += `<rect x="${colX.a100}" y="8" width="${colW.a100}" height="32" rx="8" fill="var(--a100-soft)" stroke="var(--a100-bdr)" />`;
    out += `<circle cx="${colX.a100 + 16}" cy="24" r="4" fill="var(--a100)" />`;
    out += `<text x="${colX.a100 + 27}" y="28" fill="var(--a100)" font-size="11.4" font-weight="700">NVIDIA A100 + EPYC · 13/13 实测全通</text>`;

    out += `<rect x="${colX.k3}" y="8" width="${colW.k3}" height="32" rx="8" fill="var(--k3-soft)" stroke="var(--k3-bdr)" />`;
    out += `<polygon points="${colX.k3 + 16},19 ${colX.k3 + 21},28 ${colX.k3 + 11},28" fill="var(--k3)" />`;
    out += `<text x="${colX.k3 + 28}" y="28" fill="var(--k3)" font-size="11.4" font-weight="700">SpacemiT K3 · 6 实时 / 3 离线 / 4 受限</text>`;

    out += `<rect x="${colX.agx}" y="8" width="${colW.agx}" height="32" rx="8" fill="var(--agx-soft)" stroke="var(--agx-bdr)" stroke-dasharray="4 2" />`;
    out += `<text x="${colX.agx + 14}" y="28" fill="var(--agx)" font-size="11.4" font-weight="700">Jetson AGX · 13/13 套件就绪</text>`;

    // Real-time boundary highlight box around K3 L3+L4
    out += `<rect x="${colX.k3 - 5}" y="202" width="${colW.k3 + 10}" height="166" rx="12" fill="none" stroke="var(--ok)" stroke-width="1.6" stroke-dasharray="5 3" opacity="0.72" />`;
    out += `<rect x="${colX.k3 + colW.k3 - 134}" y="193" width="132" height="17" rx="8" fill="var(--ok)" />`;
    out += `<text x="${colX.k3 + colW.k3 - 68}" y="204.5" text-anchor="middle" fill="#ffffff" font-family="var(--mono)" font-size="9.2" font-weight="700">K3 端侧实时小脑优势区</text>`;

    // Row positions (L1, L2, L3 have 3 items; L4 has 4 items)
    const rowY = [52, 128, 210, 286];
    const rowH = [66, 66, 66, 76];

    tiers.forEach((tr, ti) => {
      const y = rowY[ti];
      const h = rowH[ti];
      const ms = PANO_MODELS.filter(m => m.tier === tr.t);

      // Tier Left Card
      out += `<rect x="${colX.tier}" y="${y}" width="${colW.tier}" height="${h}" rx="10" fill="var(--surface-tint)" stroke="var(--hairline-strong)" />`;
      out += `<rect x="${colX.tier}" y="${y + 10}" width="3.5" height="${h - 20}" rx="2" fill="${tr.col}" />`;
      out += `<text x="${colX.tier + 14}" y="${y + 26}" fill="var(--fg)" font-size="12" font-weight="740">${tr.title}</text>`;
      out += `<text x="${colX.tier + 14}" y="${y + 44}" fill="var(--fg-muted)" font-size="10.2">${tr.sub}</text>`;

      // Helper to render chips inside a platform cell
      const drawChips = (xStart, boxW, mode) => {
        const cols = ms.length === 4 ? 2 : 3;
        const rows = ms.length === 4 ? 2 : 1;
        const gap = 6;
        const pad = 6;
        const cw = (boxW - pad * 2 - gap * (cols - 1)) / cols;
        const ch = (h - pad * 2 - gap * (rows - 1)) / rows;

        // Cell container
        out += `<rect x="${xStart}" y="${y}" width="${boxW}" height="${h}" rx="10" fill="var(--halo-bg)" stroke="var(--hairline)" />`;

        ms.forEach((m, mi) => {
          const r = Math.floor(mi / cols);
          const c = mi % cols;
          const cx = xStart + pad + c * (cw + gap);
          const cy = y + pad + r * (ch + gap);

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
            .replace("Unitree RL Gym G1", "G1 Gym")
            .replace("OpenLoong MPC + QP-WBC", "OpenLoong")
            .replace("SuperMimic (单卡A100 4h 微调)", "SuperMimic ★");

          if (mode === "a100") {
            st = statusStyle.ok;
            line1 = shortTitle;
            line2 = m.a100Main.split(" (")[0];
          } else if (mode === "k3") {
            st = statusStyle[m.k3Status];
            line1 = shortTitle;
            if (m.id === "L4-4") line2 = "2.10ms · 476Hz";
            else if (m.id === "L4-1") line2 = "11.98ms · 83Hz";
            else if (m.id === "L4-2") line2 = "0.41ms · 2.3kHz";
            else if (m.id === "L4-3") line2 = "QP 0.84/MPC 3.8";
            else if (m.id === "L3-1") line2 = "0.59ms · 1.6kHz";
            else if (m.id === "L3-2") line2 = "0.64ms · 1.4kHz";
            else if (m.k3Status === "warn") line2 = "离线等价";
            else line2 = m.k3Badge.replace("内存超限 ", "");
          } else {
            st = statusStyle.agx;
            line1 = shortTitle;
            line2 = m.agxBadge.replace(" 就绪", "");
          }

          const isStar = m.id === "L4-4" && mode === "k3";
          out += `<rect x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" rx="6" fill="${st.fill}" stroke="${isStar ? "var(--k3)" : st.stroke}" stroke-width="${isStar ? "1.6" : "1"}" />`;
          out += `<text x="${(cx + 6).toFixed(1)}" y="${(cy + (rows === 2 ? 12 : 20)).toFixed(1)}" fill="var(--fg)" font-size="${rows === 2 ? "9.5" : "9.8"}" font-weight="700">${line1}</text>`;
          out += `<text x="${(cx + 6).toFixed(1)}" y="${(cy + (rows === 2 ? 24 : 38)).toFixed(1)}" fill="${st.text}" font-family="var(--mono)" font-size="${rows === 2 ? "8.8" : "9.1"}" font-weight="680">${line2}</text>`;
        });
      };

      drawChips(colX.a100, colW.a100, "a100");
      drawChips(colX.k3, colW.k3, "k3");
      drawChips(colX.agx, colW.agx, "agx");
    });

    svg.innerHTML = out;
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
      countEl.textContent = `显示 ${list.length} / ${PANO_MODELS.length} 个模型`;
    }

    tbody.innerHTML = list.map(m => {
      const k3PillCls = m.k3Status === "ok" ? "st-ok" : (m.k3Status === "warn" ? "st-warn" : "st-err");
      const metricChips = m.metrics.map(mt => `<span class="pano-metric-chip">${mt}</span>`).join("");
      return `
        <tr class="${m.spotlight ? "is-spotlight" : ""}">
          <td>
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:2px;">
              <span class="tier-tag">${m.id}</span>
              <span class="pano-model-name">${m.name}</span>
            </div>
            <div class="pano-model-sub">${m.tierLabel} · ${m.params}</div>
          </td>
          <td>
            <div style="font-weight:640;color:var(--fg);font-size:11.8px;">${m.dataset}</div>
            <div style="margin-top:2px;">${metricChips}</div>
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
