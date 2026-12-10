# 版本管理 SOP

更新时间：2026-07-29

## 1. 触发条件

出现以下任一情况时使用本 SOP：

- 新需求建档。
- PRD、原型、评审包或产品事实源待办发生关键变化。
- 进入一致性检查、冻结、Hotline 评审、反馈修订或产品事实源回写。

## 2. 权威文件

| 文件 | 职责 |
|---|---|
| `state.md` | 当前阶段、当前状态、当前版本、冻结版本、下一步 |
| `change-log.md` | 变更历史的**唯一载体**：发生了什么变化、谁触发、影响哪些文件；PRD / 需求说明书 / UAT 案例均不承载变更过程 |
| `working/` | 可持续修改的 PRD、分析、上下文与端侧原型工作稿 |
| `releases/{version}/` | 同版本不可变需求与原型快照，供评审、开发和依赖引用 |
| `freeze-record.md` | 冻结版本的文件路径、原型路径、commit / tag、门禁结论 |
| `requirements/pending-change-register.md` | 登记已冻结但尚未生效的需求变化和可依赖状态 |

版本状态必须写入 `state.md`。关键修改必须写入 `change-log.md`。

## 3. 产物成熟度与交付状态

```text
imported → normalized → fact_checked → review_candidate → frozen

not_submitted → hotline_reviewing → revision_required / approved → developing → effective → archived
```

产物成熟度决定产物是否达到冻结条件；交付状态决定其评审、开发与生效进度；分发状态决定其他机器能否访问交付物。三者都必须记录在 `state.md`，不可互相替代。

| 产物成熟度 | 是否可改工作副本 | 规则 |
|---|---|---|
| `imported` / `normalized` / `fact_checked` / `review_candidate` | 可以 | 记录关键变更；达到 `review_candidate` 后重新做一致性检查 |
| `frozen` | 可以新建工作版本 | 不得覆盖其不可变快照 |

| 交付状态 | 规则 |
|---|---|
| `not_submitted` | 尚未提交评审；可处于本地冻结或便携包就绪状态 |
| `hotline_reviewing` | 团队远端访问已验证后提交；不得覆盖已提交材料；反馈进入阶段 5 |
| `revision_required` | 新建修订版本并回流到阶段 2、3 或 4 |
| `approved` | 不代表当前事实，等待开发或生效确认 |
| `developing` | 开发中或待上线，不得回写事实源 |
| `effective` | 触发产品事实源回写 |
| `cancelled` / `archived` | 不再作为可交付工作版本 |

产物成熟度为 `frozen` 且交付状态为 `not_submitted`、`hotline_reviewing`、`approved` 或 `developing` 的迭代，必须登记到 `requirements/pending-change-register.md`。只有交付状态 `effective` 可以进入产品事实源主体。

产物成熟度只使用 `imported`、`normalized`、`fact_checked`、`review_candidate`、`frozen`；交付状态只使用上述表中枚举，且不得使用未定义别名。

| 分发状态 | 规则 |
|---|---|
| `未冻结` | 尚无不可变交付快照 |
| `local_frozen` | 已生成本地不可变快照；仅作者机器路径，不能提交 Hotline |
| `portable_ready` | 便携交付包已共享，且非作者机器已验证 PRD 与原型可访问；可进入 `hotline_reviewing` |
| `remotely_published` | 团队可访问 URL 已固定到同一 commit/tag 或快照清单，且已完成跨机验证；可进入 `hotline_reviewing` |

## 4. 版本号

| 场景 | 版本 |
|---|---|
| 初始草稿 | `v0.1-draft` |
| 草稿修订 | `v0.2-draft`、`v0.3-draft` |
| 首次评审 | `v0.x-review.1` |
| 反馈后重提 | `v0.x-review.2`、`v0.x-review.3` |
| 评审通过 | `v1.0-approved` |
| 确认生效 | `v1.0-effective` |

## 5. 必记变更

