(function () {
  var PLUS = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function soundPref() { try { return localStorage.getItem('omSound') === '1'; } catch (e) { return false; } }
  function setSound(v) { try { localStorage.setItem('omSound', v ? '1' : '0'); } catch (e) {} }
  function cineSound() { try { var x = localStorage.getItem("omCineSound"); return x === null ? true : x === "1"; } catch (e) { return true; } }
  function setCineSound(v) { try { localStorage.setItem("omCineSound", v ? "1" : "0"); } catch (e) {} }
  function slowNet() { var c = navigator.connection || {}; return !!(c.saveData || /2g|3g/.test(c.effectiveType || '')); }
  var UA = navigator.userAgent || '';
  var WX = /MicroMessenger/i.test(UA);
  /* same rule as the product platform snippet: inside WeChat, or a mainland China time zone; ?cnv=1 forces it for testing */
  var CNV = WX || /[?&]cnv=1/.test(location.search) || (function () { try { return /^Asia\/(Shanghai|Chongqing|Chungking|Harbin|Urumqi|Kashgar)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ""); } catch (e) { return false; } })();
  var IOS = /iPhone|iPad|iPod/i.test(UA) || (/Macintosh/.test(UA) && 'ontouchend' in document);
  function canHls(v) { return !!(v.canPlayType && v.canPlayType('application/vnd.apple.mpegurl')); }
  /* ordered list of sources to try.
     kind: 'prev' (muted card preview), 'sheet', 'cine' (full screen)
     WeChat: plain mp4 first (starts faster than HLS there), small file for previews and the sheet */
  function sourcesFor(d, v, kind) {
    var out = [];
    function add(u) { if (u && out.indexOf(u) < 0) out.push(u); }
    /* mainland copy first inside WeChat (or ?cnv=1 for testing); the Shopify sources stay behind it as the fallback */
    if (CNV && kind !== "prev" && d.cn) add(d.cn);
    var small = kind === 'prev' || slowNet() || (WX && kind === 'sheet');
    if (WX) {
      if (kind === 'cine' && canHls(v)) { add(d.hls); add(d.sd); add(d.mp4); }      /* iOS WeChat: adaptive bitrate */
      else if (kind === 'cine') { add(d.sd); add(d.mp4); }                            /* Android WeChat: 480p first, smooth */
      else { if (small) { add(d.sd); add(d.mp4); } else { add(d.mp4); add(d.sd); } if (canHls(v)) add(d.hls); }
    } else {
      if (kind !== 'prev' && canHls(v)) add(d.hls);
      if (small) { add(d.sd); add(d.mp4); } else { add(d.mp4); add(d.sd); }
      add(d.hls);
    }
    return out;
  }
  /* every video we may want to (re)start after a user touch or WeChat bridge */
  var wanted = [];
  function track(v) { if (wanted.indexOf(v) < 0) wanted.push(v); }
  function retryWanted(e) {
    var onSound = e && e.target && e.target.closest && e.target.closest("[data-cine-sound],[data-sv-sound]");
    wanted = wanted.filter(function (v) { return v.isConnected; });
    wanted.forEach(function (v) {
      if (v._autoMuted && !onSound && v._want && v.isConnected) { v._autoMuted = false; setMuted(v, false); safePlay(v); return; }
      if (v._want && v.paused) { try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    });
  }
  /* iOS WeChat only lets media start inside a user gesture or the bridge-ready callback */
  ['touchend', 'click'].forEach(function (ev) { document.addEventListener(ev, retryWanted, { capture: true, passive: true }); });
  function bridge() {
    retryWanted();
    try { if (window.WeixinJSBridge) window.WeixinJSBridge.invoke('getNetworkType', {}, function () { retryWanted(); }); } catch (e) {}
  }
  if (WX) {
    if (window.WeixinJSBridge) bridge();
    else document.addEventListener('WeixinJSBridgeReady', bridge, false);
  }
  /* optional on-screen log: add ?vdebug=1 to the URL */
  var DBG = /[?&]vdebug=1/.test(location.search);
  var dbgBox = null;
  function log(msg) {
    if (!DBG) return;
    if (!dbgBox) {
      dbgBox = document.createElement('pre');
      dbgBox.style.cssText = 'position:fixed;left:4px;right:4px;bottom:4px;z-index:2147483647;max-height:38vh;overflow:auto;margin:0;padding:6px;font:11px/1.35 monospace;color:#9f9;background:rgba(0,0,0,.82);border-radius:8px;pointer-events:none;white-space:pre-wrap';
      document.body.appendChild(dbgBox);
      dbgBox.textContent = 'UA ' + UA.slice(0, 160) + '\nWX ' + WX + ' iOS ' + IOS + ' slow ' + slowNet() + '\n';
    }
    var t = new Date();
    dbgBox.textContent += t.getMinutes() + ':' + ('0' + t.getSeconds()).slice(-2) + ' ' + msg + '\n';
    dbgBox.scrollTop = dbgBox.scrollHeight;
  }
  function tag(v) { return (v.className || 'v').replace('om-', '') + '#' + (v._srcs ? v._si : '-'); }
  function watch(v) {
    if (v._watched) return;
    v._watched = true;
    ['loadstart', 'loadedmetadata', 'canplay', 'playing', 'waiting', 'stalled', 'error'].forEach(function (ev) {
      v.addEventListener(ev, function () {
        if (ev === 'error') log(tag(v) + ' ERROR ' + (v.error ? v.error.code : '?') + ' ' + String(v.currentSrc || v.src).split('/').pop());
        else log(tag(v) + ' ' + ev + ' rs' + v.readyState);
      });
    });
  }
  function prep(v) {
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.setAttribute('x5-playsinline', '');
    v.setAttribute('x5-video-player-type', 'h5-page');
    v.setAttribute('x5-video-player-fullscreen', 'false');
    v.setAttribute('x5-video-orientation', 'portraint');
    v.disablePictureInPicture = true;
    v.preload = 'metadata';
    v.loop = true;
    watch(v);
    track(v);
  }
  function setMuted(v, m) {
    v.muted = m;
    v.defaultMuted = m;
    if (m) v.setAttribute('muted', ''); else v.removeAttribute('muted');
    if (!m) v._autoMuted = false;
  }
  /* load a source list into a video; on error move to the next source */
  function load(v, list) {
    v._srcs = list.slice();
    v._si = 0;
    if (!v._errBound) {
      v._errBound = true;
      v.addEventListener('error', function () {
        if (!v._srcs || v._si >= v._srcs.length - 1) return;
        v._si++;
        var t = v.currentTime || 0;
        var wasPlaying = !v.paused || v._want;
        v.src = v._srcs[v._si];
        log(tag(v) + ' fallback -> ' + String(v.src).split('/').pop());
        if (t) { try { v.currentTime = t; } catch (e) {} }
        if (wasPlaying) safePlay(v);
        armWatchdog(v);
      });
    }
    v.src = list[0] || '';
    log(tag(v) + ' src ' + String(list[0] || '').split('/').pop());
    armWatchdog(v);
  }
  function armWatchdog(v) {
    clearTimeout(v._wd);
    v._wd = setTimeout(function () {
      if (!v.isConnected || !v._want || !v.paused && v.readyState >= 3) return;
      if (v.readyState >= 2 && v.paused) { log(tag(v) + ' watchdog: retry play'); safePlay(v); return; }
      if (v._srcs && v._si < v._srcs.length - 1) {
        v._si++;
        log(tag(v) + ' watchdog: next source');
        v.src = v._srcs[v._si];
        safePlay(v);
        armWatchdog(v);
      }
    }, v._fast && v._si === 0 ? 4000 : 7000);
  }
  function safePlay(v) {
    v._want = true;
    var p;
    try { p = v.play(); } catch (e) { return; }
    if (p && p.catch) p.catch(function (err) {
      log(tag(v) + ' play() rejected: ' + (err && err.name));
      /* only a real autoplay block (NotAllowedError) means "start muted"; an AbortError just means a newer load or pause replaced this play() and must not touch the sound */
      if (err && err.name === "NotAllowedError" && !v.muted) { v._autoMuted = true; setMuted(v, true); try { var q = v.play(); if (q && q.catch) q.catch(function () {}); } catch (e) {} }
    });
  }
  function play(v, wantSound) { v._autoMuted = false; setMuted(v, !wantSound); safePlay(v); }
  function stop(v) { if (!v) return; v._want = false; try { v.pause(); } catch (e) {} }
  function release(v) {
    if (!v) return;
    stop(v);
    v._srcs = null;
    v.removeAttribute('src');
    try { v.load(); } catch (e) {}
  }
  function fmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

  function init(root) {
    if (root.dataset.omCineReady) return;
    var dlg = root.querySelector('[data-om-cine]');
    if (!dlg) return;
    root.dataset.omCineReady = '1';
    var api = root._om || {};
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var D = dlg.dataset;
    var sheet = root.querySelector('[data-om-sheet]');
    var track = dlg.querySelector('[data-cine-track]');
    var countEl = dlg.querySelector('[data-cine-count]');
    var prog = dlg.querySelector('[data-cine-prog]');
    var fill = dlg.querySelector('[data-cine-fill]');
    var knob = dlg.querySelector('[data-cine-knob]');
    var timeEl = dlg.querySelector('[data-cine-time]');
    var bSound = dlg.querySelector('[data-cine-sound]');
    var bSlow = dlg.querySelector('[data-cine-slow]');
    var bReplay = dlg.querySelector('[data-cine-replay]');
    var hint = dlg.querySelector('[data-cine-hint]');
    function cineVideo() {
      var v = document.createElement('video');
      prep(v);
      v.preload = 'auto';
      v._fast = true;
      v.className = 'om-cine__video';
      v.addEventListener('playing', function () { if (v === video) onPlaying(); });
      v.addEventListener('waiting', function () { if (v === video) { var s = cur(); if (s) s.classList.add('is-wait'); } });
      v.addEventListener('canplay', function () { if (v === video) { var s = cur(); if (s) s.classList.remove('is-wait'); if (video._want && video.paused && dlg.open) safePlay(video); } });
      v.addEventListener('timeupdate', function () { if (v === video && !dragging) paintProg(video.duration ? video.currentTime / video.duration : 0); });
      v.addEventListener('volumechange', function () { if (v === video) setSoundUI(); });
      return v;
    }
    var video = cineVideo();
    var nextV = cineVideo(), nextFor = -1, nextT = 0;
    nextV.classList.add('is-next');
    /* quietly buffer the following slide so a swipe starts instantly */
    function prefetchNext() {
      clearTimeout(nextT);
      var j = idx + 1;
      if (!dlg.open || !feed[j] || nextFor === j || slowNet()) return;
      var s = track.children[j];
      if (!s) return;
      nextFor = j;
      release(nextV);
      setMuted(nextV, true);
      s.insertBefore(nextV, s.querySelector('.om-cine__info'));
      nextV.poster = feed[j].poster;
      load(nextV, sourcesFor(feed[j], nextV, 'cine'));
      /* iOS only buffers after a play(): start muted, stop on the first frame */
      var once = function () { nextV.removeEventListener('playing', once); if (nextV !== video) { stop(nextV); try { nextV.currentTime = 0; } catch (e) {} log('next buffered #' + j); } };
      nextV.addEventListener('playing', once);
      safePlay(nextV);
    }
    var feed = [], idx = -1, start = 0, slow = false, sheetVid = null, io = null, dragging = false, settleT = 0;
    track.classList.add('om-lines');
    if (api.drag) api.drag(dlg);

    /* any of our dialogs open? previews must stay quiet then */
    function anyOverlay() {
      var open = false;
      root.querySelectorAll('dialog').forEach(function (d) { if (d.open) open = true; });
      return open;
    }

    /* the top hero carries no mainland link; borrow it from the same product further down the list */
    function cnFor(h) {
      var hit = "";
      root.querySelectorAll("[data-om-v]").forEach(function (b) { if (!hit && b.getAttribute("data-om-v") === h && b.getAttribute("data-v-cn")) hit = b.getAttribute("data-v-cn"); });
      return hit;
    }
    function dataOf(el) {
      var s = el.dataset;
      return { h: s.omV, title: s.vTitle || '', price: s.vPrice || '', url: s.vUrl || '', hls: s.vHls, mp4: s.vMp4, sd: s.vSd, cn: s.vCn || cnFor(s.omV), poster: s.vPoster || '', add: s.vAdd || '', addPrice: s.vAddPrice || 0 };
    }
    function buildFeed() {
      var seen = {};
      feed = [];
      root.querySelectorAll('[data-om-v]').forEach(function (b) {
        var d = dataOf(b);
        if (!d.h || seen[d.h]) return;
        seen[d.h] = 1;
        feed.push(d);
      });
    }
    function buy(it) {
      if (it.add) return '<button type="button" class="om-cine__add" data-om-add="' + esc(it.add) + '" data-price="' + esc(it.addPrice) + '">' + PLUS + '<span>' + esc(D.labelAdd) + '</span></button>';
      return '<a class="om-cine__add" href="' + esc(it.url) + '" data-om-detail="' + esc(it.h) + '">' + PLUS + '<span>' + esc(D.labelPick || D.labelAdd) + '</span></a>';
    }
    function slide(it, i) {
      return '<section class="om-cine__slide" data-i="' + i + '">' +
        '<span class="om-cine__bg" style="background-image:url(&quot;' + esc(it.poster) + '&quot;)"></span>' +
        '<img class="om-cine__poster" src="' + esc(it.poster) + '" alt="" loading="' + (Math.abs(i - start) < 2 ? 'eager' : 'lazy') + '">' +
        '<span class="om-cine__spin" aria-hidden="true"></span><span class="om-cine__play" aria-hidden="true"></span>' +
        '<div class="om-cine__info"><p class="om-cine__title">' + esc(it.title) + '</p>' +
        '<div class="om-cine__buy"><span class="om-price">' + esc(it.price) + '</span>' + buy(it) + '</div></div></section>';
    }
    function cur() { return idx >= 0 ? track.children[idx] : null; }
    function paintProg(r) {
      r = isFinite(r) ? Math.min(1, Math.max(0, r)) : 0;
      fill.style.transform = 'scaleX(' + r + ')';
      knob.style.left = (r * 100) + '%';
      timeEl.textContent = fmt(video.currentTime) + ' / ' + fmt(video.duration);
    }
    function setSoundUI() {
      var on = !video.muted;
      bSound.classList.toggle('is-on', on);
      bSound.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    function activate(i) {
      if (!dlg.open || i === idx || !feed[i]) return;
      var s = track.children[i];
      if (!s) return;
      idx = i;
      stop(video);
      Array.prototype.forEach.call(track.children, function (c) { c.classList.remove('is-active', 'is-ready', 'is-paused', 'is-wait'); });
      s.classList.add('is-active');
      clearTimeout(nextT);
      if (nextFor === i && nextV.parentNode === s && nextV._srcs) {
        var old = video;
        video = nextV;
        nextV = old;
        release(nextV);
        nextV.classList.add('is-next');
        if (nextV.parentNode) nextV.parentNode.removeChild(nextV);
        video.classList.remove('is-next');
        nextFor = -1;
        try { video.currentTime = 0; } catch (e) {}
        log('swap to buffered #' + i);
      } else {
        if (nextFor >= 0) { release(nextV); if (nextV.parentNode) nextV.parentNode.removeChild(nextV); nextFor = -1; }
        s.insertBefore(video, s.querySelector('.om-cine__info'));
        video.poster = feed[i].poster;
        load(video, sourcesFor(feed[i], video, 'cine'));
      }
      video.playbackRate = slow ? 0.5 : 1;
      countEl.textContent = (i + 1) + ' / ' + feed.length;
      paintProg(0);
      play(video, cineSound());
      setSoundUI();
      /* warm the next poster so the swipe never shows an empty frame */
      var nx = track.children[i + 1];
      if (nx) { var im = nx.querySelector('img'); if (im) im.loading = 'eager'; }
    }
    /* settle on the slide that fills the track, after scroll-snap has finished */
    function settle() {
      clearTimeout(settleT);
      settleT = setTimeout(function () {
        var h = track.clientHeight || 1;
        activate(Math.max(0, Math.min(feed.length - 1, Math.round(track.scrollTop / h))));
      }, 120);
    }
    function onPlaying() {
      var s = cur();
      if (s && video.parentNode === s) { s.classList.add('is-ready'); s.classList.remove('is-wait', 'is-paused'); }
      video.playbackRate = slow ? 0.5 : 1;
      setSoundUI();
      clearTimeout(nextT);
      nextT = setTimeout(prefetchNext, 1500);
    }

    function seek(e) {
      var r = prog.getBoundingClientRect();
      var x = e.touches ? e.touches[0].clientX : e.clientX;
      var k = Math.min(1, Math.max(0, (x - r.left) / r.width));
      if (video.duration) { try { video.currentTime = k * video.duration; } catch (err) {} }
      paintProg(k);
    }
    prog.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
    prog.addEventListener('pointerdown', function (e) { dragging = true; try { prog.setPointerCapture(e.pointerId); } catch (x) {} seek(e); });
    prog.addEventListener('pointermove', function (e) { if (dragging) seek(e); });
    prog.addEventListener('pointerup', function () { dragging = false; });
    prog.addEventListener('pointercancel', function () { dragging = false; });

    bSound.addEventListener('click', function () {
      var on = video.muted;
      setSound(on);
      setCineSound(on);
      setMuted(video, !on);
      if (video.paused) safePlay(video);
      setSoundUI();
    });
    bSlow.addEventListener('click', function () {
      slow = !slow;
      video.playbackRate = slow ? 0.5 : 1;
      bSlow.classList.toggle('is-on', slow);
      bSlow.setAttribute('aria-pressed', slow ? 'true' : 'false');
    });
    bReplay.addEventListener('click', function () {
      try { video.currentTime = 0; } catch (e) {}
      safePlay(video);
      var s = cur(); if (s) s.classList.remove('is-paused');
    });
    dlg.querySelector('[data-cine-close]').addEventListener('click', function () { dlg.close(); });
    track.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) return;
      var s = e.target.closest('.om-cine__slide');
      if (!s || s !== cur()) return;
      if (video.paused) { safePlay(video); s.classList.remove('is-paused'); }
      else { stop(video); s.classList.add('is-paused'); }
    });
    track.addEventListener('scroll', settle, { passive: true });

    function observe() {
      if (io) io.disconnect();
      if (!('IntersectionObserver' in window)) return;
      io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting && en.intersectionRatio > 0.85) activate(+en.target.getAttribute('data-i')); });
      }, { root: track, threshold: [0.85] });
      Array.prototype.forEach.call(track.children, function (c) { io.observe(c); });
    }
    function showHint() {
      if (!hint || feed.length < 2) return;
      var seen = false;
      try { seen = localStorage.getItem('omCineHint') === '1'; localStorage.setItem('omCineHint', '1'); } catch (e) {}
      if (seen) return;
      hint.textContent = '↑ ' + (D.labelSwipe || '');
      hint.classList.remove('is-on'); void hint.offsetWidth; hint.classList.add('is-on');
    }
    function open(handle, extra) {
      buildFeed();
      var i = -1;
      feed.forEach(function (f, k) { if (f.h === handle) i = k; });
      if (i < 0 && extra) { feed.unshift(extra); i = 0; }
      if (i < 0) return;
      start = i;
      idx = -1;
      quietPreviews();
      if (hv) stop(hv);
      if (sheetVid) stop(sheetVid);
      track.innerHTML = feed.map(slide).join('');
      if (api.open) api.open(dlg); else if (!dlg.open) dlg.showModal();
      var h = track.clientHeight;
      track.scrollTop = i * h;
      activate(i);
      requestAnimationFrame(function () {
        if (track.scrollTop !== i * track.clientHeight) track.scrollTop = i * track.clientHeight;
        observe();
      });
      showHint();
    }
    dlg.addEventListener('close', function () {
      release(video);
      clearTimeout(nextT);
      release(nextV);
      nextFor = -1;
      idx = -1;
      clearTimeout(settleT);
      if (io) io.disconnect();
      track.innerHTML = '';
      if (sheetVid && sheetVid.isConnected && sheet && sheet.open) play(sheetVid, soundPref());
      setTimeout(pickPreview, 60);
    });

    /* ---------- video inside the product sheet ---------- */
    if (sheet) sheet.addEventListener('close', function () {
      if (sheetVid) release(sheetVid);
      sheetVid = null;
      setTimeout(pickPreview, 60);
    });
    function mountSheet(body, p, price) {
      var loud = window.__omSoundFirst; window.__omSoundFirst = false;
      var box = body.querySelector('[data-sv]');
      if (sheetVid && sheetVid !== (box && box.querySelector('video'))) release(sheetVid);
      sheetVid = null;
      if (!box) return;
      quietPreviews();
      var v = box.querySelector('video');
      prep(v);
      var d = { hls: box.dataset.vHls, mp4: box.dataset.vMp4, sd: box.dataset.vSd, cn: box.dataset.vCn };
      load(v, sourcesFor(d, v, 'sheet'));
      sheetVid = v;
      var btn = box.querySelector('[data-sv-sound]');
      function ui() { var on = !v.muted; btn.classList.toggle('is-on', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
      v.addEventListener('volumechange', ui);
      v.addEventListener('playing', function () { box.classList.add('is-ready'); });
      v.addEventListener('canplay', function () { if (v._want && v.paused && sheet && sheet.open && !dlg.open) safePlay(v); });
      if (!dlg.open) play(v, soundPref()); else setMuted(v, !soundPref());
      ui();
      if (loud) {
        var tryLoud = function () { if (!sheet || !sheet.open || sheetVid !== v) return; setMuted(v, false); setSound(true); safePlay(v); ui(); };
        var wxLoud = function () { try { window.WeixinJSBridge.invoke('getNetworkType', {}, tryLoud); } catch (e) { tryLoud(); } };
        if (window.WeixinJSBridge) wxLoud();
        else document.addEventListener('WeixinJSBridgeReady', wxLoud, { once: true });
        tryLoud();
        var unlock = function (e) {
          document.removeEventListener('touchend', unlock, true);
          document.removeEventListener('click', unlock, true);
          if (e.target && e.target.closest && e.target.closest('[data-sv-sound]')) return;
          if (v.muted && sheetVid === v) { setMuted(v, false); setSound(true); safePlay(v); ui(); }
        };
        document.addEventListener('touchend', unlock, true);
        document.addEventListener('click', unlock, true);
      }
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var on = v.muted;
        setSound(on);
        setMuted(v, !on);
        if (v.paused) safePlay(v);
        ui();
      });
      box.addEventListener('click', function (e) {
        if (e.target.closest('[data-sv-sound]')) return;
        e.stopPropagation();
        var vs = (p.variants || []).filter(function (x) { return x.available; });
        var single = p.variants && p.variants.length === 1 && vs.length === 1;
        stop(v);
        open(p.handle, { h: p.handle, title: p.title, price: price, url: p.url, hls: d.hls, mp4: d.mp4, sd: d.sd, poster: box.dataset.vPoster, add: single ? String(p.variants[0].id) : '', addPrice: single ? p.variants[0].price : 0 });
      });
      var gal = body.querySelector('[data-om-gallery]');
      if (gal) gal.addEventListener('scroll', function () {
        if (gal.scrollLeft < gal.clientWidth * 0.5) { if (v.paused && v._want !== false && !dlg.open) safePlay(v); }
        else if (!v.paused) { v.pause(); }
      }, { passive: true });
    }

    /* ---------- list: badge opens the cinema ---------- */
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-om-v]');
      if (!b || !root.contains(b)) return;
      e.preventDefault();
      open(b.getAttribute('data-om-v'));
    });

    /* ---------- cards: one muted preview, the card nearest the middle ---------- */
    var cards = Array.prototype.slice.call(root.querySelectorAll('.om-group--cards .om-item[data-has-v]'));
    var ratios = new Map();
    var playing = null;
    var alive = [];
    var previewsOn = root.hasAttribute('data-card-prev') && 'IntersectionObserver' in window && !reduce && !slowNet() && cards.length > 0;
    function prevVideo(li, create) {
      var m = li.querySelector('.om-media');
      if (!m) return null;
      var v = m.querySelector('video.om-prev');
      if (!v && create) {
        var b = li.querySelector('[data-om-v]');
        if (!b) return null;
        v = document.createElement('video');
        prep(v);
        v.className = 'om-prev';
        setMuted(v, true);
        v.addEventListener('playing', function () { m.classList.add('is-prev'); });
        v.addEventListener('canplay', function () { if (v._want && v.paused && playing === li && !anyOverlay()) safePlay(v); });
        load(v, sourcesFor(dataOf(b), v, 'prev'));
        m.appendChild(v);
      }
      return v;
    }
    function startPrev(li) {
      var v = prevVideo(li, true);
      if (!v) return;
      if (!v._srcs) { var b = li.querySelector('[data-om-v]'); if (b) load(v, sourcesFor(dataOf(b), v, 'prev')); }
      setMuted(v, true);
      safePlay(v);
      alive = alive.filter(function (x) { return x !== li; });
      alive.push(li);
      /* keep at most 3 preview players in memory */
      while (alive.length > 3) {
        var old = alive.shift();
        if (old === li) continue;
        var ov = prevVideo(old, false);
        if (ov) { release(ov); ov.remove(); old.querySelector('.om-media').classList.remove('is-prev'); }
      }
    }
    function stopPrev(li) { var v = li && prevVideo(li, false); if (v) stop(v); }
    function quietPreviews() { root.querySelectorAll('video.om-prev').forEach(stop); }
    function pickPreview() {
      if (!previewsOn) return;
      if (anyOverlay() || document.hidden) { quietPreviews(); return; }
      var best = null, bestR = 0;
      ratios.forEach(function (r, li) { if (r > bestR) { bestR = r; best = li; } });
      if (bestR < 0.5) best = null;
      if (best === playing) { if (best) { var v = prevVideo(best, false); if (v && v.paused) safePlay(v); } return; }
      if (playing) stopPrev(playing);
      playing = best;
      if (best) startPrev(best);
    }
    if (previewsOn) {
      var pio = new IntersectionObserver(function (es) {
        es.forEach(function (en) { ratios.set(en.target, en.isIntersecting ? en.intersectionRatio : 0); });
        pickPreview();
      }, { rootMargin: '-110px 0px -150px 0px', threshold: [0, 0.25, 0.5, 0.75, 1] });
      cards.forEach(function (li) { pio.observe(li); });
    }
    /* react when any sheet, drawer or search opens or closes */
    if ('MutationObserver' in window) {
      var mo = new MutationObserver(function () { pickPreview(); heroTick(); });
      root.querySelectorAll('dialog').forEach(function (d) { mo.observe(d, { attributes: true, attributeFilter: ['open'] }); });
    }

    /* ---------- hero: one muted loop at the top of the page ---------- */
    var hero = root.querySelector('[data-om-hero]');
    var hv = null, heroSeen = true, heroReady = false, heroPlayed = 0, heroLast = 0, heroDone = false;
    var HERO_MAX = 40; /* seconds of continuous play before it rests on a frame */
    function heroMake() {
      var box = hero.querySelector('[data-hero-media]');
      var d = dataOf(hero);
      var clip = hero.dataset.vClip || '';
      var t0 = clip ? 0 : (parseFloat(hero.dataset.heroStart) || 0);
      var len = clip ? 0 : (parseFloat(hero.dataset.heroLen) || 0);
      hv = document.createElement('video');
      prep(hv);
      hv.preload = 'auto';
      hv.className = 'om-hero__v';
      setMuted(hv, true);
      hv.addEventListener('playing', function () { hero.classList.add('is-live'); });
      hv.addEventListener('loadedmetadata', function () { if (t0 && hv.currentTime < t0) { try { hv.currentTime = t0; } catch (e) {} } });
      hv.addEventListener('timeupdate', function () {
        var now = Date.now();
        if (!hv.paused && heroLast) heroPlayed += Math.min(1, (now - heroLast) / 1000);
        heroLast = now;
        if (len > 0 && hv.currentTime >= t0 + len) { try { hv.currentTime = t0; } catch (e) {} }
        if (heroPlayed > HERO_MAX) { heroDone = true; stop(hv); hero.classList.add('is-rest'); }
      });
      hv.addEventListener('pause', function () { heroLast = 0; });
      var list = sourcesFor(d, hv, 'prev');
      if (clip) list.unshift(clip);
      load(hv, list);
      box.appendChild(hv);
    }
    function heroTick() {
      if (!hero || !heroReady) return;
      var ok = heroSeen && !heroDone && !anyOverlay() && !document.hidden && !reduce;
      if (ok) { if (!hv) heroMake(); safePlay(hv); }
      else if (hv) stop(hv);
    }
    if (hero) {
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          heroSeen = es[0].isIntersecting;
          /* scrolled away and back: allow another round */
          if (!heroSeen && heroDone) { heroDone = false; heroPlayed = 0; hero.classList.remove('is-rest'); }
          heroTick();
        }, { threshold: 0.25 }).observe(hero);
      }
      /* let the page paint the poster first, then start the video */
      var loaded = document.readyState === 'complete', bridged = !WX || !!window.WeixinJSBridge;
      var heroGo = function (force) {
        if (heroReady || slowNet()) return;
        if (!force && !(loaded && bridged)) return;
        heroReady = true;
        heroTick();
      };
      if (!loaded) window.addEventListener('load', function () { loaded = true; setTimeout(heroGo, 300); });
      if (!bridged) document.addEventListener('WeixinJSBridgeReady', function () { bridged = true; heroGo(); }, false);
      setTimeout(heroGo, 300);
      setTimeout(function () { heroGo(true); }, 3500);
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        try { video.pause(); } catch (e) {}
        if (sheetVid) sheetVid.pause();
        root.querySelectorAll('video.om-prev').forEach(function (v) { try { v.pause(); } catch (e) {} });
        if (hv) { try { hv.pause(); } catch (e) {} }
      } else {
        heroTick();
        if (dlg.open && idx >= 0 && video._want !== false) safePlay(video);
        else if (sheetVid && sheet && sheet.open && sheetVid._want) safePlay(sheetVid);
        else pickPreview();
      }
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) { pickPreview(); heroTick(); } });

    root._cine = { open: open, mountSheet: mountSheet };
  }
  /* in-sheet video for pages without the full cinema (cart page). Same source order, fallback, watchdog and sound rules as the home sheet.
     box: a [data-sv] slide with data-v-hls/mp4/sd/cn and a <video>; isOpen(): whether its sheet is still showing. Returns the video. */
  window.omVideo = {
    mount: function (box, isOpen) {
      var v = box.querySelector('video');
      prep(v);
      var d = { hls: box.dataset.vHls, mp4: box.dataset.vMp4, sd: box.dataset.vSd, cn: box.dataset.vCn };
      load(v, sourcesFor(d, v, 'sheet'));
      var btn = box.querySelector('[data-sv-sound]');
      function ui() { var on = !v.muted; btn.classList.toggle('is-on', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
      function toggle(e) {
        e.stopPropagation();
        var on = v.muted;
        setSound(on);
        setMuted(v, !on);
        if (v.paused) safePlay(v);
        ui();
      }
      v.addEventListener('volumechange', ui);
      v.addEventListener('playing', function () { box.classList.add('is-ready'); });
      v.addEventListener('canplay', function () { if (v._want && v.paused && isOpen()) safePlay(v); });
      play(v, soundPref());
      ui();
      btn.addEventListener('click', toggle);
      box.addEventListener('click', toggle);
      document.addEventListener('visibilitychange', function () {
        if (!v._srcs) return;
        if (document.hidden) v.pause(); else if (v._want && isOpen()) safePlay(v);
      });
      return v;
    },
    resume: function (v) { if (v && v._srcs && v._want !== false) safePlay(v); },
    pause: function (v) { if (v && !v.paused) v.pause(); },
    release: release
  };
  function boot() { document.querySelectorAll('[data-om]').forEach(init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  document.addEventListener('shopify:section:load', boot);
})();
