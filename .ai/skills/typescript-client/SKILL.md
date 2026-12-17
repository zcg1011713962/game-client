---
name: typescript-client
description: 维护 Cocos Creator TypeScript 客户端逻辑时检查异步节点生命周期、资源类型、日志和多语言文本。
---

# TypeScript Client Skill

- Follow the existing Cocos TypeScript style.
- Guard destroyed nodes and asynchronous callbacks.
- Do not instantiate a null prefab or assign a non-SpriteFrame to `cc.Sprite.spriteFrame`.
- Log actionable context at resource/network boundaries.
- Keep user-facing text localized.
