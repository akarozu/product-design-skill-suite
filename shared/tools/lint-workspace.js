#!/usr/bin/env node
/**
 * lint-workspace.js —— 工作区校验唯一入口（三层校验总调度）
 *
 * 为什么存在：事实层、规范层与原型边界分属三个校验脚本，冻结/交付前若靠人记，就会漏跑其中一层。
 * 本脚本**不重复实现任何校验逻辑**，只按顺序调用同目录下的三个脚本、透传输出、汇总结论，
 * 让「一次调用 = 一个结论 = 一个退出码」。
 *
 * 用法：
 *   node lint-workspace.js <项目工作区路径>
 *   node lint-workspace.js --workspace <项目工作区路径>
 *   node lint-workspace.js --only fact|ui|prototype <项目工作区路径>   # 只跑其中一层（排障用）
 *   node lint-workspace.js --help
 *
 * 退出码：
 *   0  三层均通过（含「规范层尚未建立」这一合法状态）
 *   1  任一层存在 error → 不得冻结/交付，先修复
 *   2  参数或工作区路径有误（含事实层不适用——通常是路径给错）
 */

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const CHECKS = [
  {
    key: "fact",
    label: "事实层",
    script: "lint-product-fact-source.js",
    target: "product-fact-source",
    scope: "事实卡、来源、确认依据与混层检查",
  },
  {
    key: "ui",
    label: "规范层",
    script: "lint-ui-system.js",
    target: "ui-system",
    scope: "UIS 规则命名、唯一性、状态取值与计数一致",
  },
  {
    key: "prototype",
    label: "原型边界",
    script: "check-prototype-boundary.js",
    target: "product-prototypes",
    scope: "基线只读指纹与未生效迭代原型路径声明",
  },
];

function usage() {
  console.log("用法：node lint-workspace.js <项目工作区路径>");
  console.log("      node lint-workspace.js --workspace <项目工作区路径>");
  console.log("      node lint-workspace.js --only fact|ui <项目工作区路径>");
  console.log("");
  console.log("依次运行事实层、规范层 lint 与原型边界校验，汇总结论与退出码：");
  console.log("  0 = 通过（含规范层未建立）；1 = 存在 error；2 = 参数或路径有误");
}

function parseArgs(args) {
  if (args.length === 1 && ["--help", "-h"].includes(args[0])) {
    usage();
    process.exit(0);
  }

  let only = null;
  const rest = [];
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--workspace") {
      rest.push(args[index + 1]);
      index += 1;
      continue;
    }
    if (arg === "--only") {
      only = args[index + 1];
      index += 1;
      continue;
    }
    if (!arg.startsWith("-")) rest.push(arg);
  }

  if (only && !["fact", "ui", "prototype"].includes(only)) {
    console.error(`未知的 --only 取值："${only}"；应为 fact、ui 或 prototype。`);
    process.exit(2);
  }

  if (rest.length !== 1 || !rest[0]) {
    usage();
    process.exit(2);
  }

  return { workspaceRoot: path.resolve(rest[0]), only };
}

const { workspaceRoot, only } = parseArgs(process.argv.slice(2));

// 工作区路径先自检：给错路径却"全绿"，是最坏的一种假通过。
if (!fs.existsSync(workspaceRoot) || !fs.statSync(workspaceRoot).isDirectory()) {
  console.error(`项目工作区路径无效（不存在或不是目录）：${workspaceRoot}`);
  process.exit(2);
}

function runCheck(check) {
  const scriptPath = path.join(__dirname, check.script);
  if (!fs.existsSync(scriptPath)) {
    console.log(`[error] 缺少校验脚本：${scriptPath}（安装不完整）。`);
    return { status: "crash", code: 2 };
  }

  console.log("");
  console.log(`── ${check.label}｜${check.target}/ ── ${check.scope}`);

  const result = spawnSync(process.execPath, [scriptPath, workspaceRoot], {
    stdio: "inherit",
  });

  if (result.error) {
    console.log(`[error] 无法执行 ${check.script}：${result.error.message}`);
    return { status: "crash", code: 2 };
  }

  // 退出码语义由被调脚本定义：0 通过；1 存在 error；2 参数/路径问题（视为该层不适用）。
  if (result.status === 0) return { status: "pass", code: 0 };
  if (result.status === 1) return { status: "fail", code: 1 };
  return { status: "skip", code: result.status };
}

const selected = only ? CHECKS.filter((check) => check.key === only) : CHECKS;
const results = selected.map((check) => ({ check, ...runCheck(check) }));
const passed = results.filter((item) => item.status === "pass");
const failed = results.filter((item) => item.status === "fail" || item.status === "crash");
const skipped = results.filter((item) => item.status === "skip");

const MARK = { pass: "通过", fail: "不通过", skip: "不适用", crash: "执行失败" };

console.log("");
console.log("==================== 工作区校验汇总 ====================");
console.log(`工作区：${workspaceRoot}`);
for (const item of results) {
  const dirExists = fs.existsSync(path.join(workspaceRoot, item.check.target));
  const suffix =
    item.status === "fail"
      ? "（存在 error，见上方明细）"
      : item.status === "crash"
        ? "（脚本无法执行）"
        : !dirExists
          ? item.check.key === "ui"
            ? "（目录未建立，属合法状态）"
            : "（目录不存在 → 视为路径错误）"
          : "";
  console.log(`${item.check.label}｜${item.check.target}/  → ${MARK[item.status]}${suffix}`);
}
console.log("-------------------------------------------------------");

// fail-closed：事实源是正式工作区的必备资产，缺它通常意味着路径给错或工作区不完整，
// 不能与「规范层未建立」同样放过（后者才是契约认可的合法状态）。
const factMissing = results.find((item) => item.check.key === "fact" && item.status === "skip");

if (failed.length > 0) {
  console.log(`结论：未通过（${failed.map((item) => item.check.label).join("、")}存在 error）→ 不得冻结/交付，先修复后重跑。`);
  process.exit(1);
}

if (factMissing) {
  console.log("结论：未通过 → 未找到 product-fact-source/：工作区路径可能给错，或该工作区没有事实源（冻结场景不允许）。");
  console.log(`       如确为探索型工作区、只需校验规范层，请显式运行 --only ui <工作区>。`);
  process.exit(2);
}

if (skipped.length > 0) {
  console.log(`结论：通过，但以下层未参与校验：${skipped.map((item) => item.check.label).join("、")}（请确认是有意为之）。`);
  process.exit(0);
}

console.log(`结论：通过（${only ? "已选层" : "三层"}均无 error）→ 可继续冻结/交付。`);
process.exit(0);
