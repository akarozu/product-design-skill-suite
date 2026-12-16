# 开发期标注交付 SOP（尺寸标注版 + 页面切图）

更新时间：2026-12-16

## 1. 触发条件

原型可跑通后，阶段 3 收尾与阶段 4 冻结入口都必须显式判定本迭代是否需要向前端交「照着做就不会错」的尺寸标注版与切图：

- **判定为需要**（满足任一）：本迭代产出可运行 HTML 原型且要交前端照着开发或取素材；用户明确要求标注版、切图或前端交接物。此时在 `working/` 下产出下列产物并跑 `check-dev-annotation.js` 到退出码 0。
- **判定为不需要**：须在 `freeze-record.md` 写明原因并取得用户确认（如"纯规则调整、无界面变化"）；"`working/` 下没有这些文件"不构成不需要的理由。

适用于已有 HTML 原型（`index.html` + `app.js` + `mobile.css` + `data.js`）的迭代，不适用于只有设计稿、没有可运行原型的场景。若本迭代无任何可运行 HTML 原型，直接记录"不适用 + 原因（无 HTML 原型）"。

**不触发**：基线原型（`product-prototypes/baseline/`）不出标注版，也不出切图——标注是迭代交付物，不是基线资产。

## 2. 产物清单

| 产物 | 路径 | 作用 |
|---|---|---|
| 评审原型 | `working/mobile/index.html` | 只有页面本体；桌面预览宽度露出一行「开发核对版 · 尺寸标注 →」文字链 |
| 尺寸标注版 | `working/mobile/index-dev.html` | 开发核对入口：工具条切场景/浮层 + 悬停读数 + 全显尺寸 + 规格表 + 规格自检 |
| 标注实现 | `working/mobile/dev-annotate.css` / `dev-annotate.js` | 仅开发期加载，上线整体剔除 |
| 视觉规格 | `working/design/DESIGN-SPEC.md` | 颜色 / 圆角 / 阴影 / 层级 / 字体层级 / 逐组件规格 / 自检清单 |
| 切图清单 | `working/design/SLICES.md` | 每个文件的尺寸体积、档位规则、接入方式、已知上限 |
| 切图对照页 | `working/design/slices.html` | 浏览器直接打开，可视核对三档位图与渲染尺寸 |
| 切图资源 | `working/design/assets/` | `name.png` / `@2x` / `@3x` 三档透明 PNG |

`index-dev.html` **不得**把标注能力合并进 `index.html`。理由：`index.html` 是评审对象，`index-dev.html` 是工程交接物，两者受众不同；且标注内容（场景表、规格表、探针）是本迭代硬编码，寿命短于原型，混在一起会让评审原型背上调试代码与过期数字。

## 3. 实现约束

| 约束 | 要求 |
|---|---|
| 同源 | `index-dev.html` 必须加载与 `index.html` **同一份** `app.js` / `data.js` / `mobile.css`；不得复制页面实现，不得另写 mock |
| 数值口径 | 从 `getComputedStyle` + `getBoundingClientRect` 读最终渲染值；若预览壳带 `scale()`，按 `.screen` 折算回 CSS 像素 |
| 视口 | 390 × 844；标注版强制 `transform: none`，避免预览壳缩放污染读数 |
| 浮层可量测 | 会 3 秒自动消失的浮层（Toast），在标注版按同一份数据常驻一份，复用原型自身样式类；真实行为不变，并在 README 写明 |
| 不造数据 | 场景切换只调用原型自身的 state/seed 接口，不新增演示数据分支 |
| 入口隔离 | `index.html` 的标注入口用 `@media (max-width: 560px)` 隐藏，保证 390 宽截图与真机不出现工具痕迹；生产落地连 `<style>` 一并删除 |

## 4. 规格自检（本 SOP 的硬骨架）

规格表（`G`）与标签（`I` 面板）里的数字是**声明值**；样式一改，它会静默撒谎。因此必须建立自检：

1. 规格表里出现的每一个可量化数值，在 `dev-annotate.js` 的 `PROBES` 里立成一条探针：`sel` + 期望（`box` / `w` / `h` / `minH` / `css`）。
2. 探针与规格表**双向同步**：改样式 → 自检标红 → 要么改样式回声明值，要么当场改声明值并说明原因。禁止跳过。
3. 判定规则：
   - 元素不存在或未渲染（`0×0`）→ 记为「未覆盖」，**不算通过**；
   - px 类允许 ±1px（亚像素与取整抖动），百分比/枚举类（`flex-wrap`、`font-weight`）做归一化严格比等；
   - 不符项必须给出**实测值**与**出现位置**（哪个场景/浮层），只报"不符"没有行动价值。
