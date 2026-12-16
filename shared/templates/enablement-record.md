# 一线宣导与操作指引记录：{需求名称}

> 唯一记录点：`{project_root}/enablement/enablement-record.md`。每次冻结判定、每次上线滚动都在本文件追加/更新，不要另起记录文件。

## 1. 当前生效状态

| 项目 | 内容 |
|---|---|
| 全量操作指引文件 | `enablement/{文件名}.html` |
| 当前全量版本 | v{X.Y} |
| 绑定迭代 / 生效版本 | `{iteration-id}` / `{version}`（交付状态 `effective`） |
| 来源需求快照 | `requirements/iterations/{iteration-id}/releases/{version}/`（清单哈希 `{hash}`） |
| 来源原型快照 | `product-prototypes/iterations/{iteration-id}/releases/{version}/`（清单哈希 `{hash}`） |
| 构建源 | `enablement/build/` |
| 最近自检 | `{YYYY-MM-DD}` / `check-enablement-deck.js` / 退出码 0（`TOTAL\|n\|0`） |

## 2. 迭代判定与增量记录

> 判定结论填「适用」或「不适用」；不适用时"判定依据"写具体原因，"增量短 deck"填「—」。

| 迭代 | 冻结版本 | 判定时间 | 判定 | 判定依据 | 用户确认 | 增量短 deck 路径 | 增量自检 | 全量是否已更新（上线） |
|---|---|---|---|---|---|---|---|---|
| `{iteration-id}` | `{version}` | `{YYYY-MM-DD}` | 适用 / 不适用 |  | 是 / 否 | `enablement/increments/{iteration-id}/{version}/…html` | `TOTAL\|n\|0` | 是（`{version}`）/ 否 / — |

## 3. 全量操作指引版本历史

| 全量版本 | 生效日期 | 来源迭代 / 版本 | 本次改动范围 | 来源快照哈希 | 自检结论 |
|---|---|---|---|---|---|
| v{X.Y} | `{YYYY-MM-DD}` | `{iteration-id}` / `{version}` |  |  | `TOTAL\|n\|0` |

## 4. 遗留与备注

- 
