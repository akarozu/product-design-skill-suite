# HTML 原型实现 SOP

更新时间：2026-08-12

## 1. 触发条件

阶段 3 生成、修订或冻结 HTML 可交互原型时使用本 SOP。

原型是可运行规格，不是最终前端代码，也不是静态视觉稿。

## 2. 存放位置

```text
product-prototypes/
  baseline/
    admin/
    mobile/
    prototype-map.md
  iterations/{iteration-id}/
    README.md
    change-log.md
    review-notes.md
    working/{surface-id}/
    releases/{version}/{surface-id}/
```

需求文档只引用原型路径、页面 ID、运行方式和 Git commit / tag，不嵌入 HTML 文件。

## 3. 必读输入

| 输入 | 目的 |
|---|---|
| `analysis.md` | 原型目标和范围 |
| `working/surfaces/{surface-id}/prd.md` | 页面、字段、操作、状态、权限 |
| `working/shared-context.md` | 跨端共享规则 |
| `product-fact-context.md` | 当前事实和约束 |
| `ui-system/` | UI 规范和实现规则 |
| `../../prototype-resources/prototype-management.md` | 原型引用管理 |
| `product-prototypes/baseline/prototype-map.md` | 基线页面引用 |
| `ui-design-proposal.md` | 新系统时已确认的首期 UI 方向、关键取舍和结构草图 |

## 3.1 既有页面改造：上下文保真

当 PRD 是对已有页面、表单、详情、列表、弹层或抽屉的修改时，原型必须先定位该页面的基线原型或当前页面证据。迭代原型可以只覆盖本次受影响页面，不需要重做整个系统；但每个受影响页面必须保留足以判断改动是否正确的页面上下文。

| 情况 | 正式原型要求 |
|---|---|
| 已有可用基线原型 | 以基线页面为底稿或可追溯参考，保留页面标题/入口、相关布局区域、变更字段的前后相邻内容、既有主操作与返回/关闭路径；只修改本次受影响区域 |
| 有当前页面截图、源码或事实卡，但无基线 HTML | 按证据重建受影响页面的必要上下文；在 README 记录证据路径与重建范围 |
| 无基线也无足够当前页面证据 | 标记“页面上下文待核验”，向产品经理索取页面截图、访问方式或补建基线；不得宣称页面布局或入口与现状一致 |
| 复杂字段、状态或联动需要单独演示 | 可增加交互样例页/Tab；它只能辅助验证交互，不能替代字段嵌入既有页面后的正式视图 |

例如，既有商户新增页新增地址字段时，正式视图应保留基础信息卡的必要原有字段、地址前后位置和保存区；地址三级联动可另有演示样例，但不是唯一原型页面。

## 4. 标准文件

每个端侧版本默认使用：

```text
index.html
styles.css
app.js
data.js
prototype-readme.md
```

| 文件 | 职责 |
|---|---|
| `index.html` | 页面结构和视图入口 |
| `styles.css` | 布局、视觉、响应式、状态样式 |
| `app.js` | 页面切换、事件、状态变化、模拟提交 |
| `data.js` | 示例数据、枚举、角色、权限、状态 |
| `prototype-readme.md` | 版本、运行方式、覆盖范围、缺口、引用 |

需要交前端实现时，同一目录额外产出开发期标注三件套（上线整体剔除，不得进入 `baseline/`）：

```text
index-dev.html      # 尺寸标注版入口（同源加载同一份 app.js / data.js / styles.css）
dev-annotate.css    # 标注层样式
dev-annotate.js     # 读数 / 全显尺寸 / 规格表 / 规格自检
```

规则见 `prototype-design/dev-annotation-delivery.md`；模板见 `{resources_root}/templates/dev-annotation/`。`index.html` 不得包含任何工具条、浮层或调试节点。

## 5. 稳定 ID

关键元素必须使用稳定属性，并与 PRD 对齐：

```html
<section data-page-id="PAGE-001">
<button data-action-id="ACT-001">
<input data-field-id="FIELD-001">
<div data-state-id="STATE-001">
```

## 6. 必须实现

| 能力 | 要求 |
|---|---|
| 页面 | 能进入所有本次涉及页面 |
| 导航 | 页面跳转、Tab 或菜单切换可操作 |
| 操作 | 弹窗、抽屉、提交、取消、返回等关键动作可操作 |
| 表单 | 基础输入、校验、成功、失败 |
| 状态 | 正常、空、加载、错误、无权限、只读、成功、失败按需覆盖 |
| 权限 | 涉及权限时提供角色切换或独立权限视图 |
| 数据 | 使用接近真实业务的 mock data |

不要求真实接口、持久化或完整工程化构建。

新系统的 `direction-draft` 仅用于 UI 方向确认，未取得方案卡确认前不得作为本节所称的正式原型、评审输入或冻结对象。

端侧差异读取 `admin-console.md` 或 `mobile-app.md`；跨端共享规则写入 `working/shared-context.md`。

## 8. UI 一致性

必须遵守 `ui-system/`：

- `design-tokens.md`
- `component-patterns.md`
- `page-patterns.md`
- `interaction-patterns.md`
- `prototype-rules.md`

现有 UI 规范无法支撑新需求时，先输出或更新 `ui-pattern-decision.md`，再生成原型。

## 9. 冻结规则

进入评审前：

1. 原型复制或生成到独立版本目录。
2. 不覆盖已冻结目录。
3. `freeze-record.md` 记录本地路径、GitHub 路径、运行方式、版本、commit / tag。
4. PRD 和评审包引用同一版本。
5. 未确认生效的迭代原型不得回写 `baseline/`。

## 10. 验证门禁

| 检查项 | 通过标准 |
|---|---|
| 可打开 | `index.html` 可直接打开或通过本地服务访问 |
| 非空白 | 页面正常渲染 |
| 可交互 | 关键点击、输入、状态切换可用 |
| 不错位 | 目标端尺寸下无明显遮挡、溢出、重叠 |
| 可追溯 | PRD 页面、字段、操作、状态能在原型中找到 |
| 上下文保真 | 既有页面改造可定位基线/当前页面依据，原型展示必要页面上下文和变更位置；缺少依据时已明确标记待核验 |
| 版本一致 | 原型路径和 commit / tag 与冻结记录一致 |
