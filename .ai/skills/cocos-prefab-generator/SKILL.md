---
name: cocos-prefab-generator
description: 按已确认的 UI 元素清单和透明资源构建 Cocos Creator 2.4.11 Prefab，写入节点尺寸、坐标、组件及资源绑定；适用于新建或修改可视 Prefab。
---

# Cocos Prefab Generator / Cocos 预制体生成

先读取 `.ai/context/project.md`、对应布局文档和 `ui-element-analysis` 的节点资源表。以 1080×1920 设计分辨率创建最终可编辑节点，不用运行时代码补齐整张界面的布局。

- 在 Prefab 中设置每个节点的名称、父子层级、锚点、宽高、局部坐标、可见状态和组件。Sprite 使用有效 SpriteFrame 与 `CUSTOM` 尺寸；多语言文字使用独立 Label。
- 先定节点目标宽高和屏幕中的视觉占比，再确定图片导出尺寸。图片按节点宽高比制作或等比裁切，避免靠 `CUSTOM` 非等比拉伸。检查图片 Alpha 可见边界，防止节点尺寸正确但按钮、图标仍显得过小；导入图通常控制在节点显示尺寸的约 1～2 倍，特殊资源单独说明。
- Label 使用明确宽高；短文案使用 `SHRINK`，长文案设置边界和换行。多语言切换只更新文本，不改变主布局。
- 对按钮设置点击范围与事件；对重复卡片使用一致的节点结构。状态层默认状态和服务端驱动的切换规则必须明确。
- 删除或重命名节点前用 `rg` 检查 TypeScript 引用；默认隐藏的状态节点应保留供脚本访问。
- 优先用 Cocos Editor 创建与绑定。不得猜测资源 UUID，不得直接修改 `library/import`、`temp` 或 `build`。修改序列化 JSON 时只使用同版本现有模板并校验全部引用与唯一 fileId；出现编辑器卡死或 SpriteFrame 类型错误时停止并回退。
- 修改 JSON 后核对所有 `__id__`、父子与组件引用，避免 `object already destroyed` 和无效 SpriteFrame。不可复用已经销毁的节点。
- 赋图后再次核对节点尺寸，避免原 PNG 像素尺寸覆盖设计尺寸。Prefab 打开时就应具有可检查的布局；运行时代码只填数据和状态。
- 使用 `.ai/tools/ui-pipeline/generate_manifest.py` 生成资源节点表；九宫格边距可参考 `detect_nine_slice.py`，但必须在 Cocos 中验证拉伸结果。
- 运行 `.ai/harness/validate-prefabs.ps1`、`.ai/harness/check-encoding.ps1`，并按 `ui-visual-validation` 对照实际 Cocos 预览。报告未完成的编辑器或运行验证。
