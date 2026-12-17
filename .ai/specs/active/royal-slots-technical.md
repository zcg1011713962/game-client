# Royal Slots 技术设计 / Technical Design

状态：第 7 步设计稿。依据已确认的 [PRD](royal-slots-prd.md)、[高保真评审稿](../../prototypes/royal-slots-high-fi.md) 和仓库当前代码。数据库结构依据 `game-server/sql/game.sql`，未连接实际数据库验证。

## 1. 边界与模块

- 游戏标识：`gameId=1001`、`gameCode=royal_slots`，沿用大厅卡片现有配置。
- 客户端：新建 `assets/royal_slots/bundle`，Asset Bundle 名 `royal_slots`；Scene 为 `RoyalSlots`。大厅 bundle 只保留卡片、下载状态与入口。公共登录、HTTP、i18n 继续用 `assets/scripts`。
- 服务端：在 `game-server` 父项目下新建与 `hall` 同级的 `royal-slots` Maven 子模块，独立进程、独立 Controller/Service/Mapper，Java 包名 `game.royalslots`。`hall` 不承载 Royal Slots 的下注和结算业务。金币写入由同级 `asset-service` 负责；Royal Slots 只持有游戏配置与回合记录，不直接写 `db_user.gold`。
- 资源包：Web/APK 均按 Cocos 2.4.11 Asset Bundle 构建。Web 使用远程 Bundle；APK 的具体资源服务器地址与缓存清理策略在打包联调时确定。

## 2. 客户端加载与卡片状态

`HallGameCard` 增加下载状态层，支持 `NOT_DOWNLOADED → DOWNLOADING → READY`，以及 `UPDATE_REQUIRED`、`FAILED`。点击时先确认版本与本地缓存，调用 `cc.assetManager.loadBundle`，再 `bundle.loadScene('RoyalSlots', onProgress, onComplete)`，成功后 `cc.director.runScene(sceneAsset)`。重复点击复用同一个 Promise；失败恢复可点状态。大厅卡片不预加载游戏转轴、美术和音频。

`bundle.loadScene` 的 `onProgress(finish,total,item)` 可作为场景资源加载进度。`loadBundle` 首次拉取 Bundle 本体时不要将此进度误标为完整字节下载百分比：没有可靠字节数时显示“下载中 / Downloading”动画；只有可测得总量时才显示百分比。缓存是否仍有效以资源版本和实际加载成功为准，`localStorage` 的已下载标志只用于界面提示。场景切换后释放大厅独占资源要谨慎，返回大厅时按现有 `SceneUtil` 重载。

