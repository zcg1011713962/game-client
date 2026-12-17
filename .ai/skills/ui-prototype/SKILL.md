---
name: ui-prototype
description: 将已确认的游戏功能需求转换为可评审的低保真原型、交互流程和界面状态；适用于进入高保真 UI 设计之前。
---

# UI Prototype Skill / UI 原型设计技能

## Purpose / 目的

把 PRD 转换成可评审的低保真原型和高保真 UI 设计说明，再进入 Prefab 制作。

## Required Outputs / 必须产出

- 页面布局图 / Layout wireframe
- 节点结构 / Node hierarchy
- 交互流程 / Interaction flow
- 全部状态 / All UI states
- 中文与英文布局检查 / Localization layout check
- 原型评审记录 / Review notes

## State Checklist / 状态清单

每个活动弹窗至少设计：

- Default / 默认状态
- Available / 可领取状态
- Claimed / 已领取状态
- Locked / 未解锁状态
- Loading / 加载状态
- Empty / 空数据状态
- Error / 错误状态
- Completed / 活动完成状态

## Design Rules / 设计规则

- 低保真原型先确认布局和操作，不先绑定最终图片。
- 高保真设计再确定颜色、字体、阴影、边框和切图区域。
- 所有可翻译文字必须由 `Label` 承载。
- 图片内置文字必须提供多语言图片，或改成独立 Label。
- 原型中的每个交互控件必须能对应到一个 Prefab 节点。
- 原型评审通过后才进入技术设计和编码。

## Review Gate / 评审门禁

未完成以下确认，不进入下一阶段：

- [ ] 功能流程已确认
- [ ] 节点布局已确认
- [ ] 中文/英文排版已确认
- [ ] 所有状态已覆盖
- [ ] 资源切图清单已确认
