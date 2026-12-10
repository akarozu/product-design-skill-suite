#!/usr/bin/env node
/* check-dev-annotation.js — 无头浏览器跑标注版规格自检，把"自检有人按 C 吗"变成可判定
 *
 * 原理：启动本机 Chrome/Edge 无头实例 → 打开 index-dev.html → 调 window.__DEV__.scan()
 *       （由 dev-annotate.js 暴露）→ 逐条比对规格表声明值与 DOM 实测值。
 *
 * 用法：
 *   node check-dev-annotation.js <index-dev.html 路径> [--quiet] [--port 9455] [--browser <可执行文件>]
 *
 *   --quiet     只输出结论与不符项（CI / 门禁用）
 *   --port      调试端口，默认 9455；端口占用时换一个
 *   --browser   指定浏览器可执行文件（默认自动探测 Chrome / Edge）
 *
 * 退出码：0 全部一致且全探针覆盖 / 1 有不符或探针未覆盖 / 2 参数、浏览器或页面加载失败
 */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const ARGV = process.argv.slice(2);
const TARGET = ARGV[0];
if (!TARGET || TARGET.startsWith('--')) {
  console.error('用法：node check-dev-annotation.js <index-dev.html> [--quiet] [--port 9455] [--browser <path>]');
  process.exit(2);
}
const FILE = path.resolve(TARGET);
if (!fs.existsSync(FILE)) { console.error('错误：文件不存在 ' + FILE); process.exit(2); }
const QUIET = ARGV.includes('--quiet');
const portIdx = ARGV.indexOf('--port');
const PORT = portIdx >= 0 ? Number(ARGV[portIdx + 1]) : 9455;
const brIdx = ARGV.indexOf('--browser');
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
const BROWSER = brIdx >= 0 ? ARGV[brIdx + 1] : BROWSERS.find((p) => fs.existsSync(p));
if (!BROWSER || !fs.existsSync(BROWSER)) { console.error('错误：未找到 Chrome/Edge，可用 --browser 指定'); process.exit(2); }

const BASE = path.basename(FILE);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = path.join(os.tmpdir(), '.chrome-annocheck-' + process.pid);
const proc = spawn(BROWSER, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--window-size=1440,900', 'file:///' + FILE.replace(/\\/g, '/'),
], { stdio: 'ignore' });

function cleanup(code) {
  try { proc.kill(); } catch (e) { /* 已退出 */ }
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* 占用中忽略 */ }
  process.exit(code);
}

(async () => {
  let page = null;
  for (let i = 0; i < 80 && !page; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      page = list.find((t) => t.type === 'page' && t.url && t.url.includes(BASE));
    } catch (e) { /* 端口未就绪 */ }
    if (!page) await sleep(250);
  }
  if (!page) { console.error('错误：页面未加载（端口 ' + PORT + ' 无响应）'); cleanup(2); }

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const send = (method, params) => new Promise((res) => {
    const i = ++id; pending.set(i, res);
    ws.send(JSON.stringify({ id: i, method, params: params || {} }));
  });
  const evaluate = async (expr, awaitPromise) => {
    const r = await send('Runtime.evaluate', {
      expression: expr, awaitPromise: !!awaitPromise, returnByValue: true, timeout: 120000,
    });
    if (r.result && r.result.exceptionDetails) {
      console.error('错误：页面内执行失败 —— ' + (r.result.exceptionDetails.text || ''));
      cleanup(2);
    }
    return r.result && r.result.result ? r.result.result.value : undefined;
  };

  await sleep(1600);
  const ready = await evaluate('!!(window.__DEV__ && window.__DEV__.scan)');
  if (!ready) {
    console.error('错误：页面没有暴露 window.__DEV__.scan()。确认加载的是标注版（index-dev.html）且 dev-annotate.js 已引入。');
    cleanup(2);
  }

  const probes = JSON.parse(await evaluate('JSON.stringify(window.__DEV__.probes())'));
  const raw = await evaluate('window.__DEV__.scan().then(function(r){return JSON.stringify(r)})', true);
  const result = JSON.parse(raw);
  const bad = result.items.filter((i) => !i.ok);

  if (!QUIET) {
    console.log(`标注版：${FILE}`);
    console.log(`探针 ${probes.length} 条，覆盖 ${probes.length - result.missed.length} 条，比对 ${result.items.length} 项`);
    result.items.forEach((i) => {
      console.log(`  ${i.ok ? 'OK ' : 'BAD'} ${i.label} · ${i.what}：声明 ${i.declared} / 实测 ${i.actual}`);
    });
  }

  if (result.missed.length) {
    console.log('\n未覆盖探针（对应场景没打开或元素没渲染）：' + result.missed.join('、'));
  }
  if (bad.length) {
    console.log(`\n规格自检未通过：${bad.length} 项不符`);
    bad.forEach((b) => {
      const where = (b.where && b.where.length) ? b.where.map((w) => w.where).join('、') : '当前页';
      console.log(`  × ${b.label} · ${b.what}：声明 ${b.declared}，实测 ${b.actual}（${where}）`);
    });
    console.log('\n处置：以实测为准改样式，或确属有意变更则同步更新规格表与 PROBES，然后复跑本脚本。');
    cleanup(1);
  }
  if (result.missed.length) {
    console.log('\n规格自检未通过：存在未覆盖探针，等于部分规格没被验证。');
    cleanup(1);
  }
  console.log('\n规格自检通过：全部探针与声明一致。');
  cleanup(0);
})().catch((e) => { console.error('错误：' + (e && e.message ? e.message : e)); cleanup(2); });
