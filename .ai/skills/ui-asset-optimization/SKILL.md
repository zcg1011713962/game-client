---
name: ui-asset-optimization
description: Read the project UI asset standard and optimize Cocos UI PNGs, sliced resources, and Prefab inputs against real node sizes and visual quality gates.
---

# UI Asset Optimization

本 Skill 不重复定义项目资源标准。执行时必须读取项目 Context，并严格按 Context 中的标准工作。

## 1. 必须读取的上下文

执行任务前必须读取：

- `AGENTS.md`（如果项目存在）。
- 项目 UI 资源标准：本项目为 `.ai/context/ui-asset-standard.md`；若项目使用 `knowledge/standards/ui-asset-standard.md`，读取该路径。
- 当前项目设计分辨率配置。
- 已有公共预制体及资源规范。
- 当前任务的 UI 设计图和资源清单。

如果标准文件不存在，报告缺失，不得自行假定项目标准。

## 2. 触发条件

以下任务必须执行本 Skill：

- UI 图片裁剪或高清素材导入。
- 公共按钮、弹窗底板或九宫格资源制作。
- PNG 尺寸优化或纹理内存优化。
- 预制体生成或 UI 资源重构。

## 3. 执行流程

### Step 1：分析原始素材

识别原始图片尺寸、素材用途、纹理复杂度、宽高比、透明区域、半透明光效、固定装饰区域、可拉伸区域、实际节点尺寸和最大目标渲染尺寸。

禁止直接根据原图尺寸决定最终 PNG 尺寸。

### Step 2：选择渲染类型

根据资源特征选择：

- `SIMPLE`：图标、封面、装饰、复杂纹理。
- `SLICED`：满足九宫格条件的按钮、面板、边框。
- `FILLED`：适合填充显示的进度类资源。
- `Label`：动态文字。
- 程序绘制：适合程序实现的简单纯色元素。

禁止强制将所有资源转换为九宫格。

### Step 3：分析拆分需求

如果素材同时包含可拉伸背景和不可拉伸装饰，优先分析是否可以拆分为多个独立资源。无法从原图无损恢复的区域必须报告，未经授权不得调用生图模型补全。

### Step 4：生成候选资源

- `SIMPLE` 素材：生成合理的等比缩放候选版本。
- `SLICED` 素材：生成合理的九宫格中心区域优化候选版本。
- 透明素材：裁剪无意义透明区域并记录偏移。
- 纯色和模糊素材：尝试低分辨率纹理或程序绘制。

禁止无意义放大原始素材。

### Step 5：执行视觉验收

调用 `ui-visual-validation` Skill。对所有候选资源执行：

- 相同目标尺寸渲染比较。
- SSIM 检测。
- 局部纹理检查。
- 颜色偏差检查。
- 透明边缘检查。
- 宽高比检查。
- 九宫格拉伸检查。
- 资源完整性检查。

不允许仅凭整体 SSIM 判定资源合格。缺少必要检测工具时必须报告，不得伪造检测结果。

### Step 6：选择最优资源

过滤所有视觉验收失败的候选资源。在合格资源中优先选择：

1. 满足所有布局尺寸要求。
2. 预计纹理内存最小。
3. PNG 文件体积合理。
4. 公共复用能力更强。
5. 资源维护成本更低。

如果所有候选资源均不合格，保留原始合格素材。

### Step 7：生成资源配置

输出最终 PNG 尺寸、推荐节点尺寸、Sprite Type、Size Mode、Node Scale、Anchor、九宫格边界、透明区域偏移、最小及最大节点尺寸和预计纹理内存。配置必须兼容 Cocos Creator 2.4.11。

### Step 8：生成验收报告

必须输出：

- `asset_manifest.json`
- `optimization_report.json`
- `quality_report.json`
- `comparison.png`

对于九宫格资源额外输出 `stretch_min.png`、`stretch_default.png` 和 `stretch_max.png`。

报告必须记录候选资源、失败原因、最终选择理由和内存节省比例。

### Step 9：交付预制体生成器

只有通过资源质量门禁后，才允许将最终素材及配置交给 `cocos-prefab-generator` Skill。保留原始高清资源，不得覆盖现有正式资源，除非得到授权或符合项目明确的更新流程。

## 4. 强制约束

- 禁止统一使用固定 PNG 倍率。
- 禁止统一要求 PNG 大于节点尺寸。
- 禁止非等比拉伸精细装饰。
- 禁止破坏九宫格边框。
- 禁止未经授权重绘。
- 禁止降低质量标准以通过检测。
- 禁止使用原图作为重组底图掩盖资源缺失。
- 禁止未经测试标记为通过。
- 禁止使用 Cocos Creator 3.x 专属 API。

## 5. 失败处理

自动优化最多尝试三轮。超过三轮仍不合格：

- 停止继续优化。
- 保留上一版本合格素材。
- 输出失败原因。
- 提供人工处理建议。

不得无限循环生成或修改素材。
