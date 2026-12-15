# Changelog

所有显著变更记录在此文件。格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
本仓库遵循 [语义化版本 2.0.0](https://semver.org/lang/zh-CN/)。

## [Unreleased]

> 尚未发布的变更集中在此处。发布时把 "Unreleased" 标题替换为版本号 + 日期，并新增新的 Unreleased 段。

## [v0.18.0] - 2026-12-14

> 配套 git tag: `v0.18.0`。
> 配套 GitHub Release: [v0.18.0](https://github.com/akarozu/product-design-skill-suite/releases/tag/v0.18.0)。
>
> v0.17 与 v0.18 同日发布（2026-12-14），合并为一次推送；v0.17 无独立 tag，其变更完整记录在下方 v0.17.0 段。

### Added

- **`shared/tools/sync-spec-text.js`（新增工具）**：跨文件机械文本同步器，与 `patch-template.js` 分工——结构/逻辑改动走 patch-template，**同一文案跨文件广播走 sync-spec-text**。
  - 规则外置为 JSON（`root` / `include` / `exclude` / `rules[]`），一条规则广播到一个文件集；`literal` / `regex` 双模式。
  - `expectBefore` 断言影响面；`skip` 声明「刻意保留的历史原文」并断言其数量。
  - `--verify` 只读幂等、退出码即门禁；`--apply` 写后自动跑等价校验；**任一条断言失败则一个字节都不写**。
  - 实战验证（xez-mini-program / 2026-11-manager-connect）：17 目标文件、3 条规则，verify 首跑 FAIL 暴露原型侧 3 份文档标题仍是旧需求名，apply 后 PASS。
- `.workbuddy/memory/2026-12-14.md`：方法库核查 + v0.17 硬门禁落地 + v0.18 同步脚本化的工作日志。

### Changed

- `SUITE-MANIFEST.yaml` `version` `0.17` → `0.18`，`updated` → `2026-12-14`；`shared/workflow/workflow.manifest.yaml` 同步为 `0.18`。
- `shared/tools/README.md`：新增 sync-spec-text 工具行 + 三条硬要求（先干跑、历史记录必须 skip、改完 `--verify` 收口）。
- `shared/tools/validate-skill-suite.js`：`requireFile` 清单加入 `sync-spec-text.js`。
- 工具自身修 bug：`--verify` 初版规则行判 FAIL 但汇总仍报 PASS 且 exit 0（未声明残留没进 fails 集），现 exit 1 并逐文件点名。
- `README.md` 版本 badge `v0.16` → `v0.18`。

### Removed

- `方案介绍_产品设计工作流.md`：按 v0.16.0 弃用声明（「保留 2 个版本周期 v0.16、v0.17，v0.18 起彻底删除」）在本版本删除。替代内容见 README.md 与 `产品设计专业Skill目录.md`。

## [v0.17.0] - 2026-12-14

> 无独立 git tag（与 v0.18.0 同日合并推送）。

### Changed

- **分析方法库由「按需读取」改为阶段 2 硬门禁（存量豁免）**：
  - `product-design-orchestrator/SKILL.md`：路由表「判断现状与影响」加方法透镜说明；新增「角色/优先级/根因/竞争难收敛」路由行；文末加阶段 2 显式判定约束。
  - `shared/stage-cards/stage-2-analysis.md`：按需读取改「必读」；执行动作新增「落 §14 / 写明不用原因」。
  - `shared/checklists/stage-gate-check.md` §4：硬门禁新增「分析框架选用」行（选用 ≤2 并写理由与落点，或明确不选并写原因）。
  - `shared/templates/requirement-analysis.md`：新增 §14「分析框架选用」5 行表（是否启用 / 方法卡 / 理由 / 结论落点 / 不启用原因）。
  - `product-requirement-analysis/SKILL.md`：第 1 步读方法库；插入新第 4 步（判定 + §14 留痕），原第 4 步顺延第 5。
  - `shared/methods/README.md`、`shared/methods/product-method-library/README.md`：同步「结论须落 §14 / 无论用否均声明」，不写即视为阶段 2 未完成。
- `SUITE-MANIFEST.yaml` / `workflow.manifest.yaml` `0.16` → `0.17`；`skills.manifest.yaml` 中 orchestrator 与 product-requirement-analysis 各 `0.13` → `0.14`。

### Notes

- 方法库实装为 **10 个试点方法卡**（persona / empathy-map / user-journey / kano / 5-why / issue-tree / competitive-analysis / rice / moscow / swot），「100 种」是外部站点 PMFrame.works 的框架总数，不是套件实装数量。
- 阈值保持硬性 ≤2；**存量迭代（2026-12-14 前）豁免**，不回溯补 §14。

## [v0.16.0] - 2026-12-08

> 配套 git tag: `v0.16.0`。
> 配套 GitHub Release: [v0.16.0](https://github.com/akarozu/product-design-skill-suite/releases/tag/v0.16.0)。
>
> 本次是 v0.9.0 之后的首次同步，跨越 v0.10 – v0.16 共 7 个版本。

### Added

- **新增 Skill `delivery-doc-compiler`（第 15 个）**：把已定稿的迭代 PRD 投影为公司模板《业务需求说明书》与 UAT 测试案例（`.docx` / `.xlsx`），校验 `AC-*` 覆盖率、正反成对与章节结构；它是**投影器不是规格作者**，发现 PRD 缺规则或验收不可测时回阶段 3，不在编译阶段就地发明规则。
- `shared/methods/delivery-docs/README.md`：需求说明书写作与版式方法（内容边界「写用户看到的、不写不展示的」）。
- `shared/templates/company-req-doc.md` / `company-req-doc-boilerplate.md` / `uat-test-cases.md`：公司模板需求说明书与 UAT 案例模板。
- `shared/checklists/delivery-docs-check.md`：交付文档检查清单（含设计词/实现词提示、单段超 160 字、一段塞 3 个以上编号等 fail-open 提示）。
- `shared/methods/prototype-design/dev-annotation-delivery.md` + `shared/templates/dev-annotation/`：开发期标注交付 SOP 与参考实现（`index-dev.template.html` + `dev-annotate.reference.js/.css`），**标注版独立于评审原型**，不并入 `index.html`。
- `shared/tools/build-delivery-docs.js`：需求说明书 `.docx` 生成器（正文首行缩进 2 字符、行距 1.5 倍、列表按缩进深度递进、`<br>` 渲染为 `<w:br/>`；封面按固定行高 + 间距常量落地，行标内置）。
- `shared/tools/finalize-delivery.js`：交付包收口工具（角色映射、标注版三件套齐套校验、html 本地 css/js 存在性校验、切图 `@1x/@2x` 成套校验、生成 `package-manifest.json`）。
- `shared/tools/check-dev-annotation.js`：标注版规格表与 DOM 的自证校验（逐条声明值立为 `PROBES` 探针）。
- `shared/tools/shoot-prototype.js`：原型批量截图工具。
- `shared/assets/brand/logo-xiamen-bank.png`：内置行标（456×140），`build-delivery-docs.js` 的 `--logo` 可覆盖，缺失时整块跳过不生成破图。
- `shared/templates/gaps.md` / `fact-source-log.md`：缺口登记簿与事实源日志模板（固定表头 + 结构约束 + `|` 转义提示）。
- `shared/checklists/hotline-review-readiness-check.md`、`shared/methods/hotline-review-package/`、`shared/templates/hotline-review-package.md`：Hotline 评审就绪检查与评审包方法（由 multica 命名迁移）。
- `.workbuddy/memory/`：套件项目记忆随源归档（2026-11-20 / 11-26 / 12-08 三份工作日志 + MEMORY.md）。

### Changed

- `SUITE-MANIFEST.yaml` `version` 从 `0.9` → `0.16`，`updated` 从 `2026-09-22` → `2026-12-08`；`shared/workflow/workflow.manifest.yaml` `version` 同步为 `0.16`。
- `shared/workflow/skills.manifest.yaml`：15 个 Skill 逐个登记版本（`0.13` / `0.14`），新增 `delivery-doc-compiler`（`required: true`、`used_in: [stage-3]`）。
- **事实源 lint 全面加严**（`shared/tools/lint-product-fact-source.js`）：
  - 新增 `checkTableStructure`：Markdown 表格列数一致 + 表内无孤儿行，列数错位判 **error**。
  - 新增 `checkGapsFile`：章节整行定位、两节表头逐字校验、`GAP-{DOMAIN}-{SEQ}` 格式与全局唯一性、状态词表归一（6 类）。
  - 新增 `checkGapRegistryClosure`：卡片缺口未登记进 `gaps.md` → error；卡片与登记簿状态类别不一致 → error。
  - `checkFactSourceLog`：5 列表头 + 时间列 `YYYY-MM-DD`。
  - 缺口 ID 全局唯一性由 warning 升 **error**；缺口表改为五列（业务问题/业务后果/关联对象/处理状态与下一步），编号只做追溯不做表达。
- `shared/tools/freeze-flat.js`：`copySurface` 改为递归（切图子目录不再被静默漏掉）；交付清单新增「尺寸标注版/标注实现/设计切图」角色；S3 末尾提示跑 `finalize-delivery.js`。
- `shared/tools/verify-freeze.js`：改为由 `__dirname` 解析资源路径，移除硬编码本机绝对路径。
- `shared/workspace-template/product-fact-source/naming-conventions.md`：新增缺口 ID 唯一性约束 + 家族前缀登记表（`MD-DAILY`/`SYS-DEPT`/`SYS-PARAM`/`SYS-ROLE`/`SUB-RULE`/`SYS-PERM` 等可读词前缀，替代易撞车的两字母缩写）。
- `README.md`：顶部恢复 License / Version（v0.16）/ Skills（15）三枚 badge；简介补「交付文档」能力。
- `产品设计专业Skill目录.md`：新增「交付文档编译」一行，末尾技能数由 14 改为 15。

### Deprecated

- `方案介绍_产品设计工作流.md`：v0.6 时期的一次性方案汇报稿，内容已分散到结构化方法与模板，继续维护会产生第二份事实来源。已替换为 **deprecation stub**，指向 README、`产品设计专业Skill目录.md` 与 `shared/methods/`；保留 2 个版本周期（v0.16、v0.17），v0.18 起彻底删除。

### Removed

- `shared/templates/delivery-manifest.md`：**v0.7 起弃用、v0.9 后按计划彻底删除**。该文件实际由 `shared/tools/freeze-flat.js` 在 S3 阶段内联生成（`writeFileSync(DELIVERY/delivery-manifest.md)`），源码域内不再需要模板文件；`shared/templates/README.md` 亦未收录。

### Fixed

- 交付类脚本的**静默降级**修复：`--delivery` 缺失时显式 WARN（原为只做 S1 却打印完成且退出码 0）；交付文件残留可识别附录标题即 fail-closed（退出码 1）。
- 需求说明书封面版式按**实测墨迹坐标**而非目测调版，两轮收敛到标题/副标题/信息表首行偏差 `0.0pt`；A4 与 Letter 的页高差由 `COVER.shiftPt` 做重心补偿。
- `shared/tools/validate-skill-suite.js` 扩容校验项（清单、版本一致性、Skill 元数据、资源定位判据、UI 规范层契约、构建包完整性）。

### Security

- 交付包凭据边界：套件**不含**产品专属事实源记录、需求、原型、反馈、发布快照与凭据（`runtime_workspace_boundary.excluded` 明确排除）。

## [v0.9.0] - 2026-09-20

> 配套 git tag: `v0.9.0`。
> 配套 GitHub Release: [v0.9.0](https://github.com/akarozu/product-design-skill-suite/releases/tag/v0.9.0)。

### Added
- **新增 Skill `prototype-iteration-hardening`（第 14 个）**：对进入开发后期的可运行原型做批量修订、冻结与便携交付的提效编排（防同文件多 Edit 并行竞态 + 平铺布局一键冻结打包），不替代 `html-prototype-builder` 与 `version-freeze-review-package` 的前置门禁。
- `shared/methods/product-method-library/`：9 个产品方法学文档 + README（5-why / competitive-analysis / empathy-map / issue-tree / kano / moscow / persona / rice / swot / user-journey），仅作为需求分析阶段的可选透镜，不产生事实。
- `shared/workspace-template/ui-system/`：7 个 UI 系统模板（README / change-log / component-patterns / design-tokens / interaction-patterns / page-patterns / prototype-rules）。
- `shared/tools/freeze-flat.js`：平铺布局版本冻结 + 交付包生成适配器（解决 `create-freeze-snapshot.js` 硬编码 `working/` 布局的限制）。
- `shared/tools/lint-ui-system.js`：UI 系统规范层 lint 工具。
- `shared/tools/lint-workspace.js`：工作区结构 lint 工具。
- `shared/tools/patch-template.js`：批量改稿补丁模板（防同文件多条 Edit 并行只末条生效的竞态）。

### Changed
- `SUITE-MANIFEST.yaml` `version` 字段从 `0.8` → `0.9`，`updated` 同步。
- `shared/workflow/workflow.manifest.yaml` `version` 字段从 `0.8` → `0.9`。
- `shared/workflow/skills.manifest.yaml`：13 个原有 skill `version: 0.8` → `0.9`，并新增 `prototype-iteration-hardening` 声明（`required: false`、`lifecycle: experimental`、`used_in: [stage-3, stage-4]`）。
- 14 个 SKILL.md 顶部 `执行前先定位` 段统一引用 `SUITE-RESOURCE-RESOLUTION.md` 的 `{resources_root}` 解析契约（含 `suite_root` 与 `resources_root` 边界说明），消除 `../shared/` 引用歧义。
- `README.md`：新增 WorkBuddy 安装形态说明（`~/.workbuddy/skills/<package>/`，扁平形态不再嵌套 `skills/`）+ 三个 lint 工具（`lint-workspace.js` / `lint-product-fact-source.js` / `lint-ui-system.js`）使用说明。
- `scripts/build-runtime-package.js`：默认版本号 fallback `0.6` → `0.7`。
- 顶部恢复 License / Version / Skills（v0.9）三枚 badge。

### Deprecated
- `shared/templates/delivery-manifest.md` **在本版本周期结束（v0.9 后）彻底删除**。当前 stub 已恢复，迁移指引见文件内嵌说明 → 改用 `package-manifest.json`。

## [v0.8.0] - 2026-09-20

> 配套 git tag: `v0.8.0`。
> 配套 GitHub Release: [v0.8.0](https://github.com/akarozu/product-design-skill-suite/releases/tag/v0.8.0)。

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
> 配套 GitHub Release: [v0.7.0](https://github.com/akarozu/product-design-skill-suite/releases/tag/v0.7.0)。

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

[v0.18.0]: https://github.com/akarozu/product-design-skill-suite/releases/tag/v0.18.0
[v0.17.0]: https://github.com/akarozu/product-design-skill-suite/releases/tag/v0.18.0
[v0.16.0]: https://github.com/akarozu/product-design-skill-suite/releases/tag/v0.16.0
[v0.9.0]: https://github.com/akarozu/product-design-skill-suite/releases/tag/v0.9.0
[v0.8.0]: https://github.com/akarozu/product-design-skill-suite/releases/tag/v0.8.0
[v0.7.0]: https://github.com/akarozu/product-design-skill-suite/releases/tag/v0.7.0
[v0.6.0]: https://github.com/akarozu/product-design-skill-suite/releases/tag/v0.6.0