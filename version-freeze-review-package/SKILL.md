---
name: version-freeze-review-package
description: 冻结不可变的需求与原型版本，并生成可跨机器访问的 Multica 评审交付包。适用于评审候选冻结、提交、返修后再次提交。
---

# 版本冻结与跨机交付

执行前先按 `SUITE-RESOURCE-RESOLUTION.md` 定位 `{resources_root}`；以下方法、模板、清单和脚本均从该目录读取或执行。

## 核心步骤

1. 读取版本管理和 Multica 交付方法、阶段 4 卡片、冻结/交付模板及一致性和评审就绪检查清单。
   - 完成条件：产物成熟度为 `review_candidate`，一致性检查通过且无 P0。
2. 先运行 `node {resources_root}/tools/create-freeze-snapshot.js {iteration目录} {prototype迭代目录或-} {version}`，冻结同一份不可变快照并记录输出的清单哈希及可用 Git 提交或标签；无原型时传 `-` 并在冻结记录说明不适用。冻结记录、待变更项和评审包只能引用同一版本的 `releases/{version}/`。
   - 完成条件：内部事实源材料未进入评审正文。
3. 在 `reviews/multica/pending/{iteration-id}/delivery/{version}/` 生成唯一评审入口 `multica-review-package.md`、交付 PRD、所需原型资源和机器可校验附件 `package-manifest.json`。
   - 完成条件：Multica 从 `multica-review-package.md` 开始；`package-manifest.json` 只用于接收校验、完整性核验或排障，不生成顶层重复评审包或重定向文件。
   - 校验：运行 `node {resources_root}/tools/verify-freeze.js {freeze-record路径} {delivery目录} {需求快照目录} [{原型快照目录}]`。
4. 将该目录以团队远端地址或自包含便携包方式跨机分发，并在 `submission-record.md` 记录方式、地址或包位置、版本、完整性依据及异机验证。
   - 完成条件：不以作者本机路径作为开发人员的唯一访问方式；外部推送、上传或部署前先取得目的地和授权。

## 交付边界

冻结与分发分开记录：本地冻结为 `local_frozen`/`not_submitted`；完成可访问的远端发布或便携包异机验证后，才可进入 `multica_reviewing`。
