# 产品设计工作流 v0.4 设计

更新时间：2026-07-31

## 1. 改造目标

v0.4 保留六阶段作为产品产物的生命周期和质量门禁，但将它们同时定义为可独立调用的能力模块。产品经理可以从已有 PRD、原型、评审反馈或上线确认直接切入；智能体只补齐该动作进入目标状态所必需的前置条件，不机械重跑前序全部工作。

本文件是 v0.4 的设计说明；执行规则以 `PRODUCT-DESIGN-PROTOCOL.md` 和 `workflow.manifest.yaml` 为准。

## 2. 三层模型

```text
任意输入或已有产物
  → 任务路由与产物盘点（控制层，不是第七阶段）
  → 六个能力模块（按需调用，可回流）
  → 产物成熟度与交付门禁（决定能否冻结、评审或回写）
```

### 2.1 任务路由与产物盘点

每次任务先识别用户意图、已有文件、目标动作、当前成熟度、缺失前置条件和可调用模块。它必须保留外部输入原件/路径，并将盘点结论写入 `state.md`；不产出新的业务结论，也不替代阶段 1。

### 2.2 六个能力模块

| 模块 ID | 对应阶段 | 能力 | 可直接输入 |
|---|---|---|---|
| `intake` | 阶段 1 | 建档、输入保全、澄清、轻量预检 | 想法、反馈、旧 PRD、截图 |
| `analysis` | 阶段 2 | 事实校准、影响与方案分析 | 已有需求、变更请求、影响问题 |
| `spec-prototype` | 阶段 3 | PRD 标准化、规格补全、UI/原型 | PRD 草稿、页面说明、原型草稿 |
| `freeze-review` | 阶段 4 | 校验、真实冻结、评审包 | 评审候选 PRD/原型 |
| `feedback` | 阶段 5 | 反馈登记、分类和回流 | Hotline/业务/开发反馈 |
| `fact-maintenance` | 阶段 6 | 生效确认后的事实源/基线回写 | 上线、验收或生效确认 |

独立调用不等于允许绕过门禁：模块可以生成较低成熟度的产物，只有满足目标动作的前置条件才能提升成熟度。

### 2.3 产物成熟度

| 成熟度 | 含义 | 可执行动作 |
|---|---|---|
| `imported` | 外部导入，原意已保留，尚未标准化或校验 | 规范化、盘点 |
| `normalized` | 已符合模板和稳定 ID 约定，业务正确性未充分校验 | 补全、分析、制作原型 |
| `fact_checked` | 已由当前产品事实源校准，缺口和假设已分离 | 编写/补全正式规格 |
| `review_candidate` | PRD、原型及验收具备评审候选条件 | 一致性检查、冻结 |
| `frozen` | 不可变快照已生成，可供评审 | Hotline 评审 |

产物成熟度与交付状态是两个正交字段。`frozen` 表示冻结快照已存在；是否正在评审、已批准、开发中或已生效，由交付状态表示。

| 交付状态 | 含义 |
|---|---|
| `not_submitted` | 尚未提交评审 |
| `hotline_reviewing` | Hotline 评审中 |
| `revision_required` | 反馈要求修订 |
| `approved` | 已评审通过，尚未生效 |
| `developing` | 开发中或待上线 |
| `effective` | 已验收、上线或被用户确认生效 |
| `cancelled` / `archived` | 已取消 / 已归档 |

## 3. 已有 PRD 的标准路径

当用户说“已有 PRD，只需按规范整理”时，路由层先将原文件登记为 `imported`，再按材料完整度选择：

| 情况 | 调用路径 | 输出限制 |
|---|---|---|
| 只调整格式、章节、ID、链接 | `intake`（轻量建档）→ `spec-prototype` | 输出为 `normalized`，不可直接冻结 |
| 缺现状依据、权限、规则、验收或影响范围 | `intake` → `analysis` → `spec-prototype` | 经事实校准后可成为 `review_candidate` |
| 已有 PRD/原型且要提交评审 | 先盘点成熟度；缺一致性或冻结快照则调用 `freeze-review` | 只有 `frozen` 可交付 |

标准化不得悄然改变业务含义。所有补写内容必须标为“补全建议 / 假设 / 待确认”，直到被事实或用户确认。

## 4. 状态、阶段与授权

- `stage_id` 只使用 `stage-1` 至 `stage-6`；展示名可使用阶段名称，不再把 `stage-3-spec-prototype` 等别名写入状态字段。
- `artifact_maturity` 只使用本文件的成熟度枚举；`delivery_status` 使用交付状态枚举；`current_module` 记录当前调用模块。
- 阶段产物检查与用户授权分离：先完成并记录产物门禁，再向用户复述；未收到继续指令时仅限制跨模块/跨阶段推进，不否定已完成的门禁。

## 5. 真实冻结

`frozen` 必须指向不可变实体：版本快照目录和/或 Git commit/tag。冻结记录、评审包、待生效登记必须引用同一快照标识，不能仅引用会被后续修改的工作目录。

建议快照位置：

```text
requirements/iterations/{iteration-id}/releases/{version}/
product-prototypes/iterations/{iteration-id}/releases/{version}/
```

若使用 Git，记录对应 commit/tag；若未使用 Git，必须保留上述只读快照目录及清单哈希。工作稿与快照的完整布局及兼容策略见 `ITERATION-VERSION-LAYOUT.md`。

## 6. 可扩展端模型

端不再限定为管理后台和移动端。任何端以 `{surface-id}` 表示，例如 `admin`、`mobile`、`customer-scan`。端侧 PRD 和原型路径统一为：

```text
requirements/iterations/{iteration-id}/working/surfaces/{surface-id}/prd.md
product-prototypes/iterations/{iteration-id}/working/{surface-id}/
```

既有 `admin-prd.md`、`mobile-prd.md` 可继续兼容；新迭代优先采用统一目录。

## 7. 自动化优先级

1. 校验阶段/状态枚举、必需文件、路径和冻结引用。
2. 校验 PRD、原型与一致性检查中的稳定 ID 覆盖。
3. 生成迭代目录、状态初始化、端侧索引和冻结清单。
4. 再考虑自动汇总评审包；业务判断保持由产品侧完成。

## 8. Skill 套件

六个模块描述生命周期，不等于六个 Skill。Skill 按专业方法拆分；产品经理只通过 `product-design-orchestrator` 进入。当前本地套件位于 `../product-design-skill-suite/`，并由 `skills.manifest.yaml` 声明。

| 生命周期模块 | 调用的专业 Skill |
|---|---|
| 路由 | `product-design-orchestrator` |
| 阶段 1 | `requirement-intake` |
| 阶段 2 | `product-fact-source-retrieve-impact`、`product-requirement-analysis` |
| 阶段 3 | `prd-writing`、`product-ui-system`、`html-prototype-builder` |
| 阶段 4 | `prd-prototype-consistency`、`version-freeze-review-package` |
| 阶段 5 | `review-feedback-triage` |
| 阶段 6 | `product-fact-source-maintain` |
| 专项 | `product-fact-source-build` |

总控 Skill 必须按用户目标加载最少的专业 Skill；不要求 PM 选择或理解它们。事实源建设、检索与维护必须独立，以避免把当前事实、分析上下文和待生效变更混写。
