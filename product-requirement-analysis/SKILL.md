---
name: product-requirement-analysis
description: 基于可追溯的现状事实完成需求分析、范围取舍和业务决策。适用于判断影响、澄清范围、选择方案，或把导入需求准备为正式规格。
---

# 需求分析与方案决策

执行前先定位 `{resources_root}`：从本 Skill 目录向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录，即为 `{suite_root}`（`{resources_root}` 取该目录下实际存在的 `shared/`：扁平安装形态即 `{suite_root}/shared`，带 `skills/` 层的分发包为 `{suite_root}/skills/shared`）；完整解析契约见 `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md`。以下资源均从 `{resources_root}/` 读取。

## 核心步骤

1. 读取迭代 `intake.md`、`product-fact-context.md`、`{resources_root}/methods/requirement-analysis/README.md`、`{resources_root}/methods/product-method-library/README.md`（可选透镜）和分析模板；未取得现状事实时先调用事实检索与影响判断。
   - 完成条件：分析输入中的事实、缺口和依赖均可追溯。
2. 区分已验证事实、待生效变化、假设、冲突和开放问题；为每个 P0/P1 用户目标编写 `US-*` 用户故事，并关联范围和验收 ID。
   - 完成条件：UI 用户故事有原型验证路径；纯技术、迁移或非功能需求有不适用说明。
3. 优先从现有材料和事实源取证；仍无法决定的业务选择，按 `{resources_root}/methods/requirement-analysis/decision-clarification.md` 建立 `DEC-*` 决策树，逐层提出每轮至多三个独立问题。
   - 完成条件：每个阻塞决策均含推荐、备选、证据、影响和阻塞性；依赖决策等待前置答案。
4. 判定是否启用分析框架：角色、优先级、根因或竞争判断确有困难时，从 `{resources_root}/methods/product-method-library/` 选 ≤2 个方法卡；无论用否，均在 `analysis.md` §14 记录结论与理由；方法结论须可追溯到事实或 `DEC-*`，否则标 `[假设]`。
   - 完成条件：`analysis.md` §14 已记录选用与否及理由；选用时结论有可追溯落点。
5. 输出可进入规格设计的 `analysis.md`：范围与非目标、风险、影响端、权限、数据和状态变化、领域模型影响、验收方向及 PRD/原型指令。
   - 完成条件：没有未解决的阻塞决策；成熟度仅在事实与缺口可追溯时标为 `fact_checked`。
   - 完成条件：涉及实体关系、约束或不变量时，已说明本次改变还是必须遵守，以及 PRD/原型如何体现。

## 交付边界

未验证假设不得升级为事实；阻塞决策未关闭时不得进入 PRD。
