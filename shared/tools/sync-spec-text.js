#!/usr/bin/env node
/* sync-spec-text.js —— 跨文件机械文本同步（改名 / 部门 / 规则口径的批量落地与复核）
   ================================================================
   解决的问题（对应 2026-12-14 manager-connect 迭代「一次小改跑 10 分钟」的复盘）：
     ① 需求改名波及 13 份文档，逐份 Edit 往返十余次，上下文与工具调用成本远高于改动本身
     ② 逐份改必然漏改（本次实测：原型侧 3 份文档标题仍是旧名，change-log 却已声明"全部同步"）
     ③ 改完无法证明"改干净了"——只能靠再 grep 一遍，且分不清"漏改"与"刻意保留的历史记录"
     ④ patch-template.js 是「一个补丁一条锚点」，跨 13 文件要手写 13 条，不可复用

   与 patch-template.js 的分工：
     patch-template.js —— 单文件、多条异构补丁、含 append 语义，适合改逻辑与结构
     sync-spec-text.js —— 多文件、同一条替换规则广播，规则外置为 JSON，可反复执行（幂等）

   用法：
     node sync-spec-text.js <rules.json>                  # 干跑：只统计影响面，不写盘
     node sync-spec-text.js <rules.json> --apply          # 实际写入（全量校验通过才写）
     node sync-spec-text.js <rules.json> --verify         # 只读校验：残留是否只剩声明保留项
     node sync-spec-text.js <rules.json> --root <目录>     # 覆盖规则文件里的 root
     node sync-spec-text.js <rules.json> --only R1,R3     # 只跑指定规则
   退出码：0 通过 / 1 断言不符或验证未通过 / 2 参数或规则文件有误

   规则文件契约（JSON）：
     {
       "name":    "2026-12-14 名称与部门同步",
       "root":    "D:/WorkBudyy/xez-mini-program",     // 可选，默认取规则文件所在目录
       "include": ["requirements/iterations/X/**\\/*.md"],  // 目标文件集（glob，支持 ** * ?）
       "exclude": ["**\\/_archive\\/**"],                    // 可选，先从文件集剔除
       "rules": [{
         "id":      "R1",                              // 必填，唯一
         "label":   "需求名称",                         // 可读说明
         "mode":    "literal",                         // literal（默认，字面量）| regex
         "flags":   "g",                               // 仅 regex 用，默认 g
         "find":    "旧名称",                           // 必填，非空
         "replace": "新名称",                           // 必填，且不得与 find 相同
         "expectBefore": 15,                           // 可选，干跑/写入前断言命中总数（防误伤）
         "skip": [                                     // 可选，保留项：不替换，但断言残留数量
           { "file": "…/change-log.md", "count": 1, "why": "变更记录须保留旧名原文" }
         ]
       }]
     }

   hard rules（违反即整体退出，不半改）：
     [1] 任一条规则校验失败 —— 一个字节都不写
     [2] skip 的 file 支持「全路径」或「路径后缀」匹配，后缀命中多个文件时逐个断言
     [3] --verify 判据：非 skip 文件残留必须为 0；skip 文件残留必须**恰好**等于声明值
         （声明 1 而实际 2 = 又漏了一处；声明 1 而实际 0 = 声明过期，两者都是失败）
     [4] --apply 写完立即在内存中复核一次，等价于自动跑 --verify
   ================================================================ */

const fs = require('fs');
const path = require('path');

const argv = process.argv.slice(2);
const FLAG = (n) => argv.includes('--' + n);
function arg(name, def = '') {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : def;
}

const RULES_FILE = argv.find((a) => !a.startsWith('--') && a !== arg('root'));
const APPLY = FLAG('apply');
const VERIFY = FLAG('verify');
const QUIET = FLAG('quiet');
const ONLY = arg('only', '').split(',').map((s) => s.trim()).filter(Boolean);

function die(msg, code = 2) { console.error('✖ ' + msg); process.exit(code); }

if (!RULES_FILE) die('用法：node sync-spec-text.js <rules.json> [--apply|--verify] [--root <目录>] [--only R1,R3]');
if (APPLY && VERIFY) die('--apply 与 --verify 互斥：先干跑确认影响面，再 --apply，最后 --verify');
if (!fs.existsSync(RULES_FILE)) die('规则文件不存在：' + RULES_FILE);

let CFG;
try { CFG = JSON.parse(fs.readFileSync(RULES_FILE, 'utf8')); }
catch (e) { die('规则文件不是合法 JSON：' + e.message); }

