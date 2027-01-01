#!/usr/bin/env node
/**
 * check-prototype-boundary.js —— 原型基线只读与迭代路径声明校验
 *
 * 为什么存在：套件早已规定「未确认生效的迭代原型不得回写 baseline/」，但只靠文档约束挡不住
 * 「用户字面要求合并到基线 + 备份/回归全绿 = 自我合理化」的越界。本脚本把规则变成可判定门禁：
 *
 *   1. 基线指纹：product-prototypes/baseline/.baseline-lock.json 记录迭代开工前 baseline/ 内
 *      全部文件的 SHA-256；阶段 2/3 逐文件比对，任何新增/删除/改动即判违规。
 *      --init 在迭代开工前建立指纹（已有指纹不覆盖）；阶段 6 生效回写后用 --refresh 刷新。
 *   2. 路径声明：未生效迭代的 PRD 与原型 README 中，「原型路径 / 本地根路径 / 原型目录」等
 *      当前工作稿声明不得指向 product-prototypes/baseline/（历史叙述与「引用基线」不拦）。
 *
 * 用法：
 *   node check-prototype-boundary.js <项目工作区路径> [--init|--refresh] [--quiet]
 *
 * 退出码：
 *   0  通过（无路径违规且基线指纹一致；无指纹时输出 INFO 并仅执行路径声明检查）
 *   1  检测到基线越界或路径声明违规 → 不得通过阶段 2/3 门禁
 *   2  参数或工作区路径有误
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const LOCK_NAME = ".baseline-lock.json";
const DECLARATION_RE = /^\|\s*(原型路径|本地根路径|原型目录|原型根路径|当前原型路径|当前工作稿)\s*\|\s*(.+?)\s*\|/;
const BASELINE_REF_RE = /(product-prototypes\/baseline\/|`baseline\/|\(baseline\/)/;
const EFFECTIVE_RE = /\|\s*(交付状态|产物成熟度|分发状态)\s*\|\s*[^\n]*(effective|已生效)/i;

function fail(message, code = 2) {
  console.error(`错误：${message}`);
  process.exit(code);
}

function usage() {
  console.log("用法：node check-prototype-boundary.js <项目工作区路径> [--init|--refresh] [--quiet]");
  console.log("  --init     建立基线指纹（已有指纹时拒绝覆盖，防止静默放行）；阶段 2 开工前执行");
  console.log("  --refresh  刷新基线指纹；仅阶段 6 生效回写后执行");
  console.log("  --quiet    只输出违规与结论行");
}

const args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h")) {
  usage();
  process.exit(0);
}
const mode = args.includes("--init") ? "init" : args.includes("--refresh") ? "refresh" : "check";
if (mode === "init" && args.includes("--refresh")) fail("--init 与 --refresh 互斥。");
const quiet = args.includes("--quiet");
const positional = args.filter((a) => !a.startsWith("--"));
if (positional.length !== 1) {
  usage();
  process.exit(2);
}
const workspaceRoot = path.resolve(positional[0]);
const baselineDir = path.join(workspaceRoot, "product-prototypes", "baseline");
const lockFile = path.join(baselineDir, LOCK_NAME);
if (!fs.existsSync(workspaceRoot) || !fs.statSync(workspaceRoot).isDirectory()) fail(`工作区路径无效：${workspaceRoot}`);
if (!fs.existsSync(path.join(workspaceRoot, "product-prototypes"))) fail(`未找到 product-prototypes/：${workspaceRoot}`);
if (!fs.existsSync(baselineDir)) fs.mkdirSync(baselineDir, { recursive: true });

const log = (line) => { if (!quiet) console.log(line); };

function sha256(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function baselineFiles() {
  if (!fs.existsSync(baselineDir)) return {};
  const result = {};
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(abs);
      } else if (entry.isFile()) {
        const rel = path.relative(baselineDir, abs).split(path.sep).join("/");
        if (rel === LOCK_NAME) continue;
        result[rel] = sha256(abs);
      }
    }
  }
  walk(baselineDir);
  return result;
}

function readText(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
}

function writeLock() {
  const payload = {
    schema_version: 1,
    created_at: new Date().toISOString(),
    note: "由 check-prototype-boundary.js 生成；迭代生效前 baseline/ 只读，阶段 6 回写后运行 --refresh。",
    files: baselineFiles(),
  };
  fs.writeFileSync(lockFile, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  console.log(`已写入基线指纹：${lockFile}（${Object.keys(payload.files).length} 个文件）`);
  process.exit(0);
}

if (mode === "init") {
  if (fs.existsSync(lockFile)) fail(`基线指纹已存在：${lockFile}。如需阶段 6 回写后更新，请用 --refresh。`, 1);
  writeLock();
}
if (mode === "refresh") writeLock();

const errors = [];

// 判据 1：基线指纹（存在锁文件时逐文件比对）
if (fs.existsSync(lockFile)) {
  let lock;
  try {
    lock = JSON.parse(fs.readFileSync(lockFile, "utf8"));
    if (!lock.files || typeof lock.files !== "object") throw new Error("缺少 files 映射");
  } catch (e) {
    errors.push(`基线指纹文件损坏：${lockFile}（${e.message}）；请用 --refresh 重建前先人工核对基线。`);
  }
  if (lock) {
    const live = baselineFiles();
    const before = Object.keys(lock.files).sort();
    const after = Object.keys(live).sort();
    for (const rel of before) {
      if (!(rel in live)) errors.push(`基线文件被删除：product-prototypes/baseline/${rel}`);
      else if (live[rel] !== lock.files[rel]) errors.push(`基线文件被改动：product-prototypes/baseline/${rel}`);
    }
    for (const rel of after) {
      if (!(rel in lock.files)) errors.push(`基线新增文件：product-prototypes/baseline/${rel}`);
    }
    log(`基线指纹比对：${before.length} 个基线文件${errors.length ? `，发现 ${errors.length} 项差异` : "，完全一致"}`);
  }
} else {
  log("INFO 未建立基线指纹：仅执行路径声明检查；迭代开工前请运行 --init 建立指纹。");
}

// 判据 2：未生效迭代的当前工作稿路径声明不得指向 baseline/
const iterationsDir = path.join(workspaceRoot, "requirements", "iterations");
const protoIterationsDir = path.join(workspaceRoot, "product-prototypes", "iterations");
let scanned = 0;
let skippedEffective = 0;

function declarationFiles(id) {
  const files = [];
  const reqIter = path.join(iterationsDir, id);
  const protoIter = path.join(protoIterationsDir, id);
  files.push(path.join(reqIter, "README.md"));
  files.push(path.join(protoIter, "README.md"));
  const surfacesDir = path.join(reqIter, "working", "surfaces");
  if (fs.existsSync(surfacesDir)) {
    for (const surface of fs.readdirSync(surfacesDir, { withFileTypes: true })) {
      if (surface.isDirectory()) files.push(path.join(surfacesDir, surface.name, "prd.md"));
    }
  }
  for (const legacy of ["admin-prd.md", "mobile-prd.md"]) {
    files.push(path.join(reqIter, "working", legacy));
  }
  return files.filter((f) => fs.existsSync(f));
}

function isEffective(id) {
  const state = readText(path.join(iterationsDir, id, "state.md"));
  return EFFECTIVE_RE.test(state);
}

if (fs.existsSync(iterationsDir)) {
  for (const entry of fs.readdirSync(iterationsDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    const id = entry.name;
    if (isEffective(id)) { skippedEffective++; continue; }
    for (const file of declarationFiles(id)) {
      scanned++;
      const lines = readText(file).split(/\r?\n/);
      lines.forEach((line, index) => {
        const m = line.match(DECLARATION_RE);
        if (m && BASELINE_REF_RE.test(m[2])) {
          errors.push(
            `未生效迭代「${id}」把当前原型路径声明为基线：${path.relative(workspaceRoot, file)}:${index + 1} → ${line.trim()}` +
            `（应指向 product-prototypes/iterations/${id}/working/；若确需提前回写，先按总控停机表取得用户显式批准并记录偏离）`
          );
        }
      });
    }
  }
}
log(`路径声明检查：扫描 ${scanned} 份未生效迭代档案${skippedEffective ? `，跳过 ${skippedEffective} 份已生效迭代` : ""}`);

if (errors.length > 0) {
  console.error(`原型边界校验失败（${errors.length} 项）：`);
  errors.forEach((e) => console.error(`- ${e}`));
  console.error("结论：未确认生效的迭代原型不得回写 baseline/ → 不得通过阶段 2/3 门禁。");
  process.exit(1);
}
console.log("原型边界校验通过：基线只读，迭代原型路径声明一致。");
process.exit(0);
