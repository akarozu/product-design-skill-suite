# 对象命名规范

更新时间：2026-09-17

## 目标

本规范用于统一产品事实源中的对象命名，避免同一对象在不同文档中出现多个名称，支持后续检索、影响分析、PRD 引用和原型页面标注。

所有模块、页面、流程、数据对象、字段、业务规则、角色都必须使用稳定 ID 和标准中文名。正文可使用业务自然语言，但首次出现核心对象时应同时标注 ID。

## 命名原则

1. 一个对象只保留一个标准中文名。
2. 历史名称、页面展示名、接口名、代码名可以记录为别名，但不能替代标准名。
3. ID 一旦被引用，不应随文案调整而重命名。
4. 字段按所属数据对象命名，不孤立定义。
5. 业务系统内已有菜单名、页面名、字段名可以作为展示名保留；产品事实源内必须另有稳定 ID。
6. 待确认的命名不进入主体标准名，先进入 `gaps.md`。

## ID 规则

| 对象类型 | ID 格式 | 示例 | 说明 |
|---|---|---|---|
| 模块 | `MOD-{DOMAIN}` | `MOD-MERCHANT` | 按业务域命名 |
| 管理后台页面 | `PAGE-ADMIN-{DOMAIN}-{PAGE}` | `PAGE-ADMIN-MERCHANT-LIST` | 按端、模块、页面命名 |
| 移动端页面 | `PAGE-MOBILE-{DOMAIN}-{PAGE}` | `PAGE-MOBILE-MERCHANT-DETAIL` | 按端、模块、页面命名 |
| 流程 | `FLOW-{DOMAIN}-{SEQ}` | `FLOW-MERCHANT-001` | 按模块顺序编号 |
| 数据对象 | `DATA-{OBJECT}` | `DATA-MERCHANT` | 业务实体或可独立维护的数据集合 |
| 复杂业务概念 | `CON-{DOMAIN}-{TERM}` | `CON-MERCHANT-ADMISSION` | 需要定义边界或参与关系/约束的业务概念 |
| 关系 | `REL-{DOMAIN}-{SEQ}` | `REL-MERCHANT-001` | 仅在 `domain-model.md` 关系矩阵中定义 |
| 领域约束 | `CST-{DOMAIN}-{SEQ}` | `CST-MERCHANT-001` | 当前有效、可正式修改的业务约束 |
| 领域不变量 | `INV-{DOMAIN}-{SEQ}` | `INV-MERCHANT-001` | 当前所有相关端、页面和流程必须满足的事实 |
| 字段 | `FIELD-{OBJECT}-{FIELD}` | `FIELD-MERCHANT-NAME` | 必须挂靠数据对象 |
| 业务规则 | `RULE-{DOMAIN}-{SEQ}` | `RULE-MERCHANT-001` | 按模块顺序编号 |
| 角色 | `ROLE-{ROLE}` | `ROLE-CUSTOMER-MANAGER` | 按用户类型命名 |
| 缺口 | `GAP-{DOMAIN}-{SEQ}` | `GAP-TERM-001` | 待确认问题 |
| UI 模式 | `UIP-{DOMAIN}-{NAME}` | `UIP-ACTIVITY-01` | 已生效的通用页面/组件/交互模式；`{NAME}` 用可读短名或序号（按端命名时可用 `UIP-ADMIN-LIST` 形态） |
| UI 规范规则 | `UIS-{类型}-{序号}` | `UIS-TOKEN-01` | 面向后续实现的 UI 规范规则；`{类型}` 取 `TOKEN`／`PAGE`／`COMP`／`INT`／`PROTO` |

`UIP-*` 只登记**当前系统已生效**的 UI 模式，属事实层，落在 `product-fact-source/ui-patterns/`，必须挂来源与确认依据。
面向后续实现的 UI 规范落在工作区 `ui-system/`，由 `product-ui-system` 维护，**不与 `ui-patterns/` 混写**：能追溯到来源证据的进 `ui-patterns/`（`UIP-*`），对后续实现有约束力的进 `ui-system/`（`UIS-*`）。
`UIS-*` 规则须以规则 ID 作为定义行首列，并保留「依据」「状态」两列；状态取值 `已生效`／`待确认`／`待补充`／`deprecated`。计数以定义行去重统计，`README.md` 与 `change-log.md` 的数量须与文件实际一致（由 `lint-ui-system.js` 校验）。

