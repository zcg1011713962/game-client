---
name: ui-element-analysis
description: 分析已确认 UI 设计稿，形成可实现的 Cocos 节点、图层、尺寸、坐标和状态清单；适用于切图或制作 Prefab 之前。
---

# UI Element Analysis / UI 元素分析

读取设计稿、对应原型、`.ai/context/project.md` 与界面布局文档。先确认设计稿像素尺寸和 Cocos 设计分辨率，再统一换算坐标。

- 逐项区分底板、独立装饰、可点击区域、动态文字、图标、状态图层和纯示意内容。明确父子层级及遮挡顺序。
- 为每个资源建立清单：资源名、来源、目标 PNG 尺寸、非透明内容边界、Prefab 节点路径、节点宽高、锚点、局部坐标、显示状态。
- 对重复卡片给出统一模板；对跨列卡片单独列尺寸。说明 Default、Available、Claimed、Locked 等状态由哪些层切换。
- 标记无法从扁平设计图无损取得的元素；交给 `ui-alpha-extraction` 重建，不把背景一起裁进去。
- 可用 `.ai/tools/ui-pipeline/detect_elements.py` 生成候选框；候选框只是辅助分析，不能直接视作独立资源。
- 先核对清单与脚本依赖的节点路径，再交给切图和 Prefab 阶段。缺少元素、尺寸或状态定义时补齐分析记录。
