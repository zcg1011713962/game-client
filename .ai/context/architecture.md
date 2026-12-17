# Client Architecture

## Major Areas
- `assets/hall`: lobby UI, banners, tabs, game cards, common UI.
- `assets/scripts`: shared runtime, loading, networking and utilities.
- `assets/**/prefabs`: serialized Cocos prefabs.
- `assets/**/bundle`: bundle-scoped resources and prefabs.

## Change Flow
1. Find the scene/prefab and its controller script.
2. Search all references before renaming or deleting a node/resource.
3. Update prefab and TypeScript together.
4. Validate JSON, asset references and TypeScript compilation.
