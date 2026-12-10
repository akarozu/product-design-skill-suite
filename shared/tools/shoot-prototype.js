#!/usr/bin/env node
/* shoot-prototype.js — 原型页截图（Chrome CDP，零依赖）
 *
 * 用途：为《业务需求说明书》4.5 各分项批量截取原型页面图，输出 PNG。
 * 原理：启动本机 Chrome/Edge 无头实例 → 通过 CDP 驱动页面 → 逐镜头截图。
 *
 * 用法：
 *   node {resources_root}/tools/shoot-prototype.js <plan.json> [--only <过滤>] [--list]
 *
 *   --only <过滤>  只跑匹配的镜头，其余跳过（逗号分隔多个规则）。规则支持：
 *                   - 数字 ID：44 → 名字首段为 44 的镜头（如 44-weekly-promo）
 *                   - 子串：txn → 名字含 txn 的镜头（推荐，能整条状态链路一起带上）
 *                   - 通配符：44-* / *-promo / 6?-bank-*
 *                  不传则全量跑（原行为，向后兼容）。
 *   --list         列出 plan 中所有镜头名后退出，便于挑选过滤规则。
 *
 * 例：只验证改动过的交易明细与绑卡页（不重跑其余 70+ 张）
 *   node shoot-prototype.js shot-plan.json --only txn,bank
 *
 * plan.json 契约：
 *   {
 *     "outDir": "assets/figures",              // 相对 plan 所在目录，或绝对路径
 *     "port": 9333,                             // 可选，默认 9333
 *     "deviceScaleFactor": 2,                   // 可选，默认 2（高清图，docx 里缩小显示）
 *     "browser": "C:/.../chrome.exe",           // 可选，默认自动探测
 *     "groups": [
 *       {
 *         "target": "mobile/index.html",        // 相对 plan 所在目录
 *         "width": 390, "height": 844,          // 视口（CSS 像素）
 *         "readyJs": "window.__MOBILE_APP__ ? 1 : 0",   // 可选，等待该表达式为真
 *         "shots": [
 *           { "name": "y001-scene-apply", "js": "__MOBILE_APP__.push('PAGE-MOBILE-SCENE-APPLY')", "waitMs": 500 }
 *         ]
 *       }
 *     ]
 *   }
 *
 * 输出：outDir 下按 shot.name 命名 <name>.png；控制台打印每张图的字节数。
 * 退出码：0 全部成功 / 1 有镜头失败 / 2 参数或环境错误。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ARGV = process.argv.slice(2);
const PLAN_ARG = ARGV[0];
if (!PLAN_ARG || PLAN_ARG.startsWith('--')) { console.error('错误：缺少 plan.json 路径'); process.exit(2); }
const LIST_ONLY = ARGV.includes('--list');
const onlyIdx = ARGV.indexOf('--only');
const ONLY_TOKENS = (onlyIdx >= 0 && ARGV[onlyIdx + 1] && !ARGV[onlyIdx + 1].startsWith('--'))
  ? ARGV[onlyIdx + 1].split(',')
  : null;
const PLAN_PATH = path.resolve(PLAN_ARG);
if (!fs.existsSync(PLAN_PATH)) { console.error('错误：plan 不存在 ' + PLAN_PATH); process.exit(2); }
const PLAN = JSON.parse(fs.readFileSync(PLAN_PATH, 'utf8'));
const PLAN_DIR = path.dirname(PLAN_PATH);

const OUT_DIR = path.resolve(PLAN_DIR, PLAN.outDir || 'figures');
const DSF = PLAN.deviceScaleFactor || 2;
const PORT = PLAN.port || 9333;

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

// 把 glob 片段编译成正则（仅支持 * 和 ?，其余字符转义）
function globToRegExp(glob) {
  let out = '';
  for (const ch of glob) {
    if (ch === '*') out += '.*';
    else if (ch === '?') out += '.';
    else out += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp('^' + out + '$');
}

// 判断单个镜头名是否命中 --only 规则；无规则时全部命中
function shotMatches(name, tokens) {
  if (!tokens || tokens.length === 0) return true;
  const lower = String(name).toLowerCase();
  return tokens.some((raw) => {
    const token = raw.trim().toLowerCase();
    if (!token) return false;
    // 纯数字/数字+字母段（如 44、14b）：按名字首段精确匹配
    if (/^\d+[a-z]?$/.test(token)) return lower.split('-')[0] === token;
    // 含通配符：glob 全名匹配
    if (/[*?]/.test(token)) return globToRegExp(token).test(lower);
    // 其它：子串匹配（名字含该片段即命中）
    return lower.indexOf(token) >= 0;
  });
}

async function waitForPage(fileBase) {
  for (let i = 0; i < 80; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = list.find((t) => t.type === 'page' && t.url && t.url.indexOf(fileBase) >= 0);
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

async function shootGroup(group, idx) {
  const rawTarget = String(group.target);
  const hashAt = rawTarget.indexOf('#');
  const frag = hashAt >= 0 ? rawTarget.slice(hashAt) : '';
  const target = path.resolve(PLAN_DIR, hashAt >= 0 ? rawTarget.slice(0, hashAt) : rawTarget);
  if (!fs.existsSync(target)) throw new Error('目标不存在：' + target);
  const base = path.basename(target);
  const url = 'file:///' + target.replace(/\\/g, '/') + frag;
  const profile = path.join(OUT_DIR, '.chrome-' + process.pid + '-' + idx);
  fs.mkdirSync(profile, { recursive: true });

  const proc = spawn(BROWSER, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
    `--window-size=${group.width || 390},${group.height || 844}`, url,
  ], { stdio: 'ignore' });

  const results = [];
  try {
    const page = await waitForPage(base);
    if (!page) throw new Error('页面未加载：' + url);
    const { ws, ready, send } = connect(page.webSocketDebuggerUrl);
    await ready;
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: group.width || 390, height: group.height || 844,
      deviceScaleFactor: DSF, mobile: false,
    });

    const evaluate = async (expr) => {
      const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      return r && r.result && r.result.result ? r.result.result.value : undefined;
    };

    // 等页面就绪：readyJs 优先，否则等 document 完成且 body 存在
    async function waitReady() {
      if (group.readyJs) {
        for (let i = 0; i < 80; i++) {
          let ok = false;
          try { ok = await evaluate(group.readyJs); } catch (e) { ok = false; }
          if (ok) return true;
          await sleep(250);
        }
        return false;
      }
      for (let i = 0; i < 60; i++) {
        let s = '';
        try { s = await evaluate("document.readyState + '|' + (document.body ? 'ok' : 'wait')"); } catch (e) { s = ''; }
        if (s && String(s).indexOf('complete|ok') === 0) return true;
        await sleep(250);
      }
      return false;
    }

    if (!(await waitReady())) throw new Error('页面未就绪（readyJs 超时）：' + (group.readyJs || 'document readyState'));
    await sleep(group.settleMs || 400);

    const shots = (group.shots || []).filter((s) => shotMatches(s.name, ONLY_TOKENS));
    if (!shots.length) console.log('  （本组无镜头命中 --only，跳过截图）');
    for (const shot of shots) {
      // 重载后必须重新等待：新文档的脚本尚未执行时执行镜头脚本会取不到全局钩子
      if (shot.reset) {
        await send('Page.reload', { ignoreCache: false });
        await sleep(300);
        if (!(await waitReady())) throw new Error('重载后就绪超时：' + shot.name);
        await sleep(group.settleMs || 400);
      }
      if (shot.js) {
        const err = await evaluate(`(()=>{try{${shot.js};return ''}catch(e){return 'ERR:'+e.message}})()`);
        if (err) throw new Error(`镜头 ${shot.name} 脚本报错：${err}`);
      }
      await sleep(shot.waitMs || 500);
      const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      const data = res && res.result && res.result.data;
      if (!data) throw new Error('镜头 ' + shot.name + ' 截图为空');
      const buf = Buffer.from(data, 'base64');
      const file = path.join(OUT_DIR, shot.name + '.png');
      fs.writeFileSync(file, buf);
      results.push({ name: shot.name, file, bytes: buf.length });
      console.log('  ✓ ' + shot.name + '.png  ' + Math.round(buf.length / 1024) + ' KB');
    }
    ws.close();
  } finally {
    proc.kill();
    await sleep(300);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* 忽略残留 */ }
  }
  return results;
}

