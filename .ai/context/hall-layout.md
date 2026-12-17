# Hall Layout Context / 大厅布局上下文

## Purpose / 目的

本文档记录 Slots 大厅当前已经确认的布局。后续 AI 修改大厅 UI 时，必须以此布局为基准，不得擅自改变主要区域的位置关系。

## Main Layout / 主布局

```text
HallMain
├── TopBar
├── TaskArea
│   ├── ToggleButton
│   │   ├── Background
│   │   └── ArrowIcon
│   └── ExpandPanel
│       ├── PanelBackground
│       └── ActivityList
│           ├── ActivityItem
│           ├── SignInItem
│           ├── RegisterGiftItem
│           ├── FirstRechargeItem
│           └── VIPItem
├── BannerArea
│   └── HallBanner
├── GameTabBar
│   ├── FeaturedButton
│   ├── JackpotButton
│   ├── AllButton
│   └── ViewAllButton
├── GameList
│   └── ScrollView
│       └── Content
│           └── HallGameCard
└── BottomBar
    ├── DepositButton
    ├── QuickPlayButton
    └── WithdrawButton
```

## Confirmed Visual Position / 已确认视觉位置

- `TopBar`: 顶部用户信息、金币余额、消息入口。
- `TaskArea`: 左侧垂直活动入口区域。
- `ExpandPanel`: 展开后显示活动列表，默认可收起。
- `SignInItem`: `ActivityList` 第二项，对应大厅左侧的 `sign in` 图标，是七天签到入口。
- `BannerArea`: 页面中上部主 Banner 区域。
- `GameTabBar`: Banner 下方的 Featured、Jackpot、All、View All 分类按钮。
- `GameList`: 分类按钮下方的 Slots 游戏卡片列表，当前为三列布局。
- `BottomBar`: 页面底部固定操作区，包含 Deposit、Quick Play、Withdraw。

## Sign-In Entry / 签到入口

签到入口的完整节点路径：

```text
HallMain/TaskArea/ExpandPanel/ActivityList/SignInItem
```

签到弹窗由 `SignInItem` 点击打开。不要把签到入口放到顶部任务按钮、Banner 或底部导航区域。

## Layout Constraints / 布局约束

- 不改变 `HallMain` 一级区域的顺序，除非需求明确要求。
- 不把 `SignInItem` 移到其他区域。
- 不删除 `GameTabBar` 或 `GameList` 的现有布局结构。
- `GameList` 默认保持三列 Slots 卡片布局。
- `BottomBar` 保持底部固定位置。
- 多语言只调整 Label，不改变主要区域层级和整体布局。
- 新增弹窗应覆盖在大厅之上，不应破坏大厅底层布局。

## Reference / 参考原型

- 七天签到低保真原型：`.ai/prototypes/slots-seven-day-signin-low-fi.png`
- 当前大厅截图由产品负责人确认，作为布局参考，不作为单张背景图使用。
