#!/usr/bin/env node

const fs = require("fs");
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
].forEach(requireFile);

const obsoletePrototypePath = "product-prototypes/docs/prototype-management.md";
for (const file of walk(path.join(suiteRoot, "shared"))) {
  if (!file.endsWith(".md") && !file.endsWith(".yaml")) continue;
  if (fs.readFileSync(file, "utf8").includes(obsoletePrototypePath)) {
    errors.push(`仍引用已废弃的原型管理路径：${path.relative(suiteRoot, file)}`);
  }
}

if (errors.length > 0) {
  console.error(`产品设计 Skill 套件校验失败（${errors.length} 项）：`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`产品设计 Skill 套件校验通过：${skills.length} 个 Skill，版本 ${suiteVersion}。`);
