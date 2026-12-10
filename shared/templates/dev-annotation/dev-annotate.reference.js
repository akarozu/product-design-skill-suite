/* ============================================================================
   参考实现 · 页面规格标注器（开发期专用，生产不包含）
   ----------------------------------------------------------------------------
   ⚠ 本文件是「2026-11 快捷支付绑卡」迭代的实装，作为可运行参照，不是即插即用模板。
     复制到 working/mobile/dev-annotate.js 后必须替换以下 4 处项目特定内容，
     其余（读数 / 全显尺寸 / 规格表开关 / 自检引擎 / 全场景扫描）可原样保留：
       A. SCENES      —— 本迭代要核对的页面与关键状态（走原型自身 state/seed 接口）
       B. SPECS       —— 选择器 → 中文规格标签（悬停面板顶部那行字）
       C. PROBES      —— 规格表声明值立的探针（与规格表逐项对应，见 SOP §4）
       D. DIM_TAGGED / DIM_BOX_ONLY —— 「全显尺寸」要画框的元素
     用法与门禁见 shared/methods/prototype-design/dev-annotation-delivery.md。
   ----------------------------------------------------------------------------
   功能：
     · 页面下拉：只列本次迭代新增的 5 个页面 + 关键状态（默认全选 / 全部取消 /
       四渠道已绑定 / 切到卡 2 / 授权 2 与 4 渠道 / 账号 / 短信 / 短信锁定 / 结果成功 / 结果部分失败）
     · 弹层下拉：切换银行卡、协议清单确认框、短信发送提示（仅对适用页面生效）
     · 标注模式（I）：悬停元素 → 高亮框 + 右下角面板显示实测规格；点击可锁定
     · 全显尺寸（A）：一次性画出所有已标注元素的虚线框与「宽×高」
     · 规格表（G）：右侧抽屉，画布 / 字号 / 颜色 / 圆角 / 组件尺寸 / 易错点
     · 全屏（F）：贴合真实视口，去掉手机壳圆角与阴影
   取值来源：getComputedStyle + getBoundingClientRect（浏览器最终渲染值）
   页面本身由 app.js 渲染——与评审原型同一份代码、同一份数据，不存在二次实现。
   ========================================================================== */