## 缺口 ID 的唯一性约束

`GAP-*` 是**全局主键**，一个 ID 只能指向一条缺口。`gaps.md` 与页面卡的待确认表引用同一缺口时，必须使用同一 ID，不得各自另起编号。

`GAP-PAGE-*` 的前缀由**页面家族**决定，而不是随手取页面名的两字母缩写。页面名缩写天然会撞车——Merchant-Detail 与 Merchant-Daily 都是 `MD`，Submit-Records／System-Roles／Subsidy-Rules 都是 `SR`，Subsidy-Details／System-Depts 都是 `SD`，Special-Pricing／System-Param／System-Permissions 都是 `SP`。凡是缩写已被占用的家族，改用可读限定词：

| 页面家族 | 前缀 | 示例 |
|---|---|---|
| 移动端商户详情 | `GAP-PAGE-MD` | `GAP-PAGE-MD-001` |
| 管理台商户详情 | `GAP-PAGE-MD-ADMIN` | `GAP-PAGE-MD-ADMIN-001` |
| 商户日报 | `GAP-PAGE-MD-DAILY` | `GAP-PAGE-MD-DAILY-001` |
| 移动端提交记录 | `GAP-PAGE-SR` | `GAP-PAGE-SR-001` |
| 补贴规则 | `GAP-PAGE-SUB-RULE` | `GAP-PAGE-SUB-RULE-001` |
| 系统角色 | `GAP-PAGE-SYS-ROLE` | `GAP-PAGE-SYS-ROLE-001` |
| 补贴明细 | `GAP-PAGE-SD` | `GAP-PAGE-SD-001` |
| 系统部门 | `GAP-PAGE-SYS-DEPT` | `GAP-PAGE-SYS-DEPT-001` |
| 特殊定价 | `GAP-PAGE-SP` | `GAP-PAGE-SP-001` |
| 系统参数 | `GAP-PAGE-SYS-PARAM` | `GAP-PAGE-SYS-PARAM-001` |
| 系统权限 | `GAP-PAGE-SYS-PERM` | `GAP-PAGE-SYS-PERM-001` |

新增页面家族时，先检索现有前缀是否已被占用，再决定命名；`lint-product-fact-source.js` 对 `gaps.md` 内的重复主键报 `error`。

### 谁有权分配缺口 ID

只有 `gaps.md` 有分配权。流程固定为「先在 `gaps.md` 占一行 → 拿到 ID → 再写入事实卡」：

- 事实卡、流程图、规则卡、数据对象卡**都不得自造** `GAP-*`；
- 卡片里的缺口表是视图，状态以 `gaps.md` 为准，卡片不单独维护状态；
- `checkGapRegistryClosure` 对未登记 ID 报 `error`，对状态类别不一致报 `error`。

原因是历史教训而非洁癖：卡片各自造号时，19 个页面家族产出了 93 处冲突，同一个 `GAP-PAGE-SR-001` 在三个文件里指向三条不同缺口；同时 118 条缺口只存在于卡片、从未进入登记簿，导致「还有多少没确认」这个问题无法回答。

### 缺口写法：编号只做追溯，不做表达

`gaps.md` 的第一读者是业务方与评审。五列结构 `| 缺口 ID | 业务问题 | 业务后果 | 关联对象 | 处理状态与下一步 |` 里，**只有「关联对象」列允许出现内部编号**，且必须是 `中文名（编号）`：

| 列 | 写什么 | 禁项 |
|---|---|---|
| 业务问题 | 要确认什么，业务语言 | 出现 `SRC-` / `MOD-` / `PAGE-` / `DATA-` / `RULE-` / `FLOW-` / `FIELD-` 编号 |
| 业务后果 | 不确认会怎样：影响哪个页面 / 口径 / 规则 | 同上；只写「影响 X 落地」这类空话，不点业务后果 |
| 关联对象 | `中文名（编号）`，多条用 `；` 分隔，无则写 `—` | 裸编号、只写编号不写中文名、堆三个以上编号 |
| 处理状态与下一步 | 受控状态词开头 + 括号内补谁确认、要什么材料 | 「同上」「-」「见 GAP-XXX」「第 N 轮抽取」 |

