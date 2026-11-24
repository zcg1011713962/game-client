# Game Client / Game Server 功能文档

> 当前版本已移除牌九和五子棋，本文中对应的历史章节仅作为迁移记录；后续大厅将承载多语言和 Slots 游戏入口。

## 1. 项目概览

game-client 是 Cocos Creator 客户端，负责登录、大厅、充值、牌九、五子棋和 WebSocket 通信。

game-server 是 Java Spring Boot 服务端，由 Common、Gateway、Hall、PaiJiuServer、GomokuServer 组成。

通信链路：

    Client -> Gateway -> Hall
                    -> PaiJiuServer (gameCode=paijiu)
                    -> GomokuServer (gameCode=gomoku)

## 2. 客户端

### 登录和加载

目录：assets/scene、assets/scripts/login、assets/scripts/loading。

功能包括游客登录、邮箱登录入口、用户协议、登录状态保存、加载场景和资源加载。

主要类：Login、LoginRes、UserData、AgreementCheck、Loading。

### 大厅

目录：assets/hall/scripts、assets/hall/bundle。

功能包括玩家信息、金币和房卡、签到、每日奖励、游戏分类、游戏卡片、匹配弹窗、战绩中心、邮件、房间创建/加入、商城和底部导航。

主要类：HallUIManager、HallMainManager、HallGameCard、HallTopBar、HallBottomBar、HallRes。

游戏卡片字段：id、gameCode、gameType、title、desc、online、tag、cover、bgAsset、buttonAsset、enabled、matchEnabled、roomEnabled。

enabled、matchEnabled、roomEnabled 同时支持布尔值和 1/0。

### 充值

目录：assets/recharge/scripts、assets/recharge/bundle。

预制体：RechargePopup、RechargeHistoryItem。

支持 USDT-TRC20 充值、OKX 收款地址、二维码、支付状态轮询和充值历史。

主要接口：

    POST /api/payment/create
    GET  /api/payment/status
    GET  /api/payment/history

主要类：RechargePopup、PaymentApi、ShopRes、RechargePanelStyle。

### 牌九

目录：assets/paijiu/scripts、assets/paijiu/bundle。

支持房间创建、加入、离开、坐下、准备、抢庄、下注、发牌、开牌、牌型计算、单局结算、房间结算、资产变化和战绩详情。

主要目录：pj/room、pj/card、pj/chip、pj/banker、pj/record、pj/net。

### 五子棋

目录：assets/gomoku/scripts、assets/gomoku/bundle。

预制体：GomokuTable、GomokuPlayerInfo、GomokuStone、GomokuResultPopup。

支持匹配、服务端分配黑白棋、服务端状态同步、落子校验、最后一手标记、动态回合提示、服务端倒计时、悔棋次数、认输、和棋、结算、返回大厅、继续匹配和机器人对局。

客户端命令：

    GOMOKU_MATCH
    GOMOKU_MATCH_RESULT
    GOMOKU_START
    GOMOKU_MOVE
    GOMOKU_STATE
    GOMOKU_FINISH
    GOMOKU_LEAVE

GomokuTable 使用服务端下发的 turnStartedAt 和 turnTimeoutSeconds 计算倒计时，切换后台后恢复时会重新校准。

## 3. 客户端网络层

公共网络目录：assets/scripts/net。

主要类：GameNet、GameCode、NetMsg。

游戏代码：

    HALL
    PAIJIU
    GOMOKU

WsClient 将五子棋 GOMOKU_* 消息转成客户端系统事件，再由 HallUIManager 和 GomokuTable 处理。

## 4. 服务端模块

### Common

目录：game-server/common。

提供公共请求/响应对象、命令协议、用户模型、JWT、JSON、Redis、结算 DTO、房间 DTO 和牌九 DTO。

公共 Redis 配置类：game.common.config.CommonRedisConfig。

### Gateway

目录：game-server/gateway。

负责 WebSocket 接入、用户认证、会话绑定、按 gameCode 路由到 Hall、PaiJiuServer 和 GomokuServer，并把业务推送返回客户端。

主要类：GatewayApplication、WebSocketFrameHandler、GameClient、GomokuClient、SessionManager。

### Hall

目录：game-server/hall。

负责登录、大厅游戏配置、Banner、房间 HTTP 接口、邮件、商城、支付、充值历史、牌九结算查询和机器人缓存。

主要 Controller：LoginController、HallGameConfigController、RoomController、MailController、ShopController、PaymentController、SettleRecordController。

MyBatisX-Generator 模型位于 game.hall.mybatis.domain、mapper、service。

主要 db_ 表：db_user、db_user_bag、db_config、db_hall_payment_order、db_settle_record、db_gomoku_bot。

