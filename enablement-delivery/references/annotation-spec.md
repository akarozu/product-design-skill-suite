# 编号标注图与三段构建管线规则

更新时间：2026-12-16

本规则约束「原型截图 → 编号标注 → 单文件 HTML」的取图、标注与构建口径。配套工具三项，均在 `{resources_root}/tools/`：

| 工具 | 作用 | 输入 → 输出 |
|---|---|---|
| `capture-enablement-shots.js` | 无头浏览器按计划设状态、截 PNG、取控件盒子 | `plan.json` → `shot/<name>.png` + `shot/<name>.boxes.json` |
| `build-enablement-deck.js` | 把 `spec.json` 的标注与图片注入模板 | `spec.json` + `tpl.html` → 单文件 HTML |
| `check-enablement-deck.js` | 无头逐页自检 | HTML → 退出码（0 通过 / 1 不符 / 2 环境错误） |

## 1. 取图取盒（不许目测坐标）

`plan.json` 放在 deck 构建目录内，路径一律相对 plan 所在目录，不得写 `/Users/…`、`D:/…` 这类绝对路径：

```json
{
  "outDir": "shot",
  "background": "#EFEADD",
  "plan": [
    {
      "name": "m-apply",
      "target": "../../product-prototypes/iterations/{迭代}/releases/{version}/mobile/index.html",
      "width": 390,
      "height": 844,
      "readyJs": "!!window.__MOBILE_APP__",
      "actions": "A.goTab('TAB-001');A.push('PAGE-001');",
      "settleMs": 800,
      "boxes": [
        { "name": "fab", "sel": ".fab" },
        { "name": "btn-ok", "sel": "js:document.querySelectorAll('.btn')[1]" }
      ]
    }
  ]
}
```

- `boxes[].sel` 支持 CSS 选择器或以 `js:` 前缀返回元素；输出为**原型视口内 CSS px** 的 `{x,y,w,h}`，写到 `<name>.boxes.json`。
- 坐标口径：`x/y` 是控件相对视口左上角的 CSS px；取完直接把数值抄进 `spec.json` 的 `targets`，不手量、不估算。
- 桌面端原型按真实视口宽度设 `width/height`（如 1680×896）；不同端分条写，不要用缩放后的显示尺寸。
- `actions` 里可关掉调试条、自动弹层（如 `document.querySelector('.demo-bar')?.remove()`），避免遮主体。
- 遮罩底色用演示稿纸面色（默认 `#EFEADD`），防止圆角外露出原型灰底。

## 2. `spec.json` 契约

```json
{
  "m-apply": {
    "vw": 390,
    "vh": 844,
    "targets": [
      { "n": 1, "x": 24, "y": 132, "w": 342, "h": 48, "name": "活动名称", "desc": "按活动配置自动带出，不可修改" }
    ]
  }
}
```

- 顶层键＝图片 id，与 `shot/<id>.png`、模板占位符 `{{IMG:<id>}}` 一一对应。
- `vw/vh` 是取图时的原型视口尺寸；`x/y/w/h` 是控件在该视口里的 CSS px 盒子。
- `targets[].n` 从 1 连续递增，同一图片内不得重复；`name`（图例标题，控件名）与 `desc`（图例说明）必填写实。
- `desc` 只写**功能 / 操作 / 注意要点**，不写 px、不写实现机制、不写设计描述：反例「一页一码，码面 272px；二维码实时获取，不缓存」「检索命中后自动带出」「停用记录置灰保留」；正例「当前客户经理的企业微信二维码，长按识别即可添加」「输入工号后自动带出姓名与所属机构」「停用记录保留在列表中，可查看」。
- 构建时 `x/w` 按 `vw`、`y/h` 按 `vh` 换算成百分比——所以改模板版式、改图片显示尺寸都不会让标注点跑偏。

## 3. 模板占位符

| 占位符 | 展开为 |
|---|---|
| `{{IMG:<id>}}` | `data:image/png;base64,…` 内联图片 |
| `{{ANNO:<id>}}` | 若干 `<span class="anno" style="left:%;top:%;width:%;height:%"><i class="n">N</i></span>`，放在 `.shotwrap` 内、`<img>` 之后 |
| `{{LEG:<id>}}` | 若干 `<div class="li"><span class="lg-no">N</span><span class="lg-bd"><b class="lg-nm">名称</b><span class="lg-tx">说明</span></span></div>` |

- `.shotwrap` 必须 `position:relative` 且带确定的 `width/height`（示例骨架已内置 `.anno` / `.n` 样式）。
- 占位符一律写成 `{{KIND:key}}` 大写；构建脚本发现任何未替换 `{{…}}` 即失败退出（退出码 1）。
- **禁止再次引入期次角标**（「一期」「二期」「本次新增」角标等）：需求方的全量指引已明确去掉全篇期次标识；要说明"本次新增"只能在索引页或增量短 deck 的范围页里写，不在界面截图上挂角标。

## 4. 自检契约（`check-enablement-deck.js`）

模板与骨架必须保持下列结构，否则自检无法生效：

| 结构 | 约定 |
|---|---|
| 翻页探针 | `window.__DECK = { total, cur, go(i) }`，`go(i)` 切到第 i 页（0 基） |
| 页容器 | 每页一个 `<section class="slide">`；当前页带 `.is-on`，初始仅第 0 页可见 |
| 内容容器 | 每页有 `.slide-pad`，或章节/金句/封面页有 `.cover`、`.chapter`、`.quote` |
| 页码 | 每页含 `.pageno`，文本为 `NN / TT`（两位补零，与总页数一致，封面页也不得漏） |
| 标注 | `.anno` 位于含 `<img>` 的定位父容器内，且渲染框落在该图片框内（容差 2px）；`.anno .n` 文本为数字 |

脚本逐页检查并给退出码：

1. 页数 = `__DECK.total`；页码连续 `NN / TT`；无旧总页数残留；
2. 逐页无纵向/横向溢出（跳过 `position:absolute` 元素——页码按设计落在页边距带）；
3. 格子内部无文本裁切（`.val/.fs/.card/.pane/.cols2/.cols3/.flow/.valgrid/.cards/.dict/.ditem/.clause/.hero-rule/.tbl`，`.tbl` 容差 8px）；
4. 主要块不越出页面边界；
5. 初始仅封面 `is-on`；`__DECK` 探针可用且 `total` 一致；
6. 每个 `.anno` 有数字编号，且其框落在所属图片框内；标注父容器必须有 `<img>`；
7. 禁项：不得出现 `{{` 残留，以及 `--forbidden` 传入的项目禁词（默认附「避坑、踩坑、防呆」等负面词，可按项目覆盖）；另按默认正则拦设计 / 技术细节表述（`数字+px`、`缓存`、`实时获取`、`接口`、`字段`、`渲染`、`组件`、`埋点`、`占位`），可用 `--forbidden-re "re1,re2"` 覆盖（传空串可关闭）。

跑出 FAIL 先判断是内容真溢出还是断言口径不对：前者改内容或版式，后者用参数调整（`--text-limit`、`--appendix-from`、`--forbidden`），不要为了迁就断言删正文。
