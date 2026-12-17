# Slots 邮件数据库重设计 / Mail Database Design

状态：V2 设计稿，尚未执行数据库迁移。适用 MySQL 8、Cocos 大厅仅金币资产。依据仓库 SQL 与 hall 代码审查，未核对线上实际表结构。

## 现状

`game-server/sql/game.sql` 目前有 `db_mail`、`db_mail_attachment`、`db_mail_user`、`db_mail_global_receive` 四张表。个人与全服邮件的用户状态重复；附件表仍允许旧的房卡、钻石等类型。现有服务在 Java 中汇总全部邮件后分页，邮件量增长时成本较高。客户端的 Inbox/System 分类与现有 `mail_type`（投递范围）不是同一概念。

## 设计决定

- 保留两张表：`db_mail` 存邮件内容、投递范围、分类、金币奖励；`db_mail_user_state` 存单个用户的已读、领取、删除状态。
- `category`：1 收件箱，2 系统；`scope_type`：1 指定用户，2 全服。两者独立。
- `target_user_id` 仅指定用户邮件填写；全服邮件为 `NULL`。全服邮件无需预先为每个用户写状态，首次读、领、删时创建状态。
- 标题、正文使用语言 JSON，格式为 `{"zh-CN":{"title":"...","content":"..."},"en-US":{"title":"...","content":"..."}}`。服务端按请求语言返回，缺失时回退 `zh-CN`。
- `reward_coins = 0` 表示无奖励；本期不建附件表。将来出现非金币资产时再按实际需求扩展。
- 不保存 `receive_status = 2` 这类可由 `reward_coins = 0` 推导的状态。
- 发送方业务提供 `biz_key` 防止重试重复发信；单条邮件的金币只能领取一次。

## 建表 SQL（新库或完成旧数据迁移后执行）