依赖依据：[Cocos Creator 2.4 Asset Bundle](https://docs.cocos.com/creator/2.4/manual/en/scripting/asset-bundle.html)、[Bundle.loadScene API](https://docs.cocos.com/creator/2.4/api/en/classes/Bundle.html)、[Scene 管理](https://docs.cocos.com/creator/2.4/manual/en/scripting/scene-managing)。

## 3. Prefab / Scene 节点结构

```text
RoyalSlots (Scene)
└── Canvas 1080x1920
    ├── Background
    ├── TopBar
    │   ├── BackButton
    │   ├── BalanceArea
    │   │   ├── CoinIcon
    │   │   └── BalanceLabel
    │   └── SettingsButton
    ├── BrandArea
    │   ├── Crown
    │   ├── LogoPlate
    │   └── TitleLabel
    ├── ReelsArea
    │   ├── ReelFrame
    │   ├── ReelViewport (Mask)
    │   │   ├── Reel01..Reel05
    │   │   └── WinLineLayer
    ├── ResultArea
    │   ├── ResultLabel
    │   └── WinAmountLabel
    ├── BetArea
    │   ├── MinusButton
    │   ├── BetAmountLabel
    │   └── PlusButton
    ├── SpinButton
    ├── SecondaryActions
    │   ├── PaytableButton
    │   └── HistoryButton
    └── OverlayLayer
        ├── HistoryPopup
        ├── PaytablePopup
        ├── ExitConfirmPopup
        └── StatusPopup
```

大厅 `HallGameCard/DownloadOverlay` 子节点：`ActionButton`、`ProgressBar`、`StatusLabel`。所有可翻译文字用 Label，图像按批准稿分层出无字 PNG。以节点尺寸决定纹理尺寸，执行 `.ai/context/ui-asset-standard.md` 与相关 Skill；正式导入前生成资源清单并做 Cocos 实际截图复验。

## 4. 游戏数学与配置

首版参数已按 [Slots 通用数学配置](slots-math-config-standard.md) 定稿，配置样本为 [royal_slots_math_v1.json](../../config/royal_slots_math_v1.json)。任何新增 Slots 子游戏都复用相同表与 JSON 格式，以数字 `game_id` 隔离；新结算规则须提升 `schemaVersion`。Royal Slots 初始化 SQL 见 [royal-slots-config-v1.sql](../../sql/royal-slots-config-v1.sql)，默认禁用投注。

- 5×3、20 条固定线。线定义为五个行号（0..2），从第 1 列向第 5 列读取。仅连续 3/4/5 个相同符号中奖；服务端负责判断。
- 图案全部是 777 主题。视觉稿中的 7 种图案只说明外观；正式符号 ID、图集和是否有 Wild 在配置评审时定稿，不由客户端写死赔率。
- 服务端 `config_json` 保存符号 ID、各轴权重/条带、20 线定义、3/4/5 连线赔率、投注档位、最大单次赔付与目标 RTP；`config_version` 随数学配置变化。配置启动时验证：20 条线唯一且行号有效、符号权重有效、赔率与投注为非负整数、最大赔付不溢出 `long`。
- RTP 是配置的理论/模拟结果，不是每个玩家的实时补偿目标。发布前进行离线大样本模拟并生成报告。客户端只展示服务端返回的 15 格、中奖线、中奖金额和最终余额。

## 5. 数据库

新增最少两表：`db_slot_game_config` 存各 Slots 游戏的 JSON 数学配置；`db_slot_spin_record` 存完整已结算回合及幂等键。金币仍在 `db_user.gold`，不另建钱包表。建表及回滚 SQL 见 [royal-slots-schema.sql](../../sql/royal-slots-schema.sql)。目前无旧 Slots 数据可迁移；若实际数据库存在相关表或数据，执行前先核对。

| 表 | 主要字段 | 索引/用途 |
| --- | --- | --- |
| `db_slot_game_config` | `id`、`game_id`、`config_version`、`config_json`、`enabled`、`created_at`、`updated_at` | `game_id` 唯一，按游戏取唯一当前配置 |
| `db_slot_spin_record` | `id`、`game_id`、`user_id`、`request_id`、`bet_coins`、`win_coins`、`balance_after`、`result_json`、`config_version`、`created_at`、`updated_at` | `(user_id,request_id)` 唯一防重复；`(user_id,game_id,id)` 支持记录分页 |

`result_json` 包含 15 格矩阵、中奖线及每条线赔付，作为争议核对的快照。先写入不可变结果和待结算状态，再使用同一回合 ID 幂等调用资产服务；成功后更新 `balance_after` 和状态。待结算回合必须可重试和对账。用户要求的 MyBatisX-Generator 模式：Model 的自增主键必须是 `@TableId(type = IdType.AUTO)`；Service 不写 SQL。

## 6. API 契约

沿用现有 HTTP token、`ServerMsg<T>` 包装。接口路径可在开发时统一定为 `/api/slots/royal`。所有金额单位均为**整数金币**，所有时间为毫秒时间戳。错误消息英文，界面按错误码本地化。

| Method | Path | 用途 |
| --- | --- | --- |
| GET | `/api/slots/royal/state` | 余额、可选投注档位、配置版本、最后结算回合 |
| POST | `/api/slots/royal/spin` | `{requestId, betCoins}`；返回回合 ID、矩阵、中奖线、投注、中奖、最终余额、配置版本 |
| GET | `/api/slots/royal/spin/{requestId}` | 断线恢复/重复请求查询本人回合 |
| GET | `/api/slots/royal/history?current=1&size=20` | 服务端分页；返回 `records,total,current,size,pages` |
| GET | `/api/slots/royal/paytable` | 符号及赔率展示数据，不含 RNG 权重 |

`requestId` 为客户端每次 Spin 生成的 UUID，断线重试同一笔必须复用。服务端顺序：校验认证与配置 → 查询已有 `(user_id,request_id)`，不重复生成结果 → 用安全随机源生成结果与赔付 → 持久化不可变结果和待结算状态 → 用回合 ID 调用资产服务，一次提交 `debit=betCoins`、`credit=winCoins` → 成功后标记已结算并向客户端返回。资产调用超时须使用原回合 ID 重试，不能重抽结果；余额不足标记失败，不展示结果。待结算记录由恢复任务对账。新模块不依赖 `hall` Java 包，也不直接修改金币或 Redis 金币缓存。

实现状态：`settle_status=0` 待结算、`1` 已结算、`2` 余额不足。Spin 与单回合查询只在 `1` 时返回矩阵和中奖线；`0` 返回请求号及回合号供客户端继续查询。`state.pendingRequestId` 可帮助重新进入游戏的客户端找回待结算回合。服务端每 5 秒扫描待结算记录，并用相同回合 ID 重试资产调用。

独立模块 HTTP 路由由部署层把 `/api/slots/royal/**` 转发到 `royal-slots` 服务；大厅接口继续到 `hall`。模块使用与大厅相同的 token 校验格式及 `UserContext`，请求头中的 token 不通过客户端透传 userId。服务端子模块骨架端口建议 `18081`，数据库和 Redis 凭据使用环境变量，不复制大厅现有配置中的密码。

历史仅返回当前用户数据，`size` 上限由服务端固定，按 `id DESC` 排序。客户端记录页不计算输赢，只展示接口数据。配置更新仅影响新回合，历史保留当时 `config_version` 与结果快照。

## 7. 测试与人工验收

- 数学配置离线校验与模拟：中奖判定、RTP、最大赔付、溢出边界。
- 幂等并发、余额不足、超额投注、重复点击、超时重试、断线恢复、记录分页。
- Web 与 APK 分别验证首次下载、重试、更新、缓存失效、再次进入；不凭开发预览推断正式包行为。
- 1080×1920 中英文 Cocos 实际截图与高保真对比。
- Java 编译由用户人工执行并反馈；AI 做静态检查和客户端校验。
