# AI Change Checklist / AI 修改检查清单

## Before Change / 修改前

- [ ] Read the relevant Context and Skill documents.
- [ ] Search existing references with `rg`.
- [ ] Identify the exact scene, prefab, script and asset scope.
- [ ] Record files that must not be changed.
- [ ] Confirm whether the task changes protocol, persistence or localization.

## During Change / 修改中

- [ ] Preserve user changes and unrelated files.
- [ ] Use `apply_patch` for source edits.
- [ ] Keep node names and public script bindings stable unless explicitly requested.
- [ ] Do not edit generated `library`, `temp` or `build` files.
- [ ] Use `Label` for translatable text.

## After Change / 修改后

- [ ] Parse changed Prefabs as JSON.
- [ ] Check asset and node references.
- [ ] Check TypeScript encoding and BOM.
- [ ] Search for stale references to removed files/nodes.
- [ ] Report changed files and known limitations.
- [ ] Leave runtime/editor verification to the developer when required.
