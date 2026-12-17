# Cocos Editor 协作约定 / Editor Handoff

## 固定版本 / Fixed Version

本项目固定使用 **Cocos Creator 2.4.11**。所有脚本、Prefab、场景和资源配置必须以该版本为准。不得使用 3.x 的 `import { ... } from 'cc'`、Node API 或序列化格式。

## 分工

- AI 修改 `assets/` 下的 Prefab、脚本、图片和 `.meta`，并执行 JSON、资源引用、UUID、编码等静态校验。
- 需要重启 Cocos Creator、关闭并重新打开 Prefab、刷新资源导入或等待 `library/imports` 缓存更新时，由开发者在编辑器中操作。
- AI 不主动关闭、重启或接管开发者正在使用的 Cocos 编辑器，也不直接编辑 `library/`、`temp/` 或 `build/`。

## 交付说明

- 若源文件已修改，但编辑器仍显示旧内容，明确告知开发者需要执行的人工步骤，例如保存并关闭当前 Prefab、重新打开 Prefab，必要时重启 Cocos Creator。
- 静态校验通过只代表文件和引用有效；未看到刷新后的编辑器画面或运行预览时，不声称视觉验收已通过。
- 开发者完成编辑器操作并提供截图或报错后，AI 继续分析和修正源文件。
