#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

function fail(message) {
  console.error(`错误：${message}`);
  process.exit(2);
}

const args = process.argv.slice(2);
const runtimeIndex = args.indexOf("--runtime");
const outputIndex = args.indexOf("--output");
if (runtimeIndex < 0 || outputIndex < 0) fail("用法：node build-runtime-package.js --runtime <generic|codex|hermes|workbuddy|claude-code> --output <不存在的目录>");

const runtime = args[runtimeIndex + 1];
const output = args[outputIndex + 1] && path.resolve(args[outputIndex + 1]);
const supportedRuntimes = new Set(["generic", "codex", "hermes", "workbuddy", "claude-code"]);
if (!supportedRuntimes.has(runtime)) fail(`不支持的运行时：${runtime}`);
if (!output) fail("--output 缺少目标目录。");
if (fs.existsSync(output)) fail(`目标目录已存在：${output}`);

const suiteRoot = path.resolve(__dirname, "..");
const manifest = fs.readFileSync(path.join(suiteRoot, "SUITE-MANIFEST.yaml"), "utf8");
const skillNames = [...manifest.split("shared_resources:")[0].matchAll(/^  - ([a-z0-9-]+)$/gm)].map((match) => match[1]);
if (skillNames.length === 0) fail("无法从 SUITE-MANIFEST.yaml 读取 Skill 清单。");

const skillRoot = path.join(output, "skills");
fs.mkdirSync(skillRoot, { recursive: true });
for (const skillName of skillNames) fs.cpSync(path.join(suiteRoot, skillName), path.join(skillRoot, skillName), { recursive: true });
fs.cpSync(path.join(suiteRoot, "shared"), path.join(skillRoot, "shared"), { recursive: true });
fs.cpSync(path.join(suiteRoot, "scripts"), path.join(skillRoot, "scripts"), { recursive: true });
fs.copyFileSync(path.join(suiteRoot, "SUITE-MANIFEST.yaml"), path.join(output, "SUITE-MANIFEST.yaml"));
fs.copyFileSync(path.join(suiteRoot, "README.md"), path.join(output, "README.md"));

if (runtime === "claude-code") {
  const pluginDir = path.join(output, ".claude-plugin");
  fs.mkdirSync(pluginDir);
  fs.writeFileSync(path.join(pluginDir, "plugin.json"), `${JSON.stringify({
    name: "product-design-skill-suite",
    version: (manifest.match(/^version:\s*(.+)$/m) || [])[1] || "0.7",
    description: "中文产品设计工作流：需求、PRD、原型、冻结与事实源维护",
  }, null, 2)}\n`);
}

console.log(`已生成 ${runtime} 分发包：${output}`);
