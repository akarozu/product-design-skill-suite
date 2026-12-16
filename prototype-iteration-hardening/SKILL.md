---
name: prototype-iteration-hardening
description: 对已进入开发后期的可运行原型做批量修订、冻结与便携交付的提效工作流。适用于同一文件多处改动需防 Edit 竞态、平铺布局项目一键冻结打包、或在多轮评审返修与交付间反复迭代的场景。
---

# 原型迭代后期提效（改稿防竞态 + 一键冻结交付）

执行前先定位 `{resources_root}`：从本 Skill 目录向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录，即为 `{suite_root}`（`{resources_root}` 取该目录下实际存在的 `shared/`：扁平安装形态即 `{suite_root}/shared`，带 `skills/` 层的分发包为 `{suite_root}/skills/shared`）；完整解析契约见 `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md`。以下方法、模板、清单和脚本均从该目录读取或执行。本 Skill 是对 `html-prototype-builder`（改稿）与 `version-freeze-review-package`（冻结交付）在**后期高频迭代**场景的提效编排，不替代二者的前置门禁。

## 资源落点

| 资源 | 路径 | 用途 |
|---|---|---|
| 资源解析契约 | `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md` | 定位 `{suite_root}`／`{resources_root}`／`{project_root}`；源码形态即 `{suite_root}/shared/workflow/` |
| 补丁模板 | `{resources_root}/tools/patch-template.js` | 批量改稿，防同文件并行 Edit 竞态 |
| 平铺冻结 | `{resources_root}/tools/freeze-flat.js` | 一键快照 + 校验 + 交付包 + 评审入口 |
| 冻结校验 | `{resources_root}/tools/verify-freeze.js` | 由 freeze-flat 在 S3/S4 之后复用；需 `freeze-record.md`，缺失时状态为 PENDING（不等于通过） |

## 核心步骤

1. 盘点当前迭代：读取 `state.md`、`change-log.md` 与当前冻结版本 `releases/{v}/`，确认处于后期改稿或返修阶段，且冻结源不可变。
   - 完成条件：明确「改稿中的工作稿」与「已冻结快照」边界，不直接改写冻结源。

2. **批量改稿优先用补丁模板**（防同一文件多条 Edit 并行只末条生效的竞态）：
   - 复制 `{resources_root}/tools/patch-template.js` 到迭代工作区，按需填顶部 `CONFIG.files`（参与 `node --check` 的 js 目标）与 `CONFIG.patches`。
   - `anchor` 必须从源文件 grep 拷贝原文，禁止凭印象手打前缀；多行替换用数组 `join("\n")`，禁用裸换行/裸反引号。
   - 先 `node patch-template.js`（干跑：打印锚点匹配原文 + 计数校验，`anchor count` 不符即 abort），确认无误后 `node patch-template.js --apply` 写入；写入后脚本自动 grep 复核。
   - 完成条件：所有补丁在干跑阶段 anchor 计数全部匹配预期；apply 后复核确认替换已生效。

3. **平铺布局一键冻结 + 交付**（需求 md 直放迭代根、原型 mobile/admin/xe-site 直放原型迭代根时）：
   - 运行 `node {resources_root}/tools/freeze-flat.js --iteration <迭代目录> --prototype <原型迭代目录|-> --version vX.Y --delivery <delivery根> [--req-id x] [--req-name x] [--extra-prds '子迭代a.md,子迭代b.md'] [--extra-proto <子迭代原型目录>] [--write-freeze-record] --apply`。
   - **`--delivery` 不可省略**：缺它时 S3/S4/S2 全部不执行，本次只生成冻结快照（脚本会 WARN，并在结束行逐项列出各阶段实际状态）。
   - 一条命令完成：S1 冻结快照与 SHA-256 清单 → S3 交付包（PRD 与原型总览截断至「内部附录」之前 + 三端原型 + `package-manifest.json` 全量 SHA-256 + `delivery-manifest.md`）→ S4 评审入口骨架 `hotline-review-package.md` → S2 交付校验。
   - **S2 排在 S3/S4 之后**：校验对象（`package-manifest.json`、评审入口）由 S3 产出，排在 S3 之前只会恒跳过而给出"已校验"的错觉。S2 需要 `freeze-record.md`，而该记录含 S1 刚产出的快照哈希，单次运行无法预先具备，故推荐加 `--write-freeze-record` 让脚本写出骨架（哈希为实测值、门禁结论留待产品侧填写）；未提供记录时 S2 输出 `PENDING`——**PENDING 不等于通过**，加 `--require-verify` 可直接判为失败。
   - **阶段 4 有两项强制显式判定，不因本 Skill 的一键冻结而免除**：前端交接物适用性（§8.2）与一线培训交付物适用性（§8.1）。`--write-freeze-record` 生成的骨架已预留 §8 两行门禁与 §8.1/§8.2 待填表，提交评审前须补齐结论、依据与用户确认：需要前端交接物 → `design/` 四件套与标注三件套齐备、`check-dev-annotation.js` 退出码 0（已判定不需要时 `finalize-delivery.js` 加 `--no-design`）；一线培训适用 → 按 `enablement-delivery` 从冻结快照产出增量短 deck 到 `enablement/increments/{iteration-id}/{version}/`（不进交付包，不改全量指引）。
   - 交付包内若仍存在可识别的内部附录标题（含 `## 9. 内部附录` 等带章节号写法），脚本直接失败（退出码 1），不静默交付。
   - 冻结版本已存在时脚本会拒绝覆盖（不可变快照保护）；需用 `--dry-run` 先预演，再 `--apply` 实写。
   - 完成条件：结束行显示 S1/S3/S4 已完成且 `S2=已通过`；快照清单哈希、交付包文件集合与冻结记录一致；评审从 `hotline-review-package.md` 开始。

4. 与既有门禁衔接：改稿完成后走 `html-prototype-builder` 的 README 记录与一致性检查；冻结/交付完成后走 `version-freeze-review-package` 的跨机分发与 `submission-record.md` 记录；阶段 4 的前端交接物判定与一线培训交付物判定按 `freeze-record.md` §8.1/§8.2 补齐并取得用户确认，适用时按 `enablement-delivery` 交付。
   - 完成条件：不因本 Skill 提效而跳过 PRD/原型一致性检查、评审就绪门禁、前端交接物判定与一线培训交付物判定。

## 适用边界

- **只服务后期高频迭代**：批量修订、平铺布局冻结、便携交付。需求分析/写 PRD/首次建原型等前期环节仍走对应 Skill。
- **工作稿与冻结源分离**：补丁只改工作稿，冻结源 `releases/{v}/` 一律只读。
- **冻结版本不可覆盖**：重复冻结同一版本必须回退到新版本号，不得覆盖旧快照。
- **子迭代材料显式引入**：子迭代 PRD/原型通过 `--extra-prds`/`--extra-proto` 显式合并，不自动扫描，避免把不属于本迭代的产物卷入交付包。
- **一键冻结不替代两项判定**：`freeze-flat.js` 只负责快照、交付包与校验；前端交接物与一线培训交付物是否适用仍须按阶段 4 门禁显式判定并写入 `freeze-record.md` §8.1/§8.2。
