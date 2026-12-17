# Slots 通用数学配置 / Shared Math Configuration

## 数据来源与版本

所有 Slots 子游戏共用 `db_slot_game_config`，按数字 `game_id` 读取 `config_json`。每个游戏有自己的配置记录和 `config_version`。当前 Royal Slots 样本为 [royal_slots_math_v1.json](../../config/royal_slots_math_v1.json)，对应初始化 SQL 为 [royal-slots-config-v1.sql](../../sql/royal-slots-config-v1.sql)。新增子游戏复制 JSON 结构，替换 `gameId`、符号、轴权重、线、投注和赔率，不新增一张专属配置表。

`schemaVersion` 是 JSON 格式版本；`configVersion` 是该游戏的数学版本。两者都是整数。修改任何影响结果或赔付的字段时，`configVersion` 必须递增。回合保存使用的版本和完整结果快照；运行中的回合不能切到新配置。数据库 `enabled=0` 时禁止投注。

## 字段和语义

| 字段 | 约束 |
| --- | --- |
| `columns`, `rows` | 转轴列数与每列可见格数；Royal Slots 为 5×3 |
| `betCoins` | 总投注金币档位，升序去重；每档必须能被线数整除 |
| `symbols[].id` | 正整数且游戏内唯一；客户端按 ID 选择美术，服务端不依赖图名 |
| `symbols[].pays` | 3 至最大列数的整数倍数；按连线长度递增 |
| `reelWeights` | 每列一个符号权重表；权重为非负整数，每列总和大于零 |
| `paylines` | 唯一的行号序列，0 为上、1 为中、2 为下 |
| `maxPayoutCoins` | 单次 Spin 所有线合计的最高赔付金币 |
| `targetRtpBps`, `rtpToleranceBps` | 目标 RTP 与允许偏差，单位基点；9500 即 95% |

首版每列的三个可见格**独立按该列权重抽样**。从左到右同符号连续 3/4/5 个赔付，遇到第一个不同符号即停止。每条线只取最长连续匹配，不同时支付 3、4、5 连；不同中奖线可以叠加。线投注等于总投注除以线数，单线赔付为线投注乘以配置倍数，最后对总赔付应用 `maxPayoutCoins` 上限。没有 Wild、Scatter、Bonus 或玩家级 RTP 补偿。

若未来游戏采用连续轴条带、特殊符号、双向赔付或不同结算规则，必须提升 `schemaVersion`，新增对应的规则解析器和模拟器，不能让旧解析器忽略新字段。

## Royal Slots v1 数值

- 总投注档位：20、40、100、200、500、1000 金币。
- 20 条线；单线投注分别为 1、2、5、10、25、50 金币。
- 符号 ID：1 红 7、2 金 7、3 蓝 7、4 皇冠 7、5 金币 7、6 钻石 7、7 红宝石 7。
- 每列权重依次为 26、21、18、14、10、7、4；五列目前相同，但分别配置，方便后续调整。
- 单次最大赔付：1,500,000 金币。当前最高档的数学最大值也是 1,500,000，因此上限不改变本版理论 RTP。
- 目标 RTP：95%，允许偏差 ±1 个百分点。当前配置理论值约 95.246%。

## 校验与上线顺序

服务端加载配置时必须拒绝：未知 `schemaVersion`、重复符号/线、权重缺项或全零、非法行号、投注不能整除线数、负赔率、赔付溢出、超出上限的数字，以及 JSON `gameId` 与数据库 `game_id` 不一致。不要把权重和 RNG 参数下发客户端；`paytable` 仅返回可展示的投注、符号与赔率。

先运行 `python .ai/tools/slots-math/check_config.py .ai/config/royal_slots_math_v1.json --spins 1000000`。报告见 [royal-slots-math-v1.json](../../reports/royal-slots-math-v1.json)。离线模拟只验证配置和规则，不代表服务端 Spin 已实现或 Java 编译通过。初始化 SQL 将 `enabled` 设为 0；待服务端实现、资产幂等结算及人工联调通过后再启用。
