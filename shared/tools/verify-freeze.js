#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

function fail(message) {
  console.error(`错误：${message}`);
  process.exit(2);
}

const [freezeArg, deliveryArg] = process.argv.slice(2);
if (!freezeArg || !deliveryArg) fail("用法：node verify-freeze.js <freeze-record.md> <delivery 目录>");

const freezePath = path.resolve(freezeArg);
const deliveryRoot = path.resolve(deliveryArg);
if (!fs.existsSync(freezePath)) fail(`冻结记录不存在：${freezePath}`);
if (!fs.existsSync(deliveryRoot)) fail(`交付目录不存在：${deliveryRoot}`);

const errors = [];
const freeze = fs.readFileSync(freezePath, "utf8");
for (const name of ["multica-review-package.md", "delivery-manifest.md"]) {
  if (!fs.existsSync(path.join(deliveryRoot, name))) errors.push(`交付目录缺少 ${name}`);
}
if (/\{version\}|\{iteration-id\}|\{REQ-ID\}/.test(freeze)) errors.push("冻结记录仍含未替换的占位符。");
if (!/快照清单哈希\s*\|\s*[^|\s]/.test(freeze)) errors.push("冻结记录缺少快照清单哈希。");
const reviewPackage = path.join(deliveryRoot, "multica-review-package.md");
if (fs.existsSync(reviewPackage) && /\]\(\/Users\/|`\/Users\//.test(fs.readFileSync(reviewPackage, "utf8"))) {
  errors.push("评审入口包含作者本机绝对路径。");
}

if (errors.length > 0) {
  console.error(`冻结校验失败（${errors.length} 项）：`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}
console.log("冻结与交付包基础校验通过。");
