# Slots 提现技术设计 / Withdrawal Technical Design

版本：V0.1 · 2026-12-14  
阶段：高保真图完成后的技术设计；业务规则与资金出款尚未确认  
依据：[PRD](slots-deposit-withdraw-prd.md)、[高保真图](../../prototypes/slots-withdraw-high-fi.png)、[大厅风格](../../context/hall-style.md)、[资源规范](../../context/ui-asset-standard.md)

## 1. 当前项目事实

- Cocos Creator 2.4.11，`settings/project.json` 设计分辨率为 1080×1920。
- `HallBottomBar/WithdrawButton` 当前显示“敬请期待”；旧 `RechargePopup` 已删除，独立提现 Prefab 尚未完成。
- 充值由 `DepositPopup`、`PaymentApi` 与 hall 模块 `/api/payment/*` 负责；提现不能复用充值订单。
- `DbUser.gold` 是当前大厅金币余额字段。`db_user_asset` 存储其他资产，不能假定它也是金币余额。
- `HallUserServiceImpl.changeGold` 当前是读取余额后覆盖写入；提现扣减前必须实现数据库原子条件扣减，不能直接调用该方法承受并发提交。

## 2. 页面与节点

`WithdrawPopup` 放在 `assets/recharge/bundle/prefabs/`；资源放在 `assets/recharge/bundle/recharge/withdraw/`。高保真图中的数字和地址仅供视觉示意。所有动态与可翻译文字使用 Label/EditBox，PNG 只含无字美术。

```text
WithdrawPopup (1080×1920)
├── Mask (BlockInputEvents)
└── Panel
    ├── Background
    ├── Header
    │   ├── Decoration
    │   ├── WalletIcon
    │   ├── TitleLabel
    │   └── CloseButton
    ├── NetworkSummary
    │   ├── Background
    │   ├── CoinIcon
    │   ├── SummaryLabel
    │   └── NetworkBadge/NetworkLabel
    ├── BalanceCard
    │   ├── Background
    │   ├── CoinIcon
    │   ├── CaptionLabel
    │   └── BalanceLabel
    ├── AmountSection
    │   ├── HeadingLabel
    │   └── AmountField
    │       ├── Background
    │       ├── AmountEditBox
    │       └── MaxButton/Label
    ├── AddressSection
    │   ├── HeadingLabel
    │   └── AddressField
    │       ├── Background
    │       ├── AddressEditBox
    │       └── PasteButton/Icon
    ├── EstimateCard
    │   ├── Background
    │   ├── RateRow/ValueLabel
    │   ├── FeeRow/ValueLabel
    │   └── ArrivalRow/ValueLabel
    ├── Notice/WarningIcon/BodyLabel
    ├── SubmitButton/Background/Label
    ├── HistoryButton/Background/Icon/Label
    ├── StatusMessage
    └── ConfirmationView (默认隐藏，地址/网络/扣币/手续费/预计到账/取消/确认)
```

| 节点 | 中心 (x,y) | 逻辑宽×高 | 说明 |
|---|---:|---:|---|
| Header | (0,810) | 960×215 | 标题与关闭按钮独立 |
| NetworkSummary | (0,645) | 940×100 | 网络固定显示 TRC20 |
| BalanceCard | (0,465) | 940×180 | 余额突出，展示服务端值 |
| AmountSection | (0,255) | 940×175 | 输入框与 MAX |
| AddressSection | (0,35) | 940×175 | 地址可完整编辑、粘贴 |
| EstimateCard | (0,-255) | 940×245 | 汇率、费用、预计到账 |
| Notice | (0,-495) | 940×105 | 最多两行 |
| SubmitButton | (0,-665) | 900×105 | 金色主按钮 |
| HistoryButton | (0,-805) | 900×90 | 紫色次按钮 |

坐标是 1080×1920 的起点；按实际无字资源可见边界和 Cocos 渲染图复核。节点 Scale 默认 1，精细图标只允许等比缩放。

## 3. 服务端业务契约

统一以服务端配置和报价为准；客户端仅做输入辅助。建议 hall 模块新增 `/api/withdrawal`：

