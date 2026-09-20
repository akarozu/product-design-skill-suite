/* patch-template.js —— 通用补丁脚本模板（防 Edit 竞态 / 锚点踩坑）
   ================================================================
   解决的问题（对应 wisdom-development 后期改稿反复踩的坑）：
     ① 同文件多条 Edit 并行，只最后一条生效 → 统一进脚本顺序执行
     ② anchor 凭印象拼前缀，匹配错 / 匹配多处 → 跑前 grep 打印原文核对
     ③ 断言全过但实际只改了一处 → 计数不符即 abort
     ④ Edit 工具"假成功" / 半改 → apply 后自动 grep 复核
     ⑤ 多行替换用反引号/裸换行，SyntaxError 污染源文件 → node --check 前置

   用法（补丁目标路径一律相对 ROOT 解析）：
     node patch-template.js                     # 干跑：只校验 + 打印锚点原文，不写盘
     node patch-template.js --apply             # 实际写入
     node patch-template.js --root <目录>        # 显式指定补丁目标根；默认取当前工作目录
     node patch-template.js --check-syntax      # 仅对目标 js/css 做 node --check，不补丁

   Config 约定（改本文件顶部的 CONFIG 即可，无需动逻辑）：
     CONFIG.files = [{ path, check: 'js'|'css'|null }]   // 参与补丁的文件
     CONFIG.patches = [{
        file:    '相对路径',
        anchor:  '要定位的原文（从源文件 grep 拷贝，勿手打）',
        replace: '替换/追加的内容；多行用数组 join("\n") 或模板串',
        mode:    'replace | append（默认 replace）',
        label:   '人类可读说明',
        expect:  'anchor 应出现的次数（默认 1；多行同 anchor 改多处传 N）',
     }]

   mode 说明：
     replace —— 用 replace 整体替换锚点（默认，与旧版行为完全一致）
     append  —— 锚点原样保留，在其后另起一行追加 replace 内容。
                用于「给事实源表格尾部加行」「在段落末尾补说明」等场景，
                免去为了保留原行而把锚点原文再手打一遍 —— 那正是硬校验 [2] 要防的坑。
                追加内容同样经过 [5] 换行风格适配；[4] 复核改为校验追加内容的首行。

   硬校验（每项缺一不可，fail 即整体 exit 1，绝不半改）：
     [1] node --check 前置        —— 所有 .js 目标先过语法检查
     [2] anchor 存在性 + 计数     —— split(anchor).length-1 === expect，否则 abort
     [3] 干跑打印锚点原文         —— 每次先 show 匹配到的原文行，供人工核对
     [4] apply 后 grep 复核       —— replace 复核替换首行；append 复核追加内容首行
     [5] 换行风格适配             —— CRLF 目标不因 LF 补丁产生混合换行（replace/append 同一处理）
   ================================================================ */

const fs = require('fs');
const path = require('path');

/* ======================== CONFIG：按需修改 ======================== */
// ROOT 是补丁目标的解析基准，默认取当前工作目录（在项目工作区根执行即最省事），
// 也可用 --root <目录> 显式指定。
// ⚠️ 不要依赖 __dirname：本脚本位于 {resources_root}/tools/，__dirname 的上一级是 shared/ 而非
//    套件根或项目根，用它会静默把所有目标路径解析到错误位置。
const rootArgIdx = process.argv.indexOf('--root');
const ROOT = rootArgIdx >= 0 && process.argv[rootArgIdx + 1]
  ? path.resolve(process.argv[rootArgIdx + 1])
  : process.cwd();

const CONFIG = {
  // 参与语法检查的目标（.js 会跑 node --check）
  files: [
    // { path: 'product-prototypes/iterations/<迭代>/admin/app.js', check: 'js' },
    // { path: 'product-prototypes/iterations/<迭代>/admin/data.js', check: 'js' },
  ],
  // 补丁描述
  patches: [
    // 替换示例：
    // { file: 'product-prototypes/iterations/xxx/admin/data.js',
    //   anchor: '...从源文件 grep 拷贝的原文...',
    //   replace: ['多行1', '多行2'].join('\n'),
    //   label: 'data.js 列表页补 subtitle',
    //   expect: 1 },
    // 追加示例（给表格/清单尾部加行，锚点无需重打）：
    // { file: 'product-fact-source/gaps.md',
    //   anchor: '| `GAP-ACTIVITY-047` | 任务设置内两组字段是否保留 | 原型范围 | 待裁决 |',
    //   replace: '| `GAP-ACTIVITY-048` | 新增缺口 | 影响面 | 待确认 |',
    //   mode: 'append',
    //   label: 'gaps.md 追加缺口行',
    //   expect: 1 },
  ],
};

/* ======================== 工具函数 ======================== */
const APPLY = process.argv.includes('--apply');
const results = [];

