# Changelog

所有显著变更记录在此文件。格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
本仓库遵循 [语义化版本 2.0.0](https://semver.org/lang/zh-CN/)。

## [Unreleased]

> 尚未发布的变更集中在此处。发布时把 "Unreleased" 标题替换为版本号 + 日期，并新增新的 Unreleased 段。

## [v0.8.0] - 2026-09-20

> 配套 git tag: `v0.8.0`。
> 配套 GitHub Release: [v0.8.0](https://github.com/HotlLabs/product-design/releases/tag/v0.8.0)。

### Changed
- `SUITE-MANIFEST.yaml` `version` 字段从 `0.7` → `0.8`，`updated` 从 `2026-08-13` → `2026-09-20`。
- `README.md` 顶部恢复 License / Version / Skills 三枚 badge（v0.7 推送时的同步补丁在源目录清空后被覆盖，本次随 v0.8 一起重新同步）。
- `shared/templates/delivery-manifest.md` 弃用 stub 恢复（源目录在 v0.7 后清理时删除了该 stub，v0.8 重新补回，保留到 v0.9）。

### Fixed
- 仓库层 CI workflow `sync-about` 因 token permission deadlock 已移除（`347ce5c`），About 描述改为手动 `gh repo edit` 同步。

### Deprecated
- `shared/templates/delivery-manifest.md` 仍处于弃用状态（保留至 v0.9 后删除，迁移指引见文件内嵌说明）。

## [v0.7.0] - 2026-08-13

> 配套 git tag: `v0.7.0`（打在 `577e06d`）。
> 配套 GitHub Release: [v0.7.0](https://github.com/HotlLabs/product-design/releases/tag/v0.7.0)。

### Added
- 新增 `shared/workflow/SUITE-RESOURCE-RESOLUTION.md`：跨运行时资源解析规范（`SUITE-MANIFEST.yaml` → 资源入口 → 实际文件）。
- 新增 `shared/workflow/ITERATION-VERSION-LAYOUT.md`：迭代版本目录布局约定（draft → review → frozen）。
- 新增 `shared/tools/create-freeze-snapshot.js`：冻结快照生成工具。
- 新增 `shared/templates/package-manifest.json`：结构化交付包清单。
- `runtime_compatibility.core_contract` 新增 `SUITE-RESOURCE-RESOLUTION.md` 为跨运行时权威来源。

### Changed
- 13 个 `SKILL.md` 同步到 v0.7 版本。
- `shared/methods/` 下多处方法文档更新（requirement-intake / requirement-analysis / prd-writing / prototype-design / version-management / iteration-start / product-fact-maintenance 等）。
- `scripts/build-runtime-package.js` 升级支持新资源入口。
- `scripts/init-product-design-workspace.js` 工作区初始化逻辑更新。
- `SUITE-MANIFEST.yaml` `version` 字段从 `0.6` → `0.7`，`updated` 从 `2026-08-04` → `2026-08-13`。
- `README.md` 顶部恢复 License / Version / Skills 三枚 badge。

### Deprecated
- `shared/templates/delivery-manifest.md` **本版本已弃用**，被 `package-manifest.json` 替代。
  保留至 v0.9 后删除；详见文件内嵌迁移指引。

### Removed
- 无（弃用 stub 在本次同步已恢复，详见上一条 Deprecated）。

## [v0.6.0] - 2026-08-04

> 配套 git tag: `v0.6.0`（打在 `5d6b233`，2026-08-13 回填）。

### Added
- 仓库初始 import。
- 13 个 skill 首次提交：`product-design-orchestrator` / `requirement-intake` / `product-requirement-analysis` / `product-fact-source-build` / `product-fact-source-retrieve-impact` / `product-fact-source-maintain` / `prd-writing` / `product-ui-system` / `exploration-prototype` / `html-prototype-builder` / `prd-prototype-consistency` / `version-freeze-review-package` / `review-feedback-triage`。
- `shared/` 资源层：`workflow/` `templates/` `checklists/` `methods/` `tools/` `prototype-resources/` `workspace-template/` `stage-cards/` `product-fact-source-workflow/`。
- `scripts/`：`build-runtime-package.js` / `init-product-design-workspace.js`。
- `adapters/` 跨运行时适配占位。
- 中文方案文档 `产品设计专业Skill目录.md` / `方案介绍_产品设计工作流.md`。

---

[v0.7.0]: https://github.com/HotlLabs/product-design/releases/tag/v0.7.0
[v0.6.0]: https://github.com/HotlLabs/product-design/releases/tag/v0.6.0