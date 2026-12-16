#!/usr/bin/env node
/* check-enablement-deck.js — 培训 Deck 无头自检（Chrome/Edge CDP，零依赖）
 *
 * 用法：
 *   node {resources_root}/tools/check-enablement-deck.js <deck.html> [--port 9460] [--total N]
 *        [--text-limit 950] [--appendix-from N] [--forbidden "词1,词2"] [--quiet]
 *
 * 检查项（口径见 enablement-delivery/references/annotation-spec.md）：
 *   1. 页数 = window.__DECK.total，页码连续为 NN / TT（每个 .slide 都要有 .pageno）
 *   2. 逐页无纵向/横向溢出（跳过 position:absolute 元素）
 *   3. 格子内部无文本裁切（.tbl 容差 8px，其余 3px）
 *   4. 主要块不越出页面边界
 *   5. 初始仅第 0 页 .is-on；__DECK 探针可用
 *   6. 每个 .anno 有数字编号，且渲染框落在所属图片框内（容差 2px）
 *   7. 禁项：占位符 {{ 残留 + --forbidden 传入的词 + 设计/技术细节默认正则（--forbidden-re 覆盖）
 *
 * 退出码：0 全部通过 / 1 存在不符 / 2 参数或环境错误。
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

function die(msg, code) { console.error('错误：' + msg); process.exit(code || 2); }
function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--quiet') { out.quiet = true; continue; }
    if (a.startsWith('--')) { out[a.slice(2)] = argv[++i]; continue; }
    out._.push(a);
  }
  return out;
}
const ARGS = parseArgs(process.argv.slice(2));
const DECK_ARG = ARGS._[0];
if (!DECK_ARG) die('用法：check-enablement-deck.js <deck.html> [--port 9460] [--total N] [--text-limit 950] [--appendix-from N] [--forbidden "词1,词2"] [--forbidden-re "re1,re2"] [--quiet]');
const DECK = path.resolve(DECK_ARG);
if (!fs.existsSync(DECK)) die('deck 不存在：' + DECK);

const PORT = Number(ARGS.port || 9460);
const CFG = {
  total: ARGS.total ? Number(ARGS.total) : null,
  textLimit: ARGS['text-limit'] ? Number(ARGS['text-limit']) : 950,
  appendixFrom: ARGS['appendix-from'] ? Number(ARGS['appendix-from']) : 1e9,
  forbidden: ARGS.forbidden ? String(ARGS.forbidden).split(',').map((s) => s.trim()).filter(Boolean) : ['避坑', '踩坑', '防呆', '{{'],
  // 面向一线操作人员：默认拦截设计/技术细节表述；传 --forbidden-re "" 可关闭
  forbiddenRe: ARGS['forbidden-re'] !== undefined
    ? String(ARGS['forbidden-re']).split(',').map((s) => s.trim()).filter(Boolean)
    : ['\\d+\\s*px', '缓存', '实时获取', '接口', '字段', '渲染', '组件', '埋点', '占位', '快照', '本稿', '并入全量'],
};

const BROWSERS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];
const BROWSER = BROWSERS.find((p) => fs.existsSync(p));
if (!BROWSER) die('未找到 Chrome/Edge，无法执行无头自检');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ASSERT_EXPR = `(function(cfg){
  var out = [], fails = 0;
  function ok(c, l){ out.push((c ? 'PASS|' : 'FAIL|') + l); if(!c) fails++; }
  var NL = /\\s+/g;
  var bodyClone = document.body.cloneNode(true);
  Array.prototype.slice.call(bodyClone.querySelectorAll('script,style')).forEach(function(n){ n.remove(); });
  var bodyText = (bodyClone.textContent || '').replace(NL, '');
  var slides = Array.prototype.slice.call(document.querySelectorAll('section.slide'));
  var D = window.__DECK;
  var total = cfg.total || (D && D.total) || 0;
  ok(total > 0, '窗口探针 __DECK.total 可用（' + total + '）');
  ok(slides.length === total, '幻灯片数量 = ' + total + '（实际 ' + slides.length + '）');

  // 页码连续
  var pgBad = [];
  slides.forEach(function(s, idx){
    var p = s.querySelector('.pageno');
    var t = p ? (p.textContent || '').replace(NL, '') : '';
    var want = (idx + 1 < 10 ? '0' : '') + (idx + 1) + '/' + total;
    if (t !== want) pgBad.push('P' + (idx + 1) + '=' + (t || '空'));
  });
  ok(pgBad.length === 0, '页码连续为 NN / ' + total + (pgBad.length ? '（' + pgBad.join('，') + '）' : ''));

  // 逐页溢出 + 文字量
  var overY = [], overX = [], heavy = [], noPad = [];
  slides.forEach(function(s, idx){
    var pad = s.querySelector('.slide-pad') || s.querySelector('.cover') || s.querySelector('.chapter') || s.querySelector('.quote');
    if (!pad) { noPad.push('P' + (idx + 1)); return; }
    var pr = pad.getBoundingClientRect();
    var maxB = pr.top, maxR = pr.left;
    Array.prototype.slice.call(pad.children).forEach(function(e){
      if (getComputedStyle(e).position === 'absolute') return;
      var r = e.getBoundingClientRect();
      if (r.height === 0 && r.width === 0) return;
      if (r.bottom > maxB) maxB = r.bottom;
      if (r.right > maxR) maxR = r.right;
    });
    var dY = Math.round(maxB - pr.bottom), dX = Math.round(maxR - pr.right);
    if (dY > 2) overY.push('P' + (idx + 1) + ' +' + dY + 'px');
    if (dX > 2) overX.push('P' + (idx + 1) + ' +' + dX + 'px');
    var limit = (idx + 1) >= cfg.appendixFrom ? cfg.textLimit * 3 : cfg.textLimit;
    var txt = (s.textContent || '').replace(NL, '');
    if (txt.length > limit) heavy.push('P' + (idx + 1) + ':' + txt.length + '/' + limit);
  });
  ok(noPad.length === 0, '每页有内容容器（.slide-pad/.cover/.chapter/.quote）' + (noPad.length ? '（缺：' + noPad.join('，') + '）' : ''));
  ok(overY.length === 0, '各页无纵向溢出' + (overY.length ? '（' + overY.join('，') + '）' : ''));
  ok(overX.length === 0, '各页无横向溢出' + (overX.length ? '（' + overX.join('，') + '）' : ''));
  ok(heavy.length === 0, '各页文字量在阈值内' + (heavy.length ? '（' + heavy.join('，') + '）' : ''));

  // 格子内部裁切
  var INNER = '.val,.fs,.card,.pane,.cols2,.cols3,.flow,.valgrid,.cards,.dict,.ditem,.clause,.hero-rule,.tbl';
  var inner = [];
  slides.forEach(function(s, idx){
    Array.prototype.slice.call(s.querySelectorAll(INNER)).forEach(function(e){
      var d = e.scrollHeight - e.clientHeight;
      var tol = String(e.className).indexOf('tbl') >= 0 ? 8 : 3;
      if (d > tol) inner.push('P' + (idx + 1) + '/' + String(e.className).split(' ')[0] + ' +' + d + 'px');
    });
  });
  ok(inner.length === 0, '无格子内部文本裁切' + (inner.length ? '（' + inner.slice(0, 10).join('，') + '）' : ''));

  // 主要块越界
  var sel = '.title,.t-lead,.note,.li,.val,.fs,.card,.hero-rule,.tbl,.clause,.ck,.q3,.a3,.dict,.dn';
  var outb = [];
  slides.forEach(function(s, idx){
    var sr = s.getBoundingClientRect();
    Array.prototype.slice.call(s.querySelectorAll(sel)).forEach(function(e){
      var r = e.getBoundingClientRect();
      if (r.height > 0 && (r.left < sr.left - 3 || r.right > sr.right + 3 || r.top < sr.top - 3 || r.bottom > sr.bottom + 3)) {
        outb.push('P' + (idx + 1) + '/' + String(e.className).split(' ')[0]);
      }
    });
  });
  ok(outb.length === 0, '无主要块越出页面' + (outb.length ? '（' + outb.slice(0, 10).join('，') + '）' : ''));

  // 初始态 + 探针
  var onIdx = slides.map(function(s, i){ return s.classList.contains('is-on') ? i : -1; }).filter(function(i){ return i >= 0; });
  ok(onIdx.length === 1 && onIdx[0] === 0, '初始仅封面可见（is-on = [' + onIdx.join(',') + ']）');
  ok(!!D && typeof D.go === 'function', 'window.__DECK 探针可用（total=' + (D ? D.total : 'n/a') + '）');

  // 编号标注图：每个 .anno 有数字编号，且渲染框落在所属图片框内
  var annos = Array.prototype.slice.call(document.querySelectorAll('.anno'));
  var annoBad = [], noImg = 0;
  annos.forEach(function(a){
    var n = a.querySelector('.n');
    var label = n ? (n.textContent || '').trim() : '';
    if (!/^\\d+$/.test(label)) { annoBad.push('编号缺失(' + label + ')'); return; }
    var host = a.parentElement, img = null;
    if (host) {
      if (host.tagName === 'IMG') img = host;
      else img = host.querySelector('img');
    }
    if (!img) { noImg++; annoBad.push('#' + label + ' 宿主无图片'); return; }
    var ar = a.getBoundingClientRect(), ir = img.getBoundingClientRect();
    if (ir.width === 0 || ir.height === 0) { annoBad.push('#' + label + ' 图片未渲染'); return; }
    if (ar.left < ir.left - 2 || ar.top < ir.top - 2 || ar.right > ir.right + 2 || ar.bottom > ir.bottom + 2) {
      annoBad.push('#' + label + ' 越出图片');
    }
  });
  if (annos.length) ok(annoBad.length === 0, '编号标注 ' + annos.length + ' 处，均落在所属控件/图片框内' + (annoBad.length ? '（' + annoBad.slice(0, 10).join('，') + '）' : ''));
  else out.push('INFO|本 deck 无 .anno 标注（内容型）');

  // 禁项
  cfg.forbidden.forEach(function(w){
    var key = String(w).replace(NL, '');
    ok(bodyText.indexOf(key) < 0, '不得出现「' + w + '」');
  });
  // 设计/技术细节：默认正则拦截，仅面向一线操作人员的内容
  var scopeHits = [];
  (cfg.forbiddenRe || []).forEach(function(p){
    var re;
    try { re = new RegExp(p, 'g'); } catch (e) { scopeHits.push('表达式无效:' + p); return; }
    var m, n = 0;
    while ((m = re.exec(bodyText)) !== null) {
      n++;
      if (n === 1) scopeHits.push(String(m[0]) + '（' + p + '）');
      if (m.index === re.lastIndex) re.lastIndex++;
      if (n > 99) break;
    }
  });
  if ((cfg.forbiddenRe || []).length) ok(scopeHits.length === 0, '不含设计/技术细节表述' + (scopeHits.length ? '（命中：' + scopeHits.slice(0, 8).join('，') + '）' : ''));

  return JSON.stringify({ lines: out, fails: fails, total: total, annos: annos.length });
})(${JSON.stringify(CFG)})`;

async function waitForPage() {
  for (let i = 0; i < 80; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = list.find((t) => t.type === 'page' && t.url && t.url.indexOf('file:') === 0);
      if (page && page.webSocketDebuggerUrl) return page;
    } catch (e) { /* 端口未就绪 */ }
    await sleep(250);
  }
  return null;
}

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const ready = new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const send = (method, params) => new Promise((res) => {
    const i = ++id;
    pending.set(i, res);
    ws.send(JSON.stringify({ id: i, method, params: params || {} }));
  });
  return { ws, ready, send };
}

