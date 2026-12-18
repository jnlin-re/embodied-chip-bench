(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const chips = ["a100", "agx", "nx", "k3"];
  const labels = ["A100 / EPYC", "AGX Orin", "Orin NX", "K3"];
  const configs = ["80 GB · 9554", "64 GB", "16 GB", "RISC-V"];
  const rows = BENCH_DATA.algos;
  // The label describes the timed path, not every program used in evaluation.
  const notes = {
    "L1-1": ["Fast-FoundationStereo", "双目图像对", "GPU", "匹配代价体", "A100 的 GWC 模块换成 Triton 后提速 30.13 倍，整次前向提速 1.27 倍。下方专项使用固定分辨率。", "PyTorch FP16", "ONNX CPU FP32 · 8 线程"],
    "L1-2": ["VGGT-1B", "多视图场景", "GPU", "多帧前向", "A100 峰值显存 10.33 GiB。按整景计时，帧数随场景变化，不能换算成单帧延迟。K3 预检未通过。", "PyTorch BF16", "算力预检"],
    "L1-3": ["Depth Anything 3", "多视图场景", "GPU", "场景规模", "三台 GPU 测 HiRoom 全部 30 景。K3 的计时仅取 10、12、18 帧三个代表场景，未计入 TSDF 重建。其精度另取 30 景，三次计时不展示 P99。", "PyTorch BF16", "CPU FP32 · 代表场景"],
    "L2-1": ["EASG", "文本生成", "GPU", "逐词生成", "单请求生成时间与输出长度有关。K3 只计时一次，完整生成 100 个 token，不展示 P99。解析成功不能代替 LIBERO 任务成功。", "自回归生成 · B=1", "CPU FP32 · 100 token"],
    "L2-2": ["LingBot-VLA 2.0", "动作块", "GPU", "去噪 · 内存容量", "AGX 专项中去噪用时约 2.02 秒。主表为 RoboTwin 开环回放，NX 出现内存分配或断言失败，K3 为内存预检受限。", "BF16 · 开环", "内存预检"],
    "L2-3": ["π₀.₅", "50 步动作块", "GPU", "多步去噪", "AGX 专项中去噪用时约 597 ms。吞吐按动作块计，不能直接按 50 倍换算为实时控制频率。", "LeRobot · PI05", "内存不足"],
    "L3-1": ["Pinocchio + Pink", "逆解步", "CPU", "QP 求解器选择", "统一使用 DAQP。EPYC 上换用 ProxQP 后，中位耗时从 0.104 增至 0.134 ms，严格成功率从 66.92% 降至 58.93%。", "Pink · DAQP", "Pink · DAQP"],
    "L3-2": ["PolicyIK", "逆解步", "CPU", "观测与 MLP", "整步含运动学、观测和增益调度。K3 单测网络前向为 0.371 ms，整步 0.637 ms。仿真中还观察到约 17.5 mm 的位置偏差。", "CPU · 端到端逆解", "CPU · 端到端逆解"],
    "L3-3": ["OSCBF", "安全滤波步", "CPU", "高频下的长尾", "表中预算为 2 ms。若收紧至 1 ms，EPYC、AGX、NX 的超期率分别为 0.54%、28.21%、77.29%。K3 缺少对应的 jaxlib。", "JAX · XLA CPU", "缺 jaxlib"],
    "L4-1": ["GEAR-SONIC", "编解码", "GPU", "4096² 全连接层", "主表测策略推理。下方另测 AGX CPU 编解码、GPU 算子和带调度的仿真响应。K3 使用 IME2，需同时检查动作跟踪误差。", "ONNX Runtime CUDA", "IME2 · 4 线程"],
    "L4-2": ["Unitree G1", "控制拍", "CPU", "策略与观测", "60 秒 MuJoCo 行走仿真，计时包含观测、策略与力矩计算。K3 纯策略用时 0.328 ms。吞吐是计算能力，行走控制频率为 50 Hz。", "TorchScript · CPU", "CPU · 单线程"],
    "L4-3": ["OpenLoong", "WBC 测速", "CPU", "串行 MPC 超期", "表中仅为 wbc_speed_test。加入 MPC 的完整串行控制在 1 ms 下四平台均有超期，不能用测速值判断完整控制是否达标。", "C++ · WBC 测速", "C++ · WBC 测速"]
  };
  const evidence = {
    "L1-1":"A100 整网提速 1.27×", "L1-2":"A100 峰值 10.33 GiB", "L1-3":"K3 仅测代表场景",
    "L2-1":"K3 完整生成 100 token", "L2-2":"AGX 去噪约占 88%", "L2-3":"AGX 去噪约占 58%",
    "L3-1":"换求解器影响成功率", "L3-2":"K3 纯网络 0.371 ms", "L3-3":"NX 在 1 ms 下超期 77%",
    "L4-1":"占 AGX GPU 解码约 38%", "L4-2":"K3 纯策略 0.328 ms", "L4-3":"K3 完整周期超期 100%"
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
  const unavailable = {"L1-2":"算力预检", "L2-2":"内存预检", "L2-3":"内存不足", "L3-3":"缺 jaxlib"};
  const limits = (r,c) => c==="nx" ? "分配失败" : unavailable[r.id] || "未测";
  const separate = (r,c) => c==="k3" && r.tier<=2;
  const smallSample = (r,c) => c==="k3" && ({"L1-3":3,"L2-1":1})[r.id];
  const fmt = (x,d=2) => x.toLocaleString("en-US", {maximumFractionDigits:d,minimumFractionDigits:d});
  const time = x => x>=1000 ? [fmt(x/1000,x>=100000?1:2),"s"] : [fmt(x,x<1?3:2),"ms"];
  const rate = x => [fmt(x,x<.01?4:x<1?3:x>=100?0:2),"/s"];
  const asText = value => value.join(" ");
  const chipsDone = rows.flatMap(r=>chips.filter(c=>Number.isFinite(r[c+"Ms"]))).length;
  $("ov-stats").innerHTML = [[chips.length,"平台"],[rows.length,"算法"],[chipsDone,"项有计时"],[rows.length*chips.length-chipsDone,"项受限"]]
    .map(([n,t])=>`<span><b>${n}</b>${t}</span>`).join("");
  $("ov-columns").innerHTML = `<tr><th scope="col">算法 <small>测试单元</small></th>${chips.map((c,i)=>
    `<th scope="col" class="ov-${c}"><i class="ov-dot"></i>${labels[i]}<small>${configs[i]}</small></th>`).join("")}<th scope="col">瓶颈或关注点</th></tr>`;
  let metric="Ms", layer=0, selected="";
  function get(r,c) {
    if (metric==="budget") return r[c+"Ms"]/r.budgetMs;
    if (metric==="relative") return r[c+"Ms"]/r.a100Ms;
    return r[c+metric];
  }
  function cell(r,c,i,max) {
    const v=get(r,c);
    const start=`<td class="ov-${c}"><span class="ov-mob">${labels[i]}</span>`;
    if (!Number.isFinite(r[c+"Ms"]) || !Number.isFinite(v)) return start+`<span class="ov-na">${limits(r,c)}</span></td>`;
    const alt=separate(r,c);
    if (metric==="P99" && smallSample(r,c)) return start+`<span class="ov-na">仅 ${smallSample(r,c)} 次 *</span></td>`;
    if (alt && metric==="relative") return start+'<span class="ov-na">单列 *</span></td>';
    const [num,unit]=["budget","relative"].includes(metric) ? [fmt(v,v<.1?3:2),"×"] :
      metric==="NumHz" ? rate(v) : r.tier<=2 ? [fmt(v/1000,v<1000?4:v<10000?3:v<100000?2:1),"s"] : time(v);
    const mark=metric==="budget" ? (v>1?" ov-over":" ov-in") : "";
    return start+`<div class="ov-value${mark}">${num}<small>${unit}${alt?" *":""}</small></div>
      ${alt?'<div class="ov-dash"></div>':`<div class="ov-track"><i style="width:${100*v/max}%"></i></div>`}</td>`;
  }
  function detail(r) {
    const [name,unit,path,,desc,backend,k3]=notes[r.id];
    const [target,label]=related[r.id];
    const info=chips.map((c,i)=>{
      const yes=Number.isFinite(r[c+"Ms"]);
      const n=smallSample(r,c);
      const values=yes ? `<b>${asText(time(r[c+"Ms"]))} · ${n?"仅 "+n+" 次":asText(time(r[c+"P99"]))}</b><span>${asText(rate(r[c+"NumHz"]))}</span>` : "<b>无有效计时</b>";
      return `<div class="ov-${c}"><strong>${i===0?(path==="CPU"?"EPYC 9554":"A100"):labels[i]}</strong> ${yes?(c==="k3"?k3:backend):limits(r,c)}${values}</div>`;
    }).join("");
    return `<tr class="ov-extra"><td colspan="6"><div class="ov-expanded"><p><b>${name} · ${unit}</b>　${desc}</p>
      <div class="ov-spec">${info}</div><p>依次为 P50、P99 和每秒测试单元数。参考预算 ${asText(time(r.budgetMs))}。数据集或脚本范围为 ${r.dataset}。</p>
      <p><a href="#${target}">${label} →</a>　<a href="#record-${r.id}">查看台账 →</a></p></div></td></tr>`;
  }
  function draw() {
    const filtered=rows.filter(r=>!layer||r.tier===layer);
    const text=metric==="NumHz"?"每秒完成的测试单元数，条越长越快":
      metric==="budget"?"P50 ÷ 参考周期，超过 1× 即超预算":
      metric==="relative"?"P50 相对服务器的倍数，2× 表示用时翻倍":"同一行内条越短越快，感知与决策用秒，逆解与控制用毫秒";
    $("ov-scale").textContent=text+" · 各行独立线性刻度";
    $("ov-body").innerHTML=filtered.map(r=>{
      const [name,unit,path,signal]=notes[r.id];
      const max=Math.max(...chips.filter(c=>!separate(r,c)&&Number.isFinite(r[c+"Ms"])).map(c=>get(r,c)));
      const open=selected===r.id;
      const cells=chips.map((c,i)=>cell(r,c,i,max)).join("");
      return `<tr data-row="${r.id}" class="ov-row${r.id.endsWith("-1")?" ov-group":""}${open?" ov-open":""}">
        <th scope="row"><button aria-expanded="${open}"><span class="ov-id">${r.id}</span><span>${name}<small>${path==="CPU"?"EPYC":"A100"} · ${unit}${metric==="budget"?" · "+asText(time(r.budgetMs)):""}</small></span></button></th>
        ${cells}<td class="ov-signal"><span aria-hidden="true">${open?"−":"+"}</span>${signal}<small>${evidence[r.id]}</small></td></tr>${open?detail(r):""}`;
    }).join("");
  }
  $("ov-body").addEventListener("click",ev=>{
    const row=ev.target.closest("[data-row]");
    if (!row) return;
    const id=row.dataset.row;
    selected=selected===id?"":id;
    draw();
    $("ov-body").querySelector(`[data-row="${id}"] button`).focus({preventScroll:true});
  });
  for (const key of ["metric","layer"]) $("ov-"+key).addEventListener("click",ev=>{
    const target=ev.target.closest("button");
    if (!target) return;
    for (const btn of ev.currentTarget.children) btn.setAttribute("aria-pressed",String(btn===target));
    if (key==="metric") metric=target.dataset.metric;
    else {layer=Number(target.dataset.layer); selected="";}
    draw();
  });
  draw();
})();
