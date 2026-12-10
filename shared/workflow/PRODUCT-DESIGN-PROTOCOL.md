# 产品设计执行总协议

更新时间：2026-07-30

## 1. 协议定位

本协议规定 `product-design/` 中产品需求、HTML 原型、产品事实源和 Hotline 评审交付的总规则。

执行细节不在本文件展开：

| 类型 | 以什么为准 |
|---|---|
| 阶段输入、输出、门禁 | `stage-cards/`、`workflow.manifest.yaml` |
| Skill 依赖和本地解析 | `skills.manifest.yaml` |
| 专业方法 | `methods/` |
| 输出格式 | `templates/` |
| 质量检查 | `checklists/` |
| 产品事实源专项流程 | `product-fact-source-workflow/` |
| Codex 补充规则 | `CODEX.md` |
| 背景追溯 | `current-analysis.md` |

## 2. 执行入口

任意执行者接手任务时，默认读取：

```text
START-HERE.md
PRODUCT-DESIGN-PROTOCOL.md
workflow.manifest.yaml
skills.manifest.yaml
stage-cards/{current-stage}.md
```

已有迭代、恢复任务或阶段不明时，先读取：

```text
requirements/iterations/{iteration-id}/state.md
methods/context-recovery/README.md
```

交给新智能体时，使用 `AGENT-ONBOARDING.md`。

每次任务在进入任一阶段前，先做“任务路由与产物盘点”：识别用户目标、已有产物、产物成熟度、缺失前置条件和本次要调用的能力模块。它是控制动作，不是第七阶段；详细规则见 `WORKFLOW-V0.4-DESIGN.md`。

工作流的可执行方法由 `../product-design-skill-suite/` 中的总控与专业 Skill 承载；阶段是生命周期和门禁，不要求 PM 直接选择 Skill。

## 3. 基本原则

1. PM 只面对一个产品设计智能体；需求分析、UI 判断、HTML 原型生成等是内部能力。
2. 对话上下文不是事实源，也不是任务状态源。
3. 每个迭代必须维护 `state.md`。
4. 产品事实源是当前系统事实的长期维护对象。
5. 迭代 PRD 只描述本次变化，不替代产品事实源。
6. HTML 原型是可运行规格，必须与 PRD 同步维护。
7. 管理后台和移动端分别维护需求与原型，跨端规则写入 `shared-context.md`。
8. Hotline 交付包是正式交付入口，不替代 PRD 或原型；产品事实源默认不交付给 Hotline。
9. 未确认生效的内容不得写入 `product-fact-source/` 主体。
10. 冻结版本不得直接覆盖。新迭代使用 `working/` 与 `releases/{version}/` 分离模型；完整目录、快照清单和旧项目兼容规则见 `ITERATION-VERSION-LAYOUT.md`。
11. 未上线但已冻结、评审中、开发中或待上线的变化写入 `requirements/pending-change-register.md`，不得当作当前系统事实。
12. 后续迭代可以依赖待生效变更，但必须显式声明依赖版本、状态和变化后的处理方式。
13. 阶段产物门禁通过后，必须复述阶段结论、门禁结果、遗留问题和下一阶段动作；跨阶段/跨模块执行前等待用户明确指示，除非用户明确要求连续执行。
14. 只有用户在同一轮明确要求“连续执行到某阶段/不要停顿”时，才允许跨阶段连续推进；仍必须在每个阶段产物中记录阶段结论和门禁结果。
15. Skill 只从 `skills.manifest.yaml` 声明的本地搜索路径解析；GitHub 只作为安装和版本同步来源，不作为执行时依赖。

## 4. 六阶段主流程

| 阶段 | 名称 | 核心产物 |
|---|---|---|
| 1 | 需求输入、轻量现状预检、澄清与问题定义 | `state.md`、`intake.md`、`change-log.md` |
| 2 | 正式产品事实源检索、影响分析与需求分析 | `product-fact-context.md`、`analysis.md` |
| 3 | 需求规格、UI 规范与 HTML 原型制作 | `shared-context.md`、端侧 PRD、HTML 原型 |
| 4 | 内部修订、一致性检查、版本冻结与交付包生成 | `consistency-check.md`、`freeze-record.md`、`delivery/{version}/hotline-review-package.md` |
| 5 | Hotline 反馈回收与分流 | `review-feedback.md`、`revision-summary.md` |
| 6 | 产品事实源回写与基线维护 | `product-fact-update-record.md`、产品事实源更新 |

