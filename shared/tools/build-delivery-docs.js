#!/usr/bin/env node
/* build-delivery-docs.js — 公司模板交付文档的校验与生成
   ------------------------------------------------------------------
   把 PRD 派生的两份交付文档落成公司可用格式：
     uat-test-cases.md        → uat-test-cases.xlsx   （14 列，内部追溯列自动剔除）
     business-requirement-doc.md → business-requirement-doc.docx（内部附录自动截断）

   用法：
     node build-delivery-docs.js check --cases <md> [--prd <p1,p2>] [--doc <md>]
     node build-delivery-docs.js emit  --cases <md> [--doc <md>] --out <dir>
                                        [--systems <csv>] [--prd <p1,p2>] [--skip-check]

   退出码：0 通过 / 1 质量不达标 / 2 参数或路径错误
   ------------------------------------------------------------------
   设计约束：
   - 零第三方依赖：zip 由 zlib.deflateRawSync + 手写中央目录实现。
   - 校验 fail-closed：缺列、缺必填、覆盖率不足、正反不成对一律 exit 1，
     绝不在“只做了一半”的情况下返回 0。
   - 内部信息隔离：xlsx 只输出 14 个对外列；docx 在「内部附录」标题处截断。 */
const fs = require('fs');
const { spawnSync } = require('child_process');
const path = require('path');
const zlib = require('zlib');

function fail(msg) { console.error('错误：' + msg); process.exit(2); }
function failQuality(msg, details) {
  console.error('校验失败：' + msg);
  if (details && details.length) details.forEach((d) => console.error('  - ' + d));
  process.exit(1);
}

/* ---------------- 参数 ---------------- */
const argv = process.argv.slice(2);
const MODE = argv[0];
if (!['check', 'emit'].includes(MODE)) fail('用法：node build-delivery-docs.js <check|emit> --cases <md> ...');
function arg(name, def) {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : def;
}
const FLAG = (n) => argv.includes('--' + n);
const CASES = arg('cases', '');
const DOC = arg('doc', '');
const OUT = arg('out', '');
const SYSTEMS = arg('systems', '');
const SCOPE = arg('scope', '');
const LOGO = arg('logo', '');
const PRDS = (arg('prd', '') || '').split(',').map((s) => s.trim()).filter(Boolean);
if (!CASES) fail('--cases 必填（uat-test-cases.md 路径）');
if (!fs.existsSync(CASES)) fail('测试案例文件不存在：' + CASES);
if (DOC && !fs.existsSync(DOC)) fail('需求说明书文件不存在：' + DOC);
if (MODE === 'emit' && !OUT) fail('emit 模式必须提供 --out 输出目录');
PRDS.forEach((p) => { if (!fs.existsSync(p)) fail('PRD 不存在：' + p); });
/* 行标默认用套件自带的厦门银行行标，--logo 可覆盖；都没有就跳过（不生成破图） */
const DEFAULT_LOGO = path.join(__dirname, '..', 'assets', 'brand', 'logo-xiamen-bank.png');
const LOGO_PATH = LOGO || (fs.existsSync(DEFAULT_LOGO) ? DEFAULT_LOGO : '');

/* ---------------- 对外 14 列契约 ---------------- */
const EXTERNAL_COLUMNS = [
  '功能模块名称', '测试案例名称', '所属系统', '关联需求名称', '案例性质', '测试概述',
  '步骤描述', '测试数据', '预期结果', '运行结果', '设计者', '是否纳入上线验证',
  '验证人', '计划验证日期',
];
const COLUMN_WIDTH_PX = [137, 161, 88, 203, 64, 177, 324, 64, 179, 64, 51, 124, 51, 94];
const REQUIRED_COLUMNS = ['功能模块名称', '测试案例名称', '所属系统', '关联需求名称', '案例性质',
  '测试概述', '步骤描述', '测试数据', '预期结果', '设计者', '是否纳入上线验证'];
const INTERNAL_COLUMNS = ['TC-ID', 'AC-ID', 'PAGE-ID'];
const BANNED_EXPECT = ['正常', '正确', '符合预期', '符合要求', '无误', '无异常'];

/* ---------------- Markdown 工具 ---------------- */
function splitRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  return s.split('|').map((c) => c.trim());
}
function isSeparator(line) { return /^\|?\s*:?-{3,}/.test(line.trim()); }
function parseTables(md) {
  const lines = md.split(/\r?\n/);
  const tables = [];
  let i = 0;
  while (i < lines.length) {
    if (/^\s*\|/.test(lines[i]) && i + 1 < lines.length && isSeparator(lines[i + 1])) {
      const header = splitRow(lines[i]);
      const rows = [];
      let j = i + 2;
      while (j < lines.length && /^\s*\|/.test(lines[j])) {
        if (!isSeparator(lines[j])) rows.push(splitRow(lines[j]));
        j++;
      }
      tables.push({ header, rows, line: i + 1 });
      i = j;
    } else i++;
  }
  return tables;
}
function findCasesTable(tables) {
  return tables.find((t) => t.header.includes('功能模块名称') && t.header.includes('测试案例名称'));
}
function cell(row, header, name) {
  const idx = header.indexOf(name);
  return idx >= 0 && idx < row.length ? row[idx].trim() : '';
}

/* ---------------- 校验 ---------------- */
const errors = [];
const warns = [];
const casesRaw = fs.readFileSync(CASES, 'utf8');
const casesTables = parseTables(casesRaw);
const casesTable = findCasesTable(casesTables);
if (!casesTable) failQuality('测试案例文件缺少主表（表头须含「功能模块名称」「测试案例名称」）。');

const header = casesTable.header;
const missing = EXTERNAL_COLUMNS.filter((c) => !header.includes(c));
if (missing.length) errors.push('缺少对外列：' + missing.join('、') + '（14 列名称必须逐字一致）');
const extraOrder = [];
let lastIdx = -1;
for (const c of EXTERNAL_COLUMNS) {
  const idx = header.indexOf(c);
  if (idx < 0) continue;
  if (idx < lastIdx) extraOrder.push(c);
  lastIdx = idx;
}
if (extraOrder.length) errors.push('对外列顺序被调整：' + extraOrder.join('、'));

const rows = casesTable.rows.filter((r) => r.some((c) => c));
const dataRows = rows.filter((r) => !r.some((c) => c === '（示例）'));
if (dataRows.length === 0) errors.push('主表没有案例数据行。');

const acRefs = new Set();
const pairMap = new Map();
const traceMissing = [];

