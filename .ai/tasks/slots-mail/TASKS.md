# Slots Mail Tasks / 邮件功能任务拆分

## P0：需求与原型评审

- [ ] 评审 `.ai/specs/active/slots-mail.md`。
- [ ] 制作邮件低保真原型。
- [ ] 确认 Mail 页面区域、Inbox/System 切换和默认选中规则。
- [ ] 确认邮件列表、详情、附件、Claim 和批量操作的交互。
- [ ] 确认空列表、加载、失败、删除确认和领取结果状态。
- [ ] 确认中英文文案和长标题/正文的布局策略。
- [x] 确认高保真 Mail UI 视觉稿。

## P2：服务端（原型评审后再开始）

- [ ] 设计并确认邮件模板、收件人、附件、领取记录表。
- [ ] 使用 MyBatisX-Generator 生成 model、mapper、service 基础文件。
- [ ] 实现邮件列表、详情、摘要接口。
- [ ] 实现已读、单封领取、批量领取。
- [ ] 实现 Delete Read、Delete All 和过期过滤。
- [ ] 为领取和资产发放增加事务及幂等约束。
- [ ] 编写 API 和异常码文档。

## P1：客户端 Prefab 与资源

- [x] 按 `.ai/specs/active/slots-mail-ui-spec.md` 完善 `MailPopup` 节点结构。
- [x] 完善 `MailItem` 和 `MailRewardItem` 基础节点结构与尺寸。
- [ ] 复用公共按钮、Tab、Popup、RedDot 资源。
- [ ] 按 `ui-asset-optimization` Skill 拆分并优化 Mail UI 资源。
- [ ] 按 `.ai/specs/active/slots-mail-asset-manifest.json` 逐项确认资源来源、节点尺寸和无字要求。
- [x] 生成邮件弹窗底板和无字皇冠丝带装饰初版。
- [x] 生成 Inbox/System Tab 和邮件列表普通/选中背景初版。
- [x] 生成金币奖励卡、底部金币装饰和底部宝石装饰初版。
- [ ] 由开发者刷新 Cocos 资源导入并确认两张新资源的 Alpha 边界和视觉效果。
- [ ] 由开发者在 Cocos 中重新打开三个 Mail Prefab，确认节点树和资源导入状态。
- [x] 绑定 MailPopup、MailItem、MailRewardItem 的底板、Tab、列表卡片和金币奖励卡 SpriteFrame。
- [x] 绑定邮件图标、未读红点和礼包图标。
- [ ] 在 Cocos 中将 Footer/Claim 按钮替换或嵌套为 CommonButtonGold/CommonButtonPurple，并配置点击事件。
- [x] 按公共按钮规范补齐按钮的 Background、Content、Icon、Label 节点；点击事件待 Cocos Editor 绑定。
- [ ] 接入中英文 Label，不把动态文字烘焙进图片。
- [ ] 运行 Prefab 和资源引用校验。

## P1：客户端业务（接口确认后）

- [ ] 接入邮件摘要和大厅 Email 红点。
- [ ] 实现分类、列表、详情和请求序号保护。
- [ ] 实现 Claim、Claim All、Delete Read、Delete All。
- [ ] 实现加载、空列表、错误和重试状态。
- [ ] 刷新金币、钻石资产和大厅红点。

## P1：联调与验收

- [ ] 单封和并发领取验证。
- [ ] 删除规则和过期邮件验证。
- [ ] 多语言和不同长度标题/正文验证。
- [ ] 1080×1920 Cocos 实际运行截图验收。
- [ ] 记录问题并更新 Context/Skill。
