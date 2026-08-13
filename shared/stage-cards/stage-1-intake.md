# 阶段 1：需求输入、轻量现状预检、澄清与问题定义

## 目标

把原始诉求整理成可分析输入，完成轻量产品事实源预检、需求澄清访谈、风险识别、初步问题定义和共同理解确认。

风险追问只在命中风险触发条件时进入澄清决策树；可查事实优先由智能体检索，业务决策由产品经理确认。

## 触发

- 新需求、想法、客户反馈、内部业务诉求。
- 截图、聊天记录、PRD 草稿、旧页面、竞品材料。
- 用户要求“先整理需求”“先问清楚”“帮我分析这个想法”。
- 用户提供已有 PRD、原型或旧材料，需要导入、保留原意或判断下一步。

## 读取

必读：

- `templates/iteration-state.md`
- `templates/iteration-readme.md`
- `templates/requirement-intake.md`
- `templates/pending-change-register.md`
- `templates/change-log.md`
- `checklists/stage-gate-check.md`

按需：

- `methods/iteration-start/README.md`
- `methods/requirement-intake/README.md`
- `methods/requirement-intake/requirement-clarification-risk-followup.md`
- `product-fact-source/index.md`
- `product-fact-source/glossary.md`
- `requirements/pending-change-register.md`

异常：

- `methods/context-recovery/README.md`

## 输出

- `requirements/iterations/{iteration-id}/README.md`
- `requirements/iterations/{iteration-id}/state.md`
- `requirements/iterations/{iteration-id}/intake.md`
- `requirements/iterations/{iteration-id}/change-log.md`
- `product-prototypes/iterations/{iteration-id}/README.md`

## 执行动作

1. 保留用户原始表达。
2. 对已有材料登记路径、版本和初始成熟度 `imported`，盘点其可复用内容与缺失前置条件。
3. 初判涉及端、模块、页面、角色、流程、数据对象。
4. 做轻量产品事实源预检。
5. 判断是否依赖待生效前置迭代。
6. 判断是否需要澄清访谈；按依赖顺序一次只问一个影响输入边界的业务决策，并附推荐、依据和影响。
7. 每次确认后写入 `intake.md`，区分事实、假设、待确认问题、风险和前置依赖。
8. 复述问题定义、范围、假设、风险和下一步，取得共同理解确认；方案取舍转阶段 2 的 `DEC-*`。
9. 记录任务路由结论：本次调用模块、目标成熟度和缺失前置条件。
10. 更新 `state.md` 和 `change-log.md`。

## 门禁

按 `checklists/stage-gate-check.md` 的阶段 1 检查。

## 下一阶段

通过后在 `state.md` 记录 `stage_id: stage-1`、`current_module: intake`、当前成熟度和建议调用的下一模块；复述阶段 1 结论、门禁结果、遗留问题和下一步，并询问用户是否继续。

输入不足时保持阶段 1 并向用户追问。
