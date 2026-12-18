(() => {
  "use strict";
  const plots=document.getElementById("ov-plots"), loop=document.getElementById("ov-loop");
  const f=(v,n=2)=>v.toFixed(n);
  const pct=x=>f(x*100,1)+"%";
  const bar=(v,max,c)=>`<div class="ov-track ov-${c}"><i style="width:${v/max*100}%"></i></div>`;
  const bars=(rows,max,unit)=>rows.map(([label,v,c])=>
    `<div class="ov-bar"><span>${label}</span>${bar(v,max,c)}<b>${f(v)} ${unit}</b></div>`).join("");
  const table=(headers,rows)=>`<table class="ov-data"><thead><tr>${headers.map(t=>`<th scope="col">${t}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  const more=(label,content)=>`<details><summary>${label}</summary>${content}</details>`;
  const card=(tag,title,copy,chart,note)=>`<article class="ov-card"><div class="ov-kicker">${tag}</div>
    <h3>${title}</h3><p>${copy}</p><div class="ov-chart">${chart}</div><p class="ov-note">${note}</p></article>`;

  function roof(gpu) {
    const x=a=>47+(1+Math.log2(a))*44, y=g=>194-54*Math.log10(g/25);
    const line=(x1,y1,x2,y2)=>`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="var(--hairline-strong)" stroke-dasharray="3 4"/>`;
    let shape="";
    for (const g of [100,1000,10000]) shape+=line(47,y(g),443,y(g))+`<text x="40" y="${y(g)+4}" text-anchor="end">${g>=1000?g/1000+"k":g}</text>`;
    for (const a of [.5,2,8,32,128]) shape+=`<text x="${x(a)}" y="204" text-anchor="middle">${a}</text>`;
    for (const h of ["a100","agx"]) {
      const d=gpu[h], cross=d.GF_s/d.GB_s, color="var(--"+h+")";
      const coords=d.points.map(p=>[x(p.ai),y(p.GF_s)].join(","));
      shape+=`<g stroke="${color}" fill="none" stroke-width="2">
        <path d="M47 ${y(.5*d.GB_s)} L${x(cross)} ${y(d.GF_s)} H443" opacity=".72" stroke-dasharray="5 4"/>
        <polyline points="${coords.join(" ")}"/>${d.points.map(p=>`<circle cx="${x(p.ai)}" cy="${y(p.GF_s)}" r="3.7" fill="${color}" stroke="var(--paper)" stroke-width="1"><title>${h.toUpperCase()} · B=${p.b} · ${f(p.GF_s,0)} GFLOP/s</title></circle>`).join("")}</g>`;
    }
    return `<svg viewBox="0 0 462 232" role="img" aria-label="实线是不同批量的实测性能，虚线为拷贝带宽和大矩阵计算标定的参考线。两轴为对数刻度。">
      <text x="12" y="15">GFLOP/s</text>${shape}<text x="245" y="226" text-anchor="middle">算术强度 · FLOP / byte</text></svg>
      <small><span class="ov-a100"><i class="ov-dot"></i>A100</span>　<span class="ov-agx"><i class="ov-dot"></i>AGX</span>　实线为实测，虚线为经验参考线 · 双对数轴</small>`;
  }

  function charts(d) {
    const pt=d.ffs_ms.a100_pytorch1,tr=d.ffs_ms.a100_triton;
    const a=pt.build_gwc_volume_optimized_pytorch1,b=tr.build_gwc_volume_triton;
    const {pi05,lingbot}=d.vla_ms;
    const arms=["epyc","agx","k3"];
    const pin=kind=>table(["P50 · μs","EPYC","AGX","K3"],Object.entries({FK_frames:"正运动学",Jacobians:"雅可比",RNEA:"逆动力学",ABA:"正动力学",CRBA:"质量矩阵"}).map(([key,label])=>{
      const v=arms.map(h=>d.pinocchio[h][kind].rows[key].p50_us);
      return [label,...v.map((n,i)=>f(n,3)+bar(n,Math.max(...v),["a100","agx","k3"][i]))];
    }));
    const g=d.gpu,t=d.transfer;
    const head=["EPYC CPU","AGX CPU","A100 GPU","AGX GPU"];
    const layers=["epyc","agx","a100","agx"].map((h,i)=>{
      const op=i<2?d.cpu_decoder[h]:g[h].layers["1_addmm_4096x4096"];
      const share=i<2?op.peak_fraction:op.share;
      return [head[i],f(i<2?op.peak_us:op.median_us),pct(share)+bar(share,1,i%2?"agx":"a100")];
    });
    plots.innerHTML=
      card("L1　双目感知 · A100","匹配快了 "+f(a/b)+" 倍，整网快了 "+f(pt.total/tr.total)+" 倍",
        "Fast-FoundationStereo 换用 Triton 后，构建匹配代价体仅耗时 0.40 ms。继续优化这一处，能省下的时间已经很少。",
        bars([["GWC · 原始",a,"a100"],["GWC · 优化",b,"agx"],["整网 · 原始",pt.total,"a100"],["整网 · 优化",tr.total,"agx"]],pt.total,"ms"),
        "固定 480 × 256 图像，FP16，8 次迭代，10 次计时取中位数。主表使用 ETH3D 全集，两组分开统计。")+
      card("L2　动作生成 · AGX GPU","两个模型最耗时的阶段都是去噪",
        "π₀.₅ 去噪耗时约为总耗时的 <b>"+pct(pi05.denoise/pi05.total)+"</b>，LingBot 为 <b>"+pct(lingbot.denoise/lingbot.total)+"</b>。只优化视觉编码，能缩短的时间有限。",
        table(["P50 · ms","视觉","预填充","去噪","总耗时"],[pi05,lingbot].map((v,i)=>[i?"LingBot":"π₀.₅",...["vision","prefill","denoise"].map(k=>f(v[k],1)+bar(v[k],v.total,"agx")),f(v.total,1)])),
        "每项单独计时 10 次。条长表示各阶段中位数与本模型总中位数之比。异步执行与嵌套计时会产生重叠，各阶段不能直接相加。");
    document.getElementById("op-motion").innerHTML=
      card("L3　Pinocchio · 三款 CPU","正动力学的耗时差距最大",
        "在人形模型的五项运算中，ABA 在 K3 上耗时 71.75 μs，在 AGX 上耗时 11.81 μs。两台机器的雅可比计算差距更小。",
        pin("humanoid")+more("查看 7 自由度机械臂的对照结果",pin("arm")),
        "上表为 37 维广义速度的人形模型，每项 1,001 次，条长按行比较。模型文件哈希相同，Pinocchio 版本依次为 4.1、2.7 和 3.9。独立算子测试不能直接分摊到逆解整步。")+
      card("L4　OpenLoong · CPU","加入 MPC 后，四个平台都有超时",
        "EPYC 上单测 WBC 的 P50 只有 0.386 ms。将 MPC 串行加入 1 kHz 控制后，约五分之一的周期超过 1 ms。",
        '<small>完整串行控制的超期率 · 全长为 100%</small>'+bars([["EPYC",21.03,"a100"],["AGX Orin",32.19,"agx"],["Orin NX",33.56,"nx"],["K3",100,"k3"]],100,"%"),
        "四个平台均出现超期。这里统计每个完整周期，主表记录上游 WBC 测速程序。");
    document.getElementById("op-decoder").innerHTML=
      card("L4　SONIC · 单拍解码","一层权重就有 64 MiB",
        "4096 × 4096 的 FP32 全连接层是解码热点。AGX 端这一层占 CPU 解码节点总耗时的 <b>"+pct(d.cpu_decoder.agx.peak_fraction)+"</b>，占 GPU 解码内核总耗时的 <b>"+pct(g.agx.layers["1_addmm_4096x4096"].share)+"</b>。",
        table(["执行路径","单层 P50 · μs","路径内占比"],layers)+more("查看 9 个全连接层的跨芯片计时",table(["形状","A100 · μs","AGX · μs","实测倍率"],t.layers.map(l=>[l.shape,f(l.a100),f(l.agx),f(l.agx/l.a100)+"×"]))),
        "64 拍，批量 1。CPU 使用 ONNX Runtime 节点计时，GPU 使用 PyTorch 与 Nsight 的内核计时。占比各用自己的分母，不包含调度和物理仿真。")+
      card("L4　SONIC · 经验 Roofline","单拍更接近带宽限制",
        "按实测拷贝带宽，A100 与 AGX 相差 <b>"+f(t.factors.copy)+" 倍</b>，按大矩阵算力相差 <b>"+f(t.factors.mm)+" 倍</b>。增加批量可复用权重，但单次等待也会增加。",
        roof(g)+more("展开批量、校准方法与波动范围",
          table(["批量","A100 · μs","AGX · μs"],g.a100.points.map(p=>[p.b,f(g.a100.roof[p.b].us),f(g.agx.roof[p.b].us)]))+
          "同一层真实权重，输入为合成 FP32 张量。CUDA Graph 每组 32 次，共 5 组，取各组中位数的中位数。有效读写字节按权重、偏置、输入、输出各一次估算。<br>参考线取 128 MiB 双向计字节的设备内拷贝带宽乘算术强度，与 4096 方阵 FP32 乘法性能的较小值。A100 和 AGX 拷贝分别为 "+f(g.a100.GB_s,1)+" 和 "+f(g.agx.GB_s,1)+" GB/s。AGX 连续测试拷贝中位数在 1.38–3.92 ms 间波动，改用 16 组交错短测，每组 16 次，范围收窄至 1.384–1.386 ms。AGX 的批量 128 延迟也从约 4.45 变为 1.89 ms。共享负载或频率变化未隔离。"),
        "虚线用于解释趋势，并非芯片理论峰值。部分 AGX 实测点会超过独立校准线。未读取 DRAM 计数器。AGX 的 PyTorch 构建提示不支持 SM 8.7，实测运行并通过输出核验。");
    document.getElementById("op-transfer").innerHTML=
      card("跨芯片估算 · A100 → AGX","按带宽估算，仍会错过小矩阵",
        "将 A100 的 9 层实测耗时分别乘以两个独立测得的倍率。按带宽估算的绝对百分比误差中位数为 <b>"+pct(t.mdape.copy)+"</b>，按算力估算为 <b>"+pct(t.mdape.mm)+"</b>。",
        table(["形状 · μs","AGX 实测","带宽估算","算力估算"],[1,2,6,8].map(i=>t.layers[i]).map(l=>[l.shape,f(l.agx),f(l.copy),f(l.mm)]))+
          more("查看 9 层的绝对百分比误差",table(["形状","按带宽","按算力"],t.layers.map(l=>[l.shape,pct(l.copy_ape),pct(l.mm_ape)]))),
        "用独立拷贝和方阵测试标定，无逐层拟合。仅覆盖该模型批量为 1 的实测形状，512 × 29 层的估算严重偏高，不能将倍率套用到整网。")+
      card("优化消融 · FP32 与 INT8","量化缩短延迟，也会改变动作",
        "AGX CPU 上，把解码器的 9 层全部量化到 INT8 后，耗时明显下降。在固定 14 ms 时延下，单层量化减小了误差，全层量化则增大了误差。",
        table(["解码器","P50 · ms","零时延 · mm","14 ms · mm"],["fp","peak","all"].map((key,i)=>{
          const q=d.quantization, v=q.cpu_ms.agx[key].p50;
          return [["FP32","单层 INT8","全层 INT8"][i],f(v)+bar(v,9,"agx"),f(q.quality.zero[key].e1000),f(q.quality["14ms"][key].e1000)];
        })),
        "AGX 计时每组 672 次，有重复输入。误差为 EPYC 上 13 段 MuJoCo 回放的全局跟踪误差，逐帧封顶 1,000 mm，失败后按上限计入。分流与量化分开评估。");
    controls(d);
  }

  function timeline(q) {
    const target=document.getElementById("op-trace");
    const width=Math.max(...q.C.clips.map(c=>c.matched_n));
    const names=["单腿跳","单腿跳 · 镜像","舞蹈","舞蹈 · 镜像"];
    target.innerHTML=`
      <div class="trace-head">
        <div><div class="ov-kicker">AGX · 50 Hz <span>/</span> 每组 ${q.C.matched_ms.n.toLocaleString("en-US")} 拍 · 响应超过 20 ms</div>
          <h3 id="trace-title" aria-live="polite"></h3></div>
        <div class="ov-tabs" role="group" aria-label="切换 GPU 视觉负载">
          <button aria-pressed="true">视觉并发</button><button aria-pressed="false">视觉空闲</button>
        </div>
      </div>
      <div class="trace-key"><span class="trace-raw">原图</span><span class="trace-routed">分流</span>竖线标记超时，右侧为次数</div>
      <div class="trace-rows"></div>
      <p class="trace-detail"></p>
      <p class="ov-note">横轴为各片段的计时拍序号，起始动作不计时。每段只比较四组都记录到的部分，斜纹区域不参与比较。两种动作各含镜像，各条件轮换顺序，每段每个条件只跑一次。跌倒按整段仿真统计。</p>`;
    function lane(clip,routed) {
      const ticks=clip.raw_response_ms.slice(0,clip.matched_n).flatMap((v,i)=>v>20?[i]:[]);
      const label=(routed?"分流":"原图")+"超时 "+ticks.length+" 次";
      const marks=ticks.map(i=>`<i style="left:${(i+.5)*100/width}%"></i>`).join("");
      return `<div class="trace-lane trace-${routed?"routed":"raw"}" aria-label="${label}">
        <div class="trace-rail">${marks}<span style="left:${clip.matched_n*100/width}%"></span></div>
        <b>${ticks.length}</b></div>`;
    }
    function draw(busy) {
      const [a,b]=busy?[q.C,q.D]:[q.A,q.B];
      target.querySelector("#trace-title").textContent=
        `超时 ${a.matched_ms.over20} 次 → ${b.matched_ms.over20} 次`;
      target.querySelector(".trace-rows").innerHTML=a.clips.map((clip,i)=>{
        const alt=b.clips[i];
        return `<div class="trace-row">
          <div class="trace-label">${names[i]}<small>${clip.matched_n} 拍${alt.fall?" · 跌倒":""}</small></div>
          <div>${lane(clip,false)}${lane(alt,true)}</div>
        </div>`;
      }).join("")+'<div class="trace-axis"><span>1</span><span>125</span><span>250</span><span>375</span><span>'+width+' 拍</span></div>';
      target.querySelector(".trace-detail").innerHTML=busy
        ? "原图在舞蹈中连续 <b>24 拍</b>超时（第 73–96 拍），仍完成动作。分流后的单腿跳镜像<b>只有首拍超时</b>，却在第 245 拍跌倒。"
        : "视觉模型驻留显存，暂停计算。分流后的 <b>14 次</b>超时中，13 次出现在舞蹈及其镜像中。两组都完成了四段动作。";
    }
    const buttons=target.querySelectorAll("button");
    buttons.forEach((button,i)=>button.addEventListener("click",()=>{
      buttons.forEach(b=>b.setAttribute("aria-pressed",String(button===b)));
      draw(i===0);
    }));
    draw(true);
  }

  function controls(d) {
    const q=d.concurrent, cases=["A","B","C","D"];
    const timing=key=>table(["计划启动 · ms","P50","P99","超时","跌倒"],cases.map((k,i)=>{
      const v=q[k][key];
      return [k+" · "+["原图","分流","视觉 + 原图","视觉 + 分流"][i],f(v.p50),f(v.p99)+bar(v.p99,30,i%2?"agx":"a100"),v.over20+" / "+v.n,q[k].falls+" / 4"];
    }));
    const c=d.agx_controller;
    const route=d.route_ms;
    loop.innerHTML=
      card("01　编码器分流 · FP32","只运行 G1 需要的编码分支",
        "原图每拍执行 15 次矩阵乘，按输入分流后保留 5 次。对照的 499 帧输入上，分流前后的编码结果和动作逐位相同。",
        table(["编解码 P50","原图 · ms","分流 · ms","耗时下降"],["a100","epyc","agx"].map((h,i)=>{
          const {A,B}=route[h];
          return [["A100 GPU","EPYC CPU","AGX CPU"][i],f(A.p50,3),f(B.p50,3),pct(1-B.p50/A.p50)+bar(1-B.p50/A.p50,1,i===2?"agx":"a100")];
        })),"每组 8 个交替配对块，共 1,024 次调用，含 token 往返。仅适用于测试过的 G1 路径。CPU 限两核，线程竞争会影响结果。")+
      card("02　AGX CPU · 13 段仿真","超时减半，全局误差却增加",
        "分流缩短了从计划启动到动作算完的时间。局部姿态更准，全局轨迹反而偏离更多，两组均未跌倒。",
        table(["50 Hz 控制","原图","分流"],[["响应 P50 · ms",f(c.A.response.p50),f(c.B.response.p50)],["超时次数 / 7,591",c.A.response.over20,c.B.response.over20],["局部误差 · mm",f(c.A.agx.l),f(c.B.agx.l)],["全局误差 · mm",f(c.A.agx.e1000),f(c.B.agx.e1000)]]),
        "同机运行控制器与 MuJoCo，按实测响应调整动作生效时间。全局误差按每帧 1,000 mm 封顶，与主表原始 MPJPE 分开报告。");
    timeline(q);
    document.getElementById("op-replay").innerHTML=
      card("03　双目视觉 + SONIC","只从计算开始计时，会漏掉 30 次超时",
        "同一组视觉并发原图数据（C），从实际开算计时，P99 为 <b>19.30 ms</b>，有 11 次超时。从计划启动计时，P99 为 <b>27.33 ms</b>，有 41 次超时。",
        timing("matched_ms")+more("换个统计窗口，结论会变吗？",
          table(["C 组 · P99","从开算起","从计划启动起"],[["对齐 1,740 拍","19.30 ms","27.33 ms"],["全段 1,994 拍","19.26 ms","24.66 ms"],["各取前 244 拍","20.01 ms","35.04 ms"]])+
          "只取每段前 244 拍时，两种计时的 P99 都超过 20 ms。下表列出各组所有计时拍，未补齐提前结束的片段。<a href='assets/sonic-schedule-20261218.csv' download>逐拍计时 CSV ↓</a>"+
          timing("response_ms")+table(["完整仿真","局部 · mm","封顶全局 · mm"],cases.map((k,i)=>[["原图","分流","视觉 + 原图","视觉 + 分流"][i],f(q[k].local),f(q[k].e1000)]))),
        "若四段都只看前 244 拍，并发时超时从 34 次降至 4 次，空闲时从 2 次增至 5 次。等待可包含上一拍仿真积压。<a href='assets/sonic-deadlines-20261218.csv' download>下载超时分解 CSV ↓</a>")+
      card("04　同机回放 · 单腿跳镜像","首拍延迟相差 2 ms，跌倒结果改变",
        "首个计时动作在 "+f(d.check_fall.measured_response_ms)+" ms 算完，按 2 ms 仿真步长到 22 ms 生效。保留该时序，原图和分流图都在第 245 拍跌倒。只改为 20 ms，两者到观察结束时都未跌倒。",
        '<small>仅改变首个计时动作的生效延迟 · ms</small><div class="ov-ticks">'+d.first_tick.checks.map(v=>`<b class="${v.fall?"ov-fall":""}" aria-label="${v.ms} 毫秒${v.fall?"跌倒":"未跌倒"}">${v.ms}</b>`).join("")+'</div><small>分流图逐点回放 · 仅 22 ms 在观察期内跌倒</small>',
        "这是发现跌倒后追加的对照。其余时序保持相同，观察期止于原实测第 245 拍。24 和 26 ms 也通过了这段回放，不能据此设定通用安全阈值。所有控制结果均为仿真。");
  }
  fetch("assets/operators-20261218.json")
    .then(r=>{if (!r.ok) throw Error(r.status); return r.json();})
    .then(charts).catch(err=>{
      console.error("Operator dataset",err);
      for (const el of document.querySelectorAll(".ov-grid, #op-trace")) el.innerHTML='<p>专项图表暂时加载失败。<a href="assets/operators-20261218.json">查看原始数据</a></p>';
    }).finally(()=>window.dispatchEvent(new Event("bench-charts-ready")));
})();
