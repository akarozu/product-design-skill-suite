# 新需求启动 SOP

更新时间：2026-07-28

## 1. 触发条件

用户要求创建、整理、建档或开始一个新需求时使用本 SOP。

## 2. 最小输入

| 字段 | 规则 |
|---|---|
| 需求名称或一句话诉求 | 必需；缺失时先问用户 |
| 涉及端 | 可缺省；缺失时写入待确认 |
| 涉及模块 | 可缺省；后续通过产品事实源检索补齐 |
| 原始材料 | 可缺省；有截图、反馈、草稿、链接时原样保留 |
| 目标时间 | 可缺省；只用于后续范围判断 |

只有一句话诉求也可以建档，但不能跳过阶段 1 门禁。

## 3. 命名规则

| 对象 | 格式 | 示例 |
|---|---|---|
| 需求 ID | `REQ-{YYYYMM}-{short-name}` | `REQ-202607-role-switch` |
| 迭代 ID | `{YYYY-MM}-{short-name}` | `2026-07-role-switch` |
| 初始版本 | `v0.1-draft` | `v0.1-draft` |

`short-name` 用英文小写短横线。无法确定时由 Codex 先生成，并写入 `state.md / 明确假设`。

## 4. 创建产物

必须创建或更新：

```text
requirements/iterations/{iteration-id}/
  state.md
  README.md
  intake.md
  change-log.md

product-prototypes/iterations/{iteration-id}/
  README.md
```

只有涉及端已明确时，才创建端侧原型目录：

```text
requirements/iterations/{iteration-id}/working/
requirements/iterations/{iteration-id}/working/surfaces/{surface-id}/prd.md
product-prototypes/iterations/{iteration-id}/working/{surface-id}/
requirements/iterations/{iteration-id}/releases/{version}/
product-prototypes/iterations/{iteration-id}/releases/{version}/{surface-id}/
```

## 5. 执行动作

1. 生成需求 ID、迭代 ID、初始版本。
2. 创建迭代目录和原型迭代目录。
3. 基于模板生成 `state.md`、`working/intake.md`、`change-log.md`，并创建 `working/` 和端侧工作稿目录；仅在冻结时创建 `releases/{version}/`。
4. 把用户原始输入写入 `intake.md / 原始输入`。
5. 把当前阶段写为阶段 1，状态写为 `draft`。
6. 记录已知信息、明确假设、待确认问题和下一步。
7. 调用 `methods/requirement-intake/README.md` 继续阶段 1。

## 6. 必须询问用户

| 情况 | 问法 |
|---|---|
| 缺少一句话诉求 | “这个需求一句话想解决什么？” |
| 管理后台和移动端边界会影响建档 | “本次先做管理后台、移动端，还是跨端都做？” |
| 需求目标存在互斥方向 | “这次优先解决 A 还是 B？” |
| 可能删除能力、改核心权限或改核心数据对象 | “这个变化是否已确认可以影响现有用户和历史数据？” |
| 用户要求直接提交 Hotline 但阶段 1 门禁未过 | “当前输入不足以提交评审，需要先补齐哪些关键信息。” |

## 7. 完成门禁

| 检查项 | 通过标准 |
|---|---|
| 目录 | 迭代目录和原型迭代目录已创建 |
| 状态 | `state.md` 有当前阶段、状态、版本、下一步 |
| 原始输入 | `intake.md` 已保留用户原话或材料说明 |
| 版本 | 需求 ID、迭代 ID、初始版本已确定 |
| 变更记录 | `change-log.md` 已记录建档动作 |
| 下一步 | 已进入阶段 1，或明确阻塞问题 |

## 8. 禁止项

- 不一次性生成阶段 2-6 的全部产物。
- 不把一句话诉求直接写成 PRD 结论。
- 不在涉及端不明时提前创建无关端侧原型目录。
- 不用对话记忆替代 `state.md`。
