# embodied-chip-bench
Embodied AI Chip Architecture Layered Performance Benchmark Dashboard (A100 + EPYC · Jetson AGX Orin 64GB · Jetson Orin NX 16GB · SpacemiT K3)

首页总表读取 `index.html` 内的 `BENCH_DATA.algos`。48 个算法与平台组合中，43 个有计时，5 个受限。服务器的逆解和部分全身控制使用 EPYC CPU。K3 的感知、决策计时采用不同条件，不参与条长和相对耗时比较。

[首页](https://norin.top/embodied-chip-bench/)从四平台总表开始，向下依次为[四维瓶颈拆解](https://norin.top/embodied-chip-bench/#sec-bottlenecks)（算力、带宽、缓存与算子）、[算子拆解](https://norin.top/embodied-chip-bench/#sec-operators)、[控制闭环](https://norin.top/embodied-chip-bench/#sec-sonic)、[并发逐拍图](https://norin.top/embodied-chip-bench/#op-concurrent)、[平台选型](https://norin.top/embodied-chip-bench/#sec-library)、台账与 G1 录像。顶部导航和总表行内链接可直接跳到相关章节。K3 的 DA3 和 EASG 分别只有 3 次和 1 次计时，首页总表不展示这两项的 P99。

12 月 23 日新增[四维瓶颈复算包 JSON](assets/bottlenecks-20261223.json)与[12 算法四维总表 CSV](assets/bottlenecks-12algos-20261223.csv)，离线聚合 33 份本地审计与实测输入（含三 GPU 经验 Roofline、Orin NX `nsys` 独立内核追踪、三机指针追逐与 16 KiB→8/64 MiB 工作集干预、PolicyIK 同权重单核 PyTorch/ORT 对照、K3 共享 L2 跨簇与 EPYC AutoNUMA 实测，以及权限/平台受限的显式 `null` 标注）。同日新增[历代论文演进与 PDF 归档页](https://norin.top/embodied-chip-bench/papers.html)（`papers.html` 及 `assets/papers/` 下 8 份完整 PDF 与 1 份双核 EEVDF 源码包）。

并发图按每段四个条件的最短计时序列对齐，标出响应大于 20 ms 的拍。每组共 1,740 拍，跌倒按整段统计。每种条件只跑两种动作及各自镜像一次，视觉输出没有送入控制器。点击“视觉空闲”可对照 GPU 不执行推理时的结果。

[超时分解 CSV](assets/sonic-deadlines-20261218.csv) 给出上述对齐区间内全部 62 条超时记录。A、B 依次为空闲原图、空闲分流，C、D 依次为并发原图、并发分流。片段 11、12、2、3 依次为单腿跳、其镜像、舞蹈、其镜像。起始动作 k=0 不计时。三列毫秒数分别为计划启动至实际开算、实际开算至命令算完、前两项之和。C 组 41 次超时中有 30 次第二列耗时不超过 20 ms。等待时间可能包含串行仿真积压，无法单独归因为操作系统调度。

[全部逐拍时间](assets/sonic-schedule-20261218.csv) 包含 7,722 拍。按条件筛选后分别对 `wake_to_end_ms` 和 `release_to_end_ms` 取线性插值 P99。保留 `tick <= matched_n` 可复算逐段对齐结果，改用 `tick <= 244` 可复算统一时间窗。图中的各个 P99 分别计算，分位数不能相加。

12 月 18 日新增的[算子和并发数据](assets/operators-20261218.json)包含实验口径、来源哈希、两轮 CUDA 计时、并发响应序列及仿真干预结果。主表和[12 月 17 日专项](assets/experiments-20261217.json)各自保留原有统计范围。图表需要通过 HTTP 读取 JSON。

> 注：SuperMimic 仅作为侧研究评测（社区复现、无官方权重），不属于 12 算法矩阵；L4-2 以官方 Unitree RL Gym G1 为准。`g1-wbc-bench.html` 与 SuperMimic 技术报告为归档侧研究。
