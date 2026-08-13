# delivery-manifest.md — 已弃用（DEPRECATED）

> ⚠️ **本文件自 v0.7（2026-08-13）起已弃用**。
> 替代文件：[`package-manifest.json`](./package-manifest.json)（同目录）。
>
> **迁移指引**：
> - 旧 Markdown 引用方 → 改用 `package-manifest.json` 的 JSON 字段，键名一一对应：
>   - `name` / `version` / `updated`
>   - `skills[]` → `skills[]`（同名字符串数组）
>   - `shared_resources.*` → 移到顶层 JSON 字段（如 `shared.workflow`、`shared.templates`）
>   - `runtime_compatibility` → 顶层 `runtime` 对象
> - 解析逻辑示例（Node.js）：
>   ```js
>   const manifest = require('./shared/templates/package-manifest.json');
>   console.log(manifest.version, manifest.skills.length);
>   ```
>
> **保留本文件 2 个版本周期（v0.7、v0.8），v0.9 起彻底删除。**
> 有疑问见 SUITE-MANIFEST.yaml → shared_resources.templates 或开 issue。