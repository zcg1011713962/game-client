---
name: ui-visual-validation
description: 对照高保真设计稿检查 UI 切图与 Cocos Prefab 实际预览，找出尺寸、层级、状态和文字差异；适用于视觉交付前验收。
---

# UI Visual Validation / UI 视觉校验

准备同一设计分辨率下的高保真稿和 Cocos 预览截图。若无运行截图，先检查资源和 Prefab 静态属性，并明确标出尚未验证的运行效果。

- 对齐参考图与实际截图，逐项比较外框、标题、按钮、卡片、金币、状态图层、间距、字体和遮挡关系。
- 分别检查可领取、已领取、未解锁、加载中状态，以及中文和英文文案；不要用参考图的示例奖励数值替换服务端真实数据。
- 核对 PNG 的透明边界、目标节点宽高、锚点、局部坐标和 Sprite `CUSTOM` 模式。发现异常放大时先检查赋图后节点尺寸是否被重置。
- 记录具体节点路径、预期与实际差异、修复建议和验证结果。修复后重新截图比较，不以 JSON 结构校验代替视觉验收。
- 最终报告列明已验证的状态和需要人工在 Cocos 中确认的状态。
- 可用 `.ai/tools/ui-pipeline/rebuild_preview.py`、`compare_images.py` 和 `validate_assets.py` 做资源与平面布局预检；它们不能代替 Cocos 实际预览。
