# 工具脚本目录

更新时间：2026-12-16

## 1. 定位

`tools/` 用于存放产品设计流程相关的轻量自动化脚本。

脚本只做检查、生成和辅助定位，不直接替代产品判断。涉及事实内容变更时，仍需回到对应工作协议和阶段门禁。

## 2. 已有工具

| 工具 | 作用 | 使用方式 |
|---|---|---|
| `lint-workspace.js` | **工作区校验唯一入口**：依次调用事实层 lint、规范层 lint 与原型边界校验，透传输出并汇总结论与退出码（0 通过 / 1 存在 error / 2 路径或参数有误）；冻结前必跑 | `node {resources_root}/tools/lint-workspace.js {项目工作区路径}`（排障时可加 `--only fact\|ui\|prototype`） |
| `lint-product-fact-source.js` | 检查产品事实源 Markdown 链接、事实卡元信息、主体事实混层风险（通常由 `lint-workspace.js` 调度，不单独记命令） | `node {resources_root}/tools/lint-product-fact-source.js {项目工作区路径}` |
| `lint-ui-system.js` | 检查项目 `ui-system/`（规范层）：规则 ID 前缀与文件对应、全局唯一、状态取值合法、依据列非空、README 与 `change-log.md` 计数与文件实际一致 | `node {resources_root}/tools/lint-ui-system.js {项目工作区路径}` |
| `validate-skill-suite.js` | 检查 Skill 清单、版本、入口元数据、资源定位判据、UI 规范层契约与构建包完整性 | `node {resources_root}/tools/validate-skill-suite.js` |
| `check-prd-prototype-ids.js` | 检查 PRD 中页面、字段、操作、状态、步骤 ID 是否在原型中出现 | `node {resources_root}/tools/check-prd-prototype-ids.js {PRD路径} {原型目录}` |
| `build-delivery-docs.js` | 校验并生成公司模板交付文档：`check` 检查 14 列契约、必填、正反成对、P0/P1 AC 覆盖率、需求说明书章节与内部 ID 泄漏、原型图路径存在性、`4.6/4.7` 与公司原文一致性；`emit` 生成真实 `.xlsx`（剔除内部列）与 `.docx`（封面页 + 修订记录页 + 目录页 + 图片内联 + 截断内部附录）。零第三方依赖 | `node {resources_root}/tools/build-delivery-docs.js check --cases <uat-test-cases.md> --prd <p1,p2> --scope <uat-scope.md> --doc <business-requirement-doc.md>`；`... emit --cases <md> --doc <md> --out <目录> [--scope x] [--systems 系统列表.csv] [--logo 标志.png] [--update-fields]` |
| `shoot-prototype.js` | 原型页批量截图：启动本机 Chrome/Edge 无头实例，经 CDP 驱动真实原型逐镜头截 PNG，供需求说明书 4.5 引用。支持多端多视口、`readyJs` 就绪等待、`reset` 回初始态、PDF 页 fragment、`deviceScaleFactor` 高清输出；`--only` 按镜头名过滤、`--list` 列出镜头名 | `node {resources_root}/tools/shoot-prototype.js <figures-plan.json> [--only <规则,规则>] [--list]`（plan 契约见脚本头部注释） |
| `verify-freeze.js` | 检查冻结记录、评审唯一入口、`package-manifest.json` 与快照清单的基础完整性 | `node {resources_root}/tools/verify-freeze.js {freeze-record路径} {delivery目录} {需求快照目录} [{原型快照目录}]` |
| `finalize-delivery.js` | **交付包收口**：按规则给包内文件映射角色（`prototype_annotated` / `design_slice_asset` / `prd` …），校验标注版三件套齐套、`index-dev.html`/`slices.html` 引用的本地资源真实存在、切图 `@1x/@2x` 成套，并生成 `package-manifest.json`。`--check` 只体检不写盘；**默认要求包内带 `design/` 四件套**，仅当 `freeze-record.md` 已判定不需要前端交接物时显式加 `--no-design` 豁免 | `node {resources_root}/tools/finalize-delivery.js <delivery目录> [--check] [--no-design] [--version vX.Y]`（`--require-design` 保留为兼容别名，与 `--no-design` 互斥） |
| `check-dev-annotation.js` | **标注版规格自检（无头）**：打开 `index-dev.html`，调 `window.__DEV__.scan()` 逐条比对规格表声明值与 DOM 实测值。退出码 0 = 全探针覆盖且全一致 / 1 = 有不符或探针未覆盖 / 2 = 环境或页面错误。用于把"自检"从人工按键变成冻结前可判定的门禁 | `node {resources_root}/tools/check-dev-annotation.js <index-dev.html> [--quiet] [--port 9455]` |
| `capture-enablement-shots.js` | **培训 Deck 取图 + 取控件盒子**：按 plan.json 无头打开原型（应指向冻结快照）、执行动作脚本、截 PNG，并输出控件的 CSS px 盒子（`<name>.boxes.json`）供 `spec.json` 直接抄用。路径一律相对 plan 所在目录 | `node {resources_root}/tools/capture-enablement-shots.js <plan.json> [--only <name,...>] [--list]` |
| `build-enablement-deck.js` | **培训 Deck 构建**：把 `spec.json` 的编号标注（`{{ANNO}}`/`{{LEG}}`）与 base64 图片（`{{IMG}}`）注入模板为单文件 HTML；校验 spec 字段、图片存在与占位符残留，任一不满足退出码 1 | `node {resources_root}/tools/build-enablement-deck.js --spec <spec.json> --tpl <tpl.html> --out <deck.html> [--shot-dir <目录>] [--quiet]` |
| `check-enablement-deck.js` | **培训 Deck 无头自检**：页数/页码连续、逐页无溢出、格子无裁切、块不越界、初始态与 `__DECK` 探针、编号标注有数字且落在所属图片框内、禁项（`{{`、`--forbidden` 词，以及默认正则拦截的设计/技术细节词 `数字+px`/`缓存`/`实时获取`/`接口`/`字段`/`渲染`/`组件`/`埋点`/`占位`/`快照`/`本稿`/`并入全量`，可用 `--forbidden-re` 覆盖）。退出码 0 通过 / 1 不符 / 2 环境错误；用于阶段 4 增量短 deck 与阶段 6 全量指引的交付门禁 | `node {resources_root}/tools/check-enablement-deck.js <deck.html> [--port 9460] [--total N] [--text-limit 950] [--appendix-from N] [--forbidden "词1,词2"] [--forbidden-re "re1,re2"] [--quiet]` |
| `create-freeze-snapshot.js` | 从 `working/` 创建不可覆盖的需求与原型快照，并生成 SHA-256 清单 | `node {resources_root}/tools/create-freeze-snapshot.js {iteration目录} {prototype迭代目录} {version}` |
| `freeze-flat.js` | 平铺布局版本冻结 + 交付包生成（需求 md 直放迭代根、原型 mobile/admin 直放原型迭代根时用；一条命令完成快照 → 交付包 → 评审入口骨架 → 交付校验，支持子迭代合并与 xlsx/docx 交付文档） | `node {resources_root}/tools/freeze-flat.js --iteration <需求迭代目录> --prototype <原型迭代目录|-> --version vX.Y --delivery <delivery根> [--req-id x] [--req-name x] [--extra-prds 'a.md,b.md'] [--extra-proto <子迭代原型目录>] [--extra-docs 'uat-test-cases.xlsx,business-requirement-doc.docx'] [--write-freeze-record] [--dry-run|--apply]` |
| `check-prototype-boundary.js` | **原型边界门禁**：比对 `baseline/.baseline-lock.json` 指纹（新增/删除/改动即退出码 1）并校验未生效迭代的 PRD/原型 README 是否把「原型路径」误指 `baseline/`；`--init` 在迭代开工前建指纹（已有指纹拒绝覆盖），`--refresh` 仅用于阶段 6 生效回写后刷新。无指纹时仅做路径声明检查并输出 INFO（兼容存量工作区）；通常由 `lint-workspace.js` 调度 | `node {resources_root}/tools/check-prototype-boundary.js <工作区路径> [--init\|--refresh] [--quiet]` |
| `patch-template.js` | 通用补丁脚本模板（防 Edit 竞态）：统一锚点替换/追加、`node --check` 前置、锚点计数校验、干跑打印原文核对、apply 后 grep 复核、换行适配 | `node {resources_root}/tools/patch-template.js [--root <目录>] [--apply]`（改文件顶部 `CONFIG` 的 `files`/`patches` 即可，无需改逻辑；`patches[].mode` 支持 `replace`（默认）与 `append`——`append` 保留锚点并在其后追加内容，适用于给事实源表格/清单尾部加行） |
| `sync-spec-text.js` | **跨文件机械同步**：一条替换规则广播到一个文件集（改名、部门、规则口径批量落地）。规则外置为 JSON、支持 literal/regex、`expectBefore` 断言影响面、`skip` 声明"刻意保留的历史原文"并断言其数量；干跑只报影响面不写盘，`--verify` 把"改干净了"变成可判定门禁（幂等，可反复跑） | `node {resources_root}/tools/sync-spec-text.js <rules.json> [--apply\|--verify] [--root <目录>] [--only R1,R3]`（规则契约见脚本头部注释） |

