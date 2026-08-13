# 产品事实源回写接入 SOP

更新时间：2026-07-28

## 1. 触发条件

只有变化已确认生效时使用本 SOP。

可接手：

- 已上线。
- 已验收。
- 用户明确确认某项规则已成为当前事实。
- 线上系统已经按该方式运行。
- 产品事实源错误或缺口已有确认依据。

不可接手：

- 草稿、讨论中、评审中、开发中未验收。
- 评审通过但未确认生效。
- 无依据推测。

## 2. 专项方法

完整维护方法只维护在：

```text
product-fact-source-workflow/maintain-product-fact-source.md
```

本文件只负责阶段 6 接入。

## 3. 必读输入

| 输入 | 目的 |
|---|---|
| `product-fact-update-checklist.md` | 找到待回写项 |
| `requirements/pending-change-register.md` | 更新待生效变更状态 |
| 已确认生效的 PRD 或变更说明 | 判断事实变化 |
| 相关产品事实源对象 | 修改当前事实 |
| `product-fact-source/index.md` | 更新索引 |
| `product-fact-source/glossary.md` | 对齐术语 |
| `product-fact-source-workflow/maintain-product-fact-source.md` | 执行回写 |
| `checklists/product-fact-quality-check.md` | 质量检查 |

必要时读取 `product-fact-context.md`、`revision-summary.md`、`freeze-record.md`、已生效 HTML 原型。

## 4. 必须输出或更新

```text
product-fact-update-record.md
requirements/pending-change-register.md
product-fact-source/index.md
product-fact-source/**/*.md
```

按需更新：

```text
product-fact-source/glossary.md
product-fact-source/decisions/*.md
product-fact-source/gaps.md
product-prototypes/baseline/
product-prototypes/baseline/prototype-map.md
snapshots/product-fact-source/{snapshot-id}/
```

## 5. 回写判断

| 内容状态 | 写入主体 | 处理 |
|---|---|---|
| 已上线 / 已验收 / 用户确认生效 | 是 | 回写主体并记录 |
| 评审通过但未生效 | 否 | 保留在迭代材料或待回写清单 |
| Multica 反馈 | 否 | 先进入反馈分流 |
| 缺口但未确认 | 否 | 写入 `gaps.md` 或待确认 |
| 确认废弃旧能力 | 是 | 标记 `deprecated`，记录替代关系 |

## 6. 执行动作

1. 逐项读取 `product-fact-update-checklist.md`。
2. 判断是否已确认生效。
3. 按专项方法更新对象文件。
4. 更新索引、术语、引用关系。
5. 需要时记录产品决策。
6. 需要时同步回写基线原型和 `prototype-map.md`。
7. 更新 `pending-change-register.md`：当前迭代改为 `effective`，依赖当前迭代的后续需求标记需重检。
8. 生成 `product-fact-update-record.md`。
9. 执行质量检查。
10. 更新 `state.md`。

## 7. 完成门禁

执行：

```text
checklists/product-fact-quality-check.md
```

通过标准：

- 所有已确认生效项都有处理结果。
- 新增或修改对象有稳定 ID。
- 索引和引用关系已同步。
- 废弃内容有原因和替代关系。
- `product-fact-update-record.md` 可追溯本次回写。
- `pending-change-register.md` 状态已同步。
