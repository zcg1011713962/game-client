# Slots Seven-Day Sign-In / Slots 大厅七天签到

## Status / 状态

Draft / 草案

## Goal / 目标

在 Slots 大厅提供连续七天签到活动。用户每天可以领取当天奖励，完成第七天后活动周期结束并进入下一周期。

## Scope / 范围

### Client / 客户端

- 在大厅 `TaskArea` 中展示签到入口和红点。
- 展示七天奖励列表、当前签到日、已领取状态和可领取状态。
- 支持中文和英文。
- 领取成功后刷新金币余额、签到状态和红点。
- 防止重复点击和重复领取。

### Server / 服务端

- 提供签到状态查询接口。
- 提供签到领取接口。
- 服务端校验日期、周期、领取状态和用户身份。
- 发放金币奖励并记录领取结果。
- 保证接口幂等。

### Database / 数据库

- 新增通用活动配置表 `db_activity_config`。
- 通过 `activity_id` 查询活动配置，不额外保存 `activity_code`。
- 奖励内容和活动扩展参数统一存储在 `config_json`。
- 用户领取记录必须持久化，不能只依赖 Redis。

## User Flow / 用户流程

1. 用户进入大厅。
2. 客户端请求七天签到状态。
3. `TaskArea` 根据状态显示红点。
4. 用户打开签到弹窗。
5. 客户端展示七天奖励和当天状态。
6. 用户点击“领取”。
7. 服务端校验并发放金币。
8. 客户端刷新签到状态和资产余额。

## Suggested API / 建议接口

### Query Status / 查询状态

`GET /api/activity/sign-in/seven-day/status`

```json
{
  "activityCode": "seven_day_sign_in"
}
```

```json
{
  "activityCode": "seven_day_sign_in",
  "cycleId": "2026-12-04",
  "currentDay": 3,
  "canClaim": true,
  "claimedDays": [1, 2],
  "rewards": [
    {"day": 1, "assetType": "COIN", "amount": 100},
    {"day": 2, "assetType": "COIN", "amount": 200}
  ]
}
```

### Claim Reward / 领取奖励

`POST /api/activity/sign-in/seven-day/claim`

```json
{
  "activityCode": "seven_day_sign_in"
}
```

## Error Cases / 错误场景

- Activity is not enabled / 活动未开启
- Already claimed today / 今日已领取
- Activity cycle expired / 活动周期已结束
- Invalid activity configuration / 活动配置错误
- Asset grant failed / 资产发放失败

## Client UI / 客户端界面

建议预制体结构：

```text
SevenDaySignInPopup
├── Mask
├── Panel
│   ├── TitleLabel
│   ├── CloseButton
│   ├── DayList
│   │   └── DayItem
│   │       ├── Background
│   │       ├── DayLabel
│   │       ├── RewardIcon
│   │       ├── RewardAmountLabel
│   │       └── ClaimedMask
│   ├── StatusLabel
│   └── ClaimButton
```

## Acceptance Criteria / 验收标准

- [ ] 用户进入大厅可以看到签到入口。
- [ ] 红点只在存在可领取奖励时显示。
- [ ] 每个自然日只能领取一次。
- [ ] 重复请求不会重复发放金币。
- [ ] 客户端切换中英文后布局不溢出。
- [ ] 重新登录后领取状态保持正确。
- [ ] 服务端重启后领取记录不丢失。

## Confirmed Decisions / 已确认方案

- 奖励配置使用通用活动配置表 `db_activity_config`。
- 通过 `activity_id` 获取配置。
- 活动配置采用 JSON 格式，类型字段统一使用数字枚举，不存储业务文字。
- 默认奖励类型为金币，同时保留扩展其他资产类型的能力。
- 不允许补签。
- 第七天领取后立即开始下一轮七天。
- 周期按用户首次签到时间连续计算七天。
- 使用独立的 `SevenDaySignInPopup` 预制体。

## Enum Values / 枚举值

配置 JSON 中只保存数字：

```text
assetType: 1 = COIN
claimPolicy: 1 = NO_MAKEUP
cyclePolicy: 1 = USER_FIRST_CLAIM
```

对应 Java 枚举建议命名为：

- `ActivityAssetType`
- `ActivityClaimPolicy`
- `ActivityCyclePolicy`
