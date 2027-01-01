---
name: html-prototype-builder
description: 根据已确认 PRD 与 UI 决策制作或修订可运行的 HTML 产品原型。适用于管理端、移动端、客户侧等需要验证交互和状态的界面。
---

# HTML 可运行原型

执行前先定位 `{resources_root}`：从本 Skill 目录向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录，即为 `{suite_root}`（`{resources_root}` 取该目录下实际存在的 `shared/`：扁平安装形态即 `{suite_root}/shared`，带 `skills/` 层的分发包为 `{suite_root}/skills/shared`）；完整解析契约见 `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md`。以下共享方法、模板和原型资源均从 `{resources_root}/` 读取。

## 核心步骤

1. 读取 HTML 原型标准、交互状态说明、适用端侧方法、原型管理说明、共享原型资源，以及目标工作区的 PRD、共享上下文、事实上下文和基线原型覆盖清单。
   - 完成条件：已取得已确认的范围和 UI 决策；既有页面已定位可用基线/当前页面证据，或已记录页面上下文缺口；新系统尚未确认 UI 方向时先转 UI 方案决策。
2. 在 `product-prototypes/iterations/{iteration-id}/working/{surface-id}/` 建立或修订原型。
   - 完成条件：页面、字段、动作和状态 ID 与 PRD 对齐，未覆盖基线原型或冻结版本；既有页面改造保留必要页面上下文并明确变更位置。**硬边界：严禁写入 `product-prototypes/baseline/`；用户字面要求「合并到基线」时先按总控停机表确认，未生效一律派生到迭代目录，且须通过 `{resources_root}/tools/check-prototype-boundary.js` 的基线只读与路径声明校验。**
3. 覆盖 PRD 定义的主路径和必要的正常、空、加载、错误、权限、只读、成功、失败状态。
   - 完成条件：关键路径可运行，且每个必要状态可被查看或操作验证。
4. 在原型 README 记录启动方式和依赖。
   - 完成条件：其他人可按 README 运行和定位该版本原型，并能找到基线/当前页面依据、上下文保真结论和单独交互样例（如有）。
5. 迭代原型需要交前端开发时，按 `{resources_root}/methods/prototype-design/dev-annotation-delivery.md` 产出**尺寸标注版 + 页面切图**：`working/mobile/index-dev.html`（同源加载同一份 `app.js`/`mobile.css`/`data.js`，不复制页面实现）＋ `dev-annotate.css/js` ＋ `working/design/`（`DESIGN-SPEC.md` / `SLICES.md` / `slices.html` / `assets/` 三档 PNG）。模板见 `{resources_root}/templates/dev-annotation/`。
   - 完成条件：标注版规格表每条声明值都在 `PROBES` 里立成探针，按 `C` 全场景自检结果为「0 不符 · 全探针覆盖」；`index.html` 不含任何工具条/调试节点，390 视口无标注痕迹；README 写明上线需剔除的三个 dev 文件。自检未收敛不得交付。
   - 边界：基线原型（`product-prototypes/baseline/`）不出标注版、不出切图；标注能力不得合并进 `index.html`。

## 修订纪律（改稿防竞态）

对既有原型做**多处修订**时，避免对同一文件连发多条并行编辑（同文件多条编辑只最后一条生效，且易产生"假成功"）。≥2 处改动建议用补丁脚本模板：

1. 复制 `{resources_root}/tools/patch-template.js` 到迭代目录，按需填写顶部 `CONFIG.files`（参与 `node --check` 的 js 目标）与 `CONFIG.patches`（`file`/`anchor`/`replace`/`label`/`expect`）。
2. `anchor` 必须从源文件 grep 拷贝，禁止凭印象手打前缀；多行替换用数组 `join("\n")`，禁用裸换行/裸反引号。
3. 先 `node patch-template.js`（干跑：打印锚点匹配原文 + 计数校验），确认无误后 `node patch-template.js --apply` 写入；写入后脚本自动 grep 复核。
4. 跑前对参与改动的 js 先 `node --check` 语法检查。