```sql
CREATE TABLE `db_mail` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '邮件ID',
  `biz_key` VARCHAR(100) DEFAULT NULL COMMENT '业务幂等号；人工邮件可为空',
  `category` TINYINT NOT NULL COMMENT '分类：1收件箱，2系统',
  `scope_type` TINYINT NOT NULL COMMENT '投递范围：1指定用户，2全服',
  `target_user_id` BIGINT DEFAULT NULL COMMENT '指定用户ID；全服邮件为空',
  `content_json` JSON NOT NULL COMMENT '多语言标题和正文，语言键为zh-CN、en-US',
  `reward_coins` BIGINT NOT NULL DEFAULT 0 COMMENT '金币奖励数量；0表示无奖励',
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '邮件状态：1有效，0停用',
  `publish_at` DATETIME(3) NOT NULL COMMENT '生效时间',
  `expire_at` DATETIME(3) DEFAULT NULL COMMENT '过期时间；为空表示不过期',
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_mail_biz_key` (`biz_key`),
  KEY `idx_mail_user_list` (`target_user_id`, `category`, `status`, `publish_at`, `id`),
  KEY `idx_mail_global_list` (`scope_type`, `category`, `status`, `publish_at`, `id`),
  CONSTRAINT `chk_mail_reward_coins` CHECK (`reward_coins` >= 0),
  CONSTRAINT `chk_mail_scope_target` CHECK (
    (`scope_type` = 1 AND `target_user_id` IS NOT NULL)
    OR (`scope_type` = 2 AND `target_user_id` IS NULL)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='邮件内容与投递规则';

CREATE TABLE `db_mail_user_state` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '用户邮件状态ID',
  `user_id` BIGINT NOT NULL COMMENT '用户ID',
  `mail_id` BIGINT NOT NULL COMMENT '邮件ID',
  `read_at` DATETIME(3) DEFAULT NULL COMMENT '阅读时间；为空表示未读',
  `claimed_at` DATETIME(3) DEFAULT NULL COMMENT '金币领取时间；为空表示未领取',
  `deleted_at` DATETIME(3) DEFAULT NULL COMMENT '用户删除时间；为空表示未删除',
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '状态创建时间',
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '状态最后修改时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_mail_state_user_mail` (`user_id`, `mail_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户邮件阅读领取删除状态';
```

## 查询与状态规则

列表查询包含两类邮件：`scope_type = 1 AND target_user_id = 当前用户`，以及 `scope_type = 2`；要求 `status = 1`、`publish_at <= 当前时间`、`expire_at IS NULL OR expire_at > 当前时间`。按 `category` 过滤，以 `publish_at DESC, id DESC` 排序。左连接当前用户的状态记录，`deleted_at IS NOT NULL` 的邮件不返回。无状态记录视为未读、未领取、未删除。

领取时在同一数据库事务内：校验归属、有效期与 `reward_coins > 0`；插入或锁定用户状态；仅在 `claimed_at IS NULL` 时更新领取时间并增加金币。唯一键 `uk_mail_state_user_mail` 和条件更新共同保证幂等。用户删除仅允许无奖励或已领取的邮件。Delete Read、Delete All 只修改当前分类中符合条件的用户状态，不物理删除邮件内容。

## 字段审查

| 表 | 字段 | 类型 / 可空 / 默认 | 中文说明与保留理由 |
|---|---|---|---|
| db_mail | id | BIGINT / 否 / 自增 | 邮件唯一标识 |
| db_mail | biz_key | VARCHAR(100) / 是 / NULL | 业务发信幂等号；人工邮件可空 |
| db_mail | category | TINYINT / 否 / 无 | 1 收件箱、2 系统；用于分类查询 |
| db_mail | scope_type | TINYINT / 否 / 无 | 1 指定用户、2 全服；用于可见范围 |
| db_mail | target_user_id | BIGINT / 是 / NULL | 指定用户 ID；全服为空 |
| db_mail | content_json | JSON / 否 / 无 | 中文和英文标题、正文，不另建翻译表 |
| db_mail | reward_coins | BIGINT / 否 / 0 | 金币奖励；0 表示无奖励 |
| db_mail | status | TINYINT / 否 / 1 | 1 有效、0 停用 |
| db_mail | publish_at | DATETIME(3) / 否 / 无 | 邮件开始可见时间 |
| db_mail | expire_at | DATETIME(3) / 是 / NULL | 过期时间；NULL 不过期 |
| db_mail | created_at | DATETIME(3) / 否 / 当前时间 | 创建时间 |
| db_mail | updated_at | DATETIME(3) / 否 / 当前时间 | 最后修改时间 |
| db_mail_user_state | id | BIGINT / 否 / 自增 | 状态行标识，兼容现有 MyBatis 更新方式 |
| db_mail_user_state | user_id | BIGINT / 否 / 无 | 用户 ID |
| db_mail_user_state | mail_id | BIGINT / 否 / 无 | 邮件 ID |
| db_mail_user_state | read_at | DATETIME(3) / 是 / NULL | 阅读时间；NULL 即未读 |
| db_mail_user_state | claimed_at | DATETIME(3) / 是 / NULL | 领取时间；NULL 即未领 |
| db_mail_user_state | deleted_at | DATETIME(3) / 是 / NULL | 用户删除时间；NULL 即未删除 |
| db_mail_user_state | created_at | DATETIME(3) / 否 / 当前时间 | 状态创建时间 |
| db_mail_user_state | updated_at | DATETIME(3) / 否 / 当前时间 | 状态最后修改时间 |

`db_mail_user_state` 不存三个布尔状态，因为时间是否为空已表达状态。`db_mail` 不建附件表，当前奖励只有金币。全服邮件不预生成每个用户的状态行，首次读、领、删时再创建。

## SQL 文件与执行顺序

1. 全新库：执行 `game-server/sql/mail_create.sql`。
2. 已使用上一版两表结构：先备份，再核对 `SHOW CREATE TABLE db_mail_user_state`，执行 `game-server/sql/mail_migrate_v1_to_v2.sql`。此脚本只增加 `updated_at` 并删除冗余索引，不删除数据。
3. 迁移核对失败且尚未依赖新字段时，可执行 `game-server/sql/mail_rollback_v2_to_v1.sql`。回滚会丢失迁移后记录的 `updated_at` 历史。
4. `game-server/sql/mail_drop_legacy.sql` 是清空旧邮件数据的删除脚本，**不属于无损迁移步骤**。已有线上数据时不可直接用于升级。

所有 SQL 文件均只写入仓库，未执行数据库操作。上一版四张旧表如果仍有数据，必须从备份恢复并另做数据映射；旧附件中非金币奖励、旧邮件缺失的英文文案及 Inbox/System 分类都不能自动准确推导。

## 索引与迁移风险

`uk_mail_biz_key` 防止重复投递；MySQL 唯一索引允许多个 NULL。`idx_mail_user_list` 支持指定用户邮件的分类、状态与时间查询；`idx_mail_global_list` 支持全服邮件查询。两类结果仍要合并排序，数据量很大时应评估当前 OR 查询的执行计划。`uk_mail_state_user_mail` 既保证领取状态行唯一，也支持按用户与邮件 ID 的连接和加锁查询。此前的 `idx_mail_state_user_deleted` 与当前查询路径不匹配，V2 删除；如将来增加“按删除时间清理状态”的任务，再单独评估索引。

执行前核对 MySQL 版本与线上结构。大表 `ALTER TABLE` 可能占用元数据锁，应在维护窗口进行。迁移前后核对状态行数、已读数、已领数、已删数，以及每个用户邮件状态抽样；迁移脚本包含只读核对查询。新代码已使用 `created_at`，补充 `updated_at` 的 Model 映射后再发布。

## 旧表迁移

不能直接运行 DROP/CREATE 覆盖现网数据。先备份四张旧表；将 `db_mail` 与附件表合并到新邮件内容表，仅迁移 `item_type = 1` 的金币附件；将 `db_mail_user`、`db_mail_global_receive` 合并到新状态表并去重。旧邮件没有 `category`，迁移时需要按来源确定 Inbox/System，无法判断的记录先归 Inbox。旧邮件没有双语正文，可将旧标题、正文放入 `zh-CN`，英文内容待补。核对邮件数、金币总额、已读数、已领数、删除数与抽样用户列表后，才切换服务并删除旧表。

## 后续代码改造

用 MyBatisX-Generator 为两张新表生成 Domain、Mapper、XML、Service；业务代码保留 Controller → Service → Mapper 分层。替换当前四表查询与全量内存分页；补充分类列表、摘要红点、批量删除和领取接口。具体 API 契约以 `.ai/specs/active/slots-mail.md` 为准。服务端 Java 编译由项目负责人手工确认。
