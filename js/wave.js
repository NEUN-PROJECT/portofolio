/* =========================================================
   ASCII frequency wave for the Freakuensi project card.
   A mirrored equalizer made of characters; the pointer
   boosts the bars near it.
   ========================================================= */
(function () {
  'use strict';

  var canvas = document.getElementById('wave');
  if (!canvas || !canvas.getContext) return;

  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var W = 0, H = 0, cols = 0, rows = 0, cw = 8, chh = 14, fontSize = 12;
  var px = -1; // pointer x as 0..1 across the canvas

  function resize() {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    W = rect.width; H = rect.height;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fontSize = W < 480 ? 10 : 12;
    cw = fontSize * 0.62;
    chh = fontSize * 1.25;
    cols = Math.floor(W / cw);
    rows = Math.floor(H / chh);
    if (reduce) draw(2);
  }

  canvas.addEventListener('pointermove', function (e) {
    var r = canvas.getBoundingClientRect();
    px = (e.clientX - r.left) / r.width;
  }, { passive: true });
  canvas.addEventListener('pointerleave', function () { px = -1; });

  function lerp(a, b, t) { return a + (b - a) * t; }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.font = fontSize + 'px "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    var mid = rows / 2;
    for (var c = 0; c < cols; c++) {
      var u = c / (cols - 1 || 1);
      // two travelling sines multiplied → organic envelope
      var a = Math.sin(c * 0.21 + t * 1.7) * 0.5 + 0.5;
      var b = Math.sin(c * 0.067 - t * 0.9 + 1.3) * 0.5 + 0.5;
      var n = Math.sin(c * 0.9 + t * 4.2) * 0.12 + 0.88;
      var amp = a * (0.35 + 0.65 * b) * n;

      if (px >= 0) {
        var d = Math.abs(u - px);
        amp += Math.max(0, 0.55 - d * 3.2);
      }
      amp = Math.min(1, amp);

      var h = amp * (mid - 0.5);
      var rr = lerp(112, 84, u) | 0, gg = lerp(80, 150, u) | 0, bb = lerp(240, 255, u) | 0;

      for (var r = 0; r < rows; r++) {
        var dist = Math.abs(r + 0.5 - mid);
        if (dist > h) continue;
        var edge = h - dist;
        var ch, alpha;
        if (edge < 1) { ch = '+'; alpha = 0.95; }
        else if (edge < 2.2) { ch = ':'; alpha = 0.7; }
        else { ch = '.'; alpha = 0.4; }
        ctx.fillStyle = 'rgba(' + rr + ',' + gg + ',' + bb + ',' + alpha + ')';
        ctx.fillText(ch, c * cw + cw / 2, r * chh + chh / 2);
      }
    }
  }

  var visible = false, rafId = 0, t0 = performance.now();
  function loop(now) {
    rafId = 0;
    if (!visible || document.hidden) return;
    draw((now - t0) / 1000);
    rafId = requestAnimationFrame(loop);
  }
  function start() { if (!rafId && !reduce) rafId = requestAnimationFrame(loop); }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) start();
    }, { threshold: 0 }).observe(canvas);
  } else { visible = true; start(); }

  document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });

  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 120); });

  resize();
})();
