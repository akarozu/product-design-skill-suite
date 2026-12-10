# 产品设计工作流启动入口

更新时间：2026-07-30

## 1. 给 PM 的一句话说明

把需求、想法、反馈、截图、旧文档或原型材料交给一个产品设计智能体即可。智能体会先盘点已有产物和成熟度，再按需调用六个模块完成需求澄清、事实源检索、需求分析、PRD、HTML 原型、冻结交付包、反馈分流和产品事实源回写。

## 2. 默认执行模式

本工作流默认采用单智能体入口和六个可调用模块：

- PM 只面对一个产品设计智能体。
- 需求分析、UI 判断、HTML 原型生成、版本冻结、交付包生成等能力是智能体内部能力。
- 智能体按阶段读取对应方法、模板和检查清单，不要求 PM 手动选择多个角色或多个智能体。
- PM 可以直接要求“规范化已有 PRD”“检查并冻结当前版本”“处理评审反馈”或“回写已上线能力”；智能体会补齐必要前置条件，而非机械从阶段 1 重跑。

## 3. 启动时给智能体的最小材料

```text
本次任务：
{描述你的需求、想法、反馈或要处理的材料}

如果是已有迭代：
迭代目录：requirements/iterations/{iteration-id}/

如果涉及原型：
原型目录：product-prototypes/iterations/{iteration-id}/

如果基于尚未上线的前序需求：
前置需求：{REQ-ID / iteration-id / 冻结版本或原型路径}
```

如果已安装 `product-design-orchestrator` Skill，PM 只需自然语言描述任务或提供文件；Skill 会自动完成路由与专业能力选择。每个新任务先确认工作区：当前消息提供有效工作区，或当前目录已验证为工作区时直接继续；否则显示“新建 / 继续 / 导入 / 建立事实源”选择。PM 不需要指定阶段或 Skill 名称。总控会按“最小前置 → 本次产物 → 必要确认点”选择路径，只有会改变业务边界、核心规则、权限、数据对象、状态机、跨端职责或 UI 方向的选择才需要 PM 决定。

## 4. 智能体启动时必须读取

```text
PRODUCT-DESIGN-PROTOCOL.md
workflow.manifest.yaml
skills.manifest.yaml
当前阶段卡片：stage-cards/stage-*.md
```

如果是已有迭代或长任务恢复，必须优先读取：

```text
requirements/iterations/{iteration-id}/state.md
```

如果本需求依赖尚未上线的前置迭代，必须读取：

```text
requirements/pending-change-register.md
前置迭代冻结 PRD / 原型 README
```

## 5. 六阶段主流程

| 阶段 | 名称 | 主要产物 |
|---|---|---|
| 阶段 1 | 需求输入、轻量现状预检、澄清与问题定义 | `state.md`、`README.md`、`intake.md`、`change-log.md` |
| 阶段 2 | 正式产品事实源检索、影响分析与需求分析 | `product-fact-context.md`、`analysis.md` |
| 阶段 3 | 需求规格、UI 规范与 HTML 原型制作 | `shared-context.md`、端侧 PRD、迭代 HTML 原型 |
| 阶段 4 | 内部修订、一致性检查、版本冻结与交付包生成 | `consistency-check.md`、`freeze-record.md`、`hotline-review-package.md` |
| 阶段 5 | Hotline 反馈回收与分流 | `review-feedback.md`、`revision-summary.md` |
| 阶段 6 | 产品事实源回写与基线维护 | `product-fact-update-record.md`、产品事实源更新、基线原型更新 |

六阶段也是可独立调用模块。调用入口、成熟度定义和“已有 PRD 仅需格式规范化”的处理方式见 `WORKFLOW-V0.4-DESIGN.md`。

## 6. 关键规则

1. 对话上下文、智能体记忆和 Skill 安装状态不是事实源、任务状态源或工作区选择依据。
2. 每个迭代必须维护 `state.md`，用于记录当前阶段、产物、门禁、待确认问题和下一步。
3. 未生成 `product-fact-context.md`，不生成正式 `analysis.md`。
4. 未生成 `analysis.md`，不生成正式 PRD 和 HTML 原型。
5. 未完成一致性检查和版本冻结，不生成正式 Hotline 交付包。
6. Hotline 反馈必须先分类分流，再决定是否回到阶段 2、3 或 4。
7. 未确认生效的内容不得写入 `product-fact-source/` 主体。
8. 尚未生效但会被后续需求依赖的变化，登记在 `requirements/pending-change-register.md`。
9. 后续需求依赖待生效变化时，必须在 intake、product-fact-context、PRD、原型 README 和冻结记录中写明依赖版本、状态和变化处理方式。
10. 每个阶段完成后必须复述阶段结论、产物、门禁结果、遗留问题和下一阶段建议；未获继续指示时不自动跨阶段。该交互授权不影响已完成的产物门禁结论。
11. 如果阶段需要使用 Skill，必须按 `skills.manifest.yaml` 在本地搜索路径中解析；必需 Skill 缺失时阻塞对应阶段，可选 Skill 缺失时说明降级方法和风险。

## 7. 常用指令

```text
请按照 product-design/START-HERE.md 启动这个需求。
```

```text
请读取当前迭代 state.md，恢复任务状态后继续。
```

```text
请按阶段 4 检查 PRD 与 HTML 原型一致性，冻结版本并生成 Hotline 交付包。
```
