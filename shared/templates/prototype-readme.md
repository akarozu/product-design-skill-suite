# HTML 原型：{需求名称}

## 1. 基本信息

| 项目 | 内容 |
|---|---|
| 需求 ID | `{REQ-ID}` |
| 需求名称 | `{需求名称}` |
| 迭代 ID | `{iteration-id}` |
| 当前版本 | `v0.1-draft` |
| 覆盖端 | 管理后台 / 移动端 / 跨端 |
| 原型层级 | iteration |
| 本地根路径 | `product-prototypes/iterations/{iteration-id}/` |
| GitHub 仓库 | `https://github.com/akarozu/product-prototypes` |
| 引用基线 | `product-prototypes/baseline/prototype-map.md` |
| 创建时间 | `{YYYY-MM-DD}` |
| 最近更新时间 | `{YYYY-MM-DD}` |

## 1.1 页面上下文依据与保真结论

对既有页面改造必填；新系统首期页面写“不适用”。基线或当前页面证据不足时，明确写“待核验”，不要以局部字段样例宣称已还原现有页面。

| 受影响页面 ID | 基线/当前页面依据 | 依据路径或说明 | 保留的必要上下文 | 本次变更位置 | 单独交互样例 | 保真结论 |
|---|---|---|---|---|---|---|
| PAGE-001 | 基线原型 / 当前页面截图 / 源码 / 事实卡 / 无 |  | 标题/入口、相关卡片或表单、相邻字段、主操作、返回路径 |  | 路径 / 无 | 已对齐 / 待核验 / 不适用 |

## 1.2 前置原型依赖

无前置依赖时写“无”。如果本原型基于尚未生效的前置迭代原型，必须固定来源版本。

| 依赖需求 ID | 依赖迭代 ID | 依赖原型路径 | 依赖状态 | 若前置原型变化 |
|---|---|---|---|---|
| REQ-001 | ITER-001 |  | frozen / multica_reviewing / approved / developing / effective / cancelled | 重新对齐 / 阻塞 / 兼容旧基线 |

## 2. 版本索引

| 端 | 版本 | 路径 | 对应 PRD | 状态 |
|---|---|---|---|---|
| 管理后台 | `working` | `product-prototypes/iterations/{iteration-id}/working/admin/` | `requirements/iterations/{iteration-id}/working/surfaces/admin/prd.md` | 未创建 / 草稿 |
| 移动端 | `working` | `product-prototypes/iterations/{iteration-id}/working/mobile/` | `requirements/iterations/{iteration-id}/working/surfaces/mobile/prd.md` | 未创建 / 草稿 |
| `{surface-id}` | `{version}` | `product-prototypes/iterations/{iteration-id}/releases/{version}/{surface-id}/` | `requirements/iterations/{iteration-id}/releases/{version}/surfaces/{surface-id}/prd.md` | 已冻结 |

## 3. 运行方式

```text
打开对应版本目录下的 index.html
```

如果原型需要本地服务运行，在这里记录命令和访问地址。

## 3.1 Git 引用

| 项目 | 内容 |
|---|---|
| 原型仓库 | `https://github.com/akarozu/product-prototypes` |
| 当前 commit | `{commit-hash}` |
| 冻结 tag | `{tag}` |
| 是否已推送 GitHub | 是 / 否 |

## 4. 页面覆盖

| 端 | 页面 ID | 页面名称 | 是否覆盖 | 说明 |
|---|---|---|---|---|
| 管理后台 / 移动端 |  |  | 是 / 否 |  |

## 5. 状态覆盖

| 端 | 页面/流程 | 状态 ID | 状态名称 | 是否覆盖 |
|---|---|---|---|---|
| 管理后台 / 移动端 |  |  | 正常 / 空 / 加载 / 错误 / 无权限 / 只读 / 成功 / 失败 | 是 / 否 |

## 6. 变更说明

| 版本 | 变更摘要 | 对应 PRD 版本 |
|---|---|---|
| `v0.1-draft` | 初始原型版本 | `v0.1-draft` |

## 7. 基线回写判断

| 项目 | 内容 |
|---|---|
| 是否需要回写 `baseline/` | 是 / 否 / 待确认 |
| 影响的基线页面 |  |
| 是否需要更新 `baseline/prototype-map.md` | 是 / 否 |
| 回写条件 | 需求、原型和评审口径确认生效后回写 |
