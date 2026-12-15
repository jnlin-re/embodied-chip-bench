/* =========================================================================
   EMBODIEDCHIPBENCH · PUBLICATION-GRADE CROSS-CHIP ENERGY & THERMAL SUITE
   100% Measured Hardware Telemetry Only:
   - NVIDIA A100 80GB PCIe: nvml_ctypes 50ms hardware energy register
     (Idle W + Dynamic Delta W + Peak Transient W + J/inf + Core/HBM2e °C)
   - SpacemiT K3 Pico ITX (RISC-V RVA23): power_source="unavailable" (honest N/A,
     zero fabricated Watts), exact Iso-Joule Break-Even Power Peq = E_A100 / t_K3,
     and 7 on-die thermal zones (tz0..tz6) + PWM Fan RPM + 2.20 GHz lock proof
   - Edge INA3221 Measured Reference (Orin NX 16GB 24/24 measured records; 105 unique
     Schema-v2 records across 4 platforms, plus dynamic AGX Orin 64GB auto-plot ONLY when
     positive latency and power are available)
   ========================================================================= */
(function () {
  "use strict";

  const liveBench = (typeof BENCH_DATA !== "undefined" ? BENCH_DATA : window.BENCH_DATA);
  const algos = liveBench?.algos || [];
  const NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs = {}, text = "") {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== null && v !== undefined) node.setAttribute(k, String(v));
    }
    if (text !== "" && text !== null && text !== undefined) node.textContent = text;
    return node;
  }

  function bindTip(node, title, body) {
    if (typeof window.attachTip === "function") {
      return window.attachTip(node, title, body);
    }
    const tipEl = document.getElementById("chart-tooltip");
    const tipTitle = document.getElementById("ct-title");
    const tipBody = document.getElementById("ct-body");
    if (!tipEl || !tipTitle || !tipBody) return node;
    node.classList.add("hoverable");
    node.addEventListener("mouseenter", () => {
      tipTitle.textContent = title;
      tipBody.textContent = body;
      tipEl.classList.add("show");
    });
    node.addEventListener("mousemove", e => {
      let x = e.clientX + 14, y = e.clientY + 14;
      if (x + 365 > window.innerWidth) x = e.clientX - 370;
      if (y + 165 > window.innerHeight) y = e.clientY - 160;
      tipEl.style.left = x + "px";
      tipEl.style.top = y + "px";
    });
    node.addEventListener("mouseleave", () => tipEl.classList.remove("show"));
    return node;
  }

  // Null-safe numeric formatter (never throws on null/undefined/NaN)
  const f2 = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : "—");

  // 100% Verified Hardware Register Readings (Schema v2.0 JSONs)
  const A100_NVML = [
    { id: "L4-1", key: "sonic_cuda", lbl: "L4-1 SONIC (CUDA)", ms: 0.8228, idleW: null, avgW: 88.70, peakW: 91.92, j: 0.1372, hzw: 7.2907, coreMeanC: 40.8, corePeakC: 41.0, hbmPeakC: 55.0, utilPct: 38.1, k3Ms: 14.8999, k3Lbl: "K3 4T IME2 (14.90 ms · 66.94 Hz)" },
    { id: "L1-1", key: "ffs_pt16",   lbl: "L1-1 FFS (PT FP16)", ms: 66.2425, idleW: 72.50, avgW: 219.58, peakW: 253.37, j: 17.3624, hzw: 0.0576, coreMeanC: 56.5, corePeakC: 58.0, hbmPeakC: 67.0, utilPct: 90.7, k3Ms: 37942.6564, k3Lbl: "K3 8T CPU (37.94 s)" },
    { id: "L2-3", key: "pi05_n5",    lbl: "L2-3 π₀.₅ (n=5 重规划)", ms: 171.9659, idleW: 63.87, avgW: 121.47, peakW: 328.30, j: 31.5144, hzw: 0.0317, coreMeanC: 47.1, corePeakC: 54.0, hbmPeakC: 64.0, utilPct: 43.7, k3Ms: null },
    { id: "L2-2", key: "ling_bf16",  lbl: "L2-2 LingBot (BF16)", ms: 461.9758, idleW: 68.98, avgW: 110.39, peakW: 252.33, j: 52.7343, hzw: 0.0190, coreMeanC: 49.2, corePeakC: 51.0, hbmPeakC: 62.0, utilPct: 59.1, k3Ms: null },
    { id: "L1-3", key: "da3_bf16",   lbl: "L1-3 DA3-BASE (30景)", ms: 137.1429, idleW: 67.88, avgW: 161.84, peakW: 352.66, j: 62.2705, hzw: 0.0161, coreMeanC: 48.2, corePeakC: 51.0, hbmPeakC: 62.0, utilPct: 38.2, k3Ms: 819845.9966, k3Lbl: "K3 8T FP32 (819.8 s)" },
    { id: "L2-3", key: "pi05_n50",   lbl: "L2-3 π₀.₅ (n=50 默认)", ms: 172.9393, idleW: 64.83, avgW: 80.60, peakW: 323.47, j: 84.0046, hzw: 0.0119, coreMeanC: 41.2, corePeakC: 45.0, hbmPeakC: 57.0, utilPct: 13.6, k3Ms: null },
    { id: "L1-1", key: "ffs_onnx",   lbl: "L1-1 FFS (ONNX FP32)", ms: 1339.4216, idleW: 71.18, avgW: 88.11, peakW: 284.44, j: 99.8165, hzw: 0.0100, coreMeanC: 48.6, corePeakC: 53.0, hbmPeakC: 64.0, utilPct: 9.9, k3Ms: null },
    { id: "L2-1", key: "easg_10w",   lbl: "L2-1 EASG (5w+10w+10w 3-wave 6,192-step pooled · 129.8 J/inf)", ms: 4927.4204, idleW: 45.56, avgW: 106.78, peakW: 207.83, j: 129.7479, hzw: 0.0077, coreMeanC: 46.8, corePeakC: 53.0, hbmPeakC: 65.0, utilPct: 65.1, k3Ms: null },
    { id: "L2-2", key: "ling_fp32",  lbl: "L2-2 LingBot (FP32)", ms: 680.5595, idleW: 65.76, avgW: 204.84, peakW: 329.03, j: 143.9967, hzw: 0.0069, coreMeanC: 56.4, corePeakC: 66.0, hbmPeakC: 72.0, utilPct: 97.4, k3Ms: null },
    { id: "L2-1", key: "easg_b1",    lbl: "L2-1 EASG (solo B=1 · 2,525 ms / 214.6 J)", ms: 2525.3288, idleW: 66.98, avgW: 85.12, peakW: 165.65, j: 214.6475, hzw: 0.0047, coreMeanC: 44.0, corePeakC: 45.0, hbmPeakC: 58.0, utilPct: 33.2, k3Ms: 1027518.6834, k3Lbl: "K3 8T FP32 (1,027.5 s)" },
    { id: "L1-2", key: "vggt_1b",    lbl: "L1-2 VGGT-1B (30景)", ms: 728.8386, idleW: 68.27, avgW: 160.37, peakW: 369.58, j: 341.7667, hzw: 0.0029, coreMeanC: 51.7, corePeakC: 58.0, hbmPeakC: 66.0, utilPct: 39.2, k3Ms: null }
  ];

  // Orin NX 16GB INA3221 Hardware Rail Measurements (results_orin_nx/*.telemetry_v2.json)
  const NX_INA3221 = [
    { id: "L3-1", lbl: "Pink daqp", ms: 0.3280, w: 9.91, peakW: 10.06, cpuGpuW: 3.30, socW: 2.83, j: 0.00558, tempC: 55.53 },
    { id: "L4-3", lbl: "OpenLoong", ms: 0.7320, w: 9.89, peakW: 9.91,  cpuGpuW: 3.43, socW: 2.83, j: 0.00808, tempC: 56.66 },
    { id: "L3-2", lbl: "PolicyIK",  ms: 0.4266, w: 10.06, peakW: 10.06, cpuGpuW: 3.30, socW: 2.83, j: 0.00910, tempC: 55.75 },
    { id: "L3-3", lbl: "OSCBF",     ms: 1.0256, w: 10.04, peakW: 10.06, cpuGpuW: 3.29, socW: 2.83, j: 0.02693, tempC: 55.34 },
    { id: "L4-1", lbl: "SONIC",     ms: 4.2734, w: 15.91, peakW: 16.27, cpuGpuW: 5.87, socW: 4.36, j: 0.10012, tempC: 59.22 },
    { id: "L1-1", lbl: "FFS ORT",   ms: 1526.86, w: 22.75, peakW: 24.03, cpuGpuW: 10.19, socW: 5.65, j: 41.6931, tempC: 69.06 },
    { id: "L2-3", lbl: "π₀.₅",      ms: 1623.25, w: 15.06, peakW: 21.60, cpuGpuW: 6.23, socW: 3.78, j: 58.1788, tempC: 62.34 },
    { id: "L1-3", lbl: "DA3-BASE",  ms: 2900.68, w: 22.30, peakW: 24.36, cpuGpuW: 11.62, socW: 4.72, j: 78.0122, tempC: 70.09 },
    { id: "L2-1", lbl: "EASG B=1",  ms: 12017.13, w: 14.00, peakW: 20.09, cpuGpuW: 5.31, socW: 3.70, j: 168.2877, tempC: 60.66 },
    { id: "L1-2", lbl: "VGGT-1B",   ms: 17722.64, w: 20.99, peakW: 25.01, cpuGpuW: 10.71, socW: 4.49, j: 471.7169, tempC: 70.69 },
    { id: "L4-2", lbl: "Unitree G1", ms: 0.2910, w: 10.15, peakW: 10.81, cpuGpuW: null, socW: null, j: 0.01180734, tempC: 53.84 }
  ];

  // SpacemiT K3 7-Zone On-Die Silicon Thermal Telemetry (results_k3/*.telemetry_v2.json)
  const K3_ZONES_META = [
    { key: "top",  short: "tz0", sub: "Top" },
    { key: "vpu",  short: "tz1", sub: "VPU" },
    { key: "gpu",  short: "tz2", sub: "GPU" },
    { key: "c0",   short: "tz3", sub: "X100-C0" },
    { key: "c1",   short: "tz4", sub: "X100-C1" },
    { key: "c2",   short: "tz5", sub: "AI-C2" },
    { key: "c3",   short: "tz6", sub: "AI-C3" }
  ];

  const K3_THERMAL_ROWS = [
    { id: "L1-1", lbl: "FFS 双目 (8T CPU)",    zones: [64, 64, 66, 70, 67, 65, 62], meanC: 67.05, peakC: 70.0, fanRpm: 3667, cpuPct: 612.5, hwmGib: 3.38 },
    { id: "L2-1", lbl: "EASG 0.8B (8T FP32)",  zones: [64, 63, 65, 68, 65, 64, 62], meanC: 66.18, peakC: 68.0, fanRpm: 3674, cpuPct: 751.4, hwmGib: 5.48 },
    { id: "L1-3", lbl: "DA3-BASE (8T 52min)",  zones: [62, 62, 64, 68, 65, 64, 61], meanC: 64.07, peakC: 68.0, fanRpm: 3651, cpuPct: 782.1, hwmGib: 8.07 },
    { id: "L4-1", lbl: "SONIC (4T CPU EP)",    zones: [62, 59, 63, 65, 60, 63, 59], meanC: 63.65, peakC: 65.0, fanRpm: 3638, cpuPct: 398.9, hwmGib: 0.81 },
    { id: "L4-1", lbl: "SONIC (SpaceMIT IME2)",zones: [62, 59, 64, 64, 60, 64, 60], meanC: 62.95, peakC: 64.0, fanRpm: 2784, cpuPct: 392.5, hwmGib: 1.05 },
    { id: "L3-2", lbl: "PolicyIK (1T X100)",   zones: [58, 56, 59, 59, 56, 59, 56], meanC: 59.00, peakC: 59.0, fanRpm: 2775, cpuPct: 99.9,  hwmGib: 0.68 },
    { id: "L4-2", lbl: "Unitree G1 (1T 闭环)", zones: [57, 54, 57, 58, 55, 57, 55], meanC: 57.85, peakC: 58.0, fanRpm: 2762, cpuPct: null,  hwmGib: 0.86 },
    { id: "L3-1", lbl: "Pink daqp (1T X100)",  zones: [58, 56, 58, 59, 56, 59, 56], meanC: 59.00, peakC: 59.0, fanRpm: 2775, cpuPct: 99.9,  hwmGib: 0.58 },
    { id: "L4-3", lbl: "OpenLoong (1T C++17)", zones: [57, 55, 58, 59, 56, 58, 55], meanC: 58.04, peakC: 59.0, fanRpm: 2767, cpuPct: 94.6,  hwmGib: 0.092 },
    { id: "IDLE", lbl: "K3 空载锁频基线",       zones: [57, 54, 57, 57, 55, 57, 55], meanC: 56.00, peakC: 57.0, fanRpm: 2762, cpuPct: 0.0,   hwmGib: 0.00 }
  ];

  function renderIsoJouleMap() {
    const svg = document.getElementById("chart-iso-joule");
    if (!svg) return;
    svg.innerHTML = "";

    svg.appendChild(el("text", { x: 4, y: 15, fill: "var(--fg)", "font-size": 11.3, "font-weight": 700 }, "A. 功率–耗时双对数等焦耳图（Iso-Joule Map）与 K3 等能耗平衡阈值"));
    svg.appendChild(el("text", { x: 4, y: 29, fill: "var(--fg-muted)", "font-size": 9.5 }, "虚线为均功 × P50 等值线。标签为独立实测能耗；A100 → NX 箭头按实测焦耳着色，绿色节能，红色增耗。"));

    const left = 48, right = 504, top = 46, bot = 328;
    const W = right - left, H = bot - top;
    // X: log10(ms) from -0.6 (0.25 ms) to 6.25 (1,778 s)
    // Y: log10(W)  from -1.35 (0.045 W) to 2.68 (478 W)
    const minLX = -0.6, maxLX = 6.25;
    const minLY = -1.35, maxLY = 2.68;
    const xOf = ms => left + ((Math.log10(ms) - minLX) / (maxLX - minLX)) * W;
    const yOf = w => bot - ((Math.log10(w) - minLY) / (maxLY - minLY)) * H;

    // Clip path for diagonal iso-joule lines
    const defs = el("defs");
    const cp = el("clipPath", { id: "clip-iso-plot" });
    cp.appendChild(el("rect", { x: left, y: top, width: W, height: H, rx: 4 }));
    defs.appendChild(cp);
    svg.appendChild(defs);

    const gPlot = el("g", { "clip-path": "url(#clip-iso-plot)" });

    // Iso-Energy Contours: E (Joules) = P (W) * (ms / 1000) => P = 1000 * E / ms
    const isoLevels = [
      { e: 0.01, lbl: "0.01 J" },
      { e: 0.1,  lbl: "0.1 J" },
      { e: 1.0,  lbl: "1 J" },
      { e: 10.0, lbl: "10 J" },
      { e: 100.0, lbl: "100 J" },
      { e: 1000.0, lbl: "1 kJ" }
    ];
    isoLevels.forEach(iso => {
      const ms1 = Math.pow(10, minLX), ms2 = Math.pow(10, maxLX);
      const w1 = (1000 * iso.e) / ms1, w2 = (1000 * iso.e) / ms2;
      gPlot.appendChild(el("line", {
        x1: xOf(ms1), y1: yOf(w1), x2: xOf(ms2), y2: yOf(w2),
        stroke: "var(--hairline-strong)", "stroke-width": 1, "stroke-dasharray": "3,3"
      }));
      gPlot.appendChild(el("text", {
        x: xOf(1000 * iso.e / 1.5), y: yOf(1.5), class: "halo", "text-anchor": "middle",
        fill: "var(--fg-muted)", "font-size": 8.6, "font-family": "var(--mono)"
      }, iso.lbl));
    });
    svg.appendChild(gPlot);

    // Axes & Grid
    [[1, "1ms"], [10, "10ms"], [100, "100ms"], [1000, "1s"], [10000, "10s"], [100000, "100s"], [1000000, "1000s"]].forEach(([ms, lbl]) => {
      const x = xOf(ms);
      svg.appendChild(el("line", { x1: x, y1: top, x2: x, y2: bot, stroke: "var(--grid-subtle)", "stroke-width": 0.75 }));
      svg.appendChild(el("text", { x, y: bot + 14, "text-anchor": "middle", fill: "var(--fg-muted)", "font-size": 9.1, "font-family": "var(--mono)" }, lbl));
    });
    [[0.1, "0.1W"], [1, "1W"], [10, "10W"], [100, "100W"], [300, "300W"]].forEach(([w, lbl]) => {
      const y = yOf(w);
      svg.appendChild(el("line", { x1: left, y1: y, x2: right, y2: y, stroke: "var(--grid-subtle)", "stroke-width": 0.75 }));
      svg.appendChild(el("text", { x: left - 5, y: y + 3.2, "text-anchor": "end", fill: "var(--fg-muted)", "font-size": 9.1, "font-family": "var(--mono)" }, lbl));
    });
    svg.appendChild(el("rect", { x: left, y: top, width: W, height: H, fill: "none", stroke: "var(--hairline-strong)", "stroke-width": 1 }));
    svg.appendChild(el("text", { x: left + 8, y: bot - 7, fill: "var(--fg-muted)", "font-size": 8.7 }, "K3 空心菱形为等能耗阈值，板级功率 N/A"));

    // 1. Iso-Joule Trajectories from A100 Measured Point to K3 Break-Even Threshold Peq = E_A100 / (k3Ms/1000)
    const k3LabelPos = {
      "sonic_cuda": { dx: 7, dy: 20, anc: "start", txt: "K3 SONIC Peq=9.21W" },
      "ffs_pt16":   { dx: 0, dy: -8, anc: "middle", txt: "K3 FFS Peq=0.46W" },
      "easg_b1":    { dx: -7, dy: -7, anc: "end", txt: "K3 EASG Peq=0.21W" },
      "da3_bf16":   { dx: -7, dy: 12, anc: "end", txt: "K3 DA3 Peq=0.076W" }
    };

    A100_NVML.filter(r => r.k3Ms !== null).forEach(r => {
      const peqW = r.j / (r.k3Ms / 1000.0);
      const x1 = xOf(r.ms), y1 = yOf(r.avgW);
      const x2 = xOf(r.k3Ms), y2 = yOf(peqW);
      svg.appendChild(el("line", {
        x1, y1, x2, y2,
        stroke: peqW >= 5.0 ? "var(--ok)" : "var(--k3)",
        "stroke-width": 1.35, "stroke-dasharray": "3.5,2.5", "stroke-opacity": 0.82
      }));
      const d = el("polygon", {
        points: `${x2},${y2 - 5.2} ${x2 + 5.2},${y2} ${x2},${y2 + 5.2} ${x2 - 5.2},${y2}`,
        fill: "var(--surface-solid)", stroke: peqW >= 5.0 ? "var(--ok)" : "var(--k3)", "stroke-width": 1.8
      });
      bindTip(d, `${r.id} · SpacemiT K3 等焦耳平衡阈值 Peq`, `A100 NVML 实测单次能耗: ${r.j.toFixed(3)} J\nK3 实测单次耗时: ${r.k3Ms < 1000 ? r.k3Ms.toFixed(2) + " ms" : (r.k3Ms / 1000).toFixed(2) + " s"}\n精确等焦耳平衡功率 Peq = E_A100 / t_K3 = ${peqW < 1 ? peqW.toFixed(3) : peqW.toFixed(2)} W\n物理含义: K3 整板功耗低于 ${peqW < 1 ? peqW.toFixed(2) : peqW.toFixed(1)} W 时单次推理焦耳数才低于 A100（K3 主板无电流计，不虚构实测瓦数）`);
      svg.appendChild(d);
      const lp = k3LabelPos[r.key];
      if (lp) {
        svg.appendChild(el("text", {
          x: x2 + lp.dx, y: y2 + lp.dy, "text-anchor": lp.anc, class: "halo",
          fill: peqW >= 5.0 ? "var(--ok)" : "var(--k3)", "font-size": 8.8, "font-family": "var(--mono)", "font-weight": 700
        }, lp.txt));
      }
    });

    // Energy counters and P50 × mean power have different sampling windows.
    for (const key of ["sonic_cuda", "pi05_n50", "vggt_1b"]) {
      const a = A100_NVML.find(r => r.key === key);
      const n = NX_INA3221.find(r => r.id === a.id);
      const x1 = xOf(a.ms), y1 = yOf(a.avgW), x2 = xOf(n.ms), y2 = yOf(n.w);
      const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
      const length = Math.hypot(x2 - x1, y2 - y1) - 6;
      const color = n.j < a.j ? "var(--ok)" : "var(--err)";
      const arrow = el("g", { transform: `translate(${x1} ${y1}) rotate(${angle})`, opacity: 0.78, "pointer-events": "none" });
      arrow.appendChild(el("line", { x1: 5, x2: length - 4, y1: 0, y2: 0, stroke: color, "stroke-width": 1.35 }));
      arrow.appendChild(el("path", { d: `M ${length} 0 l -6 -3 v 6 Z`, fill: color }));
      svg.appendChild(arrow);
    }
    const nxShowLbl = {
      "L3-1": [0, 18, "start", "NX Pink 5.6mJ"],
      "L4-1": [-6, -5, "end", "NX SONIC 0.100J"],
      "L2-3": [0, 17, "middle", "NX π₀.₅ 58.2J"],
      "L1-2": [8, 3, "start", "NX VGGT 471.7J"]
    };
    NX_INA3221.forEach(n => {
      const xn = xOf(n.ms), yn = yOf(n.w);
      const sq = el("rect", {
        x: xn - 3.3, y: yn - 3.3, width: 6.6, height: 6.6, rx: 1.4,
        fill: "var(--nx, #5b4b8a)", stroke: "var(--halo-bg)", "stroke-width": 1.2
      });
      bindTip(sq, `${n.id} ${n.lbl} · Orin NX 16GB (INA3221 实测)`, `实测 P50 耗时: ${n.ms < 1000 ? n.ms.toFixed(2) + " ms" : (n.ms / 1000).toFixed(2) + " s"}\nINA3221 全 SoC 模组均功 VDD_IN: ${f2(n.w)} W (峰值 ${f2(n.peakW)} W)\n${Number.isFinite(n.cpuGpuW) && Number.isFinite(n.socW) ? `分轨: CPU/GPU/CV ${f2(n.cpuGpuW)} W · SoC ${f2(n.socW)} W\n` : ""}单次推理实测焦耳: ${Number.isFinite(n.j) ? (n.j < 1 ? n.j.toFixed(4) : n.j.toFixed(2)) : "—"} J · 峰值温度 ${f2(n.tempC, 1)}°C`);
      svg.appendChild(sq);
      if (nxShowLbl[n.id]) {
        const [dx, dy, anchor, text] = nxShowLbl[n.id];
        svg.appendChild(el("text", {
          x: xn + dx, y: yn + dy, "text-anchor": anchor, class: "halo",
          fill: "var(--nx, #5b4b8a)", "font-size": 8.4, "font-family": "var(--mono)", "font-weight": 660
        }, text));
      }
    });

    // 2b. Dynamic AGX Orin 64GB Points: ONLY plotted if actually measured in BENCH_DATA (zero unmeasured points!)
    if (algos.some(a => a.agxMs > 0 && a.agxPowerW > 0)) {
      svg.appendChild(el("text", { x: 500, y: 62, "text-anchor": "end", "font-size": 9, fill: "var(--agx)" }, "◆ AGX 64G"));
      algos.forEach(a => {
        if (typeof a.agxMs === "number" && a.agxMs > 0 && typeof a.agxPowerW === "number" && a.agxPowerW > 0) {
          const xa = xOf(a.agxMs), ya = yOf(a.agxPowerW);
          const dm = el("polygon", {
            points: `${xa},${ya - 4.2} ${xa + 4.2},${ya} ${xa},${ya + 4.2} ${xa - 4.2},${ya}`,
            fill: "var(--agx, #3b6e52)", stroke: "var(--halo-bg)", "stroke-width": 1.2
          });
          bindTip(dm, `${a.id} ${a.shortName} · AGX Orin 64GB (INA3221 实测)`, `实测 P50: ${f2(a.agxMs)} ms\nINA3221 全 SoC 实测均功: ${f2(a.agxPowerW)} W\n单次推理能耗: ${Number.isFinite(a.agxEnergyJ) ? a.agxEnergyJ.toFixed(3) + " J" : "N/A"}`);
          svg.appendChild(dm);
        }
      });
    }

    // 3. Plot A100 NVML Measured Points + Peak Power Whiskers
    const a100Lbl = {
      sonic_cuda: { dx: 7, dy: 3, anc: "start", t: "SONIC 0.137J" },
      ffs_pt16: { dx: -7, dy: -4, anc: "end", t: "FFS PT16 17.4J" },
      pi05_n50: { dx: -8, dy: 8, anc: "end", t: "π₀.₅ 84.0J" },
      vggt_1b: { dx: 8, dy: 1, anc: "start", t: "VGGT 341.8J" },
      ffs_onnx: { dx: 27, dy: 2, anc: "start", t: "FFS ONNX 99.8J" }
    };
    A100_NVML.filter(r => r.key !== "easg_10w" && r.key !== "pi05_n5").forEach(r => {
      const x = xOf(r.ms), y = yOf(r.avgW), yPk = yOf(r.peakW);
      const g = el("g");
      g.appendChild(el("line", { x1: x, y1: y, x2: x, y2: yPk, stroke: "var(--a100)", "stroke-width": 1.15, "stroke-opacity": 0.65 }));
      g.appendChild(el("line", { x1: x - 2.4, y1: yPk, x2: x + 2.4, y2: yPk, stroke: "var(--a100)", "stroke-width": 1.15 }));
      g.appendChild(el("circle", { cx: x, cy: y, r: 4.3, fill: "var(--a100)", stroke: "var(--halo-bg)", "stroke-width": 1.4 }));
      bindTip(g, `${r.id} ${r.lbl} · NVIDIA A100 (NVML 实测)`, `P50 耗时: ${r.ms.toFixed(2)} ms\n待机/平均/瞬态峰值功率: ${r.idleW === null ? "— / " : r.idleW.toFixed(1) + " / "}${r.avgW.toFixed(1)} / ${r.peakW.toFixed(1)} W\n硬件能量寄存器单次焦耳: ${r.j < 1 ? r.j.toFixed(4) : r.j.toFixed(2)} J/inf (${r.hzw.toFixed(4)} Hz/W)\nGPU 核心/HBM2e 峰值温度: ${r.corePeakC.toFixed(0)}°C / ${r.hbmPeakC.toFixed(0)}°C`);
      svg.appendChild(g);
      const lp = a100Lbl[r.key];
      if (lp) {
        svg.appendChild(el("text", {
          x: x + lp.dx, y: y + lp.dy, "text-anchor": lp.anc, class: "halo",
          fill: "var(--a100)", "font-size": 8.6, "font-family": "var(--mono)", "font-weight": 670
        }, lp.t));
      }
    });

    // Bottom Compact Legend
    const ly = 366;
    svg.appendChild(el("circle", { cx: 14, cy: ly - 3.5, r: 4, fill: "var(--a100)" }));
    svg.appendChild(el("text", { x: 23, y: ly, fill: "var(--fg-sec)", "font-size": 9.5 }, "A100 NVML 实测 (竖须为瞬态峰值 W)"));
    svg.appendChild(el("polygon", { points: `212,${ly - 8} 216.5,${ly - 3.5} 212,${ly + 1} 207.5,${ly - 3.5}`, fill: "var(--surface-solid)", stroke: "var(--k3)", "stroke-width": 1.7 }));
    svg.appendChild(el("text", { x: 222, y: ly, fill: "var(--fg-sec)", "font-size": 9.5 }, "K3 等焦耳阈值 Peq"));
    svg.appendChild(el("rect", { x: 332, y: ly - 6.8, width: 6.6, height: 6.6, rx: 1.3, fill: "var(--nx, #5b4b8a)" }));
    svg.appendChild(el("text", { x: 344, y: ly, fill: "var(--fg-sec)", "font-size": 9.5 }, "Orin NX 整板 INA3221"));
  }

  function renderPowerDecomposition() {
    const svg = document.getElementById("chart-power-decomp");
    if (!svg) return;
    svg.innerHTML = "";

    svg.appendChild(el("text", { x: 4, y: 15, fill: "var(--fg)", "font-size": 11.3, "font-weight": 700 }, "B. A100 板级三层功率拆解（待机 + 动态 + 瞬态峰值）与跨芯单次焦耳对比"));
    svg.appendChild(el("text", { x: 4, y: 29, fill: "var(--fg-muted)", "font-size": 9.5 }, "浅色为待机功率，深色为动态增量，菱形为峰值。SONIC 缺待机记录，仅显示均功与峰值。"));

    const rows = [
      { key: "sonic_cuda", agxId: "L4-1", lbl: "L4-1 SONIC (CUDA)", nxJ: 0.1001, nxW: 15.9, peq: "K3 Peq 9.21W" },
      { key: "ffs_pt16",   agxId: "L1-1", lbl: "L1-1 FFS (PT FP16)", nxJ: 41.693, nxW: 22.7, peq: "K3 Peq 0.46W" },
      { key: "pi05_n5",    lbl: "L2-3 π₀.₅ (n=5)", nxJ: null,   nxW: null, peq: "总任务能耗更高" },
      { key: "ling_bf16",  agxId: "L2-2", lbl: "L2-2 LingBot (BF16)", nxJ: null,   nxW: null, peq: "省电 2.73×" },
      { key: "da3_bf16",   agxId: "L1-3", lbl: "L1-3 DA3 (30 景)",    nxJ: 78.012, nxW: 22.3, peq: "K3 Peq 0.076W" },
      { key: "pi05_n50",   agxId: "L2-3", lbl: "L2-3 π₀.₅ (n=50)",    nxJ: 58.179, nxW: 15.1, peq: "NX 省 30.7%" },
      { key: "ffs_onnx",   lbl: "L1-1 FFS (ONNX)",     nxJ: null,   nxW: null, peq: "慢致高 5.75×J" },
      { key: "ling_fp32",  lbl: "L2-2 LingBot (FP32)", nxJ: null,   nxW: null, peq: "29.2G 显存" },
      { key: "easg_b1",    agxId: "L2-1", lbl: "L2-1 EASG (solo B=1 · 2,525 ms / 214.6 J)",nxJ: 168.29, nxW: 14.0, peq: "K3 Peq 0.21W" },
      { key: "vggt_1b",    agxId: "L1-2", lbl: "L1-2 VGGT-1B (30景)", nxJ: 471.72, nxW: 21.0, peq: "NX 反高1.38×" }
    ];

    const pLeft = 122, pRight = 276, pW = pRight - pLeft, maxWatt = 385;
    const jLeft = 292, jRight = 418, jW = jRight - jLeft;
    const top = 59, rowH = 28.5;
    const minLJ = -1.15, maxLJ = 2.75;
    const xW = w => pLeft + (Math.min(w, maxWatt) / maxWatt) * pW;
    const xJ = j => jLeft + ((Math.log10(Math.max(j, 0.075)) - minLJ) / (maxLJ - minLJ)) * jW;

    svg.appendChild(el("text", { x: (pLeft + pRight) / 2, y: top - 16, "text-anchor": "middle", fill: "var(--a100)", "font-size": 9.2, "font-weight": 680 }, "功率拆解 (0–385 W)"));
    svg.appendChild(el("text", { x: (jLeft + jRight) / 2, y: top - 16, "text-anchor": "middle", fill: "var(--k3)", "font-size": 9.2, "font-weight": 680 }, "单次焦耳 (Log₁₀ J/inf)"));

    [0, 100, 200, 300].forEach(wv => {
      const x = xW(wv);
      svg.appendChild(el("line", { x1: x, y1: top - 3, x2: x, y2: top + rows.length * rowH, stroke: "var(--grid-subtle)", "stroke-dasharray": wv ? "2,2" : "none" }));
      svg.appendChild(el("text", { x, y: top - 5, "text-anchor": "middle", fill: "var(--fg-muted)", "font-size": 8.4, "font-family": "var(--mono)" }, wv + "W"));
    });
    [[0.1, "0.1J"], [1, "1J"], [10, "10J"], [100, "100J"]].forEach(([jv, lbl]) => {
      const x = xJ(jv);
      svg.appendChild(el("line", { x1: x, y1: top - 3, x2: x, y2: top + rows.length * rowH, stroke: "var(--grid-subtle)", "stroke-dasharray": "2,2" }));
      svg.appendChild(el("text", { x, y: top - 5, "text-anchor": "middle", fill: "var(--fg-muted)", "font-size": 8.4, "font-family": "var(--mono)" }, lbl));
    });

    rows.forEach((cfg, i) => {
      const r = A100_NVML.find(x => x.key === cfg.key);
      const y = top + i * rowH, cy = y + rowH / 2;
      if (i > 0) svg.appendChild(el("line", { x1: 4, y1: y, x2: 516, y2: y, stroke: "var(--grid-subtle)", "stroke-width": 0.7 }));
      svg.appendChild(el("text", { x: pLeft - 6, y: cy + 3.4, "text-anchor": "end", fill: "var(--fg)", "font-size": 9.6, "font-weight": 630 }, cfg.lbl));

      const g = el("g");
      // Stacked A100 Idle + Active Delta + Peak Whisker
      const idleW = r.idleW === null ? 0 : r.idleW;
      const wIdle = xW(idleW) - pLeft;
      const wAvg = xW(r.avgW) - pLeft;
      const xPk = xW(r.peakW);

      if (wIdle > 0) {
        g.appendChild(el("rect", { x: pLeft, y: cy - 5.5, width: wIdle, height: 7.5, rx: 1.2, fill: "var(--a100-alt)", "fill-opacity": 0.55 }));
        g.appendChild(el("rect", { x: pLeft + wIdle, y: cy - 5.5, width: Math.max(2, wAvg - wIdle), height: 7.5, rx: 1.2, fill: "var(--a100)" }));
      } else {
        g.appendChild(el("rect", { x: pLeft, y: cy - 5.5, width: wAvg, height: 7.5, rx: 1.2, fill: "var(--a100)" }));
      }
      g.appendChild(el("line", { x1: pLeft + wAvg, y1: cy - 1.75, x2: xPk, y2: cy - 1.75, stroke: "var(--k3)", "stroke-width": 1.2 }));
      g.appendChild(el("polygon", { points: `${xPk},${cy - 4.4} ${xPk + 2.6},${cy - 1.75} ${xPk},${cy + 0.9} ${xPk - 2.6},${cy - 1.75}`, fill: "var(--k3)" }));

      // Optional Edge INA3221 sub-bar underneath
      if (cfg.nxW !== null) {
        g.appendChild(el("rect", { x: pLeft, y: cy + 3.5, width: Math.max(3, xW(cfg.nxW) - pLeft), height: 3.8, rx: 1, fill: "var(--nx, #5b4b8a)" }));
      }

      // Optional Jetson AGX Orin 64GB INA3221 sub-bar (measured, from BENCH_DATA)
      const agxRow = cfg.agxId ? algos.find(x => x.id === cfg.agxId) : null;
      const agxOk = !!agxRow && Number.isFinite(agxRow.agxPowerW) && agxRow.agxPowerW > 0 && Number.isFinite(agxRow.agxEnergyJ) && agxRow.agxEnergyJ > 0;
      if (agxOk) {
        g.appendChild(el("rect", { x: pLeft, y: cy + 7.6, width: Math.max(3, xW(agxRow.agxPowerW) - pLeft), height: 3.2, rx: 1, fill: "var(--agx, #3b6e52)" }));
        g.appendChild(el("rect", { x: jLeft, y: cy + 7.6, width: Math.max(3, xJ(agxRow.agxEnergyJ) - jLeft), height: 3.2, rx: 1, fill: "var(--agx, #3b6e52)" }));
      }

      // Track 2: Joule Bars (A100 vs Edge INA3221)
      const wJA = Math.max(3, xJ(r.j) - jLeft);
      g.appendChild(el("rect", { x: jLeft, y: cy - 5.5, width: wJA, height: 7.2, rx: 1.2, fill: r.j < 1 ? "var(--ok)" : (r.j > 110 ? "var(--k3)" : "var(--a100)") }));
      if (cfg.nxJ !== null) {
        const wJN = Math.max(3, xJ(cfg.nxJ) - jLeft);
        const edgeHigher = cfg.nxJ > r.j;
        g.appendChild(el("rect", { x: jLeft, y: cy + 3.2, width: wJN, height: 4.2, rx: 1, fill: edgeHigher ? "var(--err)" : "var(--nx, #5b4b8a)" }));
      }

      const deltaStr = r.idleW === null ? `平均 ${r.avgW.toFixed(1)} W` : `待机 ${r.idleW.toFixed(1)} W + 动态增量 ${(r.avgW - r.idleW).toFixed(1)} W = 平均 ${r.avgW.toFixed(1)} W`;
      const nxStr = cfg.nxJ !== null ? `\n边缘 INA3221 (Orin NX 实测): ${cfg.nxW.toFixed(1)} W → ${cfg.nxJ < 1 ? cfg.nxJ.toFixed(4) : cfg.nxJ.toFixed(2)} J (${cfg.nxJ > r.j ? "反高 " + (cfg.nxJ / r.j).toFixed(2) + "×" : "省电 " + (r.j / cfg.nxJ).toFixed(2) + "×"})` : "";
      const agxStr = agxOk ? `\nJetson AGX Orin 64GB (INA3221 全 SoC 实测): ${f2(agxRow.agxPowerW, 1)} W → ${agxRow.agxEnergyJ < 1 ? agxRow.agxEnergyJ.toFixed(4) : agxRow.agxEnergyJ.toFixed(2)} J` : "";
      bindTip(g, `${r.id} · 硬件功率拆解与单次焦耳`, `A100 NVML GPU 整卡: ${deltaStr}\n瞬态峰值功率: ${r.peakW.toFixed(1)} W · GPU 占空比 ${r.utilPct}%\nA100 单次推理能耗: ${r.j < 1 ? r.j.toFixed(4) : r.j.toFixed(2)} J (${r.hzw.toFixed(4)} Hz/W)${nxStr}${agxStr}\n跨芯标注: ${cfg.key === "pi05_n5" ? "单次 chunk 能耗 31.51 J vs 84.00 J（20 回合调用 1025 vs 123 次，总任务能耗更高）" : cfg.peq}`);
      svg.appendChild(g);

      const jTxt = r.j < 1 ? `${r.j.toFixed(2)}J` : `${r.j.toFixed(1)}J`;
      svg.appendChild(el("text", { x: jRight + 6, y: cy - 0.5, fill: "var(--fg)", "font-size": 8.9, "font-family": "var(--mono)", "font-weight": 670 }, `${r.avgW.toFixed(0)}W · ${jTxt}`));
      svg.appendChild(el("text", { x: jRight + 6, y: cy + 9.5, fill: cfg.peq.includes("Peq 9.21") || cfg.peq.includes("省") ? "var(--ok)" : (cfg.peq.includes("反高") || cfg.peq.includes("慢致高") ? "var(--err)" : "var(--fg-muted)"), "font-size": 8.2, "font-family": "var(--mono)", "font-weight": 630 }, cfg.peq));
    });

    const ly = 366;
    svg.appendChild(el("rect", { x: 8, y: ly - 7, width: 9, height: 5.5, rx: 1, fill: "var(--a100-alt)", "fill-opacity": 0.6 }));
    svg.appendChild(el("text", { x: 20, y: ly - 1.5, fill: "var(--fg-sec)", "font-size": 9.1 }, "A100 待机 W"));
    svg.appendChild(el("rect", { x: 88, y: ly - 7, width: 9, height: 5.5, rx: 1, fill: "var(--a100)" }));
    svg.appendChild(el("text", { x: 100, y: ly - 1.5, fill: "var(--fg-sec)", "font-size": 9.1 }, "+ 动态 ΔW"));
    svg.appendChild(el("polygon", { points: `162,${ly - 7.5} 165.5,${ly - 4.2} 162,${ly - 1} 158.5,${ly - 4.2}`, fill: "var(--k3)" }));
    svg.appendChild(el("text", { x: 169, y: ly - 1.5, fill: "var(--fg-sec)", "font-size": 9.1 }, "瞬态峰值 W"));
    svg.appendChild(el("rect", { x: 238, y: ly - 6.5, width: 9, height: 4.2, rx: 1, fill: "var(--nx, #5b4b8a)" }));
    svg.appendChild(el("text", { x: 251, y: ly - 1.5, fill: "var(--fg-sec)", "font-size": 9.1 }, "NX 细条（红色=耗能高于 A100）"));
    svg.appendChild(el("rect", { x: 392, y: ly - 6.5, width: 9, height: 4.2, rx: 1, fill: "var(--agx, #3b6e52)" }));
    svg.appendChild(el("text", { x: 405, y: ly - 1.5, fill: "var(--fg-sec)", "font-size": 9.1 }, "AGX 64G 底条"));
  }

  function tempHeatFill(c) {
    // Perceptual warm-stone -> amber -> burnt-terracotta scale for 53..71 °C
    const t = Math.max(0, Math.min(1, (c - 53) / 18));
    const alpha = (0.10 + t * 0.52).toFixed(3);
    return t < 0.38
      ? `rgba(45, 106, 84, ${(0.09 + t * 0.22).toFixed(3)})`
      : (t < 0.68 ? `rgba(181, 118, 48, ${(0.14 + t * 0.34).toFixed(3)})` : `rgba(181, 88, 59, ${alpha})`);
  }

  function renderK3ThermalMatrix() {
    const svg = document.getElementById("chart-k3-thermal-matrix");
    if (!svg) return;
    svg.innerHTML = "";

    svg.appendChild(el("text", { x: 4, y: 15, fill: "var(--fg)", "font-size": 11.3, "font-weight": 700 }, "A. SpacemiT K3 片上 7 温区实测硅片热力图（tz0–tz6 · °C）与风扇转速"));
    svg.appendChild(el("text", { x: 4, y: 29, fill: "var(--fg-muted)", "font-size": 9.5 }, "63 个读数来自 thermal_zone0–6，满载时 X100 全程保持 2.20 GHz。"));

    const left = 136, cellW = 39.5, cellH = 27.2, top = 60;
    K3_ZONES_META.forEach((z, zi) => {
      const cx = left + zi * cellW + cellW / 2;
      svg.appendChild(el("text", { x: cx, y: top - 16, "text-anchor": "middle", fill: "var(--fg-muted)", "font-size": 8.4, "font-family": "var(--mono)", "font-weight": 650 }, z.short));
      svg.appendChild(el("text", { x: cx, y: top - 5, "text-anchor": "middle", fill: "var(--fg)", "font-size": 8.7, "font-weight": 660 }, z.sub));
    });
    svg.appendChild(el("text", { x: left + 7 * cellW + 8, y: top - 5, fill: "var(--fg-muted)", "font-size": 8.7, "font-weight": 660 }, "PWM 风扇 · 负载"));

    K3_THERMAL_ROWS.forEach((r, ri) => {
      const y = top + ri * cellH;
      svg.appendChild(el("text", { x: left - 7, y: y + 18.5, "text-anchor": "end", fill: r.id === "IDLE" ? "var(--fg-muted)" : "var(--fg)", "font-size": 9.6, "font-weight": r.id === "IDLE" ? 560 : 640 }, r.lbl));

      r.zones.forEach((tc, zi) => {
        const x = left + zi * cellW;
        const isRowMax = tc === r.peakC && r.id !== "IDLE";
        const g = el("g");
        g.appendChild(el("rect", {
          x: x + 1.5, y: y + 1.8, width: cellW - 3, height: cellH - 3.6, rx: 4.5,
          fill: tempHeatFill(tc),
          stroke: isRowMax ? "var(--k3)" : "var(--hairline)",
          "stroke-width": isRowMax ? 1.35 : 0.7
        }));
        g.appendChild(el("text", {
          x: x + cellW / 2, y: y + 18.8, "text-anchor": "middle",
          fill: tc >= 66 ? "var(--k3)" : "var(--fg)",
          "font-size": 9.5, "font-family": "var(--mono)", "font-weight": isRowMax ? 750 : 620
        }, `${tc}°`));
        bindTip(g, `${r.lbl} · ${K3_ZONES_META[zi].short}:${K3_ZONES_META[zi].sub}`, `该温区实测峰值: ${Number.isFinite(tc) ? tc.toFixed(1) : "—"} °C\n全片最高温区: ${f2(r.peakC, 1)} °C (均温 ${f2(r.meanC)} °C)\nPWM 风扇最高转速: ${r.fanRpm} RPM\nCPU 占空比: ${Number.isFinite(r.cpuPct) ? r.cpuPct + "%" : "—"} · ${r.id === "L4-2" ? "CPU 平均 2,000 MHz (1T 闭环)" : "未观测到降频 (throttled=null)"}`);
        svg.appendChild(g);
      });

      const fanCol = r.fanRpm > 3200 ? "var(--k3)" : "var(--ok)";
      const loadStr = r.id === "IDLE" ? "2.2G 待机" : (Number.isFinite(r.cpuPct) ? `${r.cpuPct.toFixed(0)}% CPU` : "1T 闭环");
      svg.appendChild(el("text", {
        x: left + 7 * cellW + 8, y: y + 14.2,
        fill: fanCol, "font-size": 8.9, "font-family": "var(--mono)", "font-weight": 670
      }, `${r.fanRpm} RPM`));
      svg.appendChild(el("text", {
        x: left + 7 * cellW + 8, y: y + 24.5,
        fill: "var(--fg-muted)", "font-size": 8.3, "font-family": "var(--mono)"
      }, loadStr));
    });

    svg.appendChild(el("text", { x: 4, y: 366, fill: "var(--fg-muted)", "font-size": 8.9, "font-family": "var(--mono)" }, "8T 满载时 tz3 达 68–70 °C。SONIC 使用 IME2 时，tz3 与 tz5 均为 64 °C。"));
  }

  function renderCrossThermalComparison() {
    const svg = document.getElementById("chart-cross-thermal");
    if (!svg) return;
    svg.innerHTML = "";

    svg.appendChild(el("text", { x: 4, y: 15, fill: "var(--fg)", "font-size": 11.3, "font-weight": 700 }, "B. 跨芯片实测峰值温度横向对比（A100 核心/HBM2e · EPYC · K3 · Orin NX）"));
    svg.appendChild(el("text", { x: 4, y: 29, fill: "var(--fg-muted)", "font-size": 9.5 }, "各平台独立采样，空白表示缺少温度记录。K3 峰值 70 °C，距 85 °C 降频线 15 °C。"));

    const items = [
      { lbl: "L1-1 FFS 双目",    aCore: 58.0, aHbm: 67.0, k3: 70.0, nx: 69.1, isCpu: false },
      { lbl: "L1-2 VGGT-1B",     aCore: 58.0, aHbm: 66.0, k3: null, nx: 70.7, isCpu: false },
      { lbl: "L1-3 DA3-BASE",    aCore: 51.0, aHbm: 62.0, k3: 68.0, nx: 70.1, isCpu: false },
      { lbl: "L2-1 EASG 0.8B",   aCore: 45.0, aHbm: 58.0, k3: 68.0, nx: 60.7, isCpu: false },
      { lbl: "L2-2 LingBot",     aCore: 51.0, aHbm: 62.0, k3: null, nx: null, isCpu: false },
      { lbl: "L2-3 π₀.₅ (n=50)", aCore: 45.0, aHbm: 57.0, k3: null, nx: 62.3, isCpu: false },
      { lbl: "L4-1 GEAR-SONIC",  aCore: 41.0, aHbm: 55.0, k3: 64.0, nx: 59.2, isCpu: false },
      { lbl: "L3-1 Pink daqp",   aCore: 54.4, aHbm: null, k3: 59.0, nx: 55.5, isCpu: true },
      { lbl: "L3-2 PolicyIK",    aCore: 55.3, aHbm: null, k3: 59.0, nx: 55.8, isCpu: true },
      { lbl: "L3-3 OSCBF",       aCore: 52.5, aHbm: null, k3: null, nx: 55.3, isCpu: true },
      { lbl: "L4-2 Unitree G1",  aCore: 54.1, aHbm: null, k3: 58.0, nx: 57.3, isCpu: true },
      { lbl: "L4-3 OpenLoong",   aCore: 53.9, aHbm: null, k3: 59.0, nx: 56.7, isCpu: true }
    ];

    const agxTemps = new Map(algos.filter(a => Number.isFinite(a.agxTempC) && a.agxTempC > 0).map(a => [a.id, a.agxTempC]));
    for (const a of algos) {
      if (agxTemps.has(a.id) && !items.some(it => it.lbl.startsWith(a.id))) {
        items.push({ lbl: `${a.id} ${a.shortName.replace("Stanford ", "").split(" (")[0]}`, aCore: null, aHbm: null, k3: null, nx: null });
      }
    }
    const left = 118, right = 426, W = right - left, top = 52, rowH = 285 / items.length;
    const minT = Math.min(35, ...agxTemps.values()), maxT = Math.max(88, ...agxTemps.values());
    const xT = c => left + ((c - minT) / (maxT - minT)) * W;

    [40, 50, 60, 70, 83].forEach(tv => {
      const x = xT(tv), isLim = tv === 83;
      svg.appendChild(el("line", {
        x1: x, y1: top - 4, x2: x, y2: top + items.length * rowH,
        stroke: isLim ? "var(--err)" : "var(--grid-subtle)",
        "stroke-width": isLim ? 1.4 : 0.8,
        "stroke-dasharray": isLim ? "4,2" : "2,2"
      }));
      svg.appendChild(el("text", {
        x, y: top - 6, "text-anchor": "middle",
        fill: isLim ? "var(--err)" : "var(--fg-muted)",
        "font-size": 8.5, "font-family": "var(--mono)", "font-weight": isLim ? 680 : 520
      }, isLim ? "83°C 降频线" : `${tv}°C`));
    });

    items.forEach((it, i) => {
      const y = top + i * rowH, cy = y + rowH / 2;
      if (i > 0) svg.appendChild(el("line", { x1: 4, y1: y, x2: 516, y2: y, stroke: "var(--grid-subtle)", "stroke-width": 0.7 }));
      svg.appendChild(el("text", { x: left - 7, y: cy + 3.4, "text-anchor": "end", fill: "var(--fg)", "font-size": 9.6, "font-weight": 630 }, it.lbl));

      const g = el("g");
      const agx = agxTemps.get(it.lbl.slice(0, 4)) ?? null;
      const vals = [it.aCore, it.aHbm, it.k3, it.nx, agx].filter(v => v !== null);
      if (vals.length > 1) {
        g.appendChild(el("line", {
          x1: xT(Math.min(...vals)), y1: cy, x2: xT(Math.max(...vals)), y2: cy,
          stroke: "var(--hairline-strong)", "stroke-width": 1.6
        }));
      }
      // A100 GPU Core or EPYC Tctl
      if (it.aCore !== null) g.appendChild(el("circle", { cx: xT(it.aCore), cy, r: 4.0, fill: "var(--a100)", stroke: "var(--halo-bg)", "stroke-width": 1.2 }));
      // A100 HBM2e Peak Temp (hollow teal ring)
      if (it.aHbm !== null) {
        g.appendChild(el("circle", { cx: xT(it.aHbm), cy, r: 3.7, fill: "var(--surface-solid)", stroke: "var(--a100)", "stroke-width": 1.6 }));
      }
      // Orin NX Peak Temp
      if (it.nx !== null) {
        const xn = xT(it.nx);
        g.appendChild(el("rect", { x: xn - 3.1, y: cy - 3.1, width: 6.2, height: 6.2, rx: 1.2, fill: "var(--nx, #5b4b8a)", stroke: "var(--halo-bg)", "stroke-width": 1.1 }));
      }
      // SpacemiT K3 Peak Temp
      if (it.k3 !== null) {
        const xk = xT(it.k3);
        g.appendChild(el("polygon", { points: `${xk},${cy - 4.8} ${xk + 4.5},${cy + 3.8} ${xk - 4.5},${cy + 3.8}`, fill: "var(--k3)", stroke: "var(--halo-bg)", "stroke-width": 1.2 }));
      }

      if (agx !== null) {
        const x = xT(agx);
        g.appendChild(el("path", { d: `M ${x} ${cy - 10} l 4 4 -4 4 -4 -4 Z`, fill: "var(--agx)", stroke: "var(--halo-bg)" }));
      }
      const aDesc = it.aCore === null ? "" : it.isCpu ? `EPYC 9554 CPU Tctl: ${f2(it.aCore, 1)} °C` : `A100 GPU 核心: ${f2(it.aCore, 1)} °C · HBM2e 显存: ${f2(it.aHbm, 1)} °C`;
      const kDesc = it.k3 !== null ? `SpacemiT K3 7温区峰值: ${f2(it.k3, 1)} °C (温区平稳, throttled=null)` : "";
      const nDesc = it.nx !== null ? `Orin NX 16GB 峰值: ${f2(it.nx, 1)} °C` : "";
      bindTip(g, `${it.lbl} · 跨平台实测温度`, [aDesc, kDesc, nDesc, agx === null ? "" : `AGX Orin 64GB: ${agx.toFixed(1)} °C`].filter(Boolean).join("\n"));
      svg.appendChild(g);

      const baseT = Number.isFinite(it.aHbm) ? it.aHbm : it.aCore;
      const summary = agx !== null ? `◆ AGX ${f2(agx, 1)}°C` : Number.isFinite(it.k3)
        ? `${f2(baseT, 0)}° vs K3 ${f2(it.k3, 0)}°C`
        : (Number.isFinite(it.aHbm) ? `HBM ${f2(it.aHbm, 0)}°C` : `${f2(it.aCore, 0)}°C`);
      svg.appendChild(el("text", {
        x: right + 5, y: cy + 3.3,
        fill: agx !== null ? "var(--agx)" : it.k3 !== null ? "var(--fg-sec)" : "var(--fg-muted)",
        "font-size": 8.7, "font-family": "var(--mono)", "font-weight": 620
      }, summary));
    });

    const ly = 362;
    svg.appendChild(el("circle", { cx: 12, cy: ly - 3.5, r: 3.8, fill: "var(--a100)" }));
    svg.appendChild(el("text", { x: 20, y: ly, fill: "var(--fg-sec)", "font-size": 9.1 }, "A100核心 / EPYC"));
    svg.appendChild(el("circle", { cx: 118, cy: ly - 3.5, r: 3.5, fill: "var(--surface-solid)", stroke: "var(--a100)", "stroke-width": 1.5 }));
    svg.appendChild(el("text", { x: 126, y: ly, fill: "var(--fg-sec)", "font-size": 9.1 }, "A100 HBM2e 显存"));
    svg.appendChild(el("polygon", { points: `228,${ly - 8} 232.2,${ly + 0.5} 223.8,${ly + 0.5}`, fill: "var(--k3)" }));
    svg.appendChild(el("text", { x: 237, y: ly, fill: "var(--fg-sec)", "font-size": 9.1 }, "SpacemiT K3 峰值"));
    svg.appendChild(el("rect", { x: 338, y: ly - 6.6, width: 6.2, height: 6.2, rx: 1.2, fill: "var(--nx, #5b4b8a)" }));
    svg.appendChild(el("text", { x: 349, y: ly, fill: "var(--fg-sec)", "font-size": 9.1 }, "Orin NX 峰值 (未跑项留空)"));
  }

  function initEnergyThermalSuite() {
    renderIsoJouleMap();
    renderPowerDecomposition();
    renderK3ThermalMatrix();
    renderCrossThermalComparison();

    const title = document.getElementById("energy-stage-title");
    const subtitle = document.getElementById("energy-stage-sub");
    const isoTitle = title.textContent, isoSubtitle = subtitle.textContent;
    document.querySelectorAll("#energy-tabs .seg-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#energy-tabs .seg-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        const mode = btn.getAttribute("data-et");
        const pIso = document.getElementById("energy-pane-iso");
        const pTh = document.getElementById("energy-pane-thermal");
        if (pIso) pIso.style.display = mode === "iso" ? "grid" : "none";
        if (pTh) pTh.style.display = mode === "thermal" ? "grid" : "none";
        title.textContent = mode === "iso" ? isoTitle : "K3 七温区热矩阵与跨平台峰值温度";
        subtitle.textContent = mode === "iso" ? isoSubtitle : "对比 K3 七路传感器、PWM 风扇转速、A100 核心与 HBM2e 显存、EPYC 及边缘模组实测峰值。缺少记录的温区留空。";
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initEnergyThermalSuite);
  } else {
    initEnergyThermalSuite();
  }
})();
