/* =========================================================================
   UNITREE G1 (29-DoF) SUPERMIMIC (单卡A100 4h) VS SUPERMIMIC DYN VS SONIC V1.1
   Dual-Codec (VP9 WebM + H.264 Main@3.1 MP4) Universal Playable Gallery
   ========================================================================= */
(function () {
  "use strict";

  const MEDIA_VER = "?v=13";

  // Probe actual browser / Electron WebView codec decoders synchronously
  const _probe = document.createElement("video");
  const CAN_VP9 = Boolean(
    _probe && _probe.canPlayType && _probe.canPlayType('video/webm; codecs="vp9"') !== ""
  );
  const CAN_H264 = Boolean(
    _probe && _probe.canPlayType && (
      _probe.canPlayType('video/mp4; codecs="avc1.4D401F"') !== "" ||
      _probe.canPlayType('video/mp4; codecs="avc1.42E01E"') !== ""
    )
  );

  function toWebmPath(mp4Path) {
    return mp4Path.replace(/\.mp4(\?.*)?$/i, ".webm");
  }

  function withVer(url) {
    return url.includes("?") ? url : (url + MEDIA_VER);
  }

  // Prefer H.264 MP4 first whenever supported so native "Save video as..." also saves .mp4,
  // while automatically falling back to VP9 WebM on Linux/Electron builds without H.264.
  function primaryVideoUrl(mp4Path) {
    const webmPath = withVer(toWebmPath(mp4Path));
    const mp4Ver = withVer(mp4Path);
    if (CAN_H264) return mp4Ver;
    if (CAN_VP9) return webmPath;
    return mp4Ver;
  }

  function alternateVideoUrl(mp4Path, currentUrl) {
    const webmPath = withVer(toWebmPath(mp4Path));
    const mp4Ver = withVer(mp4Path);
    return /\.webm(\?|$)/i.test(currentUrl) ? mp4Ver : webmPath;
  }

  function buildVideoSourcesHtml(mp4Path) {
    const webmPath = withVer(toWebmPath(mp4Path));
    const mp4Ver = withVer(mp4Path);
    if (CAN_H264) {
      return (
        `<source src="${mp4Ver}" type='video/mp4; codecs="avc1.4D401F"' />` +
        `<source src="${webmPath}" type='video/webm; codecs="vp9"' />`
      );
    }
    return (
      `<source src="${webmPath}" type='video/webm; codecs="vp9"' />` +
      `<source src="${mp4Ver}" type='video/mp4; codecs="avc1.4D401F"' />`
    );
  }

  function buildMp4ExportName(item, idx) {
    const num = String(idx + 1).padStart(2, "0");
    const cleanTitle = String(item.title || item.id)
      .replace(/[《》【】()（）·•:：/\\?*"<>|]+/g, "_")
      .replace(/\s+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_|_$/g, "");
    return `G1_${num}_${cleanTitle}.mp4`;
  }

  async function downloadMp4File(mp4Path, exportName, btnEl) {
    const mp4Url = withVer(mp4Path);
    const origText = btnEl ? btnEl.textContent : "";
    try {
      if (btnEl) {
        btnEl.textContent = "导出中...";
        btnEl.style.pointerEvents = "none";
      }
      if (window.location.protocol === "file:") {
        const a = document.createElement("a");
        a.href = mp4Path;
        a.download = exportName;
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else {
        const resp = await fetch(mp4Url, { credentials: "same-origin" });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const buf = await resp.arrayBuffer();
        const blob = new Blob([buf], { type: "video/mp4" });
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = exportName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
      }
      if (btnEl) {
        btnEl.textContent = "已导出 ✓";
        setTimeout(() => {
          btnEl.textContent = origText;
          btnEl.style.pointerEvents = "";
        }, 1600);
      }
    } catch (_) {
      if (btnEl) {
        btnEl.textContent = origText;
        btnEl.style.pointerEvents = "";
      }
      const fallback = document.createElement("a");
      fallback.href = mp4Url;
      fallback.download = exportName;
      fallback.target = "_blank";
      fallback.rel = "noopener";
      document.body.appendChild(fallback);
      fallback.click();
      fallback.remove();
    }
  }

  // --- Dedicated SpacemiT K3 (RISC-V X100 + SpaceMIT EP) vs NVIDIA A100 Non-Dance Closed-Loop Suite (6) ---
  const K3_SUPERMIMIC_VIDEOS = [
    {
      id: "k3_01_airborne_flip_1m",
      cat: "k3",
      catBadge: "K3 vs A100 · 1.00m 真滞空",
      catCls: "cat-k3",
      title: "SpacemiT K3 vs A100 · 高动态极限腾空翻转特技（1.00m 真滞空）",
      source: "K3 实机 2.15ms · 466Hz",
      dur: "7.5s",
      video: "assets/supermimic_sonic/videos/k3/01_airborne_flip_1m_k3_vs_a100_sim.mp4",
      poster: "assets/supermimic_sonic/posters/k3/01_airborne_flip_1m_k3_vs_a100_sim.jpg",
      desc: "同一份单卡 A100 4h 训练权重导出 FP32 ONNX（33.9 MiB）直接部署至 SpacemiT K3（8T X100 IME + MuJoCo 3.5.0）：K3 实机闭环腾空滞空达 99.9 cm（vs A100 101.1 cm）并以 36.1 mm（vs A100 34.7 mm）稳姿落地，单拍策略仅 2.15 ms（占 20ms 实时预算 10.7%）。",
      ours: { name: "SpacemiT K3 (8T IME)", mm: 36.1, up: true, text: "36.1 mm · UP (2.15ms / 466Hz)" },
      dyn:  { name: "NVIDIA A100 基线", mm: 34.7, up: true, text: "34.7 mm · UP (0.19ms)" },
      sonic:{ name: "K3 真滞空 & 超时率", mm: null, up: true, text: "99.9 cm 滞空 · 0.0% 超时" },
      k3Ms: 2.15, k3Hz: 465.9, k3AirCm: 99.9, a100AirCm: 101.1, shortLabel: "极限腾空翻转(1.0m)"
    },
    {
      id: "k3_02_cmu_87_01_spin_kick",
      cat: "k3",
      catBadge: "K3 vs A100 · 73.5cm 滞空",
      catCls: "cat-k3",
      title: "SpacemiT K3 vs A100 · CMU 87_01 助跑 360° 腾空旋风飞踢",
      source: "K3 实机 2.14ms · 467Hz",
      dur: "5.1s",
      video: "assets/supermimic_sonic/videos/k3/02_cmu_87_01_spin_kick_k3_vs_a100_sim.mp4",
      poster: "assets/supermimic_sonic/posters/k3/02_cmu_87_01_spin_kick_k3_vs_a100_sim.jpg",
      desc: "CMU Subject #87 高难腾空飞踢：K3 板端闭环助跑跃起全机身离地滞空 73.5 cm（vs A100 72.0 cm）完成空中 360° 旋风飞踢并稳姿落地，K3 误差 66.2 mm 与 A100 的 65.3 mm 仅差 +0.9 mm。",
      ours: { name: "SpacemiT K3 (8T IME)", mm: 66.2, up: true, text: "66.2 mm · UP (2.14ms / 467Hz)" },
      dyn:  { name: "NVIDIA A100 基线", mm: 65.3, up: true, text: "65.3 mm · UP (0.19ms)" },
      sonic:{ name: "K3 真滞空 & 误差差", mm: null, up: true, text: "73.5 cm 滞空 · Δ+0.9mm" },
      k3Ms: 2.14, k3Hz: 467.2, k3AirCm: 73.5, a100AirCm: 72.0, shortLabel: "CMU·360°旋风飞踢"
    },
    {
      id: "k3_03_cmu_90_14_front_flip",
      cat: "k3",
      catBadge: "K3 vs A100 · CMU 同款",
      catCls: "cat-k3",
      title: "SpacemiT K3 vs A100 · CMU 90_14 举臂助跑鱼跃前手翻",
      source: "K3 实机 2.14ms · 467Hz",
      dur: "7.0s",
      video: "assets/supermimic_sonic/videos/k3/03_cmu_90_14_front_flip_k3_vs_a100_sim.mp4",
      poster: "assets/supermimic_sonic/posters/k3/03_cmu_90_14_front_flip_k3_vs_a100_sim.jpg",
      desc: "对标 BV14qsa6eEFd 29s~33s 举臂俯冲撑地鱼跃前手翻：K3 实机滞空 12.4 cm（vs A100 12.5 cm）顺利翻越过顶亮相，K3 闭环误差 53.6 mm 与 A100（53.9 mm）高度重合（Δ=-0.3 mm）。",
      ours: { name: "SpacemiT K3 (8T IME)", mm: 53.6, up: true, text: "53.6 mm · UP (2.14ms / 467Hz)" },
      dyn:  { name: "NVIDIA A100 基线", mm: 53.9, up: true, text: "53.9 mm · UP (0.19ms)" },
      sonic:{ name: "K3 物理+策略总耗时", mm: null, up: true, text: "3.22 ms/拍 (310 Hz)" },
      k3Ms: 2.14, k3Hz: 466.7, k3AirCm: 12.4, a100AirCm: 12.5, shortLabel: "CMU·鱼跃前手翻"
    },
    {
      id: "k3_04_cmu_75_12_atomic_jump",
      cat: "k3",
      catBadge: "K3 vs A100 · 原子弹跳",
      catCls: "cat-k3",
      title: "SpacemiT K3 vs A100 · CMU 75_12 原子弹团身收腿爆发高跳",
      source: "K3 实机 2.14ms · 467Hz",
      dur: "3.8s",
      video: "assets/supermimic_sonic/videos/k3/04_cmu_75_12_atomic_jump_k3_vs_a100_sim.mp4",
      poster: "assets/supermimic_sonic/posters/k3/04_cmu_75_12_atomic_jump_k3_vs_a100_sim.jpg",
      desc: "对标 BV14qsa6eEFd “原子弹”深蹲蓄力团身收腿跳：K3 实机以 42.2 mm（vs A100 42.7 mm）稳健落地缓冲，全过程 20ms 实时截止期超时率 0.00%。",
      ours: { name: "SpacemiT K3 (8T IME)", mm: 42.2, up: true, text: "42.2 mm · UP (2.14ms / 467Hz)" },
      dyn:  { name: "NVIDIA A100 基线", mm: 42.7, up: true, text: "42.7 mm · UP (0.19ms)" },
      sonic:{ name: "跨芯差值 & 超时率", mm: null, up: true, text: "Δ-0.5mm · 0.0% 超时" },
      k3Ms: 2.14, k3Hz: 467.0, k3AirCm: 4.1, a100AirCm: 4.4, shortLabel: "CMU·原子弹团身跳"
    },
    {
      id: "k3_05_zest_360_cartwheel",
      cat: "k3",
      catBadge: "K3 vs A100 · 360° 侧手翻",
      catCls: "cat-k3",
      title: "SpacemiT K3 vs A100 · ZEST 360° 体操侧手翻",
      source: "K3 实机 2.14ms · 468Hz",
      dur: "6.8s",
      video: "assets/supermimic_sonic/videos/k3/05_zest_360_cartwheel_k3_vs_a100_sim.mp4",
      poster: "assets/supermimic_sonic/posters/k3/05_zest_360_cartwheel_k3_vs_a100_sim.jpg",
      desc: "双手撑地倒立翻转 360° 接推地起身：SpacemiT K3 板端 MuJoCo 3.5.0 闭环以 48.6 mm（vs A100 49.8 mm）丝滑完成手足多接触切换，单拍策略 P99 仅 2.22 ms。",
      ours: { name: "SpacemiT K3 (8T IME)", mm: 48.6, up: true, text: "48.6 mm · UP (2.14ms / 468Hz)" },
      dyn:  { name: "NVIDIA A100 基线", mm: 49.8, up: true, text: "49.8 mm · UP (0.19ms)" },
      sonic:{ name: "同板快于 SONIC v1.1", mm: null, up: true, text: "快 7.0× (vs 4T 14.90ms)" },
      k3Ms: 2.14, k3Hz: 467.8, k3AirCm: 0.0, a100AirCm: 0.0, shortLabel: "ZEST 360°侧手翻"
    },
    {
      id: "k3_06_cmu_90_28_sit_easter_egg",
      cat: "k3",
      catBadge: "K3 vs A100 · 结尾彩蛋",
      catCls: "cat-k3",
      title: "SpacemiT K3 vs A100 · CMU 90_28 霹雳旋风接瘫坐彩蛋",
      source: "K3 实机 2.13ms · 469Hz",
      dur: "6.4s",
      video: "assets/supermimic_sonic/videos/k3/06_cmu_90_28_sit_easter_egg_k3_vs_a100_sim.mp4",
      poster: "assets/supermimic_sonic/posters/k3/06_cmu_90_28_sit_easter_egg_k3_vs_a100_sim.jpg",
      desc: "对标 BV14qsa6eEFd 经典结尾彩蛋：K3 实机完整复现站立走位 → 大回环旋风扫腿 → 屈膝戏剧化瘫坐收尾（175.1 mm vs A100 177.3 mm），与云端 A100 表现几乎 1:1 一致。",
      ours: { name: "SpacemiT K3 (8T IME)", mm: 175.1, up: true, text: "175.1 mm · UP (2.13ms / 469Hz)" },
      dyn:  { name: "NVIDIA A100 基线", mm: 177.3, up: true, text: "177.3 mm · UP (0.19ms)" },
      sonic:{ name: "K3 进程内存 (RSS)", mm: null, up: true, text: "173.8 MiB (省 5.3×)" },
      k3Ms: 2.13, k3Hz: 468.5, k3AirCm: 1.7, a100AirCm: 3.4, shortLabel: "CMU彩蛋·旋风瘫坐"
    }
  ];

  const K3_SCALING_BENCH = [
    { label: "K3 SpaceMIT EP · 8T X100", p50: 2.10, p99: 2.18, hz: 476.2, col: "var(--k3)", tag: "476 Hz · cos 0.9999999" },
    { label: "K3 SpaceMIT EP · 4T X100", p50: 2.58, p99: 2.69, hz: 387.1, col: "var(--k3)", tag: "387 Hz · 较SONIC快5.8×" },
    { label: "K3 CPU EP (RVV) · 8T X100", p50: 2.62, p99: 2.75, hz: 381.3, col: "var(--a100)", tag: "381 Hz · max_diff 1.5e-5" },
    { label: "K3 CPU EP (RVV) · 4T X100", p50: 3.34, p99: 3.41, hz: 299.8, col: "var(--a100)", tag: "300 Hz · cos 1.0000000" },
    { label: "K3 SpaceMIT EP · 2T X100", p50: 3.75, p99: 3.99, hz: 267.1, col: "var(--k3)", tag: "267 Hz · 双核5.3×余量" },
    { label: "K3 SpaceMIT EP · 1T 单核", p50: 5.92, p99: 6.47, hz: 168.7, col: "var(--ok)", tag: "169 Hz · 单核3.4×实时" },
    { label: "K3 CPU EP (RVV) · 1T 单核", p50: 8.12, p99: 8.37, hz: 122.9, col: "var(--agx)", tag: "123 Hz · 0% 超时" },
    { label: "对照: SONIC v1.1 on K3 4T", p50: 14.90, p99: 17.23, hz: 66.94, col: "var(--err)", tag: "66.94 Hz · 13 条动捕" }
  ];

  const G1_VIDEOS = [
    // --- 0. Featured Hero: Over-1-Meter (101.7 cm) True Airborne Spinning Flip ---
    {
      id: "dyn_airborne_flip",
      cat: "stunt",
      catBadge: "1.02m 真滞空特技",
      catCls: "cat-easter",
      title: "高动态极限腾空翻转特技（101.7 cm 真滞空）",
      source: "Extreme MoCap",
      dur: "7.5s",
      video: "assets/supermimic_sonic/videos/stunts/04_dyn_extreme_airborne_flip_sim.mp4",
      poster: "assets/supermimic_sonic/posters/stunts/04_dyn_extreme_airborne_flip_sim.jpg",
      desc: "从官方干净底座采用原版纯净奖励 + 温和 DR 微调（单卡 A100 4h）：双脚离地最高滞空达 101.7 cm（持续 0.60s 完全腾空旋转）并以 34.7 mm 稳姿落地，而 Dyn (186.8 mm) 与 SONIC v1.1 (193.4 mm) 均落地失稳摔倒。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 34.7, up: true, text: "34.7 mm · UP (滞空1.02m)" },
      dyn:  { name: "SuperMimic Dyn", mm: 186.8, up: false, text: "186.8 mm · DOWN" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 193.4, up: false, text: "193.4 mm · DOWN" },
      inChart: true, shortLabel: "高动态腾空翻转(1.02m)"
    },

    // --- 1. CMU Easter-Egg & BV14qsa6eEFd High-Dynamic Series + Sim2Real Stress Test (7) ---
    {
      id: "cmu_87_01_jump_spin_kick",
      cat: "cmu",
      catBadge: "CMU 高动态滞空",
      catCls: "cat-easter",
      title: "高动态 · 助跑 360° 腾空旋风飞踢（47 cm 滞空）",
      source: "CMU 87_01",
      dur: "5.1s",
      video: "assets/supermimic_sonic/videos/cmu_dr/04_cmu_87_01_jump_spin_kick_sim.mp4",
      poster: "assets/supermimic_sonic/posters/cmu_dr/04_cmu_87_01_jump_spin_kick_sim.jpg",
      desc: "CMU Subject #87 杂技高难动作：助跑跃起双脚离地滞空 47 cm 完成空中 360° 旋风飞踢，单卡 4h 纯净微调版以 65.3 mm 精准落地稳立，Dyn (286.2 mm) 与 SONIC v1.1 (287.5 mm) 均摔倒。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 65.3, up: true, text: "65.3 mm · UP OK" },
      dyn:  { name: "SuperMimic Dyn", mm: 286.2, up: false, text: "286.2 mm · DOWN" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 287.5, up: false, text: "287.5 mm · DOWN" },
      inChart: true, shortLabel: "CMU·360°旋风飞踢"
    },
    {
      id: "cmu_90_14_front_hand_flip",
      cat: "cmu",
      catBadge: "CMU 高动态同款",
      catCls: "cat-easter",
      title: "高动态 · 举臂助跑鱼跃前手翻",
      source: "CMU 90_14",
      dur: "7.0s",
      video: "assets/supermimic_sonic/videos/cmu_dr/06_cmu_90_14_front_hand_flip_sim.mp4",
      poster: "assets/supermimic_sonic/posters/cmu_dr/06_cmu_90_14_front_hand_flip_sim.jpg",
      desc: "对应 BV14qsa6eEFd 29s~33s 高举双臂俯冲撑地鱼跃前手翻：去掉手工倾角惩罚后腾空离地 11.7 cm 翻越过顶，以 53.9 mm 唯一成功稳姿站起亮相。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 53.9, up: true, text: "53.9 mm · UP OK" },
      dyn:  { name: "SuperMimic Dyn", mm: 209.1, up: false, text: "209.1 mm · DOWN" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 227.2, up: false, text: "227.2 mm · DOWN" },
      inChart: true, shortLabel: "CMU·鱼跃前手翻"
    },
    {
      id: "cmu_75_12_atomic_jump",
      cat: "cmu",
      catBadge: "CMU 高动态同款",
      catCls: "cat-easter",
      title: "原子弹 · 团身收腿爆发高跳",
      source: "CMU 75_12",
      dur: "3.8s",
      video: "assets/supermimic_sonic/videos/cmu_dr/03_cmu_75_12_atomic_tuck_jump_sim.mp4",
      poster: "assets/supermimic_sonic/posters/cmu_dr/03_cmu_75_12_atomic_tuck_jump_sim.jpg",
      desc: "对应 BV14qsa6eEFd “震惊瘫坐原子弹”中的团身收腿高跳：深蹲蓄力 → 双腿同步爆发腾空收膝 → 双踝并联杆落地缓冲（42.7 mm，三方误差最低）。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 42.7, up: true, text: "42.7 mm · UP OK" },
      dyn:  { name: "SuperMimic Dyn", mm: 62.8, up: true, text: "62.8 mm · UP OK" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 48.6, up: true, text: "48.6 mm · UP OK" },
      inChart: true, shortLabel: "CMU·原子弹团身跳"
    },
    {
      id: "cmu_90_28_easter_egg",
      cat: "cmu",
      catBadge: "CMU 结尾彩蛋",
      catCls: "cat-easter",
      title: "结尾彩蛋 · 霹雳旋风接瘫坐收尾",
      source: "CMU 90_28",
      dur: "6.4s",
      video: "assets/supermimic_sonic/videos/cmu_dr/01_cmu_90_28_easter_egg_sit_finale_sim.mp4",
      poster: "assets/supermimic_sonic/posters/cmu_dr/01_cmu_90_28_easter_egg_sit_finale_sim.jpg",
      desc: "对标 BV14qsa6eEFd 结尾彩蛋同源 CMU 原始动捕：站立走位 → 大回环旋风扫腿 → 顺势屈膝戏剧化瘫坐在地，仅 SuperMimic（单卡A100 4h）全程稳住坐姿收尾（177.3 mm）。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 177.3, up: true, text: "177.3 mm · UP OK" },
      dyn:  { name: "SuperMimic Dyn", mm: 248.9, up: false, text: "248.9 mm · DOWN" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 201.2, up: false, text: "201.2 mm · DOWN" },
      inChart: true, shortLabel: "CMU彩蛋·旋风瘫坐"
    },
    {
      id: "cmu_90_17_banana_slip",
      cat: "cmu",
      catBadge: "CMU 结尾彩蛋",
      catCls: "cat-easter",
      title: "结尾彩蛋 · 踩香蕉皮震惊挥臂瘫地",
      source: "CMU 90_17",
      dur: "5.0s",
      video: "assets/supermimic_sonic/videos/cmu_dr/02_cmu_90_17_banana_slip_shock_sit_sim.mp4",
      poster: "assets/supermimic_sonic/posters/cmu_dr/02_cmu_90_17_banana_slip_shock_sit_sim.jpg",
      desc: "CMU 经典戏剧化彩蛋 (BananaPeelSlip)：正常迈步途中突发脚底打滑 → 双手夸张高举过头顶震惊失衡 → 柔顺缓冲瘫坐落地，单卡 4h 微调版误差 135.4 mm（三方最低）。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 135.4, up: true, text: "135.4 mm · UP OK" },
      dyn:  { name: "SuperMimic Dyn", mm: 164.4, up: true, text: "164.4 mm · UP OK" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 190.2, up: true, text: "190.2 mm · UP OK" },
      inChart: true, shortLabel: "CMU彩蛋·震惊瘫地"
    },
    {
      id: "cmu_88_09_stretch_cartwheel",
      cat: "cmu",
      catBadge: "CMU 高动态同款",
      catCls: "cat-easter",
      title: "高动态 · 双臂平展体操大回环侧手翻",
      source: "CMU 88_09",
      dur: "3.1s",
      video: "assets/supermimic_sonic/videos/cmu_dr/05_cmu_88_09_stretch_cartwheel_sim.mp4",
      poster: "assets/supermimic_sonic/posters/cmu_dr/05_cmu_88_09_stretch_cartwheel_sim.jpg",
      desc: "原始未校准 CMU 88_09 侧手翻（撑地帧参考轨迹含 -12.5 cm 地面穿透挑战）：机器人在 3.1s 结束时回升至蹲姿 (z=0.54m)，严格按直立阈值记为未完全回正 (223.4 mm)。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 223.4, up: false, text: "223.4 mm · DOWN" },
      dyn:  { name: "SuperMimic Dyn", mm: 248.7, up: false, text: "248.7 mm · DOWN" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 215.5, up: true, text: "215.5 mm · UP OK" },
      inChart: true, shortLabel: "CMU·展臂侧手翻"
    },
    {
      id: "sim2real_dr_ice_push",
      cat: "dr",
      catBadge: "冰面强侧推实测",
      catCls: "cat-dr",
      title: "冰面(μ=0.24) + 腰踝并联杆失配 + 两次强侧推实测",
      source: "扰动泛化压力测试",
      dur: "7.2s",
      video: "assets/supermimic_sonic/videos/cmu_dr/07_sim2real_dr_extreme_stress_test_sim.mp4",
      poster: "assets/supermimic_sonic/posters/cmu_dr/07_sim2real_dr_extreme_stress_test_sim.jpg",
      desc: "训练仅使用温和地面摩擦 [0.40,1.20] 与并联杆惯量微扰，测试越界注入冰面 (μ=0.24)、并联杆惯量 +35% 及两次 2.55m/s 强侧推：SuperMimic 仍唯一全程站稳完赛（Dyn 与 SONIC 均滑倒）。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 125.1, up: true, text: "125.1 mm · UP OK" },
      dyn:  { name: "SuperMimic Dyn", mm: 183.2, up: false, text: "183.2 mm · DOWN" },
      sonic:{ name: "SONIC v1.1 (冰面+强侧推)", mm: 260.6, up: false, text: "260.6 mm · DOWN" },
      inChart: true, shortLabel: "抗扰·冰面强侧推"
    },

    // --- 2. Viral Dances & Multi-Robot Shared-World Formations (11) ---
    {
      id: "zongmen_7robot_mv",
      cat: "dance",
      catBadge: "多机斑马线齐舞",
      catCls: "",
      title: "《宗门新功法》· 7机白西装斑马线 MV 1:1 复刻",
      source: "BV1pQjt6FEPP · 7机",
      dur: "8.4s",
      video: "assets/supermimic_sonic/videos/dances/03a_zongmen_7robot_whitesuit_mv_sim.mp4",
      poster: "assets/supermimic_sonic/posters/dances/03a_zongmen_7robot_whitesuit_mv_sim.jpg",
      desc: "同一 MuJoCo 物理世界挂载 7 台 29-DoF 宇树 G1（203 个电机闭环：1 台白西装宗主 + 6 台深色护法伴舞），复刻夜景斑马线滑步群舞，右上角附原片帧同步画中画。",
      ours: { name: "SuperMimic 7机阵列 (4h)", mm: 31.8, up: true, text: "7/7 稳立 · 31.8 mm" },
      dyn:  { name: "物理世界规模", mm: null, up: true, text: "203 电机 / 252 DoF" },
      sonic:{ name: "防碰撞约束", mm: null, up: true, text: "间距 ≥0.82m 零穿模" },
      inChart: false
    },
    {
      id: "zongmen_14robot_7v7",
      cat: "dance",
      catBadge: "14机同台对决",
      catCls: "",
      title: "《宗门新功法》· 14机 (7v7) 同台群舞对决",
      source: "BV1pQjt6FEPP · 14机",
      dur: "8.4s",
      video: "assets/supermimic_sonic/videos/dances/03b_zongmen_14robot_7v7_battle_sim.mp4",
      poster: "assets/supermimic_sonic/posters/dances/03b_zongmen_14robot_7v7_battle_sim.jpg",
      desc: "左阵 7 台 SuperMimic（单卡 A100 4h 纯净微调，31.8 mm）对阵右阵 7 台 NVIDIA SONIC v1.1（31.6 mm），共 14 台实体宇树 G1 在城市夜景斑马线舞台同步演绎白西装宗主与 6 名伴舞编舞。",
      ours: { name: "SuperMimic 左阵 (7机)", mm: 31.8, up: true, text: "7/7 全员稳立" },
      dyn:  { name: "同场仿真总电机", mm: null, up: true, text: "14×29 = 406 电机" },
      sonic:{ name: "SONIC v1.1 右阵 (7机)", mm: 31.6, up: true, text: "7/7 全员稳立" },
      inChart: false
    },
    {
      id: "zongmen_5robot_squad",
      cat: "dance",
      catBadge: "5机V阵齐舞",
      catCls: "",
      title: "《宗门新功法》· 5机 V 字方阵全员同步齐练",
      source: "BV1pQjt6FEPP · 5机",
      dur: "8.4s",
      video: "assets/supermimic_sonic/videos/dances/03c_zongmen_5robot_sync_squad_sim.mp4",
      poster: "assets/supermimic_sonic/posters/dances/03c_zongmen_5robot_sync_squad_sim.jpg",
      desc: "5 台宇树 G1 在同一物理世界呈 V 字队形 100% 同步齐跳白西装宗主核心滑步片段（保留原始 8.3 cm 腾空滑步节奏），检验多机并行闭环下步态相位与摆臂一致性（31.8 mm）。",
      ours: { name: "SuperMimic 5机 V阵", mm: 31.8, up: true, text: "5/5 同步零掉队" },
      dyn:  { name: "单步并行推理", mm: null, up: true, text: "Batch=5 < 0.6 ms" },
      sonic:{ name: "原片画中画同步", mm: null, up: true, text: "11.4s~19.8s" },
      inChart: false
    },
    {
      id: "zongmen_1v1_front",
      cat: "dance",
      catBadge: "爆火热舞",
      catCls: "",
      title: "蔡徐坤 · 《宗门新功法》白西装单机三方对比",
      source: "BV1pQjt6FEPP · 1机",
      dur: "8.4s",
      video: "assets/supermimic_sonic/videos/dances/03d_zongmen_whitesuit_1v1_front_sim.mp4",
      poster: "assets/supermimic_sonic/posters/dances/03d_zongmen_whitesuit_1v1_front_sim.jpg",
      desc: "B站白西装斑马线片段 C 位宗主原始未压地轨迹：保留垫步轻跳离地节奏，单卡 A100 4h 纯净微调版误差 31.8 mm（大幅优于 Dyn 47.9 mm）。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 31.8, up: true, text: "31.8 mm · UP OK" },
      dyn:  { name: "SuperMimic Dyn", mm: 47.9, up: true, text: "47.9 mm · UP OK" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 31.6, up: true, text: "31.6 mm · UP OK" },
      inChart: true, shortLabel: "《宗门新功法》白西装"
    },
    {
      id: "jinitaimei_1robot_front",
      cat: "dance",
      catBadge: "25s长程独舞",
      catCls: "",
      title: "蔡徐坤 · 《只因你太美》原版 25s 单机独舞对比",
      source: "BV1J4411v7g6 · 1机",
      dur: "25.0s",
      video: "assets/supermimic_sonic/videos/dances/04a_jinitaimei_orig_1robot_front_sim.mp4",
      poster: "assets/supermimic_sonic/posters/dances/04a_jinitaimei_orig_1robot_front_sim.jpg",
      desc: "原版选秀 23.5~48.5s 完整 25 秒单机独舞（铁山靠 → 180°转身大挥臂 → 马步下蹲 → 侧踢腿唱跳）：纯净微调 4h 版误差低至 43.7 mm 全程稳立，而 SONIC v1.1 在未校准轨迹上中途摔倒 (137.6 mm)。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 43.7, up: true, text: "43.7 mm · UP OK" },
      dyn:  { name: "SuperMimic Dyn", mm: 70.9, up: true, text: "70.9 mm · UP OK" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 137.6, up: false, text: "137.6 mm · DOWN" },
      inChart: true, shortLabel: "《只因你太美》25s独舞"
    },
    {
      id: "jinitaimei_ref_vs_sim",
      cat: "dance",
      catBadge: "原片vs仿真同框",
      catCls: "",
      title: "《只因你太美》原版 25s 原片 vs 单机仿真同框",
      source: "BV1J4411v7g6 · 同框",
      dur: "25.0s",
      video: "assets/supermimic_sonic/videos/dances/04b_jinitaimei_orig_1robot_ref_vs_sim.mp4",
      poster: "assets/supermimic_sonic/posters/dances/04b_jinitaimei_orig_1robot_ref_vs_sim.jpg",
      desc: "左侧原版视频与右侧单台宇树 G1 50Hz 物理闭环逐帧同框对照：SuperMimic (单卡A100 4h) 全程 43.7 mm 稳立完赛，SONIC v1.1 后段失衡倒地。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 43.7, up: true, text: "25.0s 全程 43.7 mm" },
      dyn:  { name: "原版纯净奖励配方", mm: null, up: true, text: "零手工惩罚 · 原始轨迹" },
      sonic:{ name: "SONIC v1.1 单机闭环", mm: 137.6, up: false, text: "137.6 mm · DOWN" },
      inChart: false
    },
    {
      id: "shanshenbu_front",
      cat: "dance",
      catBadge: "爆火热舞",
      catCls: "",
      title: "非遗热舞 · 《闪身步》正面机位直录",
      source: "正面锁定 · 1机",
      dur: "7.2s",
      video: "assets/supermimic_sonic/videos/dances/01_shanshenbu_front_sim.mp4",
      poster: "assets/supermimic_sonic/posters/dances/01_shanshenbu_front_sim.jpg",
      desc: "真实人类舞者视频提取：相机正对胸口锁定零环绕漂移，单卡 4h 纯净微调版误差仅 28.6 mm（优于 SONIC 30.4 mm 与 Dyn 36.0 mm）。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 28.6, up: true, text: "28.6 mm · UP OK" },
      dyn:  { name: "SuperMimic Dyn", mm: 36.0, up: true, text: "36.0 mm · UP OK" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 30.4, up: true, text: "30.4 mm · UP OK" },
      inChart: true, shortLabel: "非遗热舞·《闪身步》"
    },
    {
      id: "shanshenbu_pro_front",
      cat: "dance",
      catBadge: "18.6cm 滞空转体",
      catCls: "",
      title: "高难进阶 · 《闪身步 Pro》正面直录（18.6 cm 滞空）",
      source: "双360°转体 · 1机",
      dur: "18.5s",
      video: "assets/supermimic_sonic/videos/dances/02_shanshenbu_pro_front_sim.mp4",
      poster: "assets/supermimic_sonic/posters/dances/02_shanshenbu_pro_front_sim.jpg",
      desc: "18.5 秒长序列高难测试：去掉手工倾角惩罚后，高速 360° 旋转接单脚腾空跳跃真实离地滞空达 18.6 cm（对比 Dyn 仅 0.3 cm、SONIC 仅 1.2 cm 贴地滑转），全程稳立完赛。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 76.5, up: true, text: "76.5 mm · UP (滞空18.6cm)" },
      dyn:  { name: "SuperMimic Dyn", mm: 72.9, up: true, text: "72.9 mm · UP OK" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 54.5, up: true, text: "54.5 mm · UP OK" },
      inChart: true, shortLabel: "进阶·《闪身步 Pro》"
    },
    {
      id: "fumianxi_front",
      cat: "dance",
      catBadge: "爆火热舞",
      catCls: "",
      title: "手搓覆面系 · 遮脸变装卡点舞",
      source: "正面锁定 · 1机",
      dur: "7.8s",
      video: "assets/supermimic_sonic/videos/dances/05_fumianxi_front_sim.mp4",
      poster: "assets/supermimic_sonic/posters/dances/05_fumianxi_front_sim.jpg",
      desc: "爆火覆面系单手遮脸出场 → 撤手胸震卡点转场：单卡 4h 纯净微调版全身 MPJPE 25.0 mm（大幅优于 Dyn 36.2 mm）。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 25.0, up: true, text: "25.0 mm · UP OK" },
      dyn:  { name: "SuperMimic Dyn", mm: 36.2, up: true, text: "36.2 mm · UP OK" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 23.2, up: true, text: "23.2 mm · UP OK" },
      inChart: true, shortLabel: "手搓覆面系·卡点舞"
    },
    {
      id: "huagudeng_gouxiong",
      cat: "dance",
      catBadge: "民间热舞",
      catCls: "",
      title: "花鼓灯热舞 · 《狗熊哆嗦毛》",
      source: "正面锁定 · 1机",
      dur: "7.5s",
      video: "assets/supermimic_sonic/videos/dances/06_huagudeng_gouxiong_front_sim.mp4",
      poster: "assets/supermimic_sonic/posters/dances/06_huagudeng_gouxiong_front_sim.jpg",
      desc: "民间花鼓灯视频重定向舞蹈：连续高频碎步小跳与抖肩屈膝控制，单卡 4h 纯净微调版误差仅 19.8 mm（优于 SONIC 26.7 mm 与 Dyn 26.9 mm）。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 19.8, up: true, text: "19.8 mm · UP OK" },
      dyn:  { name: "SuperMimic Dyn", mm: 26.9, up: true, text: "26.9 mm · UP OK" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 26.7, up: true, text: "26.7 mm · UP OK" },
      inChart: true, shortLabel: "花鼓灯·《狗熊哆嗦毛》"
    },
    {
      id: "aist_breakdance",
      cat: "dance",
      catBadge: "街头热舞",
      catCls: "",
      title: "AIST++ 霹雳舞 Breakdance",
      source: "AIST++ · 1机",
      dur: "6.5s",
      video: "assets/supermimic_sonic/videos/dances/07_aist_breakdance_front_sim.mp4",
      poster: "assets/supermimic_sonic/posters/dances/07_aist_breakdance_front_sim.jpg",
      desc: "AIST++ 专业街舞动捕库：快速交叉步法与大幅度重心下潜扫腿，单卡 4h 纯净微调版误差仅 22.7 mm（显著优于 SONIC 33.9 mm 与 Dyn 37.7 mm）。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 22.7, up: true, text: "22.7 mm · UP OK" },
      dyn:  { name: "SuperMimic Dyn", mm: 37.7, up: true, text: "37.7 mm · UP OK" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 33.9, up: true, text: "33.9 mm · UP OK" },
      inChart: true, shortLabel: "AIST++ 霹雳舞"
    },

    // --- 3. Extreme Dyn Stunts (remaining 4; dyn_airborne_flip is Featured #0) ---
    {
      id: "dyn_zest_cartwheel",
      cat: "stunt",
      catBadge: "Dyn 极限特技",
      catCls: "",
      title: "ZEST 360° 体操侧手翻",
      source: "ZEST MoCap",
      dur: "6.8s",
      video: "assets/supermimic_sonic/videos/stunts/01_dyn_zest_360_cartwheel_sim.mp4",
      poster: "assets/supermimic_sonic/posters/stunts/01_dyn_zest_360_cartwheel_sim.jpg",
      desc: "双手撑地倒立翻转 360° 接推地恢复站立：单卡 4h 纯净微调版误差降至 49.8 mm（大幅优于带特权锚点的 Dyn 70.8 mm，SONIC 287.9 mm 倒地）。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 49.8, up: true, text: "49.8 mm · UP OK" },
      dyn:  { name: "SuperMimic Dyn", mm: 70.8, up: true, text: "70.8 mm · UP OK" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 287.9, up: false, text: "287.9 mm · DOWN" },
      inChart: true, shortLabel: "ZEST 360°体操侧手翻"
    },
    {
      id: "dyn_scorpion_uppercut",
      cat: "stunt",
      catBadge: "Dyn 极限特技",
      catCls: "",
      title: "真人快打 · 蝎子飞矛升龙拳",
      source: "GhostTrial G1",
      dur: "6.8s",
      video: "assets/supermimic_sonic/videos/stunts/02_dyn_scorpion_spear_uppercut_sim.mp4",
      poster: "assets/supermimic_sonic/posters/stunts/02_dyn_scorpion_spear_uppercut_sim.jpg",
      desc: "甩矛后撤 → 极低深蹲蓄力 → 爆发上勾升龙拳，单卡 4h 纯净微调版误差 27.0 mm（全面优于 SONIC 33.6 mm 与 Dyn 41.1 mm）。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 27.0, up: true, text: "27.0 mm · UP OK" },
      dyn:  { name: "SuperMimic Dyn", mm: 41.1, up: true, text: "41.1 mm · UP OK" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 33.6, up: true, text: "33.6 mm · UP OK" },
      inChart: true, shortLabel: "蝎子飞矛升龙拳"
    },
    {
      id: "dyn_kungfu_chain_fist",
      cat: "stunt",
      catBadge: "Dyn 极限特技",
      catCls: "",
      title: "中华武术 · 五步连环拳",
      source: "Chain-Fist G1",
      dur: "7.2s",
      video: "assets/supermimic_sonic/videos/stunts/03_dyn_kungfu_five_step_fist_sim.mp4",
      poster: "assets/supermimic_sonic/posters/stunts/03_dyn_kungfu_five_step_fist_sim.jpg",
      desc: "高速弓步冲拳 → 弹踢冲拳 → 低马步架打，单卡 4h 纯净微调版以 41.5 mm 夺冠（显著优于 SONIC 50.0 mm 与 Dyn 77.7 mm）。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 41.5, up: true, text: "41.5 mm · UP OK" },
      dyn:  { name: "SuperMimic Dyn", mm: 77.7, up: true, text: "77.7 mm · UP OK" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 50.0, up: true, text: "50.0 mm · UP OK" },
      inChart: true, shortLabel: "武术·五步连环拳"
    },
    {
      id: "dyn_high_kick",
      cat: "stunt",
      catBadge: "Dyn 极限特技",
      catCls: "",
      title: "凌空正蹬高踢腿 & 单腿跳",
      source: "SONIC MoCap",
      dur: "5.8s",
      video: "assets/supermimic_sonic/videos/stunts/05_dyn_high_kick_sim.mp4",
      poster: "assets/supermimic_sonic/posters/stunts/05_dyn_high_kick_sim.jpg",
      desc: "单腿独立支撑过腰正蹬高踢腿与快速回收，单卡 4h 纯净微调版误差从 53.9 mm 降至 29.3 mm（大幅优于带特权锚点的 Dyn 56.1 mm）。",
      ours: { name: "SuperMimic (单卡A100 4h)", mm: 29.3, up: true, text: "29.3 mm · UP OK" },
      dyn:  { name: "SuperMimic Dyn", mm: 56.1, up: true, text: "56.1 mm · UP OK" },
      sonic:{ name: "NVIDIA SONIC v1.1", mm: 26.3, up: true, text: "26.3 mm · UP OK" },
      inChart: true, shortLabel: "凌空正蹬高踢腿"
    }
  ];

  let activeCat = "all";
  let queryText = "";
  let currentCinemaId = K3_SUPERMIMIC_VIDEOS[0].id;
  let currentPlaybackRate = 1.0;

  function findAnyVideoById(id) {
    return K3_SUPERMIMIC_VIDEOS.find(v => v.id === id) || G1_VIDEOS.find(v => v.id === id) || K3_SUPERMIMIC_VIDEOS[0];
  }

  function findExportIndexAndPrefix(item) {
    const k3Idx = K3_SUPERMIMIC_VIDEOS.findIndex(v => v.id === item.id);
    if (k3Idx >= 0) return { idx: k3Idx, prefix: "K3_vs_A100" };
    const g1Idx = Math.max(0, G1_VIDEOS.findIndex(v => v.id === item.id));
    return { idx: g1Idx, prefix: "G1" };
  }

  function buildAnyMp4ExportName(item) {
    const info = findExportIndexAndPrefix(item);
    const num = String(info.idx + 1).padStart(2, "0");
    const cleanTitle = String(item.title || item.id)
      .replace(/[《》【】()（）·•:：/\\?*"<>|]+/g, "_")
      .replace(/\s+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_|_$/g, "");
    return `${info.prefix}_${num}_${cleanTitle}.mp4`;
  }

  function pauseOtherVideos(exceptEl) {
    document.querySelectorAll("video.g1-managed-video").forEach(v => {
      if (v !== exceptEl && !v.paused) {
        v.pause();
      }
    });
  }

  function ensureVideoLoadedAndPlay(vidEl, mp4Path) {
    if (!vidEl) return;
    pauseOtherVideos(vidEl);
    const wrap = vidEl.parentElement;
    if (wrap) wrap.classList.add("is-loading");

    if (!vidEl.currentSrc && !vidEl.getAttribute("src")) {
      vidEl.src = primaryVideoUrl(mp4Path);
      vidEl.load();
    }

    const p = vidEl.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        if (vidEl.getAttribute("data-retried") !== "1") {
          vidEl.setAttribute("data-retried", "1");
          const cur = vidEl.currentSrc || vidEl.getAttribute("src") || primaryVideoUrl(mp4Path);
          const alt = alternateVideoUrl(mp4Path, cur);
          vidEl.innerHTML = "";
          vidEl.src = alt;
          vidEl.load();
          vidEl.play().catch(() => {
            if (wrap) wrap.classList.remove("is-loading");
          });
        } else if (wrap) {
          wrap.classList.remove("is-loading");
        }
      });
    }
  }

  function wireVideoElement(vidEl, mp4Path, overlayBtn) {
    if (!vidEl || vidEl.getAttribute("data-wired") === "1") return;
    vidEl.setAttribute("data-wired", "1");
    const wrap = vidEl.parentElement;

    vidEl.addEventListener("play", () => {
      pauseOtherVideos(vidEl);
      if (wrap && vidEl.readyState < 3) {
        wrap.classList.add("is-loading");
      }
    });
    vidEl.addEventListener("waiting", () => {
      if (wrap) wrap.classList.add("is-loading");
    });
    vidEl.addEventListener("playing", () => {
      if (wrap) {
        wrap.classList.remove("is-loading");
        wrap.classList.add("is-playing");
      }
    });
    vidEl.addEventListener("canplay", () => {
      if (wrap) wrap.classList.remove("is-loading");
    });
    vidEl.addEventListener("pause", () => {
      if (wrap && !vidEl.seeking) {
        wrap.classList.remove("is-playing");
        wrap.classList.remove("is-loading");
      }
    });
    vidEl.addEventListener("ended", () => {
      if (wrap) {
        wrap.classList.remove("is-playing");
        wrap.classList.remove("is-loading");
      }
    });
    vidEl.addEventListener("error", () => {
      const mp4 = vidEl.getAttribute("data-mp4") || mp4Path;
      if (!mp4 || vidEl.getAttribute("data-retried") === "1") {
        if (wrap) wrap.classList.remove("is-loading");
        return;
      }
      vidEl.setAttribute("data-retried", "1");
      const cur = vidEl.currentSrc || vidEl.getAttribute("src") || primaryVideoUrl(mp4);
      const alt = alternateVideoUrl(mp4, cur);
      const wasTryingToPlay = wrap && (wrap.classList.contains("is-loading") || wrap.classList.contains("is-playing"));
      vidEl.innerHTML = "";
      vidEl.src = alt;
      vidEl.load();
      if (wasTryingToPlay) {
        vidEl.play().catch(() => {
          if (wrap) wrap.classList.remove("is-loading");
        });
      }
    }, true);

    if (overlayBtn) {
      overlayBtn.addEventListener("click", e => {
        e.preventDefault();
        e.stopPropagation();
        const mp4 = vidEl.getAttribute("data-mp4") || mp4Path;
        if (vidEl.paused) {
          ensureVideoLoadedAndPlay(vidEl, mp4);
        } else {
          vidEl.pause();
        }
      });
    }
  }

  function loadIntoCinema(id, autoPlay) {
    const item = findAnyVideoById(id);
    currentCinemaId = item.id;
    const vid = document.getElementById("g1-cinema-video");
    if (!vid) return;

    const wrap = vid.parentElement;
    const badgesEl = document.getElementById("g1-cinema-badges");
    const titleEl = document.getElementById("g1-cinema-title");
    const subEl = document.getElementById("g1-cinema-sub");
    const telemEl = document.getElementById("g1-cinema-telem");
    const directLinkEl = document.getElementById("g1-direct-video-link");
    const exportMp4Btn = document.getElementById("g1-export-mp4-btn");
    const exportName = buildAnyMp4ExportName(item);

    if (vid.getAttribute("data-vid-id") !== item.id || (!vid.currentSrc && !vid.getAttribute("src") && vid.children.length === 0)) {
      vid.pause();
      if (wrap) {
        wrap.classList.remove("is-playing");
        wrap.classList.remove("is-loading");
      }
      vid.setAttribute("data-vid-id", item.id);
      vid.setAttribute("data-mp4", item.video);
      vid.removeAttribute("data-retried");
      vid.poster = withVer(item.poster);
      vid.removeAttribute("src");
      vid.innerHTML = buildVideoSourcesHtml(item.video);
      vid.load();
      vid.playbackRate = currentPlaybackRate;
    }

    if (directLinkEl) {
      directLinkEl.href = withVer(item.video);
    }
    if (exportMp4Btn) {
      exportMp4Btn.href = withVer(item.video);
      exportMp4Btn.setAttribute("download", exportName);
      exportMp4Btn.setAttribute("data-dl-id", item.id);
    }

    if (autoPlay) {
      ensureVideoLoadedAndPlay(vid, item.video);
    }

    if (badgesEl) {
      const chipTag = item.cat === "k3"
        ? `SpacemiT K3 (RISC-V X100) vs A100 · ${item.dur}`
        : `单卡 A100 4h · MuJoCo 3.16 · ${item.dur}`;
      badgesEl.innerHTML = `
        <span class="status-pill ${item.cat === "k3" ? "st-ok" : "st-a100"}">${item.catBadge}</span>
        <span class="tier-tag">${item.source}</span>
        <span class="tier-tag">${chipTag}</span>
      `;
    }
    if (titleEl) titleEl.textContent = item.title;
    if (subEl) subEl.textContent = item.desc;

    if (telemEl) {
      const rows = [
        { m: item.ours, color: "var(--a100)" },
        { m: item.dyn, color: "var(--agx)" },
        { m: item.sonic, color: "var(--k3)" }
      ];
      const maxMm = Math.max(260, ...rows.map(r => r.m.mm || 60));
      telemEl.innerHTML = rows.map(r => {
        const pct = r.m.mm !== null ? Math.min(100, Math.max(8, (r.m.mm / maxMm) * 100)) : 100;
        const barCol = r.m.up ? r.color : "var(--err)";
        const stCls = r.m.up ? "st-ok" : "st-err";
        return `
          <div class="g1-telem-row">
            <div class="g1-telem-name">${r.m.name}</div>
            <div class="g1-telem-bar-track">
              <div class="g1-telem-bar-fill" style="width:${pct.toFixed(1)}%;background:${barCol};"></div>
            </div>
            <div class="g1-telem-val"><span class="status-pill ${stCls}">${r.m.text}</span></div>
          </div>
        `;
      }).join("");
    }

    document.querySelectorAll(".g1-vcard").forEach(c => {
      c.classList.toggle("is-active", c.getAttribute("data-card-id") === item.id);
    });
  }

  function getFilteredVideos() {
    return G1_VIDEOS.filter(v => {
      if (activeCat !== "all" && v.cat !== activeCat) return false;
      if (queryText) {
        const hay = `${v.title} ${v.catBadge} ${v.source} ${v.desc} ${v.ours.text} ${v.sonic.text}`.toLowerCase();
        if (!hay.includes(queryText)) return false;
      }
      return true;
    });
  }

  function renderGalleryGrid() {
    const grid = document.getElementById("g1-video-grid");
    if (!grid) return;

    const list = getFilteredVideos();
    const batchBtn = document.getElementById("g1-batch-export-mp4");
    if (batchBtn && !batchBtn.hasAttribute("data-busy")) {
      batchBtn.textContent = `⬇ 批量导出当前 MP4 (${list.length} 支)`;
    }

    grid.innerHTML = list.map(v => {
      const globalIdx = Math.max(0, G1_VIDEOS.findIndex(x => x.id === v.id));
      const dlName = buildMp4ExportName(v, globalIdx);
      const oCol = v.ours.up ? "var(--ok)" : "var(--err)";
      const dCol = v.dyn.up ? "var(--fg-sec)" : "var(--err)";
      const sCol = v.sonic.up ? "var(--fg-sec)" : "var(--err)";
      return `
        <article class="g1-vcard${v.id === currentCinemaId ? " is-active" : ""}" data-card-id="${v.id}">
          <div class="g1-vcard-player">
            <video class="g1-managed-video" controls playsinline preload="none" poster="${withVer(v.poster)}" data-mp4="${v.video}">
              ${buildVideoSourcesHtml(v.video)}
            </video>
            <button type="button" class="g1-play-overlay" aria-label="播放 ${v.title}">
              <span class="g1-play-pill">
                <span class="g1-play-tri"></span>
                <span class="g1-spinner"></span>
                <span>点击播放</span>
              </span>
            </button>
            <span class="g1-vcard-cat ${v.catCls}">${v.catBadge}</span>
            <span class="g1-vcard-dur">${v.dur}</span>
          </div>
          <div class="g1-vcard-body">
            <div class="g1-vcard-head">
              <h3 class="g1-vcard-title">${v.title}</h3>
              <span class="g1-vcard-src">${v.source}</span>
            </div>
            <p class="g1-vcard-desc">${v.desc}</p>
            <div class="g1-vcard-metrics">
              <div class="g1-vm-cell">
                <div class="g1-vm-k">SuperMimic(单卡4h)</div>
                <div class="g1-vm-v" style="color:${oCol}">${v.ours.mm !== null ? v.ours.mm.toFixed(1) + "mm " + (v.ours.up ? "UP" : "DN") : v.ours.text}</div>
              </div>
              <div class="g1-vm-cell">
                <div class="g1-vm-k">${v.dyn.mm !== null ? "SuperMimic Dyn" : v.dyn.name}</div>
                <div class="g1-vm-v" style="color:${dCol}">${v.dyn.mm !== null ? v.dyn.mm.toFixed(1) + "mm " + (v.dyn.up ? "UP" : "DN") : v.dyn.text}</div>
              </div>
              <div class="g1-vm-cell">
                <div class="g1-vm-k">${v.sonic.mm !== null ? "SONIC v1.1" : v.sonic.name}</div>
                <div class="g1-vm-v" style="color:${sCol}">${v.sonic.mm !== null ? v.sonic.mm.toFixed(1) + "mm " + (v.sonic.up ? "UP" : "DN") : v.sonic.text}</div>
              </div>
            </div>
            <div class="g1-vcard-foot">
              <button type="button" class="g1-stage-btn" data-promote-id="${v.id}">大屏慢放检视 (0.5×) ↗</button>
              <a class="g1-dl-mp4-btn" href="${withVer(v.video)}" download="${dlName}" data-dl-id="${v.id}" title="直接导出 MP4 视频 (${dlName})">⬇ 导出 MP4</a>
            </div>
          </div>
        </article>
      `;
    }).join("");

    grid.querySelectorAll(".g1-vcard-player").forEach(playerWrap => {
      const vidEl = playerWrap.querySelector("video.g1-managed-video");
      const overlayBtn = playerWrap.querySelector(".g1-play-overlay");
      const mp4 = vidEl ? vidEl.getAttribute("data-mp4") : "";
      wireVideoElement(vidEl, mp4, overlayBtn);
    });

    grid.querySelectorAll("[data-promote-id]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (typeof window.ecbRecordJump === "function") window.ecbRecordJump("动作画廊卡片", btn, document.getElementById("g1-cinema-anchor"));
        const id = btn.getAttribute("data-promote-id");
        loadIntoCinema(id, true);
        const anchor = document.getElementById("g1-cinema-anchor");
        if (anchor) anchor.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });

    grid.querySelectorAll("[data-dl-id]").forEach(dlBtn => {
      dlBtn.addEventListener("click", e => {
        e.preventDefault();
        const id = dlBtn.getAttribute("data-dl-id");
        const idx = Math.max(0, G1_VIDEOS.findIndex(x => x.id === id));
        const item = G1_VIDEOS[idx] || G1_VIDEOS[0];
        downloadMp4File(item.video, buildMp4ExportName(item, idx), dlBtn);
      });
    });
  }

  function renderG1MpjpeChart() {
    const svg = document.getElementById("chart-g1-mpjpe");
    if (!svg) return;
    const tasks = G1_VIDEOS.filter(v => v.inChart);
    const W = 1040;
    const rowH = 25;
    const topPad = 36;
    const botPad = 30;
    const H = topPad + tasks.length * rowH + botPad;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

    const leftX = 166;
    const rightPad = 120;
    const plotW = W - leftX - rightPad;
    const maxVal = 310;
    const xOf = mm => leftX + Math.min(1, Math.max(0, mm / maxVal)) * plotW;

    let out = "";
    [0, 50, 100, 150, 200, 250, 300].forEach(tk => {
      const x = xOf(tk);
      out += `<line x1="${x.toFixed(1)}" y1="${topPad - 10}" x2="${x.toFixed(1)}" y2="${H - botPad + 4}" stroke="var(--grid)" stroke-width="1" />`;
      out += `<text x="${x.toFixed(1)}" y="${topPad - 15}" text-anchor="middle" fill="var(--fg-muted)" font-family="var(--mono)" font-size="10">${tk} mm</text>`;
    });

    tasks.forEach((t, idx) => {
      const y0 = topPad + idx * rowH;
      if (idx % 2 === 1) {
        out += `<rect x="8" y="${y0 - 2}" width="${W - 16}" height="${rowH}" rx="4" fill="var(--surface-tint)" opacity="0.55" />`;
      }
      const labelColor = (t.cat === "cmu" || t.cat === "dr") ? "var(--a100)" : "var(--fg)";
      out += `<text x="${leftX - 10}" y="${y0 + 15}" text-anchor="end" fill="${labelColor}" font-size="11.2" font-weight="${t.cat === 'cmu' || t.cat === 'dr' ? '700' : '600'}">${t.shortLabel}</text>`;

      const bars = [
        { val: t.ours.mm, up: t.ours.up, y: y0 + 2.5, col: "var(--a100)", tag: "SuperMimic(单卡4h)" },
        { val: t.dyn.mm,  up: t.dyn.up,  y: y0 + 9.0, col: "var(--agx)",  tag: "SuperMimic Dyn" },
        { val: t.sonic.mm,up: t.sonic.up,y: y0 + 15.5,col: "var(--k3)",   tag: "SONIC v1.1" }
      ];
      bars.forEach(b => {
        const bw = Math.max(3, xOf(b.val) - leftX);
        const fill = b.up ? b.col : "var(--err)";
        const op = b.up ? "0.92" : "0.42";
        out += `<rect x="${leftX}" y="${b.y.toFixed(1)}" width="${bw.toFixed(1)}" height="5.2" rx="2" fill="${fill}" opacity="${op}" />`;
        if (!b.up) {
          out += `<text x="${(leftX + bw + 5).toFixed(1)}" y="${(b.y + 4.8).toFixed(1)}" fill="var(--err)" font-family="var(--mono)" font-size="8.6" font-weight="700">DOWN (${b.val.toFixed(0)})</text>`;
        }
      });

      const okMark = t.ours.up ? "✓" : "✗";
      const okCol = t.ours.up ? "var(--ok)" : "var(--err)";
      out += `<text x="${W - 10}" y="${y0 + 15}" text-anchor="end" fill="${okCol}" font-family="var(--mono)" font-size="10.2" font-weight="680">${t.ours.mm.toFixed(1)} mm ${okMark}</text>`;
    });

    out += `<text x="${leftX}" y="${H - 6}" fill="var(--fg-muted)" font-family="var(--mono)" font-size="10.2">14-Body 局部跟踪误差 MPJPE (mm ↓ 越短越准) · 纯净微调全集平均 66.0 mm (18/19 完赛 · 最高滞空 101.7 cm)</text>`;
    svg.innerHTML = out;
  }

  function renderK3SuperMimicSection() {
    const grid = document.getElementById("k3-video-grid");
    if (grid) {
      grid.innerHTML = K3_SUPERMIMIC_VIDEOS.map((v, idx) => {
        const dlName = buildAnyMp4ExportName(v);
        return `
          <article class="g1-vcard${v.id === currentCinemaId ? " is-active" : ""}" data-card-id="${v.id}">
            <div class="g1-vcard-player">
              <video class="g1-managed-video" controls playsinline preload="none" poster="${withVer(v.poster)}" data-mp4="${v.video}">
                ${buildVideoSourcesHtml(v.video)}
              </video>
              <button type="button" class="g1-play-overlay" aria-label="播放 ${v.title}">
                <span class="g1-play-pill">
                  <span class="g1-play-tri"></span>
                  <span class="g1-spinner"></span>
                  <span>点击播放 K3 vs A100</span>
                </span>
              </button>
              <span class="g1-vcard-cat ${v.catCls}">${v.catBadge}</span>
              <span class="g1-vcard-dur">${v.dur}</span>
            </div>
            <div class="g1-vcard-body">
              <div class="g1-vcard-head">
                <h3 class="g1-vcard-title">${v.title}</h3>
                <span class="g1-vcard-src">${v.source}</span>
              </div>
              <p class="g1-vcard-desc">${v.desc}</p>
              <div class="g1-vcard-metrics">
                <div class="g1-vm-cell">
                  <div class="g1-vm-k">SpacemiT K3 (8T)</div>
                  <div class="g1-vm-v" style="color:var(--k3)">${v.ours.mm.toFixed(1)}mm UP</div>
                </div>
                <div class="g1-vm-cell">
                  <div class="g1-vm-k">NVIDIA A100 基线</div>
                  <div class="g1-vm-v" style="color:var(--a100)">${v.dyn.mm.toFixed(1)}mm UP</div>
                </div>
                <div class="g1-vm-cell">
                  <div class="g1-vm-k">${v.sonic.name}</div>
                  <div class="g1-vm-v" style="color:var(--ok)">${v.sonic.text}</div>
                </div>
              </div>
              <div class="g1-vcard-foot">
                <button type="button" class="g1-stage-btn" data-k3-promote="${v.id}">大屏慢放检视 (0.5×) ↗</button>
                <a class="g1-dl-mp4-btn" href="${withVer(v.video)}" download="${dlName}" data-k3-dl="${v.id}" title="导出 MP4 (${dlName})">⬇ 导出 MP4</a>
              </div>
            </div>
          </article>
        `;
      }).join("");

      grid.querySelectorAll(".g1-vcard-player").forEach(playerWrap => {
        const vidEl = playerWrap.querySelector("video.g1-managed-video");
        const overlayBtn = playerWrap.querySelector(".g1-play-overlay");
        const mp4 = vidEl ? vidEl.getAttribute("data-mp4") : "";
        wireVideoElement(vidEl, mp4, overlayBtn);
      });

      grid.querySelectorAll("[data-k3-promote]").forEach(btn => {
        btn.addEventListener("click", () => {
          if (typeof window.ecbRecordJump === "function") window.ecbRecordJump("K3 实测录屏", btn, document.getElementById("g1-cinema-anchor"));
          const id = btn.getAttribute("data-k3-promote");
          loadIntoCinema(id, true);
          const anchor = document.getElementById("g1-cinema-anchor");
          if (anchor) anchor.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
      });

      grid.querySelectorAll("[data-k3-dl]").forEach(dlBtn => {
        dlBtn.addEventListener("click", e => {
          e.preventDefault();
          const item = findAnyVideoById(dlBtn.getAttribute("data-k3-dl"));
          downloadMp4File(item.video, buildAnyMp4ExportName(item), dlBtn);
        });
      });
    }

    const k3BatchBtn = document.getElementById("k3-batch-export-mp4");
    if (k3BatchBtn && !k3BatchBtn.hasAttribute("data-wired")) {
      k3BatchBtn.setAttribute("data-wired", "1");
      k3BatchBtn.addEventListener("click", async () => {
        if (k3BatchBtn.hasAttribute("data-busy")) return;
        k3BatchBtn.setAttribute("data-busy", "1");
        for (let i = 0; i < K3_SUPERMIMIC_VIDEOS.length; i++) {
          const it = K3_SUPERMIMIC_VIDEOS[i];
          k3BatchBtn.textContent = `导出中 (${i + 1}/${K3_SUPERMIMIC_VIDEOS.length})...`;
          await downloadMp4File(it.video, buildAnyMp4ExportName(it), null);
          await new Promise(r => setTimeout(r, 320));
        }
        k3BatchBtn.textContent = `已导出 ${K3_SUPERMIMIC_VIDEOS.length} 支 K3 MP4 ✓`;
        setTimeout(() => {
          k3BatchBtn.removeAttribute("data-busy");
          k3BatchBtn.textContent = `⬇ 批量导出 6 支 K3 vs A100 MP4`;
        }, 2200);
      });
    }

    const svg = document.getElementById("chart-k3-supermimic");
    if (!svg) return;
    const W = 1040;
    const H = 310;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

    let out = "";
    // Panel A (Left): K3 Latency & Scaling vs 20ms Deadline & SONIC v1.1 on K3
    const ax0 = 188, ax1 = 486, aw = ax1 - ax0;
    const ay0 = 36, rowH = 29;
    const maxMs = 21.0;
    const xMs = ms => ax0 + Math.min(1, ms / maxMs) * aw;

    out += `<text x="12" y="18" fill="var(--fg)" font-size="12.2" font-weight="700">A · SpacemiT K3 线程扩展延时 (ms ↓) vs 同板 SONIC v1.1</text>`;
    [0, 5, 10, 15, 20].forEach(tk => {
      const x = xMs(tk);
      const isLine20 = tk === 20;
      out += `<line x1="${x.toFixed(1)}" y1="${ay0 - 6}" x2="${x.toFixed(1)}" y2="${ay0 + K3_SCALING_BENCH.length * rowH}" stroke="${isLine20 ? "var(--err)" : "var(--grid)"}" stroke-width="${isLine20 ? "1.6" : "1"}" ${isLine20 ? 'stroke-dasharray="4 3"' : ""} />`;
      out += `<text x="${x.toFixed(1)}" y="${ay0 - 11}" text-anchor="middle" fill="${isLine20 ? "var(--err)" : "var(--fg-muted)"}" font-family="var(--mono)" font-size="9.5" font-weight="${isLine20 ? "700" : "500"}">${isLine20 ? "20ms (50Hz)" : tk + "ms"}</text>`;
    });

    K3_SCALING_BENCH.forEach((r, idx) => {
      const y = ay0 + idx * rowH;
      const bw = Math.max(4, xMs(r.p50) - ax0);
      out += `<text x="${ax0 - 8}" y="${y + 15}" text-anchor="end" fill="${idx === 0 ? "var(--k3)" : (idx === 7 ? "var(--err)" : "var(--fg)")}" font-size="10.6" font-weight="${idx === 0 || idx === 7 ? "700" : "600"}">${r.label}</text>`;
      out += `<rect x="${ax0}" y="${y + 4}" width="${bw.toFixed(1)}" height="14" rx="3" fill="${r.col}" opacity="0.88" />`;
      const tx = Math.min(ax1 - 4, ax0 + bw + 6);
      const anchor = (ax0 + bw > ax1 - 115) ? "end" : "start";
      const labelX = anchor === "end" ? (ax0 + bw - 5) : tx;
      const labelFill = anchor === "end" ? "#ffffff" : "var(--fg-sec)";
      out += `<text x="${labelX.toFixed(1)}" y="${y + 14.5}" text-anchor="${anchor}" fill="${labelFill}" font-family="var(--mono)" font-size="9.4" font-weight="680">${r.p50.toFixed(2)}ms (${r.hz.toFixed(0)}Hz)</text>`;
    });

    // Divider
    out += `<line x1="518" y1="8" x2="518" y2="${H - 12}" stroke="var(--hairline-strong)" stroke-width="1" />`;

    // Panel B (Right): 6 Non-Dance Closed-Loop MPJPE Parity (K3 vs A100)
    const bx0 = 668, bx1 = 968, bwTot = bx1 - bx0;
    const by0 = 42, rowHB = 38;
    const maxMm = 200.0;
    const xMm = mm => bx0 + Math.min(1, mm / maxMm) * bwTot;

    out += `<text x="536" y="18" fill="var(--fg)" font-size="12.2" font-weight="700">B · 6 项非舞蹈同款动作闭环误差：K3 (70.3mm) vs A100 (70.6mm)</text>`;
    [0, 50, 100, 150, 200].forEach(tk => {
      const x = xMm(tk);
      out += `<line x1="${x.toFixed(1)}" y1="${by0 - 6}" x2="${x.toFixed(1)}" y2="${by0 + K3_SUPERMIMIC_VIDEOS.length * rowHB - 4}" stroke="var(--grid)" stroke-width="1" />`;
      out += `<text x="${x.toFixed(1)}" y="${by0 - 11}" text-anchor="middle" fill="var(--fg-muted)" font-family="var(--mono)" font-size="9.5">${tk} mm</text>`;
    });

    K3_SUPERMIMIC_VIDEOS.forEach((v, idx) => {
      const y = by0 + idx * rowHB;
      out += `<text x="${bx0 - 8}" y="${y + 19}" text-anchor="end" fill="var(--fg)" font-size="10.8" font-weight="650">${v.shortLabel}</text>`;
      const wK3 = Math.max(4, xMm(v.ours.mm) - bx0);
      const wA1 = Math.max(4, xMm(v.dyn.mm) - bx0);
      out += `<rect x="${bx0}" y="${y + 4}" width="${wK3.toFixed(1)}" height="10" rx="2.5" fill="var(--k3)" opacity="0.92" />`;
      out += `<rect x="${bx0}" y="${y + 17}" width="${wA1.toFixed(1)}" height="10" rx="2.5" fill="var(--a100)" opacity="0.88" />`;
      const delta = (v.ours.mm - v.dyn.mm);
      const dStr = (delta >= 0 ? "+" : "") + delta.toFixed(1);
      out += `<text x="${W - 8}" y="${y + 19}" text-anchor="end" fill="var(--ok)" font-family="var(--mono)" font-size="9.8" font-weight="700">Δ${dStr}mm ✓</text>`;
    });

    out += `<text x="12" y="${H - 8}" fill="var(--fg-muted)" font-family="var(--mono)" font-size="9.8">SpacemiT K3 (8×X100 2.4GHz, ORT 1.24.2 SpaceMIT EP, MuJoCo 3.5.0) · 全程 0.00% 超时 · 橙条=K3实机  青条=A100基线</text>`;
    svg.innerHTML = out;
  }

  function initG1Showcase() {
    const cinemaVid = document.getElementById("g1-cinema-video");
    if (!cinemaVid) return;

    const cinemaWrap = cinemaVid.parentElement;
    let cinemaOverlay = cinemaWrap ? cinemaWrap.querySelector(".g1-play-overlay") : null;
    if (cinemaWrap && !cinemaOverlay) {
      cinemaOverlay = document.createElement("button");
      cinemaOverlay.type = "button";
      cinemaOverlay.className = "g1-play-overlay";
      cinemaOverlay.setAttribute("aria-label", "播放大屏仿真视频");
      cinemaOverlay.innerHTML = `
        <span class="g1-play-pill">
          <span class="g1-play-tri"></span>
          <span class="g1-spinner"></span>
          <span>点击播放仿真视频</span>
        </span>
      `;
      cinemaWrap.appendChild(cinemaOverlay);
    }

    const speedBtnsWrap = document.getElementById("g1-speed-btns");
    if (speedBtnsWrap && !document.getElementById("g1-export-mp4-btn")) {
      const dlA = document.createElement("a");
      dlA.id = "g1-export-mp4-btn";
      dlA.className = "g1-spd-btn is-mp4-dl";
      dlA.href = withVer(K3_SUPERMIMIC_VIDEOS[0].video);
      dlA.download = buildAnyMp4ExportName(K3_SUPERMIMIC_VIDEOS[0]);
      dlA.textContent = "⬇ 导出 MP4";
      dlA.title = "将当前大屏视频导出为 H.264 MP4 文件";
      dlA.addEventListener("click", e => {
        e.preventDefault();
        const item = findAnyVideoById(currentCinemaId);
        downloadMp4File(item.video, buildAnyMp4ExportName(item), dlA);
      });
      speedBtnsWrap.appendChild(dlA);
    }
    if (speedBtnsWrap && !document.getElementById("g1-direct-video-link")) {
      const a = document.createElement("a");
      a.id = "g1-direct-video-link";
      a.className = "g1-spd-btn";
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = "MP4 直链 ↗";
      a.href = withVer(K3_SUPERMIMIC_VIDEOS[0].video);
      speedBtnsWrap.appendChild(a);
    }

    const searchElForToolbar = document.getElementById("g1-video-search");
    if (searchElForToolbar && !document.getElementById("g1-batch-export-mp4")) {
      const parentBar = searchElForToolbar.parentElement;
      const rightWrap = document.createElement("div");
      rightWrap.className = "g1-gallery-toolbar-right";
      parentBar.insertBefore(rightWrap, searchElForToolbar);
      rightWrap.appendChild(searchElForToolbar);

      const batchBtn = document.createElement("button");
      batchBtn.type = "button";
      batchBtn.id = "g1-batch-export-mp4";
      batchBtn.className = "g1-batch-mp4-btn";
      batchBtn.textContent = `⬇ 批量导出当前 MP4 (${G1_VIDEOS.length} 支)`;
      batchBtn.addEventListener("click", async () => {
        if (batchBtn.hasAttribute("data-busy")) return;
        const items = getFilteredVideos();
        if (!items.length) return;
        batchBtn.setAttribute("data-busy", "1");
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          const gIdx = Math.max(0, G1_VIDEOS.findIndex(x => x.id === it.id));
          batchBtn.textContent = `导出中 (${i + 1}/${items.length})...`;
          await downloadMp4File(it.video, buildMp4ExportName(it, gIdx), null);
          await new Promise(r => setTimeout(r, 320));
        }
        batchBtn.textContent = `已导出 ${items.length} 支 MP4 ✓`;
        setTimeout(() => {
          batchBtn.removeAttribute("data-busy");
          batchBtn.textContent = `⬇ 批量导出当前 MP4 (${getFilteredVideos().length} 支)`;
        }, 2200);
      });
      rightWrap.appendChild(batchBtn);
    }

    wireVideoElement(cinemaVid, K3_SUPERMIMIC_VIDEOS[0].video, cinemaOverlay);

    document.querySelectorAll("#g1-speed-btns button.g1-spd-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#g1-speed-btns button.g1-spd-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentPlaybackRate = parseFloat(btn.getAttribute("data-spd") || "1.0");
        cinemaVid.playbackRate = currentPlaybackRate;
      });
    });

    document.querySelectorAll("#g1-cat-seg .seg-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#g1-cat-seg .seg-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        activeCat = btn.getAttribute("data-g1cat") || "all";
        renderGalleryGrid();
      });
    });

    const searchEl = document.getElementById("g1-video-search");
    if (searchEl) {
      searchEl.addEventListener("input", e => {
        queryText = e.target.value.trim().toLowerCase();
        renderGalleryGrid();
      });
    }

    // Force fresh reload of v=6 sources into Cinema on init (default to K3 vs A100 1.00m Airborne Flip)
    cinemaVid.removeAttribute("data-vid-id");
    loadIntoCinema(K3_SUPERMIMIC_VIDEOS[0].id, false);
    renderK3SuperMimicSection();
    renderGalleryGrid();
    renderG1MpjpeChart();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initG1Showcase);
  } else {
    initG1Showcase();
  }
})();