4. 工具条状态三态：绿＝全探针覆盖且全一致；黄＝当前页一致但其他页控件未覆盖（提示按 `C` 跑全场景）；红＝有不符。
5. 全场景扫描必须覆盖**所有页面状态 + 所有浮层**，且每个浮层要在其宿主页面打开（协议行只在授权页、切卡在绑卡页、Toast 在各页宿主节点）。扫描结束回到原场景，不把开发留在中途。

## 5. 交付包角色

Hotline 交付包必须同时包含标注版原型与切图，角色映射如下（`package-manifest.json` 的 `files[].role`）：

| role | 典型路径 | 说明 |
|---|---|---|
| `review_entrypoint` | `hotline-review-package.md` | 唯一评审入口 |
| `prd` | `prd/mobile-prd.md` | 交付版 PRD |
| `prototype_entry` | `prototype/mobile/index.html` | 评审原型 |
| `prototype_annotated` | `prototype/mobile/index-dev.html` | 尺寸标注版 |
| `prototype_annotated_asset` | `prototype/mobile/dev-annotate.js` / `.css` | 标注实现，标注版必需 |
| `prototype_asset` | `app.js` / `data.js` / `mobile.css` | 原型本体 |
| `design_spec` / `design_readme` / `design_slices` / `design_slices_page` | `design/DESIGN-SPEC.md` 等 | 视觉规格与切图清单 |
| `design_slice_asset` | `design/assets/*.png` | 切图资源，按 `@1x/@2x/@3x` 成套 |

生成与校验用 `{resources_root}/tools/finalize-delivery.js`（见 §7），不手写 manifest。

## 6. 完成门禁

| 检查项 | 通过标准 |
|---|---|
| 自检 | `node {resources_root}/tools/check-dev-annotation.js <index-dev.html>` 退出码 0（全探针覆盖且全一致）；红线项 0 |
| 同源 | `index-dev.html` 与 `index.html` 引用同一份 `app.js` / `data.js` / `mobile.css`（含版本号一致） |
| 引用完整 | 两个入口引用的 css/js 在包内真实存在（含 `@2x/@3x` 切图齐全） |
| 截图洁净 | 390 视口下 `index.html` 无工具条、无标注文字链 |
| 生产剔除 | README 与交付入口均写明上线剔除 `index-dev.html` / `dev-annotate.css` / `dev-annotate.js` |
| 一致 | 切图渲染尺寸与 `DESIGN-SPEC.md`、标注版读数三者一致；冲突时以原型为准并回写 `design/` |

## 7. 模板与工具

| 位置 | 内容 |
|---|---|
| `{resources_root}/templates/dev-annotation/README.md` | 实例化步骤与必须替换的项目特定区域清单 |
| `{resources_root}/templates/dev-annotation/index-dev.template.html` | 标注版壳（工具条 + 浮层 + 规格表骨架） |
| `{resources_root}/templates/dev-annotation/dev-annotate.reference.js` | 参考实现（读数 / 全显尺寸 / 规格表 / 自检 / 全场景扫描） |
| `{resources_root}/templates/dev-annotation/dev-annotate.reference.css` | 标注样式 |
| `{resources_root}/tools/finalize-delivery.js` | 角色映射 + 引用完整性校验 + 生成 `package-manifest.json` |
| `{resources_root}/tools/check-dev-annotation.js` | 无头跑全场景自检，退出码可作冻结门禁（人工按 `C` 只覆盖当前页） |
| `{resources_root}/tools/shoot-prototype.js` | 交付截图；标注版截图用 `--only` 隔离，不混入正文配图 |

## 8. 禁止项

- 不把标注能力合并进 `index.html`（不用 `?dev=1` 之类的开关"图省事"）。
- 不在标注版里二次实现页面或另造 mock 数据。
- 不手写未实测的数值进规格表；不生成本地未跑通自检的标注版。
- 不把 dev 文件复制进 `baseline/`，不把 `slices.html` 列为生产资源。
- 不在 `index.html` 放工具条、浮层、规格表等任何调试节点。
- 不为"看起来完整"给没有切图需求的页面硬造指标。
