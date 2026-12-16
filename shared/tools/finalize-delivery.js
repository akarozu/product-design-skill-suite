#!/usr/bin/env node
/* finalize-delivery.js — 交付包收口：角色映射 + 引用完整性校验 + 生成 package-manifest.json
 *
 * 为什么需要它：交付包里的文件角色（prototype_annotated / design_slice_asset …）
 * 过去靠人手工改写 package-manifest.json，改漏一项就出现"清单说得天花乱坠、包里没有"。
 * 这里把角色映射变成规则，并把"标注版引用的 css/js 是否真的在包里"列为硬校验。
 *
 * 用法：
 *   node finalize-delivery.js <delivery目录> [--check] [--no-design] [--version vX.Y]
 *
 *   --check            只校验并打印角色表，不写 manifest（对已冻结的包做体检用）
 *   （默认）           要求包内带 design/ 切图四件套，防止"忘了判定"静默通过
 *   --no-design        显式豁免切图校验——仅当 freeze-record.md 已判定本迭代不需要前端交接物时使用
 *   --require-design   兼容旧写法的别名（与默认等价；与 --no-design 互斥）
 *   --version <v>      覆盖 manifest 的 version 字段（默认取目录名）
 *
 * 退出码：0 通过 / 1 校验失败（缺件、引用断链、切图不成套） / 2 参数或环境错误
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ARGV = process.argv.slice(2);
const DIR = ARGV[0];
if (!DIR || DIR.startsWith('--')) {
  console.error('用法：node finalize-delivery.js <delivery目录> [--check] [--no-design] [--version vX.Y]');
  process.exit(2);
}
const ROOT = path.resolve(DIR);
if (!fs.existsSync(ROOT) || !fs.statSync(ROOT).isDirectory()) {
  console.error('错误：交付目录不存在 ' + ROOT);
  process.exit(2);
}
const CHECK_ONLY = ARGV.includes('--check');
const NO_DESIGN = ARGV.includes('--no-design');
const REQUIRE_DESIGN_ARG = ARGV.includes('--require-design');
if (NO_DESIGN && REQUIRE_DESIGN_ARG) {
  console.error('错误：--no-design 与 --require-design 互斥，不能同时使用');
  process.exit(2);
}
/* 默认要求 design/；只有显式 --no-design 才豁免（必须与 freeze-record.md 的判定一致） */
const REQUIRE_DESIGN = !NO_DESIGN;
const vIdx = ARGV.indexOf('--version');
const VERSION = vIdx >= 0 ? ARGV[vIdx + 1] : path.basename(ROOT);

const SKIP = new Set(['package-manifest.json']);
const errors = [];
const warnings = [];

function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.tmp') || e.name === '.DS_Store' || e.name === '.chrome-lock') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.isFile()) out.push(p);
  }
  return out;
}

const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

