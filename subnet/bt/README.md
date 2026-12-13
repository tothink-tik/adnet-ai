# AdNet AI 的 Bittensor 测试网适配器

tothink-tik 和 JamieX35

这套代码面向 **Bittensor SDK 10.5.0 的 test 网络**。代码编写时核对了该版本的接口源码。当前交付环境缺少适用的原生依赖，尚未实连测试网，未登记节点，未提交权重。离线分数、模拟传输测试和真实链上回执是三类不同证据。

## 离线入口

从仓库根目录运行。建议 Python 3.11 或 3.12。下列命令仅用标准库，不导入 SDK、不访问钱包、不开端口。

```sh
python -B subnet/bt/adapter.py
python -B subnet/bt/adapter.py offline --scene 1
python -B subnet/bt/test_adapter.py
```

默认批次 B731-A1B2C1，场景为 jog、tempo、rain。对应公园慢跑、节奏训练、雨后街道。三款素材分别突出缓震、透气、抓地。默认输出 `localOnly: true`、`chainSubmitted: false`。离线脚本复现 [浏览器评分引擎](../../src/subnet.js) 的线性同余序列、概率平滑、逐条误差和分组复核。[本地五进程版](../local/) 另有独立进程与故障注入。

## 已注册测试网节点的准备工作

- 选用能安装 SDK 及其原生依赖的独立 Linux 环境。在该环境运行 `python -m pip install -r subnet/bt/requirements.txt`。适配器仅接受 10.5.0。
- 需要已有测试子网、非零 netuid、三个矿工和一个验证者。所有节点的测试热钥需已在同一子网注册。该程序不创建钱包、不买入或转账、不创建子网，也不替用户进行付费注册。
- 每台节点在自己的终端设置 `ADNET_TEST_WALLET`、`ADNET_TEST_HOTKEY`，内容是本机测试钱包名称和热钥名称。请勿填写助记词或私钥。命令中的 NETUID、VALIDATOR、M1、M2、M3、PUBLIC_IPV4 均为本地变量。填入真实的测试子网编号、对应四个测试热钥的公开 SS58 地址和本矿工的可达公网 IPv4。敏感配置不放进仓库。
- SDK 在联网后可能发现本机出口地址，并产生底层连接日志。对外展示时只使用适配器的 JSON 报告。该报告不包含钱包名、地址、IP、请求凭证、签名、文件路径或用户记录。

## 矿工

以下是已准备好测试节点后的 Bash 模板。每台矿工使用自己的钱包、对外地址、端口和席位 M01、M02 或 M03。相同公网地址下的矿工需要不同端口。示例只启动 M01 监听。

```sh
python -B subnet/bt/adapter.py miner --connect-test --listen-test \
  --netuid "$NETUID" --seat M01 --external-ip "$PUBLIC_IPV4" \
  --port 8091 --validator "$VALIDATOR"
```

`--listen-test` 明确允许 SDK 在所有 IPv4 接口监听。应限制入站来源。默认不登记端点。如需在 test 子网登记或更新本机 Axon 地址，单独在以上命令追加 **`--advertise-test`**。该选项会发起测试网交易，登记的矿工地址和端口会公开。使用 SDK 的 `Subtensor.serve_axon` 检查返回结果。端点登记与热钥入网注册是不同操作。程序定时复查双方成员身份，按 Ctrl+C 停止本地服务。

## 验证者

三个矿工的公开热钥按 M01、M02、M03 顺序填写。以下命令通过测试网读取 metagraph，向配置的三个 Axon 发签名请求，只生成评分报告。

```sh
python -B subnet/bt/adapter.py validator --connect-test \
  --netuid "$NETUID" --miners "$M1" "$M2" "$M3" \
  --scene 0 --seed 731 --rounds 1 --interval 60
```

- `--connect-test` 显式授权连接 test 网络及使用选定的测试热钥。此时 dry-run 仍会联网和签名，但默认不提交交易。每轮刷新 metagraph，按热钥解析真实 UID 和端点，UID 不必连续。每轮运行一批，种子递增，`--rounds` 可选 1 至 100，间隔至少 10 秒。复核分歧会停止后续轮次。
- 只有网络、子网、成员、许可、端点和分数都经过核对，且节点运营者确需提交时，才在验证命令后追加 **`--submit-test`**。此选项让每一轮合格结果尝试一次测试网权重交易。建议先单轮。程序固定 network=test，核对 SDK 测试网 WSS 地址，拒绝自定义链地址和主网。提交前重新核对热钥映射、验证许可、最少权重数量及最大比例。没有正贡献的矿工不会被补权。若不满足要求则暂缓。
- `submission` 记录 dry-run、暂缓原因或 SDK 受理状态。只有 SDK 返回成功才将 `chainSubmitted` 设为 true。启用提交揭示机制时，提交成功与最终揭示、生效仍需分别核对链上状态。本程序不宣称已取得 Yuma 共识。

## 怎样验证

矿工收到的 AdNetPrediction 包含固定格式任务、子网编号、场景、独立随机挑战和批次。Axon 保留 SDK 默认验签，额外限制允许发题的验证者。矿工以热钥签署域分隔的完整任务和九项预测，验证者按 metagraph 的预期热钥验证回复，拒绝换批、换人、过时、缺项或非法概率。

验证者并发发题，单个矿工限时一秒。0.005 元成本使用预设模拟计量，真实推理账单尚未接入。训练集 18,000 条。答卷封存后，用独立序列生成 9,000 条留出记录，按逐条回放及分组统计分别计算 Brier 误差。两种算法目前在验证者的同一进程运行。相对基线的正改进归一化为模型权重。冲突时冻结，全部持平或落后时保留原版，不向链提交。

原型使用公开种子的合成事件。正式评估需要保密的未来时间窗、独立运营的验证者及受权的数据核验环境。矿工与权重交易均不接收个人订单、付费画像或广告商的现金结算数据。
