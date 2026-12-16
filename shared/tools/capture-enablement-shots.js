#!/usr/bin/env node
/* capture-enablement-shots.js — 培训 Deck 取图 + 取控件盒子（Chrome/Edge CDP，零依赖）
 *
 * 用途：从原型页面（建议取冻结快照）按计划设状态、截 PNG，并取控件的 CSS px 盒子，
 *       供 spec.json 的 targets 直接抄用（不靠目测坐标）。
 *
 * 用法：
 *   node {resources_root}/tools/capture-enablement-shots.js <plan.json> [--only <name,...>] [--list]
 *
 * plan.json 契约（路径一律相对 plan 所在目录，禁止绝对路径入库）：
 * {
 *   "outDir": "shot",                 // 相对 plan 所在目录
 *   "deviceScaleFactor": 2,           // 可选，默认 2
 *   "port": 9455,                     // 可选
 *   "browser": "C:/.../msedge.exe",   // 可选，默认自动探测 Chrome/Edge
 *   "background": "#EFEADD",          // 可选，截图前统一页面底色（避免圆角外露灰底）
 *   "plan": [
 *     {
 *       "name": "m-apply",            // 输出 <outDir>/<name>.png 与 <name>.boxes.json
 *       "target": "../../.../mobile/index.html",   // 相对 plan 目录
 *       "width": 390, "height": 844,
 *       "readyJs": "!!window.__MOBILE_APP__",      // 可选，等该表达式为真
 *       "actions": "A.goTab('TAB-1');A.push('PAGE-1');", // 可选，页面内执行的导航/渲染脚本
 *       "settleMs": 800,              // 可选，动作后等待毫秒
 *       "clip": "js:document.querySelector('.screen')", // 可选，省略 = 整屏截图
 *       "boxes": [ { "name": "fab", "sel": ".fab" } ]   // 可选；sel 支持 CSS 选择器或 js: 前缀表达式
 *     }
 *   ]
 * }
 *
 * 输出：outDir/<name>.png、outDir/<name>.boxes.json（{ "<name>": {x,y,w,h} }，视口 CSS px）。
 * 退出码：0 全部成功 / 1 有失败 / 2 参数或环境错误。
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const ARGV = process.argv.slice(2);
const PLAN_ARG = ARGV[0];
if (!PLAN_ARG || PLAN_ARG.startsWith('--')) { console.error('错误：缺少 plan.json 路径'); process.exit(2); }
const LIST_ONLY = ARGV.includes('--list');
const onlyIdx = ARGV.indexOf('--only');
const ONLY = (onlyIdx >= 0 && ARGV[onlyIdx + 1] && !ARGV[onlyIdx + 1].startsWith('--'))
  ? ARGV[onlyIdx + 1].split(',').map((s) => s.trim()).filter(Boolean)
  : null;
const PLAN_PATH = path.resolve(PLAN_ARG);
if (!fs.existsSync(PLAN_PATH)) { console.error('错误：plan 不存在 ' + PLAN_PATH); process.exit(2); }
let PLAN;
try {
  PLAN = JSON.parse(fs.readFileSync(PLAN_PATH, 'utf8'));
} catch (e) {
  console.error('错误：plan.json 解析失败：' + e.message);
  process.exit(2);
}
const PLAN_DIR = path.dirname(PLAN_PATH);
const ITEMS = Array.isArray(PLAN.plan) ? PLAN.plan : [];
if (!ITEMS.length) { console.error('错误：plan.plan 为空'); process.exit(2); }

const OUT_DIR = path.resolve(PLAN_DIR, PLAN.outDir || 'shot');
const DSF = Number(PLAN.deviceScaleFactor || 2);
const PORT = Number(PLAN.port || 9455);
const BACKGROUND = PLAN.background || '';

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
const BROWSER = PLAN.browser || BROWSERS.find((p) => fs.existsSync(p));
if (!BROWSER) { console.error('错误：未找到 Chrome/Edge，可在 plan.browser 指定绝对路径'); process.exit(2); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function matches(name) {
  return !ONLY || ONLY.some((t) => String(name).toLowerCase().indexOf(t.toLowerCase()) >= 0);
}

async function waitForPage(base) {
  for (let i = 0; i < 80; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = list.find((t) => t.type === 'page' && t.url && t.url.indexOf(base) >= 0);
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

async function runItem(item, idx) {
  const rawTarget = String(item.target || '');
  if (!rawTarget) throw new Error('缺少 target');
  const hashAt = rawTarget.indexOf('#');
  const frag = hashAt >= 0 ? rawTarget.slice(hashAt) : '';
  const target = path.resolve(PLAN_DIR, hashAt >= 0 ? rawTarget.slice(0, hashAt) : rawTarget);
  if (!fs.existsSync(target)) throw new Error('目标不存在：' + target);
  const url = 'file:///' + target.replace(/\\/g, '/') + frag;
  const width = Number(item.width || 390);
  const height = Number(item.height || 844);
  const base = path.basename(target);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), `en-shot-${process.pid}-${idx}-`));

  const proc = spawn(BROWSER, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`, url,
  ], { stdio: 'ignore' });

  try {
    const page = await waitForPage(base);
    if (!page) throw new Error('页面未加载：' + url);
    const { ws, ready, send } = connect(page.webSocketDebuggerUrl);
    await ready;
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width, height, deviceScaleFactor: DSF, mobile: false,
    });

    const evaluate = async (expr) => {
      const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      if (r && r.result && r.result.exceptionDetails) {
        throw new Error('页面脚本异常：' + (r.result.exceptionDetails.text || 'unknown'));
      }
      return r && r.result && r.result.result ? r.result.result.value : undefined;
    };

    // 等页面就绪
    let readyOk = false;
    if (item.readyJs) {
      for (let i = 0; i < 80; i++) {
        try { if (await evaluate(item.readyJs)) { readyOk = true; break; } } catch (e) { /* 继续等 */ }
        await sleep(250);
      }
    } else {
      for (let i = 0; i < 60; i++) {
        let s = '';
        try { s = await evaluate("document.readyState + '|' + (document.body ? 'ok' : 'wait')"); } catch (e) { s = ''; }
        if (s && String(s).indexOf('complete|ok') === 0) { readyOk = true; break; }
        await sleep(250);
      }
    }
    if (!readyOk) throw new Error('页面未就绪（readyJs 超时）：' + (item.readyJs || 'document readyState'));
    await sleep(500);

    if (item.actions) {
      const err = await evaluate(`(()=>{try{${item.actions};return ''}catch(e){return 'ERR:'+e.message}})()`);
      if (err) throw new Error('动作脚本报错：' + err);
    }
    await sleep(Number(item.settleMs || 900));

    if (BACKGROUND) {
      await evaluate(`(function(){var c=${JSON.stringify(BACKGROUND)};document.documentElement.style.background=c;if(document.body)document.body.style.background=c;return 'ok';})()`);
      await sleep(150);
    }

    // 裁剪区（省略 = 整屏）
    let clip;
    if (item.clip) {
      const sel = String(item.clip);
      const getter = sel.indexOf('js:') === 0
        ? `(function(){try{var e=${sel.slice(3)};if(!e)return null;var r=e.getBoundingClientRect();return JSON.stringify({x:r.left+window.scrollX,y:r.top+window.scrollY,w:r.width,h:r.height});}catch(e){return null}})()`
        : `(function(){var e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;var r=e.getBoundingClientRect();return JSON.stringify({x:r.left+window.scrollX,y:r.top+window.scrollY,w:r.width,h:r.height});})()`;
      const rect = await evaluate(getter);
      if (!rect) throw new Error('clip 选择器未命中：' + sel);
      const o = JSON.parse(rect);
      clip = { x: o.x, y: o.y, width: o.w, height: o.h, scale: 1 };
    } else {
      clip = { x: 0, y: 0, width, height, scale: 1 };
    }

    const shot = await send('Page.captureScreenshot', {
      format: 'png', captureBeyondViewport: true, clip, fromSurface: true,
    });
    const data = shot && shot.result && shot.result.data;
    if (!data) throw new Error('截图为空');
    const pngFile = path.join(OUT_DIR, item.name + '.png');
    fs.writeFileSync(pngFile, Buffer.from(data, 'base64'));

    // 取盒子（CSS px，相对视口）
    let boxSummary = 'boxes=0';
    const boxes = Array.isArray(item.boxes) ? item.boxes : [];
    if (boxes.length) {
      const expr = `(function(){var defs=${JSON.stringify(boxes)};var out={};defs.forEach(function(d){try{var e=d.sel.indexOf('js:')===0?eval(d.sel.slice(3)):document.querySelector(d.sel);if(!e){out[d.name]={error:'miss'};return;}var r=e.getBoundingClientRect();out[d.name]={x:Math.round(r.left*10)/10,y:Math.round(r.top*10)/10,w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10};}catch(err){out[d.name]={error:String(err&&err.message||err)};}});return JSON.stringify(out);})()`;
      const raw = await evaluate(expr);
      const obj = raw ? JSON.parse(raw) : {};
      fs.writeFileSync(path.join(OUT_DIR, item.name + '.boxes.json'), JSON.stringify(obj, null, 2) + '\n');
      const misses = Object.keys(obj).filter((k) => obj[k] && obj[k].error);
      boxSummary = 'boxes=' + (Object.keys(obj).length - misses.length) + '/' + boxes.length + (misses.length ? ' MISS=' + misses.join(',') : '');
    }

    ws.close();
    return { pngBytes: fs.statSync(pngFile).size, boxSummary };
  } finally {
    proc.kill();
    await sleep(300);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* 忽略残留 */ }
  }
}

(async () => {
  if (LIST_ONLY) {
    console.log('取图清单（共 ' + ITEMS.length + ' 项）：');
    ITEMS.forEach((it) => console.log('  ' + it.name + '  ' + (it.width || 390) + 'x' + (it.height || 844) + '  ' + String(it.target || '')));
    process.exit(0);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  console.log('浏览器：' + BROWSER);
  console.log('输出目录：' + OUT_DIR);
  const todo = ITEMS.filter((it) => matches(it.name));
  let failed = 0;
  for (let i = 0; i < todo.length; i++) {
    const it = todo[i];
    try {
      const r = await runItem(it, i);
      console.log(`  OK|${it.name}|${Math.round(r.pngBytes / 1024)}KB|${r.boxSummary}`);
    } catch (e) {
      failed++;
      console.error(`  FAIL|${it.name}|${e.message}`);
    }
  }
  console.log(`完成：${todo.length} 项，失败 ${failed} 项`);
  process.exit(failed ? 1 : 0);
})();
