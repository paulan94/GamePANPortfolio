/* PanIntro: plays a short intro video over the page once, then gets out of the way.
   The page never depends on this file: with no JS, or if anything fails, the page just shows. */
(function () {
  'use strict';

  var KEY = 'pan-intro-seen';
  var SHOW_MS = 2500;   // the sound and skip buttons hide after this long without a move or tap
  var START_MS = 4000;  // no picture moving after this long: show the page
  var FADE_MS = 250;    // keep in step with .pan-intro in intro.css

  // Keys that are not meant for the video.
  var QUIET_KEY = /^(Tab|Shift|Control|Alt|AltGraph|Meta|OS|Fn|FnLock|Hyper|Super|Symbol|CapsLock|NumLock|ScrollLock|ContextMenu|PrintScreen|Unidentified|F\d+|(Audio|Media|Browser|Launch|Brightness).*)$/;

  var opts = null;
  var current = null; // the running session: only one at a time
  var soundOn = true; // what the visitor wants; a replay keeps it

  var SVG = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>';
  var ICON_ON = SVG + '<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.2a8.2 8.2 0 0 1 0 11.6"/></svg>';
  var ICON_OFF = SVG + '<path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';

  function seen() {
    try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }
  function markSeen() {
    try { localStorage.setItem(KEY, '1'); } catch (e) { /* storage off: it may play again */ }
  }
  function matches(query) {
    return !!window.matchMedia && window.matchMedia(query).matches;
  }
  function done(reason) {
    if (opts.onDone) opts.onDone(reason);
  }
  // Small file on phones and data saver, the sharpest one on big screens with a fast connection.
  function pickSource() {
    var net = navigator.connection || {};
    var small = matches('(max-width: 767px), (max-height: 500px)');
    if (opts.srcSmall && (small || net.saveData)) return opts.srcSmall;
    var pixels = window.innerWidth * (window.devicePixelRatio || 1);
    var fast = net.downlink === undefined || net.downlink >= 8; // Safari and Firefox do not report speed
    return opts.srcLarge && pixels >= 2100 && fast ? opts.srcLarge : opts.src;
  }
  function make(tag, className) {
    var el = document.createElement(tag);
    el.className = className;
    return el;
  }

  function open() {
    if (current) return;

    var closing = false;
    var held = false;     // the browser refuses sound until the visitor clicks, taps or presses a key
    var startTimer, hideTimer;
    var inerted = [];
    var cameFrom = document.activeElement;

    var root = make('div', 'pan-intro');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Intro video. Press Escape to skip.');
    root.tabIndex = -1;

    var video = make('video', 'pan-intro__video');
    video.setAttribute('playsinline', '');
    video.playsInline = true;
    video.preload = 'auto';
    video.disablePictureInPicture = true;
    if (opts.poster) video.poster = opts.poster;

    var bar = make('div', 'pan-intro__bar');
    var sound = make('button', 'pan-intro__button pan-intro__sound');
    sound.type = 'button';
    var skip = make('button', 'pan-intro__button pan-intro__skip');
    skip.type = 'button';
    skip.textContent = 'Skip';

    bar.appendChild(sound);
    bar.appendChild(skip);
    root.appendChild(video);
    root.appendChild(bar);

    // --- page behind -----------------------------------------------------
    function holdPage() {
      Array.prototype.forEach.call(document.body.children, function (el) {
        if (el === root || el.hasAttribute('inert') || /^(SCRIPT|STYLE|LINK)$/.test(el.tagName)) return;
        el.setAttribute('inert', '');
        inerted.push(el);
      });
    }
    function releasePage() {
      inerted.forEach(function (el) { el.removeAttribute('inert'); });
      document.documentElement.classList.remove('pan-intro-lock');
    }

    // --- closing ---------------------------------------------------------
    function finish(reason, fade) {
      if (closing) return;
      closing = true;
      clearTimeout(startTimer);
      clearTimeout(hideTimer);
      if (!fade) return remove(reason);

      root.classList.add('is-leaving');
      var from = video.volume;
      var step = 0;
      var ramp = setInterval(function () { // avoids a click in the audio
        step += 1;
        video.volume = Math.max(0, from * (1 - step / 5));
        if (step === 5) clearInterval(ramp);
      }, FADE_MS / 6);
      setTimeout(function () { clearInterval(ramp); remove(reason); }, FADE_MS);
    }
    function remove(reason) {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('DOMContentLoaded', holdPage);
      video.pause();
      video.removeAttribute('src');
      video.load(); // stops the download
      releasePage();
      root.remove();
      if (cameFrom && cameFrom !== document.body && cameFrom.isConnected) {
        cameFrom.focus({ preventScroll: true });
      }
      current = null;
      done(reason);
    }

    // --- playback --------------------------------------------------------
    function watch() { // give up if nothing moves for START_MS
      if (startTimer || closing || document.hidden) return;
      startTimer = setTimeout(function () { finish('timeout'); }, START_MS);
    }
    function unwatch() {
      clearTimeout(startTimer);
      startTimer = null;
    }
    function play() {
      watch();
      var attempt;
      try { attempt = Promise.resolve(video.play()); } catch (e) { attempt = Promise.reject(e); }
      attempt.then(function () {
        if (closing) return;
        unwatch();
      }, function (err) {
        var name = err && err.name;
        if (closing || name === 'AbortError') return; // paused by us, or the timer decides
        if (name === 'NotAllowedError' && !video.muted) {
          held = true;
          video.muted = true;
          draw();
          show(); // the icon stays up while the sound is held back
          return play();
        }
        finish(name === 'NotAllowedError' ? 'blocked' : 'error');
      });
    }
    function onVisibility() {
      if (closing) return;
      if (document.hidden) { unwatch(); video.pause(); } else { play(); }
    }

    // --- sound and skip buttons -------------------------------------------
    function draw() {
      sound.innerHTML = video.muted ? ICON_OFF : ICON_ON;
      sound.setAttribute('aria-label', video.muted ? 'Turn sound on' : 'Turn sound off');
    }
    function setSound(on) {
      soundOn = on;
      held = false;
      video.muted = !on;
      draw();
      if (on && video.paused && !document.hidden) play();
    }
    function show() {
      if (closing) return;
      root.classList.add('is-active');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(hide, SHOW_MS);
    }
    function hide() {
      var resting = matches('(hover: hover)') && bar.matches(':hover');
      if (held || resting || (bar.contains(document.activeElement) && document.activeElement.matches(':focus-visible'))) return show();
      root.classList.remove('is-active');
    }
    // Any click, tap or key lets the browser play sound, so held-back sound starts then.
    function wake() {
      if (held) setSound(true);
      show();
    }
    function onKey(e) {
      if (e.key === 'Tab') return show();
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || QUIET_KEY.test(e.key)) return;
      if (bar.contains(e.target) && (e.key === 'Enter' || e.key === ' ')) return;
      e.preventDefault(); // no scrolling or page shortcuts underneath
      e.stopPropagation();
      if (e.key === 'Escape') return finish('skipped', true);
      if (e.key === 'm' || e.key === 'M') { setSound(video.muted); return show(); }
      wake();
    }

    root.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'touch' && (e.movementX || e.movementY)) show();
    });
    root.addEventListener('click', wake); // one per tap or click
    sound.addEventListener('click', function (e) {
      e.stopPropagation();
      setSound(video.muted);
      show();
    });
    skip.addEventListener('click', function (e) {
      e.stopPropagation();
      finish('skipped', true);
    });

    video.addEventListener('playing', unwatch);
    video.addEventListener('timeupdate', function () { if (video.currentTime > 0 && !video.paused) unwatch(); });
    video.addEventListener('waiting', watch);
    video.addEventListener('pause', function () { if (!video.ended) watch(); });
    video.addEventListener('ended', function () { finish('ended', true); });
    video.addEventListener('error', function () { finish('error'); });

    // --- go --------------------------------------------------------------
    current = { skip: function () { finish('skipped', true); } };
    document.body.appendChild(root);
    if (getComputedStyle(root).position !== 'fixed') return finish('error'); // intro.css is missing

    window.addEventListener('keydown', onKey, true);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('DOMContentLoaded', holdPage); // the rest of the page, if still parsing
    document.documentElement.classList.add('pan-intro-lock');
    root.focus({ preventScroll: true });
    holdPage();
    video.muted = !soundOn;
    draw();
    video.src = pickSource();
    play();
  }

  function autoplay() {
    if (seen()) return done('seen');
    if (matches('(prefers-reduced-motion: reduce)')) return done('reduced-motion');
    if (document.hidden) { // opened in a background tab: wait until it is looked at
      document.addEventListener('visibilitychange', function wait() {
        if (document.hidden) return;
        document.removeEventListener('visibilitychange', wait);
        if (current) return;
        markSeen();
        open();
      });
      return;
    }
    markSeen();
    open();
  }

  function bindReplay() {
    var b = opts.replayButton;
    if (typeof b === 'string') b = document.querySelector(b);
    if (!b) return;
    b.hidden = false; // ships hidden, so there is no dead button without JS
    b.addEventListener('click', open);
  }

  function whenParsed(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  window.PanIntro = {
    init: function (options) {
      if (opts) return; // one intro per page
      opts = options;
      whenParsed(bindReplay);
      if (document.body) autoplay(); else whenParsed(autoplay);
    },
    play: function () { if (opts) open(); },
    skip: function () { if (current) current.skip(); }
  };
})();
