#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

// 规则文件与允许的 ID 前缀一一对应；出现跨文件前缀记为 error。
const RULE_FILES = {
  "design-tokens.md": "TOKEN",
  "page-patterns.md": "PAGE",
  "component-patterns.md": "COMP",
  "interaction-patterns.md": "INT",
  "prototype-rules.md": "PROTO",
};

const COUNTED_STATUSES = ["已生效", "待确认", "待补充"];
const STATUSES = [...COUNTED_STATUSES, "deprecated"];

// 定义行：规则 ID 必须是首列单元格。
const DEF_LINE = /^\|\s*`(UIS-[A-Z]+-\d{2})`\s*\|/;

function usage() {
  console.log("用法：node lint-ui-system.js <项目工作区路径>");
  console.log("      node lint-ui-system.js --workspace <项目工作区路径>");
  console.log("      node lint-ui-system.js --ui-root <ui-system 目录路径>");
}

function parseArgs(args) {
  if (args.length === 1 && !args[0].startsWith("-")) {
    const workspaceRoot = path.resolve(args[0]);
    return { workspaceRoot, uiRoot: path.join(workspaceRoot, "ui-system") };
  }

  if (args.length === 2 && args[0] === "--workspace") {
    const workspaceRoot = path.resolve(args[1]);
    return { workspaceRoot, uiRoot: path.join(workspaceRoot, "ui-system") };
  }

  if (args.length === 2 && args[0] === "--ui-root") {
    const uiRoot = path.resolve(args[1]);
    return { workspaceRoot: path.dirname(uiRoot), uiRoot };
  }

  if (args.length === 1 && ["--help", "-h"].includes(args[0])) {
    usage();
    process.exit(0);
  }

  usage();
  process.exit(2);
}

const { workspaceRoot, uiRoot } = parseArgs(process.argv.slice(2));

function rel(file) {
  return path.relative(workspaceRoot, file);
}

function cellsOf(line) {
  const parts = line.split("|");
  parts.shift();
  parts.pop();
  return parts.map((cell) => cell.trim());
}

function statusOf(line) {
  const cells = cellsOf(line);
  return cells.length ? cells[cells.length - 1] : "";
}

function newRow(id, file) {
  return { id, file, status: null };
}

