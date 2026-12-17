# 充值弹窗任务拆分 / Deposit Tasks

依据：`.ai/specs/active/slots-deposit-technical.md`  
阶段：14 张无字候选资源与独立 Prefab 已制作；待 Cocos 编辑器预览及客户端接线

| 顺序 | 任务 | 完成条件 |
|---:|---|---|
| 1 | UI 元素分析和无字资源清单 | 已完成；见 `.ai/specs/active/slots-deposit-asset-plan.md`，标明扁平图不可无损提取区域 |
| 2 | 制作与优化资源 | 14 张无字 PNG 与元数据已制作；Cocos 九宫格和视觉验收待完成 |
| 3 | 创建 `DepositPopup.prefab` | 已完成序列化结构；1080×1920，节点大小、坐标和 Sprite 引用可在编辑器直接调整，待编辑器预览 |
| 4 | 制作充值记录视图 | 复用订单数据，替换旧运行时绘制背景和临时 Label；记录项适配中英文 |
| 5 | 客户端代码接线 | `PaymentApi` 复用，订单创建、恢复、二维码、复制、轮询、记录与金币更新均绑定新节点 |
| 6 | 多语言 | `deposit.*` 完整覆盖 zh-CN/en-US；语言切换刷新可见内容 |
| 7 | 大厅入口切换 | Deposit 和金币 `+` 指向新弹窗；Withdraw 保持独立待实施，不再打开充值页 |
| 8 | 联调与视觉验收 | 用真实服务端数据覆盖全状态；编辑器与运行时截图对比高保真图，运行 Prefab/编码检查 |

## 分工与门禁

- 旧 `RechargePopup` 已删除；充值入口使用独立的 `DepositPopup`。
- 第 1–2 项必须先完成；切图不可裁出带字、带背景污染的假透明资源。
- Cocos 编辑器刷新、重启或缓存再生成由用户手工操作；AI 不修改 `library/`、`temp/`。
- Java/Maven 编译仍由用户手工确认；本次充值 UI 改造预计不改 Java。
