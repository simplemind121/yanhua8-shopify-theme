(function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function sized(u, w) { return u ? u + (u.indexOf('?') > -1 ? '&' : '?') + 'width=' + w : ''; }
  function store(k, v) {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null');
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) { return null; }
  }
  function init(root) {
    if (root.dataset.omSearch) return;
    root.dataset.omSearch = '1';
    var api = root._om || {};
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var base = (root.dataset.root || '/').replace(/\/$/, '');
    var fmt = (root.dataset.moneyFormat || '').replace(/<[^>]*>/g, '');

    /* ---------- notice pill + its magnetic copy ---------- */
    var notice = root.querySelector('[data-om-notice]');
    var snWrap = root.querySelector('[data-om-snotice]');
    var sbell = root.querySelector('[data-om-sbell]');
    var nOff = false, stuckNow = false, snOpen = false, shown = 0, nCount = 0;
    var noticeStuck = function () {};
    if (notice) {
      try { nOff = sessionStorage.getItem('omNoticeOff') === '1'; } catch (e) {}
      if (nOff) notice.hidden = true;
      if (snWrap) {
        var cl = notice.cloneNode(true);
        cl.removeAttribute('data-om-notice');
        cl.removeAttribute('role');
        cl.removeAttribute('aria-label');
        cl.hidden = false;
        var lv = cl.querySelector('[aria-live]');
        if (lv) lv.removeAttribute('aria-live');
        cl.querySelectorAll('a, button').forEach(function (el) { el.tabIndex = -1; });
        snWrap.appendChild(cl);
      }
      var tracks = [];
      root.querySelectorAll('.om-notice').forEach(function (n) { tracks.push(n.querySelectorAll('.om-notice__item')); });
      nCount = tracks[0].length;
      var setSN = function (open) {
        snOpen = open;
        var on = stuckNow && !nOff;
        root.classList.toggle('om-sn-open', on && open);
        root.classList.toggle('om-sn-bell', on && !open);
        if (snWrap) snWrap.querySelectorAll('a, button').forEach(function (el) { el.tabIndex = on && open ? 0 : -1; });
        if (sbell) sbell.tabIndex = on && !open ? 0 : -1;
      };
      noticeStuck = function (stuck) {
        stuckNow = stuck;
        if (stuck) { shown = 0; setSN(true); } else { setSN(false); }
      };
      var ni = 0;
      setInterval(function () {
        if (document.hidden || nOff) return;
        if (nCount > 1 && !reduce) {
          var prev = ni;
          ni = (ni + 1) % nCount;
          tracks.forEach(function (list) {
            var cur = list[prev];
            cur.classList.remove('is-on');
            cur.classList.add('is-out');
            setTimeout(function () { cur.classList.remove('is-out'); }, 500);
            list[ni].classList.add('is-on');
          });
        }
        if (stuckNow && snOpen) {
          shown++;
          if (shown >= Math.max(1, nCount)) setSN(false);
        }
      }, 4200);
      root.addEventListener('click', function (e) {
        if (!e.target.closest('[data-om-nclose]')) return;
        nOff = true;
        try { sessionStorage.setItem('omNoticeOff', '1'); } catch (x) {}
        setSN(false);
        if (notice.hidden) return;
        if (reduce || !notice.animate) { notice.hidden = true; return; }
        var h = notice.offsetHeight;
        var an = notice.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0, marginTop: '-14px' }], { duration: 260, easing: 'ease' });
        an.onfinish = function () { notice.hidden = true; };
      });
      if (sbell) sbell.addEventListener('click', function () { shown = 0; setSN(true); });
    }

    var dlg = root.querySelector('[data-om-search]');
    var box = root.querySelector('[data-om-searchbox]');
    if (!dlg || !box) return;
    var d = dlg.dataset;
    var q = dlg.querySelector('[data-om-sq]');
    var body = dlg.querySelector('[data-om-sbody]');
    var bar = root.querySelector('[data-om-stickybar]');
    var mini = root.querySelector('[data-om-sopen]');
    var hint = box.querySelector('[data-om-hint]');
    var hint2 = root.querySelector('[data-om-hint2]');
    var boxInput = box.querySelector('input[name="q"]');
    var hot = (d.hot || '').split(/[,，、]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (api.drag) api.drag(dlg);
    var sfoot = dlg.querySelector('[data-om-sfoot]');
    var cbar = root.querySelector('[data-om-cartbar]');
    if (sfoot && cbar && 'MutationObserver' in window) {
      new MutationObserver(function () { sfoot.hidden = cbar.hidden; }).observe(cbar, { attributes: true, attributeFilter: ['hidden'] });
    }

    /* ---------- rotating hint ---------- */
    if (hint && hot.length && !boxInput.value) {
      box.classList.add('has-hint');
      boxInput.setAttribute('placeholder', '');
      var hi = 0;
      var show = function () {
        var txt = '搜「' + hot[hi] + '」';
        [hint, hint2].forEach(function (el) {
          if (!el) return;
          el.textContent = txt;
          if (!reduce && el.animate) el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
        });
      };
      show();
      if (hot.length > 1 && !reduce) setInterval(function () { if (!document.hidden) { hi = (hi + 1) % hot.length; show(); } }, 3200);
    }

    /* ---------- magnetic bar ---------- */
    if (bar && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        var e = es[0];
        var stuck = !e.isIntersecting && e.boundingClientRect.top < 0;
        root.classList.toggle('om-stuck', stuck);
        bar.setAttribute('aria-hidden', stuck ? 'false' : 'true');
        mini.tabIndex = stuck ? 0 : -1;
        noticeStuck(stuck);
      }, { threshold: 0 }).observe(box);
    }

    /* ---------- local index from the page ---------- */
    var idx = null;
    function index() {
      if (idx) return idx;
      idx = [];
      var seen = {};
      root.querySelectorAll('.om-item').forEach(function (it) {
        var a = it.querySelector('.om-item__title');
        if (!a) return;
        var h = a.getAttribute('data-om-detail');
        if (!h || seen[h]) return;
        seen[h] = 1;
        var img = it.querySelector('.om-media img');
        var pr = it.querySelector('.om-price');
        var ctl = it.querySelector('.om-ctl, .om-add--pick');
        idx.push({ h: h, t: a.textContent.trim(), u: a.getAttribute('href'), img: img ? (img.currentSrc || img.src) : '', p: pr ? pr.textContent.trim() : '', ctl: ctl });
      });
      return idx;
    }
    function cats() {
      var out = [];
      root.querySelectorAll('[data-om-nav] a[data-om-cat]').forEach(function (a) {
        var tx = a.querySelector('.om-nav__tx');
        out.push({ id: a.getAttribute('data-om-cat'), t: (tx || a).textContent.trim(), full: a.getAttribute('title') || '' });
      });
      return out;
    }
    function mark(t, term) {
      var i = term ? t.toLowerCase().indexOf(term.toLowerCase()) : -1;
      if (i < 0) return esc(t);
      return esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + term.length)) + '</mark>' + esc(t.slice(i + term.length));
    }
    function money(p) {
      var n = Number(p);
      if (isNaN(n)) return String(p);
      var v = n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return fmt ? fmt.replace(/\{\{\s*\w+\s*\}\}/, v) : '¥' + v;
    }
    function row(r, term) {
      var act = (r.ctl && r.ctl.outerHTML) || ('<a class="om-add" href="' + esc(r.u) + '" data-om-detail="' + esc(r.h) + '" aria-label="' + esc(r.t) + '"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></a>');
      return '<li class="om-sres__it"><a class="om-sres__link" href="' + esc(r.u) + '" data-om-detail="' + esc(r.h) + '">' +
        '<span class="om-sres__img">' + (r.img ? '<img src="' + esc(r.img) + '" alt="" loading="lazy">' : '') + '</span>' +
        '<span class="om-sres__main"><span class="om-sres__t">' + mark(r.t, term) + '</span><span class="om-price">' + esc(r.p) + '</span></span></a>' +
        '<div class="om-sres__act">' + act + '</div></li>';
    }
    function chips(list, attr) {
      return '<div class="om-schips">' + list.map(function (w) {
        return '<button type="button" class="om-chip" ' + attr + '="' + esc(w.v) + '">' + esc(w.t) + '</button>';
      }).join('') + '</div>';
    }
    function catChips(list) {
      return chips(list.map(function (c) { return { v: c.id, t: c.t }; }), 'data-om-scat');
    }
    function home() {
      var rec = store('omRecent') || [];
      var h = '';
      if (rec.length) {
        h += '<div class="om-shead"><h3>' + esc(d.labelRecent) + '</h3><button type="button" class="om-sclear" data-om-sclear>' + esc(d.labelClear) + '</button></div>' +
          chips(rec.map(function (w) { return { v: w, t: w }; }), 'data-om-sword');
      }
      if (hot.length) h += '<div class="om-shead"><h3>' + esc(d.labelHot) + '</h3></div>' + chips(hot.map(function (w) { return { v: w, t: w }; }), 'data-om-sword');
      var cs = cats();
      if (cs.length) h += '<div class="om-shead"><h3>' + esc(d.labelCats) + '</h3></div>' + catChips(cs);
      body.innerHTML = h;
    }
    var timer = 0, seq = 0;
    function search(term) {
      term = term.trim();
      clearTimeout(timer);
      if (!term) { home(); return; }
      var lt = term.toLowerCase();
      var local = index().filter(function (r) { return r.t.toLowerCase().indexOf(lt) > -1; });
      var cs = cats().filter(function (c) { return (c.t + ' ' + c.full).toLowerCase().indexOf(lt) > -1; });
      draw(term, local, cs, []);
      var my = ++seq;
      timer = setTimeout(function () {
        fetch(base + '/search/suggest.json?q=' + encodeURIComponent(term) + '&resources[type]=product&resources[limit]=10&resources[options][unavailable_products]=last', { headers: { Accept: 'application/json' } })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) {
            if (my !== seq || !j) return;
            var have = {};
            local.forEach(function (r) { have[r.h] = 1; });
            var extra = ((j.resources && j.resources.results && j.resources.results.products) || []).filter(function (p) { return !have[p.handle]; }).map(function (p) {
              var im = p.featured_image && p.featured_image.url ? p.featured_image.url : p.image;
              return { h: p.handle, t: p.title, u: p.url, img: sized(im, 200), p: money(p.price) };
            });
            if (extra.length) draw(term, local, cs, extra);
          })
          .catch(function () {});
      }, 220);
    }
    function draw(term, local, cs, extra) {
      var all = local.concat(extra);
      var h = '';
      if (cs.length) h += catChips(cs);
      if (all.length) h += '<ul class="om-sres" role="list">' + all.slice(0, 40).map(function (r) { return row(r, term); }).join('') + '</ul>';
      if (!all.length && !cs.length) {
        h += '<p class="om-sempty">' + esc(d.empty) + '</p>' + catChips(cats());
      }
      body.innerHTML = h;
    }
    function remember(term) {
      term = (term || '').trim();
      if (!term) return;
      var rec = (store('omRecent') || []).filter(function (w) { return w !== term; });
      rec.unshift(term);
      store('omRecent', rec.slice(0, 8));
    }
    function open() {
      if (api.open) api.open(dlg); else if (!dlg.open) dlg.showModal();
      q.value = '';
      home();
      try { q.focus({ preventScroll: true }); } catch (e) { q.focus(); }
    }

    if (boxInput) boxInput.readOnly = true;
    box.addEventListener('click', function (e) { e.preventDefault(); open(); });
    box.addEventListener('submit', function (e) { e.preventDefault(); open(); });
    if (mini) mini.addEventListener('click', open);
    q.addEventListener('input', function () { search(q.value); });
    dlg.querySelector('[data-om-sform]').addEventListener('submit', function (e) {
      e.preventDefault();
      remember(q.value);
      search(q.value);
      q.blur();
    });
    body.addEventListener('click', function (e) {
      var w = e.target.closest('[data-om-sword]');
      if (w) { q.value = w.getAttribute('data-om-sword'); remember(q.value); search(q.value); return; }
      if (e.target.closest('[data-om-sclear]')) { store('omRecent', []); home(); return; }
      var c = e.target.closest('[data-om-scat]');
      if (c) {
        var id = c.getAttribute('data-om-scat');
        dlg.close();
        setTimeout(function () {
          var link = root.querySelector('[data-om-nav] a[data-om-cat="' + id + '"]');
          if (link) link.click();
        }, 60);
        return;
      }
      if (e.target.closest('[data-om-detail],[data-om-add],[data-om-pick]')) remember(q.value);
    });
  }
  function boot() { document.querySelectorAll('[data-om]').forEach(init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  document.addEventListener('shopify:section:load', boot);
})();