| 接口 | 请求 | 响应重点 |
|---|---|---|
| `POST /config` | 无 | enabled、network、min/maxCoins、coinsPerUsdt、feeRule、余额、规则版本 |
| `POST /quote` | coins、address | 换算总额、手续费 USDT、预计到账 USDT、地址、网络 |
| `POST /create` | requestId、coins、address | 申请 ID、待审核状态、完整快照；同 requestId 幂等，服务端重新计算 |
| `POST /history` | page、size | 分页记录；只返回当前登录用户数据 |

`quote` 不转出资金。当前版本的 `create` 重新计算金额、校验地址和余额，并在同一事务内写入待审核订单、从 `db_user.gold` 原子扣除申请金币；这笔金币以订单记录作为冻结依据。不调用 OKX 出款。客户端显示的换算金额不可用于决定实际出款。金额统一使用 `BigDecimal`，USDT 保留六位并向下取整。完整 TRC20 地址提交，列表可只显示前后若干位。当前实现没有报价令牌，提交前重新计算后的数值可能与之前展示的报价不同，客户端应显示提交响应的最终申请快照。

### 状态编码

新增数值枚举 `WithdrawalStatus`，不把英文字符串作为数据库状态：`1=PENDING_REVIEW`、`2=APPROVED`、`3=REJECTED`、`4=COMPLETED`、`5=FAILED`。本阶段只创建状态 `1`；后台审核流程负责其他状态。API 返回状态码，文案由客户端本地化。

### 一张订单表

新增 `db_hall_withdrawal_order`。字段为自增 `id`、`user_id`、`request_id`、`coins`、`coins_per_usdt`、`gross_usdt`、`fee_usdt`、`net_usdt`、`to_address`、`status`、`review_remark`、`created_at`、`updated_at`。不另建地址表或规则表；提现规则存现有 `db_config` JSON。`network` 当前固定为 USDT-TRC20，后续增加网络时再加快照字段。唯一索引 `(user_id,request_id)`；查询索引 `(user_id,created_at)` 与 `(status,created_at)`。建表 SQL 见 `.ai/sql/db_hall_withdrawal_order.sql`。

### 资金与并发

创建申请时先利用订单唯一键占位，再通过 Mapper 的条件更新原子扣减 `db_user.gold`：`gold >= coins` 才能扣款。两步在同一事务内，任一步失败都回滚。相同 `requestId` 重试只返回已有订单，不再次扣币。数据库提交后刷新用户 Redis 缓存。后台审核、失败返还和出款由后台独立处理；返还必须按订单状态幂等执行，避免重复返还。大厅服务不新增自动返还逻辑。

## 4. 当前未定的产品规则

以下四项会决定能否实现真实提现，必须在服务端出款开发前确定并写入规则配置：

1. 哪些金币可提现：充值金币、奖励金币是否区分；当前 `db_user.gold` 没有来源余额分层。
2. 兑换比例、最低/最高额、手续费和舍入规则，以及费用由谁承担。
3. 审核与身份验证要求、每日额度及次数。
4. 出款渠道及其权限、失败后退款条件。OKX API 的链上提现接口和历史查询能力存在，但具体可用性取决于账户地区、权限和接收方要求；技术实现不能仅凭现有只读充值密钥推断可出款。

在规则确认前，客户端可以制作可预览的完整视觉与只读报价状态，提交按钮保持禁用并显示“即将开放”，不得展示虚假成功。

## 5. 多语言与状态验收

- `withdraw.*` 文案覆盖中文和英文；网络编码、地址、交易 ID 保持原样。
- 验证初始、加载、余额不足、地址错误、报价过期、确认、提交中、审核中、出款中、成功、失败/驳回、记录为空与网络错误。
- 断网或切后台后重新拉取服务端状态；重复点击和相同 requestId 不能重复扣币。
- 记录与详情显示服务端快照，不以当前汇率重算旧订单。
- 资源按 `ui-asset-standard` 制作并在 Cocos 2.4.11 编辑器和运行时分别预览；不能把扁平高保真图直接当成 Prefab 底图。
