# 提现高保真 UI 评审

视觉稿：[slots-withdraw-high-fi.png](slots-withdraw-high-fi.png)  
依据：[充值与提现 PRD](../specs/active/slots-deposit-withdraw-prd.md)、[提现低保真原型](slots-withdraw-low-fi.svg)、[大厅视觉规范](../context/hall-style.md)

## 视觉与布局

- 与充值弹窗共用深酒红底板、金色边框、皇冠红丝带标题和紫色次按钮的视觉语言。
- 表单顺序：可提现余额 → 提现金币数量 → TRC20 地址 → 汇率/费用/预计到账 → 风险提示 → 提交 → 提现记录。
- 地址输入框应显示用户输入的完整地址；效果图中的省略地址仅为排版示意。
- `50,000 Coins`、`100 Coins = 1 USDT`、`1.00 USDT` 及 `99.00 USDT` 全部是示意数值，不得作为业务配置。
- 设计稿为 916×1717 像素。Cocos 使用现有 1080×1920 设计基准；制作 Prefab 前须重新量取节点尺寸，禁止非等比拉伸整图。

## 独立图层建议

| 区域 | 节点 | 说明 |
|---|---|---|
| Header | Ribbon、TitleLabel、WalletIcon、CloseButton | 标题使用 Label |
| NetworkSummary | Background、CoinIcon、NetworkBadge、RateLabel | 网络和汇率由配置提供 |
| BalanceCard | Background、CoinIcon、BalanceLabel | 余额由服务端提供 |
| AmountInput | Background、EditBox、MaxButton | 输入金币数量 |
| AddressInput | Background、EditBox、PasteButton | TRC20 地址 |
| EstimateCard | Background、RateRow、FeeRow、ArrivalRow | 金额由服务端规则计算并确认 |
| Notice | WarningIcon、NoticeLabel | 可本地化文字 |
| SubmitButton | Background、Label | 金色主按钮 |
| HistoryButton | Background、Icon、Label | 紫色次按钮 |

所有可翻译文字和动态金额均由 Cocos Label/EditBox 承担，不从高保真图裁取带字素材。

## 后续必须补齐的界面状态

余额不足、金额或地址错误、规则加载失败、确认摘要、提交中、处理中、成功、失败/驳回，以及提现记录空状态。当前服务端没有提现接口，因此本图只用于 UI 评审，不代表提现功能已可用。
