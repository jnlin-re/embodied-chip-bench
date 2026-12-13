# Unitree G1 (29-DoF) 全身运动控制技术报告：SuperMimic (+Sim2Real DR) 微调体系、数据集溯源与网络视频 / CMU 动捕到 MuJoCo 闭环成片全流程

> **报告摘要**  
> 本报告系统阐述基于 **宇树 Unitree G1（29 自由度）** 人形机器人的全身高动态运动控制、Sim2Real 域随机化（`DR`）增强与横向评测体系：涵盖 **SuperMimic（可微世界模型 + 32 步想象展开 BPTT）** 的标准业务与高动态技能微调流程、**`SuperMimic` / `Dyn` / `Syn` / `CMU MoCap` 数据集与预训练权重的完整溯源**、**宇树 G1 腰/踝 4 杆并联连杆（Parallel-Rod Linkage）等效电枢惯量与 11 项全量 Sim2Real `DR` 设计**、**普通网络单目视频（单人及 7 人群舞）与 CMU 光学动捕转化为 50Hz 物理可追踪轨迹的五阶管线**，以及 **MuJoCo 3.16 双物理栈实时闭环直录成片（单机、同世界 7 机/14 机齐舞及冰面强侧推抗扰实测）** 的完整量化对比。  
> 全流程深度精调在**单卡 NVIDIA A100 80GB** 上训练 **4.0 小时（累计 2.13 亿闭环物理步）**，在全部 **19 项**热舞、Dyn 极限特技、CMU 高动态/结尾彩蛋及冰面强侧推压力测试中实现 **19/19（100.0%）全通**，全集平均 14 刚体关节位置误差（MPJPE）低至 **60.3 mm**（**17/19 项任务误差全场最低**；对比 `SuperMimic Dyn` 15/19 · `108.1 mm`、`NVIDIA SONIC v1.1` 14/19 · `114.6 mm`）。

---

## 参考评测与高动态动作对标视频

