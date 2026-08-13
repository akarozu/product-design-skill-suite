# 运行时适配层

适配层只处理安装与发现方式，不承载业务流程。所有运行时必须使用同一份 `SKILL.md`、`shared/` 与 `scripts/`。

- `codex`：识别 `SKILL.md`；`agents/openai.yaml` 只提供界面元数据。
- `claude-code`：使用构建脚本输出的 Claude Plugin 结构。
- `hermes`、`workbuddy` 与其他工具：使用 `generic` 构建包，并按平台的本地 Skill 导入机制加载 `skills/`；无法自动发现多个 Skill 时，至少加载 `product-design-orchestrator` 和同级 `shared/`。

不为未确认的第三方格式伪造配置文件。新增运行时适配前，应验证其官方 Skill/Plugin 格式，再只在本目录添加薄适配文件。
