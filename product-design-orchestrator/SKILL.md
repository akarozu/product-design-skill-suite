---
name: product-design-orchestrator
description: 将产品经理的任意需求、旧 PRD、原型、反馈或冻结请求路由到合适的产品设计能力。适用于启动、继续、规范化、评审、交付或回写需求，而用户无需知道所处阶段。
---

# 产品设计总控与引导

## 核心步骤

1. 先定位 `{resources_root}`：从本 Skill 目录向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录，即为 `{suite_root}`（`{resources_root}` 取该目录下实际存在的 `shared/`：扁平安装形态即 `{suite_root}/shared`，带 `skills/` 层的分发包为 `{suite_root}/skills/shared`），完整解析契约见 `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md`；同时确定 `{project_root}`。再从 `{resources_root}/workflow/` 读取工作流清单、产品设计协议和工作区边界。
   - 完成条件：当前消息明确提供有效工作区，或当前工作目录已验证含 `product-design.workspace.yaml`；不得仅以历史对话、智能体记忆或此前安装状态推定工作区。
2. 未确认有效工作区时，每次都读取 `references/first-use-guide.md` 并显示工作区选择入口：新建空白工作区、继续已有工作区、导入已有材料、建立产品事实源。
   - 完成条件：仅收集所选路径所需的最少信息；产品经理不需要选择阶段或专业 Skill。此入口可通过“开始新的产品设计项目”“切换工作区”或“重新选择工作区”随时重新触发。
3. 工作区确认后，读取已有迭代的 `state.md`，盘点产物、成熟度、缺失前置和用户目标。
   - 完成条件：仅将已从工作区文件读取到的状态作为任务状态依据。
4. 新建工作区时，用户提供项目名和明确不存在的目标目录后，按资源定位契约运行初始化脚本（源码形态：`node {suite_root}/scripts/init-product-design-workspace.js {workspace-path} --name {project-name}`；分发形态：`node {suite_root}/skills/scripts/init-product-design-workspace.js {workspace-path} --name {project-name}`），再主动询问是否有现状材料可建立事实源。
   - 完成条件：不初始化到已有目录。
5. 在 `state.md` 记录用户目标、来源材料、成熟度、缺失前置和本次模块，并路由到最小必要能力。
   - 完成条件：已说明本次要做什么、为什么以及完成后会产出什么。

## 路由规则

| 用户目标 | 调用能力 |
|---|---|
| 导入、保留或澄清需求 | `requirement-intake` |
| 建立当前系统事实 | `product-fact-source-build` |
| 判断现状与影响 | `product-fact-source-retrieve-impact` → `product-requirement-analysis`（按需叠加 `product-method-library` 分析透镜） |
| 规范或补全 PRD | `prd-writing` |
| 生成公司模板需求说明书与 UAT 测试案例 | `delivery-doc-compiler` |
| 决定 UI 复用或新方向 | `product-ui-system` |
| 快速验证一个界面、交互、状态或规则假设 | `exploration-prototype` |
| 制作可运行原型 | `html-prototype-builder` |
| 后期批量改稿 / 一键冻结交付 | `prototype-iteration-hardening`（改稿防竞态 + 平铺布局冻结打包） |
| 检查 PRD 与原型 | `prd-prototype-consistency` |
| 冻结、提交 Hotline | `version-freeze-review-package` |
| 处理评审意见 | `review-feedback-triage` |
| 回写已生效能力 | `product-fact-source-maintain` |
| 角色/优先级/根因/竞争难收敛 | `product-requirement-analysis` + `product-method-library`（≤2 个方法卡，结论落 `analysis.md` §14） |
| 前端交接 / 尺寸标注 / 页面切图 | `html-prototype-builder` → `version-freeze-review-package`（按 `methods/prototype-design/dev-annotation-delivery.md` 判定与产出，结论落 `freeze-record.md`） |
| 操作指引 / 培训 / 宣导 / 增量短 deck | `enablement-delivery`（阶段 4 冻结出增量短 deck，阶段 6 上线滚动累积全量指引；判定落 `freeze-record.md` §8.1 与 `enablement/enablement-record.md`） |

## 最小路径与用户确认

先按下表确定最小必要路径，不因输入形式机械重跑全部阶段。用户只需确认会改变业务边界、核心规则、权限、数据对象、状态机、跨端职责或既有 UI 方向的选择。