dataRows.forEach((row, i) => {
  const lineNo = casesTable.line + 2 + i;
  for (const c of REQUIRED_COLUMNS) {
    if (!cell(row, header, c)) errors.push(`第 ${lineNo} 行「${c}」为空。`);
  }
  const nature = cell(row, header, '案例性质');
  if (nature && !['正', '反'].includes(nature)) errors.push(`第 ${lineNo} 行「案例性质」须为 正/反，实为「${nature}」。`);

  const name = cell(row, header, '测试案例名称');
  if (name) {
    if (!pairMap.has(name)) pairMap.set(name, new Set());
    if (nature) pairMap.get(name).add(nature);
    if (!name.includes('，')) warns.push(`第 ${lineNo} 行案例名称缺少「，」：命名建议「{动作}{对象}，验证{验证点}」。`);
  }

  const steps = cell(row, header, '步骤描述');
  if (steps) {
    const plain = steps.replace(/<br\s*\/?>/gi, '\n');
    const stepNos = plain.split('\n').map((s) => s.trim()).filter((s) => /^\d+[.、]/.test(s)).length;
    if (stepNos < 4) errors.push(`第 ${lineNo} 行步骤少于 4 步（实为 ${stepNos}），执行级案例不足以复现。`);
    if (stepNos > 8) warns.push(`第 ${lineNo} 行步骤 ${stepNos} 步，超过 8 步建议拆分案例。`);
  }

  const expect = cell(row, header, '预期结果');
  if (expect) {
    const hit = BANNED_EXPECT.find((w) => expect.includes(w));
    if (hit) errors.push(`第 ${lineNo} 行预期结果含不可断言表述「${hit}」：${expect}`);
  }

  const ac = cell(row, header, 'AC-ID');
  if (ac) ac.split(/[、,，\s]+/).filter(Boolean).forEach((id) => acRefs.add(id));
  else traceMissing.push(lineNo);

  const tc = cell(row, header, 'TC-ID');
  if (!tc || !/^TC-[a-z0-9-]+-\d{3}$/.test(tc)) {
    errors.push(`第 ${lineNo} 行 TC-ID 缺失或格式不符（应为 TC-{surface}-NNN）：${tc || '空'}`);
  }
});
if (traceMissing.length) errors.push('以下行缺少 AC-ID 追溯：第 ' + traceMissing.join('、') + ' 行');

for (const [name, set] of pairMap) {
  if (!(set.has('正') && set.has('反'))) {
    errors.push(`案例「${name}」未正反成对（现有：${[...set].join('/') || '无'}）。`);
  }
}

/* 覆盖率：三种输入形态，任何形态都必须给出「必须覆盖」的验收项集合，否则 fail-closed。
   ① --scope 声明表（推荐，真实 PRD 的优先级多写在范围表而非 AC 行上）
   ② PRD 行内 P0/P1 标注（轻量项目）
   ③ 都没有 → 报错，不再静默放行（旧版会因解析不到优先级而 0 要求通过，属假绿灯） */
/* 验收 ID 允许多段：AC-001（单段）与 AC-2-201（迭代-序号段）并存。
   旧版 /AC-\d+/g 会把 AC-2-201 截成 AC-2，导致真实工作区里所有引用被判为“不存在”。 */
const AC_RE = /AC-\d+(?:-\d+)*/g;

let acKnown = new Set();
let acPriority = new Map();
if (PRDS.length) {
  for (const p of PRDS) {
    const txt = fs.readFileSync(p, 'utf8');
    txt.split(/\r?\n/).forEach((line) => {
      // 迁出 / 撤销 / 废止的行以删除线标记，不应进入现行验收集合
      const live = line.replace(/~~[^~]*~~/g, '');
      const ids = live.match(AC_RE);
      if (!ids) return;
      const pr = /\bP0\b/.test(live) ? 'P0' : /\bP1\b/.test(live) ? 'P1' : null;
      ids.forEach((id) => {
        acKnown.add(id);
        if (!acPriority.has(id)) acPriority.set(id, pr);
      });
    });
  }
  if (acKnown.size === 0) errors.push('未在 PRD 中解析到任何验收项，覆盖率无法校验。');
}

let must = [];
let mustSource = '';
if (SCOPE) {
  const raw = fs.readFileSync(SCOPE, 'utf8');
  const scopeTable = parseTables(raw).find((t) => t.header.some((h) => /验收\s*ID/.test(h)) && t.header.includes('纳入'));
  if (!scopeTable) {
    fail(`验收范围文件缺少声明表（表头须含「验收 ID」与「纳入」列）：${SCOPE}`);
  }
  const idCol = scopeTable.header.find((h) => /验收\s*ID/.test(h));
  const outOfScope = [];
  for (const row of scopeTable.rows) {
    const idCell = cell(row, scopeTable.header, idCol);
    const include = cell(row, scopeTable.header, '纳入');
    const ids = (idCell.match(AC_RE) || []);
    ids.forEach((id) => {
      if (include === '是') must.push(id);
      else outOfScope.push(id);
    });
  }
  if (!must.length) errors.push('验收范围声明中没有任何「纳入=是」的验收项，覆盖率无从校验。');
  const ghost = [...must, ...outOfScope].filter((id) => prdsProvided() && !acKnown.has(id));
  if (ghost.length) errors.push('验收范围声明引用了 PRD 中不存在的验收项：' + [...new Set(ghost)].join('、'));
  const uncovered = [...new Set(must)].filter((id) => !acRefs.has(id));
  if (uncovered.length) errors.push(`本期验收项未覆盖（${uncovered.length} 项）：${uncovered.join('、')}`);
  mustSource = `范围声明（纳入 ${new Set(must).size} 项 / 排除 ${new Set(outOfScope).size} 项）`;
} else if (PRDS.length) {
  must = [...acPriority.entries()].filter(([, pr]) => pr === 'P0' || pr === 'P1').map(([id]) => id);
  if (!must.length) {
    errors.push('PRD 中未标注 P0/P1 优先级，且未提供 --scope 验收范围声明——覆盖率无法校验，拒绝放行。请改用 --scope 声明本期验收范围。');
  } else {
    const uncovered = must.filter((id) => !acRefs.has(id));
    if (uncovered.length) errors.push(`P0/P1 验收项未覆盖（${uncovered.length} 项）：${uncovered.join('、')}`);
    mustSource = 'PRD 行内 P0/P1 标注';
  }
  const unknown = [...acRefs].filter((id) => !acKnown.has(id));
  if (unknown.length) errors.push('案例引用了 PRD 中不存在的验收项：' + unknown.join('、'));
} else {
  warns.push('未提供 --prd，跳过 AC 覆盖率校验（冻结前必须补跑）。');
}

function prdsProvided() { return PRDS.length > 0; }