(async () => {
  if (LIST_ONLY) {
    console.log('镜头清单（共 ' + (PLAN.groups || []).reduce((n, g) => n + (g.shots || []).length, 0) + ' 个）：');
    for (let i = 0; i < (PLAN.groups || []).length; i++) {
      const g = PLAN.groups[i];
      console.log('\n[' + (i + 1) + '/' + PLAN.groups.length + '] ' + g.target);
      (g.shots || []).forEach((s) => console.log('  ' + s.name));
    }
    process.exit(0);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  console.log('浏览器：' + BROWSER);
  console.log('输出目录：' + OUT_DIR);
  if (ONLY_TOKENS) console.log('镜头过滤：' + ONLY_TOKENS.join(',') + '（--only）');
  let failed = 0;
  for (let i = 0; i < (PLAN.groups || []).length; i++) {
    const g = PLAN.groups[i];
    console.log('\n[' + (i + 1) + '/' + PLAN.groups.length + '] ' + g.target + '  ' + g.width + 'x' + g.height);
    try {
      await shootGroup(g, i);
    } catch (e) {
      failed++;
      console.error('  ✗ ' + e.message);
    }
  }
  console.log('\n完成：' + (PLAN.groups || []).length + ' 组，失败 ' + failed + ' 组');
  process.exit(failed ? 1 : 0);
})();
