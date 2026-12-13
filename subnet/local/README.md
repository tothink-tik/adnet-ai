# AdNet AI 本地多进程子网

tothink-tik 和 JamieX35

商家授权三条广告后，三个矿工对同一任务各交九个概率。两名验证者核对预测与净首购结果。输赢决定下一次广告推荐中各模型的权重。广告费、商业奖金和画像授权另行处理。

## 两条命令跑通

在仓库根目录使用 Node.js 22 或更新版本。只用 Node.js 内置模块和仓库内的评分引擎，无需安装依赖、配置钱包或开启网络。

```sh
node subnet/local/run.cjs
node subnet/local/test.cjs
```

默认任务为种子 731、素材 A1/B2/C1、场景 0。运行结果是一份 JSON。默认应看到 `ready`、选中 `A1`，三个矿工权重约 77.01%、22.99%、0%。`estimates` 给出该场景三条广告的加权预测，`chosen` 给出推荐。若三条概率都不可用，`chosen` 为 null。可以切换任务。

```sh
node subnet/local/run.cjs --seed 731 --assets A1,B2,C1 --scene 1
node subnet/local/run.cjs omit
node subnet/local/run.cjs --mode conflict
node subnet/local/run.cjs flat
```

`--scene` 支持 0、1、2。种子为 1 至 999999 的整数。三个素材 ID 应分别取 A、B、C 方向的 1 或 2 号版本。活动场景与素材说明读取 [项目评分引擎](../../src/subnet.js)。需要保存结果时，将标准输出重定向到 UTF-8 JSON 文件。

## 谁在运行

1. V01 是命令行主进程。它通过三个单独的 IPC 通道并发发题，M01、M02、M03 各占一个子进程。每个子进程在本地生成 18,000 条训练样本，分别返回场景匹配、素材均值、过度自信三种预测。三个场景乘三条广告，共九个单元。
2. 每个专用通道只接收一次回复。启动握手有独立的 10 秒上限，握手结束后开始计时，含训练、回传与 IPC 开销。V01 核对本次随机会话、矿工席位、批次、协议约束和概率范围。答卷时限 1 秒。每批 5 毫元的成本使用模拟计量，真实成本尚未接入。
3. V01 冻结答卷后，按 `{seed,task,answers}` 的 JSON 编码生成 SHA-256 摘要。每份答卷按顺序包含 id、status、grid、version、receivedInTime、simulatedMilliCny。公开结果只保留摘要及可复核数据，随机会话标识不写入报告。
4. 封存后，V01 和独立子进程 V02 分别生成 9,000 条留出记录，种子为训练种子加 1,000,000。每条样本只给实际抽中的广告一个结果。V01 逐条累加预测误差平方。V02 先检查摘要，再按场景和素材统计购买与未购买数，独立计算平方误差均值。两种结果均保留九位小数。
5. 权重取相对基线改进的正值再归一化。复核不一致、摘要异常或 V02 不可用时整轮冻结。全员持平或表现更差时回退原版广告。应用须先检查 `state`，仅在 `ready` 时使用推荐。

## 现场可复现的故障

| 模式 | 预期结果 |
| --- | --- |
| normal | 根据本批评分加权推荐 |
| omit | M01 漏答一格，保留 8 项证据，权重归零 |
| conflict | V02 模拟复算冲突，整轮 frozen |
| flat | 所有预测等于基线，返回 baseline |
| timeout、offline | M01 超时或退出，其他矿工继续 |
| spoof、session、wrong-batch | 身份、会话或批次不匹配，拒绝该份答卷 |
| invalid、over-budget | 非法概率或模拟成本超限，拒绝该份答卷 |
| tamper、recheck-offline | 摘要被改动或 V02 退出，整轮 frozen |

## 能力边界

该版本运行在一台电脑内，不开启 TCP、HTTP 或公共端口。进程隔离与会话核对只适用于本机受信代码。SHA-256 摘要方便重算和核对内容，无法证明远程节点身份。公开种子可复现，不能用于生产保密评测。全部事件是合成数据。尚未接入跨机器网络、真实支付、Bittensor 钱包或链上提交，输出始终带 `localOnly: true` 与 `chainSubmitted: false`。
