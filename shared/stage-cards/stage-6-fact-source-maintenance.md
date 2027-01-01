# 阶段 6：产品事实源回写与基线维护

## 目标

把已确认生效的需求变化回写到产品事实源主体，并维护索引、引用、废弃标记和必要基线。

## 触发

- 需求已验收、上线或由用户确认生效。
- 上线/验收确认后，若本迭代在冻结时判定为「面向一线、有可见变更」，同步更新项目根 `enablement/` 累积式全量操作指引（见 `methods/enablement-delivery/README.md`）。
- 用户要求“更新产品事实源”“回写已生效需求”。

本模块可独立调用，但必须先登记可追溯的 `effective` 证据；“已评审通过”或“开发中”都不足以触发回写。

## 读取

必读：

- `requirements/iterations/{iteration-id}/state.md`
- `requirements/iterations/{iteration-id}/product-fact-update-checklist.md`
- `requirements/iterations/{iteration-id}/revision-summary.md`，若存在
- 已确认生效的 PRD 和 HTML 原型
- `requirements/pending-change-register.md`
- `templates/product-fact-update-record.md`
- `checklists/stage-gate-check.md`
- `methods/enablement-delivery/README.md`（冻结时判定为「适用」时）

按需：

- `../prototype-resources/prototype-management.md`（套件内原型管理规范）
- `methods/product-fact-maintenance/README.md`
- `product-fact-source-workflow/maintain-product-fact-source.md`
- `checklists/product-fact-quality-check.md`

异常：

- `methods/context-recovery/README.md`
- `methods/version-management/README.md`

## 输出

- `requirements/iterations/{iteration-id}/state.md`
- `requirements/iterations/{iteration-id}/product-fact-update-record.md`
- `product-fact-source/index.md`
- 受影响的 `product-fact-source/**/*.md`
- `product-prototypes/baseline/`，如生效变更影响基线原型
- `product-prototypes/baseline/prototype-map.md`，如基线覆盖范围变化
- `enablement/{产品线操作指引}.html` 与 `enablement/enablement-record.md`，判定为适用时（全量指引滚动到新版本）

## 执行动作

1. 确认变化已经生效。
2. 根据待回写清单定位需新增、修改、废弃或更正的对象。
3. 更新对象文件、索引和引用关系。
4. 废弃内容标记为 `deprecated` 并说明原因。
5. 按需回写基线原型和覆盖清单，回写后运行 `node {resources_root}/tools/check-prototype-boundary.js <项目工作区路径> --refresh` 刷新基线指纹（此阶段是唯一允许改写 `product-prototypes/baseline/` 的环节）。
6. 将当前迭代在 `pending-change-register.md` 中更新为 `effective`，并标记依赖它的后续迭代需重检。
7. 生成 `product-fact-update-record.md`。
8. 更新 `state.md`。
9. 按冻结时的判定处理一线培训交付物：**适用** → 在项目根 `enablement/` 既有构建源上把累积全量操作指引滚动到新版本（只改受影响页 + 更新「本次变化索引」与全部页码），跑自检退出码 0，并在 `enablement/enablement-record.md` 记录生效版本、来源迭代与快照哈希、改动范围与自检结论；**不适用** → 在记录中写明原因。不修改已冻结的增量短 deck。

## 门禁

按 `checklists/stage-gate-check.md` 的阶段 6 检查；产品事实源质量按 `checklists/product-fact-quality-check.md` 检查。

## 下一阶段

通过后复述产品事实源回写结果、基线处理、待生效登记状态和遗留问题，并询问用户是否归档当前迭代。

仍有未确认内容时保留在缺口或待办中。
