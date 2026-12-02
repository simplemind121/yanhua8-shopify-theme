(function () {
  var cfg = document.querySelector('[data-om-festive]');
  if (!cfg) return;
  var d = cfg.dataset;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seed = 7;
  function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  function tree(x, base, h, fill) {
    var w = h * 0.55;
    var out = '';
    for (var t = 0; t < 3; t++) {
      var top = base - h + t * h * 0.28;
      var bot = base - h * 0.05 - (2 - t) * h * 0.22;
      var half = w * (0.45 + t * 0.2);
      out += '<polygon points="' + x.toFixed(1) + ',' + top.toFixed(1) + ' ' + (x - half).toFixed(1) + ',' + bot.toFixed(1) + ' ' + (x + half).toFixed(1) + ',' + bot.toFixed(1) + '" fill="' + fill + '"/>';
    }
    out += '<rect x="' + (x - 1.2).toFixed(1) + '" y="' + (base - h * 0.06).toFixed(1) + '" width="2.4" height="' + (h * 0.06 + 1).toFixed(1) + '" fill="#0a1f19"/>';
    return out;
  }
  function cap(x, base, h) {
    return '<polygon points="' + x.toFixed(1) + ',' + (base - h).toFixed(1) + ' ' + (x - h * 0.08).toFixed(1) + ',' + (base - h * 0.86).toFixed(1) + ' ' + (x + h * 0.08).toFixed(1) + ',' + (base - h * 0.86).toFixed(1) + '" fill="#f4efe6" opacity=".85"/>';
  }
  function lightsOn(x, base, h, n) {
    var s = '';
    for (var k = 0; k < n; k++) {
      var ly = base - h * (0.2 + 0.22 * (k % 3));
      var lx = x + (rnd() - 0.5) * h * 0.4 * (1 - (k % 3) * 0.25);
      s += '<circle class="om-light" cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="1.3" style="animation-delay:' + (rnd() * 2.4).toFixed(2) + 's"/>';
    }
    return s;
  }
  var PINE_DEFS = '<linearGradient id="omPineF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a6e52"/><stop offset="1" stop-color="#0a2a20"/></linearGradient>' +
    '<linearGradient id="omPineB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d4d3c"/><stop offset="1" stop-color="#0a1f19"/></linearGradient>';
  function treesSvg() {
    var W = 400, H = 70, back = '', front = '', lights = '', caps = '';
    seed = 7;
    for (var i = 0; i < 16; i++) back += tree(i * 27 + rnd() * 10 - 5, H, (30 + rnd() * 22) * 0.85, 'url(#omPineB)');
    for (var j = 0; j < 11; j++) {
      var x = j * 40 + rnd() * 14;
      var h = 34 + rnd() * 30;
      front += tree(x, H, h, 'url(#omPineF)');
      caps += cap(x, H, h);
      lights += lightsOn(x, H, h, 3);
    }
    return '<svg class="om-deco om-deco--trees" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">' +
      '<defs>' + PINE_DEFS + '</defs><g opacity=".7">' + back + '</g><g>' + front + '</g><g>' + caps + '</g><g fill="#ffe7a8">' + lights + '</g></svg>';
  }
  function ornament(cx, len, r, grad, delay) {
    return '<g class="om-orn" style="transform-origin:' + cx + 'px 0;animation-delay:' + delay + 's">' +
      '<line x1="' + cx + '" y1="0" x2="' + cx + '" y2="' + len + '" stroke="#e8c27a" stroke-width=".8"/>' +
      '<rect x="' + (cx - 3) + '" y="' + (len - 1) + '" width="6" height="4" rx="1" fill="#e8c27a"/>' +
      '<circle cx="' + cx + '" cy="' + (len + 3 + r) + '" r="' + r + '" fill="url(#' + grad + ')"/>' +
      '<ellipse cx="' + (cx - r * 0.35) + '" cy="' + (len + 3 + r * 0.6) + '" rx="' + (r * 0.28) + '" ry="' + (r * 0.16) + '" fill="#fff" opacity=".55"/></g>';
  }
  function ornamentsSvg() {
    return '<svg class="om-deco om-deco--orn" viewBox="0 0 120 112" aria-hidden="true" focusable="false"><defs>' +
      '<radialGradient id="omBallR" cx=".35" cy=".35" r=".75"><stop offset="0" stop-color="#ff9aa8"/><stop offset=".4" stop-color="#c8102e"/><stop offset="1" stop-color="#3d040d"/></radialGradient>' +
      '<radialGradient id="omBallG" cx=".35" cy=".35" r=".75"><stop offset="0" stop-color="#fff6d2"/><stop offset=".45" stop-color="#e8c27a"/><stop offset="1" stop-color="#5e3d0c"/></radialGradient></defs>' +
      ornament(28, 48, 11, 'omBallR', 0) + ornament(62, 24, 8, 'omBallG', -1.4) + ornament(94, 66, 13, 'omBallR', -2.6) + '</svg>';
  }
  function ridge(W, H, base, amp, n, s, smooth) {
    seed = s;
    var pts = [[0, base - amp * 0.3]];
    for (var i = 1; i <= n; i++) {
      var x = i * W / n;
      pts.push([x - W / n * 0.5, base - amp * (0.4 + rnd() * 0.6)]);
      pts.push([x, base - amp * rnd() * (smooth ? 0.45 : 0.25)]);
    }
    var line = 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L');
    return { fill: line + ' L' + W + ' ' + H + ' L0 ' + H + ' Z', line: line };
  }
  function sceneHtml() {
    var far = ridge(800, 200, 150, 120, 7, 11, true);
    var mid = ridge(800, 200, 160, 95, 10, 23, false);
    seed = 41;
    var back = '', front = '', caps = '', lights = '';
    for (var i = 0; i < 34; i++) back += tree(i * 24 + rnd() * 10 - 5, 120, 38 + rnd() * 32, 'url(#omSPineB)');
    for (var j = 0; j < 22; j++) {
      var x = j * 37 + rnd() * 16;
      var h = 58 + rnd() * 52;
      front += tree(x, 120, h, 'url(#omSPineF)');
      caps += cap(x, 120, h);
      if (rnd() > 0.45) lights += lightsOn(x, 120, h, 2);
    }
    return '<div class="om-scene" aria-hidden="true">' +
      '<div class="om-scene__moon"></div>' +
      '<div class="om-sky"></div>' +
      '<svg class="om-scene__layer om-scene__far" viewBox="0 0 800 200" preserveAspectRatio="xMidYMax slice" focusable="false">' +
        '<defs><linearGradient id="omFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1424"/><stop offset="1" stop-color="#1a0810"/></linearGradient></defs>' +
        '<path d="' + far.fill + '" fill="url(#omFar)"/><path d="' + far.line + '" fill="none" stroke="#f4efe6" stroke-opacity=".12" stroke-width="1"/></svg>' +
      '<svg class="om-scene__layer om-scene__mid" viewBox="0 0 800 200" preserveAspectRatio="xMidYMax slice" focusable="false">' +
        '<defs><linearGradient id="omMid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a0f1b"/><stop offset="1" stop-color="#14060b"/></linearGradient></defs>' +
        '<path d="' + mid.fill + '" fill="url(#omMid)"/><path d="' + mid.line + '" fill="none" stroke="#f4efe6" stroke-opacity=".32" stroke-width="1.4" stroke-linejoin="round"/></svg>' +
      '<svg class="om-scene__layer om-scene__forest" viewBox="0 0 800 120" preserveAspectRatio="xMidYMax slice" focusable="false">' +
        '<defs><linearGradient id="omSPineF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#235c45"/><stop offset="1" stop-color="#071a13"/></linearGradient>' +
        '<linearGradient id="omSPineB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#163d30"/><stop offset="1" stop-color="#08140f"/></linearGradient></defs>' +
        '<g opacity=".75">' + back + '</g><g>' + front + '</g><g>' + caps + '</g><g fill="#ffe7a8">' + lights + '</g></svg>' +
      '</div>';
  }
  function parallax(scene) {
    if (reduce) return;
    var moon = scene.querySelector('.om-scene__moon');
    var far = scene.querySelector('.om-scene__far');
    var mid = scene.querySelector('.om-scene__mid');
    var forest = scene.querySelector('.om-scene__forest');
    var ticking = false;
    function update() {
      ticking = false;
      var y = window.scrollY || window.pageYOffset || 0;
      moon.style.transform = 'translate3d(0,' + Math.min(30, y * 0.01).toFixed(1) + 'px,0)';
      far.style.transform = 'translate3d(0,' + Math.min(36, y * 0.012).toFixed(1) + 'px,0)';
      mid.style.transform = 'translate3d(0,' + Math.min(18, y * 0.006).toFixed(1) + 'px,0)';
      forest.style.transform = 'translate3d(0,' + (-Math.min(70, y * 0.03)).toFixed(1) + 'px,0)';
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }
  function fireworks(scene) {
    if (reduce || d.sky !== 'true') return;
    var sky = scene.querySelector('.om-sky');
    if (!sky) return;
    function burst() {
      if (document.hidden) return;
      var fw = document.createElement('div');
      fw.className = 'om-fw ' + (Math.random() < 0.62 ? 'om-fw--gold' : 'om-fw--rose');
      fw.style.left = (12 + Math.random() * 76).toFixed(1) + '%';
      fw.style.top = (8 + Math.random() * 30).toFixed(1) + '%';
      var size = 0.7 + Math.random() * 0.6;
      fw.style.setProperty('--s', size.toFixed(2));
      var rays = '';
      for (var i = 0; i < 18; i++) rays += '<i style="transform:rotate(' + (i * 20) + 'deg)"></i>';
      fw.innerHTML = rays;
      sky.appendChild(fw);
      setTimeout(function () { fw.remove(); }, 2200);
    }
    setTimeout(burst, 1200);
    setInterval(burst, 4600);
  }
  function decorate() {
    document.querySelectorAll('.om-banner').forEach(function (b) {
      if (b.querySelector('.om-deco')) return;
      if (d.trees === 'true') b.insertAdjacentHTML('beforeend', treesSvg());
      if (d.ornaments === 'true') b.insertAdjacentHTML('beforeend', ornamentsSvg());
    });
    document.querySelectorAll('.om').forEach(function (om) {
      if (d.titlesnow === 'true') om.classList.add('om-snowy');
      if (d.scene === 'true' && !om.querySelector(':scope > .om-scene')) {
        om.insertAdjacentHTML('afterbegin', sceneHtml());
        var scene = om.querySelector(':scope > .om-scene');
        parallax(scene);
        fireworks(scene);
      }
    });
  }
  function snow() {
    if (reduce || d.snow !== 'true' || document.querySelector('.om-snow')) return;
    var c = document.createElement('canvas');
    c.className = 'om-snow';
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    var ctx = c.getContext && c.getContext('2d');
    if (!ctx) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = 0, H = 0, flakes = [], run = true;
    var n = Math.max(10, Math.min(80, Number(d.amount) || 36));
    function size() {
      W = window.innerWidth; H = window.innerHeight;
      c.width = W * dpr; c.height = H * dpr;
      c.style.width = W + 'px'; c.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function make(y) {
      var r = 0.6 + Math.random() * 1.9;
      return { x: Math.random() * W, y: y == null ? Math.random() * H : y, r: r, v: 0.25 + r * 0.32, a: Math.random() * 6.28, s: 0.004 + Math.random() * 0.01, o: 0.35 + Math.random() * 0.5 };
    }
    size();
    for (var i = 0; i < n; i++) flakes.push(make());
    window.addEventListener('resize', size);
    document.addEventListener('visibilitychange', function () {
      run = !document.hidden;
      if (run) requestAnimationFrame(tick);
    });
    function tick() {
      if (!run) return;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.a += f.s; f.y += f.v; f.x += Math.sin(f.a) * 0.35;
        if (f.y > H + 4) { flakes[i] = make(-4); continue; }
        if (f.x < -4) f.x = W + 4;
        if (f.x > W + 4) f.x = -4;
        ctx.globalAlpha = f.o;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, 6.283);
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  function boot() { decorate(); snow(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  document.addEventListener('shopify:section:load', decorate);
})();
