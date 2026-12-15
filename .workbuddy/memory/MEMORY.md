# 套件项目记忆（product-design-skill-suite）

## 版本

- 当前 `0.18`（2026-12-14，新增 `shared/tools/sync-spec-text.js`）。`SUITE-MANIFEST.yaml` / `shared/workflow/workflow.manifest.yaml` 两处 `version` 必须一致，否则 `validate-skill-suite.js` 报「版本不一致」（`skills.manifest.yaml` 里的是**各 skill 自己的版本**，不是套件版本，别一起改；`product-design-orchestrator` 与 `product-requirement-analysis` 已各升 `0.14`）。
- 源在 `D:/WorkBudyy/product-design-skill-suite`，安装副本在 `C:/Users/xmb-user/.workbuddy/skills/product-design-suite`（无同步脚本，改完需手工镜像；两份除 `.workbuddy/memory/` 外应完全一致）。

## 硬约定

- **交付包 `package-manifest.json` 由 `shared/tools/finalize-delivery.js` 生成**，不手写角色。它对"标注版 vs 切图"做硬校验：有 `index-dev.html` 必须有 `dev-annotate.js`/`.css`；`design/assets/` 必须 `@1x`+`@2x` 成套；两个入口 html 引用的本地 css/js 必须在包内存在。已冻结的包只跑 `--check`，不重写清单。
- **尺寸标注版不并入 `index.html`**：`index.html` 是评审对象，`index-dev.html` 是工程交接物。`index.html` 只允许一行在 `@media (max-width:560px)` 下隐藏的文字链，禁止工具条/浮层/调试节点。规则见 `shared/methods/prototype-design/dev-annotation-delivery.md`。
- **规格表必须可自证**：`index-dev.html` 抽屉里每条声明值都要在 `dev-annotate.js` 的 `PROBES` 里立成探针，按 `C` 全场景自检收敛到「0 不符 · 全探针覆盖」才算交付完成。零尺寸元素判「未覆盖」，不得当通过。
- 基线原型（`product-prototypes/baseline/`）不出标注版、不出切图。
- `freeze-flat.js` 的 `copySurface` 是递归的（2026-11-26 起），切图子目录会随 surface 复制进快照与交付包。
- **跨文件改名/口径变更一律走 `shared/tools/sync-spec-text.js`，不逐份 Edit**（2026-12-14 起）：规则外置 JSON（`include` 文件集 + `rules[].find/replace` + `expectBefore` + `skip`），先干跑看影响面 → `--apply` → `--verify` 收口（幂等，退出码即门禁）。硬规矩：变更记录/修订记录里的「由旧规则改为新规则」原句必须写成 `skip`（带 `count`），否则会被改成「由新改为新」的废句；`skip` 的 count 同时是漏改探针（实际>声明=漏改，实际<声明=声明过期）。**改结构/加字段仍走 `patch-template.js`**，两者分工见 `shared/tools/README.md`。
- **需求说明书版式由 `build-delivery-docs.js emit` 统一落地，写作侧不手写样式**（2026-12-08 起）：首页＝行标 + `【需求名】` 微软雅黑 36pt + `业务需求说明书` 宋体 24pt + 三行无框信息表 16pt（左列右对齐、右列左对齐、两列等宽）；正文＝首行缩进 2 字符（`firstLineChars=200`）+ 行距 1.5（`line=360`）+ 段后 6pt；列表按 md 缩进深度每级 420 twips 递进（原来全平铺 420，嵌套会糊成一块）；单元格与段落里的 `<br>` 渲染成 `<w:br/>`（原来被替换成空格）。
- **封面纵向坐标钉在 `COVER` 常量里，靠实测不靠手感**（2026-12-08 起）：行标顶 87.6pt / 标题首行 235.1pt / 副标题 349.1pt / 信息表首行 515.3pt（示例件 PDF 墨迹实测），间距全部用固定行高（`lineRule=exact`）的占位段落地，不能用空行堆。A4 比示例 Letter 高 49.9pt，`COVER.shiftPt=22` 做重心补偿（置 0 即与页顶严格同距）。校准手法：两份各导 PDF → `workbuddy-pdf <pdf> out.json -f structure` 比对墨迹坐标 → 按差值改常量，实测可收敛到 0.0pt 偏差。
- **行标已内置**：`shared/assets/brand/logo-xiamen-bank.png`（从示例件 `word/media/image1.png` 取出，456×140 RGB），宽固定 12.01cm、高度按图自身比例（超 120pt 限高回缩），`--logo` 可覆盖，缺失时整块跳过不生成破图。
- **本机 PDF 渲染器对 Word 导出的行标 JPEG 会解出绿色斑块**（`workbuddy-pdf` 的 mupdf 解码问题，示例件同流水线渲染一模一样），Word 里是白底正常，别误判成文档缺陷；要给评审截图时用 Word 直接截，或按贴图框（中心对齐、顶边 = 伪影顶边、尺寸 4324350×1327683 EMU）把行标区重绘后再出图。
- **需求说明书内容口径**：只写用户看到的内容与系统可见响应；不写配色/字号/圆角/动效等设计稿属性，不写不上屏的隐藏字段、内部状态、接口、表结构、埋点。`check` 对设计词与实现词给提示（4.6/4.7 公司原文豁免），并对「单段超 160 字」「一段塞 3 个以上编号」提示拆段。
- **分析方法库改为「强制显式判定」（2026-12-14 起）**：阶段 2 必须判定是否启用 `shared/methods/product-method-library/` 的分析透镜，无论用否都在 `analysis.md` §14 记录结论与理由（≤2 个方法卡，结论须可追溯到事实或 `DEC-*`，否则标 `[假设]`）。门禁 `stage-gate-check.md` §4 已列为**硬门禁**；`product-design-orchestrator` 路由表新增「角色/优先级/根因/竞争难收敛」入口、第 55 行加触发约束；`product-requirement-analysis` SKILL 第 1 步读方法库、第 4 步做判定；`stage-2-analysis.md` 按需改「必读」、执行动作第 7 步加落 §14；`methods/README.md` 两条同步；方法库 README 加「不写即视为阶段 2 未完成」。**存量迭代（2026-12-14 前）豁免，不回溯补 §14、不回溯卡门禁。** 阈值仍为硬性 ≤2（本次不动）。
