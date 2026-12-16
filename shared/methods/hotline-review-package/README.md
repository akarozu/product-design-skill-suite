# Hotline 交付包 SOP

更新时间：2026-12-16

## 1. 触发条件

阶段 4 已完成一致性检查和版本冻结，需要生成可跨机访问的 Hotline 正式交付入口时使用。

未冻结时只能生成草稿评审包，不生成正式评审包。

## 2. 必读输入

| 输入 | 目的 |
|---|---|
| `freeze-record.md` | 确定冻结版本 |
| `admin-prd.md` / `mobile-prd.md` | 引用冻结版 PRD |
| HTML 原型 README 和冻结目录 | 引用原型 |
| 尺寸标注版与切图（`index-dev.html` + `dev-annotate.*` + `design/`） | 前端开发交接：可量测的规格与可取用的素材 |
| `consistency-check.md` | 确认交付前一致性已通过 |
| `checklists/hotline-review-readiness-check.md` | 提交前检查 |
| `templates/package-manifest.json` | 生成便携交付包时的机器可校验文件清单与哈希 |

## 3. 输出路径

```text
reviews/hotline/pending/{iteration-id}/delivery/{version}/
  hotline-review-package.md
  package-manifest.json
  prd/            {交付版 PRD}
  docs/           {xlsx / docx 交付文档}
  prototype/{surface-id}/
    index.html              # 评审原型（本体）
    index-dev.html          # 尺寸标注版（判定为需要前端交接时必带）
    dev-annotate.js/.css    # 标注实现，与 index-dev.html 同进同出
    app.js / data.js / mobile.css / prototype-readme.md
  design/                   # 页面切图（判定为需要前端交接时必带）
    DESIGN-SPEC.md / SLICES.md / slices.html / README.md
    assets/                 # 三档透明 PNG，@1x/@2x/@3x 成套
reviews/hotline/pending/{iteration-id}/submission-record.md
```

`delivery/{version}/hotline-review-package.md` 是唯一开发侧入口，Hotline 必须从该文件开始。`package-manifest.json` 仅供接收校验、完整性核验或排障；`submission-record.md` 仅记录分发地址和验证结果，不作为交付内容。提交后可归档到：

```text
reviews/hotline/submitted/{iteration-id}/
```

## 4. 生成动作

1. 读取冻结记录，确认评审版本。
2. 确认 PRD 交付主体已承担需求概述、需求边界、页面规格、流程、数据规则、验收标准、已有功能影响和产品约束。
3. 若 PRD 源文件包含“内部附录：产品侧追踪”，生成交付版时删除该附录，或在交付包中明确该附录不纳入评审和开发依据。
4. 列交付文件路径：PRD、HTML 原型、必要验收清单。
5. 选择分发方式：团队 Git 仓库、静态原型站点、团队文件库或便携交付包。未经用户授权，不推送、上传或部署到外部系统。
6. 远端分发时，写入团队可访问 URL 和对应 commit/tag；原型必须有可执行的静态访问 URL 或明确的下载运行方式。
7. 从冻结快照复制仅供交付的 PRD、原型、原型 README 和必要验收材料到 `reviews/hotline/pending/{iteration-id}/delivery/{version}/`，生成该目录内唯一的 `hotline-review-package.md` 和 `package-manifest.json`；不得复制产品事实源、分析过程或内部附录。
8. 交付前必须判定本迭代是否需要前端交接物：**需要**则同时复制**尺寸标注版三件套**与**切图目录**，并在评审入口声明它们是前端交接物、上线需整体剔除；**不需要**则在 `freeze-record.md` 写明原因并取得用户确认。`package-manifest.json` 由 `node {resources_root}/tools/finalize-delivery.js <delivery目录>` 生成（默认校验 `design/`；已判定不需要时加 `--no-design`），不手写角色。
9. 不在 pending 根目录生成第二份 `hotline-review-package.md`，也不生成 `hotline-review-package-portable.md`。
9.1 一线培训交付物（操作指引、增量短 deck）不属于 Hotline 交付物：不复制进 `delivery/{version}/`，不改 `package-manifest.json`，落项目根 `enablement/`（见 `methods/enablement-delivery/README.md`）。
10. 生成 `submission-record.md`，记录待选分发方式；让非作者机器或指定评审者验证 PRD 与原型可访问，并记录验证人和时间。未验证时维持 `local_frozen`。
11. 如存在待生效前置依赖，确认 PRD 已声明依赖 ID、状态、版本和变化处理方式。
12. 写交付前确认结论：产品问题关闭、PRD 与原型对齐、团队可访问、版本已冻结、前置依赖已声明或无依赖。
13. 仅在存在产品依赖确认项时列出；没有则写“无”。
14. 写 Hotline 处理口径和期望反馈格式。
15. 执行评审准备检查。

