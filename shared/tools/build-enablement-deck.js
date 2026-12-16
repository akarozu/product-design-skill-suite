#!/usr/bin/env node
/* build-enablement-deck.js — 培训 Deck 构建：spec.json + tpl.html + shot/*.png → 单文件 HTML（零依赖）
 *
 * 用法：
 *   node {resources_root}/tools/build-enablement-deck.js --spec <spec.json> --tpl <tpl.html> --out <deck.html> [--shot-dir <目录>] [--quiet]
 *
 * 契约（详见 enablement-delivery/references/annotation-spec.md）：
 *   spec.json: { "<image-key>": { "vw":390, "vh":844, "targets":[{ "n":1,"x":..,"y":..,"w":..,"h":..,"name":"..","desc":".." }] } }
 *   tpl.html:  含 {{IMG:<key>}} / {{ANNO:<key>}} / {{LEG:<key>}} 占位符
 *   图片：     <shot-dir>/<key>.png，默认 <spec 所在目录>/shot
 *
 * 输出：
 *   {{IMG:k}}  → data:image/png;base64,…（内联）
 *   {{ANNO:k}} → <span class="anno" style="left:..;top:..;width:..;height:.."><i class="n">N</i></span>（百分比定位，基于 vw/vh）
 *   {{LEG:k}}  → 图例条目（编号 + 名称 + 说明；不输出期次角标）
 *
 * 失败条件（退出码 1）：spec 字段不合法、图片缺失、占位符未替换；参数/环境错误退出码 2。
 */
'use strict';
const fs = require('fs');
const path = require('path');

function fail(msg, code) { console.error('错误：' + msg); process.exit(code || 1); }
function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--quiet') { out.quiet = true; continue; }
    if (a.startsWith('--')) { out[a.slice(2)] = argv[++i]; }
  }
  return out;
}
const ARGS = parseArgs(process.argv.slice(2));
if (!ARGS.spec || !ARGS.tpl || !ARGS.out) {
  fail('用法：build-enablement-deck.js --spec <spec.json> --tpl <tpl.html> --out <deck.html> [--shot-dir <目录>] [--quiet]', 2);
}
const SPEC_PATH = path.resolve(ARGS.spec);
const TPL_PATH = path.resolve(ARGS.tpl);
const OUT_PATH = path.resolve(ARGS.out);
if (!fs.existsSync(SPEC_PATH)) fail('spec 不存在：' + SPEC_PATH, 2);
if (!fs.existsSync(TPL_PATH)) fail('tpl 不存在：' + TPL_PATH, 2);
const SHOT_DIR = path.resolve(ARGS['shot-dir'] || path.join(path.dirname(SPEC_PATH), 'shot'));

let spec;
try { spec = JSON.parse(fs.readFileSync(SPEC_PATH, 'utf8')); } catch (e) { fail('spec.json 解析失败：' + e.message); }
if (!spec || typeof spec !== 'object' || Array.isArray(spec)) fail('spec.json 顶层必须是 { "<image-key>": {...} } 对象');

const errors = [];
function validateSpec() {
  for (const key of Object.keys(spec)) {
    const s = spec[key];
    if (!s || typeof s !== 'object') { errors.push(`${key}: 必须是对象`); continue; }
    if (!(Number(s.vw) > 0) || !(Number(s.vh) > 0)) { errors.push(`${key}: vw/vh 必须为正数`); continue; }
    if (!Array.isArray(s.targets)) { errors.push(`${key}: targets 必须是数组`); continue; }
    const seen = new Set();
    s.targets.forEach((t, i) => {
      const where = `${key}.targets[${i}]`;
      if (!Number.isInteger(t.n) || t.n <= 0) errors.push(`${where}: n 必须为正整数`);
      else if (seen.has(t.n)) errors.push(`${where}: n=${t.n} 重复`);
      else seen.add(t.n);
      for (const f of ['x', 'y', 'w', 'h']) {
        if (typeof t[f] !== 'number' || !isFinite(t[f])) errors.push(`${where}: ${f} 必须为数字（CSS px）`);
      }
      if (t.w <= 0 || t.h <= 0) errors.push(`${where}: w/h 必须大于 0`);
      if (!t.name || !String(t.name).trim()) errors.push(`${where}: name 为空`);
      if (t.desc != null && typeof t.desc !== 'string') errors.push(`${where}: desc 必须是字符串`);
    });
  }
}
validateSpec();
if (errors.length) fail('spec.json 校验失败（' + errors.length + ' 项）：\n- ' + errors.join('\n- '));

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function pct(v, base) {
  return (100 * v / base).toFixed(4).replace(/0+$/, '').replace(/\.$/, '') + '%';
}
const sortedTargets = (s) => s.targets.slice().sort((a, b) => a.n - b.n);

function annoBlock(s) {
  return sortedTargets(s).map((t) => (
    `<span class="anno" style="left:${pct(t.x, s.vw)};top:${pct(t.y, s.vh)};width:${pct(t.w, s.vw)};height:${pct(t.h, s.vh)}"><i class="n">${t.n}</i></span>`
  )).join('\n          ');
}
function legBlock(s) {
  return sortedTargets(s).map((t) => (
    `<div class="li"><span class="lg-no">${t.n}</span><span class="lg-bd"><b class="lg-nm">${esc(t.name)}</b><span class="lg-tx">${esc(t.desc || '')}</span></span></div>`
  )).join('\n          ');
}

const images = {};
for (const key of Object.keys(spec)) {
  const p = path.join(SHOT_DIR, key + '.png');
  if (!fs.existsSync(p)) fail('缺少截图：' + p + '（键 ' + key + '）');
  images[key] = fs.readFileSync(p);
}

let tpl;
try { tpl = fs.readFileSync(TPL_PATH, 'utf8'); } catch (e) { fail('tpl 读取失败：' + e.message, 2); }

const used = new Set();
const html = tpl.replace(/\{\{(IMG|ANNO|LEG):([A-Za-z0-9_-]+)\}\}/g, (_, kind, key) => {
  if (!spec[key]) fail(`模板引用了未在 spec.json 定义的键：{{${kind}:${key}}}`);
  used.add(key);
  if (kind === 'IMG') return 'data:image/png;base64,' + images[key].toString('base64');
  if (kind === 'ANNO') return annoBlock(spec[key]);
  return legBlock(spec[key]);
});

const leftover = html.match(/\{\{[^}]+\}\}/g);
if (leftover) {
  fail('存在未替换占位符（' + leftover.length + ' 处）：' + Array.from(new Set(leftover)).slice(0, 8).join(', ') + '（仅支持 {{IMG|ANNO|LEG:key}}，key 限字母/数字/下划线/连字符）');
}
const unused = Object.keys(spec).filter((k) => !used.has(k));

fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
fs.writeFileSync(OUT_PATH, html, 'utf8');
if (!ARGS.quiet) {
  console.log('OK|' + OUT_PATH + '|' + Math.round(fs.statSync(OUT_PATH).size / 1024) + 'KB');
  console.log('IMAGES|' + Object.keys(spec).length + (unused.length ? '|UNUSED=' + unused.join(',') : ''));
  console.log('LEFTOVER|0');
}
