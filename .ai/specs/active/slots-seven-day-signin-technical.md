# Slots Seven-Day Sign-In Technical Design / 七天签到技术设计

## 1. Activity Identity / 活动标识

```text
activityId = 1001
activityCode = seven_day_sign_in (仅用于接口语义，不落库)
```

配置从 `db_activity_config` 按 `activity_id = 1001` 查询。

## 2. Database / 数据库

### Configuration / 配置表

Existing table: `db_activity_config`

### Claim Record / 领取记录表

Proposed table: `db_activity_sign_in_record`

```text
id              BIGINT       主键
user_id         BIGINT       用户ID
activity_id     BIGINT       活动ID
cycle_start_at  DATETIME(3)  周期开始时间
sign_day        TINYINT      周期内第几天
asset_type      INT          奖励类型数字枚举
reward_amount   BIGINT       奖励数量
claimed_at      DATETIME(3)  领取时间
created_at      DATETIME(3)  创建时间
updated_at      DATETIME(3)  更新时间
```

Idempotency key:

```text
UNIQUE(user_id, activity_id, cycle_start_at, sign_day)
```

## 3. API / 接口

### Query Status / 查询状态

```text
GET /api/activity/sign-in/status?activityId=1001
```

Success fields:

```json
{
  "activityId": 1001,
  "cycleStartAt": 0,
  "currentDay": 3,
  "canClaim": true,
  "claimedDays": [1, 2],
  "rewards": [
    {"day": 1, "assetType": 1, "amount": 100, "claimed": true},
    {"day": 3, "assetType": 1, "amount": 300, "claimed": false}
  ]
}
```

### Claim / 领取奖励

```text
POST /api/activity/sign-in/claim
```

Request:

```json
{
  "activityId": 1001
}
```

The endpoint is idempotent. Duplicate requests must not issue coins twice.

## 4. Client Prefab / 客户端预制体

```text
SevenDaySignInPopup
├── Mask
├── Panel
│   ├── Background
│   ├── Header
│   │   ├── Decoration
│   │   ├── TitleLabel
│   │   └── CloseButton
│   ├── StatusLabel
│   ├── DayList
│   │   ├── DayItem01
│   │   ├── DayItem02
│   │   ├── DayItem03
│   │   ├── DayItem04
│   │   ├── DayItem05
│   │   ├── DayItem06
│   │   └── DayItem07
│   └── ClaimButton
```

Each `DayItem` contains:

```text
DayLabel
RewardIcon
RewardAmountLabel
ClaimedMark
LockedMark
AvailableGlow
```

## 5. State Mapping / 状态映射

```text
claimed = true       -> ClaimedMark.active = true
current + canClaim   -> AvailableGlow.active = true
future               -> LockedMark.active = true
```

## 6. Acceptance / 验收

- [ ] Query status survives server restart.
- [ ] Duplicate claim cannot duplicate coin grant.
- [ ] Client state matches server response after claim.
- [ ] `SignInItem` remains the entry point.
- [ ] Chinese and English labels fit the same prefab bounds.
