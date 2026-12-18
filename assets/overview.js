(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const chips = ["a100", "agx", "nx", "k3"];
  const labels = ["A100 / EPYC", "AGX Orin", "Orin NX", "K3"];
  const rows = BENCH_DATA.algos;
  // The label describes the timed path, not every program used in evaluation.
  const notes = {
    "L1-1": ["Fast-FoundationStereo", "双目图像对", "GPU", "匹配代价体", "A100 的 GWC 模块换成 Triton 后提速 30.13 倍，整次前向提速 1.27 倍。这项对照使用固定分辨率。", "PyTorch FP16", "ONNX CPU FP32 · 8 线程"],
    "L1-2": ["VGGT-1B", "多视图场景", "GPU", "多帧前向", "A100 峰值显存 10.33 GiB。按整景计时，帧数随场景变化，不能换算成单帧延迟。K3 预检未通过。", "PyTorch BF16", "算力预检"],
    "L1-3": ["Depth Anything 3", "多视图场景", "GPU", "场景规模", "三台 GPU 测 HiRoom 全部 30 景。K3 的计时仅取 10、12、18 帧代表场景，未计入 TSDF 重建。", "PyTorch BF16", "CPU FP32 · 代表场景"],
    "L2-1": ["EASG", "文本生成", "GPU", "逐词生成", "单请求生成时间与输出长度有关。K3 对真实输入生成 100 个 token 至结束。解析成功不能代替 LIBERO 任务成功。", "自回归生成 · B=1", "CPU FP32 · 100 token"],
    "L2-2": ["LingBot-VLA 2.0", "动作块", "GPU", "去噪 · 内存容量", "AGX 专项中去噪用时约 2.02 秒。主表为 RoboTwin 开环回放，NX 出现内存分配或断言失败，K3 为内存预检受限。", "BF16 · 开环", "内存预检"],
    "L2-3": ["π₀.₅", "50 步动作块", "GPU", "多步去噪", "AGX 专项中去噪用时约 597 ms。吞吐按动作块计，不能直接按 50 倍换算为实时控制频率。", "LeRobot · PI05", "内存不足"],
    "L3-1": ["Pinocchio + Pink", "逆解步", "CPU", "QP 求解器", "统一使用 DAQP。EPYC 上换用 ProxQP 后，中位耗时从 0.104 增至 0.134 ms，严格成功率从 66.92% 降至 58.93%。", "Pink · DAQP", "Pink · DAQP"],
    "L3-2": ["PolicyIK", "逆解步", "CPU", "观测与 MLP", "整步含运动学、观测和增益调度。K3 单测网络前向为 0.371 ms，整步 0.637 ms。仿真中还观察到约 17.5 mm 的位置偏差。", "CPU · 端到端逆解", "CPU · 端到端逆解"],
    "L3-3": ["OSCBF", "安全滤波步", "CPU", "高频下的长尾", "表中预算为 2 ms。若收紧至 1 ms，EPYC、AGX、NX 的超期率分别为 0.54%、28.21%、77.29%。K3 缺少对应的 jaxlib。", "JAX · XLA CPU", "缺 jaxlib"],
    "L4-1": ["GEAR-SONIC", "编解码", "GPU", "4096² 全连接层", "主表测策略推理。专项实验另测 AGX CPU 编解码、GPU 算子和带调度的仿真响应。K3 使用 IME2，需同时检查动作跟踪误差。", "ONNX Runtime CUDA", "IME2 · 4 线程"],
    "L4-2": ["Unitree G1", "控制拍", "CPU", "策略与观测", "60 秒 MuJoCo 行走仿真，计时包含观测、策略与力矩计算。K3 纯策略用时 0.328 ms。吞吐是计算能力，行走控制频率为 50 Hz。", "TorchScript · CPU", "CPU · 单线程"],
    "L4-3": ["OpenLoong", "WBC 测速", "CPU", "串行 MPC 超时", "表中仅为 wbc_speed_test。加入 MPC 的完整串行控制在 1 ms 下四平台均有超期，不能用测速值判断完整控制是否达标。", "C++ · WBC 测速", "C++ · WBC 测速"]
  };
  const shortNames = {
    "L1-1":"FFS", "L1-2":"VGGT", "L1-3":"DA3", "L2-2":"LingBot", "L3-1":"Pink", "L4-1":"SONIC"
  };
  const related = {
    "L1-1":["sec-operators","查看双目算子"],
    "L1-2":["sec-official","查看精度对比"],
    "L1-3":["sec-official","查看精度对比"],
    "L2-1":["sec-official","查看任务表现"],
    "L2-2":["sec-operators","查看去噪耗时"],
    "L2-3":["sec-operators","查看去噪耗时"],
    "L3-1":["op-motion","查看运动学算子"],
    "L3-2":["sec-experiments","查看算子实验"],
    "L3-3":["sec-systems","查看实时性"],
    "L4-1":["op-decoder","查看解码热点"],
    "L4-2":["sec-experiments","查看延迟实验"],
    "L4-3":["op-motion","查看完整周期"]
  };
  const unavailable = {"L1-2":"算力受限", "L2-2":"内存预检", "L2-3":"内存不足", "L3-3":"缺 jaxlib"};
  const limits = (r,c) => c==="nx" ? "分配失败" : unavailable[r.id] || "未测";
  const separate = (r,c) => c==="k3" && r.tier<=2;
  const fmt = (x,d=2) => x.toLocaleString("en-US", {maximumFractionDigits:d,minimumFractionDigits:d});
  const time = x => x>=1000 ? fmt(x/1000,x>=100000?1:2)+" s" : fmt(x,x<1?3:2)+" ms";
  const rate = x => fmt(x,x<.01?4:x<1?3:x>=100?0:2);
  const metricHints = {
    Ms:"同一行内，条越短越快", P99:"同一行内，条越短越快",
    NumHz:"每秒完成的单元数，条越长越好",
    relative:"相对服务器的 P50，用时越少越好",
    budget:"P50 ÷ 周期预算，超过 1 倍即超期"
  };
  const layers = ["全部","感知","决策","逆解","控制"];
  let layer=0, selected="";
  const metric = $("ov-metric");
  const compact = matchMedia("(max-width:760px)");

  function measure(r,c) {
    if (!Number.isFinite(r[c+"Ms"])) return null;
    if (metric.value==="relative") return r[c+"Ms"]/r.a100Ms;
    if (metric.value==="budget") return r[c+"Ms"]/r.budgetMs;
    return r[c+metric.value];
  }

  function format(v,tier) {
    if (metric.value==="NumHz") return rate(v);
    if (metric.value==="relative" || metric.value==="budget") return fmt(v,v>=1000?0:v>=100?1:v<.1?3:2);
    if (tier<=2) return fmt(v/1000,v<1000?4:v<10000?3:v<100000?2:1);
    return fmt(v,v<1?3:2);
  }

  function cell(r,c,v,max) {
    const alt=separate(r,c);
    if (v===null) return `<td class="ov-na">${limits(r,c)}</td>`;
    if (alt && metric.value==="relative") return '<td class="ov-na">单列 *</td>';
    const over=metric.value==="budget" && v>1;
    return `<td class="ov-${c}${over?" ov-over":""}">
      <span class="ov-value">${format(v,r.tier)}${alt?" *":""}</span>
      ${alt?"":`<div class="ov-track"><i style="width:${100*v/max}%"></i></div>`}
    </td>`;
  }

  function detail(r) {
    const [name,unit,path,signal,desc,backend,k3]=notes[r.id];
    const [target,label]=related[r.id];
    const info=chips.map((c,i)=>{
      const yes=Number.isFinite(r[c+"Ms"]);
      const processor=i===0 ? (path==="CPU"?"EPYC 9554":"A100") : labels[i];
      const values=yes ? `<td>${time(r[c+"Ms"])}</td><td>${time(r[c+"P99"])}</td><td>${rate(r[c+"NumHz"])}</td>` : '<td colspan="3">无有效计时</td>';
      return `<tr class="ov-${c}"><th scope="row">${processor}<small>${yes?(c==="k3"?k3:backend):limits(r,c)}</small></th>${values}</tr>`;
    }).join("");
    return `<tr class="ov-extra"><td colspan="${compact.matches?5:6}"><div class="ov-expanded">
      <div>
        <h3>${name} · ${signal}</h3><p>${desc}</p>
        <p class="ov-context">按${unit}计时，预算 ${time(r.budgetMs)}。<br>${r.dataset}</p>
        <a href="#${target}">${label} →</a><a href="#record-${r.id}">查看台账 →</a>
      </div>
      <table class="ov-data" aria-label="${name} 的测试条件">
        <thead><tr><th>执行后端</th><th>P50</th><th>P99</th><th>吞吐 / 秒</th></tr></thead>
        <tbody>${info}</tbody>
      </table>
    </div></td></tr>`;
  }

  function group(tier) {
    const set=rows.filter(r=>r.tier===tier);
    const unit=metric.value==="NumHz"?"单元/秒":metric.value==="budget" || metric.value==="relative"?"倍":tier<=2?"秒":"毫秒";
    const heading=layers[tier];
    const span=set.length+Number(set.some(r=>r.id===selected));
    const tierCell=`<th class="ov-tier" rowspan="${span}">${heading}<small>${unit}</small></th>`;
    return `<tr class="ov-mobile-group"><th colspan="5">${heading} · ${unit}</th></tr>`+set.map((r,index)=>{
      const [name,,,signal]=notes[r.id];
      const open=selected===r.id;
      const values=chips.map(c=>measure(r,c));
      const max=Math.max(...values.filter((v,i)=>!separate(r,chips[i])&&v!==null));
      const cells=chips.map((c,i)=>cell(r,c,values[i],max)).join("");
      const budget=metric.value==="budget"?`<small>${time(r.budgetMs)}</small>`:"";
      return `<tr data-row="${r.id}" class="ov-row${index===0?" ov-group":""}${open?" ov-open":""}">
        ${index===0?tierCell:""}
        <th scope="row"><button aria-expanded="${open}" aria-label="${name} 的测试详情">
          <span class="ov-full">${name}</span><span class="ov-short">${shortNames[r.id]||name}</span>${budget}
        </button></th>
        ${cells}<td class="ov-signal">${signal}</td></tr>${open?detail(r):""}`;
    }).join("");
  }

  function draw() {
    $("ov-scale").textContent=metricHints[metric.value]+(compact.matches?" · 点开算法看瓶颈":"");
    $("ov-exception").hidden=layer>2;
    $("ov-body").innerHTML=(layer?[layer]:[1,2,3,4]).map(group).join("");
  }
  $("ov-body").addEventListener("click",ev=>{
    const row=ev.target.closest("[data-row]");
    if (!row || ev.target.closest(".ov-tier")) return;
    const id=row.dataset.row;
    selected=selected===id?"":id;
    draw();
    const button=$("ov-body").querySelector(`[data-row="${id}"] button`);
    button.focus({preventScroll:true});
    if (selected) {
      const row=button.closest("tr").getBoundingClientRect();
      const bottom=$("ov-body").querySelector(".ov-extra").getBoundingClientRect().bottom;
      const available=row.top-$("ov-columns").getBoundingClientRect().height-document.querySelector(".site-header").offsetHeight-8;
      window.scrollBy({top:Math.min(available,Math.max(0,bottom+12-innerHeight)),behavior:"instant"});
    }
  });
  $("ov-layer").addEventListener("click",ev=>{
    const target=ev.target.closest("button");
    if (!target) return;
    for (const btn of ev.currentTarget.children) btn.setAttribute("aria-pressed",String(btn===target));
    layer=Number(target.dataset.layer);
    selected="";
    draw();
  });
  metric.addEventListener("change",draw);
  compact.addEventListener("change",draw);
  draw();
})();