中文名不手写，取自事实卡标题 `# ID：中文名`，全表汇总在同目录 `id-index.md`（按 `SRC` / `MOD` / `PAGE` / `DATA` / `RULE` / `FLOW` / `FIELD` 分节，`| 编号 | 中文名 |` 两列）。卡片改名时同步 `id-index.md`；正文用过缩写（如 `DATA-DM`）的，在 `id-index.md` 的「正文缩写对照」登记到规范编号。

`lint-product-fact-source.js` 会校验：业务两列残留编号 → warning；「关联对象」出现裸编号 → warning；五列版缺 `## 怎么读这张表` 或缺 `id-index.md` → warning。旧四列仍兼容，但新建与重构一律五列。

## 中文名规则

| 类型 | 中文名格式 | 示例 |
|---|---|---|
| 模块 | `{业务域}` | 商户与准入 |
| 页面 | `{端}-{页面用途}` | 管理后台-商户管理 |
| 流程 | `{业务动作}流程` | 商户数据接入与准入流程 |
| 数据对象 | `{业务实体}` | 商户 |
| 字段 | `{字段展示名}` | 商户名称 |
| 规则 | `{规则动作/判断}` | 多头入网校验 |
| 角色 | `{角色名称}` | 客户经理 |

## 别名记录规则

当资料中存在多个名称时，按以下格式记录：

```text
标准名：准入日期
别名：入网时间、入网日期
使用说明：产品事实源主体使用“准入日期”作为标准字段名；页面展示可使用“入网时间”，其取数来源为准入日期。
状态：已确认
```

## 字段命名规则

字段必须放在所属数据对象下登记：

```text
FIELD-MERCHANT-NAME
标准名：商户名称
所属对象：DATA-MERCHANT
字段类型：文本
来源：需求文档、管理后台页面、移动端页面
别名：无
状态：已抽取
```

## 领域模型命名

`DATA-*` 不自动等于业务实体。具有独立业务身份、稳定标识或生命周期的 `DATA-*`，在 `domain-model.md` 标记为“实体”；仅表示属性集合、枚举或取值的对象标记为“值对象/枚举”。

`CON-*` 只用于复杂业务概念；普通别名与同义词继续维护在 `glossary.md`。`REL-*`、`CST-*` 与 `INV-*` 均必须在 `domain-model.md` 写明证据或关联事实卡路径。

字段类型优先使用：

- 文本
- 数值
- 金额
- 比率
- 日期
- 日期时间
- 枚举
- 布尔
- 组织
- 用户
- 文件
- 图片
- 状态
- 备注

## 状态规则

| 状态 | 含义 |
|---|---|
| 已确认 | 已经由业务或当前系统事实确认 |
| 已抽取 | 可从资料直接抽取，但尚未完成业务确认 |
| 待确认 | 存在冲突、缺口或需人工判断 |
| 废弃 | 历史名称或历史对象，不作为当前事实使用 |

## 引用规则

在 PRD、原型、影响分析中引用事实源对象时，建议使用：

```text
涉及对象：DATA-MERCHANT 商户
涉及字段：FIELD-MERCHANT-NAME 商户名称
涉及页面：PAGE-ADMIN-MERCHANT-LIST 管理后台-商户管理
涉及规则：RULE-MERCHANT-002 多头入网校验
```

## 页面事实写法

页面文件不应只用短句罗列页面区域。每个页面建议使用以下结构：

```text
## PAGE-xxx：页面名

### 页面基础信息
| 项目 | 内容 |

### 页面区域
| 区域 ID | 区域名称 | 内容摘要 | 关联对象 | 备注 |

### 字段清单
| 区域 | 标准字段 ID | 页面显示名 | 所属对象 | 类型 | 展示规则 | 备注 |

### 操作清单
| 操作 ID | 操作名称 | 触发位置 | 操作类型 | 结果 | 关联页面/流程 | 备注 |

### 状态与异常
| 场景 | 展示/处理 | 关联规则 | 备注 |
```

页面文件负责“用户看到什么、在哪里看到、怎么交互”；对象注册表负责“这个东西标准叫什么”。页面字段必须优先引用 `object-registry.md` 中已有字段 ID，确实没有的字段先补充到对象注册表。
