---
name: product-fact-source-build
description: 根据已确认的现状材料建立、按迭代补建或修复产品事实源。适用于首次梳理当前系统、当前需求命中事实缺口，或导入可靠运行证据。
---

# 产品事实源建设

执行前先定位 `{resources_root}`：从本 Skill 目录向上查找包含 `shared/workflow/skills.manifest.yaml` 的目录，即为 `{suite_root}`（`{resources_root}` 取该目录下实际存在的 `shared/`：扁平安装形态即 `{suite_root}/shared`，带 `skills/` 层的分发包为 `{suite_root}/skills/shared`）；完整解析契约见 `{resources_root}/workflow/SUITE-RESOURCE-RESOLUTION.md`。以下资源均从 `{resources_root}/` 读取。

## 核心步骤

1. 读取 `{resources_root}/product-fact-source-workflow/build-product-fact-source.md`、`{resources_root}/methods/domain-modeling.md`、`{resources_root}/templates/fact-extraction-candidate.md`、命名规范、事实卡模板和质量检查清单；首次建设时再读取 `references/first-build-guide.md`。若由当前迭代触发，先读取 `product-fact-context.md` 中定义的最小对象集和覆盖目标，不要求盘点全系统。
   - 完成条件：已取得项目工作区和可盘点的证据；没有工作区时交回总控创建。
2. 保持原始材料不变，建立来源清单并完成结构化分析；先扫描当前工作区的页面/原型、PRD、截图、源码、菜单路由、测试材料和既有登记，再生成候选抽取包，而非直接修改事实卡。
   - 完成条件：每条候选都有来源定位、与既有事实的比对、推荐去向、确认状态和阻塞性。
3. 每轮提出不超过 3–5 条高价值候选请用户确认；迭代驱动场景优先一次只询问一个阻塞事实，并优先索取截图、页面路径、已有原型或源码等最容易提供的证据。将冲突、推断、过期或未确认项转入候选包或缺口。
   - 完成条件：每条拟写入事实都有候选包中的确认结论，或有可定位的直接用户确认。
4. 仅编译已确认的当前事实到稳定对象卡，并更新领域模型、登记表、术语表、索引、缺口和维护日志。
   - 完成条件：歧义、过期证据和智能体推断均独立记录在缺口，不进入事实主体。
   - 完成条件：涉及核心数据、状态、权限或跨模块流程时，实体、关系、约束和不变量可在 `domain-model.md` 追溯。
5. 运行事实源 lint，并单独核查表格型文件结构。
   - 完成条件：lint 通过；无法通过时，已记录具体问题和下一步。
   - 完成条件：`gaps.md`、`fact-source-log.md` 按 `{resources_root}/templates/` 对应模板组织，列数与表头一致、无表内孤儿行、缺口 ID 唯一、缺口行未落到 `## 2. 未取得材料` 之下。lint 通过不代表结构完整。
   - 完成条件：缺口登记闭环成立——事实卡里的每个缺口 ID 都能在 `gaps.md` 找到、状态类别一致，卡片没有自造 ID。
   - 完成条件：缺口表是业务可读版——五列（业务问题 / 业务后果 / 关联对象 / 处理状态与下一步），业务两列不出现内部编号，编号只进「关联对象」并写成 `中文名（编号）`，同目录有 `id-index.md` 且文件内有 `## 怎么读这张表`。

## 交付边界

候选抽取包不属于事实源主体，不能被后续需求当作当前事实读取。草稿、评审中、开发中或尚未生效的迭代内容不写入事实源；这些内容应保留在需求与待生效变更登记中。
