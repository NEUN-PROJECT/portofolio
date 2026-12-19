/* =========================================================
   ASCII orb — a fuzzy rotating sphere rendered as characters.
   Shell + dense core + two tilted rings. Reacts to the pointer,
   "pulses" on click/tap, pauses when off-screen.
   ========================================================= */
(function () {
  'use strict';

  var canvas = document.getElementById('orb');
  if (!canvas || !canvas.getContext) return;

  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var CHARS = ['.', ':', '+', '*', '#'];
  var VIOLET = [112, 80, 240];
  var BLUE = [84, 124, 255];
  var WHITE = [236, 240, 255];

  // small seeded RNG so the orb looks the same on every load
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var rand = mulberry32(2025);

  /* ---------- point cloud ---------- */
  var pts = [];

  // 1) fibonacci shell
  (function () {
    var N = 420, ga = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < N; i++) {
      var y = 1 - (i / (N - 1)) * 2;
      var r = Math.sqrt(1 - y * y);
      var th = ga * i;
      pts.push({
        x: Math.cos(th) * r, y: y, z: Math.sin(th) * r,
        rad: 1 + (rand() - 0.5) * 0.18,
        ph: rand() * 6.2832, k: 0
      });
    }
  })();

  // 2) dense core
  (function () {
    for (var i = 0; i < 340; i++) {
      var u = rand() * 2 - 1, th = rand() * 6.2832;
      var r = Math.sqrt(1 - u * u);
      var rad = Math.pow(rand(), 1.8) * 0.5;
      pts.push({
        x: Math.cos(th) * r, y: u, z: Math.sin(th) * r,
        rad: rad, ph: rand() * 6.2832, k: 1
      });
    }
  })();

  // 3) tilted rings
  (function () {
    var rings = [
      { tilt: 0.5, rad: 1.14, n: 70 },
      { tilt: -0.95, rad: 0.84, n: 60 },
      { tilt: 1.45, rad: 1.3, n: 50 }
    ];
    rings.forEach(function (ring) {
      var ct = Math.cos(ring.tilt), st = Math.sin(ring.tilt);
      for (var i = 0; i < ring.n; i++) {
        var a = (i / ring.n) * 6.2832 + (rand() - 0.5) * 0.12;
        var x = Math.cos(a), z = Math.sin(a);
        pts.push({
          x: x, y: -z * st, z: z * ct,
          rad: ring.rad * (1 + (rand() - 0.5) * 0.05),
          ph: rand() * 6.2832, k: 2
        });
      }
    });
  })();

  /* ---------- sizing ---------- */
  var W = 0, H = 0, cols = 0, rows = 0, cw = 8, chh = 14, fontSize = 12, R = 100;
  var grid, tint;

  function resize() {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    W = rect.width; H = rect.height;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    fontSize = Math.max(9, Math.min(13.5, W / 40));
    cw = fontSize * 0.62;
    chh = fontSize * 1.3;
    cols = Math.ceil(W / cw);
    rows = Math.ceil(H / chh);
    grid = new Float32Array(cols * rows);
    tint = new Float32Array(cols * rows);
    R = Math.min(W, H) * 0.4;
    if (reduce) frame(1.4);
  }

  /* ---------- interaction ---------- */
  var mx = 0, my = 0, tx = 0, ty = 0, pulse = 0;

  window.addEventListener('pointermove', function (e) {
    tx = e.clientX / window.innerWidth - 0.5;
    ty = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });

  canvas.addEventListener('pointerdown', function () { pulse = 1; });

  /* ---------- render ---------- */
  function mix(a, b, t) { return a + (b - a) * t; }

  function frame(t) {
    if (!grid) return;
    grid.fill(0);

    mx += (tx - mx) * 0.045;
    my += (ty - my) * 0.045;
    pulse *= 0.94;

    var ry = t * 0.22 + mx * 1.3;
    var rx = 0.38 + my * 0.8;
    var cyaw = Math.cos(ry), syaw = Math.sin(ry);
    var cpit = Math.cos(rx), spit = Math.sin(rx);
    var amp = 0.05 + pulse * 0.2;
    var cx0 = W / 2, cy0 = H / 2;

    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      var wave = 1 + amp * Math.sin(t * 1.3 + p.ph + p.y * 3.2);
      if (p.k === 1) wave += 0.05 * Math.sin(t * 2 + p.ph);
      var s = p.rad * wave;

      var x = p.x * s, y = p.y * s, z = p.z * s;
      // yaw
      var x1 = x * cyaw + z * syaw;
      var z1 = -x * syaw + z * cyaw;
      // pitch
      var y1 = y * cpit - z1 * spit;
      var z2 = y * spit + z1 * cpit;

      var persp = 1 / (1 - z2 * 0.22);
      var sx = cx0 + x1 * R * persp;
      var sy = cy0 + y1 * R * persp;
      var col = (sx / cw) | 0, row = (sy / chh) | 0;
      if (col < 0 || col >= cols || row < 0 || row >= rows) continue;

      var depth = (z2 + 1) / 2;
      var b = 0.12 + depth * depth * 0.62;
      if (p.k === 1) b += 0.36;
      else if (p.k === 2) b += 0.1;
      b *= 0.86 + 0.14 * Math.sin(t * 3 + p.ph * 5);
      if (b > 1) b = 1;

      var idx = row * cols + col;
      if (b > grid[idx]) {
        grid[idx] = b;
        tint[idx] = x1 * 0.5 + 0.5;
      }
    }

    ctx.clearRect(0, 0, W, H);
    ctx.font = fontSize + 'px "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var k = r * cols + c;
        var v = grid[k];
        if (v < 0.13) continue;

        var ci = Math.min(CHARS.length - 1, Math.floor(v * CHARS.length * 0.98));
        var tn = tint[k];
        var br = mix(VIOLET[0], BLUE[0], tn), bg = mix(VIOLET[1], BLUE[1], tn), bb = mix(VIOLET[2], BLUE[2], tn);
        var w = v > 0.62 ? (v - 0.62) / 0.38 : 0;
        w = w * w * (3 - 2 * w);
        var rr = mix(br, WHITE[0], w) | 0;
        var gg = mix(bg, WHITE[1], w) | 0;
        var bl = mix(bb, WHITE[2], w) | 0;
        var a = 0.3 + 0.7 * Math.min(1, v * 1.15);

        ctx.fillStyle = 'rgba(' + rr + ',' + gg + ',' + bl + ',' + a.toFixed(2) + ')';
        ctx.fillText(CHARS[ci], c * cw + cw / 2, r * chh + chh / 2);
      }
    }
  }

  /* ---------- loop (pauses when hidden) ---------- */
  var visible = true, rafId = 0, t0 = performance.now();

  function loop(now) {
    rafId = 0;
    if (!visible || document.hidden) return;
    frame((now - t0) / 1000);
    rafId = requestAnimationFrame(loop);
  }
  function start() { if (!rafId && !reduce) rafId = requestAnimationFrame(loop); }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) start();
    }, { threshold: 0 }).observe(canvas);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });

  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(resize, 120);
  });

  resize();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (reduce) frame(1.4); });
  start();
})();
