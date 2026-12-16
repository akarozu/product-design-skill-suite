#!/usr/bin/env node
/* freeze-flat.js — 平铺布局版本冻结 + 交付包生成适配器
   专治 create-freeze-snapshot.js 硬编码 working/ 布局、而项目是平铺布局的问题。
   平铺布局：需求 md 直放 iteration 根；原型 mobile/admin/xe-site 直放原型迭代根。

   用法：
     node freeze-flat.js --iteration <需求迭代目录> --prototype <原型迭代目录|->
       --version vX.Y --delivery <delivery根>
       [--req-id REQ-xxxx] [--req-name 需求名] [--prds 'a.md,b.md,...']
       [--extra-prds '子迭代PRD.md,...'] [--extra-proto <子迭代原型目录>]
       [--extra-docs 'uat-test-cases.xlsx,business-requirement-doc.docx']
       [--require-verify] [--write-freeze-record]
       [--dry-run] [--apply]

   四个动作（**实际执行顺序 S1 → S3 → S4 → S2**，编号沿用历史命名）：
     S1 冻结快照：复制平铺源 → releases/{v}/，生成 snapshot-manifest.json
     S3 生成交付包：delivery/{v}/ 含截断 PRD + 原型 + prototype-readme + package-manifest
     S4 生成评审入口骨架：hotline-review-package.md
     S2 交付校验：交付包与快照就位后调用 verify-freeze.js 交叉校验
        —— 必须排在 S3 之后：校验对象（package-manifest.json、评审入口）由 S3 产出，
           排在 S3 之前只会恒 SKIP，给出“已校验”的错觉。
        —— S2 需 --delivery 且存在 freeze-record.md；缺失时输出 PENDING（**不等于通过**），
           --require-verify 可将 PENDING 升级为失败。
           freeze-record.md 含 S1 刚产出的快照哈希，单次运行无法预先具备，
           故提供 --write-freeze-record：由本脚本写出骨架（真哈希 + 门禁结论待填），
           使「一条命令完成校验」成为可能，而不是让 S2 结构性恒跳过。

   注意：不给 --delivery 时 S3/S4/S2 全部不执行，本次只生成冻结快照；
   结束行会明确列出各阶段实际状态，避免把“只跑了 S1”误当“整链已通过”。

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
/* 质量类失败（内部附录残留、交付校验不通过）用退出码 1，与参数/路径错误（2）区分 */
function failQuality(msg) { console.error('校验失败：' + msg); process.exit(1); }

/* 阶段状态台账：结束行据此如实汇报，避免「只跑了部分阶段」被误读为整链通过 */
const STAGE = { S1: '未执行', S2: '未执行', S3: '未执行', S4: '未执行' };
function mark(stage, state) { STAGE[stage] = state; }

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
/* 交付文档（xlsx/docx）：随版本冻结进快照，并作为交付文件进入 delivery。
   二进制不做内部附录截断，只按文件名复制。 */
const EXTRA_DOCS = (arg('extra-docs', '') || '').split(',').map((s) => s.trim()).filter(Boolean);
const _extraProtoArg = arg('extra-proto', '');
const EXTRA_PROTO = _extraProtoArg ? path.resolve(_extraProtoArg) : null;
/* 校验工具与本脚本同目录（{resources_root}/tools/），按脚本自身位置解析，
   不再依赖作者本机绝对路径（旧版硬编码套件路径会让 S2 在他机静默跳过）。 */
const TOOLS_DIR = __dirname;
const DELIVERY_ROOT = arg('delivery', '');
const REQUIRE_VERIFY = FLAG('require-verify');
const WRITE_RECORD = FLAG('write-freeze-record');
const APPLY = FLAG('apply');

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

/* ---------- S1 复制平铺需求文件（md + 交付文档 xlsx/docx） ---------- */
function copyFlatRequirements(srcRoot, dstRoot) {
  const mdFiles = fs.readdirSync(srcRoot)
    .filter((f) => /\.(md|xlsx|docx)$/i.test(f) && fs.statSync(path.join(srcRoot, f)).isFile());
  fs.mkdirSync(dstRoot, { recursive: true });
  for (const f of mdFiles) fs.copyFileSync(path.join(srcRoot, f), path.join(dstRoot, f));
  return mdFiles;
}

