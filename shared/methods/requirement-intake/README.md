# 需求接入

用于把任意材料建档为阶段 1 输入；只确认问题、范围、对象与约束，不做方案、数据模型或验收取舍。后者转阶段 2。

## 读取与写入

读取原始材料、事实源入口和待生效登记；写入：

```text
requirements/iterations/{iteration-id}/working/intake.md
requirements/iterations/{iteration-id}/state.md
requirements/iterations/{iteration-id}/change-log.md
```

在 `intake.md` 分开记录：原始输入及来源、可查事实、智能体假设、前置依赖、风险、用户确认和待确认项。

## 动作

1. 保留用户原话、材料路径和版本；初判端、模块、角色、流程、数据对象，无法定位则标记缺口。
2. 轻量检索事实源和待生效登记，只记录相似能力、冲突、依赖和下一步可检索范围。
3. 材料仅需格式整理时，直接转 PRD 编写；存在影响输入边界的未知决策时，读取 [澄清协议](requirement-clarification-risk-followup.md)；其他方案取舍标为阶段 2 `DEC-*`。
4. 复述问题、目标、范围/非目标、约束、风险和未决非阻塞项，获得“需求输入共同理解”后结束阶段 1。

## 阶段 1 出口

`state.md`、`working/intake.md`、`change-log.md` 已更新；原始诉求、事实、假设、依赖和待确认项可区分；阶段 2 所需的阻塞输入边界已关闭、转交或明确排除。
