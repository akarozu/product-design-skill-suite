# 模板目录

更新时间：2026-07-28

## 1. 定位

`templates/` 存放可复制生成实际产物的 Markdown 模板。

模板只规定“文件长什么样”。什么时候生成、是否通过门禁，以 `stage-cards/`、`methods/` 和 `checklists/` 为准。

## 2. 模板清单

| 模板 | 生成文件 | 阶段 |
|---|---|---|
| `iteration-state.md` | `state.md` | 全阶段 |
| `iteration-readme.md` | `README.md` | 阶段 1 |
| `requirement-intake.md` | `intake.md` | 阶段 1 |
| `pending-change-register.md` | `requirements/pending-change-register.md` | 全阶段 |
| `product-fact-context-pack.md` | `product-fact-context.md` | 阶段 2 |
| `requirement-analysis.md` | `analysis.md` | 阶段 2 |
| `shared-context.md` | `shared-context.md` | 阶段 3 |
| `iteration-prd.md` | `admin-prd.md` / `mobile-prd.md` | 阶段 3 |
| `ui-design-proposal.md` | `ui-design-proposal.md` | 阶段 3，新系统首次建立 UI 方向时 |
| `product-fact-update-checklist.md` | `product-fact-update-checklist.md` | 阶段 3 / 5 / 6 前 |
| `company-req-doc.md` | `business-requirement-doc.md` / `.docx` | 阶段 3 末尾，PRD 定稿后 |
| `company-req-doc-boilerplate.md` | 无（`4.6` / `4.7` 原文样板，逐字引用） | 阶段 3 末尾，编译需求说明书时 |
| `uat-test-cases.md` | `uat-test-cases.md` / `.xlsx` | 阶段 3 末尾，PRD 定稿后 |
| `prototype-readme.md` | 原型迭代 `README.md` | 阶段 1 / 3 |
| `change-log.md` | `change-log.md` | 全阶段 |
| `consistency-check.md` | `consistency-check.md` | 阶段 4 |
| `version-freeze.md` | `freeze-record.md` | 阶段 4 |
| `enablement-record.md` | `enablement/enablement-record.md` | 阶段 4 / 6（一线培训交付物判定与产物记录） |
| `hotline-review-package.md` | `hotline-review-package.md` | 阶段 4 |
| `package-manifest.json` | `package-manifest.json` | 阶段 4，便携交付包的机器可校验完整性附件 |
| `submission-record.md` | `submission-record.md` | 阶段 4，记录共享与跨机验证后是否提交 |
| `review-feedback.md` | `review-feedback.md` | 阶段 5 |
| `revision-summary.md` | `revision-summary.md` | 阶段 5 |
| `product-fact-update-record.md` | `product-fact-update-record.md` | 阶段 6 |
| `fact-extraction-candidate.md` | `product-fact-source/extraction-candidates/{batch-id}.md` | 事实源建设，候选确认前 |

## 3. 最小模板链路

```text
iteration-state.md + requirement-intake.md + change-log.md
→ pending-change-register.md（存在待生效依赖时）
→ product-fact-context-pack.md
→ requirement-analysis.md
→ shared-context.md + iteration-prd.md + prototype-readme.md
→ company-req-doc.md + uat-test-cases.md（阶段 3 末尾派生，build-delivery-docs.js 生成 docx/xlsx）
→ consistency-check.md
→ version-freeze.md
→ delivery/{version}/hotline-review-package.md + package-manifest.json
→ submission-record.md（共享或提交时）
→ review-feedback.md
→ revision-summary.md
→ product-fact-update-checklist.md
→ product-fact-update-record.md
```

## 4. 占位符

| 占位符 | 含义 |
|---|---|
| `{需求名称}` | 当前需求名称 |
| `{REQ-ID}` | 当前需求稳定 ID |
| `{iteration-id}` | 当前迭代目录名 |
| `{version}` | 当前版本号 |
| `{YYYY-MM-DD}` | 当前日期 |
| `{version-before}` | 修订前版本 |
| `{version-after}` | 修订后版本 |
