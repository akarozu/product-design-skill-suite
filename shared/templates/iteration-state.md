# 迭代状态

更新时间：{YYYY-MM-DD}

## 1. 迭代信息

| 项目 | 内容 |
|---|---|
| iteration_id | {iteration-id} |
| requirement_id | {REQ-ID} |
| requirement_name | {需求名称} |
| 当前版本 | {version} |
| 当前阶段 | stage-1 |
| 当前模块 | intake |
| 产物成熟度 | imported / normalized / fact_checked / review_candidate / frozen |
| 交付状态 | not_submitted / hotline_reviewing / revision_required / approved / developing / effective / cancelled / archived |
| 分发状态 | 未冻结 / local_frozen / portable_ready / remotely_published |
| 最近更新人 | Codex |

## 2. 当前阶段

| 项目 | 内容 |
|---|---|
| stage_id | stage-1 |
| stage_name | 需求输入、轻量现状预检、澄清与问题定义 |
| 阶段目标 | {阶段目标} |
| 当前任务 | {当前任务} |

## 2.1 任务路由与产物盘点

| 项目 | 内容 |
|---|---|
| 用户目标动作 | 新建 / 规范化 / 分析 / 规格补全 / 原型 / 冻结评审 / 反馈 / 回写 |
| 入口材料 | 路径、附件或对话来源 |
| 已有产物与成熟度 |  |
| 本次调用模块 | intake / analysis / spec-prototype / freeze-review / feedback / fact-maintenance |
| 缺失前置条件 | 无 / 说明 |
| 路由结论 |  |

## 3. 已完成产物

| 产物 | 路径 | 状态 | 版本 | 备注 |
|---|---|---|---|---|
| 迭代说明 | `requirements/iterations/{iteration-id}/README.md` | 待生成 | - | - |
| 需求输入 | `requirements/iterations/{iteration-id}/intake.md` | 待生成 | - | - |
| 变更记录 | `requirements/iterations/{iteration-id}/change-log.md` | 待生成 | - | - |

## 4. 当前有效输入

| 类型 | 路径或来源 | 说明 |
|---|---|---|
| 用户原始诉求 | 对话 / 附件 / 外部材料 | 必须保留原意 |

## 5. 用户已确认事项

- 暂无。

## 6. 明确假设

- 暂无。

## 7. 待确认问题

- 暂无。

## 8. 阻塞问题

- 暂无。

## 9. 前置依赖

| 依赖需求 ID | 依赖迭代 ID | 当前状态 | 影响 | 是否需重检 |
|---|---|---|---|---|
| 无 | 无 | 无 | 无 | 否 |

## 10. 最近一次门禁结果

| 阶段 | 检查项 | 结论 | 说明 |
|---|---|---|---|
| stage-1 | intake.md 是否生成 | 未检查 | - |

## 11. 下一步

| 项目 | 内容 |
|---|---|
| 建议动作 | 继续完成当前阶段 |
| 应读取文件 | `stage-cards/stage-1-intake.md` |
| 应执行阶段卡片 | `stage-cards/stage-1-intake.md` |
| 是否等待用户指示 | 是 / 否 |
| 已复述阶段结论 | 是 / 否 |
| 用户继续指令 | 未收到 / 已收到 |

## 12. 检查点

### Checkpoint {YYYY-MM-DD}

| 项目 | 内容 |
|---|---|
| 当前阶段 | stage-1 |
| 已完成 | 暂无 |
| 当前判断 | 暂无 |
| 未确认事项 | 暂无 |
| 下一步 | 完成需求输入与澄清 |
