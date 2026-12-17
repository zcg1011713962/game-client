# 充值弹窗技术设计 / Deposit Technical Design

版本：V0.1 · 2026-12-09  
阶段：高保真视觉稿后、资源制作前  
依据：[PRD](slots-deposit-withdraw-prd.md) · [高保真稿](../../prototypes/slots-deposit-high-fi.png) · [UI 资源规范](../../context/ui-asset-standard.md)

## 1. 已有能力与边界

- Cocos Creator **2.4.11**，项目设计分辨率来自 `settings/project.json`：**1080×1920**。
- 旧合并页 `RechargePopup` 已删除；充值使用 `DepositPopup`，提现另做独立弹窗。
- 当前接口：`POST /api/payment/config`、`/create`、`/status`、`/history`；`PaymentApi.ts` 已封装。
- 服务端订单返回 `amount`、`payAmount`、`coins`、`address`、`qrRows`、`status`、`expiresAt` 等。二维码必须使用订单返回的 `qrRows`，占位图不能充当收款码。
- 提现逻辑不进入本次充值实现。当前合并页在新弹窗通过验收前仍用于现有入口。

## 2. 新 Prefab 结构

```text
DepositPopup (1080×1920)
├── Mask (1080×1920; BlockInputEvents)
└── Panel (1080×1920; center, scale=1)
    ├── Background
    ├── Header
    │   ├── Decoration
    │   ├── WalletIcon
    │   ├── TitleLabel
    │   └── CloseButton
    ├── RateSummary
    │   ├── Background
    │   ├── CoinIcon
    │   ├── RateLabel
    │   ├── NetworkBadge
    │   └── NetworkLabel
    ├── AmountSection
    │   ├── HeadingLabel
    │   └── AmountGrid
    │       ├── Amount10
    │       ├── Amount20
    │       ├── Amount50
    │       ├── Amount100
    │       ├── Amount500
    │       └── AmountCustom (EditBox)
    ├── CreateOrderButton
    │   ├── Background
    │   └── Label
    ├── OrderSummary
    │   ├── Background
    │   ├── PayAmountLabel
    │   ├── CopyAmountButton
    │   ├── CountdownLabel
    │   └── StatusLabel
    ├── PaymentSection
    │   ├── QRFrame
    │   │   ├── WaitingImage
    │   │   └── QRRenderer
    │   └── AddressCard
    │       ├── Background
    │       ├── TitleLabel
    │       ├── AddressLabel
    │       └── CopyAddressButton/Label
    ├── Notice
    │   ├── Background
    │   ├── Icon
    │   └── BodyLabel
    ├── HistoryButton/Label
    └── StatusMessage (error / loading text)
```

记录视图继续复用 `RechargeHistoryItem.prefab` 的数据字段，但应独立制作与新风格匹配的 `DepositHistoryPopup` 或作为 `DepositPopup/HistoryView` 的序列化节点。不得在运行时绘制记录底板和创建临时 Label。

## 3. 设计坐标草案

节点坐标采用 Panel 中心为 `(0,0)`、锚点 `0.5,0.5`、Scale 1。高保真母版为 916×1717，以下为 **1080×1920 的逻辑尺寸草案**，需在 Cocos 内对齐实际资源后复核。

| 节点 | 中心 (x,y) | 节点宽×高 | 说明 |
|---|---:|---:|---|
| Header | (0,810) | 960×225 | TitleLabel 独立，关闭按钮右上角 |
| RateSummary | (0,645) | 940×115 | 比例左，网络右 |
| AmountSection | (0,325) | 945×445 | 标题+三列两行，卡片约 290×140 |
| CreateOrderButton | (0,20) | 920×110 | 金色主按钮 |
| OrderSummary | (0,-120) | 940×135 | 金额、倒计时、状态三段 |
| PaymentSection | (0,-375) | 940×330 | QR 340×330，地址卡约 565×330 |
| Notice | (0,-625) | 940×120 | 2 行说明 |
| HistoryButton | (0,-790) | 920×100 | 紫色次按钮 |

坐标是布局起点，不得以改变节点 Scale 掩盖资源尺寸问题。异形金边和固定装饰需要独立图层，SIMPLE 图保持原始宽高比。

