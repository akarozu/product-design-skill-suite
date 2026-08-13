# 迭代工作稿与历史版本布局

## 1. 标准目录

新迭代使用以下结构。`working/` 是唯一允许持续修改的工作稿；`releases/{version}/` 是同版本、不可变且可复现的历史快照。

```text
requirements/iterations/{iteration-id}/
  state.md                         # 控制面：当前阶段、版本、门禁、下一步
  change-log.md                    # 控制面：修改历史
  working/
    intake.md
    product-fact-context.md
    analysis.md
    shared-context.md
    surfaces/{surface-id}/prd.md
  releases/{version}/
    snapshot-manifest.json
    intake.md
    product-fact-context.md
    analysis.md
    shared-context.md
    surfaces/{surface-id}/prd.md

product-prototypes/iterations/{iteration-id}/
  README.md
  working/{surface-id}/             # 当前可修改的 HTML 原型
  releases/{version}/{surface-id}/  # 与需求快照同版本的冻结原型
```

`state.md`、`change-log.md` 和迭代 README 是控制记录，不随每次编辑复制出工作版本；冻结时需将它们的冻结时副本纳入需求快照。评审、开发、前置依赖和事实回写只能引用 `releases/{version}/`，不得引用 `working/`。

## 2. 冻结规则

每次冻结必须同时生成：

1. `requirements/iterations/{iteration-id}/releases/{version}/`；
2. `product-prototypes/iterations/{iteration-id}/releases/{version}/`（无原型时在冻结记录标明不适用）；
3. 每个已生成快照目录中的 `snapshot-manifest.json`，记录版本、来源工作稿、文件清单、SHA-256 和生成时间。

冻结记录、`package-manifest.json`、待生效变更登记和评审包必须只引用相同 `{version}` 的快照路径。创建快照后，任何修订都先在 `working/` 中进行，并以新的版本再次冻结。

## 3. 兼容策略

旧项目可继续读取以下旧路径，不要求搬迁或重写历史：

- `requirements/iterations/{iteration-id}/admin-prd.md`、`mobile-prd.md` 与 `surfaces/{surface-id}/prd.md`；
- `product-prototypes/iterations/{iteration-id}/{surface-id}/{version}/`。

只要发生新的实质性修改或新的迭代，就迁移到 `working/`；旧版冻结快照保持原样。不得混用旧工作稿和新工作稿来生成同一冻结版本。
