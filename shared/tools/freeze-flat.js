#!/usr/bin/env node
/* freeze-flat.js — 平铺布局版本冻结 + 交付包生成适配器
   专治 create-freeze-snapshot.js 硬编码 working/ 布局、而项目是平铺布局的问题。
   平铺布局：需求 md 直放 iteration 根；原型 mobile/admin/xe-site 直放原型迭代根。

   用法：
     node freeze-flat.js --iteration <需求迭代目录> --prototype <原型迭代目录|->
       --version vX.Y [--req-id REQ-xxxx] [--req-name 需求名] [--prds 'a.md,b.md,...']
       [--suite <skill-suite根>] [--delivery <delivery根>]
       [--dry-run] [--apply]

   四个动作（一次完成）：
     S1 冻结快照：复制平铺源 → releases/{v}/，生成 snapshot-manifest.json
     S2 校验快照：调用 verify-freeze.js（需 --delivery 与 --apply 时）
     S3 生成交付包：delivery/{v}/ 含截断 PRD + 三端原型 + prototype-readme + package-manifest
     S4 生成评审入口骨架：multica-review-package.md

   子迭代合并（可选）：
     --extra-prds '子迭代PRD相对迭代根,逗号分隔'   如 'xe-site-customer-prd.md'
     --extra-proto <子迭代原型目录>                  如 product-prototypes/iterations/2026-09-scene-qrcode-customer/xe-site

   --dry-run 默认：只打印将复制/生成哪些文件，不写盘。
   --apply 才实际写盘。 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function fail(msg) { console.error('错误：' + msg); process.exit(2); }

/* ---------- 参数解析 ---------- */
const argv = process.argv.slice(2);
function arg(name, def) {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : def;
}
const FLAG = (name) => argv.includes('--' + name);
const _iterArg = arg('iteration', '');
const ITER = _iterArg ? path.resolve(_iterArg) : '';
const _protoArg = arg('prototype', '');
const PROTO = _protoArg === '-' ? null : (_protoArg ? path.resolve(_protoArg) : null);
const VER = arg('version', '');
const REQ_ID = arg('req-id', '');
const REQ_NAME = arg('req-name', '');
const EXTRA_PRDS = (arg('extra-prds', '') || '').split(',').map((s) => s.trim()).filter(Boolean);
const _extraProtoArg = arg('extra-proto', '');
const EXTRA_PROTO = _extraProtoArg ? path.resolve(_extraProtoArg) : null;
const SUITE = path.resolve(arg('suite', 'D:/WorkBudyy/product-design-skill-suite'));
const DELIVERY_ROOT = arg('delivery', '');
const APPLY = FLAG('apply');
const VERIFY = !FLAG('no-verify');

if (!ITER || !VER) fail('用法见文件头：--iteration 与 --version 必填');
if (!/^v[0-9]+\.[0-9]+(?:-[a-z0-9.]+)?$/.test(VER)) fail('版本格式不合法：' + VER);

