#!/usr/bin/env node

const fs = require("fs");
const os = require("os");
const path = require("path");

const suiteRoot = path.resolve(__dirname, "../..");
const errors = [];

function read(relativePath) {
  const absolutePath = path.join(suiteRoot, relativePath);
  if (!fs.existsSync(absolutePath)) {
    errors.push(`缺少文件：${relativePath}`);
    return "";
  }
  return fs.readFileSync(absolutePath, "utf8");
}

function requireFile(relativePath) {
  if (!fs.existsSync(path.join(suiteRoot, relativePath))) errors.push(`缺少文件：${relativePath}`);
}

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(absolutePath);
    return entry.isFile() ? [absolutePath] : [];
  });
}

function run(command, args, options = {}) {
  const result = require("child_process").spawnSync(command, args, {
    encoding: "utf8",
    ...options,
  });
  if (result.status !== 0) {
    errors.push(`${command} ${args.join(" ")} 执行失败：${(result.stderr || result.stdout || "未知错误").trim()}`);
  }
}

const suiteManifest = read("SUITE-MANIFEST.yaml");
const workflowManifest = read("shared/workflow/workflow.manifest.yaml");
const suiteVersion = (suiteManifest.match(/^version:\s*(.+)$/m) || [])[1];
const workflowVersion = (workflowManifest.match(/^version:\s*(.+)$/m) || [])[1];

if (!suiteVersion || !workflowVersion || suiteVersion !== workflowVersion) {
  errors.push(`版本不一致：SUITE-MANIFEST=${suiteVersion || "缺失"}，workflow.manifest=${workflowVersion || "缺失"}`);
}

const skillsBlock = suiteManifest.split("shared_resources:")[0];
const skills = [...skillsBlock.matchAll(/^  - ([a-z0-9-]+)$/gm)].map((match) => match[1]);
if (skills.length === 0) errors.push("SUITE-MANIFEST.yaml 未声明任何 Skill。");

for (const skill of skills) {
  const skillFile = `${skill}/SKILL.md`;
  const agentFile = `${skill}/agents/openai.yaml`;
  const skillContent = read(skillFile);
  const agentContent = read(agentFile);
  if (!/^---\nname: [a-z0-9-]+\ndescription: .+\n---/m.test(skillContent)) {
    errors.push(`${skillFile} 的 frontmatter 缺少合法 name 或 description。`);
  }
  if (!/^interface:\n  display_name: .+\n  short_description: .+/m.test(agentContent)) {
    errors.push(`${agentFile} 缺少 display_name 或 short_description。`);
  }
  if (!new RegExp(`^  ${skill}:`, "m").test(read("shared/workflow/skills.manifest.yaml"))) {
    errors.push(`skills.manifest.yaml 未声明 ${skill}。`);
  }
}

[
  "shared/prototype-resources/prototype-management.md",
  "shared/workflow/AGENT-ONBOARDING.md",
  "shared/workflow/START-HERE.md",
  "shared/workflow/PRODUCT-DESIGN-PROTOCOL.md",
  "shared/workflow/skills.manifest.yaml",
  "shared/workflow/SUITE-RESOURCE-RESOLUTION.md",
  "shared/workflow/ITERATION-VERSION-LAYOUT.md",
  "shared/tools/create-freeze-snapshot.js",
].forEach(requireFile);

const resolutionGuide = read("shared/workflow/SUITE-RESOURCE-RESOLUTION.md");
if (!resolutionGuide.includes("{resources_root}") || !resolutionGuide.includes("skills/shared")) {
  errors.push("资源定位契约必须说明 {resources_root} 和构建包中的 skills/shared 路径。");
}

for (const skill of skills) {
  const skillContent = read(`${skill}/SKILL.md`);
  if (!skillContent.includes("SUITE-RESOURCE-RESOLUTION.md")) {
    errors.push(`${skill}/SKILL.md 未声明套件资源定位契约。`);
  }
  if (/node \.\.\/shared\//.test(skillContent) || /node \.\.\/scripts\//.test(skillContent)) {
    errors.push(`${skill}/SKILL.md 仍使用依赖当前工作目录的 Node 相对路径。`);
  }
}

const obsoletePrototypePath = "product-prototypes/docs/prototype-management.md";
for (const file of walk(path.join(suiteRoot, "shared"))) {
  if (!file.endsWith(".md") && !file.endsWith(".yaml")) continue;
  if (fs.readFileSync(file, "utf8").includes(obsoletePrototypePath)) {
    errors.push(`仍引用已废弃的原型管理路径：${path.relative(suiteRoot, file)}`);
  }
}

