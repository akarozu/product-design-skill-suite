# PRD 写作 SOP

更新时间：2026-07-30

## 1. 使用时机

阶段 3 需要把 `analysis.md` 和 `product-fact-context.md` 转成端侧 PRD 时使用。

本目录只负责 PRD 写作方法，不负责 HTML 原型生成、版本冻结、Multica 交付包或产品事实源回写。

## 2. 必读输入

| 输入 | 用途 |
|---|---|
| `requirements/iterations/{iteration-id}/working/analysis.md` | 需求结论、范围、风险、PRD 写作指令 |
| `requirements/iterations/{iteration-id}/working/product-fact-context.md` | 当前事实、影响对象、缺口和回归建议 |
| `templates/iteration-prd.md` | PRD 输出结构 |
| `requirements/pending-change-register.md` | 存在前置待生效依赖时读取 |

按需读取：

| 文件 | 使用场景 |
|---|---|
| `admin-console.md` | 管理后台页面、配置、列表、审批、报表、导入导出 |
| `mobile-app.md` | 移动端任务流、触达、弱网、设备能力、移动交互 |
| `workflow-requirements.md` | 跨角色、跨页面、状态流转、异常分支 |
| `data-and-field-rules.md` | 字段、数据来源、展示、编辑、校验、脱敏 |
| `permission-requirements.md` | 角色、权限、数据范围、审批责任 |

## 3. 写作顺序

1. 判断涉及端：管理后台、移动端、客户侧页面或跨端。
2. 先写 `working/shared-context.md`，固定跨端共同背景、边界、术语和依赖。
3. 按涉及端生成对应 PRD；不涉及的端写明无需生成。
4. 如果存在前置待生效依赖，在 PRD 的“前置依赖”章节写清依赖 ID、状态、版本和变化处理方式。
5. 按页面、流程、字段、权限、数据规则、验收标准逐项落地。
6. 把产品事实源缺口写入 `product-fact-update-checklist.md`，不写入事实源主体。
7. 写完后执行 `checklists/prd-quality-check.md`。

## 4. PRD 必须可开发

| 维度 | 必须写清 |
|---|---|
| 边界 | 本次做什么、不做什么、后续做什么 |
| 页面 | 页面 ID、入口、区域、状态、操作 |
| 流程 | 触发条件、主路径、分支异常、状态变化 |
| 字段 | 字段 ID、显示名、来源、展示、编辑、校验、脱敏 |
| 权限 | 谁可见、谁可操作、谁审批、数据范围 |
| 规则 | 计算、校验、状态、触达、留痕、失败处理 |
| 验收 | 可验证条件，不写抽象口号 |
| 原型引用 | HTML 原型路径、页面 ID、覆盖状态 |

## 5. 禁止项

- 不把 `analysis.md` 原样复制成 PRD。
- 不把产品事实源全文复制进 PRD。
- 不替开发拆 issue 或写实现方案。
- 不把未确认问题包装成已确定需求。
- 不跳过权限、字段、状态、异常和验收。

端侧差异只在 `admin-console.md`、`mobile-app.md` 中读取；流程、数据/字段和权限方法只在相应规则命中时叠加。