/* 需求说明书结构校验 */
const REQUIRED_SECTIONS = [
  '引言', '本文档的作用', '目标读者和阅读建议', '术语和缩写', '参考资料',
  '总体概述', '背景和现状', '限制和不足', '业务目标', '量化收益', '非量化收益', '需求类型',
  '可行性分析', '干系事项识别与分析', '业务需求', '业务需求范围', '本提案与其他提案关系',
  '端到端业务流程', '业务需求列表及优先级', '具体业务需求', '信息安全需求', '非功能需求',
  '外部合作方及制约条件', '交易时效要求', '前台用户数', '业务量情况', '业务并发量',
  '系统服务时长', '业务连续性需求', '业务监控需求', '数据保留需求',
];
let docText = '';
if (DOC) {
  docText = fs.readFileSync(DOC, 'utf8');
  const headings = docText.split(/\r?\n/).filter((l) => /^#{1,6}\s/.test(l)).map((l) => l.replace(/^#+\s*/, ''));
  const joined = headings.join('\n');
  const missingSec = REQUIRED_SECTIONS.filter((s) => !joined.includes(s));
  if (missingSec.length) errors.push('需求说明书缺章节：' + missingSec.join('、'));
  const body = docText.split(/^#{1,6}[ \t]*(?:\d+[.、)]?[ \t]*)?内[ \t]*部[ \t]*附[ \t]*录/m)[0];
  const leak = body.match(/\b(?:FIELD|AC|PAGE|SCOPE|RULE|ACT|STATE|DATA|REG|NOTE)-\d{2,}/);
  if (leak) errors.push(`需求说明书正文出现内部 ID「${leak[0]}」：正文只写业务语言，内部 ID 放内部附录。`);
  if (!/内部附录/.test(docText)) warns.push('需求说明书未包含「内部附录：追溯与待确认」，追溯信息无处安放。');

  /* 前置三页：封面 / 修订记录 / 目录 */
  if (!/^##\s*封面信息\s*$/m.test(docText)) errors.push('缺少「## 封面信息」，封面页无法生成。');
  if (!/^##\s*(文档修订记录|修订记录)\s*$/m.test(docText)) errors.push('缺少「## 文档修订记录」，修订记录页无法生成。');
  if (!/^##\s*目\s*录\s*$/m.test(docText)) errors.push('缺少「## 目录」，目录页无法生成。');

  /* 首页只允许三行（与示例首页一致）：需求部门 / 提案负责人 / 日期 */
  const coverSeg = docText.split(/^##\s*封面信息\s*$/m)[1];
  if (coverSeg) {
    const coverT = parseTables(coverSeg.split(/^##\s/m)[0])[0];
    if (!coverT) errors.push('「## 封面信息」下没有表格：首页须为三行「需求部门 / 提案负责人 / 日期」。');
    else {
      const labels = coverT.rows.map((r) => String(r[0] || '').replace(/[：:\s]/g, '')).filter(Boolean);
      const want = ['需求部门', '提案负责人', '日期'];
      const ok3 = labels.length === 3 && want.every((w) => labels.includes(w));
      if (!ok3) errors.push('封面信息表须恰好三行：需求部门 / 提案负责人 / 日期（实为：' + (labels.join('、') || '空') + '）。');
    }
  }

  /* 内容口径：不写设计稿属性、不写本身不上屏的实现细节。
     4.6 / 4.7 是公司统一原文（含「数据库」「接口」等词），不参与这两项判断。 */
  const proseWhole = body.split(/^#{1,6}\s*4\.6/m)[0];
  const DESIGN_WORDS = ['配色', '字号', '字体大小', '圆角', '阴影', '渐变色', '像素', 'px', '动效', '动画时长',
    '悬停', 'hover', '设计稿', '视觉稿', '切图', '栅格', '图标样式', '行间距', '深色模式'];
  const IMPL_WORDS = ['数据库', '接口', '表结构', '埋点', '缓存', '隐藏字段', '不入库', 'SQL'];
  const hitDesign = DESIGN_WORDS.filter((w) => proseWhole.includes(w));
  if (hitDesign.length) warns.push('正文出现设计稿属性词（' + hitDesign.join('、') + '）：需求文档只写「用户看到什么内容、系统怎么响应」，配色/字号/圆角/动效属设计交付物。');
  const hitImpl = IMPL_WORDS.filter((w) => proseWhole.includes(w));
  if (hitImpl.length) warns.push('正文出现实现细节词（' + hitImpl.join('、') + '）：不上屏、用户不可见的内容不写进需求文档，除非它改变用户可见结果。');

  /* 换行：整段糊成一块是评审最爱吐槽的毛病，长段落与「一行多编号」都要提示。
     4.6 / 4.7 是公司原文，长句是模板本身的，不计入可读性提示。 */
  const prose = proseWhole;
  const bodyLines = prose.split(/\r?\n/);
  const isStructured = (l) => /^[\s]*[|#>!]/.test(l) || /^[-*]\s/.test(l.trim()) || /^\d+[.、)]\s/.test(l.trim());
  const longParas = bodyLines.filter((l) => l.trim() && !isStructured(l) && l.trim().length > 160);
  if (longParas.length) {
    warns.push(`${longParas.length} 段正文超过 160 字且未分行（如「${longParas[0].trim().slice(0, 24)}…」）：按语义拆段，或用 - 分行，不要把多个场景、多条规则糊进同一段。`);
  }
  const STEP_RE = /(?:^|[\s；;，,。])[\d]{1,2}[.、)]\s*[\u4e00-\u9fa5A-Za-z]/g;
  const crammedNos = bodyLines.filter((l) => l.trim() && !isStructured(l) && (l.match(STEP_RE) || []).length >= 3);
  if (crammedNos.length) {
    warns.push(`${crammedNos.length} 行在同一段里塞了 3 个以上编号步骤（如「${crammedNos[0].trim().slice(0, 24)}…」）：编号步骤要一个一行。`);
  }

  /* 原型图：路径必须真实存在，否则生成出来是红字占位 */
  const docDir = path.dirname(path.resolve(DOC));
  const imgRefs = [...docText.matchAll(/^!\[[^\]]*\]\(([^)]+)\)/gm)].map((m) => m[1].trim());
  const missingImg = imgRefs.filter((src) => !fs.existsSync(path.resolve(docDir, src)));
  if (missingImg.length) errors.push('原型图路径不存在（' + missingImg.length + ' 个）：' + missingImg.join('、'));
  if (imgRefs.length === 0) warns.push('4.5 各分项未引用原型图（![图注](相对路径)），与公司模板「补充原型图」要求不符。');

  /* 4.6 / 4.7 必须逐字照抄公司模板，不得改写 */
  const boilerplatePath = path.join(__dirname, '..', 'templates', 'company-req-doc-boilerplate.md');
  if (fs.existsSync(boilerplatePath)) {
    const cutAt = (s) => { const i = s.search(/^#{1,6}\s*(?:\d+[.、)]?\s*)?内\s*部\s*附\s*录/m); return i >= 0 ? s.slice(0, i) : s; };
    const pick46 = (s) => { const i = s.search(/^#{1,6}\s*4\.6/m); return i >= 0 ? cutAt(s.slice(i)) : ''; };
    const norm = (s) => s.replace(/\s+/g, '');
    const actual = norm(pick46(docText));
    const expect = norm(pick46(fs.readFileSync(boilerplatePath, 'utf8')));
    if (!actual) errors.push('缺少 4.6 信息安全需求及 4.7 非功能需求整段（须含模板原文）。');
    else if (actual !== expect) errors.push('4.6/4.7 与公司模板原文不一致：这两节须逐字照抄 shared/templates/company-req-doc-boilerplate.md，不得增删改写。');
  } else {
    warns.push('未找到 templates/company-req-doc-boilerplate.md，跳过 4.6/4.7 原文一致性校验。');
  }

  /* 4.2 本提案与其他提案关系：同一提案＝同一费用支出项目，无跨提案关系时允许整节留空 */
  const sec42 = (docText.split(/^#{2,6}\s*4\.2(?![.\d])[^\n]*$/m)[1] || '').split(/^#{2,6}\s*4\.3(?![.\d])/m)[0];
  const sec42Body = sec42.replace(/^#{1,6}.*$/gm, '').replace(/【待确认】|〔待确认〕/g, '').replace(/\s+/g, '');
  if (sec42Body === '') {
    warns.push('4.2 本提案与其他提案关系为空——同一提案内的项目（如同一提案下的一期、二期）互不构成「与其他提案关系」，留空成立；跨提案依赖须补齐。');
  }

  /* 4.5 分项三节编号：需求背景 / 需求描述 / 业务流程 须带本节编号 */
  const sec45 = (docText.split(/^#{2,6}\s*4\.5(?![.\d])[^\n]*$/m)[1] || '').split(/^#{2,6}\s*4\.6(?![.\d])/m)[0];
  const heads45 = sec45.split(/\r?\n/).filter((l) => /^#{3,6}\s/.test(l));
  const SUB_RE = /^#{3,6}\s*(\d+(?:\.\d+)+)\s*(需求背景|需求描述|业务流程)\s*$/;
  const subHeads = heads45.filter((l) => SUB_RE.test(l) || /^#{3,6}\s*(需求背景|需求描述|业务流程)\s*$/.test(l));
  const noNum = subHeads.filter((l) => !SUB_RE.test(l)).map((l) => l.replace(/^#{3,6}\s*/, '').trim());
  if (subHeads.length && noNum.length) {
    errors.push(`4.5 分项次级标题缺编号（${noNum.length} 处，如「${noNum[0]}」）：须写成「4.5.N 需求背景」形式。`);
  }
  if (!subHeads.length) warns.push('4.5 各分项未见「需求背景 / 需求描述 / 业务流程」三节标题。');
} else {
  warns.push('未提供 --doc，跳过需求说明书结构校验。');
}

if (errors.length) failQuality(`交付文档不达标（${errors.length} 项）`, errors);
console.log(`check 通过：${dataRows.length} 条案例，${pairMap.size} 组案例名称，引用 ${acRefs.size} 个验收项。`);
if (mustSource) console.log(`  覆盖依据：${mustSource}，本期必须覆盖 ${new Set(must).size} 项，已覆盖 ${[...new Set(must)].filter((id) => acRefs.has(id)).length} 项。`);
warns.forEach((w) => console.log('  提示：' + w));

if (MODE === 'check') process.exit(0);

/* ================= 生成 ================= */
const outDir = path.resolve(OUT);
fs.mkdirSync(outDir, { recursive: true });

/* ---------- zip（store/deflate） ---------- */
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function zip(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const f of files) {
    const nameBuf = Buffer.from(f.name, 'utf8');
    const data = Buffer.isBuffer(f.data) ? f.data : Buffer.from(f.data, 'utf8');
    const crc = crc32(data);
    const deflated = zlib.deflateRawSync(data);
    const useDeflate = deflated.length < data.length;
    const body = useDeflate ? deflated : data;
    const method = useDeflate ? 8 : 0;
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0x0800, 6);
    lh.writeUInt16LE(method, 8);
    lh.writeUInt16LE(0, 10);
    lh.writeUInt16LE(0x21, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(body.length, 18);
    lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    lh.writeUInt16LE(0, 28);
    locals.push(lh, nameBuf, body);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(method, 10);
    ch.writeUInt16LE(0, 12);
    ch.writeUInt16LE(0x21, 14);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(body.length, 20);
    ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(nameBuf.length, 28);
    ch.writeUInt32LE(0, 38);
    ch.writeUInt32LE(offset, 42);
    centrals.push(ch, nameBuf);
    offset += 30 + nameBuf.length + body.length;
  }
  const central = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(central.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, central, eocd]);
}
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

/* ---------- xlsx ---------- */
function colLetter(i) {
  let s = '';
  let n = i;
  do { s = String.fromCharCode(65 + (n % 26)) + s; n = Math.floor(n / 26) - 1; } while (n >= 0);
  return s;
}
function xlsxSheetXml(rows, widthsPx) {
  const cols = widthsPx && widthsPx.length
    ? '<cols>' + widthsPx.map((px, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.max(6, Math.round(px / 7))}" customWidth="1"/>`).join('') + '</cols>'
    : '';
  const data = rows.map((row, r) => {
    const cells = row.map((v, c) => {
      const ref = colLetter(c) + (r + 1);
      const style = r === 0 ? 1 : 2;
      const text = String(v == null ? '' : v).replace(/<br\s*\/?>/gi, '\n');
      return `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${esc(text)}</t></is></c>`;
    }).join('');
    return `<row r="${r + 1}"${r === 0 ? ' ht="18.67" customHeight="1"' : ''}>${cells}</row>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:${colLetter(Math.max(...rows.map((r) => r.length)) - 1)}${rows.length}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="14.4"/>${cols}<sheetData>${data}</sheetData></worksheet>`;
}
function buildXlsx(caseRows, systemRows) {
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="10"/><name val="宋体"/></font><font><b/><sz val="10"/><name val="宋体"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF808080"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color indexed="64"/></left><right style="thin"><color indexed="64"/></right><top style="thin"><color indexed="64"/></top><bottom style="thin"><color indexed="64"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const sheets = [{ name: '案例模板', xml: xlsxSheetXml(caseRows, COLUMN_WIDTH_PX) }];
  if (systemRows && systemRows.length) sheets.push({ name: '系统列表', xml: xlsxSheetXml(systemRows, [106, 311]) });
  const sheetTags = sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('');
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheetTags}</sheets></workbook>`;
  const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`;
  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const files = [
    { name: '[Content_Types].xml', data: types },
    { name: '_rels/.rels', data: rootRels },
    { name: 'xl/workbook.xml', data: workbook },
    { name: 'xl/_rels/workbook.xml.rels', data: wbRels },
    { name: 'xl/styles.xml', data: styles },
  ];
  sheets.forEach((s, i) => files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: s.xml }));
  return zip(files);
}

/* ---------- docx ---------- */
const APPENDIX_RE = /^[ \t]*(?:#{1,6}[ \t]*|\*\*[ \t]*)?(?:\d+[.、)][ \t]*)?内[ \t]*部[ \t]*附[ \t]*录[^\n]*$/m;
function stripAppendix(md) {
  const m = md.match(APPENDIX_RE);
  return m ? md.slice(0, m.index).replace(/\s+$/, '') + '\n' : md;
}

const EMU_PER_INCH = 914400;
const PAGE_W_TWIPS = 11906;
const PAGE_MARGIN_TWIPS = 1440;
const CONTENT_TWIPS = PAGE_W_TWIPS - PAGE_MARGIN_TWIPS * 2;

function pngSize(buf) {
  if (buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  }
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) return jpegSize(buf);
  return null;
}
function jpegSize(buf) {
  let i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  return null;
}

/* 图片登记表：解析 md 时收集，最后统一写入 word/media 与 rels */
let MEDIA = [];
function registerImage(src, baseDir) {
  const abs = path.resolve(baseDir || '.', src);
  if (!fs.existsSync(abs)) return null;
  const buf = fs.readFileSync(abs);
  const ext = (path.extname(abs).toLowerCase().replace('.', '') || 'png');
  const idx = MEDIA.length + 1;
  const media = { name: `image${idx}.${ext}`, buf, ext, rid: `rIdImg${idx}`, id: idx, size: pngSize(buf), src: abs };
  MEDIA.push(media);
  return media;
}

function imageXml(src, alt, baseDir) {
  const media = registerImage(src, baseDir);
  if (!media) return para('[缺图：' + src + ']', null, { color: 'C00000' });
  let cx, cy;
  const s = media.size;
  if (s && s.w > 0 && s.h > 0) {
    const portrait = s.h >= s.w;
    const targetW = portrait ? 3.4 : 6.0;            // 竖版按 2.7 英寸、横版按 6 英寸宽
    cx = Math.round(targetW * EMU_PER_INCH);
    cy = Math.round(cx * s.h / s.w);
    const maxH = Math.round(7.6 * EMU_PER_INCH);
    if (cy > maxH) { cy = maxH; cx = Math.round(cy * s.w / s.h); }
  } else {
    cx = Math.round(3 * EMU_PER_INCH);
    cy = Math.round(4 * EMU_PER_INCH);
  }
  const drawing = `<w:p><w:pPr><w:spacing w:before="160" w:after="60"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${media.id}" name="Picture ${media.id}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${media.id}" name="${media.name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${media.rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
  return drawing + (alt ? para(alt, null, { align: 'center', size: 18, color: '595959', after: 200 }) : '');
}

function runProps(o) {
  const rpr = [];
  if (o.bold) rpr.push('<w:b/>');
  if (o.font) rpr.push(`<w:rFonts w:ascii="${o.font}" w:hAnsi="${o.font}" w:eastAsia="${o.font}"/>`);
  if (o.size) rpr.push(`<w:sz w:val="${o.size}"/><w:szCs w:val="${o.size}"/>`);
  if (o.color) rpr.push(`<w:color w:val="${o.color}"/>`);
  return rpr.length ? `<w:rPr>${rpr.join('')}</w:rPr>` : '';
}
/* 待确认项标红口径：整段只要有【待确认】标记、以「待确认」开头、或含「待…确认」，
 * 该段全部文字转红——包括同一格里并排的「预判不涉及」等说明，因为它们同属待确认结论。 */
const TODO_COLOR = 'FF0000';
const TODO_RE = /【待确认】|〔待确认〕|【待补充】|〔待补充〕|待产品经理确认|待.{0,6}确认/;
function isTodoText(text) {
  const t = String(text || '');
  return TODO_RE.test(t) || /^\s*(?:\*\*)?待确认/.test(t);
}

function inlineRuns(text, opts) {
  const o = opts || {};
  /* <br> 是真换行：md 里用它把同一条目内的多行分开，不能塌成空格，否则整段挤成一坨 */
  return String(text).split(/<br\s*\/?>/i).map((seg, si) => {
    const parts = seg.split(/(\*\*[^*]+\*\*)/g).filter((s) => s !== '');
    const runs = parts.map((p) => {
      const isBold = o.bold || /^\*\*[^*]+\*\*$/.test(p);
      const clean = p.replace(/^\*\*|\*\*$/g, '').replace(/`/g, '');
      const color = TODO_RE.test(clean) ? TODO_COLOR : o.color;
      return `<w:r>${runProps({ bold: isBold, font: o.font, size: o.size, color })}<w:t xml:space="preserve">${esc(clean)}</w:t></w:r>`;
    }).join('');
    return (si ? '<w:r><w:br/></w:r>' : '') + runs;
  }).join('');
}
function para(text, style, opts) {
  const o = opts || {};
  const pPr = [];
  if (style) pPr.push(`<w:pStyle w:val="${style}"/>`);
  const sp = [];
  if (o.spacing != null) { sp.push(`w:before="${o.spacing}"`, `w:after="${o.spacing}"`); }
  if (o.before != null) sp.push(`w:before="${o.before}"`);
  if (o.after != null) sp.push(`w:after="${o.after}"`);
  if (o.lineExact) sp.push(`w:line="${o.lineExact}" w:lineRule="exact"`);
  else if (o.line) sp.push(`w:line="${o.line}" w:lineRule="auto"`);
  if (sp.length) pPr.push(`<w:spacing ${sp.join(' ')}/>`);
  /* 首行缩进：firstLineChars 按字符数生效（2 字符），firstLine 兜底给不认前者的渲染器 */
  if (o.firstLine) pPr.push(`<w:ind w:firstLineChars="200" w:firstLine="${o.firstLine}"/>`);
  else if (o.indent) pPr.push(`<w:ind w:left="${o.indent}"${o.hanging ? ` w:hanging="${o.hanging}"` : ''}/>`);
  if (o.align) pPr.push(`<w:jc w:val="${o.align}"/>`);
  const color = !o.color && isTodoText(text) ? TODO_COLOR : o.color;
  return `<w:p>${pPr.length ? `<w:pPr>${pPr.join('')}</w:pPr>` : ''}${inlineRuns(text, Object.assign({}, o, { color }))}</w:p>`;
}

/* opts: widths[] / headerFill / borderless / font / centerCols */
function table(items, opts) {
  const o = opts || {};
  const cols = Math.max(...items.map((r) => r.length));
  const totalTwips = CONTENT_TWIPS;
  const widths = o.widths && o.widths.length === cols
    ? o.widths
    : Array(cols).fill(Math.floor(totalTwips / cols));
  const border = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
    .map((d) => `<w:${d} w:val="single" w:sz="4" w:space="0" w:color="808080"/>`).join('');
  const bordersXml = o.borderless
    ? `<w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((d) => `<w:${d} w:val="none" w:sz="0" w:space="0"/>`).join('')}</w:tblBorders>`
    : `<w:tblBorders>${border}</w:tblBorders>`;
  const rowsXml = items.map((row, ri) => {
    const isHeader = ri === 0 && !o.noHeader;
    const tcs = row.concat(Array(cols - row.length).fill('')).map((c, ci) => {
      const shade = isHeader && o.headerFill ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.headerFill}"/>` : '';
      const align = isHeader ? 'center' : (o.centerCols && o.centerCols.indexOf(ci) >= 0 ? 'center' : null);
      const cellTxt = String(c);          // 保留 <br>：表格里也要真换行，不能塌成空格
      const cellColor = !isHeader && isTodoText(cellTxt) ? TODO_COLOR : null;
      return `<w:tc><w:tcPr><w:tcW w:w="${widths[ci]}" w:type="dxa"/>${shade}<w:vAlign w:val="center"/></w:tcPr>${para(cellTxt, null, { bold: isHeader, align, font: o.font, size: o.size, color: cellColor, line: 300 })}</w:tc>`;
    }).join('');
    return `<w:tr>${isHeader ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${tcs}</w:tr>`;
  }).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="${totalTwips}" w:type="dxa"/>${bordersXml}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${rowsXml}</w:tbl>${para('', null)}`;
}

const SECT_PAGE = '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="851" w:footer="992" w:gutter="0"/>';
const SECT_COVER = `<w:sectPr><w:type w:val="nextPage"/>${SECT_PAGE}<w:titlePg/></w:sectPr>`;
const SECT_BODY = `<w:sectPr><w:footerReference w:type="default" r:id="rIdFooter1"/><w:type w:val="nextPage"/>${SECT_PAGE}</w:sectPr>`;
const sectBreak = (xml) => `<w:p><w:pPr>${xml}</w:pPr></w:p>`;

function tocField() {
  return `<w:p><w:pPr><w:spacing w:before="120" w:after="120"/></w:pPr><w:fldSimple w:instr=' TOC \\o "1-3" \\h \\z \\u ' w:dirty="true"><w:r><w:rPr><w:rFonts w:ascii="微软雅黑" w:hAnsi="微软雅黑" w:eastAsia="微软雅黑"/><w:sz w:val="21"/></w:rPr><w:t>（目录将在打开文档时自动生成；若为空白，请右键选择“更新域”）</w:t></w:r></w:fldSimple></w:p>`;
}

/* 拆出封面 / 修订记录 / 目录，其余作为正文 */
function splitFrontMatter(md) {
  const lines = md.split(/\r?\n/);
  const find = (re) => lines.findIndex((l) => re.test(l));
  const iCover = find(/^##\s*封面信息\s*$/);
  const iRev = find(/^##\s*(文档修订记录|修订记录)\s*$/);
  const iToc = find(/^##\s*目\s*录\s*$/);
  const iBody = find(/^##\s*1[.、\s]/);
  const titleLine = lines.find((l) => /^#\s+/.test(l)) || '';
  const title = titleLine.replace(/^#\s+/, '').replace(/^业务需求说明书\s*[:：]\s*/, '').trim();
  if (iCover < 0 || iBody < 0 || iBody < iCover) {
    return { title, cover: null, rev: null, toc: null, body: md, ok: false };
  }
  const seg = (from, to) => (from < 0 ? '' : lines.slice(from + 1, to < 0 ? iBody : to).join('\n'));
  return {
    title,
    cover: seg(iCover, iRev > iCover ? iRev : iToc > iCover ? iToc : iBody),
    rev: iRev > iCover ? seg(iRev, iToc > iRev ? iToc : iBody) : null,
    toc: iToc > iRev ? seg(iToc, iBody) : null,
    body: lines.slice(iBody).join('\n'),
    ok: true,
  };
}

/* 首页版式契约（对齐公司示例首页的实测值，口径见 methods/delivery-docs/README.md §4.4）：
   行标图片 → 标题【需求名】微软雅黑 36pt 加粗居中 → 副标题「业务需求说明书」宋体 24pt 加粗居中
   → 三行无框信息表（左列右对齐、右列左对齐，微软雅黑 16pt 加粗，两列等宽铺满版心）。

   纵向节奏不靠「空几行」叠出来，而是按示例件 PDF 的墨迹实测坐标钉死（pt，从页顶量）：
     行标顶 87.6 · 标题首行 235.1 · 副标题 349.1 · 信息表首行 515.3 · 信息表行距 27.5
   本套件页面是 A4（高 841.9pt），示例件是 Letter（高 792pt），高 49.9pt；
   为了让「重心」一致而不是把内容顶在页面上半截，整块按页高比例下移 shiftPt（≈22pt），
   使封面块中心落在与示例相同的相对页高。要改成与示例页顶严格同距，把 shiftPt 置 0。
   空白一律用固定行高（lineRule=exact）的段占位，段落吸附到 pt 级，字号/样式的默认行距变化也不会再把它顶跑。
   改这些数字前先量示例件（Word 导出 PDF 后取墨迹框），别凭手感调。 */
const COVER = {
  logo: { cx: 4324350, cy: 1327683, topPt: 87.6, maxHPt: 120 },   // 行标：宽 12.01cm，与示例同宽；topPt 是墨迹顶（从页顶量）
  shiftPt: 22,           // A4 比示例 Letter 高 49.9pt 的重心补偿；置 0 则与示例页顶严格同距
  gapAfterLogoPt: 21.5,  // 行标底 → 标题段顶
  titleLinePt: 62.5,     // 标题行距（示例实测：两行墨迹顶相距 62.5pt）
  gapAfterTitlePt: 4.5,   // 标题末行底 → 副标题段顶
  subLinePt: 30,         // 副标题行高
  gapAfterSubPt: 131.7,    // 副标题底 → 信息表顶
  ptTwips: 20,
};
function spacerPt(pt) {
  if (pt <= 0.2) return '';
  return `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="${Math.round(pt * COVER.ptTwips)}" w:lineRule="exact"/></w:pPr></w:p>`;
}
function coverLogo(src, baseDir) {
  const media = registerImage(src, baseDir);
  if (!media) return '';
  /* 宽度按示例件钉死，高度跟随图片自身比例——换了别的行标（--logo）也不会被拉扁；
     过高（如方图）时按 120pt 限高回缩，免得一张竖图把封面顶满 */
  const s = media.size;
  const ratio = s && s.w > 0 ? s.h / s.w : COVER.logo.cy / COVER.logo.cx;
  let cx = COVER.logo.cx;
  let cy = Math.round(cx * ratio);
  const maxCy = Math.round(COVER.logo.maxHPt * 12700);
  if (cy > maxCy) { cy = maxCy; cx = Math.round(cy / ratio); }
  const hPt = cy / 914400 * 72;
  return `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="${Math.round((hPt + 2) * COVER.ptTwips)}" w:lineRule="exact"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${media.id}" name="行标"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${media.id}" name="${media.name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${media.rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}
/* 信息表：三行两列无框，行高 27.5pt（= 示例件实测行距 550 twips 固定行高） */
function coverTable(rows) {
  const w = Math.floor(CONTENT_TWIPS / 2);
  const widths = [w, w];
  const body = rows.map((r) => `<w:tr>${[0, 1].map((ci) => `<w:tc><w:tcPr><w:tcW w:w="${widths[ci]}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${para(r[ci], null, { bold: true, size: 32, font: '微软雅黑', align: ci === 0 ? 'right' : 'left', lineExact: 550 })}</w:tc>`).join('')}</w:tr>`).join('');
  const noBorder = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((d) => `<w:${d} w:val="none" w:sz="0" w:space="0"/>`).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="${CONTENT_TWIPS}" w:type="dxa"/><w:tblBorders>${noBorder}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${widths.map((wd) => `<w:gridCol w:w="${wd}"/>`).join('')}</w:tblGrid>${body}</w:tbl>`;
}

function buildDocx(mdRaw, baseDir, logoPath) {
  MEDIA = [];
  const md = stripAppendix(mdRaw);
  const fm = splitFrontMatter(md);
  const body = [];
  const STYLE_MAP = { 1: 'Title', 2: 'Heading1', 3: 'Heading2', 4: 'Heading3', 5: 'Heading4', 6: 'Heading4' };

  /* 第 1 页：封面（严格对齐公司示例首页：行标 + 标题 36pt 微软雅黑 + 副标题 24pt 宋体 + 三行无框信息表） */
  if (fm.ok) {
    /* 各元素的高度一律用固定行高（lineRule=exact）钉死，空白用同口径的占位段补，
       这样段落推进是确定值，不随字号/字体默认行距漂移，也不必靠「数空行」凑版式 */
    body.push(spacerPt(COVER.logo.topPt + COVER.shiftPt - 72));   // 页顶 → 行标
    if (logoPath && fs.existsSync(logoPath)) {
      body.push(coverLogo(logoPath, baseDir));
      body.push(spacerPt(COVER.gapAfterLogoPt));
    }
    const name = /^【.*】$/.test(fm.title) ? fm.title : '【' + fm.title + '】';
    const tlen = fm.title.length;
    const nameSize = tlen > 34 ? 56 : tlen > 24 ? 64 : 72;   // 默认 36pt，超长标题逐级降号，避免折行成三行
    body.push(para(name, null, { align: 'center', bold: true, size: nameSize, font: '微软雅黑', before: 0, after: 0, lineExact: COVER.titleLinePt * COVER.ptTwips }));
    body.push(spacerPt(COVER.gapAfterTitlePt));
    body.push(para('业务需求说明书', null, { align: 'center', bold: true, size: 48, font: '宋体', before: 0, after: 0, lineExact: COVER.subLinePt * COVER.ptTwips }));
    body.push(spacerPt(COVER.gapAfterSubPt));
    const coverT = parseTables(fm.cover || '')[0];
    const coverRows = coverT ? [coverT.header].concat(coverT.rows) : [];
    const kv = {};
    coverRows.slice(1).forEach((r) => { if (r[0]) kv[String(r[0]).replace(/\s+/g, '')] = (r[1] || '').trim(); });
    body.push(coverTable([
      ['需求部门：', kv['需求部门'] || ''],
      ['提案负责人：', kv['提案负责人'] || ''],
      ['日          期：', kv['日期'] || ''],
    ]));
    body.push(sectBreak(SECT_COVER));
  }

  /* 第 2 页：文档修订记录 */
  if (fm.rev) {
    body.push(para('文档修订记录', null, { bold: true, size: 32, font: '微软雅黑', before: 240, after: 240 }));
    const revT = parseTables(fm.rev)[0];
    const rows = (revT ? [revT.header].concat(revT.rows) : []).filter((r) => r.some((c) => String(c).trim()));
    while (rows.length < 3) rows.push(['', '', '', '', '']);
    body.push(table(rows, { widths: [1100, 1500, 4000, 1400, 1026], headerFill: 'D9D9D9', font: '宋体', size: 20 }));
  }

  /* 第 3 页：目录 */
  if (fm.ok) body.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');   // 修订记录 → 目录：同节内分页，共用页脚页码
  if (fm.toc) {
    body.push(para('目  录', null, { align: 'center', bold: true, size: 36, font: '微软雅黑', before: 240, after: 360 }));
    body.push(tocField());
  }
  if (fm.ok) body.push(sectBreak(SECT_BODY));

  /* 正文 */
  /* 版式契约：正文段落首行缩进 2 字符（firstLineChars=200）+ 1.5 倍行距（line=360）；
     列表按 md 缩进深度逐级左移，嵌套条目不得压成同一层——否则整段读起来像一坨。 */
  const BODY = { firstLine: 420, line: 360, after: 120 };
  const lines = fm.body.split(/\r?\n/);
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();
    if (!t) { i++; continue; }
    const img = t.match(/^!\[([^\]]*)\]\(([^)]+)\)\s*$/);
    if (img) { body.push(imageXml(img[2].trim(), img[1].trim(), baseDir)); i++; continue; }
    if (/^\s*\|/.test(line) && i + 1 < lines.length && isSeparator(lines[i + 1])) {
      const rows = [splitRow(line)];
      let j = i + 2;
      while (j < lines.length && /^\s*\|/.test(lines[j])) {
        if (!isSeparator(lines[j])) rows.push(splitRow(lines[j]));
        j++;
      }
      body.push(table(rows));
      i = j;
      continue;
    }
    const h = t.match(/^(#{1,6})\s+(.*)$/);
    if (h) { body.push(para(h[2].trim(), STYLE_MAP[h[1].length])); i++; continue; }
    if (/^---+$/.test(t)) { i++; continue; }
    if (/^>\s?/.test(t)) { body.push(para(t.replace(/^>\s?/, ''), 'Quote')); i++; continue; }
    const li = line.match(/^([ \t]*)([-*]|\d+[.、)])\s+(.*)$/);
    if (li) {
      const depth = Math.min(3, Math.floor(li[1].replace(/\t/g, '  ').length / 2));
      const left = 420 * (depth + 1);
      const prefix = /^[-*]$/.test(li[2]) ? '• ' : li[2] + ' ';
      body.push(para(prefix + li[3], null, { indent: left, hanging: 240, line: 360, after: 60 }));
      i++;
      continue;
    }
    body.push(para(t, null, BODY));
    i++;
  }

  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body.join('')}${fm.ok ? SECT_BODY : `<w:sectPr>${SECT_PAGE}</w:sectPr>`}</w:body></w:document>`;

  const styleOf = (id, name, size, bold, font, align) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr>${align ? `<w:jc w:val="${align}"/>` : ''}<w:spacing w:before="240" w:after="120" w:line="320" w:lineRule="auto"/><w:outlineLvl w:val="${id === 'Title' ? 9 : Number(id.replace(/\D/g, '')) - 1}"/></w:pPr><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:eastAsia="${font}"/><w:b w:val="${bold}"/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr></w:style>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="宋体"/><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:line="360" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="宋体"/><w:sz w:val="21"/></w:rPr></w:style>${styleOf('Title', 'Title', 36, 1, '黑体', 'center')}${styleOf('Heading1', 'heading 1', 32, 1, '黑体')}${styleOf('Heading2', 'heading 2', 28, 1, '黑体')}${styleOf('Heading3', 'heading 3', 24, 1, '黑体')}${styleOf('Heading4', 'heading 4', 22, 1, '宋体')}<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:rPr><w:color w:val="666666"/><w:sz w:val="19"/></w:rPr></w:style></w:styles>`;

  const footer = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`;
  const settings = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:updateFields w:val="true"/></w:settings>`;

  const exts = [...new Set(MEDIA.map((m) => m.ext))];
  const extTypes = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp' };
  const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${exts.map((e) => `<Default Extension="${e}" ContentType="${extTypes[e] || 'application/octet-stream'}"/>`).join('')}<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>`;
  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rIdFooter1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>${MEDIA.map((m) => `<Relationship Id="${m.rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.name}"/>`).join('')}</Relationships>`;

  const files = [
    { name: '[Content_Types].xml', data: types },
    { name: '_rels/.rels', data: rootRels },
    { name: 'word/document.xml', data: document },
    { name: 'word/styles.xml', data: styles },
    { name: 'word/settings.xml', data: settings },
    { name: 'word/footer1.xml', data: footer },
    { name: 'word/_rels/document.xml.rels', data: docRels },
  ];
  MEDIA.forEach((m) => files.push({ name: 'word/media/' + m.name, data: m.buf }));
  return { buffer: zip(files), images: MEDIA.length, frontMatter: fm.ok };
}

/* ---------- 目录域更新（可选，依赖本机 Word COM；失败不阻断） ---------- */
function updateFieldsWithWord(file) {
  const q = (v) => String(v).replace(/'/g, "''");
  const lines = [
    "$ErrorActionPreference='Stop'",
    'try {',
    '  $w = New-Object -ComObject Word.Application',
    '  $w.Visible = $false',
    '  $w.DisplayAlerts = 0',
    "  $d = $w.Documents.Open('" + q(path.resolve(file)) + "')",
    '  if ($d.TablesOfContents.Count -gt 0) { $d.TablesOfContents.Item(1).Update() | Out-Null }',
    '  $d.Fields.Update() | Out-Null',
    '  $d.Repaginate()',
    '  $d.Save()',
    '  $d.Close($false)',
    '  $w.Quit()',
    "  Write-Output 'FIELDS_OK'",
    "} catch { try { $w.Quit() } catch {}; Write-Output ('ERR: ' + $_.Exception.Message) }",
  ].join('\n');
  try {
    const r = spawnSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', lines], { encoding: 'utf8', timeout: 180000 });
    const out = ((r.stdout || '') + (r.stderr || '')).trim();
    if (/FIELDS_OK/.test(out)) return { ok: true };
    const last = out.split('\n').filter(Boolean).slice(-1)[0] || '未检测到 Word';
    return { ok: false, reason: last };
  } catch (e) {
    return { ok: false, reason: e.message };
  }
}

/* ---------- 产物写出 ---------- */
const caseRows = [EXTERNAL_COLUMNS.slice()];
dataRows.forEach((r) => caseRows.push(EXTERNAL_COLUMNS.map((c) => cell(r, header, c))));

let systemRows = null;
if (SYSTEMS) {
  if (!fs.existsSync(SYSTEMS)) fail('系统列表不存在：' + SYSTEMS);
  const raw = fs.readFileSync(SYSTEMS, 'utf8');
  const csv = raw.split(/\r?\n/).map((l) => l.split(',')).filter((r) => r.some((c) => c.trim()));
  systemRows = csv[0] && csv[0][0].includes('系统') ? csv : [['系统编号', '系统名称'], ...csv];
}

const xlsxPath = path.join(outDir, 'uat-test-cases.xlsx');
fs.writeFileSync(xlsxPath, buildXlsx(caseRows, systemRows));
console.log('已生成：' + xlsxPath + `（${dataRows.length} 条案例，14 列）`);

if (DOC) {
  const docxPath = path.join(outDir, 'business-requirement-doc.docx');
  const built = buildDocx(docText, path.dirname(path.resolve(DOC)), LOGO_PATH);
  fs.writeFileSync(docxPath, built.buffer);
  const stripped = APPENDIX_RE.test(docText);
  console.log('已生成：' + docxPath + (stripped ? '（内部附录已截断）' : '（未匹配到内部附录，原样生成）') + `（图片 ${built.images} 张；封面/修订/目录 ${built.frontMatter ? '已生成' : '未识别，按普通章节输出'}）`);
  if (FLAG('update-fields')) {
    const r = updateFieldsWithWord(docxPath);
    if (r.ok) console.log('目录已更新：已重建目录域并回存，页码按实际分页计算。');
    else console.warn('警告：未能自动更新目录域（' + r.reason + '）。请在 Word 中打开后按 Ctrl+A 再按 F9 更新域。');
  } else if (built.frontMatter) {
    console.log('提示：目录为 Word 域，首次打开需按 Ctrl+A → F9 更新；或加 --update-fields 在本机装 Word 时自动完成。');
  }
}
console.log('\nEMIT 完成：请人工抽检表头样式与分页，再把两份文件纳入同版本冻结。');
