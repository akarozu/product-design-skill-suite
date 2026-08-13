# 阶段执行卡片

更新时间：2026-07-30

`stage-cards/` 用于把 6 个生命周期阶段压缩成可快速执行的能力模块卡片。阶段卡片只负责说明本模块该读什么、做什么、产出什么和下一步去哪里；复杂专业判断下沉到 `methods/`，产物格式下沉到 `templates/`，质量门禁下沉到 `checklists/`。

使用规则：

1. 先做任务路由与产物盘点，判断本次要调用的模块、已有产物成熟度和缺失前置条件。
2. 如果是已有迭代、长任务恢复或阶段不明，先读取 `state.md` 和 `methods/context-recovery/README.md`。
3. 读取对应阶段卡片。
4. 先读“必读”，再按需求读取“按需”，遇到异常再读“异常”。
5. 产出文件后，按 `checklists/stage-gate-check.md` 检查是否可进入下一阶段。
6. 阶段完成或关键状态变化时，更新 `state.md`。
7. 模块门禁通过后，先复述结论、产物、门禁结果、遗留问题和下一步建议；等待用户明确指示后再调用另一模块，除非用户要求连续执行。

| 阶段卡片 | 用途 |
|---|---|
| `stage-1-intake.md` | 新需求启动、输入整理、轻量现状预检、澄清与问题定义 |
| `stage-2-analysis.md` | 正式产品事实源检索、影响分析和需求分析 |
| `stage-3-spec-prototype.md` | PRD、UI 规范和 HTML 原型制作 |
| `stage-4-freeze-review-package.md` | 修订、一致性检查、版本冻结和 Multica 交付包生成 |
| `stage-5-feedback.md` | Multica 反馈回收、分类、分流和处理追踪 |
| `stage-6-fact-source-maintenance.md` | 产品事实源回写、索引维护和快照维护 |
