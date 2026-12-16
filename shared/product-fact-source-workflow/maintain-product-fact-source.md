# 产品事实源维护 SOP

更新时间：2026-07-30

## 1. 触发条件

只有变化已确认生效时使用本 SOP。

可作为生效依据：

- 已上线。
- 已开发完成并验收。
- 用户明确确认为当前规则。
- 线上系统已按该方式运行。
- 历史事实已被确认。

## 2. 不写入主体

- 未确认设想。
- 迭代草稿。
- 评审中的方案。
- 未来规划。
- Hotline 评论中的临时意见。
- 开发中尚未验收的实现。
- 无法确认的猜测。
- 智能体推断。

这些内容进入迭代文档、反馈记录、`product-fact-update-checklist.md` 或 `gaps.md`。

## 3. 必读输入

```text
product-fact-update-checklist.md
requirements/pending-change-register.md
已确认生效的 PRD / 变更说明 / 验收结论
product-fact-source/index.md
product-fact-source/glossary.md
product-fact-source/domain-model.md（涉及核心对象、关系、约束或不变量时）
相关 product-fact-source/**/*.md
checklists/product-fact-quality-check.md
product-fact-source/fact-source-log.md
```

## 4. 维护动作

1. 判断每项变化是否已确认生效。
2. 定位受影响对象。
3. 更新对象文件。
4. 更新领域模型、索引、术语和引用关系。
5. 处理废弃、冲突、缺口。
6. 必要时新增决策记录。
7. 必要时同步当前生效原型索引。
8. 更新 `requirements/pending-change-register.md` 中当前迭代状态为 `effective`，并标记依赖它的后续迭代需重检。
9. 更新 `product-fact-source/fact-source-log.md`。
10. 生成 `product-fact-update-record.md`。
11. 执行质量检查。
12. 运行事实源 lint，并单独回看 `gaps.md`、`fact-source-log.md`、`domain-model.md` 的表格结构：列数是否与表头一致、追加的行是否落在正确的章节下、缺口 ID 是否唯一、**卡片里的缺口 ID 是否都已在 `gaps.md` 登记且状态一致**。**lint 通过不等于结构完整**——脚本能查表格列数、行归属、ID 唯一与登记闭环，查不出缺口描述是否清楚、状态是否真实反映进展，这些必须逐表回看。
    - 新增缺口先写 `gaps.md` 拿 ID，再写进卡片；卡片状态不单独维护，随登记簿同步。
    - 缺口按五列写，编号只进「关联对象」列并写成 `中文名（编号）`；新增或改名事实卡时同步 `id-index.md`，否则业务方查不到这个编号叫什么。
13. 按冻结时的一线培训交付物判定处理一线培训交付物：**适用** → 在项目根 `enablement/` 既有构建源上把累积全量操作指引滚动到新版本并跑自检退出码 0，在 `enablement/enablement-record.md` 记录生效版本、快照哈希、改动范围与自检结论；**不适用** → 记录原因。详见 `methods/enablement-delivery/README.md`。

## 5. 受影响对象定位

| 变更 | 优先检查 |
|---|---|
| 新增模块 | `product/information-architecture.md`、`modules/`、`index.md` |
| 新增页面 | `pages/`、`modules/`、`product/navigation.md`、`prototypes/` |
| 页面字段 | `pages/`、`data-objects/`、`business-rules/` |
| 流程 | `flows/`、`pages/`、`data-objects/`、`business-rules/` |
| 权限 | `roles/`、`pages/`、`business-rules/` |
| 数据对象 | `data-objects/`、`pages/`、`flows/`、`business-rules/` |
| 实体、关系、约束或不变量 | `domain-model.md`、`data-objects/`、`concepts/`、`invariants/`、相关 `flows/`、`business-rules/` |
| 业务规则 | `business-rules/`、`flows/`、`pages/`、`data-objects/` |
| UI 模式 | `ui-patterns/`、相关页面、相关原型 |
| 废弃能力 | 原对象文件、`index.md`、所有引用方 |
| 重要决策 | `decisions/`、受影响对象 |

## 6. 废弃处理

废弃对象不删除，按以下方式处理：

1. 状态改为 `deprecated`。
2. 记录废弃原因和时间。
3. 记录替代对象或新规则。
4. 更新索引。
5. 检查所有引用方。

## 7. 冲突和缺口

| 情况 | 处理 |
|---|---|
| 两个文件对同一事实冲突 | 标记待确认，写入 `gaps.md` |
| 事实缺失但影响当前需求 | 写入 `product-fact-context.md` 和 `gaps.md` |
| 待确认信息影响评审或开发 | 标记 high |
| 用户确认后 | 修正对象文件、索引和缺口状态 |
| 只有智能体推断、没有来源确认 | 不回写主体，保留在待确认或分析产物 |

## 8. 决策记录

以下情况新增 `decisions/` 记录：

- 改变核心流程、权限边界、数据模型或重要规则。
- 选择一个方案并放弃其他方案。
- 因技术、合规或安全要求改变产品方案。

## 9. 完成门禁

按 `checklists/product-fact-quality-check.md` 检查。最低要求：

- 受影响对象已更新。
- 索引和引用已同步。
- 涉及领域模型的变化已同步实体分类、关系、约束或不变量；修改不变量已完成高风险分析。
- 废弃内容可追溯。
- 冲突和未确认内容未混入主体事实。
- 主体事实变更已写入 `fact-source-log.md`。
- `product-fact-update-record.md` 记录本次回写范围。
- `pending-change-register.md` 已更新当前迭代状态。
- `gaps.md` 与 `fact-source-log.md` 表格结构完整：数据行列数与表头一致、表格块内无孤儿行、缺口 ID 无重复、缺口行未落到 `## 2. 未取得材料` 之下。
- 缺口登记闭环成立：本轮改动涉及的卡片缺口均已在 `gaps.md` 登记，卡片状态与登记簿一致。
- 缺口可读性守住：业务两列无内部编号、「关联对象」全部为 `中文名（编号）`、新增编号已进 `id-index.md`。
- 事实源 lint 报 0 error；若仍有 error，已定位到具体文件与行并记录处理计划。
