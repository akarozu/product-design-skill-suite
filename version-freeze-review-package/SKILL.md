---
name: version-freeze-review-package
description: 冻结不可变的需求与原型版本，并生成可跨机器访问的 Multica 评审交付包。适用于评审候选冻结、提交、返修后再次提交。
---

# 版本冻结与跨机交付

## 核心步骤

1. 读取版本管理和 Multica 交付方法、阶段 4 卡片、冻结/交付模板及一致性和评审就绪检查清单。
   - 完成条件：产物成熟度为 `review_candidate`，一致性检查通过且无 P0。
2. 冻结同一份不可变快照，记录清单哈希及可用的 Git 提交或标签，使冻结记录、待变更项和评审包引用同一版本。
   - 完成条件：内部事实源材料未进入评审正文。
3. 在 `reviews/multica/pending/{iteration-id}/delivery/{version}/` 生成唯一评审入口：`multica-review-package.md`、`delivery-manifest.md`、交付 PRD 和所需原型资源。
   - 完成条件：不生成顶层重复评审包或重定向文件。
   - 校验：运行 `node ../shared/tools/verify-freeze.js <freeze-record路径> <delivery目录>`。
4. 将该目录以团队远端地址或自包含便携包方式跨机分发，并在 `submission-record.md` 记录方式、地址或包位置、版本、完整性依据及异机验证。
   - 完成条件：不以作者本机路径作为开发人员的唯一访问方式；外部推送、上传或部署前先取得目的地和授权。

## 交付边界

冻结与分发分开记录：本地冻结为 `local_frozen`/`not_submitted`；完成可访问的远端发布或便携包异机验证后，才可进入 `multica_reviewing`。