### PaiJiuServer

目录：game-server/PaiJiuServer。

负责牌九房间、入座、准备、抢庄、下注、发牌、开牌、单局结算、房间总结算和资产推送。

### GomokuServer

目录：game-server/GomokuServer。

负责五子棋匹配、房间、黑白棋分配、落子校验、棋盘广播、五连判断、超时判负、认输、机器人和结算。

默认端口 19093。

默认配置：

    gomoku.port: 19093
    gomoku.turn-timeout-seconds: 30
    gomoku.bot.enabled: true

主要类：GomokuRoom、GomokuRoomManager、GomokuMatchHandler、GomokuMoveHandler、GomokuLeaveHandler、GomokuTimeoutService、GomokuBotService、GomokuBotProfileService。

## 5. 五子棋流程

匹配流程：

    GOMOKU_MATCH
    -> 创建或加入房间
    -> 从 Redis 选择启用机器人
    -> GOMOKU_MATCH_RESULT
    -> GOMOKU_START

落子流程：

    GOMOKU_MOVE
    -> 校验用户、回合、坐标和空位
    -> 更新棋盘
    -> GOMOKU_STATE
    -> 五连则 GOMOKU_FINISH
    -> 未结束则机器人落子

超时流程：

服务端记录 turnStartedAt，每秒检查当前回合。超过配置时限后，当前玩家判负，推送 GOMOKU_FINISH，并清除房间映射。

机器人评分包括成五、拦截成五、活四、冲四、活三、活二，以及周围两格候选点和对手最佳反击搜索。

## 6. 机器人数据

Hall 使用生成的 DbGomokuBot Mapper 查询 db_gomoku_bot，并写入 Redis 键 gomoku:bot:list。

GomokuServer 不访问数据库，只通过 StringRedisTemplate 读取纯 JSON 字符串，再使用 fastjson2 解析。

机器人资料包括 id、nickname、avatar、rankName、difficulty。Redis 无数据时使用默认机器人。

## 7. 支付流程

    /api/payment/create
    -> Hall 创建订单
    -> 获取 OKX deposit address
    -> 返回地址和二维码
    -> 客户端轮询 /api/payment/status
    -> 服务端确认到账
    -> 更新订单并增加金币

OKX 密钥只应存放在服务端安全配置，不能写入客户端和文档。

## 8. 运行顺序

建议顺序：

    Redis
    MySQL
    Hall
    PaiJiuServer
    GomokuServer
    Gateway
    Cocos Creator Client

Hall 启动后会刷新五子棋机器人 Redis 缓存。

## 9. 重要配置文件

客户端：

    assets/scripts/config/Config.ts
    assets/scripts/net/GameNet.ts

服务端：

    game-server/hall/src/main/resources/application.yml
    game-server/gateway/src/main/resources/application.yml
    game-server/PaiJiuServer/src/main/resources/application.yml
    game-server/GomokuServer/src/main/resources/application.yml

重点检查 Gateway 地址和端口、MySQL、Redis、五子棋回合时限、机器人开关和 OKX 配置。

## 10. 预制体规范

战绩弹窗节点：

    HallRecordPopup
    ├─ RecordBg
    ├─ TitleBg
    ├─ BtnBack
    ├─ Tabs/TabAll/Label
    ├─ Tabs/TabPaiJiu/Label
    ├─ ListView/View/Content
    ├─ EmptyLabel
    └─ FooterTip

战绩项节点：

    HallRecordItem
    ├─ Bg
    ├─ GameIcon
    ├─ GameNameLabel
    ├─ RoomLabel
    ├─ TimeLabel
    ├─ ResultLabel
    ├─ AmountLabel
    └─ ArrowLabel

充值和五子棋主要使用切图加预制体，代码负责数据填充、状态切换、事件和网络消息。

## 11. 已知限制

- 当前文档基于源码和资源结构检查，未替代完整 Maven 构建和真实服务器联调。
- Cocos 预制体修改后需要重新打开编辑器检查节点路径、组件和 SpriteFrame。
- 多 Gateway 部署时应重点验证房间消息能到达双方连接。
- 机器人若需要更高棋力，可继续增加搜索深度、禁手和开局库。
- 支付密钥必须使用安全配置管理。

## 12. 调试清单

客户端：检查 bundle、节点路径、SpriteFrame、ScrollView.content、BlockInputEvents 和 gameCode。

Gateway：检查业务服连接、gameCode 路由、会话绑定和推送回传。

Hall：检查 MySQL、Redis、Mapper 扫描、机器人缓存和支付订单状态。

五子棋：检查房间号、黑白棋分配、turnUserId、turnStartedAt、机器人资料和结算后房间清理。