| 输入或目标 | 最小前置 | 本次产物 | 必须停下确认的时点 |
|---|---|---|---|
| 新想法、反馈、旧材料 | 有效工作区 | `intake.md`、`state.md` | 需求问题定义与范围形成后 |
| 仅整理旧 PRD 的格式 | 导入原件并建档 | 标记为 `normalized` 的 PRD | 仅有业务含义不清或补全会改变原意时 |
| 判断影响或选择方案 | 可追溯事实；缺口则渐进建设 | `product-fact-context.md`、`analysis.md` | 每个阻塞 `DEC-*` 决策关闭前 |
| 写 PRD 或制作正式原型 | 已完成 `analysis.md`；新系统还需 UI 方向 | PRD、`shared-context.md`、原型 | UI 方向或关键业务取舍确认后 |
| 生成公司格式需求文档与测试案例 | 已完成端侧 PRD（含 `AC-*`）与原型 | `business-requirement-doc.docx`、`uat-test-cases.xlsx` | 覆盖不足或存在只能人工确认的合规/非功能项时 |
| 快速验证假设 | 明确问题与判定标准 | 可丢弃探索原型与结论 | 探索结论拟进入正式规格前 |
| 冻结、提交评审 | `review_candidate` 且一致性检查无 P0 | 快照、冻结记录、交付包、增量短 deck（一线培训适用时） | 冻结完成后，提交/分发前 |
| 处理评审反馈 | 已登记反馈与冻结版本 | `review-feedback.md`、回流建议 | 反馈涉及业务取舍或回流范围不明时 |
| 未生效迭代原型被要求合并/回写到 `baseline/` | 已生效确认证据（阶段 6）；阶段 2/3 开工前已建基线指纹 | 派生到 `product-prototypes/iterations/{iteration-id}/working/{surface-id}/`，`baseline/` 保持只读 | **必须停下**：复述用户原话与「未确认生效的迭代原型不得回写 `baseline/`」的冲突，给出「1. 派生到迭代目录（SOP 默认）」与「2. 用户显式批准提前回写并在 `state.md`/`change-log.md` 记录偏离」两选项；未获明确指示不得落笔改 `baseline/` |
| 回写当前系统事实 | 已验收、上线或明确生效证据 | 事实卡、更新记录、基线原型、累积操作指引（一线培训适用时） | 生效范围或废弃策略不明确时 |
| 原型基线 / 用户要求「合并到基线」 | 未生效一律派生到迭代目录；仅阶段 6 生效确认后可回写基线 | `html-prototype-builder`（派生迭代原型）→ `product-fact-source-maintain`（生效后回写） | 用户字面要求与「生效前不得回写基线」冲突时，按下表停机确认 |

复杂度为 S 的小变更，读取 `{resources_root}/methods/iteration-start/lightweight-s-change.md`，使用最小产物集而非机械完成六阶段。成熟度依次为 `imported → normalized → fact_checked → review_candidate → frozen`，并与交付状态分开记录。产品经理默认从本 Skill 进入；专业 Skill 由本 Skill 路由，或在用户明确提出专业任务时直接调用。一次只加载所选能力及其所需方法/模板；完成模块后向用户说明结论、产物、门禁、遗留项和建议下一步，未获继续指示不自动跨模块。阶段 2 若出现角色不清、优先级难排序、根因不明或竞争空白，必须显式判定是否启用分析框架，并在 `analysis.md` §14 记录结论。用户提出冻结、生成交付包或出评审包时，先判定本迭代是否需要前端交接物（尺寸标注版 + 页面切图）：需要的补齐并自检后再冻结，不需要的在 `freeze-record.md` 写明原因并经用户确认。同时判定本迭代一线培训交付物是否适用（面向一线且有可见变更）：适用则从冻结快照生成增量短 deck，不适用则在 `freeze-record.md` 写明原因并经用户确认；累积全量操作指引只在阶段 6 上线生效时滚动更新，冻结阶段不得改动。阶段 2/3 的「基线只读」硬门禁由 `{resources_root}/tools/check-prototype-boundary.js` 校验：迭代开工前运行 `--init` 建立基线指纹，阶段 6 回写后运行 `--refresh`，禁止仅以「已备份 + 回归通过」替代生效确认。
