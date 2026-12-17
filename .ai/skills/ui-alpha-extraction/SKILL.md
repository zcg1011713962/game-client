---
name: ui-alpha-extraction
description: 为扁平设计稿中无法直接无损切出的游戏 UI 元素制作透明 PNG，并检查边缘质量；适用于透明抠图、补全或独立重建。
---

# UI Alpha Extraction / UI 透明元素提取

先读取 `ui-element-analysis` 标出的目标元素和遮挡情况，并查看原图。已有完整透明源时交给 `ui-lossless-slicer`；源图被背景污染或内容不完整时，应作为重建资源处理。

- 图像生成或编辑使用可用的 imagegen 工具，明确要求透明背景、无字、独立元素和目标宽高比。不要从扁平截图直接裁出带底图的矩形冒充透明素材。
- 保持已有产品风格与元素轮廓，不附带其他 UI、文字或不相关装饰；输出 PNG 到项目资源目录。
- 检查 alpha 通道、非透明包围盒、边缘杂色、暗边和大面积无效透明边距。重建件需标明不是原图无损切片。
- 对纯色背景可使用 `.ai/tools/ui-pipeline/extract_alpha.py`；只需清除边缘连通背景时使用 `remove_background.py`。复杂背景仍用 imagegen 重建。
- 记录实际 PNG 尺寸与建议的 Cocos 节点尺寸；节点尺寸不等于整张原图像素尺寸。
- 将资源交给 `ui-visual-validation` 对照设计稿检查。
