#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

function fail(message) {
  process.stderr.write(`Error: ${message}\n`);
  process.exit(1);
}

function usage() {
  process.stdout.write([
    'Usage: node init-product-design-workspace.js <workspace-path> [--name <project-name>]',
    '',
    'Creates an empty product-design project workspace. The target path must not exist.',
  ].join('\n') + '\n');
}

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  usage();
  process.exit(args.length === 0 ? 1 : 0);
}

const targetArg = args[0];
if (!targetArg || targetArg.startsWith('-')) fail('workspace-path is required.');

let projectName = path.basename(path.resolve(targetArg));
for (let index = 1; index < args.length; index += 1) {
  if (args[index] !== '--name') fail(`unknown option: ${args[index]}`);
  if (!args[index + 1] || args[index + 1].startsWith('-')) fail('--name requires a value.');
  projectName = args[index + 1];
  index += 1;
}

const target = path.resolve(targetArg);
if (fs.existsSync(target)) fail(`target already exists: ${target}`);

const suiteRoot = path.resolve(__dirname, '..');
const resourceRoot = path.join(suiteRoot, 'shared');
const copy = (source, destination) => fs.copyFileSync(source, destination);
const write = (relativePath, content) => {
  const destination = path.join(target, relativePath);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, content, 'utf8');
};

try {
  fs.mkdirSync(target, { recursive: false });
  [
    'requirements/iterations',
    'requirements/iterations/.template/working/surfaces',
    'reviews/multica/pending',
    'reviews/multica/feedback',
    'snapshots/product-fact-source',
    'product-prototypes/baseline/admin',
    'product-prototypes/baseline/mobile',
    'product-prototypes/iterations',
    'product-prototypes/iterations/.template/working',
    'product-prototypes/shared',
    'product-fact-source/source-inventory',
    'product-fact-source/extraction-candidates',
    'product-fact-source/product',
    'product-fact-source/modules',
    'product-fact-source/pages/admin',
    'product-fact-source/pages/mobile',
    'product-fact-source/flows',
    'product-fact-source/roles',
    'product-fact-source/data-objects',
    'product-fact-source/concepts',
    'product-fact-source/invariants',
    'product-fact-source/business-rules',
    'product-fact-source/ui-patterns',
    'product-fact-source/prototypes',
    'product-fact-source/decisions',
    'ui-system',
  ].forEach((directory) => fs.mkdirSync(path.join(target, directory), { recursive: true }));

  write('README.md', `# ${projectName}\n\n这是由 product-design-skill-suite 初始化的空白产品设计工作区。通用流程、方法、模板和检查清单由已安装的 Skill 套件提供；本目录只存放本项目的事实、需求、原型、评审与快照。\n`);
  write('product-design.workspace.yaml', [
    'workspace_version: 1',
    `project_name: ${JSON.stringify(projectName)}`,
    'suite: product-design-skill-suite',
    'workflow_version: 0.4',
    'fact_source_status: empty',
  ].join('\n') + '\n');
  write('requirements/pending-change-register.md', '# 待生效变更登记\n\n| 需求 ID | 迭代 ID | 需求名称 | 状态 | 冻结快照 | 可被后续需求依赖 | 最近更新时间 |\n|---|---|---|---|---|---|---|\n| 暂无 |  |  |  |  |  |  |\n');
  write('requirements/iterations/.template/README.md', '# 新迭代目录模板\n\n每个新迭代在本目录外创建 `{iteration-id}/`，并使用 `working/` 保存可修改的输入、分析、PRD 和共享上下文。只有通过冻结的版本可写入 `releases/{version}/`；评审、开发和依赖必须引用该快照，不能引用 `working/`。\n');
  write('product-prototypes/iterations/.template/README.md', '# 新迭代原型目录模板\n\n当前可修改原型放在 `{iteration-id}/working/{surface-id}/`；冻结后复制到 `{iteration-id}/releases/{version}/{surface-id}/`。\n');
  write('product-fact-source/README.md', '# 产品事实源\n\n本目录只记录已确认且已生效的当前系统事实。草稿、评审中、开发中和推断内容不得写入主体。\n\n原始资料先经过结构化分析，候选抽取包保存在 `extraction-candidates/`；只有经确认并编译的候选才能写入本目录的正式事实卡、领域模型和索引。\n');
  write('product-fact-source/extraction-candidates/README.md', '# 事实候选抽取包\n\n本目录保存原始材料结构化分析后的候选事实批次，不是产品事实源主体。每批按 Skill 套件的 `fact-extraction-candidate.md` 模板创建；仅已确认候选可被编译为正式事实卡。\n');
  write('product-fact-source/index.md', '# 产品事实源索引\n\n当前尚未建立事实卡。先使用 `product-fact-source-build` Skill 导入已确认的当前系统资料。\n');
  write('product-fact-source/glossary.md', '# 术语表\n\n| 术语 | 定义 | 来源 |\n|---|---|---|\n');
  write('product-fact-source/object-registry.md', '# 对象登记\n\n| 对象 ID | 类型 | 名称 | 路径 | 状态 |\n|---|---|---|---|---|\n');
  write('product-fact-source/gaps.md', '# 产品事实源缺口\n\n| 缺口 ID | 内容 | 影响 | 处理状态 |\n|---|---|---|---|\n');
  write('product-fact-source/fact-source-log.md', '# 产品事实源维护日志\n\n| 时间 | 动作 | 对象 | 依据 | 说明 |\n|---|---|---|---|---|\n');
  write('product-fact-source/source-inventory/source-materials.md', '# 源资料清单\n\n| 来源 | 类型 | 时间 | 可确认范围 | 备注 |\n|---|---|---|---|---|\n');
  write('product-prototypes/baseline/prototype-map.md', '# 基线原型覆盖清单\n\n当前尚无基线原型。只有已生效变更可以回写到此目录。\n');
  write('ui-system/README.md', '# 项目 UI 系统\n\n当前尚无已确认的 UI 规则。新系统首次进入原型设计时，先由 `product-ui-system` 生成并确认 UI 方向方案卡；确认后再在此目录建立 tokens、页面模式、组件模式、交互模式和原型规则。\n');

  copy(path.join(resourceRoot, 'workspace-template/product-fact-source/naming-conventions.md'), path.join(target, 'product-fact-source/naming-conventions.md'));
  copy(path.join(resourceRoot, 'workspace-template/product-fact-source/fact-card-templates.md'), path.join(target, 'product-fact-source/fact-card-templates.md'));
  copy(path.join(resourceRoot, 'templates/domain-model.md'), path.join(target, 'product-fact-source/domain-model.md'));
  ['components.css', 'design-tokens.css', 'prototype-runtime.js', 'prototype-shell.css'].forEach((file) => {
    copy(path.join(resourceRoot, 'prototype-resources', file), path.join(target, 'product-prototypes/shared', file));
  });
} catch (error) {
  if (fs.existsSync(target)) fs.rmSync(target, { recursive: true, force: true });
  fail(`initialization failed: ${error.message}`);
}

process.stdout.write(`Created product-design workspace: ${target}\n`);
