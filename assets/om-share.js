/* 大胖虎星舰 · one-tap share: sheet, WeChat guide, poster, cart list link */
(function () {
  if (window.__omShare) return;
  window.__omShare = true;

  var ua = navigator.userAgent || '';
  var ENV = /MicroMessenger/i.test(ua) ? 'wechat'
    : /xhsdiscover|XiaoHongShu/i.test(ua) ? 'xhs'
    : /aweme|BytedanceWebview|Douyin/i.test(ua) ? 'douyin'
    : /Weibo/i.test(ua) ? 'weibo'
    : /\sQQ\//.test(ua) ? 'qq' : 'web';
  var INAPP = ENV !== 'web';
  var MOBILE = /Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(ua);

  function readJSON(id) {
    var el = document.getElementById(id);
    if (!el) return null;
    try { return JSON.parse(el.textContent); } catch (e) { return null; }
  }
  var CFG = readJSON('om-share-page') || {};
  var L = CFG.labels || {};
  var ROOT = (CFG.root || '/').replace(/\/?$/, '/');
  function t(k, d) { return L[k] || d; }

  /* ---------- helpers ---------- */
  function abs(u) { try { return new URL(u || location.href, location.origin).toString(); } catch (e) { return location.href; } }
  function link(d, medium) {
    var u;
    try { u = new URL(d.url, location.origin); } catch (e) { return d.url; }
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(function (k) { u.searchParams.delete(k); });
    u.searchParams.set('utm_source', 'share');
    u.searchParams.set('utm_medium', medium);
    u.searchParams.set('utm_campaign', d.type || 'page');
    /* 登录客户分享出去的链接都带上自己的推广码（别人带来的 ref 不覆盖） */
    if (CFG.ref && !u.searchParams.get('ref')) u.searchParams.set('ref', CFG.ref);
    /* 清单链接里的 : 和 , 不转义，链接更短，海报上的二维码不会太密 */
    return u.toString().replace(/%3A/gi, ':').replace(/%2C/gi, ',');
  }
  /* 清单链接：有「烟花清单」页时打开它（看价格、一键加购）；没有时退回旧的 ?om_cart= 自动加购 */
  function listLink(spec, kind) {
    if (CFG.list_url) return location.origin + CFG.list_url + (CFG.list_url.indexOf('?') > -1 ? '&' : '?') + 'l=' + spec + '&k=' + kind;
    return location.origin + ROOT + '?om_cart=' + spec;
  }
  function vname(v) { return v && v !== 'Default Title' ? v : ''; }
  function money(cents) {
    var n = Math.round(Number(cents) || 0) / 100;
    var fixed = n % 1 === 0 ? String(n) : n.toFixed(2);
    return '¥' + fixed.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function topLayer() {
    var open = document.querySelectorAll('dialog[open]');
    return open.length ? open[open.length - 1] : document.body;
  }
  var toastTimer;
  function toast(msg) {
    var el = document.querySelector('.oms-toast');
    if (!el) { el = document.createElement('div'); el.className = 'oms-toast'; el.setAttribute('role', 'status'); }
    topLayer().appendChild(el);
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2200);
  }
  function copyText(s) {
    function legacy() {
      var ta = document.createElement('textarea');
      ta.value = s; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
      topLayer().appendChild(ta); ta.select(); ta.setSelectionRange(0, s.length);
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      ta.remove(); return ok;
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(s).then(function () { return true; }, function () { return legacy(); });
    }
    return Promise.resolve(legacy());
  }
  function openDlg(d) {
    if (!d.isConnected) document.body.appendChild(d);
    if (d.open) return;
    if (typeof d.showModal === 'function') { try { d.showModal(); return; } catch (e) {} }
    d.setAttribute('open', '');
  }
  function closeDlg(d) {
    if (!d || !d.open) return;
    if (typeof d.close === 'function') { try { d.close(); return; } catch (e) {} }
    d.removeAttribute('open');
  }
  function mkDlg(cls) {
    var d = document.createElement('dialog');
    d.className = 'oms-dlg ' + cls;
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-x]')) closeDlg(d); });
    return d;
  }
  var ICON = {
    wechat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9.2 4C5.2 4 2 6.7 2 10c0 1.9 1 3.6 2.7 4.7L4 17l2.6-1.3c.8.2 1.7.4 2.6.4h.6a5.6 5.6 0 0 1-.2-1.5c0-3.3 3.1-5.9 7-5.9h.5C16.4 6 13.1 4 9.2 4Zm-2.4 3.4a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8Zm4.8 0a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8ZM16.6 10C13.5 10 11 12 11 14.6s2.5 4.6 5.6 4.6c.6 0 1.2-.1 1.8-.3L20.6 20l-.6-1.9c1.2-.9 2-2.1 2-3.5 0-2.6-2.5-4.6-5.4-4.6Zm-1.9 2.6a.7.7 0 1 1 0 1.4.7.7 0 0 1 0-1.4Zm3.8 0a.7.7 0 1 1 0 1.4.7.7 0 0 1 0-1.4Z"/></svg>',
    poster: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 14l3-3 3 3 2-2 2 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="7.5" r="1.3" fill="currentColor"/><path d="M7 17.5h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="4.5" cy="6" r="1.4" fill="currentColor"/><circle cx="4.5" cy="12" r="1.4" fill="currentColor"/><circle cx="4.5" cy="18" r="1.4" fill="currentColor"/></svg>',
    more: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L8 8m4-4 4 4M6 12v6a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  /* ---------- share data ---------- */
  function fromBtn(btn) {
    var p = CFG.page || {};
    var ds = btn ? btn.dataset : {};
    var imgs = ds.imgs ? ds.imgs.split('|') : (p.imgs || []);
    return {
      type: ds.type || p.type || 'page',
      url: abs(ds.url || p.url),
      title: ds.title || p.title || document.title,
      text: ds.text || p.text || '',
      imgs: imgs.filter(Boolean).slice(0, 3),
      price: ds.price !== undefined && ds.price !== '' ? Number(ds.price) : (p.price != null ? p.price : null),
      priceLabel: ds.priceLabel || p.price_label || '',
      cta: ds.cta || '',
      kicker: ds.kicker || '',
      tagline: ds.tagline || ''
    };
  }
  function fromCart() {
    return fetch(ROOT + 'cart.js', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (c) {
        if (!c || !c.items || !c.items.length) return null;
        var spec = c.items.map(function (i) { return i.variant_id + ':' + i.quantity; }).join(',');
        var names = c.items.slice(0, 3).map(function (i) { return i.product_title; }).join('、');
        return {
          type: 'cart',
          url: listLink(spec, 'cart'),
          title: t('cart_title', '帮我看看这份烟花清单'),
          text: c.item_count + ' 件 · ' + names + (c.items.length > 3 ? ' 等' : ''),
          imgs: [],
          items: c.items.map(function (i) { return { ti: i.product_title, v: vname(i.variant_title), q: i.quantity, img: i.image }; }),
          count: c.item_count,
          price: null
        };
      });
  }
  /* 「我的」订单分享：按钮带 data-spec（规格:数量）和 data-items（商品名、规格、数量、图） */
  function fromOrder(btn) {
    var items = [];
    try { items = JSON.parse(btn.getAttribute('data-items') || '[]') || []; } catch (e) {}
    var spec = btn.getAttribute('data-spec') || '';
    if (!items.length || !spec) return null;
    var n = items.reduce(function (a, i) { return a + (Number(i.q) || 0); }, 0);
    return {
      type: 'order',
      url: listLink(spec, 'order'),
      title: t('order_title', '我选的这些烟花'),
      text: n + ' 件 · ' + items.slice(0, 3).map(function (i) { return i.ti; }).join('、') + (items.length > 3 ? ' 等' : ''),
      imgs: [],
      items: items.map(function (i) { return { ti: i.ti, v: vname(i.v), q: i.q, img: i.img }; }),
      count: n,
      price: null
    };
  }
  /* 复制清单：纯文字，不带价格，附链接 */
  function listText(d) {
    var lines = ['【' + (CFG.shop || '') + ' · ' + d.title + '】'];
    d.items.forEach(function (i, k) { lines.push((k + 1) + '. ' + i.ti + (i.v ? '（' + i.v + '）' : '') + ' ×' + i.q); });
    lines.push(t('list_tail', '共 [n] 件，点开看价格、一键下单：').replace('[n]', d.count));
    lines.push(link(d, 'copy'));
    return lines.join('\n');
  }

  /* ---------- sheet ---------- */
  var sheet, cur;
  function buildSheet() {
    sheet = mkDlg('oms');
    sheet.setAttribute('aria-label', t('share', '分享'));
    sheet.innerHTML = '<div class="oms__panel"><span class="oms__grab" aria-hidden="true"></span>' +
      '<p class="oms__title"></p><p class="oms__sub"></p><div class="oms__acts"></div>' +
      '<div class="oms__qr" hidden><canvas width="200" height="200"></canvas><span></span></div>' +
      '<button type="button" class="oms__cancel" data-x>' + t('cancel', '取消') + '</button></div>';
    sheet.querySelector('.oms__acts').addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (b && cur) act(b.getAttribute('data-act'), cur);
    });
  }
  function actBtn(key, icon, label) {
    return '<button type="button" class="oms__act oms__act--' + key + '" data-act="' + key + '"><span class="oms__ico">' + ICON[icon] + '</span><span>' + label + '</span></button>';
  }
  function openSheet(d) {
    cur = d;
    if (!sheet) buildSheet();
    sheet.querySelector('.oms__title').textContent = d.title;
    sheet.querySelector('.oms__sub').textContent = d.text || '';
    var h = '';
    if (ENV === 'wechat') h += actBtn('wechat', 'wechat', t('wx_friend', '发给朋友 / 朋友圈'));
    if (!INAPP && navigator.share) h += actBtn('system', 'more', t('system', '发给好友'));
    h += actBtn('poster', 'poster', t('poster', '生成海报'));
    if (d.items) h += actBtn('list', 'list', t('copy_list', '复制清单'));
    h += actBtn('copy', 'copy', INAPP && ENV !== 'wechat' ? t('copy_key', '复制口令') : t('copy', '复制链接'));
    sheet.querySelector('.oms__acts').innerHTML = h;
    var qr = sheet.querySelector('.oms__qr');
    qr.hidden = MOBILE;
    if (!MOBILE) {
      qr.querySelector('span').textContent = t('scan_phone', '手机扫码打开');
      loadQR().then(function () { drawQR(qr.querySelector('canvas'), link(d, 'qr'), 200, 10); }).catch(function () { qr.hidden = true; });
    }
    openDlg(sheet);
  }
  function act(key, d) {
    if (key === 'wechat') return wxGuide(d);
    if (key === 'system') {
      closeDlg(sheet);
      return navigator.share({ title: d.title, text: d.text, url: link(d, 'system') }).catch(function () {});
    }
    if (key === 'copy') {
      var u = link(d, INAPP ? ENV : 'copy');
      var s = (INAPP && ENV !== 'wechat') ? '【' + d.title + '】' + (d.text ? d.text + ' ' : '') + t('open_tip', '复制链接到浏览器打开 ') + u : u;
      return copyText(s).then(function (ok) { closeDlg(sheet); toast(ok ? t('copied', '已复制，去粘贴给好友吧') : u); });
    }
    if (key === 'poster') { closeDlg(sheet); return poster(d); }
    if (key === 'list') {
      var txt = listText(d);
      return copyText(txt).then(function (ok) { closeDlg(sheet); toast(ok ? t('list_copied', '清单已复制，去粘贴给好友吧') : txt); });
    }
  }

  /* ---------- WeChat guide ---------- */
  var wx;
  function wxGuide(d) {
    closeDlg(sheet);
    var target = link(d, 'wechat');
    var samePage = false;
    try { samePage = new URL(target).pathname === location.pathname && !d.items; } catch (e) {}
    if (samePage) {
      try { history.replaceState(history.state, '', target); } catch (e) {}
    } else {
      /* sharing something other than this page: WeChat's menu shares the page, so hand over the link instead */
      copyText(target).then(function () { toast(t('copied', '已复制，去粘贴给好友吧')); });
      return poster(d);
    }
    if (!wx) {
      wx = mkDlg('oms-wx');
      wx.innerHTML = '<div class="oms-wx__arrow" aria-hidden="true"><svg viewBox="0 0 120 120"><path d="M20 110 C 40 60, 70 40, 104 18" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 12"/><path d="M84 14 L106 16 L100 38" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>' +
        '<div class="oms-wx__card" data-x><p class="oms-wx__tip"></p><button type="button" class="oms-wx__alt" data-act="poster">' + t('wx_poster', '或者生成海报发朋友圈') + '</button><button type="button" class="oms-wx__ok" data-x>' + t('got_it', '知道了') + '</button></div>';
      wx.addEventListener('click', function (e) {
        if (e.target.closest('[data-act="poster"]')) { e.stopPropagation(); closeDlg(wx); poster(cur); }
      });
    }
    wx.querySelector('.oms-wx__tip').textContent = t('wx_tip', '点右上角「···」，选择「发送给朋友」或「分享到朋友圈」');
    openDlg(wx);
  }

  /* ---------- QR ---------- */
  var qrP;
  function loadQR() {
    if (window.qrcode) return Promise.resolve();
    if (!qrP) qrP = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = CFG.qr; s.async = true; s.onload = res; s.onerror = function () { qrP = null; rej(); };
      document.head.appendChild(s);
    });
    return qrP;
  }
  function drawQR(cv, text, size, pad, ctx, x, y) {
    var q = window.qrcode(0, 'M'); q.addData(text); q.make();
    var n = q.getModuleCount();
    var c = ctx || cv.getContext('2d');
    x = x || 0; y = y || 0;
    var cell = (size - pad * 2) / n;
    c.fillStyle = '#fff'; c.fillRect(x, y, size, size);
    c.fillStyle = '#111';
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) {
      if (q.isDark(r, k)) c.fillRect(Math.floor(x + pad + k * cell), Math.floor(y + pad + r * cell), Math.ceil(cell), Math.ceil(cell));
    }
  }

  /* ---------- poster ---------- */
  var pv;
  function loadImg(src) {
    return new Promise(function (res) {
      if (!src) return res(null);
      var im = new Image(); var done = false;
      im.crossOrigin = 'anonymous'; im.decoding = 'async';
      im.onload = function () { if (!done) { done = true; res(im); } };
      im.onerror = function () { if (!done) { done = true; res(null); } };
      setTimeout(function () { if (!done) { done = true; res(null); } }, 7000);
      im.src = src.indexOf('//') === 0 ? location.protocol + src : src;
    });
  }
  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function cover(c, im, x, y, w, h) {
    if (!im) {
      var g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#5b1a26'); g.addColorStop(1, '#2a0b12');
      c.fillStyle = g; c.fillRect(x, y, w, h); return;
    }
    var s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s;
    c.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h);
  }
  function wrap(c, text, x, y, maxW, lh, maxLines) {
    var lines = [], line = '';
    for (var i = 0; i < text.length; i++) {
      var tst = line + text[i];
      if (c.measureText(tst).width > maxW && line) { lines.push(line); line = text[i]; } else line = tst;
    }
    if (line) lines.push(line);
    if (lines.length > maxLines) { lines = lines.slice(0, maxLines); var l = lines[maxLines - 1]; while (l && c.measureText(l + '…').width > maxW) l = l.slice(0, -1); lines[maxLines - 1] = l + '…'; }
    lines.forEach(function (l, i) { c.fillText(l, x, y + i * lh); });
    return lines.length;
  }
  var FONT = '"PingFang SC","Hiragino Sans GB","Noto Sans CJK SC","Noto Sans SC","Source Han Sans SC","Microsoft YaHei",sans-serif';
  var EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\uFE0F\u200D]/gu;
  function plain(s) { try { return String(s || '').replace(EMOJI, ' ').replace(/\s+/g, ' ').trim(); } catch (e) { return String(s || ''); } }
  function render(d, ims) {
    d = { title: plain(d.title), text: plain(d.text), price: d.price, priceLabel: d.priceLabel, type: d.type, url: d.url, cta: plain(d.cta), kicker: plain(d.kicker), tagline: plain(d.tagline) };
    var W = 1080, H = 1440, P = 72;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    var bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#3d101b'); bg.addColorStop(.55, '#22080f'); bg.addColorStop(1, '#120509');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    var glow = c.createRadialGradient(W * .8, 120, 10, W * .8, 120, 520); glow.addColorStop(0, 'rgba(255,196,110,.22)'); glow.addColorStop(1, 'rgba(255,196,110,0)');
    c.fillStyle = glow; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(240,200,120,.35)'; c.lineWidth = 2; rr(c, 24, 24, W - 48, H - 48, 36); c.stroke();
    c.textBaseline = 'alphabetic';
    c.fillStyle = '#f2cf86'; c.font = '700 34px ' + FONT; c.fillText(CFG.shop || '', P, 92);
    var kk = d.kicker || CFG.kicker;
    if (kk) { c.fillStyle = 'rgba(255,240,215,.6)'; c.font = '400 26px ' + FONT; c.textAlign = 'right'; c.fillText(kk, W - P, 92); c.textAlign = 'left'; }
    var bx = P, by = 128, bw = W - P * 2, bh = 760, gap = 12;
    c.save(); rr(c, bx, by, bw, bh, 28); c.clip();
    var list = ims.filter(Boolean);
    if (list.length <= 1) cover(c, list[0], bx, by, bw, bh);
    else if (list.length === 2) { var hw = (bw - gap) / 2; cover(c, list[0], bx, by, hw, bh); cover(c, list[1], bx + hw + gap, by, hw, bh); }
    else { var lw = Math.round(bw * .62), rw = bw - lw - gap, rh = (bh - gap) / 2; cover(c, list[0], bx, by, lw, bh); cover(c, list[1], bx + lw + gap, by, rw, rh); cover(c, list[2], bx + lw + gap, by + rh + gap, rw, rh); }
    var sh = c.createLinearGradient(0, by + bh - 200, 0, by + bh); sh.addColorStop(0, 'rgba(18,5,9,0)'); sh.addColorStop(1, 'rgba(18,5,9,.55)');
    c.fillStyle = sh; c.fillRect(bx, by + bh - 200, bw, 200);
    c.restore();
    c.fillStyle = '#fff'; c.font = '700 58px ' + FONT;
    var n = wrap(c, d.title, P, 978, bw, 74, 2);
    var ty = 978 + n * 74 - 6;
    if (d.text) { c.fillStyle = 'rgba(255,240,225,.72)'; c.font = '400 32px ' + FONT; wrap(c, d.text, P, ty + 20, bw, 46, 2); }
    var qs = 200, qx = W - P - qs, qy = 1150;
    /* 分享出去的海报不带价格：原来价格的位置放号召语，扫码进店看价格 */
    c.fillStyle = '#f5d58a'; c.font = '800 60px ' + FONT; wrap(c, d.cta || t('cta_price', '扫码查看价格'), P, 1290, qx - P - 30, 70, 1);
    c.fillStyle = 'rgba(255,240,215,.55)'; c.font = '400 26px ' + FONT; c.fillText(d.tagline || CFG.tagline || '', P, 1360);
    c.save(); rr(c, qx - 8, qy - 8, qs + 16, qs + 16, 18); c.fillStyle = '#fff'; c.fill(); c.restore();
    drawQR(null, link(d, 'poster'), qs, 10, c, qx, qy);
    c.fillStyle = 'rgba(255,240,215,.7)'; c.font = '400 22px ' + FONT; c.textAlign = 'center';
    c.fillText(t('scan', '长按识别 · 扫码查看'), qx + qs / 2, qy + qs + 44); c.textAlign = 'left';
    return cv;
  }
  function frame(c, W, H) {
    var bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#3d101b'); bg.addColorStop(.55, '#22080f'); bg.addColorStop(1, '#120509');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    var glow = c.createRadialGradient(W * .8, 120, 10, W * .8, 120, 520); glow.addColorStop(0, 'rgba(255,196,110,.22)'); glow.addColorStop(1, 'rgba(255,196,110,0)');
    c.fillStyle = glow; c.fillRect(0, 0, W, H);
    c.textBaseline = 'alphabetic';
  }
  function qrBlock(c, d, qx, qy, qs) {
    c.save(); rr(c, qx - 8, qy - 8, qs + 16, qs + 16, 18); c.fillStyle = '#fff'; c.fill(); c.restore();
    drawQR(null, link(d, 'poster'), qs, 10, c, qx, qy);
    c.fillStyle = 'rgba(255,240,215,.7)'; c.font = '400 22px ' + FONT; c.textAlign = 'center';
    c.fillText(t('scan', '长按识别 · 扫码查看'), qx + qs / 2, qy + qs + 44); c.textAlign = 'left';
  }
  function contain(c, im, x, y, w, h) {
    if (!im) return;
    var s = Math.min(w / im.width, h / im.height), dw = im.width * s, dh = im.height * s;
    c.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }
  /* 画一朵烟花：中心向外的放射线 + 末端亮点，颜色从金到粉/蓝 */
  function burst(c, x, y, r, hue, rays) {
    c.save(); c.globalCompositeOperation = 'lighter';
    var g = c.createRadialGradient(x, y, 0, x, y, r * 1.1);
    g.addColorStop(0, 'hsla(' + hue + ',100%,75%,.35)'); g.addColorStop(1, 'hsla(' + hue + ',100%,60%,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.1, 0, Math.PI * 2); c.fill();
    for (var i = 0; i < rays; i++) {
      var a = (i / rays) * Math.PI * 2 + (i % 2) * .04, len = r * (.72 + ((i * 37) % 23) / 80);
      var ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
      var lg = c.createLinearGradient(x, y, ex, ey);
      lg.addColorStop(0, 'hsla(' + hue + ',100%,85%,0)'); lg.addColorStop(.55, 'hsla(' + hue + ',100%,70%,.55)'); lg.addColorStop(1, 'hsla(' + (hue + 20) + ',100%,88%,.95)');
      c.strokeStyle = lg; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x + Math.cos(a) * r * .18, y + Math.sin(a) * r * .18); c.lineTo(ex, ey); c.stroke();
      c.fillStyle = 'hsla(' + (hue + 30) + ',100%,92%,.95)'; c.beginPath(); c.arc(ex, ey, 3.2, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  /* 单品：纯吸睛海报。夜空烟花 + 大幅商品图；只有商品名和号召语，不带价格和描述 */
  function renderHero(d, ims) {
    var title = plain(d.title), W = 1080, H = 1440, P = 72;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    var sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0b0614'); sky.addColorStop(.5, '#1d0710'); sky.addColorStop(1, '#120509');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    for (var k = 0; k < 90; k++) { c.fillStyle = 'rgba(255,240,220,' + (.15 + (k % 5) * .1) + ')'; c.fillRect((k * 131) % W, (k * 71) % 760, k % 3 ? 2 : 3, k % 3 ? 2 : 3); }
    burst(c, 250, 300, 190, 42, 44); burst(c, 830, 230, 160, 330, 40); burst(c, 560, 140, 110, 200, 32); burst(c, 900, 560, 120, 18, 34); burst(c, 150, 640, 100, 280, 30);
    var im = ims.filter(Boolean)[0];
    var bx = 110, by = 330, bw = W - 220, bh = 620;
    var halo = c.createRadialGradient(W / 2, by + bh * .6, 40, W / 2, by + bh * .6, 560); halo.addColorStop(0, 'rgba(255,190,110,.35)'); halo.addColorStop(1, 'rgba(255,190,110,0)');
    c.fillStyle = halo; c.fillRect(0, by - 100, W, bh + 300);
    if (im) {
      /* 卡片贴合商品图比例，不留大片白边 */
      var pad = 34, sc = Math.min((bw - pad * 2) / im.width, (bh - pad * 2) / im.height);
      var cw = im.width * sc + pad * 2, ch = im.height * sc + pad * 2, cx = (W - cw) / 2, cy = by + (bh - ch) / 2;
      c.save(); rr(c, cx, cy, cw, ch, 32); c.fillStyle = 'rgba(255,250,244,.97)'; c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 50; c.shadowOffsetY = 18; c.fill(); c.restore();
      c.save(); rr(c, cx, cy, cw, ch, 32); c.clip(); c.drawImage(im, cx + pad, cy + pad, cw - pad * 2, ch - pad * 2); c.restore();
      c.strokeStyle = 'rgba(240,200,120,.75)'; c.lineWidth = 3; rr(c, cx, cy, cw, ch, 32); c.stroke();
    }
    c.strokeStyle = 'rgba(240,200,120,.35)'; c.lineWidth = 2; rr(c, 24, 24, W - 48, H - 48, 36); c.stroke();
    c.textBaseline = 'alphabetic';
    c.fillStyle = '#f2cf86'; c.font = '700 34px ' + FONT; c.fillText(CFG.shop || '', P, 92);
    c.fillStyle = 'rgba(255,240,215,.75)'; c.font = '400 26px ' + FONT; c.textAlign = 'right'; c.fillText(t('hero_tag', '实拍燃放 · 扫码看视频'), W - P, 92); c.textAlign = 'left';
    var qs = 200, qx = W - P - qs, qy = 1150;
    c.fillStyle = '#fff'; c.font = '800 66px ' + FONT;
    var n = wrap(c, title, P, 1070, qx - P - 30, 80, 2);
    c.fillStyle = '#f5d58a'; c.font = '700 36px ' + FONT;
    wrap(c, t('cta_product', '扫码看实拍燃放 · 查看价格'), P, 1070 + n * 80 + 34, qx - P - 30, 48, 2);
    c.fillStyle = 'rgba(255,240,215,.55)'; c.font = '400 26px ' + FONT; c.fillText(CFG.tagline || '', P, 1360);
    qrBlock(c, d, qx, qy, qs);
    return cv;
  }
  /* 清单（购物车 / 订单）：每件一行缩略图 + 名称 + 规格 + 数量，不带价格；最多 10 行 */
  function renderList(d, ims) {
    var W = 1080, P = 72, RH = 132, MAX = 10;
    var items = d.items.slice(0, MAX), more = d.items.length - items.length;
    var HEAD = 300, FOOT = 400, H = HEAD + items.length * RH + (more > 0 ? 70 : 0) + FOOT;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    frame(c, W, H);
    c.strokeStyle = 'rgba(240,200,120,.35)'; c.lineWidth = 2; rr(c, 24, 24, W - 48, H - 48, 36); c.stroke();
    c.fillStyle = '#f2cf86'; c.font = '700 34px ' + FONT; c.fillText(CFG.shop || '', P, 92);
    if (CFG.kicker) { c.fillStyle = 'rgba(255,240,215,.6)'; c.font = '400 26px ' + FONT; c.textAlign = 'right'; c.fillText(CFG.kicker, W - P, 92); c.textAlign = 'left'; }
    c.fillStyle = '#fff'; c.font = '800 60px ' + FONT; wrap(c, plain(d.title), P, 196, W - P * 2, 72, 1);
    c.fillStyle = 'rgba(255,240,225,.7)'; c.font = '400 30px ' + FONT;
    c.fillText(t('list_count', '共 [n] 件').replace('[n]', d.count) + (d.items.length > 1 ? ' · ' + d.items.length + ' ' + t('list_kinds', '款') : ''), P, 252);
    var y = HEAD, ts = 104;
    items.forEach(function (it, k) {
      c.fillStyle = k % 2 ? 'rgba(255,255,255,.03)' : 'rgba(255,255,255,.06)'; rr(c, P - 16, y, W - P * 2 + 32, RH - 12, 22); c.fill();
      var tx = P, ty = y + (RH - 12 - ts) / 2;
      c.save(); rr(c, tx, ty, ts, ts, 16); c.fillStyle = '#f4efe8'; c.fill(); c.clip(); contain(c, ims[k], tx + 6, ty + 6, ts - 12, ts - 12); c.restore();
      var nx = tx + ts + 28, nw = W - P - nx - 130;
      c.fillStyle = '#fff'; c.font = '600 36px ' + FONT; wrap(c, plain(it.ti), nx, y + (it.v ? 54 : 74), nw, 44, 1);
      if (it.v) { c.fillStyle = 'rgba(255,240,225,.6)'; c.font = '400 26px ' + FONT; wrap(c, plain(it.v), nx, y + 94, nw, 32, 1); }
      c.fillStyle = '#f5d58a'; c.font = '800 44px ' + FONT; c.textAlign = 'right'; c.fillText('×' + it.q, W - P, y + 76); c.textAlign = 'left';
      y += RH;
    });
    if (more > 0) { c.fillStyle = 'rgba(255,240,225,.7)'; c.font = '400 30px ' + FONT; c.textAlign = 'center'; c.fillText(t('list_more', '…还有 [n] 款，扫码查看完整清单').replace('[n]', more), W / 2, y + 44); c.textAlign = 'left'; y += 70; }
    var qs = 220, qx = W - P - qs, qy = y + 60;
    c.fillStyle = '#f5d58a'; c.font = '800 54px ' + FONT; wrap(c, t('cta_list', '扫码查看价格 · 一键下单'), P, qy + 80, qx - P - 30, 66, 2);
    c.fillStyle = 'rgba(255,240,215,.55)'; c.font = '400 26px ' + FONT; c.fillText(CFG.tagline || '', P, qy + 210);
    qrBlock(c, d, qx, qy, qs);
    return cv;
  }
  function draw(d, ims) { return d.items ? renderList(d, ims) : d.type === 'product' ? renderHero(d, ims) : render(d, ims); }
  function poster(d) {
    if (!pv) {
      pv = mkDlg('omp');
      pv.innerHTML = '<div class="omp__box"><div class="omp__stage"><span class="omp__spin" aria-hidden="true"></span><p class="omp__making"></p></div>' +
        '<p class="omp__tip"></p><div class="omp__acts"></div><button type="button" class="omp__close" data-x aria-label="' + t('close', '关闭') + '">×</button></div>';
    }
    var stage = pv.querySelector('.omp__stage');
    stage.innerHTML = '<span class="omp__spin" aria-hidden="true"></span><p class="omp__making">' + t('making', '海报生成中…') + '</p>';
    pv.querySelector('.omp__tip').textContent = '';
    pv.querySelector('.omp__acts').innerHTML = '';
    openDlg(pv);
    var srcs = d.items ? d.items.slice(0, 10).map(function (i) { return i.img ? i.img + (i.img.indexOf('?') > -1 ? '&' : '?') + 'width=240' : ''; }) : d.imgs;
    return Promise.all([loadQR()].concat(srcs.map(loadImg))).then(function (res) {
      var ims = res.slice(1), cv = draw(d, ims), url;
      try { url = cv.toDataURL('image/jpeg', .9); }
      catch (e) { cv = draw(d, []); url = cv.toDataURL('image/jpeg', .9); }
      var img = new Image(); img.src = url; img.alt = d.title; img.className = 'omp__img';
      stage.innerHTML = ''; stage.appendChild(img);
      var tip = pv.querySelector('.omp__tip'), acts = pv.querySelector('.omp__acts');
      if (INAPP || /iPhone|iPad|iPod/i.test(ua)) tip.textContent = t('save_tip', '长按图片保存，发朋友圈或小红书');
      if (!INAPP) {
        var a = document.createElement('a'); a.className = 'omp__btn'; a.href = url; a.download = (d.title || 'poster').slice(0, 24) + '.jpg'; a.textContent = t('save', '保存图片');
        acts.appendChild(a);
        if (navigator.canShare && window.File) {
          cv.toBlob(function (b) {
            if (!b) return;
            var f = new File([b], 'poster.jpg', { type: 'image/jpeg' });
            if (!navigator.canShare({ files: [f] })) return;
            var s = document.createElement('button'); s.type = 'button'; s.className = 'omp__btn omp__btn--alt'; s.textContent = t('share_img', '分享图片');
            s.onclick = function () { navigator.share({ files: [f], title: d.title }).catch(function () {}); };
            acts.appendChild(s);
          }, 'image/jpeg', .9);
        }
      }
    }).catch(function () {
      stage.innerHTML = '<p class="omp__making">' + t('poster_fail', '海报生成失败，请稍后再试') + '</p>';
    });
  }

  /* ---------- entry points ---------- */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-om-share]');
    if (!btn) return;
    e.preventDefault(); e.stopPropagation();
    if (btn.getAttribute('data-om-share') === 'cart') {
      btn.setAttribute('aria-busy', 'true');
      fromCart().then(function (d) {
        btn.removeAttribute('aria-busy');
        if (d) openSheet(d); else toast(t('cart_empty', '购物车还是空的'));
      }, function () { btn.removeAttribute('aria-busy'); toast(t('net', '网络不太好，请重试')); });
    } else if (btn.getAttribute('data-om-share') === 'order') {
      var od = fromOrder(btn);
      if (od) openSheet(od);
    } else openSheet(fromBtn(btn));
  }, true);

  /* someone opened a shared cart list: add the same items, then show the cart */
  function takeCart() {
    var sp = new URLSearchParams(location.search), spec = sp.get('om_cart');
    if (!spec) return;
    sp.delete('om_cart');
    var clean = location.pathname + (sp.toString() ? '?' + sp : '') + location.hash;
    try { history.replaceState(history.state, '', clean); } catch (e) {}
    var items = spec.split(',').map(function (p) {
      var m = /^(\d{5,20}):(\d{1,3})$/.exec(p.trim());
      return m ? { id: Number(m[1]), quantity: Math.min(99, Math.max(1, Number(m[2]))) } : null;
    }).filter(Boolean).slice(0, 30);
    if (!items.length) return;
    function post(list) {
      return fetch(ROOT + 'cart/add.js', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ items: list }) })
        .then(function (r) { return r.ok; });
    }
    post(items).then(function (ok) {
      if (ok) return items.reduce(function (s, i) { return s + i.quantity; }, 0);
      return items.reduce(function (p, it) {
        return p.then(function (n) { return post([it]).then(function (k) { return n + (k ? it.quantity : 0); }, function () { return n; }); });
      }, Promise.resolve(0));
    }).then(function (n) {
      if (!n) { toast(t('cart_gone', '清单里的商品暂时缺货了')); return; }
      try { sessionStorage.setItem('om_share_added', String(n)); } catch (e) {}
      location.href = ROOT + 'cart';
    }, function () { toast(t('net', '网络不太好，请重试')); });
  }
  function boot() {
    takeCart();
    var n; try { n = sessionStorage.getItem('om_share_added'); sessionStorage.removeItem('om_share_added'); } catch (e) {}
    if (n) toast(t('cart_added', '已按好友的清单加好 [n] 件').replace('[n]', n));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