/* ---------- S1 复制平铺原型（mobile/admin/xe-site 子目录 + 根 README） ---------- */
/* 排除项：临时/验证/备份文件（下划线前缀驱动、.tmp 前缀、点开头隐藏目录） */
const SKIP_NAME = (name) =>
  name.startsWith('_') || name.startsWith('.tmp') || name.startsWith('.tmp-') ||
  name.startsWith('.workbuddy') || name === '.DS_Store' || name.endsWith('.baseline-ref') || name.endsWith('.ref');

/* 按 SKIP_NAME 过滤复制一个 surface 目录到目标（含子目录：design/assets 这类切图资源
   必须递归带上，否则交付包里只有 SLICES.md 没有图，前端拿到的是空指路牌） */
function copySurface(srcDir, dstDir) {
  fs.mkdirSync(dstDir, { recursive: true });
  const out = [];
  for (const e of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (SKIP_NAME(e.name)) continue;
    const from = path.join(srcDir, e.name);
    const to = path.join(dstDir, e.name);
    if (e.isDirectory()) {
      out.push(...copySurface(from, to).map((x) => e.name + '/' + x));
    } else if (e.isFile()) {
      fs.copyFileSync(from, to);
      out.push(e.name);
    }
  }
  return out;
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

/* ---------- S3 内部附录截断 ---------- */
/* 既有的 `indexOf('## 内部附录')` 只能命中无编号标题；而实际 PRD 普遍写成
   「## 9. 内部附录：产品侧追踪」，于是静默不截断、内部附录直接进入交付包。
   这里改为按行首匹配，兼容标题层级 / 加粗 / 无标记、章节编号（9. / 9、/ 9)）、
   半角与全角空格、冒号后缀等变体。 */
const APPENDIX_RE = /^[ \t]*(?:#{1,6}[ \t]*|\*\*[ \t]*)?(?:\d+[.、)][ \t]*)?内[ \t]*部[ \t]*附[ \t]*录[^\n]*$/m;

function stripAppendix(content) {
  const m = content.match(APPENDIX_RE);
  if (!m) return { text: content, stripped: false, removedLines: 0 };
  const removedLines = content.slice(m.index).split('\n').length - 1;
  return {
    text: content.slice(0, m.index).replace(/\s+$/, '') + '\n',
    stripped: true,
    removedLines,
  };
}

/* 交付产物内部附录检查：截断后仍存在可识别的附录标题即硬失败，绝不静默交付。
   只认行首标题形态（含加粗）；正文里「未关闭问题放入内部附录」这类提及不算，
   否则模板正常写法会被恒判失败。 */
const leaked = [];
function scanDelivered(filePath, label) {
  const content = fs.readFileSync(filePath, 'utf8');
  if (APPENDIX_RE.test(content)) leaked.push(label);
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
  console.log('S1 需求快照复制 ' + reqMd.length + ' 个文件（md/xlsx/docx），manifest sha256=' + reqManifest.selfHash);
  if (PROTO) {
    if (protoLayout !== 'flat') fail('原型迭代非平铺布局，本脚本只处理平铺。');
    protoCopied = copyFlatPrototype(PROTO, protoRelease);
    protoManifest = writeManifest(protoRelease, PROTO, VER);
    console.log('S1 原型快照复制 [' + protoCopied.join(',') + ']，manifest sha256=' + protoManifest.selfHash);
  }
  mark('S1', '已完成');
} else {
  // 干跑：只打印将复制的文件集合（不写盘）
  reqMd = fs.readdirSync(ITER).filter((f) => /\.(md|xlsx|docx)$/i.test(f) && fs.statSync(path.join(ITER, f)).isFile());
  console.log('S1 [DRY] 需求将复制 ' + reqMd.length + ' 个文件（md/xlsx/docx）：');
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
  mark('S1', '仅预演');
}

/* S2 交付校验已后移至 S3/S4 之后执行：校验对象（package-manifest.json、评审入口）
   由 S3 产出，排在 S3 之前必然恒 SKIP 并给出「已跳过=已通过」的错觉。
   见文件末尾「S2 交付校验」段落。 */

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
        const stripped = stripAppendix(fs.readFileSync(src, 'utf8'));
        const dst = path.join(DELIVERY, path.basename(p));
        fs.writeFileSync(dst, stripped.text, 'utf8');
        console.log('S3 PRD ' + (stripped.stripped
          ? `已截断内部附录（-${stripped.removedLines} 行）：`
          : '未匹配到内部附录锚点，原样复制：') + path.basename(p) + ' <- ' + src);
        scanDelivered(dst, path.basename(p));      } else {
        console.log('S3 [WARN] PRD 不存在：' + p);
      }
    }
    // 复制交付文档（xlsx/docx，二进制不截断）；--extra-docs 缺省时自动收录迭代根下的 uat-test-cases.xlsx 与 business-requirement-doc.docx
    const autoDocs = ['uat-test-cases.xlsx', 'business-requirement-doc.docx'];
    const docList = EXTRA_DOCS.length ? EXTRA_DOCS : autoDocs;
    for (const d of docList) {
      const src = fs.existsSync(path.join(ITER, d)) ? path.join(ITER, d) : (fs.existsSync(d) ? d : null);
      if (!src) { console.log('S3 [WARN] 交付文档不存在：' + d); continue; }
      fs.copyFileSync(src, path.join(DELIVERY, path.basename(src)));
      console.log('S3 交付文档复制：' + path.basename(src));
    }
    // 复制原型资源 + prototype-readme
    if (PROTO) {
      for (const s of protoCopied) {
        if (s === 'README.md') {
          // 原型总览同样可能携带「内部附录：产品侧追踪」，必须与 PRD 同口径截断
          const stripped = stripAppendix(fs.readFileSync(path.join(PROTO, 'README.md'), 'utf8'));
          const dst = path.join(DELIVERY, 'prototype-readme.md');
          fs.writeFileSync(dst, stripped.text, 'utf8');
          console.log('S3 原型总览 ' + (stripped.stripped
            ? `已截断内部附录（-${stripped.removedLines} 行）：`
            : '未匹配到内部附录锚点，原样复制：') + 'prototype-readme.md');
          scanDelivered(dst, 'prototype-readme.md');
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
        const kind = p.startsWith('hotline-review-package.md') ? '评审入口'
          : /\.(xlsx|docx)$/i.test(p) ? '交付文档'
            : p.endsWith('-prd.md') ? 'PRD'
              : p.startsWith('prototype-readme.md') ? '原型总览'
                : /index-dev\.html$/.test(p) ? '尺寸标注版'
                  : /dev-annotate\./.test(p) ? '标注实现'
                    : p.startsWith('design/') ? '设计切图'
                      : '原型';
        return `| ${kind} | \`${p}\` | 见 \`package-manifest.json\` | 见 \`package-manifest.json\` | 见 \`package-manifest.json\` |`;
      });
      const dm = `# Hotline 便携交付清单：${REQ_NAME || path.basename(ITER)}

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

- 解压后从 \`hotline-review-package.md\` 开始阅读；双端原型为纯静态 HTML（无构建步骤），浏览器直接打开 \`index.html\` 即可运行。
`;
      fs.writeFileSync(path.join(DELIVERY, 'delivery-manifest.md'), dm, 'utf8');
      console.log('S3 delivery-manifest 生成');

      // 再算含 delivery-manifest 的完整文件清单
      pmFiles = listFiles(DELIVERY, new Set(['package-manifest.json', '.tmp-verify']))
        .map((f) => {
          const p = rel(f, DELIVERY);
          const role = p.startsWith('hotline-review-package.md') ? 'entrypoint'
            : p === 'delivery-manifest.md' ? 'delivery_manifest'
            : /\.(xlsx|docx)$/i.test(p) ? 'delivery_doc'
            : p.endsWith('-prd.md') ? 'prd' : p.startsWith('prototype-readme.md') ? 'prototype_readme' : 'prototype';
          return { role, path: p, sha256: digest(f) };
        })
        .sort((a, b) => a.path.localeCompare(b.path));
      const pm = {
        schema_version: 1, package_type: 'hotline-portable-delivery',
        requirement_id: REQ_ID || undefined, version: VER,
        entrypoint: 'hotline-review-package.md',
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
      console.log('S3 提示：如需精确角色（prototype_annotated / design_slice_asset …）与标注版/切图齐套校验，'
        + '接着跑 node ' + path.join(__dirname, 'finalize-delivery.js') + ' ' + DELIVERY + ' --check'
        + '（默认校验 design/ 四件套；已判定不需要前端交接物时加 --no-design）');
    }
    // 交付包内部附录残留硬门禁：截断漏匹配时显式失败，不静默交付
    if (leaked.length > 0) {
      failQuality('交付包仍含内部附录标题，不满足评审就绪要求：' + leaked.join('、')
        + '（请检查其附录标题写法，或确认该文件确无内部附录）');
    }
    mark('S3', '已完成');
    console.log('S3 交付包生成于：' + DELIVERY);
  } else {
    mark('S3', '仅预演');
    console.log('S3 [DRY] 将生成交付包于：' + DELIVERY + '（PRD 截断 + 三端原型 + prototype-readme + package-manifest）');
  }
} else if (APPLY) {
  mark('S3', '未执行（缺 --delivery）');
  mark('S4', '未执行（缺 --delivery）');
  console.log('S3/S4 [WARN] 未提供 --delivery，交付包与评审入口本次不会生成；如需交付请补 --delivery <delivery根>');
}

