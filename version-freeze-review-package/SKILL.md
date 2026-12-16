---
name: version-freeze-review-package
description: 冻结不可变的需求与原型版本，并生成可跨机器访问的 Hotline 评审交付包。适用于评审候选冻结、提交、返修后再次提交。
---

# 版本冻结与跨机交付

执行前先定位 `{resources_root}`：从本 Skill 目录向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录，即为 `{suite_root}`（`{resources_root}` 取该目录下实际存在的 `shared/`：扁平安装形态即 `{suite_root}/shared`，带 `skills/` 层的分发包为 `{suite_root}/skills/shared`）；完整解析契约见 `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md`。以下方法、模板、清单和脚本均从该目录读取或执行。

## 前置门禁：工作区校验（未通过不得冻结）

进入核心步骤前，先运行一次工作区校验（事实层与规范层一次跑完，避免漏跑其中一层）：

```bash
node {resources_root}/tools/lint-workspace.js {project_root}
```

- 退出码 `0` = 通过（`ui-system/` 尚未建立属合法状态，只输出 info 不阻断）；`1` = 任一层存在 `error`，**不得生成快照、不得生成评审包**，修复后重跑；`2` = 未找到 `product-fact-source/` 或工作区路径有误（探索型工作区若只需校验规范层，显式加 `--only ui`）。
- 事实层覆盖 `product-fact-source/`（含 `ui-patterns/`）；规范层覆盖 `ui-system/`（`UIS-*` 命名与唯一性、状态取值、计数一致）。
- 门禁结果记入冻结记录或 `submission-record.md` 的校验字段：通过 / 不通过 + 命令与结论摘要。

## 核心步骤

1. 读取版本管理和 Hotline 交付方法、阶段 4 卡片、冻结/交付模板及一致性和评审就绪检查清单。
   - 完成条件：产物成熟度为 `review_candidate`，一致性检查通过且无 P0，且前置门禁（`lint-workspace.js`）已通过并记录结论。
   - 标注门禁（前端交接物判定，冻结入口必做）：进入冻结前判定本迭代是否需要向前端交付尺寸标注版与页面切图。**需要**：先跑 `node {resources_root}/tools/check-dev-annotation.js <index-dev.html>`，退出码非 0 不得冻结（探针未覆盖也算不通过），缺产物则回阶段 3 补齐后再冻结。**不需要**：在 `freeze-record.md` 写明原因并取得用户确认，不得以"包里没有这些文件"倒推不需要。
   - 培训门禁（一线培训交付物判定，冻结入口必做）：同时判定本迭代是否需要一线培训交付物（面向一线且有可见界面/流程/规则变化）。**适用**：冻结快照生成后，按其 `plan.json` 从**冻结快照**取图取盒，构建并在项目根 `enablement/increments/{iteration-id}/{version}/` 产出增量短 deck，`build-enablement-deck.js` 退出码 0 且 `check-enablement-deck.js` 退出码 0，判定与产物登记进 `freeze-record.md` §8.1 与 `enablement/enablement-record.md`（见 `{resources_root}/methods/enablement-delivery/README.md`）。**不适用**：在 `freeze-record.md` 写明具体原因并取得用户确认，不得以"没有 deck 文件"倒推不适用。
2. 先运行 `node {resources_root}/tools/create-freeze-snapshot.js {iteration目录} {prototype迭代目录或-} {version}`，冻结同一份不可变快照并记录输出的清单哈希及可用 Git 提交或标签；无原型时传 `-` 并在冻结记录说明不适用。**若项目为平铺布局**（需求 md 直放迭代根、原型 mobile/admin 直放原型迭代根，而非 `working/` 子目录），改用 `node {resources_root}/tools/freeze-flat.js --iteration <迭代目录> --prototype <原型迭代目录|-> --version vX.Y --delivery <delivery根> [--req-id x] [--req-name x] [--extra-prds 'a.md,b.md'] [--extra-proto <子迭代原型目录>] [--write-freeze-record] --apply`，它一条命令完成快照 + 交付包 + 评审入口骨架 + 交付校验（`--delivery` 不可省，否则只生成快照；校验排在交付包生成之后，缺 `freeze-record.md` 时状态为 PENDING 而非"通过"），支持子迭代合并，交付 PRD 与原型总览截断至「内部附录」之前。冻结记录、待变更项和评审包只能引用同一版本的 `releases/{version}/`。
   - 完成条件：内部事实源材料未进入评审正文。
3. 在 `reviews/hotline/pending/{iteration-id}/delivery/{version}/` 生成唯一评审入口 `hotline-review-package.md`、交付 PRD、所需原型资源和机器可校验附件 `package-manifest.json`。
   - 完成条件：Hotline 从 `hotline-review-package.md` 开始；`package-manifest.json` 只用于接收校验、完整性核验或排障，不生成顶层重复评审包或重定向文件。
   - **标注交付**：判定为**需要**前端交接物的迭代，交付包必须同时带**尺寸标注版原型**（`index-dev.html` + `dev-annotate.js` + `dev-annotate.css`）与**页面切图**（`design/DESIGN-SPEC.md`、`SLICES.md`、`slices.html`、`assets/` 三档 PNG），并在评审入口写明"上线需整体剔除三个 dev 文件"；缺任一项视为未完成交付。判定为**不需要**的迭代，`freeze-record.md` 须保留「不适用 + 原因 + 用户确认」三点，只写"本迭代无 `index-dev.html` 与 `design/`"不算判定（见 `{resources_root}/methods/prototype-design/dev-annotation-delivery.md`）。
   - **培训交付**：增量短 deck 及其构建源落项目根 `enablement/increments/{iteration-id}/{version}/`，判定、路径与 QA 结论落 `freeze-record.md` §8.1 与 `enablement/enablement-record.md`；**不进入** Hotline 交付包（不复制进 `delivery/{version}/`，不改 `package-manifest.json`）。上线生效后由阶段 6 滚动累积全量操作指引。
   - `package-manifest.json` 一律由 `node {resources_root}/tools/finalize-delivery.js {delivery目录}` 生成（默认校验 `design/` 切图四件套；仅当已判定不需要前端交接物时显式加 `--no-design`），不手写、不手改角色；已有包只跑 `--check` 体检。
   - 校验：运行 `node {resources_root}/tools/verify-freeze.js {freeze-record路径} {delivery目录} {需求快照目录} [{原型快照目录}]`。
4. 将该目录以团队远端地址或自包含便携包方式跨机分发，并在 `submission-record.md` 记录方式、地址或包位置、版本、完整性依据及异机验证。
   - 完成条件：不以作者本机路径作为开发人员的唯一访问方式；外部推送、上传或部署前先取得目的地和授权。

## 交付边界

冻结与分发分开记录：本地冻结为 `local_frozen`/`not_submitted`；完成可访问的远端发布或便携包异机验证后，才可进入 `hotline_reviewing`。
