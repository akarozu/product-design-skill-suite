---
name: requirement-intake
description: 接收想法、反馈、旧 PRD、截图或原型等需求材料，保留原意并建立迭代档案。适用于需求刚进入工作区、需澄清输入，或只需先规范已有材料的场景。
---

# 需求接入与建档

执行前先定位 `{resources_root}`：从本 Skill 目录向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录，即为 `{suite_root}`（`{resources_root}` 取该目录下实际存在的 `shared/`：扁平安装形态即 `{suite_root}/shared`，带 `skills/` 层的分发包为 `{suite_root}/skills/shared`）；完整解析契约见 `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md`。以下资源均从 `{resources_root}/` 读取。

## 核心步骤

1. 读取 `{resources_root}/methods/iteration-start/README.md`、`{resources_root}/methods/requirement-intake/README.md`、阶段 1 卡片及接入/状态模板；仅在目标项目工作区写入。
   - 完成条件：已定位迭代目录和输入材料，或明确缺少工作区。
2. 原样保留用户提供的业务意图和材料，登记来源、版本、已知事实、假设、阻塞项、相关端及待确认依赖。
   - 完成条件：`intake.md` 可追溯到每项原始输入，未把推断写成已确认需求。
3. 只做轻量事实预检；有影响输入边界的未知决策时，按 `{resources_root}/methods/requirement-intake/requirement-clarification-risk-followup.md` 进行需求澄清访谈：事实先检索，决策按依赖顺序一次只确认一项，并附推荐、依据与影响。
   - 完成条件：每项确认结论已实时写入 `intake.md`；未确认或证据不足内容与已知事实分开记录。
4. 向用户复述问题定义、范围、假设、风险与未决项，请其确认“已形成对需求输入的共同理解”；再选择下一步：需要判断影响、规则、权限或验收时转需求分析；仅调整结构和格式时可转 PRD 编写。
   - 完成条件：`state.md` 和 `change-log.md` 已记录材料成熟度、所选模块、缺失前置和共同理解确认结论。

字段文案、非核心字段或小交互等 S 级变更，读取 `{resources_root}/methods/iteration-start/lightweight-s-change.md`，按最小产物集建档。

## 交付边界

本 Skill 只确认足以定义需求输入的问题、边界和约束，不替代阶段 2 的方案取舍与 `DEC-*` 决策；不在未获用户确认时把智能体建议写成需求结论。
