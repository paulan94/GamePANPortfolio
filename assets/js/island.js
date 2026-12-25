/* Island: turns the Brinmoor table into a day-by-day stepper. Without this file the story is the plain table. */
(function () {
  'use strict';
  var root = document.querySelector('[data-trace]');
  var table = root && root.querySelector('table');
  if (!table || !table.tBodies.length) return;

  var STATES = { before: 'Before the room', idle: 'Nobody building', wait: 'Waiting for materials', build: 'Building' };
  var steps = [].map.call(table.tBodies[0].rows, function (row) {
    var c = row.cells;
    return {
      day: c[0].textContent.trim(), band: c[1].textContent.trim(), room: c[2].textContent.trim(), wait: c[3].textContent.trim(),
      pct: Number(row.getAttribute('data-pct')) || 0, state: row.getAttribute('data-state'),
      span: Number(row.getAttribute('data-span')) || 1, short: row.getAttribute('data-short')
    };
  });
  if (!steps.length) return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var ui = el('div', 'trace-ui'), current = -1;

  // one button per step, as wide as the days it covers
  var days = el('div', 'trace-days');
  days.setAttribute('role', 'group');
  days.setAttribute('aria-label', 'Days 0 to 7');
  var buttons = steps.map(function (s, i) {
    var b = el('button', 'trace-day is-' + s.state);
    b.type = 'button';
    b.style.gridColumn = 'span ' + s.span;
    b.setAttribute('aria-label', s.day + ': ' + STATES[s.state].toLowerCase());
    b.appendChild(el('span', '', s.span > 1 ? 'Days' : 'Day'));
    b.appendChild(el('b', '', s.short));
    b.addEventListener('click', function () { show(i); });
    days.appendChild(b);
    return b;
  });
  days.addEventListener('keydown', function (e) {
    var to = e.key === 'ArrowRight' ? current + 1 : e.key === 'ArrowLeft' ? current - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? steps.length - 1 : -1;
    if (to < 0 || to >= steps.length) return;
    e.preventDefault();
    show(to);
    buttons[to].focus();
  });

  var key = el('ul', 'trace-key');
  ['before', 'idle', 'build', 'wait'].forEach(function (k) {
    var li = el('li'), sw = el('i', 'is-' + k);
    sw.setAttribute('aria-hidden', 'true');
    li.appendChild(sw);
    li.appendChild(document.createTextNode(STATES[k]));
    key.appendChild(li);
  });

  // the chosen day
  var panel = el('div', 'trace-panel');
  panel.setAttribute('aria-live', 'polite');
  var title = el('h3', 'trace-title'), titleDay = document.createTextNode(''), titleState = el('span');
  title.appendChild(titleDay);
  title.appendChild(titleState);
  var meter = el('div', 'trace-meter'), bar = el('div', 'trace-bar'), fill = el('div', 'trace-fill'), pct = el('div', 'trace-pct');
  bar.setAttribute('aria-hidden', 'true');
  bar.appendChild(fill);
  meter.appendChild(bar);
  meter.appendChild(pct);
  var facts = el('dl', 'trace-facts'), cells = {};
  [['band', 'What the band did'], ['room', 'The room'], ['wait', 'Waiting for']].forEach(function (f) {
    var box = el('div');
    box.appendChild(el('dt', '', f[1]));
    cells[f[0]] = box.appendChild(el('dd'));
    facts.appendChild(box);
  });
  panel.appendChild(title);
  panel.appendChild(meter);
  panel.appendChild(facts);

  var nav = el('p', 'trace-nav'), prev = el('button', '', '← Earlier'), next = el('button', '', 'Next day →'), count = el('span');
  prev.type = next.type = 'button';
  prev.addEventListener('click', function () { show(current - 1); });   // show() ignores a step that does not exist
  next.addEventListener('click', function () { show(current + 1); });
  nav.appendChild(prev);
  nav.appendChild(next);
  nav.appendChild(count);

  function show(i) {
    if (i < 0 || i >= steps.length || i === current) return;
    current = i;
    var s = steps[i];
    buttons.forEach(function (b, n) { b.setAttribute('aria-pressed', n === i ? 'true' : 'false'); });
    titleDay.nodeValue = s.day;
    titleState.textContent = STATES[s.state];
    fill.style.width = s.pct + '%';
    pct.textContent = s.pct + '% built';
    cells.band.textContent = s.band;
    cells.room.textContent = s.room;
    cells.wait.textContent = s.wait;
    prev.setAttribute('aria-disabled', i === 0 ? 'true' : 'false');   // not "disabled": the button keeps the keyboard focus
    next.setAttribute('aria-disabled', i === steps.length - 1 ? 'true' : 'false');
    count.textContent = (i + 1) + ' of ' + steps.length;
  }

  ui.appendChild(days);
  ui.appendChild(key);
  ui.appendChild(panel);
  ui.appendChild(nav);
  table.hidden = true;
  root.appendChild(ui);
  show(0);
})();
