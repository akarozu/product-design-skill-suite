# 产品设计方法导航

更新时间：2026-07-28

## 1. 定位

`methods/` 是智能体执行产品设计流程时读取的工作方法。

| 目录 | 负责什么 |
|---|---|
| `methods/` | 怎么判断、怎么执行、遇到分支怎么处理 |
| `templates/` | 输出文件长什么样 |
| `checklists/` | 是否通过阶段门禁 |
| `stage-cards/` | 当前阶段读哪些方法 |
| `PRODUCT-DESIGN-PROTOCOL.md` | 全流程如何衔接 |

产品事实源专项方法只维护在 `product-fact-source-workflow/`。`methods/product-fact-*` 只保留阶段接入 SOP。

## 2. 读取规则

只读取当前任务所需方法。全局状态、门禁、用户确认、工作稿/冻结快照和路径兼容规则以 [`../workflow/PRODUCT-DESIGN-PROTOCOL.md`](../workflow/PRODUCT-DESIGN-PROTOCOL.md)、[`../workflow/ITERATION-VERSION-LAYOUT.md`](../workflow/ITERATION-VERSION-LAYOUT.md) 与阶段卡为准；方法文件只补充本领域不可替代的判断或写法。

## 3. 方法清单

| 方法 | 阶段 | 类型 | 产出 |
|---|---|---|---|
| `context-recovery/README.md` | 全阶段 | 恢复 SOP | 恢复诊断、`state.md` 更新 |
| `iteration-start/README.md` | 阶段 1 | 启动 SOP | 迭代目录、`state.md`、`working/intake.md`、`change-log.md` |
| `requirement-intake/README.md` | 阶段 1 | 阶段 SOP | `working/intake.md`、阶段 1 门禁 |
| `requirement-intake/requirement-clarification-risk-followup.md` | 阶段 1 | 专项方法 | 决策树式需求澄清访谈、风险判断与共同理解确认 |
| `product-fact-retrieve-impact/README.md` | 阶段 2 | 接入 SOP | `working/product-fact-context.md` |
| `requirement-analysis/README.md` | 阶段 2 | 分析 SOP | `working/analysis.md`、PRD 指令、原型指令 |
| `requirement-analysis/decision-clarification.md` | 阶段 2 | 决策澄清协议 | `DEC-*` 确认记录、分析边界 |
| `product-method-library/README.md` | 阶段 2 | 可选分析透镜（选用结论须落 `analysis.md` §14） | `analysis.md` §14 与结论（方法不替代证据） |
| `prd-writing/admin-console.md` | 阶段 3 | PRD 写法 | `working/surfaces/admin/prd.md` |
| `prd-writing/mobile-app.md` | 阶段 3 | PRD 写法 | `working/surfaces/mobile/prd.md` |
| `prd-writing/workflow-requirements.md` | 阶段 3 | PRD 写法 | 流程规则章节 |
| `prd-writing/permission-requirements.md` | 阶段 3 | PRD 写法 | 权限规则章节 |
| `prd-writing/data-and-field-rules.md` | 阶段 3 | PRD 写法 | 数据与字段规则章节 |
| `prototype-design/design-capability-workflow.md` | 阶段 3 | UI 决策 SOP | `ui-pattern-decision.md`、`ui-system/` 更新 |
| `prototype-design/admin-console.md` | 阶段 3 | 原型 SOP | 管理后台 HTML 原型 |
| `prototype-design/mobile-app.md` | 阶段 3 | 原型 SOP | 移动端 HTML 原型 |
| `prototype-design/html-prototype-standards.md` | 阶段 3/4 | 实现 SOP | 原型版本目录、`prototype-readme.md` |
| `prototype-design/interaction-states.md` | 阶段 3/4 | 状态 SOP | 状态规则、状态 ID |
| `prototype-design/dev-annotation-delivery.md` | 阶段 3/4（前端交接） | 标注交付 SOP | 尺寸标注版原型（`index-dev.html` + `dev-annotate.*`）、页面切图（`design/`）、规格自检结论 |
| `enablement-delivery/README.md` | 阶段 4/6（一线宣导） | 培训交付 SOP | 增量短 deck（冻结时）、累积全量操作指引（上线时）、`enablement/enablement-record.md` |
| `delivery-docs/README.md` | 阶段 3 | 文档编译 SOP | `business-requirement-doc.md`、`uat-test-cases.md` 及 `.docx` / `.xlsx` |
| `consistency-check/README.md` | 阶段 4 | 检查 SOP | `consistency-check.md` |
| `version-management/README.md` | 阶段 1/4/5/6 | 版本 SOP | `state.md`、`change-log.md`、`freeze-record.md` |
| `hotline-review-package/README.md` | 阶段 4 | 交付 SOP | `hotline-review-package.md` |
| `review-feedback-recovery/README.md` | 阶段 5 | 反馈 SOP | `review-feedback.md`、`revision-summary.md` |
| `product-fact-maintenance/README.md` | 阶段 6 | 接入 SOP | `product-fact-update-record.md`、产品事实源更新 |

## 4. 阶段读取组合

| 场景 | 读取方法 |
|---|---|
| 新需求建档 | `iteration-start/README.md` + `requirement-intake/README.md` |
| 需求澄清访谈 | `requirement-intake/README.md` + `requirement-intake/requirement-clarification-risk-followup.md` |
| 需求分析 | `product-fact-retrieve-impact/README.md` + `requirement-analysis/README.md`；按需叠加 `product-method-library/`（≤2 个框架），无论用否均在 `analysis.md` §14 声明 |
| 管理后台 PRD | `prd-writing/admin-console.md`，按需叠加权限、字段、流程方法 |
| 移动端 PRD | `prd-writing/mobile-app.md`，按需叠加权限、字段、流程方法 |
| HTML 原型 | `prototype-design/design-capability-workflow.md` + 端侧原型 SOP + `html-prototype-standards.md` |
| 公司模板需求文档与测试案例 | `delivery-docs/README.md` |
| PRD 与原型一致性检查 | `consistency-check/README.md` |
| 版本冻结 | `version-management/README.md` |
| Hotline 交付包 | `hotline-review-package/README.md` |
| 评审反馈处理 | `review-feedback-recovery/README.md` |
| 产品事实源回写 | `product-fact-maintenance/README.md` |
| 恢复任务 | `context-recovery/README.md` |

## 5. 写作标准

执行 SOP 仅保留触发、输入、动作、输出或门禁中确有差异的部分；写法指南只保留端侧差异和可直接落入 PRD/原型的规则。不要复述全局门禁、`state.md` 更新、冻结原则或通用禁止项。
