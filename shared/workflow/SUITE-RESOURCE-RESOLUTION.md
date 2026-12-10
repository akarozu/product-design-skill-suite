# 套件资源定位与安装契约

## 1. 三类根目录

执行时必须区分以下目录：

| 名称 | 含义 | 必需内容 |
|---|---|---|
| `{suite_root}` | 本套件的根目录（源码仓库或安装包根） | `SUITE-MANIFEST.yaml`、Skill 目录 |
| `{skill_root}` | 单个 Skill 目录 | `SKILL.md` |
| `{resources_root}` | 全部共享资源目录 | `{suite_root}` 下**实际存在**的 `shared/`，其内需有 `workflow/skills.manifest.yaml` |
| `{project_root}` | 某个产品项目工作区 | `product-design.workspace.yaml` |

`{resources_root}` 一律取**实际存在**的那一个，不按形态名称推断。常见布局：

| 布局 | 目录形态 | `{resources_root}` |
|---|---|---|
| 源码仓库（开发形态） | `{suite_root}/{skill}/`、`{suite_root}/shared/`、`{suite_root}/scripts/` | `{suite_root}/shared` |
| 扁平安装包（如 WorkBuddy 安装到 `skills/<package>/`） | `{package_root}/{skill}/`、`{package_root}/shared/`，**无** `skills/` 中间层 | `{suite_root}/shared` |
| 构建分发包 | `{suite_root}/skills/{skill}/`、`{suite_root}/skills/shared/`、`{suite_root}/skills/scripts/` | `{suite_root}/skills/shared` |

## 2. 必须先定位资源

使用任一专业 Skill 前，先定位 `{resources_root}`：

1. 从当前 Skill 目录向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录；命中时该目录是 `{suite_root}`，其下**实际存在的** `shared/` 即 `{resources_root}`（源码形态与扁平安装包均走这一步）。
2. 若上述结构不存在，但当前 Skill 位于 `{suite_root}/skills/{skill-name}/`，则 `{resources_root}` 为其同级 `{suite_root}/skills/shared/`。
3. 若两者都不存在，说明套件未以完整结构安装：不要猜测路径、不要从 GitHub 临时取文件；提示用户安装完整分发包或提供 `{resources_root}`。

**判据是目录实际存在，不是形态名称。** 各运行时的安装层数不同（WorkBuddy 安装到 `skills/<package>/` 时不会再嵌套一层 `skills/`），只按“源码形态／分发形态”二分会在扁平安装包上推出不存在的路径。

在阶段产物中记录实际 `{resources_root}`、所用 Skill 路径和套件版本。`{project_root}` 只保存项目事实、需求、原型和交付物，绝不作为共享方法或脚本的来源。

## 3. 安装规则

- Codex、Claude Code、Hermes、WorkBuddy 和通用智能体均应安装或挂载完整构建包，保持 Skill 目录与 `shared/`（或构建包中的 `skills/shared`）同级。
- 不支持只复制一个专业 Skill 后仍期望它访问共享方法、模板或校验脚本。
- `product-design-orchestrator` 是面向 PM 的默认入口；专业 Skill 可由它路由或直接调用，但仍必须通过本契约定位资源。

## 4. 命令格式

所有工具命令使用绝对的 `{resources_root}` 路径，而不是相对当前工作目录的 `../shared`。例如：

```text
node {resources_root}/tools/check-prd-prototype-ids.js {prd_path} {prototype_dir}
node {resources_root}/tools/verify-freeze.js {freeze_record_path} {delivery_dir} {requirement_snapshot_dir} [{prototype_snapshot_dir}]
node {resources_root}/tools/lint-workspace.js {project_root}              # 工作区校验唯一入口（事实层 + 规范层）
node {resources_root}/tools/lint-product-fact-source.js {project_root}    # 仅事实层（排障用）
node {resources_root}/tools/lint-ui-system.js {project_root}              # 仅规范层（排障用）
node {suite_root}/scripts/init-product-design-workspace.js {project_root} --name {project_name}
```

源码形态与扁平安装包下，初始化脚本是 `{suite_root}/scripts/init-product-design-workspace.js`；带 `skills/` 层的构建分发包下它是 `{suite_root}/skills/scripts/init-product-design-workspace.js`。
