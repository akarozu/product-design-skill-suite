# 标注交付模板：尺寸标注版原型 + 页面切图

本目录是 `shared/methods/prototype-design/dev-annotation-delivery.md`（开发期标注交付 SOP）的配套模板。

> 三个文件取自「2026-11 快捷支付绑卡」迭代的**实装**，能直接跑通并带自检。它们是**参考实现**，不是即插即用脚手架——复制过去必须改掉项目特定的四处，其余引擎部分可原样保留。

| 文件 | 目标 | 说明 |
|---|---|---|
| `index-dev.template.html` | `working/mobile/index-dev.html` | 工具条 + 浮层下拉 + 规格表抽屉骨架；页面本体仍由 `app.js` 渲染 |
| `dev-annotate.reference.js` | `working/mobile/dev-annotate.js` | 读数 / 全显尺寸 / 规格表 / 规格自检 / 全场景扫描 |
| `dev-annotate.reference.css` | `working/mobile/dev-annotate.css` | 标注层样式，与产品样式完全隔离 |

## 1. 实例化步骤

1. 复制三件到 `working/mobile/`，按目标文件名改名（`dev-annotate.reference.js` → `dev-annotate.js`）。
2. 在 `index-dev.html` 里把 `mobile.css` / `data.js` / `app.js` 的引用**改成与 `index.html` 完全一致的版本号**——两页必须同源，缓存号也必须同一条。
3. 改 `SCENES`：本迭代要核对的页面与关键状态。每条场景通过原型自身的 `A.setState` / 项目 seed 接口进入，不另造数据。
4. 改 `SPECS`：选择器 → 中文规格标签（悬停面板顶部显示的那行字）。
5. 改 `PROBES`：把规格表里的每条声明值立成探针。**规格表有几项，探针就要有几组**，否则自检会给出"全部一致"的假安全感。
6. 改 `DIM_TAGGED` / `DIM_BOX_ONLY`：`A` 键全显尺寸时要画框、要出标签的元素。
7. 改 `index-dev.html` 里规格抽屉的正文（画布 / 字号 / 颜色 / 圆角 / 组件速查 / 易错点）——正文数字必须与 `PROBES` 一致。
8. 跑自检：按 `C` 收敛到「0 不符 · 全探针覆盖」，再跑无头门禁 `node {resources_root}/tools/check-dev-annotation.js working/mobile/index-dev.html`，退出码必须为 0。没收敛不要交付。
9. 产出 `working/design/`（`DESIGN-SPEC.md` / `SLICES.md` / `slices.html` / `assets/`），数值口径与标注版一致。
10. 交付包生成后跑 `node {resources_root}/tools/finalize-delivery.js <delivery目录>` 做角色映射与引用完整性校验。

## 2. 必须保留的引擎行为

| 行为 | 为什么不能删 |
|---|---|
| `shellScale()` 折算 | 预览壳有 `scale()` 时不折算，量到的是缩放后的假值 |
| 零尺寸判「未覆盖」 | 否则关闭着的弹层会把 `0×0` 当通过，自检沦为安慰剂 |
| ±1px 容差 + 归一化比等 | 亚像素与 `0` / `0px` 差异会制造大量假报警 |
| 全场景扫描覆盖浮层宿主页 | 协议行只在授权页、切卡在绑卡页，用错页面就量不到 |
| 扫描结束回原场景 | 否则开发被留在中途场景，误以为是页面 bug |
| `window.__DEV__` 接口 | 供无头浏览器与交付校验读取，勿删 |
## 3. 自检与规格表的对应关系

```
规格表（index-dev.html 抽屉）
   └── 每条可量化数值 ──► PROBES（dev-annotate.js）
                              └── 运行时比对 DOM ──► 工具条徽标（绿/黄/红）+ 抽屉「自检」区
```

三者必须同步。改样式不回写 → 红；改 `PROBES` 不改规格表 → 文档撒谎。两种都算未收口。
