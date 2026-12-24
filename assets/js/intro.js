/* PanIntro: plays a short intro video over the page once, then gets out of the way.
   The page never depends on this file: with no JS, or if anything fails, the page just shows. */
(function () {
  'use strict';

  var KEY = 'pan-intro-seen';
  var PROMPT_MS = 3000; // a second press inside this window skips
  var START_MS = 4000;  // no picture moving after this long: show the page
  var FADE_MS = 250;    // keep in step with .pan-intro in intro.css

  // Keys that are not someone trying to get past the video.
  var QUIET_KEY = /^(Tab|Shift|Control|Alt|AltGraph|Meta|OS|Fn|FnLock|Hyper|Super|Symbol|CapsLock|NumLock|ScrollLock|ContextMenu|PrintScreen|Unidentified|F\d+|(Audio|Media|Browser|Launch|Brightness).*)$/;

  var opts = null;
  var current = null; // the running session: only one at a time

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
    var primed = false;   // true while the "again to skip" prompt is up
    var lastPointer = '';
    var startTimer, promptTimer, clearTimer;
    var inerted = [];
    var cameFrom = document.activeElement;

    var root = make('div', 'pan-intro');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Intro video. Press any key twice to skip.');
    root.tabIndex = -1;

    var video = make('video', 'pan-intro__video');
    video.setAttribute('playsinline', '');
    video.playsInline = true;
    video.preload = 'auto';
    video.disablePictureInPicture = true;
    if (opts.poster) video.poster = opts.poster;

    var bar = make('div', 'pan-intro__bar');
    var prompt = make('p', 'pan-intro__prompt');
    prompt.setAttribute('role', 'status');
    prompt.setAttribute('aria-live', 'polite');
    var sound = make('button', 'pan-intro__sound');
    sound.type = 'button';
    sound.textContent = 'Sound on';
    sound.hidden = true;

    bar.appendChild(prompt);
    bar.appendChild(sound);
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
      clearTimeout(promptTimer);
      clearTimeout(clearTimer);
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
        sound.hidden = !video.muted;
      }, function (err) {
        var name = err && err.name;
        if (closing || name === 'AbortError') return; // paused by us, or the timer decides
        if (name === 'NotAllowedError' && !video.muted) {
          video.muted = true;
          return play();
        }
        finish(name === 'NotAllowedError' ? 'blocked' : 'error');
      });
    }
    function onVisibility() {
      if (closing) return;
      if (document.hidden) { unwatch(); video.pause(); } else { play(); }
    }

    // --- skipping --------------------------------------------------------
    function press(touch) {
      if (closing) return;
      if (primed) return finish('skipped', true);
      primed = true;
      clearTimeout(clearTimer);
      prompt.textContent = (touch ? 'Tap' : 'Press') + ' again to skip';
      prompt.classList.add('is-shown');
      promptTimer = setTimeout(function () {
        primed = false;
        prompt.classList.remove('is-shown');
        clearTimer = setTimeout(function () { prompt.textContent = ''; }, FADE_MS);
      }, PROMPT_MS);
    }
    function onKey(e) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || QUIET_KEY.test(e.key)) return;
      if (e.target === sound && (e.key === 'Enter' || e.key === ' ')) return;
      e.preventDefault(); // no scrolling or page shortcuts underneath
      e.stopPropagation();
      press(false);
    }

    // Only "click" counts as a press. The browser sends exactly one per tap or click;
    // pointerdown is read for the wording and never counted.
    root.addEventListener('pointerdown', function (e) { lastPointer = e.pointerType; });
    root.addEventListener('click', function (e) {
      press((e.pointerType || lastPointer) === 'touch');
    });
    sound.addEventListener('click', function (e) {
      e.stopPropagation();
      video.muted = false;
      sound.hidden = true;
      root.focus({ preventScroll: true });
      play();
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