function main() {
  if (!fs.existsSync(uiRoot)) {
    console.log(`UI system lint: 0 error(s), 0 warning(s)`);
    console.log(`[info] 尚未建立 ui-system/（合法状态）：${uiRoot}`);
    console.log("按 product-ui-system 的产出物契约建立后，本工具校验命名、唯一性、状态取值与计数一致。");
    return;
  }

  const issues = [];
  const stats = new Map();
  const definedIds = new Map();
  const presentFiles = [];

  for (const fileName of Object.keys(RULE_FILES)) {
    const file = path.join(uiRoot, fileName);
    // 契约允许按需求取舍规则文件，因此缺文件本身不报错；
    // 只有 README 索引声明了该文件却不存在时才提示（见下方索引校验）。
    if (!fs.existsSync(file)) continue;
    presentFiles.push(fileName);
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    const expectedPrefix = RULE_FILES[fileName];
    const counts = { 已生效: 0, 待确认: 0, 待补充: 0, deprecated: 0 };
    let inTemplateBlock = false;

    for (const line of lines) {
      // 跳过 ```text 代码块内的示意行，避免把格式样例当成真实规则
      if (/^\s*```/.test(line)) {
        inTemplateBlock = !inTemplateBlock;
        continue;
      }
      if (inTemplateBlock) continue;

      const match = line.match(DEF_LINE);
      if (!match) continue;

      const id = match[1];

      const prefix = id.split("-")[1];
      if (prefix !== expectedPrefix) {
        issues.push({
          level: "error",
          file,
          message: `规则前缀与文件不符：${id} 应为 UIS-${expectedPrefix}-nn。`,
        });
      }

      if (definedIds.has(id)) {
        issues.push({
          level: "error",
          file,
          message: `规则 ID 重复定义：${id}（另一处在 ${rel(definedIds.get(id))}）。`,
        });
      } else {
        definedIds.set(id, file);
      }

      const cells = cellsOf(line);
      if (cells.length < 4) {
        issues.push({
          level: "warning",
          file,
          message: `规则 ${id} 列数不足，无法校验依据与状态（当前 ${cells.length} 列）。`,
        });
      }

      const status = statusOf(line);
      if (!STATUSES.includes(status)) {
        issues.push({
          level: "error",
          file,
          message: `规则 ${id} 状态取值非法："${status}"；应为 ${STATUSES.join(" / ")}。`,
        });
      } else {
        counts[status] += 1;
      }

      const evidence = cells.length >= 2 ? cells[cells.length - 2] : "";
      if (!evidence || /^[{|]/.test(evidence) || !evidence.replace(/[`\s]/g, "")) {
        issues.push({ level: "warning", file, message: `规则 ${id} 缺少依据列取值。` });
      }
    }

    // 空规则文件属正常状态（按需求取舍），不产生告警。
    stats.set(fileName, counts);
  }

  // 目录已建立但尚未登记任何规则：属合法状态，不产生噪音告警
  if (presentFiles.length === 0) {
    console.log("UI system lint: 0 error(s), 0 warning(s)");
    console.log(`[info] ui-system/ 已建立但尚未登记规则（合法状态）：${rel(uiRoot)}`);
    console.log("按 product-ui-system 的产出物契约登记规则后，本工具校验命名、唯一性、状态取值与计数一致。");
    return;
  }

  // README 索引计数校验
  const readmePath = path.join(uiRoot, "README.md");
  if (fs.existsSync(readmePath)) {
    const readme = fs.readFileSync(readmePath, "utf8");
    for (const [fileName, counts] of stats) {
      const row = readme
        .split(/\r?\n/)
        .find((line) => line.includes(`\`${fileName}\``) && /\d+\s*\/\s*\d+\s*\/\s*\d+/.test(line));
      if (!row) {
        issues.push({
          level: "warning",
          file: readmePath,
          message: `规则索引未列出 ${fileName} 的计数行（格式：已生效 / 待确认 / 待补充）。`,
        });
        continue;
      }
      const [, ok, pending, todo] = row.match(/(\d+)\s*\/\s*(\d+)\s*\/\s*(\d+)/);
      const actual = [counts["已生效"], counts["待确认"], counts["待补充"]];
      const stated = [Number(ok), Number(pending), Number(todo)];
      if (actual.join("/") !== stated.join("/")) {
        issues.push({
          level: "error",
          file: readmePath,
          message: `${fileName} 计数与文件实际不一致：README ${stated.join(" / ")}，实际 ${actual.join(" / ")}。`,
        });
      }
    }
  } else {
    issues.push({ level: "warning", file: readmePath, message: "缺少 ui-system/README.md（规则索引与边界说明）。" });
  }

  // 索引声明了某规则文件，但文件不存在 → 索引与文件漂移
  if (fs.existsSync(readmePath)) {
    const readme = fs.readFileSync(readmePath, "utf8");
    for (const fileName of Object.keys(RULE_FILES)) {
      if (presentFiles.includes(fileName)) continue;
      const pattern = new RegExp(`\\|\\s*\`${fileName.replace(".", "\\.")}\`\\s*\\|`);
      const row = readme.split(/\r?\n/).find((line) => pattern.test(line));
      // 仅当索引行按规则索引格式给出计数（x / y / z）时才视为漂移；
      // 初始化生成的说明表不含计数列，不应触发。
      if (row && /\d+\s*\/\s*\d+\s*\/\s*\d+/.test(row)) {
        issues.push({
          level: "warning",
          file: readmePath,
          message: `规则索引声明了 ${fileName} 并给出计数，但该文件不存在。`,
        });
      }
    }
  }

  // change-log 规则数量表校验
  const logPath = path.join(uiRoot, "change-log.md");
  if (fs.existsSync(logPath)) {
    const log = fs.readFileSync(logPath, "utf8");
    let total = [0, 0, 0];
    for (const [fileName, counts] of stats) {
      const actual = [counts["已生效"], counts["待确认"], counts["待补充"]];
      total = total.map((value, index) => value + actual[index]);
      const row = log
        .split(/\r?\n/)
        .find((line) => new RegExp(`^\\|\\s*\`${fileName.replace(".", "\\.")}\`\\s*\\|`).test(line));
      if (!row) {
        issues.push({ level: "warning", file: logPath, message: `change-log 缺少 ${fileName} 的规则数量行。` });
        continue;
      }
      const stated = row.split("|").map((cell) => cell.trim()).filter((cell, index, all) => index > 0 && index < all.length - 1);
      const numbers = stated.slice(1).map(Number);
      if (numbers.length < 3 || numbers.slice(0, 3).join("/") !== actual.join("/")) {
        issues.push({
          level: "error",
          file: logPath,
          message: `change-log 中 ${fileName} 计数与实际不一致：记录 ${numbers.slice(0, 3).join(" / ")}，实际 ${actual.join(" / ")}。`,
        });
      }
    }
    const totalRow = log.split(/\r?\n/).find((line) => /^\|\s*合计\s*\|/.test(line));
    if (totalRow) {
      const numbers = totalRow.split("|").map((cell) => cell.trim()).filter(Boolean).slice(1).map(Number);
      if (numbers.length >= 3 && numbers.slice(0, 3).join("/") !== total.join("/")) {
        issues.push({
          level: "error",
          file: logPath,
          message: `change-log 合计与实际不一致：记录 ${numbers.slice(0, 3).join(" / ")}，实际 ${total.join(" / ")}。`,
        });
      }
    } else {
      issues.push({ level: "warning", file: logPath, message: "change-log 缺少「合计」行。" });
    }
  } else {
    issues.push({ level: "warning", file: logPath, message: "缺少 ui-system/change-log.md（变更与计数记录）。" });
  }

  const errors = issues.filter((issue) => issue.level === "error");
  const warnings = issues.filter((issue) => issue.level === "warning");

  console.log(`UI system lint: ${errors.length} error(s), ${warnings.length} warning(s)`);
  for (const issue of issues) {
    console.log(`[${issue.level}] ${rel(issue.file)} - ${issue.message}`);
  }

  if (stats.size) {
    const summary = [...stats.entries()]
      .map(([fileName, counts]) => `${fileName} ${counts["已生效"]}/${counts["待确认"]}/${counts["待补充"]}${counts.deprecated ? ` (+${counts.deprecated} deprecated)` : ""}`)
      .join("；");
    console.log(`规则统计：${summary}`);
    console.log(`已定义规则 ID 共 ${definedIds.size} 条，文件 ${presentFiles.length} 个。`);
  }

  if (errors.length > 0) process.exit(1);
}

main();