| 变化 | 必须动作 |
|---|---|
| 范围、页面、字段、权限、流程、状态机变化 | 记录 `change-log.md`，更新 `state.md` |
| 原型关键路径或状态变化 | 记录原型版本目录，必要时重新一致性检查 |
| 验收标准变化 | 记录影响 PRD 和评审包 |
| Hotline 反馈导致修改 | 关联反馈编号和修订版本 |
| 冻结后再修改 | 新建版本，不覆盖冻结记录 |
| 前置依赖状态或版本变化 | 更新 `pending-change-register.md`，依赖它的迭代标记需重检 |

轻微文案润色可以合并记录，但不得改变需求含义。

所有必记变更只写进 `change-log.md`，**不写进 PRD / 需求说明书 / UAT 案例正文**——那三份是当前版本的快照，出现“第 N 轮”“已迁出 / 已废止”等痕迹即视为混入过程信息。已迁出 / 撤销项的编号去向在本文件 §2 登记，交付正文只保留一句版本基线指针。

## 6. 冻结动作

冻结前读取：

```text
state.md
change-log.md
working/surfaces/{surface-id}/prd.md
`working/` 中的 HTML 原型目录
product-fact-context.md
consistency-check.md
```

冻结时必须：

1. 确认一致性检查无 P0。
2. 确认 PRD、原型、产品事实源上下文路径稳定。
3. 生成或更新 `freeze-record.md`。
4. 将 `working/`、`state.md`、`change-log.md` 和必要控制记录复制到 `requirements/iterations/{iteration-id}/releases/{version}/`；将各端 `product-prototypes/iterations/{iteration-id}/working/{surface-id}/` 复制到相同版本的原型 releases 目录。
5. 在需求与原型快照根目录各生成 `snapshot-manifest.json`，记录来源工作稿、文件清单、SHA-256 和生成时间；再记录清单哈希。若使用 Git，同步记录 commit/tag。
6. 如存在前置依赖，在冻结记录中固定依赖版本、状态和文件路径。
7. 把产物成熟度写为 `frozen`、分发状态写为 `local_frozen`、交付状态写为 `not_submitted`。
8. 把冻结版本、快照 ID 和路径写入 `state.md`。
9. 新增或更新 `requirements/pending-change-register.md` 中当前迭代记录，且只引用快照路径。

冻结后如需提交 Hotline：

1. 取得用户授权后，发布到团队 Git 仓库、静态原型站点或团队文件库；或生成并共享便携交付包。
2. 在 `package-manifest.json` 和评审包中记录团队 URL/包路径、commit/tag 或清单哈希。
3. 由非作者机器或指定评审者验证 PRD 与原型访问。
4. 已共享便携包并完成跨机验证时，将分发状态更新为 `portable_ready`；已发布远端并完成跨机验证时，更新为 `remotely_published`。两种状态均可将交付状态更新为 `hotline_reviewing`。

## 7. 完成门禁

| 检查项 | 通过标准 |
|---|---|
| 状态 | `state.md` 的产物成熟度、交付状态和版本明确 |
| 记录 | 关键修改已写入 `change-log.md` |
| 冻结 | 冻结版本存在不可变快照，后续修改未覆盖该快照 |
| 引用 | PRD、原型、评审包、反馈记录引用同一版本 |
| 分发 | 提交评审时，团队远端访问已验证；本地路径不是唯一入口 |
| 待生效登记 | 未生效冻结版本已登记；依赖版本变化已标记重检 |
| 下一步 | 需要重新检查、重新冻结或回写的事项已标记 |

## 8. 禁止项

- 不覆盖 `frozen` 或 `hotline_reviewing` 的提交材料。
- 不把 `approved` 直接写成产品事实源当前事实。
- 不用文件名变化代替版本记录。
- 不让 PRD 版本和原型版本各自漂移。
- 不让后续迭代依赖未登记、未冻结或版本不明的前置变化。
- 不把作者机器本地路径作为 Hotline 或开发人员的唯一交付入口。
