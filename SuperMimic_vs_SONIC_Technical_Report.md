# Unitree G1 (29-DoF) 全身运动控制技术报告：SuperMimic（原版纯净奖励 + 温和 DR）真滞空微调体系、数据集溯源与 MuJoCo 闭环成片全流程

> **报告摘要**  
> 本报告系统阐述基于 **宇树 Unitree G1（29 自由度）** 人形机器人的全身高动态腾空控制、温和常规 Sim2Real 域随机化（`DR`）与横向评测体系：涵盖从官方干净预训练底座 **`BONES-SEED 260k`（`training_state_ckpt_0260000.pt`）** 出发，严格采用 **100% 原版 `Table A.2` 八项解析奖励（零手工躯干倾角/高度惩罚）+ 100% 原始未压地 `50Hz` 动作序列（零逐帧足底贴地钳制、零角速度削峰）+ 官方 `1:1` 学习率比 + 温和常规 `Sim2Real DR`（含宇树 G1 腰/踝 4 杆并联连杆等效电枢惯量 `[0.82, 1.22]` 缩放）** 的高动态技能微调流程，以及 **MuJoCo 3.16 双物理栈实时闭环直录成片（单机三方对决、同世界 7 机/14 机斑马线齐舞及冰面强侧推越界泛化实测）** 的完整量化对比。  
> 全流程在**单卡 NVIDIA A100 80GB** 上训练 **4.0 小时（累计 1.49 亿闭环物理步，`3,580` 次梯度更新）**，不仅在高动态特技与旋转跳跃中解锁最高 **`101.7 cm`（`1.02 m`，持续 `0.60 s`）双脚完全离地真滞空空翻稳落**（及 `CMU 87_01` `47 cm` 滞空旋风飞踢、《闪身步 Pro》`18.6 cm` 滞空转体），还在全部 **19 项**热舞、Dyn 极限特技、CMU 高动态/结尾彩蛋及冰面强侧推压力测试中实现 **18/19（94.7%）闭环完赛**，全集平均 14 刚体关节位置误差（MPJPE）低至 **66.0 mm**（大幅领先 `SuperMimic Dyn` 的 `13/19` · `113.9 mm` 与 `NVIDIA SONIC v1.1` 的 `12/19` · `124.2 mm`）。全部 **23 支闭环物理视频**均支持网页一键 H.264 `.mp4` 导出。

---

## 参考评测与高动态动作对标视频

