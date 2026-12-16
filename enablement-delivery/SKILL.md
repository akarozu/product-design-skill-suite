---
name: enablement-delivery
description: 面向一线人员（客户经理/柜员/运营等）的操作指引与增量宣导短 deck 交付。适用于冻结时判定并生成本迭代增量短 deck、上线生效时更新累积式全量操作指引；判定与产物记录落 freeze-record.md 与项目根 enablement/enablement-record.md。
---

# 一线宣导与操作指引交付

执行前先定位 `{resources_root}`：从本 Skill 目录向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录，即为 `{suite_root}`（`{resources_root}` 取该目录下实际存在的 `shared/`：扁平安装形态即 `{suite_root}/shared`，带 `skills/` 层的分发包为 `{suite_root}/skills/shared`）；完整解析契约见 `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md`。以下方法、模板、检查清单和脚本均从该目录读取或执行。

## 适用性判定（强制显式）

仅当同时满足两条时判为**适用**：

1. 受众含一线人员（客户经理、柜员、运营等直接操作产品的人）；
2. 本迭代带来一线可见的界面、操作流程或规则口径变化（新增 / 修改 / 下线）。

不满足任一条判为**不适用**：必须在 `freeze-record.md` 写明具体原因（如"纯后台规则调整、一线无可见变化"）并取得用户确认；"`enablement/` 里没有文件"不构成不适用理由。

判定触发点：用户提出冻结 / 生成交付包 / 出评审包（阶段 4 入口），与前端交接物判定并列执行。

**存量豁免**：套件 0.20 之前已冻结的迭代不回溯补判、不回溯卡门禁。

## 两种形态与两个触发点（并行，不互相替代）

| 形态 | 触发点 | 内容范围 | 产物位置 |
|---|---|---|---|
| 增量短 deck | 阶段 4 冻结入口（硬门禁） | 只讲本迭代变化：改了什么、一线操作怎么变、注意事项 | `enablement/increments/{iteration-id}/{version}/` |
| 累积全量操作指引 | 阶段 6 上线/生效入口（硬门禁） | 产品级当前全量操作指引滚动到新版本 | 项目根 `enablement/`（沿用现有单文件 HTML 与 `build/`） |

- 冻结时**只做增量短 deck**，不修改累积全量指引，避免每次解冻调整过多内容；上线生效时一次性滚动全量。
- 两种产物**不进入 Hotline 交付包**，不改 `package-manifest.json`，不复制进 `delivery/{version}/`。
- 唯一记录点：项目根 `enablement/enablement-record.md`（模板 `{resources_root}/templates/enablement-record.md`）。

## 核心步骤

1. 读取 `{resources_root}/methods/enablement-delivery/README.md`、`{resources_root}/templates/enablement-record.md`、对应阶段卡（阶段 4 或阶段 6）与 `{resources_root}/checklists/stage-gate-check.md` 对应阶段门禁。
   - 完成条件：明确本次处于「冻结（增量短 deck）」还是「上线生效（累积全量）」入口。
2. 判定适用性，把结论、依据、用户确认写入 `freeze-record.md`（阶段 4 首次判定）与 `enablement/enablement-record.md`。
   - 完成条件：不适用时原因具体且经用户确认；适用时进入下一步。
3. 增量短 deck（阶段 4，适用时）：
   - 只从**冻结快照**取图与取盒：`product-prototypes/iterations/{iteration-id}/releases/{version}/` 与需求快照；不得从 `working/` 取图。
   - 取图取盒用 `node {resources_root}/tools/capture-enablement-shots.js <plan.json>`；版式复用 `references/deck-design-system.css` 与 `assets/deck-skeleton.html`；内容骨架与标注规则见 `references/content-template.md`、`references/annotation-spec.md`。
   - 构建用 `node {resources_root}/tools/build-enablement-deck.js --spec <spec.json> --tpl <tpl.html> --out <deck.html>`（占位符残留即失败）。
   - 自检用 `node {resources_root}/tools/check-enablement-deck.js <deck.html>`，退出码 0 才可交付。
   - 产物落 `enablement/increments/{iteration-id}/{version}/`，并在 `enablement-record.md` 登记冻结版本、快照哈希、deck 路径、QA 结论。
4. 累积全量指引（阶段 6，适用时）：
   - 在项目根 `enablement/` 既有构建源上做增量改版，把全量 HTML 滚动到新版本（沿用项目既有 `build/` 管线，不另起一套）。
   - 内容只写一线可见的界面、操作与规则口径，每条数字/规则能追溯到生效 PRD 或 `DEC-*`。
   - 跑同一套自检（项目既有断言，或 `check-enablement-deck.js`）退出码 0；更新 `enablement-record.md`：全量版本、绑定迭代、生效版本、快照哈希、本次改动范围、QA 结论。
   - 完成条件：全量 HTML、构建源、记录三者一致；无内部期次角标或内部编号泄漏（用户明确要求保留的除外）。
5. 复述结论与门禁结果，等待用户指示。
   - 完成条件：已说明产物路径、判定结论、门禁结果与遗留项。

## 硬红线

- 只写**功能、操作路径、注意要点**三件事，面向一线操作人员。不写设计细节（px / 字号 / 配色 / 圆角 / 布局插入位置 / 置灰 / 隐藏 / 占位 / 尺寸比较）、技术细节（缓存 / 实时获取 / 接口 / 字段 / 检索 / 渲染 / 组件 / 推荐计算 / 由第三方接管）、与操作者无关的系统视角描述与编制说明（快照哈希、内部版本状态、"本稿依据……编制""上线后并入全量操作指引"；这些只进 `enablement-record.md`，页面不出现）。`check-enablement-deck.js` 默认正则拦 `数字+px`、`缓存`、`实时获取`、`接口`、`字段`、`渲染`、`组件`、`埋点`、`占位`，退出码非 0 不得交付；确需保留须用 `--forbidden-re` 覆盖并在记录中说明原因。
- 不写 PRD 没有的规则或数据口径——一线会拿培训材料当操作依据。
- 不把标注、构建或调试图层合并进原型与评审入口；培训产物独立目录。
- 不把 `enablement/` 放进 Hotline 交付包或冻结快照。
- `check-enablement-deck.js` 退出码非 0 不得交付、不得冻结。
- 增量短 deck 取图只认冻结快照；写"从 working 取图"等于没交付。
