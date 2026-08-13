#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

function fail(message) {
  console.error(`错误：${message}`);
  process.exit(2);
}

const [prdArg, prototypeArg] = process.argv.slice(2);
if (!prdArg || !prototypeArg) fail("用法：node check-prd-prototype-ids.js <PRD 文件> <原型目录>");

const prdPath = path.resolve(prdArg);
const prototypeRoot = path.resolve(prototypeArg);
if (!fs.existsSync(prdPath)) fail(`PRD 不存在：${prdPath}`);
if (!fs.existsSync(prototypeRoot)) fail(`原型目录不存在：${prototypeRoot}`);

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(target);
    return entry.isFile() && /\.(html|md|js)$/i.test(entry.name) ? [target] : [];
  });
}

function ids(content, pattern) {
  return new Set(content.match(pattern) || []);
}

const prd = fs.readFileSync(prdPath, "utf8");
const required = ids(prd, /\b(?:PAGE|FIELD|ACT|STATE|STEP)-[A-Za-z0-9-]+\b/g);
const prototypeText = walk(prototypeRoot).map((file) => fs.readFileSync(file, "utf8")).join("\n");
const actual = ids(prototypeText, /\b(?:PAGE|FIELD|ACT|STATE|STEP)-[A-Za-z0-9-]+\b/g);
const missing = [...required].filter((id) => !actual.has(id));

console.log(`PRD 稳定 ID：${required.size}；原型识别到：${actual.size}。`);
if (missing.length > 0) {
  console.error(`原型缺少 ${missing.length} 个 PRD 稳定 ID：${missing.join(", ")}`);
  process.exit(1);
}
console.log("PRD 与原型稳定 ID 覆盖检查通过。");
