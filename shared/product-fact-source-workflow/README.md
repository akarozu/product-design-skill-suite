# 产品事实源工作流导航

更新时间：2026-07-30

## 1. 定义

产品事实源是当前系统已确认、生效的产品事实库。它服务产品侧需求分析、影响分析、PRD、HTML 原型和回归范围判断。

它不是历史 PRD 堆叠，不是开发事实源，也不是 Hotline issue 归档。产品事实源默认不交付给 Hotline；相关结论应吸收进 PRD 和原型。

参考 llm-wiki 类知识库组织思路，产品事实源采用“原始资料不变、主体事实编译、索引可检索、缺口可追踪、变更有日志”的管理方式。

## 2. 写入边界

| 内容 | 是否进入主体 |
|---|---|
| 当前生效的模块、页面、流程、角色、权限、数据对象、业务规则、UI 模式、原型索引、产品决策 | 是 |
| 草稿、未来方案、评审中内容、开发中未验收内容、临时讨论、issue 评论、agent 日志、智能体推断、无法确认的猜测 | 否 |
| 缺口、待确认问题、外部工具映射、历史快照、评审反馈摘要 | 进入辅助记录，不混入主体事实 |

## 3. 管理分层

| 层级 | 位置 | 作用 | 写入规则 |
|---|---|---|---|
| 原始资料层 | `source-inventory/` 指向的源文档、源码、原型 | 证明事实来源 | 不改写原始资料，只登记来源和差异 |
| 编译事实层 | `modules/`、`pages/`、`flows/`、`data-objects/`、`business-rules/`、`roles/`、`concepts/`、`invariants/` | 当前已生效产品事实 | 只写确认事实，使用稳定 ID 和事实卡 |
| 领域模型层 | `domain-model.md` | 实体、概念、受控关系、约束与不变量 | 只引用已确认事实；关系/约束/不变量必须有证据 |
| 索引层 | `index.md`、`object-registry.md`、`glossary.md`、`naming-conventions.md`、`id-index.md` | 快速检索和统一命名；`id-index.md` 是编号→中文名对照，供业务方读缺口表 | 每次主体对象变化同步更新 |
| 缺口层 | `gaps.md`、`source-vs-requirement-differences.md` | 冲突、缺失、待确认 | 不混入主体事实 |
| 维护日志 | `fact-source-log.md`、迭代内 `product-fact-update-record.md` | 追踪写入原因和影响对象 | 主体事实变化时记录 |

## 4. 目录结构

```text
product-fact-source/
  README.md
  index.md
  fact-source-log.md
  glossary.md
  naming-conventions.md
  object-registry.md
  domain-model.md
  product/
  modules/
  pages/admin/
  pages/mobile/
  flows/
  roles/
  data-objects/
  concepts/
  invariants/
  business-rules/
  ui-patterns/
  prototypes/
  decisions/
  gaps.md
  id-index.md
```

## 5. 对象类型

| 对象 | 说明 |
|---|---|
| Product | 产品全局信息、边界、信息架构、导航 |
| Module | 产品模块 |
| Page | 管理后台或移动端页面 |
| Flow | 跨页面、跨角色、跨状态的业务流程 |
| Role | 用户角色和权限 |
| Data Model | 数据对象和字段 |
| Concept | 复杂业务概念及其边界 |
| Domain Model | 实体、概念、关系、约束和不变量的语义索引 |
| Invariant | 跨页面、流程和端侧必须成立的当前事实 |
| Business Rule | 跨页面、流程或对象的规则 |
| UI Pattern | 通用页面、组件和交互模式 |
| Prototype Index | 当前生效原型索引 |
| Decision | 产品决策 |
| Gap | 缺口、冲突、未确认信息 |

## 5.1 `ui-patterns/` 与 `ui-system/` 的边界

两个目录都涉及"页面模式/组件模式/交互模式"，但回答的问题不同，**不得互相替代或混写**：

| 判断 | 去向 | 判据 |
|---|---|---|
| 描述"当前系统现在是什么" | `product-fact-source/ui-patterns/`（事实层） | 有可追溯来源（截图/源码/已生效文档）与确认依据，纳入影响分析检索 |
| 约束"后续实现该怎么做" | 工作区 `ui-system/`（规范层） | 已确认生效、对后续原型有约束力，由 `product-ui-system` 建立或更新 |

`ui-patterns/` 的模式卡是 `ui-system/` 规则的**事实依据**；`ui-system/` 可以引用 `UIP-*`，但 `UIP-*` 不因被引用而搬离 `ui-patterns/`。从现状抽取的模式在 UI 方向确认后才可能被提炼为规范。

## 6. ID 规则

详细命名以 `product-fact-source/naming-conventions.md` 为准。

| 对象 | ID 格式 | 示例 |
|---|---|---|
| 模块 | `MOD-模块` | `MOD-ONB` |
| 管理后台页面 | `PAGE-ADMIN-模块-页面` | `PAGE-ADMIN-ONB-LIST` |
| 移动端页面 | `PAGE-MOBILE-模块-页面` | `PAGE-MOBILE-ONB-TASK` |
| 流程 | `FLOW-模块-序号` | `FLOW-ONB-001` |
| 角色 | `ROLE-角色` | `ROLE-HR` |
| 数据对象 | `DATA-对象` | `DATA-ONB-TASK` |
| 业务规则 | `RULE-模块-序号` | `RULE-ONB-001` |
| UI 模式 | `UIP-{DOMAIN}-{NAME}` | `UIP-ACTIVITY-01`、`UIP-ADMIN-LIST` |
| 产品决策 | `DEC-模块-序号` | `DEC-ONB-001` |
| 缺口 | `GAP-模块-序号` | `GAP-ONB-001` |

ID 一旦被引用，不重命名。废弃对象标记 `deprecated`，不直接删除。

## 7. 专项 SOP

| 动作 | 文件 | 使用时机 | 输出 |
|---|---|---|---|
| ingest | `build-product-fact-source.md` | 初始化、重建或从资料中抽取当前事实 | `product-fact-source/` 主体、索引、缺口、维护日志 |
| query | `retrieve-and-impact-analysis.md` | 迭代分析前读取当前事实并判断影响 | `product-fact-context.md` |
| ingest | `maintain-product-fact-source.md` | 已确认生效变化回写 | `product-fact-update-record.md`、更新后的事实源、维护日志 |
| lint | `../checklists/product-fact-quality-check.md` | 建设、检索、回写或发现冲突后检查事实源健康 | 检查结论、缺口或待修复项 |

## 8. 事实来源边界

| 来源 | 可写入主体 | 规则 |
|---|---|---|
| 用户明确确认的当前事实 | 是 | 记录确认时间和来源 |
| 当前可运行前端/源码 | 是 | 适合确认页面、路由、字段、交互、已实现能力 |
| 已生效需求文档 | 是 | 需确认已生效，过期或冲突时进缺口 |
| 历史 PRD / 历史原型 | 视情况 | 只作线索，确认当前仍生效后才能进主体 |
| 智能体推断 | 否 | 只能进入假设、缺口、分析建议或待确认 |
| 未上线迭代产物 | 否 | 进入迭代材料或 `requirements/pending-change-register.md` |

## 9. 质量检查

所有建设、检索和维护动作完成后，按：

```text
checklists/product-fact-quality-check.md
```
