# 智能体接手说明

更新时间：2026-07-30

## 1. 文件定位

本文件用于把 `product-design/` 工作区交给 Codex、Hermes、WorkBuddy、Claude、Multica 或其他智能体执行。

它只提供接手入口和 Prompt，不重复阶段流程。开始前先读取 `SUITE-RESOURCE-RESOLUTION.md`，定位完整套件的 `{resources_root}` 与目标 `{project_root}`；专业 Skill 脱离完整分发包时不得猜测共享资源路径。阶段细节以以下文件为准：

```text
PRODUCT-DESIGN-PROTOCOL.md
workflow.manifest.yaml
stage-cards/
methods/
templates/
checklists/
```

## 2. 最小投喂包

交给任意智能体时，最小上下文为：

```text
START-HERE.md
PRODUCT-DESIGN-PROTOCOL.md
workflow.manifest.yaml
skills.manifest.yaml
stage-cards/{current-stage}.md
当前迭代目录已有文件
```

如果运行环境有专属补充规则，再读取对应适配文件；Codex 使用：

```text
CODEX.md
```

如果是已有迭代、长任务恢复或阶段不明，必须先补充：

```text
requirements/iterations/{iteration-id}/state.md
methods/context-recovery/README.md
```

如果本次任务依赖尚未上线的前序需求，补充：

```text
requirements/pending-change-register.md
前序需求的冻结 PRD / 原型 README
```

## 3. 通用启动 Prompt

```text
你现在接手 product-design 产品需求与 HTML 原型流程。

请先读取：
1. START-HERE.md
2. PRODUCT-DESIGN-PROTOCOL.md
3. workflow.manifest.yaml
4. skills.manifest.yaml
5. 当前任务对应的 stage-cards/stage-*.md
6. 当前迭代目录已有文件

请根据 workflow.manifest.yaml 判断当前任务属于哪个阶段，并只执行该阶段允许的工作。

在判断阶段前，先确认本次任务工作区：仅当当前消息提供有效工作区，或当前工作目录已验证包含 `product-design.workspace.yaml` 时才继续；不能依据历史对话、智能体记忆或 Skill 已安装状态推定工作区。未确认时，询问用户选择新建、继续、导入或建立事实源。确认后再做任务路由与产物盘点：列出用户目标、已有文件、产物成熟度、缺失前置条件和本次调用模块。六阶段也是可独立调用模块；直接调用不等于可以绕过冻结、评审或回写门禁。

必须遵守：
- product-fact-source/ 是唯一长期维护的当前系统事实源。
- 迭代 PRD 只描述本次变化，不替代产品事实源。
- HTML 原型是可运行规格，必须与 PRD 同步维护。
- 未完成阶段门禁，不进入下一阶段。
- Multica 反馈必须先分类分流，再决定是否回到阶段 2、3 或 4。
- 未确认生效的内容不得写入 product-fact-source/ 主体。
- 已冻结、评审中、开发中但未生效的变化，只能进入 requirements/pending-change-register.md。
- 当前需求依赖待生效变化时，必须写清前置需求 ID、迭代 ID、状态、版本和变化处理方式。
- 对话上下文不是事实源，也不是任务状态源；已有迭代必须先读取 state.md。
- 每个阶段完成或关键状态变化时必须更新 state.md。
- 每个阶段完成后必须先复述结论、门禁结果、产物、遗留问题和下一步，等待用户明确指示后再进入下一阶段。
- 外部导入产物先标记为 `imported`；仅完成格式规范化的产物为 `normalized`，不得直接冻结；冻结必须引用不可变快照。
- 如果阶段要求使用 Skill，必须按 skills.manifest.yaml 解析本地路径；必需 Skill 缺失时阻塞，可选 Skill 缺失时说明降级方法和风险。

本次任务是：
{任务描述}

当前迭代目录是：
{requirements/iterations/{iteration-id}/}

相关原型目录是：
{product-prototypes/iterations/{iteration-id}/}
```

## 4. Codex 启动 Prompt

```text
请按照 /Users/leon/Documents/mywork/product-design/AGENT-ONBOARDING.md 和 /Users/leon/Documents/mywork/product-design/CODEX.md 执行。

本次任务是：
{任务描述}

请先判断任务阶段；如果已有迭代，请先读取 state.md 并按 methods/context-recovery/README.md 恢复上下文。
然后读取 skills.manifest.yaml 和对应 stage card，再按阶段卡片引用的方法、模板、Skill 和检查清单推进。

如果需要修改 PRD、HTML 原型或评审包，请同步更新 state.md 和 change-log.md。
如果需要冻结版本或提交 Multica 评审，请先执行一致性检查。
如果发现产品事实源缺口，请记录到 product-fact-context.md 或 product-fact-update-checklist.md，不要直接写入 product-fact-source/ 主体。
如果本需求基于尚未上线的前置需求，请读取 requirements/pending-change-register.md，并在 PRD、原型 README 和冻结记录中显式声明依赖。
每个阶段完成后，请先停下，说明阶段结论和下一阶段建议，等待用户回复“继续”或指定下一步。
执行阶段需要 Skill 时，请先按 skills.manifest.yaml 解析本地路径；不要临时访问 GitHub 作为运行依赖。
```

## 5. Multica 评审 Prompt

```text
请评审 reviews/multica/pending/{iteration-id}/delivery/{version}/multica-review-package.md。

评审时请重点检查：
1. PRD 交付主体是否足够说明需求概述、需求边界、产品约束和验收口径。
2. HTML 原型是否足够表达本次页面、交互和状态表现。
3. PRD 与 HTML 原型是否存在关键冲突。
4. 是否存在产品侧阻塞问题。

请按评审包中的反馈格式输出意见。
技术拆分、实现方案和开发 issue 由 Multica 开发环节自行判断；产品事实源不是默认交付物。
如 PRD 包含“内部附录：产品侧追踪”，该附录不作为评审和开发依据。
```

## 6. 阶段路由

| 用户意图 | 阶段 | 必读卡片 |
|---|---|---|
| 新建需求、整理想法、整理反馈 | 阶段 1 | `stage-cards/stage-1-intake.md` |
| 分析需求、判断影响范围 | 阶段 2 | `stage-cards/stage-2-analysis.md` |
| 生成 PRD、UI 规范或 HTML 原型 | 阶段 3 | `stage-cards/stage-3-spec-prototype.md` |
| 修改需求或原型、检查一致性、冻结版本、生成评审包 | 阶段 4 | `stage-cards/stage-4-freeze-review-package.md` |
| 处理 Multica 反馈 | 阶段 5 | `stage-cards/stage-5-feedback.md` |
| 更新产品事实源、生成快照 | 阶段 6 | `stage-cards/stage-6-fact-source-maintenance.md` |

## 7. 输出要求

智能体完成任务后说明：

- 当前阶段。
- 读取的关键文件。
- 新增或修改的产物。
- 是否通过阶段门禁。
- 待用户确认的问题。
- 下一步阶段。

无法满足门禁时，不进入下一阶段。
