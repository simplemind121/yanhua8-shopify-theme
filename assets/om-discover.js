/* 发现 · scene bundles: one-tap add of a whole set, steppers on the article page */
(function () {
  function init(root) {
    if (root.dataset.odReady) return;
    root.dataset.odReady = '1';
    var d = root.dataset;
    var base = (d.root || '/').replace(/\/$/, '');
    var fmt = (d.moneyFormat || '¥{{amount}}').replace(/<[^>]*>/g, '');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function money(cents) {
      var v = cents / 100;
      return fmt.replace(/\{\{\s*(\w+)\s*\}\}/, function (m, k) {
        if (k.indexOf('no_decimals') > -1) return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        if (k.indexOf('comma_separator') > -1) return v.toFixed(2).replace('.', ',');
        return v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      });
    }
    function post(path, body) {
      return fetch(base + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body)
      }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j; return j; }); });
    }
    function paintCount() {
      return fetch(base + '/cart.js', { headers: { Accept: 'application/json' } }).then(function (r) { return r.json(); }).then(function (c) {
        document.querySelectorAll('[data-om-count]').forEach(function (el) {
          el.textContent = c.item_count;
          if (el.hasAttribute('data-om-hide-zero')) el.hidden = c.item_count === 0;
          if (!reduce && el.animate) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,1.6,.5,1)' });
        });
      }).catch(function () {});
    }
    /* add many lines; if the batch is refused (one item short of stock), add one by one */
    function addAll(items) {
      items = items.filter(function (it) { return it.quantity > 0; }).map(function (it) { return { id: it.id, quantity: it.quantity }; });
      if (!items.length) return Promise.resolve(0);
      return post('/cart/add.js', { items: items }).then(function () { return items.length; }).catch(function () {
        var ok = 0;
        return items.reduce(function (p, it) {
          return p.then(function () { return post('/cart/add.js', { items: [it] }).then(function () { ok++; }).catch(function () {}); });
        }, Promise.resolve()).then(function () { if (!ok) throw new Error('none'); return ok; });
      });
    }
    var toastEl = root.querySelector('[data-od-toast]');
    var tt;
    function toast(msg, withLink) {
      if (!toastEl) return;
      toastEl.innerHTML = '';
      var sp = document.createElement('span'); sp.textContent = msg; toastEl.appendChild(sp);
      if (withLink) {
        var a = document.createElement('a'); a.href = d.cart || '/cart'; a.textContent = (d.labelGo || '去结算') + ' ›'; toastEl.appendChild(a);
      }
      toastEl.classList.add('is-on');
      clearTimeout(tt);
      tt = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3200);
    }
    function burst(el) {
      if (reduce || !el.animate) return;
      var r = el.getBoundingClientRect();
      for (var i = 0; i < 12; i++) {
        var s = document.createElement('span');
        s.className = 'od-spark';
        s.style.left = (r.left + r.width / 2) + 'px';
        s.style.top = (r.top + r.height / 2) + 'px';
        document.body.appendChild(s);
        var ang = Math.PI * 2 * i / 12 + Math.random() * .3, dist = 30 + Math.random() * 26;
        s.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
          { transform: 'translate(calc(-50% + ' + Math.cos(ang) * dist + 'px), calc(-50% + ' + Math.sin(ang) * dist + 'px)) scale(.2)', opacity: 0 }],
          { duration: 520 + Math.random() * 200, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = (function (n) { return function () { n.remove(); }; })(s);
      }
    }
    function run(btn, items, pieces) {
      if (btn.classList.contains('is-busy')) return;
      if (btn.classList.contains('is-done')) { location.href = d.cart || '/cart'; return; }
      btn.classList.add('is-busy');
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
      addAll(items).then(function (ok) {
        btn.classList.remove('is-busy');
        btn.classList.add('is-done');
        burst(btn);
        var tx = btn.querySelector('span');
        if (tx) { tx.dataset.orig = tx.dataset.orig || tx.textContent; tx.textContent = (btn.querySelector('.od-quick__ic') ? '' : '✓ ') + (d.labelGo || '去结算'); }
        toast((d.labelAdded || '已加入购物车') + (pieces ? ' · ' + pieces + ' 件' : ''), true);
        paintCount();
        setTimeout(function () {
          btn.classList.remove('is-done');
          if (tx && tx.dataset.orig) tx.textContent = tx.dataset.orig;
        }, 6000);
      }).catch(function () {
        btn.classList.remove('is-busy');
        toast(d.labelError || '加入失败，请稍后再试');
      });
    }

    /* blog page: one-tap whole set */
    root.querySelectorAll('[data-od-quick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var items = [];
        try { items = JSON.parse(btn.getAttribute('data-od-quick')); } catch (e) {}
        var n = 0; items.forEach(function (it) { n += it.quantity; });
        run(btn, items, n);
      });
    });

    /* article page: adjustable set + sticky bar */
    root.querySelectorAll('[data-od-bundle]').forEach(function (box) {
      var rows = Array.prototype.slice.call(box.querySelectorAll('[data-od-row]'));
      var nEl = box.querySelector('[data-od-n]');
      var tEl = box.querySelector('[data-od-total]');
      var addBtn = box.querySelector('[data-od-add]');
      var shown = null;
      function sum() {
        var n = 0, t = 0;
        rows.forEach(function (r) { var q = +r.dataset.q || 0; n += q; t += q * (+r.dataset.price || 0); });
        return { n: n, t: t };
      }
      function paint() {
        var s = sum();
        nEl.textContent = '共 ' + s.n + ' 件';
        var from = shown == null ? s.t : shown;
        shown = s.t;
        if (reduce || from === s.t || !window.requestAnimationFrame) tEl.textContent = money(s.t);
        else {
          var t0 = 0, to = s.t;
          (function step(ts) {
            if (!t0) t0 = ts;
            var p = Math.min(1, (ts - t0) / 300), e = 1 - Math.pow(1 - p, 3);
            if (shown !== to) return;
            tEl.textContent = money(Math.round(from + (to - from) * e));
            if (p < 1) requestAnimationFrame(step);
          })(performance.now());
        }
        addBtn.disabled = s.n === 0;
      }
      rows.forEach(function (r) {
        var qEl = r.querySelector('[data-od-q]');
        r.addEventListener('click', function (e) {
          var b = e.target.closest('[data-od-step]');
          if (!b) return;
          var q = Math.max(0, Math.min(99, (+r.dataset.q || 0) + (+b.getAttribute('data-od-step'))));
          if (q === +r.dataset.q) return;
          r.dataset.q = q;
          qEl.textContent = q;
          r.classList.toggle('is-off', q === 0);
          if (!reduce && qEl.animate) qEl.animate([{ transform: 'translateY(' + (b.getAttribute('data-od-step') > 0 ? '40%' : '-40%') + ')', opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' });
          paint();
        });
      });
      addBtn.addEventListener('click', function () {
        var items = rows.map(function (r) { return { id: +r.dataset.vid, quantity: +r.dataset.q || 0 }; });
        run(addBtn, items, sum().n);
      });
      paint();
    });
  }
  function initSort(root) {
    var bar = root.querySelector('[data-od-sortbar]');
    if (!bar) return;
    var vs = root.querySelector('[data-od-view="scene"]'), vp = root.querySelector('[data-od-view="price"]');
    var list = root.querySelector('[data-od-plist]'), dir = 'asc';
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-od-sort]'); if (!b) return;
      var m = b.getAttribute('data-od-sort');
      bar.querySelectorAll('[data-od-sort]').forEach(function (x) { var on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      if (m === 'scene') { vs.hidden = false; vp.hidden = true; return; }
      vs.hidden = true; vp.hidden = false;
      if (m !== dir) { Array.prototype.slice.call(list.children).reverse().forEach(function (c) { list.appendChild(c); }); dir = m; }
      var top = bar.getBoundingClientRect().top + window.pageYOffset - 8;
      if (window.pageYOffset > top) window.scrollTo(0, top);
    });
  }
  function boot() { document.querySelectorAll('[data-od]').forEach(function (r) { init(r); initSort(r); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  document.addEventListener('shopify:section:load', boot);
})();
/* 整场预演: plays each product's highlight in show order by seeking into the original videos */
(function () {
  var UA = navigator.userAgent || '';
  var WX = /MicroMessenger/i.test(UA);
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function canHls(v) { return !!(v.canPlayType && v.canPlayType('application/vnd.apple.mpegurl')); }
  var reels = [];
  function retryAll() { reels.forEach(function (r) { if (r.kick) r.kick(); }); }
  ['touchend', 'click'].forEach(function (ev) { document.addEventListener(ev, retryAll, { capture: true, passive: true }); });
  if (WX) {
    if (window.WeixinJSBridge) setTimeout(retryAll, 0);
    else document.addEventListener('WeixinJSBridgeReady', function () { retryAll(); try { window.WeixinJSBridge.invoke('getNetworkType', {}, retryAll); } catch (e) {} }, false);
  }
  document.addEventListener('visibilitychange', function () { reels.forEach(function (r) { if (r.vis) r.vis(); }); });

  function Reel(box) {
    if (box._reel) return;
    box._reel = this;
    var full = box.dataset.mode === 'full';
    var segs = Array.prototype.map.call(box.querySelectorAll('.od-reel__segs li'), function (li) {
      var d = li.dataset;
      return { t: d.t, hls: d.hls, sd: d.sd, mp4: d.mp4, st: +d.st || 0, ln: Math.max(1, +d.ln || 5), poster: d.poster, img: d.img, title: d.title, role: d.role, price: d.price, url: d.url };
    });
    if (!segs.length) return;
    var stage = box.querySelector('[data-od-stage]');
    var barsEl = box.querySelector('[data-od-bars]');
    var label = box.querySelector('[data-od-label]');
    var roleEl = box.querySelector('[data-od-role]');
    var titleEl = box.querySelector('[data-od-title]');
    var playBtn = box.querySelector('[data-od-play]');
    var endEl = box.querySelector('[data-od-end]');
    var bars = segs.map(function () {
      var li = document.createElement('li'); var i = document.createElement('i'); li.appendChild(i); barsEl.appendChild(li); return i;
    });
    function mk() {
      var v = document.createElement('video');
      v.muted = true; v.defaultMuted = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
      v.setAttribute('x5-playsinline', ''); v.setAttribute('x5-video-player-type', 'h5-page'); v.setAttribute('disablepictureinpicture', '');
      v.preload = 'none';
      v.className = 'od-reel__v';
      stage.appendChild(v);
      return v;
    }
    var vids = [mk(), mk()];
    var img = document.createElement('img');
    img.className = 'od-reel__img'; img.alt = '';
    stage.appendChild(img);

    var idx = -1, cur = null, seen = false, running = false, done = false, blocked = false;
    var raf = 0, imgT0 = 0, lastCt = -1, lastMove = 0, nextPrimed = false;

    function srcOf(s, v) { return (s.hls && canHls(v)) ? s.hls : (s.sd || s.mp4); }
    function prime(v, s) {
      if (v._seg === s) return;
      v._seg = s;
      v._seeked = false;
      v.preload = 'auto';
      v.poster = s.poster || '';
      var seek = function () {
        v.removeEventListener('loadedmetadata', seek);
        try { v.currentTime = s.st; } catch (e) {}
        v._seeked = true;
      };
      v.addEventListener('loadedmetadata', seek);
      v.src = srcOf(s, v);
      try { v.load(); } catch (e) {}
    }
    function setBars(k, frac) {
      bars.forEach(function (b, j) { b.style.transform = 'scaleX(' + (j < k ? 1 : j > k ? 0 : Math.max(0, Math.min(1, frac))) + ')'; });
    }
    function paintLabel(s) {
      roleEl.textContent = s.role || '';
      titleEl.textContent = s.title + (s.price ? '  ' + s.price : '');
      if (label.tagName === 'A') label.href = s.url;
      label.classList.remove('is-in'); void label.offsetWidth; label.classList.add('is-in');
    }
    function tryPlay(v) {
      var p;
      try { p = v.play(); } catch (e) { onBlocked(); return; }
      if (p && p.then) p.then(function () { blocked = false; if (playBtn) playBtn.hidden = true; }).catch(onBlocked);
    }
    function onBlocked() {
      blocked = true;
      if (playBtn) playBtn.hidden = false;
    }
    function show(k) {
      idx = k;
      var s = segs[k];
      nextPrimed = false;
      paintLabel(s);
      setBars(k, 0);
      if (s.t === 'v') {
        var v = vids[k % 2], o = vids[(k + 1) % 2];
        prime(v, s);
        if (v._seeked) { try { if (Math.abs(v.currentTime - s.st) > 1.5) v.currentTime = s.st; } catch (e) {} }
        cur = v;
        v.classList.add('is-on');
        o.classList.remove('is-on');
        try { o.pause(); } catch (e) {}
        img.classList.remove('is-on');
        lastCt = -1; lastMove = performance.now();
        tryPlay(v);
      } else {
        cur = null;
        vids.forEach(function (x) { x.classList.remove('is-on'); try { x.pause(); } catch (e) {} });
        img.src = s.img;
        img.classList.remove('is-on'); void img.offsetWidth; img.classList.add('is-on');
        imgT0 = performance.now();
      }
      loop();
    }
    function primeNext() {
      if (nextPrimed) return;
      nextPrimed = true;
      var n = segs[idx + 1];
      if (n && n.t === 'v') prime(vids[(idx + 1) % 2], n);
    }
    function next() {
      if (idx + 1 < segs.length) show(idx + 1);
      else finish();
    }
    function finish() {
      running = false; done = true;
      cancelAnimationFrame(raf);
      setBars(segs.length - 1, 1);
      if (cur) { try { cur.pause(); } catch (e) {} }
      if (endEl) endEl.hidden = false;
      box.classList.add('is-done');
      if (!full) setTimeout(function () { if (seen && !document.hidden) restart(); }, 2500);
    }
    function tick() {
      raf = 0;
      if (!running) return;
      var s = segs[idx], now = performance.now(), frac;
      if (s.t === 'v') {
        var v = cur;
        if (!v._seeked) { frac = 0; }
        else {
          var ct = v.currentTime;
          if (ct !== lastCt) { lastCt = ct; lastMove = now; }
          frac = (ct - s.st) / s.ln;
          if (frac > 0.2) { box.classList.add('is-live'); primeNext(); }
          if (frac >= 1) { next(); return; }
        }
        /* stuck (network or blocked) for 7s: move on */
        if (!blocked && now - lastMove > 7000) { next(); return; }
      } else {
        frac = (now - imgT0) / (s.ln * 1000);
        if (frac > 0.3) primeNext();
        if (frac >= 1) { next(); return; }
      }
      setBars(idx, frac);
      raf = requestAnimationFrame(tick);
    }
    function loop() { if (!raf && running) raf = requestAnimationFrame(tick); }
    function start() {
      if (running || done) return;
      if (!seen || document.hidden) return;
      running = true;
      if (idx < 0) show(0);
      else { if (cur) tryPlay(cur); else imgT0 = performance.now() - 300; loop(); }
    }
    function pause() {
      running = false;
      cancelAnimationFrame(raf); raf = 0;
      vids.forEach(function (x) { try { x.pause(); } catch (e) {} });
    }
    function restart() {
      done = false;
      box.classList.remove('is-done');
      if (endEl) endEl.hidden = true;
      idx = -1;
      running = false;
      start();
    }
    this.kick = function () { if (running && blocked && cur) tryPlay(cur); };
    this.vis = function () { if (document.hidden) pause(); else start(); };

    if (reduce) { box.classList.add('is-reduce'); return; }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        seen = es[0].isIntersecting;
        if (seen) start(); else pause();
      }, { threshold: 0.4 }).observe(box);
    } else { seen = true; }

    if (full) {
      stage.addEventListener('click', function () {
        if (done) return;
        if (blocked && cur) { tryPlay(cur); return; }
        if (running) { pause(); box.classList.add('is-paused'); }
        else { box.classList.remove('is-paused'); start(); }
      });
      if (playBtn) playBtn.addEventListener('click', function () { box.classList.remove('is-paused'); if (cur) tryPlay(cur); start(); });
      var again = box.querySelector('[data-od-again]');
      if (again) again.addEventListener('click', restart);
      var buy = box.querySelector('[data-od-endbuy]');
      if (buy) buy.addEventListener('click', function () {
        var add = document.querySelector('[data-od-add]');
        if (add) { add.scrollIntoView({ behavior: 'smooth', block: 'center' }); add.click(); }
      });
    }
    /* start after the page has painted */
    var go = function () { setTimeout(function () { seen && start(); }, 400); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  }
  function bootReels() { document.querySelectorAll('[data-od-reel]').forEach(function (b) { var r = new Reel(b); if (b._reel === r) reels.push(r); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootReels);
  else bootReels();
})();
