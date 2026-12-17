# 充值弹窗元素分析 / Deposit Asset Plan

设计分辨率：1080×1920（`settings/project.json`）。视觉参考：`.ai/prototypes/slots-deposit-high-fi.png`，916×1717，仅用于风格与布局比对。

## 已制作的无字候选资源

资源位于 `assets/recharge/bundle/recharge/deposit/`。逐张来源、Alpha 裁剪、纹理尺寸、节点尺寸和预计 RGBA8888 内存见 `.ai/prototypes/deposit-assets/asset_manifest.json`。原始生成图保存在 `.ai/prototypes/deposit-assets/source/`。本轮共 14 张无字候选素材。

| 资源 | 目标节点 | 节点尺寸 | 渲染方式 |
|---|---|---:|---|
| `panel_deposit_background.png` | `Panel/Background` | 1000×1794 | SIMPLE，等比显示 |
| `decor_deposit_header.png` | `Panel/Header/Decoration` | 960×303 | SIMPLE，等比显示 |
| `card_deposit_amount_normal.png` | 六个金额卡普通态 | 290×120 | SLICED，四角固定 |
| `card_deposit_amount_selected.png` | 六个金额卡选中态 | 290×120 | SLICED，四角固定 |
| `btn_deposit_gold_normal.png` | 创建订单按钮 | 920×110 | SLICED，须在 Cocos 验证九宫格边界 |
| `btn_deposit_purple_normal.png` | 查看记录按钮 | 920×105 | SLICED，须在 Cocos 验证九宫格边界 |

这些是参照高保真风格重新生成的**独立新图**，不是从扁平母版无损切下；不宣称与母版像素一致。资源没有内置文字。`comparison.png` 只检查透明度、层级和大致缩放，未作为最终界面截图。

## 复用与节点实现

| 节点 | 处理 |
|---|---|
| `Header/WalletIcon` | 复用现有 `assets/recharge/bundle/recharge/walletIcon.png`，不改源文件 |
| `PaymentSection/QRFrame/WaitingImage` | 使用无字沙漏图 `icon_deposit_wait.png`，说明文字为独立 Label；真实二维码使用订单 `qrRows` |
| `Mask`、`TitleLabel`、金额与金币数量、倒计时、地址、状态 | 使用 Cocos 节点与 Label，不切图 |
| `Header/CloseButton`、`RateSummary/CoinIcon` | 复用已有公共图标 |
| `NetworkBadge` | 复用金额卡普通态作为底板；网络名称为 Label |
| `RateSummary/Background`、`OrderSummary/Background`、`Notice/Background` | 共用 `bar_deposit_info.png`，SLICED |
| `AddressCard/Background`、`QRFrame` | 独立无字资源已制作 |
| 复制地址、历史记录、警告、选中勾图标 | 独立无字资源已制作；按钮文字独立 Label |
| 充值记录条目 | 在后续 Prefab 阶段制作，不使用旧运行时绘制底板 |

### 尺寸修订

金额卡以 **290×120** 的 SLICED 节点显示，保留四角与边缘；Cocos 里还需确认选中态光晕没有异常拉伸。标题装饰约 960×303，节点高度比技术草案的 225 更大，Prefab 中需检查与比例条的间距。

## Prefab 组装结果与下一门禁

`assets/recharge/bundle/prefabs/DepositPopup.prefab` 已包含 1080×1920 根节点、85 个可编辑节点、37 个 Sprite 和 27 个 Label。`prefab-static-preview.png` 是按序列化节点重组的静态预检图，不能替代 Cocos Editor 实际渲染。当前 Prefab 未挂载支付脚本，按钮事件与服务端数据仍待下一阶段接线。

在 Prefab 引用这些资源前，须补齐底板与图标，配置按钮九宫格边界，预览中文和英文，并在 Cocos 实际渲染截图上比对设计稿。编辑器资源刷新由用户执行；不修改 `library/` 或 `temp/` 缓存。
