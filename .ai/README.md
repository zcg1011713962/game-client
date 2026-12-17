# AI Engineering Guide / AI 工程指南

本文档体系采用 **中文说明 + English technical terms**。

## Directory Ownership / 目录职责

| 目录 | 唯一职责 |
| --- | --- |
| `.ai/skills/` | 项目 Skill 的唯一入口；包括用户确认的保真切图规范、UI 流程及 Cocos 开发规范。新增或修改 Skill 只放这里。 |
| `.ai/` | 项目 Skill、Context、PRD/SDD、原型、技术设计、任务和 Harness 检查脚本的统一入口。 |
| `.ai/tools/ui-pipeline/` | 可执行的 PNG 分析、切图、透明处理、重组与校验工具；工具说明见 `.ai/tools/ui-pipeline/README.md`。 |

UI 工作顺序：读取 `.ai/context` 与 `.ai/prototypes` → 按 `.ai/skills` 中相关规范分析、切图、生成 Prefab → 调用 `.ai/tools/ui-pipeline` 辅助处理 → 使用 `.ai/harness` 和 Cocos 实际预览验收。用户最新确认的设计图与明确指令优先于旧示例。

## Language Policy / 语言规范

- 设计说明、开发规范、任务描述使用中文。
- 类名、方法名、变量名、目录名、Prefab 节点名使用英文。
- API path、JSON field、database column 保持代码中的原始英文。
- 常用技术词保留英文，例如 `Prefab`、`SpriteFrame`、`Label`、`MyBatis`、`Gateway`。
- 错误信息和日志统一使用英文，便于检索和跨团队协作。

## Document Format / 文档格式

首次出现的技术概念可使用：

> 中文名称（English Term）

后续直接使用 English Term。

## Complete AI R&D Flow / 完整 AI 研发流程

1. 原始需求 / Raw Requirement
2. 需求分析 / Requirement Analysis：补充业务规则并生成 PRD
3. 产品原型设计 / Product Prototype：低保真布局、页面和交互流程
4. 原型评审 / Prototype Review：人工确认功能和操作流程
5. UI/UX 设计 / UI/UX Design：高保真效果图和全部界面状态
6. UI 设计评审 / Visual Review：人工确认视觉效果
7. 技术设计 / Technical Design：数据库、API、Prefab 节点结构
8. 任务拆分 / Task Breakdown：生成 `TASKS.md`
9. 并行生产 / Parallel Production：客户端、服务端和美术资源
10. 前后端联调 / Integration：接口、交互、动画和业务状态
11. 自动化测试 / Harness Validation：质量检查和问题反馈
12. 人工验收与发布 / Acceptance and Release
