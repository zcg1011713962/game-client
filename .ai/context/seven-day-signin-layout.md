# 七天签到弹窗布局 / Seven-Day Sign-In Layout

设计分辨率：1080 × 1920。坐标以父节点中心为原点，锚点均为 (0.5, 0.5)。图片不包含可翻译文字，文字由 Label 显示。

| 节点 | 宽 × 高 | 相对父节点坐标 (X, Y) |
| --- | ---: | ---: |
| SevenDaySignInPopup | 1080 × 1920 | (0, 0) |
| Mask | 1080 × 1920 | (0, 0) |
| Panel / Background | 820 × 1260 | (0, 0) |
| Header | 740 × 96 | (0, 500) |
| Header / Decoration | 430 × 120 | (0, 94) |
| TitleLabel | 530 × 76 | (0, 0) |
| CloseButton | 68 × 68 | (335, 0) |
| StatusLabel | 550 × 58 | (0, 388) |
| StatusBackground | 550 × 72 | (0, 388)，位于 StatusLabel 后面 |
| DayList | 700 × 770 | (0, -30) |
| DayItem01、03、05 | 330 × 136 | (-172, 282 / 112 / -58) |
| DayItem02、04、06 | 330 × 136 | (172, 282 / 112 / -58) |
| DayItem07 | 690 × 136 | (0, -228) |
| ClaimButton | 560 × 104 | (0, -502) |
| DayItem01–07 / TodayBadge | 142 × 52 | 普通卡片 (85, 61)，第 7 天 (255, 61)；默认隐藏 |

卡片内部的 DayLabel、RewardIcon、RewardAmountLabel、ClaimedMark、LockedMark、AvailableGlow 均在 Prefab 中设置宽高及局部坐标。奖励金币节点为 126 × 112，金额 Label 为普通卡片 175 × 52 / 第 7 天 240 × 52，字号 34。TodayBadge 的 Label 为独立多语言文字。AvailableGlow 用作卡片状态图层：可领取时显示金色光效，已领取或未解锁时使用暗色遮罩。状态图层默认隐藏，由服务端返回的签到状态控制显示。

资源绑定时使用 Sprite 的 CUSTOM 尺寸模式，赋值 SpriteFrame 后保留节点宽高。不得通过运行时代码把原图像素尺寸写回节点，也不得用大面积透明边距代替节点坐标。
