# 产品设计 Skill 套件

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Version](https://img.shields.io/badge/version-v0.8-blue.svg)](./SUITE-MANIFEST.yaml)
[![Skills](https://img.shields.io/badge/skills-13-green.svg)](./SUITE-MANIFEST.yaml)

这是一个中文的产品设计工作流套件：产品经理通过“产品设计总控与引导”处理任意入口的需求，智能体再按需调用需求接入、事实检索、分析、PRD、UI、原型、冻结、反馈和事实维护能力。

## 跨运行时原则

核心逻辑只维护在 `SKILL.md`、`shared/` 和 `scripts/`：它们不依赖 Codex、Hermes、WorkBuddy 或 Claude 的私有 API。各运行时只负责发现 Skill、提供文件访问与执行 Node.js 校验脚本。

| 运行环境 | 推荐入口 |
|---|---|
| Codex | 安装完整构建包中的 `skills/` 目录；`agents/openai.yaml` 提供界面名称与简介。 |
| Hermes / WorkBuddy | 导入通用包，使用 `shared/workflow/AGENT-ONBOARDING.md` 的通用启动 Prompt。 |
| Claude Code | 构建 Claude Plugin 包后安装；其入口也遵循通用启动 Prompt。 |
| 其他智能体 | 使用通用包与 `AGENT-ONBOARDING.md`，将当前工作区路径和任务描述提供给智能体。 |

> 必须保持 `skills/{skill-name}` 和 `skills/shared` 同级；专业 Skill 不能脱离共享资源单独安装。资源定位、源码与分发目录差异见 [`SUITE-RESOURCE-RESOLUTION.md`](shared/workflow/SUITE-RESOURCE-RESOLUTION.md)。

> WorkBuddy 等会保留对话或项目记忆的运行环境，卸载再安装 Skill 不等于清空工作区上下文。套件以“本次任务是否确认有效工作区”而不是“是否第一次安装”决定是否引导；未提供工作区时应重新显示新建 / 继续 / 导入 / 建立事实源入口。

## 构建分发包

```text
node scripts/build-runtime-package.js --runtime generic --output /目标目录/product-design-skills
node scripts/build-runtime-package.js --runtime claude-code --output /目标目录/product-design-claude-plugin
```

构建包的 `skills/` 目录包含所有 Skill、共享方法、模板、检查清单和脚本，目录相对引用可保持一致。平台安装方式各有差异，但不应复制或修改核心工作流。

## 校验

```text
node shared/tools/validate-skill-suite.js
```

此校验检查清单、版本、Skill 元数据和关键路径契约；项目级事实源检查使用 `lint-product-fact-source.js`。

更多能力说明见 [方案介绍_产品设计工作流.md](方案介绍_产品设计工作流.md) 与 [产品设计专业Skill目录.md](产品设计专业Skill目录.md)。