/* ---------- 工具 ---------- */
function digest(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function listFiles(root, excludeSet) {
  return fs.readdirSync(root, { withFileTypes: true }).flatMap((e) => {
    const t = path.join(root, e.name);
    if (e.isDirectory()) {
      if (excludeSet && excludeSet.has(e.name)) return [];
      return listFiles(t, excludeSet);
    }
    if (!e.isFile()) return [];
    if (excludeSet && excludeSet.has(e.name)) return [];
    return [t];
  });
}
function rel(p, root) { return path.relative(root, p).split(path.sep).join('/'); }
function writeManifest(snapshotRoot, sourceRoot, version) {
  const files = listFiles(snapshotRoot, new Set(['snapshot-manifest.json', '.tmp-verify', '.tmp-rollback-', 'releases', 'working']))
    .map((f) => ({ path: rel(f, snapshotRoot), sha256: digest(f) }))
    .sort((a, b) => a.path.localeCompare(b.path));
  const manifest = { version, generated_at: new Date().toISOString(), source: sourceRoot, files };
  const mf = path.join(snapshotRoot, 'snapshot-manifest.json');
  fs.writeFileSync(mf, JSON.stringify(manifest, null, 2) + '\n');
  return { manifest, selfHash: digest(mf) };
}

/* ---------- 布局探测 ---------- */
function detectLayout(root) {
  if (fs.existsSync(path.join(root, 'working'))) return 'working';
  return 'flat';
}

/* ---------- S1 复制平铺需求 md ---------- */
function copyFlatRequirements(srcRoot, dstRoot) {
  const mdFiles = fs.readdirSync(srcRoot)
    .filter((f) => f.endsWith('.md') && fs.statSync(path.join(srcRoot, f)).isFile());
  fs.mkdirSync(dstRoot, { recursive: true });
  for (const f of mdFiles) fs.copyFileSync(path.join(srcRoot, f), path.join(dstRoot, f));
  return mdFiles;
}

/* ---------- S1 复制平铺原型（mobile/admin/xe-site 子目录 + 根 README） ---------- */
/* 排除项：临时/验证/备份文件（下划线前缀驱动、.tmp 前缀、点开头隐藏目录） */
const SKIP_NAME = (name) =>
  name.startsWith('_') || name.startsWith('.tmp') || name.startsWith('.tmp-') ||
  name.startsWith('.workbuddy') || name === '.DS_Store' || name.endsWith('.baseline-ref') || name.endsWith('.ref');

/* 按 SKIP_NAME 过滤复制一个 surface 目录的文件到目标 */
function copySurface(srcDir, dstDir) {
  fs.mkdirSync(dstDir, { recursive: true });
  const files = fs.readdirSync(srcDir, { withFileTypes: true })
    .filter((e) => e.isFile() && !SKIP_NAME(e.name));
  for (const f of files) fs.copyFileSync(path.join(srcDir, f.name), path.join(dstDir, f.name));
  return files.map((f) => f.name);
}

function copyFlatPrototype(srcRoot, dstRoot) {
  const EXCLUDE = new Set(['.tmp-verify', '.tmp-rollback-', 'releases', 'working', '.tmp-freeze-replay']);
  const surfaces = fs.readdirSync(srcRoot, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !EXCLUDE.has(e.name) && !SKIP_NAME(e.name))
    .map((e) => e.name);
  fs.mkdirSync(dstRoot, { recursive: true });
  const copied = [];
  for (const s of surfaces) {
    copySurface(path.join(srcRoot, s), path.join(dstRoot, s));
    copied.push(s);
  }
  const readme = path.join(srcRoot, 'README.md');
  if (fs.existsSync(readme)) { fs.copyFileSync(readme, path.join(dstRoot, 'README.md')); copied.push('README.md'); }
  return copied;
}

/* ---------- S3 PRD 截断 ---------- */
function truncatePrd(content) {
  const idx = content.indexOf('## 内部附录');
  return idx >= 0 ? content.slice(0, idx).replace(/\s+$/, '') + '\n' : content;
}

/* ---------- 主流程 ---------- */
const iterLayout = detectLayout(ITER);
const protoLayout = PROTO ? detectLayout(PROTO) : null;
const iterRelease = path.join(ITER, 'releases', VER);
const protoRelease = PROTO ? path.join(PROTO, 'releases', VER) : null;

console.log(`迭代布局=${iterLayout}${protoLayout ? ' 原型布局=' + protoLayout : ''}  版本=${VER}  mode=${APPLY ? 'APPLY' : 'DRY-RUN'}`);

/* 冻结版本已存在保护 */
if (fs.existsSync(iterRelease) || (protoRelease && fs.existsSync(protoRelease))) {
  fail(`冻结版本已存在，不可覆盖：${VER}（${iterRelease}）`);
}

/* S1 冻结快照 */
let reqMd = [], protoCopied = [];
let reqManifest = null, protoManifest = null;
if (APPLY) {
  if (iterLayout !== 'flat') fail(`需求迭代非平铺布局（${iterLayout}），本脚本只处理平铺。working 布局请用 create-freeze-snapshot.js`);
  reqMd = copyFlatRequirements(ITER, iterRelease);
  reqManifest = writeManifest(iterRelease, ITER, VER);
  console.log('S1 需求快照复制 ' + reqMd.length + ' 个 md，manifest sha256=' + reqManifest.selfHash);
  if (PROTO) {
    if (protoLayout !== 'flat') fail('原型迭代非平铺布局，本脚本只处理平铺。');
    protoCopied = copyFlatPrototype(PROTO, protoRelease);
    protoManifest = writeManifest(protoRelease, PROTO, VER);
    console.log('S1 原型快照复制 [' + protoCopied.join(',') + ']，manifest sha256=' + protoManifest.selfHash);
  }
} else {
  // 干跑：只打印将复制的文件集合（不写盘）
  reqMd = fs.readdirSync(ITER).filter((f) => f.endsWith('.md') && fs.statSync(path.join(ITER, f)).isFile());
  console.log('S1 [DRY] 需求将复制 ' + reqMd.length + ' 个 md：');
  reqMd.forEach((f) => console.log('      ' + f));
  if (PROTO) {
    protoCopied = fs.readdirSync(PROTO).filter((e) => {
      const p = path.join(PROTO, e);
      const st = fs.statSync(p);
      const EX = new Set(['.tmp-verify', '.tmp-rollback-', 'releases', 'working']);
      return (st.isDirectory() && !EX.has(e)) || (st.isFile() && e === 'README.md');
    });
    console.log('S1 [DRY] 原型将复制：' + protoCopied.join(', '));
  }
}

/* S2 校验（仅 apply 且提供 delivery 时） */
let freezeRecordPath = path.join(iterRelease, 'freeze-record.md');
if (APPLY && VERIFY && DELIVERY_ROOT) {
  const deliveryDir = path.join(DELIVERY_ROOT, VER);
  if (!fs.existsSync(deliveryDir)) {
    console.log('S2 [SKIP] 交付目录不存在（尚未生成），先跳过 verify-freeze');
  } else if (fs.existsSync(freezeRecordPath)) {
    const vf = path.join(SUITE, 'shared/tools/verify-freeze.js');
    if (fs.existsSync(vf)) {
      const protoArg = protoRelease ? protoRelease : '';
      execSync(`node "${vf}" "${freezeRecordPath}" "${deliveryDir}" "${iterRelease}" ${protoArg}`, { stdio: 'inherit' });
      console.log('S2 verify-freeze 通过');
    }
  }
}

/* S3 交付包生成 */
const DELIVERY = DELIVERY_ROOT ? path.join(DELIVERY_ROOT, VER) : null;
if (DELIVERY) {
  if (APPLY) {
    fs.mkdirSync(DELIVERY, { recursive: true });
    // 复制截断 PRD（含子迭代额外 PRD）
    const prds = [...(arg('prds', 'mobile-prd.md,admin-prd.md,xe-site-prd.md')).split(',').filter(Boolean), ...EXTRA_PRDS];
    for (const p of prds) {
      // 子迭代额外 PRD 支持完整路径：先试迭代根下，再试原样路径
      let src = path.join(ITER, p);
      if (!fs.existsSync(src) && /[\\/]/.test(p)) src = path.resolve(p);
      if (fs.existsSync(src)) {
        const content = truncatePrd(fs.readFileSync(src, 'utf8'));
        fs.writeFileSync(path.join(DELIVERY, path.basename(p)), content, 'utf8');
        console.log('S3 PRD 截断复制：' + path.basename(p) + ' <- ' + src);
      } else {
        console.log('S3 [WARN] PRD 不存在：' + p);
      }
    }
    // 复制原型资源 + prototype-readme
    if (PROTO) {
      for (const s of protoCopied) {
        if (s === 'README.md') {
          fs.copyFileSync(path.join(PROTO, 'README.md'), path.join(DELIVERY, 'prototype-readme.md'));
        } else {
          copySurface(path.join(PROTO, s), path.join(DELIVERY, s));
        }
      }
      console.log('S3 原型资源复制完成');
    }
    // 复制子迭代原型目录（作为 surface）
    if (EXTRA_PROTO && fs.existsSync(EXTRA_PROTO)) {
      const surfaceName = path.basename(EXTRA_PROTO);
      copySurface(EXTRA_PROTO, path.join(DELIVERY, surfaceName));
      console.log('S3 子迭代原型复制：' + surfaceName);
    }
    // 生成 delivery-manifest（先写盘，使 package-manifest.files 能包含它）
    let pmFiles = [];
    if (reqManifest && protoManifest) {
      // 先算一次文件清单（排除 package-manifest 自身 + .tmp），用于 delivery-manifest 行列表
      const previewFiles = listFiles(DELIVERY, new Set(['package-manifest.json', '.tmp-verify']))
        .map((f) => rel(f, DELIVERY)).sort((a, b) => a.localeCompare(b));
      const dmRows = previewFiles.map((p) => {
        const kind = p.startsWith('multica-review-package.md') ? '评审入口' : p.endsWith('-prd.md') ? 'PRD' : p.startsWith('prototype-readme.md') ? '原型总览' : '原型';
        return `| ${kind} | \`${p}\` | 见 \`package-manifest.json\` | 见 \`package-manifest.json\` | 见 \`package-manifest.json\` |`;
      });
      const dm = `# Multica 便携交付清单：${REQ_NAME || path.basename(ITER)}

> 用于将已冻结的 PRD 与原型整理成可跨机下载、解压和访问的交付目录。不得包含产品事实源、分析过程、内部附录、待生效登记或其他内部工作资料。

## 1. 交付信息

| 项目 | 内容 |
|---|---|
| 需求 ID | \`${REQ_ID || '(待填)'}\` |
| 迭代 ID | \`${path.basename(ITER)}\` |
| 冻结版本 | \`${VER}\` |
| 快照清单哈希 | 需求 \`${reqManifest.selfHash}\`；原型 \`${protoManifest.selfHash}\` |
| 分发方式 | 便携交付包（待共享与跨机验证） |
| 包根目录 | \`${VER}/\` |
| 生成时间 | \`${new Date().toISOString().slice(0, 10)}\` |

## 2. 包内文件

| 类型 | 包内相对路径 | commit / tag | 校验值（sha256） | 访问说明 |
|---|---|---|---|---|
${dmRows.join('\n')}

## 3. 访问说明

- 解压后从 \`multica-review-package.md\` 开始阅读；双端原型为纯静态 HTML（无构建步骤），浏览器直接打开 \`index.html\` 即可运行。
`;
      fs.writeFileSync(path.join(DELIVERY, 'delivery-manifest.md'), dm, 'utf8');
      console.log('S3 delivery-manifest 生成');

      // 再算含 delivery-manifest 的完整文件清单
      pmFiles = listFiles(DELIVERY, new Set(['package-manifest.json', '.tmp-verify']))
        .map((f) => {
          const p = rel(f, DELIVERY);
          const role = p.startsWith('multica-review-package.md') ? 'entrypoint'
            : p === 'delivery-manifest.md' ? 'delivery_manifest'
            : p.endsWith('-prd.md') ? 'prd' : p.startsWith('prototype-readme.md') ? 'prototype_readme' : 'prototype';
          return { role, path: p, sha256: digest(f) };
        })
        .sort((a, b) => a.path.localeCompare(b.path));
      const pm = {
        schema_version: 1, package_type: 'multica-portable-delivery',
        requirement_id: REQ_ID || undefined, version: VER,
        entrypoint: 'multica-review-package.md',
        source_snapshots: {
          requirements: rel(iterRelease, ITER).startsWith('releases/') ? `requirements/iterations/${path.basename(ITER)}/${rel(iterRelease, ITER)}` : rel(iterRelease, ITER),
          prototypes: protoRelease ? `product-prototypes/iterations/${path.basename(PROTO)}/${rel(protoRelease, PROTO)}` : undefined,
        },
        files: pmFiles,
      };
      Object.keys(pm).forEach((k) => { if (pm[k] === undefined) delete pm[k]; });
      const pmRaw = JSON.stringify(pm, null, 2) + '\n';
      fs.writeFileSync(path.join(DELIVERY, 'package-manifest.json'), pmRaw, 'utf8');
      pm.manifest_sha256 = crypto.createHash('sha256').update(pmRaw).digest('hex');
      fs.writeFileSync(path.join(DELIVERY, 'package-manifest.json'), JSON.stringify(pm, null, 2) + '\n', 'utf8');
      console.log('S3 package-manifest 生成，files=' + pmFiles.length + ' manifest_sha256=' + pm.manifest_sha256);
    }
    console.log('S3 交付包生成于：' + DELIVERY);
  } else {
    console.log('S3 [DRY] 将生成交付包于：' + DELIVERY + '（PRD 截断 + 三端原型 + prototype-readme + package-manifest）');
  }
}

/* S4 评审入口骨架（仅 apply 且提供 delivery） */
if (DELIVERY && APPLY) {
  const entry = path.join(DELIVERY, 'multica-review-package.md');
  if (!fs.existsSync(entry)) {
    const body = `# Multica 交付包：${REQ_NAME || path.basename(ITER)}

> **Multica 请从本文件开始。**本文件是该便携交付包唯一的业务评审与开发入口；\`package-manifest.json\` 仅用于接收校验、文件完整性核验或排障，不要求在正常评审/开发时阅读。

## 1. 交付声明

| 项目 | 内容 |
|---|---|
| 需求 ID | \`${REQ_ID || '(待填)'}\` |
| 迭代 ID | \`${path.basename(ITER)}\` |
| 冻结版本 | \`${VER}\` |
| 交付目标 | 需求评审 + 原型评审 |
| 期望结论 | 通过 |
| 提交时间 | \`${new Date().toISOString().slice(0, 10)}\` |

## 2. 本版变更范围

（待补：本版相对上一冻结版本的结构化变更对比）

## 3. 评审范围与阅读顺序

1. 各端 PRD（见包内 \`*-prd.md\`）
2. 原型：\`mobile/index.html\` / \`admin/index.html\` / \`xe-site/index.html\`
3. \`prototype-readme.md\`：原型版本与结构总览

## 4. 校验

- 包内文件完整性：\`package-manifest.json\`（schema_version=1，entrypoint=\`multica-review-package.md\`，files 全量 SHA-256）

## 5. 内部附录

（本段不进入评审正文，仅供交付侧追踪）
`;
    fs.writeFileSync(entry, body, 'utf8');
    console.log('S4 评审入口骨架生成：multica-review-package.md');
  } else {
    console.log('S4 [SKIP] 评审入口已存在，不覆盖');
  }
}

console.log(`\n${APPLY ? 'APPLIED' : 'DRY-RUN'} 完成。`);
