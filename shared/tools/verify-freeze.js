#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

function fail(message) {
  console.error(`错误：${message}`);
  process.exit(2);
}

const [freezeArg, deliveryArg, requirementSnapshotArg, prototypeSnapshotArg] = process.argv.slice(2);
if (!freezeArg || !deliveryArg || !requirementSnapshotArg) fail("用法：node verify-freeze.js <freeze-record.md> <delivery目录> <需求快照目录> [原型快照目录]");

const freezePath = path.resolve(freezeArg);
const deliveryRoot = path.resolve(deliveryArg);
const requirementSnapshot = path.resolve(requirementSnapshotArg);
const prototypeSnapshot = prototypeSnapshotArg && path.resolve(prototypeSnapshotArg);
if (!fs.existsSync(freezePath)) fail(`冻结记录不存在：${freezePath}`);
if (!fs.existsSync(deliveryRoot)) fail(`交付目录不存在：${deliveryRoot}`);
if (!fs.existsSync(requirementSnapshot)) fail(`需求快照目录不存在：${requirementSnapshot}`);
if (prototypeSnapshot && !fs.existsSync(prototypeSnapshot)) fail(`原型快照目录不存在：${prototypeSnapshot}`);

const errors = [];
const freeze = fs.readFileSync(freezePath, "utf8");
for (const name of ["hotline-review-package.md", "package-manifest.json"]) {
  if (!fs.existsSync(path.join(deliveryRoot, name))) errors.push(`交付目录缺少 ${name}`);
}
if (/\{version\}|\{iteration-id\}|\{REQ-ID\}/.test(freeze)) errors.push("冻结记录仍含未替换的占位符。");
if (!/快照清单哈希\s*\|\s*[^|\s]/.test(freeze)) errors.push("冻结记录缺少快照清单哈希。");
for (const snapshot of [requirementSnapshot, prototypeSnapshot].filter(Boolean)) {
  const manifest = path.join(snapshot, "snapshot-manifest.json");
  if (!fs.existsSync(manifest)) errors.push(`快照缺少 snapshot-manifest.json：${snapshot}`);
  else {
    try {
      const parsed = JSON.parse(fs.readFileSync(manifest, "utf8"));
      if (!parsed.version || !Array.isArray(parsed.files) || parsed.files.length === 0) errors.push(`快照清单不完整：${manifest}`);
    } catch {
      errors.push(`快照清单不是有效 JSON：${manifest}`);
    }
  }
}
const reviewPackage = path.join(deliveryRoot, "hotline-review-package.md");
if (fs.existsSync(reviewPackage) && /\]\(\/Users\/|`\/Users\//.test(fs.readFileSync(reviewPackage, "utf8"))) {
  errors.push("评审入口包含作者本机绝对路径。");
}
if (fs.existsSync(reviewPackage) && !fs.readFileSync(reviewPackage, "utf8").includes("Hotline 请从本文件开始")) {
  errors.push("评审入口未声明 Hotline 的唯一入口职责。");
}
const packageManifest = path.join(deliveryRoot, "package-manifest.json");
if (fs.existsSync(packageManifest)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(packageManifest, "utf8"));
    if (parsed.schema_version !== 1 || parsed.entrypoint !== "hotline-review-package.md" || !Array.isArray(parsed.files)) {
      errors.push("package-manifest.json 缺少 schema_version、entrypoint 或 files 契约。");
    }
    for (const file of parsed.files || []) {
      const rel = file && file.path;
      if (!rel) { errors.push("package-manifest.json 存在缺少 path 的文件条目。"); continue; }
      if (!fs.existsSync(path.join(deliveryRoot, rel))) errors.push(`package-manifest.json 声明的文件在交付目录中不存在：${rel}`);
    }
  } catch {
    errors.push("package-manifest.json 不是有效 JSON。");
  }
}

if (errors.length > 0) {
  console.error(`冻结校验失败（${errors.length} 项）：`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}
console.log("冻结与交付包基础校验通过。");