- **横向评测体系参考**：[【测评】20项遥操作任务，横向对比Supermimic和Sonic（BV1fgycz8EE3）](https://www.bilibili.com/video/BV1fgycz8EE3/?spm_id_from=333.337.search-card.all.click&vd_source=eeef72c014058ad653151547b7797fb7)
- **高动态特技、并联杆建模与 CMU 结尾彩蛋同源参考**：[【单张4090，4h数据1.5h训完，真机高动态效果来咯，结尾有彩蛋】（BV14qsa6eEFd）](https://www.bilibili.com/video/BV14qsa6eEFd/?share_source=copy_web&vd_source=a77acffa1281fc38c30ad96fbfe34dc2)
- **真人单目视频提取源**：[《宗门新功法》白西装斑马线版（BV1pQjt6FEPP）](https://www.bilibili.com/video/BV1pQjt6FEPP/) · [《只因你太美》原版后半段独舞（BV1J4411v7g6）](https://www.bilibili.com/video/BV1J4411v7g6/)
- **在线交互评测与 23 支 MP4 视频导出页面**：`https://jnlin-re.github.io/embodied-chip-bench/`（及独立专页 `https://jnlin-re.github.io/embodied-chip-bench/g1-wbc-bench.html`）

---

## 目录

1. [技术路线总览：SuperMimic（纯净奖励 + 温和 DR）vs SuperMimic Dyn vs NVIDIA SONIC v1.1](#1-技术路线总览supermimic纯净奖励--温和-drvs-supermimic-dyn-vs-nvidia-sonic-v11)
2. [为什么纯净原版配方能跳出 101.7 cm 真滞空？数据集与权重深度溯源](#2-为什么纯净原版配方能跳出-1017-cm-真滞空数据集与权重深度溯源)
3. [宇树 G1 腰/踝 4 杆并联连杆建模与温和 Sim2Real DR 参数配置](#3-宇树-g1-腰踝-4-杆并联连杆建模与温和-sim2real-dr-参数配置)
4. [网络单目视频与 CMU BVH 转 50Hz 原始未压地动作库：五阶数据管线](#4-网络单目视频与-cmu-bvh-转-50hz-原始未压地动作库五阶数据管线)
5. [SuperMimic 纯净原版配方微调全流程（单卡 A100 4.0h）](#5-supermimic-纯净原版配方微调全流程单卡-a100-40h)
6. [从策略权重到最终成片：MuJoCo 3.16 实时闭环物理直录与 MP4 导出架构](#6-从策略权重到最终成片mujoco-316-实时闭环物理直录与-mp4-导出架构)
7. [19 项热舞、Dyn 特技、CMU 彩蛋与冰面强侧推闭环实测对比](#7-19-项热舞dyn-特技cmu-彩蛋与冰面强侧推闭环实测对比)
8. [工程脚本、模型权重与 23 支闭环 MP4 成片完整索引](#8-工程脚本模型权重与-23-支闭环-mp4-成片完整索引)

---

## 1. 技术路线总览：SuperMimic（纯净奖励 + 温和 DR）vs SuperMimic Dyn vs NVIDIA SONIC v1.1

在宇树 G1（29-DoF）全身高动态腾空与跟踪任务中，三套参评控制器的训练范式、观测口径、奖励与域随机化设定及底层电机刚度特性如下：

| 对比维度 | SuperMimic（单卡A100 4h · 纯净奖励 + 温和DR） | SuperMimic Dyn（E009 高动态锚点版） | NVIDIA SONIC v1.1（官方基座） |
| :--- | :--- | :--- | :--- |
| **核心强化学习范式** | **可微世界模型（8.82M）+ 32 步想象展开 BPTT** + GAE Critic | **可微世界模型 + 32 步想象展开 BPTT**（高动态平地专训） | **大规模无模型 PPO** + Encoder-Decoder 潜空间令牌（64 维） |
| **奖励函数与轨迹处理** | **100% 原版 Table A.2 八项解析奖励（零手工倾角/高度惩罚）+ 原始未压地轨迹** | 原版 Table A.2 奖励 + 泡沫垫平地接触清洗子集 | 官方通用大规模动作跟踪奖励 |
| **策略参数与推理延迟** | 8.89M MLP · 单次推理 P50 ≈ **0.47 ms** | 8.89M MLP · 单次推理 P50 ≈ **0.30 ms** | 双 ONNX（Encoder+Decoder）· P50 ≈ **0.94 ms** |
| **本体历史观测维度** | **930 维**（过去 10 帧关节角、角速度、基座角速度、重力投影、历史动作） | **930 维**（同左） | **930 维**（过去 10 帧本体历史，IsaacLab 关节序） |
| **目标参考观测口径** | **680 维（`anchor_obs=False`，真机零特权公平口径）**：未来 10 帧 × 68 维局部目标 | **689 维（`anchor_obs=True`，含 9 维特权锚点）**：680 维 + 躯干 3D 位置差(3) + 6D 旋转差(6) | **1751 维 Encoder 输入（真机零特权公平口径）**：未来 10 步稀疏采样关节与相对朝向 |
| **Sim2Real 域随机化 (`DR`)** | **温和常规 DR**：腰/踝并联杆电枢惯量 `[0.82,1.22]`、常规摩擦 `[0.40,1.20]`、SPD 伪惯量 `α∈±0.035`、PD 增益 `[0.90,1.10]`、零偏 `±0.015rad`（训练期 `push=None`） | 仅基础平地微扰（`push=None`，无并联杆专属惯量缩放） | 官方通用预训练域随机化（高刚度闭环在大冲击落地与冰面侧推下易失稳） |
| **底层控制频率与刚度** | 策略 50Hz / 物理 **200Hz** · **柔顺增益 `kp ≈ 40`** | 策略 50Hz / 物理 **200Hz** · **柔顺增益 `kp ≈ 40`** | 策略 50Hz / 物理 **500Hz** · **高刚度 `kp ≈ 99.1`** |
| **最高双脚离地真滞空** | **`101.7 cm`（`1.02 m` 持续 `0.60s` 腾空旋转，`34.7 mm` 稳落）** | 同动作腾空后落地摔倒（`186.8 mm DOWN`） | 同动作起跳不足且落地摔倒（`193.4 mm DOWN`） |
| **19 项闭环完赛率与平均误差** | **18 / 19（94.7%）· 平均 `66.0 mm`** | **13 / 19（68.4%）· 平均 `113.9 mm`** | **12 / 19（63.2%）· 平均 `124.2 mm`** |

```mermaid
flowchart LR
    subgraph Data["Stage 1-3: 多源原始未压地 50Hz 动作管线"]
        V["B站单人/7人群舞视频\nCMU 光学动捕 (.bvh)\n极限腾空特技动捕"] --> HM["GVHMR 双坐标系恢复\n或 CMU MotionBuilder FK"]
        HM --> GMR["GMR (Mink QP 微分IK)\n全身限位约束 → G1 29-DoF"]
        GMR --> POST["SLERP 50Hz 升频\n零逐帧足底压地 · 完整保留腾空抛物线"]
    end

    subgraph Train["Stage 4: SuperMimic 原版纯净奖励 + 温和 DR 微调 (单卡A100 4.0h)"]
        POST --> LIB["64条均衡 50Hz 原始动作库 (.npz)\n0.5s 回报难例分桶 (push=None 100%更新)"]
        LIB --> SIM["MuJoCo-Warp GPU并行仿真\n腰/踝并联杆电枢惯量 [0.82,1.22] + 温和DR"]
        SIM --> RB["环形显存回放池\n(150步新轨迹预充 + 有限值保护)"]
        RB --> WM["8.82M 可微世界模型\nk=8 步滑窗动力学拟合 (1:1 同频LR)"]
        WM --> BPTT["冻结 WM · H=32 步想象展开\n100% 原版 Table A.2 八项解析奖励 → BPTT"]
    end

    subgraph Render["Stage 5: MuJoCo 3.16 闭环直录与 MP4 导出"]
        BPTT --> ARENA["1.02m真滞空空翻 / 7机斑马线齐舞 / 冰面强侧推实测\nmj_step 闭环 + EGL 光栅化 → 23支 H.264 MP4 + VP9 成片"]
    end
```

---

## 2. 为什么纯净原版配方能跳出 101.7 cm 真滞空？数据集与权重深度溯源

### 2.1 解锁真滞空起跳（`滞空`）的三项关键根因
对比实验表明，要让宇树 G1 在闭环物理仿真中真正双脚离地完成大幅度腾空翻转与跳跃，必须避免人为修改破坏上游 `SuperMimic` 的动力学梯度平衡：
1. **严禁乱加手工躯干倾角/高度铰链惩罚**：上游 `SuperMimic` 的 `Table A.2` 8 项解析奖励通过 14 个关键刚体在局部航向系下的指数核（$\exp(-\|e\|^2 / \sigma^2)$）与刚体线速度/角速度匹配项，天然鼓励策略在起跳帧产生向上的质心冲量并在空中翻转俯仰角；若额外叠加躯干倾角或基座高度惩罚，策略为规避空中大倾角惩罚会主动放弃蹬地起跳，退化为贴地滑步。
2. **严禁对高动态轨迹做逐帧足底贴地钳制与过低摩擦训练**：若在预处理中逐帧将最低碰撞体压回地面，会直接抹掉动捕中的真实离地高度；同时若训练期将足底摩擦下限设至 `0.22` 冰面或频繁注入随机外力推搡（`push`），不仅迫使策略采取保守低重心步态，还会因上游 `MultiClipMotionCommand` 仅在无推搡回合更新分桶回报（`bin_return`）而导致起跳难例分桶失效。
3. **从官方干净底座 `BONES-SEED 260k`（`training_state_ckpt_0260000.pt`）重新热启动并保持 `1:1` 学习率**：直接加载从未被手工惩罚污染的官方 `wm + policy + critic` 完整三件套存档，保持官方 `wm_lr == policy_lr == critic_lr` 同频余弦退火，使世界模型与策略协同适应高冲击起跳与落地接触反力。

### 2.2 `SuperMimic` / `Dyn` / `Syn` / `CMU MoCap` 数据集溯源
- **`LAFAN1`（40 条）与 `BONES-SEED`（129,943 条，263.75 小时）**：`SuperMimic` 代码仓本身不附带动作文件，官方通用底座 `training_state_ckpt_0260000.pt` 在 `12.99` 万条 `BONES-SEED` 光学动捕重定向库上预训练 `260,000` 轮得到。
- **`SuperMimic Dyn`（E009 高动态锚点版）**：基于社区平地与泡沫垫清洗子集（`flatclean_ground_v4_foam`）训练，开启了 **`anchor_obs = True`（`689` 维目标，含 9 维全局躯干 3D 位置/旋转特权锚点）**；在常规侧手翻上几何精度较高，但在 `101.7 cm` 极限腾空翻转、`CMU 87_01` 腾空旋风飞踢及冰面强侧推下均落地失稳摔倒。
- **`Syn`（世界模型在线合成轨迹）**：每轮更新由 `8.82M` 可微世界模型从回放池真实状态出发在线合成 `H = 32` 步（`0.64s`）可导虚拟轨迹供策略 BPTT 求导。
- **`BV14qsa6eEFd` 同源 CMU MoCap 6 项高动态与结尾彩蛋**：从卡内基梅隆大学光学动捕库（Subjects `#75, #87, #88, #90` 原始 120fps `.bvh`）经 `GMR (bvh_nokov → unitree_g1)` 转换保留原始未压地 `50Hz` 轨迹，涵盖 `CMU 90_28`（霹雳旋风接瘫坐彩蛋）、`CMU 90_17`（踩香蕉皮震惊挥臂瘫地彩蛋）、`CMU 75_12`（“原子弹”团身收腿跳）、`CMU 87_01`（`47 cm` 滞空 360° 旋风飞踢）、`CMU 88_09`（展臂大回环侧手翻）与 `CMU 90_14`（`11.7 cm` 滞空鱼跃前手翻）。

---

## 3. 宇树 G1 腰/踝 4 杆并联连杆建模与温和 Sim2Real DR 参数配置

### 3.1 宇树 G1 腰部与脚踝 **4 杆并联机构（Parallel-Rod Linkage）** 处理方式
1. **双 `5020` 电机四连杆差动结构**：宇树 G1 的**腰部横滚/俯仰（`waist_roll_joint`, `waist_pitch_joint`）**与**双侧脚踝俯仰/横滚（`ankle_pitch_joint`, `ankle_roll_joint`）**各由 **2 颗 `5020` 电机经球铰推杆组成空间 4 杆并联机构**协同驱动。
2. **关节空间解耦控制**：策略的观测与动作统一定义在虚拟正交关节空间（`roll` 与 `pitch` 角），部署时由底层 MCU 按并联机构雅可比 $J(\theta_{\text{roll}}, \theta_{\text{pitch}})$ 解算双电机角度与扭矩；MuJoCo MJCF 开链模型按 `1:1` 标称叠加双电机反射转子惯量 `2 × ARMATURE_5020 ≈ 0.00722 kg·m²`。
3. **温和并联轴电枢惯量缩放 `[0.82, 1.22]`**：训练启动时通过 `dr.joint_armature` 对这 6 个腰/踝并联轴施加 `[0.82, 1.22]` 缩放，既覆盖深蹲蓄力与高空落地大关节角下的雅可比等效惯量变化，又避免过宽扰动抑制双踝爆发蹬地速度。

### 3.2 纯净微调脚本（`train_supermimic_pure_official_4h.py`）实际配置清单

| 序号 | 配置模块 | 作用对象 | 实际设定与分布区间 | 工程作用 |
| :---: | :--- | :--- | :--- | :--- |
| **01** | **`Table A.2` 原版奖励** | `wm.heads.reward`（8 项解析奖励） | 100% 上游默认权重，**零自定义倾角/高度惩罚** | 完整保留起跳质心冲量与空中全身翻转梯度 |
| **02** | **原始未压地 `50Hz` 轨迹** | 64 条均衡混编 `.npz`（`25,960` 帧） | **零逐帧足底压地钳制**，`bin_frames = 25`（`0.5s` 桶） | 真实保留 `101.7 cm` 空翻、`47 cm` 旋风踢与 `18.6 cm` 闪身步滞空抛物线 |
| **03** | **`parallel_rod_armature`** | 腰 `roll/pitch` + 双踝 `pitch/roll`（6 轴） | `scale ~ U(0.82, 1.22)`（Startup） | 补偿 4 杆并联推杆在起跳与大冲击落地时的雅可比反射惯量漂移 |
| **04** | **`foot_friction`** | 双脚 14 个足底碰撞几何体 | `μ ~ U(0.40, 1.20)`（每回合重置） | 匹配常规舞台与训练地面摩擦，支撑爆发蹬地起跳并具备越界抗滑泛化 |
| **05** | **`pseudo_inertia_dr` & `base_com`** | 全身 30 个刚体连杆 + 躯干质心 | Rucker-Wensing SPD：`α∈±0.035, d∈±0.018, t∈±1.5cm` | 温和扰动连杆质量、质心与正定惯量张量，保证空中角动量物理可预测 |
| **06** | **`pd_gains_dr` & `encoder_bias`** | 全部 29 路电机与关节角编码器 | `Kp, Kd × U(0.90, 1.10)`；零偏 `U(-0.015, +0.015) rad` | 覆盖电机刚度温漂与 `±0.86°` 上电归零误差 |
| **07** | **无推搡回报难例分桶 & `1:1` LR** | `push_interval_s = None`，三优化器同频 | `lr: 9.0e-5 → 1.44e-5`（80 步线性预热 + 余弦退火） | 100% 回合实时更新 `bin_return` 聚焦起跳落地桶，世界模型与策略同频收敛 |

---

## 4. 网络单目视频与 CMU BVH 转 50Hz 原始未压地动作库：五阶数据管线

1. **选段与视觉增强**：对《宗门新功法》（`11.4s~19.8s` 白西装斑马线 7 人群舞）采用暗部伽马提亮流与白西装亮度 Viterbi 追踪；对《只因你太美》原版（`23.5s~48.5s` 25 秒独舞）做半身特写框外推防单目深度坍缩。
2. **`GVHMR` 双系 3D 恢复 / `CMU BVH` 解析 → `GMR` 29-DoF 微分 IK**：网络视频联合重力系与相机系还原正面镜头朝向；CMU 120fps `.bvh` 跳过首帧 T-pose 并按头踝链长自适应缩放，经 Mink QP 逆解映射至宇树 G1 29 关节。
3. **SLERP `50Hz` 升频与原始腾空高度完整保留**：将转换后的全身轨迹重采样至 `50.0 Hz` 并通过 `mj_forward` 预计算 14 跟踪刚体位姿与速度，**不做任何逐帧足底压地或角速度削峰**，100% 保留原始腾空起跳动力学；7 机斑马线群舞采用全画幅完整入镜伴舞轨迹锚定至 6 个真实斑马线站位槽位（间距 `≥0.82m`），消除画面边缘裁切导致的初始悬空跌落。

---

## 5. SuperMimic 纯净原版配方微调全流程（单卡 A100 4.0h）

- **干净底座热启动与回放池预充**：加载官方 `training_state_ckpt_0260000.pt` 完整三件套（`wm + policy + critic` 及 Adam 二阶矩），先在新动作库上纯采样 `150` 轮（约 `246` 万步真实转移）填充显存回放池，再经 `80` 次梯度更新线性预热切入余弦退火。
- **单卡 A100 训练耗时与收敛曲线**：在**单卡 NVIDIA A100 80GB 训练 `4.0 小时`**（累计 `9,100` 采样轮、`1.49 亿` 闭环物理步、`3,580` 次梯度更新，全程 `0 NaN`），世界模型 8 步回归损失稳步降至 `1.794`，32 步想象展开未折扣回报从 `2.131` 攀升至 **`2.316`**（想象存活率 `99.1%`），最终在 `4.0h` 节点产出冠军权重 `ckpt_0009000.pt`（导出为 `supermimic_ours_a100_4h_policy.pt`）。

---

## 6. 从策略权重到最终成片：MuJoCo 3.16 实时闭环物理直录与 MP4 导出架构

- **严格原生双栈闭环**：`SuperMimic` 运行 `50Hz` 策略 + `200Hz` 位置执行器（`kp ≈ 40`）；`NVIDIA SONIC v1.1` 运行双 ONNX `CUDAExecutionProvider` `50Hz` 推理 + `500Hz` 高刚度显式扭矩 PD 环（`kp ≈ 99.1` + 官方转子 `armature`）。
- **同世界 7 机 / 14 机斑马线舞台**：利用 `mujoco.MjSpec` 在同一物理世界挂载 7 台（`203` 电机，`7/7` 全员稳立）或 14 台（`7v7`，左右各 `7/7` 稳立）宇树 G1。
- **双编码流媒体与一键 H.264 MP4 导出**：`MUJOCO_GL=egl` 实时离屏渲染输出 `H.264 Main@L3.1 +faststart (.mp4)`（主源，支持全平台播放器与右键直接另存为 `.mp4`）与 `VP9 (.webm)`（兜底源）；网页每张卡片、大屏检视台及工具栏均内置 **`⬇ 导出 MP4` / `⬇ 批量导出当前 MP4`** 按钮，一键导出中文规范命名 `.mp4` 文件。

---

## 7. 19 项热舞、Dyn 特技、CMU 彩蛋与冰面强侧推闭环实测对比

### 7.1 19 项 MuJoCo 3.16 闭环物理实测总表（原始未压地轨迹 · 14-Body MPJPE 越小越准）

| 序号 | 类别 | 评测任务名称（含实测真滞空峰值） | 数据源 | 时长 | SuperMimic (单卡A100 4h) | SuperMimic Dyn (9D锚点) | NVIDIA SONIC v1.1 (kp≈99) |
| :---: | :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| 01 | **真滞空特技** | **高动态极限腾空翻转特技（`101.7 cm` 真滞空 `0.60s`）** | `Extreme MoCap` | 7.5s | **34.7 mm** (**`UP OK 稳落`**) | 186.8 mm (**`DOWN 摔倒`**) | 193.4 mm (**`DOWN 摔倒`**) |
| 02 | **CMU高动态** | **高动态 · 助跑 360° 腾空旋风飞踢（`47 cm` 滞空）** | **`CMU 87_01`** | 5.1s | **65.3 mm** (**`UP OK`**) | 286.2 mm (**`DOWN 摔倒`**) | 287.5 mm (**`DOWN 摔倒`**) |
| 03 | **CMU高动态** | **高动态 · 举臂助跑鱼跃前手翻（`11.7 cm` 滞空）** | **`CMU 90_14`** | 7.0s | **53.9 mm** (**`UP OK`**) | 209.1 mm (**`DOWN 摔倒`**) | 227.2 mm (**`DOWN 摔倒`**) |
| 04 | **CMU高动态** | **原子弹 · 团身收腿爆发高跳** | **`CMU 75_12`** | 3.8s | **42.7 mm** (`UP OK`) | 62.8 mm (`UP OK`) | 48.6 mm (`UP OK`) |
| 05 | **CMU彩蛋** | **结尾彩蛋 · 霹雳旋风接瘫坐收尾**（`BV14qsa6eEFd` 同源） | **`CMU 90_28`** | 6.4s | **177.3 mm** (**`UP OK`**) | 248.9 mm (**`DOWN 失稳`**) | 201.2 mm (**`DOWN 失稳`**) |
| 06 | **CMU彩蛋** | **结尾彩蛋 · 踩香蕉皮震惊挥臂瘫地**（`BananaPeelSlip`） | **`CMU 90_17`** | 5.0s | **135.4 mm** (`UP OK`) | 164.4 mm (`UP OK`) | 190.2 mm (`UP OK`) |
| 07 | **CMU高动态** | **高动态 · 双臂平展体操侧手翻**（原始含 `-12.5cm` 穿地） | **`CMU 88_09`** | 3.1s | 223.4 mm (`DOWN`, 蹲姿 `z=0.54m`) | 248.7 mm (`DOWN`) | **215.5 mm** (`UP OK`) |
| 08 | **冰面抗扰** | **冰面(`μ=0.24`) + 腰踝并联杆`+35%` + 两次`2.55m/s`强侧推** | **越界泛化压测** | 7.2s | **125.1 mm** (**`UP OK 唯一站稳`**) | 183.2 mm (**`DOWN 滑倒`**) | 260.6 mm (**`DOWN 滑倒`**) |
| 09 | 热舞 | **非遗热舞 · 《闪身步》正面直录** | 视频重定向 | 7.2s | **28.6 mm** (`UP OK`) | 36.0 mm (`UP OK`) | 30.4 mm (`UP OK`) |
| 10 | **滞空热舞** | **高难进阶 · 《闪身步 Pro》正面直录（`18.6 cm` 滞空转体）** | 视频重定向 | 18.5s | 76.5 mm (**`UP OK`**, 滞空 `18.6cm`) | 72.9 mm (`UP OK`, 贴地 `0.3cm`) | **54.5 mm** (`UP OK`, 贴地 `1.2cm`) |
| 11 | 多机热舞 | **蔡徐坤 · 《宗门新功法》白西装斑马线版（`8.3 cm` 轻跳）** | `BV1pQjt6FEPP` | 8.4s | 31.8 mm (`UP OK`, **7/7 全稳**) | 47.9 mm (`UP OK`) | **31.6 mm** (`UP OK`) |
| 12 | 25s独舞 | **蔡徐坤 · 《只因你太美》原版 25s 单机独舞** | `BV1J4411v7g6` | 25.0s | **43.7 mm** (**`UP OK`**) | 70.9 mm (`UP OK`) | 137.6 mm (**`DOWN 摔倒`**) |
| 13 | 热舞 | **手搓覆面系 · 遮脸变装卡点舞** | 混合编舞 | 7.8s | 25.0 mm (`UP OK`) | 36.2 mm (`UP OK`) | **23.2 mm** (`UP OK`) |
| 14 | 热舞 | **花鼓灯热舞 · 《狗熊哆嗦毛》** | 视频重定向 | 7.5s | **19.8 mm** (`UP OK`) | 26.9 mm (`UP OK`) | 26.7 mm (`UP OK`) |
| 15 | 热舞 | **AIST++ 霹雳舞 Breakdance** | `AIST++` | 6.5s | **22.7 mm** (`UP OK`) | 37.7 mm (`UP OK`) | 33.9 mm (`UP OK`) |
| 16 | Dyn特技 | **ZEST 360° 体操侧手翻** | `ZEST MoCap` | 6.8s | **49.8 mm** (**`UP OK`**) | 70.8 mm (`UP OK`) | 287.9 mm (**`DOWN 摔倒`**) |
| 17 | Dyn特技 | **真人快打 · 蝎子飞矛升龙拳** | `GhostTrial` | 6.8s | **27.0 mm** (`UP OK`) | 41.1 mm (`UP OK`) | 33.6 mm (`UP OK`) |
| 18 | Dyn特技 | **中华武术 · 五步连环拳** | `Chain-Fist` | 7.2s | **41.5 mm** (`UP OK`) | 77.7 mm (`UP OK`) | 50.0 mm (`UP OK`) |
| 19 | Dyn特技 | **凌空正蹬高踢腿 & 单腿跳** | `SONIC MoCap` | 5.8s | 29.3 mm (`UP OK`) | 56.1 mm (`UP OK`) | **26.3 mm** (`UP OK`) |
| **汇总** | **全集 (19项)** | **总闭环完赛存活率 / 全集平均 MPJPE / 峰值真滞空** | **152.6s** | **18/19 (94.7%)** · **`66.0 mm`** · **`101.7 cm`** | **13/19 (68.4%)** · `113.9 mm` | **12/19 (63.2%)** · `124.2 mm` |

---

## 8. SpacemiT K3（RISC-V X100 + IME/RVV 1.0）板端实机推理与 6 项非舞蹈闭环对照（K3 vs A100）

为验证本次训练产出的 `SuperMimic` 策略（`8.89M` 参数，导出单文件 FP32 ONNX `33.93 MiB`，PyTorch vs ORT 最大误差 `2.86e-6`）在国产端侧 RISC-V 芯片上的真实部署能力，我们在 **SpacemiT K3 开发板（8×X100 2.4 GHz + 8×A100 2.0 GHz，RVA23 + RVV 1.0 + IME）** 上基于 `ONNX Runtime 1.24.2+spacemit.a1`（`SpaceMITExecutionProvider` 与 `CPUExecutionProvider`）与板载 `MuJoCo 3.5.0` 原生跑完了多核扩展扫描及 **6 项非舞蹈高动态/CMU/特技同款动作**的完整闭环仿真。

### 8.1 SpacemiT K3 线程与后端扩展实测（对比同板 NVIDIA SONIC v1.1）

| 推理后端与线程（绑定 X100 2.4 GHz） | P50 延时 (ms) | P99 延时 (ms) | 最大值 (ms) | 抖动 P99-P50 | 有效频率 (Hz) | 50Hz(20ms) 超时率 | vs A100 最大误差 / 余弦相似度 | 进程内存 RSS |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`SuperMimic` · SpaceMIT EP 8T (IME/RVV)** | **2.10** | **2.18** | **2.21** | **0.08 ms** | **476.2 Hz** | **0.00%** | `5.45e-3` / **`0.9999999`** | **173.8 MiB** |
| `SuperMimic` · SpaceMIT EP 4T (IME/RVV) | 2.58 | 2.69 | 2.71 | 0.11 ms | 387.1 Hz | 0.00% | `5.45e-3` / `0.9999999` | 165.6 MiB |
| `SuperMimic` · CPU EP 8T (纯 FP32 RVV) | 2.62 | 2.75 | 2.90 | 0.13 ms | 381.3 Hz | 0.00% | **`1.50e-5` / `1.0000000`** | 174.0 MiB |
| `SuperMimic` · SpaceMIT EP 2T | 3.75 | 3.99 | 4.07 | 0.24 ms | 267.1 Hz | 0.00% | `5.45e-3` / `0.9999999` | 157.4 MiB |
| `SuperMimic` · SpaceMIT EP 1T（单核） | 5.92 | 6.47 | 6.61 | 0.55 ms | 168.7 Hz | 0.00% | `5.45e-3` / `0.9999999` | 131.1 MiB |
| `SuperMimic` · CPU EP 1T（单核） | 8.12 | 8.37 | 8.49 | 0.25 ms | 122.9 Hz | 0.00% | `1.50e-5` / `1.0000000` | 173.9 MiB |
| *对照：`NVIDIA SONIC v1.1` on K3 4T* | *16.94* | *20.07* | *—* | *~3.1 ms* | *59.0 Hz* | *0.33%* | *`6.25e-2`* | *922.6 MiB* |
| *对照：`SuperMimic` on NVIDIA A100 CUDA* | *0.19* | *0.20* | *—* | *0.01 ms* | *5288.1 Hz* | *0.00%* | *基线 (0.0)* | *GPU FP32* |

- **核心结论**：在完全相同的 SpacemiT K3 硬件上，`SuperMimic`（8T `2.10 ms` / 4T `2.58 ms`）比 `NVIDIA SONIC v1.1`（`16.94 ms`）**快 `6.6× ~ 8.1×`**、内存占用仅为 **`1/5.3`**；哪怕仅分配 **1 颗 X100 核心**（`5.92 ms` / `168.7 Hz`）也留有 **3.4 倍** 50Hz 实时余量，且包含板载 `200Hz` MuJoCo 物理仿真在内整拍仅 `3.24 ms`（`>300 Hz` 超实时）。

### 8.2 6 项非舞蹈同款动作闭环仿真对比（SpacemiT K3 实机 vs NVIDIA A100 基线）

| 序号 | 非舞蹈同款动作名称 | 时长 | K3 实机闭环 MPJPE | A100 基线 MPJPE | 跨芯差值 Δ(K3-A100) | K3 / A100 峰值真滞空 | K3 策略 P50 (Hz) | K3 闭环完赛 |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 01 | **高动态极限腾空翻转特技** | 7.5s | **36.1 mm** | 34.7 mm | `+1.4 mm` | **99.9 cm** / 101.1 cm | 2.15 ms (465.9 Hz) | **`UP OK`** |
| 02 | **CMU 87_01 · 助跑 360° 腾空旋风飞踢** | 5.1s | **66.2 mm** | 65.3 mm | `+0.9 mm` | **73.5 cm** / 72.0 cm | 2.14 ms (467.2 Hz) | **`UP OK`** |
| 03 | **CMU 90_14 · 举臂助跑鱼跃前手翻** | 7.0s | **53.6 mm** | 53.9 mm | `-0.3 mm` | **12.4 cm** / 12.5 cm | 2.14 ms (466.7 Hz) | **`UP OK`** |
| 04 | **CMU 75_12 · 原子弹团身收腿爆发高跳** | 3.8s | **42.2 mm** | 42.7 mm | `-0.5 mm` | **4.1 cm** / 4.4 cm | 2.14 ms (467.0 Hz) | **`UP OK`** |
| 05 | **ZEST 360° 体操侧手翻** | 6.8s | **48.6 mm** | 49.8 mm | `-1.2 mm` | 手撑翻转 | 2.14 ms (467.8 Hz) | **`UP OK`** |
| 06 | **CMU 90_28 · 结尾彩蛋 · 霹雳旋风瘫坐** | 6.4s | **175.1 mm** | 177.3 mm | `-2.2 mm` | 旋风瘫坐 | 2.13 ms (468.5 Hz) | **`UP OK`** |
| **汇总** | **6 项非舞蹈同款动作均值** | **36.6s** | **70.3 mm** | **70.6 mm** | **`-0.3 mm`** | **最高 99.9 cm** | **2.14 ms (467.2 Hz)** | **6/6 (100%)** |

---

## 9. 工程脚本、模型权重与 29 支闭环 MP4 成片完整索引

### 8.1 核心脚本与模型权重
- **原版纯净 Table A.2 奖励 + 温和 Sim2Real DR 微调脚本（单卡 A100 4.0h）**：[train_supermimic_pure_official_4h.py](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/train_supermimic_pure_official_4h.py)
- **CMU 彩蛋/高动态与冰面强侧推压力测试闭环渲染脚本**：[render_cmu_and_dr_videos.py](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/render_cmu_and_dr_videos.py)
- **多机斑马线舞台、单机 25s 独舞与 101.7 cm 真滞空空翻闭环渲染脚本**：[render_zongmen_multi_and_jinitaimei_solo.py](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/render_zongmen_multi_and_jinitaimei_solo.py)
- **最终策略权重与实测遥测 JSON**：[supermimic_ours_a100_4h_policy.pt](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/outputs/supermimic_ours_a100_4h_policy.pt) · [train_4h_equiv_summary.json](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/outputs/train_4h_equiv_summary.json) · [cmu_and_dr_benchmark_summary.json](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/outputs/cmu_and_dr_benchmark_summary.json) · [clean_benchmark_summary.json](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/outputs/clean_benchmark_summary.json)
- **本地中文命名一键直用 MP4 导出包（23 支 H.264 `.mp4`）**：[exported_mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/exported_mp4)

### 8.2 全部 23 支 MuJoCo 3.16 物理闭环直录 MP4 视频
- **真滞空极限特技与 Dyn 动作（`sim_videos_clean/stunts/`，5 支）**
  1. 高动态极限腾空翻转特技（`101.7 cm` 真滞空）：[04_dyn_extreme_airborne_flip_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/stunts/04_dyn_extreme_airborne_flip_sim.mp4)
  2. ZEST 360° 体操侧手翻：[01_dyn_zest_360_cartwheel_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/stunts/01_dyn_zest_360_cartwheel_sim.mp4)
  3. 真人快打 · 蝎子飞矛升龙拳：[02_dyn_scorpion_spear_uppercut_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/stunts/02_dyn_scorpion_spear_uppercut_sim.mp4)
  4. 中华武术 · 五步连环拳：[03_dyn_kungfu_five_step_fist_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/stunts/03_dyn_kungfu_five_step_fist_sim.mp4)
  5. 凌空正蹬高踢腿 & 单腿跳：[05_dyn_high_kick_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/stunts/05_dyn_high_kick_sim.mp4)
- **CMU 高动态滞空、结尾彩蛋与冰面强侧推实测（`sim_videos_clean/cmu_dr/`，7 支）**
  6. 高动态 · 助跑 360° 腾空旋风踢（`CMU 87_01`，`47 cm` 滞空）：[04_cmu_87_01_jump_spin_kick_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/cmu_dr/04_cmu_87_01_jump_spin_kick_sim.mp4)
  7. 高动态 · 举臂助跑鱼跃前手翻（`CMU 90_14`，`11.7 cm` 滞空）：[06_cmu_90_14_front_hand_flip_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/cmu_dr/06_cmu_90_14_front_hand_flip_sim.mp4)
  8. 原子弹 · 团身收腿高跳（`CMU 75_12`）：[03_cmu_75_12_atomic_tuck_jump_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/cmu_dr/03_cmu_75_12_atomic_tuck_jump_sim.mp4)
  9. 彩蛋 · 霹雳旋风接瘫坐收尾（`CMU 90_28`）：[01_cmu_90_28_easter_egg_sit_finale_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/cmu_dr/01_cmu_90_28_easter_egg_sit_finale_sim.mp4)
  10. 彩蛋 · 震惊挥臂滑倒瘫地（`CMU 90_17`）：[02_cmu_90_17_banana_slip_shock_sit_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/cmu_dr/02_cmu_90_17_banana_slip_shock_sit_sim.mp4)
  11. 高动态 · 展臂体操侧手翻（`CMU 88_09`）：[05_cmu_88_09_stretch_cartwheel_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/cmu_dr/05_cmu_88_09_stretch_cartwheel_sim.mp4)
  12. 冰面强侧推越界泛化实测（`μ=0.24` + 并联杆惯量 `+35%` + `2.55m/s` 强侧推）：[07_sim2real_dr_extreme_stress_test_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/cmu_dr/07_sim2real_dr_extreme_stress_test_sim.mp4)
- **爆火热舞与多机斑马线齐舞（`sim_videos_clean/dances/`，11 支）**
  13. 《宗门新功法》7 机白西装斑马线 MV 复刻（`7/7` 稳立）：[03a_zongmen_7robot_whitesuit_mv_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/03a_zongmen_7robot_whitesuit_mv_sim.mp4)
  14. 《宗门新功法》14 机（`7v7`）同台对决：[03b_zongmen_14robot_7v7_battle_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/03b_zongmen_14robot_7v7_battle_sim.mp4)
  15. 《宗门新功法》5 机 V 字方阵同步齐练：[03c_zongmen_5robot_sync_squad_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/03c_zongmen_5robot_sync_squad_sim.mp4)
  16. 《宗门新功法》宗主单机三方对比：[03d_zongmen_whitesuit_1v1_front_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/03d_zongmen_whitesuit_1v1_front_sim.mp4)
  17. 《只因你太美》原版 25s 单机独舞三方对比：[04a_jinitaimei_orig_1robot_front_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/04a_jinitaimei_orig_1robot_front_sim.mp4)
  18. 《只因你太美》原版 25s 原片 vs 单机仿真同框：[04b_jinitaimei_orig_1robot_ref_vs_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/04b_jinitaimei_orig_1robot_ref_vs_sim.mp4)
  19. 《闪身步》正面直录：[01_shanshenbu_front_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/01_shanshenbu_front_sim.mp4)
  20. 《闪身步 Pro》正面直录（`18.6 cm` 滞空）：[02_shanshenbu_pro_front_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/02_shanshenbu_pro_front_sim.mp4)
  21. 《手搓覆面系》遮脸变装卡点舞：[05_fumianxi_front_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/05_fumianxi_front_sim.mp4)
  22. 花鼓灯《狗熊哆嗦毛》：[06_huagudeng_gouxiong_front_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/06_huagudeng_gouxiong_front_sim.mp4)
  23. AIST++ 霹雳舞 Breakdance：[07_aist_breakdance_front_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/07_aist_breakdance_front_sim.mp4)