## 5. 评审包必须回答

| 问题 | 要求 |
|---|---|
| 交付什么 | 给稳定路径 |
| 如何跨机访问 | 提供团队可访问 URL，或已共享的便携交付包与清单 |
| 规格以谁为准 | PRD 为需求规格来源 |
| 交互以谁为准 | HTML 原型为页面、交互和状态表现依据 |
| 尺寸以谁为准 | 尺寸标注版（`index-dev.html`）为可量测依据；它与 `design/DESIGN-SPEC.md` 冲突时以原型为准并回写规格 |
| 切图从哪里取 | `design/assets/` 三档 PNG，`design/SLICES.md` 给接入方式与已知上限 |
| 内部附录如何处理 | 删除或明确不纳入评审和开发依据 |
| 是否可进入评审 | 已共享且完成非作者机器验证的便携包，或远端访问已验证的发布版本，才可提交 |
| 有无产品依赖确认项 | 无则写“无” |
| 有无前置依赖 | 无则写“无”；有则以 PRD 前置依赖章节为准 |
| 冲突如何处理 | PRD 与原型关键冲突时停止开发并反馈 |

## 6. 问题回流

| 问题 | 回到阶段 |
|---|---|
| PRD 或原型缺失 | 阶段 3 |
| PRD 与原型不一致 | 阶段 3 后再进阶段 4 |
| 冻结记录错误 | 阶段 4 |
| 评审包表达不清 | 阶段 4 |
| 产品侧仍有未关闭问题 | 阶段 1 或 2 |

## 7. 禁止项

- 不把产品事实源作为默认交付物。
- 不把 `requirements/pending-change-register.md` 作为默认交付物。
- 不复制整份 PRD。
- 不重复 PRD 中已有的需求边界、页面、字段、流程和验收细节。
- 不把产品侧未关闭问题包装成正式交付内容。
- 不替 Hotline 判断技术拆分、实现方案或开发 issue。
- 不把 Hotline issue 内容写成产品事实源主体。
- 不把一线培训交付物（操作指引、增量短 deck）放进交付包或列入 `package-manifest.json`。

## 8. 完成门禁

- 有唯一评审入口。
- 冻结快照、远端 URL 或便携包内路径真实存在。
- 开发或评审者可在非作者机器上访问原型。
- 已完成前端交接物适用性判定：判定为**需要**时，标注版三件套齐套（`index-dev.html` + `dev-annotate.js` + `dev-annotate.css`），切图 `@1x/@2x` 成套，`finalize-delivery.js` 校验通过（引用的本地资源在包内均存在）；判定为**不需要**时，`freeze-record.md` 已写明原因并经用户确认。
- 评审入口明确"标注版与切图为开发交接物，上线需剔除三个 dev 文件"。
- 仅本地路径的交付包不得进入 `hotline_reviewing`。
- 产品侧未关闭问题为 0。
- 一致性检查已通过或已说明不适用。
- 冻结版本一致。
- 期望 Hotline 输出格式明确。
