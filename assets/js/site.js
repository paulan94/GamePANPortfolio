/* Gameplay clips and trailers. Without this file the clips keep their own controls and the
   trailers are plain links to YouTube. */
(function () {
  'use strict';
  function each(sel, fn, root) { [].forEach.call((root || document).querySelectorAll(sel), fn); }

  // Clips in a group play together while they are on screen. One button pauses the group.
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  each('.clips', function (group) {
    var vids = [].slice.call(group.querySelectorAll('video')), button = group.querySelector('.clips-toggle'), on = !calm, seen = false;
    function apply() {
      vids.forEach(function (v) {
        if (on && seen) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
      });
      button.textContent = (on ? 'Pause clip' : 'Play clip') + (vids.length > 1 ? 's' : '');
    }
    vids.forEach(function (v) { v.removeAttribute('controls'); });
    button.hidden = false;
    button.addEventListener('click', function () { on = !on; apply(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; apply(); }, { rootMargin: '120px 0px' }).observe(group);
    } else { seen = true; }
    apply();
  });

  // Trailers: a still and a play button. YouTube loads only after a press.
  each('.trailer', function (box) {
    box.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; // let "open in new tab" work
      e.preventDefault();
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + box.getAttribute('data-id') + '?autoplay=1&rel=0';
      f.title = box.getAttribute('data-title');
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      box.parentNode.replaceChild(f, box);
      f.focus();
    });
  });
})();
