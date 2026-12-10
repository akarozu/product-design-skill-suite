# 产品事实源检索与影响分析 SOP

更新时间：2026-08-12

## 1. 触发条件

阶段 2 需要从产品事实源生成当前需求上下文时使用。

核心输出：

```text
requirements/iterations/{iteration-id}/product-fact-context.md
```

## 2. 必读输入

```text
requirements/iterations/{iteration-id}/intake.md
requirements/pending-change-register.md（存在前置依赖时）
product-fact-source/index.md
product-fact-source/glossary.md
product-fact-source/domain-model.md（存在时必读；涉及核心数据、流程、权限或跨模块变化时必读）
templates/product-fact-context-pack.md
```

按需读取相关：

```text
product-fact-source/modules/
product-fact-source/pages/
product-fact-source/flows/
product-fact-source/roles/
product-fact-source/data-objects/
product-fact-source/concepts/
product-fact-source/invariants/
product-fact-source/business-rules/
product-fact-source/ui-patterns/
product-fact-source/prototypes/
product-fact-source/decisions/
product-fact-source/gaps.md
product-fact-source/fact-source-log.md
```

## 3. 检索动作

1. 从需求输入提取模块、页面、角色、操作、数据、状态、规则、端类型。
2. 按 `product-fact-source/index.md` 的“智能体读取路由”选择读取路径。
3. 读取 `index.md`、`glossary.md` 和必要的 `object-registry.md`。
4. 如存在前置依赖，读取 `pending-change-register.md` 和前置迭代冻结 PRD / 原型。
5. 定位候选模块、页面、流程、角色、数据对象、业务规则及领域模型项。
6. 读取直接相关对象。
7. 沿引用关系及 `REL-*` 关系矩阵读取间接相关对象，并检查命中的 `CST-*`、`INV-*`。
8. 检查 UI 模式、原型索引、历史决策、`gaps.md` 和最近事实源维护日志。
9. 区分当前事实、待生效依赖、直接影响、间接影响、不受影响、待确认。
10. 对容易混淆的相邻模块，必须写出“相似但不复用/不影响”的边界结论。
11. 输出 `product-fact-context.md`。

### 3.1 迭代驱动渐进建设分支

以下任一情况命中时，不要求产品经理先建立全量事实源，而是启动本分支：`product-fact-source/` 为空；需求命中的模块、页面或对象不存在；或现有覆盖不足以判断本次需求的页面上下文、数据归属、权限、流程、规则、验收或原型影响。

1. 从 `intake.md` 先圈定**最小对象集**：本次涉及的模块、页面/入口、角色、数据对象、操作/流程、规则，以及相邻但需排除的对象。
2. 自动检索该工作区中与对象集有关的现有页面与基线/迭代原型、PRD、截图、源码、菜单/路由、测试材料、待生效迭代和已有事实源文件；登记已查材料和证据强度。
3. 为对象标记覆盖等级：L0 未知；L1 可定位模块/页面/对象；L2 可判断职责、入口和主操作；L3 当前迭代所需字段、状态、权限、流程、规则及证据足以支持决策；L4 已经上线/验收回写的基线。首次命中对象通常先到 L1/L2；仅把本次实际改动部分补到 L3，未命中模块保持 L0。
4. 将可从材料抽取的内容交给事实源建设生成 `FEC-*` 候选包；候选、推断和历史线索不得作为当前事实。
5. 只有 L3 缺口会阻塞本次分析时才主动询问用户。按依赖顺序一次只问一个问题，并优先索取一项最容易提供的证据，而非索取全套历史资料。例如：`为确认地址字段加入哪个现有区域，请提供以下任一项：商户新增/详情页截图、可访问页面路径、已有原型或相关前端目录。我会据此抽取页面结构、相邻字段和保存动作；无需整理全套资料。`
6. 常见询问顺序为：页面/入口 → 页面上下文证据 → 影响端 → 数据归属与保存流程 → 权限、字典、筛选/导出等规则。能从已提供证据确认的项不再问；非阻塞项记录为缺口或后续回写项。
7. 获得足够证据或明确用户确认后，更新上下文包并继续影响判断和需求分析；本次需求上线/验收后再由维护模块将已生效变化回写为 L4 正式事实。

## 4. 读取矩阵

| 需求类型 | 优先读取 |
|---|---|
| 管理后台页面 | `modules/`、`pages/admin/`、`roles/`、`ui-patterns/` |
| 移动端页面 | `modules/`、`pages/mobile/`、`roles/`、`ui-patterns/` |
| 流程 | `flows/`、相关 `pages/`、`data-objects/`、`business-rules/` |
| 权限 | `roles/`、相关 `pages/`、`business-rules/` |
| 字段 / 数据 | `data-objects/`、相关 `pages/`、`flows/` |
| 核心实体、关系、状态或跨模块变化 | `domain-model.md`、`data-objects/`、`concepts/`、`invariants/`、相关 `flows/`、`business-rules/` |
| 业务规则 | `business-rules/`、相关 `flows/`、`pages/`、`data-objects/` |
| 原型修改 | 相关 `pages/`、`ui-patterns/`、`prototypes/` |
| 依赖未上线前置迭代 | `requirements/pending-change-register.md`、前置迭代 `freeze-record.md`、冻结 PRD、冻结原型 README |
| Hotline 反馈 | 原交付包、PRD、原型、相关事实源对象、`gaps.md` |

## 5. 影响判断

| 类型 | 判断条件 |
|---|---|
| 直接影响 | 需求明确新增、修改、废弃该对象，或改变其字段、状态、权限、操作、流程、规则 |
| 间接影响 | 对象引用被修改对象，共享数据/规则/权限/流程/UI 模式，或位于上下游 |
| 不受影响 | 已检查但规则、字段、权限、状态、流程均无变化 |
| 待确认 | 事实缺失、冲突或来源不足 |
| 待生效依赖 | 当前需求依赖已冻结、评审中、开发中或待上线的前置变化，该变化尚未进入产品事实源主体 |
| 相邻但不复用 | 模块能力表面相似，但对象、用户、触发方式、生命周期或业务目标不同，不作为复用基础 |

## 6. 输出必须包含

| 区块 | 内容 |
|---|---|
| 上下文摘要 | 本次需求关联的当前事实 |
| 关联对象 | 模块、页面、流程、角色、数据、规则、UI、原型、决策 |
| 影响范围 | 直接影响、间接影响、不受影响 |
| 回归建议 | 需要回归的页面、流程、权限、数据、规则、原型 |
| 缺口与冲突 | 缺失、过期、冲突、待确认 |
| 待生效依赖 | 前置需求、状态、冻结版本、影响和变化处理 |
| 相邻模块边界 | 说明被检查但不复用、不改造或不影响的模块 |
| 领域模型影响 | 被改变、必须遵守、无影响或待确认的实体、关系、约束和不变量 |
| 引用来源 | 已读取文件路径 |
| 渐进事实建设 | 建设模式、最小对象集、覆盖等级、已检索证据、候选包和主动引导记录 |

## 7. 禁止项

- 不根据原始需求直接写 PRD。
- 不跳过 `index.md` 和 `glossary.md`。
- 不把不确定内容写成事实。
- 不把待生效前置依赖写成当前事实。
- 不把智能体推断写成当前事实。
- 不省略引用来源。
- 不把直接影响和间接影响混在一起。
- 不因事实源为空而要求用户一次性收集全系统历史资料或先完成全局系统地图。
- 不把候选抽取包、用户尚未确认的答复或本次未来需求当作当前事实。
