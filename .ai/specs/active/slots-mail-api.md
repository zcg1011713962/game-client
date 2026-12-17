# Slots 邮件接口 / Mail API

所有接口需要大厅登录令牌，返回现有 `ServerMsg` 包装：`code = 0` 为成功，业务异常返回 `HallException` 的错误码和英文错误信息。服务端从登录上下文读取用户 ID，不接收客户端传入的用户 ID。分类数字枚举：`1` 收件箱、`2` 系统。时间为 Unix 毫秒；金币为整数。

| 用途 | 方法与路径 | 参数 | 成功 data |
|---|---|---|---|
| 入口红点摘要 | GET `/api/mail/summary` | 无 | `inboxCount`, `systemCount`, `unreadCount`, `unclaimedCount`, `redDot` |
| 邮件列表 | GET `/api/mail/list` | `category=1`, `page=1`, `size=20`, `language=zh-CN` | MyBatis-Plus Page，`records` 为 MailVO |
| 邮件详情并标记已读 | GET `/api/mail/{mailId}` | `language=zh-CN` | MailVO，包含 `content` |
| 单封领取 | POST `/api/mail/{mailId}/claim` | 无 | `claimedCount`, `rewardCoins`, `gold` |
| 收件箱批量领取 | POST `/api/mail/claim-all` | 无 | `claimedCount`, `rewardCoins`, `gold` |
| 删除已读 | POST `/api/mail/delete-read` | `category=1` | 删除数量 |
| 删除全部可删 | POST `/api/mail/delete-all` | `category=1` | 删除数量 |

MailVO 字段：`mailId`, `category`, `title`, `content`（仅详情返回）, `rewardCoins`, `publishAt`, `expireAt`（可空）, `readAt`（可空）, `claimedAt`（可空）, `unread`, `claimable`。列表按生效时间及 ID 倒序，最大每页 50。`language` 支持 `zh-CN`、`en-US`；缺少对应语言时回退中文，再回退英文。

领取在数据库事务内进行，按用户行锁串行处理并更新用户邮件状态；重复领取返回 `claimedCount = 0`, `rewardCoins = 0`。批量删除只处理当前分类，无奖励或已领奖励的邮件可删除；未领奖励邮件保留。过期、未生效、停用及用户已删除的邮件不会进入列表或摘要。

当前移除了旧 `/api/mail/unread-count`、`/api/mail/read`、`/api/mail/receive`、`/api/mail/receive-all`、`/api/mail/delete`、`/api/mail/send-reward` 接口。新邮件的服务端投递目前由注册欢迎礼包逻辑创建；通用管理端发送接口不在本轮范围。
