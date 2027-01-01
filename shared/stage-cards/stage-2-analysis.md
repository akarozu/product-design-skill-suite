# 阶段 2：正式产品事实源检索、影响分析与需求分析

## 目标

读取当前系统事实，判断需求价值、方案方向、影响范围和回归风险，形成 PRD 与 HTML 原型的输入。

## 触发

- 阶段 1 门禁通过。
- 用户要求“分析需求”“判断影响范围”“生成 analysis.md”。
- Hotline 反馈要求重新判断目标、范围或方案。

## 读取

必读：

- `requirements/iterations/{iteration-id}/state.md`
- `requirements/iterations/{iteration-id}/intake.md`
- `product-fact-source/index.md`
- `product-fact-source/glossary.md`
- `product-fact-source/domain-model.md`，如存在；涉及核心数据、关系、状态、权限或跨模块变化时必读
- `requirements/pending-change-register.md`，如存在前置依赖
- `templates/product-fact-context-pack.md`
- `templates/requirement-analysis.md`
- `checklists/stage-gate-check.md`
- `skills.manifest.yaml`

按需：

- 相关 `product-fact-source/**/*.md`
- `product-fact-source-workflow/retrieve-and-impact-analysis.md`
- `methods/product-fact-retrieve-impact/README.md`
- `methods/requirement-analysis/README.md`
- `methods/requirement-analysis/decision-clarification.md`，存在业务取舍、冲突或待确认的阻塞项时
- `methods/product-method-library/README.md`，出现角色不清/优先级难收敛/根因不明/竞争判断时必读（选用 ≤2 个方法卡）
- `product-requirement-analysis`，按 `skills.manifest.yaml` 解析本地 Skill 路径

异常：

- `methods/context-recovery/README.md`
- `methods/requirement-intake/requirement-clarification-risk-followup.md`

## 输出

- `requirements/iterations/{iteration-id}/product-fact-context.md`
- `requirements/iterations/{iteration-id}/analysis.md`
- `requirements/iterations/{iteration-id}/state.md`

## 执行动作

1. 迭代开工、首次读取原型前，先运行 `node {resources_root}/tools/check-prototype-boundary.js <项目工作区路径> --init` 建立基线指纹（已有指纹则不覆盖；后续每次阶段 2/3 门禁复用该指纹校验 `baseline/` 只读）；然后开始按 `intake.md` 定位相关产品事实源对象；若事实源为空、未命中或不足以判断本次页面、数据、权限、流程、规则或原型影响，启动迭代驱动渐进建设：先从工作区自动检索可用证据，定义本次最小对象集和 L1/L2/L3 覆盖目标。
2. 如存在前置依赖，读取 `pending-change-register.md` 和前置迭代冻结 PRD / 原型。
3. 区分当前事实、待生效依赖、缺口和冲突。
4. 读取直接和间接受影响对象。
5. 输出 `product-fact-context.md`；仅对阻塞缺口按依赖顺序一次询问一个最关键问题，优先请求截图、页面路径、原型或源码等最小证据，不要求 PM 预先收集全套历史物料。
6. 先从材料和事实源检索可查证事实；对未决业务取舍建立 `DEC-*` 决策树，按前沿分轮提问，每轮最多 3 个互不依赖问题，并给出推荐与影响。
7. 生成并校准 `analysis.md`，记录确认结论、假设、延期项和阻塞状态；若本次判定须用分析框架，选 ≤2 个方法卡并把结论落 §14，不用则写明原因；阻塞决策未关闭时不得进入阶段 3。
8. 为每个 P0/P1 用户目标生成 `US-*` 用户故事，并关联范围 ID、验收 ID；涉及 UI 时关联原型验证路径。
9. 标记假设、风险、非目标、PRD 指令和原型指令；纯技术、迁移或非功能性工作不适用用户故事时写明原因。
10. 更新 `state.md`。

## 门禁

按 `checklists/stage-gate-check.md` 的阶段 2 检查（含「基线只读」硬门禁，以 `check-prototype-boundary.js` 退出码 0 为据）；产品事实源质量按 `checklists/product-fact-quality-check.md` 检查。

## 下一阶段

通过后在 `state.md` 记录 `stage_id: stage-2`、`current_module: analysis`、当前成熟度和建议调用的下一模块；复述阶段 2 结论、门禁结果、遗留问题和下一步，并询问用户是否继续。

事实源冲突或输入不足时回到阶段 1 或请求用户确认。