(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), `en-check-${process.pid}-`));
  const url = encodeURI('file:///' + DECK.replace(/\\/g, '/'));
  const proc = spawn(BROWSER, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
    '--window-size=1920,1080', url,
  ], { stdio: 'ignore' });

  let code = 2;
  try {
    const page = await waitForPage();
    if (!page) throw new Error('页面未加载：' + url);
    const { ws, ready, send } = connect(page.webSocketDebuggerUrl);
    await ready;
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    const evaluate = async (expr) => {
      const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      if (r && r.result && r.result.exceptionDetails) {
        throw new Error('页面脚本异常：' + (r.result.exceptionDetails.text || 'unknown'));
      }
      return r && r.result && r.result.result ? r.result.result.value : undefined;
    };
    // 等 __DECK ready（骨架在脚本末尾挂载）
    for (let i = 0; i < 60; i++) {
      const s = await evaluate("document.readyState + '|' + (window.__DECK ? 'deck' : 'nodeck')");
      if (s === 'complete|deck') break;
      await sleep(250);
    }
    await sleep(400);
    const raw = await evaluate(ASSERT_EXPR);
    if (!raw) throw new Error('自检脚本未返回结果');
    const res = JSON.parse(raw);
    const lines = Array.isArray(res.lines) ? res.lines : [];
    const fails = Number(res.fails || 0);
    if (ARGS.quiet) lines.filter((l) => l.indexOf('FAIL|') === 0).forEach((l) => console.log(l));
    else lines.forEach((l) => console.log(l));
    console.log(`TOTAL|${lines.filter((l) => l.indexOf('PASS|') === 0 || l.indexOf('FAIL|') === 0).length}|${fails}`);
    ws.close();
    code = fails === 0 ? 0 : 1;
  } catch (e) {
    console.error('错误：' + e.message);
    code = 2;
  } finally {
    proc.kill();
    await sleep(300);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* 忽略残留 */ }
  }
  process.exit(code);
})();
