# MoSCoW 方法

分类：执行落地 · 对应 PMFrame #45

## 定义

将需求快速分为必须有（Must）、应该有（Should）、可以有（Could）、这次不会有（Won't）四类，快速界定范围。

## 适用场景

- 快速界定 MVP 必须包含 vs 可延后 vs 明确不做。
- 需要和利益相关者对齐范围边界。

## 步骤

1. 将候选需求按 MoSCoW 四类分组。
2. Must 是验收底线；Should 高价值但可协商；Could 锦上添花；Won't 明确排除。
3. 落到 `analysis.md` 的 MVP / 非目标表（MVP-* / LATER-* / OUT-*）。

## 证据要求

每个归类要有依据（用户价值、业务目标、事实源）。**Must 必须有强证据支撑**，否则降级为 Should 并标注。

## 对接

- 产出 → `analysis.md` MVP、LATER、OUT。
- 归类争议或影响验收 → `DEC-*`。
