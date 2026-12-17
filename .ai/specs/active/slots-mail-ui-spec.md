# Slots Mail UI/UX Technical Spec / 邮件 UI 技术设计

参考稿：`.ai/prototypes/slots-mail-high-fi.png`  
设计分辨率：沿用项目当前 Cocos 配置，默认以 1080×1920 验收  
状态：高保真已确认，待资源拆分和 Prefab 制作

## 1. Prefab 结构

```text
MailPopup
├── Mask
└── Panel
    ├── Background
    ├── Header
    │   ├── CrownDecoration
    │   ├── RibbonDecoration
    │   ├── TitleIcon
    │   ├── TitleLabel
    │   └── CloseButton
    ├── CategoryTabs
    │   ├── InboxTab
    │   │   ├── Background
    │   │   ├── Icon
    │   │   ├── Label
    │   │   └── CountLabel
    │   └── SystemTab
    │       ├── Background
    │       ├── Icon
    │       └── Label
    ├── Body
    │   ├── MailList
    │   │   └── ScrollView
    │   │       └── Content
    │   │           └── MailItem
    │   │               ├── Background
    │   │               ├── MailIcon
    │   │               ├── TitleLabel
    │   │               ├── TimeLabel
    │   │               ├── UnreadRedDot
    │   │               └── RewardIcon
    │   └── MailDetail
    │       ├── Background
    │       ├── DetailTitleDecoration
    │       ├── DetailTitleLabel
    │       ├── DetailTimeLabel
    │       ├── ContentScrollView
    │       │   └── ContentLabel
    │       ├── RewardArea
    │       │   └── CoinRewardItem
    │       │       ├── Background
    │       │       ├── CoinIcon
    │       │       ├── AmountLabel
    │       │       └── AssetLabel
    │       ├── ClaimButton
    │       └── ClaimedLabel
    ├── EmptyState
    ├── Loading
    ├── ErrorState
    │   ├── MessageLabel
    │   └── RetryButton
    └── Footer
        ├── DeleteReadButton
        ├── DeleteAllButton
        └── ClaimAllButton
```

本期只有金币附件，`RewardArea` 使用单个 `CoinRewardItem`，不创建 Diamonds 节点或资源。

## 2. 资源拆分清单

### 必须拆分

- 弹窗底板：`panel_mail_background`，适合 SLICED 或分段边框。
- 标题丝带和皇冠：独立 SIMPLE 图层。
- Mail 标题图标：独立 SIMPLE 图标；标题文字使用 Label。
- CloseButton：复用公共红金关闭按钮。
- Inbox/System Tab：选中和未选中状态底板、图标、Label 分离。
- MailItem：普通背景、选中背景、邮件图标、红点、礼包图标。
- MailDetail 标题装饰：独立底板和 Label。
- CoinRewardItem：底板、金币图标、数量 Label、Coins Label。
- Claim/Delete 按钮：复用公共金色/紫色按钮规范。
- 底部金币和宝石装饰：独立装饰层，不能覆盖操作区。

### 不得烘焙进图片

- 邮件标题、正文、时间。
- Inbox 数量。
- Claim、Delete Read、Delete All、Claim All。
- 奖励数量。
- Claimed、No Mail、Loading、Network Error。

## 3. 节点约束

- 根节点和 Panel 使用 0.5、0.5 锚点，Scale 保持 1。
- 主面板按设计分辨率设置 Width/Height，禁止通过 Scale 补偿错误尺寸。
- MailList 与 ContentDetail 必须独立滚动。
- 长标题使用 `SHRINK`，正文使用 `WRAP`，不能溢出详情边界。
- Inbox/System 和底部按钮保持固定位置，多语言只改变 Label。
- RewardArea 只有金币时水平居中；隐藏奖励时整个区域和 Claim 按钮隐藏。
- EmptyState、Loading、ErrorState 默认隐藏，由状态控制。

## 4. 状态绑定

| 状态 | 主要节点变化 |
|---|---|
| 未读 | `UnreadRedDot.active = true` |
| 已读 | `UnreadRedDot.active = false` |
| 未领取奖励 | `RewardIcon.active = true`，Claim 可用 |
| 已领取 | `RewardIcon.active = false`，Claim 隐藏，Claimed 显示 |
| System | RewardArea、Claim、ClaimAll 隐藏 |
| 空列表 | EmptyState 显示，详情和批量操作置灰 |
| 加载 | Loading 显示，交互锁定 |
| 网络错误 | ErrorState 显示，Retry 可用 |
| 删除确认 | 公共确认弹窗覆盖 MailPopup |

## 5. 交付门禁

资源必须先通过 `ui-asset-optimization` 与项目 UI 资源标准，再交给 `cocos-prefab-generator`。Prefab 完成后运行 Prefab、编码和资源引用校验，并由开发者在 Cocos 中刷新缓存和实际预览。
