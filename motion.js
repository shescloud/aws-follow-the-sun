/* Follow the Sun, motion layer.
   Progressive enhancement: the page is fully readable without this file. The <html class="js"> flag is set in the head;
   only elements tagged here start hidden, so a script failure never leaves content invisible.
   Respects prefers-reduced-motion (nothing is hidden, nothing moves). */
(function () {
  var root = document.documentElement;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) { root.classList.remove('js'); return; }

  /* ---- 0. Carousels: the roles and "what to expect" grids become a slow, endless, draggable strip ----
     Native overflow scrolling (so touch, trackpad and shift+wheel just work) plus an rAF loop that drifts the strip.
     The set of cards is cloned twice and scrollLeft is wrapped, so the loop has no seam.
     Pauses on hover, focus, touch and for a moment after any manual scroll; a pause button covers WCAG 2.2.2.
     Without this script (or with reduced motion) the original grids stay as they are. */
  var SPEED = 38; // px per second
  var LABELS = {
    en: { prev: 'Previous', next: 'Next', pause: 'Pause', play: 'Play' },
    pt: { prev: 'Anterior', next: 'Próximo', pause: 'Pausar', play: 'Reproduzir' },
    es: { prev: 'Anterior', next: 'Siguiente', pause: 'Pausar', play: 'Reproducir' }
  };
  function lbl(k) { var l = (root.lang || 'en').slice(0, 2); return (LABELS[l] || LABELS.en)[k]; }
  var ICON = {
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>'
  };
  var carousels = [];

  function makeBtn(cls, key) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'carousel__btn ' + cls;
    b.innerHTML = ICON[key];
    return b;
  }

  function buildCarousel(track) {
    var items = Array.prototype.slice.call(track.children);
    if (items.length < 3) return;
    var wrap = document.createElement('div');
    var view = document.createElement('div');
    var ctrl = document.createElement('div');
    wrap.className = 'carousel';
    wrap.setAttribute('aria-roledescription', 'carousel');
    view.className = 'carousel__viewport';
    ctrl.className = 'carousel__controls';
    track.parentNode.insertBefore(wrap, track);
    view.appendChild(track);
    wrap.appendChild(view);
    wrap.appendChild(ctrl);
    track.classList.add('is-carousel');
    for (var c = 0; c < 2; c++) {
      items.forEach(function (it) {
        var k = it.cloneNode(true);
        k.setAttribute('aria-hidden', 'true');
        k.setAttribute('inert', '');
        track.appendChild(k);
      });
    }

    var prev = makeBtn('carousel__btn--prev', 'prev');
    var toggle = makeBtn('carousel__btn--toggle', 'pause');
    var next = makeBtn('carousel__btn--next', 'next');
    ctrl.appendChild(prev); ctrl.appendChild(toggle); ctrl.appendChild(next);

    var s = { view: view, track: track, n: items.length, pos: 0, setW: 0, step: 0, playing: true,
              hover: false, focus: false, touching: false, visible: false, boost: 0, lastUser: 0, writing: false, idle: 0 };
    carousels.push(s);

    function wrapPos(v) {
      var w = s.setW;
      if (!w) return v;
      while (v >= 2 * w) v -= w;
      while (v < w) v += w;
      return v;
    }
    function write(p) { s.pos = p; s.writing = true; view.scrollLeft = p; }
    function measure() {
      var a = track.children[0], b = track.children[s.n];
      if (!a || !b) return;
      var old = s.setW;
      s.setW = b.offsetLeft - a.offsetLeft;
      s.step = track.children[1].offsetLeft - a.offsetLeft;
      if (!s.setW) return;
      write(old ? wrapPos(s.pos * (s.setW / old)) : s.setW);
    }
    function labels() {
      prev.setAttribute('aria-label', lbl('prev'));
      next.setAttribute('aria-label', lbl('next'));
      var key = s.playing ? 'pause' : 'play';
      toggle.innerHTML = ICON[key];
      toggle.setAttribute('aria-label', lbl(key));
      toggle.setAttribute('aria-pressed', s.playing ? 'false' : 'true');
    }
    labels();
    new MutationObserver(labels).observe(root, { attributes: true, attributeFilter: ['lang'] });

    function nudge(dir) { s.boost += dir * s.step; s.lastUser = performance.now(); }
    prev.addEventListener('click', function () { nudge(-1); });
    next.addEventListener('click', function () { nudge(1); });
    toggle.addEventListener('click', function () { s.playing = !s.playing; labels(); });

    view.addEventListener('scroll', function () {
      if (s.writing && Math.abs(view.scrollLeft - s.pos) < 1.5) { s.writing = false; return; }
      s.writing = false;
      s.lastUser = performance.now();
      s.pos = view.scrollLeft;
      clearTimeout(s.idle);
      s.idle = setTimeout(function () {
        var p = wrapPos(view.scrollLeft);
        if (Math.abs(p - view.scrollLeft) > 0.5) write(p); else s.pos = p;
      }, 180);
    }, { passive: true });
    wrap.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') s.hover = true; });
    wrap.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') s.hover = false; });
    wrap.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') s.touching = true; });
    ['pointerup', 'pointercancel'].forEach(function (ev) {
      wrap.addEventListener(ev, function () { s.touching = false; s.lastUser = performance.now(); });
    });
    wrap.addEventListener('focusin', function () { s.focus = true; });
    wrap.addEventListener('focusout', function () { s.focus = false; });

    new IntersectionObserver(function (es) { s.visible = es[0].isIntersecting; }, { rootMargin: '100px' }).observe(wrap);
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(track); else measure();
    s.wrap = wrap;
  }

  document.querySelectorAll('.roles, .expect__grid').forEach(buildCarousel);

  if (carousels.length) {
    var last = performance.now();
    (function tick(now) {
      var dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      carousels.forEach(function (s) {
        if (!s.visible || !s.setW) return;
        var held = s.hover || s.focus || s.touching || (now - s.lastUser < 2500);
        var d = 0;
        if (s.playing && !held) d += SPEED * dt;
        if (Math.abs(s.boost) > 0.5) {
          var m = s.boost * (1 - Math.exp(-dt / 0.14));
          s.boost -= m;
          d += m;
        } else { s.boost = 0; }
        if (!d) return;
        var w = s.setW, v = s.pos + d;
        while (v >= 2 * w) v -= w;
        while (v < w) v += w;
        s.pos = v; s.writing = true; s.view.scrollLeft = v;
      });
      requestAnimationFrame(tick);
    })(last);
  }

  /* ---- 1. Scroll reveals: tag, number siblings for the stagger, observe ---- */
  var GROUPS = [
    '.section__header > *', '.tz-picker', '.journey > .stop', '.journey__note', '.carousel',
    '.calls > .card', '.about__text > p', '.info__grid > .card',
    '.allies__text > *', '.founders > .founder', '.organizers__note', '.organizers__actions',
    '.join__intro', '.interest-form', '.section__cta', '.footer__inner > *', '.art'
  ];
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

  GROUPS.forEach(function (sel) {
    var seen = new Map();
    document.querySelectorAll(sel).forEach(function (el) {
      var n = seen.get(el.parentNode) || 0;
      seen.set(el.parentNode, n + 1);
      el.setAttribute('data-r', '');
      el.style.setProperty('--i', Math.min(n, 6));
      io.observe(el);
    });
  });

  /* ---- 2. Hero entrance: stagger the copy in on load ---- */
  document.querySelectorAll('.hero__copy > *').forEach(function (el, i) {
    el.setAttribute('data-r', '');
    el.style.setProperty('--i', i);
    el.style.setProperty('--d', '150ms');
    requestAnimationFrame(function () { el.classList.add('is-in'); });
  });

  /* ---- 3. Smoothed scroll-linked values ----
     Scroll and pointer only set TARGETS; one rAF loop eases the current values toward them (lerp),
     so the progress bar, hero parallax and botanical drift glide instead of stepping with the wheel.
     The loop sleeps as soon as everything has settled. */
  var hero = document.getElementById('hero');
  var bar = document.getElementById('progress');
  var nav = document.getElementById('nav');
  var mobileMenu = document.getElementById('mobileMenu');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function clamp(v, a, b) { return Math.min(Math.max(v, a), b); }

  var KEYS = ['sp', 'hp', 'mx', 'my'];
  var cur = { sp: 0, hp: 0, mx: 0, my: 0 }, tgt = { sp: 0, hp: 0, mx: 0, my: 0 };
  var arts = Array.prototype.map.call(document.querySelectorAll('.art'), function (el) {
    return { el: el, sec: el.closest('section, header') || el.parentNode, c: 0, t: 0 };
  });
  var raf = 0, lastY = window.pageYOffset, ticking = false;

  function step() {
    raf = 0;
    var busy = false;
    KEYS.forEach(function (k) {
      var d = tgt[k] - cur[k];
      if (Math.abs(d) < 0.0005) { cur[k] = tgt[k]; } else { cur[k] += d * 0.12; busy = true; }
    });
    arts.forEach(function (a) {
      var d = a.t - a.c;
      if (Math.abs(d) < 0.05) { a.c = a.t; } else { a.c += d * 0.12; busy = true; }
      a.el.style.setProperty('--py', a.c.toFixed(2));
    });
    if (bar) bar.style.setProperty('--sp', cur.sp.toFixed(4));
    if (hero) {
      hero.style.setProperty('--hp', cur.hp.toFixed(4));
      hero.style.setProperty('--mx', cur.mx.toFixed(4));
      hero.style.setProperty('--my', cur.my.toFixed(4));
    }
    if (busy) raf = requestAnimationFrame(step);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(step); }

  function readScroll() {
    var y = window.pageYOffset, vh = window.innerHeight;
    var max = document.documentElement.scrollHeight - vh;
    tgt.sp = max > 0 ? y / max : 0;
    tgt.hp = hero ? clamp(y / (hero.offsetHeight || 1), 0, 1) : 0;
    arts.forEach(function (a) {
      var r = a.sec.getBoundingClientRect();
      a.t = clamp((r.top + r.height / 2 - vh / 2) * 0.1, -80, 80);
    });
    /* Nav tucks away while reading down, returns the moment you scroll up */
    var dy = y - lastY;
    if (Math.abs(dy) > 6) {
      var menuOpen = mobileMenu && mobileMenu.classList.contains('open');
      if (nav) nav.classList.toggle('is-hidden', dy > 0 && y > 240 && !menuOpen);
      lastY = y;
    }
    kick();
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; readScroll(); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  readScroll();

  /* ---- 4. Pointer layer (mouse only): hero depth, card spotlight, magnetic buttons ---- */
  if (fine) {
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      if (hero && window.pageYOffset < hero.offsetHeight) {
        tgt.mx = (e.clientX / window.innerWidth - 0.5) * 2;
        tgt.my = (e.clientY / window.innerHeight - 0.5) * 2;
        kick();
      }
      var t = e.target;
      if (!t || !t.closest) return;
      var c = t.closest('.card, .role, .stop');
      if (c) {
        var cr = c.getBoundingClientRect();
        c.style.setProperty('--gx', (e.clientX - cr.left).toFixed(0) + 'px');
        c.style.setProperty('--gy', (e.clientY - cr.top).toFixed(0) + 'px');
      }
      var b = t.closest('.btn');
      if (b && !b.disabled && !b.hasAttribute('data-r')) {
        var br = b.getBoundingClientRect();
        b.style.translate = ((e.clientX - br.left - br.width / 2) * 0.16).toFixed(1) + 'px ' + ((e.clientY - br.top - br.height / 2) * 0.28).toFixed(1) + 'px';
      }
    }, { passive: true });
    document.addEventListener('pointerout', function (e) {
      var b = e.target.closest && e.target.closest('.btn');
      if (b && !b.contains(e.relatedTarget)) b.style.translate = '';
    });
    document.addEventListener('pointerleave', function () { tgt.mx = 0; tgt.my = 0; kick(); });
  }

  /* ---- 5. Scroll-spy: underline the nav link of the section in view ---- */
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var link = document.querySelector('.nav__links a[href="#' + e.target.id + '"]');
      if (link) link.classList.toggle('is-active', e.isIntersecting);
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['path', 'show-up', 'about', 'org'].forEach(function (id) {
    var s = document.getElementById(id);
    if (s) spy.observe(s);
  });

  /* ---- 6. Countdown: a small tick whenever a digit changes ---- */
  ['cd-days', 'cd-hours', 'cd-mins', 'cd-secs'].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    var last = el.textContent;
    new MutationObserver(function () {
      if (el.textContent === last) return;
      last = el.textContent;
      el.classList.remove('tick');
      void el.offsetWidth;
      el.classList.add('tick');
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });
})();
