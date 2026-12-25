/* The missing page: a saucer lifts the 0 out of 404 and keeps it. Then the saucer is yours: hold to beam, drag to fly, let go to drop.
   Everything is drawn here, on the same black water as the homepage. Nothing moves unless something is happening. */
(function () {
  'use strict';
  var cv = document.getElementById('lost'), g = cv.getContext('2d'); if (!g) return;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var say = document.getElementById('lost-say'), hint = document.getElementById('lost-hint');
  var W = 0, H = 0, S = 1, Y = 0, d = 1, D = 0, t = 0, last = 0, raf = 0, mine = false, down = false, idle = 0, px = 0, py = 0;
  var FONT = '700 200px "Helvetica Neue",Helvetica,Arial,sans-serif', TAU = Math.PI * 2;
  function cl(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function ss(a, b, x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

  /* things that stand on the water. x: across, in units of the digit height, 0 is the middle. y: height of the foot above the water */
  var things = [
    { k: '4', x: -.80, home: -.80 }, { k: '0', x: 0, home: 0 }, { k: '4', x: .80, home: .80 }, { k: 'boat', x: 1.52, home: 1.52 }
  ];
  things.forEach(function (o) { o.y = 0; o.vy = 0; o.vx = 0; o.r = 0; o.vr = 0; o.held = false; o.bob = 0; });
  var zero = things[1], boat = things[3], U = { x: -2.6, y: 2.4, vx: 0, vy: 0, beam: 0, tilt: 0 }, rings = [], drops = [], scare = 0, yell = 0, taken = false, back = false;

  function size() {
    var r = cv.getBoundingClientRect(); d = Math.min(window.devicePixelRatio || 1, 2.5); W = r.width; H = r.height;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    D = Math.min(H * .40, W * .245); S = D; Y = H * .80;
    boat.home = 1.62; if (!mine && !boat.held && boat.y === 0) boat.x = boat.home;
  }
  function X(x) { return W / 2 + (x - (W / D < 4.6 ? .36 : .16)) * S; }
  function invX(p) { return (p - W / 2) / S + (W / D < 4.6 ? .36 : .16); }

  /* ---------- drawing ---------- */
  function digit(k) {
    g.font = FONT; g.textAlign = 'center'; var m = g.measureText(k), cap = m.actualBoundingBoxAscent || 143, z = 1 / (cap + 10);
    g.save(); g.scale(z, z); g.translate(0, -5); var f = g.createLinearGradient(0, -cap, 0, 0); f.addColorStop(0, '#f6f4f0'); f.addColorStop(1, '#c9c6c0');
    g.fillStyle = g.strokeStyle = f; g.lineWidth = 10; g.lineJoin = 'miter'; g.miterLimit = 5; g.fillText(k, 0, 0); g.strokeText(k, 0, 0); g.restore();
  }
  var P = function (s) { return new Path2D(s); };
  var B = { main: P('M1.6-9V-57L-20-8.5Z'), jib: P('M4.6-9 4-50 24-7.5Z'), mast: P('M2.8-5V-59'), hull: P('M-29-6 29-8Q23 4 14 4H-20Q-27 2-29-6Z'), rail: P('M-29-6 29-8'), coat: P('M-5.4 0-3.1-12Q0-14.6 3.1-12L5.4 0Z'), hat: P('M-5.9-17.7H5.9L3.5-18.9Q3.1-23.4 0-23.4T-3.5-18.9Z'), arm: P('M0 0V8.6') };
  function sailor(a1, a2) {
    g.save(); g.lineCap = 'round'; g.lineWidth = 2.7;
    g.save(); g.translate(-1.6, -11.6); g.rotate(a1); g.strokeStyle = '#e0a100'; g.stroke(B.arm); g.restore();
    g.fillStyle = '#f7b500'; g.fill(B.coat);
    g.save(); g.translate(1.6, -11.6); g.rotate(-a2); g.strokeStyle = '#ffc31f'; g.stroke(B.arm); g.restore();
    g.fillStyle = '#d9a07a'; g.beginPath(); g.arc(0, -16.2, 3, 0, TAU); g.fill(); g.fillStyle = '#f7b500'; g.fill(B.hat); g.restore();
  }
  function ship() {
    var z = .0088; g.save(); g.scale(z, z); g.translate(0, -4);
    g.fillStyle = '#ece9e2'; g.fill(B.main); g.fillStyle = '#d8d4cb'; g.fill(B.jib); g.strokeStyle = '#8b8780'; g.lineWidth = 1.1; g.stroke(B.mast);
    g.save(); g.translate(-15, -5); var up = Math.max(scare, yell), w = yell > .05 ? Math.sin(t * 34) * .5 * yell : 0; sailor(1.25 + 1.45 * up + w, .66 + 2.0 * up - w); g.restore();
    g.fillStyle = '#1d2738'; g.fill(B.hull); g.strokeStyle = '#e9e6df'; g.lineWidth = 1.3; g.stroke(B.rail);
    var l = g.createRadialGradient(26, -12, 0, 26, -12, 10); l.addColorStop(0, 'rgba(255,190,110,.75)'); l.addColorStop(1, 'rgba(255,182,90,0)'); g.fillStyle = l; g.beginPath(); g.arc(26, -12, 10, 0, TAU); g.fill();
    g.fillStyle = '#ffd08a'; g.beginPath(); g.arc(26, -12, 1.7, 0, TAU); g.fill(); g.restore();
  }
  function saucer() {
    g.save(); g.rotate(U.tilt); var w = .43;
    var f = g.createLinearGradient(0, -.30, 0, -.02); f.addColorStop(0, 'rgba(190,255,232,.95)'); f.addColorStop(1, 'rgba(70,150,130,.85)');
    g.fillStyle = f; g.beginPath(); g.ellipse(0, -.045, .17, .17, 0, Math.PI, TAU); g.fill();
    f = g.createLinearGradient(0, -.08, 0, .09); f.addColorStop(0, '#dfe5e8'); f.addColorStop(.5, '#8d979d'); f.addColorStop(1, '#30383d');
    g.fillStyle = f; g.beginPath(); g.ellipse(0, 0, w, .085, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(20,34,34,.9)'; g.beginPath(); g.ellipse(0, .035, w * .62, .045, 0, 0, TAU); g.fill();
    for (var i = -3; i <= 3; i++) { g.fillStyle = i % 2 ? '#8effe0' : '#ffd38a'; g.beginPath(); g.ellipse(i * .115, .012 + .024 * (1 - Math.abs(i) / 3.4), .020, .012, 0, 0, TAU); g.fill(); }
    if (U.beam > .02) { g.fillStyle = 'rgba(190,255,232,' + (.9 * U.beam).toFixed(3) + ')'; g.beginPath(); g.ellipse(0, .058, w * .34, .020, 0, 0, TAU); g.fill(); }
    g.restore();
  }
  function beam() {
    if (U.beam < .02) return; var top = -U.y + .06, f = g.createLinearGradient(0, top, 0, 0); f.addColorStop(0, 'rgba(150,255,220,' + (.50 * U.beam).toFixed(3) + ')'); f.addColorStop(1, 'rgba(120,240,205,' + (.10 * U.beam).toFixed(3) + ')');
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = f; g.beginPath(); g.moveTo(U.x - .13, top); g.lineTo(U.x + .13, top); g.lineTo(U.x + .46, 0); g.lineTo(U.x - .46, 0); g.closePath(); g.fill();
    f = g.createRadialGradient(0, 0, 0, 0, 0, .5); f.addColorStop(0, 'rgba(150,255,220,' + (.45 * U.beam).toFixed(3) + ')'); f.addColorStop(1, 'rgba(150,255,220,0)'); g.translate(U.x, 0); g.scale(1, .12); g.fillStyle = f; g.beginPath(); g.arc(0, 0, .5, 0, TAU); g.fill(); g.restore();
  }
  function world() {
    things.forEach(function (o) {
      g.save(); g.translate(o.x, -o.y); if (o.r) { g.translate(0, o.k === 'boat' ? -.2 : -.5); g.rotate(o.r); g.translate(0, o.k === 'boat' ? .2 : .5); } if (o.k === 'boat') ship(); else digit(o.k); g.restore();
    });
  }
  function draw() {
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    var o0 = X(0) ;
    /* what the water gives back, then a veil over it */
    g.save(); g.translate(o0, Y); g.scale(S, -S * .9); world(); g.save(); g.translate(U.x, -U.y); saucer(); g.restore(); g.restore();
    var v = g.createLinearGradient(0, Y, 0, H); v.addColorStop(0, 'rgba(0,0,0,.68)'); v.addColorStop(.85, 'rgba(0,0,0,1)'); g.fillStyle = v; g.fillRect(0, Y, W, H - Y + 2);
    g.save(); g.translate(o0, Y); g.scale(S, S);
    rings.forEach(function (r) { if (r.t < 0) return; g.strokeStyle = 'rgba(255,255,255,' + (.55 * r.a * (1 - r.t / 1.5)).toFixed(3) + ')'; g.lineWidth = .010; g.beginPath(); g.ellipse(r.x, .015, .12 + r.t * .9, (.12 + r.t * .9) * .14, 0, 0, TAU); g.stroke(); });
    beam(); world();
    g.fillStyle = 'rgba(225,240,240,.85)'; drops.forEach(function (p) { g.beginPath(); g.arc(p.x, -p.y, p.s, 0, TAU); g.fill(); });
    g.save(); g.translate(U.x, -U.y); saucer(); g.restore(); g.restore();
  }

  /* ---------- what happens ---------- */
  function splash(x, a) { rings.push({ x: x, t: 0, a: a }); rings.push({ x: x, t: -.18, a: a * .6 }); for (var i = 0; i < 16 * a; i++) drops.push({ x: x + (Math.random() - .5) * .4, y: .02, vx: (Math.random() - .5) * 1.6, vy: 1.1 + Math.random() * 2.1 * a, s: .006 + Math.random() * .010 }); }
  function under() { var b = null, m = .42; things.forEach(function (o) { var q = Math.abs(o.x - U.x); if (q < m) { m = q; b = o; } }); return b; }
  function step(dt) {
    t += dt; var gx, gy, w = mine ? 9 : 4.2, held = things.filter(function (o) { return o.held; })[0];
    if (!mine) { /* its own errand */
      if (t < .5) { gx = -2.6; gy = 2.4; } else if (t < 3.3) { gx = 0; gy = 1.52; if (t > 1.5) U.want = 1; } else { gx = 0; gy = 1.62; U.want = .55; }
      if (t > 1.75 && !zero.held && !taken) { zero.held = true; taken = true; }
    } else { gx = cl(invX(px), -W / S / 2 + .2, W / S / 2 + .4); gy = cl((Y - py) / S, .55, Y / S - .35); U.want = down ? 1 : 0; if (down && !held && U.beam > .5 && Math.abs(gx - U.x) < .16) { /* only once it is there, not on the way */ var o = under(); if (o && o.y < U.y - .3) { o.held = true; o.vr = (Math.random() - .5) * 1.4; if (o === boat) yell = 1; } } }
    var ax = (gx - U.x) * w * w - 2 * w * .9 * U.vx, ay = (gy - U.y) * w * w - 2 * w * .9 * U.vy; U.vx += ax * dt; U.vy += ay * dt; U.x += U.vx * dt; U.y += U.vy * dt;
    U.tilt += (cl(U.vx * .10, -.45, .45) - U.tilt) * Math.min(1, dt * 8); U.beam += ((U.want || 0) - U.beam) * Math.min(1, dt * 9);
    var near = Math.abs(U.x - boat.x) < .9 && U.y < 2.1 || things.some(function (o) { return o.held; }); scare += ((near ? 1 : 0) - scare) * Math.min(1, dt * 7); yell = boat.held || boat.y > .05 ? 1 : yell * Math.exp(-dt * 3);
    things.forEach(function (o) {
      if (o.held) {
        var top = U.y - (o.k === 'boat' ? .72 : 1.12), k = 1 - Math.exp(-dt * (mine ? 6 : 2.3)); if (mine && !down) { o.held = false; o.vx = U.vx * .6; o.vy = Math.min(U.vy, .5); return; }
        o.x += (U.x - o.x) * k * 1.3; o.y += (Math.max(0, top) - o.y) * k; o.r += ((U.tilt * 1.2 + Math.sin(t * 2.2) * (mine ? .10 : .07 * (1 - ss(3.2, 4.4, t)))) - o.r) * Math.min(1, dt * 5); o.vy = 0;
      } else if (o.y > 0 || o.vy > 0) {
        o.vy -= 7.2 * dt; o.y += o.vy * dt; o.x += o.vx * dt; o.r += (o.vr = (o.vr || 0) * .995) * dt;
        if (o.y <= 0) { var hit = -o.vy; o.y = 0; if (hit > .5) splash(o.x, cl(hit / 3, .25, 1)); o.vy = hit > 1.2 ? hit * .22 : 0; o.vx *= .3; o.vr *= .3; things.forEach(function (q) { if (q !== o && q.y === 0 && !q.held && Math.abs(q.x - o.x) < 1.3 && hit > 1) { q.vy = .9 * cl(hit / 3, .2, 1) * (1.3 - Math.abs(q.x - o.x)); if (q === boat) yell = 1; } }); check(); }
      } else { o.r += (0 - o.r) * Math.min(1, dt * 7); o.x += (cl(o.x, -W / S / 2 + .3, W / S / 2) - o.x) * Math.min(1, dt * 3); }
    });
    rings.forEach(function (r) { r.t += dt; }); rings = rings.filter(function (r) { return r.t < 1.5; }).map(function (r) { return r; });
    drops.forEach(function (p) { p.vy -= 7.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }); drops = drops.filter(function (p) { return p.y > 0; });
  }
  /* 4, 0 and 4 back on the water, in that order */
  function check() {
    var a = things.slice(0, 3); if (a.some(function (o) { return o.held || o.y > 0; })) return;
    var ok = (a[0].x < a[1].x) === (a[1].x < a[2].x) && Math.abs(a[0].x - a[1].x) > .35 && Math.abs(a[2].x - a[1].x) > .35;
    if (ok && !back) { back = true; say.textContent = 'You put it back. Sadly, the page still doesn’t exist.'; } else if (!ok && back) { back = false; say.textContent = 'And now it says something else.'; } else if (!ok && mine) say.textContent = 'That is not where that goes.';
  }
  function resting() { return !rings.length && !drops.length && Math.abs(U.vx) + Math.abs(U.vy) < .01 && !down && things.every(function (o) { return o.held ? Math.abs(o.vy) < .01 : o.y === 0 && Math.abs(o.r) < .004; }) && (mine || t > 5.6); }
  function frame(now) {
    var dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now; for (var i = 0; i < 2; i++) step(dt / 2); draw();
    if (t > 3.4 && hint.hidden) hint.hidden = false; idle = resting() ? idle + dt : 0; raf = idle > .4 ? 0 : requestAnimationFrame(frame); if (!raf) last = 0;
  }
  function wake() { idle = 0; if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
  function at(e) { var r = cv.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top - (e.pointerType === 'touch' ? 46 : 0); }
  cv.addEventListener('pointerdown', function (e) { if (e.button) return; at(e); mine = true; taken = true; down = true; cv.classList.add('on'); try { cv.setPointerCapture(e.pointerId); } catch (x) {} wake(); });
  cv.addEventListener('pointermove', function (e) { if (!down && (!mine || e.pointerType === 'touch')) return; at(e); wake(); });
  function up() { if (!down) return; down = false; cv.classList.remove('on'); wake(); }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  /* sideways drags fly it; a finger that starts on the saucer or a digit does not scroll the page */
  cv.addEventListener('touchmove', function (e) { if (down) e.preventDefault(); }, { passive: false });
  addEventListener('resize', function () { size(); if (!raf) draw(); });
  document.addEventListener('visibilitychange', function () { last = 0; });
  size(); if (calm) { t = 6; taken = true; zero.held = true; U.x = 0; U.y = 1.62; U.beam = U.want = .55; zero.y = .5; scare = 1; hint.hidden = false; size(); draw(); } else wake();
  window.__lost = { things: things, U: U, get mine() { return mine; }, get idle() { return !raf; } };
})();
