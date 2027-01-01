# HTML 原型管理 SOP

更新时间：2026-08-12

## 1. 定位

HTML 原型是独立资产库，服务 PRD、评审、开发理解和回归验证。

仓库：

| 类型 | 地址 |
|---|---|
| 本地 | `/Users/leon/Documents/mywork/product-design/product-prototypes` |
| GitHub | `https://github.com/akarozu/product-prototypes` |

PRD、冻结记录、评审包和产品事实源只引用原型路径、页面 ID、运行方式和 commit / tag，不嵌入 HTML 文件。

## 2. 分层

| 层级 | 路径 | 修改规则 |
|---|---|---|
| 基线原型 | `baseline/` | 只在变化确认生效后回写 |
| 迭代原型 | `iterations/{iteration-id}/` | 评审期间修改，不直接覆盖基线 |
| 共享资产 | `shared/` | 修改前评估影响基线和迭代原型 |
| 覆盖清单 | `baseline/prototype-map.md` | 基线变更时同步更新 |

待生效前置迭代的原型不属于基线。后续迭代可以基于它派生，但必须在迭代原型 README 中记录依赖原型路径、依赖状态和变化后的处理方式。

## 3. 迭代目录

```text
iterations/{iteration-id}/
  README.md
  change-log.md
  review-notes.md
  admin/
  mobile/
```

迭代原型只表现本次需求新增或受影响页面、状态和交互；对于既有页面改造，受影响页面必须保留足以定位新增/修改内容的原页面上下文，不能将单个字段或局部交互样例作为唯一正式原型。

## 4. 引用规则

PRD、冻结记录和评审包引用原型时必须写明：

| 引用项 | 示例 |
|---|---|
| 仓库 | 本地路径或 GitHub URL |
| 层级 | baseline / iteration / frozen |
| 页面路径 | `baseline/admin/index.html` |
| 页面 ID | `PAGE-ADMIN-BILLING` |
| 版本 | Git commit、tag 或冻结版本号 |
| 运行方式 | 本地打开 / 本地服务 / 其他 |
| 前置原型依赖 | 依赖迭代、依赖路径、依赖状态 |

## 5. 冻结规则

- 进入 Hotline 评审前引用稳定 commit 或 tag。
- 冻结后不得直接修改对应版本。
- 需要修改时生成新版本，并更新 `freeze-record.md` 和评审包。
- 如果当前原型依赖未生效前置原型，冻结时同时固定前置原型版本。

## 6. 回写规则

只有迭代变化确认生效后，才按顺序回写：

1. 更新 `product-fact-source/`。
2. 更新 `product-prototypes/baseline/`。
3. 更新 `product-prototypes/baseline/prototype-map.md`。
4. 提交 Git，并在 `product-fact-update-record.md` 记录 commit / tag。

未确认生效的迭代原型不得回写 `baseline/`。迭代开工前运行 `node {resources_root}/tools/check-prototype-boundary.js <工作区> --init` 建立 `baseline/.baseline-lock.json` 指纹，阶段 2/3 门禁逐文件比对（新增/删除/改动即判不通过），阶段 6 生效回写后再运行 `--refresh`；用户字面要求「合并到基线」但迭代未生效时，必须先按总控停机表确认。

如果某个迭代原型已被后续迭代依赖，回写或取消时必须通知依赖方重检。