(function () {
  'use strict';

  var A = window.__MOBILE_APP__;
  var $ = function (id) { return document.getElementById(id); };

  var appRoot = $('app');
  var devbar = $('devbar');
  var btnInspect = $('btnInspect');
  var btnDim = $('btnDim');
  var btnSpec = $('btnSpec');
  var btnFull = $('btnFull');
  var inspector = $('inspector');
  var specsheet = $('specsheet');
  var specClose = $('specClose');
  var dimLayer = $('dimLayer');
  var pageSel = $('pageSel');
  var overlaySel = $('overlaySel');

  var BASE = 'PAGE-MOBILE-PROFILE-HOME';
  var on = false;        /* 标注模式 */
  var dimOn = false;     /* 全显尺寸 */
  var hoverEl = null;
  var lockedEl = null;

  /* ── 1. 场景（本次新增页面 + 关键状态）─────────────────────────────────
     所有场景都从「我的」页入栈，与真实链路一致（返回箭头可用）。
     bound/accounts 走 app 自身的 qpSeed，不额外造数据。            */
  var ALL = ['alipay', 'wechat', 'douyin', 'unionpay'];
  var ACC = { alipay: '138****0001', wechat: '185****2437', douyin: 'leilei_2026', unionpay: '185****2437' };

  var SCENES = [
    { id: 'bind-default', label: '绑卡页 · 默认全选（卡1，支付宝已绑）', page: 'PAGE-MOBILE-QUICKPAY-BIND', title: '快捷支付绑卡',
      bound: ['alipay'], accounts: { alipay: '138****0001' }, sel: ['wechat', 'douyin', 'unionpay'] },
    { id: 'bind-none', label: '绑卡页 · 全部取消（按钮置灰）', page: 'PAGE-MOBILE-QUICKPAY-BIND', title: '快捷支付绑卡',
      bound: ['alipay'], accounts: { alipay: '138****0001' }, sel: [] },
    { id: 'bind-allbound', label: '绑卡页 · 四渠道已绑定', page: 'PAGE-MOBILE-QUICKPAY-BIND', title: '快捷支付绑卡',
      bound: ALL, accounts: ACC, sel: [] },
    { id: 'bind-card2', label: '绑卡页 · 切到卡2（全未绑，默认 4 全选）', page: 'PAGE-MOBILE-QUICKPAY-BIND', title: '快捷支付绑卡',
      bound: [], sel: ALL,
      after: function () { A.qpSwitch(); A.qpPickCard(1); } },
    { id: 'auth-2', label: '授权申请 · 已选 2 个机构', page: 'PAGE-MOBILE-QUICKPAY-AUTH', title: '授权申请',
      bound: ['alipay'], accounts: { alipay: '138****0001' }, sel: ['wechat', 'unionpay'] },
    { id: 'auth-4', label: '授权申请 · 已选 4 个机构（单排校验）', page: 'PAGE-MOBILE-QUICKPAY-AUTH', title: '授权申请',
      bound: ['alipay'], accounts: { alipay: '138****0001' }, sel: ALL },
    { id: 'account', label: '选择账号 · 两渠道各一账号可选', page: 'PAGE-MOBILE-QUICKPAY-ACCOUNT', title: '选择账号',
      bound: ['alipay'], accounts: { alipay: '138****0001' }, sel: ['wechat', 'unionpay'], agreed: true },
    { id: 'sms', label: '短信验证 · 常态', page: 'PAGE-MOBILE-QUICKPAY-SMS', title: '短信验证',
      bound: ['alipay'], accounts: { alipay: '138****0001' }, sel: ['wechat', 'unionpay'],
      acc: { wechat: 0, unionpay: 0 }, agreed: true },
    { id: 'sms-lock', label: '短信验证 · 错误 5 次锁定 1 小时', page: 'PAGE-MOBILE-QUICKPAY-SMS', title: '短信验证',
      bound: ['alipay'], accounts: { alipay: '138****0001' }, sel: ['wechat', 'unionpay'],
      acc: { wechat: 0, unionpay: 0 }, agreed: true, lock: true },
    { id: 'result-ok', label: '绑定结果 · 全部成功', page: 'PAGE-MOBILE-QUICKPAY-RESULT', title: '绑定结果',
      bound: ['alipay'], accounts: { alipay: '138****0001' }, sel: ['wechat', 'unionpay'],
      acc: { wechat: 0, unionpay: 0 }, agreed: true },
    { id: 'result-partial', label: '绑定结果 · 部分渠道失败', page: 'PAGE-MOBILE-QUICKPAY-RESULT', title: '绑定结果',
      bound: ['alipay'], accounts: { alipay: '138****0001' }, sel: ['wechat', 'unionpay'],
      acc: { wechat: 0, unionpay: 0 }, agreed: true, fail: ['unionpay'] }
  ];

  function enter(sc) {
    A.setState({
      login: true, realnameDone: true, firstAgreed: true,
      stack: [BASE], addCardFrom: BASE, title: null
    });
    A.qpSeed({ bound: sc.bound || [], accounts: sc.accounts || {}, cardIdx: 0 });
    A.setState({
      qp: {
        sel: (sc.sel || []).slice(),
        acc: sc.acc || {},
        agreed: !!sc.agreed,
        code: '', left: 0, err: 0,
        from: BASE,
        fail: (sc.fail || []).slice(),
        cardIdx: 0,
        lockUntil: sc.lock ? Date.now() + 3600 * 1000 : 0
      }
    });
    A.push(sc.page, sc.title);
    if (sc.after) setTimeout(sc.after, 140);
    setTimeout(function () { applySpecs(); openOverlay(overlaySel.value); }, 240);
  }

  /* ── 2. 弹层 ───────────────────────────────────────────────────────────
     切卡 / 协议清单走原型自身的入口；短信 Toast 在真实原型里 3 秒自动消失，
     开发核对时不便量测，这里按同一份数据（XEData.quickPay）常驻一份，
     样式与结构完全复用 .qp-sms-toast —— 真实行为仍是 3 秒自动关闭。      */
  function openOverlay(kind) {
    var host = $('qpSmsTipMask');
    if (host) { host.classList.remove('show'); host.innerHTML = ''; }
    if (!kind || kind === 'none') { setTimeout(applySpecs, 40); return; }

    if (kind === 'card') {
      if (document.querySelector('.qp-switch')) A.qpSwitch();
    } else if (kind === 'agree') {
      var agree = document.querySelector('.qp-agree');
      if (agree) agree.click();
    } else if (kind === 'toast') {
      var qp = (window.XEData && window.XEData.quickPay) || {};
      var node = $('qpSmsTipMask');
      if (node) {
        var msg = String(qp.smsTip || '')
          .replace('{mobile}', qp.reserveMobile || '')
          .replace('{seq}', qp.smsSeq || '');
        node.innerHTML = '<div class="qp-sms-toast">' + msg + '</div>';
        node.classList.add('show');
      }
    }
    setTimeout(applySpecs, 60);
  }

  /* ── 3. 规格标注：选择器 → 中文规格 ─────────────────────────────────────
     顺序即优先级：先粗后细（.qp-row 之后覆写 .qp-row.on / .isb）。      */
  var SPECS = [
    ['#app .statusbar', '状态栏 44px · 小程序原生提供'],
    ['#app .nav-title', '导航标题 17px/600/#1b2330 · 居中'],
    ['#app .nav-back', '返回热区 44×44 · 走路由栈回退'],
    ['#app .qp-cardbar', '卡信息条 344×49 · padding 14 · 圆角 12 · 无银行图标(DEC-038)'],
    ['#app .qp-ci b', '卡名称 15px/700/#1b2330'],
    ['#app .qp-ci small', '卡号后四位 14px/400/#7a8698 · 紧随卡名无空格'],
    ['#app .qp-switch', '切换入口 13px/#2f6bff · 右对齐 · 文字+›(15px) · 间距 2'],
    ['#app .qp-sech', '分组标题 336×17 · 13px/400/#7a8698 · margin 16 16 8'],
    ['#app .qp-list', '列表卡片 344 宽 · 圆角 12 · 白底 · overflow hidden'],
    ['#app .qp-row', '渠道行 344×65 · padding 15 16 · gap 12 · 分隔线 1px #edf0f5'],
    ['#app .qp-row.on', '勾选态 344×65 · 行底 #f5f8ff'],
    ['#app .qp-row.isb', '已绑定行 344×69 · 无勾选框 · 不透明(DEC-030)'],
    ['#app .qp-ico', '渠道图标 34×34 · object-fit contain · flex 0 0 34'],
    ['#app .qp-ico.lg', '授权页图标 44×44 · 单排 flex 1 1 0'],
    ['#app .qp-name', '渠道名 15px/700/#1b2330'],
    ['#app .qp-cb', '圆形勾选 20×20 · 未选 1.5px #cfd6e0'],
    ['#app .qp-cb.on', '勾选选中 20×20 · #2f6bff 底 + 白 ✓ 12px'],
    ['#app .qp-badge', '「已绑定」标签 56×22 · padding 3 10 · 圆角 10 · 12px #2fb078 底 #e9f7ef'],
    ['#app .qp-ci2 b', '已绑定渠道名 15px/700'],
    ['#app .qp-ci2 small', '已绑定账号 12px/#2fb078'],
    ['#app .qp-foot', '底部操作区 padding 16 16 22 · 按钮宽 336'],
    ['#app .qp-btn', '主按钮 336×46 · 圆角 6 · 16px/600 · 置灰 #e9edf3/#aab3c0'],
    ['#app .qp-btn.ready', '主按钮可用 336×46 · 底 #2f6bff · 白字'],
    ['#app .qp-btn.ghost', '红框次按钮 336×46 · 1px #e8542f · 白底红字 · 距主按钮 10'],
    ['#app .qp-orgs', '机构区 344×108 · padding 20 8 · gap 4 · flex-wrap nowrap（必须单排）'],
    ['#app .qp-org', '机构单元 flex 1 1 0 · min-width 0 · 纵向居中 gap 8'],
    ['#app .qp-orgname', '机构名 12px/700 · 单行 ellipsis'],
    ['#app .qp-perms', '权限表 344×203 · 圆角 12 · padding 4 16'],
    ['#app .qp-kv', '权限行 高 49 · padding 14 0 · 分隔线 1px #edf0f5'],
    ['#app .qp-kv .k', '字段名 固定宽 72 · 15px/#7a8698'],
    ['#app .qp-kv .v', '字段值 15px/#1b2330'],
    ['#app .qp-agree', '协议行 margin 18 16 0 · gap 8 · 13px/#3b4452 · 行高 1.5'],
    ['#app .qp-link', '协议链接 13px/#2f6bff · 非斜体'],
    ['#app .qp-tip', '页面提示 12px/1.6/#7a8698 · margin 12 16 8'],
    ['#app .qp-group', '账号分组 margin 0 12 10'],
    ['#app .qp-gh', '分组名 13px/700/#7a8698 · margin 12 4 6'],
    ['#app .qp-gcard', '账号卡 344 宽 · 圆角 12 · overflow hidden'],
    ['#app .qp-acc', '账号行 344×50 · padding 15 16 · 分隔线 1px'],
    ['#app .qp-radio', '单选 20×20 · 未选 1.5px #cfd6e0'],
    ['#app .qp-radio.on', '单选选中 20×20 · 蓝圈 + 11×11 蓝点'],
    ['#app .qp-form', '表单卡 344 宽 · 圆角 12 · padding 0 16 · margin 12 12 0'],
    ['#app .qp-form .form-row', '表单行 344×60 · padding 14 0 · 字段名宽 64'],
    ['#app .qp-form .flabel', '字段名 15px/#3b4452'],
    ['#app .code-btn', '验证码按钮 78×31 · 圆角 6 · 12px #2f6bff'],
    ['#app .qp-err', '错误提示 12px/#e8542f · margin 10 16 0'],
    ['#app .qp-ok', '结果圆 64×64 · 成功 #2fb078 / 部分成功 #ff9f2e · 白字 32px'],
    ['#app .qp-ok-t', '结果标题 18px/700 · 居中 · margin 14 0 22'],
    ['#app .qp-ok-sub', '结果副标题 12px/#7a8698 · 居中（仅部分成功）'],
    ['#app .qp-res-row', '明细行 344×65 · padding 15 16 · gap 12'],
    ['#app .qp-state', '状态标签 13px · 成功 #2fb078 / 失败 #e8542f · 右对齐'],
    ['#app .qp-fail-msg', '失败原因 12px/#e8542f'],
    ['#app .cert-mask', '底部弹层遮罩 · rgba(0,0,0,.45) · z-index 58 · 内容贴底'],
    ['#app .cert-sheet', '切卡弹层 · 宽 100% · max-height 76% · 圆角 14 14 0 0'],
    ['#app .cert-sh', '弹层标题栏 高 50 · 16px/600 · 下边框 1px #f2f4f8'],
    ['#app .cert-cancel', '取消 · 绝对定位 left 16 · 15px/#8a93a3'],
    ['#app .cert-item', '卡行 padding 15 20 · 15px · 选中 600 #2f6bff'],
    ['#app .cert-item .qp-cbno', '卡号 13px/#7a8698 · 格式 (5767)'],
    ['#app .qa-sheet', '协议弹层 · 宽 100% · max-height 82% · 圆角 14 14 0 0'],
    ['#app .qa-head', '弹层标题栏 高 52 · 16px/700 · 下边框 1px #edf0f5'],
    ['#app .qa-x', '关闭钮 30×30 圆形 · 底 #f2f4f7 · 20px'],
    ['#app .qa-item', '协议项 min-height 56 · padding 12 0 · 14px/1.5'],
    ['#app .qa-arrow', '项内箭头 20px/#b7c0cc'],
    ['#app .qa-foot', '按钮区 padding 12 16 24 · 上边框 1px'],
    ['#app .qa-confirm', '确认按钮 336×46 · 圆角 8 · #2f6bff 白字 16px/600'],
    ['#app .qp-sms-toast', '短信提示 Toast · 底 rgba(30,36,46,.88) · 14px/1.6 · padding 13 18 · 圆角 8 · 真实行为 3 秒消失']
  ];

  function applySpecs() {
    SPECS.forEach(function (pair) {
      var nodes = appRoot.querySelectorAll(pair[0].replace('#app ', ''));
      Array.prototype.forEach.call(nodes, function (el) {
        if (el.getAttribute('data-spec') !== pair[1]) el.setAttribute('data-spec', pair[1]);
      });
    });
    if (dimOn) scheduleDims();
  }

  /* ── 3.5 规格自检：声明值 vs 实测值 ───────────────────────────────────
     规格表（按 G）里的数字是手写的，样式一改它就会开始撒谎。这里把表里
     声明的每一项立成探针，打开页面就对着真实 DOM 量一遍：
       · 元素不存在（当前页/弹层没这个控件）→ 记为「未覆盖」，不算不符
       · 存在但与声明不符 → 记为「不符」，在工具条标红
     没有声明的项不会被检查；新增控件时请同时补 PROBES 与规格表。      */
  var PROBES = [
    { sel: '.qp-cardbar', label: '卡信息条', box: [344, 49], css: { borderRadius: '12px', padding: '14px' } },
    { sel: '.qp-sech', label: '分组标题', box: [336, 17] },
    { sel: '.qp-row:not(.isb)', label: '渠道行', box: [344, 65], css: { padding: '15px 16px' } },
    { sel: '.qp-row.isb', label: '渠道行（已绑定）', h: 69 },
    { sel: '.qp-ico:not(.lg)', label: '渠道图标', box: [34, 34] },
    { sel: '.qp-ico.lg', label: '授权页图标', box: [44, 44] },
    { sel: '.qp-cb', label: '圆形勾选框', box: [20, 20] },
    { sel: '.qp-badge', label: '已绑定标签', box: [56, 22], css: { borderRadius: '10px', padding: '3px 10px' } },
    { sel: '.qp-btn', label: '主按钮', box: [336, 46], css: { borderRadius: '6px', fontSize: '16px', fontWeight: '600' } },
    { sel: '.qp-orgs', label: '授权页机构区', box: [344, 108], css: { padding: '20px 8px', flexWrap: 'nowrap' } },
    { sel: '.qp-perms', label: '权限表容器', box: [344, 203], css: { padding: '4px 16px' } },
    { sel: '.qp-kv .k', label: '权限字段名', w: 72 },
    { sel: '.qp-acc', label: '账号行', box: [344, 50], css: { padding: '15px 16px' } },
    { sel: '.qp-radio', label: '单选', box: [20, 20] },
    { sel: '.qp-form', label: '短信表单卡', box: [344, 60] },
    { sel: '.qp-form .form-row', label: '表单行', h: 60 },
    { sel: '.code-btn', label: '验证码按钮', box: [78, 31], css: { borderRadius: '6px', fontSize: '12px' } },
    { sel: '.qp-ok', label: '结果圆', box: [64, 64], css: { borderRadius: '50%' } },
    { sel: '.qp-ok-t', label: '结果页标题', css: { fontSize: '18px', fontWeight: '700' } },
    { sel: '.qp-res-row', label: '结果明细行', box: [344, 65] },
    { sel: '.qa-sheet', label: '协议弹层', css: { borderRadius: '14px 14px 0px 0px' } },
    { sel: '.qa-item', label: '协议项', minH: 56, css: { fontSize: '14px', lineHeight: '21px' } },
    { sel: '.qa-confirm', label: '协议确认按钮', box: [336, 46], css: { borderRadius: '8px', fontSize: '16px', fontWeight: '600' } },
    { sel: '.cert-sheet', label: '切卡弹层', css: { borderRadius: '14px 14px 0px 0px' } },
    { sel: '.cert-item', label: '切卡行', h: 50, css: { padding: '15px 20px' } },
    { sel: '.qp-sms-toast', label: '短信提示 Toast', css: { fontSize: '14px', lineHeight: '22.4px' } }
  ];

  var TOL = 1;                                  /* px 容差：取整与亚像素 */

  /* 预览壳若带 scale()，统一折算回 CSS 像素，保证量到的是设计值 */
  function shellScale() {
    var s = document.querySelector('.screen');
    if (!s) return 1;
    var r = s.getBoundingClientRect();
    if (!s.offsetWidth || Math.abs(r.width - s.offsetWidth) <= 1) return 1;
    return r.width / s.offsetWidth;
  }

  function num(v) { var n = parseFloat(v); return isNaN(n) ? null : Math.round(n * 10) / 10; }

  /* 圆角/内边距这类多值属性：逐值取整后比字符串，避免 0 与 0px 打架 */
  function normLen(v) {
    return String(v).trim().split(/\s+/).map(function (x) { return num(x) === null ? x : num(x) + 'px'; }).join(' ');
  }

  function measureProbe(p) {
    var el = appRoot.querySelector(p.sel);
    if (!el) return null;
    var k = shellScale();
    var r = el.getBoundingClientRect();
    /* 藏在 DOM 里但未渲染（弹层关闭、条件区块未出）不算测量成功，
       否则会把 0×0 当成"通过"，自检就成了安慰剂 */
    if (r.width < 1 && r.height < 1) return null;
    var cs = getComputedStyle(el);
    var m = { w: r.width / k, h: r.height / k, css: {} };
    if (p.css) Object.keys(p.css).forEach(function (prop) { m.css[prop] = cs[prop]; });
    return m;
  }

  function checkScene() {
    var items = [], missed = [];
    PROBES.forEach(function (p) {
      var m = measureProbe(p);
      if (!m) { missed.push(p.label); return; }
      function add(what, declared, actual, ok) {
        items.push({ sel: p.sel, label: p.label, what: what, declared: declared, actual: actual, ok: ok });
      }
      if (p.box) {
        add('宽', p.box[0] + 'px', Math.round(m.w) + 'px', Math.abs(m.w - p.box[0]) <= TOL);
        add('高', p.box[1] + 'px', Math.round(m.h) + 'px', Math.abs(m.h - p.box[1]) <= TOL);
      }
      if (p.w !== undefined) add('宽', p.w + 'px', Math.round(m.w) + 'px', Math.abs(m.w - p.w) <= TOL);
      if (p.h !== undefined) add('高', p.h + 'px', Math.round(m.h) + 'px', Math.abs(m.h - p.h) <= TOL);
      if (p.minH !== undefined) add('最小高', '≥' + p.minH + 'px', Math.round(m.h) + 'px', m.h >= p.minH - TOL);
      if (p.css) Object.keys(p.css).forEach(function (prop) {
        var declared = normLen(p.css[prop]);
        var actual = normLen(m.css[prop]);
        var ok = prop === 'fontWeight'
          ? String(num(declared)) === String(num(actual))
          : declared === actual;
        add(prop, declared, actual, ok);
      });
    });
    return { items: items, missed: missed };
  }

  /* ── 全场景扫描：逐场景进入 → 量 → 汇总；结束回到原场景 ─────────────── */
  var scan = { running: false, abort: false };
  var lastResult = null;

  function bindCheckUI() {
    if (!$('btnCheck')) {
      var btn = document.createElement('button');
      btn.className = 'devbar__btn devbar__btn--check';
      btn.id = 'btnCheck';
      btn.innerHTML = '自检 <kbd>C</kbd>';
      btn.title = '声明值 vs 实测值：当前页即时比对，点击跑全部场景';
      if (devbar && btnFull && btnFull.parentNode) btnFull.parentNode.insertBefore(btn, btnFull);
      else if (devbar) devbar.appendChild(btn);
    }
    var box = $('checkBox');
    if (!box) {
      box = document.createElement('section');
      box.id = 'checkBox';
      box.className = 'selfcheck';
      var bd = document.querySelector('.specsheet__bd');
      if (bd) bd.insertBefore(box, bd.firstChild);
    }
    $('btnCheck').addEventListener('click', function (e) {
      e.preventDefault();
      if (scan.running) { scan.abort = true; return; }
      runAllScenes();
    });
  }

  function renderCheck(r, scope) {
    var pass = r.items.filter(function (i) { return i.ok; }).length;
    var fail = r.items.length - pass;
    var covered = PROBES.length - r.missed.length;
    var full = covered === PROBES.length;
    var btn = $('btnCheck');
    if (btn) {
      /* 绿=全探针覆盖且全一致；黄=一致但只覆盖了部分（当前页够不着其他页控件）；红=有不符 */
      btn.classList.toggle('is-bad', fail > 0);
      btn.classList.toggle('is-ok', fail === 0 && full);
      btn.classList.toggle('is-part', fail === 0 && !full);
      btn.innerHTML = (scan.running ? '扫描中… '
        : fail > 0 ? '自检 ' + fail + ' 不符 '
        : '自检 0 不符 · ' + covered + '/' + PROBES.length + ' ')
        + '<kbd>C</kbd>';
      btn.title = fail > 0
        ? '有 ' + fail + ' 项声明值与实测值不符（按 G 看明细）'
        : full ? '全部 ' + PROBES.length + ' 条探针与声明一致'
        : '当前页一致；另有 ' + r.missed.length + ' 条探针不在本页，按 C 跑全场景';
    }
    var box = $('checkBox');
    if (!box) return;
    var fails = r.items.filter(function (i) { return !i.ok; });
    var html = '<h4 class="selfcheck__hd">自检 · 声明值 vs 实测值</h4>';
    html += '<p class="hint">范围：' + esc(scope) + '；探针 ' + PROBES.length
      + ' 条，本轮覆盖 ' + covered + ' 条；'
      + (fail === 0 ? '<b class="ok">全部一致</b>' : '<b class="bad">' + fail + ' 项不符</b>')
      + '。未覆盖项：' + (r.missed.length ? esc(r.missed.join('、')) : '无') + '。</p>';
    if (fails.length) {
      html += '<table class="selfcheck__tb"><thead><tr><th>组件</th><th>项</th><th>声明</th><th>实测</th><th>出现位置</th></tr></thead><tbody>';
      fails.forEach(function (f) {
        var where = (f.where && f.where.length)
          ? f.where.map(function (w) { return w.where; }).join('<br>')
          : '当前页';
        html += '<tr><td>' + esc(f.label) + '</td><td class="mono">' + esc(f.what) + '</td>'
          + '<td class="v">' + esc(f.declared) + '</td><td class="v bad">' + esc(f.actual) + '</td>'
          + '<td class="where">' + where + '</td></tr>';
      });
      html += '</tbody></table>';
      html += '<p class="hint">处置：以实测为准改样式，或确属有意变更则同步更新规格表与 <span class="mono">PROBES</span>；两者都不做＝交付一份会撒谎的规格。</p>';
    }
    box.innerHTML = html;
  }

  function checkCurrent() {
    if (scan.running) return;
    var r = checkScene();
    r.scope = '当前页 ' + (pageSel.value || '') + (overlaySel.value !== 'none' ? ' + 浮层 ' + overlaySel.value : '');
    lastResult = r;
    renderCheck(r, r.scope);
  }

  function runAllScenes() {
    scan.running = true; scan.abort = false;
    var origScene = pageSel.value, origOverlay = overlaySel.value;
    var agg = {}, order = [];
    var queue = SCENES.map(function (s) { return { kind: 'scene', scene: s }; })
      .concat([
        /* 三个浮层各自依赖的页面不同：协议行只在授权页、切卡需绑卡页、Toast 宿主全页都有 */
        { kind: 'ov', overlay: 'card', sceneId: 'bind-default' },
        { kind: 'ov', overlay: 'agree', sceneId: 'auth-2' },
        { kind: 'ov', overlay: 'toast', sceneId: 'sms' }
      ]);
    var idx = 0;

    function step() {
      if (scan.abort || idx >= queue.length) return finish();
      var job = queue[idx++];
      var wait = 340;
      if (job.kind === 'scene') {
        overlaySel.value = 'none';
        enter(job.scene);
      } else {
        /* 浮层量测借用其宿主页面的完整上下文；openOverlay 由 enter 的定时器统一触发，
           这里不再重复调用，否则协议清单会被点两次（开→关）而量不到 */
        var sc = SCENES.filter(function (s) { return s.id === job.sceneId; })[0] || SCENES[0];
        overlaySel.value = job.overlay;
        enter(sc);
        wait = 460;
      }
      setTimeout(function () {
        var r = checkScene();
        r.items.forEach(function (it) {
          var key = it.sel + '|' + it.what;
          if (!agg[key]) {
            agg[key] = { label: it.label, sel: it.sel, what: it.what, declared: it.declared, hits: 0, fails: 0, seen: {}, badScenes: [] };
            order.push(key);
          }
          var a = agg[key];
          a.hits++;
          a.seen[it.actual] = (a.seen[it.actual] || 0) + 1;
          if (!it.ok) {
            a.fails++;
            if (a.fails <= 3) a.badScenes.push({ where: job.kind === 'scene' ? job.scene.label : '浮层 ' + job.overlay, actual: it.actual });
          }
        });
        step();
      }, wait);
    }

    function finish() {
      scan.running = false;
      /* 回到进入前的位置，避免把开发留在扫描中途的场景 */
      pageSel.value = origScene; overlaySel.value = origOverlay;
      var sc = SCENES.filter(function (s) { return s.id === origScene; })[0];
      if (sc) enter(sc);
      setTimeout(function () { openOverlay(origOverlay); }, 260);

      var items = order.map(function (k) {
        var a = agg[k];
        var most = Object.keys(a.seen).sort(function (x, y) { return a.seen[y] - a.seen[x]; })[0];
        /* 有不符时，actual 取首个不符场景的实测值——那才是要拿去改样式或改声明的数 */
        return {
          sel: a.sel, label: a.label, what: a.what, declared: a.declared,
          actual: a.fails ? a.badScenes[0].actual : most,
          ok: a.fails === 0, where: a.badScenes
        };
      });
      var missed = PROBES.filter(function (p) { return order.every(function (k) { return agg[k].sel !== p.sel; }); })
        .map(function (p) { return p.label; });
      var r = { items: items, missed: missed };
      var scope = SCENES.length + ' 个场景 + 3 个浮层' + (scan.abort ? '（已中断，结果不完整）' : '');
      lastResult = r;
      renderCheck(r, scope);
    }

    step();
  }

  /* ── 4. 高亮与面板 ────────────────────────────────────────────────────── */
  var hlBox = document.createElement('div');
  hlBox.className = 'hl-box hide';
  var hlTag = document.createElement('div');
  hlTag.className = 'hl-tag hide';
  document.body.appendChild(hlBox);
  document.body.appendChild(hlTag);

  function isTool(el) {
    if (!el || el === document.body || el === document.documentElement) return true;
    return !!(el.closest && el.closest('.devbar, .inspector, .specsheet, .hl-box, .hl-tag, .dim-layer'));
  }

  function rgbToHex(v) {
    if (!v) return '';
    if (v === 'transparent' || v === 'none') return v;
    var m = v.match(/rgba?\(([^)]+)\)/);
    if (!m) return v;
    var p = m[1].split(',').map(function (s) { return parseFloat(s); });
    if (p.length === 4 && p[3] === 0) return 'transparent';
    var hex = '#' + p.slice(0, 3).map(function (n) {
      var h = Math.round(n).toString(16);
      return h.length === 1 ? '0' + h : h;
    }).join('');
    if (p.length === 4 && p[3] < 1) return hex + ' · α' + p[3].toFixed(2);
    return hex;
  }

  function clsOf(el) {
    var c = el.className;
    if (typeof c !== 'string') return [];
    return c.split(/\s+/).filter(function (x) { return x && x !== 'hide'; });
  }

  function selectorOf(el) {
    var cls = clsOf(el);
    var name = el.tagName.toLowerCase();
    var suffix = cls.length ? '.' + cls.join('.') : '';
    if (el.id) return name + '#' + el.id + suffix;
    return name + suffix;
  }

  function shortFamily(f) {
    var parts = f.split(',').map(function (s) { return s.trim().replace(/^["']|["']$/g, ''); });
    return parts.slice(0, 3).join(', ') + (parts.length > 3 ? ' …' : '');
  }

  function row(k, v) { return '<div class="inspector__row"><span>' + k + '</span><span>' + v + '</span></div>'; }
  function grp(title, rows) { return '<div class="inspector__grp"><h5>' + title + '</h5>' + rows + '</div>'; }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function buildPanel(el) {
    var cs = getComputedStyle(el);
    var r = el.getBoundingClientRect();
    var spec = el.getAttribute('data-spec') || '';
    var fs = parseFloat(cs.fontSize) || 14;
    var lhRaw = cs.lineHeight;
    var lhTxt = lhRaw === 'normal' ? 'normal' : (parseFloat(lhRaw).toFixed(1) + ' · ' + (parseFloat(lhRaw) / fs).toFixed(2) + '×');
    var bgImg = cs.backgroundImage;
    var bgTxt = bgImg === 'none' ? 'none' : (bgImg.length > 90 ? esc(bgImg.slice(0, 90)) + ' …' : esc(bgImg));

    var html = '';
    html += '<div class="inspector__hd">';
    html += '<div><div class="inspector__name">' + (spec ? esc(spec) : '（该元素未标 data-spec）') + '</div>';
    html += '<div class="inspector__sel">' + esc(selectorOf(el)) + '</div></div>';
    html += '<button class="inspector__lock' + (lockedEl ? ' is-locked' : '') + '" id="insLock">' + (lockedEl ? '已锁定' : '锁定') + '</button>';
    html += '</div><div class="inspector__bd">';

    /* 内容区坐标系：屏内相对位置，方便对稿 */
    var screen = document.querySelector('.screen');
    var sr = screen ? screen.getBoundingClientRect() : null;
    var rel = sr ? 'x ' + Math.round(r.left - sr.left) + ' / y ' + Math.round(r.top - sr.top) : '—';

    html += grp('盒模型',
      row('渲染尺寸', '<em>' + Math.round(r.width) + ' × ' + Math.round(r.height) + '</em>') +
      row('屏内坐标', esc(rel)) +
      row('padding', esc(cs.padding)) +
      row('margin', esc(cs.margin)) +
      row('border', esc(cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + rgbToHex(cs.borderTopColor))) +
      row('display', esc(cs.display + (cs.display.indexOf('flex') >= 0 && cs.gap !== 'normal' ? ' · gap ' + cs.gap : '')))
    );

    html += grp('字体',
      row('family', esc(shortFamily(cs.fontFamily))) +
      row('字号', '<em>' + esc(cs.fontSize) + '</em>') +
      row('字重', '<em>' + esc(cs.fontWeight) + '</em>') +
      row('行高', '<em>' + esc(lhTxt) + '</em>') +
      row('字距', esc(cs.letterSpacing)) +
      row('颜色', '<em>' + esc(rgbToHex(cs.color)) + '</em>')
    );

    html += grp('背景与外观',
      row('背景色', esc(rgbToHex(cs.backgroundColor))) +
      row('背景图', bgTxt) +
      row('圆角', esc(cs.borderRadius)) +
      row('阴影', cs.boxShadow === 'none' ? 'none' : esc(cs.boxShadow)) +
      row('层级', esc(cs.zIndex)) +
      row('点击穿透', esc(cs.pointerEvents))
    );

    html += '<div class="inspector__hint">点击元素可锁定 · 滚动仍跟随 · 按 A 全显尺寸 · Esc 退出</div>';
    html += '</div>';
    return html;
  }

  function updateHL(el) {
    if (!el || !el.getBoundingClientRect) { hlBox.classList.add('hide'); hlTag.classList.add('hide'); return; }
    var r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) { hlBox.classList.add('hide'); hlTag.classList.add('hide'); return; }
    hlBox.style.left = r.left + 'px';
    hlBox.style.top = r.top + 'px';
    hlBox.style.width = r.width + 'px';
    hlBox.style.height = r.height + 'px';
    hlBox.classList.toggle('is-locked', !!lockedEl);
    hlBox.classList.remove('hide');
    hlTag.textContent = Math.round(r.width) + ' × ' + Math.round(r.height);
    hlTag.style.left = r.left + 'px';
    hlTag.style.top = Math.max(2, r.top - 19) + 'px';
    hlTag.classList.toggle('is-locked', !!lockedEl);
    hlTag.classList.remove('hide');
  }

  function showPanel(el) {
    inspector.innerHTML = buildPanel(el);
    inspector.classList.remove('hide');
    updateHL(el);
  }

  function clearPanel() {
    hoverEl = null; lockedEl = null;
    inspector.classList.add('hide');
    updateHL(null);
  }

  /* ── 5. 全显尺寸 ────────────────────────────────────────────────────────
     两类选择器：TAGGED 画框并出尺寸标签；BOX_ONLY 只画框（大容器，标签会挤掉
     内部控件的读数）。标签排在手机壳右侧空白区、按盒子纵向中心对齐，同一高度
     带只保留一个，避免互相压字；细部元素靠「标注模式」悬停读值。            */
  var DIM_TAGGED = [
    '.statusbar', '.nav-title',
    '.qp-cardbar', '.qp-ci', '.qp-switch', '.qp-sech', '.qp-row', '.qp-ico', '.qp-cb', '.qp-badge',
    '.qp-btn', '.qp-orgs', '.qp-kv', '.qp-agree', '.qp-tip', '.qp-acc', '.qp-radio',
    '.qp-form .form-row', '.code-btn', '.qp-err',
    '.qp-ok', '.qp-ok-t', '.qp-res-row', '.qp-state',
    '.cert-sh', '.cert-item',
    '.qa-head', '.qa-item', '.qa-confirm',
    '.qp-sms-toast'
  ];
  var DIM_BOX_ONLY = [
    '.qp-list', '.qp-foot', '.qp-perms', '.qp-group', '.qp-gcard', '.qp-form',
    '.qp-org', '.cert-sheet', '.qa-sheet', '.qa-foot'
  ];

  var dimRaf = 0;
  function scheduleDims() {
    if (dimRaf) return;
    dimRaf = requestAnimationFrame(function () { dimRaf = 0; renderDims(); });
  }

  function collect(selectors, tagged, seen, items) {
    var barH = devbar ? devbar.offsetHeight : 44;
    selectors.forEach(function (sel) {
      var nodes = appRoot.querySelectorAll(sel);
      Array.prototype.forEach.call(nodes, function (el) {
        if (seen.indexOf(el) >= 0) return;
        seen.push(el);
        var r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) return;
        if (r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) return;
        if (r.top < barH) return;                     /* 工具条区域 */
        items.push({ r: r, tagged: tagged, area: r.width * r.height });
      });
    });
  }

  function renderDims() {
    if (!dimOn) { dimLayer.classList.add('hide'); dimLayer.innerHTML = ''; return; }

    var barH = devbar ? devbar.offsetHeight : 44;
    var screen = document.querySelector('.screen');
    var sr = screen ? screen.getBoundingClientRect() : null;
    var seen = [];
    var items = [];

    collect(DIM_TAGGED, true, seen, items);
    collect(DIM_BOX_ONLY, false, seen, items);

    /* 按纵向中心排序：同一高度带内优先给面积大的元素出标签（行优先于行内小控件） */
    items.sort(function (a, b) {
      var ca = a.r.top + a.r.height / 2;
      var cb = b.r.top + b.r.height / 2;
      if (Math.abs(ca - cb) > 6) return ca - cb;
      return b.area - a.area;
    });

    var outside = !!(sr && sr.right + 150 < window.innerWidth);
    var colX = outside ? sr.right + 10 : 0;
    var used = [];
    var html = '';

    if (outside) {
      html += '<div class="dim-cap" style="left:' + colX + 'px;top:' + (barH + 6) + 'px">渲染尺寸（宽 × 高，px）</div>';
    }

    items.forEach(function (it) {
      var r = it.r;
      html += '<div class="dim-box" style="left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px"></div>';
      if (!it.tagged) return;

      var txt = Math.round(r.width) + '×' + Math.round(r.height);
      if (outside) {
        var y = r.top + r.height / 2;
        var clash = used.some(function (u) { return Math.abs(u - y) < 14; });
        if (clash) return;
        used.push(y);
        html += '<div class="dim-tag dim-tag--out" style="left:' + colX + 'px;top:' + y + 'px">' + txt + '</div>';
      } else {
        html += '<div class="dim-tag" style="left:' + (r.left + 1) + 'px;top:' + (r.top > 60 ? r.top : r.top + 14) + 'px">' + txt + '</div>';
      }
    });

    dimLayer.innerHTML = html;
    dimLayer.classList.remove('hide');
  }

  /* ── 6. 事件 ──────────────────────────────────────────────────────────── */
  document.addEventListener('mousemove', function (e) {
    if (!on || lockedEl) return;
    var el = e.target;
    if (isTool(el)) { if (hoverEl) clearPanel(); return; }
    if (el === hoverEl) return;
    hoverEl = el;
    showPanel(el);
  }, true);

  document.addEventListener('click', function (e) {
    if (!on) return;
    var el = e.target;
    if (isTool(el)) return;
    e.preventDefault();
    e.stopPropagation();
    if (lockedEl === el) { lockedEl = null; showPanel(el); }
    else { lockedEl = el; showPanel(el); }
  }, true);

  document.addEventListener('scroll', function () {
    if (on) updateHL(lockedEl || hoverEl);
    if (dimOn) scheduleDims();
  }, true);

  window.addEventListener('resize', function () {
    syncBar();
    if (on) updateHL(lockedEl || hoverEl);
    if (dimOn) scheduleDims();
  });

  inspector.addEventListener('click', function (e) {
    if (e.target && e.target.id === 'insLock') {
      e.stopPropagation();
      if (lockedEl) { var el = lockedEl; lockedEl = null; showPanel(el); }
      else if (hoverEl) { lockedEl = hoverEl; showPanel(hoverEl); }
    }
  });

  function setInspect(v) {
    on = !!v;
    btnInspect.classList.toggle('is-on', on);
    btnInspect.innerHTML = on ? '退出标注 <kbd>I</kbd>' : '标注模式 <kbd>I</kbd>';
    if (!on) { clearPanel(); return; }
    inspector.innerHTML =
      '<div class="inspector__hd"><div>' +
      '<div class="inspector__name">标注模式已开启</div>' +
      '<div class="inspector__sel">把鼠标移到页面内任意元素上</div></div></div>' +
      '<div class="inspector__bd"><div class="inspector__hint" style="border:0;margin:0;padding:0">' +
      '显示该元素的渲染尺寸、屏内坐标、字号 / 字重 / 行高、内外边距、圆角、阴影与层级；点击可锁定。</div></div>';
    inspector.classList.remove('hide');
  }

  function setDim(v) {
    dimOn = !!v;
    btnDim.classList.toggle('is-on', dimOn);
    if (dimOn) scheduleDims();
    else { dimLayer.classList.add('hide'); dimLayer.innerHTML = ''; }
  }

  function toggleSpec(v) {
    var show = v === undefined ? specsheet.classList.contains('hide') : v;
    specsheet.classList.toggle('hide', !show);
  }

  function toggleFull() { document.body.classList.toggle('viewport-full'); }

  btnInspect.addEventListener('click', function () { setInspect(!on); });
  btnDim.addEventListener('click', function () { setDim(!dimOn); });
  btnSpec.addEventListener('click', function () { toggleSpec(); });
  btnFull.addEventListener('click', toggleFull);
  specClose.addEventListener('click', function () { toggleSpec(false); });

  pageSel.addEventListener('change', function () {
    var sc = SCENES.filter(function (s) { return s.id === pageSel.value; })[0];
    if (sc) { setInspect(false); enter(sc); syncBar(); setTimeout(checkCurrent, 300); }
  });

  overlaySel.addEventListener('change', function () {
    openOverlay(overlaySel.value);
    setTimeout(checkCurrent, 120);
  });

  document.addEventListener('keydown', function (e) {
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    var k = e.key.toLowerCase();
    if (k === 'i') setInspect(!on);
    else if (k === 'a') setDim(!dimOn);
    else if (k === 'g') toggleSpec();
    else if (k === 'f') toggleFull();
    else if (k === 'c') { if (scan.running) scan.abort = true; else runAllScenes(); }
    else if (e.key === 'Escape') { setInspect(false); setDim(false); toggleSpec(false); }
  });

  /* ── 7. 初始化 ──────────────────────────────────────────────────────────
     app.js 每次 render 都会重写 #app，故监听子树变化后重新打标注。       */
  function syncBar() {
    if (!devbar) return;
    document.documentElement.style.setProperty('--devbar-h', devbar.offsetHeight + 'px');
  }

  pageSel.innerHTML = SCENES.map(function (s) {
    return '<option value="' + s.id + '">' + s.label + '</option>';
  }).join('');

  syncBar();
  requestAnimationFrame(syncBar);

  var pending = 0;
  var mo = new MutationObserver(function () {
    if (pending) return;
    pending = setTimeout(function () {
      pending = 0;
      applySpecs();
      if (on && (lockedEl || hoverEl)) updateHL(lockedEl || hoverEl);
      if (dimOn) scheduleDims();
    }, 60);
  });
  mo.observe(appRoot, { childList: true, subtree: true });

  enter(SCENES[0]);
  bindCheckUI();
  setTimeout(checkCurrent, 460);

  /* ── 8. 对外接口（供无头浏览器/交付校验脚本读取，不影响手动使用）─────
     window.__DEV__.check()     当前场景即时比对
     window.__DEV__.scan()      全部场景 + 3 浮层比对（返回 Promise）
     window.__DEV__.probes()    探针声明清单                                     */
  window.__DEV__ = {
    probes: function () { return JSON.parse(JSON.stringify(PROBES)); },
    check: function () {
      var r = checkScene();
      return { items: r.items, missed: r.missed, scope: pageSel.value };
    },
    scan: function () {
      return new Promise(function (resolve) {
        var mo2 = new MutationObserver(function () { });
        mo2.disconnect();
        runAllScenes();
        var timer = setInterval(function () {
          if (!scan.running && lastResult) {
            clearInterval(timer);
            resolve({ items: lastResult.items, missed: lastResult.missed });
          }
        }, 120);
      });
    }
  };
})();
