/* =========================================================
   Page behaviour: typewriter card, scroll reveal, counters,
   nav state, mobile menu, text scramble, glow-follow boxes.
   ========================================================= */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- footer year ---------- */
  var yr = $('#year');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- hero typewriter ---------- */
  function typewriter(root, speed, delay) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; }
    });
    var items = [], n, total = 0;
    while ((n = walker.nextNode())) {
      items.push({ node: n, text: n.nodeValue });
      total += n.nodeValue.length;
      n.nodeValue = '';
    }
    if (!items.length) return;

    var caret = document.createElement('span');
    caret.className = 'caret';
    caret.setAttribute('aria-hidden', 'true');
    root.appendChild(caret);

    var start = performance.now() + delay;

    function tick(now) {
      var count = Math.max(0, Math.floor((now - start) / speed));
      var left = Math.min(count, total);
      var last = items[0];
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var take = Math.max(0, Math.min(it.text.length, left));
        it.node.nodeValue = it.text.slice(0, take);
        left -= take;
        if (take > 0) last = it;
        if (left <= 0 && take < it.text.length) break;
      }
      if (last.node.parentNode) last.node.parentNode.insertBefore(caret, last.node.nextSibling);

      if (count < total) requestAnimationFrame(tick);
      else root.style.minHeight = '';
    }
    requestAnimationFrame(tick);
  }

  var card = $('#heroCard');
  if (card && !reduce) {
    card.style.minHeight = card.offsetHeight + 'px'; // avoid layout jump while typing
    typewriter(card, 26, 1000);
  }

  /* ---------- reveal on scroll ---------- */
  var quote = $('#quote');
  if (quote) {
    var words = quote.textContent.trim().split(/\s+/);
    quote.textContent = '';
    words.forEach(function (w, i) {
      var s = document.createElement('span');
      s.className = 'w';
      s.style.setProperty('--i', i);
      s.textContent = w + (i < words.length - 1 ? ' ' : '');
      quote.appendChild(s);
    });
    quote.setAttribute('aria-label', words.join(' '));
  }

  function runCounter(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (isNaN(target)) return;
    if (reduce) { el.textContent = target; return; }
    var dur = 1400, t0 = performance.now();
    var base = el.hasAttribute('data-plain') ? Math.max(0, target - 60) : 0;
    (function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(base + (target - base) * e);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  var revealTargets = $$('.reveal').concat(quote ? [quote] : []);
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        $$('[data-count]', e.target).forEach(runCounter);
        var kids = $$(':scope > *', e.target);
        kids.forEach(function (k, i) { k.style.setProperty('--i', i); });
        io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealTargets.forEach(function (el) { io.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add('in'); });
    $$('[data-count]').forEach(runCounter);
  }

  /* ---------- header: scrolled state + progress bar ---------- */
  var header = $('#header');
  var bar = $('#progress');
  var orb = $('#orb');
  var ticking = false;

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (header) header.classList.toggle('scrolled', y > 12);
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    if (orb) orb.style.transform = 'translateY(' + (y * 0.12) + 'px)';
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- active nav link ---------- */
  var navLinks = $$('.nav a[href^="#"]');
  var map = {};
  navLinks.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });

  // sections that are not in the nav inherit the previous nav item
  var ownerOf = { education: 'experience', interests: 'skills', values: 'skills', philosophy: 'skills' };

  if ('IntersectionObserver' in window) {
    var sections = $$('main section[id]');
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = ownerOf[e.target.id] || e.target.id;
        if (!map[id]) return;
        navLinks.forEach(function (a) { a.classList.remove('active'); });
        map[id].classList.add('active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { so.observe(s); });
  }

  /* ---------- mobile menu ---------- */
  var menuBtn = $('#menuBtn');
  var nav = $('#nav');

  function setMenu(open) {
    if (!menuBtn || !nav) return;
    nav.classList.toggle('open', open);
    header.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'close' : 'menu';
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 860) setMenu(false); });
  }

  /* ---------- text scramble on hover ---------- */
  var GLYPHS = '01<>/_+*#:.';
  function scramble(el) {
    if (!el.dataset.text) el.dataset.text = el.textContent;
    var finalText = el.dataset.text;
    var frame = 0, total = 10;
    clearInterval(el._t);
    el._t = setInterval(function () {
      frame++;
      var cut = (frame / total) * finalText.length;
      var out = '';
      for (var i = 0; i < finalText.length; i++) {
        var ch = finalText[i];
        out += (i < cut || ch === ' ') ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (frame >= total) { clearInterval(el._t); el.textContent = finalText; }
    }, 30);
  }
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    $$('[data-scramble]').forEach(function (el) {
      el.addEventListener('mouseenter', function () { scramble(el); });
    });
  }

  /* ---------- glow that follows the pointer inside boxes ---------- */
  if (window.matchMedia('(hover: hover)').matches) {
    $$('.box').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        b.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
      b.addEventListener('pointerleave', function () {
        b.style.removeProperty('--mx');
        b.style.removeProperty('--my');
      });
    });
  }

  /* ---------- contact links from config ---------- */
  var cfg = (window.SITE_CONFIG && window.SITE_CONFIG.contact) || {};
  var holder = $('#contactLinks');
  if (holder) {
    var defs = [
      ['email', 'email', function (v) { return 'mailto:' + v; }, function (v) { return v; }],
      ['linkedin', 'linkedin', function (v) { return v; }, function () { return 'linkedin'; }],
      ['github', 'github', function (v) { return v; }, function () { return 'github'; }],
      ['instagram', 'instagram', function (v) { return v; }, function () { return 'instagram'; }]
    ];
    var first = holder.firstElementChild;
    defs.forEach(function (d) {
      var v = (cfg[d[0]] || '').trim();
      if (!v) return;
      var a = document.createElement('a');
      a.className = 'btn';
      a.href = d[2](v);
      a.textContent = d[3](v) + (d[0] === 'email' ? '' : ' ↗');
      if (d[0] !== 'email') { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      holder.insertBefore(a, first);
    });
  }
})();
