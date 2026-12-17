# UI Pipeline 工具

九个命令行工具使用 Python 3.10+ 标准库，无第三方依赖。运行 `python .ai/tools/ui-pipeline/<script>.py --help` 查看参数。PNG 读写支持非隔行的 8 位灰度、RGB、RGBA 和索引色；其他格式会明确报错。输出文件默认不覆盖，需覆盖时加 `--force`。

推荐顺序：

1. `detect_elements.py input.png candidates.json`：从透明图寻找连通区域候选。扁平图可加 `--background RRGGBB`，结果必须人工核对。
2. `crop_lossless.py input.png element.png --box 左,上,右,下`：只复制原像素，不恢复遮挡区域；近乎不透明的裁片默认拒绝，确认没有混入底图后才使用 `--allow-opaque`。
3. `extract_alpha.py input.png output.png --background RRGGBB` 或 `remove_background.py input.png output.png`：前者按颜色提取 alpha，后者只移除与画布边缘连通的背景。复杂背景应重新制作独立素材。
4. `generate_manifest.py assets_dir manifest.json --layout layout.json`：生成资源与节点清单。可省略布局文件，但此时坐标均为 0，需在使用前补全。
5. `detect_nine_slice.py element.png suggestion.json`：输出中心可拉伸区域的候选边距，须在 Cocos 中检查。
6. `rebuild_preview.py manifest.json preview.png --state available`：按 1080×1920 画布和节点坐标重组平面预览。
7. `compare_images.py reference.png preview.png --output diff.png --report metrics.json`：尺寸必须相同；必要时显式添加 `--resize-nearest`。
8. `validate_assets.py manifest.json --report validation.json`：检查文件、PNG、透明边界、尺寸、节点属性和宽高比。

`layout.json` 按 PNG 文件名（不带扩展名）指定节点，例如：

```json
{
  "signin_coin": {
    "path": "Panel/DayList/DayItem01/RewardIcon",
    "x": -95,
    "y": -30,
    "width": 126,
    "height": 112,
    "anchor": [0.5, 0.5],
    "z": 4,
    "state": "default",
    "kind": "sprite"
  }
}
```

坐标采用 Cocos 的父节点中心原点、Y 轴向上。清单 `version` 为 1，元素记录 `name`、相对 `file`、`image_size`、`content_bbox`、可选 `source_bbox`、`node`、`state` 和 `kind`。预览工具是平面合成器，不渲染 Cocos Label、Button 材质、九宫格或特效；最终效果仍须在 Cocos 中截图比较。
