---
name: delivery-doc-compiler
description: 将已定稿的迭代 PRD 编译为公司模板《业务需求说明书》与 UAT 测试案例（Excel），并校验覆盖率与结构。适用于每个版本产出需同时交付需求文档和测试案例的场景。
---

# 交付文档编译（公司模板需求说明书 + UAT 测试案例）

执行前先定位 `{resources_root}`：从本 Skill 目录向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录，即为 `{suite_root}`（`{resources_root}` 取该目录下实际存在的 `shared/`：扁平安装形态即 `{suite_root}/shared`，带 `skills/` 层的分发包为 `{suite_root}/skills/shared`）；完整解析契约见 `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md`。以下模板、方法、清单和脚本均从该目录读取或执行。

## 定位

本 Skill 是**投影器**，不是规格作者。两份文档的权威上游只有两个：

| 产物 | 唯一上游 |
|---|---|
| `business-requirement-doc.md` / `.docx` | 迭代 PRD + `analysis.md` + `product-fact-context.md` |
| `uat-test-cases.md` / `.xlsx` | PRD §11 验收标准（`AC-*`）+ §6 页面 + §7 状态 |

发现 PRD 缺规则、验收不可测或状态未定义时，**回阶段 3 补 PRD**，不得在本 Skill 里就地发明规则。

**单一版本快照**：需求说明书与 UAT 案例只投影**当前版本最终确认的内容**，不写“第 N 轮”“已迁出”“已废止”等决策/变更过程，不留删除线条目；变更历史只由 `change-log.md` 承载。PRD 正文若仍混有过程痕迹，回阶段 3 按快照原则清理后再编译，不在本 Skill 里复述历史。

## 核心步骤

1. 读取输入：涉及端 PRD、`shared-context.md`、`analysis.md`、`product-fact-context.md`、原型 `README.md`、`{resources_root}/methods/delivery-docs/README.md`、`{resources_root}/templates/company-req-doc.md`、`{resources_root}/templates/company-req-doc-boilerplate.md`、`{resources_root}/templates/uat-test-cases.md`、`{resources_root}/checklists/delivery-docs-check.md`。
   - 完成条件：涉及端 PRD 全部定位，PRD §11 可解析出 `AC-*` 及优先级，原型流程链接可访问。

2. 先建映射清单，不急着写正文：按 `methods/delivery-docs/README.md` §4 把 PRD 章节映射到公司模板章节，并单独列出四类**只能人工确认**的内容——3.1 干系事项、4.6 信息安全需求、4.7 非功能需求、2.3.1 量化收益。
   - 完成条件：每个模板章节都有来源或标为【待确认】；没有一处是靠推断补全的。

3. 截取原型图：为 4.5 每个分项准备**至少一张真实原型截图**，不画示意图、不复刻静态 HTML。写一份 `figures-plan.json`（契约见 `{resources_root}/tools/shoot-prototype.js` 头部注释），用 headless Chrome/Edge + CDP 打开原型实际页面逐镜头截图。
   ```bash
   node {resources_root}/tools/shoot-prototype.js {iteration}/figures-plan.json
   ```
   - 命名 `y00x-{界面简称}.png`，与 4.4 的 `Y00x` 对齐，落在 `{iteration}/assets/figures/`。
   - 每个镜头给出到达该界面所需的真实操作（点菜单、调 `goTab`/`push`、勾选行、PDF 翻页 fragment），必要时用 `reset` 回初始态 + `readyJs` 等待就绪；**`reset` 后必须重新等待页面脚本加载完成**，否则会拍到未初始化页面。
   - 完成条件：每个分项至少一张图；图内可见的标题、按钮、提示语与 PRD 表述一致（不一致说明原型或 PRD 需要修，不是修截图）。

4. 写 `business-requirement-doc.md`：按模板章节顺序产出，正文只写业务语言（场景 + 用户操作 + 系统处理 + 业务规则 + 异常处理），内部 ID 一律放「内部附录：追溯与待确认」。
   - **内容边界**：只写用户看到的内容与系统的可见响应。不写设计稿属性（配色、字号、圆角、阴影、动效、图标样式），不写本身就不上屏的内容（隐藏字段、内部状态、不上屏的配置项、接口、表结构、埋点、缓存）。判定口径一句：**这句删掉，开发和测试会不会做错？** 会才留。
   - **换行与分段**：一个场景一段；「用户操作 / 系统处理 / 业务规则 / 异常处理」各占一行；编号步骤一行一个，不要写成「1. … 2. … 3. …」串行；子项缩进两级。同段内确需强制换行用 `<br>`。整段糊成一块是写作阶段就要拆掉的，`emit` 只负责渲染，不负责断句。
   - **版式不手写**：首页（`【需求名】` 微软雅黑 36pt + `业务需求说明书` 宋体 24pt + 三行无框信息表 16pt）与正文（首行缩进 2 字符、行距 1.5 倍、列表按层级递进）全部由 `emit` 生成。不要在 md 里塞 Word 样式、不要用全角空格凑缩进、不要用空行撑段距。
   - 前置结构（三块缺一不可，否则 `.docx` 生成失败）：`## 封面信息`（仅需求部门、提案负责人、日期三行）、`## 文档修订记录`（仅版本/日期/修订人/修订说明）、`## 目录`（占位，由 TOC 域填充）。
   - **4.5 每个分项固定三节、四级标题，且带本节编号**：`##### 4.5.N 需求背景` / `##### 4.5.N 需求描述` / `##### 4.5.N 业务流程`（N 随所属小节，不另起数字）；「业务流程」节内嵌该分项的原型图，图注按 `图 4-1`、`图 4-2` 全文连续编号。
   - **需产品经理确认的内容一律标【待确认】**，`emit` 会把该段整体转红字；确认后必须删标记，否则红字跟着文档进评审。表格单元格内不要用 `|` 分隔待确认与说明，用「；」。
   - **4.2 允许留空**：公司口径「提案 = 同一费用支出项目」，同一提案内的一期、二期、小版本互不构成「与其他提案关系」；产品经理未明确时整节留空，不硬填「上游依赖」。
   - **4.6、4.7 逐字使用 `company-req-doc-boilerplate.md` 原文**，不删减、不改写、不"优化措辞"；这两节是公司统一口径，任何改动都会被 `check` 判失败。
   - 完成条件：1～4.7 章节齐全、固定表行列未增删、4.4 的 `Y00x` 与 4.5 小节标题一一对应、每分项有图、三节带编号、待确认项已标红标记、提示语与原型一致；正文无设计稿属性词与不上屏内容，场景按行分开、编号一行一个（`check` 有对应提示）。

