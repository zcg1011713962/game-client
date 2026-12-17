# Slots 大厅邮件系统 SDD / Mail System Specification

版本：V1.1  
状态：高保真视觉稿已生成，待 UI 评审  
客户端：Cocos Creator 2.4.11  
服务端：Java / Spring / MyBatis

## 1. 目标

在 Slots 大厅提供收件箱和系统公告邮件。用户可以阅读邮件、查看奖励、领取附件、批量领取、删除可删除邮件，并通过大厅入口红点感知未读邮件或未领取奖励。

## 2. 当前项目资产

已存在并可复用：

- `assets/hall/bundle/prefabs/mail/MailPopup.prefab`
- `assets/hall/bundle/prefabs/mail/MailItem.prefab`
- `assets/hall/bundle/prefabs/mail/MailRewardItem.prefab`
- `assets/hall/bundle/hall/mail/mail_read.png`
- `assets/hall/bundle/hall/mail/mail_unread.png`
- `assets/hall/bundle/hall/mail/mail_reward.png`
- `assets/hall/bundle/hall/top/email.png`
- `assets/hall/bundle/hall/top/email_red_point.png`

现有邮件 Prefab 只有基础骨架，需要按 UI 原型重新完善节点和绑定。大厅 `TopBar/Email` 入口目前由 `HallTopBar.ts` 管理，打开弹窗和红点逻辑需要接入邮件服务。

## 3. 功能范围

### Inbox

展示欢迎、充值、活动、VIP 和个人业务邮件。默认打开 Inbox，按发送时间倒序排列，标签显示有效邮件总数。

### System

展示系统维护、版本和平台公告。System 不显示奖励领取操作。

### 邮件状态

- `read`: 已读状态。
- `hasReward`: 是否存在附件。
- `claimed`: 附件是否已领取。
- `expired`: 服务端判断邮件是否过期。
- `selected`: 当前客户端选择状态，不落库。

阅读状态和奖励领取状态互相独立。有效未读邮件或有效未领取奖励邮件参与大厅红点统计。

### 删除规则

- Delete Read：删除当前分类中已读且没有未领取奖励的邮件。
- Delete All：删除当前分类中所有可删除邮件；未领取奖励邮件必须保留。
- 删除只影响展示，不影响已发放资产。

## 4. 客户端节点设计

目标设计分辨率读取现有 Cocos 配置，不在本规格中修改。

```text
MailPopup
├── Mask
└── Panel
    ├── Background
    ├── Header
    │   ├── TitleIcon
    │   ├── TitleLabel
    │   └── CloseButton
    ├── CategoryTabs
    │   ├── InboxTab
    │   │   ├── Label
    │   │   └── CountLabel
    │   └── SystemTab
    ├── Body
    │   ├── MailList
    │   │   └── ScrollView/Content/MailItem
    │   │       ├── Background
    │   │       ├── MailIcon
    │   │       ├── TitleLabel
    │   │       ├── TimeLabel
    │   │       ├── UnreadRedDot
    │   │       └── RewardIcon
    │   └── MailDetail
    │       ├── DetailTitleLabel
    │       ├── DetailTimeLabel
    │       ├── ContentScrollView/ContentLabel
    │       ├── RewardList/Content/MailRewardItem
    │       ├── ClaimButton
    │       └── ClaimedLabel
    ├── EmptyState
    ├── Loading
    └── Footer
        ├── DeleteReadButton
        ├── DeleteAllButton
        └── ClaimAllButton
```

运行时代码只填充数据和状态，不绘制完整 UI。动态文字使用 `Label` 和多语言系统。

## 5. 客户端状态机

```text
Closed
  -> LoadingList
  -> ListReady
  -> DetailLoading
  -> DetailReady

ListReady -> EmptyState       (当前分类无有效邮件)
DetailReady -> Claiming       (单封领取)
ListReady -> ClaimAll         (批量领取)
ListReady -> Deleting         (批量删除确认后)
任意请求状态 -> ListReady     (成功刷新)
任意请求状态 -> ErrorState    (失败，允许重试)
```

切换分类或邮件时使用请求序号，旧请求返回不得覆盖当前分类和选中邮件。

## 6. 服务端接口契约草案（后置，不作为当前前置条件）

接口路径最终以 Java 模块现有 API 规范为准。本阶段只记录业务动作和客户端所需数据，不实现接口，也不冻结字段。

| 用途 | Method | Path | 说明 |
|---|---|---|---|
| 邮件红点摘要 | GET | `/api/mail/summary` | 未读数、未领取数、是否显示红点 |
| 邮件列表 | GET | `/api/mail/list` | `category`, `page`, `size` |
| 邮件详情 | GET | `/api/mail/{mailId}` | 返回正文、附件、状态并标记已读 |
| 单封领取 | POST | `/api/mail/{mailId}/claim` | 幂等领取全部附件 |
| 批量领取 | POST | `/api/mail/claim-all` | Inbox 有效未领取邮件 |
| 删除已读 | POST | `/api/mail/delete-read` | 删除可删除已读邮件 |
| 删除全部可删 | POST | `/api/mail/delete-all` | 保留未领取奖励邮件 |

所有奖励发放必须由服务端事务完成，并使用邮件 ID 与用户 ID 保证幂等。客户端金额只用于展示。

## 7. 数据模型草案（暂缓）

本阶段不设计数据库表，也不依赖现有后端邮件代码。后端邮件模块允许删除，待 UI 原型和需求评审完成后重新设计。

后续推荐采用“邮件模板/投递记录/附件/领取记录”分层，避免把多语言正文和用户状态混在一张表；该方案仅作为后续技术设计输入，不是当前实现约束。

- Mail template：分类、类型、多语言标题/正文、发送和过期配置。
- Mail recipient：用户、发送时间、已读状态、删除状态。
- Mail attachment：资产类型和数量。
- Mail claim record：用户、邮件、领取时间、幂等业务号和结果。

字段类型统一使用数字枚举，金额和数量使用整数或项目资产规范指定的数值类型，不使用业务文字作为类型字段。

## 8. 多语言

客户端固定文案进入 i18n；邮件标题和正文由服务端返回当前语言内容。首期支持中文和英文。按钮和状态包括 Inbox、System、Claim、Claimed、Claim All、Delete Read、Delete All、No Mail、Loading、Network Error、Cancel、Confirm。

## 9. 验收重点

- Inbox/System 切换和数量正确。
- 阅读后未读红点消失，但邮件总数不减少。
- 金币附件展示正确；当前版本不包含钻石奖励。
- 单封和批量领取幂等，资产余额刷新正确。
- Delete Read/Delete All 不删除未领取奖励邮件。
- 过期邮件不进入列表、红点、数量或领取流程。
- 空列表、加载、失败、重连和中英文布局正常。
- 大厅入口红点与邮件摘要保持一致。

## 10. 当前阶段输出

本文件当前只用于需求评审和原型设计。下一步先制作邮件低保真原型，确认页面区域、分类、列表、详情、批量操作和空/加载/异常状态。UI 原型确认后再制作高保真图和 Prefab；接口、数据库表结构及服务端代码全部后置。

本轮用户提供的 Mail UI 设计图作为视觉参考基准：后续高保真设计应沿用深紫酒红背景、金色厚边框、皇冠/丝带标题装饰、左侧邮件列表、右侧详情和底部三按钮布局。当前仍不冻结数据库和服务端字段。

高保真主视觉稿：`.ai/prototypes/slots-mail-high-fi.png`。完整状态定义：`.ai/prototypes/slots-mail-ui-states.md`。进入 Prefab 制作前，需要评审主视觉稿和状态清单。
