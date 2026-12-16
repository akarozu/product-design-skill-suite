---
name: product-fact-source-retrieve-impact
description: 检索已确认的产品现状，并判断需求或变更的直接、间接影响。适用于正式需求分析前、校验导入 PRD，或回答“会影响什么”。
---

# 事实检索与影响判断

执行前先定位 `{resources_root}`：从本 Skill 目录向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录，即为 `{suite_root}`（`{resources_root}` 取该目录下实际存在的 `shared/`：扁平安装形态即 `{suite_root}/shared`，带 `skills/` 层的分发包为 `{suite_root}/skills/shared`）；完整解析契约见 `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md`。以下资源均从 `{resources_root}/` 读取。

## 核心步骤

1. 读取 `{resources_root}/product-fact-source-workflow/retrieve-and-impact-analysis.md`、`{resources_root}/methods/domain-modeling.md`、目标工作区的索引、术语表、领域模型及相关对象卡。事实源为空、未命中或覆盖不足时，先按 SOP 发起“迭代驱动渐进建设”：从本次需求推导最小对象集，自动检索工作区证据，再只引导用户补充阻塞事实。
   - 完成条件：检索范围覆盖需求涉及的对象及相邻模块。
2. 建立或更新 `product-fact-context.md`，为每项结论引用来源路径，并区分当前事实、待生效依赖、候选事实、事实缺口和冲突；记录本次覆盖等级、已检索材料、候选包与主动引导结论。
   - 完成条件：后续分析可追溯每个现状判断，且没有把缺口当成事实。
   - 完成条件：对核心变化已标记被改变或必须遵守的实体、关系、约束和不变量。
3. 对可能的复用或无影响结论检查相邻模块；仅在现有证据不能支撑当前迭代的页面、数据、权限、流程、规则或验收判断时，按依赖顺序一次询问一个最关键问题，并说明推荐、所需的最小证据和阻塞影响。
   - 完成条件：影响范围和待确认项可指导需求分析。

## 交付边界

本 Skill 不将候选、推断或本次未生效需求写入事实源主体。它负责发现缺口、定义局部建设范围并触发候选抽取；候选的确认和正式编译交给 `product-fact-source-build`，已确认且生效的更新交给 `product-fact-source-maintain`。
