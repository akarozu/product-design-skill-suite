# 阶段 3：需求规格、UI 规范与 HTML 原型制作

## 目标

把分析结论转成可评审、可开发、可验收的 PRD、UI 决策和 HTML 原型。

## 触发

- 阶段 2 门禁通过。
- 用户要求“生成 PRD”“生成 HTML 原型”“设计 UI 一致性方案”。
- 阶段 5 反馈要求补充 PRD 或修改原型源文件。
- 用户提供已有 PRD 或原型并要求规范化、补全或制作另一端产物。

直接调用本模块前，先完成任务路由与产物盘点。外部 PRD 可先规范化为 `normalized`，但缺事实校准、权限、规则、验收或影响分析时，必须回到阶段 2；`normalized` 产物不得直接进入冻结。

## 读取

必读：

- `requirements/iterations/{iteration-id}/state.md`
- `requirements/iterations/{iteration-id}/analysis.md`
- `requirements/iterations/{iteration-id}/product-fact-context.md`
- `requirements/pending-change-register.md`，如存在前置依赖
- `templates/shared-context.md`
- `templates/iteration-prd.md`
- `templates/ui-design-proposal.md`，新系统且尚无有效 UI 基线时
- `templates/product-fact-update-checklist.md`
- `templates/company-req-doc.md`（公司模板需求说明书骨架）
- `templates/uat-test-cases.md`（UAT 测试案例列定义与书写规则）
- `../prototype-resources/prototype-management.md`（套件内原型管理规范）
- `checklists/stage-gate-check.md`
- `skills.manifest.yaml`

按需：

- `methods/prd-writing/README.md`
- `methods/prd-writing/` 下按场景选择的专题文件
- `methods/prototype-design/`
- `methods/prototype-design/dev-annotation-delivery.md`（需向前端交尺寸标注版与切图时）
- `product-prototypes/baseline/prototype-map.md`
- `ui-system/`
- `product-ui-system`，按 `skills.manifest.yaml` 解析本地 Skill 路径
- `html-prototype-builder`，按 `skills.manifest.yaml` 解析本地 Skill 路径

异常：

- `methods/context-recovery/README.md`
- `methods/consistency-check/README.md`

## 输出

- `requirements/iterations/{iteration-id}/state.md`
- `requirements/iterations/{iteration-id}/shared-context.md`
- `requirements/iterations/{iteration-id}/working/surfaces/{surface-id}/prd.md`（新迭代优先；兼容既有 `admin-prd.md`、`mobile-prd.md`）
- `requirements/iterations/{iteration-id}/product-fact-update-checklist.md`
- `requirements/iterations/{iteration-id}/business-requirement-doc.md` 与 `.docx`（公司模板对外交付版，PRD 定稿后派生）
- `requirements/iterations/{iteration-id}/uat-test-cases.md` 与 `.xlsx`（验收级测试案例，由 AC-* 派生）
- `requirements/iterations/{iteration-id}/ui-pattern-decision.md`，如发生 UI 模式判断
- `requirements/iterations/{iteration-id}/ui-design-proposal.md`，新系统首次建立 UI 方向时
- `ui-system/`，如需建立或更新
- `product-prototypes/iterations/{iteration-id}/working/{surface-id}/`
- `product-prototypes/iterations/{iteration-id}/README.md`
- `product-prototypes/iterations/{iteration-id}/change-log.md`

## 执行动作

1. 识别所有涉及端 `{surface-id}`，不假定只有管理后台和移动端。
2. 先写 `shared-context.md`，再写端侧 PRD，并在 PRD 中显式声明前置依赖。
3. 新系统先生成 UI 方案卡和低保真核心页面结构，取得产品经理对关键取舍的确认；既有系统则对照基线原型、前置迭代原型和 `ui-system/` 判断复用、扩展或新增 UI 模式。
4. 在 `product-prototypes/iterations/{iteration-id}/working/{surface-id}/` 生成或修订 HTML 原型（严禁改 `baseline/`），并在原型 README 中记录前置原型依赖；完成前运行 `node {resources_root}/tools/check-prototype-boundary.js <项目工作区路径>` 确认基线只读与路径声明一致。
5. 对齐页面、字段、操作、状态、权限和验收项的稳定 ID。
6. 写回原型路径、运行方式和引用信息。
7. 按 `methods/delivery-docs/README.md` 生成公司模板《业务需求说明书》与 UAT 测试案例，并运行 `tools/build-delivery-docs.js check`（覆盖率、正反成对、章节结构）后 `emit` 出 `.docx` / `.xlsx`。
8. 更新产品事实源待回写清单、待生效变更登记、`state.md` 和 `change-log.md`。

## 门禁

按 `checklists/stage-gate-check.md` 的阶段 3 检查（含「基线只读」硬门禁，以 `check-prototype-boundary.js` 退出码 0 为据）；PRD、原型与两份交付文档质量分别按对应专项 checklist 检查（交付文档用 `checklists/delivery-docs-check.md`）。

复述阶段 3 结论时，一并说明本迭代前端交接物（尺寸标注版 + 页面切图）是否已判定：已判定为需要但尚未产出的，按 `methods/prototype-design/dev-annotation-delivery.md` 在 `working/` 下补齐并跑 `check-dev-annotation.js` 到退出码 0 后再冻结；未判定的不得声称阶段 3 已完成，最终判定结论由阶段 4 冻结入口写入 `freeze-record.md`。

## 下一阶段

通过后在 `state.md` 记录 `stage_id: stage-3`、`current_module: spec-prototype`、当前成熟度和建议调用的下一模块；复述阶段 3 结论、门禁结果、产物、验证情况、遗留问题和下一步，并询问用户是否继续。

PRD、UI 或原型仍需补充时保持阶段 3。
