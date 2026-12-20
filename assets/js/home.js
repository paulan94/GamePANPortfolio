/* Homepage scroll engine: pinned bouts, rounds, footage, and the fight-night / plain switch. */
(function () {
  var root = document.documentElement;
  if (root.classList.contains('stream')) return;                      // the stream look has its own script (stream.js)
  var pref = root.classList.contains('plain') ? 'plain' : 'arcade';   // what the visitor chose
  var mode = pref;                                                    // how the script behaves: 'arcade' (pinned) or 'plain' (static)
  var look = pref;                                                    // what is showing: 'arcade', 'stack' (phones) or 'plain'
  var PER = 0.45, HOLD = 0.1, MIN_H = 520;                            // scroll per round and end hold, in stage heights
  var vh = window.innerHeight, per = vh * PER, ticking = false;
  var lastY = window.scrollY, lastW = window.innerWidth, dir = 1, idle = null, touching = false;
  var motion = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduce = !!(motion && motion.matches);
  var GLIDE = reduce ? 'auto' : 'smooth';
  var halted = reduce, touchy = false;      // footage paused by the visitor; a touch screen is in use
  var YT = 'https://www.youtube-nocookie.com';
  var wheelAcc = 0, wheelAt = 0, coolUntil = 0, held = null;      // wheel stepping state (see onWheel)
  var padAt = -1e4, aimR = null, aimK = 0, aimAt = 0;             // last trackpad-like event; the stop a glide is heading for

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function each(list, fn) { [].forEach.call(list, fn); }
  function topOf(el) { return el.getBoundingClientRect().top + window.scrollY; }
  function watchLink(sh, text) { return '<a href="https://www.youtube.com/watch?v=' + sh.yt + '" target="_blank" rel="noopener">' + text + '</a>'; }

  var secs = [].slice.call(document.querySelectorAll('[data-sec]'));
  var dock = document.querySelector('.dock');
  var dockLinks = [].slice.call(document.querySelectorAll('.dock a'));
  var fightcard = document.querySelector('.fightcard');

  var rounds = [].map.call(document.querySelectorAll('.round'), function (el) {
    var r = {
      el: el,
      stage: el.querySelector('.stage'),
      beats: [].slice.call(el.querySelectorAll('.beat')),
      count: el.querySelector('.count'),
      screen: el.querySelector('.screen'),
      edge: el.querySelector('.edge'),
      chip: el.querySelector('.chip'),
      cap: el.querySelector('.cap'),
      announce: el.querySelector('.announce'),
      pp: el.querySelector('.pp'), stacked: false,
      idx: -1, cur: -1, armed: true
    };
    r.n = r.beats.length;
    // Each round owns one or more scroll stops (data-hold); a held round steps through its groups.
    r.hold = r.beats.map(function (b) { return Math.max(1, +(b.getAttribute('data-hold') || 1)); });
    r.at = []; r.stops = 0;
    r.hold.forEach(function (h) { r.at.push(r.stops); r.stops += h; });
    r.stop = -1;
    r.shots = [].map.call(el.querySelectorAll('.shot:not(.plain-only)'), function (s) {
      var cam = s.querySelector('.cam');
      var sh = {
        el: s, a: +s.getAttribute('data-a'), b: +s.getAttribute('data-b'),
        yt: s.getAttribute('data-yt'), label: s.getAttribute('data-label') || '',
        cam: cam, keys: cam ? JSON.parse(cam.getAttribute('data-cam') || '[]') : [],
        start: +(s.getAttribute('data-start') || 0),
        clips: [].slice.call(s.querySelectorAll('video')), reeling: false, group: null,
        grouped: !!s.querySelector('[data-g]'), out: s.hasAttribute('data-out'),
        cap: s.getAttribute('data-cap') || '', nochip: s.hasAttribute('data-nochip'),
        watch: s.getAttribute('data-watch'), watchLabel: s.getAttribute('data-watch-label') || '',
        frame: null, playing: false, warm: false, want: false, timer: null, ping: null
      };
      if (cam) cam.addEventListener('load', request);
      return sh;
    });
    var segs = el.querySelector('.segs');
    r.fills = r.beats.map(function (beat, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Go to round ' + (i + 1) + ' of ' + r.n);
      b.innerHTML = '<span><i></i></span><em>' + (beat.getAttribute('data-seg') || '') + '</em>';
      b.addEventListener('click', function () { goBeat(r, i); });
      segs.appendChild(b);
      // A link inside a round that is not showing still takes keyboard focus: bring its round up.
      beat.addEventListener('focusin', function () { if (mode === 'arcade' && r.idx !== i) window.scrollTo(0, Math.round(r.top + r.at[i] * per)); });
      return b.querySelector('i');
    });
    each(el.querySelectorAll('.skip-sec'), function (b) {
      b.addEventListener('click', function () { skipFrom(r, b.getAttribute('data-skip') !== 'back'); });
    });
    r.announce.addEventListener('animationend', function (e) { if (e.animationName === 'band') r.announce.classList.remove('go'); });
    return r;
  });
  function roundOf(sec) { return rounds.filter(function (r) { return r.el === sec; })[0]; }

  function measure() {
    // The stage is 100svh, so its height does not jump when a phone's address bar hides.
    vh = (mode === 'arcade' && rounds[0] && rounds[0].stage.offsetHeight) || window.innerHeight;
    per = vh * PER;
    rounds.forEach(function (r) {
      r.el.style.height = mode === 'arcade' ? Math.round(vh + (r.stops - 1) * per + vh * HOLD) + 'px' : '';
    });
    rounds.forEach(function (r) { r.top = topOf(r.el); r.h = r.el.offsetHeight; });
  }

  // Where the reader is (section, and round within a bout), so a mode switch or resize keeps their place.
  function place() {
    var y = window.scrollY, probe = y + window.innerHeight * 0.35, sec = null;
    secs.forEach(function (s) { if (topOf(s) <= probe) sec = s; });
    var p = { sec: sec, beat: 0, off: sec ? y - topOf(sec) : 0 }, r = sec && roundOf(sec);
    if (r && mode === 'arcade') p.stop = Math.round(stopAt(r, y));
    else if (r) { r.beats.forEach(function (b, i) { if (b.getBoundingClientRect().top <= 130) p.beat = i; }); p.stop = r.at[p.beat]; }
    return p;
  }
  function restore(p) {
    if (!p || !p.sec) return;
    var r = roundOf(p.sec), top = topOf(p.sec);
    var bi = r ? Math.round(beatAt(r, p.stop)) : 0;
    if (r && mode === 'arcade') top = r.top + p.stop * per;
    else if (r) top = bi ? topOf(r.beats[bi]) - 90 : top;
    else top = Math.max(0, top + p.off);        // above the first section too: keep the reader exactly where they were
    window.scrollTo(0, Math.round(top));
  }

  // Scroll position inside a bout, in stops; and the round (fractional while moving between two) at a stop.
  function stopAt(r, y) { return clamp((y - r.top) / per, 0, r.stops - 1); }
  function beatAt(r, q) {
    for (var i = r.n - 1; i > 0; i--) if (q >= r.at[i]) break;
    return i + clamp(q - (r.at[i] + r.hold[i] - 1), 0, 1);
  }
  function goStop(r, k) { window.scrollTo({ top: Math.round(r.top + k * per), behavior: GLIDE }); }
  function goBeat(r, i) { goStop(r, r.at[i]); }
  // Leave a bout in one move: on to whatever follows it, or back to the start of what came before.
  function skipFrom(r, forward) {
    var i = rounds.indexOf(r);
    held = null; wheelAcc = 0; aimR = null;
    if (forward) window.scrollTo({ top: Math.round(r.top + r.h), behavior: GLIDE });
    else if (i > 0) goStop(rounds[i - 1], 0);
    else window.scrollTo({ top: 0, behavior: GLIDE });
  }

  function lockBeat(r, idx) {
    if (idx === r.idx) return;
    var first = r.idx === -1;
    r.idx = idx;
    r.beats.forEach(function (b, i) { b.classList.toggle('on', i === idx); r.fills[i].parentNode.parentNode.classList.toggle('on', i === idx); });
    if (first || reduce) return;
    var big = r.beats[idx].querySelector('.stat, h2');
    if (big) { big.classList.remove('hit'); void big.offsetWidth; big.classList.add('hit'); }
  }

  // Pan and zoom a still: keys are [beat, focusX, focusY, zoom], eased between neighbours.
  function camera(r, sh, b) {
    var img = sh.cam, K = sh.keys;
    if (!img || !K.length || !img.naturalWidth) return;
    var i = 0;
    while (i < K.length - 2 && b > K[i + 1][0]) i++;
    var A = K[i], B = K[Math.min(i + 1, K.length - 1)];
    var t = B[0] > A[0] ? smooth(clamp((b - A[0]) / (B[0] - A[0]), 0, 1)) : 0;
    var fx = A[1] + (B[1] - A[1]) * t, fy = A[2] + (B[2] - A[2]) * t, z = A[3] + (B[3] - A[3]) * t;
    var cw = r.screen.clientWidth, ch = r.screen.clientHeight;
    var s0 = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    var dw = img.naturalWidth * s0, dh = img.naturalHeight * s0;
    var x = clamp(cw / 2 - fx * dw * z, cw - dw * z, 0), y = clamp(ch / 2 - fy * dh * z, ch - dh * z, 0);
    img.style.width = dw + 'px'; img.style.height = dh + 'px';
    img.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + z + ')';
  }

  /* ---- video: one player per shot, mounted when near, playing only when on screen ---- */
  function post(sh, msg) { if (sh.frame && sh.frame.contentWindow) sh.frame.contentWindow.postMessage(JSON.stringify(msg), YT); }
  function command(sh, fn, args) { post(sh, { event: 'command', func: fn, args: args || [] }); }
  function nocaptions(sh) { command(sh, 'unloadModule', ['captions']); command(sh, 'unloadModule', ['cc']); }
  function mount(sh) {
    var f = document.createElement('iframe');
    f.src = YT + '/embed/' + sh.yt + '?autoplay=1&mute=1&loop=1&playlist=' + sh.yt + '&controls=0&playsinline=1&rel=0&cc_load_policy=0&iv_load_policy=3&enablejsapi=1' + (sh.start ? '&start=' + sh.start : '');
    f.allow = 'autoplay; encrypted-media; picture-in-picture';
    f.title = sh.label;
    f.setAttribute('tabindex', '-1');
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    sh.frame = f; sh.playing = true; sh.warm = false;
    // Ask the player to report its state. The poster stays on top until the video has been
    // playing long enough for YouTube's own title bar to fade (see onPlayer). If the player
    // never answers (blocked, offline), the poster simply stays.
    f.addEventListener('load', function () {
      var tries = 0;
      sh.ping = setInterval(function () {
        if (sh.frame !== f || sh.warm || ++tries > 32) { clearInterval(sh.ping); return; }
        post(sh, { event: 'listening', id: sh.yt, channel: 'widget' });
        post(sh, { event: 'command', func: 'addEventListener', args: ['onStateChange'], id: sh.yt, channel: 'widget' });
      }, 250);
    });
    sh.el.insertBefore(f, sh.el.firstChild);
  }
  function onPlayer(e) {
    if (e.origin !== YT || typeof e.data !== 'string') return;
    var d, sh = null;
    try { d = JSON.parse(e.data); } catch (err) { return; }
    rounds.forEach(function (r) { r.shots.forEach(function (x) { if (x.frame && x.frame.contentWindow === e.source) sh = x; }); });
    if (!sh) return;
    if (!sh.warm) { sh.warm = true; sh.playing = true; play(sh, sh.want); }
    var st = d.event === 'onStateChange' ? d.info : (d.info && d.info.playerState);
    if (typeof st !== 'number') return;
    clearTimeout(sh.timer);
    if (st === 1) { nocaptions(sh); sh.timer = setTimeout(function () { if (sh.want) sh.el.classList.add('ready'); }, 3200); }
    else if (st !== 3) sh.el.classList.remove('ready');
  }
  function play(sh, want) {
    if (!sh.frame || !sh.warm || want === sh.playing) return;
    sh.playing = want;
    if (want) command(sh, 'playVideo');
    else { clearTimeout(sh.timer); command(sh, 'pauseVideo'); sh.el.classList.remove('ready'); }
  }
  function reel(sh, on, g) {
    if (!sh.clips.length || (on === sh.reeling && g === sh.group)) return;
    sh.reeling = on; sh.group = g;
    sh.clips.forEach(function (v) {
      if (on) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else v.pause();
    });
  }
  function rest(sh) { unmount(sh); reel(sh, false, sh.group); }
  function unmount(sh) {
    if (sh.frame) sh.frame.remove();
    clearTimeout(sh.timer); clearInterval(sh.ping);
    sh.frame = null; sh.playing = false; sh.warm = false; sh.want = false; sh.el.classList.remove('ready');
  }

  function shots(r, b, q, onStage) {
    var cur = 0, wipeX = -1, last = r.shots.length - 1;
    // A shot wipes in just before its first round and, if marked data-out, wipes away after its last.
    var tin = r.shots.map(function (sh, k) { return k === 0 ? 1 : clamp((b - (sh.a - 0.62)) / 0.34, 0, 1); });
    var tout = r.shots.map(function (sh) { return sh.out ? clamp((b - (sh.b + 0.38)) / 0.34, 0, 1) : 0; });
    r.shots.forEach(function (sh, k) {
      var covered = false, j;
      for (j = k + 1; j <= last; j++) if (tin[j] >= 1 && tout[j] <= 0) covered = true;
      var visible = tin[k] > 0.01 && tout[k] < 0.99 && !covered;
      if (k > 0) {
        var x = tout[k] > 0 ? tout[k] * 114 : tin[k] * 114;
        sh.el.style.clipPath = tout[k] > 0 ? 'polygon(' + x + '% 0,100% 0,100% 100%,' + (x - 14) + '% 100%)'
          : tin[k] < 1 ? 'polygon(0 0,' + x + '% 0,' + (x - 14) + '% 100%,0 100%)' : 'none';
        sh.el.style.visibility = tin[k] > 0 && tout[k] < 1 ? 'visible' : 'hidden';
        if ((tin[k] > 0 && tin[k] < 1) || (tout[k] > 0 && tout[k] < 1)) wipeX = x;
      }
      if (tin[k] > 0.5 && tout[k] < 0.5) cur = k;
      if (sh.cam && visible) camera(r, sh, b);
      if (sh.yt) {
        // Only the shot on screen plays; it starts just before it wipes in.
        sh.want = !halted && onStage && !covered && b > sh.a - 0.75 && b < sh.b + 0.75;
        if (onStage && !sh.frame && sh.a <= r.idx + 1 && sh.b >= r.idx - 1) mount(sh);
        play(sh, sh.want);
      }
      if (sh.clips.length) {
        var g = sh.grouped ? Math.round(clamp(q - r.at[sh.a], 0, r.hold[sh.a] - 1)) : null;
        if (g !== sh.group) each(r.el.querySelectorAll('[data-g]'), function (el) { el.classList.toggle('lit', +el.getAttribute('data-g') === g); });
        reel(sh, !halted && onStage && b > sh.a - 0.75 && b < sh.b + 0.75, g);
      }
    });
    if (wipeX >= 0) {
      var cw = r.screen.clientWidth, ch = r.screen.clientHeight;
      r.edge.style.opacity = 1;
      r.edge.style.left = (wipeX - 7) + '%';
      r.edge.style.transform = 'skewX(' + (-Math.atan(0.14 * cw / ch)) + 'rad)';
    } else r.edge.style.opacity = 0;
    if (cur !== r.cur) {
      r.cur = cur;
      var sh = r.shots[cur];
      r.chip.textContent = sh.label;
      r.chip.hidden = sh.nochip;
      r.cap.innerHTML = sh.yt ? 'Official footage, muted; the work of the whole team. ' + watchLink(sh, 'Watch with sound on YouTube ↗')
        : sh.watch ? sh.cap + ' ' + watchLink({ yt: sh.watch }, 'Watch a full PvP match on YouTube\u00a0↗') : sh.cap;
    }
  }

  function update() {
    ticking = false;
    var y = window.scrollY, mid = y + window.innerHeight * 0.5, here = 'top';
    secs.forEach(function (s) { if (topOf(s) <= mid) here = s.getAttribute('data-sec'); });
    dockLinks.forEach(function (a) { a.classList.toggle('here', a.getAttribute('data-to') === here); });
    // The dock stays out of the way until the hero's own fight card has scrolled past.
    if (dock && fightcard) dock.classList.toggle('off', fightcard.getBoundingClientRect().bottom > window.innerHeight - 76);
    if (mode !== 'arcade') return;
    rounds.forEach(function (r) {
      var s = y - r.top;
      if (s < -vh || s > r.h) {
        r.armed = true;
        r.shots.forEach(rest);
        return;
      }
      var q = clamp(s / per, 0, r.stops - 1), b = beatAt(r, q), k = Math.round(q);
      lockBeat(r, Math.round(b));
      if (k !== r.stop) {
        r.stop = k;
        var h = r.hold[r.idx];
        r.count.textContent = 'Round ' + (r.idx + 1) + ' of ' + r.n + (h > 1 ? ' · part ' + (clamp(k - r.at[r.idx], 0, h - 1) + 1) + ' of ' + h : '');
      }
      r.beats.forEach(function (el, i) {
        var d = b - i, a = Math.abs(d);
        el.style.opacity = clamp(1 - (a - 0.4) / 0.1, 0, 1);
        el.style.transform = 'translate3d(0,' + (-d * 54) + 'px,0)';
      });
      // a round that holds for several scrolls fills its segment one step per scroll
      r.fills.forEach(function (f, i) { f.style.transform = 'scaleX(' + clamp((q - r.at[i] + 1) / r.hold[i], 0, 1) + ')'; });
      shots(r, b, q, s > -vh * 0.5 && s < r.h - vh * 0.5);
      if (r.armed && !reduce && s > -vh * 0.3 && s < per * 0.5) { r.armed = false; r.announce.classList.add('go'); }
    });
  }
  function request() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

  // When scrolling stops between two rounds, finish the move in the direction of travel.
  function settle() {
    if (mode !== 'arcade' || touching || touchy) return;
    var y = window.scrollY;
    rounds.forEach(function (r) {
      var q = (y - r.top) / per;
      if (q <= 0 || q >= r.stops - 1) return;
      var f = q - Math.floor(q);
      if (f > 0.2 && f < 0.8) goStop(r, dir > 0 ? Math.ceil(q) : Math.floor(q));
    });
  }
  // Wheel and trackpad inside a pinned bout: one gesture moves exactly one round, however hard
  // it was flung. Arriving at a bout mid-scroll stops on its first (or last) round instead of
  // sailing through. Leaving a bout is one step as well: past its last round the stage only has
  // to slide away, so a single push carries on to whatever follows, and a push back up from
  // there returns to the last round. Only the way up out of the first bout is ordinary scrolling.
  function leave(r) {                                   // on to whatever follows this bout
    var next = rounds[rounds.indexOf(r) + 1], foot = Math.round(r.top + r.h);
    held = next && Math.abs(next.top - foot) < 8 ? next : null;
    aimR = held; aimK = 0; aimAt = performance.now();
    window.scrollTo({ top: foot, behavior: GLIDE });
  }
  function onWheel(e) {
    var now = performance.now(), flowing = now - wheelAt < 260;
    wheelAt = now;
    if (mode !== 'arcade' || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    var dy = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? vh : 1);
    if (!dy) return;
    // A notched mouse wheel sends whole clicks and no momentum, so it needs far less settling time
    // than a trackpad. (wheelDeltaY is 120 a click whatever the display scaling.)
    var click = e.deltaMode === 1 || (e.wheelDeltaY && Math.abs(e.wheelDeltaY) % 120 === 0);
    if (!click) padAt = now;
    var notched = click && now - padAt > 400;
    // crossing from one bout to the next settles for as long as a step inside one, or the tail of a
    // trackpad flick carries on into the second round
    var y = window.scrollY, r = null, exit = null, settleFor = notched ? 340 : Math.abs(dy) < 50 ? 760 : 520;
    rounds.forEach(function (x) {
      var s = y - x.top, end = (x.stops - 1) * per;
      if (s > -6 && s < end + 6) r = x;
      else if (s >= end + 6 && s < x.h - 6) exit = x;        // past its last round, stage on its way out
    });
    if (exit && !r) {
      e.preventDefault();
      if (now < coolUntil) return;
      wheelAcc = 0; coolUntil = now + settleFor;
      if (dy > 0) leave(exit);
      else { held = exit; aimR = exit; aimK = exit.stops - 1; aimAt = now; goStop(exit, aimK); }
      return;
    }
    if (!r) {
      // Not in a bout yet, but this scroll would carry into one: stop on its first (or last) round.
      var into = null, at = 0;
      rounds.forEach(function (x) {
        var foot = x.top + x.h;
        if (dy > 0 && y < x.top && y + dy > x.top - 6) { into = x; at = 0; }
        if (dy < 0 && y >= foot - 6 && y + dy < foot - 6) { into = x; at = x.stops - 1; }
      });
      held = into; wheelAcc = 0;
      if (!into) return;
      e.preventDefault();
      coolUntil = now + settleFor;
      aimR = into; aimK = at; aimAt = now;
      goStop(into, at);
      return;
    }
    var q = (y - r.top) / per, k = clamp(Math.round(q), 0, r.stops - 1), down = dy > 0, atStop = Math.abs(q - k) < 0.04;
    // (Not while a glide the engine itself started is settling: leave() and the hand-over to the
    // bout above have already moved `held` on, and the rest of the same swipe must not undo them.)
    if (r !== held && now >= coolUntil) {               // just came in
      held = r;
      if (flowing || !atStop) {                         // still carrying momentum, or landed between rounds: stop here
        e.preventDefault();
        wheelAcc = 0; coolUntil = now + settleFor;
        aimR = r; aimK = k; aimAt = now;
        goStop(r, k);
        return;
      }
    }
    var prev = rounds[rounds.indexOf(r) - 1], out = atStop && (down ? k === r.stops - 1 : k === 0);
    if (prev && Math.abs(prev.top + prev.h - r.top) > 8) prev = null;        // only a bout that sits directly above
    if (out && !down && !prev) { wheelAcc = 0; held = null; return; }         // up out of the first bout: plain scrolling
    e.preventDefault();
    if (now < coolUntil) return;
    if ((wheelAcc > 0) !== down) wheelAcc = 0;
    wheelAcc += dy;
    if (Math.abs(wheelAcc) < 36) return;
    wheelAcc = 0;
    if (out) {
      coolUntil = now + settleFor;
      if (down) leave(r);
      else { held = prev; aimR = prev; aimK = prev.stops - 1; aimAt = now; goStop(prev, aimK); }
      return;
    }
    coolUntil = now + (notched ? 230 : Math.abs(dy) < 50 ? 760 : 430);  // trackpads keep sending momentum for longer than a wheel
    // Step from where the glide in progress is heading, not from where the page happens to be:
    // otherwise a second push mid-glide asks for the same round again and nothing seems to happen.
    var from = atStop ? k : (aimR === r && now - aimAt < 1200) ? aimK : (down ? Math.floor(q) : Math.ceil(q));
    aimR = r; aimK = clamp(from + (down ? 1 : -1), 0, r.stops - 1); aimAt = now;
    goStop(r, aimK);
  }

  function onScroll() {
    var y = window.scrollY;
    if (y !== lastY) { dir = y > lastY ? 1 : -1; lastY = y; }
    clearTimeout(idle); idle = setTimeout(settle, 150);
    request();
  }

  // Arrows step through the bout on stage. Space and Page Up/Down do the same while a bout
  // is on stage, so paging never skips a round; elsewhere they scroll the page as usual.
  function onKey(e) {
    if (mode !== 'arcade' || e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key, arrow = k === 'ArrowRight' || k === 'ArrowLeft', space = k === ' ' || k === 'Spacebar';
    // Up and down step one round while a bout is on stage, like the wheel; elsewhere they scroll
    // the page. Whole sections are skipped with the buttons in the bout's header.
    var vert = (k === 'ArrowDown' || k === 'ArrowUp') && !e.shiftKey;
    if (vert) {
      var here = null, leaving = null, yy = window.scrollY;
      rounds.forEach(function (x) {
        var s = yy - x.top, end = (x.stops - 1) * per;
        if (s > -6 && s < end + 6) here = x;
        else if (s >= end + 6 && s < x.h - 6) leaving = x;            // past its last round, stage on its way out
      });
      if (leaving && !here) {                                         // finish leaving, or go back to its last round
        e.preventDefault();
        if (k === 'ArrowDown') window.scrollTo({ top: Math.round(leaving.top + leaving.h), behavior: GLIDE });
        else goStop(leaving, leaving.stops - 1);
        return;
      }
      if (!here) return;
    }
    if (space && e.target.closest && e.target.closest('a,button,input,textarea,select,[contenteditable]')) return;
    if (e.shiftKey && !space) return;
    var step = (k === 'ArrowRight' || k === 'PageDown' || (vert && k === 'ArrowDown') || (space && !e.shiftKey)) ? 1
             : (k === 'ArrowLeft' || k === 'PageUp' || (vert && k === 'ArrowUp') || (space && e.shiftKey)) ? -1 : 0;
    if (!step) return;
    var y = window.scrollY, done = false;
    rounds.forEach(function (r) {
      var s = y - r.top;
      if (done || s < -vh * 0.4 || s > (r.stops - 1) * per + vh * 0.2) return;
      var i = Math.round(clamp(s / per, 0, r.stops - 1)) + step;
      var above = rounds[rounds.indexOf(r) - 1];
      if (i >= 0 && i < r.stops) goStop(r, i);
      else if (i < 0 && above && Math.abs(above.top + above.h - r.top) < 8) goStop(above, above.stops - 1);   // back to the last round of the bout above
      else window.scrollTo({ top: i < 0 ? Math.max(0, r.top - vh) : r.top + r.h, behavior: GLIDE });
      done = true;
    });
    if (!done && !arrow) return;                       // paging outside a bout: leave it to the browser
    if (!done && step > 0) rounds.some(function (r) { if (r.top > y + 2) { goBeat(r, 0); return true; } });
    if (!done && step < 0) rounds.slice().reverse().some(function (r) { if (r.top < y - 2) { goStop(r, r.stops - 1); return true; } });
    e.preventDefault();
  }

  // Pinned, scroll-driven sections test badly on phones, and a short screen cannot fit a pinned
  // stage at all. There the fight-night look is kept but every round is laid out in normal flow.
  function effective() {
    if (pref !== 'arcade') return 'plain';
    return (window.innerWidth <= 760 || window.innerHeight < MIN_H) ? 'stack' : 'arcade';
  }
  // Stacked: put each shot in front of the first round it illustrates. Pinned: back in the screen.
  function restack(r, on) {
    if (on === r.stacked) return;
    r.stacked = on;
    r.shots.forEach(function (sh) {
      if (on) {
        r.beats[sh.a].insertBefore(sh.el, r.beats[sh.a].firstChild);
        // The pinned caption is hidden in this layout, so each shot carries its own credit.
        var text = sh.yt ? 'Official footage; the work of the whole team.' : sh.cap;
        if (text && !sh.note) { sh.note = document.createElement('p'); sh.note.className = 'shot-cap'; sh.note.textContent = text; }
        if (sh.note) sh.el.parentNode.insertBefore(sh.note, sh.el.nextSibling);
      } else {
        r.screen.insertBefore(sh.el, r.pp);
        if (sh.note && sh.note.parentNode) sh.note.parentNode.removeChild(sh.note);
      }
    });
  }

  function apply(next, keep) {
    var p = keep ? place() : null;
    look = next;
    mode = next === 'arcade' ? 'arcade' : 'plain';
    root.className = (next === 'stack' ? 'arcade stack' : next) + (halted ? ' halt' : '');
    each(document.querySelectorAll('.mode button'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-mode') === (next === 'plain' ? 'plain' : 'arcade') ? 'true' : 'false');
    });
    each(document.querySelectorAll('.swap'), function (b) { b.textContent = next === 'plain' ? 'Fight Night' : 'Plain'; });
    rounds.forEach(function (r) {
      r.idx = -1; r.cur = -1; r.stop = -1; r.armed = true;
      restack(r, next === 'stack');
      if (mode === 'arcade') return;
      r.announce.classList.remove('go');
      each(r.el.querySelectorAll('[data-g]'), function (el) { el.classList.remove('lit'); });
      r.beats.forEach(function (b) { b.classList.remove('on'); b.style.opacity = ''; b.style.transform = ''; });
      r.shots.forEach(function (sh) {
        rest(sh); sh.el.style.clipPath = ''; sh.el.style.visibility = '';
        // Clear only what the camera set: a still's own crop (object-position) has to survive.
        if (sh.cam) { sh.cam.style.width = ''; sh.cam.style.height = ''; sh.cam.style.transform = ''; }
      });
      // Plain mode shows one still and links to every piece of footage the bout uses.
      var pick = r.el.querySelector('.plain-pick'), seen = {}, links = [];
      r.shots.forEach(function (sh) {
        var id = sh.yt || sh.watch;
        if (id && !seen[id]) { seen[id] = 1; links.push(watchLink({ yt: id }, sh.yt ? sh.label : sh.watchLabel)); }
      });
      r.cap.innerHTML = (pick ? (pick.getAttribute('data-cap') || pick.getAttribute('data-label') + '.') + ' ' : '') + (links.length ? 'Watch on YouTube: ' + links.join(' · ') : '');
    });
    measure();
    restore(p);
    lastY = window.scrollY;
    request();
  }
  function choose(next) {
    pref = next;
    try { localStorage.setItem('pf-mode', next); } catch (e) {}
    apply(effective(), true);
  }

  // Undercard bouts rise in as they enter the viewport.
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.remove('wait');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    each(document.querySelectorAll('.bout'), function (c) { c.classList.add('wait'); io.observe(c); });
  }

  // Stacked layout: the mechanic clips play while they are on screen.
  if ('IntersectionObserver' in window) {
    var clipIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (look !== 'stack') return;
        if (en.isIntersecting && !halted) { var pr = en.target.play(); if (pr && pr.catch) pr.catch(function () {}); }
        else en.target.pause();
      });
    }, { threshold: 0.35 });
    each(document.querySelectorAll('.sheet video'), function (v) { clipIO.observe(v); });
  }

  // A thumbnail that fails to load leaves a plain ink block, not a broken-image icon.
  each(document.querySelectorAll('.bout .ph img, .shot .poster, .shot .cam'), function (img) {
    img.addEventListener('error', function () { img.style.display = 'none'; });
  });

  // One switch stops and starts every piece of footage on the page.
  function halt(on) {
    halted = on;
    root.classList.toggle('halt', on);
    each(document.querySelectorAll('.pp'), function (b) { b.textContent = on ? 'Play' : 'Pause'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    request();
  }
  each(document.querySelectorAll('.pp'), function (b) { b.addEventListener('click', function () { halt(!halted); }); });
  if (motion && motion.addEventListener) motion.addEventListener('change', function (e) {
    reduce = e.matches; GLIDE = reduce ? 'auto' : 'smooth';
    if (reduce) halt(true);
  });

  each(document.querySelectorAll('.mode button'), function (b) {
    b.addEventListener('click', function () { choose(b.getAttribute('data-mode')); });
  });
  each(document.querySelectorAll('.swap'), function (b) {
    b.addEventListener('click', function () { choose(pref === 'plain' ? 'arcade' : 'plain'); });
  });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('touchstart', function () { touching = true; touchy = true; }, { passive: true });
  window.addEventListener('touchend', function () { touching = false; clearTimeout(idle); idle = setTimeout(settle, 220); }, { passive: true });
  window.addEventListener('keydown', onKey);
  window.addEventListener('message', onPlayer);
  window.addEventListener('resize', function () {
    var eff = effective();
    if (eff !== look) { apply(eff, true); return; }
    var p = place(), w = window.innerWidth, h = vh;
    measure();
    if (w !== lastW || vh !== h) restore(p);
    lastW = w;
    request();
  });
  window.addEventListener('load', function () { measure(); request(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); request(); });
  halt(halted);
  apply(effective(), false);
})();
