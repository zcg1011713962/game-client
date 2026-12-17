# Royal Slots 高保真 UI 评审稿 / High-fi Review

主画面：[royal-slots-high-fi.png](royal-slots-high-fi.png)。画面沿用大厅的深酒红、红丝绒、金属金边和 777 皇冠主题。此图为视觉概念稿，生成图实际尺寸为 916×1717；Cocos 节点仍按项目 1080×1920 设计分辨率布局，不得将整图直接作为 Scene 背景。

## 1. 主画面分层

| 区域 | 独立图层/节点 | 实现要求 |
| --- | --- | --- |
| 舞台 | Background、CurtainLeft/Right、LightEffect | 固定装饰，适配安全区 |
| 顶栏 | BackButton、BalanceArea、SettingsButton | 余额为动态 Label |
| 标题 | Crown、LogoPlate、TitleLabel | `Royal Slots` 使用独立文字或可复用品牌艺术字 |
| 转轴 | ReelFrame、5 个 Reel、15 个 SymbolCell、WinLineLayer | 符号独立 PNG；不可裁整块转轴图当结果 |
| 结果 | WinPanel、ResultLabel、AmountLabel | 数值与状态动态显示 |
| 操作 | BetMinus、BetAmount、BetPlus、SpinButton | 投注由服务端档位控制；Spin 处理中禁用 |
| 底部 | PaytableButton、HistoryButton | 多语言 Label |

符号视觉候选：红 7、金 7、蓝 7、皇冠 7、金币 7、钻石 7、红宝石 7。全部围绕 777；不使用字母牌面。最终图标需输出为独立透明 PNG，保留相同逻辑画布及视觉中心。

## 2. 全部界面状态 / UI States

| 状态 | 视觉处理 |
| --- | --- |
| Loading | 暗化转轴，中央小型加载指示，Spin 禁用 |
| Ready | 正常亮度、投注可调、Spin 高亮 |
| Spinning | 转轴动效，投注与 Spin 锁定，结果区域显示等待 |
| Win | 中奖格与中奖线发光，结果金额亮金色，最终余额更新 |
| No Win | 无中奖线，结果区域简短提示，直接可进行下一轮 |
| Insufficient Coins | Spin 禁用，提示余额不足与充值入口 |
| Network Interrupted | 停止重复提交，展示恢复中；查询本次回合结果 |
| Recovery | 根据服务端回合结果恢复转轴和余额 |
| History | 覆盖式记录面板；服务端分页、加载/空/错误/下一页 |
| Paytable | 玩法说明面板；符号与固定线说明、服务端配置的赔率信息 |

首版不展示 Auto Spin、Turbo、Free Spins、Jackpot 按钮。高保真图中的 `WIN 250,000` 和 `Total Bet 50,000` 是排版示意，并非游戏配置。

## 3. 大厅卡片下载状态

现有 `HallGameCard` 封面保持视觉主体。右下角操作区域按状态显示：未下载 `下载 / Download`，下载中 `38%` 与进度条，已下载 `开始 / Play`，有更新 `更新 / Update`，失败 `重试 / Retry`。下载中卡片不可重复点击；下载完成和校验成功后才加载 `royal_slots` 独立 Scene。具体资源分发、版本校验与缓存由技术设计确定。

## 4. 多语言与资源注意

- 评审图中的文字只是视觉示意；正式切图必须去字，中文和英文用 Cocos `Label`。
- 保留最终节点尺寸后，再按 `.ai/context/ui-asset-standard.md` 输出紧凑 PNG；不直接切整图当按钮。
- 使用已有大厅资源的材质语言，但不修改已有大厅卡片、邮件或充值资源。
- 高保真主画面须在 Cocos 1080×1920 实际预览中复验比例、文字和触控区域。

## 5. 视觉评审待确认

- [ ] 顶栏、标题、转轴、投注、Spin 的比例与层次
- [ ] 777 符号集合与皇冠 7 的视觉
- [ ] 中奖/未中奖与下载状态的视觉方向
- [ ] 中英文文字长度和布局
- [ ] 确认后进入技术设计，不将概念图直接用于运行界面
