---
name: prd-writing
description: 将需求整理、补全或修订为可开发、可测试的 PRD。适用于新写 PRD、统一旧文档格式，或补足规格缺口。
---

# PRD 规范化与编写

执行前先定位 `{resources_root}`：从本 Skill 目录向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录，即为 `{suite_root}`（`{resources_root}` 取该目录下实际存在的 `shared/`：扁平安装形态即 `{suite_root}/shared`，带 `skills/` 层的分发包为 `{suite_root}/skills/shared`）；完整解析契约见 `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md`。以下 `../shared/` 资源均从 `{resources_root}/` 读取。

## 核心步骤

1. 读取迭代分析和事实上下文（如存在）、`../shared/methods/prd-writing/README.md`、适用端侧/流程/权限/数据规则方法及 PRD 模板。
   - 完成条件：已选择与目标端匹配的方法，未加载无关细节。
2. 导入 PRD 时保留原意；新增内容在确认前标为建议、假设或开放问题。
   - 完成条件：格式修订与业务变更可以区分和追溯。
3. 将 P0/P1 `US-*` 用户故事关联到范围、页面或流程、验收和适用的原型验证；每个客户端使用 `{surface-id}`。
   - 完成条件：PRD 覆盖范围、权限、字段、数据规则、状态、流程和验收，开发与测试可据此执行。
4. 按产物成熟度标记输出：只做格式工作为 `normalized`；事实、规则、验收与必要原型齐备后才为 `review_candidate`。
   - 完成条件：交付正文不混入内部事实源跟踪信息。
