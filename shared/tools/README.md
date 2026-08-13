# 工具脚本目录

更新时间：2026-07-30

## 1. 定位

`tools/` 用于存放产品设计流程相关的轻量自动化脚本。

脚本只做检查、生成和辅助定位，不直接替代产品判断。涉及事实内容变更时，仍需回到对应工作协议和阶段门禁。

## 2. 已有工具

| 工具 | 作用 | 使用方式 |
|---|---|---|
| `lint-product-fact-source.js` | 检查产品事实源 Markdown 链接、事实卡元信息、主体事实混层风险 | `node {skill-suite}/shared/tools/lint-product-fact-source.js {项目工作区路径}` |
| `validate-skill-suite.js` | 检查 Skill 清单、版本、入口元数据和关键资源路径契约 | `node {skill-suite}/shared/tools/validate-skill-suite.js` |
| `check-prd-prototype-ids.js` | 检查 PRD 中页面、字段、操作、状态、步骤 ID 是否在原型中出现 | `node {skill-suite}/shared/tools/check-prd-prototype-ids.js {PRD路径} {原型目录}` |
| `verify-freeze.js` | 检查冻结记录、评审唯一入口、`package-manifest.json` 与快照清单的基础完整性 | `node {resources_root}/tools/verify-freeze.js {freeze-record路径} {delivery目录} {需求快照目录} [{原型快照目录}]` |
| `create-freeze-snapshot.js` | 从 `working/` 创建不可覆盖的需求与原型快照，并生成 SHA-256 清单 | `node {resources_root}/tools/create-freeze-snapshot.js {iteration目录} {prototype迭代目录} {version}` |

运行前按 `workflow/SUITE-RESOURCE-RESOLUTION.md` 定位 `{resources_root}`。源码形态下 `{resources_root}` 是 `{suite_root}/shared`；构建分发包中是 `{suite_root}/skills/shared`。

`verify-freeze.js` 需要传入需求快照目录，原型快照存在时也必须传入；它会检查两个目录的 `snapshot-manifest.json`。

`lint-product-fact-source.js` 不读取套件目录中的业务数据。必须显式传入项目工作区路径；脚本检查该目录下的 `product-fact-source/`，包括领域模型的必要区块和关系/约束/不变量 ID 重复。如只需指定事实源目录，可使用 `--fact-root {产品事实源路径}`。

## 3. 后续可沉淀的工具

| 工具方向 | 作用 |
|---|---|
| 新需求启动脚本 | 创建迭代目录、复制模板、替换占位符、初始化版本 |
| 索引生成脚本 | 根据产品事实源文件生成或校验 `product-fact-source/index.md` |
| 一致性检查辅助脚本 | 检查 PRD、原型路径和稳定 ID 引用是否缺失 |
| 评审包导出脚本 | 汇总冻结版 PRD、原型路径、产品事实源上下文和检查结果 |
| 原型预览脚本 | 启动本地 HTML 原型预览服务 |
| 深度 PRD/原型追溯 | 检查用户故事、验收项与“不适用说明”的语义完整性 |
| 深度冻结快照校验 | 校验交付包文件哈希、快照内容与远端版本是否完全一致 |
