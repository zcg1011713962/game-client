# Game Client Context

## Project
- Engine: Cocos Creator 2.4.11

## 固定编辑器与运行时 / Fixed Editor and Runtime

- Cocos Creator version is fixed at **2.4.11**. Do not use Cocos Creator 3.x APIs, component syntax, or asset serialization formats.
- Scripts use the Cocos 2.4 global API (`cc`, `cc._decorator`, `cc.Component`, `cc.Node`, `cc.Label`, `cc.Sprite`).
- Prefabs and scenes must remain compatible with Cocos Creator 2.4.11 serialization.
- After changing scripts, Prefabs, or assets, the developer must refresh/reopen Prefabs in Cocos so `library/imports` can be regenerated.
- AI must not edit `library/`, `temp/`, or `build/` caches directly.
- Language: TypeScript
- Root: `game-client`
- Main content: `assets/`
- Runtime import/cache directories such as `library/` are generated artifacts and must not be edited manually.

## Rules
- UI text must use `cc.Label` and the localization system; do not bake translatable text into images.
- Prefabs are edited under `assets/`; verify JSON and references after changes.
- Keep changes scoped to the requested module and preserve existing user edits.
- Use English identifiers and error messages in code.

## Validation
- Run the prefab validator before handing off UI changes.
- Run TypeScript/build checks before handing off code changes.

## Current Runtime Flow / 当前运行流程

1. `assets/scene/loading.fire` loads base resources and switches to the target scene.
2. `assets/scene/login.fire` handles login and stores user/session data.
3. `assets/scene/hall.fire` opens the lobby and initializes hall UI.
4. Hall HTTP calls use `assets/scripts/util/Http.ts` and websocket traffic uses `assets/scripts/net/`.

## Client Module Map / 客户端模块

- `assets/scripts/common`: shared UI, countdown and common entities.
- `assets/scripts/config`: runtime configuration.
- `assets/scripts/i18n`: localization (`I18n`, `LocalizedLabel`).
- `assets/scripts/login`: login and user data.
- `assets/scripts/loading`: scene/resource loading.
- `assets/scripts/net`: HTTP/WebSocket protocol clients.
- `assets/hall`: hall scenes, bundles, prefabs and UI resources.
- `assets/recharge`: recharge-specific resources and UI.

## Bundle and Resource Rules / Bundle 与资源规则

- Runtime resources must be loaded through their declared bundle path.
- Do not reference `library`, `temp`, or `build` as source assets.
- A deleted or renamed asset requires a repository-wide reference search before removal.

## Project-Specific Context / 项目专属上下文

- Hall layout rules are documented in `.ai/context/hall-layout.md`.
- Stable UI layout knowledge belongs in `context`; reusable procedures belong in `skills`.
- Cocos Editor 人工操作和 AI 文件修改的分工见 `.ai/context/cocos-editor-handoff.md`。
- UI 资源先确定 Prefab 节点尺寸，再按节点比例输出紧凑的导入 PNG；原始高清母版单独保留，具体执行见 `ui-lossless-slicer` 与 `cocos-prefab-generator` Skill。
