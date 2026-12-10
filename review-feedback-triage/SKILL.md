---
name: review-feedback-triage
description: 登记、分类、定级并分流产品或 Hotline 评审反馈，不覆盖冻结源文件。适用于收到评审意见、判断是否采纳，或准备返修与重新提交。
---

# 评审反馈分流

执行前先定位 `{resources_root}`：从本 Skill 目录向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录，即为 `{suite_root}`（`{resources_root}` 取该目录下实际存在的 `shared/`：扁平安装形态即 `{suite_root}/shared`，带 `skills/` 层的分发包为 `{suite_root}/skills/shared`）；完整解析契约见 `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md`。以下方法、模板和清单均从该目录读取。

## 核心步骤

1. 读取反馈回收方法、反馈模板及关联的冻结快照、评审包、事实上下文、一致性报告和待生效变更登记。
   - 完成条件：每条意见都能追溯到原文和对应版本。
2. 保留原文，为每条反馈记录 ID、类别、严重程度、采纳决定、受影响文件、责任人和回流模块。
   - 完成条件：客观或影响问题回需求分析；规格/原型问题分别回对应 Skill；包/版本问题回冻结；事实问题回检索或维护。
3. 更新 `review-feedback.md`、`revision-summary.md`、`state.md` 和 `change-log.md`。
   - 完成条件：返修路径、未决项和下一次提交条件清楚，冻结源文件未被本 Skill 改写。

## 交付边界

涉及范围、权限、数据模型或冲突取舍的实质决策必须请产品经理确认。
