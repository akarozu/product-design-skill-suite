---
name: prd-prototype-consistency
description: 检查 PRD、原型、共享上下文、依赖与事实上下文是否一致。适用于冻结前、变更后复核，或定位规格与原型漂移。
---

# PRD 与原型一致性检查

执行前先定位 `{resources_root}`：从本 Skill 目录向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录，即为 `{suite_root}`（`{resources_root}` 取该目录下实际存在的 `shared/`：扁平安装形态即 `{suite_root}/shared`，带 `skills/` 层的分发包为 `{suite_root}/skills/shared`）；完整解析契约见 `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md`。以下方法、检查清单和脚本均从该目录读取或执行。

## 核心步骤

1. 读取一致性方法、检查清单、报告模板及相关 PRD、原型、共享上下文、事实上下文和依赖。
   - 完成条件：检查范围和版本边界明确。
2. 检查路径、版本、稳定 ID、P0/P1 用户故事追溯、页面上下文保真、页面、字段、动作、状态、权限、流程、数据规则、领域约束/不变量、验收和跨端规则。
   - 完成条件：每个 P0/P1 用户故事均关联范围与验收；UI 用户故事有原型路径或有效不适用理由。
   - 完成条件：既有页面改造已对照基线/当前页面证据，正式原型不是孤立字段或交互样例；缺少证据时已定级并记录去向。
   - 校验：先运行 `node {resources_root}/tools/check-prd-prototype-ids.js {PRD路径} {原型目录}`，再完成语义检查。
3. 在 `consistency-check.md` 记录每项差异的 P0/P1/P2、来源文件、责任处理和状态。
   - 完成条件：所有差异都有明确去向；P0 为零才允许冻结。

## 交付边界

不在本 Skill 中静默修改业务方向或源文件：分析缺口回需求分析，PRD 缺口回 PRD 编写，原型缺口回原型构建。
