(function () {
  var X = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function sized(url, w) {
    if (!url) return '';
    return url + (url.indexOf('?') > -1 ? '&' : '?') + 'width=' + w;
  }
  function dotsHtml(n, i) {
    if (n < 2) return '';
    var h = '';
    for (var k = 0; k < n; k++) h += '<span' + (k === i ? ' class="is-on"' : '') + '></span>';
    return h;
  }
  function setDots(box, i) {
    if (!box) return;
    Array.prototype.forEach.call(box.children, function (s, k) { s.classList.toggle('is-on', k === i); });
  }
  function trackIndex(el) { return el.clientWidth ? Math.round(el.scrollLeft / el.clientWidth) : 0; }
  function init(root) {
    if (root.dataset.omReady) return;
    root.dataset.omReady = '1';
    root.classList.add('js-ready');
    var d = root.dataset;
    var base = (d.root || '/').replace(/\/$/, '');
    var fmt = (d.moneyFormat || '{{amount}}').replace(/<[^>]*>/g, '');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function money(cents) {
      var v = cents / 100;
      return fmt.replace(/\{\{\s*(\w+)\s*\}\}/, function (m, k) {
        if (k.indexOf('no_decimals') > -1) return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        if (k.indexOf('comma_separator') > -1) return v.toFixed(2).replace('.', ',');
        return v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      });
    }
    root.querySelectorAll('.om-media').forEach(function (m) {
      var img = m.querySelector('img');
      function done() { m.classList.add('is-loaded'); }
      if (!img || img.complete) done();
      else { img.addEventListener('load', done); img.addEventListener('error', done); }
    });
    var toastEl = root.querySelector('[data-om-toast]');
    var tt;
    function toast(msg) {
      if (!toastEl || !msg) return;
      toastEl.textContent = msg;
      toastEl.classList.add('is-on');
      clearTimeout(tt);
      tt = setTimeout(function () { toastEl.classList.remove('is-on'); }, 1800);
    }
    function api(path, body) {
      return fetch(base + path, {
        method: body ? 'POST' : 'GET',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body ? JSON.stringify(body) : undefined
      }).then(function (r) {
        return r.json().then(function (j) { if (!r.ok) throw j; return j; });
      });
    }
    var bar = root.querySelector('[data-om-cartbar]');
    var drawer = root.querySelector('[data-om-drawer]');
    var lines = root.querySelector('[data-om-lines]');
    var sheet = root.querySelector('[data-om-sheet]');
    var sheetBody = root.querySelector('[data-om-sheet-body]');

    var viewer = document.createElement('dialog');
    viewer.className = 'om-viewer';
    viewer.setAttribute('aria-label', d.labelDetail || '');
    viewer.innerHTML = '<div class="om-viewer__track" data-om-vtrack></div>' +
      '<button type="button" class="om-viewer__x" data-om-vclose aria-label="' + esc(d.labelClose) + '">' + X + '</button>' +
      '<div class="om-dots om-viewer__dots" data-om-vdots></div>';
    root.appendChild(viewer);
    var vtrack = viewer.querySelector('[data-om-vtrack]');
    var vdots = viewer.querySelector('[data-om-vdots]');

    var stack = [];
    var popping = false;
    var noHist = true;
    function openModal(dl) {
      if (!dl) return;
      if (!dl.open) dl.showModal();
      if (stack.indexOf(dl) < 0) {
        stack.push(dl);
        if (!noHist) { try { history.pushState({ omModal: stack.length }, ''); } catch (err) {} }
      }
    }
    if (history.state && history.state.omModal) {
      try { history.replaceState(null, ''); } catch (err) {}
    }
    root.querySelectorAll('dialog').forEach(function (dl) {
      dl.addEventListener('close', function () {
        var i = stack.indexOf(dl);
        if (i < 0) return;
        stack.splice(i, 1);
        if (popping) { popping = false; return; }
        if (!noHist) { try { history.back(); } catch (err) {} }
      });
      dl.addEventListener('click', function (e) { if (e.target === dl && dl !== viewer) dl.close(); });
    });
    window.addEventListener('popstate', function () {
      var top = stack[stack.length - 1];
      if (top) {
        popping = true;
        top.close();
      }
    });

    function openViewer(imgs, i) {
      if (!imgs || !imgs.length) return;
      vtrack.innerHTML = imgs.map(function (u) {
        return '<div class="om-viewer__slide"><img src="' + esc(sized(u, 1600)) + '" alt="" draggable="false"></div>';
      }).join('');
      vdots.innerHTML = dotsHtml(imgs.length, i);
      viewer.classList.remove('is-zoomed');
      openModal(viewer);
      vtrack.scrollLeft = i * vtrack.clientWidth;
    }
    vtrack.addEventListener('scroll', function () { setDots(vdots, trackIndex(vtrack)); }, { passive: true });
    viewer.addEventListener('click', function (e) {
      if (e.target.closest('[data-om-vclose]')) { viewer.close(); return; }
      var slide = e.target.closest('.om-viewer__slide');
      if (slide && e.target.tagName === 'IMG') {
        var z = !slide.classList.contains('is-zoomed');
        slide.classList.toggle('is-zoomed', z);
        viewer.classList.toggle('is-zoomed', z);
        if (z) {
          slide.scrollLeft = (slide.scrollWidth - slide.clientWidth) / 2;
          slide.scrollTop = (slide.scrollHeight - slide.clientHeight) / 2;
        }
      } else if (!viewer.classList.contains('is-zoomed')) {
        viewer.close();
      }
    });

    var mobile = window.matchMedia ? window.matchMedia('(max-width: 749px)') : { matches: false };
    function sheetDrag(dl) {
      if (!dl) return;
      if (!dl.querySelector(':scope > .om-grab')) dl.insertAdjacentHTML('afterbegin', '<div class="om-grab" aria-hidden="true"></div>');
      var sx = 0, sy = 0, dd = 0, lp = 0, lt = 0, vel = 0, mode = 'off', ax = 'y', canY = false, canX = false;
      function tf(v) { return (ax === 'y' ? 'translateY(' : 'translateX(') + v + ')'; }
      function reset() {
        dl.style.transform = '';
        dl.style.removeProperty('--om-drag');
        dl.classList.remove('is-dragging');
      }
      dl.addEventListener('touchstart', function (e) {
        mode = 'off';
        if (!mobile.matches || e.touches.length !== 1) return;
        var list = e.target.closest('.om-lines');
        canY = dl.scrollTop <= 0 && !(list && list.scrollTop > 0);
        canX = !e.target.closest('.om-gallery, .om-opt__vals, input, textarea, select');
        if (!canY && !canX) return;
        var t = e.touches[0];
        sx = t.clientX; sy = t.clientY; lt = e.timeStamp; dd = 0; vel = 0;
        mode = 'wait';
      }, { passive: true });
      dl.addEventListener('touchmove', function (e) {
        if (mode === 'off') return;
        var t = e.touches[0];
        var mx = t.clientX - sx;
        var my = t.clientY - sy;
        if (mode === 'wait') {
          if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
          if (canY && my > 0 && Math.abs(my) > Math.abs(mx) * 1.2) {
            ax = 'y';
          } else if (canX && mx > 0 && Math.abs(mx) > Math.abs(my) * 1.2) {
            ax = 'x';
          } else {
            mode = 'off';
            return;
          }
          mode = 'drag';
          lp = ax === 'y' ? sy : sx;
          dl.classList.add('is-dragging');
        }
        e.preventDefault();
        var pos = ax === 'y' ? t.clientY : t.clientX;
        dd = Math.max(0, ax === 'y' ? my : mx);
        var dt = Math.max(1, e.timeStamp - lt);
        vel = (pos - lp) / dt;
        lp = pos; lt = e.timeStamp;
        dl.style.transform = tf(dd + 'px');
        var size = (ax === 'y' ? dl.offsetHeight : dl.offsetWidth) || 1;
        dl.style.setProperty('--om-drag', String(Math.min(1, dd / size)));
      }, { passive: false });
      function end() {
        if (mode !== 'drag') { mode = 'off'; return; }
        mode = 'off';
        var from = tf(dd + 'px');
        var far = ax === 'y' ? dd > 120 : dd > (dl.offsetWidth || 375) * 0.3;
        if (far || (vel > 0.5 && dd > 24)) {
          if (reduce || !dl.animate) { reset(); dl.close(); return; }
          var a = dl.animate([{ transform: from }, { transform: tf('100%') }], { duration: 220, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
          a.onfinish = function () { dl.close(); a.cancel(); reset(); };
        } else {
          reset();
          if (!reduce && dl.animate) dl.animate([{ transform: from }, { transform: tf('0') }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
      }
      dl.addEventListener('touchend', end);
      dl.addEventListener('touchcancel', end);
    }
    sheetDrag(sheet);
    sheetDrag(drawer);
    root._om = { open: openModal, drag: sheetDrag };
    (function () {
      var sx = 0, sy = 0, dy = 0, ly = 0, lt = 0, vel = 0, mode = 'off', img = null;
      function reset() {
        if (img) img.style.transform = '';
        viewer.style.backgroundColor = '';
        img = null;
      }
      viewer.addEventListener('touchstart', function (e) {
        mode = 'off';
        if (e.touches.length !== 1 || viewer.classList.contains('is-zoomed')) return;
        var t = e.touches[0];
        sx = t.clientX; sy = ly = t.clientY; lt = e.timeStamp; dy = 0; vel = 0;
        mode = 'wait';
      }, { passive: true });
      viewer.addEventListener('touchmove', function (e) {
        if (mode === 'off') return;
        if (e.touches.length !== 1) { mode = 'off'; reset(); return; }
        var t = e.touches[0];
        var mx = t.clientX - sx;
        var my = t.clientY - sy;
        if (mode === 'wait') {
          if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
          if (my > 0 && Math.abs(my) > Math.abs(mx) * 1.2) {
            var slide = vtrack.children[trackIndex(vtrack)];
            img = slide && slide.querySelector('img');
            if (!img) { mode = 'off'; return; }
            mode = 'drag';
          } else {
            mode = 'off';
            return;
          }
        }
        e.preventDefault();
        dy = Math.max(0, my);
        var dt = Math.max(1, e.timeStamp - lt);
        vel = (t.clientY - ly) / dt;
        ly = t.clientY; lt = e.timeStamp;
        var s = 1 - Math.min(0.35, dy / 900);
        img.style.transform = 'translate(' + mx * 0.4 + 'px,' + dy + 'px) scale(' + s + ')';
        viewer.style.backgroundColor = 'rgba(0,0,0,' + (1 - Math.min(0.85, dy / 360)) + ')';
      }, { passive: false });
      function end() {
        if (mode !== 'drag') { mode = 'off'; return; }
        mode = 'off';
        if (dy > 100 || (vel > 0.6 && dy > 24)) {
          if (reduce || !viewer.animate) { reset(); viewer.close(); return; }
          var a = viewer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' });
          a.onfinish = function () { viewer.close(); a.cancel(); reset(); };
        } else {
          var cur = img && img.style.transform;
          var el = img;
          reset();
          if (!reduce && el && el.animate && cur) el.animate([{ transform: cur }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
      }
      viewer.addEventListener('touchend', end);
      viewer.addEventListener('touchcancel', end);
    })();

    /* ---------- cart state (optimistic) ---------- */
    var byV = {};
    var serverV = {};
    var count = Number(d.count) || 0;
    var lastTotal = d.total ? Number(d.total) : null;
    var timers = {};
    var inflight = 0;
    var ver = 0;          /* bumps on every local edit: a server snapshot older than this is ignored */
    var busyV = {};       /* one request per variant at a time, so answers can't arrive out of order */
    var dirtyV = {};
    function paintCount() {
      document.querySelectorAll('[data-om-count]').forEach(function (el) {
        el.textContent = count;
        if (el.hasAttribute('data-om-hide-zero')) el.hidden = count === 0;
      });
      if (bar) bar.hidden = count === 0;
    }
    function paintCtl(vid) {
      var q = byV[vid] || 0;
      root.querySelectorAll('[data-om-ctl="' + vid + '"]').forEach(function (c) {
        c.querySelector('[data-om-dec]').hidden = q === 0;
        var qe = c.querySelector('[data-om-qty]');
        qe.hidden = q === 0;
        qe.textContent = q;
      });
    }
    function setTotal(cents) {
      var els = root.querySelectorAll('[data-om-total]');
      function paint(v) { els.forEach(function (el) { el.textContent = money(v); }); }
      if (reduce || lastTotal === null || lastTotal === cents || !window.requestAnimationFrame) { paint(cents); lastTotal = cents; return; }
      var from = lastTotal;
      var start = 0;
      lastTotal = cents;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min(1, (ts - start) / 380);
        var e = 1 - Math.pow(1 - p, 3);
        paint(Math.round(from + (cents - from) * e));
        if (p < 1 && lastTotal === cents) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    function busy() {
      if (inflight) return true;
      for (var b in busyV) if (busyV[b]) return true;
      for (var k in timers) if (timers[k]) return true;
      return false;
    }
    function render(cart) {
      byV = {};
      var byP = {};
      cart.items.forEach(function (it) {
        byV[it.variant_id] = (byV[it.variant_id] || 0) + it.quantity;
        byP[it.product_id] = (byP[it.product_id] || 0) + it.quantity;
      });
      serverV = {};
      for (var k in byV) serverV[k] = byV[k];
      count = cart.item_count;
      paintCount();
      setTotal(cart.total_price);
      root.querySelectorAll('[data-om-ctl]').forEach(function (c) { paintCtl(c.getAttribute('data-om-ctl')); });
      root.querySelectorAll('[data-om-pbadge]').forEach(function (b) {
        var q = byP[b.getAttribute('data-om-pbadge')] || 0;
        b.hidden = q === 0;
        b.textContent = q;
      });
      if (lines) paintLines(cart.items);
      if (cart.item_count === 0 && drawer && drawer.open) drawer.close();
    }
    /* ---------- drawer lines: keyed, animated ---------- */
    function countTo(el, to) {
      if (!el) return;
      var from = el._v == null ? to : el._v;
      el._v = to;
      if (reduce || from === to || !window.requestAnimationFrame) { el.textContent = money(to); return; }
      var t0 = 0;
      function step(ts) {
        if (!t0) t0 = ts;
        var p = Math.min(1, (ts - t0) / 320), e = 1 - Math.pow(1 - p, 3);
        if (el._v !== to) return;
        el.textContent = money(Math.round(from + (to - from) * e));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    function roll(box, n, dir) {
      if (!box) return;
      var old = box._cur || box.querySelector('b');
      if (old && old.textContent === String(n)) return;
      /* drop anything still sliding out from an earlier tap */
      Array.prototype.forEach.call(box.querySelectorAll('b'), function (b) { if (b !== old) b.remove(); });
      if (old && old.getAnimations) old.getAnimations().forEach(function (a) { a.cancel(); });
      var nb = document.createElement('b');
      nb.textContent = n;
      box._cur = nb;
      if (reduce || !old || !nb.animate) { box.innerHTML = ''; box.appendChild(nb); return; }
      box.appendChild(nb);
      var dd = dir > 0 ? 1 : -1;
      old.style.position = 'absolute';
      old.style.left = '0';
      old.style.right = '0';
      old.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(' + (-dd * 100) + '%)', opacity: 0 }], { duration: 180, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' }).onfinish = function () { old.remove(); };
      nb.animate([{ transform: 'translateY(' + (dd * 100) + '%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    function floatDelta(anchor, txt, up) {
      if (reduce || !anchor || !drawer || !anchor.animate) return;
      var r = anchor.getBoundingClientRect();
      var s = document.createElement('span');
      s.className = 'om-delta ' + (up ? 'is-up' : 'is-down');
      s.textContent = txt;
      s.style.left = (r.left + r.width / 2) + 'px';
      s.style.top = (r.top - 4) + 'px';
      drawer.appendChild(s);
      s.animate([
        { transform: 'translate(-50%, 6px) scale(.85)', opacity: 0 },
        { transform: 'translate(-50%, -8px) scale(1)', opacity: 1, offset: .25 },
        { transform: 'translate(-50%, -30px) scale(1)', opacity: 0 }
      ], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = function () { s.remove(); };
    }
    function bumpCls(el, cls) {
      if (!el || reduce) return;
      el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
      setTimeout(function () { el.classList.remove(cls); }, 700);
    }
    function lineHtml(it) {
      var img = it.image ? '<img src="' + esc(sized(it.image, 120)) + '" alt="" width="52" height="52" loading="lazy">' : '<span class="om-line__ph"></span>';
      var meta = it.variant_title ? '<p class="om-line__meta">' + esc(it.variant_title) + '</p>' : '';
      return img + '<div class="om-line__info"><p class="om-line__title">' + esc(it.product_title) + '</p>' + meta + '</div>' +
        '<span class="om-line__price" data-lp>' + money(it.final_line_price) + '</span>' +
        '<div class="om-qty"><button type="button" data-om-lstep="-1" aria-label="' + esc(d.labelMinus + ' ' + it.product_title) + '">−</button>' +
        '<span class="om-cp__q" data-lq><b>' + it.quantity + '</b></span>' +
        '<button type="button" data-om-lstep="1" aria-label="' + esc(d.labelPlus + ' ' + it.product_title) + '">+</button></div>';
    }
    function paintLines(items) {
      var have = {};
      Array.prototype.forEach.call(lines.querySelectorAll('[data-line-vid]'), function (li) { have[li.getAttribute('data-line-vid')] = li; });
      Array.prototype.forEach.call(lines.querySelectorAll('li:not([data-line-vid])'), function (li) { li.remove(); });
      var seen = {};
      items.forEach(function (it) {
        var vid = String(it.variant_id);
        seen[vid] = 1;
        var li = have[vid];
        if (!li) {
          li = document.createElement('li');
          li.className = 'om-line';
          li.setAttribute('data-line-vid', vid);
          li.innerHTML = lineHtml(it);
          lines.appendChild(li);
          if (drawer && drawer.open && !reduce && li.animate) li.animate([{ transform: 'translateY(-8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
        } else if (li.dataset.removed) {
          if (timers[vid]) return;
          delete li.dataset.removed;
          li.hidden = false;
        }
        li.dataset.unit = it.final_price;
        li.dataset.title = it.product_title;
        if (timers[vid]) return;
        var prev = +li.dataset.qty || it.quantity;
        li.dataset.qty = it.quantity;
        roll(li.querySelector('[data-lq]'), it.quantity, it.quantity - prev);
        var lp = li.querySelector('[data-lp]');
        if (lp._v == null) lp._v = it.final_line_price;
        countTo(lp, it.final_line_price);
      });
      for (var v in have) {
        if (!seen[v] && !have[v].dataset.removed && !timers[v]) have[v].remove();
      }
    }
    function collapseLine(li) {
      li.dataset.removed = '1';
      var done = function () { li.hidden = true; li.style.cssText = ''; };
      if (reduce || !li.animate) { done(); return; }
      var h = li.offsetHeight;
      li.style.overflow = 'hidden';
      li.animate([
        { transform: 'none', opacity: 1, height: h + 'px' },
        { transform: 'translateX(-40%)', opacity: 0, height: h + 'px', offset: .55 },
        { transform: 'translateX(-40%)', opacity: 0, height: '0px', paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', marginBottom: '0px' }
      ], { duration: 360, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = done;
    }
    var undoTimer = 0;
    function undoToast(msg, undo) {
      if (!drawer) return;
      var t = drawer.querySelector('.om-cp__toast');
      if (!t) {
        t = document.createElement('div');
        t.className = 'om-cp__toast om-cp__toast--in';
        t.setAttribute('role', 'status');
        drawer.appendChild(t);
      }
      t.innerHTML = '';
      var sp = document.createElement('span'); sp.textContent = msg; t.appendChild(sp);
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = d.labelUndo || '撤销';
      b.addEventListener('click', function () { undo(); t.classList.remove('is-on'); });
      t.appendChild(b);
      t.classList.add('is-on');
      clearTimeout(undoTimer);
      undoTimer = setTimeout(function () { t.classList.remove('is-on'); }, 4000);
    }
    function lineStep(btn) {
      var li = btn.closest('[data-line-vid]');
      if (!li || li.dataset.removed) return;
      var vid = li.getAttribute('data-line-vid');
      var dq = +btn.getAttribute('data-om-lstep');
      var unit = +li.dataset.unit;
      var q = Math.max(0, +li.dataset.qty + dq);
      if (navigator.vibrate) { try { navigator.vibrate(10); } catch (err) {} }
      bumpCls(btn, 'is-press');
      bumpCls(li, dq > 0 ? 'is-inc' : 'is-dec');
      if (dq > 0) { var r = btn.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, drawer); }
      if (unit) floatDelta(li.querySelector('[data-lp]'), (dq > 0 ? '+' : '−') + money(unit), dq > 0);
      optimistic(vid, dq, unit);
      bumpCls(drawer.querySelector('.om-btn'), 'is-glow');
      if (q === 0) {
        var prev = +li.dataset.qty;
        li.dataset.qty = 0;
        collapseLine(li);
        sync(vid);
        undoToast((d.labelRemoved || '已移除') + ' ' + (li.dataset.title || ''), function () {
          delete li.dataset.removed;
          li.hidden = false;
          li.dataset.qty = prev;
          roll(li.querySelector('[data-lq]'), prev, 1);
          countTo(li.querySelector('[data-lp]'), prev * unit);
          if (!reduce && li.animate) li.animate([{ transform: 'translateX(-30%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
          optimistic(vid, prev, unit);
          sync(vid);
        });
        return;
      }
      li.dataset.qty = q;
      roll(li.querySelector('[data-lq]'), q, dq);
      var lp = li.querySelector('[data-lp]');
      if (lp._v == null) lp._v = (q - dq) * unit;
      countTo(lp, q * unit);
      sync(vid);
    }
    function refresh() {
      var v0 = ver;
      return api('/cart.js').then(function (c) {
        /* the shopper tapped again while this was on the way: keep what they see */
        if (v0 !== ver || busy()) return c;
        render(c);
        return c;
      });
    }
    function fail(e) { toast((e && (e.description || e.message)) || d.error); }
    function settle() { if (!busy()) refresh().catch(function () {}); }
    function optimistic(vid, dq, price) {
      ver++;
      byV[vid] = Math.max(0, (byV[vid] || 0) + dq);
      paintCtl(vid);
      count = Math.max(0, count + dq);
      paintCount();
      if (price && lastTotal !== null) setTotal(Math.max(0, lastTotal + dq * price));
    }
    function sync(vid) {
      clearTimeout(timers[vid]);
      timers[vid] = setTimeout(function () {
        timers[vid] = null;
        if (busyV[vid]) { dirtyV[vid] = 1; return; }
        var want = byV[vid] || 0;
        var have = serverV[vid] || 0;
        if (want === have) { settle(); return; }
        inflight++;
        busyV[vid] = 1;
        var p = have > 0
          ? api('/cart/change.js', { id: String(vid), quantity: want })
          : api('/cart/add.js', { items: [{ id: Number(vid), quantity: want }] });
        p.then(function () { serverV[vid] = want; })
          .catch(function (e) { ver++; fail(e); })
          .then(function () {
            inflight--;
            busyV[vid] = 0;
            if (dirtyV[vid]) { dirtyV[vid] = 0; sync(vid); } else settle();
          });
      }, 140);
    }
    function pop(btn) {
      if (!btn || reduce) return;
      btn.classList.remove('is-added');
      void btn.offsetWidth;
      btn.classList.add('is-added');
      setTimeout(function () { btn.classList.remove('is-added'); }, 600);
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch (err) {} }
    }
    function burst(x, y, host) {
      host = host || document.body;
      var ring = document.createElement('span');
      ring.className = 'om-ring';
      ring.style.left = x + 'px';
      ring.style.top = y + 'px';
      host.appendChild(ring);
      var ra = ring.animate([{ transform: 'scale(.4)', opacity: 0.95 }, { transform: 'scale(1.9)', opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' });
      ra.onfinish = function () { ring.remove(); };
      for (var i = 0; i < 10; i++) {
        (function (i) {
          var s = document.createElement('span');
          s.className = 'om-spark';
          s.style.left = x + 'px';
          s.style.top = y + 'px';
          host.appendChild(s);
          var ang = (Math.PI * 2 * i) / 10 + Math.random() * 0.4;
          var dist = 24 + Math.random() * 20;
          var sa = s.animate([
            { transform: 'translate(0,0) scale(1)', opacity: 1 },
            { transform: 'translate(' + (Math.cos(ang) * dist) + 'px,' + (Math.sin(ang) * dist) + 'px) scale(.2)', opacity: 0 }
          ], { duration: 440 + Math.random() * 180, easing: 'cubic-bezier(.2,.8,.2,1)' });
          sa.onfinish = function () { s.remove(); };
        })(i);
      }
    }
    function fly(from) {
      if (reduce || !from) return;
      var host = from.closest('dialog') || document.body;
      var tbar = bar;
      if (host !== document.body) {
        var foot = host.querySelector('[data-om-sfoot]');
        if (foot) {
          if (count > 0) foot.hidden = false;
          tbar = foot;
        }
      }
      if (!tbar || tbar.hidden) return;
      var icon = tbar.querySelector('.om-cartbar__icon');
      if (!icon || !icon.animate) return;
      var a = from.getBoundingClientRect();
      var b = icon.getBoundingClientRect();
      var item = from.closest('.om-item, .om-sres__it');
      var src = item && item.querySelector('.om-media img, .om-sres__img img');
      var sx = a.left + a.width / 2, sy = a.top + a.height / 2;
      var ex = b.left + b.width / 2, ey = b.top + b.height / 2;
      var dx = ex - sx, dy = ey - sy;
      var lift = Math.min(120, Math.abs(dy) * 0.4 + 50);
      function frames(scale, fade) {
        return [
          { transform: 'translate(0,0) scale(' + scale + ')', opacity: fade },
          { transform: 'translate(' + dx * 0.35 + 'px,' + (dy * 0.2 - lift) + 'px) scale(' + (scale * 0.95) + ')', opacity: fade, offset: 0.38 },
          { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + (scale * 0.28) + ')', opacity: fade * 0.5 }
        ];
      }
      var timing = { duration: 460, easing: 'cubic-bezier(.3,0,.5,1)' };
      for (var i = 1; i <= 5; i++) {
        (function (i) {
          var t = document.createElement('span');
          t.className = 'om-trail';
          t.style.left = sx + 'px';
          t.style.top = sy + 'px';
          host.appendChild(t);
          var ta = t.animate(frames(1 - i * 0.14, 1 - i * 0.16), { duration: timing.duration, easing: timing.easing, delay: i * 26 });
          ta.onfinish = function () { t.remove(); };
        })(i);
      }
      var dot = document.createElement('div');
      dot.className = 'om-fly';
      if (src) dot.innerHTML = '<img src="' + esc(src.currentSrc || src.src) + '" alt="">';
      dot.style.left = (sx - 22) + 'px';
      dot.style.top = (sy - 22) + 'px';
      host.appendChild(dot);
      var anim = dot.animate(frames(1, 1), timing);
      anim.onfinish = function () {
        dot.remove();
        icon.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 360, easing: 'ease-out' });
        burst(ex, ey, host);
      };
    }
    function quickAdd(vid, qty, price, btn) {
      optimistic(vid, qty, price);
      fly(btn);
      sync(vid);
    }

    /* ---------- product sheets ---------- */
    var S = null;
    function match(sel) {
      sel = sel || S.sel;
      return S.p.variants.filter(function (v) {
        return v.options.every(function (o, i) { return o === sel[i]; });
      })[0];
    }
    function setProduct(p, detail) {
      var first = p.variants.filter(function (v) { return v.available; })[0] || p.variants[0];
      var names = (p.options || []).map(function (o) { return typeof o === 'string' ? o : o.name; });
      var values = names.map(function (n, i) {
        var seen = [];
        p.variants.forEach(function (v) { if (seen.indexOf(v.options[i]) < 0) seen.push(v.options[i]); });
        return seen;
      });
      var single = p.variants.length === 1 && values.length === 1 && values[0].length === 1;
      S = { p: p, names: single ? [] : names, values: single ? [] : values, sel: first.options.slice(), qty: 1, detail: !!detail, imgs: [] };
    }
    function openPick(pid) {
      var src = root.querySelector('[data-om-product="' + pid + '"]');
      if (!src || !sheet) return;
      setProduct(JSON.parse(src.textContent), false);
      drawSheet();
      openModal(sheet);
    }
    function openDetail(handle, href) {
      if (!sheet) { location.href = href; return; }
      sheetBody.innerHTML = '<div class="om-skel om-skel--img"></div><div class="om-skel" style="width:70%;height:22px"></div><div class="om-skel" style="width:40%"></div><div class="om-skel"></div><div class="om-skel" style="width:85%"></div>';
      sheet.setAttribute('aria-label', d.labelDetail || '');
      openModal(sheet);
      fetch(base + '/products/' + encodeURIComponent(handle) + '.js', { headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw r; return r.json(); })
        .then(function (p) { setProduct(p, true); drawSheet(); })
        .catch(function () { location.href = href; });
    }
    function videoSlide(p, imgs) {
      var vm = (p.media || []).filter(function (m) { return m.media_type === 'video'; })[0];
      if (!vm) return '';
      var src = {};
      (vm.sources || []).forEach(function (s) {
        if (/mpegurl/i.test(s.mime_type || '')) src.hls = s.url;
        else if (s.height == 720) src.mp4 = s.url;
        else if (s.height == 480) src.sd = s.url;
        else if (!src.any) src.any = s.url;
      });
      src.mp4 = src.mp4 || src.any || '';
      root.querySelectorAll("[data-om-v]").forEach(function (b) { if (!src.cn && b.getAttribute("data-om-v") === p.handle) src.cn = b.getAttribute("data-v-cn") || ""; });
      var poster = (vm.preview_image && vm.preview_image.src) || imgs[0] || '';
      var cine = root.querySelector('[data-om-cine]');
      var tag = (cine && cine.dataset.labelVideo) || '';
      return '<div class="om-slide om-slide--video" data-sv data-v-hls="' + esc(src.hls || '') + '" data-v-mp4="' + esc(src.mp4) + '" data-v-sd="' + esc(src.sd || '') + '" data-v-cn="' + esc(src.cn || '') + '" data-v-poster="' + esc(sized(poster, 720)) + '">' +
        '<span class="om-slide__bg" style="background-image:url(&quot;' + esc(sized(poster, 120)) + '&quot;)"></span>' +
        '<video muted playsinline webkit-playsinline x5-playsinline loop preload="metadata" poster="' + esc(sized(poster, 720)) + '"></video>' +
        (tag ? '<span class="om-vtag"><i></i>' + esc(tag) + '</span>' : '') +
        '<button type="button" class="om-vsound" data-sv-sound aria-pressed="false" aria-label="sound"></button>' +
        '<button type="button" class="om-vexpand" data-sv-open aria-label="fullscreen"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div>';
    }
    // 分享文案：商品描述开头是产品台的 <style> 样式代码，直接去标签会把 CSS 当成文字。
    // 先去掉 <style>/<script>，再按段落取「副标题 + 效果句」，跳过店名角标、商品名和「燃放效果」这类短标题。
    function shareText(p) {
      var html = String(p.description || '').replace(/<(style|script)[\s\S]*?<\/\1>/gi, ' ');
      var txt = function (x) { var t = document.createElement('textarea'); t.innerHTML = x.replace(/<[^>]*>/g, ' '); return t.value.replace(/\s+/g, ' ').trim(); };
      var pick = html.split(/<\/p>/i).map(txt).filter(function (t) {
        return t && t !== p.title && t.indexOf('实拍实测') < 0 && t.length > 4;
      }).slice(0, 2);
      return (pick.length ? pick.join('，') : txt(html)).slice(0, 60);
    }
    function drawSheet(focusSel) {
      var p = S.p;
      var v = match();
      var price = v ? v.price : p.price;
      var ok = v && v.available;
      var shImgs = (p.images || []).slice(0, 3).map(function (u) { return sized(u, 1080); }).join('|');
      var shTx = shareText(p);
      var shb = '<button type="button" class="om-share-btn om-share-btn--sheet' + (S.detail ? ' om-share-btn--gal' : '') + '" data-om-share data-type="product"' +
        ' data-url="' + esc(p.url || ('/products/' + p.handle)) + '" data-title="' + esc(p.title) + '" data-text="' + esc(shTx) + '" data-imgs="' + esc(shImgs) + '" data-price="' + esc(String(price)) + '" aria-label="' + esc(d.labelShare || '分享') + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="18" cy="5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="6" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="18" cy="19" r="2.6" fill="none" stroke="currentColor" stroke-width="1.9"/></svg></button>';
      var html = '';
      if (S.detail) {
        var imgs = (p.images || []).slice(0, 8);
        if (v && v.featured_image && v.featured_image.src) {
          imgs = [v.featured_image.src].concat(imgs.filter(function (u) { return u.split('?')[0] !== v.featured_image.src.split('?')[0]; }));
        }
        S.imgs = imgs;
        var vs = videoSlide(p, imgs);
        html += '<div class="om-gallery-wrap"><div class="om-gallery" data-om-gallery>' + vs + imgs.map(function (u, k) {
          return '<div class="om-slide" data-om-gi="' + k + '">' +
            '<span class="om-slide__bg" style="background-image:url(&quot;' + esc(sized(u, 120)) + '&quot;)"></span>' +
            '<img src="' + esc(sized(u, 1000)) + '" alt="" loading="' + (k ? 'lazy' : 'eager') + '"></div>';
        }).join('') + '</div>' +
          '<div class="om-dots" data-om-gdots>' + dotsHtml(imgs.length + (vs ? 1 : 0), 0) + '</div>' +
          shb + '<button type="button" class="om-x" data-om-close aria-label="' + esc(d.labelClose) + '">' + X + '</button></div>';
        html += '<h2 class="om-detail__title" id="om-sheet-title">' + esc(p.title) + '</h2>';
      } else {
        var img = (v && v.featured_image && v.featured_image.src) || p.featured_image;
        html += '<div class="om-dialog__head"><div class="om-sheet__prod">' +
          (img ? '<img src="' + esc(sized(img, 200)) + '" alt="" width="72" height="72">' : '') +
          '<h2 class="om-dialog__title" id="om-sheet-title">' + esc(p.title) + '</h2></div>' +
          shb + '<button type="button" class="om-x" data-om-close aria-label="' + esc(d.labelClose) + '">' + X + '</button></div>';
      }
      S.names.forEach(function (n, i) {
        html += '<fieldset class="om-opt"><legend>' + esc(n) + '</legend><div class="om-opt__vals">';
        S.values[i].forEach(function (val, j) {
          var trial = S.sel.slice();
          trial[i] = val;
          var tv = match(trial);
          html += '<button type="button" class="om-chip" data-om-chip data-i="' + i + '" data-j="' + j + '" aria-pressed="' + (S.sel[i] === val) + '"' + (tv && tv.available ? '' : ' data-unavailable') + '>' + esc(val) + '</button>';
        });
        html += '</div></fieldset>';
      });
      if (S.detail && p.description) {
        html += '<div class="om-desc">' + String(p.description).replace(/<script[\s\S]*?<\/script>/gi, '').replace(/ on\w+="[^"]*"/gi, '') + '</div>';
      }
      if (S.detail && p.url) html += '<a class="om-link" style="align-self:center" href="' + esc(p.url) + '">' + esc(d.labelFull || '') + ' →</a>';
      html += '<div class="om-actions"><div class="om-sheet__foot"><span class="om-price">' + money(price * S.qty) + '</span>' +
        '<div class="om-qty"><button type="button" data-om-step="-1" aria-label="' + esc(d.labelMinus) + '">−</button>' +
        '<span aria-live="polite">' + S.qty + '</span>' +
        '<button type="button" data-om-step="1" aria-label="' + esc(d.labelPlus) + '">+</button></div></div>' +
        '<button type="button" class="om-btn" data-om-sheet-add' + (ok ? '' : ' disabled') + '>' + esc(ok ? d.labelAdd : d.labelSoldOut) + '</button></div>';
      var oldV = sheetBody.querySelector('[data-sv]');
      var keepV = oldV && sheetBody.dataset.vh === String(p.handle) ? oldV : null;
      var keepPlaying = keepV && keepV.querySelector('video') && !keepV.querySelector('video').paused;
      sheetBody.innerHTML = html;
      if (keepV) {
        var nv = sheetBody.querySelector('[data-sv]');
        if (nv) nv.replaceWith(keepV);
        if (keepPlaying) { var kv = keepV.querySelector('video'); var kp = kv.play(); if (kp && kp.catch) kp.catch(function () {}); }
      }
      sheetBody.dataset.vh = p.handle;
      if (!keepV && root._cine && root._cine.mountSheet) root._cine.mountSheet(sheetBody, p, S.detail ? money(p.price) : '');
      sheet.setAttribute('aria-labelledby', 'om-sheet-title');
      var gal = sheetBody.querySelector('[data-om-gallery]');
      var gdots = sheetBody.querySelector('[data-om-gdots]');
      if (gal && gdots) {
        gal.addEventListener('scroll', function () { setDots(gdots, trackIndex(gal)); }, { passive: true });
      }
      if (focusSel) {
        var f = sheetBody.querySelector(focusSel);
        if (f) f.focus();
      }
    }

    /* ---------- clicks ---------- */
    root.addEventListener('click', function (e) {
      var ls = e.target.closest('[data-om-lstep]');
      if (ls && root.contains(ls)) { lineStep(ls); return; }
      var t = e.target.closest('[data-om-gi],[data-om-add],[data-om-dec],[data-om-pick],[data-om-detail],[data-om-change],[data-om-open-cart],[data-om-clear],[data-om-close],[data-om-chip],[data-om-step],[data-om-sheet-add]');
      if (!t || !root.contains(t)) return;
      if (t.hasAttribute('data-om-gi')) {
        openViewer(S && S.imgs, Number(t.getAttribute('data-om-gi')));
      } else if (t.hasAttribute('data-om-add')) {
        pop(t);
        quickAdd(t.getAttribute('data-om-add'), 1, Number(t.getAttribute('data-price')) || 0, t);
      } else if (t.hasAttribute('data-om-dec')) {
        var vid = t.getAttribute('data-om-dec');
        var addBtn = t.parentNode && t.parentNode.querySelector('[data-om-add]');
        optimistic(vid, -1, addBtn ? Number(addBtn.getAttribute('data-price')) || 0 : 0);
        sync(vid);
      } else if (t.hasAttribute('data-om-pick')) {
        openPick(t.getAttribute('data-om-pick'));
      } else if (t.hasAttribute('data-om-detail')) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        e.preventDefault();
        openDetail(t.getAttribute('data-om-detail'), t.getAttribute('href'));
      } else if (t.hasAttribute('data-om-change')) {
        api('/cart/change.js', { id: t.getAttribute('data-om-change'), quantity: Number(t.getAttribute('data-qty')) }).then(render).catch(fail);
      } else if (t.hasAttribute('data-om-open-cart')) {
        refresh().catch(fail);
        if (drawer) openModal(drawer);
      } else if (t.hasAttribute('data-om-clear')) {
        for (var tk in timers) clearTimeout(timers[tk]);
        timers = {}; dirtyV = {};
        ver++;
        api('/cart/clear.js', {}).then(render).catch(fail);
      } else if (t.hasAttribute('data-om-close')) {
        t.closest('dialog').close();
      } else if (t.hasAttribute('data-om-chip')) {
        var i = Number(t.getAttribute('data-i'));
        var j = Number(t.getAttribute('data-j'));
        S.sel[i] = S.values[i][j];
        drawSheet('[data-om-chip][data-i="' + i + '"][data-j="' + j + '"]');
      } else if (t.hasAttribute('data-om-step')) {
        var step = t.getAttribute('data-om-step');
        S.qty = Math.max(1, S.qty + Number(step));
        drawSheet('[data-om-step="' + step + '"]');
      } else if (t.hasAttribute('data-om-sheet-add')) {
        var v = match();
        if (v && v.available) {
          quickAdd(String(v.id), S.qty, v.price, t);
          toast(d.added);
          sheet.close();
        }
      }
    });

    /* ---------- category rail ---------- */
    var nav = root.querySelector('[data-om-nav]');
    var links = Array.prototype.slice.call(root.querySelectorAll('[data-om-cat]'));
    var lock = 0;
    function setActive(id) {
      links.forEach(function (a) {
        if (a.getAttribute('data-om-cat') === id) {
          a.setAttribute('aria-current', 'true');
          var sec = document.getElementById(id);
          if (sec && sec.dataset.g) root.setAttribute('data-g', sec.dataset.g);
          if (nav && nav.scrollHeight > nav.clientHeight) nav.scrollTo({ top: a.offsetTop - nav.clientHeight / 3, behavior: reduce ? 'auto' : 'smooth' });
        } else {
          a.removeAttribute('aria-current');
        }
      });
    }
    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('data-om-cat');
        var g = document.getElementById(id);
        if (!g) return;
        e.preventDefault();
        lock = Date.now() + 900;
        setActive(id);
        g.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      });
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        if (Date.now() < lock) return;
        entries.forEach(function (en) { if (en.isIntersecting) setActive(en.target.id); });
      }, { rootMargin: '-15% 0px -75% 0px' });
      root.querySelectorAll('[data-om-group]').forEach(function (g) { io.observe(g); });
    }
    if (d.initial) {
      var g0 = document.getElementById(d.initial);
      if (g0) {
        lock = Date.now() + 600;
        g0.scrollIntoView();
        setActive(d.initial);
      }
    }
    (function () {
      var q = new URLSearchParams(location.search), h = q.get('om_p');
      if (!h || !sheet) return;
      q.delete('om_p');
      var qs = q.toString();
      try { history.replaceState(history.state, '', location.pathname + (qs ? '?' + qs : '') + location.hash); } catch (e) {}
      window.__omSoundFirst = true;
      openDetail(h, base + '/products/' + encodeURIComponent(h) + '?om_stay=1');
    })();
    if (count > 0) refresh().catch(function () {});
  }
  // 底栏太挤时（窄屏或金额位数多）把「分享清单」收成图标，保证「去结算」一行显示
  function fitBar(bar) {
    if (bar.__omFit || !window.ResizeObserver) return;
    bar.__omFit = true;
    var fit = function () {
      var over = function () { return bar.scrollWidth > bar.clientWidth + 1; };
      bar.classList.remove('om-cartbar--tight', 'om-cartbar--tighter');
      if (over()) bar.classList.add('om-cartbar--tight');
      if (over()) bar.classList.add('om-cartbar--tighter');
    };
    /* 观察底栏和里面的按钮：微信「字体大小」会在页面加载后才把字放大，底栏宽度不变但按钮会变宽 */
    var ro = new ResizeObserver(fit);
    ro.observe(bar);
    bar.querySelectorAll('.om-cartbar__icon, .om-share-btn--cart, .om-cartbar__checkout').forEach(function (el) { ro.observe(el); });
    var t = bar.querySelector('.om-cartbar__total');
    if (t && window.MutationObserver) new MutationObserver(fit).observe(t, { childList: true, characterData: true, subtree: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener('load', fit);
    window.addEventListener('pageshow', fit);
  }
  function boot() { document.querySelectorAll('[data-om]').forEach(init); document.querySelectorAll('.om-cartbar').forEach(fitBar); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  document.addEventListener('shopify:section:load', boot);
})();
