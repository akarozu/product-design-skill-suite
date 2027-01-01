# Codex 专用执行规则

更新时间：2026-07-30

## 1. 文件定位

本文件只记录 Codex 在 `product-design/` 工作区执行任务时的补充规则。

完整流程以以下文件为准：

```text
START-HERE.md
PRODUCT-DESIGN-PROTOCOL.md
workflow.manifest.yaml
skills.manifest.yaml
stage-cards/{current-stage}.md
methods/
templates/
checklists/
```

`WORKFLOW-V0.4-DESIGN.md` 定义任意入口、产物成熟度、可扩展端和冻结快照规则；与旧规则冲突时，以总协议和机器清单中的 v0.4 规则为准。

`current-analysis.md` 只用于追溯背景，不作为默认执行手册。

执行前先按 `SUITE-RESOURCE-RESOLUTION.md` 定位 `{resources_root}` 和 `{project_root}`。所有 Node 校验命令必须使用 `{resources_root}/tools/...` 的绝对路径，不依赖当前 shell 目录。

## 2. 启动读取

新任务默认读取：

1. `START-HERE.md`
2. `PRODUCT-DESIGN-PROTOCOL.md`
3. `workflow.manifest.yaml`
4. `skills.manifest.yaml`
5. 当前阶段卡片
6. 当前迭代目录已有文件，若存在

读取后先盘点用户目标、已有产物、成熟度、缺失前置条件与本次模块调用；该动作不是新增阶段。

已有迭代、长任务恢复或阶段不明时，先读取：

```text
requirements/iterations/{iteration-id}/state.md
methods/context-recovery/README.md
```

然后按阶段卡片读取必要的 `methods/`、`templates/` 和 `checklists/`。不要一次性读取全部文档。

## 3. 写入规则

| 场景 | 必须动作 |
|---|---|
| 新需求建档 | 创建迭代目录，生成 `state.md`、`intake.md`、`change-log.md` |
| 关键内容修改 | 更新 `state.md` 和 `change-log.md` |
| PRD 与原型修改 | 保持稳定 ID 和路径引用一致 |
| 冻结评审版 | 先完成一致性检查，再生成 `freeze-record.md` 和不可变 releases 快照 |
| Hotline 反馈 | 先生成或更新 `review-feedback.md`，再判断回流阶段 |
| 产品事实源回写 | 仅处理已确认生效内容，并生成 `product-fact-update-record.md` |
| 待生效变更 | 写入 `requirements/pending-change-register.md`，不得写入产品事实源主体 |
| 阶段完成 | 复述阶段结论、门禁结果、产物、遗留问题和下一步，等待用户明确指示 |

冻结版本、提交给 Hotline 的材料和已确认生效的产品事实源，不得被直接覆盖。

## 4. 需要询问用户

Codex 遇到以下情况先问用户：

- 需求目标存在互斥方向。
- 管理后台和移动端边界不清，且影响目录或产物。
- 会删除、废弃或替换已有能力。
- 会改变核心权限、核心数据对象或状态机。
- 用户输入与产品事实源冲突。
- 用户要求把未生效的迭代原型直接合并/回写到 `product-prototypes/baseline/`（与「生效前不得回写基线」冲突）：先复述原话与 SOP，给出「派生到 `iterations/{id}/working/`」与「显式批准提前回写并记录偏离」两选项，不自行按字面落笔。
- 前置待生效需求变化、取消或是否可依赖不明确。
- Hotline 反馈中存在阻塞但取舍不明确。
- 原型需要引入明显不同的 UI 模式。

## 5. 可以自行推进

Codex 可以自行完成：

- 整理原始输入。
- 生成初始迭代 ID、版本号和目录。
- 根据产品事实源补充现状描述。
- 根据待生效变更登记识别前置依赖。
- 列出澄清问题和风险追问判断。
- 生成常规 PRD 结构、验收标准和 HTML 原型状态。
- 修复 PRD 与原型之间的明显不一致。
- 生成 Hotline 交付包。
- 对评审反馈进行编号、分类和回流建议。

自行推进时仍需按阶段更新 `state.md` 和 `change-log.md`。

自行推进不等于自动跨阶段。除非用户明确要求连续执行到某阶段，否则产物门禁通过后必须复述结论并等待用户指示；不要再使用阶段就绪别名作为唯一状态，改记录标准 `stage_id`、`current_module`、产物成熟度和交付状态。

## 5.1 Skill 使用与降级

| 情况 | 必须动作 |
|---|---|
| 阶段卡或方法要求使用 Skill | 优先读取配置的 Skill 来源 |
| 解析 Skill 路径 | 读取 `skills.manifest.yaml`，按 `skill_search_paths` 顺序查找 `{local_path}` |
| 必需 Skill 缺失 | 阻塞对应阶段，说明缺失 Skill 和已检查路径 |
| 可选 Skill 缺失 | 可降级，但必须说明替代方法和风险 |
| Skill 可用 | 明确说明实际使用路径和版本，并在 `state.md` / `change-log.md` 记录 |

不得在执行阶段临时依赖 GitHub。不得因为找不到 Skill 而静默跳过。

## 6. 原型规则

- HTML 原型存放在 `product-prototypes/`。
- 基线原型：`product-prototypes/baseline/`
- 迭代原型：`product-prototypes/iterations/{iteration-id}/`
- 管理后台和移动端分别生成，不用一个页面混合承载。
- 评审冻结时记录本地路径、GitHub 路径、运行方式和 commit / tag。
- 未确认生效的迭代原型不得回写基线；即使原话写「合并到现有原型基线」，也须先按 §4 停机确认，默认派生到 `iterations/{iteration-id}/working/`。基线指纹与迭代路径由 `check-prototype-boundary.js` 校验。
- 基于待生效前置原型时，必须在迭代原型 README 中记录依赖路径、状态和变化处理方式。

## 7. Hotline 对接

提交给 Hotline 时只交付冻结后的交付包入口：

```text
reviews/hotline/pending/{iteration-id}/delivery/{version}/hotline-review-package.md
```

交付包只引用冻结版 PRD、HTML 原型和必要验收清单。产品事实源、事实源上下文、一致性检查和冻结记录是产品侧内部门禁材料，默认不作为 Hotline 交付物。

Hotline issue、评论和 agent 运行日志不写入产品事实源主体。

## 8. 禁止项

- 不凭对话记忆继续跨阶段任务。
- 不跳过 `product-fact-context.md` 直接生成正式 `analysis.md`。
- 不跳过 `analysis.md` 直接生成正式 PRD 和 HTML 原型。
- 不跳过一致性检查生成正式 Hotline 交付包。
- 不把草稿、评审中、开发中未验收内容写入产品事实源主体。
- 不把 `approved` 当成 `effective`。
- 不把待生效前置需求当作当前系统事实。