/* ---------- 角色映射 ---------- */
function roleOf(p) {
  if (p === 'hotline-review-package.md') return 'review_entrypoint';
  if (p === 'delivery-manifest.md') return 'delivery_manifest';
  if (p === 'index-dev.html' || p.endsWith('/index-dev.html')) return 'prototype_annotated';
  if (/^dev-annotate\.(js|css)$/.test(path.basename(p))) return 'prototype_annotated_asset';
  if (p === 'index.html' || p.endsWith('/index.html')) return 'prototype_entry';
  if (p.endsWith('prototype-readme.md')) return 'prototype_readme';
  if (/\.(xlsx|docx)$/i.test(p)) return 'delivery_doc';
  if (p.endsWith('-prd.md')) return 'prd';
  if (path.basename(p) === 'DESIGN-SPEC.md') return 'design_spec';
  if (path.basename(p) === 'SLICES.md') return 'design_slices';
  if (path.basename(p) === 'slices.html') return 'design_slices_page';
  if (p.startsWith('design/') && /\.(png|jpg|jpeg|webp|svg)$/i.test(p)) return 'design_slice_asset';
  if (p.startsWith('design/') && path.basename(p) === 'README.md') return 'design_readme';
  if (/\.(js|css|json)$/i.test(p) && /(^|\/)prototype\//.test(p)) return 'prototype_asset';
  return 'other';
}

/* ---------- 引用完整性：入口 html 引用的本地 css/js 必须在包内 ---------- */
function checkRefs(htmlPath) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const dir = path.dirname(htmlPath);
  const refs = [];
  const re = /(?:src|href)\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(html))) {
    const raw = m[1].trim();
    if (/^(https?:|data:|mailto:|#|\/\/)/i.test(raw)) continue;
    refs.push(raw.split('?')[0].split('#')[0]);
  }
  const missing = refs.filter((r) => r && !fs.existsSync(path.join(dir, r)));
  if (missing.length) errors.push(`${rel(htmlPath)} 引用的本地资源在包内不存在：${[...new Set(missing)].join('、')}`);
  return refs;
}

/* ---------- 主流程 ---------- */
const files = walk(ROOT, []).filter((f) => !SKIP.has(rel(f))).sort((a, b) => rel(a).localeCompare(rel(b)));
const roles = files.map((f) => ({ role: roleOf(rel(f)), path: rel(f), abs: f }));

const has = (name) => files.some((f) => rel(f) === name);
const hasAny = (pred) => files.some((f) => pred(rel(f)));

/* 必备件 */
for (const req of ['hotline-review-package.md']) {
  if (!has(req)) errors.push(`缺少必需文件：${req}`);
}
if (!hasAny((p) => p.endsWith('-prd.md'))) warnings.push('包内未找到 PRD（*-prd.md）');
if (!hasAny((p) => p === 'index.html' || p.endsWith('/index.html'))) errors.push('缺少原型入口 index.html');

/* 标注版三件套：要么齐、要么都没有 */
const annotated = hasAny((p) => path.basename(p) === 'index-dev.html');
const devJs = hasAny((p) => path.basename(p) === 'dev-annotate.js');
const devCss = hasAny((p) => path.basename(p) === 'dev-annotate.css');
if (annotated && !(devJs && devCss)) {
  errors.push('交付了尺寸标注版 index-dev.html，但缺少 dev-annotate.js / dev-annotate.css，开发打开就是残页');
}
if (!annotated && (devJs || devCss)) {
  errors.push('包内有 dev-annotate 文件但没有 index-dev.html：半套标注资产，请补入口或整体剔除');
}

/* 切图成套性：默认必查；仅 --no-design 显式豁免 */
const assets = files.filter((f) => rel(f).startsWith('design/') && /\.png$/i.test(f));
if (NO_DESIGN) {
  if (hasAny((p) => p.startsWith('design/'))) {
    errors.push('包内带 design/ 却传了 --no-design：豁免与包内容矛盾，请去掉 --no-design 或移除切图');
  }
} else {
  if (!hasAny((p) => p.startsWith('design/'))) {
    errors.push('未带 design/ 页面切图（如已判定本迭代不需要前端交接物，须在 freeze-record.md 记录原因并加 --no-design）');
  }
  for (const req of ['design/DESIGN-SPEC.md', 'design/SLICES.md']) {
    if (!has(req)) errors.push(`缺少设计交付件：${req}`);
  }
  if (!hasAny((p) => path.basename(p) === 'slices.html')) {
    errors.push('缺少切图对照页 design/slices.html');
  }
  const bases = {};
  for (const a of assets) {
    const n = path.basename(a, '.png');
    const base = n.replace(/@[23]x$/, '');
    bases[base] = bases[base] || { 1: 0, 2: 0, 3: 0 };
    bases[base][n.includes('@2x') ? 2 : n.includes('@3x') ? 3 : 1] = 1;
  }
  for (const [base, s] of Object.entries(bases)) {
    if (!s[1]) errors.push(`切图 ${base} 缺 @1x 档`);
    if (!s[2]) errors.push(`切图 ${base} 缺 @2x 档（移动端必须齐）`);
    if (!s[3]) warnings.push(`切图 ${base} 缺 @3x 档（高倍屏会糊）`);
  }
  if (!assets.length) errors.push('design/ 目录下没有任何切图资源');
}

/* html 引用完整性 */
for (const f of files.filter((x) => /\.html$/i.test(x))) checkRefs(f);

/* 重复文件提醒（同一资源在两处出现，容易改一份忘一份） */
const byName = {};
for (const f of files) {
  const n = path.basename(f);
  if (!/\.(js|css)$/i.test(n)) continue;
  (byName[n] = byName[n] || []).push(rel(f));
}
for (const [n, list] of Object.entries(byName)) {
  if (list.length > 1) warnings.push(`${n} 在包内出现 ${list.length} 次：${list.join('、')}`);
}

/* ---------- 输出 ---------- */
const width = Math.max(...roles.map((r) => r.role.length), 5);
console.log(`交付目录：${ROOT}`);
console.log(`文件数：${files.length}　版本：${VERSION}　模式：${CHECK_ONLY ? '检查（不写盘）' : '写入 manifest'}　切图校验：${NO_DESIGN ? '已豁免（--no-design）' : '要求 design/'}`);
console.log('');
for (const r of roles) console.log(`  ${r.role.padEnd(width)}  ${r.path}`);

if (warnings.length) {
  console.log('\n提醒（不阻断）：');
  warnings.forEach((w) => console.log('  · ' + w));
}
if (errors.length) {
  console.log(`\n校验失败（${errors.length} 项）：`);
  errors.forEach((e) => console.log('  × ' + e));
  process.exit(1);
}

if (!CHECK_ONLY) {
  const pkg = {
    schema_version: 1,
    package_type: 'hotline-portable-delivery',
    version: VERSION,
    entrypoint: 'hotline-review-package.md',
    files: roles.map((r) => ({ role: r.role, path: r.path, sha256: sha(r.abs) })),
  };
  const out = path.join(ROOT, 'package-manifest.json');
  const raw = JSON.stringify(pkg, null, 2) + '\n';
  fs.writeFileSync(out, raw, 'utf8');
  pkg.manifest_sha256 = crypto.createHash('sha256').update(raw).digest('hex');
  fs.writeFileSync(out, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
  console.log('\npackage-manifest.json 已写入，manifest_sha256=' + pkg.manifest_sha256);
} else {
  console.log('\n检查通过（未写盘）。去掉 --check 生成 package-manifest.json。');
}
