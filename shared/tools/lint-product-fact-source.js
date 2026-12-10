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
  "Hotline 评审",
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
  return [
    "product",
    "modules",
    "pages",
    "flows",
    "data-objects",
    "business-rules",
    "roles",
    "ui-patterns",
  ].includes(top);
}

function isFactCardCandidate(file, content) {
  const base = path.basename(file);
  return /^(PAGE|FLOW|DATA|RULE|MOD|ROLE|UIP)-/.test(base) || content.includes("## 0. 元信息");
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

// ===== 结构化校验：Markdown 表格完整性 =====

function splitTableRow(line) {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);

  const cells = [];
  let cur = "";
  for (let i = 0; i < s.length; i += 1) {
    if (s[i] === "\\" && s[i + 1] === "|") {
      cur += "|";
      i += 1;
      continue;
    }
    if (s[i] === "|") {
      cells.push(cur.trim());
      cur = "";
      continue;
    }
    cur += s[i];
  }
  cells.push(cur.trim());
  return cells;
}

const separatorPattern = /^\|[\s:|-]+\|?$/;

// 表格断裂在 Markdown 语法层是合法的（表格提前结束 + 新章节 + 新表），
// 所以只能靠列数与"表内孤儿行"来判定结构是否被破坏。代码围栏内的表格示例不参与检查。
function checkTableStructure(file, content, issues) {
  const lines = content.split(/\r?\n/);
  let inFence = false;
  let headerLine = 0;
  let headerCols = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    const lineNo = i + 1;

    if (/^(```|~~~)/.test(line)) {
      inFence = !inFence;
      headerLine = 0;
      continue;
    }
    if (inFence) continue;

    if (line === "" || line.startsWith("#")) {
      headerLine = 0;
      continue;
    }

    if (line.startsWith("|")) {
      const cols = splitTableRow(line).length;
      if (!headerLine) {
        headerLine = lineNo;
        headerCols = cols;
      } else if (cols !== headerCols) {
        issues.push({
          level: "error",
          file,
          message: `表格第 ${lineNo} 行有 ${cols} 列，与表头（第 ${headerLine} 行，${headerCols} 列）不一致；表格可能已断裂或行被追加到错误的表下`,
        });
      }
      continue;
    }

    if (headerLine) {
      issues.push({
        level: "error",
        file,
        message: `表格块内出现非表格行（表头在第 ${headerLine} 行，第 ${lineNo} 行以“${line.slice(0, 24)}”开头）；表格未闭合即插入正文，结构已断裂`,
      });
      headerLine = 0;
    }
  }
}

// 章节标题必须整行匹配：正文里引用章节名（例如模板的结构约束说明）不能被当成真实章节。
function headingIndex(lines, heading) {
  return lines.findIndex((line) => line.trim() === heading);
}

function sectionBetween(lines, startHeading, endHeading) {
  const start = headingIndex(lines, startHeading);
  if (start === -1) return null;
  let end = lines.length;
  if (endHeading) {
    const found = headingIndex(lines.slice(start + 1), endHeading);
    if (found !== -1) end = start + 1 + found;
  }
  return lines.slice(start + 1, end).join("\n");
}

function tableDataRows(section) {
  const lines = section.split(/\r?\n/).map((line) => line.trim());
  const rows = [];
  let inTable = false;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.startsWith("|")) {
      inTable = false;
      continue;
    }
    if (!inTable) {
      inTable = true;
      if (separatorPattern.test(lines[i + 1] || "")) i += 1;
      continue;
    }
    rows.push(splitTableRow(line));
  }

  return rows;
}

function stripCode(text) {
  return (text || "").replace(/`/g, "").trim();
}

// gaps.md 在 nonSubjectFiles 白名单里，不会走事实卡元信息/层级混入检查，
// 因此表头、主键、状态词表和章节顺序需要单独校验。
const gapIdPattern = /^GAP-[A-Z0-9]+(?:-[A-Z0-9]+)*-\d{3}$/;

// 缺口 ID 单元格可能被反引号或加粗包裹，取键时统一剥掉。
function normalizeId(cell) {
  return stripCode(cell || "").replace(/\*/g, "").trim();
}

// 从一段业务表述里抓内部编号（SRC-/MOD-/PAGE-/DATA-/RULE-/FLOW-/FIELD-）。
// 先屏蔽 GAP-* 缺口编号：`GAP-DATA-001` 会被子串规则误判成 `DATA-001`。
function entityIds(text) {
  const masked = String(text || "").replace(/GAP-[A-Z0-9]+(?:-[A-Z0-9]+)*/g, " ");
  const found = masked.match(/(?:SRC|MOD|PAGE|DATA|RULE|FLOW|FIELD)-[A-Z0-9]+(?:-[A-Z0-9]+)*/g) || [];
  return [...new Set(found)];
}

// 把任意写法归到五类状态。登记簿与卡片的措辞不会完全一致，
// 所以一致性比较只比类别，不比原文。
function statusClass(text) {
  const t = (text || "")
    .replace(/[`*_~]/g, "")
    .replace(/[\u2600-\u27BF\u2B00-\u2BFF\uFE0F]/g, "")
    .trim();
  if (!t) return "unknown";
  const closed = /已关闭|已解决|已完成|已收敛|已确认/.test(t);
  const partial = /部分收敛|部分关闭|部分解决/.test(t);
  const pending = /待/.test(t);
  // 「已关闭…，但口径仍待确认」属部分收敛，不能算已关闭——否则残留问题被吞掉。
  if (partial) return "partial";
  if (closed && pending) return "partial";
  if (closed) return "closed";
  if (/已知差异/.test(t)) return "known";
  if (/待后续|随二期|二期范围|后续轮次/.test(t)) return "deferred";
  if (pending) return "open";
  return "unknown";
}

function checkGapsFile(factRoot, issues) {
  const file = path.join(factRoot, "gaps.md");
  if (!fs.existsSync(file)) return;

  const content = fs.readFileSync(file, "utf8");
  const lines = content.split(/\r?\n/).map((line) => line.trim());
  const sec1Head = "## 1. 缺口清单";
  const sec2Head = "## 2. 未取得材料";
  const i1 = headingIndex(lines, sec1Head);
  const i2 = headingIndex(lines, sec2Head);

  // 合法变体：按领域分章节（`## GAP-{DOMAIN}`），每节各自带表头。
  // V2（业务可读版，推荐）5 列：业务问题 / 业务后果 / 关联对象 / 处理状态与下一步
  // V1（旧版）4 列：内容 / 影响 / 处理状态 —— 保留兼容，新建与重构时一律用 V2
  const gapHeaderV2 = "| 缺口 ID | 业务问题 | 业务后果 | 关联对象 | 处理状态与下一步 |";
  const gapHeaderV1 = "| 缺口 ID | 内容 | 影响 | 处理状态 |";
  const hasGapHeader = (slice) => slice.includes(gapHeaderV1) || slice.includes(gapHeaderV2);
  const gapSectionStarts = [];
  lines.forEach((line, idx) => {
    if (line.startsWith("## GAP-")) gapSectionStarts.push(idx);
  });
  const variantOk =
    i1 === -1 &&
    ((gapSectionStarts.length > 0 &&
      gapSectionStarts.every((start) => {
        const end = lines.findIndex((line, idx) => idx > start && line.startsWith("## "));
        const slice = lines.slice(start, end === -1 ? lines.length : end);
        return hasGapHeader(slice);
      })) ||
      // 极简变体：无章节标题的单张缺口表，表头正确即可
      (gapSectionStarts.length === 0 && hasGapHeader(lines)));

  if (!variantOk) {
  if (i1 === -1) issues.push({ level: "warning", file, message: `缺口清单缺少章节：${sec1Head}` });
  if (i2 === -1) issues.push({ level: "warning", file, message: `缺口清单缺少章节：${sec2Head}` });
  if (i1 !== -1 && i2 !== -1 && i1 > i2) {
    issues.push({
      level: "warning",
      file,
      message: "缺口清单章节顺序错误：`## 1. 缺口清单` 必须在 `## 2. 未取得材料` 之前",
    });
  }

  if (!hasGapHeader(lines)) {
    issues.push({
      level: "warning",
      file,
      message:
        "缺口清单表头必须逐字为 `| 缺口 ID | 业务问题 | 业务后果 | 关联对象 | 处理状态与下一步 |`（业务可读版），或旧版 `| 缺口 ID | 内容 | 影响 | 处理状态 |`；列名或列顺序不得偏离",
    });
  }
  if (!lines.includes("| 材料 | 影响范围 | 下一步 |")) {
    issues.push({
      level: "warning",
      file,
      message: "未取得材料表头必须逐字为 `| 材料 | 影响范围 | 下一步 |`",
    });
  }
  }

  // 业务可读版（五列）的两个配套要求：读法说明块 + 编号对照表。
  // 没有这两样，五列只是把编号挪了个位置，业务方还是读不懂。
  if (lines.includes(gapHeaderV2)) {
    if (!lines.some((line) => line === "## 怎么读这张表" || line === "### 怎么读这张表")) {
      issues.push({
        level: "warning",
        file,
        message: "业务可读版缺口清单缺少 `## 怎么读这张表` 说明块：四段读法与编号前缀需在文件内自解释",
      });
    }
    const idIndexFile = path.join(path.dirname(file), "id-index.md");
    if (!fs.existsSync(idIndexFile)) {
      issues.push({
        level: "warning",
        file,
        message: "业务可读版缺口清单缺少同目录 `id-index.md`：关联对象列的中文名无处可查",
      });
    }
  }

  // 逐行校验与布局无关：标准两节 / 分域章节 / 单张平表都要执行。
  // 早期实现把这段包在 `if (sec1)` 里，变体布局下 ID 格式与状态词表从未真正被校验。
  const ids = [];

  // 标准布局下额外检查「未取得材料」表是否混入缺口行。
  const sec2 = sectionBetween(lines, sec2Head, null);
  if (sec2) {
    for (const cells of tableDataRows(sec2)) {
      const key = normalizeId(cells[0]);
      if (key.startsWith("GAP-")) {
        issues.push({
          level: "error",
          file,
          message: `未取得材料表混入缺口行：${key}（缺口应写入缺口清单）`,
        });
      }
    }
  }

  for (const line of lines) {
    if (!line.startsWith("|")) continue;
    const cells = splitTableRow(line);
    const key = normalizeId(cells[0]);
    if (!key.startsWith("GAP-")) continue;
    if (!gapIdPattern.test(key)) {
      issues.push({
        level: "error",
        file,
        message: `缺口 ID 格式错误：${key}（应为 GAP-{DOMAIN}-{三位序号}，多级域用连字符）`,
      });
      continue;
    }
    ids.push(key);

    const status = (cells[cells.length - 1] || "").trim();
    if (statusClass(status) === "unknown") {
      issues.push({
        level: "warning",
        file,
        message: `缺口 ${key} 的处理状态「${status}」无法归类：应以「待 PM 确认 / 待补充材料 / 待后续轮次 / 部分收敛 / 已关闭 / 已知差异」之一表述，不接受「同上」「-」「见 GAP-XXX」这类占位`,
      });
    }

    // V2 五列版：业务表述里不得残留内部编号，编号只能出现在「关联对象」列且必须带中文名
    if (cells.length >= 5) {
      const bodyCols = [
        { name: "业务问题", text: cells[1] || "" },
        { name: "业务后果", text: cells[2] || "" },
      ];
      for (const col of bodyCols) {
        for (const id of entityIds(col.text)) {
          issues.push({
            level: "warning",
            file,
            message: `缺口 ${key} 的「${col.name}」仍含内部编号 ${id}：业务表述请用中文名，编号移入「关联对象」列`,
          });
        }
      }
      for (const id of entityIds(cells[3] || "")) {
        const objCell = cells[3] || "";
        if (!objCell.includes(`（${id}）`) && !objCell.includes(`(${id})`)) {
          issues.push({
            level: "warning",
            file,
            message: `缺口 ${key} 的「关联对象」列出现裸编号 ${id}：应写成「中文名（${id}）」`,
          });
        }
      }
      for (const id of entityIds(cells[cells.length - 1] || "")) {
        issues.push({
          level: "warning",
          file,
          message: `缺口 ${key} 的「处理状态与下一步」仍含内部编号 ${id}：证据出处请写中文名（如「见服务商数据对象卡」），编号留给「关联对象」列`,
        });
      }
    }
  }

  const counts = new Map();
  for (const id of ids) counts.set(id, (counts.get(id) || 0) + 1);
  for (const [id, count] of counts) {
    if (count > 1) {
      issues.push({
        level: "error",
        file,
        message: `缺口 ID 重复 ${count} 次：${id}（同一 ID 被分配给多条不同缺口，跨文档引用将无法区分）`,
      });
    }
  }

  if (!/更新时间：(\d{4}-\d{2}-\d{2}|\{YYYY-MM-DD\})/.test(content)) {
    issues.push({ level: "warning", file, message: "gaps.md 缺少 `更新时间：YYYY-MM-DD`" });
  }
}

// 缺口登记闭环：卡片只能引用 gaps.md 已登记的缺口。
// 之前每张卡各自造号，导致同一 ID 指向不同缺口（曾一次出现 17 组冲突），
// 且卡片状态早已收敛、登记簿仍挂待确认。
function checkGapRegistryClosure(factRoot, issues) {
  const gapsFile = path.join(factRoot, "gaps.md");
  if (!fs.existsSync(gapsFile)) return;

  const registry = new Map();
  for (const line of fs.readFileSync(gapsFile, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|")) continue;
    const cells = splitTableRow(trimmed);
    const key = normalizeId(cells[0]);
    if (!key.startsWith("GAP-")) continue;
    registry.set(key, (cells[3] || "").trim());
  }

  const skipFiles = new Set(["gaps.md", "fact-source-log.md", "domain-model.md"]);

  for (const file of walk(factRoot)) {
    const relative = path.relative(factRoot, file).split(path.sep).join("/");
    if (skipFiles.has(path.basename(file))) continue;
    // 候选包是分析工作台，未确认条目允许先留在那里，不要求已登记。
    if (relative.startsWith("extraction-candidates/")) continue;

    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("|")) continue;
      const cells = splitTableRow(trimmed);
      const key = normalizeId(cells[0]);
      if (!gapIdPattern.test(key)) continue;

      if (!registry.has(key)) {
        issues.push({
          level: "error",
          file,
          message: `缺口 ${key} 未在 gaps.md 登记（先登记后落卡：卡片不得自造缺口 ID）`,
        });
        continue;
      }

      const cardStatus = (cells[3] || "").trim();
      const regStatus = registry.get(key);
      const cardClass = statusClass(cardStatus);
      const regClass = statusClass(regStatus);
      if (cardClass !== "unknown" && regClass !== "unknown" && cardClass !== regClass) {
        issues.push({
          level: "error",
          file,
          message: `缺口 ${key} 状态与 gaps.md 不一致：卡片「${cardStatus}」/ 登记簿「${regStatus}」（状态只以 gaps.md 为准）`,
        });
      }
    }
  }
}

function checkFactSourceLog(factRoot, issues) {
  const file = path.join(factRoot, "fact-source-log.md");
  if (!fs.existsSync(file)) return;

  const content = fs.readFileSync(file, "utf8");
  const lines = content.split(/\r?\n/).map((line) => line.trim());

  if (!lines.includes("| 时间 | 动作 | 对象 | 依据 | 说明 |")) {
    issues.push({
      level: "warning",
      file,
      message: "维护日志表头必须逐字为 `| 时间 | 动作 | 对象 | 依据 | 说明 |`",
    });
  }

  for (const cells of tableDataRows(content)) {
    const day = stripCode(cells[0]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) && day !== "{YYYY-MM-DD}") {
      issues.push({
        level: "warning",
        file,
        message: `维护日志时间列格式错误：「${day}」（应为 YYYY-MM-DD）`,
      });
    }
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
    checkTableStructure(file, content, issues);
    checkMetadata(file, content, issues);
    checkLayerMixing(file, content, issues);
    checkExtractionCandidate(file, content, issues);
    checkConfirmationTrace(file, content, hasCandidateBatches, issues);
  }
  checkDomainModel(factRoot, issues);
  checkGapsFile(factRoot, issues);
  checkGapRegistryClosure(factRoot, issues);
  checkFactSourceLog(factRoot, issues);

  const errors = issues.filter((issue) => issue.level === "error");
  const warnings = issues.filter((issue) => issue.level === "warning");

  console.log(`Product fact source lint: ${errors.length} error(s), ${warnings.length} warning(s)`);

  for (const issue of issues) {
    console.log(`[${issue.level}] ${rel(issue.file)} - ${issue.message}`);
  }

  if (errors.length > 0) process.exit(1);
}

main();