const ROOT = path.resolve(arg('root', '') || CFG.root || path.dirname(RULES_FILE));
if (!fs.existsSync(ROOT)) die('root 不存在：' + ROOT);

/* ---------------- glob ---------------- */
function globToRe(g) {
  let re = '';
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === '*') {
      if (g[i + 1] === '*') {
        i++;
        if (g[i + 1] === '/') { i++; re += '(?:[^/]*/)*'; } else { re += '.*'; }
      } else re += '[^/]*';
    } else if (c === '?') re += '[^/]';
    else if ('.+^$()[]{}|\\'.includes(c)) re += '\\' + c;
    else re += c;
  }
  return new RegExp('^' + re + '$');
}

function expandTargets() {
  const inc = Array.isArray(CFG.include) ? CFG.include : (CFG.include ? [CFG.include] : []);
  if (!inc.length) die('规则文件缺少 include（目标文件集）');
  const exc = (CFG.exclude || []).map(globToRe);
  const set = new Set();
  for (const pat of inc) {
    let found = [];
    try { found = fs.globSync(pat, { cwd: ROOT }) || []; }
    catch (e) { die('glob 展开失败：' + pat + ' — ' + e.message); }
    for (let f of found) {
      f = String(f).split(path.sep).join('/');
      if (exc.some((r) => r.test(f))) continue;
      set.add(f);
    }
  }
  return [...set].sort();
}

/* ---------------- 规则编译 ---------------- */
function compileRules() {
  const raw = Array.isArray(CFG.rules) ? CFG.rules : [];
  if (!raw.length) die('规则文件缺少 rules');
  const seen = new Set();
  return raw.map((r, i) => {
    const id = r.id || 'R' + (i + 1);
    if (seen.has(id)) die('规则 id 重复：' + id);
    seen.add(id);
    if (!r.find) die(`规则 ${id} 的 find 为空`);
    if (r.replace == null) die(`规则 ${id} 缺少 replace`);
    if (r.find === r.replace) die(`规则 ${id} 的 find 与 replace 相同，无意义`);
    const mode = r.mode || 'literal';
    if (!['literal', 'regex'].includes(mode)) die(`规则 ${id} 的 mode 非法：${mode}（只支持 literal / regex）`);
    let gRe = null;
    if (mode === 'regex') {
      const flags = (r.flags || 'g').includes('g') ? (r.flags || 'g') : (r.flags || '') + 'g';
      try { gRe = new RegExp(r.find, flags); } catch (e) { die(`规则 ${id} 的正则非法：${e.message}`); }
    }
    return {
      id, label: r.label || id, mode, find: r.find, replace: String(r.replace), gRe,
      expectBefore: r.expectBefore == null ? null : Number(r.expectBefore),
      skip: Array.isArray(r.skip) ? r.skip : [],
      on: !ONLY.length || ONLY.includes(id),
    };
  });
}

const count = (text, rule) => rule.mode === 'literal'
  ? text.split(rule.find).length - 1
  : (text.match(rule.gRe) || []).length;

const apply_ = (text, rule) => rule.mode === 'literal'
  ? text.split(rule.find).join(rule.replace)
  : text.replace(rule.gRe, rule.replace);

