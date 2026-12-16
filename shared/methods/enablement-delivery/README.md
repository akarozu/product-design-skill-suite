# 一线宣导与操作指引交付 SOP

更新时间：2026-12-16

## 1. 触发与判定

| 形态 | 触发点 | 门禁位置 | 范围 |
|---|---|---|---|
| 增量短 deck | 阶段 4 冻结入口（用户提出冻结 / 生成交付包 / 出评审包） | `checklists/stage-gate-check.md` 阶段 4 硬门禁「一线培训交付物适用性」 | 只讲本迭代变化 |
| 累积全量操作指引 | 阶段 6 上线/验收生效入口 | `checklists/stage-gate-check.md` 阶段 6 硬门禁「一线培训交付物（上线全量指引）」 | 产品级当前全量指引滚动到新版本 |

**判定标准（两个条件同时满足才判「适用」）**：

1. 受众含一线人员：客户经理、柜员、运营等直接操作产品的人；
2. 本迭代带来一线可见的界面、操作流程或规则口径变化（新增 / 修改 / 下线）。

**判定动作**：

- 阶段 4 冻结入口首次判定，结论写入 `freeze-record.md`（§8.1 判定表）与项目根 `enablement/enablement-record.md`。
- **适用**：阶段 4 产出增量短 deck；上线生效后（阶段 6）滚动累积全量指引。
- **不适用**：在 `freeze-record.md` 写明具体原因（如"纯后台规则调整、一线无可见变化""内部接口重构"）并取得用户确认。不得只写"`enablement/` 里没有文件"或"本次不做"。
- 不适用范围之外的迭代自愿制作培训材料不受本 SOP 强制约束，但产物仍按本 SOP 存放与记录。

**存量豁免**：套件 0.20 之前已冻结的迭代不回溯补判定、不回溯卡门禁。

## 2. 产物与存放位置

沿用项目根 `enablement/`，不另建目录树：

```text
{project_root}/enablement/
├── {产品线}·操作指引.html                 # 累积全量（当前生效版，沿用现有单文件）
├── enablement-record.md                   # 唯一记录点（模板 templates/enablement-record.md）
├── build/                                 # 全量指引构建源（沿用项目既有管线）
├── assets/                                # 截图源图（沿用）
└── increments/
    └── {iteration-id}/
        └── {version}/                     # 与冻结版本一致，如 v1.0-review.1
            ├── {迭代名}·增量说明.html
            ├── plan.json                  # 取图取盒计划（相对路径）
            ├── spec.json / tpl.html       # 标注规格与模板
            └── shot/                      # 截图与 *.boxes.json
```

- 两种产物**不进入 Hotline 交付包**：不复制进 `reviews/hotline/pending/{iteration-id}/delivery/{version}/`，不改 `package-manifest.json`，不进冻结快照。
- 增量短 deck 的 `plan.json`、`spec.json`、`tpl.html` 一律用相对路径，禁止出现 `/Users/…`、`D:/…` 等本机绝对路径。

## 3. 增量短 deck（阶段 4 冻结时产出）

1. 确认适用性结论已写入 `freeze-record.md`；本次冻结快照已生成（`releases/{version}/` 存在）。
2. 编写 `plan.json`（`target` 指向**冻结快照**的原型或页面，不指向 `working/`），运行：
   ```bash
   node {resources_root}/tools/capture-enablement-shots.js <increments目录>/plan.json
   ```
   得到 `shot/<name>.png` 与 `shot/<name>.boxes.json`。
3. 按 `enablement-delivery/references/content-template.md` 写 `tpl.html`（复用 `references/deck-design-system.css` 与 `assets/deck-skeleton.html`），按 `references/annotation-spec.md` 写 `spec.json`（坐标从 `*.boxes.json` 抄，不目测）。
4. 构建：
   ```bash
   node {resources_root}/tools/build-enablement-deck.js --spec spec.json --tpl tpl.html --out <增量短 deck>.html
   ```
   退出码必须为 0 且打印 `LEFTOVER\|0`。
5. 自检：
   ```bash
   node {resources_root}/tools/check-enablement-deck.js <增量短 deck>.html
   ```
   退出码必须为 0（`TOTAL\|n\|0`）；标注图 deck 需确认「编号标注 N 处，均落在所属控件/图片框内」为 PASS。
6. 在 `enablement/enablement-record.md` 登记：迭代、冻结版本、快照清单哈希、判定、decrement 路径、QA 结论；在 `freeze-record.md` §8.1 回填增量路径。

## 4. 累积全量操作指引（阶段 6 上线时更新）

1. 确认变化已生效（阶段 6 入口要求，同事实源回写口径）。
2. 在项目根 `enablement/build/` 既有管线（模板 + spec + 断言）上做增量改版：只改受影响页面 + 更新「本次变化索引」页 + 同步全部页码/总页数（正文、HUD、封面三处）。
3. 更新后重跑项目既有断言，或运行 `check-enablement-deck.js <全量 HTML>`，退出码 0；标注图需满足「标注落盒」PASS。
4. 更新 `enablement/enablement-record.md`：当前全量版本、绑定迭代与生效版本、来源快照哈希、本次改动范围、QA 结论。
5. 版本号只在记录中滚动（如 v2.3 → v2.4），页面内不写期次角标。