运行前按 `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md` 定位 `{resources_root}`：向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录得 `{suite_root}`，其下**实际存在的** `shared/` 即 `{resources_root}`（扁平安装形态如 WorkBuddy 的 `skills/<package>/shared`；带 `skills/` 层的构建包为 `{suite_root}/skills/shared`）。

`verify-freeze.js` 需要传入需求快照目录，原型快照存在时也必须传入；它会检查两个目录的 `snapshot-manifest.json`。

`finalize-delivery.js` 是交付包 `package-manifest.json` 的**唯一生成入口**，不要手写或手改角色。它把"标注版 vs 切图"的关系直接变成校验：有 `index-dev.html` 就必须有 `dev-annotate.js` / `dev-annotate.css`；有 `design/assets/` 就必须 `@1x`＋`@2x` 成套；`index-dev.html` 里 `src`/`href` 指向的本地文件必须在包内真实存在。三类问题一律以退出码 1 失败——交付给前端的残页比不交付更糟。**`design/` 切图四件套默认必查**：缺 `design/` 直接失败并提示"已判定不需要则加 `--no-design`"；`--no-design` 只用于 `freeze-record.md` 已记录"不需要前端交接物"的迭代，且包内实际带 `design/` 时再加 `--no-design` 会报矛盾错误。对已冻结的包只跑 `--check`，不要重写清单；存量旧包若确无切图需求，体检时显式加 `--no-design`。

