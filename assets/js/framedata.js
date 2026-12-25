/* The frame timeline on the DCKO page (_includes/elements/framedata.html, assets/css/framedata.css).
   Without this file the figure is a still picture of the rule. Every number in it is made up for the
   picture. None of them is the game's. */
(function (root) {
  'use strict';

  // ---------- the rule ----------
  // Frames at 60 a second, counted from the frame the ender is blocked (frame 0). Blockstun and the
  // attacker's recovery both start on frame 1. Startup includes the frame that hits, so a move that
  // starts on frame F hits on frame F + startup - 1. It punishes if that frame is still recovery.
  function fr(n) { return n + (n === 1 ? ' frame' : ' frames'); }
  var FD = {
    // how minus the ender is on block: positive means the defender acts first
    gap: function (o) { return o.rec - o.block; },
    // press: the frame the button went down. Nothing, or a frame inside blockstun, is buffered to the first free frame.
    answer: function (o, startup, press) {
      var first = o.block + 1, start = Math.max(press || 0, first), hit = start + startup - 1, by = o.rec - hit;
      return { start: start, hit: hit, ok: by >= 0, by: Math.abs(by), waited: start - first, could: startup <= o.rec - o.block };
    },
    zone: function (o) { var g = o.rec - o.block; return g <= 0 ? 'plus' : g < o.light ? 'safe' : g < o.medium ? 'light' : 'both'; },
    adv: function (o) { var g = o.rec - o.block; return g > 0 ? '\u2212' + g + ' on block' : g < 0 ? '+' + -g + ' on block' : 'Even on block'; },
    verdict: function (a, mine) {
      if (a.ok) return a.by ? (mine ? 'Punished, ' : 'Punishes, ') + fr(a.by) + ' to spare' : (mine ? 'Punished' : 'Punishes') + ' on the last frame';
      return (mine && a.could ? 'Late by ' : 'Too slow by ') + fr(a.by);
    },
    // what one press did, in words
    result: function (a, name) {
      var how = a.waited ? ' You pressed ' + fr(a.waited) + ' after blockstun ended.'
        : a.could ? ' You pressed in blockstun, so the ' + name + ' came out on its first free frame.' : '';
      if (a.ok) return (a.by ? 'Punished, with ' + fr(a.by) + ' to spare.' : 'Punished on the last possible frame.') + how;
      return (a.could ? 'Late by ' : 'Too slow by ') + fr(a.by) + '. The attacker recovers and blocks.' + (a.could ? how : '');
    },
    // what the number means, for a reader who does not speak frame data
    say: function (o) {
      var g = o.rec - o.block;
      return g > 0 ? 'Minus ' + g + ' on block means the defender can act ' + fr(g) + ' before the attacker can block again.'
        : g < 0 ? 'Plus ' + -g + ' on block means the attacker can act ' + fr(-g) + ' before the defender.'
        : 'Even on block means both can act on the same frame.';
    },
    // what the number does to the game
    why: function (o) {
      var g = o.rec - o.block, z = FD.zone(o);
      return z === 'plus' ? (g ? 'Plus on block. The attacker moves first, so the pressure never has to end.' : 'Even on block. Blocking earns nothing and the ender costs nothing.')
        : z === 'safe' ? 'Safe on block. Blocking takes the turn back but costs the attacker nothing, so the ender is free to throw out.'
        : z === 'both' ? 'Medium punishes too. Every blocked string costs a full combo, so nobody presses buttons.'
        : g === o.light ? "Light punishes, medium doesn't. But the light has to come out on its first possible frame."
        : "Light punishes, medium doesn't. Blocking is rewarded, but only with the small punish.";
    },
    watched: function (o) {
      return ['light', 'medium'].map(function (k) {
        var a = FD.answer(o, o[k]);
        return (k === 'light' ? 'Light' : 'Medium') + ' lands on frame ' + a.hit + (a.ok ? ', in time.' : ', too late.');
      }).join(' ');
    },
    alt: function (o) {
      var g = o.rec - o.block;
      return 'Frame timeline of a blocked light ender, at 60 frames a second. The defender is in blockstun for ' + fr(o.block) +
        '. The attacker is in recovery for ' + fr(o.rec) + ', so the ender is ' + (g > 0 ? 'minus ' + g : g < 0 ? 'plus ' + -g : 'even') + ' on block. ' +
        ['light', 'medium'].map(function (k) {
          var a = FD.answer(o, o[k]);
          return 'A ' + k + ' with ' + fr(o[k]) + ' of startup lands on frame ' + a.hit +
            (a.ok ? (a.by ? ' and punishes with ' + fr(a.by) + ' to spare.' : ' and punishes on the last possible frame.') : ', ' + fr(a.by) + ' too late to punish.');
        }).join(' ');
    }
  };
  if (typeof module === 'object' && module.exports) { module.exports = FD; return; }

  // ---------- the figure ----------
  var doc = root.document, fig = doc && doc.querySelector('.fd');
  if (!fig || !fig.style.setProperty || !root.requestAnimationFrame) return;
  function $(s) { return fig.querySelector(s); }
  function num(k) { return +fig.getAttribute('data-' + k); }

  var o = { block: num('block'), rec: num('rec'), light: num('light'), medium: num('medium') },
    RULE = o.rec, LEAD = 6, COLS = 36, LAST = COLS - LEAD,   // six frames of the ender before the block, thirty after
    HOLD = 700, SLOW = 100, REAL = 1000 / 60, STOP = 90,      // milliseconds: wait before a round, one frame slowed, one frame, hitstop
    NAME = { light: 'light', medium: 'medium' },
    S = { run: false, ans: null, col: 0, t0: 0, dur: SLOW, raf: 0, early: false },
    chart = $('.fd-chart'), rec = $('.fd-rec'), con = $('.fd-con'), adv = $('[data-row=atk] .fd-v'), clock = $('.fd-ax .fd-v'),
    sayEl = $('.fd-say'), liveEl = $('.fd-live'), whyEl = $('.fd-why'), out = $('.fd-out'),
    slider = $('.fd-range'), reset = $('.fd-reset'), zones = $('.fd-zones'), real = $('.fd-real'), rows = {}, liveT = 0;

  ['light', 'medium'].forEach(function (k) {
    var el = $('[data-row=' + k + ']');
    rows[k] = { el: el, su: el.querySelector('.fd-su'), press: el.querySelector('.fd-press'), v: el.querySelector('.fd-v'), key: $('[data-key=' + k + ']') };
  });

  function now() { return root.performance.now(); }
  function say(t) { sayEl.textContent = t; }
  function live(t, wait) { clearTimeout(liveT); liveT = setTimeout(function () { liveEl.textContent = t; }, wait || 0); }
  function flash(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function span(a, b) { return (a + LEAD) + ' / ' + (Math.min(b, LAST) + LEAD + 1); }   // grid lines for frames a to b

  // Draw the two answers: the rule as written, or the reader's own press on one of them.
  function draw() {
    fig.style.setProperty('--r', o.rec);
    rec.style.gridColumn = span(1, o.rec);
    rec.lastChild.nodeValue = o.rec;
    adv.textContent = FD.adv(o);
    Object.keys(rows).forEach(function (k) {
      var r = rows[k], mine = !!S.ans && S.ans.k === k, a = mine ? S.ans : FD.answer(o, o[k]), shown = a.start <= LAST;
      r.su.hidden = !shown;
      if (shown) { r.su.style.gridColumn = span(a.start, a.hit); r.su.style.setProperty('--n', Math.min(a.hit, LAST) - a.start + 1); }
      r.su.className = 'fd-su' + (a.ok ? ' ok' : '') + (a.hit > LAST ? ' cut' : '');
      r.press.hidden = !mine;
      if (mine) r.press.style.gridColumn = span(Math.min(a.at, LAST), Math.min(a.at, LAST));
      r.v.textContent = mine && !a.done ? '' : FD.verdict(a, mine);
      r.v.classList.toggle('ok', a.ok);
      r.el.classList.toggle('off', !!S.ans && !mine);
    });
    chart.setAttribute('aria-label', FD.alt(o));
  }

  // The slider: one number a designer owns, and what it does to the game.
  function tune(quiet) {
    var z = FD.zone(o), g = FD.gap(o), words = g > 0 ? 'minus ' + g : g < 0 ? 'plus ' + -g : 'even';
    out.textContent = fr(o.rec);
    slider.setAttribute('aria-valuetext', fr(o.rec) + ', ' + words + ' on block');
    whyEl.textContent = FD.why(o);
    [].forEach.call(zones.children, function (el) { el.classList.toggle('now', el.getAttribute('data-zone') === z); });
    reset.classList.toggle('show', o.rec !== RULE);
    reset.tabIndex = o.rec !== RULE ? 0 : -1;
    say(FD.say(o));
    if (!quiet) live(FD.adv(o).replace('\u2212', 'Minus ').replace('+', 'Plus ') + '. ' + FD.why(o), 600);
  }

  // ---------- a round ----------
  function halt() { root.cancelAnimationFrame(S.raf); S.run = false; S.ans = null; S.early = false; fig.classList.remove('run', 'armed', 'done'); clock.textContent = '60 a second'; }

  function play(again) {
    halt();
    S.run = true; S.col = 0; S.dur = real.checked ? REAL : SLOW; S.t0 = now() + HOLD;
    fig.classList.add('run'); fig.style.setProperty('--p', 0);
    draw();
    say(again ? 'Ready. Press again after the block.' : 'Ready. Answer after the block, or just watch.');
    S.raf = root.requestAnimationFrame(tick);
  }

  function tick(t) {
    var e = Math.floor((t - S.t0) / S.dur) + 1;   // columns begun so far
    if (e > COLS) return finish();
    while (S.run && S.col < e) { S.col++; at(S.col - LEAD); }
    if (S.run) { fig.style.setProperty('--p', Math.max(S.col, 0)); S.raf = root.requestAnimationFrame(tick); }
  }

  function at(f) {   // frame f has just come up
    if (f >= 0) clock.textContent = 'frame ' + f;
    if (f === 0) { fig.classList.add('armed'); flash(con, 'pop'); say('Blocked.'); live('Blocked.'); }
    if (S.ans) { if (f === S.ans.hit) settle(); return; }
    Object.keys(rows).forEach(function (k) { if (f === FD.answer(o, o[k]).hit) flash(rows[k].su, 'pop'); });
  }

  function settle() {
    var a = S.ans, text = FD.result(a, NAME[a.k]);
    a.done = true; draw(); say(text); live(text);
    if (a.hit <= LAST) flash(rows[a.k].su, 'pop');
    if (a.ok) { flash(rec, 'hurt'); S.t0 += STOP; }   // a little hitstop
    fig.classList.remove('armed');
  }

  function finish() {
    var text;
    S.run = false; fig.classList.remove('run', 'armed'); fig.classList.add('done'); clock.textContent = '60 a second';
    if (S.ans) { if (!S.ans.done) settle(); return; }
    text = (S.early ? 'Early, then nothing. ' : '') + FD.watched(o) +
      (S.dur === REAL ? ' At real speed, block to recovery is ' + (o.rec / 60).toFixed(2) + ' seconds.' : '');
    say(text); live(text);
  }

  function press(k, t) {
    var f;
    if (!S.run) return play(true);
    if (S.ans) return;
    if (!(t > 0) || Math.abs(t - now()) > 500) t = now();
    f = Math.floor((t - S.t0) / S.dur) + 1 - LEAD;   // the frame on screen when the button went down
    if (f < 0) { S.early = true; say('Early. Wait for the block.'); return; }
    S.ans = FD.answer(o, o[k], f); S.ans.k = k; S.ans.at = Math.max(f, 1);
    draw();
  }

  // ---------- controls ----------
  $('.fd-go').addEventListener('click', function () { play(false); });
  Object.keys(rows).forEach(function (k) {
    var b = rows[k].key;
    b.addEventListener('pointerdown', function (e) { if (!e.button) press(k, e.timeStamp); });
    b.addEventListener('click', function (e) { if (!e.detail) press(k, 0); });   // Enter or Space on the button
  });
  doc.addEventListener('keydown', function (e) {
    var c = (e.key || '').toLowerCase(), k = c === 'j' ? 'light' : c === 'k' ? 'medium' : '', t = e.target;
    if (!k || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!S.run && !fig.contains(doc.activeElement)) return;
    if (t && (t.isContentEditable || /^(textarea|select)$/i.test(t.tagName) || (t.tagName === 'INPUT' && !/^(range|radio)$/.test(t.type)))) return;
    e.preventDefault();
    rows[k].key.classList.add('tap'); setTimeout(function () { rows[k].key.classList.remove('tap'); }, 130);
    press(k, e.timeStamp);
  });
  slider.addEventListener('input', function () { halt(); o.rec = +slider.value; draw(); tune(); });
  reset.addEventListener('click', function () { halt(); slider.value = o.rec = RULE; draw(); tune(); slider.focus(); });

  // where the bands sit under the slider: half a step either side of the values they cover
  (function () {
    var lo = +slider.min, hi = +slider.max, a = o.block + .5, b = o.block + o.light - .5, c = o.block + o.medium - .5;
    zones.style.gridTemplateColumns = [a - lo, b - a, c - b, hi - c].map(function (n) { return n + 'fr'; }).join(' ');
    zones.style.setProperty('--rule', (RULE - b) / (c - b));
  })();

  fig.classList.add('on');
  draw(); tune(true);
})(typeof window === 'object' ? window : this);