阶段既是生命周期环节，也是可独立调用的能力模块。产品经理可从已有 PRD、原型、反馈或生效确认直接切入；智能体只补齐目标动作所必需的前置条件，不能跳过冻结、评审或回写门禁。模块调用与产物成熟度见 `WORKFLOW-V0.4-DESIGN.md`。Hotline 反馈要求修改 PRD 或原型时，先在阶段 5 分类，再回到阶段 3 或 4。

## 5. 产物权威关系

| 对象 | 权威位置 |
|---|---|
| 当前系统事实 | `product-fact-source/` |
| 待生效变更 | `requirements/pending-change-register.md` |
| 当前迭代状态 | `requirements/iterations/{iteration-id}/state.md` |
| 需求输入 | `intake.md` |
| 需求分析 | `analysis.md` |
| 事实上下文 | `product-fact-context.md` |
| 开发规格 | `working/surfaces/{surface-id}/prd.md`、`working/shared-context.md`（旧版 `admin-prd.md`、`mobile-prd.md` 兼容） |
| 当前工作稿 | `requirements/iterations/{iteration-id}/working/`、`product-prototypes/iterations/{iteration-id}/working/{surface-id}/` |
| 冻结版本 | `requirements/iterations/{iteration-id}/releases/{version}/`、`product-prototypes/iterations/{iteration-id}/releases/{version}/` |
| 原型基线 | `product-prototypes/baseline/`、`prototype-map.md` |
| 可评审版本 | `freeze-record.md` 指向的冻结文件 |
| Hotline 入口 | `reviews/hotline/pending/{iteration-id}/delivery/{version}/hotline-review-package.md` |
| 待回写事实 | `product-fact-update-checklist.md` |
| 已回写记录 | `product-fact-update-record.md` |

产品事实源只代表已生效事实。`pending-change-register.md` 只代表尚未生效的前置变化，不替代产品事实源。

## 5.1 产物成熟度与独立调用

所有外部导入的 PRD、原型或材料先登记为 `imported`；标准化但未事实校准的产物为 `normalized`，不能冻结。只有完成事实校准和规格/原型完整性检查的产物才能成为 `review_candidate`；只有生成不可变快照的产物才是 `frozen`。完整枚举和已有 PRD 的路由规则以 `WORKFLOW-V0.4-DESIGN.md` 为准。

## 6. 阶段路由

| 用户意图 | 进入阶段 |
|---|---|
| 新建或整理需求 | 阶段 1 |
| 分析需求或判断影响范围 | 阶段 2 |
| 生成 PRD、UI 规范或 HTML 原型 | 阶段 3 |
| 修改需求/原型、检查一致性、冻结、生成可跨机访问的评审包 | 阶段 4 |
| 处理 Hotline 反馈 | 阶段 5 |
| 更新产品事实源或回写基线 | 阶段 6 |

具体读取文件以对应阶段卡片为准。

## 7. 强制门禁

1. 阶段 1 未生成 `state.md`、`intake.md`、`change-log.md`，不进入阶段 2。
2. 阶段 2 未生成 `product-fact-context.md`、`analysis.md`，不进入阶段 3。
3. 阶段 3 未生成涉及端 PRD，且未说明无需原型，不进入阶段 4。
4. 阶段 4 未生成 `consistency-check.md`、`freeze-record.md`，不生成正式 Hotline 交付包。
5. 阶段 5 不直接修改冻结版源文件；必须先生成 `review-feedback.md` 并判断回流阶段。
6. 阶段 6 只回写已确认生效内容。
7. 每个阶段完成或关键状态变化时必须更新 `state.md`。
8. 阶段完成后必须记录产物门禁，并输出阶段结论、产物清单、遗留问题和建议下一步；未获用户继续授权时不得自动跨阶段，但该授权不是产物门禁的前置条件。

阶段门禁统一按 `checklists/stage-gate-check.md` 执行；专业质量按对应专项 checklist 执行。

