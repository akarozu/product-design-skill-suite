---
name: product-fact-source-maintain
description: 在需求已验收、上线或明确生效后，回写和维护当前系统产品事实源。适用于更新事实卡、索引、引用或基线原型。
---

# 产品事实源回写维护

执行前先定位 `{resources_root}`：从本 Skill 目录向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录，即为 `{suite_root}`（`{resources_root}` 取该目录下实际存在的 `shared/`：扁平安装形态即 `{suite_root}/shared`，带 `skills/` 层的分发包为 `{suite_root}/skills/shared`）；完整解析契约见 `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md`。以下方法、模板和清单均从该目录读取。

## 核心步骤

1. 读取事实维护方法、维护工作流、`../shared/methods/domain-modeling.md`、更新记录模板和质量清单；仅在目标项目工作区写入。
   - 完成条件：已取得可追溯的生效证据。
2. 只执行已批准的清单项，更新受影响事实卡、领域模型、索引、引用和必要的基线原型。
   - 完成条件：过时事实标为 `deprecated` 而非删除，历史可追溯。
   - 完成条件：涉及实体关系、约束或不变量时，`domain-model.md` 已同步；不变量变更具备高风险分析和生效依据。
3. 写入 `product-fact-update-record.md`，更新待生效变更登记，并标识需要重新检查的依赖迭代。
   - 完成条件：更新范围和下游影响已记录。
4. 运行事实源 lint。
   - 完成条件：lint 通过；否则已记录问题和后续处理。