## 5. 内容与口径

- 详见 `enablement-delivery/references/content-template.md`：同一件事只讲一次、不设汇总页、只讲受众那一端、中性表述、一页一句结论。
- 每条数字、规则、提示文案必须能追溯到生效 PRD 的规则 ID 或 `DEC-*`；查不到出处宁可删。
- 提示类口径不能只搜 PRD 正文——同时检索原型信息弹框与 `state.md` 的 DEC 行；发现原型文案与当前 PRD 不一致，单独报用户，不得原样搬进培训材料。
- 只写一线可见的界面、操作与规则，不写内部字段、内部编号、接口、期次角标。
- **书写范围**：只写功能、操作路径、注意要点。禁写四类——设计细节（px / 字号 / 配色 / 圆角 / 布局插入位置 / 置灰 / 隐藏 / 占位 / 尺寸比较）、技术细节（缓存 / 实时获取 / 接口 / 字段 / 检索 / 渲染 / 组件 / 推荐计算）、与操作者无关的系统视角描述（快照哈希、内部版本状态）、编制说明与来源（"本稿依据版本 xx 编制""上线后并入全量操作指引"，只写进 `enablement-record.md`）。对照改写与默认拦截正则见 `enablement-delivery/references/content-template.md` §1；`check-enablement-deck.js` 默认按正则拦截，退出码非 0 不得交付。

## 6. 完成门禁

| 入口 | 检查项 | 通过标准 |
|---|---|---|
| 阶段 4 | 适用性判定 | `freeze-record.md` §8.1 有结论、依据、用户确认；不适用时原因具体 |
| 阶段 4 | 取图来源 | 增量 deck 的 `plan.json` 指向冻结快照，不指向 `working/` |
| 阶段 4 | 构建与自检 | `build-enablement-deck.js` 退出码 0 且 `LEFTOVER\|0`；`check-enablement-deck.js` 退出码 0 |
| 阶段 4 | 记录 | `enablement/enablement-record.md` 已登记增量记录；`freeze-record.md` 已回填增量路径 |
| 阶段 4 | 边界 | 增量短 deck 未进入 `delivery/{version}/`，`package-manifest.json` 未被修改 |
| 阶段 6 | 全量更新 | 判定为适用的迭代：`enablement/` 全量 HTML 已滚动到新版本并记录；判定为不适用的迭代：记录不适用原因 |
| 阶段 6 | 全量自检 | 全量 HTML 自检退出码 0；记录与 HTML 版本一致 |

## 7. 模板与工具

| 位置 | 内容 |
|---|---|
| `{resources_root}/templates/enablement-record.md` | `enablement/enablement-record.md` 模板 |
| `{resources_root}/templates/version-freeze.md` | §8.1 一线培训交付物判定表 |
| `{suite_root}/enablement-delivery/SKILL.md` | 技能流程契约入口 |
| `{suite_root}/enablement-delivery/references/annotation-spec.md` | 取图取盒 → `spec.json` → 模板注入 → 自检契约 |
| `{suite_root}/enablement-delivery/references/content-template.md` | 全量指引与增量短 deck 内容骨架 |
| `{suite_root}/enablement-delivery/references/deck-design-system.css` | 1920×1080 版式 token |
| `{suite_root}/enablement-delivery/assets/deck-skeleton.html` | 可运行示例骨架（含 `__DECK` 探针与翻页） |
| `{resources_root}/tools/capture-enablement-shots.js` | 无头取图 + 取控件 CSS px 盒子 |
| `{resources_root}/tools/build-enablement-deck.js` | 占位符替换 + base64 内联 + 残留断言 |
| `{resources_root}/tools/check-enablement-deck.js` | 无头逐页自检（页码/溢出/裁切/越界/标注落盒/禁项） |

> 构建脚本无第三方依赖，不做 256 色量化压缩（输出体积约为量化版的 2 倍）。源图偏大时先压缩 PNG，或在项目既有 `build/` 管线里保留量化步骤。

## 8. 禁止项

- 不把 `working/` 当取图来源；不从非冻结版本取图取盒。
- 不用"没有文件 / 没时间 / 跳过"代替不适用判定；不适用必须写原因并经用户确认。
- 不把培训产物复制进 Hotline 交付包、冻结快照或 `package-manifest.json`。
- 不写 PRD 没有的规则、数字或提示文案。
- 不写设计细节、技术细节与操作者无关的系统描述（`check-enablement-deck.js` 默认正则拦截，见 §5）。
- 不在页面挂期次角标（一期/二期/本次新增徽标）。
- 不在 `build-enablement-deck.js` / `check-enablement-deck.js` 非零退出时交付或冻结。
- 不加尚未重跑自检的页面/标注。

## 9. 与 `enablement-deck-builder` 的分工

- `enablement-deck-builder` 是 WorkBuddy 本机个人技能，适用于快速、一次性的自由宣导稿（无冻结版本绑定、无需留痕）。
- 绑定冻结/生效版本、需要通过阶段门禁并留记录的**受控交付**一律走本 SOP 与套件 `enablement-delivery`。
- 本技能的版式 token 与骨架收编自该技能；两套不再各自维护同一份规则，deck-builder 侧仅作临时稿使用。
