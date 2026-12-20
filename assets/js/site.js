/* Site-wide controls: the light/dark toggle (plain look only), the switch into or out of the
   stream look, and, on every page except the homepage, the fight-night / plain switch. The
   homepage's own script owns that last switch there because it has to keep the reader's place
   while the layout changes. */
(function () {
  var root = document.documentElement;
  function each(list, fn) { [].forEach.call(list, fn); }

  var theme = document.getElementById('theme-toggle');
  if (theme) theme.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  // Moving to or from the stream look reloads the page: the stream homepage and the fight-night
  // homepage are separate engines, and a reload is the simplest way to never run both.
  each(document.querySelectorAll('[data-look]'), function (b) {
    b.addEventListener('click', function () {
      try { localStorage.setItem('pf-mode', b.getAttribute('data-look')); } catch (e) {}
      // A ?mode= in the address would override the saved choice, so it is dropped. Without one a
      // plain reload is needed: assigning the same address with a # in it would only jump.
      if (location.search) location.href = location.pathname + location.hash; else location.reload();
    });
  });

  if (document.body.classList.contains('home')) return;

  function label() {
    var plain = root.classList.contains('plain');
    each(document.querySelectorAll('.swap'), function (b) { b.textContent = plain ? 'Fight Night' : 'Plain'; });
  }
  each(document.querySelectorAll('.swap'), function (b) {
    b.addEventListener('click', function () {
      var next = root.classList.contains('plain') ? 'arcade' : 'plain';
      root.classList.remove('arcade', 'plain');
      root.classList.add(next);
      try { localStorage.setItem('pf-mode', next); } catch (e) {}
      label();
    });
  });
  label();
})();
