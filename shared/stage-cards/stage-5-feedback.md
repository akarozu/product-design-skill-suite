# 阶段 5：Multica 反馈回收与分流

## 目标

接收 Multica 反馈，完成分类、影响判断、回流阶段判断和处理追踪。

本阶段不直接修改 PRD 或 HTML 原型源文件。

## 触发

- 收到 Multica 评审意见。
- 用户要求“处理反馈”“根据评审意见修改”“判断反馈要不要采纳”。

本模块可独立调用：即使当前迭代状态不明，也先盘点反馈对应的版本和冻结快照。无法定位对应版本时，只登记反馈为 `open`，不得据此修改产物。

## 读取

必读：

- `requirements/iterations/{iteration-id}/state.md`
- `requirements/iterations/{iteration-id}/freeze-record.md`
- `reviews/multica/pending/{iteration-id}/delivery/{version}/multica-review-package.md`
- `reviews/multica/pending/{iteration-id}/submission-record.md`
- `requirements/iterations/{iteration-id}/product-fact-context.md`
- `requirements/iterations/{iteration-id}/consistency-check.md`
- `templates/review-feedback.md`
- `templates/revision-summary.md`
- `checklists/stage-gate-check.md`
- `requirements/pending-change-register.md`，如反馈涉及前置依赖或当前迭代状态

按需：

- `methods/review-feedback-recovery/README.md`
- `checklists/feedback-processing-check.md`

异常：

- `methods/context-recovery/README.md`
- `methods/version-management/README.md`

## 输出

- `requirements/iterations/{iteration-id}/state.md`
- `reviews/multica/feedback/{iteration-id}/review-feedback.md`
- `requirements/iterations/{iteration-id}/revision-summary.md`
- `requirements/iterations/{iteration-id}/product-fact-update-checklist.md`，如涉及产品事实源待办

## 执行动作

1. 保留反馈原文并逐条编号。
2. 分类反馈并判断影响文件。
3. 判断是否影响待生效前置依赖或依赖当前迭代的后续需求。
4. 判断采纳、部分采纳、不采纳、待确认或延期。
5. 判断回流阶段。
6. 生成 `review-feedback.md` 和 `revision-summary.md`。
7. 必要时更新 `requirements/pending-change-register.md`。
8. 更新 `state.md` 和 `change-log.md`。

## 门禁

按 `checklists/stage-gate-check.md` 的阶段 5 检查；反馈处理质量按 `checklists/feedback-processing-check.md` 检查。

## 下一阶段

反馈分流完成后复述反馈结论、回流建议、阻塞项和下一步，并询问用户是否进入对应阶段。

非阻塞建议可建议进入阶段 6 或归档；影响分析、PRD、原型或冻结版本时建议回到阶段 2、3 或 4。
