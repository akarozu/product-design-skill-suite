#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

function usage() {
  console.log("用法：node lint-product-fact-source.js <项目工作区路径>");
  console.log("      node lint-product-fact-source.js --workspace <项目工作区路径>");
  console.log("      node lint-product-fact-source.js --fact-root <产品事实源路径>");
}

function parseArgs(args) {
  if (args.length === 1 && !args[0].startsWith("-")) {
    const workspaceRoot = path.resolve(args[0]);
    return { workspaceRoot, factRoot: path.join(workspaceRoot, "product-fact-source") };
  }

  if (args.length === 2 && args[0] === "--workspace") {
    const workspaceRoot = path.resolve(args[1]);
    return { workspaceRoot, factRoot: path.join(workspaceRoot, "product-fact-source") };
  }

  if (args.length === 2 && args[0] === "--fact-root") {
    const factRoot = path.resolve(args[1]);
    return { workspaceRoot: path.dirname(factRoot), factRoot };
  }

  if (args.length === 1 && ["--help", "-h"].includes(args[0])) {
    usage();
    process.exit(0);
  }

  usage();
  process.exit(2);
}

const { workspaceRoot, factRoot } = parseArgs(process.argv.slice(2));

const ignoredDirs = new Set(["_templates"]);
const nonSubjectFiles = new Set([
  "README.md",
  "index.md",
  "fact-source-log.md",
  "gaps.md",
  "glossary.md",
  "naming-conventions.md",
  "object-registry.md",
  "domain-model.md",
]);

const metadataFields = [
  "事实卡 ID",
  "状态",
  "来源类型",
  "来源文件",
  "最近确认时间",
  "完整度",
  "维护记录",
];

const candidateRequiredSections = [
  "## 0. 批次元信息",
  "## 1. 来源与可信度",
  "## 2. 候选事实",
  "## 3. 领域模型候选",
  "## 4. 分批确认结论",
  "## 5. 冲突、缺口与未编译项",
];

const mixedLayerTerms = [
  "Multica 评审",
  "评审反馈",
  "待上线",
  "未生效",
  "需求草稿",
  "PRD 草稿",
  "原型草稿",
  "智能体推断",
  "AI 推断",
  "后续建议",
];

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (!ignoredDirs.has(entry.name)) files.push(...walk(full));
      continue;
    }

    if (entry.isFile() && entry.name.endsWith(".md")) files.push(full);
  }

  return files;
}

function rel(file) {
  return path.relative(workspaceRoot, file);
}

function isSubjectFactFile(file) {
  const relative = path.relative(factRoot, file);
  const base = path.basename(file);
  const top = relative.split(path.sep)[0];

  if (nonSubjectFiles.has(base)) return false;
  return ["product", "modules", "pages", "flows", "data-objects", "business-rules", "roles"].includes(top);
}

function isFactCardCandidate(file, content) {
  const base = path.basename(file);
  return /^(PAGE|FLOW|DATA|RULE|MOD|ROLE)-/.test(base) || content.includes("## 0. 元信息");
}

function isExtractionCandidate(file) {
  return path.relative(factRoot, file).split(path.sep)[0] === "extraction-candidates"
    && path.basename(file) !== "README.md";
}