## 4. 资源拆分与风险

| 资源组 | 建议输出 | 处理 |
|---|---|---|
| 弹窗底板与金边 | 无字底板、固定边角/宝石 | 底板可研究九宫格；皇冠/宝石不可拉伸 |
| 标题丝带 | 无字丝带、独立钱包金币图标 | 标题使用 Label |
| 比例条、网络徽章 | 无字底板、USDT/金币图标 | 比例和网络使用 Label |
| 金额卡片 | 普通、选中两态无字底板 | 六个节点复用；数字与估算使用 Label |
| 主/次按钮 | 无字金色、紫色底板 | 标签使用 Label，验证中英文宽度 |
| 订单条/地址卡/提示条 | 无字底板、可选独立图标 | 动态金额、时间、地址使用 Label |
| QR 外框与默认图 | 无字外框、现有 `recharge_wait.png` 可评估复用 | 正式二维码由服务端 `qrRows` 生成 |

**高保真 PNG 是扁平视觉稿**，几乎所有底板都被文字、图标、光效覆盖，无法从中无损提取干净的独立资源。不可直接矩形裁剪并宣称透明切图。应以其作为视觉参考分别设计无字资源，记录为“新资源”，再用 `ui-visual-validation` 做重组验收。原图保留在 `.ai/prototypes/`，正式资源放 `assets/recharge/bundle/recharge/deposit/`。

## 5. 客户端数据与状态

```text
CONFIG_LOADING → READY → ORDER_CREATING → PENDING
                                 ├→ CREDITING → PAID
                                 └→ EXPIRED → READY（允许新订单）
任意请求错误 → ERROR（保留已选金额/订单，允许重试）
```

- `config.enabled=false`：禁用创建按钮，显示本地化不可用说明。
- `minAmount/maxAmount/coinsPerUsdt` 均取服务端配置；前端预设金额超过范围时置灰。
- 下单只传用户所选基础金额；展示转账金额用 `payAmount`，不得用 `amount` 代替。
- 订单有效倒计时用 `expiresAt-Date.now()` 计算，切后台再回来时重新计算，不依赖本地每秒递减。
- 待支付与到账确认中继续查询服务端状态；只有 `PAID` 更新金币。已有 `PaymentApi.requestId` 幂等键逻辑保留。
- 复制金额与地址分别使用订单原始字符串；长地址显示可换行/省略，但复制完整值。
- `qrRows` 长度与内容先校验，黑白二维码必须有白底和静区；等待图与真实码不能同时显示。
- 充值记录保留服务端分页及订单详情，状态文案做本地化。

## 6. 多语言

新增 `deposit.*` 文案键，至少 `zh-CN`、`en-US`；按钮、标题、网络提示、状态和错误都使用 `I18n.t`。切换语言时刷新可见 Label，不重新创建订单。金额单位和网络编码保持原值。订单精确金额用服务端字符串，不经过浮点四舍五入。

## 7. 接口映射

| 动作 | 接口 | 数据使用 |
|---|---|---|
| 打开页面 | `/api/payment/config` | 是否开放、网络、汇率、金额范围 |
| 恢复待处理订单 | `/api/payment/history` | 最近订单列表；待处理订单再次查询状态 |
| 创建 | `/api/payment/create` | 金额+幂等请求号，返回订单与 QR |
| 轮询/记录详情 | `/api/payment/status` | 更新状态、精确金额与金币余额 |
| 历史列表 | `/api/payment/history` | 分页展示 |

本次前端改造不要求新增服务端接口。提现需要单独接口设计。

## 8. 验证门禁

1. Prefab 所有资源 UUID 可解析，节点路径与脚本一致；不直接把视觉稿当背景。
2. 1080×1920 中文/英文预览，不溢出，二维码可扫描且地址完整可复制。
3. 待支付、确认中、已到账、已过期、错误、空记录逐状态截图对比。
4. 关闭/重开、切后台、切语言、断网恢复不创建重复订单；金币只在服务端确认后更新。
5. 图层/资源按项目 `ui-asset-standard` 验证，并以当前 `DepositPopup` 的编辑器和运行时效果验收。
