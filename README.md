# embodied-chip-bench
Embodied AI Chip Architecture Layered Performance Benchmark Dashboard (A100 + EPYC · Jetson AGX Orin 64GB · Jetson Orin NX 16GB · SpacemiT K3)

首页总表读取 `index.html` 内的 `BENCH_DATA.algos`。48 个算法与平台组合中，43 个有计时，5 个受限。服务器的逆解和部分全身控制使用 EPYC CPU。K3 的感知、决策计时采用不同条件，不参与条长和相对耗时比较。

[性能对比](https://norin.top/embodied-chip-bench/)仅显示主表，点击算法可查看测试条件和对应台账。[瓶颈分析](https://norin.top/embodied-chip-bench/#sec-operators)按主题显示对照实验。[实验资料](https://norin.top/embodied-chip-bench/#sec-library)收录测试方法、详细结果和录像，各章节保留原有链接。

12 月 18 日新增的[算子和并发数据](assets/operators-20261218.json)包含实验口径、来源哈希、两轮 CUDA 计时、并发响应序列及仿真干预结果。主表和[12 月 17 日专项](assets/experiments-20261217.json)各自保留原有统计范围。图表需要通过 HTTP 读取 JSON。

> 注：SuperMimic 仅作为侧研究评测（社区复现、无官方权重），不属于 12 算法矩阵；L4-2 以官方 Unitree RL Gym G1 为准。`g1-wbc-bench.html` 与 SuperMimic 技术报告为归档侧研究。