function checkMarkdownLinks(file, content, issues) {
  const linkPattern = /\[[^\]]+\]\((?!https?:\/\/|mailto:|#)([^)]+)\)/g;
  let match;

  while ((match = linkPattern.exec(content))) {
    const rawTarget = match[1].trim().replace(/^<|>$/g, "");
    const targetPath = rawTarget.split("#")[0];
    if (!targetPath || targetPath.startsWith("/")) continue;

    const resolved = path.resolve(path.dirname(file), targetPath);
    if (!fs.existsSync(resolved)) {
      issues.push({
        level: "error",
        file,
        message: `Markdown 链接不存在：${rawTarget}`,
      });
    }
  }
}

function checkMetadata(file, content, issues) {
  if (!isFactCardCandidate(file, content)) return;

  if (!content.includes("## 0. 元信息")) {
    issues.push({
      level: "warning",
      file,
      message: "事实卡缺少 `## 0. 元信息`。",
    });
    return;
  }

  for (const field of metadataFields) {
    if (!content.includes(`| ${field} |`)) {
      issues.push({
        level: "warning",
        file,
        message: `元信息缺少字段：${field}`,
      });
    }
  }
}

function checkLayerMixing(file, content, issues) {
  if (!isSubjectFactFile(file)) return;

  for (const term of mixedLayerTerms) {
    if (content.includes(term)) {
      issues.push({
        level: "warning",
        file,
        message: `主体事实疑似混入过程性或未生效内容：${term}`,
      });
    }
  }
}

function checkExtractionCandidate(file, content, issues) {
  if (!isExtractionCandidate(file)) return;

  for (const section of candidateRequiredSections) {
    if (!content.includes(section)) {
      issues.push({ level: "warning", file, message: `候选抽取包缺少区块：${section}` });
    }
  }

  for (const field of ["候选批次 ID", "来源 ID", "确认状态", "编译状态", "编译结果"]) {
    if (!content.includes(field)) {
      issues.push({ level: "warning", file, message: `候选抽取包缺少追溯字段：${field}` });
    }
  }
}

function checkConfirmationTrace(file, content, hasCandidateBatches, issues) {
  if (!hasCandidateBatches || !isSubjectFactFile(file) || !isFactCardCandidate(file, content)) return;
  if (!content.includes("| 确认依据 |")) {
    issues.push({
      level: "warning",
      file,
      message: "正式事实卡缺少确认依据；请关联候选包 FEC-* 或可定位的直接用户确认。",
    });
  }
}

function checkDomainModel(factRoot, issues) {
  const file = path.join(factRoot, "domain-model.md");
  if (!fs.existsSync(file)) {
    issues.push({ level: "warning", file, message: "缺少领域模型 domain-model.md。" });
    return;
  }
  const content = fs.readFileSync(file, "utf8");
  for (const heading of ["## 2. 核心对象与概念", "## 3. 关系矩阵", "## 4. 领域约束", "## 5. 领域不变量"]) {
    if (!content.includes(heading)) {
      issues.push({ level: "warning", file, message: `领域模型缺少区块：${heading}` });
    }
  }
  const ids = content.match(/\b(?:REL|CST|INV)-[A-Z0-9-]+\b/g) || [];
  const seen = new Set();
  for (const id of ids) {
    if (id.endsWith("-XXX")) continue;
    if (seen.has(id)) issues.push({ level: "warning", file, message: `领域模型 ID 重复：${id}` });
    seen.add(id);
  }
}

function main() {
  if (!fs.existsSync(factRoot)) {
    console.error(`产品事实源目录不存在：${factRoot}`);
    console.error("请传入包含 product-fact-source/ 的项目工作区，或使用 --fact-root 指定事实源目录。");
    process.exit(2);
  }

  const files = walk(factRoot);
  const issues = [];
  const hasCandidateBatches = files.some(isExtractionCandidate);

  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    checkMarkdownLinks(file, content, issues);
    checkMetadata(file, content, issues);
    checkLayerMixing(file, content, issues);
    checkExtractionCandidate(file, content, issues);
    checkConfirmationTrace(file, content, hasCandidateBatches, issues);
  }
  checkDomainModel(factRoot, issues);

  const errors = issues.filter((issue) => issue.level === "error");
  const warnings = issues.filter((issue) => issue.level === "warning");

  console.log(`Product fact source lint: ${errors.length} error(s), ${warnings.length} warning(s)`);

  for (const issue of issues) {
    console.log(`[${issue.level}] ${rel(issue.file)} - ${issue.message}`);
  }

  if (errors.length > 0) process.exit(1);
}

main();
