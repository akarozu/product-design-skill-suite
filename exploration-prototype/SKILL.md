---
name: exploration-prototype
description: 用低成本、可丢弃的原型验证一个 UI、交互、状态或业务规则假设。适用于问题尚未确认、需要比较方案或快速压测场景，且不应替代正式 PRD 和可冻结规格原型。
---

# 探索型原型

执行前先定位 `{resources_root}`：从本 Skill 目录向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录，即为 `{suite_root}`（`{resources_root}` 取该目录下实际存在的 `shared/`：扁平安装形态即 `{suite_root}/shared`，带 `skills/` 层的分发包为 `{suite_root}/skills/shared`）；完整解析契约见 `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md`。以下 `../shared/` 资源均从 `{resources_root}/` 读取。

## 核心步骤

1. 读取 `../shared/methods/prototype-design/exploration-prototype.md` 和相关需求材料；为本次探索定义一个可回答的问题及判断标准。
   - 完成条件：问题、假设、比较方案和结论判定方式已记录。
2. 在独立探索目录制作最小可运行稿，只覆盖回答该问题所需的场景和状态。
   - 完成条件：不覆盖基线、迭代规格原型或冻结版本。
3. 记录结论、证据、未解决项和后续去向。
   - 完成条件：确认的产品结论已回流到需求分析、UI 决策或 PRD；原型本身不作为交付承诺。

## 交付边界

探索原型可被丢弃，不能直接冻结、提交评审或回写产品事实源。