- **横向评测体系参考**：[【测评】20项遥操作任务，横向对比Supermimic和Sonic（BV1fgycz8EE3）](https://www.bilibili.com/video/BV1fgycz8EE3/?spm_id_from=333.337.search-card.all.click&vd_source=eeef72c014058ad653151547b7797fb7)
- **高动态特技、Sim2Real DR 与 CMU 结尾彩蛋同源参考**：[【单张4090，4h数据1.5h训完，真机高动态效果来咯，结尾有彩蛋】（BV14qsa6eEFd）](https://www.bilibili.com/video/BV14qsa6eEFd/?share_source=copy_web&vd_source=a77acffa1281fc38c30ad96fbfe34dc2)
- **真人单目视频提取源**：[《宗门新功法》白西装斑马线版（BV1pQjt6FEPP）](https://www.bilibili.com/video/BV1pQjt6FEPP/) · [《只因你太美》原版后半段独舞（BV1J4411v7g6）](https://www.bilibili.com/video/BV1J4411v7g6/)
- **在线交互评测与 23 支视频直播页面**：`https://jnlin-re.github.io/embodied-chip-bench/`（及独立专页 `https://jnlin-re.github.io/embodied-chip-bench/g1-wbc-bench.html`）

---

## 目录

1. [技术路线总览：SuperMimic (+Full DR) vs SuperMimic Dyn vs NVIDIA SONIC v1.1](#1-技术路线总览supermimic-full-dr-vs-supermimic-dyn-vs-nvidia-sonic-v11)
2. [数据集与权重深度溯源：`Dyn` / `Syn` 是自带数据集吗？CMU 彩蛋从哪来？](#2-数据集与权重深度溯源dyn--syn-是自带数据集吗cmu-彩蛋从哪来)
3. [宇树 G1 腰/踝 4 杆并联连杆建模与 11 项物理扰动具体实现](#3-宇树-g1-腰踝-4-杆并联连杆建模与-11-项物理扰动具体实现)
4. [网络单目视频与 CMU BVH 转 50Hz 机器人动作库：五阶数据管线](#4-网络单目视频与-cmu-bvh-转-50hz-机器人动作库五阶数据管线)
5. [SuperMimic 标准微调全流程（非舞蹈通用业务与高动态技能）](#5-supermimic-标准微调全流程非舞蹈通用业务与高动态技能)
6. [从策略权重到最终成片：MuJoCo 3.16 实时闭环物理直录架构](#6-从策略权重到最终成片mujoco-316-实时闭环物理直录架构)
7. [19 项热舞、Dyn 特技、CMU 彩蛋与 DR 抗扰闭环实测对比](#7-19-项热舞dyn-特技cmu-彩蛋与-dr-抗扰闭环实测对比)
8. [工程脚本、模型权重与 23 支闭环成片文件完整索引](#8-工程脚本模型权重与-23-支闭环成片文件完整索引)

---

## 1. 技术路线总览：SuperMimic (+Full DR) vs SuperMimic Dyn vs NVIDIA SONIC v1.1

在宇树 G1（29-DoF）全身高动态跟踪任务中，三套参评控制器的训练范式、观测口径、Sim2Real 域随机化广度与底层电机刚度特性如下：

| 对比维度 | SuperMimic（单卡A100 4h + 11项Full DR） | SuperMimic Dyn（E009 高动态锚点版） | NVIDIA SONIC v1.1（官方基座） |
| :--- | :--- | :--- | :--- |
| **核心强化学习范式** | **可微世界模型（8.82M）+ 32 步想象展开 BPTT** + GAE Critic | **可微世界模型 + 32 步想象展开 BPTT**（高动态平地专训） | **大规模无模型 PPO** + Encoder-Decoder 潜空间令牌（64 维） |
| **策略参数与推理延迟** | 8.89M MLP · 单次推理 P50 ≈ **0.47 ms** | 8.89M MLP · 单次推理 P50 ≈ **0.30 ms** | 双 ONNX（Encoder+Decoder）· P50 ≈ **0.94 ms** |
| **本体历史观测维度** | **930 维**（过去 10 帧关节角、角速度、基座角速度、重力投影、历史动作） | **930 维**（同左） | **930 维**（过去 10 帧本体历史，IsaacLab 关节序） |
| **目标参考观测口径** | **680 维（`anchor_obs=False`，真机零特权公平口径）**：未来 10 帧 × 68 维局部目标 | **689 维（`anchor_obs=True`，含 9 维特权锚点）**：680 维 + 躯干 3D 位置差(3) + 6D 旋转差(6) | **1751 维 Encoder 输入（真机零特权公平口径）**：未来 10 步稀疏采样关节与相对朝向 |
| **Sim2Real 域随机化 (`DR`)** | **11 项全量 DR**：腰/踝并联杆电枢惯量 `[0.72,1.35]`、SPD 伪惯量、PD/力矩缩放、零点偏置 `±0.025rad`、宽摩擦 `[0.28,1.35]`、`20ms` 延迟、侧推冲击 | 仅基础平地微扰（无外力推搡随机化 `push=None`，无宽并联杆惯量随机化） | 官方通用预训练域随机化（高刚度闭环对低摩擦冰面与侧推较敏感） |
| **底层控制频率与刚度** | 策略 50Hz / 物理 **200Hz** · **柔顺增益 `kp ≈ 40`** | 策略 50Hz / 物理 **200Hz** · **柔顺增益 `kp ≈ 40`** | 策略 50Hz / 物理 **500Hz** · **高刚度 `kp ≈ 99.1`** |
| **19 项闭环完赛率与平均误差** | **19 / 19（100.0% 全通）· 平均 `60.3 mm`（17/19 项全场最低）** | **15 / 19（78.9%）· 平均 `108.1 mm`** | **14 / 19（73.7%）· 平均 `114.6 mm`** |

```mermaid
flowchart LR
    subgraph Data["Stage 1-3: 多源高动态动作管线"]
        V["B站单人/7人群舞视频\nCMU 光学动捕 (.bvh)\nVR遥操作 / 规划轨迹"] --> HM["GVHMR 双坐标系恢复\n或 CMU MotionBuilder FK"]
        HM --> GMR["GMR (Mink QP 微分IK)\n全身限位约束 → G1 29-DoF"]
        GMR --> POST["MuJoCo FK 足底落地校准\nSLERP 50Hz升频 + 角速度尖峰抑制"]
    end

    subgraph Train["Stage 4: SuperMimic + 11项物理扰动深度精调 (单卡A100 4.0h)"]
        POST --> LIB["55条优先级加权 50Hz 动作库 (.npz)\n0.5s 细粒度难例分桶采样 (bin_frames=25)"]
        LIB --> SIM["MuJoCo-Warp GPU并行仿真\n腰/踝并联杆电枢惯量 + 11项全量DR"]
        SIM --> RB["环形显存回放池\n(窗口切断保护 pending_cut)"]
        RB --> WM["8.82M 可微世界模型\nk=8 步滑窗动力学拟合"]
        WM --> BPTT["冻结 WM · H=32 步想象展开\n解析FK奖励 + 防倾覆铰链惩罚 → BPTT"]
    end

    subgraph Render["Stage 5: MuJoCo 3.16 闭环物理直录"]
        BPTT --> ARENA["单机三方对决 / 7机斑马线齐舞 / 冰面强侧推DR实测\nmj_step 闭环 + EGL 离屏渲染 → 23支流媒体成片"]
    end
```

---

## 2. 数据集与权重深度溯源：`Dyn` / `Syn` 是自带数据集吗？CMU 彩蛋从哪来？

### 2.1 `SuperMimic` 代码库本身不随 Git 附带动作文件
`SuperMimic` 仓库只提供数据转换与打包脚本（`motion_convert.py`、`filter_bones_seed.py`、`build_library.py`），其预训练底座依托两级公开重定向数据集：
1. **`LAFAN1`（40 条片段，2.45 小时）**：育碧开源光学动捕重定向至宇树 G1 的 30Hz 36 列 CSV，用于算法快速验证。
2. **`BONES-SEED`（129,943 条片段，263.75 小时）**：源自 `bones-studio/seed` 的 14.2 万条 120fps 光学动捕，过滤人体骨骼比例与关节限位后保留 **12.99 万条**，编译为 `6.7 GB` `fp16` 紧凑显存库。通用抗摔底座 `training_state_ckpt_0260000.pt`（`bones_flat_v2_getup_lie`）即在该库上开启 `lie_probability=0.1`、`immune_probability=0.3` 与随机强推训练 `260,000` 轮得到。

### 2.2 `SuperMimic Dyn` 与 `Syn`（合成数据）的双重含义
- **`SuperMimic Dyn`（E009 高动态版本）**：**不是**仓库默认自带数据集，而是社区对高动态空翻/翻滚动作做过平地接触清洗与泡沫垫碰撞修正后的精选子集（`data/flatclean_ground_v4_foam/library/train.pt`，运行名 `e009_flatclean_foam_balanced_2gpu_seed0`）。它开启了 **`anchor_obs = True`（`689` 维目标，含 9 维躯干全局 3D 位置/旋转特权锚点）** 并关闭了躺地起身与推搡随机化（`push_interval_s=None`），因此仿真特技几何精度高，但在无外部动捕定位的纯真机盲跑或突发冰面侧推下容易失稳。
- **`Syn`（Synthetic 合成数据）**：
  1. *训练内循环的世界模型合成想象轨迹*：每轮更新由 `8.82M` 可微世界模型从真实回放池状态出发在线合成 `H = 32` 步（`0.64s`）可导虚拟轨迹供策略 BPTT 求导，比无模型 PPO 节省一个数量级采样步数；
  2. *工业工位离线合成参考轨迹*：非舞蹈场景可直接由 `Pinocchio / Mink` 逆解生成运动学参考轨迹喂入 `SuperMimic`，由世界模型在闭环物理中学会动力学重心补偿。

### 2.3 `BV14qsa6eEFd` 高动态动作与结尾彩蛋的 **CMU MoCap** 原始数据溯源
针对参考视频 `BV14qsa6eEFd`（*“supermimic依旧权威，震惊瘫坐原子弹”*）及作者确认的 **“原始数据来自 CMU”**，我们从卡内基梅隆大学光学动捕数据库（**CMU Graphics Lab Motion Capture Database**，Subjects `#75, #87, #88, #90` 120fps 原始 `.bvh`）精确匹配并经 `GMR (bvh_nokov → unitree_g1)` + `MuJoCo FK` 落地校准构建了 6 项代表性任务：
1. **【结尾彩蛋 1 · `CMU 90_28`】霹雳旋风接瘫坐收尾（`breakdance_sit_finale`）**：正常走位起势 → 高动态旋风扫腿 → 顺势屈膝**瘫坐在地板上**（骨盆终点高度 `0.08m`，躯干直立坐姿）；
2. **【结尾彩蛋 2 · `CMU 90_17`】踩香蕉皮夸张震惊滑倒瘫地（`BananaPeelSlip`）**：迈步途中突发脚底打滑 → **双手夸张高举过头顶（`+0.56m`）震惊失衡** → 缓冲瘫倒在地；
3. **【高动态同款 · `CMU 75_12`】“原子弹”团身收腿高跳（`atomic_tuck_jump`）**：对应视频简介中的“原子弹”——极限深蹲蓄力后双腿爆发腾空收腿高跳，检验双踝落地大冲击缓冲；
4. **【高动态同款 · `CMU 87_01`】助跑 360° 腾空旋风飞踢（`jump_spin_kick`）**：双脚完全离地空中旋转飞踢接单腿落地稳姿；
5. **【高动态同款 · `CMU 88_09`】双臂平展体操大回环侧手翻（`stretch_cartwheel`）**：对应 `BV14qsa6eEFd` `12s~16.5s` 双臂平展起势接 360° 倒立侧手翻；
6. **【高动态同款 · `CMU 90_14`】高举双臂助跑鱼跃前手翻（`front_hand_flip`）**：对应 `BV14qsa6eEFd` `29s~33s` 双臂高举俯冲撑地前手翻过顶落地。

---

## 3. 宇树 G1 腰/踝 4 杆并联连杆建模与 11 项物理扰动具体实现

### 3.1 宇树 G1 腰部与脚踝 **4 杆并联机构（Parallel-Rod Linkage）** 处理方式
依照 `BeyondMimic / mjlab`（`g1_constants.py`）对宇树 G1 闭链并联杆结构的工程建模规范，我们在训练与评估中按以下三步实现：
1. **双电机四连杆闭链结构**：宇树 G1 的**腰部横滚/俯仰（`waist_roll_joint`, `waist_pitch_joint`）**与**双侧脚踝俯仰/横滚（`ankle_pitch_joint`, `ankle_roll_joint`）**各由 **2 颗 `5020` 行星减速电机通过球铰推杆组成空间 4 杆并联差动机构**协同驱动。
2. **动作空间与电机空间解耦**：强化学习策略的 Action 与 Observation 统一定义在正交的**虚拟关节空间（Joint Space: `roll` 与 `pitch` 角度）**；真机部署时，由宇树底层 MCU 固件通过并联机构运动学逆解与雅可比矩阵 $J(\theta_{\text{roll}}, \theta_{\text{pitch}})$ 实时映射为两颗实际并联电机的转角目标与扭矩指令 $(\tau_{m1}, \tau_{m2}) = J(\theta)^{-T} (\tau_{\text{pitch}}, \tau_{\text{roll}})^T$。
3. **并联轴专属宽域等效电枢惯量（Reflected Armature）缩放**：
   - 在 MuJoCo MJCF 树状开链模型中不直接求解球铰闭链约束，而是在标称直立构型下按 `1:1` 等效传动比叠加两颗 `5020` 电机的反射转子惯量：**`armature_nominal = 2 × ARMATURE_5020 ≈ 0.00722 kg·m²`**（对应刚度与扭矩上限亦翻倍为 `2 × STIFFNESS_5020`、`2 × 25 N·m`）。
   - 由于在大跨度下蹲、原子弹跳落地、侧手翻及瘫坐等极端关节角下，并联连杆真实传动雅可比 $J(\theta)$ 的非线性畸变会令有效反射转子惯量 $I_{\text{eff}}(\theta) = J(\theta)^{-T} \operatorname{diag}(I_1, I_2) J(\theta)^{-1}$ 波动 **`±25% ~ ±35%`**，我们在训练启动时通过 `dr.joint_armature` 对这 6 个腰/踝并联轴专门配置 **`[0.72, 1.35]`** 宽域缩放（其余 23 个串联关节为 `[0.90, 1.12]`），消除大冲击落地时的脚踝拍地颤振。

### 3.2 训练代码实际注入的 **11 项物理与执行器扰动配置清单**（`train_supermimic_dr_cmu.py`）

| 序号 | DR 模块名称 | 作用对象 | 随机化分布与物理范围 | 解决的真实 Sim2Real 痛点 |
| :---: | :--- | :--- | :--- | :--- |
| **01** | **`parallel_rod_armature`** | 腰部 `roll/pitch` + 双踝 `pitch/roll`（6 轴） | `scale ~ U(0.72, 1.35)` | **补偿 4 杆并联机构在大角度深蹲/起跳落地时的雅可比非线性等效转子惯量漂移** |
| **02** | **`series_joint_armature`** | 髋/膝/腰偏航/肩/肘/腕串联关节（23 轴） | `scale ~ U(0.90, 1.12)` | 覆盖行星减速器批次转子惯量差异 |
| **03** | **`pseudo_inertia_dr`** | 全身 30 个刚体连杆 | Rucker-Wensing Cholesky SPD 伪惯量：`α∈[-0.055,0.055]`（质量/惯量 `±11%`），`t∈[-2,+2]cm` | 在严格保证惯量张量正定与三角不等式物理合法的前提下，联合扰动连杆质量、质心与主惯性矩 |
| **04** | **`base_com`** | `torso_link` 躯干负载 | `Δx∈[-4,+4]cm, Δy,z∈[-5,+5]cm` | 抵抗电池装配公差、机载计算盒与线束偏载 |
| **05** | **`pd_gains_dr`** | 全部 29 路电机底层 PD 环 | `Kp, Kd × U(0.85, 1.15)` | 补偿并联推杆传动比变化及电机绕组温升导致的有效刚度/阻尼漂移 |
| **06** | **`motor_effort_dr`** | 全部 29 路电机峰值扭矩 | `τ_max × U(0.88, 1.12)` | 模拟高动态起跳大电流放电时的锂电池母线电压跌落 |
| **07** | **`joint_friction_dr` & `damping`** | 全关节铰链干摩擦与粘滞阻尼 | 干摩擦 `U(0.0, 0.12) N·m`，阻尼 `× U(0.85, 1.20)` | 模拟并联球铰推杆死区静摩擦与减速器油脂粘滞阻力 |
| **08** | **`encoder_bias`** | 全 29 轴关节编码器零点（每回合重置） | `bias ~ U(-0.025, +0.025) rad`（`±1.43°`） | 抵抗真机上电归零标定误差与并联杆机械回差 |
| **09** | **`foot_friction`** | 双脚 14 个足底碰撞几何体（每回合重置） | `μ ~ U(0.28, 1.35)` | 覆盖光滑瓷砖/湿滑环氧地坪（低摩擦防劈叉）到高阻尼橡胶体操垫 |
| **10** | **`action_delay_prob`** | 策略指令下发通道 | 每步以 `p = 0.25` 触发 1 帧（`20 ms`）指令保持延迟（回放池同步记录真实执行指令） | 模拟机载电脑与电机 MCU 间 DDS / CAN-FD 通信抖动，且不破坏世界模型马尔可夫一致性 |
| **11** | **`push_impulses` + `obs_noise`** | 躯干随机外力冲击 + IMU/编码器白噪声 | 每 `5~9s` 施加 `0.45~1.15 m/s` 水平 + `±0.55 rad/s` 角速度冲击（自动标记 `pending_cut`） | 赋予空中落地偏航与突发外力推搡后的跨步自恢复能力，且不污染世界模型 8 步拟合窗口 |

---

## 4. 网络单目视频与 CMU BVH 转 50Hz 机器人动作库：五阶数据管线

1. **时间轴抽帧选段与双流增强**：对《宗门新功法》（`11.4s~19.8s` 白西装夜景斑马线 7 人群舞）做暗部伽马提亮双流分离（`gamma=1.72`），对《只因你太美》原版（`23.5s~48.5s` 独舞后半段小腿出画特写）做触底检测框 `1.16×` 下沿外推。
2. **多人抗遮挡框追踪**：C 位白西装采用亮度+中心先验 Viterbi 全局动态规划跨频闪锁死；左右 6 名伴舞利用非交叉拓扑分槽水平重锚定。
3. **`GVHMR` 双坐标系 3D 恢复 / `CMU BVH` 骨骼解析 + `GMR` 29-DoF 微分 IK 重定向**：
   - 网络视频走 `GVHMR` 同时提取重力世界系 `global` 与相机光学系 `incam`（对齐舞者正面/背面真实镜头朝向），送入 `GMR (smplx → unitree_g1)`；
   - CMU 120fps `.bvh` 自动跳过第 0 帧 T-pose 标定帧、按头踝链长自适应归一化人体尺度，送入 `GMR (bvh_nokov → unitree_g1)` Mink 二次规划求解全身 29 关节角。
4. **`MuJoCo FK` 33 碰撞几何体逐帧足底防穿地校准与 7 机排斥投影**：逐帧在真实宇树 G1 碰撞体模型上扫描全身 33 个碰撞几何体（含脚踝、小腿、手腕、躯干）最低点高度，消除单目特写 `+10~14cm` 悬空伪影与侧手翻/瘫坐动作 `-5~12cm` 参考轨迹穿地现象（清洗后全库穿地 `<-2mm` 帧数为 `0`）；7 人舞台施加成对水平排斥约束（$d_{ij} \ge 0.82\text{ m}$）。
5. **`50Hz` 四元数 SLERP 升频与角速度尖峰抑制**：将 `30Hz / 60Hz` 原始序列经 `SLERP` 精确重采样至 `50.0Hz`，对 $|\dot{q}_j| > 14.0\text{ rad/s}$ 的逆解瞬态毛刺施加 $\sigma=1.35$ 局部高斯平滑并重算 14 刚体正运动学，输出标准 `.npz`。

---

## 5. SuperMimic 标准微调全流程（非舞蹈通用业务与高动态技能）

- **数据配比与优先级加权**：对高难空翻/瘫坐彩蛋/`只因你太美`/`闪身步 Pro` 按 `3×` 权重、热舞与武术特技按 `2×` 权重、`宗门新功法` 7 机与 `LAFAN1` 基底按 `1×` 权重构建 55 条精选库；分桶粒度显式设为 `cfg.commands["motion"].bin_frames = 25`（`0.5s` 时间桶），借助 `sampling_mode="return"` 自动聚焦易摔落地瞬间。
- **内循环（`UTD = 0.4`）与高精度姿态核**：
  1. `MuJoCo-Warp` 并行环境在 11 项全量物理扰动下采集真实转移写入环形显存回放池；
  2. `WorldModelTrainer` 抽 `k = 8` 步（`0.16s`）无外力切断窗口拟合接触反力动力学；
  3. `PolicyTrainer` 冻结世界模型权重、保留计算图往前想象展开 **`H = 32` 步（`0.64s`）**，叠加亚分米级精细姿态奖励核（$\sigma_{\text{pos}}=0.095\text{ m}, \sigma_{\text{ori}}=0.16\text{ rad}$）、可微躯干防倾覆铰链惩罚 $-24.0 \cdot \Delta t \cdot \operatorname{ReLU}(|\text{tilt\_err}| - 0.14)$ 与末端 `GAE` 价值估计，沿 32 步动力学图直接 BPTT 反传更新策略。
- **单卡 A100 训练耗时基准**：从含 `wm + policy + critic` 的完整存档热启动，严格维持 `wm_lr : policy_lr = 4 : 1`（`2.0e-4 → 1.0e-4` 对比 `5.0e-5 → 2.5e-5` 余弦退火）以防策略分布漂移超越世界模型拟合半径。本项目深度精调在**单卡 NVIDIA A100 80GB 上训练 `4.0 小时`**（累计运行 **`2.13 亿`（`213M`）闭环物理步**），实现 19 项任务 **100% 闭环完赛** 且全集平均 MPJPE 低至 **`60.3 mm`（较 `SuperMimic Dyn` 的 `108.1 mm` 降低 `44.2%`，较 `SONIC v1.1` 的 `114.6 mm` 降低 `47.4%`）**。

---

## 6. 从策略权重到最终成片：MuJoCo 3.16 实时闭环物理直录架构

- **严格原生双栈闭环**：`SuperMimic` 运行 `50Hz` 策略 + `200Hz` 位置执行器（`kp ≈ 40`）；`NVIDIA SONIC v1.1` 运行双 ONNX `CUDAExecutionProvider` `50Hz` 推理 + `500Hz` 高刚度显式扭矩 PD 环（`kp ≈ 99.1` + 官方转子 `armature`）。
- **同世界多机器人舞台**：利用 `mujoco.MjSpec` 在同一物理世界挂载 7 台（`203` 电机）或 14 台宇树 G1，铺设零碰撞视觉斑马线与城市夜景暖金背光。
- **零黑屏正面锁定直录**：由骨盆前向矢量解算无漂移正面机位 $\text{azimuth} = \psi_{\text{deg}} + 180^\circ$，`MUJOCO_GL=egl` 实时光栅化并流式推入 `ffmpeg` H.264 `+faststart` 管道。

---

## 7. 19 项热舞、Dyn 特技、CMU 彩蛋与 DR 抗扰闭环实测对比

### 7.1 19 项 MuJoCo 3.16 闭环物理实测总表（14-Body MPJPE 越小越准）

| 序号 | 类别 | 评测任务名称 | 数据源 | 时长 | SuperMimic (单卡A100 4h) | SuperMimic Dyn (9D锚点) | NVIDIA SONIC v1.1 (kp≈99) |
| :---: | :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| 01 | 热舞 | **非遗热舞 · 《闪身步》**（正面直录） | 视频重定向 | 7.2s | **22.3 mm** (`UP OK`) | 35.9 mm (`UP OK`) | 30.4 mm (`UP OK`) |
| 02 | 热舞 | **高难进阶 · 《闪身步 Pro》**（双 360° 转体+单脚跳） | 视频重定向 | 18.5s | **46.3 mm** (`UP OK`) | 75.0 mm (`UP OK`) | 54.8 mm (`UP OK`) |
| 03 | 多机热舞 | **蔡徐坤 · 《宗门新功法》白西装斑马线版** | `BV1pQjt6FEPP` | 8.4s | **25.6 mm** (`UP OK`, 7机全稳) | 49.3 mm (`UP OK`) | 30.6 mm (`UP OK`) |
| 04 | 独舞 | **蔡徐坤 · 《只因你太美》原版后半段独舞**（1机） | `BV1J4411v7g6` | 25.0s | 61.6 mm (`UP OK`) | 70.9 mm (`UP OK`) | **54.8 mm** (`UP OK`) |
| 05 | 热舞 | **手搓覆面系 · 遮脸变装卡点舞** | 混合编舞 | 7.8s | **16.2 mm** (`UP OK`) | 35.9 mm (`UP OK`) | 23.2 mm (`UP OK`) |
| 06 | 热舞 | **花鼓灯热舞 · 《狗熊哆嗦毛》** | 视频重定向 | 7.5s | **13.5 mm** (`UP OK`) | 27.0 mm (`UP OK`) | 26.7 mm (`UP OK`) |
| 07 | 热舞 | **AIST++ 霹雳舞 Breakdance** | `AIST++` | 6.5s | **19.1 mm** (`UP OK`) | 37.5 mm (`UP OK`) | 33.9 mm (`UP OK`) |
| 08 | Dyn特技 | **ZEST 360° 体操侧手翻** | `ZEST MoCap` | 6.8s | **71.2 mm** (**`UP OK`**) | 73.2 mm (**`UP OK`**) | 282.6 mm (**`DOWN 摔倒`**) |
| 09 | Dyn特技 | **真人快打 · 蝎子飞矛升龙拳** | `GhostTrial` | 6.8s | **20.7 mm** (`UP OK`) | 41.7 mm (`UP OK`) | 33.7 mm (`UP OK`) |
| 10 | Dyn特技 | **中华武术 · 五步连环拳** | `Chain-Fist` | 7.2s | **39.0 mm** (`UP OK`) | 75.6 mm (`UP OK`) | 52.7 mm (`UP OK`) |
| 11 | Dyn特技 | **高动态极限腾空翻转特技** | `Extreme G1` | 6.8s | **66.4 mm** (`UP OK`) | 79.1 mm (`UP OK`) | 75.7 mm (`UP OK`) |
| 12 | Dyn特技 | **凌空正蹬高踢腿 & 单腿跳** | `SONIC MoCap` | 5.8s | 53.9 mm (`UP OK`) | 56.1 mm (`UP OK`) | **26.6 mm** (`UP OK`) |
| 13 | **CMU彩蛋** | **结尾彩蛋 · 霹雳旋风接瘫坐收尾**（`BV14qsa6eEFd` 同源） | **`CMU 90_28`** | 6.4s | **178.3 mm** (**`UP OK`**) | 250.8 mm (**`DOWN 失稳`**) | 190.4 mm (**`DOWN 失稳`**) |
| 14 | **CMU彩蛋** | **结尾彩蛋 · 踩香蕉皮震惊挥臂瘫地**（`BananaPeelSlip`） | **`CMU 90_17`** | 5.0s | **118.6 mm** (`UP OK`) | 162.2 mm (`UP OK`) | 190.6 mm (`UP OK`) |
| 15 | **CMU高动态** | **原子弹 · 团身收腿爆发高跳**（`BV14qsa6eEFd` 同款） | **`CMU 75_12`** | 3.9s | **40.7 mm** (`UP OK`) | 62.2 mm (`UP OK`) | 47.8 mm (`UP OK`) |
| 16 | **CMU高动态** | **高动态 · 助跑 360° 腾空旋风飞踢** | **`CMU 87_01`** | 5.1s | **67.7 mm** (**`UP OK`**) | 283.2 mm (**`DOWN 摔倒`**) | 289.0 mm (**`DOWN 摔倒`**) |
| 17 | **CMU高动态** | **高动态 · 双臂平展体操侧手翻**（`BV14qsa6eEFd` 同款） | **`CMU 88_09`** | 3.2s | **170.0 mm** (**`UP OK`**) | 254.9 mm (**`DOWN 摔倒`**) | 202.2 mm (`UP OK`) |
| 18 | **CMU高动态** | **高动态 · 举臂助跑鱼跃前手翻**（`BV14qsa6eEFd` 同款） | **`CMU 90_14`** | 7.0s | **70.4 mm** (**`UP OK`**) | 213.1 mm (**`DOWN 摔倒`**) | 227.2 mm (**`DOWN 摔倒`**) |
| 19 | **DR抗扰实测** | **冰面(`μ=0.24`) + 腰踝并联杆惯量`+35%` + 两次`2.6m/s`强侧推** | **复合极限扰动** | 7.2s | **44.2 mm** (**`UP OK 稳姿`**) | 98.9 mm (`UP OK`, 剧烈滑移) | 260.9 mm (**`DOWN 滑倒`**) |
| **汇总** | **全集 (19项)** | **总闭环完赛存活率 / 全集平均 MPJPE** | **152.1s** | **19/19 (100.0%)** · **`60.3 mm`** | **15/19 (78.9%)** · `108.1 mm` | **14/19 (73.7%)** · `114.6 mm` |

---

## 8. 工程脚本、模型权重与 23 支闭环成片文件完整索引

### 8.1 核心脚本与模型权重
- **11 项全量 Sim2Real DR（含腰/踝并联杆电枢惯量）+ CMU 高动态微调脚本**：[train_supermimic_dr_cmu.py](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/train_supermimic_dr_cmu.py)
- **CMU 彩蛋/高动态与冰面强侧推 DR 压力测试闭环渲染脚本**：[render_cmu_and_dr_videos.py](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/render_cmu_and_dr_videos.py)
- **《宗门新功法》白西装 7 人提取与《只因你太美》原版 25s 独舞提取**：[extract_zongmen_7dancers.py](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/extract_zongmen_7dancers.py) · [extract_cxk_orig_dance.py](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/extract_cxk_orig_dance.py)
- **多机斑马线舞台 & 单机独舞闭环渲染**：[render_zongmen_multi_and_jinitaimei_solo.py](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/render_zongmen_multi_and_jinitaimei_solo.py)
- **最终策略权重与实测遥测 JSON**：[supermimic_ours_a100_4h_policy.pt](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/outputs/supermimic_ours_a100_4h_policy.pt) · [train_4h_equiv_summary.json](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/outputs/train_4h_equiv_summary.json) · [cmu_and_dr_benchmark_summary.json](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/outputs/cmu_and_dr_benchmark_summary.json) · [clean_benchmark_summary.json](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/outputs/clean_benchmark_summary.json)

### 8.2 全部 23 支 MuJoCo 3.16 物理闭环直录视频
- **CMU 结尾彩蛋、4090 高动态同款与 Sim2Real DR 实测（`sim_videos_clean/cmu_dr/`，7 支）**
  1. 彩蛋 · 霹雳旋风接瘫坐收尾（`CMU 90_28`）：[01_cmu_90_28_easter_egg_sit_finale_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/cmu_dr/01_cmu_90_28_easter_egg_sit_finale_sim.mp4)
  2. 彩蛋 · 震惊挥臂滑倒瘫地（`CMU 90_17`）：[02_cmu_90_17_banana_slip_shock_sit_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/cmu_dr/02_cmu_90_17_banana_slip_shock_sit_sim.mp4)
  3. 原子弹 · 团身收腿高跳（`CMU 75_12`）：[03_cmu_75_12_atomic_tuck_jump_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/cmu_dr/03_cmu_75_12_atomic_tuck_jump_sim.mp4)
  4. 高动态 · 助跑 360° 腾空旋风踢（`CMU 87_01`）：[04_cmu_87_01_jump_spin_kick_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/cmu_dr/04_cmu_87_01_jump_spin_kick_sim.mp4)
  5. 高动态 · 展臂体操侧手翻（`CMU 88_09`）：[05_cmu_88_09_stretch_cartwheel_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/cmu_dr/05_cmu_88_09_stretch_cartwheel_sim.mp4)
  6. 高动态 · 举臂助跑鱼跃前手翻（`CMU 90_14`）：[06_cmu_90_14_front_hand_flip_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/cmu_dr/06_cmu_90_14_front_hand_flip_sim.mp4)
  7. Sim2Real DR 极限抗扰实测（冰面 `μ=0.24` + 并联杆惯量 `+35%` + `2.6m/s` 强侧推）：[07_sim2real_dr_extreme_stress_test_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/cmu_dr/07_sim2real_dr_extreme_stress_test_sim.mp4)
- **爆火热舞与多机齐舞（`sim_videos_clean/dances/`，11 支）**
  8. 《闪身步》正面直录：[01_shanshenbu_front_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/01_shanshenbu_front_sim.mp4)
  9. 《闪身步 Pro》正面直录：[02_shanshenbu_pro_front_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/02_shanshenbu_pro_front_sim.mp4)
  10. 《宗门新功法》7 机白西装斑马线 MV 复刻：[03a_zongmen_7robot_whitesuit_mv_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/03a_zongmen_7robot_whitesuit_mv_sim.mp4)
  11. 《宗门新功法》14 机（`7v7`）同台对决：[03b_zongmen_14robot_7v7_battle_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/03b_zongmen_14robot_7v7_battle_sim.mp4)
  12. 《宗门新功法》5 机 V 字方阵同步齐练：[03c_zongmen_5robot_sync_squad_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/03c_zongmen_5robot_sync_squad_sim.mp4)
  13. 《宗门新功法》宗主单机三方误差对比：[03d_zongmen_whitesuit_1v1_front_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/03d_zongmen_whitesuit_1v1_front_sim.mp4)
  14. 《只因你太美》原版 25s 单机独舞三方对比：[04a_jinitaimei_orig_1robot_front_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/04a_jinitaimei_orig_1robot_front_sim.mp4)
  15. 《只因你太美》原版 25s 原片 vs 单机仿真同框：[04b_jinitaimei_orig_1robot_ref_vs_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/04b_jinitaimei_orig_1robot_ref_vs_sim.mp4)
  16. 《手搓覆面系》遮脸变装卡点舞：[05_fumianxi_front_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/05_fumianxi_front_sim.mp4)
  17. 花鼓灯《狗熊哆嗦毛》：[06_huagudeng_gouxiong_front_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/06_huagudeng_gouxiong_front_sim.mp4)
  18. AIST++ 霹雳舞 Breakdance：[07_aist_breakdance_front_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/dances/07_aist_breakdance_front_sim.mp4)
- **Dyn 极限特技（`sim_videos_clean/stunts/`，5 支）**
  19. ZEST 360° 体操侧手翻：[01_dyn_zest_360_cartwheel_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/stunts/01_dyn_zest_360_cartwheel_sim.mp4)
  20. 真人快打 · 蝎子飞矛升龙拳：[02_dyn_scorpion_spear_uppercut_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/stunts/02_dyn_scorpion_spear_uppercut_sim.mp4)
  21. 中华武术 · 五步连环拳：[03_dyn_kungfu_five_step_fist_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/stunts/03_dyn_kungfu_five_step_fist_sim.mp4)
  22. 高动态极限腾空翻转特技：[04_dyn_extreme_airborne_flip_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/stunts/04_dyn_extreme_airborne_flip_sim.mp4)
  23. 凌空正蹬高踢腿 & 单腿跳：[05_dyn_high_kick_sim.mp4](file:///C:/Users/dell/.t3/scratch/2026-12-08-ik-a100-a800-4090-agx-a154019e/supermimic_sonic_bench/sim_videos_clean/stunts/05_dyn_high_kick_sim.mp4)
