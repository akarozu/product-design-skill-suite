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

## 2. 执行规则

智能体读取 method 时按以下顺序执行：

1. 判断触发条件。
2. 读取必读输入。
3. 按执行动作生成或更新产物。
4. 遇到分支按判断表处理。
5. 更新 `state.md` 和 `change-log.md`。
6. 执行对应 checklist。
7. 不满足门禁时回流到指定阶段。

## 3. 方法清单

| 方法 | 阶段 | 类型 | 产出 |
|---|---|---|---|
| `context-recovery/README.md` | 全阶段 | 恢复 SOP | 恢复诊断、`state.md` 更新 |
| `iteration-start/README.md` | 阶段 1 | 启动 SOP | 迭代目录、`state.md`、`intake.md`、`change-log.md` |
| `requirement-intake/README.md` | 阶段 1 | 阶段 SOP | `intake.md`、阶段 1 门禁 |
| `requirement-intake/requirement-clarification-risk-followup.md` | 阶段 1 | 专项方法 | 决策树式需求澄清访谈、风险判断与共同理解确认 |
| `product-fact-retrieve-impact/README.md` | 阶段 2 | 接入 SOP | `product-fact-context.md` |
| `requirement-analysis/README.md` | 阶段 2 | 分析 SOP | `analysis.md`、PRD 指令、原型指令 |
| `requirement-analysis/decision-clarification.md` | 阶段 2 | 决策澄清协议 | `DEC-*` 确认记录、分析边界 |
| `prd-writing/admin-console.md` | 阶段 3 | PRD 写法 | `admin-prd.md` |
| `prd-writing/mobile-app.md` | 阶段 3 | PRD 写法 | `mobile-prd.md` |
| `prd-writing/workflow-requirements.md` | 阶段 3 | PRD 写法 | 流程规则章节 |
| `prd-writing/permission-requirements.md` | 阶段 3 | PRD 写法 | 权限规则章节 |
| `prd-writing/data-and-field-rules.md` | 阶段 3 | PRD 写法 | 数据与字段规则章节 |
| `prototype-design/design-capability-workflow.md` | 阶段 3 | UI 决策 SOP | `ui-pattern-decision.md`、`ui-system/` 更新 |
| `prototype-design/admin-console.md` | 阶段 3 | 原型 SOP | 管理后台 HTML 原型 |
| `prototype-design/mobile-app.md` | 阶段 3 | 原型 SOP | 移动端 HTML 原型 |
| `prototype-design/html-prototype-standards.md` | 阶段 3/4 | 实现 SOP | 原型版本目录、`prototype-readme.md` |
| `prototype-design/interaction-states.md` | 阶段 3/4 | 状态 SOP | 状态规则、状态 ID |
| `consistency-check/README.md` | 阶段 4 | 检查 SOP | `consistency-check.md` |
| `version-management/README.md` | 阶段 1/4/5/6 | 版本 SOP | `state.md`、`change-log.md`、`freeze-record.md` |
| `multica-review-package/README.md` | 阶段 4 | 交付 SOP | `multica-review-package.md` |
| `review-feedback-recovery/README.md` | 阶段 5 | 反馈 SOP | `review-feedback.md`、`revision-summary.md` |
| `product-fact-maintenance/README.md` | 阶段 6 | 接入 SOP | `product-fact-update-record.md`、产品事实源更新 |

## 4. 阶段读取组合

| 场景 | 读取方法 |
|---|---|
| 新需求建档 | `iteration-start/README.md` + `requirement-intake/README.md` |
| 需求澄清访谈 | `requirement-intake/README.md` + `requirement-intake/requirement-clarification-risk-followup.md` |
| 需求分析 | `product-fact-retrieve-impact/README.md` + `requirement-analysis/README.md` |
| 管理后台 PRD | `prd-writing/admin-console.md`，按需叠加权限、字段、流程方法 |
| 移动端 PRD | `prd-writing/mobile-app.md`，按需叠加权限、字段、流程方法 |
| HTML 原型 | `prototype-design/design-capability-workflow.md` + 端侧原型 SOP + `html-prototype-standards.md` |
| PRD 与原型一致性检查 | `consistency-check/README.md` |
| 版本冻结 | `version-management/README.md` |
| Multica 交付包 | `multica-review-package/README.md` |
| 评审反馈处理 | `review-feedback-recovery/README.md` |
| 产品事实源回写 | `product-fact-maintenance/README.md` |
| 恢复任务 | `context-recovery/README.md` |

## 5. 方法文件合格标准

每个 method 必须尽量包含：

- 触发条件
- 必读输入
- 必须输出
- 执行动作
- 分支处理
- 完成门禁
- 禁止项

例外：PRD 写法和问题库可以保留领域表格，但必须能指导具体字段、页面、状态或验收项。
