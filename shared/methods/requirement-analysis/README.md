# 需求分析

阶段 2 将已校准的输入转成可指导 PRD 和原型的 `working/analysis.md`。事实不足时先完成事实检索；业务取舍读取 [决策澄清协议](decision-clarification.md)。

## 输入与输出

读取 `working/intake.md`、`working/product-fact-context.md`、用户确认记录和 `templates/requirement-analysis.md`；按需读取历史迭代、PRD、原型或反馈。必需 Skill 按 `skills.manifest.yaml` 本地解析，缺失则记录阻塞。

输出：

```text
requirements/iterations/{iteration-id}/working/analysis.md
```

## 分析动作

1. 对齐现状事实，区分事实、待生效依赖、假设、冲突和缺口。
2. 明确受影响的角色、场景、页面、流程、权限、数据和状态；相邻模块要给出复用、借鉴、不影响或不改造结论。
3. 为 P0/P1 目标建立 `US-*`，关联范围与验收；涉及 UI 时关联原型验证路径，非 UI/技术项说明不适用。
4. 收敛目标、成功标准、MVP、非目标、风险、可选方案及推荐取舍；必要时用不超过 2 个框架产出结论。**需用分析框架时，从 [`product-method-library/`](../product-method-library/README.md) 按需选用（试点含用户画像/同理心地图/用户旅程/Kano/5Why/问题树/竞品分析/RICE/MoSCoW/SWOT）**。方法只是组织视角的透镜，不产生事实——任何方法结论必须能从 `product-fact-context.md` 或已确认材料追溯，否则标 `[假设]` 并转入 `DEC-*` 确认，不得进入 PRD。
5. 将未决业务取舍按 `DEC-*` 关闭；阻塞项未关闭不得进入 PRD。
6. 输出 PRD 与原型指令，并把事实源缺口写入待回写清单，不提升为当前事实。

## 出口

关键结论可追溯；假设已标识；范围、影响和风险可执行；`US-*`、验收、相邻边界与下游指令完整。涉及合规、金额、敏感数据、权限、状态机或历史数据时，必须给出回归建议。