5. 写 `uat-test-cases.md`：先落 `uat-scope.md` 验收范围声明（表头含「验收 ID」「纳入」两列，迁出/撤销项写「纳入=否」），再列 AC 覆盖矩阵（每个案例名称正反成对），最后按 14 列契约逐行填写，`TC-ID`/`AC-ID`/`PAGE-ID` 放在末尾内部列。
   - 完成条件：声明表中「纳入=是」的验收项 100% 被引用；每对案例正反齐全；每个案例 4～8 步、预期结果可断言。
   - 反例不得凭空造错：纯展示类验收用边界/异常环境（窄屏、空数据、未授权、二次进入）构造反例。

6. 校验并生成对外格式：

   ```bash
   node {resources_root}/tools/build-delivery-docs.js check \
     --cases {iteration}/working/uat-test-cases.md \
     --prd {iteration}/working/surfaces/mobile/prd.md,{iteration}/working/surfaces/admin/prd.md \
     --scope {iteration}/working/uat-scope.md \
     --doc {iteration}/working/business-requirement-doc.md

   node {resources_root}/tools/build-delivery-docs.js emit \
     --cases {iteration}/working/uat-test-cases.md \
     --scope {iteration}/working/uat-scope.md \
     --doc {iteration}/working/business-requirement-doc.md \
     --out {iteration}/working \
     --update-fields
   ```

   - 完成条件：`check` 退出码 `0`（`1` = 覆盖率/成对/结构不达标，`2` = 路径或参数错误，均不得进入冻结）；`emit` 产出的 `.xlsx` 只含 14 个对外列，`.docx` 已截断内部附录、含封面页 + 修订记录页 + 目录页、图片全部内联、待确认段落已转红字；首页版式与示例一致（行标 + 标题 36pt + 副标题 24pt + 三行无框信息表 16pt，纵向坐标按示例实测值钉死，见 `shared/methods/delivery-docs/README.md` §4.4），正文首行缩进 2 字符、行距 1.5 倍、列表按层级递进。
   - `--update-fields`：调用本机 Word COM 更新目录域与页码后回存。**Word 目录域不会自己算**，不加此参数交付件只有一行「右键更新域」的占位；本机无 Word 时脚本会给出提示并保留占位，需人工在 Word/WPS 中更新一次域再交付。
   - 目录层级固定 `TOC \o "1-3"`（只收一至三级标题），所以 4.5 分项的三节用四级标题不会把目录撑成电话簿。
   - 覆盖依据三选一：`--scope` 声明优先；其次 PRD 行内 `P0`/`P1` 标注；两者皆无则报错。仅当 PRD 未提供时才跳过覆盖率校验（并给出提示）。

7. 记录并交回：更新 `state.md`、`change-log.md`，并在 `consistency-check.md` 的「交付文档一致性」一节登记四向核对结论（PRD ↔ 原型 ↔ 需求说明书 ↔ 测试案例）。
   - 完成条件：三者编号（4.4 ↔ 4.5 ↔ 测试案例 D 列）一致；未确认项集中在内部附录 B 且不进入对外版本。

## 交付边界

- 测试案例只做**验收级**：不写接口、表结构、SQL、性能指标、单元测试方案——那是 Hotline 的开发测试职责。
- 需求说明书不写**设计稿属性**（配色、字号、圆角、阴影、动效、图标样式），那是原型与设计交付物的职责；也不写**本身就不上屏**的隐藏字段、内部状态、接口、表结构与埋点。
- 不靠全角空格、空行、手工换行模拟版式：首行缩进、行距、列表层级、首页字号都由 `emit` 落地，md 只管结构。
- 原型图必须是**真实渲染截图**：不用设计稿替代、不用手写 HTML 拼凑、不裁剪掉与需求相关的界面元素。
- 不编造并发量、交易时效、RTO/RPO、信息安全结论、量化收益；无依据一律写【待确认】并列入内部附录 B，同时该段在交付件中显示为红字。
- 不把【待确认】当填空占位符：每处都要写清「待谁确认、确认什么」，确认后立即删除标记。
- 不在冻结后修改已冻结的 xlsx/docx；修订先进 `working/`，以新版本重新冻结。
- 两份文档随 `releases/{version}/` 同版本冻结，并列入 `delivery/{version}/hotline-review-package.md` 的文件表；平铺布局项目用 `freeze-flat.js --extra-docs` 纳入快照与交付包。