/* S4 评审入口骨架（仅 apply 且提供 delivery） */
if (DELIVERY && APPLY) {
  const entry = path.join(DELIVERY, 'hotline-review-package.md');
  if (!fs.existsSync(entry)) {
    const body = `# Hotline 交付包：${REQ_NAME || path.basename(ITER)}

> **Hotline 请从本文件开始。**本文件是该便携交付包唯一的业务评审与开发入口；\`package-manifest.json\` 仅用于接收校验、文件完整性核验或排障，不要求在正常评审/开发时阅读。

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

- 包内文件完整性：\`package-manifest.json\`（schema_version=1，entrypoint=\`hotline-review-package.md\`，files 全量 SHA-256）
- 内部附录：交付 PRD 与 \`prototype-readme.md\` 已截断至「内部附录」标题之前；若后续人工替换包内文件，其内部附录同样不作为评审或开发依据

## 5. 内部附录

（本段不进入评审正文，仅供交付侧追踪）
`;
    fs.writeFileSync(entry, body, 'utf8');
    mark('S4', '已完成');
    console.log('S4 评审入口骨架生成：hotline-review-package.md');
  } else {
    mark('S4', '已完成（沿用既有入口）');
    console.log('S4 [SKIP] 评审入口已存在，不覆盖');
  }
}

