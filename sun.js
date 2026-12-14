/* Hero sun: a rising sphere of glitter and drifting sparkles, drawn on a canvas.
   Colors come from the CSS tokens (--peach, --white, --peach-dark), nothing is hard-coded.
   Respects prefers-reduced-motion (one still frame) and pauses when off-screen or in a background tab. */
(function () {
  var canvas = document.getElementById('sun');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function token(name) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    if (v.charAt(0) === '#') v = v.slice(1);
    if (v.length === 3) v = v.replace(/./g, '$&$&');
    return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
  }
  var YELLOW = token('--peach'), WHITE = token('--white'), AMBER = token('--peach-dark');
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  var W = 0, H = 0, dpr = 1, R = 0, cx = 0, cy = 0;
  var GRAINS = 3400, SPARKS = 620;
  var grains = [], sparks = [];
  var golden = Math.PI * (3 - Math.sqrt(5));
  for (var i = 0; i < GRAINS; i++) {
    var y = 1 - (i / (GRAINS - 1)) * 2, r = Math.sqrt(1 - y * y), th = golden * i;
    grains.push({ x: Math.cos(th) * r, y: y, z: Math.sin(th) * r, s: 0.9 + Math.random() * 1.9, p: Math.random() * 6.28, f: 0.8 + Math.random() * 2.6, k: Math.random() });
  }
  function spark(first) {
    var a = Math.random() * Math.PI * 2, d = 1.02 + Math.random() * 0.75;
    return { a: a, d: d, rise: first ? Math.random() : 0, v: 0.03 + Math.random() * 0.07, s: 0.5 + Math.random() * 1.6, p: Math.random() * 6.28, f: 1 + Math.random() * 3, k: Math.random() };
  }
  for (var j = 0; j < SPARKS; j++) sparks.push(spark(true));

  function resize() {
    var b = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = b.width; H = b.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = Math.min(W * (W < 640 ? 0.42 : 0.26), H * 0.34);
    cx = W / 2; cy = H * 0.46;
  }

  var start = null, running = false, raf = 0;
  function ease(t) { return 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3); }

  function frame(now) {
    if (start === null) start = now;
    var t = (now - start) / 1000;
    var rise = still ? 1 : ease(t / 2.6);
    var oy = (1 - rise) * R * 1.1;
    var spin = still ? 0.6 : t * 0.16;
    var cs = Math.cos(spin), sn = Math.sin(spin);
    ctx.clearRect(0, 0, W, H);

    // soft glow behind the sphere
    var g = ctx.createRadialGradient(cx, cy + oy, R * 0.2, cx, cy + oy, R * 2.1);
    g.addColorStop(0, rgba(WHITE, 0.9)); g.addColorStop(0.4, rgba(WHITE, 0.45)); g.addColorStop(1, rgba(WHITE, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // translucent body
    var b = ctx.createRadialGradient(cx - R * 0.25, cy + oy - R * 0.3, R * 0.1, cx, cy + oy, R);
    b.addColorStop(0, rgba(WHITE, 0.9)); b.addColorStop(0.65, rgba(YELLOW, 0.55)); b.addColorStop(1, rgba(WHITE, 0.5));
    ctx.fillStyle = b; ctx.beginPath(); ctx.arc(cx, cy + oy, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rgba(WHITE, 0.8); ctx.lineWidth = 2; ctx.stroke();

    // glitter on the sphere (back half dimmer, like a translucent shell)
    for (var i = 0; i < grains.length; i++) {
      var p = grains[i];
      var x = p.x * cs + p.z * sn, z = -p.x * sn + p.z * cs;
      var tw = still ? 0.8 : 0.55 + 0.45 * Math.sin(t * p.f + p.p);
      var depth = z > 0 ? 1 : 0.35;
      var a = tw * depth * (0.45 + 0.55 * (0.5 + 0.5 * z));
      ctx.fillStyle = rgba(p.k < 0.5 ? WHITE : (p.k < 0.92 ? YELLOW : AMBER), Math.min(1, a * (p.k < 0.92 ? 1.25 : 0.55)));
      var sz = p.s * (0.7 + 0.3 * (0.5 + 0.5 * z));
      ctx.fillRect(cx + x * R - sz / 2, cy + oy + p.y * R - sz / 2, sz, sz);
    }

    // sparkles drifting up around the sphere
    for (var k = 0; k < sparks.length; k++) {
      var s = sparks[k];
      if (!still) { s.rise += s.v / 60; if (s.rise > 1) { sparks[k] = s = spark(false); } }
      var rr = R * (s.d + s.rise * 0.55);
      var sx = cx + Math.cos(s.a) * rr, sy = cy + oy - Math.abs(Math.sin(s.a)) * rr;
      var fade = Math.sin(Math.min(Math.max(s.rise, 0), 1) * Math.PI);
      var al = (still ? 0.7 : 0.5 + 0.5 * Math.sin(t * s.f + s.p)) * fade * rise;
      ctx.fillStyle = rgba(s.k < 0.6 ? WHITE : YELLOW, al);
      ctx.fillRect(sx, sy, s.s, s.s);
    }
    if (running && !still) raf = requestAnimationFrame(frame);
  }

  function play() { if (still || running) return; running = true; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  resize();
  window.addEventListener('resize', function () { resize(); if (still) frame(0); });
  if (still) { frame(0); return; }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { e[0].isIntersecting ? play() : stop(); }).observe(canvas);
  } else { play(); }
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : play(); });
})();