`check-dev-annotation.js` 依赖标注版暴露的 `window.__DEV__.scan()`（`dev-annotate.js` 内置）。它跑的是**全部场景 + 全部浮层**，比人工按 `C` 可靠：人工只会看当前页，探针未覆盖时容易被"全部一致"骗过去。冻结前把它当必跑项，退出码非 0 不得冻结。

`capture-enablement-shots.js` / `build-enablement-deck.js` / `check-enablement-deck.js` 是培训 Deck 的三段管线（取图取盒 → 构建内联 → 无头自检），契约见 `enablement-delivery/references/annotation-spec.md`，流程见 `methods/enablement-delivery/README.md`。三个脚本零第三方依赖，跨 Windows/macOS；`build` 不做 256 色量化（输出体积约为量化版的 2 倍），`check` 要求 deck 暴露 `window.__DECK = { total, cur, go }` 且每页有 `.slide` / `.pageno`（`NN / TT`）与内容容器（`.slide-pad` / `.cover` / `.chapter` / `.quote`）。`check` 的「标注落盒」断言只在 deck 含 `.anno` 时生效，无标注的内容型 deck 输出 `INFO`。`--forbidden-re` 默认拦面向一线稿件的设计/技术细节表述（`数字+px`、`缓存`、`实时获取`、`接口`、`字段`、`渲染`、`组件`、`埋点`、`占位`、`快照`、`本稿`、`并入全量`），传空串 `--forbidden-re ""` 可关闭，习惯性保留某词时须在 `enablement-record.md` 写明原因。

`freeze-flat.js` 的实际执行顺序是 S1 快照 → S3 交付包 → S4 评审入口 → S2 交付校验（编号沿用历史命名）。省略 `--delivery` 时 S3/S4/S2 都不执行，本次只生成快照，结束行会逐项列出各阶段状态；S2 缺少 `freeze-record.md` 时状态为 `PENDING`（**不等于通过**），可加 `--write-freeze-record` 由脚本写出含实测哈希的骨架，或加 `--require-verify` 把 PENDING 直接判为失败。若交付文件仍残留可识别的内部附录标题（含带章节号写法），脚本以退出码 1 失败，不静默交付。

`lint-product-fact-source.js` 不读取套件目录中的业务数据。必须显式传入项目工作区路径；脚本检查该目录下的 `product-fact-source/`，包括领域模型的必要区块和关系/约束/不变量 ID 重复，以及 `ui-patterns/` 模式卡（`UIP-*`）的混层风险与确认依据。如只需指定事实源目录，可使用 `--fact-root {产品事实源路径}`。