/* ---------- S2 交付校验（必须排在 S3/S4 之后） ---------- */
/* 校验对象由 S3/S4 产出，因此 S2 只能排在它们之后；任何前置不满足都输出显式状态，绝不静默跳过。 */
if (DELIVERY && APPLY) {
  const deliveryDir = DELIVERY;
  const vf = path.join(TOOLS_DIR, 'verify-freeze.js');
  /* freeze-record.md 按版本管理 SOP 位于迭代根（不在 releases 快照内），按「迭代根优先、快照兜底」查找 */
  const recordCandidates = [
    path.join(ITER, 'freeze-record.md'),
    path.join(iterRelease, 'freeze-record.md'),
  ];
  let recordPath = recordCandidates.find((p) => fs.existsSync(p));

  /* 该记录必须包含 S1 刚产出的快照哈希，单次运行无法预先具备；--write-freeze-record 写出骨架 */
  if (!recordPath && WRITE_RECORD && reqManifest) {
    const skeleton = `# 冻结记录：${REQ_NAME || path.basename(ITER)}

> 由 \`freeze-flat.js --write-freeze-record\` 生成的骨架：快照哈希为实测值，
> 门禁结论须由产品侧按 version-management SOP 补齐后方可提交评审。

## 1. 冻结信息

| 项目 | 内容 |
|---|---|
| 需求 ID | \`${REQ_ID || '待填'}\` |
| 迭代 ID | \`${path.basename(ITER)}\` |
| 冻结版本 | \`${VER}\` |
| 快照清单哈希 | 需求 \`${reqManifest.selfHash}\`；原型 \`${protoManifest ? protoManifest.selfHash : '不适用'}\` |
| 冻结时间 | \`${new Date().toISOString().slice(0, 10)}\` |

## 7. 快照与交付物

| 类型 | 路径 |
|---|---|
| 需求快照 | \`${rel(iterRelease, ITER)}\` |
| 原型快照 | ${protoRelease ? `\`${rel(protoRelease, PROTO)}\`` : '不适用'} |
| 便携交付包 | \`${DELIVERY}\` |
| 标注版与切图 | \`${DELIVERY}/design/\`（需要前端交接物时；不需要填「—」） |
| 增量短 deck | \`enablement/increments/${path.basename(ITER)}/${VER}/\`（一线培训适用时；不适用填「—」） |

## 8. 冻结门禁检查（待产品侧填写）

| 检查项 | 结果 | 说明 |
|---|---|---|
| 一致性检查 consistency-check.md | 通过 / 不通过 |  |
| 工作区校验 lint-workspace.js | 通过 / 不通过 |  |
| 评审就绪 hotline-review-readiness-check.md | 通过 / 不通过 |  |
| 前端交接物适用性 | 通过 / 不通过 | 判定见 §8.2 |
| 一线培训交付物已判定 | 通过 / 不通过 | 判定见 §8.1 |

## 8.1 一线培训交付物判定（待产品侧填写）

判定标准：受众含一线人员，且本迭代带来一线可见的界面/流程/规则口径变化；两条同时满足才判「适用」。详见 \`methods/enablement-delivery/README.md\`。

| 项目 | 内容 |
|---|---|
| 判定结论 | 适用 / 不适用（待填） |
| 判定依据 |  |
| 用户确认 | 是 / 否（不适用时必填确认） |
| 增量短 deck 路径 | \`enablement/increments/${path.basename(ITER)}/${VER}/\`（适用时；不适用填「—」） |
| 增量短 deck 自检 | \`TOTAL\\|n\\|0\` / 未生成（不适用） |
| 上线后累积全量指引 | 待阶段 6 滚动（适用）/ 不更新（不适用） |

## 8.2 前端交接物判定（待产品侧填写）

判定标准：本迭代是否需要向前端交付尺寸标注版与页面切图；只有"纯规则/后台调整、无界面变化"才判「不需要」。详见 \`methods/prototype-design/dev-annotation-delivery.md\`。

| 项目 | 内容 |
|---|---|
| 判定结论 | 需要 / 不需要（待填） |
| 判定依据 |  |
| 用户确认 | 是 / 否（不需要时必填确认） |
| 标注三件套 | \`index-dev.html\` + \`dev-annotate.js/.css\`（需要时；不需要填「—」） |
| 页面切图 | \`design/\` 四件套（需要时；不需要填「—」） |
| \`check-dev-annotation.js\` | 退出码 0 / 不适用 |
| 上线剔除声明 | 评审入口已写明「上线整体剔除三个 dev 文件」/ 不适用 |
`;
    recordPath = recordCandidates[0];
    fs.writeFileSync(recordPath, skeleton, 'utf8');
    console.log('S2 已写出冻结记录骨架（门禁结论待填）：' + recordPath);
  }

  if (!fs.existsSync(vf)) {
    mark('S2', '未执行（缺少 verify-freeze.js）');
    console.log('S2 [WARN] 未找到 ' + vf + '，跳过交付校验');
    if (REQUIRE_VERIFY) failQuality('要求 --require-verify，但缺少 verify-freeze.js。');
  } else if (!recordPath) {
    mark('S2', 'PENDING');
    console.log('S2 [PENDING] 未找到 freeze-record.md（查过：' + recordCandidates.join(' 与 ') + '）');
    console.log('           交付包已生成，但**尚未通过** verify-freeze 交叉校验，不等于“已通过”；');
    console.log('           补齐冻结记录后单独运行，或下次加 --write-freeze-record 由本脚本写骨架：');
    console.log('           node "' + vf + '" <freeze-record.md> "' + deliveryDir + '" "' + iterRelease + '"' + (protoRelease ? ' "' + protoRelease + '"' : ''));
    if (REQUIRE_VERIFY) failQuality('要求 --require-verify，但缺少 freeze-record.md，交付校验未执行。');
  } else {
    try {
      execSync(`node "${vf}" "${recordPath}" "${deliveryDir}" "${iterRelease}"${protoRelease ? ` "${protoRelease}"` : ''}`, { stdio: 'inherit' });
      mark('S2', '已通过');
      console.log('S2 verify-freeze 通过（冻结记录：' + recordPath + '）');
    } catch (e) {
      mark('S2', '失败');
      failQuality('S2 verify-freeze 未通过，交付包不满足评审就绪要求（明细见上）；已生成的交付包不得直接提交评审。');
    }
  }
} else if (APPLY) {
  mark('S2', '未执行（缺 --delivery）');
} else {
  mark('S2', '仅预演');
}

/* ---------- 结束汇报：如实列出各阶段状态，避免部分阶段被误读为整链绿灯 ---------- */
console.log(`\n${APPLY ? 'APPLIED' : 'DRY-RUN'} 完成：S1=${STAGE.S1}  S3=${STAGE.S3}  S4=${STAGE.S4}  S2=${STAGE.S2}`);
if (STAGE.S2 !== '已通过') {
  console.log('注意：S2 交付校验本次未“通过”，请勿把上一行当作整链验收结论。');
}
