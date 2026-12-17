# Hall Visual Style Context / 大厅视觉风格上下文

## Style Name / 风格名称

Luxury Slots Casino / 奢华 Slots 赌场风格

## Current Visual Characteristics / 当前视觉特征

- 主色：深酒红、黑红渐变、金色高光。
- 核心材质：抛光黄金、金币、宝石、金属描边、玻璃高光。
- 背景：Slots 赌场舞台、红色幕布、777 机器、金币堆、烟花和暖色灯光。
- 视觉氛围：高价值、热闹、奢华、奖励感强。
- UI 边框：圆角金色边框、双层描边、外发光和局部高光。
- 按钮：金色主按钮，深红或深紫副按钮，按钮文字使用高对比度颜色。
- 图标：金币、礼盒、皇冠、777、VIP、签到日历等金色立体图标。
- 字体：中文标题使用粗体高亮字，主标题偏金色，正文使用白色或浅金色。
- 信息层级：标题和可领取状态必须突出，锁定/已领取状态降低亮度。

## Layout Rules / 布局规则

- 大厅整体采用竖屏 1080x1920 设计基准。
- 左侧为垂直活动入口，`SignInItem` 是第二项签到入口。
- Banner 位于中上部，分类按钮位于 Banner 下方。
- Slots 游戏卡片使用三列布局。
- BottomBar 固定在底部，包含 Deposit、Quick Play、Withdraw。
- 弹窗覆盖大厅内容，但不改变大厅底层布局。

## High-Fidelity UI Rules / 高保真 UI 规则

- 不使用灰色线框作为最终视觉。
- 弹窗主体使用深酒红或黑红底板，不使用冷灰背景。
- 使用金色边框、皇冠/金币装饰和暖色光效。
- 当前可领取状态使用金色高亮和光晕。
- 已领取状态使用金色勾选但降低整体亮度。
- 未解锁状态使用暗金色、锁图标和低透明度。
- 主按钮必须有明确的金币奖励感和点击层级。
- 不把可翻译文字烘焙进背景图，文字使用 Label。

## Reference Assets / 参考资产

- Low-fidelity prototype: `.ai/prototypes/slots-seven-day-signin-low-fi.png`
- High-fidelity prototype: `.ai/prototypes/slots-seven-day-signin-high-fi.png`
- Current hall layout: `.ai/context/hall-layout.md`