`lint-ui-system.js` 同样不读取套件数据，必须显式传入项目工作区路径；如只需指定规范目录，可使用 `--ui-root {ui-system 路径}`。`ui-system/` 不存在、或已建立但尚未登记任何规则时，输出提示并以 0 退出——「尚无规范」是合法状态，不作为失败；只有在登记了规则后出现 ID 重复/前缀不符/状态非法/计数漂移才报错。

`lint-workspace.js` 不重复实现任何校验逻辑，只按顺序调用同目录的三个校验脚本——分层脚本的判据仍是唯一真相源。它把「未找到 `product-fact-source/`」视为路径错误并以 2 退出（fail-closed：正式工作区必有事实源），而「`ui-system/` 尚未建立」按合法状态放行：两类"缺失"语义不同，不要混同。

`check-prototype-boundary.js` 把「未确认生效的迭代原型不得回写 `baseline/`」变成可判定门禁：新工作区由 `init-product-design-workspace.js` 自动生成 `.baseline-lock.json`，存量工作区在阶段 2 开工前运行 `--init` 补建。阶段 2/3 与冻结前由 `lint-workspace.js` 自动比对指纹和路径声明；基线漂移或路径误指一律退出码 1，**「已备份 + 回归通过」不构成豁免**。只有阶段 6 取得生效确认并回写基线后才允许 `--refresh`。

`patch-template.js` 的补丁目标一律相对 `{root}`（默认当前工作目录）解析；不要依赖脚本自身目录，因为它位于 `{resources_root}/tools/`，上一级是 `shared/` 而非套件根或项目根。

`sync-spec-text.js` 与 `patch-template.js` 的分工要分清，别混用：**改动结构或逻辑（加字段、改段落、补表格行）走 `patch-template.js`**，它按锚点逐条精确落，能防 Edit 竞态；**同一句文案要在多份文件里统一换掉（需求改名、部门更名、规则口径变更）走 `sync-spec-text.js`**，它按规则广播，一条规则覆盖一个文件集，不必逐份手写补丁。

使用 `sync-spec-text.js` 的三条硬要求：
1. **先干跑再写入**。干跑会列出每个文件命中几处，这一步是人工确认"波及面是否符合预期"的唯一机会；`expectBefore` 把预期写进规则，文件集或文案变了会直接拦下。
2. **历史记录必须声明为 `skip`**。变更记录、修订记录、状态说明里常有「由旧规则改为新规则」这类原句，广播替换会把它们改成「由新规则改为新规则」的废句。`skip` 不只是"别动这个文件"，它同时断言残留数量：声明 1 实际 2 说明还有漏改，声明 1 实际 0 说明声明已过期，两者都判失败。
3. **改完用 `--verify` 收口**。它只读、幂等，可反复跑，也可以直接当冻结前的门禁；`--apply` 成功后会自动跑一遍等价校验，所以「写完即通过」有据可查。

`shoot-prototype.js` 依赖本机已安装 Chrome 或 Edge（自动探测常见路径，也可在 plan 的 `browser` 字段指定绝对路径）。镜头的 `reset: true` 会重载页面，脚本必须重新等待 `readyJs` 为真再执行 `js`，否则会拍到脚本尚未初始化的空页面。截图是真实渲染结果，不做美化与裁剪。

**增量改动只跑受影响镜头**：plan 镜头积累到几十张后，每次小改都全量重跑很浪费。先 `node shoot-prototype.js <plan> --list` 查看镜头名，再用 `--only <规则>` 只跑改动相关镜头——规则逗号分隔，支持三种写法：①纯数字/数字+字母（如 `44`、`14b`）按镜头名首段精确命中；②子串（如 `txn`、`bank`、`weekly`）按名字包含命中；③glob 通配符（如 `6?-bank-*`、`*-toast`）。命中规则取并集，未命中镜头不截图且不覆盖其旧图。不带 `--only` 时仍全量跑，行为与旧版完全一致。场景示例：v14 只改首登勾选/绑卡倒计时/银行卡列表/周周优惠四态/卡面滑动+交易明细，`--only "60,61,62,63,64,65,66,67,68,69,70,71,72,73,fa,bank,weekly,txn"` 即可，无需重跑其余 60+ 张。

`build-delivery-docs.js` 的 `--update-fields` 走本机 Word COM 更新目录域与页码后回存；无 Word 环境会提示并保留 TOC 占位，需人工在 Word/WPS 中更新目录一次再交付。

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
| 规范层与原型同源校验 | 比对 `ui-system/` 登记的 tokens 与原型实际样式取值是否漂移 |
