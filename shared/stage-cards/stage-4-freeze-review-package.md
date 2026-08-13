# 阶段 4：内部修订、一致性检查、版本冻结与交付包生成

## 目标

处理需求和原型修订，完成一致性检查，冻结评审版本并生成 Multica 交付包。

## 触发

- 用户要求修改需求或原型。
- 自检发现 PRD 与原型不一致。
- 用户要求“检查需求和原型”“冻结版本”“生成 Multica 交付包”。

## 读取

必读：

- `requirements/iterations/{iteration-id}/state.md`
- `requirements/iterations/{iteration-id}/shared-context.md`
- `requirements/iterations/{iteration-id}/working/`，或旧版 `admin-prd.md`、`mobile-prd.md`
- `product-prototypes/iterations/{iteration-id}/working/`，或旧版原型工作稿目录
- `requirements/iterations/{iteration-id}/product-fact-context.md`
- `requirements/pending-change-register.md`，如存在前置依赖
- `requirements/iterations/{iteration-id}/change-log.md`
- `product-prototypes/iterations/{iteration-id}/`
- `templates/consistency-check.md`
- `templates/version-freeze.md`
- `templates/multica-review-package.md`
- `templates/package-manifest.json`，生成便携交付包时
- `checklists/stage-gate-check.md`

按需：

- `../prototype-resources/prototype-management.md`（套件内原型管理规范）
- `methods/consistency-check/README.md`
- `methods/version-management/README.md`
- `methods/multica-review-package/README.md`
- `checklists/prd-prototype-consistency-check.md`
- `checklists/multica-review-readiness-check.md`

异常：

- `methods/context-recovery/README.md`
- `methods/review-feedback-recovery/README.md`

## 输出

- `requirements/iterations/{iteration-id}/state.md`
- `requirements/iterations/{iteration-id}/change-log.md`
- `requirements/iterations/{iteration-id}/consistency-check.md`
- `requirements/iterations/{iteration-id}/freeze-record.md`
- `reviews/multica/pending/{iteration-id}/delivery/{version}/multica-review-package.md`
- `reviews/multica/pending/{iteration-id}/delivery/{version}/package-manifest.json`
- `reviews/multica/pending/{iteration-id}/submission-record.md`

## 执行动作

1. 判断修改影响 PRD、原型、事实源待办还是评审包。
2. 修改源文件并记录变更。
3. 执行一致性检查。
4. 检查前置依赖状态和版本是否稳定。
5. 通过后生成 `freeze-record.md`，固定前置依赖版本。
6. 生成需求和原型的不可变 releases 快照；评审包与待生效登记只能引用快照及对应 commit/tag（如有）。
7. 更新或新增 `requirements/pending-change-register.md` 中当前迭代记录。
8. 选择团队 Git 仓库、静态原型站点、团队文件库或便携交付包作为跨机分发方式；外部发布前取得用户授权。
9. 基于冻结快照仅在 `delivery/{version}/` 中生成一份 `multica-review-package.md`（Multica 唯一业务入口）、`package-manifest.json`（完整性附件）与内部 `submission-record.md`。
10. 仅本地冻结或尚未完成跨机访问验证时，保持 `not_submitted`；已共享并在非作者机器验证的便携包，或已验证的远端发布版本，才可设为 `multica_reviewing`。
11. 从 `working/` 创建同版本的需求与原型 `releases/{version}/` 快照及 `snapshot-manifest.json`，再更新 `state.md`。不允许直接冻结或交付工作稿。

## 门禁

按 `checklists/stage-gate-check.md` 的阶段 4 检查；一致性和 Multica 交付准备按专项 checklist 检查。

## 下一阶段

通过后在 `state.md` 记录 `stage_id: stage-4`、`current_module: freeze-review`、产物成熟度 `frozen`、交付状态和快照 ID；复述冻结结论、交付包入口、门禁结果、遗留问题和下一步，并询问用户是否提交或进入反馈模块。

一致性检查未通过时回到阶段 3。