/* skip 匹配：全路径相等 或 路径后缀（/ 前切分） */
function skipOf(rule, rel) {
  return rule.skip.find((s) => {
    const f = String(s.file).split(path.sep).join('/');
    return rel === f || rel.endsWith('/' + f.replace(/^\.?\//, ''));
  });
}

/* ---------------- 主流程 ---------------- */
const targets = expandTargets();
if (!targets.length) die('文件集为空，检查 include / exclude / root（root=' + ROOT + '）');

const rules = compileRules().filter((r) => r.on);
if (!rules.length) die('--only 未命中任何规则');

const original = new Map();
for (const rel of targets) original.set(rel, fs.readFileSync(path.join(ROOT, rel), 'utf8'));

const next = new Map(original);
const fails = [];
const lines = [];

console.log(`规则集：${CFG.name || path.basename(RULES_FILE)}`);
console.log(`root：${ROOT}`);
console.log(`目标文件：${targets.length} 个　规则：${rules.length} 条　模式：${VERIFY ? 'VERIFY（只读校验）' : APPLY ? 'APPLY（写入）' : 'DRY-RUN（干跑）'}`);

for (const rule of rules) {
  let total = 0; const hits = [];
  for (const rel of targets) {
    const n = count(original.get(rel), rule);
    if (!n) continue;
    total += n;
    const sk = skipOf(rule, rel);
    hits.push({ rel, n, sk });
    if (sk) {
      const want = sk.count == null ? 0 : Number(sk.count);
      if (n !== want) {
        fails.push(`${rule.id} ${rule.label}：${rel} 声明保留 ${want} 处，实际 ${n} 处（${n > want ? '仍有漏改' : '声明已过期'}）`);
      }
    } else if (!VERIFY) {
      next.set(rel, apply_(next.get(rel), rule));
    }
  }

  if (!VERIFY && rule.expectBefore != null && total !== rule.expectBefore) {
    fails.push(`${rule.id} ${rule.label}：命中 ${total} 处，与规则声明的 expectBefore=${rule.expectBefore} 不符（文件集或文案已变，先干跑核对再动）`);
  }

  if (VERIFY) {
    const residual = hits.filter((h) => !h.sk).reduce((a, h) => a + h.n, 0);
    const kept = hits.filter((h) => h.sk).reduce((a, h) => a + h.n, 0);
    const ok = residual === 0;
    if (!ok) fails.push(`${rule.id} ${rule.label}：残留 ${residual} 处旧文案未声明（应为 0）`);
    lines.push(`${ok ? 'OK  ' : 'FAIL'}  ${rule.id}  ${rule.label}　残留 ${total} 处（未声明 ${residual} / 声明保留 ${kept}）`);
    if (!ok && !QUIET) {
      hits.filter((h) => !h.sk).forEach((h) => lines.push(`        ↳ 未声明残留 ${h.n} 处  ${h.rel}`));
    }
  } else {
    lines.push(`▸ ${rule.id}  ${rule.label}　命中 ${total} 处 / ${hits.length} 个文件`);
    if (!QUIET) {
      hits.forEach((h) => lines.push(
        h.sk
          ? `    ${String(h.n).padStart(3)}  ${h.rel}   [保留·断言 ${h.sk.count == null ? 0 : h.sk.count}]${h.sk.why ? ' ' + h.sk.why : ''}`
          : `    ${String(h.n).padStart(3)}  ${h.rel}   → 替换`
      ));
    }
  }
}

const changed = [...next.entries()].filter(([rel, s]) => s !== original.get(rel));
let repl = 0;
for (const rule of rules) for (const [rel, s] of changed) repl += count(original.get(rel), rule) - count(s, rule);

console.log('\n— 明细 —');
lines.forEach((l) => console.log(l));

if (fails.length) {
  console.log('\n— 断言失败 —');
  fails.forEach((f) => console.log('  ✖ ' + f));
}

if (VERIFY) {
  console.log('\n— 汇总 —');
  console.log(`断言失败 ${fails.length} 项`);
  console.log(fails.length ? '\nVERIFY FAIL —— 仍存在未声明的旧文案或声明的保留数量不符' : '\nVERIFY PASS —— 旧文案已清零，残留均为规则中显式声明的保留项');
  process.exit(fails.length ? 1 : 0);
}

console.log('\n— 汇总 —');
console.log(`待改动 ${changed.length} 个文件 / ${repl} 处替换；断言失败 ${fails.length} 项`);

if (fails.length) {
  console.log('\n未写盘。修正规则或文件集后重跑。');
  process.exit(1);
}

if (!APPLY) {
  console.log('\n（干跑完成，未写盘。确认影响面无误后加 --apply 实际写入。）');
  process.exit(0);
}

for (const [rel, s] of changed) fs.writeFileSync(path.join(ROOT, rel), s, 'utf8');
console.log(`\nAPPLIED ${changed.length} 个文件 / ${repl} 处替换`);

/* [4] 写后自检：等价于立即跑一遍 --verify */
const residual = [];
for (const rule of rules) {
  for (const rel of targets) {
    const n = count(fs.readFileSync(path.join(ROOT, rel), 'utf8'), rule);
    if (!n) continue;
    const sk = skipOf(rule, rel);
    if (sk) {
      const want = sk.count == null ? 0 : Number(sk.count);
      if (n !== want) residual.push(`${rule.id}：${rel} 保留 ${want} 实为 ${n}`);
    } else residual.push(`${rule.id}：${rel} 残留 ${n} 处未替换`);
  }
}
if (residual.length) {
  console.log('\n写后自检 FAIL：');
  residual.forEach((r) => console.log('  ✖ ' + r));
  process.exit(1);
}
console.log('写后自检 PASS：旧文案已清零，剩余命中均为声明保留项。');