const packageRoot = fs.mkdtempSync(path.join(os.tmpdir(), "product-design-suite-package-"));
const packageOutput = path.join(packageRoot, "generic");
run(process.execPath, [path.join(suiteRoot, "scripts/build-runtime-package.js"), "--runtime", "generic", "--output", packageOutput]);
[
  "SUITE-MANIFEST.yaml",
  "skills/shared/workflow/SUITE-RESOURCE-RESOLUTION.md",
  "skills/shared/tools/validate-skill-suite.js",
].forEach((relativePath) => {
  if (!fs.existsSync(path.join(packageOutput, relativePath))) {
    errors.push(`构建包缺少文件：${relativePath}`);
  }
});

const workspaceRoot = path.join(packageRoot, "workspace");
run(process.execPath, [path.join(packageOutput, "skills/scripts/init-product-design-workspace.js"), workspaceRoot, "--name", "validation-workspace"]);
[
  "product-design.workspace.yaml",
  "product-fact-source/index.md",
  "requirements/pending-change-register.md",
  "product-prototypes/shared/prototype-runtime.js",
  "requirements/iterations/.template/README.md",
  "product-prototypes/iterations/.template/README.md",
].forEach((relativePath) => {
  if (!fs.existsSync(path.join(workspaceRoot, relativePath))) {
    errors.push(`初始化工作区缺少文件：${relativePath}`);
  }
});

const iterationRoot = path.join(workspaceRoot, "requirements/iterations/validation-iteration");
const prototypeRoot = path.join(workspaceRoot, "product-prototypes/iterations/validation-iteration");
fs.mkdirSync(path.join(iterationRoot, "working/surfaces/admin"), { recursive: true });
fs.mkdirSync(path.join(prototypeRoot, "working/admin"), { recursive: true });
fs.writeFileSync(path.join(iterationRoot, "working/surfaces/admin/prd.md"), "# 验证 PRD\n");
fs.writeFileSync(path.join(iterationRoot, "state.md"), "# 状态\n");
fs.writeFileSync(path.join(iterationRoot, "change-log.md"), "# 修改记录\n");
fs.writeFileSync(path.join(prototypeRoot, "working/admin/index.html"), "<!doctype html><title>验证原型</title>\n");
run(process.execPath, [path.join(packageOutput, "skills/shared/tools/create-freeze-snapshot.js"), iterationRoot, prototypeRoot, "v0.1-review.1"]);
[
  "requirements/iterations/validation-iteration/releases/v0.1-review.1/snapshot-manifest.json",
  "requirements/iterations/validation-iteration/releases/v0.1-review.1/surfaces/admin/prd.md",
  "product-prototypes/iterations/validation-iteration/releases/v0.1-review.1/snapshot-manifest.json",
  "product-prototypes/iterations/validation-iteration/releases/v0.1-review.1/admin/index.html",
].forEach((relativePath) => {
  if (!fs.existsSync(path.join(workspaceRoot, relativePath))) errors.push(`冻结快照缺少文件：${relativePath}`);
});
const validationDelivery = path.join(workspaceRoot, "reviews/multica/pending/validation-iteration/delivery/v0.1-review.1");
fs.mkdirSync(validationDelivery, { recursive: true });
fs.writeFileSync(path.join(validationDelivery, "multica-review-package.md"), "# 验证评审包\n\n> **Multica 请从本文件开始。**\n");
fs.writeFileSync(path.join(validationDelivery, "package-manifest.json"), `${JSON.stringify({ schema_version: 1, entrypoint: "multica-review-package.md", files: [] })}\n`);
const validationFreeze = path.join(iterationRoot, "freeze-record.md");
fs.writeFileSync(validationFreeze, "# 冻结记录\n\n| 快照清单哈希 | validation-hash |\n");
run(process.execPath, [
  path.join(packageOutput, "skills/shared/tools/verify-freeze.js"),
  validationFreeze,
  validationDelivery,
  path.join(iterationRoot, "releases/v0.1-review.1"),
  path.join(prototypeRoot, "releases/v0.1-review.1"),
]);
fs.rmSync(packageRoot, { recursive: true, force: true });

if (errors.length > 0) {
  console.error(`产品设计 Skill 套件校验失败（${errors.length} 项）：`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`产品设计 Skill 套件校验通过：${skills.length} 个 Skill，版本 ${suiteVersion}。`);
