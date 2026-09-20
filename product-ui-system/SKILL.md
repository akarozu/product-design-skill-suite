---
name: product-ui-system
description: 为需求和原型决定可复用的 UI 页面、组件、交互、状态与导航模式，并建立或维护项目 ui-system 规范。适用于判断复用、扩展或新增 UI 方案，以及新系统的 UI 方向确认。
---

# UI 方案与模式决策

执行前先定位 `{resources_root}`：从本 Skill 目录向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录，即为 `{suite_root}`（`{resources_root}` 取该目录下实际存在的 `shared/`：扁平安装形态即 `{suite_root}/shared`，带 `skills/` 层的分发包为 `{suite_root}/skills/shared`）；完整解析契约见 `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md`。以下 `../shared/` 资源均从 `{resources_root}/` 读取。

## 核心步骤

1. 读取 `../shared/methods/prototype-design/design-capability-workflow.md`、UI 方案模板及项目中的基线原型、设计令牌和既有模式决策。
   - 完成条件：已判断系统是否拥有已生效的基线原型和 UI 规则。
2. 新系统先生成 `ui-design-proposal.md`：给出一个推荐方向、低保真核心界面结构（或标注清楚的可点击结构稿）、初始页面/交互/状态策略，以及至多三个会实质影响体验、成本、跨端职责或品牌的选择。
   - 完成条件：产品经理已确认方向后，才建立最小 UI 系统规则并交给原型构建。
3. 既有系统比较任务目标、状态模型、无障碍和现有交互模式，记录“复用、扩展或新增”及受影响端和稳定 ID。
   - 完成条件：只有改变用户任务、业务风险、跨端职责、交付成本或既有视觉方向的选择才请产品经理确认。

## 产出物：`ui-system/` 目录

方向确认后，在 `{project_root}/ui-system/` 建立或扩充规范。按需求取舍建立文件，模板见 `{resources_root}/workspace-template/ui-system/`：

| 文件 | 内容 | 规则前缀 |
|---|---|---|
| `README.md` | 状态与来源、与事实源的边界、规则索引与计数 | — |
| `design-tokens.md` | 颜色、语义色、圆角、排版、尺寸间距、阴影 | `UIS-TOKEN-nn` |
| `page-patterns.md` | 页面骨架与区域划分 | `UIS-PAGE-nn` |
| `component-patterns.md` | 可复用组件形态与用法 | `UIS-COMP-nn` |
| `interaction-patterns.md` | 交互模式与反馈状态 | `UIS-INT-nn` |
| `prototype-rules.md` | 原型实现与验证约定 | `UIS-PROTO-nn` |
| `change-log.md` | 建立、新增、扩展、废弃记录与规则计数 | — |

### 规则行格式（`lint-ui-system.js` 按此校验）

```text
| `UIS-TOKEN-01` | `--primary` | `#4d7ef7` | 主色 | 生产截图 `SRC-001` | 已生效 |
```

- **规则 ID 必须是定义行的首列**，并保留「依据」与「状态」两列，否则脚本无法校验。
- ID 约定 `UIS-{类型}-{序号}`；一旦被引用不得重命名，废弃标 `deprecated` 而不删除。
- 状态取值：`已生效` / `待确认` / `待补充` / `deprecated`。
- 每条规则必须可追溯到来源证据（生产截图 `SRC-*`、已验收基线原型或 `UIP-*` 模式卡）或用户确认，不得凭设计偏好填写。
- 计数以定义行去重统计，`README.md` 与 `change-log.md` 的数量须与文件实际一致。

### 从现状提炼规范时的纪律

既有系统已上线但缺规范层时，允许从已生效证据**提炼**最小规范集（而非从零策划方向），但必须遵守：

1. 在 `README.md` 的「状态与来源」写明提炼来源、事实依据与未完成项。
2. 先确认真实落点再登记取值——例如设计令牌以原型实际加载的样式文件为准；发现初始化模板文件未被引用时如实记录，不得假定其生效。
3. 不因提炼而跳过方向门禁：新需求首次进入阶段 3 时仍须出 `ui-design-proposal.md` 并请产品经理确认。

## 与 `product-fact-source/ui-patterns/` 的边界

| 判断 | 去向 | 判据 |
|---|---|---|
| 描述“当前系统现在是什么” | 事实源 `ui-patterns/`（事实层） | 有可追溯来源与确认依据，纳入影响分析检索 |
| 约束“后续实现该怎么做” | `ui-system/`（规范层） | 已确认生效、对后续原型有约束力 |

`UIP-*` 模式卡是规范层规则的**事实依据**；规范层可引用 `UIP-*`，但模式卡不因被引用而搬离事实源。不得用“现状事实”冒充“已确认规范”，也不得用规范层记录替代事实源的证据与缺口。

## 交付边界

常规布局和组件细节遵循既有系统；视觉偏好不是产品事实，只有已生效的可复用模式才可回写事实源。交付原型前运行 `node {resources_root}/tools/lint-ui-system.js {project_root}`，未通过不进入原型构建。
