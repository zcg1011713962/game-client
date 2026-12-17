# 充值与提现低保真原型 / Deposit & Withdrawal Wireframes

评审文件：[充值布局](slots-deposit-low-fi.svg) · [提现布局](slots-withdraw-low-fi.svg)  
设计基准：每张 1080×1920。线框仅确认层级、尺寸关系与操作，不代表最终 Slots 美术。

## 入口和页面

- `HallMain/BottomBar/DepositButton` → 独立 `DepositPopup`。
- `HallMain/BottomBar/WithdrawButton` → 独立 `WithdrawPopup`。
- 金币旁 `+`（如保留）→ `DepositPopup`。
- 两个弹窗均不包含互相切换的充值/提现 Tab；退出回大厅。

## 交互流程

```text
充值入口 → 选择金额 → 创建订单 → 展示精确金额、二维码、地址
                                  ├→ 待支付/确认中 → 已到账 → 更新金币
                                  └→ 订单过期 → 重新创建
                    └→ 充值记录 → 详情/返回

提现入口 → 输入金币数量和收款地址 → 查看费用与预计到账
         → 二次确认 → 提交申请 → 处理中 → 成功/失败或驳回
         └→ 提现记录 → 详情/返回
```

## 原型节点映射

```text
DepositPopup
├── Mask
└── Panel
    ├── Header/TitleLabel, CloseButton
    ├── RateSummary/RateLabel, NetworkLabel
    ├── AmountSection/AmountGrid, CustomAmountInput
    ├── CreateOrderButton
    ├── OrderSection/PayAmountLabel, CopyAmountButton, CountdownLabel, StatusLabel
    ├── PaymentSection/QrCode, AddressLabel, CopyAddressButton
    ├── Notice/NoticeLabel
    └── HistoryButton

WithdrawPopup
├── Mask
└── Panel
    ├── Header/TitleLabel, CloseButton
    ├── BalanceSection/AvailableLabel, NetworkLabel
    ├── AmountSection/AmountInput, AllButton
    ├── AddressSection/AddressInput
    ├── EstimateSection/RateLabel, FeeLabel, ReceiveAmountLabel
    ├── Notice/NoticeLabel
    ├── SubmitButton
    ├── HistoryButton
    └── UnavailableState/MessageLabel
```

记录页与二次确认可做各自弹窗内的独立视图；技术设计阶段再决定是否拆为子 Prefab。

## 状态评审

| 充值 | 提现 |
|---|---|
| 配置加载/失败 | 规则加载/未开通 |
| 金额未选择/无效 | 金额或地址无效、余额不足 |
| 创建订单中 | 二次确认、提交中 |
| 待支付、确认中 | 处理中 |
| 已到账、订单过期 | 成功、失败/驳回 |
| 记录为空/加载失败 | 记录为空/加载失败 |

状态通过文字、按钮可用性和对应区域变化表达；不依靠颜色作为唯一信息。

## 中英布局检查

- 标题和主按钮预留英文宽度；`Create Deposit Order`、`Submit Withdrawal Request` 等长文案允许 SHRINK。
- 地址使用可复制的独立容器，长地址换行或省略显示，复制内容保持完整。
- 金额与 `USDT`、金币单位独立布局；精确付款金额比兑换估算更突出。
- 所有文字均为 Label；标题底板、按钮底板和装饰图不包含固定文案。

## 评审重点

1. 充值的“创建订单”是否放在金额选择后、二维码前。
2. 提现是否确定为“金币 → USDT-TRC20”，以及可提现余额口径。
3. 提现的汇率、费用、审核和失败退回规则。
4. 未开通提现时，底部入口保留并提示，还是隐藏。

确认原型后，下一步才是高保真视觉稿和完整状态图；之后再设计接口与 Prefab。
