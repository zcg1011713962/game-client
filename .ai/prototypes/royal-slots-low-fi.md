# Royal Slots 低保真原型说明 / Low-fi Prototype

原型图：[royal-slots-low-fi.svg](royal-slots-low-fi.svg)。布局基于现有 1080×1920 设计分辨率；灰阶仅表达信息层级，不代表最终美术。原型评审已确认普通 Spin、777 图案、独立 Scene。大厅卡片另需下载状态。

## 节点草案 / Node Hierarchy

```text
RoyalSlotsScene
├── Background
├── TopBar
│   ├── BackButton
│   ├── BalanceArea
│   └── SettingsButton
├── BrandArea
│   ├── Logo
│   └── JackpotPlaceholder（首版隐藏）
├── ReelsArea
│   ├── ReelFrame
│   ├── Reel1..Reel5
│   └── WinLineLayer
├── ResultArea
│   ├── ResultLabel
│   └── WinAmountLabel
├── BetArea
│   ├── MinusButton
│   ├── BetLabel
│   ├── BetAmountLabel
│   └── PlusButton
├── SpinButton
├── SecondaryActions
│   ├── PaytableButton
│   └── HistoryButton
└── OverlayLayer
    ├── HelpPopup
    ├── HistoryPopup
    ├── ExitConfirmPopup
    └── ErrorPopup
```

大厅 `HallGameCard` 增加 `DownloadOverlay`：下载按钮、进度条、失败重试和更新提示。资源包未就绪时点击卡片先下载，完成后进入 Scene。

## 交互与状态 / Interaction and States

点击卡片进入 Loading → Ready。选择投注只在 Ready 可用。点击 Spin 后进入 Spinning，先等待服务端结果再播放停轴；播放结束展示 Win/No Win。网络中断时展示恢复状态并查询该回合。余额不足时展示充值入口。返回时弹二次确认；正在结算的回合不被丢弃。

图中的 Jackpot 区仅作为布局占位；首版隐藏。Auto Spin、Turbo、Free Spins 不出现在首版界面。图案均替换为 777 主题，原型里的 A/K/Q 不作为最终符号。

## 中英文排版检查 / Localization Layout Check

- `Total Bet / 总投注`、`Spin / 开始` 使用独立 Label，不嵌入美术图。
- 金币数字与单位拆开，千分位数字不挤压按钮。
- `Paytable / 玩法说明` 与 `History / 记录` 按英文长度设计按钮宽度。
- 窄屏优先保留 Spin 和投注区域；装饰不能遮挡交互目标。

## 评审记录 / Review Notes

- [x] 玩法规则确认（5×3、20 固定线、普通 Spin，赔率数值待定）
- [x] 页面布局确认（独立 Scene；卡片增加下载入口）
- [ ] 中英文文案与空间确认
- [ ] 全部状态确认
- [x] 特殊玩法范围确认（首版不做）
- [ ] 资源拆分清单确认（进入高保真设计后完成）
