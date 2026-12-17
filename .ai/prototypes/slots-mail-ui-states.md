# Slots Mail UI/UX States / 邮件高保真状态

主视觉稿：`slots-mail-high-fi.png`

## State 01：Inbox / 有奖励未读邮件

- Inbox Tab：金色选中态，显示有效邮件数量。
- 列表：第一封邮件金色高亮，未读邮件显示红点。
- 奖励邮件：显示礼包图标。
- 详情：显示正文、Coins 和金色 Claim 按钮。
- 底部：Claim All 可用，Delete Read/Delete All 根据可删除邮件数量启用。

## State 02：已读但未领取

- 列表红点隐藏，礼包图标保留。
- 详情仍显示奖励和 Claim 按钮。
- Delete Read 与 Delete All 都不能删除该邮件。

## State 03：已领取

- 礼包图标隐藏。
- 奖励卡保留但降低亮度或显示 Claimed 状态。
- Claim 按钮替换为 Claimed，按钮不可点击。
- 邮件可被 Delete Read 和 Delete All 删除。

## State 04：无附件邮件

- 隐藏奖励区域。
- 隐藏 Claim 按钮。
- 详情只显示标题、时间和正文。
- 邮件可按照阅读状态参与删除规则。

## State 05：System 公告

- System Tab 金色选中，Inbox 变为紫色未选中。
- 列表只显示公告邮件。
- 隐藏奖励图标、奖励区域和 Claim/Claim All 操作。
- 保留阅读红点和删除操作。

## State 06：空列表

- 左侧显示 `No Mail` 插图和文案。
- 右侧清空详情区域。
- Claim、Claim All、Delete Read、Delete All 置灰。

## State 07：加载中

- 列表区域显示金色 Loading 动画或进度指示。
- 详情区域显示占位骨架。
- 分类和批量按钮暂时不可点击。

## State 08：网络异常

- 弹窗主体保留，列表或详情区域显示 `Network Error`。
- 提供 `Retry` 按钮。
- 不修改本地已读、领取和删除状态。

## State 09：删除确认

- 使用公共二次确认弹窗覆盖 MailPopup。
- 标题：`Confirm Delete`。
- Delete Read：确认删除当前分类中已读且无未领取奖励的邮件。
- Delete All：确认删除所有可删除邮件，并提示未领取奖励会保留。
- 提供 Cancel 和 Confirm。

## State 10：领取结果

- 成功：Claim 按钮变为 Claimed，显示 Reward Claimed 提示，刷新资产和红点。
- 部分失败：显示实际成功/失败结果，失败邮件保留未领取状态。
- 请求超时：先查询服务端实际状态，不直接判定失败。