## 7.1 阶段结束复述

阶段结束时必须输出：

| 内容 | 要求 |
|---|---|
| 当前阶段 | 写明 stage ID、阶段名称和当前状态 |
| 阶段结论 | 用 3-8 条说明本阶段确认了什么 |
| 产物清单 | 列出新增/修改的关键文件 |
| 门禁结果 | 通过 / 有条件通过 / 不通过，并说明阻塞项 |
| 遗留问题 | 区分阻塞、非阻塞、后续阶段细化 |
| 下一阶段建议 | 说明下一阶段会做什么 |
| 用户指示 | 明确询问是否进入下一阶段 |

禁止只写“可以进入下一阶段”后自动执行下一阶段。

## 8. 修改与回流

| 修改来源 | 处理 |
|---|---|
| 用户补充或改口 | 判断影响阶段，必要时回到阶段 1、2 或 3 |
| 自检问题 | 在当前阶段修正；影响上游结论时回流 |
| PRD 与原型不一致 | 回到阶段 3 修正，再进入阶段 4 |
| Hotline 反馈 | 先阶段 5 分类，再按类型回流 |
| 产品事实源缺口或过时 | 记录到 `product-fact-context.md` 或 `product-fact-update-checklist.md` |
| 前置迭代尚未生效但被当前需求依赖 | 写入 `pending-change-register.md`，当前迭代显式声明依赖 |
| 前置迭代变化影响当前迭代 | 当前迭代回到阶段 2 或阶段 3 重检 |

## 9. 并行迭代依赖

当后续迭代需要基于尚未上线的前置迭代时，按以下规则处理：

| 规则 | 说明 |
|---|---|
| 当前事实 | 仍以 `product-fact-source/` 为准 |
| 待生效变化 | 读取 `requirements/pending-change-register.md` 和前置迭代冻结 PRD / 原型 |
| 显式声明 | 当前迭代必须记录前置依赖、依赖版本、依赖状态和变化处理方式 |
| 重检触发 | 前置迭代 PRD、原型、状态、开发结论变化时，当前迭代回到阶段 2 或阶段 3 |
| 回写时机 | 只有前置迭代 effective 后，才允许回写产品事实源主体 |
| 交付边界 | 待生效依赖可以写入 PRD 约束，不把前置迭代过程文件默认交付 Hotline |

## 10. 复杂度分级

| 等级 | 场景 | 推荐流程 |
|---|---|---|
| S | 文案、字段、小交互、非核心规则 | 按 `methods/iteration-start/lightweight-s-change.md` 使用最小产物集；如触及权限、数据模型、核心规则或跨端影响，升级为 M |
| M | 单端或单模块功能 | 阶段 1-5，阶段 6 视是否生效 |
| L | 跨端、跨模块、权限、状态机、关键业务规则 | 阶段 1-6 |
| XL | 新模块、新业务流、多角色、多系统集成 | 阶段 1-6 + 专项评审 |

## 11. Hotline 交付定义

正式交付给 Hotline 前必须具备：

- 冻结版 PRD。
- 冻结版 HTML 原型，或说明无需原型。
- `consistency-check.md` 且无未处理 P0。
- `freeze-record.md`。
- `delivery/{version}/hotline-review-package.md` 与 `package-manifest.json`。

其中 `product-fact-context.md`、`consistency-check.md`、`freeze-record.md` 是产品侧内部门禁材料，默认不作为 Hotline 交付物。

正式交付给 Hotline 的内容只包含：

- `delivery/{version}/hotline-review-package.md`（唯一业务入口）、交付版 PRD 和 HTML 原型；`package-manifest.json` 仅作包完整性附件。
- 冻结版 PRD。
- 冻结版 HTML 原型，或无需原型说明。
- 必要验收清单；如已包含在 PRD 中，可不单独提供。

PRD 是本次需求规格唯一来源。若 PRD 源文件包含“内部附录：产品侧追踪”，交付版应删除该附录，或在交付包中明确该附录不纳入评审和开发依据。

交付包只写交付声明、文件路径、原型访问方式、交付前确认、产品依赖确认项和 Hotline 处理口径，不重复 PRD 中已有的需求边界、页面、字段、流程、影响分析、回归关注和验收细节。
