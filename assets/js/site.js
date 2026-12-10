/* Site-wide controls: the light/dark toggle (plain look only) and, on every page except
   the homepage, the fight-night / plain switch. The homepage's own script owns that switch
   there because it has to keep the reader's place while the layout changes. */
(function () {
  var root = document.documentElement;
  function each(list, fn) { [].forEach.call(list, fn); }

  var theme = document.getElementById('theme-toggle');
  if (theme) theme.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  if (document.body.classList.contains('home')) return;

  function label() {
    var plain = root.classList.contains('plain');
    each(document.querySelectorAll('.swap'), function (b) { b.textContent = plain ? 'Fight night version' : 'Plain version'; });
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