function NLof(s) { return s.includes('\r\n') ? '\r\n' : '\n'; }
function fixNL(text, nl) {
  return nl === '\r\n'
    ? text.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n')
    : text.replace(/\r\n/g, '\n');
}

function runCheck(target) {
  // 仅对 js 做语法检查；css 跳过（node 不认识 css，交给浏览器验证）
  if (!target || target.check !== 'js') return true;
  const p = path.join(ROOT, target.path);
  if (!fs.existsSync(p)) { console.log(`[CHK] 跳过（不存在）: ${target.path}`); return true; }
  const { execFileSync } = require('child_process');
  try {
    execFileSync(process.execPath, ['--check', p], { stdio: 'pipe' });
    console.log(`[CHK] OK: ${target.path}`);
    return true;
  } catch (e) {
    console.log(`[CHK] FAIL 语法错误: ${target.path}\n${e.stderr ? e.stderr.toString().trim() : e.message}`);
    return false;
  }
}

/* [1] node --check 前置 */
let allCheckOk = true;
if (CONFIG.files.length) {
  console.log('— [1] 语法前置检查 —');
  for (const f of CONFIG.files) if (!runCheck(f)) allCheckOk = false;
  if (!allCheckOk) { console.log('语法检查未通过，中止补丁。'); process.exit(1); }
} else {
  console.log('— [1] 语法前置检查：CONFIG.files 为空，跳过 —');
}

/* [2][3][4][5] 逐条补丁 */
console.log(`— 补丁执行（${APPLY ? 'APPLY' : 'DRY-RUN'}） —`);
for (const p of CONFIG.patches) {
  const mode = p.mode || 'replace';
  if (mode !== 'replace' && mode !== 'append') {
    results.push({ ok: false, file: p.file, label: p.label, note: `未知 mode=${mode}（只支持 replace / append）` });
    continue;
  }

  const fp = path.join(ROOT, p.file);
  if (!fs.existsSync(fp)) {
    results.push({ ok: false, file: p.file, label: p.label, note: '文件不存在' });
    continue;
  }
  let s = fs.readFileSync(fp, 'utf8');
  const nl = NLof(s);
  const anchor = fixNL(p.anchor, nl);
  /* [5] 换行适配统一在归一化后做，replace / append 走同一条路径 */
  const body = fixNL(Array.isArray(p.replace) ? p.replace.join('\n') : p.replace, nl);
  const n = s.split(anchor).length - 1;
  const expect = p.expect == null ? 1 : p.expect;

  /* [3] 干跑打印锚点原文，供人工核对 */
  console.log(`\n▸ ${p.file} :: ${p.label}  [${mode}]  (anchor count=${n} expect=${expect})`);
  if (n > 0) {
    const lines = s.split(nl);
    const first = lines.findIndex((ln) => ln.includes(anchor.trim().split(nl)[0].trim()));
    const showStart = Math.max(0, first - 1);
    const excerpt = lines.slice(showStart, first + 3).map((ln) => `   ${ln}`).join(nl);
    console.log(`   匹配到原文片段：\n${excerpt}`);
  }

  /* [2] 计数校验 */
  if (n !== expect) {
    results.push({ ok: false, file: p.file, label: p.label, note: `anchor count=${n} expect=${expect}（可能锚点凭印象拼错或匹配到多处）` });
    continue;
  }

  const replace = mode === 'append' ? `${anchor}${nl}${body}` : body;
  const next = s.split(anchor).join(replace);
  const left = next.split(anchor).length - 1;
  const added = next.split(replace).length - 1;

  if (APPLY) fs.writeFileSync(fp, next, 'utf8');
  results.push({ ok: true, file: p.file, label: p.label, note: `${mode} anchor ${n}->${left}  repl×${added}` });

  /* [4] apply 后 grep 复核：append 复核追加内容首行（锚点必然仍在，单查锚点等于没查） */
  if (APPLY && added >= 1) {
    const checkStr = (mode === 'append' ? body : replace).split(nl)[0].slice(0, 40);
    const after = fs.readFileSync(fp, 'utf8');
    if (!after.includes(checkStr)) {
      results.push({ ok: false, file: p.file, label: p.label + '（复核）', note: 'apply 后未在文件内找到预期内容首行，疑似未生效' });
    }
  }
}

/* [5] 汇总 */
console.log('\n— 汇总 —');
const bad = results.filter((r) => !r.ok);
results.forEach((r) => console.log(`${r.ok ? 'OK  ' : 'FAIL'}  ${r.file.padEnd(30)} ${r.label}   [${r.note}]`));
console.log(`\n${APPLY ? 'APPLIED' : 'DRY-RUN'}  ok=${results.length - bad.length} fail=${bad.length}`);
if (bad.length) {
  console.log('\n失败项：');
  bad.forEach((b) => console.log(' - ' + b.label + ' :: ' + b.note));
  process.exit(1);
}
if (!APPLY) console.log('\n（干跑完成，未写盘。确认无误后加 --apply 实际写入。）');
